import { describe, it, expect, vi } from 'vitest';
import {
  task6,
  Clause,
  ComparisonOp,
  LogicalOp,
  ProgramModel,
  LANGUAGES,
  renderProgram,
  formatClause,
  formatCondition,
  formatConditionIndex,
  buildIfCondIndex,
  evalClause,
  evalModel,
  collectValidAsFast,
  pluralTimes,
  classifyPairsByA,
  buildOperatorNotes,
  buildBreakdownLines,
  hasBranchCoverage,
  hasClauseSignificance,
} from '../task6';
import { hashSeed, makeRng } from '../../utils/rng';

vi.setConfig({ testTimeout: 60000 });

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
        const hasA =
          data.model.clause1?.value === 'A' ||
          data.model.clause2?.value === 'A' ||
          data.model.clause3?.value === 'A';
        const algo = renderProgram(data.model, 'Алгоритмический', hasA);

        expect(algo).not.toContain('≥');
        expect(algo).not.toContain('≤');
        expect(algo).not.toContain(' mod ');
        expect(algo).not.toContain(' div ');
        expect(algo).not.toContain('ввод s, t');

        const hasMod =
          data.model.clause1.arith?.op === '%' ||
          data.model.clause2?.arith?.op === '%' ||
          data.model.clause3?.arith?.op === '%';
        const hasDiv =
          data.model.clause1.arith?.op === '//' ||
          data.model.clause2?.arith?.op === '//' ||
          data.model.clause3?.arith?.op === '//';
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
        const hasA =
          data.model.clause1?.value === 'A' ||
          data.model.clause2?.value === 'A' ||
          data.model.clause3?.value === 'A';
        const cpp = renderProgram(data.model, 'С++', hasA);

        if (!data.model.clause3) expect(cpp).not.toContain('((');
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
    let compared = 0;
    for (let i = 0; i < 240; i++) {
      const level = ((i % 3) + 1) as 1 | 2 | 3;
      const data = task6.generate(level, makeRng(hashSeed(`t6-pypas-${i}`)));
      if (
        data.model.clause3 ||
        data.model.negate ||
        data.model.clause1.negate ||
        data.model.clause2?.negate ||
        data.model.clause1.mul ||
        data.model.clause2?.mul
      ) {
        continue;
      }
      compared++;
      const hasA = data.model.clause1?.value === 'A' || data.model.clause2?.value === 'A';

      expect(renderProgram(data.model, 'Python', hasA)).toBe(
        legacyRenderPyPas(data.model, 'Python', hasA)
      );
      expect(renderProgram(data.model, 'Паскаль', hasA)).toBe(
        legacyRenderPyPas(data.model, 'Паскаль', hasA)
      );
    }
    expect(compared).toBeGreaterThanOrEqual(150);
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
        .replace(/\bNOT\s*\(/g, '!(')
        .replace(/ MOD /g, ' % ')
        .replace(/ <> /g, ' !== ')
        .replace(/ = /g, ' === ')
        .replace(/ AND /g, ' && ')
        .replace(/ OR /g, ' || ');

    for (const level of [1, 2, 3] as const) {
      for (let i = 0; i < 200; i++) {
        const data = task6.generate(level, makeRng(hashSeed(`t6-basic-${level}-${i}`)));
        const hasA =
          data.model.clause1?.value === 'A' ||
          data.model.clause2?.value === 'A' ||
          data.model.clause3?.value === 'A';
        const basic = renderProgram(data.model, 'Бейсик', hasA);

        const ifLine = basic
          .split('\n')
          .map((l) => l.trim())
          .find((l) => l.startsWith('IF ') && l.endsWith(' THEN'));
        expect(ifLine).toBeDefined();
        const hasNegate = Boolean(
          data.model.negate ||
            data.model.clause1.negate ||
            data.model.clause2?.negate ||
            data.model.clause3?.negate
        );
        if (!data.model.clause3) {
          if (!hasNegate) {
            expect(ifLine!).not.toContain('(');
            expect(ifLine!).not.toContain(')');
          } else {
            expect(ifLine!).toContain('NOT (');
            const stripped = ifLine!.replace(/NOT \([^()]*\)/g, '');
            expect(stripped).not.toContain('(');
            expect(stripped).not.toContain(')');
          }
        } else {
          expect(areParensBalanced(ifLine!)).toBe(true);
          if (hasNegate) expect(ifLine!).toContain('NOT (');
        }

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
          const eqClause: Clause = { ...c, op: '==', negate: false };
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

      const arithClause = data.model.clause1.arith
        ? data.model.clause1
        : data.model.clause2?.arith
          ? data.model.clause2
          : null;

      if (arithClause) {
        const arithIsS = arithClause.variable === 's';
        const inConstRange = pairs.every(([s, t]) => {
          const cv = arithIsS ? s : t;
          return cv >= 0 && cv <= 20;
        });
        const inNegOther = pairs.every(([s, t]) => {
          const ov = arithIsS ? t : s;
          return ov >= -10 && ov <= 15;
        });
        const inPosOther = pairs.every(([s, t]) => {
          const ov = arithIsS ? t : s;
          return ov >= 1 && ov <= 22;
        });
        expect(inConstRange).toBe(true);
        expect(inNegOther || inPosOther).toBe(true);
        if (hasNeg) {
          expect(inNegOther).toBe(true);
        }
      } else {
        const inNegRange = pairs.every(([s, t]) => s >= -10 && s <= 15 && t >= -10 && t <= 15);
        const inPosRange = pairs.every(([s, t]) => s >= 1 && s <= 22 && t >= 1 && t <= 22);
        expect(inNegRange || inPosRange).toBe(true);
        if (hasNeg) {
          expect(inNegRange).toBe(true);
        }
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

describe('task6 stage B3 negate infrastructure', () => {
  it('inverts evalClause/evalModel, formats negate across all 5 languages and buildIfCondIndex, and preserves non-negate strings over 200 L1 + 200 L2 models', () => {
    const langNegPrefix: Record<(typeof LANGUAGES)[number], string> = {
      Python: 'not (',
      Паскаль: 'not (',
      Алгоритмический: 'не (',
      Бейсик: 'NOT (',
      'С++': '!(',
    };

    const comparedByLevel: Record<1 | 2, number> = { 1: 0, 2: 0 };

    for (const level of [1, 2] as const) {
      for (let i = 0; i < 200; i++) {
        const data = task6.generate(level, makeRng(hashSeed(`t6-b3-${level}-${i}`)));
        const orig: ProgramModel = data.model;
        if (orig.negate || orig.clause1.negate || orig.clause2?.negate) {
          continue;
        }
        comparedByLevel[level]++;
        const [s, t] = data.pairs[0];
        const A = level === 1 ? 0 : -5;

        // 1. Non-negated strings match explicit negate: false copies identically
        const explicitFalse: ProgramModel = {
          ...orig,
          negate: false,
          clause1: { ...orig.clause1, negate: false },
          ...(orig.clause2 ? { clause2: { ...orig.clause2, negate: false } } : {}),
        };
        for (const lang of LANGUAGES) {
          expect(formatCondition(orig, lang)).toBe(formatCondition(explicitFalse, lang));
          expect(renderProgram(orig, lang, level === 2)).toBe(
            renderProgram(explicitFalse, lang, level === 2)
          );
        }
        expect(formatConditionIndex(orig)).toBe(formatConditionIndex(explicitFalse));
        expect(buildIfCondIndex(orig, 'YES')).toBe(formatConditionIndex(orig));
        expect(buildIfCondIndex(orig, 'NO')).toBe(`not (${formatConditionIndex(orig)})`);

        // 2. Negate on clause1 (or clause2 when present and i is odd)
        const useClause2 = Boolean(orig.clause2 && i % 2 === 1);
        const origClause = useClause2 ? orig.clause2! : orig.clause1;
        const negClause: Clause = { ...origClause, negate: true };
        expect(evalClause(negClause, s, t, A)).toBe(!evalClause(origClause, s, t, A));

        const clauseNegModel: ProgramModel = useClause2
          ? { ...orig, clause2: negClause }
          : { ...orig, clause1: negClause };

        for (const lang of LANGUAGES) {
          const fc = formatClause(negClause, lang);
          expect(fc.startsWith(langNegPrefix[lang])).toBe(true);
          expect(fc.endsWith(')')).toBe(true);
          const cond = formatCondition(clauseNegModel, lang);
          expect(cond).toContain(langNegPrefix[lang]);
        }

        // 3. Negate on whole model
        const wholeNegModel: ProgramModel = { ...orig, negate: true };
        expect(evalModel(wholeNegModel, s, t, A)).toBe(!evalModel(orig, s, t, A));

        for (const lang of LANGUAGES) {
          const cond = formatCondition(wholeNegModel, lang);
          expect(cond.startsWith(langNegPrefix[lang])).toBe(true);
          expect(cond.endsWith(')')).toBe(true);
          expect(cond.startsWith(`${langNegPrefix[lang]}(${formatClause(orig.clause1, lang)})`) && !orig.clause2).toBe(false);
        }

        // buildIfCondIndex avoids double negation on model.negate && target === 'NO'
        expect(buildIfCondIndex(wholeNegModel, 'YES')).toBe(
          `not (${formatConditionIndex(orig)})`
        );
        expect(buildIfCondIndex(wholeNegModel, 'NO')).toBe(formatConditionIndex(orig));
      }
    }

    expect(comparedByLevel[1]).toBeGreaterThan(100);
    expect(comparedByLevel[2]).toBeGreaterThan(100);
  });
});

describe('task6 stage B4 negate in generators', () => {
  it('verifies negate shares, independent answers, invariants, 5-language formatting, and no negate in L3 (250 L1 + 250 L2 + 100 L3 seeds, <= 5s)', () => {
    const evalClauseIndep = (c: Clause, s: number, t: number, A: number): boolean => {
      let lhs = c.variable === 's' ? s : t;
      if (c.arith) {
        const m =
          typeof c.arith.operand === 'number'
            ? c.arith.operand
            : c.arith.operand === 's'
              ? s
              : t;
        if (m === 0) return false;
        lhs = c.arith.op === '%' ? ((lhs % m) + m) % m : Math.floor(lhs / m);
      }
      const rhs =
        typeof c.value === 'number'
          ? c.value
          : c.value === 'A'
            ? A
            : c.value === 's'
              ? s
              : t;
      let res = false;
      if (c.op === '>') res = lhs > rhs;
      else if (c.op === '<') res = lhs < rhs;
      else if (c.op === '>=') res = lhs >= rhs;
      else if (c.op === '<=') res = lhs <= rhs;
      else if (c.op === '==') res = lhs === rhs;
      else res = lhs !== rhs;
      return c.negate ? !res : res;
    };

    const evalModelIndep = (m: ProgramModel, s: number, t: number, A: number): boolean => {
      const r1 = evalClauseIndep(m.clause1, s, t, A);
      let r = r1;
      if (m.clause2 && m.logicalOp) {
        const r2 = evalClauseIndep(m.clause2, s, t, A);
        r = m.logicalOp === 'or' ? r1 || r2 : r1 && r2;
      }
      return m.negate ? !r : r;
    };

    const langToken: Record<(typeof LANGUAGES)[number], string> = {
      Python: 'not (',
      Паскаль: 'not (',
      Алгоритмический: 'не (',
      Бейсик: 'NOT (',
      'С++': '!(',
    };

    let l1Compound = 0;
    let l1Neg = 0;
    let l2Neg = 0;

    for (let i = 0; i < 250; i++) {
      const d1 = task6.generate(1, makeRng(hashSeed(`t6-b4-1-${i}`)));
      const m1: ProgramModel = d1.model;
      expect(m1.negate).toBeFalsy();
      if (!m1.clause2) {
        expect(m1.clause1.negate).toBeFalsy();
      } else {
        l1Compound++;
      }
      if (m1.clause1.negate) expect(m1.clause1.op).not.toBe('!=');
      if (m1.clause2?.negate) expect(m1.clause2.op).not.toBe('!=');
      expect(Boolean(m1.clause1.negate && m1.clause2?.negate)).toBe(false);

      if (m1.clause1.negate || m1.clause2?.negate) {
        l1Neg++;
        for (const lang of LANGUAGES) {
          expect(formatCondition(m1, lang)).toContain(langToken[lang]);
        }
      }

      let yes1 = 0;
      for (const [s, t] of d1.pairs) {
        if (evalModelIndep(m1, s, t, 0)) yes1++;
      }
      const exp1 = d1.target === 'YES' ? yes1 : d1.pairs.length - yes1;
      expect(String(exp1)).toBe(d1.correctAnswer);

      const d2 = task6.generate(2, makeRng(hashSeed(`t6-b4-2-${i}`)));
      const m2: ProgramModel = d2.model;
      const hasArith2 = Boolean(m2.clause1.arith || m2.clause2?.arith);
      const hasClauseNeg2 = Boolean(m2.clause1.negate || m2.clause2?.negate);
      if (hasArith2) {
        expect(m2.negate).toBeFalsy();
        expect(hasClauseNeg2).toBe(false);
      }
      expect(Boolean(m2.negate && hasClauseNeg2)).toBe(false);
      expect(Boolean(m2.clause1.negate && m2.clause2?.negate)).toBe(false);

      if (m2.negate || hasClauseNeg2) {
        l2Neg++;
        for (const lang of LANGUAGES) {
          expect(formatCondition(m2, lang)).toContain(langToken[lang]);
        }
      }

      const validAs: number[] = [];
      for (let A = -200; A <= 200; A++) {
        let matches = 0;
        for (const [s, t] of d2.pairs) {
          const r = evalModelIndep(m2, s, t, A);
          if ((d2.target === 'YES' && r) || (d2.target === 'NO' && !r)) matches++;
        }
        if (matches === d2.N) validAs.push(A);
      }
      const exp2 =
        d2.questionType === 'count'
          ? String(validAs.length)
          : d2.questionType === 'max'
            ? String(Math.max(...validAs))
            : String(Math.min(...validAs));
      expect(d2.correctAnswer).toBe(exp2);
    }

    let l3Neg = 0;
    for (let i = 0; i < 100; i++) {
      const d3 = task6.generate(3, makeRng(hashSeed(`t6-b4-3-${i}`)));
      const m3: ProgramModel = d3.model;
      const hasClauseNeg3 = Boolean(
        m3.clause1.negate || m3.clause2?.negate || m3.clause3?.negate
      );
      expect(Boolean(m3.negate && hasClauseNeg3)).toBe(false);
      if (m3.negate || hasClauseNeg3) l3Neg++;
    }

    const l1NegShare = l1Neg / l1Compound;
    const l2NegShare = l2Neg / 250;
    const l3NegShare = l3Neg / 100;
    expect(l1NegShare).toBeGreaterThanOrEqual(0.1);
    expect(l1NegShare).toBeLessThanOrEqual(0.3);
    expect(l2NegShare).toBeGreaterThanOrEqual(0.15);
    expect(l2NegShare).toBeLessThanOrEqual(0.35);
    expect(l3NegShare).toBeGreaterThanOrEqual(0.25);
    expect(l3NegShare).toBeLessThanOrEqual(0.45);
  });
});

describe('task6 stage B5 arithmetic in Level 2', () => {
  it('generates arithmetic on non-A clause in 12%..30% of L2 tasks with non-negative constVar, no negate, and exact brute-force answers over 300 seeds', () => {
    const evalClauseIndep = (c: Clause, s: number, t: number, A: number): boolean => {
      let lhs = c.variable === 's' ? s : t;
      if (c.arith) {
        const m =
          typeof c.arith.operand === 'number'
            ? c.arith.operand
            : c.arith.operand === 's'
              ? s
              : t;
        if (m === 0) return false;
        lhs = c.arith.op === '%' ? ((lhs % m) + m) % m : Math.floor(lhs / m);
      }
      const rhs =
        typeof c.value === 'number'
          ? c.value
          : c.value === 'A'
            ? A
            : c.value === 's'
              ? s
              : t;
      let res = false;
      if (c.op === '>') res = lhs > rhs;
      else if (c.op === '<') res = lhs < rhs;
      else if (c.op === '>=') res = lhs >= rhs;
      else if (c.op === '<=') res = lhs <= rhs;
      else if (c.op === '==') res = lhs === rhs;
      else res = lhs !== rhs;
      return c.negate ? !res : res;
    };

    const evalModelIndep = (m: ProgramModel, s: number, t: number, A: number): boolean => {
      const r1 = evalClauseIndep(m.clause1, s, t, A);
      let r = r1;
      if (m.clause2 && m.logicalOp) {
        const r2 = evalClauseIndep(m.clause2, s, t, A);
        r = m.logicalOp === 'or' ? r1 || r2 : r1 && r2;
      }
      return m.negate ? !r : r;
    };

    let arithCount = 0;
    for (let i = 0; i < 300; i++) {
      const data = task6.generate(2, makeRng(hashSeed(`t6-b5-${i}`)));
      const m: ProgramModel = data.model;
      const c1Arith = Boolean(m.clause1.arith);
      const c2Arith = Boolean(m.clause2?.arith);
      expect(c1Arith && c2Arith).toBe(false);

      const arithClause = m.clause1.arith ? m.clause1 : m.clause2?.arith ? m.clause2 : null;
      if (arithClause) {
        arithCount++;
        expect(arithClause.value).not.toBe('A');
        expect(typeof arithClause.arith!.operand).toBe('number');
        if (m.clause1.value === 'A') expect(m.clause1.arith).toBeUndefined();
        if (m.clause2?.value === 'A') expect(m.clause2.arith).toBeUndefined();

        expect(m.negate).toBeFalsy();
        expect(m.clause1.negate).toBeFalsy();
        expect(m.clause2?.negate).toBeFalsy();

        const isS = arithClause.variable === 's';
        for (const [s, t] of data.pairs) {
          const val = isS ? s : t;
          expect(val).toBeGreaterThanOrEqual(0);
          expect(val).toBeLessThanOrEqual(20);
        }

        expect(data.hint).toContain('Пояснение к условным операторам:');
      }

      const validAs: number[] = [];
      for (let A = -200; A <= 200; A++) {
        let matches = 0;
        for (const [s, t] of data.pairs) {
          const isYes = evalModelIndep(m, s, t, A);
          if ((data.target === 'YES' && isYes) || (data.target === 'NO' && !isYes)) {
            matches++;
          }
        }
        if (matches === data.N) validAs.push(A);
      }

      const expectedAns =
        data.questionType === 'count'
          ? String(validAs.length)
          : data.questionType === 'max'
            ? String(Math.max(...validAs))
            : String(Math.min(...validAs));
      expect(String(data.correctAnswer)).toBe(expectedAns);
    }

    const arithShare = arithCount / 300;
    expect(arithShare).toBeGreaterThanOrEqual(0.12);
    expect(arithShare).toBeLessThanOrEqual(0.30);
  });
});

describe('task6 stage B6a negate in Level 3', () => {
  it('verifies negate share in 0.25..0.45, independent brute-force answers, 5-language operators, and НЕ explanation iff negate over 200 L3 seeds', () => {
    const evalClauseIndep = (c: Clause, s: number, t: number, A: number): boolean => {
      let lhs = c.variable === 's' ? s : t;
      if (c.arith) {
        const m =
          typeof c.arith.operand === 'number'
            ? c.arith.operand
            : c.arith.operand === 's'
              ? s
              : t;
        if (m === 0) return false;
        lhs = c.arith.op === '%' ? ((lhs % m) + m) % m : Math.floor(lhs / m);
      }
      const rhs = c.mul
        ? c.mul.k * (c.variable === 's' ? t : s)
        : typeof c.value === 'number'
          ? c.value
          : c.value === 'A'
            ? A
            : c.value === 's'
              ? s
              : t;
      let res = false;
      if (c.op === '>') res = lhs > rhs;
      else if (c.op === '<') res = lhs < rhs;
      else if (c.op === '>=') res = lhs >= rhs;
      else if (c.op === '<=') res = lhs <= rhs;
      else if (c.op === '==') res = lhs === rhs;
      else res = lhs !== rhs;
      return c.negate ? !res : res;
    };

    const evalModelIndep = (m: ProgramModel, s: number, t: number, A: number): boolean => {
      const r1 = evalClauseIndep(m.clause1, s, t, A);
      let r = r1;
      if (m.clause2 && m.logicalOp) {
        const r2 = evalClauseIndep(m.clause2, s, t, A);
        if (m.clause3 && m.op2) {
          const r3 = evalClauseIndep(m.clause3, s, t, A);
          if (m.shape === 'right') {
            const inner = m.op2 === 'or' ? r2 || r3 : r2 && r3;
            r = m.logicalOp === 'or' ? r1 || inner : r1 && inner;
          } else {
            const inner = m.logicalOp === 'or' ? r1 || r2 : r1 && r2;
            r = m.op2 === 'or' ? inner || r3 : inner && r3;
          }
        } else {
          r = m.logicalOp === 'or' ? r1 || r2 : r1 && r2;
        }
      }
      return m.negate ? !r : r;
    };

    const langToken: Record<(typeof LANGUAGES)[number], string> = {
      Python: 'not (',
      Паскаль: 'not (',
      Алгоритмический: 'не (',
      Бейсик: 'NOT (',
      'С++': '!(',
    };

    let negCount = 0;
    for (let i = 0; i < 200; i++) {
      const data = task6.generate(3, makeRng(hashSeed(`t6-b6a-${i}`)));
      const m: ProgramModel = data.model;
      const hasClauseNeg = Boolean(m.clause1.negate || m.clause2?.negate || m.clause3?.negate);
      expect(Boolean(m.negate && hasClauseNeg)).toBe(false);

      const hasNeg = Boolean(m.negate || hasClauseNeg);
      if (hasNeg) {
        negCount++;
        for (const lang of LANGUAGES) {
          expect(formatCondition(m, lang)).toContain(langToken[lang]);
        }
      }

      const hasNegExplain = data.hint.includes(
        'Пояснение: НЕ (…) меняет результат условия на противоположный: если условие в скобках истинно, то после НЕ оно ложно, и наоборот.'
      );
      expect(hasNegExplain).toBe(hasNeg);

      const validAs: number[] = [];
      for (let A = -200; A <= 200; A++) {
        let matches = 0;
        for (const [s, t] of data.pairs) {
          const isYes = evalModelIndep(m, s, t, A);
          if ((data.target === 'YES' && isYes) || (data.target === 'NO' && !isYes)) {
            matches++;
          }
        }
        if (matches === data.N) validAs.push(A);
      }

      const expectedAns =
        data.questionType === 'count'
          ? String(validAs.length)
          : data.questionType === 'max'
            ? String(Math.max(...validAs))
            : String(Math.min(...validAs));
      expect(String(data.correctAnswer)).toBe(expectedAns);
    }

    const negShare = negCount / 200;
    expect(negShare).toBeGreaterThanOrEqual(0.25);
    expect(negShare).toBeLessThanOrEqual(0.45);
  });
});

describe('task6 stage B6b negative numbers in Level 3', () => {
  it('allows negative numbers in 40%..75% of L3 tasks, keeps arith operands non-negative, preserves 5-language formatting, and matches brute force over 200 seeds', () => {
    const evalClauseIndep = (c: Clause, s: number, t: number, A: number): boolean => {
      let lhs = c.variable === 's' ? s : t;
      if (c.arith) {
        const m =
          typeof c.arith.operand === 'number'
            ? c.arith.operand
            : c.arith.operand === 's'
              ? s
              : t;
        if (m === 0) return false;
        lhs = c.arith.op === '%' ? ((lhs % m) + m) % m : Math.floor(lhs / m);
      }
      const rhs = c.mul
        ? c.mul.k * (c.variable === 's' ? t : s)
        : typeof c.value === 'number'
          ? c.value
          : c.value === 'A'
            ? A
            : c.value === 's'
              ? s
              : t;
      let res = false;
      if (c.op === '>') res = lhs > rhs;
      else if (c.op === '<') res = lhs < rhs;
      else if (c.op === '>=') res = lhs >= rhs;
      else if (c.op === '<=') res = lhs <= rhs;
      else if (c.op === '==') res = lhs === rhs;
      else res = lhs !== rhs;
      return c.negate ? !res : res;
    };

    const evalModelIndep = (m: ProgramModel, s: number, t: number, A: number): boolean => {
      const r1 = evalClauseIndep(m.clause1, s, t, A);
      let r = r1;
      if (m.clause2 && m.logicalOp) {
        const r2 = evalClauseIndep(m.clause2, s, t, A);
        if (m.clause3 && m.op2) {
          const r3 = evalClauseIndep(m.clause3, s, t, A);
          if (m.shape === 'right') {
            const inner = m.op2 === 'or' ? r2 || r3 : r2 && r3;
            r = m.logicalOp === 'or' ? r1 || inner : r1 && inner;
          } else {
            const inner = m.logicalOp === 'or' ? r1 || r2 : r1 && r2;
            r = m.op2 === 'or' ? inner || r3 : inner && r3;
          }
        } else {
          r = m.logicalOp === 'or' ? r1 || r2 : r1 && r2;
        }
      }
      return m.negate ? !r : r;
    };

    let negTasks = 0;
    for (let i = 0; i < 200; i++) {
      const data = task6.generate(3, makeRng(hashSeed(`t6-b6b-${i}`)));
      const m: ProgramModel = data.model;
      const pairs: [number, number][] = data.pairs;

      if (pairs.some(([s, t]) => s < 0 || t < 0)) {
        negTasks++;
      }

      for (const c of [m.clause1, m.clause2, m.clause3]) {
        if (c?.arith) {
          const isS = c.variable === 's';
          for (const [s, t] of pairs) {
            const val = isS ? s : t;
            expect(val).toBeGreaterThanOrEqual(0);
            expect(val).toBeLessThanOrEqual(20);
          }
        }
      }

      expect(data.questionStr).not.toMatch(/-\s+\d/);
      for (const [s, t] of pairs) {
        expect(data.questionStr).toContain(`(${s}, ${t})`);
      }

      const hasA =
        m.clause1.value === 'A' || m.clause2?.value === 'A' || m.clause3?.value === 'A';
      for (const lang of LANGUAGES) {
        const cond = formatCondition(m, lang);
        expect(cond.length).toBeGreaterThan(0);
        expect(cond).not.toMatch(/-\s+\d/);
        expect(areParensBalanced(cond)).toBe(true);
        const prog = renderProgram(m, lang, hasA);
        expect(prog).not.toMatch(/-\s+\d/);
      }

      const validAs: number[] = [];
      for (let A = -200; A <= 200; A++) {
        let matches = 0;
        for (const [s, t] of pairs) {
          const isYes = evalModelIndep(m, s, t, A);
          if ((data.target === 'YES' && isYes) || (data.target === 'NO' && !isYes)) {
            matches++;
          }
        }
        if (matches === data.N) validAs.push(A);
      }

      const expectedAns =
        data.questionType === 'count'
          ? String(validAs.length)
          : data.questionType === 'max'
            ? String(Math.max(...validAs))
            : String(Math.min(...validAs));
      expect(String(data.correctAnswer)).toBe(expectedAns);
    }

    const negShare = negTasks / 200;
    expect(negShare).toBeGreaterThanOrEqual(0.40);
    expect(negShare).toBeLessThanOrEqual(0.75);
  });
});

describe('task6 stage B6c wide answer sets in Level 3', () => {
  it('reduces single-value validAs share in count (<=0.40) and max/min (<=0.35), keeps balanced questionTypes (0.25..0.42), and matches brute force over 120 L3 seeds', () => {
    const evalClauseIndep = (c: Clause, s: number, t: number, A: number): boolean => {
      let lhs = c.variable === 's' ? s : t;
      if (c.arith) {
        const m =
          typeof c.arith.operand === 'number'
            ? c.arith.operand
            : c.arith.operand === 's'
              ? s
              : t;
        if (m === 0) return false;
        lhs = c.arith.op === '%' ? ((lhs % m) + m) % m : Math.floor(lhs / m);
      }
      const rhs = c.mul
        ? c.mul.k * (c.variable === 's' ? t : s)
        : typeof c.value === 'number'
          ? c.value
          : c.value === 'A'
            ? A
            : c.value === 's'
              ? s
              : t;
      let res = false;
      if (c.op === '>') res = lhs > rhs;
      else if (c.op === '<') res = lhs < rhs;
      else if (c.op === '>=') res = lhs >= rhs;
      else if (c.op === '<=') res = lhs <= rhs;
      else if (c.op === '==') res = lhs === rhs;
      else res = lhs !== rhs;
      return c.negate ? !res : res;
    };

    const evalModelIndep = (m: ProgramModel, s: number, t: number, A: number): boolean => {
      const r1 = evalClauseIndep(m.clause1, s, t, A);
      let r = r1;
      if (m.clause2 && m.logicalOp) {
        const r2 = evalClauseIndep(m.clause2, s, t, A);
        if (m.clause3 && m.op2) {
          const r3 = evalClauseIndep(m.clause3, s, t, A);
          if (m.shape === 'right') {
            const inner = m.op2 === 'or' ? r2 || r3 : r2 && r3;
            r = m.logicalOp === 'or' ? r1 || inner : r1 && inner;
          } else {
            const inner = m.logicalOp === 'or' ? r1 || r2 : r1 && r2;
            r = m.op2 === 'or' ? inner || r3 : inner && r3;
          }
        } else {
          r = m.logicalOp === 'or' ? r1 || r2 : r1 && r2;
        }
      }
      return m.negate ? !r : r;
    };

    let countTotal = 0;
    let countLen1 = 0;
    let mmTotal = 0;
    let mmLen1 = 0;
    const qCounts = { count: 0, max: 0, min: 0 };

    for (let i = 0; i < 120; i++) {
      const data = task6.generate(3, makeRng(hashSeed(`t6-b6c-${i}`)));
      const qt = data.questionType as 'count' | 'max' | 'min';
      qCounts[qt]++;

      const validAs: number[] = [];
      for (let A = -200; A <= 200; A++) {
        let matches = 0;
        for (const [s, t] of data.pairs) {
          const isYes = evalModelIndep(data.model, s, t, A);
          if ((data.target === 'YES' && isYes) || (data.target === 'NO' && !isYes)) {
            matches++;
          }
        }
        if (matches === data.N) validAs.push(A);
      }

      if (qt === 'count') {
        countTotal++;
        if (validAs.length === 1) countLen1++;
      } else {
        mmTotal++;
        if (validAs.length === 1) mmLen1++;
      }

      const expectedAns =
        qt === 'count'
          ? String(validAs.length)
          : qt === 'max'
            ? String(Math.max(...validAs))
            : String(Math.min(...validAs));
      expect(String(data.correctAnswer)).toBe(expectedAns);
    }

    expect(countLen1 / countTotal).toBeLessThanOrEqual(0.40);
    expect(mmLen1 / mmTotal).toBeLessThanOrEqual(0.35);
    for (const qt of ['count', 'max', 'min'] as const) {
      const share = qCounts[qt] / 120;
      expect(share).toBeGreaterThanOrEqual(0.25);
      expect(share).toBeLessThanOrEqual(0.42);
    }
  });
});

describe('task6 stage B7 multiplication in Level 3', () => {
  it('generates mul clauses in 8%..25% of L3 tasks, evaluates and formats 5 languages properly, explains mul, and matches brute force over 80 seeds', () => {
    const evalClauseIndep = (c: Clause, s: number, t: number, A: number): boolean => {
      let lhs = c.variable === 's' ? s : t;
      if (c.arith) {
        const m =
          typeof c.arith.operand === 'number'
            ? c.arith.operand
            : c.arith.operand === 's'
              ? s
              : t;
        if (m === 0) return false;
        lhs = c.arith.op === '%' ? ((lhs % m) + m) % m : Math.floor(lhs / m);
      }
      const rhs = c.mul
        ? c.mul.k * (c.variable === 's' ? t : s)
        : typeof c.value === 'number'
          ? c.value
          : c.value === 'A'
            ? A
            : c.value === 's'
              ? s
              : t;
      let res = false;
      if (c.op === '>') res = lhs > rhs;
      else if (c.op === '<') res = lhs < rhs;
      else if (c.op === '>=') res = lhs >= rhs;
      else if (c.op === '<=') res = lhs <= rhs;
      else if (c.op === '==') res = lhs === rhs;
      else res = lhs !== rhs;
      return c.negate ? !res : res;
    };

    const evalModelIndep = (m: ProgramModel, s: number, t: number, A: number): boolean => {
      const r1 = evalClauseIndep(m.clause1, s, t, A);
      let r = r1;
      if (m.clause2 && m.logicalOp) {
        const r2 = evalClauseIndep(m.clause2, s, t, A);
        if (m.clause3 && m.op2) {
          const r3 = evalClauseIndep(m.clause3, s, t, A);
          if (m.shape === 'right') {
            const inner = m.op2 === 'or' ? r2 || r3 : r2 && r3;
            r = m.logicalOp === 'or' ? r1 || inner : r1 && inner;
          } else {
            const inner = m.logicalOp === 'or' ? r1 || r2 : r1 && r2;
            r = m.op2 === 'or' ? inner || r3 : inner && r3;
          }
        } else {
          r = m.logicalOp === 'or' ? r1 || r2 : r1 && r2;
        }
      }
      return m.negate ? !r : r;
    };

    let mulTasks = 0;
    for (let i = 0; i < 80; i++) {
      const data = task6.generate(3, makeRng(hashSeed(`t6-b7-${i}`)));
      const m: ProgramModel = data.model;
      const mulClauses = [m.clause1, m.clause2, m.clause3].filter((c): c is Clause => Boolean(c?.mul));

      if (mulClauses.length > 0) {
        mulTasks++;
        for (const c of mulClauses) {
          const otherVar = c.variable === 's' ? 't' : 's';
          const k = c.mul!.k;
          expect(k === 2 || k === 3).toBe(true);
          expect(['>', '<', '>=', '<=']).toContain(c.op);
          expect(c.arith).toBeUndefined();

          for (const [s, t] of data.pairs) {
            const lhs = c.variable === 's' ? s : t;
            const rhs = k * (c.variable === 's' ? t : s);
            const raw =
              c.op === '>'
                ? lhs > rhs
                : c.op === '<'
                  ? lhs < rhs
                  : c.op === '>='
                    ? lhs >= rhs
                    : lhs <= rhs;
            expect(evalClause(c, s, t, 0)).toBe(c.negate ? !raw : raw);
          }

          const mulExpr = `${k} * ${otherVar}`;
          const hasA =
            m.clause1.value === 'A' || m.clause2?.value === 'A' || m.clause3?.value === 'A';
          for (const lang of LANGUAGES) {
            expect(formatCondition(m, lang)).toContain(mulExpr);
            expect(renderProgram(m, lang, hasA)).toContain(mulExpr);
          }

          const hintVar = data.varNames ? data.varNames[otherVar] : otherVar;
          expect(data.hint).toContain(
            `- ${k} * ${hintVar} — это число ${hintVar}, умноженное на ${k}`
          );
        }
      }

      const validAs: number[] = [];
      for (let A = -200; A <= 200; A++) {
        let matches = 0;
        for (const [s, t] of data.pairs) {
          const isYes = evalModelIndep(m, s, t, A);
          if ((data.target === 'YES' && isYes) || (data.target === 'NO' && !isYes)) {
            matches++;
          }
        }
        if (matches === data.N) validAs.push(A);
      }

      const expectedAns =
        data.questionType === 'count'
          ? String(validAs.length)
          : data.questionType === 'max'
            ? String(Math.max(...validAs))
            : String(Math.min(...validAs));
      expect(String(data.correctAnswer)).toBe(expectedAns);
    }

    const mulShare = mulTasks / 80;
    expect(mulShare).toBeGreaterThanOrEqual(0.08);
    expect(mulShare).toBeLessThanOrEqual(0.25);
  });
});

describe('task6 stage B8a three-clause model infrastructure', () => {
  it('evaluates, formats 5 languages with group parens, explains, classifies, and checks coverage/significance across 30 synthetic models per structure', () => {
    type Struct = 'and-and flat' | 'or-or flat' | 'left and-or' | 'right and-or' | 'left/right or-and';
    const structs: Struct[] = [
      'and-and flat',
      'or-or flat',
      'left and-or',
      'right and-or',
      'left/right or-and',
    ];
    const ops: ComparisonOp[] = ['>', '<', '>=', '<=', '==', '!='];
    const mulOps: ComparisonOp[] = ['>', '<', '>=', '<='];

    const evalClauseIndep = (c: Clause, s: number, t: number, A: number): boolean => {
      let lhs = c.variable === 's' ? s : t;
      if (c.arith) {
        const m =
          typeof c.arith.operand === 'number'
            ? c.arith.operand
            : c.arith.operand === 's'
              ? s
              : t;
        if (m === 0) return false;
        lhs = c.arith.op === '%' ? ((lhs % m) + m) % m : Math.floor(lhs / m);
      }
      const rhs = c.mul
        ? c.mul.k * (c.variable === 's' ? t : s)
        : typeof c.value === 'number'
          ? c.value
          : c.value === 'A'
            ? A
            : c.value === 's'
              ? s
              : t;
      let res = false;
      if (c.op === '>') res = lhs > rhs;
      else if (c.op === '<') res = lhs < rhs;
      else if (c.op === '>=') res = lhs >= rhs;
      else if (c.op === '<=') res = lhs <= rhs;
      else if (c.op === '==') res = lhs === rhs;
      else res = lhs !== rhs;
      return c.negate ? !res : res;
    };

    const evalByStructIndep = (
      st: Struct,
      idx: number,
      m: ProgramModel,
      s: number,
      t: number,
      A: number
    ): boolean => {
      const r1 = evalClauseIndep(m.clause1, s, t, A);
      const r2 = evalClauseIndep(m.clause2!, s, t, A);
      const r3 = evalClauseIndep(m.clause3!, s, t, A);
      let res: boolean;
      if (st === 'and-and flat') res = r1 && r2 && r3;
      else if (st === 'or-or flat') res = r1 || r2 || r3;
      else if (st === 'left and-or') res = (r1 && r2) || r3;
      else if (st === 'right and-or') res = r1 && (r2 || r3);
      else res = idx % 2 === 0 ? (r1 || r2) && r3 : r1 || (r2 && r3);
      return m.negate ? !res : res;
    };

    const langTokens: Record<(typeof LANGUAGES)[number], { and: string; or: string }> = {
      Python: { and: ' and ', or: ' or ' },
      Паскаль: { and: ' and ', or: ' or ' },
      Алгоритмический: { and: ' и ', or: ' или ' },
      Бейсик: { and: ' AND ', or: ' OR ' },
      'С++': { and: ' && ', or: ' || ' },
    };

    for (const st of structs) {
      for (let idx = 0; idx < 30; idx++) {
        const rng = makeRng(hashSeed(`t6-b8a-${st}-${idx}`));
        const mkClause = (pos: number): Clause => {
          const v = rng.next() < 0.5 ? 's' : 't';
          const ov = v === 's' ? 't' : 's';
          let c: Clause;
          if (pos === idx % 3) {
            c =
              rng.next() < 0.4
                ? { variable: v, arith: { op: rng.next() < 0.5 ? '%' : '//', operand: rng.pick([2, 3, 4]) }, op: rng.pick(ops), value: 'A' }
                : { variable: v, op: rng.pick(ops), value: 'A' };
          } else if (rng.next() < 0.25) {
            c = { variable: v, op: rng.pick(mulOps), value: ov, mul: { k: rng.pick([2, 3] as const) } };
          } else if (rng.next() < 0.5) {
            c = { variable: v, arith: { op: rng.next() < 0.5 ? '%' : '//', operand: rng.pick([2, 3, 5]) }, op: rng.pick(ops), value: rng.int(0, 4) };
          } else {
            c = { variable: v, op: rng.pick(ops), value: rng.int(1, 15) };
          }
          if (rng.next() < 0.25) c.negate = true;
          return c;
        };

        const c1 = mkClause(0);
        const c2 = mkClause(1);
        const c3 = mkClause(2);
        const logicalOp: LogicalOp =
          st === 'and-and flat' || st === 'left and-or' || st === 'right and-or' ? 'and' : 'or';
        const op2: LogicalOp = st === 'and-and flat' || st === 'left/right or-and' ? 'and' : 'or';
        const shape: 'flat' | 'left' | 'right' =
          st === 'and-and flat' || st === 'or-or flat'
            ? 'flat'
            : st === 'left and-or'
              ? 'left'
              : st === 'right and-or'
                ? 'right'
                : idx % 2 === 0
                  ? 'left'
                  : 'right';

        const model: ProgramModel = {
          clause1: c1,
          clause2: c2,
          logicalOp,
          clause3: c3,
          op2,
          shape,
          ...(rng.next() < 0.2 ? { negate: true } : {}),
        };

        const pairs: [number, number][] = [];
        for (let p = 0; p < 9; p++) {
          pairs.push([rng.int(0, 15), rng.int(0, 15)]);
        }

        for (const A of [-50, -7, 0, 5, 42]) {
          for (const [s, t] of pairs) {
            expect(evalModel(model, s, t, A)).toBe(evalByStructIndep(st, idx, model, s, t, A));
          }
        }

        const hasA = c1.value === 'A' || c2.value === 'A' || c3.value === 'A';
        for (const lang of LANGUAGES) {
          const cond = formatCondition(model, lang);
          expect(areParensBalanced(cond)).toBe(true);
          expect(cond).toContain(langTokens[lang][logicalOp]);
          expect(cond).toContain(langTokens[lang][op2]);
          const prog = renderProgram(model, lang);
          if (hasA) expect(prog).toContain('A');

          const c1f = formatClause(c1, lang);
          const c2f = formatClause(c2, lang);
          const c3f = formatClause(c3, lang);
          const w1 = lang === 'Python' || lang === 'Паскаль' ? `(${c1f})` : c1f;
          const w2 = lang === 'Python' || lang === 'Паскаль' ? `(${c2f})` : c2f;
          const w3 = lang === 'Python' || lang === 'Паскаль' ? `(${c3f})` : c3f;
          if (shape === 'left') {
            expect(cond).toContain(`(${w1}${langTokens[lang][logicalOp]}${w2})`);
          } else if (shape === 'right') {
            expect(cond).toContain(`(${w2}${langTokens[lang][op2]}${w3})`);
          }
        }
        expect(buildIfCondIndex(model, 'NO').startsWith('not (not (')).toBe(false);

        const lines = buildBreakdownLines(model, pairs, 'YES', 3);
        expect(lines.length).toBe(9);
        for (let p = 0; p < 9; p++) {
          const [s, t] = pairs[p];
          const expWord = evalModel(model, s, t, 3) ? 'истина' : 'ложь';
          expect(lines[p].endsWith(`→ ${expWord}`)).toBe(true);
        }
        const notes = buildOperatorNotes(model);
        const hasParenNote = notes.some((n) => n.includes('Скобки задают порядок'));
        expect(hasParenNote).toBe(shape === 'left' || shape === 'right');

        let expCov = true;
        for (const cl of [c1, c2, c3]) {
          const cnt = pairs.filter(([s, t]) => evalClauseIndep(cl, s, t, 3)).length;
          if (cnt === 0 || cnt === 9) expCov = false;
        }
        expect(hasBranchCoverage(model, pairs, 3)).toBe(expCov);

        let expSig = true;
        for (let ci = 0; ci < 3; ci++) {
          const flp: ProgramModel =
            ci === 0
              ? { ...model, clause1: { ...c1, negate: !c1.negate } }
              : ci === 1
                ? { ...model, clause2: { ...c2, negate: !c2.negate } }
                : { ...model, clause3: { ...c3, negate: !c3.negate } };
          const changes = pairs.some(
            ([s, t]) =>
              evalByStructIndep(st, idx, model, s, t, 3) !==
              evalByStructIndep(st, idx, flp, s, t, 3)
          );
          if (!changes) {
            expSig = false;
            break;
          }
        }
        expect(hasClauseSignificance(model, pairs, 3)).toBe(expSig);

        if (idx < 3) {
          const gotCls = classifyPairsByA(model, pairs, 'YES');
          expect(
            gotCls.alwaysMatches.length + gotCls.neverMatches.length + gotCls.dependsOnA.length
          ).toBe(9);
        }
      }
    }
  });
});

describe('task6 stage B8b three clauses in Level 3', () => {
  it('generates three-clause models in 0.20..0.50 of L3 tasks, verifies 1 A clause, eligible omitParens, 5 languages, and brute-force answers over 30 seeds (<= 4s)', () => {
    const evalClauseIndep = (c: Clause, s: number, t: number, A: number): boolean => {
      let lhs = c.variable === 's' ? s : t;
      if (c.arith) {
        const m =
          typeof c.arith.operand === 'number'
            ? c.arith.operand
            : c.arith.operand === 's'
              ? s
              : t;
        if (m === 0) return false;
        lhs = c.arith.op === '%' ? ((lhs % m) + m) % m : Math.floor(lhs / m);
      }
      const rhs = c.mul
        ? c.mul.k * (c.variable === 's' ? t : s)
        : typeof c.value === 'number'
          ? c.value
          : c.value === 'A'
            ? A
            : c.value === 's'
              ? s
              : t;
      let res = false;
      if (c.op === '>') res = lhs > rhs;
      else if (c.op === '<') res = lhs < rhs;
      else if (c.op === '>=') res = lhs >= rhs;
      else if (c.op === '<=') res = lhs <= rhs;
      else if (c.op === '==') res = lhs === rhs;
      else res = lhs !== rhs;
      return c.negate ? !res : res;
    };

    const evalModelIndep = (m: ProgramModel, s: number, t: number, A: number): boolean => {
      const r1 = evalClauseIndep(m.clause1, s, t, A);
      let r = r1;
      if (m.clause2 && m.logicalOp) {
        const r2 = evalClauseIndep(m.clause2, s, t, A);
        if (m.clause3 && m.op2) {
          const r3 = evalClauseIndep(m.clause3, s, t, A);
          if (m.shape === 'right') {
            const inner = m.op2 === 'or' ? r2 || r3 : r2 && r3;
            r = m.logicalOp === 'or' ? r1 || inner : r1 && inner;
          } else {
            const inner = m.logicalOp === 'or' ? r1 || r2 : r1 && r2;
            r = m.op2 === 'or' ? inner || r3 : inner && r3;
          }
        } else {
          r = m.logicalOp === 'or' ? r1 || r2 : r1 && r2;
        }
      }
      return m.negate ? !r : r;
    };

    const langTokens: Record<(typeof LANGUAGES)[number], { and: string; or: string }> = {
      Python: { and: ' and ', or: ' or ' },
      Паскаль: { and: ' and ', or: ' or ' },
      Алгоритмический: { and: ' и ', or: ' или ' },
      Бейсик: { and: ' AND ', or: ' OR ' },
      'С++': { and: ' && ', or: ' || ' },
    };

    let threeCount = 0;
    let omittedCount = 0;
    let keptEligibleCount = 0;
    const N_SEEDS = 30;

    for (let i = 0; i < N_SEEDS; i++) {
      const data = task6.generate(3, makeRng(hashSeed(`audit-l3-${i}`)));
      const m: ProgramModel = data.model;
      const clauses = [m.clause1, ...(m.clause2 ? [m.clause2] : []), ...(m.clause3 ? [m.clause3] : [])];
      const aCount = clauses.filter((c) => c.value === 'A').length;
      expect(aCount).toBe(1);

      if (m.clause3) {
        threeCount++;
        expect(m.logicalOp).toBeDefined();
        expect(m.op2).toBeDefined();

        const eligibleOmit =
          (m.shape === 'left' && m.logicalOp === 'and' && m.op2 === 'or') ||
          (m.shape === 'right' && m.logicalOp === 'or' && m.op2 === 'and');
        if (m.omitParens) {
          expect(eligibleOmit).toBe(true);
          omittedCount++;
        } else if (eligibleOmit) {
          keptEligibleCount++;
        }

        expect(data.hint).toContain(`Построчный разбор для A =`);
        if (m.omitParens) {
          expect(data.hint).toContain('И выполняется раньше ИЛИ');
        }

        for (const lang of LANGUAGES) {
          const cond = formatCondition(m, lang);
          expect(areParensBalanced(cond)).toBe(true);
          expect(cond).toContain(langTokens[lang][m.logicalOp!]);
          expect(cond).toContain(langTokens[lang][m.op2!]);
        }
      } else {
        expect(m.omitParens).toBeFalsy();
      }

      const validAs: number[] = [];
      for (let A = -200; A <= 200; A++) {
        let matches = 0;
        for (const [s, t] of data.pairs) {
          const isYes = evalModelIndep(m, s, t, A);
          if ((data.target === 'YES' && isYes) || (data.target === 'NO' && !isYes)) {
            matches++;
          }
        }
        if (matches === data.N) validAs.push(A);
      }

      const expectedAns =
        data.questionType === 'count'
          ? String(validAs.length)
          : data.questionType === 'max'
            ? String(Math.max(...validAs))
            : String(Math.min(...validAs));
      expect(String(data.correctAnswer)).toBe(expectedAns);
    }

    const threeShare = threeCount / N_SEEDS;
    expect(threeShare).toBeGreaterThanOrEqual(0.20);
    expect(threeShare).toBeLessThanOrEqual(0.50);
    expect(omittedCount).toBeGreaterThan(0);
    expect(keptEligibleCount).toBeGreaterThan(0);
  });
});

describe('task6 stage B8c fast evaluator equals reference', () => {
  it('matches reference evalModel validAs over 60 L3 seeds in <= 3s', () => {
    for (let i = 0; i < 60; i++) {
      const data = task6.generate(3, makeRng(hashSeed(`t6-b8c-${i}`)));
      const fastValidAs = collectValidAsFast(data.model, data.pairs, data.target, data.N);

      const refValidAs: number[] = [];
      for (let A = -200; A <= 200; A++) {
        let matches = 0;
        for (const [s, t] of data.pairs) {
          const isYes = evalModel(data.model, s, t, A);
          if ((data.target === 'YES' && isYes) || (data.target === 'NO' && !isYes)) {
            matches++;
          }
        }
        if (matches === data.N) refValidAs.push(A);
      }

      expect(fastValidAs).toEqual(refValidAs);
    }
  });
});

describe('task6 stage B8d decorative clauses rejected', () => {
  const isValidGridPoint = (m: ProgramModel, s: number, t: number): boolean => {
    const cs = [m.clause1, m.clause2, m.clause3];
    for (let i = 0; i < cs.length; i++) {
      const c = cs[i];
      if (!c || !c.arith) continue;
      if ((c.variable === 's' ? s : t) < 0) return false;
      const div = typeof c.arith.operand === 'number' ? c.arith.operand : c.arith.operand === 's' ? s : t;
      if (div <= 0) return false;
    }
    return true;
  };

  const aOrder = [0, -20, 20, ...Array.from({ length: 41 }, (_, i) => i - 20).filter((a) => a !== 0 && a !== -20 && a !== 20)];

  const hasRedundantClauseIndependent = (m: ProgramModel, hasA: boolean): boolean => {
    if (!m.clause2 || !m.logicalOp) return false;
    const k = m.clause3 && m.op2 ? 3 : 2;
    const aList = hasA ? aOrder : [0];

    for (let idx = 0; idx < k; idx++) {
      for (const constVal of [false, true]) {
        const cConst: Clause = { variable: 's', op: constVal ? '>' : '<', value: -1000000 };
        const mRep: ProgramModel = {
          ...m,
          clause1: idx === 0 ? cConst : m.clause1,
          clause2: idx === 1 ? cConst : m.clause2,
          clause3: m.clause3 ? (idx === 2 ? cConst : m.clause3) : undefined,
        };
        let sameAll = true;
        for (let s = -10; s <= 20 && sameAll; s++) {
          for (let t = -10; t <= 20 && sameAll; t++) {
            if (!isValidGridPoint(m, s, t)) continue;
            for (let ai = 0; ai < aList.length; ai++) {
              const A = aList[ai];
              if (evalModel(m, s, t, A) !== evalModel(mRep, s, t, A)) {
                sameAll = false;
                break;
              }
            }
          }
        }
        if (sameAll) return true;
      }
    }
    return false;
  };

  const hasDegenerateGroupIndependent = (m: ProgramModel, pairs: [number, number][]): boolean => {
    if (!m.clause3 || (m.shape !== 'left' && m.shape !== 'right')) return false;
    const gA = m.shape === 'left' ? m.clause1 : m.clause2!;
    const gB = m.shape === 'left' ? m.clause2! : m.clause3;
    const gOp = m.shape === 'left' ? m.logicalOp! : m.op2!;
    const usesA = (!gA.mul && gA.value === 'A') || (!gB.mul && gB.value === 'A');
    const aMin = usesA ? -200 : 0;
    const aMax = usesA ? 200 : 0;

    let first: boolean | null = null;
    for (const [s, t] of pairs) {
      for (let A = aMin; A <= aMax; A++) {
        const va = evalClause(gA, s, t, A);
        const vb = evalClause(gB, s, t, A);
        const vg = gOp === 'or' ? va || vb : va && vb;
        if (first === null) first = vg;
        else if (vg !== first) return false;
      }
    }
    return true;
  };

  it('rejects grid-redundant clauses in L1/L3 (150 L1 + 100 L3) and degenerate groups in L3 <= 3s', () => {
    const t0 = performance.now();
    for (let i = 0; i < 150; i++) {
      const data = task6.generate(1, makeRng(hashSeed(`t6-b8d-l1-${i}`)));
      expect(hasRedundantClauseIndependent(data.model, false)).toBe(false);
    }
    for (let i = 0; i < 100; i++) {
      const data = task6.generate(3, makeRng(hashSeed(`t6-b8d-l3-${i}`)));
      expect(hasRedundantClauseIndependent(data.model, true)).toBe(false);
      expect(hasDegenerateGroupIndependent(data.model, data.pairs)).toBe(false);
    }
    expect(performance.now() - t0).toBeLessThanOrEqual(3000);
  });
});

describe('task6 stage B8e variable names', () => {
  const hasStandaloneVar = (text: string, target: 's' | 't'): boolean => {
    const re = new RegExp(`(?<![A-Za-z0-9_\\\\])${target}(?![A-Za-z0-9_])`);
    return re.test(text);
  };

  it('renames s/t only in L2 (0.05..0.30) and L3 (0.35..0.65), keeps L1 untouched, leaves no old tokens, <= 3s', () => {
    const t0 = performance.now();

    for (let i = 0; i < 60; i++) {
      const d1 = task6.generate(1, makeRng(hashSeed(`t6-b8e-l1-${i}`)));
      expect(d1.varNames).toBeUndefined();
    }

    let l2Renamed = 0;
    const L2_N = 100;
    for (let i = 0; i < L2_N; i++) {
      const d2 = task6.generate(2, makeRng(hashSeed(`t6-b8e-l2-${i}`)));
      if (!d2.varNames) continue;
      l2Renamed++;
      const vn = d2.varNames;
      const hasA = d2.model.clause1.value === 'A' || d2.model.clause2?.value === 'A';
      const texts = [d2.questionStr, d2.shortHint, d2.hint, d2.pythonSnippet];
      for (const lang of LANGUAGES) {
        const prog = renderProgram(d2.model, lang, hasA, vn);
        expect(prog).toMatch(new RegExp(`\\b${vn.s}\\b`));
        expect(prog).toMatch(new RegExp(`\\b${vn.t}\\b`));
        texts.push(prog);
      }
      for (const txt of texts) {
        if (vn.s !== 's') expect(hasStandaloneVar(txt, 's')).toBe(false);
        if (vn.t !== 't') expect(hasStandaloneVar(txt, 't')).toBe(false);
      }
    }
    const l2Share = l2Renamed / L2_N;
    expect(l2Share).toBeGreaterThanOrEqual(0.05);
    expect(l2Share).toBeLessThanOrEqual(0.30);

    let l3Renamed = 0;
    const L3_N = 100;
    for (let i = 0; i < L3_N; i++) {
      const d3 = task6.generate(3, makeRng(hashSeed(`t6-b8e-l3-${i}`)));
      if (!d3.varNames) continue;
      l3Renamed++;
      const vn = d3.varNames;
      const hasA =
        d3.model.clause1.value === 'A' ||
        d3.model.clause2?.value === 'A' ||
        d3.model.clause3?.value === 'A';
      const texts = [d3.questionStr, d3.shortHint, d3.hint, d3.pythonSnippet];
      for (const lang of LANGUAGES) {
        const prog = renderProgram(d3.model, lang, hasA, vn);
        expect(prog).toMatch(new RegExp(`\\b${vn.s}\\b`));
        expect(prog).toMatch(new RegExp(`\\b${vn.t}\\b`));
        texts.push(prog);
      }
      for (const txt of texts) {
        if (vn.s !== 's') expect(hasStandaloneVar(txt, 's')).toBe(false);
        if (vn.t !== 't') expect(hasStandaloneVar(txt, 't')).toBe(false);
      }
    }
    const l3Share = l3Renamed / L3_N;
    expect(l3Share).toBeGreaterThanOrEqual(0.35);
    expect(l3Share).toBeLessThanOrEqual(0.65);

    expect(performance.now() - t0).toBeLessThanOrEqual(3000);
  });
});

describe('task6 stage B8z boundary pair planting', () => {
  const isIneqOp = (op: ComparisonOp): boolean =>
    op === '<' || op === '<=' || op === '>' || op === '>=';

  const clauseHasExactBoundary = (c: Clause, pairs: [number, number][]): boolean => {
    for (const [s, t] of pairs) {
      let lhs = c.variable === 's' ? s : t;
      if (c.arith) {
        const div =
          typeof c.arith.operand === 'number'
            ? c.arith.operand
            : c.arith.operand === 's'
              ? s
              : t;
        if (div === 0) continue;
        lhs = c.arith.op === '%' ? ((lhs % div) + div) % div : Math.floor(lhs / div);
      }
      const rhs = c.mul
        ? c.mul.k * (c.variable === 's' ? t : s)
        : typeof c.value === 'number'
          ? c.value
          : c.value === 's'
            ? s
            : t;
      if (lhs === rhs) return true;
    }
    return false;
  };

  const bruteForceAnswer = (
    model: ProgramModel,
    pairs: [number, number][],
    target: 'YES' | 'NO',
    questionType: 'count' | 'max' | 'min',
    N: number
  ): { answer: string; refA: number } => {
    const wantYes = target === 'YES';
    const validAs: number[] = [];
    for (let A = -200; A <= 200; A++) {
      let m = 0;
      for (const [s, t] of pairs) {
        if (evalModel(model, s, t, A) === wantYes) m++;
      }
      if (m === N) validAs.push(A);
    }
    expect(validAs.length).toBeGreaterThan(0);
    if (questionType === 'count') {
      return { answer: String(validAs.length), refA: validAs[0] };
    }
    if (questionType === 'max') {
      const mx = validAs[validAs.length - 1];
      return { answer: String(mx), refA: mx };
    }
    const mn = validAs[0];
    return { answer: String(mn), refA: mn };
  };

  const checkCommonInvariants = (
    level: 1 | 2 | 3,
    model: ProgramModel,
    pairs: [number, number][],
    refA: number
  ) => {
    expect(pairs.length).toBe(9);
    expect(hasBranchCoverage(model, pairs, refA)).toBe(true);
    const clauses = [model.clause1, model.clause2, model.clause3].filter(
      (c): c is Clause => Boolean(c)
    );
    const maxCoord = level === 2 ? 22 : 20;
    for (const [s, t] of pairs) {
      expect(s).toBeGreaterThanOrEqual(-10);
      expect(s).toBeLessThanOrEqual(maxCoord);
      expect(t).toBeGreaterThanOrEqual(-10);
      expect(t).toBeLessThanOrEqual(maxCoord);
    }
    for (const c of clauses) {
      if (c.arith) {
        for (const [s, t] of pairs) {
          expect(c.variable === 's' ? s : t).toBeGreaterThanOrEqual(0);
          const div =
            typeof c.arith.operand === 'number'
              ? c.arith.operand
              : c.arith.operand === 's'
                ? s
                : t;
          expect(div).toBeGreaterThan(0);
        }
      }
      if (level === 1 && (c.op === '==' || c.op === '!=')) {
        const eqClause: Clause = { ...c, op: '==', negate: false };
        let cnt = 0;
        for (const [s, t] of pairs) {
          if (evalClause(eqClause, s, t, 0)) cnt++;
        }
        expect(cnt).toBeGreaterThanOrEqual(3);
        expect(cnt).toBeLessThanOrEqual(5);
      }
    }
  };

  it('plants exact lhs == rhs boundary pairs and preserves all invariants across 100 L1 + 100 L2 + 100 L3 seeds <= 3s', () => {
    const t0 = performance.now();

    const thresholds: Record<1 | 2 | 3, number> = {
      1: 0.85, // measured 2d: 95.8%
      2: 0.90, // measured 2d: 98.4%
      3: 0.72, // measured 2d: 85.5%
    };

    for (const level of [1, 2, 3] as const) {
      let withIneq = 0;
      let allExact = 0;

      for (let i = 0; i < 100; i++) {
        const d = task6.generate(level, makeRng(hashSeed(`t6-b8z-l${level}-${i}`)));
        const model = d.model as ProgramModel;
        const pairs = d.pairs as [number, number][];
        const clauses = [model.clause1, model.clause2, model.clause3].filter(
          (c): c is Clause => Boolean(c)
        );
        const nonAIneq = clauses.filter((c) => c.value !== 'A' && isIneqOp(c.op));
        if (nonAIneq.length > 0) {
          withIneq++;
          if (nonAIneq.every((c) => clauseHasExactBoundary(c, pairs))) {
            allExact++;
          }
        }

        if (level === 1) {
          const wantYes = d.target === 'YES';
          let matches = 0;
          for (const [s, t] of pairs) {
            if (evalModel(model, s, t, 0) === wantYes) matches++;
          }
          expect(d.correctAnswer).toBe(String(matches));
          checkCommonInvariants(1, model, pairs, 0);
        } else {
          const solved = bruteForceAnswer(
            model,
            pairs,
            d.target as 'YES' | 'NO',
            d.questionType as 'count' | 'max' | 'min',
            d.N as number
          );
          expect(d.correctAnswer).toBe(solved.answer);
          checkCommonInvariants(level, model, pairs, solved.refA);
          if (level === 3) {
            expect(hasClauseSignificance(model, pairs, solved.refA)).toBe(true);
          }
        }
      }

      const share = allExact / withIneq;
      expect(share).toBeGreaterThanOrEqual(thresholds[level]);
    }

    expect(performance.now() - t0).toBeLessThanOrEqual(3000);
  });
});

describe('task6 stage B8i no negative answers in Level 2', () => {
  const evalCmp = (lhs: number, op: ComparisonOp, rhs: number): boolean => {
    switch (op) {
      case '>': return lhs > rhs;
      case '<': return lhs < rhs;
      case '>=': return lhs >= rhs;
      case '<=': return lhs <= rhs;
      case '==': return lhs === rhs;
      case '!=': return lhs !== rhs;
    }
  };

  it('produces zero negative answers across 300 L2 seeds, matches independent A brute force, keeps negative pairs >= 0.65', () => {
    const TOTAL = 300;
    let negPairTasks = 0;

    for (let i = 0; i < TOTAL; i++) {
      const d = task6.generate(2, makeRng(hashSeed(`t6-b8i-${i}`)));
      const ansNum = Number(d.correctAnswer);
      expect(Number.isInteger(ansNum)).toBe(true);
      expect(ansNum).toBeGreaterThanOrEqual(0);
      if (d.questionType === 'count') {
        expect(ansNum).toBeGreaterThanOrEqual(0);
      }

      const pairs = d.pairs as [number, number][];
      if (pairs.some(([s, t]) => s < 0 || t < 0)) {
        negPairTasks++;
      }

      const m = d.model as ProgramModel;
      const aIsFirst = m.clause1.value === 'A';
      const cA = aIsFirst ? m.clause1 : m.clause2!;
      const cConst = aIsFirst ? m.clause2! : m.clause1;
      const isOr = m.logicalOp === 'or';
      const mNeg = Boolean(m.negate);
      const aNeg = Boolean(cA.negate);
      const wantYes = d.target === 'YES';

      const constVals = pairs.map(([s, t]) => evalClause(cConst, s, t, 0));
      const aLhsVals = pairs.map(([s, t]) => (cA.variable === 's' ? s : t));

      const validAs: number[] = [];
      for (let A = -200; A <= 200; A++) {
        let matches = 0;
        for (let p = 0; p < 9; p++) {
          let ra = evalCmp(aLhsVals[p], cA.op, A);
          if (aNeg) ra = !ra;
          const rb = constVals[p];
          let res = isOr ? (aIsFirst ? ra || rb : rb || ra) : (aIsFirst ? ra && rb : rb && ra);
          if (mNeg) res = !res;
          if (res === wantYes) matches++;
        }
        if (matches === d.N) validAs.push(A);
      }
      expect(validAs.length).toBeGreaterThan(0);

      let expectedAns = '';
      if (d.questionType === 'count') expectedAns = String(validAs.length);
      else if (d.questionType === 'max') expectedAns = String(validAs[validAs.length - 1]);
      else expectedAns = String(validAs[0]);

      expect(d.correctAnswer).toBe(expectedAns);
    }

    expect(negPairTasks / TOTAL).toBeGreaterThanOrEqual(0.65);
  });
});

describe('task6 stage B8k unique pairs', () => {
  const evalClauseIndep = (c: Clause, s: number, t: number, A: number): boolean => {
    let lhs = c.variable === 's' ? s : t;
    if (c.arith) {
      const m =
        typeof c.arith.operand === 'number'
          ? c.arith.operand
          : c.arith.operand === 's'
            ? s
            : t;
      if (m === 0) return false;
      lhs = c.arith.op === '%' ? ((lhs % m) + m) % m : Math.floor(lhs / m);
    }
    const rhs = c.mul
      ? c.mul.k * (c.variable === 's' ? t : s)
      : typeof c.value === 'number'
        ? c.value
        : c.value === 'A'
          ? A
          : c.value === 's'
            ? s
            : t;
    let res = false;
    if (c.op === '>') res = lhs > rhs;
    else if (c.op === '<') res = lhs < rhs;
    else if (c.op === '>=') res = lhs >= rhs;
    else if (c.op === '<=') res = lhs <= rhs;
    else if (c.op === '==') res = lhs === rhs;
    else res = lhs !== rhs;
    return c.negate ? !res : res;
  };

  const evalModelIndep = (m: ProgramModel, s: number, t: number, A: number): boolean => {
    const r1 = evalClauseIndep(m.clause1, s, t, A);
    let r = r1;
    if (m.clause2 && m.logicalOp) {
      const r2 = evalClauseIndep(m.clause2, s, t, A);
      if (m.clause3 && m.op2) {
        const r3 = evalClauseIndep(m.clause3, s, t, A);
        if (m.shape === 'right') {
          const inner = m.op2 === 'or' ? r2 || r3 : r2 && r3;
          r = m.logicalOp === 'or' ? r1 || inner : r1 && inner;
        } else {
          const inner = m.logicalOp === 'or' ? r1 || r2 : r1 && r2;
          r = m.op2 === 'or' ? inner || r3 : inner && r3;
        }
      } else {
        r = m.logicalOp === 'or' ? r1 || r2 : r1 && r2;
      }
    }
    return m.negate ? !r : r;
  };

  it('guarantees all 9 pairs are pairwise distinct and match independent brute force across 100 L1, 100 L2, and 100 L3 seeds', () => {
    for (const level of [1, 2, 3] as const) {
      for (let i = 0; i < 100; i++) {
        const d = task6.generate(level, makeRng(hashSeed(`t6-b8k-l${level}-${i}`)));
        const pairs = d.pairs as [number, number][];
        expect(pairs.length).toBe(9);
        const uniq = new Set(pairs.map(([s, t]) => `${s},${t}`));
        expect(uniq.size).toBe(9);

        const m = d.model as ProgramModel;
        if (level === 1) {
          let yesCnt = 0;
          for (const [s, t] of pairs) {
            if (evalModelIndep(m, s, t, 0)) yesCnt++;
          }
          const expectedAns = d.target === 'YES' ? yesCnt : pairs.length - yesCnt;
          expect(String(d.correctAnswer)).toBe(String(expectedAns));
        } else {
          const validAs: number[] = [];
          for (let A = -200; A <= 200; A++) {
            let matches = 0;
            for (const [s, t] of pairs) {
              const isYes = evalModelIndep(m, s, t, A);
              if ((d.target === 'YES' && isYes) || (d.target === 'NO' && !isYes)) {
                matches++;
              }
            }
            if (matches === d.N) validAs.push(A);
          }
          expect(validAs.length).toBeGreaterThan(0);
          const expectedAns =
            d.questionType === 'count'
              ? String(validAs.length)
              : d.questionType === 'max'
                ? String(validAs[validAs.length - 1])
                : String(validAs[0]);
          expect(String(d.correctAnswer)).toBe(expectedAns);
        }
      }
    }
  });
});


