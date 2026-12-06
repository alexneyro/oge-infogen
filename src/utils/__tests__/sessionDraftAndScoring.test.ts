import { describe, it, expect, beforeEach } from 'vitest';
import { encodeSetShort, decodeSetShort, buildSet } from '../../set';
import { encodeUserAnswer16 } from '../../tasks/task16';
import { getAnswerKey } from '../answerKey';
import {
  buildDraftAnswersMap,
  buildReviewEntriesFromAnswers,
  extractUserAnswersMap,
  formatAnswerForExport,
  formatAnswerForReview,
  getUnscoredTasksNote,
  hasNonEmptyAnswers,
} from '../sessionAnswers';
import { scoreSessionFromAnswers } from '../sessionScoring';
import { decideAssignmentOpenAction } from '../assignmentLaunchDecision';
import {
  PENDING_ASSIGNMENT_STORAGE_KEYS,
  clearPendingAssignmentStorage,
  loadLocalDraft,
  pickNewerDraft,
  saveLocalDraft,
  savePendingAssignmentStorage,
  readPendingAssignmentStorage,
} from '../../lib/pendingAssignmentStorage';

function makeSampleSetCode() {
  return encodeSetShort({
    seed: '12345',
    title: 'Тестовый набор',
    slots: [
      { taskId: 1, n1: 1, n2: 0, n3: 0, nR: 0 },
      { taskId: 2, n1: 1, n2: 0, n3: 0, nR: 0 },
      { taskId: 14, n1: 1, n2: 0, n3: 0, nR: 0 },
      { taskId: 16, n1: 1, n2: 0, n3: 0, nR: 0 },
    ],
  });
}

describe('sessionAnswers', () => {
  it('buildDraftAnswersMap фильтрует пустые ответы (в т.ч. пустые task14 и task16) и сохраняет taskId', () => {
    const empty16 = encodeUserAnswer16(0, 2, 'auto', 'python', '   ');
    const draft = buildDraftAnswersMap(
      {
        1: '42',
        2: '   ',
        3: '||0', // пустой task14
        4: empty16, // пустой task16 без кода
      },
      { 1: 1, 2: 2, 3: 14, 4: 16 }
    );

    expect(Object.keys(draft)).toEqual(['1']);
    expect(draft['1']).toEqual({ answer: '42', taskId: 1 });
  });

  it('extractUserAnswersMap и hasNonEmptyAnswers поддерживают и новый объектный формат, и старый плоский формат', () => {
    const unified = {
      '1': { answer: '42', taskId: 1 },
      '2': { answer: '', taskId: 2 },
    };
    const legacyFlat = {
      '1': '42',
      '2': 108,
    };

    expect(extractUserAnswersMap(unified)).toEqual({ 1: '42' });
    expect(extractUserAnswersMap(legacyFlat)).toEqual({ 1: '42', 2: '108' });
    expect(hasNonEmptyAnswers(unified)).toBe(true);
    expect(hasNonEmptyAnswers(legacyFlat)).toBe(true);
    expect(hasNonEmptyAnswers({ '1': { answer: '  ', taskId: 1 } })).toBe(false);
    expect(hasNonEmptyAnswers({ '3': { answer: '||0', taskId: 14 } })).toBe(false);
    expect(
      hasNonEmptyAnswers({ '4': { answer: encodeUserAnswer16(-1, 2, 'self', 'pascal', ''), taskId: 16 } })
    ).toBe(false);
  });

  it('buildReviewEntriesFromAnswers восстанавливает номера заданий и эталоны для старых плоских и частичных черновиков', () => {
    const setCode = makeSampleSetCode();
    const decodedCfg = decodeSetShort(setCode)!;
    const built = buildSet(decodedCfg).entries;
    const expected1 = getAnswerKey(built[0].taskId, built[0].taskData).display;

    const entries = buildReviewEntriesFromAnswers({ '1': '999' }, setCode);
    expect(entries).toHaveLength(4);
    expect(entries[0]).toMatchObject({
      position: 1,
      taskId: 1,
      userAnswer: '999',
      expectedDisplay: expected1,
      score: null,
      correct: null,
    });
    expect(entries[1]).toMatchObject({
      position: 2,
      taskId: 2,
      userAnswer: '',
      score: null,
    });
  });

  it('formatAnswerForReview разбирает № 16 (python auto, self, score -1, пустой код) и не меняет обычные ответы', () => {
    const pyAuto = formatAnswerForReview(
      16,
      encodeUserAnswer16(1, 2, 'auto', 'python', 'n = int(input())\nprint(n)')
    );
    expect(pyAuto).toEqual({
      text: 'n = int(input())\nprint(n)',
      meta: 'Python · автопроверка 1/2',
      isCode: true,
    });

    const pasSelf = formatAnswerForReview(
      16,
      encodeUserAnswer16(2, 2, 'self', 'pascal', 'begin\nend.')
    );
    expect(pasSelf).toEqual({
      text: 'begin\nend.',
      meta: 'Паскаль · самооценка ученика 2/2',
      isCode: true,
    });

    const cppUnchecked = formatAnswerForReview(
      16,
      encodeUserAnswer16(-1, 2, 'self', 'cpp', 'int main() {}')
    );
    expect(cppUnchecked).toEqual({
      text: 'int main() {}',
      meta: 'С++ · не проверено',
      isCode: true,
    });

    const emptyCode = formatAnswerForReview(
      16,
      encodeUserAnswer16(0, 2, 'auto', 'python', '   \n  ')
    );
    expect(emptyCode.text).toBe('');
    expect(emptyCode.isCode).toBe(true);

    const regular = formatAnswerForReview(1, '42');
    expect(regular).toEqual({
      text: '42',
      meta: null,
      isCode: false,
    });
  });

  it('formatAnswerForExport извлекает только код № 16 с сохранением отступов/табов/пустых строк, не меняет № 14 и обрезает свыше 30000 символов', () => {
    const codeWithCRLF =
      'def solve():\r\n    x = 1\r\n        y = x + 1\r\n\r\n\treturn y\r\n';
    const expectedCode = 'def solve():\n    x = 1\n        y = x + 1\n\n\treturn y';
    const raw16 = encodeUserAnswer16(2, 2, 'auto', 'python', codeWithCRLF);

    expect(formatAnswerForExport(16, raw16)).toBe(expectedCode);
    // Определяется также по маркеру @@CODE@@ при неизвестном taskId
    expect(formatAnswerForExport(0, raw16)).toBe(expectedCode);

    // № 14 и обычные ответы не изменяются
    expect(formatAnswerForExport(14, '12|34|1')).toBe('12|34|1');
    expect(formatAnswerForExport(1, '42')).toBe('42');

    // Длинный код обрезается до <= 30000 с припиской «… (обрезано)»
    const hugeCode = 'x = 1\n'.repeat(6000); // > 30000 символов
    const exportedHuge = formatAnswerForExport(
      16,
      encodeUserAnswer16(0, 2, 'auto', 'python', hugeCode)
    );
    expect(exportedHuge.length).toBeLessThanOrEqual(30000);
    expect(exportedHuge.endsWith('… (обрезано)')).toBe(true);
  });
});

