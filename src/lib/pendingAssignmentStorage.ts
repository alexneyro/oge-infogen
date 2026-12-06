export const PENDING_ASSIGNMENT_STORAGE_KEYS = [
  'pendingSetCode',
  'pendingAssignmentCode',
  'pendingAssignmentTitle',
  'pendingAssignmentId',
  'pendingAssignmentHideReview',
  'pendingAssignmentType',
  'pendingClassId',
] as const;

export interface PendingAssignmentMeta {
  code: string;
  title: string;
  assignmentId: string;
  hideReview: boolean;
  assignmentType: 'homework' | 'classwork';
  classId?: string | null;
}

export const DRAFT_STORAGE_PREFIX = 'oge:draft:v1:';
export const VARIANT_LOCAL_PREFIX = 'oge:variant:v2:';
export const LEGACY_VARIANT_SESSION_KEY = 'oge:variant:v1';

export interface LocalDraftRecord {
  version: 1;
  sessionId?: string | null;
  assignmentId: string;
  userId: string;
  answers: Record<string, unknown>;
  timeSpentSeconds: number;
  updatedAt: string;
  dirty?: boolean;
}

export function savePendingAssignmentStorage(meta: PendingAssignmentMeta): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem('pendingSetCode', meta.code);
    localStorage.setItem('pendingAssignmentCode', meta.code);
    localStorage.setItem('pendingAssignmentTitle', meta.title);
    localStorage.setItem('pendingAssignmentId', meta.assignmentId);
    localStorage.setItem('pendingAssignmentHideReview', String(meta.hideReview));
    localStorage.setItem('pendingAssignmentType', meta.assignmentType);
    if (meta.classId) {
      localStorage.setItem('pendingClassId', meta.classId);
    } else {
      localStorage.removeItem('pendingClassId');
    }
  } catch {
    // ignore storage errors (private mode / quota)
  }
}

export function readPendingAssignmentStorage(): Partial<PendingAssignmentMeta> {
  try {
    if (typeof localStorage === 'undefined') return {};
    const code =
      localStorage.getItem('pendingAssignmentCode') ||
      localStorage.getItem('pendingSetCode') ||
      undefined;
    const title = localStorage.getItem('pendingAssignmentTitle') || undefined;
    const assignmentId = localStorage.getItem('pendingAssignmentId') || undefined;
    const hideReviewRaw = localStorage.getItem('pendingAssignmentHideReview');
    const typeRaw = localStorage.getItem('pendingAssignmentType');
    const classId = localStorage.getItem('pendingClassId');
    return {
      code,
      title,
      assignmentId,
      hideReview: hideReviewRaw === 'true',
      assignmentType: typeRaw === 'classwork' ? 'classwork' : 'homework',
      classId,
    };
  } catch {
    return {};
  }
}

export function clearPendingAssignmentStorage(): void {
  try {
    if (typeof localStorage === 'undefined') return;
    for (const key of PENDING_ASSIGNMENT_STORAGE_KEYS) {
      localStorage.removeItem(key);
    }
  } catch {
    // ignore storage errors
  }
}

export function getDraftStorageKey(userId: string, assignmentId: string): string {
  return `${DRAFT_STORAGE_PREFIX}${userId}:${assignmentId}`;
}

export function loadLocalDraft(userId: string, assignmentId: string): LocalDraftRecord | null {
  try {
    if (typeof localStorage === 'undefined' || !userId || !assignmentId) return null;
    const raw = localStorage.getItem(getDraftStorageKey(userId, assignmentId));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      parsed.version === 1 &&
      parsed.userId === userId &&
      parsed.assignmentId === assignmentId &&
      parsed.answers &&
      typeof parsed.answers === 'object' &&
      typeof parsed.updatedAt === 'string'
    ) {
      return {
        version: 1,
        sessionId: typeof parsed.sessionId === 'string' ? parsed.sessionId : null,
        assignmentId: parsed.assignmentId,
        userId: parsed.userId,
        answers: parsed.answers,
        timeSpentSeconds:
          typeof parsed.timeSpentSeconds === 'number' && Number.isFinite(parsed.timeSpentSeconds)
            ? Math.max(0, Math.floor(parsed.timeSpentSeconds))
            : 0,
        updatedAt: parsed.updatedAt,
        dirty: Boolean(parsed.dirty),
      };
    }
  } catch {
    // ignore corrupted local draft
  }
  return null;
}

export function saveLocalDraft(record: Omit<LocalDraftRecord, 'version'>): void {
  try {
    if (typeof localStorage === 'undefined' || !record.userId || !record.assignmentId) return;
    const payload: LocalDraftRecord = {
      version: 1,
      sessionId: record.sessionId ?? null,
      assignmentId: record.assignmentId,
      userId: record.userId,
      answers: record.answers ?? {},
      timeSpentSeconds: Math.max(0, Math.floor(record.timeSpentSeconds || 0)),
      updatedAt: record.updatedAt || new Date().toISOString(),
      dirty: Boolean(record.dirty),
    };
    localStorage.setItem(getDraftStorageKey(record.userId, record.assignmentId), JSON.stringify(payload));
  } catch {
    // ignore quota errors
  }
}

