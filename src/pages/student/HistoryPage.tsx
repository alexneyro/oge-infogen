import React, { useState } from 'react';
import { History, Zap, FileText, Layers, ClipboardList, Eye, CheckCircle2, XCircle, X, Users, Check, Minus } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useSessionHistory } from '../../hooks/useSessionHistory';
import { supabase } from '../../lib/supabase';
import {
  buildReviewEntriesFromAnswers,
  formatAnswerForReview,
  getUnscoredTasksNote,
  type ReviewEntry,
} from '../../utils/sessionAnswers';
import {
  type HistoryCategory,
  CATEGORY_FILTERS,
  getSessionCategory,
} from '../../utils/sessionCategory';

const PAGE_SIZE = 50;

export const HistoryPage: React.FC = () => {
  const { user } = useAuth();

  const [enabledCategories, setEnabledCategories] = useState<Set<HistoryCategory>>(
    () => new Set<HistoryCategory>(['trainer', 'variant', 'homework', 'classwork', 'mock'])
  );
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const {
    sessions,
    loading: sessionsLoading,
    error: sessionsError,
    reload: reloadSessions,
  } = useSessionHistory(user?.id);
  const [reviewSession, setReviewSession] = useState<{
    title: string;
    entries: ReviewEntry[];
    note: string | null;
  } | null>(null);
  const [reviewLoading, setReviewLoading] = useState(false);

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

      const entries = buildReviewEntriesFromAnswers(
        data.answers,
        data.variant_seed || fallbackSetCode || null
      );
      const note = getUnscoredTasksNote(data.answers);
      setReviewSession({ title, entries, note });
    } finally {
      setReviewLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center space-x-2.5 pb-4 border-b border-theme-border">
        <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
          <History className="w-5 h-5" />
        </div>
        <h1 className="text-lg font-bold text-theme-text">История решений</h1>
      </div>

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

                  let modeLabel: string;
                  let ModeIcon: React.ElementType | null = null;
                  if (s.mode === 'single') {
                    modeLabel = 'Тренажёр';
                    ModeIcon = Zap;
                  } else if (s.mode === 'variant') {
                    modeLabel = 'Вариант';
                    ModeIcon = FileText;
                  } else if (s.mode === 'mock') {
                    modeLabel = 'Пробник';
                    ModeIcon = FileText;
                  } else if (s.mode === 'set') {
                    if (s.assignment_type === 'homework') {
                      modeLabel = 'ДЗ';
                      ModeIcon = ClipboardList;
                    } else if (s.assignment_type === 'classwork') {
                      modeLabel = 'Классная';
                      ModeIcon = Users;
                    } else {
                      modeLabel = 'Набор';
                      ModeIcon = Layers;
                    }
                  } else {
                    modeLabel = s.mode;
                  }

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
                        {s.assignment_title ? (
                          <div className="flex items-center gap-1.5">
                            <ClipboardList size={14} className="text-theme-text-sec shrink-0" />
                            <span>{s.assignment_title}</span>
                          </div>
                        ) : (
                          '—'
                        )}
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
                            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800 text-xs font-medium hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition-colors cursor-pointer"
                          >
                            <Eye size={12} />
                            Ответы
                          </button>
                        ) : '—'}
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
            <div className="flex items-center justify-between p-5 border-b border-theme-border sticky top-0 bg-theme-bg z-10">
              <div>
                <h3 className="text-lg font-bold text-theme-text">Мои ответы</h3>
                <p className="text-sm text-theme-text-sec mt-0.5">{reviewSession.title}</p>
              </div>
              <div className="flex items-center gap-2">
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
    </div>
  );
};
