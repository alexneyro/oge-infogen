export const SLOW_MS = 10000;
export const MAX_TRACK_MS = 30000;

const inFlight = new Map<number, number>();
const listeners = new Set<() => void>();

let nextId = 1;
let slow = false;
let timerId: ReturnType<typeof setTimeout> | null = null;

function emit(): void {
  for (const listener of listeners) {
    listener();
  }
}

function setSlow(nextSlow: boolean): void {
  if (slow === nextSlow) return;
  slow = nextSlow;
  emit();
}

function clearTimer(): void {
  if (timerId !== null) {
    clearTimeout(timerId);
    timerId = null;
  }
}

function evaluate(): void {
  if (inFlight.size === 0) {
    clearTimer();
    setSlow(false);
    return;
  }

  const now = Date.now();
  let hasSlow = false;
  let nextWakeAt = Infinity;

  for (const startedAt of inFlight.values()) {
    const age = now - startedAt;
    if (age >= MAX_TRACK_MS) {
      continue;
    }
    if (age >= SLOW_MS) {
      hasSlow = true;
      const expiresAt = startedAt + MAX_TRACK_MS;
      if (expiresAt < nextWakeAt) {
        nextWakeAt = expiresAt;
      }
    } else {
      const slowsAt = startedAt + SLOW_MS;
      if (slowsAt < nextWakeAt) {
        nextWakeAt = slowsAt;
      }
    }
  }

  clearTimer();
  setSlow(hasSlow);

  if (nextWakeAt !== Infinity) {
    timerId = setTimeout(evaluate, Math.max(0, nextWakeAt - now));
  }
}

export function trackStart(): number {
  const id = nextId++;
  inFlight.set(id, Date.now());
  evaluate();
  return id;
}

export function trackEnd(id: number): void {
  if (inFlight.delete(id)) {
    evaluate();
  }
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getSnapshot(): boolean {
  return slow;
}
