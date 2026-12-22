import { createClient } from '@supabase/supabase-js'
import type { Database } from './database.types'
import { trackStart, trackEnd } from './slowConnection'

export const READ_RETRY_ENABLED = true
export const ATTEMPT_TIMEOUT_MS = 12000
export const RETRIES = 2
export const RETRY_DELAYS_MS = [300, 800] as const

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables')
}

function getRequestUrl(input: RequestInfo | URL): string {
  if (typeof input === 'string') return input
  if (input instanceof URL) return input.href
  return input.url
}

function getRequestMethod(input: RequestInfo | URL, init?: RequestInit): string {
  if (init?.method) return init.method.toUpperCase()
  if (typeof Request !== 'undefined' && input instanceof Request) {
    return input.method.toUpperCase()
  }
  return 'GET'
}

function getCallerSignal(input: RequestInfo | URL, init?: RequestInit): AbortSignal | undefined {
  if (init?.signal) return init.signal
  if (typeof Request !== 'undefined' && input instanceof Request) {
    return input.signal
  }
  return undefined
}

function createAbortError(reason?: unknown): Error {
  if (reason instanceof Error) return reason
  if (typeof DOMException !== 'undefined') {
    return new DOMException('The operation was aborted.', 'AbortError')
  }
  const err = new Error('The operation was aborted.')
  err.name = 'AbortError'
  return err
}

function callBaseFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  return typeof window !== 'undefined' ? window.fetch(input, init) : fetch(input, init)
}

function buildAttemptArgs(
  input: RequestInfo | URL,
  init: RequestInit | undefined,
  signal: AbortSignal
): [RequestInfo | URL, RequestInit] {
  if (typeof Request !== 'undefined' && input instanceof Request) {
    const reqInit: RequestInit = {
      method: input.method,
      headers: input.headers,
      credentials: input.credentials,
      mode: input.mode,
      cache: input.cache,
      redirect: input.redirect,
      referrer: input.referrer,
      referrerPolicy: input.referrerPolicy,
      integrity: input.integrity,
      ...init,
      signal,
    }
    return [new Request(input.url, reqInit), { signal }]
  }
  return [input, { ...init, signal }]
}

function sleepWithAbort(ms: number, signal?: AbortSignal): Promise<void> {
  if (signal?.aborted) {
    return Promise.reject(createAbortError(signal.reason))
  }
  return new Promise<void>((resolve, reject) => {
    const onAbort = () => {
      clearTimeout(tid)
      reject(createAbortError(signal?.reason))
    }
    const tid = setTimeout(() => {
      if (signal) {
        signal.removeEventListener('abort', onAbort)
      }
      resolve()
    }, ms)
    if (signal) {
      signal.addEventListener('abort', onAbort, { once: true })
    }
  })
}

export const trackedFetch: typeof fetch = async (input, init) => {
  const id = trackStart()
  try {
    const method = getRequestMethod(input, init)
    const url = getRequestUrl(input)
    const shouldRetryRead =
      READ_RETRY_ENABLED &&
      (method === 'GET' || method === 'HEAD') &&
      !url.includes('/auth/v1/')

    if (!shouldRetryRead) {
      return await callBaseFetch(input, init)
    }

    const callerSignal = getCallerSignal(input, init)
    if (callerSignal?.aborted) {
      return await callBaseFetch(input, init)
    }

    const maxAttempts = 1 + RETRIES
    let lastError: unknown

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const controller = new AbortController()
      let timedOut = false
      const onCallerAbort = () => {
        controller.abort(callerSignal?.reason)
      }
      if (callerSignal) {
        callerSignal.addEventListener('abort', onCallerAbort, { once: true })
      }
      const timeoutId = setTimeout(() => {
        timedOut = true
        controller.abort()
      }, ATTEMPT_TIMEOUT_MS)

      try {
        const [attemptInput, attemptInit] = buildAttemptArgs(input, init, controller.signal)
        return await callBaseFetch(attemptInput, attemptInit)
      } catch (err) {
        lastError = err
        if (callerSignal?.aborted) {
          throw err
        }
        const isRetryable = timedOut || err instanceof TypeError
        const hasMoreAttempts = attempt < maxAttempts - 1
        if (!isRetryable || !hasMoreAttempts) {
          throw err
        }
      } finally {
        clearTimeout(timeoutId)
        if (callerSignal) {
          callerSignal.removeEventListener('abort', onCallerAbort)
        }
      }

      const delayMs = RETRY_DELAYS_MS[attempt] ?? RETRY_DELAYS_MS[RETRY_DELAYS_MS.length - 1]
      await sleepWithAbort(delayMs, callerSignal)
    }

    throw lastError
  } finally {
    trackEnd(id)
  }
}

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  global: {
    fetch: trackedFetch,
  },
})
