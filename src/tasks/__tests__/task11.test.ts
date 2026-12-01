import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { WORKS, Work } from '../../data/texts11';
import {
  generateTask11Data,
  getAuthorGenitive,
  hasAnswerLeak,
  isShortRelationKind,
  findRelationTargetChar,
  evaluateRelationQuestionData,
  Task11Data,
} from '../task11';
import { makeRng, hashSeed } from '../../utils/rng';
import { TaskModuleState } from '../../types';

describe('Task 11 L1 generation & author genitive', () => {
  it('getAuthorGenitive корректно склоняет всех 8 авторов из texts11.ts', () => {
    const expectedGenitives: Record<string, string> = {
      'А. П. Чехов': 'А. П. Чехова',
      'В. С. Шефнер': 'В. С. Шефнера',
      'В. Щепетнев': 'В. Щепетнева',
      'Д. А. Биленкин': 'Д. А. Биленкина',
      'И. А. Бунин': 'И. А. Бунина',
      'К. Саймак': 'К. Саймака',
      'П. Г. Вудхауз': 'П. Г. Вудхауза',
      'С. Гансовский': 'С. Гансовского',
    };

    const actualAuthors = Array.from(new Set(WORKS.map((w) => w.author))).sort();
    expect(actualAuthors).toEqual(Object.keys(expectedGenitives).sort());

    for (const [author, expected] of Object.entries(expectedGenitives)) {
      expect(getAuthorGenitive(author)).toBe(expected);
    }
  });

  it('на Л1 по 200 сидов ни разу не выпадает role_action, а hook_detail содержит «слово «»', () => {
    let hookDetailCount = 0;

    for (let i = 1; i <= 200; i++) {
      const data = generateTask11Data(1, makeRng(hashSeed(`task11-l1-seed-${i}`)));
      expect(data.level).toBe(1);
      expect(data.questionType).not.toBe('role_action');

      if (data.questionType === 'hook_detail') {
        hookDetailCount++;
        expect(data.statement).toContain('слово «');
      }
    }

    expect(hookDetailCount).toBeGreaterThan(0);
  });
});

