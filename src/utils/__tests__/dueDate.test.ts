import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  buildDueDateIso,
  formatDateMsk,
  formatDateOnlyMsk,
  formatDueDateMsk,
  getExtendPrefill,
  getMoscowDefaultDueTime,
  getMoscowTimeString,
  getMoscowTodayDate,
  splitDueDateMsk,
} from '../dueDate';

describe('buildDueDateIso', () => {
  it('формирует ISO с часовым поясом МСК (+03:00) для даты и времени', () => {
    const iso = buildDueDateIso('2026-12-10', '18:30');
    expect(iso).toBe('2026-12-10T18:30:00+03:00');
    expect(new Date(iso!).toISOString()).toBe('2026-12-10T15:30:00.000Z');
  });

  it('принимает время с секундами без дублирования', () => {
    const iso = buildDueDateIso('2026-12-10', '18:30:45');
    expect(iso).toBe('2026-12-10T18:30:45+03:00');
    expect(new Date(iso!).toISOString()).toBe('2026-12-10T15:30:45.000Z');
  });

  it('подставляет 23:59:00+03:00, если время не указано', () => {
    expect(buildDueDateIso('2026-12-10', '')).toBe('2026-12-10T23:59:00+03:00');
    expect(buildDueDateIso('2026-12-10', '   ')).toBe('2026-12-10T23:59:00+03:00');
    expect(buildDueDateIso('2026-12-10', undefined)).toBe('2026-12-10T23:59:00+03:00');
    expect(buildDueDateIso('2026-12-10', null)).toBe('2026-12-10T23:59:00+03:00');

    const iso = buildDueDateIso('2026-12-10');
    expect(new Date(iso!).toISOString()).toBe('2026-12-10T20:59:00.000Z');
  });

  it('возвращает null при пустой или невалидной дате', () => {
    expect(buildDueDateIso('')).toBeNull();
    expect(buildDueDateIso('   ', '18:00')).toBeNull();
    expect(buildDueDateIso(null, '18:00')).toBeNull();
    expect(buildDueDateIso(undefined)).toBeNull();
    expect(buildDueDateIso('2026-02-31', '12:00')).toBeNull();
    expect(buildDueDateIso('10.12.2026', '12:00')).toBeNull();
    expect(buildDueDateIso('2026-12-10', '25:00')).toBeNull();
  });

  it('корректно обрабатывает границу суток и нового года между UTC и МСК', () => {
    // 00:00 МСК = 21:00 UTC предыдущего дня
    const midnightMsk = buildDueDateIso('2026-12-10', '00:00');
    expect(midnightMsk).toBe('2026-12-10T00:00:00+03:00');
    expect(new Date(midnightMsk!).toISOString()).toBe('2026-12-09T21:00:00.000Z');

    // 02:59 МСК = 23:59 UTC предыдущего дня
    const earlyMorningMsk = buildDueDateIso('2026-12-10', '02:59');
    expect(earlyMorningMsk).toBe('2026-12-10T02:59:00+03:00');
    expect(new Date(earlyMorningMsk!).toISOString()).toBe('2026-12-09T23:59:00.000Z');

    // 1 января 01:00 МСК = 31 декабря 22:00 UTC
    const newYearMsk = buildDueDateIso('2026-01-01', '01:00');
    expect(newYearMsk).toBe('2026-01-01T01:00:00+03:00');
    expect(new Date(newYearMsk!).toISOString()).toBe('2025-12-31T22:00:00.000Z');
  });
});

