import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

const {
  useAuthMock,
  useAssignmentsMock,
  useClassesMock,
  fromMock,
  fetchNewestInProgressSessionMock,
  startSessionMock,
  updateSessionAnswersMock,
  flushSessionDraftKeepaliveMock,
  signOutMock,
} = vi.hoisted(() => ({
  useAuthMock: vi.fn(),
  useAssignmentsMock: vi.fn(),
  useClassesMock: vi.fn(),
  fromMock: vi.fn(),
  fetchNewestInProgressSessionMock: vi.fn(),
  startSessionMock: vi.fn(),
  updateSessionAnswersMock: vi.fn(),
  flushSessionDraftKeepaliveMock: vi.fn(),
  signOutMock: vi.fn(),
}));

vi.mock('../../hooks/useAuth', () => ({
  useAuth: useAuthMock,
}));

vi.mock('../../hooks/useAssignments', () => ({
  useAssignments: useAssignmentsMock,
}));

vi.mock('../../hooks/useClasses', () => ({
  useClasses: useClassesMock,
}));

vi.mock('../../hooks/usePendingInvite', () => ({
  usePendingInvite: () => {},
}));

vi.mock('../../hooks/useNotifications', () => ({
  useNotifications: () => ({
    notifications: [],
    unreadCount: 0,
    loading: false,
    markAsRead: vi.fn(),
    markAllAsRead: vi.fn(),
  }),
}));

vi.mock('../../lib/auth', () => ({
  signOut: signOutMock,
}));

vi.mock('../../lib/supabase', () => ({
  supabase: {
    from: fromMock,
    auth: {
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: vi.fn() } } }),
      getSession: async () => ({ data: { session: null } }),
    },
  },
}));

vi.mock('../../lib/sessions', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../lib/sessions')>();
  return {
    ...actual,
    fetchNewestInProgressSession: fetchNewestInProgressSessionMock,
    startSession: startSessionMock,
    updateSessionAnswers: updateSessionAnswersMock,
    flushSessionDraftKeepalive: flushSessionDraftKeepaliveMock,
  };
});

import App from '../../App';
import { AuthStub } from '../AuthStub';
import { VariantView, VARIANT_STORAGE_KEY } from '../VariantView';
import { encodeSetShort } from '../../set';
import { encodeVariant } from '../../variant';
import {
  getDraftStorageKey,
  loadLocalDraft,
  saveLocalDraft,
  savePendingAssignmentStorage,
} from '../../lib/pendingAssignmentStorage';

function makeSetCode() {
  return encodeSetShort({
    seed: 'RESUME-TEST-1',
    title: 'Набор для проверки возобновления',
    slots: [
      { taskId: 1, n1: 1, n2: 0, n3: 0, nR: 0 },
      { taskId: 2, n1: 1, n2: 0, n3: 0, nR: 0 },
    ],
  });
}

