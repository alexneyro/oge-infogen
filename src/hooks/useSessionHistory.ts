import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { fetchAllPages } from '../lib/fetchAllPages';
import {
  teacherSetSessionScore,
  updateStudentSessionScore,
} from '../lib/sessions';
import { getUnscoredTasksNote } from '../utils/sessionAnswers';
import { scoreSessionFromAnswers } from '../utils/sessionScoring';

export interface SessionRecord {
  id: string;
  mode: string;
  score: number | null;
  max_score: number | null;
  time_spent_seconds: number;
  created_at: string;
  assignment_id: string | null;
  task_type: number | null;
  status: string | null;
  needs_scoring: boolean;
  assignment_type: string | null;
  assignment_title: string | null;
  set_code: string | null;
  unscored_note?: string | null;
}

export interface UseSessionHistoryOptions {
  role?: 'student' | 'teacher';
}

const HISTORY_SELECT =
  'id, mode, score, max_score, time_spent_seconds, created_at, assignment_id, task_type, status, needs_scoring, assignments(title, assignment_type, set_code:set_config->>code)';

const HISTORY_ERROR_MESSAGE = 'Не удалось загрузить историю';

export function mapSessionRow(row: any): SessionRecord {
  const rawSetCode = row?.assignments?.set_code ?? row?.assignments?.set_config?.code;
  const setCode =
    typeof rawSetCode === 'string' && rawSetCode.trim()
      ? rawSetCode.trim()
      : null;

  return {
    id: row.id,
    mode: row.mode,
    score: row.score ?? null,
    max_score: row.max_score ?? null,
    time_spent_seconds: row.time_spent_seconds ?? 0,
    created_at: row.created_at,
    assignment_id: row.assignment_id ?? null,
    task_type: row.task_type ?? null,
    status: row.status ?? null,
    needs_scoring: Boolean(row.needs_scoring),
    assignment_type: (row.assignments as any)?.assignment_type ?? null,
    assignment_title: (row as any).assignments?.title ?? null,
    set_code: setCode,
    unscored_note: null,
  };
}

