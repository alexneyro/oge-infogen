import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, KeyRound, Copy, ChevronDown, Zap, FileText, Layers, ClipboardList, Eye, Users, CheckCircle2, XCircle, X, Check, Pencil, Minus } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { fetchAllPages } from '../../lib/fetchAllPages';
import { teacherSetSessionScore } from '../../lib/sessions';
import {
  aggregateTaskStats,
  StatsFilter,
  StatsSessionInput,
} from '../../utils/taskStats';
import { useSessionHistory } from '../../hooks/useSessionHistory';
import {
  type HistoryCategory,
  CATEGORY_FILTERS,
  getSessionCategory,
} from '../../utils/sessionCategory';
import {
  buildReviewEntriesFromAnswers,
  formatAnswerForReview,
  getUnscoredTasksNote,
  type ReviewEntry,
} from '../../utils/sessionAnswers';
import { scoreSessionFromAnswers } from '../../utils/sessionScoring';
import { RenameNameModal } from '../../components/RenameNameModal';
import { formatDateOnlyMsk } from '../../utils/dueDate';

const PAGE_SIZE = 50;

interface StudentProfile {
  id: string;
  first_name: string;
  last_name: string;
  email: string | null;
  generated_login: string | null;
  generated_password: string | null;
  joined_at: string;
}

interface StudentAssignment {
  id: string;
  title: string;
  is_active: boolean;
  due_date: string | null;
  max_attempts: number | null;
  created_at: string;
  score: number | null;
  max_score: number | null;
  attempts: number;
  is_submitted: boolean;
  in_progress?: boolean;
  progress_score?: number | null;
  progress_max_score?: number | null;
  best_session_id: string | null;
  in_progress_session_id?: string | null;
  assignment_type?: 'homework' | 'classwork';
  set_code?: string | null;
  needs_scoring?: boolean;
  unscored_note?: string | null;
}

