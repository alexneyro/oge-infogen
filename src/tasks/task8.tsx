import React from 'react';
import { TaskModule, Difficulty } from '../types';
import { RNG, makeRng, hashSeed } from '../utils/rng';
import { pickStable, pickManyStable } from '../utils/stablePick';
import { rawWords, ThemeInfo } from '../data/words';
import { StatementBlock, StatementText, StatementQuestion, SubBlock, BlockLabel, DataTable, Th, Td, AnswerField, AnswerChip, VerdictBox, HintBox } from '../components/task-ui';

function getThemeWords(theme: ThemeInfo): string[] {
  if (!theme || !theme.words) return [];
  const allWords = Object.values(theme.words).flat();
  return Array.from(new Set(allWords));
}

interface PoolQuery {
  id: string;
  vec: number[];
  zones: string[];
  zonesStr: string;
  getText: (a: string, b: string, c: string) => string;
  calc: () => number;
}

const ALL_ZONE_NAMES = ['x1', 'x2', 'x3', 'x4', 'x5', 'x6', 'x7'] as const;
const ZONE_MEMBERSHIPS: ReadonlyArray<readonly [boolean, boolean, boolean]> = [
  [true, false, false], // x1: only A
  [false, true, false], // x2: only B
  [false, false, true], // x3: only C
  [true, true, false],  // x4: A & B (no C)
  [true, true, true],   // x5: A & B & C
  [true, false, true],  // x6: A & C (no B)
  [false, true, true],  // x7: B & C (no A)
];

const L3_EXPAND_PROB = 0.25;
const L3_MAJ_CNF_PROB = 0.3;

const L3_P_SC1 = 0.50;
const L3_P_SC2_SIMPLE = 0.20;
const L3_P_SC2_EXPLICIT = 0.10;
const L3_P_HIDDEN = 0.10;
const L3_P_COMPOSITE = 0.10;
const L3_ALL_ROWS_PROB = 0.7;

export type Task8L3Kind =
  | 'sc1'
  | 'sc2simple'
  | 'sc2explicit'
  | 'sc2hidden'
  | 'sc2composite';

const PARENS_HINT_SENTENCE =
  'Если в запросе есть скобки, сначала найдите зоны внутри скобок, затем примените внешнюю операцию (& — общие зоны, | — зоны любой из частей, без повторов).';

function buildDerivedQuery(
  id: string,
  expr: (a: boolean, b: boolean, c: boolean) => boolean,
  zoneVals: Record<string, number>,
  getText: (a: string, b: string, c: string) => string
): PoolQuery {
  const vec = ZONE_MEMBERSHIPS.map(([a, b, c]) => (expr(a, b, c) ? 1 : 0));
  const zones = ALL_ZONE_NAMES.filter((_, idx) => vec[idx] === 1);
  const zonesStr = zones.join(' + ');
  return {
    id,
    vec,
    zones: [...zones],
    zonesStr,
    getText,
    calc: () => zones.reduce((sum, z) => sum + (zoneVals[z] ?? 0), 0),
  };
}

function createPool(zoneVals: Record<string, number>, level: 2 | 3 = 2): PoolQuery[] {
  const { x1, x2, x3, x4, x5, x6, x7 } = zoneVals;
  const pool: PoolQuery[] = [
    {
      id: 'A',
      vec: [1, 0, 0, 1, 1, 1, 0],
      zones: ['x1', 'x4', 'x5', 'x6'],
      zonesStr: '(x1 + x6) + (x4 + x5)',
      getText: (a) => a,
      calc: () => x1 + x4 + x5 + x6,
    },
    {
      id: 'B',
      vec: [0, 1, 0, 1, 1, 0, 1],
      zones: ['x2', 'x4', 'x5', 'x7'],
      zonesStr: '(x2 + x7) + (x4 + x5)',
      getText: (_, b) => b,
      calc: () => x2 + x4 + x5 + x7,
    },
    {
      id: 'C',
      vec: [0, 0, 1, 0, 1, 1, 1],
      zones: ['x3', 'x5', 'x6', 'x7'],
      zonesStr: '(x3 + x7) + (x5 + x6)',
      getText: (_a, _b, c) => c,
      calc: () => x3 + x5 + x6 + x7,
    },
    {
      id: 'A_B',
      vec: [0, 0, 0, 1, 1, 0, 0],
      zones: ['x4', 'x5'],
      zonesStr: 'x4 + x5',
      getText: (a, b) => `${a} & ${b}`,
      calc: () => x4 + x5,
    },
    {
      id: 'A_C',
      vec: [0, 0, 0, 0, 1, 1, 0],
      zones: ['x5', 'x6'],
      zonesStr: 'x5 + x6',
      getText: (a, _b, c) => `${a} & ${c}`,
      calc: () => x5 + x6,
    },
    {
      id: 'B_C',
      vec: [0, 0, 0, 0, 1, 0, 1],
      zones: ['x5', 'x7'],
      zonesStr: 'x5 + x7',
      getText: (_a, b, c) => `${b} & ${c}`,
      calc: () => x5 + x7,
    },
    {
      id: 'A_B_C',
      vec: [0, 0, 0, 0, 1, 0, 0],
      zones: ['x5'],
      zonesStr: 'x5',
      getText: (a, b, c) => `${a} & ${b} & ${c}`,
      calc: () => x5,
    },
    {
      id: 'A_BorC',
      vec: [0, 0, 0, 1, 1, 1, 0],
      zones: ['x4', 'x5', 'x6'],
      zonesStr: 'x4 + x5 + x6',
      getText: (a, b, c) => `${a} & (${b} | ${c})`,
      calc: () => x4 + x5 + x6,
    },
    {
      id: 'B_AorC',
      vec: [0, 0, 0, 1, 1, 0, 1],
      zones: ['x4', 'x5', 'x7'],
      zonesStr: 'x4 + x5 + x7',
      getText: (a, b, c) => `${b} & (${a} | ${c})`,
      calc: () => x4 + x5 + x7,
    },
    {
      id: 'C_AorB',
      vec: [0, 0, 0, 0, 1, 1, 1],
      zones: ['x5', 'x6', 'x7'],
      zonesStr: 'x5 + x6 + x7',
      getText: (a, b, c) => `${c} & (${a} | ${b})`,
      calc: () => x5 + x6 + x7,
    },
    {
      id: 'AorB',
      vec: [1, 1, 0, 1, 1, 1, 1],
      zones: ['x1', 'x2', 'x4', 'x5', 'x6', 'x7'],
      zonesStr: '(x1 + x6) + (x2 + x7) + (x4 + x5)',
      getText: (a, b) => `${a} | ${b}`,
      calc: () => x1 + x2 + x4 + x5 + x6 + x7,
    },
    {
      id: 'AorC',
      vec: [1, 0, 1, 1, 1, 1, 1],
      zones: ['x1', 'x3', 'x4', 'x5', 'x6', 'x7'],
      zonesStr: '(x1 + x4) + (x3 + x7) + (x5 + x6)',
      getText: (a, _b, c) => `${a} | ${c}`,
      calc: () => x1 + x3 + x4 + x5 + x6 + x7,
    },
    {
      id: 'BorC',
      vec: [0, 1, 1, 1, 1, 1, 1],
      zones: ['x2', 'x3', 'x4', 'x5', 'x6', 'x7'],
      zonesStr: '(x2 + x4) + (x3 + x6) + (x5 + x7)',
      getText: (_a, b, c) => `${b} | ${c}`,
      calc: () => x2 + x3 + x4 + x5 + x6 + x7,
    },
    {
      id: 'AorBorC',
      vec: [1, 1, 1, 1, 1, 1, 1],
      zones: ['x1', 'x2', 'x3', 'x4', 'x5', 'x6', 'x7'],
      zonesStr: 'x1 + x2 + x3 + x4 + x5 + x6 + x7',
      getText: (a, b, c) => `${a} | ${b} | ${c}`,
      calc: () => x1 + x2 + x3 + x4 + x5 + x6 + x7,
    },
    buildDerivedQuery(
      'A_or_BandC',
      (a, b, c) => a || (b && c),
      zoneVals,
      (a, b, c) => `${a} | (${b} & ${c})`
    ),
    buildDerivedQuery(
      'B_or_AandC',
      (a, b, c) => b || (a && c),
      zoneVals,
      (a, b, c) => `${b} | (${a} & ${c})`
    ),
    buildDerivedQuery(
      'C_or_AandB',
      (a, b, c) => c || (a && b),
      zoneVals,
      (a, b, c) => `${c} | (${a} & ${b})`
    ),
  ];

  if (level === 3) {
    pool.push(
      buildDerivedQuery(
        'MAJ_ABC',
        (a, b, c) => (a && b) || (a && c) || (b && c),
        zoneVals,
        (a, b, c) => `(${a} & ${b}) | (${a} & ${c}) | (${b} & ${c})`
      )
    );
  }

  return pool;
}