export function useSessionHistory(
  userId: string | undefined,
  enabled = true,
  options?: UseSessionHistoryOptions
): {
  sessions: SessionRecord[];
  loading: boolean;
  error: string | null;
  reload: () => void;
} {
  const role = options?.role === 'teacher' ? 'teacher' : 'student';

  const [sessions, setSessions] = useState<SessionRecord[]>([]);
  const [sessionsUserId, setSessionsUserId] = useState<string | null>(null);
  const [loadedUserId, setLoadedUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorState, setErrorState] = useState<{
    userId: string;
    message: string;
  } | null>(null);

  const loadedUserIdRef = useRef<string | null>(null);
  const prevUserIdRef = useRef<string | undefined>(userId);
  const requestIdRef = useRef(0);
  const mountedRef = useRef(true);
  const scoringInFlightRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      requestIdRef.current += 1;
    };
  }, []);

  const scorePendingSessions = useCallback(
    async (mapped: SessionRecord[], targetUserId: string, reqId: number) => {
      const pending = mapped.filter(
        (s) =>
          s.status === 'completed' &&
          s.needs_scoring &&
          s.score === null &&
          Boolean(s.set_code) &&
          !scoringInFlightRef.current.has(s.id)
      );
      if (pending.length === 0) return;

      for (const s of pending) {
        scoringInFlightRef.current.add(s.id);
      }

      try {
        const CHUNK_SIZE = 10;
        for (let i = 0; i < pending.length; i += CHUNK_SIZE) {
          if (!mountedRef.current || requestIdRef.current !== reqId) return;
          const chunk = pending.slice(i, i + CHUNK_SIZE);
          const chunkIds = chunk.map((s) => s.id);

          const { data: detailRows, error: detailErr } = await (supabase as any)
            .from('sessions')
            .select('id, answers, variant_seed')
            .in('id', chunkIds);

          if (detailErr || !Array.isArray(detailRows)) continue;
          const byId = new Map<string, any>();
          for (const r of detailRows) {
            if (r?.id) byId.set(r.id, r);
          }

          for (const s of chunk) {
            if (!mountedRef.current || requestIdRef.current !== reqId) return;
            const detail = byId.get(s.id);
            if (!detail) continue;

            const setCode = s.set_code || detail.variant_seed || null;
            const scored = scoreSessionFromAnswers({
              setCode,
              rawAnswers: detail.answers,
            });
            if (!scored.ok) continue;

            let finalScore: number | null = null;
            let finalMaxScore: number | null = null;
            let finalNeedsScoring = true;
            let finalNote: string | null = scored.noteLabel;

            if (role === 'teacher') {
              const ok = await teacherSetSessionScore(
                s.id,
                scored.score,
                scored.maxScore,
                scored.answers
              );
              if (ok) {
                finalScore = scored.score;
                finalMaxScore = scored.maxScore;
                finalNeedsScoring = false;
              } else {
                const { data: reread } = await (supabase as any)
                  .from('sessions')
                  .select('score, max_score, needs_scoring, answers')
                  .eq('id', s.id)
                  .maybeSingle();
                if (reread && reread.score !== null && reread.score !== undefined) {
                  finalScore = reread.score;
                  finalMaxScore = reread.max_score ?? scored.maxScore;
                  finalNeedsScoring = Boolean(reread.needs_scoring);
                  finalNote = getUnscoredTasksNote(reread.answers) ?? scored.noteLabel;
                }
              }
            } else {
              const res = await updateStudentSessionScore(s.id, {
                score: scored.score,
                max_score: scored.maxScore,
                answers: scored.answers,
              });
              if (res.updated && res.row) {
                finalScore = res.row.score;
                finalMaxScore = res.row.max_score;
                finalNeedsScoring = Boolean(res.row.needs_scoring);
                finalNote = getUnscoredTasksNote(res.row.answers) ?? scored.noteLabel;
              } else {
                const { data: reread } = await (supabase as any)
                  .from('sessions')
                  .select('score, max_score, needs_scoring, answers')
                  .eq('id', s.id)
                  .maybeSingle();
                if (reread && reread.score !== null && reread.score !== undefined) {
                  finalScore = reread.score;
                  finalMaxScore = reread.max_score ?? scored.maxScore;
                  finalNeedsScoring = Boolean(reread.needs_scoring);
                  finalNote = getUnscoredTasksNote(reread.answers) ?? scored.noteLabel;
                }
              }
            }

            if (
              finalScore !== null &&
              mountedRef.current &&
              requestIdRef.current === reqId
            ) {
              setSessions((prev) =>
                prev.map((item) =>
                  item.id === s.id
                    ? {
                        ...item,
                        score: finalScore,
                        max_score: finalMaxScore,
                        needs_scoring: finalNeedsScoring,
                        unscored_note: finalNote,
                      }
                    : item
                )
              );
              setSessionsUserId(targetUserId);
            }
          }
        }
      } finally {
        for (const s of pending) {
          scoringInFlightRef.current.delete(s.id);
        }
      }
    },
    [role]
  );

  const loadForUser = useCallback(
    (targetUserId: string) => {
      const reqId = ++requestIdRef.current;
      setLoading(true);
      setErrorState(null);

      fetchAllPages<any>((from, to) =>
        (supabase as any)
          .from('sessions')
          .select(HISTORY_SELECT)
          .eq('user_id', targetUserId)
          .order('created_at', { ascending: false })
          .order('id', { ascending: false })
          .range(from, to)
      )
        .then((rows) => {
          if (!mountedRef.current || requestIdRef.current !== reqId) return;
          const mapped = rows.map(mapSessionRow);
          setSessions(mapped);
          setSessionsUserId(targetUserId);
          setLoadedUserId(targetUserId);
          loadedUserIdRef.current = targetUserId;
          setLoading(false);
          void scorePendingSessions(mapped, targetUserId, reqId);
        })
        .catch(() => {
          if (!mountedRef.current || requestIdRef.current !== reqId) return;
          setErrorState({ userId: targetUserId, message: HISTORY_ERROR_MESSAGE });
          setSessions([]);
          setSessionsUserId(null);
          setLoadedUserId(null);
          loadedUserIdRef.current = null;
          setLoading(false);
        });
    },
    [scorePendingSessions]
  );

  useEffect(() => {
    if (prevUserIdRef.current !== userId) {
      prevUserIdRef.current = userId;
      loadedUserIdRef.current = null;
      requestIdRef.current += 1;
      setSessions([]);
      setSessionsUserId(null);
      setLoadedUserId(null);
      setErrorState(null);
      setLoading(false);
    }

    if (!userId || !enabled) {
      setLoading(false);
      return;
    }

    if (loadedUserIdRef.current === userId) {
      return;
    }

    let cancelled = false;
    const reqId = ++requestIdRef.current;
    setLoading(true);
    setErrorState(null);

    fetchAllPages<any>((from, to) =>
      (supabase as any)
        .from('sessions')
        .select(HISTORY_SELECT)
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .order('id', { ascending: false })
        .range(from, to)
    )
      .then((rows) => {
        if (cancelled || !mountedRef.current || requestIdRef.current !== reqId) return;
        const mapped = rows.map(mapSessionRow);
        setSessions(mapped);
        setSessionsUserId(userId);
        setLoadedUserId(userId);
        loadedUserIdRef.current = userId;
        setLoading(false);
        void scorePendingSessions(mapped, userId, reqId);
      })
      .catch(() => {
        if (cancelled || !mountedRef.current || requestIdRef.current !== reqId) return;
        setErrorState({ userId, message: HISTORY_ERROR_MESSAGE });
        setSessions([]);
        setSessionsUserId(null);
        setLoadedUserId(null);
        loadedUserIdRef.current = null;
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [userId, enabled, scorePendingSessions]);

  const reload = useCallback(() => {
    if (!userId) return;
    loadForUser(userId);
  }, [userId, loadForUser]);

  const activeError =
    userId && errorState?.userId === userId ? errorState.message : null;
  const activeSessions =
    userId && sessionsUserId === userId ? sessions : [];
  const isLoading =
    loading ||
    Boolean(enabled && userId && !activeError && loadedUserId !== userId);

  return {
    sessions: activeSessions,
    loading: isLoading,
    error: activeError,
    reload,
  };
}
