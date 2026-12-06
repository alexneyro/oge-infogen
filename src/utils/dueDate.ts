export const MOSCOW_TIME_ZONE = 'Europe/Moscow';
export const MOSCOW_OFFSET = '+03:00';

const mskPartsFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: MOSCOW_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

export interface MoscowDateTimeParts {
  year: string;
  month: string;
  day: string;
  hour: string;
  minute: string;
}

export function getMoscowDateTimeParts(
  input: Date | number | string = new Date()
): MoscowDateTimeParts | null {
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) return null;

  const parts = mskPartsFormatter.formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? '';

  const year = get('year');
  const month = get('month');
  const day = get('day');
  const hour = get('hour');
  const minute = get('minute');

  if (!year || !month || !day || !hour || !minute) return null;
  return { year, month, day, hour, minute };
}

/** Текущая дата YYYY-MM-DD в часовом поясе МСК (Europe/Moscow, UTC+3). */
export function getMoscowTodayDate(now: Date | number = new Date()): string {
  const p = getMoscowDateTimeParts(now);
  if (!p) return '';
  return `${p.year}-${p.month}-${p.day}`;
}

/** Текущее время HH:MM в часовом поясе МСК (Europe/Moscow, UTC+3). */
export function getMoscowTimeString(now: Date | number = new Date()): string {
  const p = getMoscowDateTimeParts(now);
  if (!p) return '';
  return `${p.hour}:${p.minute}`;
}

/** Время по умолчанию (+1 ч с округлением до 00 мин, не выходя за 23:59 текущих суток) в МСК. */
export function getMoscowDefaultDueTime(now: Date | number = new Date()): string {
  const p = getMoscowDateTimeParts(now);
  if (!p) return '23:59';
  const nextHour = Number(p.hour) + 1;
  if (nextHour >= 24) return '23:59';
  return `${String(nextHour).padStart(2, '0')}:00`;
}

/**
 * Собирает ISO-строку срока сдачи ДЗ с явным часовым поясом МСК (+03:00).
 * - Пустая дата -> null.
 * - Дата и время -> `${date}T${time}:00+03:00`.
 * - Только дата -> `${date}T23:59:00+03:00`.
 */
export function buildDueDateIso(
  date: string | null | undefined,
  time?: string | null
): string | null {
  const cleanDate = (date ?? '').trim();
  if (!cleanDate) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(cleanDate)) return null;

  const cleanTime = (time ?? '').trim();
  let normalizedTime: string;
  if (!cleanTime) {
    normalizedTime = '23:59:00';
  } else if (/^\d{2}:\d{2}$/.test(cleanTime)) {
    normalizedTime = `${cleanTime}:00`;
  } else if (/^\d{2}:\d{2}:\d{2}$/.test(cleanTime)) {
    normalizedTime = cleanTime;
  } else {
    return null;
  }

  const iso = `${cleanDate}T${normalizedTime}${MOSCOW_OFFSET}`;
  const parsedMs = Date.parse(iso);
  if (Number.isNaN(parsedMs)) return null;

  const check = getMoscowDateTimeParts(parsedMs);
  if (!check || `${check.year}-${check.month}-${check.day}` !== cleanDate) {
    return null;
  }

  return iso;
}

/** Разбирает ISO-строку срока на дату `YYYY-MM-DD` и время `HH:MM` в МСК (UTC+3). */
export function splitDueDateMsk(iso: string | null | undefined): { date: string; time: string } {
  if (!iso) return { date: '', time: '' };
  const p = getMoscowDateTimeParts(iso);
  if (!p) return { date: '', time: '' };
  return {
    date: `${p.year}-${p.month}-${p.day}`,
    time: `${p.hour}:${p.minute}`,
  };
}

/** Предзаполнение окна «Продлить»: будущий срок в МСК или сегодня + время по умолчанию (МСК). */
export function getExtendPrefill(
  dueDateIso: string | null | undefined,
  now: Date = new Date()
): { date: string; time: string } {
  const parsedMs = dueDateIso ? Date.parse(dueDateIso) : NaN;
  if (!Number.isNaN(parsedMs) && parsedMs > now.getTime()) {
    return splitDueDateMsk(dueDateIso);
  }
  return {
    date: getMoscowTodayDate(now),
    time: getMoscowDefaultDueTime(now),
  };
}

/** Формат даты и времени `DD.MM.YYYY HH:MM` в МСК (или `'—'`). */
export function formatDateMsk(iso: string | null | undefined): string {
  if (!iso) return '—';
  const p = getMoscowDateTimeParts(iso);
  if (!p) return '—';
  return `${p.day}.${p.month}.${p.year} ${p.hour}:${p.minute}`;
}

/** Формат только даты `DD.MM.YYYY` в МСК (или `'—'`). */
export function formatDateOnlyMsk(iso: string | null | undefined): string {
  if (!iso) return '—';
  const p = getMoscowDateTimeParts(iso);
  if (!p) return '—';
  return `${p.day}.${p.month}.${p.year}`;
}

/** Формат срока для UI: `'до DD.MM.YYYY HH:MM'` (или без `'до '` при `withPrefix: false`), иначе `'Без срока'`. */
export function formatDueDateMsk(
  iso: string | null | undefined,
  options?: { withPrefix?: boolean; emptyText?: string }
): string {
  const emptyText = options?.emptyText ?? 'Без срока';
  if (!iso) return emptyText;
  const formatted = formatDateMsk(iso);
  if (formatted === '—') return emptyText;
  const withPrefix = options?.withPrefix ?? true;
  return withPrefix ? `до ${formatted}` : formatted;
}