function buildQueryTextMap(
  pool: PoolQuery[],
  level: 2 | 3,
  seed: number,
  wordA: string,
  wordB: string,
  wordC: string
): Map<string, string> {
  const map = new Map<string, string>();
  const formatAndOr = (
    fRng: RNG,
    x: string,
    y: string,
    z: string,
    outer: '&' | '|',
    inner: '&' | '|'
  ): string => {
    const [u, v] = fRng.shuffle([y, z]);
    if (level === 3 && fRng.next() < L3_EXPAND_PROB) {
      return `(${x} ${outer} ${u}) ${inner} (${x} ${outer} ${v})`;
    }
    const innerExpr = `(${u} ${inner} ${v})`;
    return fRng.next() < 0.5 ? `${x} ${outer} ${innerExpr}` : `${innerExpr} ${outer} ${x}`;
  };

  for (const q of pool) {
    const fRng = makeRng(hashSeed(`${seed}|task8:form:L${level}:${q.id}`));
    let text = '';
    switch (q.id) {
      case 'A':
        text = wordA;
        break;
      case 'B':
        text = wordB;
        break;
      case 'C':
        text = wordC;
        break;
      case 'A_B': {
        const p = fRng.shuffle([wordA, wordB]);
        text = `${p[0]} & ${p[1]}`;
        break;
      }
      case 'A_C': {
        const p = fRng.shuffle([wordA, wordC]);
        text = `${p[0]} & ${p[1]}`;
        break;
      }
      case 'B_C': {
        const p = fRng.shuffle([wordB, wordC]);
        text = `${p[0]} & ${p[1]}`;
        break;
      }
      case 'AorB': {
        const p = fRng.shuffle([wordA, wordB]);
        text = `${p[0]} | ${p[1]}`;
        break;
      }
      case 'AorC': {
        const p = fRng.shuffle([wordA, wordC]);
        text = `${p[0]} | ${p[1]}`;
        break;
      }
      case 'BorC': {
        const p = fRng.shuffle([wordB, wordC]);
        text = `${p[0]} | ${p[1]}`;
        break;
      }
      case 'A_B_C': {
        const p = fRng.shuffle([wordA, wordB, wordC]);
        text = `${p[0]} & ${p[1]} & ${p[2]}`;
        break;
      }
      case 'AorBorC': {
        const p = fRng.shuffle([wordA, wordB, wordC]);
        text = `${p[0]} | ${p[1]} | ${p[2]}`;
        break;
      }
      case 'A_BorC':
        text = formatAndOr(fRng, wordA, wordB, wordC, '&', '|');
        break;
      case 'B_AorC':
        text = formatAndOr(fRng, wordB, wordA, wordC, '&', '|');
        break;
      case 'C_AorB':
        text = formatAndOr(fRng, wordC, wordA, wordB, '&', '|');
        break;
      case 'A_or_BandC':
        text = formatAndOr(fRng, wordA, wordB, wordC, '|', '&');
        break;
      case 'B_or_AandC':
        text = formatAndOr(fRng, wordB, wordA, wordC, '|', '&');
        break;
      case 'C_or_AandB':
        text = formatAndOr(fRng, wordC, wordA, wordB, '|', '&');
        break;
      case 'MAJ_ABC': {
        if (fRng.next() < L3_MAJ_CNF_PROB) {
          const parts = fRng.shuffle([
            `(${wordA} | ${wordB})`,
            `(${wordA} | ${wordC})`,
            `(${wordB} | ${wordC})`,
          ]);
          text = parts.join(' & ');
        } else {
          const parts = fRng.shuffle([
            `(${wordA} & ${wordB})`,
            `(${wordA} & ${wordC})`,
            `(${wordB} & ${wordC})`,
          ]);
          text = parts.join(' | ');
        }
        break;
      }
      default:
        text = q.getText(wordA, wordB, wordC);
    }
    map.set(q.id, text);
  }
  return map;
}

function isInLinearSpan(rowVecs: number[][], target: number[]): boolean {
  const k = rowVecs.length;
  const cols = target.length;
  const mat: number[][] = [];
  for (let r = 0; r < cols; r++) {
    const row: number[] = [];
    for (let c = 0; c < k; c++) row.push(rowVecs[c][r]);
    row.push(target[r]);
    mat.push(row);
  }
  let pivotRow = 0;
  for (let col = 0; col < k && pivotRow < cols; col++) {
    let sel = pivotRow;
    while (sel < cols && Math.abs(mat[sel][col]) < 1e-9) sel++;
    if (sel === cols) continue;
    [mat[pivotRow], mat[sel]] = [mat[sel], mat[pivotRow]];
    const div = mat[pivotRow][col];
    for (let c = col; c <= k; c++) mat[pivotRow][c] /= div;
    for (let r = 0; r < cols; r++) {
      if (r !== pivotRow && Math.abs(mat[r][col]) > 1e-9) {
        const mult = mat[r][col];
        for (let c = col; c <= k; c++) mat[r][c] -= mult * mat[pivotRow][c];
      }
    }
    pivotRow++;
  }
  for (let r = pivotRow; r < cols; r++) {
    if (Math.abs(mat[r][k]) > 1e-9) return false;
  }
  return true;
}

function getZeroPairIndices(zeroPairKey: string): number[] {
  if (zeroPairKey === 'A_B') return [3, 4]; // x4, x5
  if (zeroPairKey === 'A_C') return [4, 5]; // x5, x6
  return [4, 6]; // B_C: x5, x7
}

function filterScenario2Targets(
  pool: PoolQuery[],
  tableQueries: PoolQuery[],
  canonicalQueryIds: string[],
  zeroPairKey: string
): PoolQuery[] {
  const zeroIdx = getZeroPairIndices(zeroPairKey);
  const activeIdx = [0, 1, 2, 3, 4, 5, 6].filter((i) => !zeroIdx.includes(i));
  const rEffs = tableQueries.map((q) => activeIdx.map((i) => q.vec[i]));

  return pool.filter((q) => {
    if (canonicalQueryIds.includes(q.id)) return false;
    if (!usesAllWords(tableQueries, q)) return false;
    const tEff = activeIdx.map((i) => q.vec[i]);
    if (tEff.every((v) => v === 0)) return false;
    if (rEffs.some((rv) => rv.every((v, j) => v === tEff[j]))) return false;
    for (let a = 0; a < rEffs.length; a++) {
      if (isInLinearSpan([rEffs[a]], tEff)) return false;
      for (let b = a + 1; b < rEffs.length; b++) {
        if (isInLinearSpan([rEffs[a], rEffs[b]], tEff)) return false;
      }
    }
    return true;
  });
}

function matrixRank(rows: number[][]): number {
  if (rows.length === 0) return 0;
  const cols = rows[0].length;
  const m = rows.map((r) => r.slice());
  let pivotRow = 0;
  for (let col = 0; col < cols && pivotRow < m.length; col++) {
    let sel = pivotRow;
    while (sel < m.length && Math.abs(m[sel][col]) < 1e-9) sel++;
    if (sel === m.length) continue;
    [m[pivotRow], m[sel]] = [m[sel], m[pivotRow]];
    const div = m[pivotRow][col];
    for (let c = col; c < cols; c++) m[pivotRow][c] /= div;
    for (let r = 0; r < m.length; r++) {
      if (r !== pivotRow && Math.abs(m[r][col]) > 1e-9) {
        const mult = m[r][col];
        for (let c = col; c < cols; c++) m[r][c] -= mult * m[pivotRow][c];
      }
    }
    pivotRow++;
  }
  return pivotRow;
}

function passesH1(rowVecs: number[][], targetVec: number[], zoneValsArr: number[]): boolean {
  for (let z = 0; z < 7; z++) {
    if (targetVec[z] === 1 && rowVecs.every((rv) => rv[z] === 0)) return false;
  }
  const b = rowVecs.map((rv) => rv.reduce((sum, v, z) => sum + v * zoneValsArr[z], 0));
  const trueVal = targetVec.reduce((sum, v, z) => sum + v * zoneValsArr[z], 0);
  const k = rowVecs.length;

  let minV = Infinity;
  let maxV = -Infinity;

  for (let mask = 0; mask < 128; mask++) {
    const free: number[] = [];
    for (let z = 0; z < 7; z++) {
      if (((mask >> z) & 1) === 0) free.push(z);
    }
    if (free.length > k) continue;
    const fLen = free.length;
    const mat: number[][] = [];
    for (let r = 0; r < k; r++) {
      const row = free.map((z) => rowVecs[r][z]);
      row.push(b[r]);
      mat.push(row);
    }
    let pr = 0;
    for (let col = 0; col < fLen && pr < k; col++) {
      let sel = pr;
      while (sel < k && Math.abs(mat[sel][col]) < 1e-9) sel++;
      if (sel === k) break;
      [mat[pr], mat[sel]] = [mat[sel], mat[pr]];
      const div = mat[pr][col];
      for (let c = col; c <= fLen; c++) mat[pr][c] /= div;
      for (let r = 0; r < k; r++) {
        if (r !== pr && Math.abs(mat[r][col]) > 1e-9) {
          const mult = mat[r][col];
          for (let c = col; c <= fLen; c++) mat[r][c] -= mult * mat[pr][c];
        }
      }
      pr++;
    }
    if (pr < fLen) continue;
    let consistent = true;
    for (let r = pr; r < k; r++) {
      if (Math.abs(mat[r][fLen]) > 1e-6) {
        consistent = false;
        break;
      }
    }
    if (!consistent) continue;
    let nonNeg = true;
    let obj = 0;
    for (let i = 0; i < fLen; i++) {
      const x = mat[i][fLen];
      if (x < -1e-6) {
        nonNeg = false;
        break;
      }
      if (targetVec[free[i]] === 1) obj += x;
    }
    if (!nonNeg) continue;
    if (obj < minV) minV = obj;
    if (obj > maxV) maxV = obj;
    if (Math.abs(obj - trueVal) > 1e-5) return false;
  }

  return Number.isFinite(minV) && Math.abs(maxV - minV) <= 1e-5;
}

function passesH2Structural(
  rowVecs: number[][],
  targetVec: number[],
  zeroIdx: number[]
): boolean {
  const zeroSet = new Set(zeroIdx);
  const tEff = targetVec.map((v, i) => (zeroSet.has(i) ? 0 : v));
  if (tEff.every((v) => v === 0)) return false;
  return !rowVecs.some((rv) =>
    rv.every((v, i) => (zeroSet.has(i) ? 0 : v) === tEff[i])
  );
}

function passesH3(rowVecs: number[][], targetVec: number[]): boolean {
  for (let a = 0; a < rowVecs.length; a++) {
    if (isInLinearSpan([rowVecs[a]], targetVec)) return false;
    for (let b = a + 1; b < rowVecs.length; b++) {
      if (isInLinearSpan([rowVecs[a], rowVecs[b]], targetVec)) return false;
      for (let c = b + 1; c < rowVecs.length; c++) {
        if (isInLinearSpan([rowVecs[a], rowVecs[b], rowVecs[c]], targetVec)) return false;
      }
    }
  }
  return true;
}

