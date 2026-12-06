import { describe, it, expect, vi, beforeEach } from 'vitest';

const { fromMock, rpcMock } = vi.hoisted(() => ({
  fromMock: vi.fn(),
  rpcMock: vi.fn(),
}));

vi.mock('../supabase', () => ({
  supabase: {
    from: fromMock,
    rpc: rpcMock,
  },
}));

import {
  closeExpiredInProgressSession,
  completeSession,
  flushSessionDraftKeepalive,
  KEEPALIVE_MAX_BODY_BYTES,
  startSession,
  teacherSetSessionScore,
  updateSessionAnswers,
  updateStudentSessionScore,
} from '../sessions';

describe('sessions.ts draft, keepalive & deferred scoring helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('flushSessionDraftKeepalive отправляет PATCH с keepalive: true и пользовательским JWT, но без токена ничего не шлёт', () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });

    const blocked = flushSessionDraftKeepalive({
      sessionId: 'sess-1',
      accessToken: null,
      answers: { '1': { answer: '42', taskId: 1 } },
      timeSpentSeconds: 45,
      supabaseUrl: 'https://example.supabase.co',
      supabaseAnonKey: 'anon-key',
      fetchImpl: fetchMock as unknown as typeof fetch,
    });
    expect(blocked).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();

    const ok = flushSessionDraftKeepalive({
      sessionId: 'sess-1',
      accessToken: 'user-jwt-token',
      answers: { '1': { answer: '42', taskId: 1 } },
      timeSpentSeconds: 45.8,
      supabaseUrl: 'https://example.supabase.co/',
      supabaseAnonKey: 'anon-key',
      fetchImpl: fetchMock as unknown as typeof fetch,
    });
    expect(ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://example.supabase.co/rest/v1/sessions?id=eq.sess-1&status=eq.in_progress');
    expect(init.method).toBe('PATCH');
    expect(init.keepalive).toBe(true);
    expect(init.headers.Authorization).toBe('Bearer user-jwt-token');
    expect(init.headers.Authorization).not.toContain('anon-key');
    expect(JSON.parse(init.body)).toEqual({
      answers: { '1': { answer: '42', taskId: 1 } },
      time_spent_seconds: 45,
    });
  });

  it('startSession при гонке (error.code === "23505") возвращает id победившей in_progress-сессии', async () => {
    let fetchCalls = 0;

    fromMock.mockImplementation(() => {
      return {
        select: () => ({
          eq: () => ({
            eq: () => ({
              eq: () => ({
                order: () => ({
                  order: () => ({
                    limit: async () => {
                      fetchCalls += 1;
                      if (fetchCalls === 1) {
                        return { data: [], error: null };
                      }
                      return { data: [{ id: 'winner-sess-id' }], error: null };
                    },
                  }),
                }),
              }),
            }),
          }),
        }),
        insert: () => ({
          select: () => ({
            maybeSingle: async () => ({
              data: null,
              error: { code: '23505', message: 'duplicate key value violates unique constraint' },
            }),
          }),
        }),
      };
    });

    const sid = await startSession('user-1', 'assign-1', 'SET-CODE');
    expect(sid).toBe('winner-sess-id');
    expect(fetchCalls).toBe(2);
  });

  it('closeExpiredInProgressSession переводит только status=in_progress в completed с needs_scoring=true', async () => {
    const eqCalls: [string, unknown][] = [];
    let updatedPayload: Record<string, unknown> | null = null;

    fromMock.mockImplementation(() => ({
      update: (payload: Record<string, unknown>) => {
        updatedPayload = payload;
        return {
          eq: (c1: string, v1: unknown) => {
            eqCalls.push([c1, v1]);
            return {
              eq: async (c2: string, v2: unknown) => {
                eqCalls.push([c2, v2]);
                return { error: null };
              },
            };
          },
        };
      },
    }));

    const ok = await closeExpiredInProgressSession('sess-99', {
      answers: { '1': { answer: '7', taskId: 1 } },
      time_spent_seconds: 120,
    });

    expect(ok).toBe(true);
    expect(updatedPayload).toEqual({
      status: 'completed',
      needs_scoring: true,
      answers: { '1': { answer: '7', taskId: 1 } },
      time_spent_seconds: 120,
    });
    expect(eqCalls).toEqual([
      ['id', 'sess-99'],
      ['status', 'in_progress'],
    ]);
  });

  it('updateStudentSessionScore фильтрует needs_scoring=true и score IS NULL; teacherSetSessionScore вызывает RPC', async () => {
    fromMock.mockImplementation(() => ({
      update: () => ({
        eq: () => ({
          eq: () => ({
            is: () => ({
              select: () => ({
                maybeSingle: async () => ({
                  data: {
                    id: 'sess-5',
                    score: 10,
                    max_score: 12,
                    needs_scoring: false,
                    answers: {},
                  },
                  error: null,
                }),
              }),
            }),
          }),
        }),
      }),
    }));

    const studentRes = await updateStudentSessionScore('sess-5', {
      score: 10,
      max_score: 12,
      answers: {},
    });
    expect(studentRes.updated).toBe(true);
    expect(studentRes.row?.score).toBe(10);

    rpcMock.mockResolvedValueOnce({ data: true, error: null });
    const teacherOk = await teacherSetSessionScore('sess-5', 10, 12, {});
    expect(teacherOk).toBe(true);
    expect(rpcMock).toHaveBeenCalledWith('teacher_set_session_score', {
      p_session_id: 'sess-5',
      p_score: 10,
      p_max_score: 12,
      p_answers: {},
    });
  });

  it('4a: updateSessionAnswers фильтрует status=in_progress и определяет закрытую/просроченную сессию по 0 строкам', async () => {
    const eqCalls: [string, unknown][] = [];

    fromMock.mockImplementationOnce(() => ({
      update: () => ({
        eq: (c1: string, v1: unknown) => {
          eqCalls.push([c1, v1]);
          return {
            eq: (c2: string, v2: unknown) => {
              eqCalls.push([c2, v2]);
              return {
                select: () => ({
                  maybeSingle: async () => ({ data: { id: 'sess-1' }, error: null }),
                }),
              };
            },
          };
        },
      }),
    }));

    const okRes = await updateSessionAnswers('sess-1', { '1': { answer: '5', taskId: 1 } }, 30);
    expect(eqCalls).toEqual([
      ['id', 'sess-1'],
      ['status', 'in_progress'],
    ]);
    expect(okRes).toEqual({ updated: true, closedOrExpired: false });

    fromMock.mockImplementationOnce(() => ({
      update: () => ({
        eq: () => ({
          eq: () => ({
            select: () => ({
              maybeSingle: async () => ({ data: null, error: null }),
            }),
          }),
        }),
      }),
    }));

    const expiredRes = await updateSessionAnswers('sess-1', { '1': { answer: '6', taskId: 1 } }, 40);
    expect(expiredRes).toEqual({ updated: false, closedOrExpired: true });
  });

  it('4b: completeSession сбрасывает needs_scoring=false при штатной сдаче', async () => {
    let payloadCaptured: Record<string, unknown> | null = null;
    const eqCalls: [string, unknown][] = [];

    fromMock.mockImplementationOnce(() => ({
      update: (payload: Record<string, unknown>) => {
        payloadCaptured = payload;
        return {
          eq: async (c: string, v: unknown) => {
            eqCalls.push([c, v]);
            return { error: null };
          },
        };
      },
    }));

    await completeSession('sess-7', {
      score: 8,
      max_score: 10,
      time_spent_seconds: 95,
      answers: { '1': { answer: '42', correct: true, score: 1, maxScore: 1, taskId: 1 } },
      variant_seed: 'CODE-1',
    });

    expect(eqCalls).toEqual([['id', 'sess-7']]);
    expect(payloadCaptured).toMatchObject({
      status: 'completed',
      needs_scoring: false,
      score: 8,
      max_score: 10,
      time_spent_seconds: 95,
      variant_seed: 'CODE-1',
    });
  });

  it('4d: flushSessionDraftKeepalive не отправляет запрос и не бросает исключение при теле > 60 КБ', () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    const hugeCode = 'x'.repeat(KEEPALIVE_MAX_BODY_BYTES + 100);

    const sent = flushSessionDraftKeepalive({
      sessionId: 'sess-big',
      accessToken: 'user-jwt',
      answers: { '16': { answer: hugeCode, taskId: 16 } },
      timeSpentSeconds: 120,
      supabaseUrl: 'https://example.supabase.co',
      supabaseAnonKey: 'anon-key',
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    expect(sent).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