describe('Московские дата/время по умолчанию и форматирование', () => {
  it('вычисляет сегодняшнюю дату и время в МСК в интервале 00:00–02:59 МСК', () => {
    // 2026-12-06T21:05:00Z = 2026-12-07 00:05 МСК
    const now = new Date('2026-12-06T21:05:00Z');
    expect(getMoscowTodayDate(now)).toBe('2026-12-07');
    expect(getMoscowTimeString(now)).toBe('00:05');
    expect(getMoscowDefaultDueTime(now)).toBe('01:00');
  });

  it('не переваливает getMoscowDefaultDueTime за 23:59 после 23:00 МСК', () => {
    // 2026-12-07T20:30:00Z = 2026-12-07 23:30 МСК
    const lateMsk = new Date('2026-12-07T20:30:00Z');
    expect(getMoscowTodayDate(lateMsk)).toBe('2026-12-07');
    expect(getMoscowTimeString(lateMsk)).toBe('23:30');
    expect(getMoscowDefaultDueTime(lateMsk)).toBe('23:59');
  });

  it('форматирует срок сдачи в часовом поясе МСК независимо от локальной TZ', () => {
    // 2026-12-06T21:15:00Z = 07.12.2026 00:15 МСК
    const utcInstant = '2026-12-06T21:15:00.000Z';
    expect(formatDateMsk(utcInstant)).toBe('07.12.2026 00:15');
    expect(formatDateOnlyMsk(utcInstant)).toBe('07.12.2026');
    expect(formatDueDateMsk(utcInstant)).toBe('до 07.12.2026 00:15');
    expect(formatDueDateMsk(utcInstant, { withPrefix: false })).toBe('07.12.2026 00:15');

    // 2026-12-10T18:30:00+03:00 всегда отображается как 10.12.2026 18:30
    expect(formatDueDateMsk('2026-12-10T18:30:00+03:00')).toBe('до 10.12.2026 18:30');

    expect(formatDateMsk(null)).toBe('—');
    expect(formatDueDateMsk(null)).toBe('Без срока');
  });

  it('splitDueDateMsk разбирает ISO-срок на дату и время в МСК независимо от локальной TZ', () => {
    expect(splitDueDateMsk('2026-12-06T21:15:00.000Z')).toEqual({
      date: '2026-12-07',
      time: '00:15',
    });
    expect(splitDueDateMsk('2026-12-10T18:30:00+03:00')).toEqual({
      date: '2026-12-10',
      time: '18:30',
    });
    expect(splitDueDateMsk(null)).toEqual({ date: '', time: '' });
    expect(splitDueDateMsk(undefined)).toEqual({ date: '', time: '' });
    expect(splitDueDateMsk('not-a-date')).toEqual({ date: '', time: '' });
  });
});

describe('getExtendPrefill', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('возвращает текущий срок в МСК, если due_date в будущем', () => {
    const now = new Date('2026-12-07T13:53:00Z'); // 2026-12-07 16:53 МСК
    // 2026-12-08T21:15:00Z = 2026-12-09 00:15 МСК
    expect(getExtendPrefill('2026-12-08T21:15:00.000Z', now)).toEqual({
      date: '2026-12-09',
      time: '00:15',
    });
  });

  it('для истёкшего срока в 16:53 МСК возвращает сегодняшнюю дату и время из getMoscowDefaultDueTime (17:00)', () => {
    // 2026-12-07 16:53 МСК = 2026-12-07T13:53:00Z
    const now = new Date('2026-12-07T13:53:00Z');
    expect(getExtendPrefill('2026-12-05T18:00:00+03:00', now)).toEqual({
      date: '2026-12-07',
      time: getMoscowDefaultDueTime(now),
    });
    expect(getExtendPrefill('2026-12-05T18:00:00+03:00', now).time).toBe('17:00');
  });

  it('для истёкшего срока в 23:30 МСК ограничивает время 23:59', () => {
    // 2026-12-07 23:30 МСК = 2026-12-07T20:30:00Z
    const now = new Date('2026-12-07T20:30:00Z');
    expect(getExtendPrefill('2026-12-07T18:00:00+03:00', now)).toEqual({
      date: '2026-12-07',
      time: '23:59',
    });
  });

  it('для истёкшего срока в 01:15 МСК (22:15 UTC предыдущего дня) использует текущую дату по МСК и работает с vi.setSystemTime', () => {
    vi.useFakeTimers();
    // 2026-12-06T22:15:00Z = 2026-12-07 01:15 МСК
    vi.setSystemTime(new Date('2026-12-06T22:15:00Z'));
    expect(getExtendPrefill('2026-12-05T10:00:00+03:00')).toEqual({
      date: '2026-12-07',
      time: '02:00',
    });
  });
});

