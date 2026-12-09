// @vitest-environment node
import { spawnSync } from 'node:child_process';
import { describe, it, expect } from 'vitest';
import { task16, Task16Data, pickTrialRunCase, L3_RADIX_BASES } from '../task16';
import { hashSeed, makeRng } from '../../utils/rng';

function hasPython3(): boolean {
  const res = spawnSync('python3', ['--version'], { encoding: 'utf8' });
  return res.status === 0;
}

function parseTestNumbers(kind: Task16Data['kind'], input: string, fixedK?: number): number[] {
  const lines = input.trim().split('\n').map((s) => Number(s.trim()));
  if (typeof fixedK === 'number') {
    return lines;
  }
  if (kind === 'for') {
    const n = lines[0];
    return lines.slice(1, 1 + n);
  }
  const zeroIdx = lines.indexOf(0);
  return zeroIdx === -1 ? lines : lines.slice(0, zeroIdx);
}

function parseConditionPredicateFromClause(clause: string): (x: number) => boolean {
  const c = clause.trim();
  if (c === 'чётны' || c === 'чётно' || c === 'чётным') return (x) => x % 2 === 0;
  if (c === 'нечётны' || c === 'нечётно' || c === 'нечётным') return (x) => x % 2 !== 0;
  if (c === 'являются двузначными' || c === 'является двузначным' || c === 'двузначным') return (x) => x >= 10 && x <= 99;
  if (c === 'являются трёхзначными' || c === 'является трёхзначным' || c === 'трёхзначным') return (x) => x >= 100 && x <= 999;

  let m = c.match(/^(не )?кратн(?:ы|о|ым) (\d+)$/);
  if (m) {
    const neg = Boolean(m[1]);
    const k = Number(m[2]);
    return (x) => (neg ? x % k !== 0 : x % k === 0);
  }

  m = c.match(/^(не )?оканчива(?:ются|ется|ющимся) на цифру (\d)$/);
  if (m) {
    const neg = Boolean(m[1]);
    const d = Number(m[2]);
    return (x) => (neg ? Math.abs(x) % 10 !== d : Math.abs(x) % 10 === d);
  }

  m = c.match(/^строго больш(?:е|им) (−?\d+)$/);
  if (m) {
    const val = Number(m[1].replace('−', '-'));
    return (x) => x > val;
  }

  m = c.match(/^строго меньш(?:е|им) (−?\d+)$/);
  if (m) {
    const val = Number(m[1].replace('−', '-'));
    return (x) => x < val;
  }

  m = c.match(/^не меньш(?:е|им) (−?\d+)$/);
  if (m) {
    const val = Number(m[1].replace('−', '-'));
    return (x) => x >= val;
  }

  m = c.match(/^не превыша(?:ют|ет|ющим) (−?\d+)$/);
  if (m) {
    const val = Number(m[1].replace('−', '-'));
    return (x) => x <= val;
  }

  throw new Error(`Unsupported condition clause in statement: "${clause}"`);
}

function parseNonRadixConditionsFromStatement(statement: string): [(x: number) => boolean, (x: number) => boolean, 'and' | 'or'] {
  const firstPara = statement.split('\n\n')[0];
  const cleanedFirstPara = firstPara.replace(
    /,\s+и\s+(?:сумму этих элементов|наибольшее из таких чисел|наименьшее из таких чисел)\.$/,
    '.'
  );
  const m = cleanedFirstPara.match(/(?:которые|которое)\s+(.+?)\s+(и|или)\s+(.+?)\.$/);
  if (!m) {
    throw new Error(`Could not extract two conditions from statement: "${firstPara}"`);
  }
  return [
    parseConditionPredicateFromClause(m[1]),
    parseConditionPredicateFromClause(m[3]),
    m[2] === 'или' ? 'or' : 'and',
  ];
}

function parseRadixPredicateFromStatement(statement: string): (x: number) => boolean {
  const firstPara = statement.split('\n\n')[0];
  const m = firstPara.match(/в (восьмеричной|шестнадцатеричной) системе счисления (двузначна|трёхзначна) и оканчивается на цифру ([0-9A-F])\./);
  if (!m) {
    throw new Error(`Could not parse radix statement: "${firstPara}"`);
  }
  const p = m[1] === 'восьмеричной' ? 8 : 16;
  const digits = m[2] === 'двузначна' ? 2 : 3;
  const d = parseInt(m[3], p);
  const minVal = Math.pow(p, digits - 1);
  const maxVal = Math.pow(p, digits) - 1;
  return (x) => x >= minVal && x <= maxVal && x % p === d;
}

function evaluateAggregation(
  agg: NonNullable<Task16Data['aggregation']>,
  matched: number[],
  fallbackEmpty = NaN
): number {
  if (agg === 'sum') return matched.reduce((a, b) => a + b, 0);
  if (agg === 'count') return matched.length;
  if (matched.length === 0) return fallbackEmpty;
  if (agg === 'max') return Math.max(...matched);
  return Math.min(...matched);
}

