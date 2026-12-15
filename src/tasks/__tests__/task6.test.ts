import { describe, it, expect } from 'vitest';
import {
  task6,
  Clause,
  ProgramModel,
  renderProgram,
  evalClause,
  evalModel,
  pluralTimes,
  classifyPairsByA,
} from '../task6';
import { hashSeed, makeRng } from '../../utils/rng';

function legacyFormatClausePyPas(clause: Clause, lang: 'Python' | 'Паскаль'): string {
  const varStr = clause.variable;
  let lhs: string = varStr;
  if (clause.arith) {
    let arithOpStr = '';
    if (clause.arith.op === '%') {
      arithOpStr = lang === 'Паскаль' ? 'mod' : '%';
    } else {
      arithOpStr = lang === 'Паскаль' ? 'div' : '//';
    }
    const operandStr =
      typeof clause.arith.operand === 'number' ? String(clause.arith.operand) : clause.arith.operand;
    lhs = `(${varStr} ${arithOpStr} ${operandStr})`;
  }

  let opStr: string = clause.op;
  if (clause.op === '==') {
    opStr = lang === 'Python' ? '==' : '=';
  } else if (clause.op === '!=') {
    opStr = lang === 'Python' ? '!=' : '<>';
  }

  return `${lhs} ${opStr} ${String(clause.value)}`;
}

function legacyRenderPyPas(
  model: ProgramModel,
  lang: 'Python' | 'Паскаль',
  hasA = false
): string {
  const effectiveHasA = hasA || model.clause1?.value === 'A' || model.clause2?.value === 'A';
  const c1 = legacyFormatClausePyPas(model.clause1, lang);
  let cond = c1;
  if (model.clause2 && model.logicalOp) {
    const c2 = legacyFormatClausePyPas(model.clause2, lang);
    const op = model.logicalOp === 'or' ? 'or' : 'and';
    cond = `(${c1}) ${op} (${c2})`;
  }
  if (lang === 'Python') {
    return `s = int(input())
t = int(input())${effectiveHasA ? '\nA = int(input())' : ''}
if ${cond}:
    print("YES")
else:
    print("NO")`;
  }
  return `var s, t${effectiveHasA ? ', A' : ''}: integer;
begin
  readln(s);
  readln(t);${effectiveHasA ? '\n  readln(A);' : ''}
  if ${cond} then
    writeln('YES')
  else
    writeln('NO')
end.`;
}

function areParensBalanced(expr: string): boolean {
  let depth = 0;
  for (let i = 0; i < expr.length; i++) {
    if (expr[i] === '(') depth++;
    else if (expr[i] === ')') {
      depth--;
      if (depth < 0) return false;
    }
  }
  return depth === 0;
}

