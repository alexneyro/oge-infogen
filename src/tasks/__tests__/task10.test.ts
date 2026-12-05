import { describe, it, expect } from 'vitest';
import { task10 } from '../task10';
import { Difficulty } from '../../types';
import { hashSeed, makeRng } from '../../utils/rng';

const SEEDS_COUNT = 200;

interface Task10Generated {
  correctAnswer: string;
  statement: string;
  shortHint: string;
  hint: string;
}

describe('Task 10 generator & answer-format phrasing suite (200 seeds per level)', () => {
  const byLevel: Record<Difficulty, Task10Generated[]> = {
    1: [],
    2: [],
    3: [],
  };

  for (const level of [1, 2, 3] as Difficulty[]) {
    for (let i = 0; i < SEEDS_COUNT; i++) {
      const rng = makeRng(hashSeed(`task10-test-L${level}-seed-${i}`));
      byLevel[level].push(task10.generate(level, rng) as Task10Generated);
    }
  }

  it('all generated items across 200 seeds per level have valid answers and check()', () => {
    for (const level of [1, 2, 3] as Difficulty[]) {
      for (const item of byLevel[level]) {
        expect(item.statement.trim().length).toBeGreaterThan(0);
        expect(item.correctAnswer.trim().length).toBeGreaterThan(0);
        expect(item.shortHint.trim().length).toBeGreaterThan(0);
        expect(item.hint.trim().length).toBeGreaterThan(0);

        expect(task10.check(item, item.correctAnswer)).toBe(true);
        expect(task10.check(item, `${item.correctAnswer}9`)).toBe(false);
      }
    }
  });

  it('sum and count statements do not end with bare "только число." and clarify what to output', () => {
    let sumCount = 0;
    let digitCountCount = 0;

    for (const level of [1, 2, 3] as Difficulty[]) {
      for (const item of byLevel[level]) {
        if (/найдите сумму его цифр/i.test(item.statement)) {
          sumCount++;
          expect(item.statement).not.toContain('В ответе укажите только число.');
          expect(item.statement).toContain('сумму');
          expect(item.statement).toContain('В ответе укажите только получившуюся сумму (число).');
        }

        if (/сколько в полученной записи/i.test(item.statement)) {
          digitCountCount++;
          expect(item.statement).not.toContain('В ответе укажите только число.');
          expect(item.statement).toContain('количество');
          expect(item.statement).toMatch(
            /В ответе укажите только получившееся количество (единиц|нулей) \(число\)\./
          );
        }
      }
    }

    expect(sumCount).toBeGreaterThan(0);
    expect(digitCountCount).toBeGreaterThan(0);
  });

  it('translation and find-base statements clarify answer format instead of bare "только число."', () => {
    let translationCount = 0;
    let findBaseCount = 0;

    for (const level of [1, 2, 3] as Difficulty[]) {
      for (const item of byLevel[level]) {
        const isTranslationOnly =
          (/Переведите число/i.test(item.statement) ||
            /Запишите это число в системе счисления/i.test(item.statement)) &&
          !/сумму его цифр/i.test(item.statement) &&
          !/сколько в полученной записи/i.test(item.statement);

        if (isTranslationOnly) {
          translationCount++;
          expect(item.statement).not.toContain('В ответе укажите только число.');
          expect(item.statement).toContain(
            'В ответе укажите только полученное число, без указания системы счисления.'
          );
        }

        if (/Найдите основание x\./i.test(item.statement)) {
          findBaseCount++;
          expect(item.statement).not.toContain('В ответе укажите только число.');
          expect(item.statement).toContain('В ответе укажите только значение x (число).');
        }
      }
    }

    expect(translationCount).toBeGreaterThan(0);
    expect(findBaseCount).toBeGreaterThan(0);
  });
});
