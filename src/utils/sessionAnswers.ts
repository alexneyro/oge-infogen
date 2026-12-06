import { decodeSetShort, buildSet, type SetEntry } from '../set';
import { getTaskById } from '../tasks';
import { parseUserAnswer as parseUserAnswer14 } from '../tasks/task14';
import { parseUserAnswer16 } from '../tasks/task16';
import { getAnswerKey } from './answerKey';

export interface UnifiedAnswerEntry {
  answer: string;
  taskId?: number;
  correct?: boolean;
  score?: number;
  maxScore?: number;
  unscoredSelfCheck?: boolean;
}

export interface ReviewEntry {
  position: number;
  taskId: number;
  userAnswer: string;
  correct: boolean | null;
  score: number | null;
  maxScore: number | null;
  expectedDisplay: string;
  taskData: unknown;
}

export interface FormattedReviewAnswer {
  text: string;
  meta: string | null;
  isCode: boolean;
}

const LANG_LABELS_16: Record<string, string> = {
  python: 'Python',
  pascal: 'Паскаль',
  cpp: 'С++',
};

export function formatAnswerForReview(
  taskId: number,
  raw: string
): FormattedReviewAnswer {
  const value = typeof raw === 'string' ? raw : String(raw ?? '');
  if (taskId === 16 || value.includes('@@CODE@@')) {
    const parsed = parseUserAnswer16(value);
    const text = parsed.code.trim() === '' ? '' : parsed.code;
    const langKey = (parsed.lang || 'python').toLowerCase();
    const langLabel = LANG_LABELS_16[langKey] ?? (parsed.lang || 'Python');
    const statusLabel =
      parsed.score >= 0
        ? parsed.source === 'self'
          ? `самооценка ученика ${parsed.score}/${parsed.maxScore}`
          : `автопроверка ${parsed.score}/${parsed.maxScore}`
        : 'не проверено';
    return {
      text,
      meta: `${langLabel} · ${statusLabel}`,
      isCode: true,
    };
  }
  return {
    text: value,
    meta: null,
    isCode: false,
  };
}

const MAX_EXPORT_CELL_CHARS = 30000;
const EXPORT_TRUNCATE_SUFFIX = '… (обрезано)';

export function formatAnswerForExport(taskId: number, raw: unknown): string {
  if (raw === undefined || raw === null) return '';
  const value = typeof raw === 'string' ? raw : String(raw);
  const result =
    taskId === 16 || value.includes('@@CODE@@')
      ? parseUserAnswer16(value).code.replace(/\r\n/g, '\n').trimEnd()
      : value;

  if (result.length > MAX_EXPORT_CELL_CHARS) {
    return `${result.slice(0, MAX_EXPORT_CELL_CHARS - EXPORT_TRUNCATE_SUFFIX.length)}${EXPORT_TRUNCATE_SUFFIX}`;
  }
  return result;
}

export function isMeaningfulAnswer(raw: unknown, taskId?: number): boolean {
  if (raw === undefined || raw === null) return false;
  const str = String(raw);
  if (str.trim() === '') return false;

  if (taskId === 14) {
    const [u1, u2, flag] = parseUserAnswer14(str);
    return u1.trim() !== '' || u2.trim() !== '' || flag === '1';
  }

  if (taskId === 16 || str.includes('@@CODE@@')) {
    const parsed = parseUserAnswer16(str);
    return parsed.code.trim() !== '' || parsed.score > 0;
  }

  return true;
}

export function buildDraftAnswersMap(
  userAnswers: Record<number, string> | Record<string, string>,
  taskIdsByPos?: Record<number, number>
): Record<string, UnifiedAnswerEntry> {
  const result: Record<string, UnifiedAnswerEntry> = {};
  for (const [posKey, rawVal] of Object.entries(userAnswers || {})) {
    const pos = Number(posKey);
    if (!Number.isInteger(pos) || pos < 1) continue;
    const taskId = taskIdsByPos?.[pos];
    const str = rawVal === undefined || rawVal === null ? '' : String(rawVal);
    if (!isMeaningfulAnswer(str, taskId)) continue;
    const entry: UnifiedAnswerEntry = { answer: str };
    if (typeof taskId === 'number' && Number.isFinite(taskId) && taskId > 0) {
      entry.taskId = taskId;
    }
    result[String(pos)] = entry;
  }
  return result;
}

export function extractUserAnswersMap(
  rawAnswers: Record<string, unknown> | null | undefined
): Record<number, string> {
  const out: Record<number, string> = {};
  if (!rawAnswers || typeof rawAnswers !== 'object') return out;

  for (const [posKey, rawVal] of Object.entries(rawAnswers)) {
    const pos = Number(posKey);
    if (!Number.isInteger(pos) || pos < 1) continue;

    if (typeof rawVal === 'string' || typeof rawVal === 'number') {
      const str = String(rawVal);
      if (str.trim() !== '') {
        out[pos] = str;
      }
      continue;
    }

    if (rawVal && typeof rawVal === 'object') {
      const obj = rawVal as { answer?: unknown };
      if (obj.answer !== undefined && obj.answer !== null) {
        const str = String(obj.answer);
        if (str.trim() !== '') {
          out[pos] = str;
        }
      }
    }
  }
  return out;
}