function solveZonesSequentially(
  tableQueries: PoolQuery[],
  zeroIdx: number[]
): Array<{ query: PoolQuery; zoneIdx: number }> | null {
  const known = new Set<number>(zeroIdx);
  const steps: Array<{ query: PoolQuery; zoneIdx: number }> = [];
  let progressed = true;
  while (progressed && known.size < 7) {
    progressed = false;
    for (const q of tableQueries) {
      const unk: number[] = [];
      for (let z = 0; z < 7; z++) {
        if (q.vec[z] === 1 && !known.has(z)) unk.push(z);
      }
      if (unk.length === 1) {
        known.add(unk[0]);
        steps.push({ query: q, zoneIdx: unk[0] });
        progressed = true;
        break;
      }
    }
  }
  return known.size === 7 ? steps : null;
}

function findDeterministicScenario1(
  pool: PoolQuery[],
  preferredK: number,
  requireAllRows: boolean
): { targetQuery: PoolQuery; selectedQueries: PoolQuery[]; coeffs: number[] } | null {
  const sizes = [preferredK, ...[4, 5, 6].filter((sz) => sz !== preferredK)];
  const passes = requireAllRows ? [true, false] : [false];

  for (const enforceAll of passes) {
    for (const sz of sizes) {
      for (const tCandidate of pool) {
        const tVal = tCandidate.calc();
        const candidates = pool.filter((q) => q.id !== tCandidate.id && q.calc() !== tVal);
        const chosen: PoolQuery[] = [];
        let found: { targetQuery: PoolQuery; selectedQueries: PoolQuery[]; coeffs: number[] } | null = null;

        const dfs = (start: number): boolean => {
          if (chosen.length === sz) {
            if (enforceAll && sz >= 5 && matrixRank(chosen.map((q) => q.vec)) !== sz) {
              return false;
            }
            const cSol = solveKCoeffs(chosen, tCandidate.vec);
            if (cSol) {
              const nonZeroCount = cSol.filter((c) => c !== 0).length;
              const minNz = enforceAll && sz >= 5 ? sz : 4;
              const activeQueries = chosen.filter((_, idx) => cSol[idx] !== 0);
              if (nonZeroCount >= minNz && usesAllWords(activeQueries, tCandidate)) {
                found = {
                  targetQuery: tCandidate,
                  selectedQueries: chosen.slice(),
                  coeffs: cSol,
                };
                return true;
              }
            }
            return false;
          }
          const need = sz - chosen.length;
          for (let i = start; i <= candidates.length - need; i++) {
            chosen.push(candidates[i]);
            if (dfs(i + 1)) return true;
            chosen.pop();
          }
          return false;
        };

        if (dfs(0) && found) return found;
      }
    }
  }
  return null;
}

// Linear Algebra Solvability Check (3x3 determinant)
function det3(m: number[][]): number {
  return (
    m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) -
    m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) +
    m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0])
  );
}

function solve3(m: number[][], b: number[]): number[] | null {
  const d = det3(m);
  if (d === 0) return null;
  const mx = [
    [b[0], m[0][1], m[0][2]],
    [b[1], m[1][1], m[1][2]],
    [b[2], m[2][1], m[2][2]],
  ];
  const my = [
    [m[0][0], b[0], m[0][2]],
    [m[1][0], b[1], m[1][2]],
    [m[2][0], b[2], m[2][2]],
  ];
  const mz = [
    [m[0][0], m[0][1], b[0]],
    [m[1][0], m[1][1], b[1]],
    [m[2][0], m[2][1], b[2]],
  ];
  return [det3(mx) / d, det3(my) / d, det3(mz) / d];
}

function findCoeffs(
  v1: number[],
  v2: number[],
  v3: number[],
  target: number[]
): number[] | null {
  for (let r1 = 0; r1 < 7; r1++) {
    for (let r2 = r1 + 1; r2 < 7; r2++) {
      for (let r3 = r2 + 1; r3 < 7; r3++) {
        const m = [
          [v1[r1], v2[r1], v3[r1]],
          [v1[r2], v2[r2], v3[r2]],
          [v1[r3], v2[r3], v3[r3]],
        ];
        const b = [target[r1], target[r2], target[r3]];
        const sol = solve3(m, b);
        if (sol) {
          let ok = true;
          for (let i = 0; i < 7; i++) {
            const val = sol[0] * v1[i] + sol[1] * v2[i] + sol[2] * v3[i];
            if (Math.abs(val - target[i]) > 1e-6) {
              ok = false;
              break;
            }
          }
          if (ok) return sol.map((x) => Math.round(x));
        }
      }
    }
  }
  return null;
}

function solveKCoeffs(queries: PoolQuery[], targetVec: number[]): number[] | null {
  const k = queries.length;
  const A: number[][] = [];
  for (let r = 0; r < 7; r++) {
    const row: number[] = [];
    for (let c = 0; c < k; c++) {
      row.push(queries[c].vec[r]);
    }
    row.push(targetVec[r]);
    A.push(row);
  }

  let pivotRow = 0;
  const pivotCols: number[] = [];
  for (let col = 0; col < k && pivotRow < 7; col++) {
    let sel = pivotRow;
    while (sel < 7 && Math.abs(A[sel][col]) < 1e-9) sel++;
    if (sel === 7) continue;

    [A[pivotRow], A[sel]] = [A[sel], A[pivotRow]];

    const div = A[pivotRow][col];
    for (let c = 0; c <= k; c++) A[pivotRow][c] /= div;

    for (let r = 0; r < 7; r++) {
      if (r !== pivotRow && Math.abs(A[r][col]) > 1e-9) {
        const mult = A[r][col];
        for (let c = 0; c <= k; c++) {
          A[r][c] -= mult * A[pivotRow][c];
        }
      }
    }
    pivotCols.push(col);
    pivotRow++;
  }

  for (let r = pivotRow; r < 7; r++) {
    if (Math.abs(A[r][k]) > 1e-9) return null;
  }

  const freeCols: number[] = [];
  for (let c = 0; c < k; c++) {
    if (!pivotCols.includes(c)) freeCols.push(c);
  }

  const searchVals = [0, 1, -1, 2, -2, 3, -3];

  function evaluateFree(freeVals: number[]): number[] | null {
    const coeffs = new Array(k).fill(0);
    for (let j = 0; j < freeCols.length; j++) {
      coeffs[freeCols[j]] = freeVals[j];
    }
    for (let i = 0; i < pivotCols.length; i++) {
      const col = pivotCols[i];
      let val = A[i][k];
      for (let j = 0; j < freeCols.length; j++) {
        val -= A[i][freeCols[j]] * freeVals[j];
      }
      if (Math.abs(val - Math.round(val)) > 1e-6) return null;
      coeffs[col] = Math.round(val);
    }

    for (let r = 0; r < 7; r++) {
      let sum = 0;
      for (let c = 0; c < k; c++) sum += coeffs[c] * queries[c].vec[r];
      if (sum !== targetVec[r]) return null;
    }

    return coeffs;
  }

  if (freeCols.length === 0) {
    return evaluateFree([]);
  }

  const freeVals = new Array(freeCols.length).fill(0);
  function searchFree(fIdx: number): number[] | null {
    if (fIdx === freeCols.length) {
      return evaluateFree(freeVals);
    }
    for (const val of searchVals) {
      freeVals[fIdx] = val;
      const res = searchFree(fIdx + 1);
      if (res) return res;
    }
    return null;
  }

  return searchFree(0);
}

function usesAllWords(
  qOrQueries: PoolQuery | PoolQuery[],
  q2OrQt?: PoolQuery,
  q3?: PoolQuery,
  qtParam?: PoolQuery
): boolean {
  let queries: PoolQuery[] = [];
  let qt: PoolQuery;

  if (Array.isArray(qOrQueries)) {
    queries = qOrQueries;
    qt = q2OrQt!;
  } else {
    queries = [qOrQueries, q2OrQt!, q3!];
    qt = qtParam!;
  }

  const allQs = [...queries, qt];
  const covA = [0, 3, 4, 5].some((idx) => allQs.some((q) => q.vec[idx] === 1));
  const covB = [1, 3, 4, 6].some((idx) => allQs.some((q) => q.vec[idx] === 1));
  const covC = [2, 4, 5, 6].some((idx) => allQs.some((q) => q.vec[idx] === 1));

  const idA = allQs.some((q) => q.id.includes('A'));
  const idB = allQs.some((q) => q.id.includes('B'));
  const idC = allQs.some((q) => q.id.includes('C'));

  return covA && covB && covC && idA && idB && idC;
}

function getZoneIndex(z: string): number {
  return parseInt(z.slice(1), 10);
}

function getSortedZonesStr(zones: string[]): string {
  return zones
    .slice()
    .sort((a, b) => getZoneIndex(a) - getZoneIndex(b))
    .join(' + ');
}

function formatNCombination(
  items: { coeff: number; text: string }[]
): string {
  return items
    .map((item, idx) => {
      const c = item.coeff;
      const t = item.text;
      const absC = Math.abs(c);
      const nStr = `N(${t})`;
      const termStr = absC === 1 ? nStr : `${absC}·${nStr}`;

      if (idx === 0) {
        return c < 0 ? `−${termStr}` : termStr;
      } else {
        return c < 0 ? ` − ${termStr}` : ` + ${termStr}`;
      }
    })
    .join('');
}

function formatNumCombination(
  items: { coeff: number; val: number }[]
): string {
  return items
    .map((item, idx) => {
      const c = item.coeff;
      const v = item.val;
      const absC = Math.abs(c);
      const valStr = absC === 1 ? `${v}` : `${absC}·${v}`;

      if (idx === 0) {
        return c < 0 ? `−${valStr}` : valStr;
      } else {
        return c < 0 ? ` − ${valStr}` : ` + ${valStr}`;
      }
    })
    .join('');
}

function computeNumSteps(
  items: { coeff: number; val: number }[],
  ans: number
): string {
  const rawStr = formatNumCombination(items);

  const prodItems = items.map((item) => ({
    coeff: item.coeff < 0 ? -1 : 1,
    val: Math.abs(item.coeff * item.val),
  }));
  const prodStr = formatNumCombination(prodItems);

  let posSum = 0;
  let negSum = 0;
  for (const item of items) {
    const prod = item.coeff * item.val;
    if (prod > 0) posSum += prod;
    else if (prod < 0) negSum += Math.abs(prod);
  }

  let groupedStr = '';
  if (posSum > 0 && negSum > 0) {
    groupedStr = `${posSum} − ${negSum}`;
  } else if (posSum > 0) {
    groupedStr = `${posSum}`;
  } else {
    groupedStr = `−${negSum}`;
  }

  const ansStr = `${ans}`;

  const steps = [rawStr, prodStr, groupedStr, ansStr];
  const uniqueSteps: string[] = [];
  for (const s of steps) {
    if (
      s &&
      (uniqueSteps.length === 0 ||
        uniqueSteps[uniqueSteps.length - 1] !== s)
    ) {
      uniqueSteps.push(s);
    }
  }

  return uniqueSteps.join(' = ');
}

