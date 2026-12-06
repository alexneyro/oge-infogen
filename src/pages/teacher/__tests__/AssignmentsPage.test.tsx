import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within, cleanup } from '@testing-library/react';
import { useState } from 'react';

const {
  useAssignmentsMock,
  useClassesMock,
  navigateMock,
  fetchAssignmentsMock,
  toggleAssignmentMock,
  extendAssignmentMock,
  deleteAssignmentMock,
} = vi.hoisted(() => ({
  useAssignmentsMock: vi.fn(),
  useClassesMock: vi.fn(),
  navigateMock: vi.fn(),
  fetchAssignmentsMock: vi.fn(),
  toggleAssignmentMock: vi.fn(),
  extendAssignmentMock: vi.fn(),
  deleteAssignmentMock: vi.fn(),
}));

vi.mock('react-router-dom', () => ({
  useNavigate: () => navigateMock,
}));

vi.mock('../../../hooks/useAssignments', () => ({
  useAssignments: useAssignmentsMock,
}));

vi.mock('../../../hooks/useClasses', () => ({
  useClasses: useClassesMock,
}));

import { AssignmentsPage } from '../AssignmentsPage';

describe('teacher AssignmentsPage — фильтр по классам', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    fetchAssignmentsMock.mockResolvedValue(undefined);
    useClassesMock.mockReturnValue({
      classes: [
        { id: 'c10', name: '10А', invite_code: 'AAA111', created_at: '2026-10-01T10:00:00Z', is_archived: false, members: [] },
        { id: 'c9a', name: '9А', invite_code: 'BBB222', created_at: '2026-10-02T10:00:00Z', is_archived: false, members: [] },
        { id: 'c9b', name: '9Б', invite_code: 'CCC333', created_at: '2026-10-03T10:00:00Z', is_archived: false, members: [] },
      ],
      loading: false,
      error: null,
    });
    useAssignmentsMock.mockReturnValue({
      assignments: [
        {
          id: 'a1',
          class_id: 'c9a',
          class_name: '9А',
          title: 'ДЗ по графам',
          variant_seed: null,
          set_config: null,
          due_date: null,
          max_attempts: null,
          hide_review: false,
          assignment_type: 'homework',
          created_at: '2026-11-10T10:00:00Z',
          is_active: true,
        },
      ],
      loading: false,
      error: null,
      fetchAssignments: fetchAssignmentsMock,
      toggleAssignment: toggleAssignmentMock,
      extendAssignment: extendAssignmentMock,
      deleteAssignment: deleteAssignmentMock,
    });
  });

  afterEach(() => {
    cleanup();
  });

  it('при 3 классах и заданиях только у одного показывает в select «Все классы» и все 3 класса', () => {
    render(<AssignmentsPage />);

    const selects = screen.getAllByRole('combobox');
    const classSelect = selects[0] as HTMLSelectElement;
    const optionTexts = Array.from(classSelect.options).map((o) => o.text);

    expect(optionTexts).toEqual(['Все классы', '9А', '9Б', '10А']);
    expect(screen.getByText('ДЗ по графам')).toBeTruthy();
  });

  it('выбор класса без заданий показывает «Вы пока не выдавали задания этому классу»', () => {
    render(<AssignmentsPage />);

    const classSelect = screen.getAllByRole('combobox')[0] as HTMLSelectElement;
    fireEvent.change(classSelect, { target: { value: 'c10' } });

    expect(classSelect.value).toBe('c10');
    expect(screen.queryByText('ДЗ по графам')).toBeNull();
    expect(screen.getByText('Вы пока не выдавали задания этому классу')).toBeTruthy();
  });

  it('при 60 заданиях видно 50 и кнопка «Показать ещё», после клика видно 60 и кнопка исчезла', () => {
    const manyAssignments = Array.from({ length: 60 }, (_, idx) => ({
      id: `a-${idx + 1}`,
      class_id: 'c9a',
      class_name: '9А',
      title: `Задание #${idx + 1}`,
      variant_seed: null,
      set_config: null,
      due_date: null,
      max_attempts: null,
      hide_review: false,
      assignment_type: 'homework' as const,
      created_at: '2026-11-10T10:00:00Z',
      is_active: true,
    }));

    useAssignmentsMock.mockReturnValue({
      assignments: manyAssignments,
      loading: false,
      error: null,
      fetchAssignments: fetchAssignmentsMock,
      toggleAssignment: toggleAssignmentMock,
      extendAssignment: extendAssignmentMock,
      deleteAssignment: deleteAssignmentMock,
    });

    render(<AssignmentsPage />);

    expect(screen.getByText('Задание #1')).toBeTruthy();
    expect(screen.getByText('Задание #50')).toBeTruthy();
    expect(screen.queryByText('Задание #51')).toBeNull();
    expect(screen.getByText('Показано 50 из 60')).toBeTruthy();

    const showMoreBtn = screen.getByRole('button', { name: 'Показать ещё' });
    fireEvent.click(showMoreBtn);

    expect(screen.getByText('Задание #60')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Показать ещё' })).toBeNull();
    expect(screen.queryByText(/Показано 60 из 60/)).toBeNull();
  });

  it('смена фильтра сбрасывает счётчик на 50', () => {
    const manyAssignments = Array.from({ length: 60 }, (_, idx) => ({
      id: `a-${idx + 1}`,
      class_id: 'c9a',
      class_name: '9А',
      title: `Задание #${idx + 1}`,
      variant_seed: null,
      set_config: null,
      due_date: null,
      max_attempts: null,
      hide_review: false,
      assignment_type: 'homework' as const,
      created_at: '2026-11-10T10:00:00Z',
      is_active: true,
    }));

    useAssignmentsMock.mockReturnValue({
      assignments: manyAssignments,
      loading: false,
      error: null,
      fetchAssignments: fetchAssignmentsMock,
      toggleAssignment: toggleAssignmentMock,
      extendAssignment: extendAssignmentMock,
      deleteAssignment: deleteAssignmentMock,
    });

    render(<AssignmentsPage />);

    fireEvent.click(screen.getByRole('button', { name: 'Показать ещё' }));
    expect(screen.getByText('Задание #60')).toBeTruthy();

    // Смена фильтра по типу (на «Домашние») сбрасывает счётчик на 50
    fireEvent.click(screen.getByRole('button', { name: 'Домашние' }));

    expect(screen.getByText('Задание #50')).toBeTruthy();
    expect(screen.queryByText('Задание #51')).toBeNull();
    expect(screen.getByText('Показано 50 из 60')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Показать ещё' })).toBeTruthy();
  });

  it('для audience="selected" показывает пометку «Выбранные ученики», а для audience="class" не показывает', () => {
    useAssignmentsMock.mockReturnValue({
      assignments: [
        {
          id: 'a-sel',
          class_id: 'c9a',
          class_name: '9А',
          title: 'Для выбранных',
          variant_seed: null,
          set_config: null,
          due_date: null,
          max_attempts: null,
          hide_review: false,
          assignment_type: 'homework',
          audience: 'selected',
          created_at: '2026-11-10T10:00:00Z',
          is_active: true,
        },
        {
          id: 'a-cls',
          class_id: 'c9a',
          class_name: '9А',
          title: 'Для всего класса',
          variant_seed: null,
          set_config: null,
          due_date: null,
          max_attempts: null,
          hide_review: false,
          assignment_type: 'homework',
          audience: 'class',
          created_at: '2026-11-10T10:00:00Z',
          is_active: true,
        },
      ],
      loading: false,
      error: null,
      fetchAssignments: fetchAssignmentsMock,
      toggleAssignment: toggleAssignmentMock,
      extendAssignment: extendAssignmentMock,
      deleteAssignment: deleteAssignmentMock,
    });

    render(<AssignmentsPage />);

    const badges = screen.getAllByText('Выбранные ученики');
    expect(badges).toHaveLength(1);
    const selectedRow = screen.getByText('Для выбранных').closest('tr')!;
    const classRow = screen.getByText('Для всего класса').closest('tr')!;
    expect(selectedRow.textContent).toContain('Выбранные ученики');
    expect(classRow.textContent).not.toContain('Выбранные ученики');
  });

  it('показывает колонку «Тип» сразу после «Название» с цветными бейджами «Домашняя» и «Классная» и согласуется с фильтром', () => {
    useAssignmentsMock.mockReturnValue({
      assignments: [
        {
          id: 'a-hw',
          class_id: 'c9a',
          class_name: '9А',
          title: 'Домашняя работа 1',
          variant_seed: null,
          set_config: null,
          due_date: null,
          max_attempts: null,
          hide_review: false,
          assignment_type: 'homework',
          audience: 'class',
          created_at: '2026-11-10T10:00:00Z',
          is_active: true,
        },
        {
          id: 'a-cw',
          class_id: 'c9a',
          class_name: '9А',
          title: 'Классная работа 1',
          variant_seed: null,
          set_config: null,
          due_date: null,
          max_attempts: null,
          hide_review: false,
          assignment_type: 'classwork',
          audience: 'class',
          created_at: '2026-11-11T10:00:00Z',
          is_active: true,
        },
        {
          id: 'a-legacy',
          class_id: 'c9a',
          class_name: '9А',
          title: 'Старое задание без типа',
          variant_seed: null,
          set_config: null,
          due_date: null,
          max_attempts: null,
          hide_review: false,
          assignment_type: undefined as unknown as 'homework',
          audience: 'selected',
          created_at: '2026-11-12T10:00:00Z',
          is_active: true,
        },
      ],
      loading: false,
      error: null,
      fetchAssignments: fetchAssignmentsMock,
      toggleAssignment: toggleAssignmentMock,
      extendAssignment: extendAssignmentMock,
      deleteAssignment: deleteAssignmentMock,
    });

    const { container } = render(<AssignmentsPage />);

    const table = container.querySelector('table')!;
    expect(table.parentElement?.className).toContain('overflow-x-auto');

    const headers = Array.from(table.querySelectorAll('thead th')).map((th) => th.textContent?.trim());
    expect(headers).toEqual(['Название', 'Тип', 'Класс', 'Срок (МСК)', 'Статус', 'Дата создания', 'Действия']);

    const hwRow = screen.getByText('Домашняя работа 1').closest('tr')!;
    const hwTypeCell = hwRow.querySelectorAll('td')[1];
    const hwBadge = hwTypeCell.querySelector('span')!;
    expect(hwBadge.textContent).toBe('Домашняя');
    expect(hwBadge.className).toContain('px-2.5 py-1 rounded-lg text-[11px] font-bold');
    expect(hwBadge.className).toContain('bg-blue-50');
    expect(hwBadge.className).toContain('text-blue-700');
    expect(hwBadge.className).toContain('border-blue-300');
    expect(hwBadge.className).toContain('dark:bg-blue-950/50');
    expect(hwBadge.className).toContain('dark:text-blue-300');
    expect(hwBadge.className).toContain('dark:border-blue-800');

    const cwRow = screen.getByText('Классная работа 1').closest('tr')!;
    const cwTypeCell = cwRow.querySelectorAll('td')[1];
    const cwBadge = cwTypeCell.querySelector('span')!;
    expect(cwBadge.textContent).toBe('Классная');
    expect(cwBadge.className).toContain('px-2.5 py-1 rounded-lg text-[11px] font-bold');
    expect(cwBadge.className).toContain('bg-teal-50');
    expect(cwBadge.className).toContain('text-teal-700');
    expect(cwBadge.className).toContain('border-teal-300');
    expect(cwBadge.className).toContain('dark:bg-teal-950/50');
    expect(cwBadge.className).toContain('dark:text-teal-300');
    expect(cwBadge.className).toContain('dark:border-teal-800');

    const legacyRow = screen.getByText('Старое задание без типа').closest('tr')!;
    const legacyTypeCell = legacyRow.querySelectorAll('td')[1];
    expect(legacyTypeCell.textContent).toBe('Домашняя');
    expect(legacyRow.textContent).toContain('Выбранные ученики');

    fireEvent.click(screen.getByRole('button', { name: 'Классные' }));
    expect(screen.getByText('Классная работа 1')).toBeTruthy();
    expect(screen.queryByText('Домашняя работа 1')).toBeNull();
    expect(screen.queryByText('Старое задание без типа')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Домашние' }));
    expect(screen.queryByText('Классная работа 1')).toBeNull();
    expect(screen.getByText('Домашняя работа 1')).toBeTruthy();
    expect(screen.getByText('Старое задание без типа')).toBeTruthy();
  });
});

describe('teacher AssignmentsPage — действия и продление срока', () => {
  const makeAssignment = (overrides: Record<string, unknown> = {}) => ({
    id: 'a-1',
    class_id: 'c9a',
    class_name: '9А',
    title: 'Тестовая работа',
    variant_seed: null,
    set_config: null,
    due_date: null as string | null,
    max_attempts: null,
    hide_review: false,
    assignment_type: 'homework' as const,
    audience: 'class' as const,
    created_at: '2026-12-01T10:00:00Z',
    is_active: true,
    ...overrides,
  });

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers({ toFake: ['Date'] });
    // 2026-12-06T22:15:00Z = 2026-12-07 01:15 МСК
    vi.setSystemTime(new Date('2026-12-06T22:15:00Z'));
    fetchAssignmentsMock.mockResolvedValue(undefined);
    extendAssignmentMock.mockResolvedValue({ error: null });
    toggleAssignmentMock.mockResolvedValue({ error: null });
    deleteAssignmentMock.mockResolvedValue({ error: null });
    useClassesMock.mockReturnValue({
      classes: [
        { id: 'c9a', name: '9А', invite_code: 'BBB222', created_at: '2026-10-02T10:00:00Z', is_archived: false, members: [] },
      ],
      loading: false,
      error: null,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    cleanup();
  });

  it('показывает правильный набор кнопок (1 основная фиксированной ширины + корзина) и выравнивание таблицы для всех 5 состояний работы', () => {
    useAssignmentsMock.mockReturnValue({
      assignments: [
        makeAssignment({ id: 'a-no-due-active', title: 'Без срока активна', due_date: null, is_active: true }),
        makeAssignment({ id: 'a-no-due-closed', title: 'Без срока закрыта', due_date: null, is_active: false }),
        makeAssignment({ id: 'a-due-active', title: 'Со сроком активна', due_date: '2026-12-10T18:00:00+03:00', is_active: true }),
        makeAssignment({ id: 'a-due-expired', title: 'Со сроком истекла', due_date: '2026-12-05T18:00:00+03:00', is_active: true }),
        makeAssignment({ id: 'a-due-closed', title: 'Со сроком закрыта', due_date: '2026-12-10T18:00:00+03:00', is_active: false }),
      ],
      loading: false,
      error: null,
      fetchAssignments: fetchAssignmentsMock,
      toggleAssignment: toggleAssignmentMock,
      extendAssignment: extendAssignmentMock,
      deleteAssignment: deleteAssignmentMock,
    });

    const { container } = render(<AssignmentsPage />);

    const table = container.querySelector('table')!;
    const headers = Array.from(table.querySelectorAll('thead th'));
    const actionsHeader = headers[headers.length - 1];
    expect(actionsHeader.textContent?.trim()).toBe('Действия');
    expect(actionsHeader.className).toContain('text-center');
    expect(actionsHeader.className).toContain('pl-4');
    expect(actionsHeader.className).toContain('pr-[60px]');

    // 1. Без срока, активна -> «Закрыть»
    const r1 = screen.getByText('Без срока активна').closest('tr')!;
    const closeBtn1 = within(r1).getByRole('button', { name: 'Закрыть' });
    expect(closeBtn1.className).toContain('w-28');
    expect(closeBtn1.className).toContain('justify-center');
    expect(within(r1).queryByRole('button', { name: 'Открыть' })).toBeNull();
    expect(within(r1).queryByRole('button', { name: 'Продлить' })).toBeNull();

    // 2. Без срока, закрыта -> «Открыть»
    const r2 = screen.getByText('Без срока закрыта').closest('tr')!;
    const openBtn2 = within(r2).getByRole('button', { name: 'Открыть' });
    expect(openBtn2.className).toContain('w-28');
    expect(openBtn2.className).toContain('justify-center');
    expect(within(r2).queryByRole('button', { name: 'Закрыть' })).toBeNull();
    expect(within(r2).queryByRole('button', { name: 'Продлить' })).toBeNull();

    // 3. Со сроком, активна -> только «Продлить» (плюс удаление), без «Закрыть»
    const r3 = screen.getByText('Со сроком активна').closest('tr')!;
    const extendBtn3 = within(r3).getByRole('button', { name: 'Продлить' });
    expect(extendBtn3.className).toContain('w-28');
    expect(extendBtn3.className).toContain('justify-center');
    expect(within(r3).queryByRole('button', { name: 'Закрыть' })).toBeNull();
    expect(within(r3).queryByRole('button', { name: 'Открыть' })).toBeNull();

    // 4. Со сроком, истёк -> только «Продлить»
    const r4 = screen.getByText('Со сроком истекла').closest('tr')!;
    expect(within(r4).getByText('Истёк срок')).toBeTruthy();
    expect(within(r4).getByRole('button', { name: 'Продлить' })).toBeTruthy();
    expect(within(r4).queryByRole('button', { name: 'Закрыть' })).toBeNull();
    expect(within(r4).queryByRole('button', { name: 'Открыть' })).toBeNull();

    // 5. Со сроком, закрыта вручную -> только «Продлить»
    const r5 = screen.getByText('Со сроком закрыта').closest('tr')!;
    expect(within(r5).getByText('Закрыто')).toBeTruthy();
    expect(within(r5).getByRole('button', { name: 'Продлить' })).toBeTruthy();
    expect(within(r5).queryByRole('button', { name: 'Закрыть' })).toBeNull();
    expect(within(r5).queryByRole('button', { name: 'Открыть' })).toBeNull();

    // Проверяем nowrap/tabular-nums у колонки срока, выравнивание по центру и фиксированную ширину корзины
    for (const row of [r1, r2, r3, r4, r5]) {
      const cells = row.querySelectorAll('td');
      expect(cells[3].className).toContain('whitespace-nowrap');
      expect(cells[3].className).toContain('tabular-nums');
      expect(cells[6].className).toContain('text-center');
      expect(cells[6].querySelector('div')?.className).toContain('justify-center');
      expect(within(row).getAllByRole('button')).toHaveLength(2);
      const deleteBtn = within(row).getByTitle('Удалить задание');
      expect(deleteBtn.className).toContain('w-9');
      expect(deleteBtn.className).toContain('h-9');
      expect(deleteBtn.className).toContain('justify-center');
    }

    // Клик по кнопке не триггерит навигацию в детали задания
    expect(navigateMock).not.toHaveBeenCalled();
  });

  it('подтверждения «Закрыть» и «Открыть» для работ без срока показывают обновлённые тексты', () => {
    useAssignmentsMock.mockReturnValue({
      assignments: [
        makeAssignment({ id: 'a1', title: 'Работа 1', due_date: null, is_active: true }),
        makeAssignment({ id: 'a2', title: 'Работа 2', due_date: null, is_active: false }),
      ],
      loading: false,
      error: null,
      fetchAssignments: fetchAssignmentsMock,
      toggleAssignment: toggleAssignmentMock,
      extendAssignment: extendAssignmentMock,
      deleteAssignment: deleteAssignmentMock,
    });

    render(<AssignmentsPage />);

    const row1 = screen.getByText('Работа 1').closest('tr')!;
    fireEvent.click(within(row1).getByRole('button', { name: 'Закрыть' }));
    expect(
      screen.getByText(
        'Ученики больше не смогут открыть «Работа 1». Незавершённые работы будут сданы автоматически в течение 15 минут с теми ответами, что успели ввести. Можно будет снова открыть.'
      )
    ).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Отмена' }));

    const row2 = screen.getByText('Работа 2').closest('tr')!;
    fireEvent.click(within(row2).getByRole('button', { name: 'Открыть' }));
    expect(
      screen.getByText(
        'Ученики снова смогут открывать «Работа 2». Работы, которые уже были сданы автоматически, не возвращаются; ученик начнёт новую попытку.'
      )
    ).toBeTruthy();
  });

  it('окно без переключателя режимов предзаполнено в МСК, поддерживает дату+время, только дату (23:59) и чекбокс «Без срока» (disabled поля и null)', async () => {
    useAssignmentsMock.mockReturnValue({
      assignments: [
        // 2026-12-08T21:15:00.000Z = 2026-12-09 00:15 МСК (активна, не истекла)
        makeAssignment({ id: 'a-ext', title: 'Продлеваемая', due_date: '2026-12-08T21:15:00.000Z', is_active: true }),
      ],
      loading: false,
      error: null,
      fetchAssignments: fetchAssignmentsMock,
      toggleAssignment: toggleAssignmentMock,
      extendAssignment: extendAssignmentMock,
      deleteAssignment: deleteAssignmentMock,
    });

    render(<AssignmentsPage />);

    fireEvent.click(screen.getByRole('button', { name: 'Продлить' }));
    expect(navigateMock).not.toHaveBeenCalled();

    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText('Продлить срок')).toBeTruthy();
    expect(within(dialog).getByText('Новый срок, МСК')).toBeTruthy();
    expect(
      within(dialog).getByText('Время по Москве (UTC+3), независимо от часового пояса вашего устройства')
    ).toBeTruthy();
    // Переключателя режимов больше нет
    expect(within(dialog).queryByRole('button', { name: 'Новый срок' })).toBeNull();
    expect(within(dialog).queryByRole('button', { name: 'Без срока' })).toBeNull();
    expect(within(dialog).queryByRole('button', { name: 'Закрыть сейчас' })).toBeNull();
    // Для активной непросроченной работы примечание про уже сданные работы НЕ показывается
    expect(
      within(dialog).queryByText(
        'Работы, которые ученики не успели сдать до этого момента, уже сданы автоматически и останутся как есть'
      )
    ).toBeNull();

    const dateInput = within(dialog).getByLabelText('Дата нового срока') as HTMLInputElement;
    const timeInput = within(dialog).getByLabelText('Время нового срока') as HTMLInputElement;
    expect(dateInput.value).toBe('2026-12-09');
    expect(timeInput.value).toBe('00:15');
    expect(dateInput.min).toBe('2026-12-07');

    // 1. Дата и время -> +03:00
    fireEvent.change(dateInput, { target: { value: '2026-12-12' } });
    fireEvent.change(timeInput, { target: { value: '19:45' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Продлить' }));

    await waitFor(() => {
      expect(extendAssignmentMock).toHaveBeenCalledWith('a-ext', '2026-12-12T19:45:00+03:00');
      expect(screen.queryByRole('dialog')).toBeNull();
    });

    // 2. Только дата -> 23:59:00+03:00
    fireEvent.click(screen.getByRole('button', { name: 'Продлить' }));
    const dialog2 = screen.getByRole('dialog');
    fireEvent.change(within(dialog2).getByLabelText('Дата нового срока'), {
      target: { value: '2026-12-15' },
    });
    fireEvent.change(within(dialog2).getByLabelText('Время нового срока'), {
      target: { value: '' },
    });
    fireEvent.click(within(dialog2).getByRole('button', { name: 'Продлить' }));

    await waitFor(() => {
      expect(extendAssignmentMock).toHaveBeenCalledWith('a-ext', '2026-12-15T23:59:00+03:00');
      expect(screen.queryByRole('dialog')).toBeNull();
    });

    // 3. Чекбокс «Без срока» отключает поля (не скрывает), меняет кнопку на «Сохранить» и отправляет null
    fireEvent.click(screen.getByRole('button', { name: 'Продлить' }));
    const dialog3 = screen.getByRole('dialog');
    const noDueCheckbox = within(dialog3).getByLabelText('Без срока') as HTMLInputElement;
    expect(noDueCheckbox.checked).toBe(false);
    fireEvent.click(noDueCheckbox);
    expect(noDueCheckbox.checked).toBe(true);
    expect((within(dialog3).getByLabelText('Дата нового срока') as HTMLInputElement).disabled).toBe(true);
    expect((within(dialog3).getByLabelText('Время нового срока') as HTMLInputElement).disabled).toBe(true);

    fireEvent.click(within(dialog3).getByRole('button', { name: 'Сохранить' }));

    await waitFor(() => {
      expect(extendAssignmentMock).toHaveBeenCalledWith('a-ext', null);
      expect(screen.queryByRole('dialog')).toBeNull();
    });
  });

  it('показывает «Закрыть работу сейчас» только для активной работы и пояснение об автосдаче только для истёкшей/закрытой', () => {
    const noteText =
      'Работы, которые ученики не успели сдать до этого момента, уже сданы автоматически и останутся как есть';

    useAssignmentsMock.mockReturnValue({
      assignments: [
        makeAssignment({ id: 'a-act', title: 'Активная', due_date: '2026-12-10T18:00:00+03:00', is_active: true }),
        makeAssignment({ id: 'a-exp', title: 'Истёкшая', due_date: '2026-12-05T18:00:00+03:00', is_active: true }),
        makeAssignment({ id: 'a-cls', title: 'Закрытая', due_date: '2026-12-10T18:00:00+03:00', is_active: false }),
      ],
      loading: false,
      error: null,
      fetchAssignments: fetchAssignmentsMock,
      toggleAssignment: toggleAssignmentMock,
      extendAssignment: extendAssignmentMock,
      deleteAssignment: deleteAssignmentMock,
    });

    render(<AssignmentsPage />);

    // 1. Активная: есть «Закрыть работу сейчас», нет примечания об автосдаче
    const actRow = screen.getByText('Активная').closest('tr')!;
    fireEvent.click(within(actRow).getByRole('button', { name: 'Продлить' }));
    let dialog = screen.getByRole('dialog');
    expect(within(dialog).getByRole('button', { name: 'Закрыть работу сейчас' })).toBeTruthy();
    expect(within(dialog).queryByText(noteText)).toBeNull();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Отмена' }));

    // 2. Истёкшая: нет «Закрыть работу сейчас», есть примечание об автосдаче, кнопка при «Без срока» — «Сохранить»
    const expRow = screen.getByText('Истёкшая').closest('tr')!;
    fireEvent.click(within(expRow).getByRole('button', { name: 'Продлить' }));
    dialog = screen.getByRole('dialog');
    expect(within(dialog).queryByRole('button', { name: 'Закрыть работу сейчас' })).toBeNull();
    expect(within(dialog).getByText(noteText)).toBeTruthy();
    fireEvent.click(within(dialog).getByLabelText('Без срока'));
    expect(within(dialog).getByRole('button', { name: 'Сохранить' })).toBeTruthy();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Отмена' }));

    // 3. Закрытая вручную: нет «Закрыть работу сейчас», есть примечание, кнопка при «Без срока» — «Открыть без срока»
    const clsRow = screen.getByText('Закрытая').closest('tr')!;
    fireEvent.click(within(clsRow).getByRole('button', { name: 'Продлить' }));
    dialog = screen.getByRole('dialog');
    expect(within(dialog).queryByRole('button', { name: 'Закрыть работу сейчас' })).toBeNull();
    expect(within(dialog).getByText(noteText)).toBeTruthy();
    fireEvent.click(within(dialog).getByLabelText('Без срока'));
    expect(within(dialog).getByRole('button', { name: 'Открыть без срока' })).toBeTruthy();
  });

  it('кнопка «Закрыть работу сейчас» открывает подтверждение, «Назад» возвращает поля, а «Закрыть работу» вызывает toggleAssignment(id, false)', async () => {
    useAssignmentsMock.mockReturnValue({
      assignments: [
        makeAssignment({
          id: 'a-close-now',
          title: 'Контрольная №3',
          due_date: '2026-12-10T18:00:00+03:00',
          is_active: true,
        }),
      ],
      loading: false,
      error: null,
      fetchAssignments: fetchAssignmentsMock,
      toggleAssignment: toggleAssignmentMock,
      extendAssignment: extendAssignmentMock,
      deleteAssignment: deleteAssignmentMock,
    });

    render(<AssignmentsPage />);

    fireEvent.click(screen.getByRole('button', { name: 'Продлить' }));
    const dialog = screen.getByRole('dialog');

    fireEvent.click(within(dialog).getByRole('button', { name: 'Закрыть работу сейчас' }));
    expect(toggleAssignmentMock).not.toHaveBeenCalled();
    expect(within(dialog).queryByLabelText('Дата нового срока')).toBeNull();
    expect(
      within(dialog).getByText(
        'Ученики больше не смогут открыть «Контрольная №3». Незавершённые работы будут сданы автоматически в течение 15 минут с теми ответами, что успели ввести. Работу можно снова открыть через «Продлить».'
      )
    ).toBeTruthy();

    // «Назад» возвращает поля и не закрывает работу
    fireEvent.click(within(dialog).getByRole('button', { name: 'Назад' }));
    expect(within(dialog).getByLabelText('Дата нового срока')).toBeTruthy();
    expect(within(dialog).getByLabelText('Без срока')).toBeTruthy();
    expect(toggleAssignmentMock).not.toHaveBeenCalled();

    // Повторно нажимаем «Закрыть работу сейчас» и подтверждаем
    fireEvent.click(within(dialog).getByRole('button', { name: 'Закрыть работу сейчас' }));
    const confirmBtn = within(dialog).getByRole('button', { name: 'Закрыть работу' });
    expect(confirmBtn.className).toContain('bg-red-600');

    fireEvent.click(confirmBtn);

    await waitFor(() => {
      expect(toggleAssignmentMock).toHaveBeenCalledWith('a-close-now', false);
      expect(extendAssignmentMock).not.toHaveBeenCalled();
      expect(screen.queryByRole('dialog')).toBeNull();
    });
  });

  it('при повторном открытии окна галочка «Без срока» снята, шаг подтверждения сброшен и ошибка очищена', () => {
    useAssignmentsMock.mockReturnValue({
      assignments: [
        makeAssignment({ id: 'a-reset', title: 'Работа со сбросом', due_date: '2026-12-08T10:00:00+03:00', is_active: true }),
      ],
      loading: false,
      error: null,
      fetchAssignments: fetchAssignmentsMock,
      toggleAssignment: toggleAssignmentMock,
      extendAssignment: extendAssignmentMock,
      deleteAssignment: deleteAssignmentMock,
    });

    render(<AssignmentsPage />);

    fireEvent.click(screen.getByRole('button', { name: 'Продлить' }));
    let dialog = screen.getByRole('dialog');

    // Ставим дату в прошлое -> мгновенная валидация блокирует кнопку
    fireEvent.change(within(dialog).getByLabelText('Дата нового срока'), {
      target: { value: '2026-12-05' },
    });
    expect(
      within(dialog).getByText('Срок должен быть позже текущего времени (сейчас 01:15 МСК)')
    ).toBeTruthy();
    expect((within(dialog).getByRole('button', { name: 'Продлить' }) as HTMLButtonElement).disabled).toBe(true);

    // Отмечаем «Без срока» -> строка валидации исчезает
    const cb = within(dialog).getByLabelText('Без срока') as HTMLInputElement;
    fireEvent.click(cb);
    expect(cb.checked).toBe(true);
    expect(
      within(dialog).queryByText('Срок должен быть позже текущего времени (сейчас 01:15 МСК)')
    ).toBeNull();

    fireEvent.click(within(dialog).getByRole('button', { name: 'Закрыть работу сейчас' }));
    expect(within(dialog).getByRole('button', { name: 'Закрыть работу' })).toBeTruthy();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Назад' }));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Закрыть работу сейчас' }));

    // Закрываем окно кликом по фону и открываем снова
    fireEvent.click(dialog.parentElement!);
    expect(screen.queryByRole('dialog')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Продлить' }));
    dialog = screen.getByRole('dialog');
    const cbReopened = within(dialog).getByLabelText('Без срока') as HTMLInputElement;
    expect(cbReopened.checked).toBe(false);
    expect(within(dialog).getByLabelText('Дата нового срока')).toBeTruthy();
    expect(within(dialog).queryByRole('button', { name: 'Закрыть работу' })).toBeNull();
    expect(
      within(dialog).queryByText('Срок должен быть позже текущего времени (сейчас 01:15 МСК)')
    ).toBeNull();
  });

  it('блокирует сохранение, если выбранный срок в прошлом (и отключает валидацию срока при отмеченном «Без срока»)', async () => {
    useAssignmentsMock.mockReturnValue({
      assignments: [
        makeAssignment({ id: 'a-past', title: 'Истёкшая работа', due_date: '2026-12-05T10:00:00+03:00', is_active: true }),
      ],
      loading: false,
      error: null,
      fetchAssignments: fetchAssignmentsMock,
      toggleAssignment: toggleAssignmentMock,
      extendAssignment: extendAssignmentMock,
      deleteAssignment: deleteAssignmentMock,
    });

    render(<AssignmentsPage />);

    fireEvent.click(screen.getByRole('button', { name: 'Продлить' }));
    const dialog = screen.getByRole('dialog');
    const dateInput = within(dialog).getByLabelText('Дата нового срока') as HTMLInputElement;
    const timeInput = within(dialog).getByLabelText('Время нового срока') as HTMLInputElement;

    // Для истёкшей работы окно сразу предзаполнено текущим днём МСК и +1 ч (02:00 при 01:15 МСК)
    expect(dateInput.value).toBe('2026-12-07');
    expect(timeInput.value).toBe('02:00');
    expect(dateInput.min).toBe('2026-12-07');
    expect(timeInput.min).toBe('01:15');

    // Ставим дату в прошлое -> кнопка блокируется сразу
    fireEvent.change(dateInput, { target: { value: '2026-12-05' } });
    const submitBtn = within(dialog).getByRole('button', { name: 'Продлить' }) as HTMLButtonElement;
    expect(submitBtn.disabled).toBe(true);
    expect(
      within(dialog).getByText('Срок должен быть позже текущего времени (сейчас 01:15 МСК)')
    ).toBeTruthy();
    fireEvent.click(submitBtn);
    expect(extendAssignmentMock).not.toHaveBeenCalled();

    // Меняем на сегодня 2026-12-07 01:00 (текущее время 01:15 МСК) -> всё ещё в прошлом
    fireEvent.change(dateInput, { target: { value: '2026-12-07' } });
    fireEvent.change(timeInput, { target: { value: '01:00' } });
    expect(submitBtn.disabled).toBe(true);
    expect(
      within(dialog).getByText('Срок должен быть позже текущего времени (сейчас 01:15 МСК)')
    ).toBeTruthy();
    fireEvent.click(submitBtn);
    expect(extendAssignmentMock).not.toHaveBeenCalled();

    // Пустая дата -> «Укажите дату срока» и disabled
    fireEvent.change(dateInput, { target: { value: '' } });
    expect(within(dialog).getByText('Укажите дату срока')).toBeTruthy();
    expect(submitBtn.disabled).toBe(true);

    // Отмечаем «Без срока» — валидация и строка ошибки исчезают, отправляется null
    fireEvent.click(within(dialog).getByLabelText('Без срока'));
    expect(within(dialog).queryByText('Укажите дату срока')).toBeNull();
    const saveBtn = within(dialog).getByRole('button', { name: 'Сохранить' }) as HTMLButtonElement;
    expect(saveBtn.disabled).toBe(false);
    fireEvent.click(saveBtn);
    await waitFor(() => {
      expect(extendAssignmentMock).toHaveBeenCalledWith('a-past', null);
    });
  });

  it('закрытая вручную работа со сроком открывается как «Открыть и продлить» и после успеха становится активной', async () => {
    const Wrapper = () => {
      const [items, setItems] = useState([
        makeAssignment({
          id: 'a-closed-due',
          title: 'Закрытая с дедлайном',
          due_date: '2026-12-08T12:00:00+03:00',
          is_active: false,
        }),
      ]);

      useAssignmentsMock.mockReturnValue({
        assignments: items,
        loading: false,
        error: null,
        fetchAssignments: fetchAssignmentsMock,
        toggleAssignment: toggleAssignmentMock,
        extendAssignment: async (id: string, dueDateIso: string | null) => {
          extendAssignmentMock(id, dueDateIso);
          setItems((prev) =>
            prev.map((a) => (a.id === id ? { ...a, due_date: dueDateIso, is_active: true } : a))
          );
          return { error: null };
        },
        deleteAssignment: deleteAssignmentMock,
      });

      return <AssignmentsPage />;
    };

    render(<Wrapper />);

    expect(screen.getByText('Закрыто')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Продлить' }));

    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByRole('heading', { name: 'Открыть и продлить' })).toBeTruthy();

    fireEvent.change(within(dialog).getByLabelText('Дата нового срока'), {
      target: { value: '2026-12-11' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Открыть и продлить' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull();
    });

    expect(extendAssignmentMock).toHaveBeenCalledWith('a-closed-due', '2026-12-11T12:00:00+03:00');
    expect(screen.getByText('Активно')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Продлить' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Закрыть' })).toBeNull();
  });

  it('при ошибке Supabase (продление, «Без срока», закрытие) показывает ошибку, блокирует все кнопки/чекбокс во время запроса и не закрывает окно', async () => {
    let resolveExtend!: (res: { error: string | null }) => void;
    let resolveToggle!: (res: { error: string | null }) => void;
    extendAssignmentMock.mockImplementation(
      () =>
        new Promise((res) => {
          resolveExtend = res;
        })
    );
    toggleAssignmentMock.mockImplementation(
      () =>
        new Promise((res) => {
          resolveToggle = res;
        })
    );

    useAssignmentsMock.mockReturnValue({
      assignments: [
        makeAssignment({ id: 'a-err', title: 'Работа с ошибкой', due_date: '2026-12-10T18:00:00+03:00', is_active: true }),
      ],
      loading: false,
      error: null,
      fetchAssignments: fetchAssignmentsMock,
      toggleAssignment: toggleAssignmentMock,
      extendAssignment: extendAssignmentMock,
      deleteAssignment: deleteAssignmentMock,
    });

    render(<AssignmentsPage />);

    fireEvent.click(screen.getByRole('button', { name: 'Продлить' }));
    const dialog = screen.getByRole('dialog');
    const noDueCheckbox = within(dialog).getByLabelText('Без срока') as HTMLInputElement;
    const closeNowBtn = within(dialog).getByRole('button', { name: 'Закрыть работу сейчас' }) as HTMLButtonElement;
    const cancelBtn = within(dialog).getByRole('button', { name: 'Отмена' }) as HTMLButtonElement;

    // 1. Ошибка при продлении срока
    const submitExtendBtn = within(dialog).getByRole('button', { name: 'Продлить' }) as HTMLButtonElement;
    fireEvent.click(submitExtendBtn);
    expect(submitExtendBtn.disabled).toBe(true);
    expect(cancelBtn.disabled).toBe(true);
    expect(closeNowBtn.disabled).toBe(true);
    expect(noDueCheckbox.disabled).toBe(true);

    resolveExtend({ error: 'Ошибка продления' });

    await waitFor(() => {
      expect(within(dialog).getByText('Ошибка продления')).toBeTruthy();
    });
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(submitExtendBtn.disabled).toBe(false);
    expect(cancelBtn.disabled).toBe(false);
    expect(closeNowBtn.disabled).toBe(false);
    expect(noDueCheckbox.disabled).toBe(false);

    // 2. Ошибка при «Без срока»
    fireEvent.click(noDueCheckbox);
    expect(within(dialog).queryByText('Ошибка продления')).toBeNull();
    const saveBtn = within(dialog).getByRole('button', { name: 'Сохранить' }) as HTMLButtonElement;
    fireEvent.click(saveBtn);
    expect(saveBtn.disabled).toBe(true);
    expect(noDueCheckbox.disabled).toBe(true);
    resolveExtend({ error: 'Ошибка снятия срока' });

    await waitFor(() => {
      expect(within(dialog).getByText('Ошибка снятия срока')).toBeTruthy();
    });
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(saveBtn.disabled).toBe(false);
    expect(noDueCheckbox.disabled).toBe(false);

    // 3. Ошибка на шаге подтверждения закрытия
    fireEvent.click(closeNowBtn);
    expect(within(dialog).queryByText('Ошибка снятия срока')).toBeNull();
    const backBtn = within(dialog).getByRole('button', { name: 'Назад' }) as HTMLButtonElement;
    const confirmCloseBtn = within(dialog).getByRole('button', { name: 'Закрыть работу' }) as HTMLButtonElement;
    fireEvent.click(confirmCloseBtn);
    expect(backBtn.disabled).toBe(true);
    expect(confirmCloseBtn.disabled).toBe(true);

    resolveToggle({ error: 'Ошибка закрытия работы' });

    await waitFor(() => {
      expect(within(dialog).getByText('Ошибка закрытия работы')).toBeTruthy();
    });
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(backBtn.disabled).toBe(false);
    expect(confirmCloseBtn.disabled).toBe(false);
  });

  it('классные работы не имеют «Продлить»: активная и закрытая до срока — «Закрыть»/«Открыть» через confirmModal, истёкшая/закрытая после срока — «—», due_date=null — «Закрыть»/«Открыть», домашняя со сроком — «Продлить»', async () => {
    useAssignmentsMock.mockReturnValue({
      assignments: [
        makeAssignment({
          id: 'cw-active',
          title: 'Классная активная',
          assignment_type: 'classwork',
          due_date: '2026-12-10T18:00:00+03:00',
          is_active: true,
        }),
        makeAssignment({
          id: 'cw-closed-future',
          title: 'Классная закрыта до срока',
          assignment_type: 'classwork',
          due_date: '2026-12-10T18:00:00+03:00',
          is_active: false,
        }),
        makeAssignment({
          id: 'cw-expired',
          title: 'Классная истёкшая',
          assignment_type: 'classwork',
          due_date: '2026-12-05T18:00:00+03:00',
          is_active: true,
        }),
        makeAssignment({
          id: 'cw-closed-past',
          title: 'Классная закрыта после срока',
          assignment_type: 'classwork',
          due_date: '2026-12-05T18:00:00+03:00',
          is_active: false,
        }),
        makeAssignment({
          id: 'cw-null-active',
          title: 'Классная без срока активна',
          assignment_type: 'classwork',
          due_date: null,
          is_active: true,
        }),
        makeAssignment({
          id: 'cw-null-closed',
          title: 'Классная без срока закрыта',
          assignment_type: 'classwork',
          due_date: null,
          is_active: false,
        }),
        makeAssignment({
          id: 'hw-due',
          title: 'Домашняя со сроком',
          assignment_type: 'homework',
          due_date: '2026-12-10T18:00:00+03:00',
          is_active: true,
        }),
      ],
      loading: false,
      error: null,
      fetchAssignments: fetchAssignmentsMock,
      toggleAssignment: toggleAssignmentMock,
      extendAssignment: extendAssignmentMock,
      deleteAssignment: deleteAssignmentMock,
    });

    const { container } = render(<AssignmentsPage />);

    const table = container.querySelector('table')!;
    const actionsHeader = Array.from(table.querySelectorAll('thead th')).pop()!;
    expect(actionsHeader.className).toContain('text-center');

    // 1. Классная активная до срока -> «Закрыть» + корзина, без «Продлить»
    const rActive = screen.getByText('Классная активная').closest('tr')!;
    expect(within(rActive).getByRole('button', { name: 'Закрыть' })).toBeTruthy();
    expect(within(rActive).queryByRole('button', { name: 'Продлить' })).toBeNull();
    expect(within(rActive).queryByRole('button', { name: 'Открыть' })).toBeNull();
    expect(within(rActive).getAllByRole('button')).toHaveLength(2);
    expect(rActive.querySelectorAll('td')[6].querySelector('div')?.className).toContain('justify-center');

    // 2. Классная закрытая вручную до срока -> «Открыть» + корзина, без «Продлить»
    const rClosedFuture = screen.getByText('Классная закрыта до срока').closest('tr')!;
    expect(within(rClosedFuture).getByRole('button', { name: 'Открыть' })).toBeTruthy();
    expect(within(rClosedFuture).queryByRole('button', { name: 'Продлить' })).toBeNull();
    expect(within(rClosedFuture).queryByRole('button', { name: 'Закрыть' })).toBeNull();
    expect(within(rClosedFuture).getAllByRole('button')).toHaveLength(2);

    // 3. Классная с истёкшим сроком -> только корзина + «—» с title
    const rExpired = screen.getByText('Классная истёкшая').closest('tr')!;
    expect(within(rExpired).queryByRole('button', { name: 'Продлить' })).toBeNull();
    expect(within(rExpired).queryByRole('button', { name: 'Закрыть' })).toBeNull();
    expect(within(rExpired).queryByRole('button', { name: 'Открыть' })).toBeNull();
    expect(within(rExpired).getAllByRole('button')).toHaveLength(1);
    const dashExpired = within(rExpired).getByTitle('Срок классной работы вышел. Чтобы повторить, выдайте новую');
    expect(dashExpired.textContent).toBe('—');
    expect(dashExpired.className).toContain('w-28');
    expect(dashExpired.className).toContain('text-theme-text-muted');

    // 4. Классная закрытая с прошедшим сроком -> только корзина + «—» с title
    const rClosedPast = screen.getByText('Классная закрыта после срока').closest('tr')!;
    expect(within(rClosedPast).queryByRole('button', { name: 'Продлить' })).toBeNull();
    expect(within(rClosedPast).queryByRole('button', { name: 'Закрыть' })).toBeNull();
    expect(within(rClosedPast).queryByRole('button', { name: 'Открыть' })).toBeNull();
    expect(within(rClosedPast).getAllByRole('button')).toHaveLength(1);
    const dashClosedPast = within(rClosedPast).getByTitle('Срок классной работы вышел. Чтобы повторить, выдайте новую');
    expect(dashClosedPast.textContent).toBe('—');
    expect(dashClosedPast.className).toContain('w-28');

    // 5. Классная с due_date === null -> «Закрыть» / «Открыть»
    const rNullActive = screen.getByText('Классная без срока активна').closest('tr')!;
    expect(within(rNullActive).getByRole('button', { name: 'Закрыть' })).toBeTruthy();
    expect(within(rNullActive).queryByRole('button', { name: 'Продлить' })).toBeNull();

    const rNullClosed = screen.getByText('Классная без срока закрыта').closest('tr')!;
    expect(within(rNullClosed).getByRole('button', { name: 'Открыть' })).toBeTruthy();
    expect(within(rNullClosed).queryByRole('button', { name: 'Продлить' })).toBeNull();

    // 6. Домашняя со сроком -> по-прежнему «Продлить»
    const rHwDue = screen.getByText('Домашняя со сроком').closest('tr')!;
    expect(within(rHwDue).getByRole('button', { name: 'Продлить' })).toBeTruthy();
    expect(within(rHwDue).queryByRole('button', { name: 'Закрыть' })).toBeNull();

    // Проверка confirmModal для классной активной -> toggleAssignment(id, false)
    fireEvent.click(within(rActive).getByRole('button', { name: 'Закрыть' }));
    expect(screen.getByRole('heading', { name: 'Закрыть задание?' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Подтвердить' }));
    await waitFor(() => {
      expect(toggleAssignmentMock).toHaveBeenCalledWith('cw-active', false);
    });

    // Проверка confirmModal для классной закрытой до срока -> toggleAssignment(id, true)
    fireEvent.click(within(rClosedFuture).getByRole('button', { name: 'Открыть' }));
    expect(screen.getByRole('heading', { name: 'Открыть задание?' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Подтвердить' }));
    await waitFor(() => {
      expect(toggleAssignmentMock).toHaveBeenCalledWith('cw-closed-future', true);
    });

    expect(extendAssignmentMock).not.toHaveBeenCalled();
    expect(navigateMock).not.toHaveBeenCalled();
  });
});