describe('Task 16 Level 2 generator & solver invariants', () => {
  const SEEDS_COUNT = 300;
  const generated: Task16Data[] = [];
  for (let i = 1; i <= SEEDS_COUNT; i++) {
    const rng = makeRng(hashSeed(`task16-l2-vitest-${i}`));
    generated.push(task16.generate(2, rng) as Task16Data);
  }

  it('produces valid structure, statement-expected consistency, and non-redundant conditions across 300 L2 seeds', () => {
    const seenFamilies = new Set<string>();
    const seenK = new Set<number>();
    const seenD = new Set<number>();
    let andNonRadixCount = 0;
    let negatedTasks = 0;
    let fallbackCount = 0;

    for (const d of generated) {
      expect(d.kind).toBeDefined();
      expect(['for', 'while', 'radix']).toContain(d.kind);
      expect(['sum', 'count', 'max', 'min']).toContain(d.aggregation);
      expect(d.tests).toHaveLength(5);
      expect(d.sampleInput).toBe(d.tests[0].input);
      expect(d.sampleOutput).toBe(d.tests[0].expected);
      if (d.meta?.inputMode !== 'fixed_k') {
        const sampleNums = parseTestNumbers(d.kind!, d.sampleInput);
        expect(sampleNums.length).toBeGreaterThanOrEqual(3);
        expect(sampleNums.length).toBeLessThanOrEqual(6);
      }
      expect(d.meta).toBeDefined();

      if (d.meta?.fallbackUsed) fallbackCount++;

      if (d.kind === 'radix') {
        const pred = parseRadixPredicateFromStatement(d.statement);
        for (const tc of d.tests) {
          const nums = parseTestNumbers(d.kind, tc.input);
          const matched = nums.filter(pred);
          if (d.aggregation === 'max' || d.aggregation === 'min') {
            expect(matched.length).toBeGreaterThan(0);
          }
          expect(String(evaluateAggregation(d.aggregation!, matched))).toBe(tc.expected);
        }
        continue;
      }

      const meta = d.meta!;
      const connective = meta.connective ?? 'and';
      expect(meta.families).toHaveLength(2);
      if (connective === 'and') {
        andNonRadixCount++;
        expect(meta.families[0]).not.toBe(meta.families[1]);
      } else {
        expect(meta.isIntegerMode).toBe(false);
        expect(meta.negatedFlags?.some(Boolean)).toBe(false);
        if (meta.orPairKind === 'div_div') {
          expect(meta.families).toEqual(['divisibility', 'divisibility']);
        } else if (meta.orPairKind === 'compare_range') {
          expect(meta.families).toEqual(['compare', 'compare']);
        } else {
          expect(meta.families[0]).not.toBe(meta.families[1]);
        }
      }

      for (const fam of meta.families) seenFamilies.add(fam);
      for (const kv of meta.kValues ?? []) seenK.add(kv);
      for (const dv of meta.dValues ?? []) seenD.add(dv);

      const negFlags = meta.negatedFlags ?? [];
      expect(negFlags.filter(Boolean).length).toBeLessThanOrEqual(1);
      if (negFlags.some(Boolean)) {
        negatedTasks++;
        negFlags.forEach((isNeg, idx) => {
          if (isNeg) {
            expect(['divisibility', 'ends_digit']).toContain(meta.families[idx]);
          }
        });
      }

      if (meta.isIntegerMode) {
        expect(d.statement).toContain('целых');
        for (const fam of meta.families) {
          expect(['parity', 'divisibility', 'compare']).toContain(fam);
        }
        // Integer-mode safety across Python/Pascal/C++
        expect(d.solutionCode.python).not.toContain('x % 2 == 1');
        expect(d.solutionCode.pascal).not.toContain('x mod 2 = 1');
        expect(d.solutionCode.cpp).not.toContain('x % 2 == 1');
        expect(d.solutionCode.python).not.toContain('% 10');
        expect(d.solutionCode.pascal).not.toContain('mod 10');
        expect(d.solutionCode.cpp).not.toContain('% 10');
      } else {
        expect(d.statement).toContain('натуральных');
      }

      const [pred1, pred2, stmtConnective] = parseNonRadixConditionsFromStatement(d.statement);
      expect(stmtConnective).toBe(connective);

      const combinedPred = connective === 'or'
        ? (x: number) => pred1(x) || pred2(x)
        : (x: number) => pred1(x) && pred2(x);
      const andPred = (x: number) => pred1(x) && pred2(x);

      const outputsCombined: number[] = [];
      const outputsOnly1: number[] = [];
      const outputsOnly2: number[] = [];
      const outputsAndOnly: number[] = [];

      const isTwoOut = meta.outputMode === 'two';
      const agg2 = meta.secondAggregation;
      const outputsCombined2: number[] = [];
      const outputsOnly1_2: number[] = [];
      const outputsOnly2_2: number[] = [];
      const outputsAndOnly2: number[] = [];

      for (const tc of d.tests) {
        const nums = parseTestNumbers(d.kind, tc.input, meta.fixedK);
        const matched = nums.filter(combinedPred);
        if (d.aggregation === 'max' || d.aggregation === 'min' || agg2 === 'max' || agg2 === 'min') {
          expect(matched.length).toBeGreaterThan(0);
        }
        const expectedNum = evaluateAggregation(d.aggregation!, matched);
        if (isTwoOut) {
          expect(meta.isIntegerMode).toBe(false);
          expect(agg2).toBeDefined();
          expect(agg2).not.toBe(d.aggregation);
          const expectedLines = tc.expected.split('\n');
          expect(expectedLines).toHaveLength(2);
          const expectedNum2 = evaluateAggregation(agg2!, matched);
          expect(`${expectedNum}\n${expectedNum2}`).toBe(tc.expected);

          outputsCombined2.push(expectedNum2);
          outputsOnly1_2.push(evaluateAggregation(agg2!, nums.filter(pred1)));
          outputsOnly2_2.push(evaluateAggregation(agg2!, nums.filter(pred2)));
          outputsAndOnly2.push(evaluateAggregation(agg2!, nums.filter(andPred)));
        } else {
          expect(String(expectedNum)).toBe(tc.expected);
        }

        outputsCombined.push(expectedNum);
        outputsOnly1.push(evaluateAggregation(d.aggregation!, nums.filter(pred1)));
        outputsOnly2.push(evaluateAggregation(d.aggregation!, nums.filter(pred2)));
        outputsAndOnly.push(evaluateAggregation(d.aggregation!, nums.filter(andPred)));
      }

      const cond1Redundant = outputsOnly1.every((v, idx) => v === outputsCombined[idx]);
      const cond2Redundant = outputsOnly2.every((v, idx) => v === outputsCombined[idx]);
      expect(cond1Redundant).toBe(false);
      expect(cond2Redundant).toBe(false);
      if (connective === 'or') {
        const andRedundant = outputsAndOnly.every((v, idx) => v === outputsCombined[idx]);
        expect(andRedundant).toBe(false);
      }
      if (isTwoOut) {
        expect(outputsOnly1_2.every((v, idx) => v === outputsCombined2[idx])).toBe(false);
        expect(outputsOnly2_2.every((v, idx) => v === outputsCombined2[idx])).toBe(false);
        if (connective === 'or') {
          expect(outputsAndOnly2.every((v, idx) => v === outputsCombined2[idx])).toBe(false);
        }
      }
    }

    expect(fallbackCount).toBe(0);
    expect([...seenFamilies].sort()).toEqual(['compare', 'digit_count', 'divisibility', 'ends_digit', 'parity']);
    expect([...seenK].sort((a, b) => a - b)).toEqual([3, 4, 5, 6, 7, 8, 9]);
    expect([...seenD].sort((a, b) => a - b)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(negatedTasks / andNonRadixCount).toBeGreaterThan(0.1);
    expect(negatedTasks / andNonRadixCount).toBeLessThan(0.35);
  });

  const pyAvailable = hasPython3();
  it.skipIf(!pyAvailable)('executes generated Python 3 solutions against all 5 tests on 30 diverse L2 examples', () => {
    const selected: Task16Data[] = [];
    const pickWhere = (pred: (d: Task16Data) => boolean, maxToAdd = 3) => {
      let added = 0;
      for (const d of generated) {
        if (selected.length >= 30 || added >= maxToAdd) break;
        if (selected.includes(d)) continue;
        if (pred(d)) {
          selected.push(d);
          added++;
        }
      }
    };

    pickWhere((d) => d.meta?.inputMode === 'fixed_k', 2);
    pickWhere((d) => d.meta?.outputMode === 'two', 3);
    pickWhere((d) => d.meta?.connective === 'or' && d.meta?.orPairKind === 'div_div', 2);
    pickWhere((d) => d.meta?.connective === 'or' && d.meta?.orPairKind === 'compare_range', 2);
    pickWhere((d) => d.meta?.connective === 'or', 2);
    pickWhere((d) => Boolean(d.meta?.negatedFlags?.some(Boolean)) && Boolean(d.meta?.families?.includes('divisibility')), 3);
    pickWhere((d) => Boolean(d.meta?.negatedFlags?.some(Boolean)) && Boolean(d.meta?.families?.includes('ends_digit')), 3);
    pickWhere((d) => Boolean(d.meta?.isIntegerMode) && d.aggregation === 'max', 3);
    pickWhere((d) => Boolean(d.meta?.isIntegerMode) && d.aggregation === 'min', 3);
    pickWhere((d) => Boolean(d.meta?.isIntegerMode) && (d.aggregation === 'sum' || d.aggregation === 'count'), 3);
    pickWhere((d) => d.kind === 'radix', 2);
    pickWhere((d) => Boolean(d.meta?.families?.includes('digit_count')), 3);
    pickWhere((d) => Boolean(d.meta?.families?.includes('ends_digit')) && !d.meta?.negatedFlags?.some(Boolean), 1);
    for (const d of generated) {
      if (selected.length >= 30) break;
      if (!selected.includes(d)) selected.push(d);
    }

    expect(selected).toHaveLength(30);

    const pyRunnerHarness = [
      'import contextlib, io, json, sys',
      'compiled = compile(sys.argv[1], "<task16>", "exec")',
      'cases = json.loads(sys.argv[2])',
      'outputs = []',
      'orig_stdin = sys.stdin',
      'try:',
      '    for inp in cases:',
      '        sys.stdin = io.StringIO(inp + "\\n")',
      '        buf = io.StringIO()',
      '        with contextlib.redirect_stdout(buf):',
      '            exec(compiled, {})',
      '        outputs.append(buf.getvalue().strip())',
      'finally:',
      '    sys.stdin = orig_stdin',
      'print(json.dumps(outputs))',
    ].join('\n');

    for (const task of selected) {
      const inputsJson = JSON.stringify(task.tests.map((tc) => tc.input));
      const res = spawnSync('python3', ['-c', pyRunnerHarness, task.solutionCode.python, inputsJson], {
        encoding: 'utf8',
        timeout: 30000,
      });
      expect(res.error).toBeUndefined();
      expect(res.status).toBe(0);
      const outputs = JSON.parse(res.stdout) as string[];
      expect(outputs).toHaveLength(task.tests.length);
      task.tests.forEach((tc, idx) => {
        expect(outputs[idx]).toBe(tc.expected);
      });
    }
  }, 180000);

  it('keeps L2 OR share within expected bounds and forbids OR in integer mode across 200 L2 seeds', () => {
    const L2_COUNT = 200;
    let orCount = 0;

    for (let i = 1; i <= L2_COUNT; i++) {
      const rng = makeRng(hashSeed(`task16-l2-or-share-${i}`));
      const d = task16.generate(2, rng) as Task16Data;
      if (d.meta?.isIntegerMode) {
        expect(d.meta.connective).not.toBe('or');
      }
      if (d.meta?.connective === 'or') {
        expect(d.kind).not.toBe('radix');
        expect(d.meta.isIntegerMode).toBe(false);
        orCount++;
      }
    }

    const orShare = orCount / L2_COUNT;
    expect(orShare).toBeGreaterThanOrEqual(0.12);
    expect(orShare).toBeLessThanOrEqual(0.3);
  });

  it('catches missing-parentheses mutant on every L2 OR max/min task across 300 L2 seeds', () => {
    let orMaxMinCount = 0;

    for (const d of generated) {
      if (d.meta?.connective !== 'or') continue;
      if (d.meta?.outputMode === 'two') continue;
      if (d.aggregation !== 'max' && d.aggregation !== 'min') continue;
      orMaxMinCount++;

      const [pred1, pred2, stmtConn] = parseNonRadixConditionsFromStatement(d.statement);
      expect(stmtConn).toBe('or');

      const limMatch = d.statement.match(/не превышающих (\d+)/);
      const limit = limMatch ? Number(limMatch[1]) : 30000;
      const isMax = d.aggregation === 'max';

      const catchesMutant = d.tests.some((tc) => {
        const nums = parseTestNumbers(d.kind, tc.input, d.meta?.fixedK);
        let res = isMax ? 0 : limit + 1;
        for (const x of nums) {
          if (pred1(x) || (pred2(x) && (isMax ? x > res : x < res))) {
            res = x;
          }
        }
        return String(res) !== tc.expected;
      });

      expect(catchesMutant).toBe(true);
    }

    expect(orMaxMinCount).toBeGreaterThan(0);
  });

  it('keeps L2 two-output share within bounds and enforces two-line format across 300 L2 seeds', () => {
    let twoCount = 0;

    for (const d of generated) {
      if (d.meta?.isIntegerMode || d.kind === 'radix') {
        expect(d.meta?.outputMode).not.toBe('two');
      }
      if (d.meta?.outputMode === 'two') {
        twoCount++;
        expect(d.kind).not.toBe('radix');
        expect(d.meta.isIntegerMode).toBe(false);
        expect(d.meta.secondAggregation).toBeDefined();
        expect(d.meta.secondAggregation).not.toBe(d.aggregation);
        for (const tc of d.tests) {
          const newlines = tc.expected.match(/\n/g) ?? [];
          expect(newlines).toHaveLength(1);
        }
      }
    }

    const share = twoCount / SEEDS_COUNT;
    expect(share).toBeGreaterThanOrEqual(0.02);
    expect(share).toBeLessThanOrEqual(0.1);
  });

  it('produces valid fixed-K L2 tasks with strictly K numbers per test across 300 L2 seeds', () => {
    let naturalNonRadixCount = 0;
    let fixedKCount = 0;

    for (const d of generated) {
      if (d.kind === 'radix' || d.meta?.isIntegerMode) {
        expect(d.meta?.inputMode).not.toBe('fixed_k');
        continue;
      }
      naturalNonRadixCount++;
      if (d.meta?.inputMode !== 'fixed_k') continue;

      fixedKCount++;
      const k = d.meta.fixedK!;
      expect(k).toBeGreaterThanOrEqual(5);
      expect(d.kind).toBe('for');
      expect(d.statement).toContain(`на вход ${k} натуральных чисел`);
      expect(d.statement).not.toContain('число N');
      expect(d.statement).not.toContain('заканчивается числом 0');
      expect(d.solutionCode.python).toContain(`for _ in range(${k}):`);
      expect(d.solutionCode.python).not.toContain('n = int(input())');
      expect(d.solutionCode.pascal).toContain(`for i := 1 to ${k} do`);
      expect(d.solutionCode.pascal).not.toContain('readln(n)');
      expect(d.solutionCode.cpp).toContain(`i < ${k};`);
      expect(d.solutionCode.cpp).not.toContain('cin >> n;');

      expect(d.sampleInput.trim().split('\n')).toHaveLength(k);
      for (const tc of d.tests) {
        const lines = tc.input.trim().split('\n');
        expect(lines).toHaveLength(k);
        expect(lines.every((l) => Number(l) > 0)).toBe(true);
      }
    }

    expect(fixedKCount).toBeGreaterThan(0);
    const share = fixedKCount / naturalNonRadixCount;
    expect(share).toBeGreaterThanOrEqual(0.04);
    expect(share).toBeLessThanOrEqual(0.2);
  });

  it('uses singular instrumental agreement after "является" in L2 statements', () => {
    const s154 = task16.generate(2, makeRng(hashSeed('st3-154'))) as Task16Data;
    expect(s154.statement).toContain('которое является трёхзначным или нечётным');

    const badPattern = /является (?:двузначным|трёхзначным) (?:и|или) (?:чётно|нечётно|кратно \d+|не кратно \d+|оканчивается |не оканчивается |строго больше |строго меньше |не меньше |не превышает )/;
    for (const d of generated) {
      expect(d.statement).not.toMatch(badPattern);
    }
  });

  it('catches every non-equivalent boundary compare mutation in place (a) across 300 L2 seeds', () => {
    type CompOp = '>' | '>=' | '<' | '<=';
    const flipOp = (op: CompOp): CompOp =>
      op === '>' ? '>=' : op === '>=' ? '>' : op === '<' ? '<=' : '<';
    const evalOp = (x: number, op: CompOp, t: number): boolean =>
      op === '>' ? x > t : op === '>=' ? x >= t : op === '<' ? x < t : x <= t;
    const pyMod = (a: number, b: number) => ((a % b) + b) % b;

    interface AtomRef { id: string; op: CompOp; mutatedOp: CompOp; threshold: number; }

    const parseExpr = (
      raw: string,
      atoms: AtomRef[],
      prefix: string
    ): ((x: number, ov?: { id: string; op: CompOp }) => boolean) => {
      let s = raw.trim();
      if (s.startsWith('(') && s.endsWith(')')) {
        let depth = 0;
        let wrapsAll = true;
        for (let i = 0; i < s.length; i++) {
          if (s[i] === '(') depth++;
          else if (s[i] === ')') depth--;
          if (depth === 0 && i < s.length - 1) { wrapsAll = false; break; }
        }
        if (wrapsAll) s = s.slice(1, -1).trim();
      }
      const splitTop = (sep: ' or ' | ' and '): string[] => {
        const res: string[] = [];
        let depth = 0;
        let start = 0;
        for (let i = 0; i < s.length; i++) {
          if (s[i] === '(') depth++;
          else if (s[i] === ')') depth--;
          else if (depth === 0 && s.slice(i, i + sep.length) === sep) {
            res.push(s.slice(start, i));
            i += sep.length - 1;
            start = i + 1;
          }
        }
        res.push(s.slice(start));
        return res;
      };
      const orParts = splitTop(' or ');
      if (orParts.length > 1) {
        const fns = orParts.map((p, i) => parseExpr(p, atoms, `${prefix}.or${i}`));
        return (x, ov) => fns.some((f) => f(x, ov));
      }
      const andParts = splitTop(' and ');
      if (andParts.length > 1) {
        const fns = andParts.map((p, i) => parseExpr(p, atoms, `${prefix}.and${i}`));
        return (x, ov) => fns.every((f) => f(x, ov));
      }

      let m = s.match(/^(\d+) <= x <= (\d+)$/);
      if (m) {
        const lo = Number(m[1]);
        const hi = Number(m[2]);
        return (x) => x >= lo && x <= hi;
      }
      m = s.match(/^x (>|<|>=|<=) (-?\d+)$/);
      if (m) {
        const op = m[1] as CompOp;
        const threshold = Number(m[2]);
        const ref: AtomRef = { id: prefix, op, mutatedOp: flipOp(op), threshold };
        atoms.push(ref);
        return (x, ov) => evalOp(x, ov && ov.id === prefix ? ov.op : op, threshold);
      }
      m = s.match(/^x % (\d+) (==|!=) (\d+)$/);
      if (m) {
        const k = Number(m[1]);
        const eq = m[2] === '==';
        const dVal = Number(m[3]);
        return (x) => (eq ? pyMod(x, k) === dVal : pyMod(x, k) !== dVal);
      }
      throw new Error(`Unsupported L2 atom: "${s}"`);
    };

    let nonEquivChecked = 0;

    for (const d of generated) {
      if (d.kind === 'radix') continue;
      const m = d.meta!;
      const isInt = Boolean(m.isIntegerMode);
      const limMatch = d.statement.match(/не превышающ(?:их|ие) (\d+)/);
      const limit = limMatch ? Number(limMatch[1]) : 30000;
      const minAllowed = isInt ? -limit : 1;
      const hasZeroTerm = d.kind === 'while';
      const fixedK = m.fixedK;

      const testNums = d.tests.map((tc) => parseTestNumbers(d.kind, tc.input, fixedK));
      for (const nums of testNums) {
        if (typeof fixedK === 'number') {
          expect(nums).toHaveLength(fixedK);
          expect(nums.every((x) => x > 0)).toBe(true);
        }
        for (const x of nums) {
          expect(x).toBeGreaterThanOrEqual(minAllowed);
          expect(x).toBeLessThanOrEqual(limit);
          if (hasZeroTerm) expect(x).not.toBe(0);
        }
      }

      const pyLines = d.solutionCode.python.split('\n');
      const ifLine = pyLines.find((l) => /^    if .+:$/.test(l))!;
      let condExpr = ifLine.trim().slice(3, -1);
      const isTwo = m.outputMode === 'two';
      const agg1 = d.aggregation! as 'sum' | 'count' | 'max' | 'min';
      const agg2 = m.secondAggregation;
      if (!isTwo && (agg1 === 'max' || agg1 === 'min')) {
        condExpr = condExpr.replace(/ and x [><] m[xn]$/, '');
      }

      const atoms: AtomRef[] = [];
      const condFn = parseExpr(condExpr, atoms, 'a');
      const runAgg = (nums: number[], agg: 'sum' | 'count' | 'max' | 'min', ov?: { id: string; op: CompOp }) => {
        const sub = nums.filter((x) => condFn(x, ov));
        if (agg === 'max') return sub.length === 0 ? (isInt ? -limit - 1 : 0) : Math.max(...sub);
        if (agg === 'min') return sub.length === 0 ? limit + 1 : Math.min(...sub);
        return evaluateAggregation(agg, sub);
      };
      const evalOut = (ov?: { id: string; op: CompOp }) =>
        testNums.map((nums) =>
          isTwo ? `${runAgg(nums, agg1, ov)}\n${runAgg(nums, agg2!, ov)}` : String(runAgg(nums, agg1, ov))
        );

      const expected = d.tests.map((tc) => tc.expected);
      expect(evalOut()).toEqual(expected);

      for (const atom of atoms) {
        const T = atom.threshold;
        if (T < minAllowed || T > limit || (hasZeroTerm && T === 0)) continue;
        if (condFn(T) === condFn(T, { id: atom.id, op: atom.mutatedOp })) continue;

        nonEquivChecked++;
        const mutOut = evalOut({ id: atom.id, op: atom.mutatedOp });
        expect(mutOut).not.toEqual(expected);
      }
    }

    expect(nonEquivChecked).toBeGreaterThan(0);
  }, 5000);
});

describe('Task 16 Level 3 compound condition structural invariants', () => {
  const L3_COUNT = 300;
  const generatedL3: Task16Data[] = [];
  for (let i = 1; i <= L3_COUNT; i++) {
    const rng = makeRng(hashSeed(`task16-l3-vitest-${i}`));
    generatedL3.push(task16.generate(3, rng) as Task16Data);
  }

  it('generates and/or compound L3 tasks with OR parentheses and abs() for integer ends_digit across 300 seeds', () => {
    let andCount = 0;
    let orCount = 0;
    let singleCount = 0;
    let compoundIntEndsDigitCount = 0;

    for (const d of generatedL3) {
      const conn = d.meta?.connective;

      if (conn === 'and') {
        andCount++;
      } else if (conn === 'or') {
        orCount++;
        expect(d.solutionCode.python).toMatch(/if \([^\n]*\bor\b[^\n]*\)(?::| and )/);
        expect(d.solutionCode.pascal).toContain(') or (');
        expect(d.solutionCode.cpp).toContain(') || (');
      } else {
        singleCount++;
      }

      if ((conn === 'and' || conn === 'or') && d.meta?.condFamilies?.includes('ends_digit') && d.meta?.isIntegerMode) {
        compoundIntEndsDigitCount++;
        expect(d.solutionCode.python).toContain('abs(x)');
        expect(d.solutionCode.pascal).toContain('abs(x)');
        expect(d.solutionCode.cpp).toContain('abs(x)');
        expect(d.solutionCode.cpp).toContain('#include <cstdlib>');
      }
    }

    expect(andCount).toBeGreaterThan(0);
    expect(orCount).toBeGreaterThan(0);
    expect(compoundIntEndsDigitCount).toBeGreaterThan(0);
    expect(singleCount / L3_COUNT).toBeLessThanOrEqual(0.25);
    expect((andCount + orCount) / L3_COUNT).toBeGreaterThanOrEqual(0.70);
  });

  it('enforces flag+while step numbering, natural no-abs, flag hints without x>mx/x<mn, and ends_digit sign note across 300 L3 seeds', () => {
    const signNote = '(знак числа при определении последней цифры не учитывается)';
    let flagWhileChecked = 0;
    let naturalCompChecked = 0;
    let flagChecked = 0;
    let signNoteChecked = 0;

    for (const d of generatedL3) {
      const m = d.meta!;
      const conn = m.connective ?? 'single';
      const isCompound = conn === 'and' || conn === 'or';
      const isInt = Boolean(m.isIntegerMode);
      const hasEndsDigit = Boolean(m.condFamilies?.includes('ends_digit'));

      if (m.outputShape === 'flag' && d.kind === 'while') {
        flagWhileChecked++;
        const algoBlock = d.explanation.split('\n\n')[0];
        const stepNums = algoBlock
          .split('\n')
          .map((line) => line.match(/^(\d+)\.\s/)?.[1])
          .filter((n): n is string => Boolean(n))
          .map(Number);
        expect(stepNums).toEqual(stepNums.map((_, idx) => idx + 1));
        expect(stepNums.length).toBeGreaterThanOrEqual(5);
      }

      if (!isInt && isCompound) {
        naturalCompChecked++;
        expect(d.solutionCode.python).not.toContain('abs(');
        expect(d.solutionCode.pascal).not.toContain('abs(');
        expect(d.solutionCode.cpp).not.toContain('abs(');
        expect(d.solutionCode.cpp).not.toContain('#include <cstdlib>');
      }

      if (m.outputShape === 'flag') {
        flagChecked++;
        expect(d.hint).not.toMatch(/x\s*[><]\s*m[xn]/);
        expect(d.solutionCode.cpp).not.toMatch(/if \(\(\([^)\n]+\) \|\| \([^)\n]+\)\)\)/);
      }

      if (isInt && hasEndsDigit) {
        signNoteChecked++;
        expect(d.statement).toContain(signNote);
        expect(d.solutionCode.python).toContain('abs(x) % 10');
        expect(d.solutionCode.pascal).toContain('abs(x) mod 10');
        expect(d.solutionCode.cpp).toContain('abs(x) % 10');
        expect(d.solutionCode.cpp).toContain('#include <cstdlib>');
      } else {
        expect(d.statement).not.toContain('знак числа');
      }
    }

    expect(flagWhileChecked).toBeGreaterThan(0);
    expect(naturalCompChecked).toBeGreaterThan(0);
    expect(flagChecked).toBeGreaterThan(0);
    expect(signNoteChecked).toBeGreaterThan(0);
  });

  it('distinguishes only-c1 and only-c2 on line 2 (YES/NO) for compound L3 flag scheme A across 300 seeds', () => {
    const pyMod = (a: number, b: number) => ((a % b) + b) % b;
    const parsePyAtom = (expr: string): ((x: number) => boolean) => {
      const s = expr.trim();
      let m = s.match(/^x % (\d+) (==|!=) 0$/);
      if (m) {
        const k = Number(m[1]);
        const eq = m[2] === '==';
        return (x) => (eq ? pyMod(x, k) === 0 : pyMod(x, k) !== 0);
      }
      m = s.match(/^abs\(x\) % 10 (==|!=) (\d)$/);
      if (m) {
        const d = Number(m[2]);
        const eq = m[1] === '==';
        return (x) => (eq ? pyMod(Math.abs(x), 10) === d : pyMod(Math.abs(x), 10) !== d);
      }
      m = s.match(/^x % 10 (==|!=) (\d)$/);
      if (m) {
        const d = Number(m[2]);
        const eq = m[1] === '==';
        return (x) => (eq ? pyMod(x, 10) === d : pyMod(x, 10) !== d);
      }
      m = s.match(/^x (>|<|>=|<=) (-?\d+)$/);
      if (!m) throw new Error(`Unsupported Python atom: "${s}"`);
      const [, op, vStr] = m;
      const v = Number(vStr);
      if (op === '>') return (x) => x > v;
      if (op === '<') return (x) => x < v;
      if (op === '>=') return (x) => x >= v;
      return (x) => x <= v;
    };

    let flagACount = 0;
    for (const d of generatedL3) {
      const conn = d.meta?.connective;
      if ((conn !== 'and' && conn !== 'or') || d.meta?.outputShape !== 'flag') continue;

      const pyLines = d.solutionCode.python.split('\n');
      const cntIdx = pyLines.findIndex((l) => l.trim() === 'cnt_flag += 1');
      const flagExpr = pyLines[cntIdx - 1].trim().slice(3, -1);
      if (!flagExpr.includes(' or ') && !flagExpr.includes(' and ')) continue;

      flagACount++;
      const tm = pyLines.find((l) => /^if cnt_flag (>=|<=) (\d+):$/.test(l.trim()))!.trim().match(/^if cnt_flag (>=|<=) (\d+):$/)!;
      const isGte = tm[1] === '>=';
      const threshold = Number(tm[2]);

      const cleaned = conn === 'or' && flagExpr.startsWith('(') && flagExpr.endsWith(')') ? flagExpr.slice(1, -1) : flagExpr;
      const parts = cleaned.split(conn === 'or' ? ' or ' : ' and ');
      const c1 = parsePyAtom(parts[0]);
      const c2 = parsePyAtom(parts[1]);
      const full = conn === 'or' ? (x: number) => c1(x) || c2(x) : (x: number) => c1(x) && c2(x);

      const testNums = d.tests.map((tc) => parseTestNumbers(d.kind, tc.input));
      const evalFlags = (pred: (x: number) => boolean) =>
        testNums.map((nums) => {
          const cnt = nums.filter(pred).length;
          return isGte ? cnt >= threshold : cnt <= threshold;
        });

      const fullFlags = evalFlags(full);
      const v1Flags = evalFlags(c1);
      const v2Flags = evalFlags(c2);
      expect(v1Flags.some((v, idx) => v !== fullFlags[idx])).toBe(true);
      expect(v2Flags.some((v, idx) => v !== fullFlags[idx])).toBe(true);
    }

    expect(flagACount).toBeGreaterThan(0);
  });

  it('keeps short samples (<= 6 numbers outside L2 fixed_k) and gates L3 "Альтернативный способ" on >= 1 across L1-L3', () => {
    const extractSampleNums = (d: Task16Data): number[] => {
      const lines = d.sampleInput.trim().split('\n').map(Number);
      if (d.meta?.inputMode === 'fixed_k') return lines;
      if (d.kind === 'for' || !d.kind) {
        expect(lines).toHaveLength(lines[0] + 1);
        return lines.slice(1);
      }
      expect(lines[lines.length - 1]).toBe(0);
      const body = lines.slice(0, -1);
      expect(body).not.toContain(0);
      return body;
    };

    for (let i = 1; i <= 300; i++) {
      const d1 = task16.generate(1, makeRng(hashSeed(`stage3b-l1-${i}`))) as Task16Data;
      const n1 = extractSampleNums(d1);
      expect(n1.length).toBeGreaterThanOrEqual(3);
      expect(n1.length).toBeLessThanOrEqual(6);
    }

    for (let i = 1; i <= 30; i++) {
      const d2 = task16.generate(2, makeRng(hashSeed(`st3-${i}`))) as Task16Data;
      const n2 = extractSampleNums(d2);
      if (d2.meta?.inputMode !== 'fixed_k') {
        expect(n2.length).toBeGreaterThanOrEqual(3);
        expect(n2.length).toBeLessThanOrEqual(6);
      }
    }

    for (const d3 of generatedL3) {
      const n3 = extractSampleNums(d3);
      expect(n3.length).toBeGreaterThanOrEqual(3);
      expect(n3.length).toBeLessThanOrEqual(6);
      expect(d3.explanation).not.toContain('\n\n\n');
      expect(d3.explanation.endsWith('\n')).toBe(false);

      if (d3.meta?.outputShape === 'index') {
        const opt = Number(d3.sampleOutput.trim().split('\n')[0]);
        expect(n3.filter((x) => x === opt)).toHaveLength(1);
      }
      if (d3.meta?.outputShape === 'single') {
        expect(d3.sampleOutput.trim()).not.toBe('NO');
      }

      const hasAlt = d3.explanation.includes('Альтернативный способ');
      if (d3.meta?.outputShape === 'flag') {
        const isGte1 = /if cnt_flag >= 1:/.test(d3.solutionCode.python);
        expect(hasAlt).toBe(isGte1);
      } else {
        expect(hasAlt).toBe(false);
      }
    }
  }, 30000);
  it('uses sampleInput/sampleOutput for trial run across 300 seeds per level and falls back to tests[0] when empty', () => {
    for (let i = 1; i <= 300; i++) {
      const d1 = task16.generate(1, makeRng(hashSeed(`stage3b-l1-${i}`))) as Task16Data;
      const tc1 = pickTrialRunCase(d1);
      expect(tc1).toEqual({ input: d1.sampleInput, expected: d1.sampleOutput });
      expect(tc1).toEqual({ input: d1.tests[0].input, expected: d1.tests[0].expected });
    }

    let l2MatchTests0 = 0;
    for (let i = 1; i <= 300; i++) {
      const d2 = task16.generate(2, makeRng(hashSeed(`st3-${i}`))) as Task16Data;
      const tc2 = pickTrialRunCase(d2);
      expect(tc2).toEqual({ input: d2.sampleInput, expected: d2.sampleOutput });
      if (tc2.input === d2.tests[0].input && tc2.expected === d2.tests[0].expected) {
        l2MatchTests0++;
      }
    }
    expect(l2MatchTests0).toBe(300);

    let l3DiffTests0 = 0;
    for (let i = 0; i < 300; i++) {
      const d3 = task16.generate(3, makeRng(hashSeed(`st4-3-${i}`))) as Task16Data;
      const tc3 = pickTrialRunCase(d3);
      expect(tc3).toEqual({ input: d3.sampleInput, expected: d3.sampleOutput });
      if (tc3.input !== d3.tests[0].input) {
        l3DiffTests0++;
      }
    }
    expect(l3DiffTests0).toBeGreaterThan(0);

    const sampleD3 = task16.generate(3, makeRng(hashSeed('st4-3-1'))) as Task16Data;
    expect(
      pickTrialRunCase({ ...sampleD3, sampleInput: '', sampleOutput: sampleD3.sampleOutput })
    ).toEqual({ input: sampleD3.tests[0].input, expected: sampleD3.tests[0].expected });
    expect(
      pickTrialRunCase({ ...sampleD3, sampleInput: sampleD3.sampleInput, sampleOutput: '   ' })
    ).toEqual({ input: sampleD3.tests[0].input, expected: sampleD3.tests[0].expected });
  }, 30000);

  it('catches non-equivalent L3 boundary compare mutations in places (a)/(b) across 300 seeds on a pure TS model', () => {
    type CompOp = '>' | '>=' | '<' | '<=';
    interface AtomRef {
      id: string;
      op: CompOp;
      mutatedOp: CompOp;
      threshold: number;
      place: 'a' | 'b';
    }
    const flipOp = (op: CompOp): CompOp =>
      op === '>' ? '>=' : op === '>=' ? '>' : op === '<' ? '<=' : '<';
    const evalOp = (x: number, op: CompOp, t: number): boolean =>
      op === '>' ? x > t : op === '>=' ? x >= t : op === '<' ? x < t : x <= t;
    const pyMod = (a: number, b: number) => ((a % b) + b) % b;

    const extractPre = (pyCode: string) => {
      const pre: Record<string, { p?: number; d?: number; base?: number }> = {};
      for (const suffix of ['', '_a', '_b'] as const) {
        const hasMatch = pyCode.match(new RegExp(`has_d${suffix}\\s*=\\s*False[\\s\\S]*?if\\s+temp_x${suffix}\\s*%\\s*(\\d+)\\s*==\\s*(\\d+):`));
        if (hasMatch) {
          const key = suffix === '_a' ? 'has_d_a' : suffix === '_b' ? 'has_d_b' : 'has_d';
          pre[key] = { p: Number(hasMatch[1]), d: Number(hasMatch[2]) };
        }
        const sumMatch = pyCode.match(new RegExp(`sum_d${suffix}\\s*=\\s*0[\\s\\S]*?sum_d${suffix}\\s*\\+=\\s*temp_x${suffix}\\s*%\\s*(\\d+)`));
        if (sumMatch) {
          const key = suffix === '_a' ? 'sum_d_a' : suffix === '_b' ? 'sum_d_b' : 'sum_d';
          pre[key] = { base: Number(sumMatch[1]) };
        }
      }
      return pre;
    };

    const parsePy = (
      expr: string,
      place: 'a' | 'b',
      pre: ReturnType<typeof extractPre>,
      atoms: AtomRef[],
      idPrefix: string
    ): ((x: number, ov?: { id: string; op: CompOp }) => boolean) => {
      let s = expr.trim();
      if (s.startsWith('(') && s.endsWith(')')) {
        let depth = 0;
        let wraps = true;
        for (let i = 0; i < s.length; i++) {
          if (s[i] === '(') depth++;
          else if (s[i] === ')') depth--;
          if (depth === 0 && i < s.length - 1) { wraps = false; break; }
        }
        if (wraps) s = s.slice(1, -1).trim();
      }
      const splitTop = (str: string, sep: ' or ' | ' and '): string[] => {
        const res: string[] = [];
        let depth = 0;
        let start = 0;
        for (let i = 0; i < str.length; i++) {
          if (str[i] === '(') depth++;
          else if (str[i] === ')') depth--;
          else if (depth === 0 && str.slice(i, i + sep.length) === sep) {
            res.push(str.slice(start, i));
            i += sep.length - 1;
            start = i + 1;
          }
        }
        res.push(str.slice(start));
        return res;
      };
      const orParts = splitTop(s, ' or ');
      if (orParts.length > 1) {
        const fns = orParts.map((p, i) => parsePy(p, place, pre, atoms, `${idPrefix}.or${i}`));
        return (x, ov) => fns.some((f) => f(x, ov));
      }
      const andParts = splitTop(s, ' and ');
      if (andParts.length > 1) {
        const fns = andParts.map((p, i) => parsePy(p, place, pre, atoms, `${idPrefix}.and${i}`));
        return (x, ov) => fns.every((f) => f(x, ov));
      }
      let m = s.match(/^(\d+) <= x <= (\d+)$/);
      if (m) {
        const lo = Number(m[1]), hi = Number(m[2]);
        return (x) => x >= lo && x <= hi;
      }
      m = s.match(/^x (>|<|>=|<=) (-?\d+)$/);
      if (m) {
        const op = m[1] as CompOp;
        const threshold = Number(m[2]);
        atoms.push({ id: idPrefix, op, mutatedOp: flipOp(op), threshold, place });
        return (x, ov) => evalOp(x, ov && ov.id === idPrefix ? ov.op : op, threshold);
      }
      m = s.match(/^x % (\d+) (==|!=) 0$/);
      if (m) {
        const k = Number(m[1]), eq = m[2] === '==';
        return (x) => (eq ? pyMod(x, k) === 0 : pyMod(x, k) !== 0);
      }
      m = s.match(/^x % (\d+) (==|!=) (\d+)$/);
      if (m) {
        const p = Number(m[1]), eq = m[2] === '==', d = Number(m[3]);
        return (x) => (eq ? pyMod(x, p) === d : pyMod(x, p) !== d);
      }
      m = s.match(/^abs\(x\) % 10 (==|!=) (\d)$/);
      if (m) {
        const eq = m[1] === '==', d = Number(m[2]);
        return (x) => (eq ? pyMod(Math.abs(x), 10) === d : pyMod(Math.abs(x), 10) !== d);
      }
      m = s.match(/^sum_d(_a|_b)? % (\d+) == 0$/);
      if (m) {
        const key = m[1] === '_a' ? 'sum_d_a' : m[1] === '_b' ? 'sum_d_b' : 'sum_d';
        const k = Number(m[2]), base = pre[key]?.base ?? 10;
        return (x) => {
          let t = Math.abs(x), sum = 0;
          while (t > 0) { sum += t % base; t = Math.floor(t / base); }
          return sum % k === 0;
        };
      }
      m = s.match(/^has_d(_a|_b)?$/);
      if (m) {
        const key = m[1] === '_a' ? 'has_d_a' : m[1] === '_b' ? 'has_d_b' : 'has_d';
        const p = pre[key]?.p ?? 10, d = pre[key]?.d ?? 0;
        return (x) => {
          let t = Math.abs(x);
          while (t > 0) { if (t % p === d) return true; t = Math.floor(t / p); }
          return false;
        };
      }
      if (/^is_sq(_a|_b)?$/.test(s)) {
        return (x) => {
          if (x < 1) return false;
          const r = Math.round(Math.sqrt(x));
          return r * r === x;
        };
      }
      if (/^is_pal(_a|_b)?$/.test(s)) {
        return (x) => {
          if (x < 0) return false;
          let t = x, rev = 0;
          while (t > 0) { rev = rev * 10 + (t % 10); t = Math.floor(t / 10); }
          return rev === x;
        };
      }
      m = s.match(/^first_d(_a|_b)? == (\d)$/);
      if (m) {
        const d = Number(m[2]);
        return (x) => { let t = x; while (t >= 10) t = Math.floor(t / 10); return t === d; };
      }
      throw new Error(`Unsupported L3 atom: "${s}"`);
    };

    let nonEquivChecked = 0;

    for (const d of generatedL3) {
      const m = d.meta!;
      const shape = m.outputShape!;
      const agg = (m.aggregation ?? d.aggregation) as 'avg' | 'sum' | 'count' | 'max' | 'min';
      const isInt = Boolean(m.isIntegerMode);
      const limMatch = d.statement.match(/не превышающ(?:их|ие) (\d+)/);
      const limit = limMatch ? Number(limMatch[1]) : 10000;
      const nmaxMatch = d.statement.match(/(?:N ≤ |не превышает )(\d+)/);
      const nmax = nmaxMatch ? Number(nmaxMatch[1]) : 1000;
      const minAllowed = isInt ? -limit : 1;

      const testNums = d.tests.map((tc) => parseTestNumbers(d.kind, tc.input));
      for (const nums of testNums) {
        expect(nums.length).toBeGreaterThanOrEqual(shape === 'index' ? 3 : 2);
        expect(nums.length).toBeLessThanOrEqual(nmax);
        for (const x of nums) {
          expect(x).toBeGreaterThanOrEqual(minAllowed);
          expect(x).toBeLessThanOrEqual(limit);
          expect(x).not.toBe(0);
        }
      }
      if (testNums[0].length <= 6) {
        expect(d.sampleInput).toBe(d.tests[0].input);
        expect(d.sampleOutput).toBe(d.tests[0].expected);
      }

      const pyLines = d.solutionCode.python.split('\n');
      const pre = extractPre(d.solutionCode.python);
      const atoms: AtomRef[] = [];

      let condAFn: ((x: number, ov?: { id: string; op: CompOp }) => boolean) | null = null;
      let condBFn: ((x: number, ov?: { id: string; op: CompOp }) => boolean) | null = null;
      let scheme: 'A' | 'B' = 'B';
      let kOp: CompOp = '>=';
      let kThresh = 1;

      if (shape === 'single') {
        const ifLine = pyLines.find((l) => /^    if .+:$/.test(l) && !/^    if r(_a|_b)? \* r(_a|_b)? == x:$/.test(l))!;
        const expr = ifLine.trim().slice(3, -1).replace(/ and \(not found or x [><] m[xn]\)$/, '');
        condAFn = parsePy(expr, 'a', pre, atoms, 'a');
      } else if (shape === 'index') {
        const ifLine = pyLines.find((l) => /^    if .+:$/.test(l))!;
        condAFn = parsePy(ifLine.trim().slice(3, -1), 'a', pre, atoms, 'a');
      } else {
        const cntIdx = pyLines.findIndex((l) => l.trim() === 'cnt_flag += 1');
        const flagExpr = pyLines[cntIdx - 1].trim().slice(3, -1);
        const tm = pyLines.find((l) => /^if cnt_flag (>=|<=) (\d+):$/.test(l.trim()))!.trim().match(/^if cnt_flag (>=|<=) (\d+):$/)!;
        kOp = tm[1] as CompOp;
        kThresh = Number(tm[2]);
        const loopIdx = pyLines.findIndex((l) => l.startsWith('for ') || l.startsWith('while '));
        const aggIfLine = pyLines.slice(loopIdx + 1, cntIdx - 1).find(
          (l) => /^    if .+:$/.test(l) && l.trim() !== 'if x > mx:' && l.trim() !== 'if x < mn:' && !/^if r(_a|_b)? \* r(_a|_b)? == x:$/.test(l.trim())
        );
        scheme = aggIfLine ? 'B' : 'A';
        if (scheme === 'B' && aggIfLine) {
          const exprA = aggIfLine.trim().slice(3, -1).replace(/ and x [><] m[xn]$/, '');
          condAFn = parsePy(exprA, 'a', pre, atoms, 'a');
        }
        condBFn = parsePy(flagExpr, 'b', pre, atoms, 'b');
      }

      const evalOut = (ov?: { id: string; op: CompOp }) =>
        testNums.map((nums) => {
          if (shape === 'single') {
            const sub = nums.filter((x) => condAFn!(x, ov));
            return sub.length === 0 ? 'NO' : String(agg === 'max' ? Math.max(...sub) : Math.min(...sub));
          }
          if (shape === 'index') {
            let found = false, bestVal = 0, bestIdx = 0;
            for (let i = 0; i < nums.length; i++) {
              const x = nums[i];
              if (condAFn!(x, ov) && (!found || (agg === 'max' ? x > bestVal : x < bestVal))) {
                bestVal = x; bestIdx = i + 1; found = true;
              }
            }
            return `${bestVal}\n${bestIdx}`;
          }
          let line1 = '';
          if (scheme === 'A') {
            if (agg === 'avg') {
              const sum = nums.reduce((a, b) => a + b, 0);
              const a10 = Math.floor((10 * sum + Math.floor(nums.length / 2)) / nums.length);
              line1 = `${Math.floor(a10 / 10)}.${Math.abs(a10 % 10)}`;
            } else if (agg === 'sum') line1 = String(nums.reduce((a, b) => a + b, 0));
            else if (agg === 'max') line1 = String(Math.max(...nums));
            else line1 = String(Math.min(...nums));
          } else {
            const sub = nums.filter((x) => condAFn!(x, ov));
            if (agg === 'sum') line1 = String(sub.reduce((a, b) => a + b, 0));
            else if (agg === 'count') line1 = String(sub.length);
            else if (agg === 'max') line1 = sub.length === 0 ? String(isInt ? -limit - 1 : 0) : String(Math.max(...sub));
            else line1 = sub.length === 0 ? String(limit + 1) : String(Math.min(...sub));
          }
          const cnt = nums.filter((x) => condBFn!(x, ov)).length;
          return `${line1}\n${evalOp(cnt, kOp, kThresh) ? 'YES' : 'NO'}`;
        });

      const expected = d.tests.map((tc) => tc.expected);
      expect(evalOut()).toEqual(expected);

      // tests[0] anchor role checks
      if (shape === 'index') {
        const [, idxStr] = d.tests[0].expected.split('\n');
        expect(Number(idxStr)).toBeGreaterThanOrEqual(3);
      } else if (shape === 'single') {
        expect(testNums[0].filter((x) => condAFn!(x)).length).toBeGreaterThanOrEqual(2);
      } else {
        expect(testNums[0].filter((x) => condBFn!(x)).length).toBe(kThresh);
      }

      for (const atom of atoms) {
        const T = atom.threshold;
        if (T < minAllowed || T > limit || T === 0) continue;
        const fn = atom.place === 'a' ? condAFn! : condBFn!;
        if (fn(T) === fn(T, { id: atom.id, op: atom.mutatedOp })) continue;

        nonEquivChecked++;
        expect(evalOut({ id: atom.id, op: atom.mutatedOp })).not.toEqual(expected);
      }
    }

    expect(nonEquivChecked).toBeGreaterThan(0);
  }, 5000);

  it('validates L3 radix bases, digits 0..min(p-1,9), and test outputs with a pure TS base-p model', () => {
    const toDigitsBase = (x: number, base: number): number[] => {
      let n = Math.abs(x);
      if (n === 0) return [0];
      const digits: number[] = [];
      while (n > 0) {
        digits.push(n % base);
        n = Math.floor(n / base);
      }
      return digits;
    };

    const parseLightClause = (text: string): ((x: number) => boolean) => {
      const s = text.trim();
      if (/\bчётн(?:о|ы|ых)\b/.test(s) && !/\bнечётн/.test(s)) return (x) => x % 2 === 0;
      if (/\bнечётн(?:о|ы|ых)\b/.test(s)) return (x) => x % 2 !== 0;
      if (/двузначн/.test(s)) return (x) => x >= 10 && x <= 99;
      if (/трёхзначн/.test(s)) return (x) => x >= 100 && x <= 999;

      let m = s.match(/дел(?:ится|ятся|ящихся) на (\d+), но не дел(?:ится|ятся|ящихся) на (\d+)/);
      if (m) {
        const a = Number(m[1]);
        const b = Number(m[2]);
        return (x) => x % a === 0 && x % b !== 0;
      }
      m = s.match(/кратн(?:о|ы|ых) (\d+)/);
      if (m) {
        const k = Number(m[1]);
        return (x) => x % k === 0;
      }
      m = s.match(/оканчива(?:ется|ются|ющихся) на цифру (\d)/);
      if (m) {
        const d = Number(m[1]);
        return (x) => Math.abs(x) % 10 === d;
      }
      m = s.match(/строго больш(?:е|им|их) (−?\d+)/);
      if (m) {
        const v = Number(m[1].replace('−', '-'));
        return (x) => x > v;
      }
      m = s.match(/строго меньш(?:е|им|их) (−?\d+)/);
      if (m) {
        const v = Number(m[1].replace('−', '-'));
        return (x) => x < v;
      }
      m = s.match(/не меньш(?:е|им|их) (−?\d+)/);
      if (m) {
        const v = Number(m[1].replace('−', '-'));
        return (x) => x >= v;
      }
      m = s.match(/не превыша(?:ет|ют|ющим|ющих) (−?\d+)/);
      if (m) {
        const v = Number(m[1].replace('−', '-'));
        return (x) => x <= v;
      }
      throw new Error(`Unsupported companion clause: "${s}"`);
    };

    const parseRadixClause = (text: string): ((x: number) => boolean) | null => {
      const sumMatch = text.match(/сумм[ау]? цифр(?: которых)? (?:в (двоичной|восьмеричной|шестнадцатеричной) системе счисления|в системе счисления с основанием (\d+)),? кратн(?:ую|а) (\d+)/);
      if (sumMatch) {
        expect(sumMatch[1]).toBeUndefined();
        const p = Number(sumMatch[2]);
        const k = Number(sumMatch[3]);
        expect(L3_RADIX_BASES).toContain(p);
        return (x) => {
          const digitSum = toDigitsBase(x, p).reduce((acc, digit) => acc + digit, 0);
          return digitSum % k === 0;
        };
      }
      const hasMatchA = text.match(/(?:содержит|содержат) цифру ([0-9A-F]) в записи по основанию (\d+)/);
      const hasMatchB = hasMatchA ? null : text.match(/в записи которых по основанию (\d+) есть цифра ([0-9A-F])/);
      if (hasMatchA || hasMatchB) {
        const dStr = hasMatchA ? hasMatchA[1] : hasMatchB![2];
        const p = Number(hasMatchA ? hasMatchA[2] : hasMatchB![1]);
        expect(dStr).toMatch(/^[0-9]$/);
        const digit = Number(dStr);
        expect(L3_RADIX_BASES).toContain(p);
        expect(digit).toBeGreaterThanOrEqual(0);
        expect(digit).toBeLessThan(p);
        expect(digit).toBeLessThanOrEqual(9);
        return (x) => toDigitsBase(x, p).includes(digit);
      }
      return null;
    };

    const L3_RADIX_SEEDS = [
      'st5a-490', 'st4-3-899', 'st4-3-1205', 'st4-3-89', 'st4-3-949', 'st4-3-1408',
      'st5a-30', 'st4-3-992', 'st4-3-1006', 'st4-3-278', 'st4-3-53', 'st4-3-710',
      'st4-3-411', 'st4-3-65', 'st4-3-631', 'st4-3-76', 'st5a-5', 'st5a-31',
      'st4-3-1046', 'st4-3-10', 'st5a-513', 'st4-3-398', 'st4-3-727', 'st4-3-711',
      'st4-3-1098', 'st4-3-368', 'st5a-1238', 'st4-3-660', 'st4-3-908', 'st4-3-1415',
      'st4-3-613', 'st4-3-143', 'st4-3-599', 'st4-3-1229', 'st4-3-1320', 'st5a-259',
    ];
    const radixTasks: Task16Data[] = L3_RADIX_SEEDS.map((seed) => {
      const d = task16.generate(3, makeRng(hashSeed(seed))) as Task16Data;
      const fams = d.meta?.families ?? [];
      expect(fams.includes('radix_sum_div') || fams.includes('radix_has_digit')).toBe(true);
      return d;
    });
    expect(radixTasks.length).toBeGreaterThanOrEqual(30);

    for (const d of radixTasks) {
      const m = d.meta!;
      const shape = m.outputShape!;
      const agg = (m.aggregation ?? d.aggregation) as 'avg' | 'sum' | 'count' | 'max' | 'min';
      const limitMatch = d.statement.match(/не превышающих (\d+)/);
      const limit = limitMatch ? Number(limitMatch[1]) : 10000;
      expect(d.statement).not.toMatch(/двоичной|восьмеричной|шестнадцатеричной/);

      const testNums = d.tests.map((tc) => parseTestNumbers(d.kind, tc.input));
      if (shape === 'single') {
        const pred = parseRadixClause(d.statement);
        expect(pred).not.toBeNull();
        const actual = testNums.map((nums) => {
          const matched = nums.filter((x) => pred!(x));
          if (matched.length === 0) return 'NO';
          return String(agg === 'max' ? Math.max(...matched) : Math.min(...matched));
        });
        expect(actual).toEqual(d.tests.map((tc) => tc.expected));
      } else {
        expect(shape).toBe('flag');
        const line1Match = d.statement.match(/— в первой строке: ([^;]+);/);
        const line2Match = d.statement.match(/— во второй строке: «YES», если ([^,]+(?:,[^,]+)*?), иначе «NO»\./);
        expect(line1Match).not.toBeNull();
        expect(line2Match).not.toBeNull();
        const line1Text = line1Match![1];
        const line2Text = line2Match![1];

        const radA = parseRadixClause(line1Text);
        const radB = parseRadixClause(line2Text);
        expect(radA !== null || radB !== null).toBe(true);

        const isSchemeA = /всех элементов последовательности|максимальный элемент|минимальный элемент/.test(line1Text);
        const predA = isSchemeA ? null : (radA ?? parseLightClause(line1Text));
        const predB = radB ?? parseLightClause(line2Text);

        let flagCheck: (cnt: number) => boolean;
        if (/хотя бы одно число/.test(line2Text)) {
          flagCheck = (cnt) => cnt >= 1;
        } else {
          const thrMatch = line2Text.match(/не (более|менее) (одного|двух|трёх)$/);
          expect(thrMatch).not.toBeNull();
          const thr = thrMatch![2] === 'одного' ? 1 : thrMatch![2] === 'двух' ? 2 : 3;
          flagCheck = thrMatch![1] === 'более' ? (cnt) => cnt <= thr : (cnt) => cnt >= thr;
        }

        const actual = testNums.map((nums) => {
          let line1 = '';
          if (isSchemeA) {
            if (agg === 'avg') {
              const sum = nums.reduce((a, b) => a + b, 0);
              const a10 = Math.floor((10 * sum + Math.floor(nums.length / 2)) / nums.length);
              line1 = `${Math.floor(a10 / 10)}.${Math.abs(a10 % 10)}`;
            } else if (agg === 'sum') {
              line1 = String(nums.reduce((a, b) => a + b, 0));
            } else if (agg === 'max') {
              line1 = String(Math.max(...nums));
            } else {
              line1 = String(Math.min(...nums));
            }
          } else {
            const sub = nums.filter((x) => predA!(x));
            if (agg === 'sum') line1 = String(sub.reduce((a, b) => a + b, 0));
            else if (agg === 'count') line1 = String(sub.length);
            else if (agg === 'max') line1 = sub.length === 0 ? '0' : String(Math.max(...sub));
            else line1 = sub.length === 0 ? String(limit + 1) : String(Math.min(...sub));
          }
          const cntB = nums.filter((x) => predB(x)).length;
          return `${line1}\n${flagCheck(cntB) ? 'YES' : 'NO'}`;
        });
        expect(actual).toEqual(d.tests.map((tc) => tc.expected));
      }
    }
  }, 5000);
});




