import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { getSnapshot, subscribe } from '../lib/slowConnection';

export const SlowConnectionNotice: React.FC = () => {
  const isSlow = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (!isSlow && dismissed) {
      setDismissed(false);
    }
  }, [isSlow, dismissed]);

  if (!isSlow || dismissed) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[45] w-[calc(100%-2rem)] max-w-xl no-print"
    >
      <div className="rounded-2xl bg-theme-card border border-theme-border border-l-4 border-l-amber-500 shadow-xl px-3.5 py-2.5 sm:px-4 sm:py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4">
        <p className="text-sm text-theme-text leading-snug">
          Данные загружаются долго. Это связано с ограничениями интернета, а не с ошибкой сайта.
          Подождите до минуты или включите любой обход (например Zapret, WARP или VPN).
        </p>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="self-end sm:self-center shrink-0 rounded-xl border border-theme-border bg-theme-card hover:bg-theme-bg px-3 py-1.5 text-xs font-medium text-theme-text transition-colors cursor-pointer"
        >
          Закрыть
        </button>
      </div>
    </div>
  );
};
