import { describe, it, expect } from 'vitest';
import { getTaskById } from '..';
import { makeRng, hashSeed } from '../../utils/rng';

const task8 = getTaskById(8)!;

interface TableEntry {
  query: string;
  count: number;
}

interface Task8Data {
  isL2?: boolean;
  kind?: 'sc1' | 'sc2simple' | 'sc2explicit' | 'sc2hidden' | 'sc2composite';
  wordA: string;
  wordB: string;
  wordC?: string;
  valA?: number;
  valB?: number;
  valAnd?: number;
  valOr?: number;
  zones?: Record<string, number>;
  askedQuery: string;
  tableEntries: TableEntry[];
  statement: string;
  correctAnswer: string;
  shortHint: string;
  hint: string;
}

const ZONE_NAMES = ['x1', 'x2', 'x3', 'x4', 'x5', 'x6', 'x7'] as const;
const MEMBERSHIPS: ReadonlyArray<readonly [boolean, boolean, boolean]> = [
  [true, false, false], // x1: only A
  [false, true, false], // x2: only B
  [false, false, true], // x3: only C
  [true, true, false],  // x4: A & B (no C)
  [true, true, true],   // x5: A & B & C
  [true, false, true],  // x6: A & C (no B)
  [false, true, true],  // x7: B & C (no A)
];