export const StudentProfilePage: React.FC = () => {
  const { classId, studentId } = useParams<{ classId: string; studentId: string }>();
  const navigate = useNavigate();

  const [student, setStudent] = useState<StudentProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [showCredentials, setShowCredentials] = useState(false);
  const [activeTab, setActiveTab] = useState<'assignments' | 'stats' | 'history'>('assignments');
  const [assignments, setAssignments] = useState<StudentAssignment[]>([]);
  const [assignmentsLoading, setAssignmentsLoading] = useState(false);
  const [assignmentsError, setAssignmentsError] = useState<string | null>(null);
  const [assignmentTypeFilter, setAssignmentTypeFilter] = useState<'all' | 'homework' | 'classwork'>('all');
  const [statsFilter, setStatsFilter] = useState<StatsFilter>('all');
  const [rawSessions, setRawSessions] = useState<StatsSessionInput[]>([]);
  const [statsLoading, setStatsLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const {
    sessions,
    loading: sessionsLoading,
    error: sessionsError,
    reload: reloadSessions,
  } = useSessionHistory(studentId, activeTab === 'history', { role: 'teacher' });
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [enabledCategories, setEnabledCategories] = useState<Set<HistoryCategory>>(
    () => new Set<HistoryCategory>(['trainer', 'variant', 'homework', 'classwork', 'mock'])
  );
  const [reviewSession, setReviewSession] = useState<{
    title: string;
    entries: ReviewEntry[];
    seed: string | null;
    note: string | null;
  } | null>(null);
  const [reviewLoading, setReviewLoading] = useState(false);
  const [seedCopied, setSeedCopied] = useState(false);
  const [isRenameOpen, setIsRenameOpen] = useState(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const toggleCategory = (cat: HistoryCategory) => {
    setEnabledCategories((prev) => {
      const next = new Set(prev);
      if (next.has(cat)) {
        next.delete(cat);
      } else {
        next.add(cat);
      }
      return next;
    });
    setVisibleCount(PAGE_SIZE);
  };

  const handleCopyReviewSeed = () => {
    if (!reviewSession?.seed) return;
    navigator.clipboard.writeText(reviewSession.seed).then(() => {
      setSeedCopied(true);
      setTimeout(() => setSeedCopied(false), 2000);
    });
  };

  const filteredAssignments = useMemo(() => {
    return assignments.filter((a) =>
      assignmentTypeFilter === 'all' ? true : (a.assignment_type || 'homework') === assignmentTypeFilter
    );
  }, [assignments, assignmentTypeFilter]);

  const taskStats = useMemo(
    () => aggregateTaskStats(rawSessions, statsFilter),
    [rawSessions, statsFilter]
  );

  const loadStats = useCallback(async () => {
    if (!studentId) return;

    setStatsLoading(true);
    setLoadError(null);
    try {
      const allSessionRows = await fetchAllPages<any>((from, to) =>
        (supabase as any)
          .from('sessions')
          .select('answers, mode, status, assignment_id, assignments(assignment_type)')
          .eq('user_id', studentId)
          .order('created_at', { ascending: false })
          .order('id', { ascending: false })
          .range(from, to)
      );

      setRawSessions(
        allSessionRows.map((row: any) => ({
          answers: row.answers ?? {},
          mode: row.mode ?? null,
          status: row.status ?? null,
          assignment_id: row.assignment_id ?? null,
          assignment_type: (row.assignments as any)?.assignment_type ?? null,
        }))
      );
    } catch {
      setLoadError('Не удалось загрузить статистику');
      setRawSessions([]);
    } finally {
      setStatsLoading(false);
    }
  }, [studentId]);

  const fetchStudent = useCallback(async (withSpinner = true) => {
    if (!classId || !studentId) return;
    if (withSpinner) {
      setLoading(true);
    }
    try {
      const { data } = await (supabase as any)
        .from('class_members')
        .select('joined_at, profiles(id, first_name, last_name, email, generated_login, generated_password)')
        .eq('class_id', classId)
        .eq('student_id', studentId)
        .single();

      if (data && data.profiles && mountedRef.current) {
        setStudent({
          id: data.profiles.id,
          first_name: data.profiles.first_name || '',
          last_name: data.profiles.last_name || '',
          email: data.profiles.email || null,
          generated_login: data.profiles.generated_login || null,
          generated_password: data.profiles.generated_password || null,
          joined_at: data.joined_at,
        });
      }

      setAssignmentsLoading(true);
      setAssignmentsError(null);
      try {
        // a) получить ДЗ класса с учётом audience
        const { data: assignmentRows, error: assignErr } = await (supabase as any)
          .from('assignments')
          .select('id, title, is_active, due_date, max_attempts, created_at, assignment_type, audience, set_config')
          .eq('class_id', classId)
          .order('created_at', { ascending: false });

        if (assignErr) throw assignErr;

        const allAssignmentRows = assignmentRows || [];
        const selectedIds = allAssignmentRows
          .filter((a: any) => a.audience === 'selected')
          .map((a: any) => a.id);

        let visibleAssignmentRows = allAssignmentRows;
        if (selectedIds.length > 0) {
          const { data: targetRows, error: targetErr } = await (supabase as any)
            .from('assignment_targets')
            .select('assignment_id')
            .in('assignment_id', selectedIds)
            .eq('student_id', studentId);

          if (targetErr) throw targetErr;

          const targetSet = new Set((targetRows || []).map((t: any) => t.assignment_id));
          visibleAssignmentRows = allAssignmentRows.filter(
            (a: any) => a.audience !== 'selected' || targetSet.has(a.id)
          );
        }

        // b) получить все сессии ученика по отфильтрованным ДЗ
        const assignmentIds = visibleAssignmentRows.map((a: any) => a.id);
        let sessionRows: any[] = [];
        if (assignmentIds.length > 0) {
          const { data: sData, error: sessionsErr } = await (supabase as any)
            .from('sessions')
            .select('id, assignment_id, score, max_score, created_at, status, needs_scoring')
            .eq('user_id', studentId)
            .in('assignment_id', assignmentIds)
            .order('created_at', { ascending: true })
            .order('id', { ascending: true });

          if (sessionsErr) throw sessionsErr;
          sessionRows = sData || [];
        }

        // c) смержить
        const sessionsByAssignment = new Map<string, any[]>();
        for (const s of sessionRows) {
          const arr = sessionsByAssignment.get(s.assignment_id) || [];
          arr.push(s);
          sessionsByAssignment.set(s.assignment_id, arr);
        }

        const merged: StudentAssignment[] = visibleAssignmentRows.map((a: any) => {
          const aSessions = sessionsByAssignment.get(a.id) || [];
          const completedSessions = aSessions.filter((s: any) => s.status === 'completed');
          const inProgressSession = aSessions.find((s: any) => s.status === 'in_progress');
          const best = completedSessions.reduce(
            (prev: any, curr: any) =>
              prev && (prev.score ?? -1) >= (curr.score ?? -1) ? prev : curr,
            null
          );
          const rawCode = a.set_config?.code;
          const setCode = typeof rawCode === 'string' && rawCode.trim() ? rawCode.trim() : null;
          return {
            id: a.id,
            title: a.title,
            is_active: a.is_active,
            due_date: a.due_date,
            max_attempts: a.max_attempts ?? null,
            created_at: a.created_at,
            is_submitted: completedSessions.length > 0,
            in_progress: !completedSessions.length && !!inProgressSession,
            score: best ? (best.score ?? null) : null,
            max_score: best ? (best.max_score ?? null) : null,
            progress_score: inProgressSession?.score ?? null,
            progress_max_score: inProgressSession?.max_score ?? null,
            attempts: completedSessions.length,
            best_session_id: best ? (best.id ?? null) : null,
            in_progress_session_id: inProgressSession ? (inProgressSession.id ?? null) : null,
            assignment_type: a.assignment_type ?? 'homework',
            set_code: setCode,
            needs_scoring: Boolean(best?.needs_scoring),
            unscored_note: null,
          };
        });

        if (mountedRef.current) {
          setAssignments(merged);
        }

        // d) досчёт просроченных завершённых работ через RPC teacher_set_session_score
        const pendingToScore = merged.filter(
          (a) =>
            a.is_submitted &&
            a.needs_scoring &&
            a.score === null &&
            Boolean(a.best_session_id)
        );
        let anyUpdated = false;
        for (const item of pendingToScore) {
          if (!mountedRef.current) break;
          const sessionId = item.best_session_id!;
          const { data: detail, error: detailErr } = await (supabase as any)
            .from('sessions')
            .select('answers, variant_seed')
            .eq('id', sessionId)
            .maybeSingle();

          if (!mountedRef.current || detailErr || !detail) continue;

          const effectiveSetCode = item.set_code || detail.variant_seed || null;
          const scored = scoreSessionFromAnswers({
            setCode: effectiveSetCode,
            rawAnswers: detail.answers,
          });
          if (!scored.ok) continue;

          const ok = await teacherSetSessionScore(
            sessionId,
            scored.score,
            scored.maxScore,
            scored.answers
          );

          let finalScore: number | null = ok ? scored.score : null;
          let finalMaxScore: number | null = ok ? scored.maxScore : null;
          let finalNeedsScoring = !ok;
          let finalNote: string | null = scored.noteLabel;

          if (!ok) {
            const { data: reread } = await (supabase as any)
              .from('sessions')
              .select('score, max_score, needs_scoring, answers')
              .eq('id', sessionId)
              .maybeSingle();
            if (reread && reread.score !== null && reread.score !== undefined) {
              finalScore = reread.score;
              finalMaxScore = reread.max_score ?? scored.maxScore;
              finalNeedsScoring = Boolean(reread.needs_scoring);
              finalNote = getUnscoredTasksNote(reread.answers) ?? scored.noteLabel;
            }
          } else {
            anyUpdated = true;
          }

          if (mountedRef.current && finalScore !== null) {
            setAssignments((prev) =>
              prev.map((row) =>
                row.best_session_id === sessionId
                  ? {
                      ...row,
                      score: finalScore,
                      max_score: finalMaxScore,
                      needs_scoring: finalNeedsScoring,
                      unscored_note: finalNote,
                    }
                  : row
              )
            );
          }
        }

        if (anyUpdated && mountedRef.current) {
          await loadStats();
          return;
        }
      } catch {
        if (mountedRef.current) {
          setAssignmentsError('Не удалось загрузить задания');
          setAssignments([]);
        }
      } finally {
        if (mountedRef.current) {
          setAssignmentsLoading(false);
        }
      }

      await loadStats();
    } finally {
      if (withSpinner && mountedRef.current) {
        setLoading(false);
      }
    }
  }, [classId, studentId, loadStats]);

  useEffect(() => {
    fetchStudent(true);
  }, [fetchStudent]);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [studentId]);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="animate-pulse h-6 w-32 rounded-xl bg-theme-border/30" />
        <div className="animate-pulse h-24 rounded-xl bg-theme-border/30" />
        <div className="animate-pulse h-32 rounded-xl bg-theme-border/30" />
      </div>
    );
  }

  if (!student) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => navigate(`/teacher/classes/${classId}`)}
          className="flex items-center space-x-1 text-sm text-theme-text-muted hover:text-theme-text cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Назад к классу</span>
        </button>
        <div className="p-8 text-center rounded-2xl border border-theme-border bg-theme-card">
          <p className="text-sm text-theme-text-sec">Ученик не найден</p>
        </div>
      </div>
    );
  }

  const fullName =
    student.last_name && student.first_name
      ? `${student.last_name} ${student.first_name}`
      : student.first_name || student.last_name || student.email || 'Ученик';

  const joinedDate = new Date(student.joined_at).toLocaleDateString('ru-RU');

  const openReviewBySessionId = async (
    sessionId: string,
    title: string,
    fallbackSetCode?: string | null
  ) => {
    setReviewLoading(true);
    try {
      const { data, error } = await (supabase as any)
        .from('sessions')
        .select('answers, variant_seed')
        .eq('id', sessionId)
        .maybeSingle();

      if (error || !data) return;

      const effectiveSeed: string | null = data.variant_seed ?? fallbackSetCode ?? null;
      const entries = buildReviewEntriesFromAnswers(data.answers, effectiveSeed);
      const note = getUnscoredTasksNote(data.answers);
      setReviewSession({ title, entries, seed: data.variant_seed ?? null, note });
    } finally {
      setReviewLoading(false);
    }
  };

  const formatRenameError = (message: string): string => {
    const lower = message.toLowerCase();
    if (lower.includes('forbidden')) {
      return 'Нет прав на изменение имени этого ученика';
    }
    if (lower.includes('invalid name')) {
      return 'Некорректное имя или фамилия';
    }
    return message || 'Не удалось изменить имя';
  };

  const handleRenameSubmit = async (
    first: string,
    last: string
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const { error } = await (supabase as any).rpc('teacher_rename_student', {
        p_student_id: student.id,
        p_first_name: first,
        p_last_name: last,
      });

      if (error) {
        return { ok: false, error: formatRenameError(error.message || '') };
      }

      await fetchStudent(false);
      return { ok: true };
    } catch (err: unknown) {
      return {
        ok: false,
        error: formatRenameError(err instanceof Error ? err.message : ''),
      };
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <button
          type="button"
          onClick={() => navigate(`/teacher/classes/${classId}`)}
          className="flex items-center space-x-1 text-sm text-theme-text-muted hover:text-theme-text cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Назад к классу</span>
        </button>

        <div className="p-4 rounded-xl border border-theme-border bg-theme-card space-y-2">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <h1 className="text-lg font-bold text-theme-text">{fullName}</h1>
            <button
              type="button"
              onClick={() => setIsRenameOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-theme-border bg-theme-bg text-xs font-medium text-theme-text-sec hover:text-theme-text hover:bg-theme-border/30 transition-colors cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>Изменить имя</span>
            </button>
          </div>
          {student.email && (
            <p className="text-xs text-theme-text-muted">{student.email}</p>
          )}
          <p className="text-xs text-theme-text-sec">
            В классе с {joinedDate}
          </p>
        </div>
      </div>

      <div className="mt-4 rounded-xl border border-theme-border bg-theme-card overflow-hidden">
        <button
          type="button"
          onClick={() => setShowCredentials(prev => !prev)}
          className="w-full flex items-center justify-between px-4 py-3 hover:bg-white/5 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2 text-sm font-medium text-theme-text">
            <KeyRound size={16} className="text-amber-400" />
            Данные для входа
          </div>
          <ChevronDown
            size={16}
            className={`text-theme-text-sec transition-transform ${showCredentials ? 'rotate-180' : ''}`}
          />
        </button>
        {showCredentials && student.generated_login && (
          <div className="px-4 pb-4 font-mono text-sm border-t border-theme-border pt-3">
            <div className="flex justify-between items-center">
              <div>
                <div>Логин: <span className="font-bold text-theme-text">{student.generated_login}</span></div>
                <div>Пароль: <span className="font-bold text-theme-text">{student.generated_password}</span></div>
              </div>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(
                    `Логин: ${student.generated_login}\nПароль: ${student.generated_password}`
                  );
                }}
                className="text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1 cursor-pointer"
              >
                <Copy size={14} /> Скопировать
              </button>
            </div>
          </div>
        )}
        {showCredentials && !student.generated_login && (
          <div className="px-4 pb-4 text-sm text-theme-text-sec border-t border-theme-border pt-3">
            {student.email}
          </div>
        )}
      </div>

      <div className="flex gap-2 mt-6 mb-4 border-b border-theme-border">
        {[
          { key: 'assignments', label: 'Задания' },
          { key: 'stats', label: 'Статистика' },
          { key: 'history', label: 'История' },
        ].map(tab => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key as any)}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors -mb-px cursor-pointer ${
              activeTab === tab.key
                ? 'border-blue-500 text-blue-500'
                : 'border-transparent text-theme-text-sec hover:text-theme-text'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'assignments' && (
        assignmentsLoading ? (
          <div className="space-y-3">
            <div className="animate-pulse h-16 rounded-xl bg-theme-border/30" />
            <div className="animate-pulse h-16 rounded-xl bg-theme-border/30" />
          </div>
        ) : assignmentsError ? (
          <div className="py-12 px-4 text-center rounded-2xl border border-theme-border bg-theme-card space-y-3">
            <p className="text-sm text-theme-text-sec">{assignmentsError}</p>
            <button
              type="button"
              onClick={() => fetchStudent(false)}
              className="px-4 py-2 text-xs font-semibold rounded-xl bg-blue-600 hover:bg-blue-700 text-white transition-colors cursor-pointer"
            >
              Повторить
            </button>
          </div>
        ) : assignments.length === 0 ? (
          <div className="py-12 text-center rounded-2xl border border-theme-border bg-theme-card">
            <p className="text-sm text-theme-text-sec">Заданий для этого класса пока нет</p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex gap-2 flex-wrap">
              {(['all', 'homework', 'classwork'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setAssignmentTypeFilter(f)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    assignmentTypeFilter === f
                      ? 'bg-blue-600 text-white'
                      : 'bg-theme-bg border border-theme-border text-theme-text-sec hover:border-blue-500'
                  }`}
                >
                  {f === 'all' ? 'Все' : f === 'homework' ? 'ДЗ' : 'Классные'}
                </button>
              ))}
            </div>

            {filteredAssignments.length === 0 ? (
              <div className="py-12 text-center rounded-2xl border border-theme-border bg-theme-card">
                <p className="text-sm text-theme-text-sec">Нет заданий выбранного типа</p>
              </div>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-theme-border bg-theme-card shadow-xs">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-theme-border text-theme-text-muted uppercase tracking-wider text-[11px]">
                      <th className="py-3 px-4 font-bold">Название</th>
                      <th className="py-3 px-4 font-bold">Статус</th>
                      <th className="py-3 px-4 font-bold">Балл</th>
                      <th className="py-3 px-4 font-bold">Попытки</th>
                      <th className="py-3 px-4 font-bold">Срок (МСК)</th>
                      <th className="py-3 px-4 font-bold"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-theme-border/60">
                    {filteredAssignments.map((a) => {
                      const dueOnly = a.due_date ? formatDateOnlyMsk(a.due_date) : '—';
                      const dueStr = dueOnly !== '—' ? `до ${dueOnly}` : 'Без срока';

                      return (
                        <tr key={a.id} className="hover:bg-theme-bg/40 transition-colors">
                          <td className="py-3.5 px-4 font-semibold text-theme-text">
                            <div className="flex items-center gap-2">
                              <span>{a.title}</span>
                              {!a.is_active && (
                                <span className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-theme-bg text-theme-text-muted border border-theme-border">
                                  Неактивно
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            {a.is_submitted ? (
                              <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                                ✅ Сдано
                              </span>
                            ) : a.in_progress ? (
                              <span className="text-amber-600 dark:text-amber-400 font-medium">
                                ⚠️ Не завершил
                              </span>
                            ) : (
                              <span className="text-theme-text-muted">— Не открывал</span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 font-semibold text-theme-text">
                            {a.is_submitted && a.needs_scoring && a.score === null ? (
                              <span className="text-amber-600 dark:text-amber-400">баллы считаются</span>
                            ) : a.is_submitted && a.score !== null && a.max_score !== null ? (
                              <div>
                                <span>{a.score}/{a.max_score}</span>
                                {a.unscored_note && (
                                  <span className="block text-[11px] font-normal text-theme-text-muted">
                                    {a.unscored_note}
                                  </span>
                                )}
                              </div>
                            ) : a.in_progress && a.progress_score !== null && a.progress_max_score !== null ? (
                              <span className="text-amber-600 dark:text-amber-400 font-medium">
                                {a.progress_score}/{a.progress_max_score} ⚠️
                              </span>
                            ) : (
                              '—'
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-theme-text-sec">
                            {a.attempts > 0
                              ? a.max_attempts
                                ? `${a.attempts} / ${a.max_attempts}`
                                : a.attempts
                              : '—'}
                          </td>
                          <td className="py-3.5 px-4 text-theme-text-muted">{dueStr}</td>
                          <td className="py-3.5 px-2">
                            {(a.is_submitted && a.best_session_id) ? (
                              <button
                                onClick={() => openReviewBySessionId(a.best_session_id!, a.title, a.set_code)}
                                disabled={reviewLoading}
                                className="flex items-center gap-1 text-xs text-indigo-500 hover:text-indigo-700 disabled:opacity-40 transition-colors cursor-pointer"
                                title="Посмотреть ответы"
                              >
                                <Eye size={14} />
                                <span>Ответы</span>
                              </button>
                            ) : (a.in_progress && a.in_progress_session_id) ? (
                              <button
                                onClick={() => openReviewBySessionId(a.in_progress_session_id!, a.title, a.set_code)}
                                disabled={reviewLoading}
                                className="flex items-center gap-1 text-xs text-amber-500 hover:text-amber-700 disabled:opacity-40 transition-colors cursor-pointer"
                                title="Посмотреть незавершённые ответы"
                              >
                                <Eye size={14} />
                                <span className="text-amber-500">Ответы</span>
                              </button>
                            ) : null}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )
      )}
      {activeTab === 'stats' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-theme-text">Статистика по заданиям</h2>
            <div className="flex flex-wrap items-center gap-1 rounded-xl border border-theme-border bg-theme-card p-1">
              {(
                [
                  { key: 'all', label: 'Все' },
                  { key: 'self', label: 'Самостоятельные' },
                  { key: 'hw', label: 'По ДЗ' },
                  { key: 'classwork', label: 'Классные' },
                  { key: 'mock', label: 'Пробники' },
                ] as const
              ).map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setStatsFilter(f.key)}
                  className={`px-3 py-1 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                    statsFilter === f.key
                      ? 'bg-blue-600 text-white'
                      : 'text-theme-text-sec hover:text-theme-text'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
          {statsLoading ? (
            <div className="space-y-3">
              <div className="animate-pulse h-12 rounded-xl bg-theme-border/30" />
              <div className="animate-pulse h-12 rounded-xl bg-theme-border/30" />
              <div className="animate-pulse h-12 rounded-xl bg-theme-border/30" />
            </div>
          ) : loadError ? (
            <div className="py-12 px-4 text-center rounded-2xl border border-theme-border bg-theme-card space-y-3">
              <p className="text-sm text-theme-text-sec">{loadError}</p>
              <button
                type="button"
                onClick={loadStats}
                className="px-4 py-2 text-xs font-semibold rounded-xl bg-blue-600 hover:bg-blue-700 text-white transition-colors cursor-pointer"
              >
                Повторить
              </button>
            </div>
          ) : taskStats.length === 0 ? (
            <div className="py-12 text-center rounded-2xl border border-theme-border bg-theme-card">
              <p className="text-sm text-theme-text-sec">Нет данных — ученик ещё не решал задания</p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-theme-border bg-theme-card shadow-xs">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-theme-border text-theme-text-muted uppercase tracking-wider text-[11px]">
                    <th className="py-3 px-4 font-bold">№</th>
                    <th className="py-3 px-4 font-bold">Решено раз</th>
                    <th className="py-3 px-4 font-bold">Правильно</th>
                    <th className="py-3 px-4 font-bold">% правильных</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-theme-border/60">
                  {taskStats.map((stat) => {
                    const pct = Math.round((stat.correct / stat.total) * 100);
                    const pctColor =
                      pct >= 70
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : pct >= 40
                          ? 'text-yellow-600 dark:text-yellow-400'
                          : 'text-red-600 dark:text-red-400';

                    return (
                      <tr key={stat.taskId} className="hover:bg-theme-bg/40 transition-colors">
                        <td className="py-3.5 px-4 font-semibold text-theme-text">{stat.taskId}</td>
                        <td className="py-3.5 px-4 text-theme-text">{stat.total}</td>
                        <td className="py-3.5 px-4 text-theme-text">
                          {stat.correct} из {stat.total}
                        </td>
                        <td className={`py-3.5 px-4 font-semibold ${pctColor}`}>{pct}%</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
      {activeTab === 'history' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-bold text-theme-text">История решений</h2>
            <div className="flex flex-wrap items-center gap-2">
              {CATEGORY_FILTERS.map((cat) => {
                const active = enabledCategories.has(cat.id);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => toggleCategory(cat.id)}
                    aria-pressed={active}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium border transition-colors cursor-pointer ${
                      active
                        ? 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 dark:hover:bg-indigo-900/50'
                        : 'bg-theme-card text-theme-text-muted border-theme-border hover:text-theme-text-sec hover:bg-theme-bg/60 opacity-75'
                    }`}
                  >
                    {active && <Check size={12} className="shrink-0" />}
                    <span>{cat.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
          {(() => {
            const filteredSessions = sessions.filter((s) => enabledCategories.has(getSessionCategory(s)));

            if (sessionsLoading) {
              return (
                <div className="space-y-3">
                  <div className="animate-pulse h-12 rounded-xl bg-theme-border/30" />
                  <div className="animate-pulse h-12 rounded-xl bg-theme-border/30" />
                  <div className="animate-pulse h-12 rounded-xl bg-theme-border/30" />
                </div>
              );
            }

            if (sessionsError) {
              return (
                <div className="py-12 px-4 text-center rounded-2xl border border-theme-border bg-theme-card space-y-3">
                  <p className="text-sm text-theme-text-sec">{sessionsError}</p>
                  <button
                    type="button"
                    onClick={reloadSessions}
                    className="px-4 py-2 text-xs font-semibold rounded-xl bg-blue-600 hover:bg-blue-700 text-white transition-colors cursor-pointer"
                  >
                    Повторить
                  </button>
                </div>
              );
            }

            if (sessions.length === 0) {
              return (
                <div className="py-12 text-center rounded-2xl border border-theme-border bg-theme-card">
                  <p className="text-sm text-theme-text-sec">Ученик ещё не решал задания</p>
                </div>
              );
            }

            if (filteredSessions.length === 0) {
              return (
                <div className="py-12 text-center rounded-2xl border border-theme-border bg-theme-card">
                  <p className="text-sm text-theme-text-sec">Нет записей по выбранным фильтрам</p>
                </div>
              );
            }

            const visibleSessions = filteredSessions.slice(0, visibleCount);
            const remainingCount = filteredSessions.length - visibleSessions.length;

            return (
              <div className="space-y-3">
                <div className="overflow-x-auto rounded-2xl border border-theme-border bg-theme-card shadow-xs">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-theme-border text-theme-text-muted uppercase tracking-wider text-[11px]">
                        <th className="py-3 px-4 font-bold">Дата</th>
                        <th className="py-3 px-4 font-bold">Режим</th>
                        <th className="py-3 px-4 font-bold">Задание</th>
                        <th className="py-3 px-4 font-bold">Результат</th>
                        <th className="py-3 px-4 font-bold">Время</th>
                        <th className="py-3 px-4 font-bold">Название</th>
                        <th className="py-3 px-4 font-bold">Ответы</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-theme-border/60">
                      {visibleSessions.map((s) => {
                    const dateStr = new Date(s.created_at).toLocaleString('ru-RU', {
                      day: '2-digit',
                      month: '2-digit',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    });

                    const modeLabel =
                      s.mode === 'single'
                        ? 'Тренажёр'
                        : s.mode === 'variant'
                          ? 'Вариант'
                          : s.mode === 'mock'
                            ? 'Пробник'
                            : s.mode === 'set'
                              ? s.assignment_type === 'classwork'
                                ? 'Классная'
                                : s.assignment_type === 'homework'
                                  ? 'ДЗ'
                                  : 'Набор'
                              : s.mode;

                    const ModeIcon =
                      s.mode === 'single'
                        ? Zap
                        : s.mode === 'variant'
                          ? FileText
                          : s.mode === 'mock'
                            ? FileText
                            : s.mode === 'set'
                              ? s.assignment_type === 'classwork'
                                ? Users
                                : s.assignment_type === 'homework'
                                  ? ClipboardList
                                  : Layers
                              : null;

                    const scoreColor =
                      s.score !== null && s.max_score !== null && s.score === s.max_score
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : s.score !== null && s.score > 0
                          ? 'text-yellow-600 dark:text-yellow-400'
                          : 'text-red-600 dark:text-red-400';

                    const timeStr =
                      s.time_spent_seconds === 0
                        ? '—'
                        : s.time_spent_seconds < 60
                          ? `${s.time_spent_seconds}с`
                          : `${Math.floor(s.time_spent_seconds / 60)}м ${s.time_spent_seconds % 60}с`;

                    return (
                      <tr key={s.id} className="hover:bg-theme-bg/40 transition-colors">
                        <td className="py-3.5 px-4 text-theme-text whitespace-nowrap">{dateStr}</td>
                        <td className="py-3.5 px-4 text-theme-text">
                          <div className="flex items-center gap-1.5">
                            {ModeIcon && <ModeIcon size={14} className="text-theme-text-sec shrink-0" />}
                            <span>{modeLabel}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-theme-text">
                          {s.mode === 'single' && s.task_type ? `№${s.task_type}` : '—'}
                        </td>
                        <td className="py-3.5 px-4 font-semibold">
                          {s.status === 'completed' ? (
                            s.needs_scoring && s.score === null ? (
                              <span className="text-amber-600 dark:text-amber-400">баллы считаются</span>
                            ) : s.score !== null && s.max_score !== null ? (
                              <div>
                                <span className={scoreColor}>{s.score} / {s.max_score}</span>
                                {s.unscored_note && (
                                  <span className="block text-[11px] font-normal text-theme-text-muted">
                                    {s.unscored_note}
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span className="text-theme-text-muted">—</span>
                            )
                          ) : (
                            <span className="text-amber-600 dark:text-amber-400 font-medium">не завершена</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-theme-text">{timeStr}</td>
                        <td className="py-3.5 px-4 text-theme-text">
                          {s.assignment_title || '—'}
                        </td>
                        <td className="py-3.5 px-4">
                          {(s.mode === 'set' || s.mode === 'mock') && s.status === 'completed' ? (
                            <button
                              type="button"
                              onClick={() => openReviewBySessionId(
                                s.id,
                                s.assignment_title || (s.mode === 'mock' ? 'Пробник' : 'Набор'),
                                s.set_code
                              )}
                              disabled={reviewLoading}
                              className="flex items-center gap-1 text-xs text-indigo-500 hover:text-indigo-700 disabled:opacity-40 transition-colors cursor-pointer"
                              title="Посмотреть ответы"
                            >
                              <Eye size={14} />
                              <span>Ответы</span>
                            </button>
                          ) : (
                            '—'
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-theme-text-muted">
                    Показано {visibleSessions.length} из {filteredSessions.length}
                  </p>
                  {remainingCount > 0 && (
                    <button
                      type="button"
                      onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                      className="flex items-center gap-1.5 px-3 py-2 text-xs rounded-xl border border-theme-border bg-theme-card hover:bg-theme-bg text-theme-text transition-colors cursor-pointer"
                    >
                      Показать ещё (осталось {remainingCount})
                    </button>
                  )}
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* REVIEW SESSION MODAL */}
      {reviewSession && (
        <div
          className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-xs"
          onClick={() => setReviewSession(null)}
        >
          <div
            className="bg-theme-bg rounded-2xl shadow-2xl w-full max-w-5xl max-h-[90vh] overflow-y-auto border border-theme-border"
            onClick={e => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3 p-5 border-b border-theme-border sticky top-0 bg-theme-bg z-10">
              <div className="min-w-0 flex-1">
                <h3 className="text-lg font-bold text-theme-text">Ответы ученика</h3>
                <p className="text-sm text-theme-text-sec mt-0.5">{reviewSession.title}</p>
                {reviewSession.seed && (
                  <div className="mt-2 flex flex-col sm:flex-row sm:flex-wrap items-start sm:items-center gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-1.5 min-w-0 max-w-full">
                      <span className="text-theme-text-muted shrink-0">Код набора:</span>
                      <code className="font-mono text-theme-text bg-theme-card border border-theme-border rounded-md px-2 py-0.5 break-all">
                        {reviewSession.seed}
                      </code>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyReviewSeed}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-theme-card hover:bg-theme-border/40 text-theme-text-sec hover:text-theme-text border border-theme-border text-xs font-medium transition-colors cursor-pointer shrink-0"
                    >
                      {seedCopied ? (
                        <>
                          <Check size={12} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                          <span>Скопировано</span>
                        </>
                      ) : (
                        <>
                          <Copy size={12} className="shrink-0" />
                          <span>Копировать</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {reviewLoading && (
                  <div className="w-4 h-4 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin" />
                )}
                <button
                  onClick={() => setReviewSession(null)}
                  className="p-2 rounded-lg hover:bg-theme-border/50 transition-colors text-theme-text-sec cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            {/* Итог */}
            <div className="px-5 pt-4 pb-2 space-y-1">
              <p className="text-sm text-theme-text-sec">
                Верно:{' '}
                <span className="font-bold text-theme-text">
                  {reviewSession.entries.filter(e => e.correct === true).length}
                </span>{' '}
                из{' '}
                <span className="font-bold text-theme-text">
                  {reviewSession.entries.length}
                </span>{' '}
                · Баллы:{' '}
                <span className="font-bold text-theme-text">
                  {reviewSession.entries.reduce((s, e) => s + (e.score ?? 0), 0)}
                </span>{' '}
                /{' '}
                <span className="font-bold text-theme-text">
                  {reviewSession.entries.reduce((s, e) => s + (e.maxScore ?? 0), 0)}
                </span>
              </p>
              {reviewSession.note && (
                <p className="text-xs text-amber-600 dark:text-amber-400">{reviewSession.note}</p>
              )}
            </div>

            {/* Таблица */}
            <div className="px-5 pb-5 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-theme-border text-theme-text-sec text-left">
                    <th className="py-2 pr-3 font-semibold">№</th>
                    <th className="py-2 pr-3 font-semibold">Задание</th>
                    <th className="py-2 pr-3 font-semibold min-w-[14rem]">Ответ ученика</th>
                    <th className="py-2 pr-3 font-semibold">Правильный</th>
                    <th className="py-2 font-semibold">Балл</th>
                  </tr>
                </thead>
                <tbody>
                  {reviewSession.entries.map(entry => {
                    const formatted = formatAnswerForReview(entry.taskId, entry.userAnswer);
                    const answerColorClass =
                      entry.correct === true
                        ? 'text-green-600 dark:text-green-400'
                        : formatted.text
                          ? (entry.correct === false ? 'text-red-500 dark:text-red-400' : 'text-theme-text')
                          : 'text-theme-text-muted italic';

                    return (
                      <tr key={entry.position} className="border-b border-theme-border/50 hover:bg-theme-card/50 transition-colors">
                        <td className="py-2.5 pr-3 font-mono text-theme-text-sec">{entry.position}</td>
                        <td className="py-2.5 pr-3 text-theme-text">
                          {entry.taskId > 0 ? `ОГЭ ${entry.taskId}` : '—'}
                        </td>
                        <td className="py-2.5 pr-3 font-mono min-w-[14rem] break-words">
                          {formatted.isCode ? (
                            formatted.text ? (
                              <div>
                                <pre className={`font-mono text-xs whitespace-pre-wrap break-words max-h-40 overflow-y-auto ${answerColorClass}`}>
                                  {formatted.text}
                                </pre>
                                {formatted.meta && (
                                  <div className="text-[11px] text-theme-text-muted mt-1 font-sans">
                                    {formatted.meta}
                                  </div>
                                )}
                              </div>
                            ) : (
                              <span className="text-theme-text-muted italic">нет ответа</span>
                            )
                          ) : (
                            <span className={answerColorClass}>
                              {formatted.text || 'нет ответа'}
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 pr-3 font-mono text-theme-text-sec">
                          {entry.expectedDisplay}
                        </td>
                        <td className="py-2.5 whitespace-nowrap">
                          <div className="flex items-center gap-1">
                            {entry.correct === true ? (
                              <CheckCircle2 size={14} className="text-green-500 shrink-0" />
                            ) : entry.correct === false ? (
                              <XCircle size={14} className="text-red-400 shrink-0" />
                            ) : (
                              <Minus size={14} className="text-theme-text-muted shrink-0" />
                            )}
                            <span className="text-theme-text font-mono text-xs">
                              {entry.score !== null && entry.maxScore !== null
                                ? `${entry.score}/${entry.maxScore}`
                                : entry.maxScore !== null
                                  ? `—/${entry.maxScore}`
                                  : '—'}
                            </span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
      <RenameNameModal
        isOpen={isRenameOpen}
        onClose={() => setIsRenameOpen(false)}
        initialFirstName={student.first_name}
        initialLastName={student.last_name}
        confirmText="Имя изменится и у ученика в его личном кабинете, а также в журналах и экспортах. Выполненные работы сохранятся"
        onSubmit={handleRenameSubmit}
      />
    </div>
  );
};