describe('Task 11 answer leak & L2 relation integrity', () => {
  it('на Л1, Л2 и Л3 по 200 сидов ни один допустимый ответ не утекает в statement', () => {
    for (const level of [1, 2, 3] as const) {
      for (let i = 1; i <= 200; i++) {
        const data = generateTask11Data(level, makeRng(hashSeed(`task11-leak-L${level}-${i}`)));
        expect(data.acceptedAnswers.length).toBeGreaterThan(0);
        expect(
          hasAnswerLeak(data.statement, data.acceptedAnswers),
          `Утечка на L${level} seed=${i} (${data.targetWork.id}, ${data.questionType}): ${data.statement}`
        ).toBe(false);
      }
    }
  });

  it('на Л2 по 200 сидов нет «он —», «пары» и «этого героя» в relation, при наличии hook_detail есть «слово «», нет situation/role_action', () => {
    const forbiddenFragments = [
      'Назовите сын ',
      'Назовите брат ',
      'Назовите врач ',
      'Назовите повар ',
      'Назовите работник ',
      'Назовите пациент ',
      'Назовите денщик ',
      'Назовите камердинер ',
      'Назовите учитель ',
      'Назовите механик ',
      'Назовите племянник ',
      'Назовите муж ',
      'Назовите отец ',
      'Назовите кузина ',
      'Назовите богатая ',
      'Назовите маленькая ',
      'Назовите подчинённый ',
    ];

    let l2RelationCount = 0;
    let l2HookDetailCount = 0;

    for (let i = 1; i <= 200; i++) {
      const data = generateTask11Data(2, makeRng(hashSeed(`task11-l2-rel-${i}`)));
      expect(data.level).toBe(2);
      expect(data.questionType).not.toBe('situation');
      expect(data.questionType).not.toBe('role_action');
      expect(data.statement).not.toContain('он —');
      expect(data.statement).not.toContain('пары');
      expect(hasAnswerLeak(data.statement, data.acceptedAnswers)).toBe(false);

      for (const frag of forbiddenFragments) {
        expect(data.statement).not.toContain(frag);
      }

      if (data.questionType === 'hook_detail') {
        l2HookDetailCount++;
        expect(data.statement).toContain('слово «');
      }

      if (data.questionType === 'relation') {
        l2RelationCount++;
        expect(data.statement).not.toContain('этого героя');
        const match = data.statement.match(/упоминается персонаж ([^—.]+) — /);
        if (match) {
          const namedInStatement = match[1].trim();
          const targetFullName = [data.targetCharacter.name, data.targetCharacter.surname]
            .filter(Boolean)
            .join(' ')
            .trim();
          expect(targetFullName).not.toBe(namedInStatement);
          expect(hasAnswerLeak(namedInStatement, data.acceptedAnswers)).toBe(false);
        }
      }
    }

    expect(l2RelationCount).toBeGreaterThan(0);
    expect(l2HookDetailCount).toBeGreaterThan(0);
  });

  it('на Л1 при выпадении relation используется формулировка «другого героя» без «этого героя»', () => {
    let l1RelationCount = 0;
    for (let i = 1; i <= 200; i++) {
      const data = generateTask11Data(1, makeRng(hashSeed(`task11-l1-rel-${i}`)));
      if (data.questionType === 'relation') {
        l1RelationCount++;
        expect(data.statement).toContain('другого героя');
        expect(data.statement).not.toContain('этого героя');
      }
    }
    expect(l1RelationCount).toBeGreaterThan(0);
  });

  it('hasAnswerLeak учитывает основу от 4 букв, ё/е и границы коротких слов', () => {
    expect(hasAnswerLeak('Упоминается Сипперлею в тексте', ['Сипперлей'])).toBe(true);
    expect(hasAnswerLeak('Пришла тётка Фёкла', ['Фекла'])).toBe(true);
    expect(hasAnswerLeak('Персонаж Луи вышел', ['Луи'])).toBe(true);
    expect(hasAnswerLeak('Баталии продолжались', ['Бат'])).toBe(false);
  });

  it('isShortRelationKind и findRelationTargetChar корректно работают', () => {
    expect(isShortRelationKind('сын')).toBe(true);
    expect(isShortRelationKind('богатая тётка')).toBe(true);
    expect(isShortRelationKind('четырнадцатилетний младший брат')).toBe(false);
    expect(isShortRelationKind('сверстник и друг детства')).toBe(false);
    expect(isShortRelationKind('соседка, истолковавшая сон')).toBe(false);
    expect(isShortRelationKind('биограф, который искал')).toBe(false);
    expect(isShortRelationKind('ставший другом')).toBe(false);

    const mockWork: Work = {
      id: 'mock',
      author: 'Тест',
      title: 'Тест',
      file: 'mock.txt',
      subdir: 'Test',
      path: 'mock.txt',
      characters: [
        { id: 'c1', name: 'Анна', surname: 'Петрова', role: 'героиня' },
        { id: 'c2', name: 'Гонория', surname: 'Глоссоп', role: 'кузина' },
        { id: 'c3', name: 'Алексей', surname: 'Иванов', role: 'брат' },
        { id: 'c4', name: 'Александр', surname: 'Смирнов', role: 'друг' },
      ],
      phrases: [],
      hooks: [],
      relations: [],
    };

    // Уникальное совпадение по косвенному падежу
    const foundOblique = findRelationTargetChar(
      mockWork,
      { fromId: 'c1', kind: 'кузина', targetName: 'Гонории' },
      mockWork.characters[0]
    );
    expect(foundOblique?.id).toBe('c2');

    // Неоднозначное совпадение (Алексей и Александр имеют общий префикс "алек" >= 4) -> null
    const ambiguous = findRelationTargetChar(
      mockWork,
      { fromId: 'c1', kind: 'брат', targetName: 'Алексу' },
      mockWork.characters[0]
    );
    expect(ambiguous).toBeNull();

    // Исключение fromChar из результатов (даже если targetName совпадает с fromChar)
    const selfRef = findRelationTargetChar(
      mockWork,
      { fromId: 'c1', kind: 'подруга', targetName: 'Анна Петрова' },
      mockWork.characters[0]
    );
    expect(selfRef).toBeNull();

    // Проверка причины отбраковки при отсутствии цели
    const evalMissing = evaluateRelationQuestionData(
      mockWork,
      { fromId: 'c1', kind: 'кузина', targetName: 'Несуществующий' },
      'DEMO-11'
    );
    expect(evalMissing.data).toBeNull();
    expect(evalMissing.reason).toBe('target_not_found');
  });
});