describe('Assignment draft resumption (B5), explicit close (B6), and VariantView localStorage (B7)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    sessionStorage.clear();
    window.history.replaceState({}, '', '/');
    // JSDOM scrollTo / matchMedia / ResizeObserver stubs
    window.scrollTo = vi.fn();
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });
    if (typeof (globalThis as any).ResizeObserver === 'undefined') {
      (globalThis as any).ResizeObserver = class {
        observe() {}
        unobserve() {}
        disconnect() {}
      };
    }

    useAssignmentsMock.mockReturnValue({
      createAssignment: vi.fn(),
      fetchAssignments: vi.fn(),
      assignments: [],
      loading: false,
      error: null,
      hasClasses: true,
    });
    useClassesMock.mockReturnValue({
      classes: [],
    });
    updateSessionAnswersMock.mockResolvedValue({ updated: true, closedOrExpired: false });
    flushSessionDraftKeepaliveMock.mockReturnValue(true);
    signOutMock.mockResolvedValue({ error: null });

    fromMock.mockImplementation((table: string) => {
      if (table === 'assignments') {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({
                data: {
                  id: 'assign-1',
                  is_active: true,
                  due_date: null,
                  max_attempts: 1,
                  assignment_type: 'classwork',
                },
                error: null,
              }),
            }),
          }),
        };
      }
      return {
        select: () => ({
          eq: () => ({
            eq: async () => ({ data: [], error: null }),
          }),
        }),
      };
    });
  });

  afterEach(() => {
    cleanup();
    localStorage.clear();
    sessionStorage.clear();
  });

  it('B5 + B6: после F5 и клика на «ДЗ» восстанавливает ответы и привязывает activeSessionId без затирания, а «X» сбрасывает сессию', async () => {
    const code = makeSetCode();
    savePendingAssignmentStorage({
      code,
      title: 'Классная работа 5',
      assignmentId: 'assign-1',
      hideReview: false,
      assignmentType: 'classwork',
      classId: 'class-1',
    });

    useAuthMock.mockReturnValue({
      user: { id: 'student-1', email: 's@test.ru' },
      profile: { id: 'student-1', role: 'student', first_name: 'Иван', last_name: 'Иванов' },
      session: { access_token: 'jwt-student-1' },
      loading: false,
      passwordRecovery: false,
      clearPasswordRecovery: vi.fn(),
      signOut: vi.fn(),
    });

    fetchNewestInProgressSessionMock.mockResolvedValue({
      id: 'sess-draft-1',
      answers: {
        '1': { answer: 'ответ_из_бд_1', taskId: 1 },
      },
      time_spent_seconds: 75,
      updated_at: '2026-12-05T10:00:00.000Z',
    });

    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>
    );

    // После F5 активен тренажёр, в шапке есть кнопка «ДЗ»
    const dzButton = await screen.findAllByRole('button', { name: 'ДЗ' });
    fireEvent.click(dzButton[0]);

    // Ответ из черновика БД появился в поле и НЕ был затёрт сбросом
    await waitFor(() => {
      expect(screen.getByDisplayValue('ответ_из_бд_1')).toBeTruthy();
    });
    expect(fetchNewestInProgressSessionMock).toHaveBeenCalledWith('student-1', 'assign-1');
    expect(startSessionMock).not.toHaveBeenCalled();

    // Нажатие на крестик «Закрыть ДЗ» сбрасывает pendingAssignment и отправляет keepalive-сброс
    const closeBtns = screen.getAllByTitle('Закрыть ДЗ');
    fireEvent.click(closeBtns[0]);

    await waitFor(() => {
      expect(screen.queryByDisplayValue('ответ_из_бд_1')).toBeNull();
    });
    expect(flushSessionDraftKeepaliveMock).toHaveBeenCalled();
    expect(localStorage.getItem('pendingAssignmentId')).toBeNull();
    expect(localStorage.getItem(getDraftStorageKey('student-1', 'assign-1'))).toBeNull();
  });

  it('B7: VariantView хранит состояние в localStorage по userId и однократно мигрирует legacy sessionStorage', () => {
    const variantCode = encodeVariant({
      seed: 'OGE-MIGRATE-1',
      difficulties: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1] as any,
      contentVersion: 2,
    });

    sessionStorage.setItem(
      VARIANT_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        code: variantCode,
        taskStates: {
          0: { userAnswer: 'migrated_35', showHints: false },
        },
        isSubmitted: false,
        showConfigPanel: false,
      })
    );

    render(<VariantView userId="student-42" onVariantInfoChange={() => {}} />);

    // Восстановило ответ и мигрировало в user-scoped localStorage, очистив sessionStorage
    expect(screen.getByDisplayValue('migrated_35')).toBeTruthy();
    expect(sessionStorage.getItem(VARIANT_STORAGE_KEY)).toBeNull();
    expect(localStorage.getItem('oge:variant:v2:student-42')).toContain('migrated_35');
    expect(localStorage.getItem('oge:variant:v2:other-student')).toBeNull();
  });

  it('4a + 4e («×»): при ошибке сети локальный черновик остаётся, при успехе удаляется, при closedOrExpired показывается баннер', async () => {
    const code = makeSetCode();
    savePendingAssignmentStorage({
      code,
      title: 'Классная работа 6',
      assignmentId: 'assign-1',
      hideReview: false,
      assignmentType: 'classwork',
      classId: 'class-1',
    });

    useAuthMock.mockReturnValue({
      user: { id: 'student-1', email: 's@test.ru' },
      profile: { id: 'student-1', role: 'student', first_name: 'Иван', last_name: 'Иванов' },
      session: { access_token: 'jwt-student-1' },
      loading: false,
      passwordRecovery: false,
      clearPasswordRecovery: vi.fn(),
      signOut: signOutMock,
    });

    fetchNewestInProgressSessionMock.mockResolvedValue({
      id: 'sess-draft-offline',
      answers: { '1': { answer: 'saved_1', taskId: 1 } },
      time_spent_seconds: 30,
      updated_at: '2026-12-05T10:00:00.000Z',
    });

    // Кейс 1: нет сети при нажатии «×» — локальный черновик должен остаться
    updateSessionAnswersMock.mockRejectedValueOnce(new Error('Network offline'));

    const { unmount } = render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>
    );

    const dzButtons = await screen.findAllByRole('button', { name: 'ДЗ' });
    fireEvent.click(dzButtons[0]);

    await waitFor(() => {
      expect(screen.getByDisplayValue('saved_1')).toBeTruthy();
    });

    const inputEl = screen.getByDisplayValue('saved_1');
    fireEvent.change(inputEl, { target: { value: 'edited_offline' } });

    const closeBtns = screen.getAllByTitle('Закрыть ДЗ');
    fireEvent.click(closeBtns[0]);

    await waitFor(() => {
      expect(updateSessionAnswersMock).toHaveBeenCalled();
    });
    expect(loadLocalDraft('student-1', 'assign-1')?.answers).toMatchObject({
      '1': { answer: 'edited_offline', taskId: 1 },
    });
    unmount();

    // Кейс 2: сервер сообщил, что сессия закрыта (closedOrExpired) — черновик чистится и выводится баннер
    localStorage.clear();
    sessionStorage.clear();
    fetchNewestInProgressSessionMock.mockReset();
    updateSessionAnswersMock.mockReset();
    savePendingAssignmentStorage({
      code,
      title: 'Классная работа 6',
      assignmentId: 'assign-1',
      hideReview: false,
      assignmentType: 'classwork',
      classId: 'class-1',
    });
    fetchNewestInProgressSessionMock.mockResolvedValue({
      id: 'sess-draft-expired',
      answers: { '1': { answer: 'saved_1', taskId: 1 } },
      time_spent_seconds: 30,
      updated_at: '2026-12-05T10:00:00.000Z',
    });
    updateSessionAnswersMock.mockResolvedValueOnce({ updated: false, closedOrExpired: true });

    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>
    );

    const dzButtons2 = await screen.findAllByRole('button', { name: 'ДЗ' });
    fireEvent.click(dzButtons2[0]);
    await waitFor(() => {
      expect(screen.getByDisplayValue('saved_1')).toBeTruthy();
    });

    fireEvent.click(screen.getAllByTitle('Закрыть ДЗ')[0]);
    await waitFor(() => {
      expect(
        screen.getByText(
          'Срок сдачи задания истёк — незавершённая попытка закрыта и отправлена на проверку.'
        )
      ).toBeTruthy();
    });
    expect(localStorage.getItem(getDraftStorageKey('student-1', 'assign-1'))).toBeNull();
  });

  it('4e (signOut): при неудачной отправке оставляет dirty-черновик под ключом с userId, при успешной — удаляет', async () => {
    useAuthMock.mockReturnValue({
      user: { id: 'student-1', email: 's@test.ru' },
      profile: { id: 'student-1', role: 'student', first_name: 'Иван', last_name: 'Иванов' },
      session: { access_token: 'jwt-student-1' },
      loading: false,
      passwordRecovery: false,
      clearPasswordRecovery: vi.fn(),
      signOut: signOutMock,
    });

    saveLocalDraft({
      sessionId: 'sess-signout-1',
      assignmentId: 'assign-9',
      userId: 'student-1',
      answers: { '1': { answer: 'unsent_answer', taskId: 1 } },
      timeSpentSeconds: 55,
      updatedAt: '2026-12-05T11:00:00.000Z',
      dirty: true,
    });

    // Сбой сети при выходе -> черновик остаётся под ключом student-1
    updateSessionAnswersMock.mockRejectedValueOnce(new Error('Offline'));

    const { unmount } = render(
      <MemoryRouter>
        <AuthStub />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByLabelText('Меню пользователя'));
    fireEvent.click(screen.getByText('Выйти'));

    await waitFor(() => {
      expect(signOutMock).toHaveBeenCalledTimes(1);
    });
    expect(localStorage.getItem(getDraftStorageKey('student-1', 'assign-9'))).not.toBeNull();
    expect(loadLocalDraft('student-1', 'assign-9')?.answers).toMatchObject({
      '1': { answer: 'unsent_answer', taskId: 1 },
    });
    // Другой пользователь прочитать не может
    expect(loadLocalDraft('student-2', 'assign-9')).toBeNull();
    unmount();

    // Повторный выход при работающей сети -> черновик отправляется и удаляется
    updateSessionAnswersMock.mockResolvedValueOnce({ updated: true, closedOrExpired: false });

    render(
      <MemoryRouter>
        <AuthStub />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByLabelText('Меню пользователя'));
    fireEvent.click(screen.getByText('Выйти'));

    await waitFor(() => {
      expect(signOutMock).toHaveBeenCalledTimes(2);
    });
    expect(localStorage.getItem(getDraftStorageKey('student-1', 'assign-9'))).toBeNull();
  });
});