export function clearLocalDraft(userId: string, assignmentId: string): void {
  try {
    if (typeof localStorage === 'undefined' || !userId || !assignmentId) return;
    localStorage.removeItem(getDraftStorageKey(userId, assignmentId));
  } catch {
    // ignore storage errors
  }
}

export function listLocalDraftsForUser(userId: string): LocalDraftRecord[] {
  const result: LocalDraftRecord[] = [];
  try {
    if (typeof localStorage === 'undefined' || !userId) return result;
    const prefix = `${DRAFT_STORAGE_PREFIX}${userId}:`;
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || !k.startsWith(prefix)) continue;
      const assignmentId = k.slice(prefix.length);
      const rec = loadLocalDraft(userId, assignmentId);
      if (rec) result.push(rec);
    }
  } catch {
    // ignore storage errors
  }
  return result;
}

export function clearAllLocalDraftsForUser(userId?: string | null): void {
  try {
    if (typeof localStorage === 'undefined') return;
    const prefix = userId ? `${DRAFT_STORAGE_PREFIX}${userId}:` : DRAFT_STORAGE_PREFIX;
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(prefix)) {
        keysToRemove.push(k);
      }
    }
    for (const k of keysToRemove) {
      localStorage.removeItem(k);
    }
  } catch {
    // ignore storage errors
  }
}

export function clearSyncedLocalDraftsForUser(userId?: string | null): void {
  try {
    if (typeof localStorage === 'undefined') return;
    const prefix = userId ? `${DRAFT_STORAGE_PREFIX}${userId}:` : DRAFT_STORAGE_PREFIX;
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || !k.startsWith(prefix)) continue;
      const raw = localStorage.getItem(k);
      if (!raw) {
        keysToRemove.push(k);
        continue;
      }
      try {
        const parsed = JSON.parse(raw);
        if (!parsed || parsed.dirty !== true) {
          keysToRemove.push(k);
        }
      } catch {
        keysToRemove.push(k);
      }
    }
    for (const k of keysToRemove) {
      localStorage.removeItem(k);
    }
  } catch {
    // ignore storage errors
  }
}

function hasAnyEntry(obj: Record<string, unknown> | null | undefined): boolean {
  if (!obj || typeof obj !== 'object') return false;
  for (const val of Object.values(obj)) {
    if (typeof val === 'string') {
      if (val.trim() !== '') return true;
    } else if (val && typeof val === 'object') {
      const rawAns = (val as { answer?: unknown }).answer;
      if (rawAns !== undefined && rawAns !== null && String(rawAns).trim() !== '') {
        return true;
      }
    }
  }
  return false;
}

export function pickNewerDraft(params: {
  local: LocalDraftRecord | null;
  serverUpdatedAt?: string | null;
  serverAnswers?: Record<string, unknown> | null;
  serverTimeSpentSeconds?: number | null;
}): {
  source: 'local' | 'server';
  answers: Record<string, unknown>;
  timeSpentSeconds: number;
  updatedAt: string | null;
} {
  const { local, serverUpdatedAt, serverAnswers, serverTimeSpentSeconds } = params;
  const safeServerAnswers =
    serverAnswers && typeof serverAnswers === 'object' ? serverAnswers : {};
  const safeServerTime =
    typeof serverTimeSpentSeconds === 'number' && Number.isFinite(serverTimeSpentSeconds)
      ? Math.max(0, Math.floor(serverTimeSpentSeconds))
      : 0;

  if (!local) {
    return {
      source: 'server',
      answers: safeServerAnswers,
      timeSpentSeconds: safeServerTime,
      updatedAt: serverUpdatedAt ?? null,
    };
  }

  const localMs = Date.parse(local.updatedAt);
  const serverMs = serverUpdatedAt ? Date.parse(serverUpdatedAt) : NaN;

  if (Number.isFinite(localMs) && (!Number.isFinite(serverMs) || localMs > serverMs)) {
    return {
      source: 'local',
      answers: local.answers,
      timeSpentSeconds: local.timeSpentSeconds,
      updatedAt: local.updatedAt,
    };
  }

  if (
    Number.isFinite(localMs) &&
    Number.isFinite(serverMs) &&
    localMs === serverMs &&
    !hasAnyEntry(safeServerAnswers) &&
    hasAnyEntry(local.answers)
  ) {
    return {
      source: 'local',
      answers: local.answers,
      timeSpentSeconds: local.timeSpentSeconds,
      updatedAt: local.updatedAt,
    };
  }

  return {
    source: 'server',
    answers: safeServerAnswers,
    timeSpentSeconds: safeServerTime,
    updatedAt: serverUpdatedAt ?? null,
  };
}

export function getVariantStorageKey(userId?: string | null): string {
  return `${VARIANT_LOCAL_PREFIX}${userId || 'anon'}`;
}

export function clearVariantStorageForUser(userId?: string | null): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(getVariantStorageKey(userId));
    }
  } catch {
    // ignore storage errors
  }
}

export function clearAllVariantStorage(): void {
  try {
    if (typeof localStorage !== 'undefined') {
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(VARIANT_LOCAL_PREFIX)) {
          keysToRemove.push(k);
        }
      }
      for (const k of keysToRemove) {
        localStorage.removeItem(k);
      }
    }
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.removeItem(LEGACY_VARIANT_SESSION_KEY);
    }
  } catch {
    // ignore storage errors
  }
}