describe('sessionScoring', () => {
  it('пересчитывает баллы по setCode для обычных и legacy-плоских ответов', () => {
    const setCode = makeSampleSetCode();
    const entries = buildSet(decodeSetShort(setCode)!).entries;
    const ans1 = getAnswerKey(entries[0].taskId, entries[0].taskData).display;

    const result = scoreSessionFromAnswers({
      setCode,
      rawAnswers: { '1': ans1, '2': 'wrong' },
    });

    expect(result.ok).toBe(true);
    expect(result.score).toBe(1);
    expect(result.maxScore).toBe(7); // 1 + 1 + 3 + 2
    expect(result.answers['1'].correct).toBe(true);
    expect(result.answers['1'].score).toBe(1);
    expect(result.answers['2'].correct).toBe(false);
    expect(result.noteLabel).toBeNull();
  });

  it('не запускает Pyodide для № 16 без заголовка прогона, ставит 0 и помечает «баллы без № 16», но сохраняет готовый балл с заголовком', () => {
    const setCode = makeSampleSetCode();

    const unchecked = scoreSessionFromAnswers({
      setCode,
      rawAnswers: {
        '3': { answer: '12||0', taskId: 14 },
        '4': { answer: encodeUserAnswer16(-1, 2, 'self', 'python', 'print(42)'), taskId: 16 },
      },
    });

    expect(unchecked.ok).toBe(true);
    expect(unchecked.answers['4'].score).toBe(0);
    expect(unchecked.answers['4'].unscoredSelfCheck).toBe(true);
    expect(unchecked.answers['3'].unscoredSelfCheck).toBe(true);
    expect(unchecked.noteLabel).toBe('баллы без № 14/№ 16');
    expect(getUnscoredTasksNote(unchecked.answers)).toBe('баллы без № 14/№ 16');

    const checked16 = scoreSessionFromAnswers({
      setCode,
      rawAnswers: {
        '4': { answer: encodeUserAnswer16(2, 2, 'auto', 'python', 'print(42)'), taskId: 16 },
      },
    });
    expect(checked16.ok).toBe(true);
    expect(checked16.answers['4'].score).toBe(2);
    expect(checked16.answers['4'].correct).toBe(true);
    expect(checked16.answers['4'].unscoredSelfCheck).toBeUndefined();
    expect(checked16.noteLabel).toBeNull();
  });
});

