import { describe, it, expect } from 'vitest';
import { WORKS } from '../../data/texts11';
import { generateTask11Data, getAuthorGenitive } from '../task11';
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
