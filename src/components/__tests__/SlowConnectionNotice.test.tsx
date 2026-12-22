import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act, cleanup } from '@testing-library/react';
import { SlowConnectionNotice } from '../SlowConnectionNotice';
import { SLOW_MS, MAX_TRACK_MS, trackStart, trackEnd } from '../../lib/slowConnection';

const EXPECTED_TEXT =
  'Данные загружаются долго. Это связано с ограничениями интернета, а не с ошибкой сайта. Подождите до минуты или включите любой обход (например Zapret, WARP или VPN).';

describe('SlowConnectionNotice', () => {
  const activeIds: number[] = [];

  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    act(() => {
      while (activeIds.length > 0) {
        trackEnd(activeIds.pop()!);
      }
    });
    cleanup();
    vi.useRealTimers();
  });

  it('не рендерится в обычном состоянии', () => {
    const { container } = render(<SlowConnectionNotice />);
    expect(container.innerHTML).toBe('');
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('появляется при slow = true снизу с нужным текстом и автоматически скрывается после MAX_TRACK_MS', () => {
    render(<SlowConnectionNotice />);

    act(() => {
      activeIds.push(trackStart());
      vi.advanceTimersByTime(SLOW_MS);
    });

    const notice = screen.getByRole('status');
    expect(notice.getAttribute('aria-live')).toBe('polite');
    expect(notice.className).toContain('fixed');
    expect(notice.className).toContain('bottom-4');
    expect(notice.className).toContain('z-[45]');
    expect(notice.className).toContain('no-print');
    expect(notice.textContent).toContain(EXPECTED_TEXT);
    expect(screen.getByRole('button', { name: 'Закрыть' })).toBeTruthy();

    act(() => {
      vi.advanceTimersByTime(MAX_TRACK_MS - SLOW_MS);
    });
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('закрывается кнопкой «Закрыть» и снова появляется при новом периоде медленной связи', () => {
    render(<SlowConnectionNotice />);

    let id1!: number;
    act(() => {
      id1 = trackStart();
      activeIds.push(id1);
      vi.advanceTimersByTime(SLOW_MS);
    });
    expect(screen.getByRole('status')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Закрыть' }));
    expect(screen.queryByRole('status')).toBeNull();

    // Пока первый период медленной связи продолжается, плашка не возвращается
    let id2!: number;
    act(() => {
      id2 = trackStart();
      activeIds.push(id2);
      vi.advanceTimersByTime(SLOW_MS);
    });
    expect(screen.queryByRole('status')).toBeNull();

    // Оба запроса завершились -> slow стал false
    act(() => {
      trackEnd(id1);
      trackEnd(id2);
      activeIds.length = 0;
    });
    expect(screen.queryByRole('status')).toBeNull();

    // Новый период медленной связи -> плашка снова видна
    act(() => {
      activeIds.push(trackStart());
      vi.advanceTimersByTime(SLOW_MS);
    });
    expect(screen.getByRole('status')).toBeTruthy();
    expect(screen.getByText(EXPECTED_TEXT)).toBeTruthy();
  });
});
