import { supabase } from './supabase';

export interface SessionPayload {
  mode: 'single' | 'variant' | 'set';
  variant_seed: string | null;
  score: number;
  max_score: number;
  time_spent_seconds: number;
  answers: Record<string, unknown>;
  task_type: number | null;
  assignment_id?: string;
  status?: 'completed' | 'in_progress';
}

export async function saveSession(userId: string, payload: SessionPayload): Promise<void> {
  const { error } = await (supabase as any).from('sessions').insert({
    user_id: userId,
    mode: payload.mode,
    variant_seed: payload.variant_seed,
    score: payload.score,
    max_score: payload.max_score,
    time_spent_seconds: payload.time_spent_seconds,
    answers: payload.answers,
    task_type: payload.task_type,
    status: payload.status ?? 'completed',
    ...(payload.assignment_id ? { assignment_id: payload.assignment_id } : {}),
    created_at: new Date().toISOString(),
  });
  if (error) throw error;
}

export interface InProgressSessionRow {
  id: string;
  answers: Record<string, unknown> | null;
  time_spent_seconds: number | null;
  updated_at?: string | null;
  created_at?: string | null;
}

export async function fetchNewestInProgressSession(
  userId: string,
  assignmentId: string
): Promise<InProgressSessionRow | null> {
  try {
    const { data, error } = await (supabase as any)
      .from('sessions')
      .select('id, answers, time_spent_seconds, updated_at, created_at')
      .eq('user_id', userId)
      .eq('assignment_id', assignmentId)
      .eq('status', 'in_progress')
      .order('updated_at', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(1);

    if (error) {
      console.error('[fetchNewestInProgressSession] error:', error);
      return null;
    }
    return Array.isArray(data) && data.length > 0 ? (data[0] as InProgressSessionRow) : null;
  } catch (e) {
    console.error('[fetchNewestInProgressSession] exception:', e);
    return null;
  }
}

export async function startSession(
  userId: string,
  assignmentId: string,
  variantSeed?: string | null
): Promise<string | null> {
  try {
    const existing = await fetchNewestInProgressSession(userId, assignmentId);
    if (existing?.id) {
      return existing.id;
    }

    const nowIso = new Date().toISOString();
    const { data, error } = await (supabase as any)
      .from('sessions')
      .insert({
        user_id: userId,
        assignment_id: assignmentId,
        mode: 'set',
        variant_seed: variantSeed ?? null,
        status: 'in_progress',
        needs_scoring: false,
        score: null,
        max_score: null,
        answers: {},
        time_spent_seconds: 0,
        created_at: nowIso,
      })
      .select('id')
      .maybeSingle();

    if (error) {
      // Unique constraint conflict (one in_progress per (user_id, assignment_id)): fetch winner
      if (error.code === '23505') {
        const conflicted = await fetchNewestInProgressSession(userId, assignmentId);
        if (conflicted?.id) {
          return conflicted.id;
        }
      }
      console.error('[startSession] error:', error);
      return null;
    }
    return data?.id ?? null;
  } catch (e) {
    console.error('[startSession] exception:', e);
    return null;
  }
}

export async function completeSession(
  sessionId: string,
  payload: {
    score: number;
    max_score: number;
    time_spent_seconds: number;
    answers: Record<string, unknown>;
    variant_seed?: string | null;
  }
): Promise<void> {
  const updateData: Record<string, unknown> = {
    status: 'completed',
    needs_scoring: false,
    score: payload.score,
    max_score: payload.max_score,
    time_spent_seconds: payload.time_spent_seconds,
    answers: payload.answers,
  };
  if (payload.variant_seed !== undefined) {
    updateData.variant_seed = payload.variant_seed;
  }

  const { error } = await (supabase as any)
    .from('sessions')
    .update(updateData)
    .eq('id', sessionId);

  if (error) throw error;
}

export interface UpdateSessionAnswersResult {
  updated: boolean;
  closedOrExpired: boolean;
}

export async function updateSessionAnswers(
  sessionId: string,
  answers: Record<string, unknown>,
  timeSpentSeconds?: number,
): Promise<UpdateSessionAnswersResult> {
  const updateData: Record<string, unknown> = { answers };
  if (timeSpentSeconds !== undefined) {
    updateData.time_spent_seconds = timeSpentSeconds;
  }
  const { data, error } = await (supabase as any)
    .from('sessions')
    .update(updateData)
    .eq('id', sessionId)
    .eq('status', 'in_progress')
    .select('id')
    .maybeSingle();

  if (error) throw error;
  if (!data?.id) {
    return { updated: false, closedOrExpired: true };
  }
  return { updated: true, closedOrExpired: false };
}

export async function closeExpiredInProgressSession(
  sessionId: string,
  payload?: {
    answers?: Record<string, unknown>;
    time_spent_seconds?: number;
  }
): Promise<boolean> {
  try {
    const updateData: Record<string, unknown> = {
      status: 'completed',
      needs_scoring: true,
    };
    if (payload?.answers !== undefined) {
      updateData.answers = payload.answers;
    }
    if (typeof payload?.time_spent_seconds === 'number' && Number.isFinite(payload.time_spent_seconds)) {
      updateData.time_spent_seconds = Math.max(0, Math.floor(payload.time_spent_seconds));
    }

    const { error } = await (supabase as any)
      .from('sessions')
      .update(updateData)
      .eq('id', sessionId)
      .eq('status', 'in_progress');

    if (error) {
      console.error('[closeExpiredInProgressSession] error:', error);
      return false;
    }
    return true;
  } catch (e) {
    console.error('[closeExpiredInProgressSession] exception:', e);
    return false;
  }
}

export const KEEPALIVE_MAX_BODY_BYTES = 60_000;

export function flushSessionDraftKeepalive(params: {
  sessionId: string;
  accessToken: string | null | undefined;
  answers: Record<string, unknown>;
  timeSpentSeconds: number;
  supabaseUrl?: string;
  supabaseAnonKey?: string;
  fetchImpl?: typeof fetch;
}): boolean {
  const {
    sessionId,
    accessToken,
    answers,
    timeSpentSeconds,
    supabaseUrl = import.meta.env.VITE_SUPABASE_URL,
    supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY,
    fetchImpl = typeof fetch === 'function' ? fetch : undefined,
  } = params;

  // Строго требуем пользовательский JWT access_token, никогда не подставляем ANON_KEY в Authorization
  if (!sessionId || !accessToken || !supabaseUrl || !supabaseAnonKey || !fetchImpl) {
    return false;
  }

  try {
    const baseUrl = String(supabaseUrl).replace(/\/+$/, '');
    const url = `${baseUrl}/rest/v1/sessions?id=eq.${encodeURIComponent(sessionId)}&status=eq.in_progress`;
    const body = JSON.stringify({
      answers,
      time_spent_seconds: Math.max(0, Math.floor(timeSpentSeconds || 0)),
    });

    const bodyByteLength =
      typeof TextEncoder !== 'undefined' ? new TextEncoder().encode(body).length : body.length;
    if (bodyByteLength > KEEPALIVE_MAX_BODY_BYTES) {
      return false;
    }

    void fetchImpl(url, {
      method: 'PATCH',
      keepalive: true,
      headers: {
        'Content-Type': 'application/json',
        apikey: String(supabaseAnonKey),
        Authorization: `Bearer ${accessToken}`,
        Prefer: 'return=minimal',
      },
      body,
    }).catch((err) => {
      console.error('[flushSessionDraftKeepalive] fetch error:', err);
    });
    return true;
  } catch (e) {
    console.error('[flushSessionDraftKeepalive] exception:', e);
    return false;
  }
}

export async function updateStudentSessionScore(
  sessionId: string,
  payload: {
    score: number;
    max_score: number;
    answers: Record<string, unknown>;
  }
): Promise<{
  updated: boolean;
  row?: {
    id: string;
    score: number | null;
    max_score: number | null;
    needs_scoring: boolean;
    answers: Record<string, unknown> | null;
  } | null;
}> {
  try {
    const { data, error } = await (supabase as any)
      .from('sessions')
      .update({
        score: payload.score,
        max_score: payload.max_score,
        answers: payload.answers,
        needs_scoring: false,
      })
      .eq('id', sessionId)
      .eq('needs_scoring', true)
      .is('score', null)
      .select('id, score, max_score, needs_scoring, answers')
      .maybeSingle();

    if (error) {
      console.error('[updateStudentSessionScore] error:', error);
      return { updated: false };
    }
    if (data?.id) {
      return { updated: true, row: data };
    }
    return { updated: false };
  } catch (e) {
    console.error('[updateStudentSessionScore] exception:', e);
    return { updated: false };
  }
}

export async function teacherSetSessionScore(
  sessionId: string,
  score: number,
  maxScore: number,
  answers: Record<string, unknown>
): Promise<boolean> {
  try {
    const { data, error } = await (supabase as any).rpc('teacher_set_session_score', {
      p_session_id: sessionId,
      p_score: score,
      p_max_score: maxScore,
      p_answers: answers,
    });
    if (error) {
      console.error('[teacherSetSessionScore] error:', error);
      return false;
    }
    return data === true;
  } catch (e) {
    console.error('[teacherSetSessionScore] exception:', e);
    return false;
  }
}

