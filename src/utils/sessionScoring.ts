import { decodeSetShort, buildSet } from '../set';
import { parseUserAnswer as parseUserAnswer14 } from '../tasks/task14';
import { parseUserAnswer16 } from '../tasks/task16';
import { scorePosition } from './scoring';
import {
  extractUserAnswersMap,
  formatUnscoredTasksLabel,
  type UnifiedAnswerEntry,
} from './sessionAnswers';

export interface ScoredSessionResult {
  ok: boolean;
  score: number;
  maxScore: number;
  answers: Record<string, UnifiedAnswerEntry>;
  skippedSelfCheckTasks: string[];
  noteLabel: string | null;
}

/**
 * Pure deferred client-side scoring for completed sessions with needs_scoring = true.
 * - Decodes setCode -> buildSet(cfg) -> evaluates each position via scorePosition.
 * - Never executes Pyodide for task 16: relies on parseUserAnswer16 header if checked,
 *   or scores 0 and marks "№ 16" if code is present without test results.
 * - For task 14: if numeric parts were entered without diagram self-check flag, marks "№ 14".
 */
export function scoreSessionFromAnswers(params: {
  setCode: string | null | undefined;
  rawAnswers: Record<string, unknown> | null | undefined;
}): ScoredSessionResult {
  const { setCode, rawAnswers } = params;
  if (!setCode || typeof setCode !== 'string' || !setCode.trim()) {
    return {
      ok: false,
      score: 0,
      maxScore: 0,
      answers: {},
      skippedSelfCheckTasks: [],
      noteLabel: null,
    };
  }

  let cfg: ReturnType<typeof decodeSetShort> = null;
  try {
    cfg = decodeSetShort(setCode.trim());
  } catch {
    cfg = null;
  }

  if (!cfg) {
    return {
      ok: false,
      score: 0,
      maxScore: 0,
      answers: {},
      skippedSelfCheckTasks: [],
      noteLabel: null,
    };
  }

  const { entries } = buildSet(cfg);
  const extracted = extractUserAnswersMap(rawAnswers);

  const answers: Record<string, UnifiedAnswerEntry> = {};
  const skippedSelfCheckTasks: string[] = [];
  let totalScore = 0;
  let totalMaxScore = 0;

  for (const entry of entries) {
    const userAnswer = extracted[entry.position] ?? '';
    const res = scorePosition(entry.taskId, entry.taskData, userAnswer);
    totalScore += res.score;
    totalMaxScore += res.maxScore;

    let unscoredSelfCheck = false;

    if (entry.taskId === 16 && userAnswer.trim() !== '') {
      const parsed16 = parseUserAnswer16(userAnswer);
      if (parsed16.code.trim() !== '' && parsed16.score < 0) {
        unscoredSelfCheck = true;
        if (!skippedSelfCheckTasks.includes('№ 16')) {
          skippedSelfCheckTasks.push('№ 16');
        }
      }
    } else if (entry.taskId === 14 && userAnswer.trim() !== '') {
      const [u1, u2, flag] = parseUserAnswer14(userAnswer);
      if ((u1.trim() !== '' || u2.trim() !== '') && flag !== '1') {
        unscoredSelfCheck = true;
        if (!skippedSelfCheckTasks.includes('№ 14')) {
          skippedSelfCheckTasks.push('№ 14');
        }
      }
    }

    answers[String(entry.position)] = {
      answer: userAnswer,
      correct: res.passed,
      score: res.score,
      maxScore: res.maxScore,
      taskId: entry.taskId,
      ...(unscoredSelfCheck ? { unscoredSelfCheck: true } : {}),
    };
  }

  return {
    ok: true,
    score: totalScore,
    maxScore: totalMaxScore,
    answers,
    skippedSelfCheckTasks,
    noteLabel: formatUnscoredTasksLabel(skippedSelfCheckTasks),
  };
}
