import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  getAssignmentRowAction,
  getAssignmentStatus,
  getAssignmentType,
} from '../assignmentUi';

describe('assignmentUi', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    // 2026-12-06T22:15:00Z = 2026-12-07 01:15 МСК
    vi.setSystemTime(new Date('2026-12-06T22:15:00Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('getAssignmentType возвращает homework по умолчанию и classwork для классной', () => {
    expect(getAssignmentType({ assignment_type: 'homework' })).toBe('homework');
    expect(getAssignmentType({ assignment_type: 'classwork' })).toBe('classwork');
    expect(getAssignmentType({ assignment_type: undefined })).toBe('homework');
    expect(getAssignmentType({ assignment_type: null })).toBe('homework');
  });

  it('getAssignmentStatus различает active, expired и closed', () => {
    expect(getAssignmentStatus({ is_active: true, due_date: null })).toBe('active');
    expect(getAssignmentStatus({ is_active: false, due_date: null })).toBe('closed');
    expect(
      getAssignmentStatus({ is_active: true, due_date: '2026-12-10T18:00:00+03:00' })
    ).toBe('active');
    expect(
      getAssignmentStatus({ is_active: true, due_date: '2026-12-05T18:00:00+03:00' })
    ).toBe('expired');
    expect(
      getAssignmentStatus({ is_active: false, due_date: '2026-12-05T18:00:00+03:00' })
    ).toBe('closed');
  });

  it('getAssignmentRowAction покрывает все состояния homework и classwork', () => {
    const now = new Date();

    // homework без срока
    expect(
      getAssignmentRowAction({ is_active: true, due_date: null, assignment_type: 'homework' }, now)
    ).toBe('close');
    expect(
      getAssignmentRowAction({ is_active: false, due_date: null, assignment_type: 'homework' }, now)
    ).toBe('open');

    // homework со сроком (активна / истекла / закрыта)
    expect(
      getAssignmentRowAction(
        { is_active: true, due_date: '2026-12-10T18:00:00+03:00', assignment_type: 'homework' },
        now
      )
    ).toBe('extend');
    expect(
      getAssignmentRowAction(
        { is_active: true, due_date: '2026-12-05T18:00:00+03:00', assignment_type: 'homework' },
        now
      )
    ).toBe('extend');
    expect(
      getAssignmentRowAction(
        { is_active: false, due_date: '2026-12-10T18:00:00+03:00', assignment_type: 'homework' },
        now
      )
    ).toBe('extend');

    // classwork до срока (активна / закрыта)
    expect(
      getAssignmentRowAction(
        { is_active: true, due_date: '2026-12-10T18:00:00+03:00', assignment_type: 'classwork' },
        now
      )
    ).toBe('close');
    expect(
      getAssignmentRowAction(
        { is_active: false, due_date: '2026-12-10T18:00:00+03:00', assignment_type: 'classwork' },
        now
      )
    ).toBe('open');

    // classwork после срока (истекла / закрыта) -> expired_dash
    expect(
      getAssignmentRowAction(
        { is_active: true, due_date: '2026-12-05T18:00:00+03:00', assignment_type: 'classwork' },
        now
      )
    ).toBe('expired_dash');
    expect(
      getAssignmentRowAction(
        { is_active: false, due_date: '2026-12-05T18:00:00+03:00', assignment_type: 'classwork' },
        now
      )
    ).toBe('expired_dash');

    // classwork с due_date === null -> close / open
    expect(
      getAssignmentRowAction({ is_active: true, due_date: null, assignment_type: 'classwork' }, now)
    ).toBe('close');
    expect(
      getAssignmentRowAction({ is_active: false, due_date: null, assignment_type: 'classwork' }, now)
    ).toBe('open');
  });
});
