import { describe, it, expect } from 'vitest';
import { WORKS, Work } from '../../data/texts11';
import {
  generateTask11Data,
  getAuthorGenitive,
  hasAnswerLeak,
  isShortRelationKind,
  findRelationTargetChar,
  evaluateRelationQuestionData,
} from '../task11';
import { makeRng, hashSeed } from '../../utils/rng';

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