function parseQueryToVec(query: string, wordA: string, wordB: string, wordC?: string): number[] {
  const wordPairs: Array<{ w: string; sym: 'A' | 'B' | 'C' }> = [
    { w: wordA, sym: 'A' },
    { w: wordB, sym: 'B' },
  ];
  if (wordC !== undefined) wordPairs.push({ w: wordC, sym: 'C' });
  wordPairs.sort((p, q) => q.w.length - p.w.length);

  type Tok = { kind: 'var'; sym: 'A' | 'B' | 'C' } | { kind: 'op'; op: '&' | '|' | '(' | ')' };
  const tokens: Tok[] = [];
  let i = 0;
  while (i < query.length) {
    const ch = query[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (ch === '&' || ch === '|' || ch === '(' || ch === ')') {
      tokens.push({ kind: 'op', op: ch });
      i++;
      continue;
    }
    let matched = false;
    for (const wp of wordPairs) {
      if (query.startsWith(wp.w, i)) {
        tokens.push({ kind: 'var', sym: wp.sym });
        i += wp.w.length;
        matched = true;
        break;
      }
    }
    if (!matched) {
      throw new Error(`Cannot tokenize query "${query}" at pos ${i}`);
    }
  }

  let pos = 0;
  const parseExpr = (): ((a: boolean, b: boolean, c: boolean) => boolean) => {
    let left = parseTerm();
    while (pos < tokens.length) {
      const tok = tokens[pos];
      if (tok.kind === 'op' && tok.op === '|') {
        pos++;
        const right = parseTerm();
        const prev = left;
        left = (a, b, c) => prev(a, b, c) || right(a, b, c);
      } else {
        break;
      }
    }
    return left;
  };

  const parseTerm = (): ((a: boolean, b: boolean, c: boolean) => boolean) => {
    let left = parseAtom();
    while (pos < tokens.length) {
      const tok = tokens[pos];
      if (tok.kind === 'op' && tok.op === '&') {
        pos++;
        const right = parseAtom();
        const prev = left;
        left = (a, b, c) => prev(a, b, c) && right(a, b, c);
      } else {
        break;
      }
    }
    return left;
  };

  const parseAtom = (): ((a: boolean, b: boolean, c: boolean) => boolean) => {
    const tok = tokens[pos];
    if (!tok) throw new Error(`Unexpected end of query "${query}"`);
    if (tok.kind === 'op' && tok.op === '(') {
      pos++;
      const inner = parseExpr();
      const close = tokens[pos];
      if (!close || close.kind !== 'op' || close.op !== ')') {
        throw new Error(`Missing closing ')' in "${query}"`);
      }
      pos++;
      return inner;
    }
    if (tok.kind === 'var') {
      pos++;
      const sym = tok.sym;
      return (a, b, c) => (sym === 'A' ? a : sym === 'B' ? b : c);
    }
    throw new Error(`Unexpected token in "${query}"`);
  };

  const fn = parseExpr();
  if (pos !== tokens.length) {
    throw new Error(`Unconsumed tokens in "${query}"`);
  }
  return MEMBERSHIPS.map(([a, b, c]) => (fn(a, b, c) ? 1 : 0));
}

function vecSum(zones: Record<string, number>, vec: number[]): number {
  let sum = 0;
  for (let i = 0; i < 7; i++) {
    if (vec[i] === 1) sum += zones[ZONE_NAMES[i]];
  }
  return sum;
}

function inLinearSpan(rowVecs: number[][], target: number[]): boolean {
  const k = rowVecs.length;
  const cols = target.length;
  const mat: number[][] = [];
  for (let r = 0; r < cols; r++) {
    const row: number[] = [];
    for (let c = 0; c < k; c++) row.push(rowVecs[c][r]);
    row.push(target[r]);
    mat.push(row);
  }
  let pr = 0;
  for (let col = 0; col < k && pr < cols; col++) {
    let sel = pr;
    while (sel < cols && Math.abs(mat[sel][col]) < 1e-9) sel++;
    if (sel === cols) continue;
    [mat[pr], mat[sel]] = [mat[sel], mat[pr]];
    const div = mat[pr][col];
    for (let c = col; c <= k; c++) mat[pr][c] /= div;
    for (let r = 0; r < cols; r++) {
      if (r !== pr && Math.abs(mat[r][col]) > 1e-9) {
        const mult = mat[r][col];
        for (let c = col; c <= k; c++) mat[r][c] -= mult * mat[pr][c];
      }
    }
    pr++;
  }
  for (let r = pr; r < cols; r++) {
    if (Math.abs(mat[r][k]) > 1e-9) return false;
  }
  return true;
}

describe('task8 stage B2 diverse queries in Level 2 and 3', () => {
  it('Level 1 (100 seeds): correctAnswer satisfies inclusion-exclusion formula', () => {
    for (let i = 0; i < 100; i++) {
      const d = task8.generate(1, makeRng(hashSeed(`t8-b2-l1-${i}`))) as Task8Data;
      const ans = Number(d.correctAnswer);
      const valA = d.valA!;
      const valB = d.valB!;
      const valAnd = d.valAnd!;
      const valOr = d.valOr!;
      expect(valOr).toBe(valA + valB - valAnd);

      const askedVec = parseQueryToVec(d.askedQuery, d.wordA, d.wordB);
      const askedKey = `${askedVec[0]}${askedVec[1]}${askedVec[2]}${askedVec[3]}${askedVec[4]}${askedVec[5]}${askedVec[6]}`;
      if (askedKey === '1101111') expect(ans).toBe(valA + valB - valAnd);
      else if (askedKey === '0001100') expect(ans).toBe(valA + valB - valOr);
      else if (askedKey === '1001110') expect(ans).toBe(valOr + valAnd - valB);
      else if (askedKey === '0101101') expect(ans).toBe(valOr + valAnd - valA);
      else throw new Error(`Unexpected L1 askedQuery: ${d.askedQuery}`);
    }
  });

  it('Level 2 (100 seeds): parser, solvability, distinct rows, no expanded forms, consistent text', () => {
    for (let i = 0; i < 100; i++) {
      const d = task8.generate(2, makeRng(hashSeed(`t8-b2-l2-${i}`))) as Task8Data;
      const zones = d.zones!;
      const ans = Number(d.correctAnswer);
      const rVecs = d.tableEntries.map((e) => parseQueryToVec(e.query, d.wordA, d.wordB, d.wordC));
      const tVec = parseQueryToVec(d.askedQuery, d.wordA, d.wordB, d.wordC);

      expect(d.tableEntries.length).toBe(3);
      for (let j = 0; j < d.tableEntries.length; j++) {
        expect(vecSum(zones, rVecs[j])).toBe(d.tableEntries[j].count);
        expect(d.tableEntries[j].count).toBeGreaterThan(0);
        expect(d.statement).toContain(`${d.tableEntries[j].query}: ${d.tableEntries[j].count} тыс.`);
        expect(d.hint).toContain(`N(${d.tableEntries[j].query}) =`);
        expect((d.tableEntries[j].query.match(/\(/g) || []).length).toBeLessThanOrEqual(1);
      }
      expect(vecSum(zones, tVec)).toBe(ans);
      expect(d.statement).toContain(`«${d.askedQuery}»`);
      expect(d.shortHint).toContain(`N(${d.askedQuery})`);
      expect(d.hint).toContain(`N(${d.askedQuery}) =`);
      expect((d.askedQuery.match(/\(/g) || []).length).toBeLessThanOrEqual(1);

      expect(new Set(rVecs.map((v) => v.join(''))).size).toBe(3);
      expect(new Set(d.tableEntries.map((e) => e.query)).size).toBe(3);
      expect(inLinearSpan(rVecs, tVec)).toBe(true);
      expect(d.hint).toContain(`Ответ: ${ans}`);

      const hasParens = d.askedQuery.includes('(') || d.tableEntries.some((e) => e.query.includes('('));
      if (hasParens) {
        expect(d.hint).toContain('Если в запросе есть скобки, сначала найдите зоны внутри скобок');
      }
    }
  });

  it('Level 3 (100 seeds): parser, solvability, distinct rows, no degenerate Scenario 2 targets, consistent text', () => {
    for (let i = 0; i < 100; i++) {
      const d = task8.generate(3, makeRng(hashSeed(`t8-b2-l3-${i}`))) as Task8Data;
      const zones = d.zones!;
      const ans = Number(d.correctAnswer);
      const isScen2 = d.hint.includes('равны 0.');
      const rVecs = d.tableEntries.map((e) => parseQueryToVec(e.query, d.wordA, d.wordB, d.wordC));
      const tVec = parseQueryToVec(d.askedQuery, d.wordA, d.wordB, d.wordC);

      expect(ans).toBeGreaterThan(0);
      for (let j = 0; j < d.tableEntries.length; j++) {
        expect(vecSum(zones, rVecs[j])).toBe(d.tableEntries[j].count);
        if (!isScen2) {
          expect(d.tableEntries[j].count).toBeGreaterThan(0);
        } else {
          expect(d.tableEntries[j].count).toBeGreaterThanOrEqual(0);
        }
        expect(d.statement).toContain(`${d.tableEntries[j].query}: ${d.tableEntries[j].count} тыс.`);
        expect(d.hint).toContain(`N(${d.tableEntries[j].query}) =`);
      }
      expect(vecSum(zones, tVec)).toBe(ans);
      expect(d.statement).toContain(`«${d.askedQuery}»`);
      expect(d.shortHint).toContain(`N(${d.askedQuery})`);
      expect(d.hint).toContain(`N(${d.askedQuery}) =`);
      expect(d.hint).toContain(`Ответ: ${ans}`);

      expect(new Set(rVecs.map((v) => v.join(''))).size).toBe(d.tableEntries.length);
      expect(new Set(d.tableEntries.map((e) => e.query)).size).toBe(d.tableEntries.length);
      expect(d.tableEntries.some((e) => e.count === ans)).toBe(false);

      if (isScen2) {
        const activeIdx: number[] = [];
        const unitVecs: number[][] = [];
        ZONE_NAMES.forEach((z, idx) => {
          if (zones[z] !== 0) {
            activeIdx.push(idx);
          } else {
            const u = new Array<number>(7).fill(0);
            u[idx] = 1;
            unitVecs.push(u);
          }
        });
        expect(inLinearSpan([...rVecs, ...unitVecs], tVec)).toBe(true);

        const tEff = activeIdx.map((idx) => tVec[idx]);
        const rEffs = rVecs.map((rv) => activeIdx.map((idx) => rv[idx]));
        expect(tEff.some((v) => v !== 0)).toBe(true);
        expect(rEffs.some((rv) => rv.every((v, j) => v === tEff[j]))).toBe(false);
        if (d.kind === 'sc2simple' || d.kind === 'sc2explicit') {
          for (let a = 0; a < rEffs.length; a++) {
            expect(inLinearSpan([rEffs[a]], tEff)).toBe(false);
            for (let b = a + 1; b < rEffs.length; b++) {
              expect(inLinearSpan([rEffs[a], rEffs[b]], tEff)).toBe(false);
            }
          }
        }
      } else {
        expect(inLinearSpan(rVecs, tVec)).toBe(true);
      }

      const hasParens = d.askedQuery.includes('(') || d.tableEntries.some((e) => e.query.includes('('));
      if (hasParens) {
        expect(d.hint).toContain('Если в запросе есть скобки, сначала найдите зоны внутри скобок');
      }
    }
  });
});

// Independent two-phase simplex LP solver (Bland's rule) for H1 uniqueness checks
function solveLp(A: number[][], b: number[], c: number[], maximize: boolean): { status: 'optimal' | 'infeasible' | 'unbounded'; val: number } {
  const eps = 1e-8;
  const origM = A.length;
  const n = A[0].length;
  const totalVars = n + origM;
  const tab: number[][] = [];
  const basis: number[] = [];

  for (let i = 0; i < origM; i++) {
    const sign = b[i] < 0 ? -1 : 1;
    const row = new Array<number>(totalVars + 1).fill(0);
    for (let j = 0; j < n; j++) row[j] = sign * A[i][j];
    row[n + i] = 1;
    row[totalVars] = sign * b[i];
    tab.push(row);
    basis.push(n + i);
  }

  const pivot = (pr: number, pc: number): void => {
    const piv = tab[pr][pc];
    for (let j = 0; j < tab[pr].length; j++) tab[pr][j] /= piv;
    for (let r = 0; r < tab.length; r++) {
      if (r !== pr && Math.abs(tab[r][pc]) > eps) {
        const f = tab[r][pc];
        for (let j = 0; j < tab[r].length; j++) tab[r][j] -= f * tab[pr][j];
      }
    }
    basis[pr] = pc;
  };

  const runSimplex = (objRow: number[], numCols: number, mRows: number): { status: 'optimal' | 'unbounded'; val: number } => {
    tab.push(objRow);
    const objIdx = tab.length - 1;
    const rhsIdx = objRow.length - 1;
    for (let iter = 0; iter < 500; iter++) {
      let pc = -1;
      for (let j = 0; j < numCols; j++) {
        if (tab[objIdx][j] < -eps) {
          pc = j;
          break;
        }
      }
      if (pc === -1) break;
      let pr = -1;
      let minRatio = Infinity;
      for (let i = 0; i < mRows; i++) {
        const a = tab[i][pc];
        if (a > eps) {
          const ratio = tab[i][rhsIdx] / a;
          if (pr === -1 || ratio < minRatio - eps || (Math.abs(ratio - minRatio) <= eps && basis[i] < basis[pr])) {
            minRatio = ratio;
            pr = i;
          }
        }
      }
      if (pr === -1) {
        tab.pop();
        return { status: 'unbounded', val: 0 };
      }
      pivot(pr, pc);
    }
    const val = -tab[objIdx][rhsIdx];
    tab.pop();
    return { status: 'optimal', val };
  };

  // Phase I: minimize sum of artificial vars
  const p1Obj = new Array<number>(totalVars + 1).fill(0);
  for (let i = 0; i < origM; i++) p1Obj[n + i] = 1;
  for (let i = 0; i < origM; i++) {
    for (let j = 0; j <= totalVars; j++) p1Obj[j] -= tab[i][j];
  }
  const p1 = runSimplex(p1Obj, totalVars, origM);
  if (p1.status !== 'optimal' || p1.val > 1e-6) {
    return { status: 'infeasible', val: 0 };
  }

  for (let i = 0; i < origM; i++) {
    if (basis[i] >= n) {
      let pc = -1;
      for (let j = 0; j < n; j++) {
        if (Math.abs(tab[i][j]) > eps) {
          pc = j;
          break;
        }
      }
      if (pc !== -1) pivot(i, pc);
    }
  }

  // Strip artificial columns and redundant zero rows
  const keptRows: number[][] = [];
  const keptBasis: number[] = [];
  for (let i = 0; i < origM; i++) {
    if (basis[i] >= n) continue;
    keptRows.push([...tab[i].slice(0, n), tab[i][totalVars]]);
    keptBasis.push(basis[i]);
  }
  tab.length = 0;
  basis.length = 0;
  for (let i = 0; i < keptRows.length; i++) {
    tab.push(keptRows[i]);
    basis.push(keptBasis[i]);
  }

  // Phase II
  const sign = maximize ? -1 : 1;
  const p2Obj = new Array<number>(n + 1).fill(0);
  for (let j = 0; j < n; j++) p2Obj[j] = sign * c[j];
  for (let i = 0; i < tab.length; i++) {
    const bc = basis[i];
    const coef = p2Obj[bc];
    if (Math.abs(coef) > eps) {
      for (let j = 0; j <= n; j++) p2Obj[j] -= coef * tab[i][j];
    }
  }
  const p2 = runSimplex(p2Obj, n, tab.length);
  if (p2.status !== 'optimal') return { status: p2.status, val: 0 };
  return { status: 'optimal', val: sign * p2.val };
}

function parseSc1HintCoeffs(hint: string, tableEntries: TableEntry[]): number[] {
  const lines = hint.split('\n');
  const headerIdx = lines.findIndex((l) => l.includes('линейную комбинацию'));
  expect(headerIdx).toBeGreaterThanOrEqual(0);
  const formulaLine = lines[headerIdx + 1].trim();
  const eqIdx = formulaLine.indexOf(' = ');
  expect(eqIdx).toBeGreaterThanOrEqual(0);
  const rhs = formulaLine.slice(eqIdx + 3).trim();

  const coeffs = new Array<number>(tableEntries.length).fill(0);
  let i = 0;
  while (i < rhs.length) {
    while (i < rhs.length && /\s/.test(rhs[i])) i++;
    if (i >= rhs.length) break;

    let sign = 1;
    if (rhs[i] === '+') { sign = 1; i++; }
    else if (rhs[i] === '-' || rhs[i] === '−') { sign = -1; i++; }
    while (i < rhs.length && /\s/.test(rhs[i])) i++;

    let mag = 1;
    const numStart = i;
    while (i < rhs.length && /[0-9.]/.test(rhs[i])) i++;
    if (i > numStart) {
      mag = Number(rhs.slice(numStart, i));
      while (i < rhs.length && /[\s·*×]/.test(rhs[i])) i++;
    }

    expect(rhs.slice(i, i + 2)).toBe('N(');
    i += 2;
    const qStart = i;
    let depth = 1;
    while (i < rhs.length && depth > 0) {
      if (rhs[i] === '(') depth++;
      else if (rhs[i] === ')') depth--;
      if (depth > 0) i++;
    }
    expect(depth).toBe(0);
    const q = rhs.slice(qStart, i).trim();
    i++;

    const idx = tableEntries.findIndex((e) => e.query === q);
    expect(idx).toBeGreaterThanOrEqual(0);
    coeffs[idx] += sign * mag;
  }
  return coeffs;
}

describe('task8 stage B3 hidden zeros in Level 3', () => {
  it('Level 2 (100 seeds): parser, no collisions, consistent text, hint answer', () => {
    for (let i = 0; i < 100; i++) {
      const d = task8.generate(2, makeRng(hashSeed(`t8-b3-l2-${i}`))) as Task8Data;
      const zones = d.zones!;
      const ans = Number(d.correctAnswer);
      const rVecs = d.tableEntries.map((e) => parseQueryToVec(e.query, d.wordA, d.wordB, d.wordC));
      const tVec = parseQueryToVec(d.askedQuery, d.wordA, d.wordB, d.wordC);

      expect(d.tableEntries.length).toBe(3);
      for (let j = 0; j < d.tableEntries.length; j++) {
        expect(vecSum(zones, rVecs[j])).toBe(d.tableEntries[j].count);
        expect(d.statement).toContain(`${d.tableEntries[j].query}: ${d.tableEntries[j].count} тыс.`);
        expect(d.hint).toContain(`N(${d.tableEntries[j].query}) =`);
        expect(d.tableEntries[j].count).not.toBe(ans);
      }
      expect(vecSum(zones, tVec)).toBe(ans);
      expect(d.statement).toContain(`«${d.askedQuery}»`);
      expect(d.shortHint).toContain(`N(${d.askedQuery})`);
      expect(d.hint).toContain(`N(${d.askedQuery}) =`);
      expect(d.hint).toContain(`Ответ: ${ans}`);
    }
  });

  it('Level 3 (40 seeds per each of 5 kinds): parser, H1 uniqueness, hint formulas, no collisions, consistent text', () => {
    const kinds: Array<NonNullable<Task8Data['kind']>> = ['sc1', 'sc2simple', 'sc2explicit', 'sc2hidden', 'sc2composite'];
    const collected: Record<NonNullable<Task8Data['kind']>, Task8Data[]> = {
      sc1: [],
      sc2simple: [],
      sc2explicit: [],
      sc2hidden: [],
      sc2composite: [],
    };

    for (let i = 0; i < 3000; i++) {
      if (kinds.every((k) => collected[k].length >= 40)) break;
      const d = task8.generate(3, makeRng(hashSeed(`t8-b3-l3-${i}`))) as Task8Data;
      if (d.kind && collected[d.kind].length < 40) {
        collected[d.kind].push(d);
      }
    }

    for (const kind of kinds) {
      expect(collected[kind].length).toBe(40);
      for (const d of collected[kind]) {
        const zones = d.zones!;
        const ans = Number(d.correctAnswer);
        const rVecs = d.tableEntries.map((e) => parseQueryToVec(e.query, d.wordA, d.wordB, d.wordC));
        const tVec = parseQueryToVec(d.askedQuery, d.wordA, d.wordB, d.wordC);
        const b = d.tableEntries.map((e) => e.count);

        expect(ans).toBeGreaterThan(0);
        for (let j = 0; j < d.tableEntries.length; j++) {
          expect(vecSum(zones, rVecs[j])).toBe(d.tableEntries[j].count);
          expect(d.tableEntries[j].count).not.toBe(ans);
          expect(d.statement).toContain(`${d.tableEntries[j].query}: ${d.tableEntries[j].count} тыс.`);
          expect(d.hint).toContain(`N(${d.tableEntries[j].query}) =`);
        }
        expect(vecSum(zones, tVec)).toBe(ans);
        expect(d.statement).toContain(`«${d.askedQuery}»`);
        expect(d.shortHint).toContain(`N(${d.askedQuery})`);
        expect(d.hint).toContain(`N(${d.askedQuery}) =`);
        expect(d.hint).toContain(`Ответ: ${ans}`);

        // H1 uniqueness check via independent two-phase simplex
        const minRes = solveLp(rVecs, b, tVec, false);
        const maxRes = solveLp(rVecs, b, tVec, true);
        expect(minRes.status).toBe('optimal');
        expect(maxRes.status).toBe('optimal');
        expect(Math.abs(minRes.val - ans)).toBeLessThanOrEqual(1e-4);
        expect(Math.abs(maxRes.val - ans)).toBeLessThanOrEqual(1e-4);

        if (kind === 'sc1') {
          const coeffs = parseSc1HintCoeffs(d.hint, d.tableEntries);
          for (let col = 0; col < 7; col++) {
            let sum = 0;
            for (let r = 0; r < rVecs.length; r++) sum += coeffs[r] * rVecs[r][col];
            expect(Math.abs(sum - tVec[col])).toBeLessThanOrEqual(1e-6);
          }
        }
        if (kind === 'sc2hidden') {
          expect(d.hint).toContain('Сравним N(');
          expect(inLinearSpan(rVecs, tVec)).toBe(false);
        }
        if (kind === 'sc2explicit' || kind === 'sc2hidden' || kind === 'sc2composite') {
          for (let a = 0; a < rVecs.length; a++) {
            expect(inLinearSpan([rVecs[a]], tVec)).toBe(false);
            for (let c = a + 1; c < rVecs.length; c++) {
              expect(inLinearSpan([rVecs[a], rVecs[c]], tVec)).toBe(false);
              for (let e = c + 1; e < rVecs.length; e++) {
                expect(inLinearSpan([rVecs[a], rVecs[c], rVecs[e]], tVec)).toBe(false);
              }
            }
          }
        }
      }
    }
  });
});
