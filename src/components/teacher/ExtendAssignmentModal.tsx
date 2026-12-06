import React, { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import {
  buildDueDateIso,
  getExtendPrefill,
  getMoscowTimeString,
  getMoscowTodayDate,
} from '../../utils/dueDate';
import { getAssignmentStatus } from '../../utils/assignmentUi';

export interface ExtendAssignmentTarget {
  id: string;
  title: string;
  due_date: string | null;
  is_active: boolean;
}

export interface ExtendAssignmentModalProps {
  assignment: ExtendAssignmentTarget | null;
  onClose: () => void;
  extendAssignment: (id: string, dueDateIso: string | null) => Promise<{ error: string | null }>;
  toggleAssignment: (id: string, isActive: boolean) => Promise<{ error: string | null }>;
}

interface ExtendAssignmentModalInnerProps {
  assignment: ExtendAssignmentTarget;
  onClose: () => void;
  extendAssignment: (id: string, dueDateIso: string | null) => Promise<{ error: string | null }>;
  toggleAssignment: (id: string, isActive: boolean) => Promise<{ error: string | null }>;
}

const ExtendAssignmentModalInner: React.FC<ExtendAssignmentModalInnerProps> = ({
  assignment,
  onClose,
  extendAssignment,
  toggleAssignment,
}) => {
  const initialPrefill = getExtendPrefill(assignment.due_date);
  const [extendDate, setExtendDate] = useState(initialPrefill.date);
  const [extendTime, setExtendTime] = useState(initialPrefill.time);
  const [extendNoDueDate, setExtendNoDueDate] = useState(false);
  const [extendConfirmClose, setExtendConfirmClose] = useState(false);
  const [extendError, setExtendError] = useState<string | null>(null);
  const [extendSubmitting, setExtendSubmitting] = useState(false);

  const now = new Date();
  const status = getAssignmentStatus(assignment, now);
  const todayMsk = getMoscowTodayDate(now);
  const nowTimeMsk = getMoscowTimeString(now);
  const wasClosed = status === 'closed';
  const canCloseNow = status === 'active';
  const showAutoSubmitNote = status === 'expired' || status === 'closed';
  const submitLabel = extendNoDueDate
    ? wasClosed
      ? 'Открыть без срока'
      : 'Сохранить'
    : wasClosed
      ? 'Открыть и продлить'
      : 'Продлить';

  let liveDeadlineError: string | null = null;
  if (!extendNoDueDate) {
    if (!extendDate.trim()) {
      liveDeadlineError = 'Укажите дату срока';
    } else {
      const built = buildDueDateIso(extendDate, extendTime);
      if (!built || Date.parse(built) <= now.getTime()) {
        liveDeadlineError = `Срок должен быть позже текущего времени (сейчас ${nowTimeMsk} МСК)`;
      }
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (extendSubmitting) return;
    setExtendError(null);

    if (extendConfirmClose) {
      setExtendSubmitting(true);
      try {
        const res = await toggleAssignment(assignment.id, false);
        if (res?.error) {
          setExtendError(res.error);
          return;
        }
        onClose();
      } catch (err: unknown) {
        setExtendError(err instanceof Error ? err.message : 'Ошибка закрытия задания');
      } finally {
        setExtendSubmitting(false);
      }
      return;
    }

    let nextDueDateIso: string | null = null;
    if (!extendNoDueDate) {
      if (!extendDate.trim()) {
        setExtendError('Укажите дату срока');
        return;
      }
      const built = buildDueDateIso(extendDate, extendTime);
      if (!built || Date.parse(built) <= Date.now()) {
        setExtendError(`Срок должен быть позже текущего времени (сейчас ${getMoscowTimeString()} МСК)`);
        return;
      }
      nextDueDateIso = built;
    }

    setExtendSubmitting(true);
    try {
      const res = await extendAssignment(assignment.id, nextDueDateIso);
      if (res?.error) {
        setExtendError(res.error);
        return;
      }
      onClose();
    } catch (err: unknown) {
      setExtendError(err instanceof Error ? err.message : 'Ошибка продления задания');
    } finally {
      setExtendSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-xs"
      onClick={() => {
        if (!extendSubmitting) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="bg-theme-card rounded-2xl p-6 max-w-md w-full mx-4 space-y-4 border border-theme-border shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="text-base font-bold text-theme-text">
          {wasClosed ? 'Открыть и продлить' : 'Продлить срок'}
        </h3>

        <form noValidate onSubmit={handleSubmit} className="space-y-4">
          {extendConfirmClose ? (
            <>
              <p className="text-xs text-theme-text-sec leading-relaxed">
                Ученики больше не смогут открыть «{assignment.title}». Незавершённые работы будут сданы автоматически в течение 15 минут с теми ответами, что успели ввести. Работу можно снова открыть через «Продлить».
              </p>

              {extendError && (
                <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-xl flex items-center space-x-2 text-xs text-rose-600 dark:text-rose-400">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{extendError}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={extendSubmitting}
                  onClick={() => {
                    setExtendConfirmClose(false);
                    setExtendError(null);
                  }}
                  className="px-4 py-2 rounded-xl border border-theme-border text-theme-text-sec hover:bg-theme-bg transition-colors text-xs font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Назад
                </button>
                <button
                  type="submit"
                  disabled={extendSubmitting}
                  className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed text-white transition-colors text-xs font-semibold cursor-pointer"
                >
                  Закрыть работу
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-theme-text-muted uppercase tracking-wider">
                  Новый срок, МСК
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="date"
                    aria-label="Дата нового срока"
                    value={extendDate}
                    min={todayMsk}
                    disabled={extendNoDueDate || extendSubmitting}
                    onChange={(e) => {
                      setExtendDate(e.target.value);
                      setExtendError(null);
                    }}
                    className="w-full bg-theme-bg border border-theme-border rounded-xl px-3.5 py-2 text-sm text-theme-text focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed dark:[color-scheme:dark]"
                  />
                  <input
                    type="time"
                    aria-label="Время нового срока"
                    value={extendTime}
                    min={extendDate === todayMsk ? nowTimeMsk : undefined}
                    disabled={extendNoDueDate || extendSubmitting}
                    onChange={(e) => {
                      setExtendTime(e.target.value);
                      setExtendError(null);
                    }}
                    className="w-full bg-theme-bg border border-theme-border rounded-xl px-3.5 py-2 text-sm text-theme-text focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed dark:[color-scheme:dark]"
                  />
                </div>
                {liveDeadlineError && (
                  <p className="text-xs text-red-600 dark:text-red-400">
                    {liveDeadlineError}
                  </p>
                )}
                <p className="text-[11px] text-theme-text-muted">
                  Время по Москве (UTC+3), независимо от часового пояса вашего устройства
                </p>
              </div>

              <label className="flex items-center gap-2 text-xs font-medium text-theme-text cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={extendNoDueDate}
                  disabled={extendSubmitting}
                  onChange={(e) => {
                    setExtendNoDueDate(e.target.checked);
                    setExtendError(null);
                  }}
                  className="w-4 h-4 rounded border-theme-border text-blue-600 focus:ring-blue-500 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                />
                <span>Без срока</span>
              </label>

              {showAutoSubmitNote && (
                <p className="text-xs text-theme-text-sec leading-relaxed">
                  Работы, которые ученики не успели сдать до этого момента, уже сданы автоматически и останутся как есть
                </p>
              )}

              {extendError && (
                <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-xl flex items-center space-x-2 text-xs text-rose-600 dark:text-rose-400">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{extendError}</span>
                </div>
              )}

              <div className="flex items-center justify-between gap-2 pt-2">
                {canCloseNow ? (
                  <button
                    type="button"
                    disabled={extendSubmitting}
                    onClick={() => {
                      setExtendConfirmClose(true);
                      setExtendError(null);
                    }}
                    className="text-xs font-semibold text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Закрыть работу сейчас
                  </button>
                ) : (
                  <span />
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={extendSubmitting}
                    onClick={onClose}
                    className="px-4 py-2 rounded-xl border border-theme-border text-theme-text-sec hover:bg-theme-bg transition-colors text-xs font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Отмена
                  </button>
                  <button
                    type="submit"
                    disabled={extendSubmitting || Boolean(liveDeadlineError)}
                    className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white transition-colors text-xs font-semibold cursor-pointer"
                  >
                    {submitLabel}
                  </button>
                </div>
              </div>
            </>
          )}
        </form>
      </div>
    </div>
  );
};

export const ExtendAssignmentModal: React.FC<ExtendAssignmentModalProps> = ({
  assignment,
  onClose,
  extendAssignment,
  toggleAssignment,
}) => {
  if (!assignment) return null;

  return (
    <ExtendAssignmentModalInner
      key={assignment.id}
      assignment={assignment}
      onClose={onClose}
      extendAssignment={extendAssignment}
      toggleAssignment={toggleAssignment}
    />
  );
};