describe('task6 stage A formatting, pluralTimes & classifyPairsByA', () => {
  it('pluralTimes returns correct Russian word forms', () => {
    expect(pluralTimes(2)).toBe('раза');
    expect(pluralTimes(3)).toBe('раза');
    expect(pluralTimes(4)).toBe('раза');

    for (const n of [5, 8, 10, 11, 12, 13, 14, 21]) {
      expect(pluralTimes(n)).toBe('раз');
    }

    expect(pluralTimes(22)).toBe('раза');
    expect(pluralTimes(23)).toBe('раза');
    expect(pluralTimes(24)).toBe('раза');
  });

  it('Алгоритмический язык uses mod()/div(), >=/<=, separate input lines and multiline если/то/иначе/все', () => {
    for (const level of [1, 2, 3] as const) {
      for (let i = 0; i < 200; i++) {
        const data = task6.generate(level, makeRng(hashSeed(`t6-algo-${level}-${i}`)));
        const hasA = data.model.clause1?.value === 'A' || data.model.clause2?.value === 'A';
        const algo = renderProgram(data.model, 'Алгоритмический', hasA);

        expect(algo).not.toContain('≥');
        expect(algo).not.toContain('≤');
        expect(algo).not.toContain(' mod ');
        expect(algo).not.toContain(' div ');
        expect(algo).not.toContain('ввод s, t');

        const hasMod = data.model.clause1.arith?.op === '%' || data.model.clause2?.arith?.op === '%';
        const hasDiv = data.model.clause1.arith?.op === '//' || data.model.clause2?.arith?.op === '//';
        if (hasMod) expect(algo).toContain('mod(');
        if (hasDiv) expect(algo).toContain('div(');

        const lines = algo.split('\n').map((l) => l.trim());
        expect(lines).toContain('ввод s');
        expect(lines).toContain('ввод t');
        if (hasA) expect(lines).toContain('ввод A');
        expect(lines.some((l) => l.startsWith('если ') && !l.endsWith(' то'))).toBe(true);
        expect(lines).toContain('то вывод "YES"');
        expect(lines).toContain('иначе вывод "NO"');
        expect(lines).toContain('все');
      }
    }
  });

  it('С++ uses single balanced if (...), no double (( and separate cin statements', () => {
    for (const level of [1, 2, 3] as const) {
      for (let i = 0; i < 200; i++) {
        const data = task6.generate(level, makeRng(hashSeed(`t6-cpp-${level}-${i}`)));
        const hasA = data.model.clause1?.value === 'A' || data.model.clause2?.value === 'A';
        const cpp = renderProgram(data.model, 'С++', hasA);

        expect(cpp).not.toContain('((');
        expect(cpp).not.toContain('cin >> s >> t');
        expect(cpp).toContain('cin >> s;');
        expect(cpp).toContain('cin >> t;');
        if (hasA) expect(cpp).toContain('cin >> A;');

        const ifLine = cpp
          .split('\n')
          .map((l) => l.trim())
          .find((l) => l.startsWith('if '));
        expect(ifLine).toBeDefined();
        expect(ifLine!.startsWith('if (')).toBe(true);
        expect(ifLine!.endsWith(')')).toBe(true);
        expect(areParensBalanced(ifLine!.slice(3))).toBe(true);
      }
    }
  });

  it('Python and Паскаль renderProgram output matches legacy formatting exactly', () => {
    for (let i = 0; i < 120; i++) {
      const level = ((i % 3) + 1) as 1 | 2 | 3;
      const data = task6.generate(level, makeRng(hashSeed(`t6-pypas-${i}`)));
      const hasA = data.model.clause1?.value === 'A' || data.model.clause2?.value === 'A';

      expect(renderProgram(data.model, 'Python', hasA)).toBe(
        legacyRenderPyPas(data.model, 'Python', hasA)
      );
      expect(renderProgram(data.model, 'Паскаль', hasA)).toBe(
        legacyRenderPyPas(data.model, 'Паскаль', hasA)
      );
    }
  });

  it('classifyPairsByA matches independent brute force over A in [-200..200] on 300 L2 and 300 L3 seeds, and classifies t == A as depends', () => {
    for (const level of [2, 3] as const) {
      for (let i = 0; i < 300; i++) {
        const data = task6.generate(level, makeRng(hashSeed(`t6-classify-${level}-${i}`)));
        const got = classifyPairsByA(data.model, data.pairs, data.target);

        const expAlways: string[] = [];
        const expNever: string[] = [];
        const expDepends: string[] = [];

        for (const [s, t] of data.pairs) {
          let allMatch = true;
          let anyMatch = false;
          for (let A = -200; A <= 200; A++) {
            const isYes = evalModel(data.model, s, t, A);
            const matches = data.target === 'YES' ? isYes : !isYes;
            if (matches) anyMatch = true;
            else allMatch = false;
          }
          const label = `(${s}, ${t})`;
          if (allMatch) expAlways.push(label);
          else if (!anyMatch) expNever.push(label);
          else expDepends.push(label);
        }

        expect(got.alwaysMatches).toEqual(expAlways);
        expect(got.neverMatches).toEqual(expNever);
        expect(got.dependsOnA).toEqual(expDepends);
      }
    }

    const eqModel: ProgramModel = {
      clause1: { variable: 's', op: '>', value: 10 },
      clause2: { variable: 't', op: '==', value: 'A' },
      logicalOp: 'or',
    };
    const res = classifyPairsByA(
      eqModel,
      [
        [15, 5],  // always YES (s > 10)
        [3, 7],   // YES only when A == 7 -> depends
        [3, 250], // never YES for A in [-200..200] -> never
      ],
      'YES'
    );
    expect(res.alwaysMatches).toEqual(['(15, 5)']);
    expect(res.dependsOnA).toEqual(['(3, 7)']);
    expect(res.neverMatches).toEqual(['(3, 250)']);
  });

  it('Бейсик: строка IF ... THEN не содержит скобок и эквивалентна evalModel на 200 сидах каждого уровня', () => {
    const basicCondToJs = (cond: string): string =>
      cond
        .replace(/([A-Za-z0-9_]+)\s*\\\s*([A-Za-z0-9_]+)/g, 'Math.floor($1 / $2)')
        .replace(/ MOD /g, ' % ')
        .replace(/ <> /g, ' !== ')
        .replace(/ = /g, ' === ')
        .replace(/ AND /g, ' && ')
        .replace(/ OR /g, ' || ');

    for (const level of [1, 2, 3] as const) {
      for (let i = 0; i < 200; i++) {
        const data = task6.generate(level, makeRng(hashSeed(`t6-basic-${level}-${i}`)));
        const hasA = data.model.clause1?.value === 'A' || data.model.clause2?.value === 'A';
        const basic = renderProgram(data.model, 'Бейсик', hasA);

        const ifLine = basic
          .split('\n')
          .map((l) => l.trim())
          .find((l) => l.startsWith('IF ') && l.endsWith(' THEN'));
        expect(ifLine).toBeDefined();
        expect(ifLine!).not.toContain('(');
        expect(ifLine!).not.toContain(')');

        const cond = ifLine!.slice(3, -5).trim();
        const jsExpr = basicCondToJs(cond);
        const fn = new Function('s', 't', 'A', `return Boolean(${jsExpr});`) as (
          s: number,
          t: number,
          A: number
        ) => boolean;

        const aValues = level === 1 ? [0] : Array.from({ length: 31 }, (_, idx) => idx - 5);
        for (const A of aValues) {
          for (const [s, t] of data.pairs) {
            expect(fn(s, t, A)).toBe(evalModel(data.model, s, t, A));
          }
        }
      }
    }
  });
});

