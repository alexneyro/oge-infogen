import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

describe('supabase trackedFetch (таймауты и повторы GET/HEAD)', () => {
  let fetchMock: ReturnType<typeof vi.fn>;
  let trackedFetch: typeof fetch;
  let ATTEMPT_TIMEOUT_MS: number;
  let RETRY_DELAYS_MS: readonly number[];
  let SLOW_MS: number;
  let getSnapshot: () => boolean;
  let setTimeoutCalls: number;
  let clearTimeoutCalls: number;

  beforeEach(async () => {
    vi.useFakeTimers();
    vi.resetModules();
    vi.stubEnv('VITE_SUPABASE_URL', 'https://example.supabase.co');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'anon-key');

    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    if (typeof window !== 'undefined') {
      Object.defineProperty(window, 'fetch', {
        value: fetchMock,
        writable: true,
        configurable: true,
      });
    }

    const slowMod = await import('../slowConnection');
    getSnapshot = slowMod.getSnapshot;
    SLOW_MS = slowMod.SLOW_MS;

    const mod = await import('../supabase');
    trackedFetch = mod.trackedFetch;
    ATTEMPT_TIMEOUT_MS = mod.ATTEMPT_TIMEOUT_MS;
    RETRY_DELAYS_MS = mod.RETRY_DELAYS_MS;

    // Считаем только таймеры, созданные после инициализации клиента Supabase
    setTimeoutCalls = 0;
    clearTimeoutCalls = 0;
    const origSetTimeout = globalThis.setTimeout;
    const origClearTimeout = globalThis.clearTimeout;
    vi.spyOn(globalThis, 'setTimeout').mockImplementation(((...args: Parameters<typeof setTimeout>) => {
      setTimeoutCalls += 1;
      return origSetTimeout(...args);
    }) as typeof setTimeout);
    vi.spyOn(globalThis, 'clearTimeout').mockImplementation(((id: ReturnType<typeof setTimeout>) => {
      if (id !== undefined && id !== null) {
        clearTimeoutCalls += 1;
      }
      return origClearTimeout(id);
    }) as typeof clearTimeout);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('успешный GET-ответ с первого раза не повторяется', async () => {
    const okRes = new Response('ok', { status: 200 });
    fetchMock.mockResolvedValueOnce(okRes);

    const res = await trackedFetch('https://example.supabase.co/rest/v1/classes');
    expect(res).toBe(okRes);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(getSnapshot()).toBe(false);
    // Оба таймера (slowConnection + timeout попытки) очищены
    expect(clearTimeoutCalls).toBeGreaterThanOrEqual(setTimeoutCalls);
  });

  it('сетевая ошибка (TypeError) → повтор после 300 мс → успех', async () => {
    const okRes = new Response('{"data":[]}', { status: 200 });
    fetchMock
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce(okRes);

    const promise = trackedFetch('https://example.supabase.co/rest/v1/assignments');
    await vi.advanceTimersByTimeAsync(0);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(RETRY_DELAYS_MS[0] - 1);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(1);
    const res = await promise;
    expect(res).toBe(okRes);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(getSnapshot()).toBe(false);
  });

  it('3 сетевые ошибки подряд пробрасывают ошибку после пауз 300 и 800 мс', async () => {
    const err1 = new TypeError('Failed to fetch 1');
    const err2 = new TypeError('Failed to fetch 2');
    const err3 = new TypeError('Failed to fetch 3');
    fetchMock
      .mockRejectedValueOnce(err1)
      .mockRejectedValueOnce(err2)
      .mockRejectedValueOnce(err3);

    const promise = trackedFetch('https://example.supabase.co/rest/v1/classes');
    const handled = promise.catch((e) => e);

    await vi.advanceTimersByTimeAsync(0);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(RETRY_DELAYS_MS[0]);
    expect(fetchMock).toHaveBeenCalledTimes(2);

    await vi.advanceTimersByTimeAsync(RETRY_DELAYS_MS[1]);
    expect(fetchMock).toHaveBeenCalledTimes(3);

    const thrown = await handled;
    expect(thrown).toBe(err3);
    expect(getSnapshot()).toBe(false);
  });

  it('зависание GET вызывает abort по ATTEMPT_TIMEOUT_MS и выполняет повтор', async () => {
    const okRes = new Response('ok', { status: 200 });
    let firstSignal: AbortSignal | undefined;

    fetchMock
      .mockImplementationOnce((_input: RequestInfo | URL, init?: RequestInit) => {
        firstSignal = init?.signal ?? undefined;
        return new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            reject(new DOMException('Aborted', 'AbortError'));
          });
        });
      })
      .mockResolvedValueOnce(okRes);

    const promise = trackedFetch('https://example.supabase.co/rest/v1/sessions', {
      method: 'GET',
      headers: { apikey: 'test-key' },
    });

    await vi.advanceTimersByTimeAsync(ATTEMPT_TIMEOUT_MS);
    expect(firstSignal?.aborted).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(RETRY_DELAYS_MS[0]);
    const res = await promise;
    expect(res).toBe(okRes);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[1][1]?.headers).toEqual({ apikey: 'test-key' });
    expect(getSnapshot()).toBe(false);
  });

  it('HTTP-ответ 500 не повторяется и возвращается как есть', async () => {
    const errRes = new Response('Internal error', { status: 500 });
    fetchMock.mockResolvedValueOnce(errRes);

    const res = await trackedFetch('https://example.supabase.co/rest/v1/classes');
    expect(res).toBe(errRes);
    expect(res.status).toBe(500);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(getSnapshot()).toBe(false);
  });

  it('POST не повторяется и не получает таймаут', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    await expect(
      trackedFetch('https://example.supabase.co/rest/v1/sessions', {
        method: 'POST',
        body: JSON.stringify({ score: 1 }),
      })
    ).rejects.toThrow('Failed to fetch');
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // Зависший POST не абортится по ATTEMPT_TIMEOUT_MS
    let resolvePost!: (r: Response) => void;
    fetchMock.mockImplementationOnce(
      () =>
        new Promise<Response>((res) => {
          resolvePost = res;
        })
    );
    const postPromise = trackedFetch('https://example.supabase.co/rest/v1/sessions', {
      method: 'POST',
      body: '{}',
    });
    await vi.advanceTimersByTimeAsync(ATTEMPT_TIMEOUT_MS * 2);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    resolvePost(new Response('created', { status: 201 }));
    const created = await postPromise;
    expect(created.status).toBe(201);
  });

  it('auth-эндпоинты /auth/v1/ не повторяются и без таймаута', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    await expect(
      trackedFetch('https://example.supabase.co/auth/v1/token?grant_type=refresh_token', {
        method: 'GET',
      })
    ).rejects.toThrow('Failed to fetch');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('отмена через переданный caller signal прекращает всё без повторов', async () => {
    const caller = new AbortController();
    fetchMock.mockImplementationOnce((_input: RequestInfo | URL, init?: RequestInit) => {
      return new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          reject(new DOMException('Caller aborted', 'AbortError'));
        });
      });
    });

    const promise = trackedFetch('https://example.supabase.co/rest/v1/classes', {
      method: 'HEAD',
      signal: caller.signal,
    });
    const handled = promise.catch((e) => e);

    caller.abort();
    await vi.advanceTimersByTimeAsync(RETRY_DELAYS_MS[0] + RETRY_DELAYS_MS[1] + ATTEMPT_TIMEOUT_MS);

    const err = await handled;
    expect(err).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(getSnapshot()).toBe(false);
  });

  it('учёт slowConnection идёт на весь вызов целиком с учётом повторов', async () => {
    const okRes = new Response('ok', { status: 200 });
    fetchMock
      .mockImplementationOnce((_input: RequestInfo | URL, init?: RequestInit) => {
        return new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            reject(new DOMException('Aborted', 'AbortError'));
          });
        });
      })
      .mockResolvedValueOnce(okRes);

    const promise = trackedFetch('https://example.supabase.co/rest/v1/classes');
    await vi.advanceTimersByTimeAsync(SLOW_MS);
    // trackStart отработал на весь вызов -> slow=true до завершения повтора
    expect(getSnapshot()).toBe(true);

    await vi.advanceTimersByTimeAsync(ATTEMPT_TIMEOUT_MS - SLOW_MS + RETRY_DELAYS_MS[0]);
    const res = await promise;
    expect(res).toBe(okRes);
    expect(getSnapshot()).toBe(false);
  });
});