function formatQueryZoneLine(
  q: PoolQuery,
  c: number,
  a: string,
  b: string,
  cWord: string,
  textOverride?: string
): string {
  const zSorted = getSortedZonesStr(q.zones);
  const text = textOverride ?? q.getText(a, b, cWord);
  const absC = Math.abs(c);
  const nStr = `N(${text})`;

  let termName = '';
  if (c === 1) termName = nStr;
  else if (c === -1) termName = `−${nStr}`;
  else if (c > 1) termName = `${c}·${nStr}`;
  else termName = `−${absC}·${nStr}`;

  let expanded = '';
  const isMulti = q.zones.length > 1;
  if (c === 1) expanded = zSorted;
  else if (c === -1) expanded = isMulti ? `−(${zSorted})` : `−${zSorted}`;
  else if (c > 1) expanded = isMulti ? `${c}·(${zSorted})` : `${c}·${zSorted}`;
  else expanded = isMulti ? `−${absC}·(${zSorted})` : `−${absC}·${zSorted}`;

  return `   • ${termName} = ${expanded}`;
}

function formatZoneCombination(
  queries: PoolQuery[],
  coeffsList: number[]
): string {
  const zoneNet: Record<string, number> = {
    x1: 0,
    x2: 0,
    x3: 0,
    x4: 0,
    x5: 0,
    x6: 0,
    x7: 0,
  };

  for (let i = 0; i < queries.length; i++) {
    const q = queries[i];
    const c = coeffsList[i];
    for (const z of q.zones) {
      zoneNet[z] = (zoneNet[z] || 0) + c;
    }
  }

  const allZoneNames = ['x1', 'x2', 'x3', 'x4', 'x5', 'x6', 'x7'];
  const activeZones = allZoneNames.filter((z) => zoneNet[z] !== 0);

  return activeZones
    .map((z, idx) => {
      const c = zoneNet[z];
      const absC = Math.abs(c);
      const zTerm = absC === 1 ? z : `${absC}·${z}`;

      if (idx === 0) {
        return c < 0 ? `−${zTerm}` : zTerm;
      } else {
        return c < 0 ? ` − ${zTerm}` : ` + ${zTerm}`;
      }
    })
    .join('');
}