describe('assignmentLaunchDecision', () => {
  const baseAssignment = {
    id: 'assign-1',
    is_active: true,
    due_date: '2026-12-10T10:00:00Z',
    max_attempts: 1,
  };

  it('max_attempts учитывает только completed, а незавершённая попытка открывается в resume', () => {
    const decision = decideAssignmentOpenAction({
      assignment: baseAssignment,
      sessions: [{ id: 's-draft', status: 'in_progress', updated_at: '2026-12-05T10:00:00Z' }],
      nowMs: Date.parse('2026-12-05T12:00:00Z'),
    });
    expect(decision.action).toBe('resume');
    expect(decision.completedCount).toBe(0);
    expect(decision.latestInProgress?.id).toBe('s-draft');

    const blocked = decideAssignmentOpenAction({
      assignment: baseAssignment,
      sessions: [{ id: 's-done', status: 'completed', updated_at: '2026-12-05T10:00:00Z' }],
      nowMs: Date.parse('2026-12-05T12:00:00Z'),
    });
    expect(blocked.action).toBe('limit_reached');
  });

  it('при просрочке закрывает черновик и для классной работы тоже, а при продлении срока разблокирует', () => {
    const expiredWithDraft = decideAssignmentOpenAction({
      assignment: baseAssignment,
      sessions: [{ id: 's-draft', status: 'in_progress', updated_at: '2026-12-09T10:00:00Z' }],
      nowMs: Date.parse('2026-12-11T10:00:00Z'),
    });
    expect(expiredWithDraft.action).toBe('expired_close_draft');

    const extended = decideAssignmentOpenAction({
      assignment: { ...baseAssignment, due_date: '2026-12-15T10:00:00Z' },
      sessions: [{ id: 's-draft', status: 'completed', updated_at: '2026-12-11T10:00:00Z' }],
      nowMs: Date.parse('2026-12-12T10:00:00Z'),
    });
    const extendedMoreAttempts = decideAssignmentOpenAction({
      assignment: { ...baseAssignment, max_attempts: 2, due_date: '2026-12-15T10:00:00Z' },
      sessions: [{ id: 's-draft', status: 'completed', updated_at: '2026-12-11T10:00:00Z' }],
      nowMs: Date.parse('2026-12-12T10:00:00Z'),
    });
    expect(extended.action).toBe('limit_reached');
    expect(extendedMoreAttempts.action).toBe('new');
  });
});

describe('pendingAssignmentStorage & local draft timestamp arbitration', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('clearPendingAssignmentStorage удаляет все pending-ключи и не трогает localDraft и variant v2', () => {
    savePendingAssignmentStorage({
      code: 'ABC',
      title: 'ДЗ 1',
      assignmentId: 'a1',
      hideReview: true,
      assignmentType: 'classwork',
      classId: 'c1',
    });
    localStorage.setItem('oge:variant:v2:u1', JSON.stringify({ code: 'V1' }));

    const restored = readPendingAssignmentStorage();
    expect(restored.assignmentId).toBe('a1');
    expect(restored.classId).toBe('c1');
    expect(restored.assignmentType).toBe('classwork');

    clearPendingAssignmentStorage();
    for (const k of PENDING_ASSIGNMENT_STORAGE_KEYS) {
      expect(localStorage.getItem(k)).toBeNull();
    }
    expect(localStorage.getItem('oge:variant:v2:u1')).not.toBeNull();
  });

  it('pickNewerDraft выбирает более свежую версию по updatedAt между localDraft и сервером', () => {
    saveLocalDraft({
      sessionId: 's1',
      assignmentId: 'a1',
      userId: 'u1',
      answers: { '1': { answer: 'local-newer', taskId: 1 } },
      timeSpentSeconds: 95,
      updatedAt: '2026-12-05T10:05:00.000Z',
    });
    const local = loadLocalDraft('u1', 'a1');

    const localWins = pickNewerDraft({
      local,
      serverUpdatedAt: '2026-12-05T10:04:00.000Z',
      serverAnswers: { '1': { answer: 'server-older', taskId: 1 } },
      serverTimeSpentSeconds: 60,
    });
    expect(localWins.source).toBe('local');
    expect(localWins.timeSpentSeconds).toBe(95);

    const serverWins = pickNewerDraft({
      local,
      serverUpdatedAt: '2026-12-05T10:06:00.000Z',
      serverAnswers: { '1': { answer: 'server-newer', taskId: 1 } },
      serverTimeSpentSeconds: 120,
    });
    expect(serverWins.source).toBe('server');
    expect(serverWins.timeSpentSeconds).toBe(120);
  });
});