export function hasNonEmptyAnswers(rawAnswers: Record<string, unknown> | null | undefined): boolean {
  if (!rawAnswers || typeof rawAnswers !== 'object') return false;
  for (const val of Object.values(rawAnswers)) {
    if (typeof val === 'string' || typeof val === 'number') {
      if (isMeaningfulAnswer(val)) return true;
    } else if (val && typeof val === 'object') {
      const obj = val as { answer?: unknown; taskId?: unknown };
      const taskId = typeof obj.taskId === 'number' ? obj.taskId : undefined;
      if (isMeaningfulAnswer(obj.answer, taskId)) return true;
    }
  }
  return false;
}

export function formatUnscoredTasksLabel(tasks: string[]): string | null {
  if (!tasks || tasks.length === 0) return null;
  const unique = Array.from(new Set(tasks));
  return `баллы без ${unique.join('/')}`;
}

export function getUnscoredTasksNote(
  rawAnswers: Record<string, unknown> | null | undefined
): string | null {
  if (!rawAnswers || typeof rawAnswers !== 'object') return null;
  const flagged: string[] = [];
  for (const val of Object.values(rawAnswers)) {
    if (!val || typeof val !== 'object') continue;
    const obj = val as { unscoredSelfCheck?: unknown; taskId?: unknown };
    if (obj.unscoredSelfCheck === true) {
      const taskId = Number(obj.taskId);
      if (taskId === 16) flagged.push('№ 16');
      else if (taskId === 14) flagged.push('№ 14');
      else if (Number.isFinite(taskId) && taskId > 0) flagged.push(`№ ${taskId}`);
    }
  }
  // Порядок стабильный: № 16 перед № 14 или по порядку встречи
  return formatUnscoredTasksLabel(flagged);
}

export function buildReviewEntriesFromAnswers(
  rawAnswers: Record<string, unknown> | null | undefined,
  setCodeOrSeed?: string | null
): ReviewEntry[] {
  let builtEntries: SetEntry[] = [];
  if (setCodeOrSeed && typeof setCodeOrSeed === 'string' && setCodeOrSeed.trim()) {
    try {
      const cfg = decodeSetShort(setCodeOrSeed.trim());
      if (cfg) {
        builtEntries = buildSet(cfg).entries;
      }
    } catch {
      builtEntries = [];
    }
  }

  const builtByPos = new Map<number, SetEntry>();
  for (const be of builtEntries) {
    builtByPos.set(be.position, be);
  }

  const entries: ReviewEntry[] = [];
  const seenPositions = new Set<number>();

  if (rawAnswers && typeof rawAnswers === 'object') {
    for (const [posStr, val] of Object.entries(rawAnswers)) {
      const position = Number(posStr);
      if (!Number.isInteger(position) || position < 1) continue;
      seenPositions.add(position);
      const be = builtByPos.get(position);

      if (typeof val === 'string' || typeof val === 'number') {
        const taskId = be?.taskId ?? 0;
        const maxScore = be ? (getTaskById(be.taskId)?.maxPoints ?? 1) : null;
        entries.push({
          position,
          taskId,
          userAnswer: String(val),
          correct: null,
          score: null,
          maxScore,
          expectedDisplay: be ? getAnswerKey(be.taskId, be.taskData).display : '—',
          taskData: be?.taskData ?? null,
        });
        continue;
      }

      if (val && typeof val === 'object') {
        const a = val as {
          answer?: unknown;
          correct?: unknown;
          score?: unknown;
          maxScore?: unknown;
          taskId?: unknown;
        };
        const rawTaskId = typeof a.taskId === 'number' && Number.isFinite(a.taskId)
          ? a.taskId
          : Number(a.taskId);
        const taskId = rawTaskId > 0 ? rawTaskId : (be?.taskId ?? 0);
        if (taskId <= 0 && a.answer === undefined) continue;

        const maxScore =
          typeof a.maxScore === 'number' && Number.isFinite(a.maxScore)
            ? a.maxScore
            : be
              ? (getTaskById(be.taskId)?.maxPoints ?? 1)
              : taskId > 0
                ? (getTaskById(taskId)?.maxPoints ?? 1)
                : null;

        const score =
          typeof a.score === 'number' && Number.isFinite(a.score) ? a.score : null;
        const correct = typeof a.correct === 'boolean' ? a.correct : null;

        entries.push({
          position,
          taskId,
          userAnswer: a.answer !== undefined && a.answer !== null ? String(a.answer) : '',
          correct,
          score,
          maxScore,
          expectedDisplay: be ? getAnswerKey(be.taskId, be.taskData).display : '—',
          taskData: be?.taskData ?? null,
        });
      }
    }
  }

  // If draft only contained partial answers and we know the full set, include remaining tasks as unanswered
  if (builtEntries.length > 0 && entries.length < builtEntries.length) {
    for (const be of builtEntries) {
      if (seenPositions.has(be.position)) continue;
      entries.push({
        position: be.position,
        taskId: be.taskId,
        userAnswer: '',
        correct: null,
        score: null,
        maxScore: getTaskById(be.taskId)?.maxPoints ?? 1,
        expectedDisplay: getAnswerKey(be.taskId, be.taskData).display,
        taskData: be.taskData,
      });
    }
  }

  entries.sort((a, b) => a.position - b.position);
  return entries;
}
