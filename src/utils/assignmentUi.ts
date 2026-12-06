export type AssignmentStatus = 'active' | 'expired' | 'closed';
export type AssignmentTypeValue = 'homework' | 'classwork';
export type AssignmentRowAction = 'close' | 'open' | 'extend' | 'expired_dash';

export function getAssignmentStatus(
  a: { is_active: boolean; due_date: string | null },
  now: Date = new Date()
): AssignmentStatus {
  if (!a.is_active) return 'closed';
  if (a.due_date && now > new Date(a.due_date)) return 'expired';
  return 'active';
}

export function getAssignmentType(a: {
  assignment_type?: 'homework' | 'classwork' | null;
}): AssignmentTypeValue {
  return a.assignment_type || 'homework';
}

export function getAssignmentRowAction(
  a: {
    is_active: boolean;
    due_date: string | null;
    assignment_type?: 'homework' | 'classwork' | null;
  },
  now: Date = new Date()
): AssignmentRowAction {
  const isClasswork = getAssignmentType(a) === 'classwork';
  const isDueExpired = Boolean(a.due_date && now > new Date(a.due_date));

  if (isClasswork) {
    if (isDueExpired) return 'expired_dash';
    return a.is_active ? 'close' : 'open';
  }

  if (a.due_date === null) {
    return a.is_active ? 'close' : 'open';
  }

  return 'extend';
}