describe('Task 11 zip download warning UI', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  function makeDummyTask11Data(selectedWorks: Work[]): Task11Data {
    const work = selectedWorks[0];
    return {
      level: 1,
      rootDir: 'DEMO-11',
      author: work.author,
      authorGenitive: work.author,
      subdir: '',
      selectedWorks,
      targetWork: work,
      questionType: 'phrase',
      expectedType: 'fullname',
      statement: 'Тестовое условие',
      clueDescription: 'тест',
      questionTarget: 'имя героя',
      targetCharacter: { id: 'c1', name: 'Иван', role: 'герой' },
      acceptedAnswers: ['Иван'],
      explanation: {
        level: 1,
        title: work.title,
        file: work.file,
        subdir: work.subdir,
        clue: 'тест',
        charName: 'Иван',
        charRole: 'герой',
        acceptedList: ['Иван'],
      },
      subtype: 'B',
    };
  }

  function makeDummyState(): TaskModuleState {
    return {
      userAnswer: '',
      setUserAnswer: () => {},
      isSubmitted: false,
      showHints: false,
    };
  }

  function makeRemoteWork(id: string, filename: string): Work {
    return {
      id,
      author: 'Тест',
      title: 'Тестовое произведение',
      file: filename,
      displayName: filename,
      path: `__nonexistent_ui_test__/${id}/${filename}`,
      subdir: 'Тест',
      characters: [{ id: 'c1', name: 'Иван', role: 'герой' }],
      phrases: [],
      hooks: [],
      relations: [],
      situations: [],
    };
  }

  async function renderAndTriggerDownload(
    works: Work[],
    fetchMock: ReturnType<typeof vi.fn>
  ) {
    vi.stubGlobal('fetch', fetchMock);
    if (!URL.createObjectURL) {
      Object.defineProperty(URL, 'createObjectURL', {
        writable: true,
        configurable: true,
        value: vi.fn(() => 'blob:mock-url'),
      });
    } else {
      vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-url');
    }
    if (!URL.revokeObjectURL) {
      Object.defineProperty(URL, 'revokeObjectURL', {
        writable: true,
        configurable: true,
        value: vi.fn(),
      });
    } else {
      vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    }
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});

    vi.resetModules();
    const { task11: task11Fresh } = await import('../task11');
    const taskData = makeDummyTask11Data(works);
    render(task11Fresh.render(taskData, makeDummyState()) as React.ReactElement);

    const button = screen.getByRole('button', { name: /Скачать архив/i });
    fireEvent.click(button);

    await waitFor(() => {
      expect((button as HTMLButtonElement).disabled).toBe(false);
    }, { timeout: 5000 });
  }

  it('показывает сообщение про прокси при ответе 403', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 403,
      headers: new Headers({ 'content-type': 'text/html' }),
    });
    await renderAndTriggerDownload([makeRemoteWork('ui_403', 'story403.txt')], fetchMock);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const alert = screen.getByRole('alert');
    expect(alert.textContent).toBe(
      'Не все тексты загрузились (не загружено: 1 из 1). Возможно, школьный прокси заблокировал часть файлов. Попробуйте скачать архив ещё раз. Если не получается, отключите прокси в настройках и повторите.'
    );
  });

  it('показывает сообщение про прокси при text/html для .txt файла', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers({ 'content-type': 'text/html' }),
      text: async () => '<html>Blocked</html>',
    });
    await renderAndTriggerDownload([makeRemoteWork('ui_html', 'storyhtml.txt')], fetchMock);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const alert = screen.getByRole('alert');
    expect(alert.textContent).toBe(
      'Не все тексты загрузились (не загружено: 1 из 1). Возможно, школьный прокси заблокировал часть файлов. Попробуйте скачать архив ещё раз. Если не получается, отключите прокси в настройках и повторите.'
    );
  });

  it('показывает нейтральное сообщение при сетевой ошибке', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error('Network down'));
    await renderAndTriggerDownload([makeRemoteWork('ui_net', 'storynet.txt')], fetchMock);

    expect(fetchMock).toHaveBeenCalledTimes(3);
    const alert = screen.getByRole('alert');
    expect(alert.textContent).toBe(
      'Не удалось загрузить часть файлов (1 из 1). Проверьте интернет и попробуйте ещё раз.'
    );
    expect(alert.textContent).not.toContain('прокси');
  });

  it('не показывает сообщение, если все файлы загружены без потерь', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers({ 'content-type': 'text/plain; charset=utf-8' }),
      text: async () => 'Полный текст произведения.',
    });
    await renderAndTriggerDownload([makeRemoteWork('ui_ok', 'storyok.txt')], fetchMock);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('alert')).toBeNull();
  });
});

