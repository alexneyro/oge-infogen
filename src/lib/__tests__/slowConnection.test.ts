import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  SLOW_MS,
  MAX_TRACK_MS,
  trackStart,
  trackEnd,
  subscribe,
  getSnapshot,
} from '../slowConnection';

describe('slowConnection store', () => {
  const activeIds: number[] = [];

  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    while (activeIds.length > 0) {
      trackEnd(activeIds.pop()!);
    }
    vi.useRealTimers();
  });

  it('запрос короче порога оставляет slow = false и очищает таймер при завершении', () => {
    const listener = vi.fn();
    const unsub = subscribe(listener);

    const id = trackStart();
    activeIds.push(id);
    expect(getSnapshot()).toBe(false);
    expect(vi.getTimerCount()).toBe(1);

    vi.advanceTimersByTime(SLOW_MS - 1);
    expect(getSnapshot()).toBe(false);

    trackEnd(id);
    activeIds.pop();

    expect(getSnapshot()).toBe(false);
    expect(vi.getTimerCount()).toBe(0);

    vi.advanceTimersByTime(SLOW_MS * 2);
    expect(getSnapshot()).toBe(false);
    expect(listener).not.toHaveBeenCalled();

    unsub();
  });

  it('запрос дольше порога включает slow = true, после завершения возвращает false и очищает таймер', () => {
    const listener = vi.fn();
    const unsub = subscribe(listener);

    const id = trackStart();
    activeIds.push(id);

    vi.advanceTimersByTime(SLOW_MS - 1);
    expect(getSnapshot()).toBe(false);

    vi.advanceTimersByTime(1);
    expect(getSnapshot()).toBe(true);
    expect(listener).toHaveBeenCalledTimes(1);
    // Таймер остаётся один — до MAX_TRACK_MS
    expect(vi.getTimerCount()).toBe(1);

    trackEnd(id);
    activeIds.pop();

    expect(getSnapshot()).toBe(false);
    expect(listener).toHaveBeenCalledTimes(2);
    expect(vi.getTimerCount()).toBe(0);

    unsub();
  });

  it('через MAX_TRACK_MS плашка снимается даже для незавершённого запроса, поздний trackEnd безопасен', () => {
    const listener = vi.fn();
    const unsub = subscribe(listener);

    const id = trackStart();
    activeIds.push(id);

    vi.advanceTimersByTime(SLOW_MS);
    expect(getSnapshot()).toBe(true);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(1);

    vi.advanceTimersByTime(MAX_TRACK_MS - SLOW_MS - 1);
    expect(getSnapshot()).toBe(true);

    vi.advanceTimersByTime(1);
    expect(getSnapshot()).toBe(false);
    expect(listener).toHaveBeenCalledTimes(2);
    expect(vi.getTimerCount()).toBe(0);

    // Поздний trackEnd не ломает состояние и не вызывает лишних уведомлений
    trackEnd(id);
    activeIds.pop();
    expect(getSnapshot()).toBe(false);
    expect(listener).toHaveBeenCalledTimes(2);
    expect(vi.getTimerCount()).toBe(0);

    unsub();
  });

  it('корректно обрабатывает несколько одновременных запросов с разным временем старта и MAX_TRACK_MS', () => {
    const listener = vi.fn();
    const unsub = subscribe(listener);

    const id1 = trackStart();
    activeIds.push(id1);

    vi.advanceTimersByTime(6000);
    const id2 = trackStart();
    activeIds.push(id2);

    // Один таймер, привязанный к самому раннему запросу
    expect(vi.getTimerCount()).toBe(1);
    expect(getSnapshot()).toBe(false);

    // t=10000: id1 пересекает SLOW_MS -> slow = true
    vi.advanceTimersByTime(4000);
    expect(getSnapshot()).toBe(true);
    expect(listener).toHaveBeenCalledTimes(1);

    // t=11000: id1 завершается, id2 ещё младше SLOW_MS -> slow = false и ставится новый таймер
    vi.advanceTimersByTime(1000);
    trackEnd(id1);
    activeIds.splice(activeIds.indexOf(id1), 1);
    expect(getSnapshot()).toBe(false);
    expect(listener).toHaveBeenCalledTimes(2);
    expect(vi.getTimerCount()).toBe(1);

    // t=16000: id2 пересекает SLOW_MS -> slow = true
    vi.advanceTimersByTime(5000);
    expect(getSnapshot()).toBe(true);
    expect(listener).toHaveBeenCalledTimes(3);

    // t=36000: id2 пересекает MAX_TRACK_MS -> slow = false и таймеров больше нет
    vi.advanceTimersByTime(MAX_TRACK_MS - SLOW_MS);
    expect(getSnapshot()).toBe(false);
    expect(listener).toHaveBeenCalledTimes(4);
    expect(vi.getTimerCount()).toBe(0);

    trackEnd(id2);
    activeIds.splice(activeIds.indexOf(id2), 1);
    expect(getSnapshot()).toBe(false);

    unsub();
  });

  it('при двух зависших запросах плашка держится до MAX_TRACK_MS более позднего запроса', () => {
    const id1 = trackStart();
    activeIds.push(id1);

    vi.advanceTimersByTime(15000);
    // id1 уже slow (age 15000); id2 стартует (age 0)
    const id2 = trackStart();
    activeIds.push(id2);
    expect(getSnapshot()).toBe(true);
    expect(vi.getTimerCount()).toBe(1);

    // t=30000: id1 истёк (age 30000), но id2 уже slow (age 15000 < 30000) -> остаётся true
    vi.advanceTimersByTime(15000);
    expect(getSnapshot()).toBe(true);
    expect(vi.getTimerCount()).toBe(1);

    // t=45000: id2 тоже истёк (age 30000) -> false, таймеров нет
    vi.advanceTimersByTime(15000);
    expect(getSnapshot()).toBe(false);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('при истечении первого запроса и незрелом втором плашка гаснет и снова включается для второго', () => {
    const id1 = trackStart();
    activeIds.push(id1);

    vi.advanceTimersByTime(25000);
    const id2 = trackStart();
    activeIds.push(id2);
    expect(getSnapshot()).toBe(true);

    // t=30000: id1 истёк, id2 age=5000 < 10000 -> false
    vi.advanceTimersByTime(5000);
    expect(getSnapshot()).toBe(false);
    expect(vi.getTimerCount()).toBe(1);

    // t=35000: id2 age=10000 -> снова true
    vi.advanceTimersByTime(5000);
    expect(getSnapshot()).toBe(true);

    // t=55000: id2 age=30000 -> false, таймеров нет
    vi.advanceTimersByTime(20000);
    expect(getSnapshot()).toBe(false);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('повторный trackEnd с тем же id безопасен и не ломает состояние', () => {
    const id1 = trackStart();
    activeIds.push(id1);

    vi.advanceTimersByTime(SLOW_MS);
    expect(getSnapshot()).toBe(true);

    trackEnd(id1);
    activeIds.pop();
    expect(getSnapshot()).toBe(false);

    trackEnd(id1);
    trackEnd(999999);
    expect(getSnapshot()).toBe(false);
    expect(vi.getTimerCount()).toBe(0);
  });
});