describe('task6 stage B1 Level 1 invariants', () => {
  it('validates equality rule (3..5 pairs), evalModel answer, arith bounds, arith share, and s == t rule over 600 L1 seeds', () => {
    let arithTasks = 0;
    let sEqTOnePair = 0;

    for (let i = 0; i < 600; i++) {
      const data = task6.generate(1, makeRng(hashSeed(`t6-b1-${i}`)));
      const model: ProgramModel = data.model;
      const pairs: [number, number][] = data.pairs;
      const clauses: Clause[] = model.clause2 ? [model.clause1, model.clause2] : [model.clause1];

      // 1. Equality 3..5 rule for every == or != clause
      for (const c of clauses) {
        if (c.op === '==' || c.op === '!=') {
          const eqClause: Clause = { ...c, op: '==' };
          let eqCount = 0;
          for (const [s, t] of pairs) {
            if (evalClause(eqClause, s, t, 0)) eqCount++;
          }
          expect(eqCount).toBeGreaterThanOrEqual(3);
          expect(eqCount).toBeLessThanOrEqual(5);

          if (!c.arith && c.op === '==' && (c.value === 's' || c.value === 't') && eqCount === 1) {
            sEqTOnePair++;
          }
        }
      }

      // 2. correctAnswer matches independent count via evalModel
      let yesCount = 0;
      for (const [s, t] of pairs) {
        if (evalModel(model, s, t, 0)) yesCount++;
      }
      const expectedAns = data.target === 'YES' ? yesCount : pairs.length - yesCount;
      expect(Number(data.correctAnswer)).toBe(expectedAns);

      // 3. Arith ranges: s, t >= 0 and variable divisor >= 1
      const hasArith = clauses.some((c) => Boolean(c.arith));
      if (hasArith) {
        arithTasks++;
        const sIsDivisor = clauses.some((c) => c.arith?.operand === 's');
        const tIsDivisor = clauses.some((c) => c.arith?.operand === 't');
        for (const [s, t] of pairs) {
          expect(s).toBeGreaterThanOrEqual(sIsDivisor ? 1 : 0);
          expect(t).toBeGreaterThanOrEqual(tIsDivisor ? 1 : 0);
        }
      }
    }

    const arithShare = arithTasks / 600;
    expect(arithShare).toBeGreaterThanOrEqual(0.3);
    expect(arithShare).toBeLessThanOrEqual(0.55);
    expect(sEqTOnePair).toBe(0);
  });
});

describe('task6 stage B2 Level 2 numbers', () => {
  it('validates N in 3..8, non-empty answer matching brute force, pair ranges, and negative share in 0.70..0.90 over 600 L2 seeds', () => {
    let negTasks = 0;

    for (let i = 0; i < 600; i++) {
      const data = task6.generate(2, makeRng(hashSeed(`t6-b2-${i}`)));
      const N = data.N!;

      expect(N).toBeGreaterThanOrEqual(3);
      expect(N).toBeLessThanOrEqual(8);
      expect(data.correctAnswer).toBeTruthy();

      const pairs: [number, number][] = data.pairs;
      const hasNeg = pairs.some(([s, t]) => s < 0 || t < 0);
      if (hasNeg) negTasks++;

      const inNegRange = pairs.every(([s, t]) => s >= -10 && s <= 15 && t >= -10 && t <= 15);
      const inPosRange = pairs.every(([s, t]) => s >= 1 && s <= 22 && t >= 1 && t <= 22);
      expect(inNegRange || inPosRange).toBe(true);
      if (hasNeg) {
        expect(inNegRange).toBe(true);
      }

      const validAs: number[] = [];
      for (let A = -200; A <= 200; A++) {
        let matches = 0;
        for (const [s, t] of pairs) {
          const isYes = evalModel(data.model, s, t, A);
          if ((data.target === 'YES' && isYes) || (data.target === 'NO' && !isYes)) {
            matches++;
          }
        }
        if (matches === N) validAs.push(A);
      }

      let expectedAns = '';
      if (data.questionType === 'count') expectedAns = String(validAs.length);
      else if (data.questionType === 'max') expectedAns = String(Math.max(...validAs));
      else expectedAns = String(Math.min(...validAs));

      expect(String(data.correctAnswer)).toBe(expectedAns);
    }

    const negShare = negTasks / 600;
    expect(negShare).toBeGreaterThanOrEqual(0.7);
    expect(negShare).toBeLessThanOrEqual(0.9);
  });
});
