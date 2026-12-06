export interface LaunchDecisionAssignment {
  id: string;
  is_active: boolean;
  due_date: string | null;
  max_attempts: number | null;
}

export interface LaunchDecisionSession {
  id: string;
  status: 'completed' | 'in_progress';
  created_at?: string | null;
  updated_at?: string | null;
  answers?: Record<string, unknown> | null;
  time_spent_seconds?: number | null;
}

export type AssignmentOpenAction =
  | 'closed'
  | 'expired_close_draft'
  | 'expired_blocked'
  | 'limit_reached'
  | 'resume'
  | 'new';

export interface AssignmentLaunchDecision {
  action: AssignmentOpenAction;
  completedCount: number;
  latestInProgress: LaunchDecisionSession | null;
  isExpired: boolean;
}

export function countCompletedAttempts(sessions: LaunchDecisionSession[]): number {
  return sessions.filter((s) => s.status === 'completed').length;
}

function getSessionTimestampMs(s: LaunchDecisionSession): number {
  const updatedMs = s.updated_at ? Date.parse(s.updated_at) : NaN;
  if (Number.isFinite(updatedMs)) return updatedMs;
  const createdMs = s.created_at ? Date.parse(s.created_at) : NaN;
  if (Number.isFinite(createdMs)) return createdMs;
  return 0;
}

export function getNewestInProgressSession<T extends LaunchDecisionSession>(sessions: T[]): T | null {
  const drafts = sessions.filter((s) => s.status === 'in_progress');
  if (drafts.length === 0) return null;
  return [...drafts].sort((a, b) => getSessionTimestampMs(b) - getSessionTimestampMs(a))[0];
}

export function isAssignmentExpired(dueDate: string | null | undefined, nowMs: number = Date.now()): boolean {
  if (!dueDate) return false;
  const dueMs = Date.parse(dueDate);
  if (!Number.isFinite(dueMs)) return false;
  return nowMs > dueMs;
}

export function decideAssignmentOpenAction(params: {
  assignment: LaunchDecisionAssignment;
  sessions: LaunchDecisionSession[];
  nowMs?: number;
}): AssignmentLaunchDecision {
  const { assignment, sessions, nowMs = Date.now() } = params;
  const completedCount = countCompletedAttempts(sessions);
  const latestInProgress = getNewestInProgressSession(sessions);
  const isExpired = isAssignmentExpired(assignment.due_date, nowMs);

  if (!assignment.is_active) {
    return {
      action: 'closed',
      completedCount,
      latestInProgress,
      isExpired,
    };
  }

  // Просрочка закрывает незавершённую попытку независимо от типа работы (homework и classwork)
  if (isExpired) {
    return {
      action: latestInProgress ? 'expired_close_draft' : 'expired_blocked',
      completedCount,
      latestInProgress,
      isExpired: true,
    };
  }

  // Незавершённую попытку можно возобновить даже при достижении лимита,
  // т.к. max_attempts считает только завершённые (status === 'completed') попытки.
  if (latestInProgress) {
    return {
      action: 'resume',
      completedCount,
      latestInProgress,
      isExpired: false,
    };
  }

  if (assignment.max_attempts !== null && completedCount >= assignment.max_attempts) {
    return {
      action: 'limit_reached',
      completedCount,
      latestInProgress: null,
      isExpired: false,
    };
  }

  return {
    action: 'new',
    completedCount,
    latestInProgress: null,
    isExpired: false,
  };
}