export const task8: TaskModule = {
  id: 8,
  title: 'Поисковые запросы в Интернете с логическими связками',
  description: 'Расчет количества найденных страниц по логическим связкам И (&) и ИЛИ (|).',
  topics: ['Поисковые запросы', 'Круги Эйлера'], // TODO: уточнить формулировки
  maxPoints: 1,

  generate: (difficulty: Difficulty, rng: RNG) => {
    const seed = Math.floor(rng.next() * 0x100000000);
    if (difficulty === 3) {
      // LEVEL 3: 3-circle Venn diagram / 4-6 queries or zero-intersection system
      const validThemeKeys = Object.keys(rawWords).filter((key) => {
        const words = getThemeWords(rawWords[key]);
        return words.length >= 3;
      });

      const themeKey = pickStable(validThemeKeys, seed, 'task8:theme:L3', (s) => s);
      const themeWords = getThemeWords(rawWords[themeKey]);

      const pickedWords = pickManyStable(themeWords, seed, `task8:word:L3:${themeKey}`, (s) => s, 3);
      const wordA = pickedWords[0];
      const wordB = pickedWords[1];
      const wordC = pickedWords[2];

      const rKind = rng.next();
      let kind: Task8L3Kind;
      if (rKind < L3_P_SC1) {
        kind = 'sc1';
      } else if (rKind < L3_P_SC1 + L3_P_SC2_SIMPLE) {
        kind = 'sc2simple';
      } else if (rKind < L3_P_SC1 + L3_P_SC2_SIMPLE + L3_P_SC2_EXPLICIT) {
        kind = 'sc2explicit';
      } else if (rKind < L3_P_SC1 + L3_P_SC2_SIMPLE + L3_P_SC2_EXPLICIT + L3_P_HIDDEN) {
        kind = 'sc2hidden';
      } else {
        kind = L3_P_COMPOSITE >= 0 ? 'sc2composite' : 'sc2composite';
      }

      let x1 = 0;
      let x2 = 0;
      let x3 = 0;
      let x4 = 0;
      let x5 = 0;
      let x6 = 0;
      let x7 = 0;

      let tableEntries: { query: string; count: number }[] = [];
      let askedQuery = '';
      let correctAnswerNumber = 0;
      let shortHint = '';
      let hint = '';

      if (kind === 'sc1') {
        // Scenario 1: target via linear combination of k (4..6) queries
        x1 = rng.int(20, 400);
        x2 = rng.int(20, 400);
        x3 = rng.int(20, 400);
        x4 = rng.int(20, 400);
        x5 = rng.int(20, 400);
        x6 = rng.int(20, 400);
        x7 = rng.int(20, 400);

        const zoneVals: Record<string, number> = { x1, x2, x3, x4, x5, x6, x7 };
        const pool = createPool(zoneVals, 3);
        const queryTextMap = buildQueryTextMap(pool, 3, seed, wordA, wordB, wordC);
        const textOf = (id: string): string => queryTextMap.get(id)!;

        const k = rng.pick([4, 5, 6]);
        const requireAllRows = k >= 5 ? rng.next() < L3_ALL_ROWS_PROB : true;

        let targetQuery: PoolQuery | null = null;
        let selectedQueries: PoolQuery[] = [];
        let coeffs: number[] = [];

        const shuffledTargets = rng.shuffle(pool);
        for (const tCandidate of shuffledTargets) {
          const tVal = tCandidate.calc();
          const candidates = pool.filter((q) => q.id !== tCandidate.id && q.calc() !== tVal);
          if (candidates.length < k) continue;
          for (let attempt = 0; attempt < 80; attempt++) {
            const subset = rng.shuffle(candidates).slice(0, k);
            if (requireAllRows && k >= 5 && matrixRank(subset.map((q) => q.vec)) !== k) {
              continue;
            }
            const cSol = solveKCoeffs(subset, tCandidate.vec);
            if (cSol) {
              const nonZeroCount = cSol.filter((c) => c !== 0).length;
              const minNz = requireAllRows && k >= 5 ? k : 4;
              const activeQueries = subset.filter((_, idx) => cSol[idx] !== 0);
              if (nonZeroCount >= minNz && usesAllWords(activeQueries, tCandidate)) {
                targetQuery = tCandidate;
                selectedQueries = subset;
                coeffs = cSol;
                break;
              }
            }
          }
          if (targetQuery) break;
        }

        if (!targetQuery) {
          const detFound = findDeterministicScenario1(pool, k, requireAllRows);
          if (!detFound) {
            throw new Error(`task8 L3 sc1: no valid combination found for seed ${seed}`);
          }
          targetQuery = detFound.targetQuery;
          selectedQueries = detFound.selectedQueries;
          coeffs = detFound.coeffs;
        }

        const tableOrder = rng.shuffle(selectedQueries.map((_, idx) => idx));
        const displayQueries = tableOrder.map((idx) => selectedQueries[idx]);
        const displayCoeffs = tableOrder.map((idx) => coeffs[idx]);

        tableEntries = displayQueries.map((q) => ({
          query: textOf(q.id),
          count: q.calc(),
        }));

        askedQuery = textOf(targetQuery.id);
        correctAnswerNumber = targetQuery.calc();

        const hasParens =
          askedQuery.includes('(') || tableEntries.some((e) => e.query.includes('('));
        const parensBlock = hasParens ? `${PARENS_HINT_SENTENCE}\n\n` : '';

        const introL3 =
          `Пусть A — множество страниц со словом «${wordA}», B — со словом «${wordB}», C — со словом «${wordC}».\n` +
          `Разобьём диаграмму на 7 зон: x1 — только A, x2 — только B, x3 — только C, x4 — A и B (без C), x5 — A и B и C (центр), x6 — A и C (без B), x7 — B и C (без A).\n\n`;

        const eqLines =
          `Составим систему уравнений по данным из таблицы:\n` +
          displayQueries
            .map(
              (q, idx) =>
                `   ${idx + 1}) N(${textOf(q.id)}) = ${getSortedZonesStr(q.zones)} = ${q.calc()}`
            )
            .join('\n') +
          `\n\n` +
          `Искомый запрос: N(${askedQuery}) = ${getSortedZonesStr(targetQuery.zones)}.\n\n`;

        const combo = displayQueries.map((q, idx) => ({
          q,
          coeff: displayCoeffs[idx],
        }));
        const orderedCombo = [
          ...combo.filter((c) => c.coeff > 0),
          ...combo.filter((c) => c.coeff < 0),
        ];

        const nItems = orderedCombo.map((item) => ({
          coeff: item.coeff,
          text: textOf(item.q.id),
        }));

        const numItems = orderedCombo.map((item) => ({
          coeff: item.coeff,
          val: item.q.calc(),
        }));

        const zoneLines = orderedCombo.map((item) =>
          formatQueryZoneLine(item.q, item.coeff, wordA, wordB, wordC, textOf(item.q.id))
        );
        const totalZoneStr = formatZoneCombination(
          orderedCombo.map((item) => item.q),
          orderedCombo.map((item) => item.coeff)
        );

        const solutionSteps =
          `Выразим искомый запрос как линейную комбинацию данных:\n` +
          `   N(${askedQuery}) = ${formatNCombination(nItems)}\n\n` +
          `Подставим значения из таблицы:\n` +
          `   N(${askedQuery}) = ${computeNumSteps(numItems, correctAnswerNumber)}\n\n` +
          `Проверка по зонам диаграммы:\n` +
          `${zoneLines.join('\n')}\n` +
          `   Итого по зонам: ${totalZoneStr} — это в точности зоны искомого запроса. ✓\n\n` +
          `Ответ: ${correctAnswerNumber}`;

        shortHint = `Запишите запросы через зоны x1..x7. Выразите N(${askedQuery}) через линейную комбинацию данных из таблицы.`;
        hint = introL3 + parensBlock + eqLines + solutionSteps;
      } else {
        // Scenario 2 variants: sc2simple, sc2explicit, sc2hidden, sc2composite
        const pairSpecs: ReadonlyArray<{
          zeroId: string;
          unionId: string;
          pId: string;
          qId: string;
          zeroIdx: number[];
        }> = [
          { zeroId: 'A_B', unionId: 'AorB', pId: 'A', qId: 'B', zeroIdx: [3, 4] },
          { zeroId: 'A_C', unionId: 'AorC', pId: 'A', qId: 'C', zeroIdx: [4, 5] },
          { zeroId: 'B_C', unionId: 'BorC', pId: 'B', qId: 'C', zeroIdx: [4, 6] },
        ];
        const compositeSpecs: ReadonlyArray<{ zeroId: string; zeroIdx: number[] }> = [
          { zeroId: 'A_BorC', zeroIdx: [3, 4, 5] },
          { zeroId: 'B_AorC', zeroIdx: [3, 4, 6] },
          { zeroId: 'C_AorB', zeroIdx: [4, 5, 6] },
        ];

        const makeZoneValsForZero = (zeroIdx: number[]): Record<string, number> => {
          const zSet = new Set(zeroIdx);
          const vals: Record<string, number> = {};
          for (let i = 0; i < 7; i++) {
            vals[ALL_ZONE_NAMES[i]] = zSet.has(i) ? 0 : rng.int(20, 400);
          }
          return vals;
        };

        const toZoneArr = (zv: Record<string, number>): number[] =>
          ALL_ZONE_NAMES.map((z) => zv[z]);

        let chosenZeroIdx: number[] = [];
        let chosenZeroId = '';
        let chosenHiddenInfo: { unionId: string; pId: string; qId: string } | null = null;
        let chosenTableIds: string[] = [];
        let chosenTargetId = '';
        let chosenZoneVals: Record<string, number> = {};
        let chosenSteps: Array<{ query: PoolQuery; zoneIdx: number }> = [];

        const dummyZV: Record<string, number> = { x1: 0, x2: 0, x3: 0, x4: 0, x5: 0, x6: 0, x7: 0 };
        const dummyPool = createPool(dummyZV, 3);
        const byIdDummy = (id: string): PoolQuery => dummyPool.find((q) => q.id === id)!;

        const validateConfig = (
          tableIds: string[],
          targetId: string,
          zeroIdx: number[],
          zoneVals: Record<string, number>,
          requireH3: boolean,
          requireNotInSpan: boolean
        ): Array<{ query: PoolQuery; zoneIdx: number }> | null => {
          const p = createPool(zoneVals, 3);
          const tQs = tableIds.map((id) => p.find((q) => q.id === id)!);
          const targetQ = p.find((q) => q.id === targetId)!;
          const rowVecs = tQs.map((q) => q.vec);
          const ansVal = targetQ.calc();
          if (ansVal === 0) return null;
          if (tQs.some((q) => q.calc() === ansVal)) return null;
          if (!passesH2Structural(rowVecs, targetQ.vec, zeroIdx)) return null;
          if (requireH3 && !passesH3(rowVecs, targetQ.vec)) return null;
          if (requireNotInSpan && isInLinearSpan(rowVecs, targetQ.vec)) return null;
          const steps = solveZonesSequentially(tQs, zeroIdx);
          if (!steps) return null;
          if (!passesH1(rowVecs, targetQ.vec, toZoneArr(zoneVals))) return null;
          return steps;
        };

        let foundSc2 = false;

        if (kind === 'sc2composite') {
          for (let attempt = 0; attempt < 300 && !foundSc2; attempt++) {
            const spec = rng.pick([...compositeSpecs]);
            const rowCands = dummyPool.filter(
              (q) => q.id !== spec.zeroId && q.vec.some((v, i) => v === 1 && !spec.zeroIdx.includes(i))
            );
            const other5 = rng.shuffle(rowCands).slice(0, 5);
            const tableIds = [spec.zeroId, ...other5.map((q) => q.id)];
            const tableIdSet = new Set(tableIds);
            const tVecs = tableIds.map((id) => byIdDummy(id).vec);

            // Filter structurally valid targets before rolling zones
            const structTargets = dummyPool.filter(
              (q) =>
                !tableIdSet.has(q.id) &&
                passesH2Structural(tVecs, q.vec, spec.zeroIdx) &&
                passesH3(tVecs, q.vec) &&
                solveZonesSequentially(tableIds.map(byIdDummy), spec.zeroIdx) !== null
            );
            if (structTargets.length === 0) continue;

            const targetQ = rng.pick(structTargets);
            const zv = makeZoneValsForZero(spec.zeroIdx);
            const steps = validateConfig(tableIds, targetQ.id, spec.zeroIdx, zv, true, false);
            if (steps) {
              chosenZeroIdx = spec.zeroIdx;
              chosenZeroId = spec.zeroId;
              chosenTableIds = tableIds;
              chosenTargetId = targetQ.id;
              chosenZoneVals = zv;
              chosenSteps = steps;
              foundSc2 = true;
            }
          }

          if (!foundSc2) {
            // Deterministic exhaustive fallback
            for (const spec of compositeSpecs) {
              if (foundSc2) break;
              const rowCands = dummyPool.filter(
                (q) => q.id !== spec.zeroId && q.vec.some((v, i) => v === 1 && !spec.zeroIdx.includes(i))
              );
              const combo: PoolQuery[] = [];
              const dfs = (start: number): boolean => {
                if (combo.length === 5) {
                  const tableIds = [spec.zeroId, ...combo.map((q) => q.id)];
                  const tSet = new Set(tableIds);
                  const tQsDummy = tableIds.map(byIdDummy);
                  if (!solveZonesSequentially(tQsDummy, spec.zeroIdx)) return false;
                  const tVecs = tQsDummy.map((q) => q.vec);
                  for (const cand of dummyPool) {
                    if (tSet.has(cand.id)) continue;
                    if (!passesH2Structural(tVecs, cand.vec, spec.zeroIdx)) continue;
                    if (!passesH3(tVecs, cand.vec)) continue;
                    const zv = makeZoneValsForZero(spec.zeroIdx);
                    for (let shift = 0; shift < 50; shift++) {
                      const steps = validateConfig(tableIds, cand.id, spec.zeroIdx, zv, true, false);
                      if (steps) {
                        chosenZeroIdx = spec.zeroIdx;
                        chosenZeroId = spec.zeroId;
                        chosenTableIds = tableIds;
                        chosenTargetId = cand.id;
                        chosenZoneVals = zv;
                        chosenSteps = steps;
                        foundSc2 = true;
                        return true;
                      }
                      const activeKey = ALL_ZONE_NAMES.find((z, i) => !spec.zeroIdx.includes(i))!;
                      zv[activeKey] += 1;
                    }
                  }
                  return false;
                }
                const need = 5 - combo.length;
                for (let i = start; i <= rowCands.length - need; i++) {
                  combo.push(rowCands[i]);
                  if (dfs(i + 1)) return true;
                  combo.pop();
                }
                return false;
              };
              dfs(0);
            }
          }
        } else {
          // sc2simple, sc2explicit, sc2hidden
          const canonicalAll = ['A', 'B', 'C', 'A_B', 'A_C', 'B_C'];
          const buildConfigsForPair = (
            spec: { zeroId: string; unionId: string; pId: string; qId: string; zeroIdx: number[] }
          ): { tableIds: string[]; targetIds: string[]; requireH3: boolean; requireNotInSpan: boolean } => {
            const otherPairs = pairSpecs.map((s) => s.zeroId).filter((id) => id !== spec.zeroId);
            if (kind === 'sc2simple') {
              const tableIds = ['A', 'B', 'C', ...otherPairs, spec.zeroId];
              const tableQs = tableIds.map(byIdDummy);
              const targetIds = filterScenario2Targets(dummyPool, tableQs, canonicalAll, spec.zeroId)
                .map((q) => q.id)
                .filter((id) => id !== 'AorBorC');
              return { tableIds, targetIds, requireH3: false, requireNotInSpan: false };
            }
            if (kind === 'sc2explicit') {
              const tableIds = ['A', 'B', 'C', ...otherPairs, spec.zeroId];
              return { tableIds, targetIds: ['AorBorC'], requireH3: true, requireNotInSpan: false };
            }
            // sc2hidden
            const tableIds = ['A', 'B', 'C', ...otherPairs, spec.unionId];
            const tableIdSet = new Set(tableIds);
            const tVecs = tableIds.map((id) => byIdDummy(id).vec);
            const targetIds = dummyPool
              .filter(
                (q) =>
                  !tableIdSet.has(q.id) &&
                  q.id !== spec.zeroId &&
                  passesH2Structural(tVecs, q.vec, spec.zeroIdx) &&
                  passesH3(tVecs, q.vec) &&
                  !isInLinearSpan(tVecs, q.vec)
              )
              .map((q) => q.id);
            return { tableIds, targetIds, requireH3: true, requireNotInSpan: true };
          };

          for (let attempt = 0; attempt < 300 && !foundSc2; attempt++) {
            const spec = rng.pick([...pairSpecs]);
            const cfg = buildConfigsForPair(spec);
            if (cfg.targetIds.length === 0) continue;
            const targetId = rng.pick(cfg.targetIds);
            const zv = makeZoneValsForZero(spec.zeroIdx);
            const steps = validateConfig(
              cfg.tableIds,
              targetId,
              spec.zeroIdx,
              zv,
              cfg.requireH3,
              cfg.requireNotInSpan
            );
            if (steps) {
              chosenZeroIdx = spec.zeroIdx;
              chosenZeroId = spec.zeroId;
              chosenHiddenInfo =
                kind === 'sc2hidden'
                  ? { unionId: spec.unionId, pId: spec.pId, qId: spec.qId }
                  : null;
              chosenTableIds = cfg.tableIds;
              chosenTargetId = targetId;
              chosenZoneVals = zv;
              chosenSteps = steps;
              foundSc2 = true;
            }
          }

          if (!foundSc2) {
            for (const spec of pairSpecs) {
              if (foundSc2) break;
              const cfg = buildConfigsForPair(spec);
              for (const targetId of cfg.targetIds) {
                const zv = makeZoneValsForZero(spec.zeroIdx);
                for (let shift = 0; shift < 50; shift++) {
                  const steps = validateConfig(
                    cfg.tableIds,
                    targetId,
                    spec.zeroIdx,
                    zv,
                    cfg.requireH3,
                    cfg.requireNotInSpan
                  );
                  if (steps) {
                    chosenZeroIdx = spec.zeroIdx;
                    chosenZeroId = spec.zeroId;
                    chosenHiddenInfo =
                      kind === 'sc2hidden'
                        ? { unionId: spec.unionId, pId: spec.pId, qId: spec.qId }
                        : null;
                    chosenTableIds = cfg.tableIds;
                    chosenTargetId = targetId;
                    chosenZoneVals = zv;
                    chosenSteps = steps;
                    foundSc2 = true;
                    break;
                  }
                  const activeKey = ALL_ZONE_NAMES.find((z, i) => !spec.zeroIdx.includes(i))!;
                  zv[activeKey] += 1;
                }
                if (foundSc2) break;
              }
            }
          }
        }

        if (!foundSc2) {
          throw new Error(`task8 L3 ${kind}: no valid configuration found for seed ${seed}`);
        }

        x1 = chosenZoneVals.x1;
        x2 = chosenZoneVals.x2;
        x3 = chosenZoneVals.x3;
        x4 = chosenZoneVals.x4;
        x5 = chosenZoneVals.x5;
        x6 = chosenZoneVals.x6;
        x7 = chosenZoneVals.x7;

        const pool = createPool(chosenZoneVals, 3);
        const queryTextMap = buildQueryTextMap(pool, 3, seed, wordA, wordB, wordC);
        const textOf = (id: string): string => queryTextMap.get(id)!;

        const tableQueries = chosenTableIds.map((id) => pool.find((q) => q.id === id)!);
        const targetQuery = pool.find((q) => q.id === chosenTargetId)!;
        const displayQueries = rng.shuffle(tableQueries);

        tableEntries = displayQueries.map((q) => ({
          query: textOf(q.id),
          count: q.calc(),
        }));

        askedQuery = textOf(targetQuery.id);
        correctAnswerNumber = targetQuery.calc();

        const hasParens =
          askedQuery.includes('(') || tableEntries.some((e) => e.query.includes('('));
        const parensBlock = hasParens ? `${PARENS_HINT_SENTENCE}\n\n` : '';

        const introL3 =
          `Пусть A — множество страниц со словом «${wordA}», B — со словом «${wordB}», C — со словом «${wordC}».\n` +
          `Разобьём диаграмму на 7 зон: x1 — только A, x2 — только B, x3 — только C, x4 — A и B (без C), x5 — A и B и C (центр), x6 — A и C (без B), x7 — B и C (без A).\n\n`;

        const eqLines =
          `Составим систему уравнений по данным из таблицы:\n` +
          displayQueries
            .map(
              (q, idx) =>
                `   ${idx + 1}) N(${textOf(q.id)}) = ${getSortedZonesStr(q.zones)} = ${q.calc()}`
            )
            .join('\n') +
          `\n\n` +
          `Искомый запрос: N(${askedQuery}) = ${getSortedZonesStr(targetQuery.zones)}.\n\n`;

        const zeroNames = chosenZeroIdx.map((i) => ALL_ZONE_NAMES[i]);
        const zeroZonesList =
          zeroNames.length === 2
            ? `${zeroNames[0]} и ${zeroNames[1]}`
            : zeroNames.join(', ');

        let zeroStep = '';
        if (chosenHiddenInfo) {
          const unionQ = pool.find((q) => q.id === chosenHiddenInfo!.unionId)!;
          const pQ = pool.find((q) => q.id === chosenHiddenInfo!.pId)!;
          const qQ = pool.find((q) => q.id === chosenHiddenInfo!.qId)!;
          zeroStep =
            `Сравним N(${textOf(unionQ.id)}) = N(${textOf(pQ.id)}) + N(${textOf(qQ.id)}): ` +
            `${unionQ.calc()} = ${pQ.calc()} + ${qQ.calc()}, значит, ` +
            `${textOf(pQ.id)} и ${textOf(qQ.id)} не пересекаются, ` +
            `N(${textOf(chosenZeroId)}) = 0, зоны ${zeroZonesList} равны 0.\n\n`;
        } else {
          zeroStep = `Из запроса N(${textOf(chosenZeroId)}) = 0 следует, что зоны ${zeroZonesList} равны 0.\n\n`;
        }

        const stepLines = chosenSteps.map((st) => {
          const q = pool.find((x) => x.id === st.query.id)!;
          const uName = ALL_ZONE_NAMES[st.zoneIdx];
          const eqVal = q.calc();
          const knownNonZero = q.zones
            .filter((z) => z !== uName && chosenZoneVals[z] !== 0)
            .sort((a, b) => getZoneIndex(a) - getZoneIndex(b));
          if (knownNonZero.length === 0) {
            return `   • Из N(${textOf(q.id)}) = ${getSortedZonesStr(q.zones)} = ${eqVal} следует ${uName} = ${eqVal}`;
          }
          const symSub = knownNonZero.join(' − ');
          const numSub = knownNonZero.map((z) => chosenZoneVals[z]).join(' − ');
          return `   • Из N(${textOf(q.id)}) = ${getSortedZonesStr(q.zones)} = ${eqVal} следует ${uName} = ${eqVal} − ${symSub} = ${eqVal} − ${numSub} = ${chosenZoneVals[uName]}`;
        });

        const zoneCalcText = `Найдём значения остальных зон из уравнений системы:\n${stepLines.join('\n')}\n\n`;

        const targetZonesSorted = targetQuery.zones
          .slice()
          .sort((a, b) => getZoneIndex(a) - getZoneIndex(b));
        const targetZonesStr = targetZonesSorted.join(' + ');
        const targetNumSumStr = targetZonesSorted.map((z) => chosenZoneVals[z]).join(' + ');

        const finalStep =
          `Искомый запрос: N(${askedQuery}) = ${targetZonesStr} = ${targetNumSumStr} = ${correctAnswerNumber}.\n\n` +
          `Ответ: ${correctAnswerNumber}`;

        const solutionSteps = zeroStep + zoneCalcText + finalStep;
        shortHint = chosenHiddenInfo
          ? `Запишите запросы через зоны x1..x7. Проверьте, не совпадает ли сумма двух отдельных запросов с их объединением — это обнуляет их пересечение. Найдите оставшиеся зоны и вычислите N(${askedQuery}).`
          : `Запишите запросы через зоны x1..x7. Запрос со значением 0 обнуляет соответствующие зоны. Найдите оставшиеся зоны и вычислите N(${askedQuery}).`;
        hint = introL3 + parensBlock + eqLines + solutionSteps;
      }

      const statement =
        `В таблице приведены запросы и количество страниц, которые нашел поисковый сервер по каждому запросу в некотором сегменте сети Интернет:\n\n` +
        tableEntries.map((e) => `${e.query}: ${e.count} тыс.`).join('\n') +
        '\n\n' +
        `Считается, что все запросы выполнялись практически одновременно, так что набор страниц, содержащих все искомые слова, не изменялся за время выполнения запросов.\n\n` +
        `Какое количество страниц (в тысячах) будет найдено по запросу «${askedQuery}»?`;

      return {
        isL2: true,
        kind,
        wordA,
        wordB,
        wordC,
        zones: {
          x1,
          x2,
          x3,
          x4,
          x5,
          x6,
          x7,
        },
        askedQuery,
        tableEntries,
        statement,
        correctAnswer: String(correctAnswerNumber),
        shortHint,
        hint,
      };
    }

    if (difficulty === 2) {
      // LEVEL 2: 3-circle Venn diagram / 3 queries dynamic generation with solvability check
      const validThemeKeys = Object.keys(rawWords).filter((key) => {
        const words = getThemeWords(rawWords[key]);
        return words.length >= 3;
      });

      const themeKey = pickStable(validThemeKeys, seed, 'task8:theme:L2', (s) => s);
      const themeWords = getThemeWords(rawWords[themeKey]);

      const pickedWords = pickManyStable(themeWords, seed, `task8:word:L2:${themeKey}`, (s) => s, 3);
      const wordA = pickedWords[0];
      const wordB = pickedWords[1];
      const wordC = pickedWords[2];

      // Generate 7 disjoint regions (positive integers 20..400) with rejection if answer equals any table count
      let x1 = 0;
      let x2 = 0;
      let x3 = 0;
      let x4 = 0;
      let x5 = 0;
      let x6 = 0;
      let x7 = 0;
      let zoneVals: Record<string, number> = { x1, x2, x3, x4, x5, x6, x7 };
      let pool: PoolQuery[] = [];
      let queryTextMap = new Map<string, string>();
      let textOf = (id: string): string => queryTextMap.get(id)!;
      let targetQuery: PoolQuery = null as unknown as PoolQuery;
      let displayQueries: PoolQuery[] = [];
      let displayCoeffs: number[] = [];

      for (let l2Attempt = 0; l2Attempt < 50; l2Attempt++) {
        x1 = rng.int(20, 400); // only A
        x2 = rng.int(20, 400); // only B
        x3 = rng.int(20, 400); // only C
        x4 = rng.int(20, 400); // A & B (no C)
        x5 = rng.int(20, 400); // center A & B & C
        x6 = rng.int(20, 400); // A & C (no B)
        x7 = rng.int(20, 400); // B & C (no A)

        zoneVals = { x1, x2, x3, x4, x5, x6, x7 };
        pool = createPool(zoneVals, 2);
        queryTextMap = buildQueryTextMap(pool, 2, seed, wordA, wordB, wordC);
        textOf = (id: string): string => queryTextMap.get(id)!;

        // Solvability search algorithm
        targetQuery = pool[0];
        let selectedTriplet: PoolQuery[] = [];
        let coeffs: number[] = [];

        // Try picking target and valid triplet
        const shuffledTargets = rng.shuffle(pool);
        let found = false;

        for (const tCandidate of shuffledTargets) {
          const candidates = pool.filter((q) => q.id !== tCandidate.id);
          const validTriplets: { triplet: PoolQuery[]; c: number[] }[] = [];

          for (let i = 0; i < candidates.length; i++) {
            for (let j = i + 1; j < candidates.length; j++) {
              for (let k = j + 1; k < candidates.length; k++) {
                const q1 = candidates[i];
                const q2 = candidates[j];
                const q3 = candidates[k];
                const cSol = findCoeffs(q1.vec, q2.vec, q3.vec, tCandidate.vec);
                if (cSol && usesAllWords(q1, q2, q3, tCandidate)) {
                  validTriplets.push({ triplet: [q1, q2, q3], c: cSol });
                }
              }
            }
          }

          if (validTriplets.length > 0) {
            const chosen = rng.pick(validTriplets);
            targetQuery = tCandidate;
            selectedTriplet = chosen.triplet;
            coeffs = chosen.c;
            found = true;
            break;
          }
        }

        if (!found) {
          // Fallback default
          targetQuery = pool.find((q) => q.id === 'A_B_C')!;
          selectedTriplet = [
            pool.find((q) => q.id === 'A_B')!,
            pool.find((q) => q.id === 'A_C')!,
            pool.find((q) => q.id === 'A_BorC')!,
          ];
          coeffs = [1, 1, -1];
        }

        // Randomize display order of the 3 table entries
        const tableOrder = rng.shuffle([0, 1, 2]);
        displayQueries = tableOrder.map((idx) => selectedTriplet[idx]);
        displayCoeffs = tableOrder.map((idx) => coeffs[idx]);

        const ansCandidate = targetQuery.calc();
        if (!displayQueries.some((q) => q.calc() === ansCandidate)) {
          break;
        }
      }

      while (displayQueries.some((q) => q.calc() === targetQuery.calc())) {
        x1 += 1;
        zoneVals = { x1, x2, x3, x4, x5, x6, x7 };
        pool = createPool(zoneVals, 2);
        targetQuery = pool.find((q) => q.id === targetQuery.id)!;
        displayQueries = displayQueries.map((dq) => pool.find((q) => q.id === dq.id)!);
      }

      const q1 = displayQueries[0];
      const q2 = displayQueries[1];
      const q3 = displayQueries[2];

      const val1 = q1.calc();
      const val2 = q2.calc();
      const val3 = q3.calc();
      const correctAnswerNumber = targetQuery.calc();

      const tableEntries = displayQueries.map((q) => ({
        query: textOf(q.id),
        count: q.calc(),
      }));

      const askedQuery = textOf(targetQuery.id);

      const hasParens =
        askedQuery.includes('(') || tableEntries.some((e) => e.query.includes('('));
      const parensBlock = hasParens ? `${PARENS_HINT_SENTENCE}\n\n` : '';

      const introL2 =
        `Пусть A — множество страниц со словом «${wordA}», B — со словом «${wordB}», C — со словом «${wordC}».\n` +
        `Разобьём диаграмму на 7 зон: x1 — только A, x2 — только B, x3 — только C, x4 — A и B (без C), x5 — A и B и C (центр), x6 — A и C (без B), x7 — B и C (без A).\n\n`;

      const eqLines =
        `Составим систему уравнений по данным из таблицы:\n` +
        `   1) N(${textOf(q1.id)}) = ${getSortedZonesStr(q1.zones)} = ${val1}\n` +
        `   2) N(${textOf(q2.id)}) = ${getSortedZonesStr(q2.zones)} = ${val2}\n` +
        `   3) N(${textOf(q3.id)}) = ${getSortedZonesStr(q3.zones)} = ${val3}\n\n` +
        `Искомый запрос: N(${askedQuery}) = ${getSortedZonesStr(targetQuery.zones)}.\n\n`;

      const items = [
        { q: q1, v: val1, c: displayCoeffs[0], idx: 1 },
        { q: q2, v: val2, c: displayCoeffs[1], idx: 2 },
        { q: q3, v: val3, c: displayCoeffs[2], idx: 3 },
      ];
      const posItems = items.filter((x) => x.c === 1);
      const negItems = items.filter((x) => x.c === -1);

      let solutionSteps = '';

      if (
        targetQuery.zones.length === 1 &&
        posItems.length === 2 &&
        negItems.length === 1 &&
        displayCoeffs.every((c) => c === 1 || c === -1)
      ) {
        const p1 = posItems[0];
        const p2 = posItems[1];
        const ng = negItems[0];

        const zTarget = targetQuery.zones[0];
        const zExtra1 = getSortedZonesStr(
          p1.q.zones.filter((z) => z !== zTarget)
        );
        const zExtra2 = getSortedZonesStr(
          p2.q.zones.filter((z) => z !== zTarget)
        );

        solutionSteps =
          `Выразим переменные из уравнений ${p1.idx}) и ${p2.idx}) через искомую ${zTarget}:\n` +
          `   • Из ${p1.idx}): ${zExtra1} = ${p1.v} − ${zTarget}\n` +
          `   • Из ${p2.idx}): ${zExtra2} = ${p2.v} − ${zTarget}\n\n` +
          `Подставим эти выражения в уравнение ${ng.idx}):\n` +
          `   (${p1.v} − ${zTarget}) + ${zTarget} + (${p2.v} − ${zTarget}) = ${ng.v}\n\n` +
          `Приведём подобные слагаемые:\n` +
          `   ${p1.v + p2.v} − ${zTarget} = ${ng.v}\n` +
          `   ${zTarget} = ${p1.v + p2.v} − ${ng.v} = ${correctAnswerNumber}\n\n` +
          `Ответ: ${correctAnswerNumber}`;
      } else {
        const combo = displayQueries.map((q, idx) => ({
          q,
          coeff: displayCoeffs[idx],
        }));
        const orderedCombo = [
          ...combo.filter((c) => c.coeff > 0),
          ...combo.filter((c) => c.coeff < 0),
        ];

        const nItems = orderedCombo.map((item) => ({
          coeff: item.coeff,
          text: textOf(item.q.id),
        }));

        const numItems = orderedCombo.map((item) => ({
          coeff: item.coeff,
          val: item.q.calc(),
        }));

        const zoneLines = orderedCombo.map((item) =>
          formatQueryZoneLine(item.q, item.coeff, wordA, wordB, wordC, textOf(item.q.id))
        );
        const totalZoneStr = formatZoneCombination(
          orderedCombo.map((item) => item.q),
          orderedCombo.map((item) => item.coeff)
        );

        solutionSteps =
          `Выразим искомый запрос как линейную комбинацию данных:\n` +
          `   N(${askedQuery}) = ${formatNCombination(nItems)}\n\n` +
          `Подставим значения из таблицы:\n` +
          `   N(${askedQuery}) = ${computeNumSteps(numItems, correctAnswerNumber)}\n\n` +
          `Проверка по зонам диаграммы:\n` +
          `${zoneLines.join('\n')}\n` +
          `   Итого по зонам: ${totalZoneStr} — это в точности зоны искомого запроса. ✓\n\n` +
          `Ответ: ${correctAnswerNumber}`;
      }

      const shortHint = `Запишите запросы через зоны x1..x7. Решите систему уравнений для нахождения N(${askedQuery}).`;
      const hint = introL2 + parensBlock + eqLines + solutionSteps;

      const statement =
        `В таблице приведены запросы и количество страниц, которые нашел поисковый сервер по каждому запросу в некотором сегменте сети Интернет:\n\n` +
        tableEntries.map((e) => `${e.query}: ${e.count} тыс.`).join('\n') +
        '\n\n' +
        `Считается, что все запросы выполнялись практически одновременно, так что набор страниц, содержащих все искомые слова, не изменялся за время выполнения запросов.\n\n` +
        `Какое количество страниц (в тысячах) будет найдено по запросу «${askedQuery}»?`;

      return {
        isL2: true,
        wordA,
        wordB,
        wordC,
        zones: {
          x1,
          x2,
          x3,
          x4,
          x5,
          x6,
          x7,
        },
        askedQuery,
        tableEntries,
        statement,
        correctAnswer: String(correctAnswerNumber),
        shortHint,
        hint,
      };
    }

    // LEVEL 1: 2-circle Venn diagram (default)
    // Select theme and word pair from rawWords
    const validThemeKeys = Object.keys(rawWords).filter((key) => {
      const words = getThemeWords(rawWords[key]);
      return words.length >= 2;
    });

    const themeKey = pickStable(validThemeKeys, seed, 'task8:theme:L1', (s) => s);
    const themeWords = getThemeWords(rawWords[themeKey]);

    const [wordA, wordB] = pickManyStable(themeWords, seed, `task8:word:L1:${themeKey}`, (s) => s, 2);

    // Generate values from disjoint regions (only_A, only_B, both)
    const onlyA = rng.int(50, 800);
    const onlyB = rng.int(50, 800);
    const both = rng.int(50, 800);

    // Calculate all 4 query values
    const valA = onlyA + both;
    const valB = onlyB + both;
    const valAnd = both;
    const valOr = onlyA + onlyB + both;

    const allQueries = [
      { id: 'or', query: `${wordA} | ${wordB}`, count: valOr },
      { id: 'and', query: `${wordA} & ${wordB}`, count: valAnd },
      { id: 'a', query: `${wordA}`, count: valA },
      { id: 'b', query: `${wordB}`, count: valB },
    ];

    // Select which of the 4 queries is asked in the question
    const askedIndex = rng.int(0, 3);
    const askedItem = allQueries[askedIndex];
    const tableEntries = allQueries.filter((_, idx) => idx !== askedIndex);

    // Build formula explanation step-by-step
    let shortHint = '';
    let step2Text = '';
    let step3Text = '';

    if (askedItem.id === 'or') {
      shortHint = `Используйте формулу объединения двух множеств:\nN(${wordA} | ${wordB}) = N(${wordA}) + N(${wordB}) − N(${wordA} & ${wordB}).`;
      step2Text = `N(${wordA}) = ${valA}, N(${wordB}) = ${valB}, N(${wordA} & ${wordB}) = ${valAnd}`;
      step3Text = `N(${wordA} | ${wordB}) = ${valA} + ${valB} − ${valAnd} = ${valA + valB} − ${valAnd}`;
    } else if (askedItem.id === 'and') {
      shortHint = `Выразите пересечение множеств из основной формулы:\nN(${wordA} & ${wordB}) = N(${wordA}) + N(${wordB}) − N(${wordA} | ${wordB}).`;
      step2Text = `N(${wordA}) = ${valA}, N(${wordB}) = ${valB}, N(${wordA} | ${wordB}) = ${valOr}`;
      step3Text = `N(${wordA} & ${wordB}) = ${valA} + ${valB} − ${valOr} = ${valA + valB} − ${valOr}`;
    } else if (askedItem.id === 'a') {
      shortHint = `Выразите количество страниц по запросу «${wordA}» из основной формулы:\nN(${wordA}) = N(${wordA} | ${wordB}) + N(${wordA} & ${wordB}) − N(${wordB}).`;
      step2Text = `N(${wordA} | ${wordB}) = ${valOr}, N(${wordA} & ${wordB}) = ${valAnd}, N(${wordB}) = ${valB}`;
      step3Text = `N(${wordA}) = ${valOr} + ${valAnd} − ${valB} = ${valOr + valAnd} − ${valB}`;
    } else {
      shortHint = `Выразите количество страниц по запросу «${wordB}» из основной формулы:\nN(${wordB}) = N(${wordA} | ${wordB}) + N(${wordA} & ${wordB}) − N(${wordA}).`;
      step2Text = `N(${wordA} | ${wordB}) = ${valOr}, N(${wordA} & ${wordB}) = ${valAnd}, N(${wordA}) = ${valA}`;
      step3Text = `N(${wordB}) = ${valOr} + ${valAnd} − ${valA} = ${valOr + valAnd} − ${valA}`;
    }

    const hint = `ПОЛНЫЙ ПОШАГОВЫЙ РАЗБОР:\n\n` +
      `Шаг 1. Формула включений-исключений для двух запросов (круги Эйлера):\n` +
      `   N(${wordA} | ${wordB}) = N(${wordA}) + N(${wordB}) − N(${wordA} & ${wordB})\n\n` +
      `Шаг 2. Данные из таблицы:\n` +
      `   ${step2Text}\n\n` +
      `Шаг 3. Вычисление искомого запроса («${askedItem.query}»):\n` +
      `   ${step3Text} = ${askedItem.count}\n\n` +
      `Проверка по областям диаграммы Эйлера-Венна:\n` +
      `   • Только «${wordA}»: ${onlyA} тыс.\n` +
      `   • Только «${wordB}»: ${onlyB} тыс.\n` +
      `   • Пересечение («${wordA} & ${wordB}»): ${both} тыс.\n` +
      `   • Итого «${wordA} | ${wordB}»: ${onlyA} + ${onlyB} + ${both} = ${valOr} тыс.\n\n` +
      `Правильный ответ: ${askedItem.count}`;

    const statement = `В таблице приведены запросы и количество страниц, которые нашел поисковый сервер по каждому запросу в некотором сегменте сети Интернет:\n\n` +
      tableEntries.map(e => `${e.query}: ${e.count} тыс.`).join('\n') + '\n\n' +
      `Считается, что все запросы выполнялись практически одновременно, так что набор страниц, содержащих все искомые слова, не изменялся за время выполнения запросов.\n\n` +
      `Какое количество страниц (в тысячах) будет найдено по запросу «${askedItem.query}»?`;

    return {
      wordA,
      wordB,
      onlyA,
      onlyB,
      both,
      valA,
      valB,
      valAnd,
      valOr,
      askedQuery: askedItem.query,
      tableEntries,
      statement,
      correctAnswer: String(askedItem.count),
      shortHint,
      hint,
    };
  },

  render: (taskData, state) => {
    return (
      <div className="space-y-4">
        {/* Task Statement Box */}
        <StatementBlock>
          <StatementText>
            В таблице приведены запросы и количество страниц, которые нашел поисковый сервер по каждому запросу в некотором сегменте сети Интернет:
          </StatementText>

          {/* Table */}
          <DataTable className="my-3 max-w-md">
            <thead>
              <tr>
                <Th className="text-left">Запрос</Th>
                <Th className="text-right">Количество страниц (тыс.)</Th>
              </tr>
            </thead>
            <tbody>
              {taskData.tableEntries?.map((row: any, idx: number) => (
                <tr key={idx} className="hover:bg-theme-bg/30">
                  <Td className="text-left font-mono font-semibold">
                    {row.query}
                  </Td>
                  <Td className="text-right font-mono font-bold text-blue-600 dark:text-blue-400">
                    {row.count}
                  </Td>
                </tr>
              ))}
            </tbody>
          </DataTable>

          <p className="text-xs text-theme-text-muted italic leading-relaxed">
            Считается, что все запросы выполнялись практически одновременно, так что набор страниц, содержащих все искомые слова, не изменялся за время выполнения запросов.
          </p>

          <StatementQuestion className="pt-2 border-t border-theme-statement-border/50">
            Какое количество страниц (в тысячах) будет найдено по запросу <span className="font-mono text-blue-700 dark:text-blue-300 font-extrabold">«{taskData.askedQuery}»</span>?
          </StatementQuestion>
        </StatementBlock>

        {/* Answer Input */}
        <AnswerField
          label="Ваш ответ (в тысячах):"
          value={state.userAnswer}
          onChange={(val) => state.setUserAnswer(val)}
          onEnter={() => {
            if (state.isSubmitted || state.isCheckDisabled || !state.onCheck) return;
            state.onCheck();
          }}
          disabled={state.isSubmitted}
          placeholder="Введите число…"
        />

        {/* Verification Result Feedback Overlay */}
        {state.isSubmitted && (
          <VerdictBox status={state.isCorrect ? 'correct' : 'wrong'}>
            {state.isCorrect ? (
              <span className="flex items-center space-x-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 animate-pulse"></span>
                <span>Верно! Ответ правильный.</span>
              </span>
            ) : (
              <div className="space-y-1">
                <span className="flex items-center space-x-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-600"></span>
                  <span>Неверно.</span>
                </span>
                <p className="text-[11px] font-medium opacity-95">
                  Правильный ответ: <AnswerChip>{taskData.correctAnswer}</AnswerChip>
                </p>
              </div>
            )}
          </VerdictBox>
        )}

        {/* Hints & Explanations */}
        {state.showHints && !state.isSubmitted && taskData.shortHint && (
          <HintBox>
            <strong className="font-bold block mb-1">💡 Подсказка:</strong>
            <p className="whitespace-pre-line leading-relaxed">{taskData.shortHint}</p>
          </HintBox>
        )}

        {state.isSubmitted && taskData.isL2 && (
          <SubBlock>
            <BlockLabel>Диаграмма Эйлера-Венна (7 областей):</BlockLabel>
            <div className="w-full overflow-x-auto py-2 flex justify-center items-center">
              <svg viewBox="0 0 500 420" className="w-full max-w-2xl h-auto select-none">
                {/* Word Labels */}
                <text x="120" y="45" textAnchor="end" className="font-extrabold text-sm fill-slate-900 dark:fill-slate-100">
                  A: «{taskData.wordA}»
                </text>
                <text x="380" y="45" textAnchor="start" className="font-extrabold text-sm fill-slate-900 dark:fill-slate-100">
                  B: «{taskData.wordB}»
                </text>
                <text x="250" y="395" textAnchor="middle" className="font-extrabold text-sm fill-slate-900 dark:fill-slate-100">
                  C: «{taskData.wordC}»
                </text>

                {/* 3 Circles */}
                <circle cx="180" cy="160" r="100" fill="none" className="stroke-indigo-500 dark:stroke-indigo-400 stroke-2" />
                <circle cx="320" cy="160" r="100" fill="none" className="stroke-indigo-500 dark:stroke-indigo-400 stroke-2" />
                <circle cx="250" cy="270" r="100" fill="none" className="stroke-indigo-500 dark:stroke-indigo-400 stroke-2" />

                {/* 7 Zone numbers */}
                <text x="130" y="135" textAnchor="middle" dominantBaseline="central" className="font-extrabold text-base fill-slate-900 dark:fill-slate-100">1</text>
                <text x="370" y="135" textAnchor="middle" dominantBaseline="central" className="font-extrabold text-base fill-slate-900 dark:fill-slate-100">2</text>
                <text x="250" y="330" textAnchor="middle" dominantBaseline="central" className="font-extrabold text-base fill-slate-900 dark:fill-slate-100">3</text>
                <text x="250" y="135" textAnchor="middle" dominantBaseline="central" className="font-extrabold text-base fill-slate-900 dark:fill-slate-100">4</text>
                <text x="250" y="195" textAnchor="middle" dominantBaseline="central" className="font-extrabold text-base fill-slate-900 dark:fill-slate-100">5</text>
                <text x="195" y="230" textAnchor="middle" dominantBaseline="central" className="font-extrabold text-base fill-slate-900 dark:fill-slate-100">6</text>
                <text x="305" y="230" textAnchor="middle" dominantBaseline="central" className="font-extrabold text-base fill-slate-900 dark:fill-slate-100">7</text>
              </svg>
            </div>
          </SubBlock>
        )}

        {state.isSubmitted && taskData.hint && (
          <div className="p-5 bg-theme-solution-bg border border-theme-solution-border text-sm text-theme-solution-text rounded-xl leading-relaxed whitespace-pre-line shadow-sm font-semibold">
            <strong className="block text-slate-900 dark:text-white font-extrabold text-base mb-2">📖 Подробный разбор:</strong>
            <div className="space-y-1">
              {taskData.hint}
            </div>
          </div>
        )}
      </div>
    );
  },

  check: (taskData, userAnswer) => {
    if (!userAnswer) return false;
    const cleanUser = userAnswer.trim().replace(/\s+/g, '');
    const cleanCorrect = String(taskData.correctAnswer).trim();
    return cleanUser === cleanCorrect;
  },
};
