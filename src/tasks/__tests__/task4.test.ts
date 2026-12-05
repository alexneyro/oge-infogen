import { describe, it, expect } from 'vitest';
import {
  task4,
  Task4Data,
  Task4Subtype,
  findAllPaths,
  shortestWalkLength,
  getFallbackTask,
  constraintsMatter,
  formatExtraEqualRoutesText,
  TASK4_MIN_VALID_ROUTES,
  TASK4_COMPETITOR_RATIO,
  TASK4_CONSTRAINT_MATTERS_SHARE,
} from '../task4';
import { Difficulty } from '../../types';
import { hashSeed, makeRng } from '../../utils/rng';

const SEEDS_COUNT = 200;

// Baseline L1 answers recorded from HEAD before Iteration 2 changes (seeds 1..50 via makeRng(1..50))
const HEAD_L1_ANSWERS_1_TO_50: string[] = [
  '7', '4', '6', '18', '15', '16', '17', '13', '10', '19',
  '5', '16', '10', '7', '8', '6', '16', '12', '20', '6',
  '16', '5', '20', '4', '6', '13', '9', '22', '13', '11',
  '11', '11', '29', '19', '5', '13', '20', '18', '4', '28',
  '17', '6', '17', '8', '18', '11', '10', '9', '12', '3',
];

/**
 * Independent shortest-walk solver over (vertex, mandatoryVisitedMask) via Bellman-Ford relaxation,
 * completely separate from task4's Dijkstra implementation.
 */
function independentShortestWalk(
  matrix: (number | null)[][],
  start: number,
  end: number,
  mandatoryIndices: number[],
  forbiddenIdx?: number
): number {
  const n = matrix.length;
  if (forbiddenIdx !== undefined && (start === forbiddenIdx || end === forbiddenIdx)) {
    return Infinity;
  }
  const k = mandatoryIndices.length;
  const fullMask = (1 << k) - 1;

  const maskOfNode = new Array<number>(n).fill(0);
  for (let i = 0; i < k; i++) {
    if (mandatoryIndices[i] === forbiddenIdx) return Infinity;
    maskOfNode[mandatoryIndices[i]] |= 1 << i;
  }

  const dist: number[][] = Array.from({ length: n }, () =>
    new Array<number>(1 << k).fill(Infinity)
  );
  dist[start][maskOfNode[start]] = 0;

  const maxSteps = n * (1 << k) + 2;
  for (let step = 0; step < maxSteps; step++) {
    let changed = false;
    for (let u = 0; u < n; u++) {
      if (u === forbiddenIdx) continue;
      for (let mask = 0; mask <= fullMask; mask++) {
        const curDist = dist[u][mask];
        if (!isFinite(curDist)) continue;
        for (let v = 0; v < n; v++) {
          if (v === forbiddenIdx) continue;
          const w = matrix[u][v];
          if (w === null) continue;
          const nextMask = mask | maskOfNode[v];
          const cand = curDist + w;
          if (cand < dist[v][nextMask]) {
            dist[v][nextMask] = cand;
            changed = true;
          }
        }
      }
    }
    if (!changed) break;
  }

  return dist[end][fullMask];
}

/**
 * Independent simple-paths enumeration (DFS) completely separate from task4.tsx.
 */
function independentSimplePaths(
  matrix: (number | null)[][],
  start: number,
  end: number
): Array<{ nodes: number[]; len: number }> {
  const n = matrix.length;
  const res: Array<{ nodes: number[]; len: number }> = [];
  const used = new Array<boolean>(n).fill(false);
  used[start] = true;

  function dfs(u: number, path: number[], len: number) {
    if (u === end) {
      res.push({ nodes: [...path], len });
      return;
    }
    for (let v = 0; v < n; v++) {
      if (!used[v] && matrix[u][v] !== null) {
        used[v] = true;
        path.push(v);
        dfs(v, path, len + matrix[u][v]!);
        path.pop();
        used[v] = false;
      }
    }
  }

  dfs(start, [start], 0);
  return res;
}

/**
 * Independent strict-greedy walk checker: only returns a route if at every step
 * the minimum edge weight to an unvisited vertex is strictly unique and reaches end.
 */
function independentStrictGreedy(
  matrix: (number | null)[][],
  start: number,
  end: number
): { nodes: number[]; len: number } | null {
  const n = matrix.length;
  const used = new Array<boolean>(n).fill(false);
  let cur = start;
  used[cur] = true;
  const nodes = [cur];
  let len = 0;

  while (cur !== end) {
    let minW = Infinity;
    const bestCandidates: number[] = [];
    for (let v = 0; v < n; v++) {
      if (!used[v] && matrix[cur][v] !== null) {
        const w = matrix[cur][v]!;
        if (w < minW) {
          minW = w;
          bestCandidates.length = 0;
          bestCandidates.push(v);
        } else if (w === minW) {
          bestCandidates.push(v);
        }
      }
    }
    if (bestCandidates.length !== 1) return null;
    const next = bestCandidates[0];
    used[next] = true;
    nodes.push(next);
    len += minW;
    cur = next;
  }

  return { nodes, len };
}

function verifyRouteSum(
  vertices: string[],
  matrix: (number | null)[][],
  routeNames: string[]
): number {
  let sum = 0;
  for (let i = 0; i < routeNames.length - 1; i++) {
    const u = vertices.indexOf(routeNames[i]);
    const v = vertices.indexOf(routeNames[i + 1]);
    expect(u).toBeGreaterThanOrEqual(0);
    expect(v).toBeGreaterThanOrEqual(0);
    const w = matrix[u][v];
    expect(w).not.toBeNull();
    sum += w!;
  }
  return sum;
}

function verifyTask4Item(data: Task4Data) {
  const startIdx = data.vertices.indexOf(data.startNode);
  const endIdx = data.vertices.indexOf(data.endNode);
  const mandatoryIndices = data.mandatoryNodes.map((v) => data.vertices.indexOf(v));
  const forbiddenIdx =
    data.forbiddenNode !== undefined ? data.vertices.indexOf(data.forbiddenNode) : undefined;

  expect(startIdx).toBeGreaterThanOrEqual(0);
  expect(endIdx).toBeGreaterThanOrEqual(0);
  expect(startIdx).not.toBe(endIdx);
  for (const m of mandatoryIndices) {
    expect(m).toBeGreaterThanOrEqual(0);
    expect(m).not.toBe(startIdx);
    expect(m).not.toBe(endIdx);
  }
  if (forbiddenIdx !== undefined) {
    expect(forbiddenIdx).toBeGreaterThanOrEqual(0);
    expect(forbiddenIdx).not.toBe(startIdx);
    expect(forbiddenIdx).not.toBe(endIdx);
    expect(mandatoryIndices).not.toContain(forbiddenIdx);
  }

  // (a) Independent shortest-walk verification (allowing repeated vertices/edges)
  const expectedWalkLen = independentShortestWalk(
    data.matrix,
    startIdx,
    endIdx,
    mandatoryIndices,
    forbiddenIdx
  );
  expect(isFinite(expectedWalkLen)).toBe(true);
  expect(Number(data.correctAnswer)).toBe(expectedWalkLen);
  expect(shortestWalkLength(data.matrix, startIdx, endIdx, mandatoryIndices, forbiddenIdx)).toBe(
    expectedWalkLen
  );

  // Independent simple paths verification
  const indepAll = independentSimplePaths(data.matrix, startIdx, endIdx);
  const indepValid = indepAll.filter(
    (p) =>
      (forbiddenIdx === undefined || !p.nodes.includes(forbiddenIdx)) &&
      mandatoryIndices.every((m) => p.nodes.includes(m))
  );
  expect(indepValid.length).toBeGreaterThan(0);
  const indepMinLen = Math.min(...indepValid.map((p) => p.len));
  expect(indepMinLen).toBe(Number(data.correctAnswer));

  // Route shown in explanation
  const routeMatch = data.explanation.match(/Маршрут:\s*([^\n]+)/);
  expect(routeMatch).not.toBeNull();
  const routeNodes = routeMatch![1].split('->').map((s) => s.trim());
  expect(routeNodes[0]).toBe(data.startNode);
  expect(routeNodes[routeNodes.length - 1]).toBe(data.endNode);
  for (const m of data.mandatoryNodes) {
    expect(routeNodes).toContain(m);
  }
  if (data.forbiddenNode) {
    expect(routeNodes).not.toContain(data.forbiddenNode);
  }
  expect(verifyRouteSum(data.vertices, data.matrix, routeNodes)).toBe(Number(data.correctAnswer));

  // Phrase & formatting checks (Part 4e & Part 3)
  expect(data.shortHint).not.toContain('маршуты');
  expect(data.explanation).not.toContain('маршуты');
  expect(data.explanation).not.toContain('длиннее на 0 км');
  expect(data.explanation).not.toMatch(/(?::|\()\s*\d+ = \d+ км/);
  expect(data.explanation).not.toContain('первой дороги');
  expect(data.shortHint).not.toContain('первой дороги');

  if (data.subtype === 'simple') {
    expect(data.questionText).not.toContain('проходящего через');
    expect(data.shortHint).not.toContain('обязательный');
    expect(data.shortHint).not.toContain('запрещённый');
  }
  if (data.mandatoryNodes.length > 0 && data.forbiddenNode) {
    expect(data.questionText).toContain('и не проходящего');
  }

  // Part 4b: If ШАГ 3 has "Без ограничений кратчайшим был бы", verify independently
  const unconstrainedMatch = data.explanation.match(
    /Без ограничений кратчайшим был бы маршрут ([^\n]+?) длиной (\d+) км/
  );
  if (unconstrainedMatch) {
    const uncRoute = unconstrainedMatch[1].split('->').map((s) => s.trim());
    const uncLen = Number(unconstrainedMatch[2]);
    expect(uncLen).toBeLessThan(Number(data.correctAnswer));
    expect(verifyRouteSum(data.vertices, data.matrix, uncRoute)).toBe(uncLen);
    expect(uncLen).toBe(Math.min(...indepAll.map((p) => p.len)));
    const violatesForbidden = data.forbiddenNode !== undefined && uncRoute.includes(data.forbiddenNode);
    const violatesMandatory = data.mandatoryNodes.some((m) => !uncRoute.includes(m));
    expect(violatesForbidden || violatesMandatory).toBe(true);
  }

  // Part 4c & 4d: Verify Section 3 traps
  const trapSectionMatch = data.explanation.match(
    /3\) Характерные маршруты-ловушки:\n([\s\S]*?)\n\nШАГ 3\./
  );
  if (data.subtype !== 'simple') {
    if (trapSectionMatch) {
      const trapLines = trapSectionMatch[1]
        .split('\n')
        .map((l) => l.trim())
        .filter((l) => l.startsWith('•'));
      expect(trapLines.length).toBeGreaterThanOrEqual(1);
      expect(trapLines.length).toBeLessThanOrEqual(2);
      const trapLens: number[] = [];
      for (const line of trapLines) {
        const m = line.match(/^•\s*([A-G](?:\s*->\s*[A-G])+)\s*\((?:[^()]*?=\s*)?(\d+)\s*км\):\s*НЕ ПОДХОДИТ/);
        expect(m).not.toBeNull();
        const tNodes = m![1].split('->').map((s) => s.trim());
        const tLen = Number(m![2]);
        // Simple path (no repeated vertices)
        expect(new Set(tNodes).size).toBe(tNodes.length);
        expect(tNodes[0]).toBe(data.startNode);
        expect(tNodes[tNodes.length - 1]).toBe(data.endNode);
        expect(verifyRouteSum(data.vertices, data.matrix, tNodes)).toBe(tLen);
        // Must violate at least one constraint
        const violatesF = data.forbiddenNode !== undefined && tNodes.includes(data.forbiddenNode);
        const violatesM = data.mandatoryNodes.some((mn) => !tNodes.includes(mn));
        expect(violatesF || violatesM).toBe(true);
        trapLens.push(tLen);
      }
      // Sorted ascending by length
      for (let i = 1; i < trapLens.length; i++) {
        expect(trapLens[i]).toBeGreaterThanOrEqual(trapLens[i - 1]);
      }
    }
  } else {
    // Simple subtype: greedy line appears IFF independentStrictGreedy succeeds and > answer
    const indepGreedy = independentStrictGreedy(data.matrix, startIdx, endIdx);
    const shouldShowGreedy = indepGreedy !== null && indepGreedy.len > Number(data.correctAnswer);
    if (shouldShowGreedy) {
      expect(trapSectionMatch).not.toBeNull();
      expect(trapSectionMatch![1]).toContain(
        'если на каждом шаге идти по самой короткой из доступных дорог'
      );
      expect(trapSectionMatch![1]).toContain(
        indepGreedy!.nodes.map((i) => data.vertices[i]).join(' -> ')
      );
    } else {
      expect(trapSectionMatch).toBeNull();
    }
  }

  // Selection rule on L2 and L3: >= TASK4_MIN_VALID_ROUTES valid simple routes & competitor <= 1.3 * minLen
  if (data.level === 2 || data.level === 3) {
    const minRoutes = TASK4_MIN_VALID_ROUTES[data.level];
    const ratio = TASK4_COMPETITOR_RATIO[data.level];
    expect(indepValid.length).toBeGreaterThanOrEqual(minRoutes);

    const sortedLengths = indepValid.map((p) => p.len).sort((a, b) => a - b);
    expect(sortedLengths[0]).toBe(Number(data.correctAnswer));
    expect(sortedLengths[1]).toBeLessThanOrEqual(sortedLengths[0] * ratio + 1e-9);
  }

  // check() verification
  expect(task4.check(data, data.correctAnswer)).toBe(true);
  expect(task4.check(data, String(Number(data.correctAnswer) + 1))).toBe(false);
}

describe('Task 4 generator, constraintsMatter & explanation suite', () => {
  it('shortestWalkLength finds shorter walk with repeated vertex than any simple path', () => {
    const matrix: (number | null)[][] = [
      [null, 1, 10, null],
      [1, null, 1, 1],
      [10, 1, null, 10],
      [null, 1, 10, null],
    ];
    expect(shortestWalkLength(matrix, 0, 3, [2])).toBe(4);
    expect(independentShortestWalk(matrix, 0, 3, [2])).toBe(4);
    expect(shortestWalkLength(matrix, 0, 3, [2], 1)).toBe(20);
    expect(independentShortestWalk(matrix, 0, 3, [2], 1)).toBe(20);
  });

  const dataByLevel: Record<Difficulty, Task4Data[]> = {
    1: [],
    2: [],
    3: [],
  };

  for (const level of [1, 2, 3] as Difficulty[]) {
    for (let i = 0; i < SEEDS_COUNT; i++) {
      const rng = makeRng(hashSeed(`task4-test-L${level}-seed-${i}`));
      dataByLevel[level].push(task4.generate(level, rng) as Task4Data);
    }
  }

  it('(a..e) All 200 seeds per level pass independent shortest-walk, route/trap/greedy/wording & L2/L3 rules', () => {
    for (const level of [1, 2, 3] as Difficulty[]) {
      for (const data of dataByLevel[level]) {
        verifyTask4Item(data);
      }
    }
  });

  it('(4a) constraintsMatter share on L2 and L3 is >= 0.85 overall and >= 0.80 per constrained subtype', () => {
    expect(TASK4_CONSTRAINT_MATTERS_SHARE[2]).toBe(0.9);
    expect(TASK4_CONSTRAINT_MATTERS_SHARE[3]).toBe(0.9);

    for (const level of [2, 3] as (2 | 3)[]) {
      const constrained = dataByLevel[level].filter((d) => d.subtype !== 'simple');
      const bySub: Record<string, { total: number; matter: number }> = {};
      let totalMatter = 0;

      for (const d of constrained) {
        const startIdx = d.vertices.indexOf(d.startNode);
        const endIdx = d.vertices.indexOf(d.endNode);
        const mandIdx = d.mandatoryNodes.map((v) => d.vertices.indexOf(v));
        const forbIdx =
          d.forbiddenNode !== undefined ? d.vertices.indexOf(d.forbiddenNode) : undefined;
        const m = constraintsMatter(d.matrix, startIdx, endIdx, mandIdx, forbIdx);
        bySub[d.subtype] = bySub[d.subtype] ?? { total: 0, matter: 0 };
        bySub[d.subtype].total++;
        if (m) {
          bySub[d.subtype].matter++;
          totalMatter++;
        }
      }

      const overallShare = totalMatter / constrained.length;
      expect(overallShare).toBeGreaterThanOrEqual(0.85);
      for (const sub of Object.keys(bySub)) {
        const subShare = bySub[sub].matter / bySub[sub].total;
        expect(subShare).toBeGreaterThanOrEqual(0.8);
      }
    }
  });

  it('(c, d) Subtypes match level rules (simple on L2, not on L3; combined forbidden on L3)', () => {
    const l1Subtypes = new Set(dataByLevel[1].map((d) => d.subtype));
    const l2Subtypes = new Set(dataByLevel[2].map((d) => d.subtype));
    const l3Subtypes = new Set(dataByLevel[3].map((d) => d.subtype));

    expect(l1Subtypes.has('simple')).toBe(true);
    expect(l1Subtypes.size).toBe(1);

    expect(l2Subtypes.has('simple')).toBe(true);
    expect(l2Subtypes.has('mandatory_1')).toBe(true);
    expect(l2Subtypes.has('forbidden_1')).toBe(true);

    expect(l3Subtypes.has('simple')).toBe(false);
    expect(l3Subtypes.has('mandatory_2')).toBe(true);
    expect(l3Subtypes.has('mandatory_1_forbidden_1')).toBe(true);
    expect(l3Subtypes.has('mandatory_2_forbidden_1')).toBe(true);
  });

  it('(4f) formatExtraEqualRoutesText pluralizes 1, 2, 4, 5, 11, 12, 21, 22 correctly', () => {
    expect(formatExtraEqualRoutesText(1)).toBe('Есть ещё один маршрут такой же длины.');
    expect(formatExtraEqualRoutesText(2)).toBe('Есть ещё 2 маршрута такой же длины.');
    expect(formatExtraEqualRoutesText(4)).toBe('Есть ещё 4 маршрута такой же длины.');
    expect(formatExtraEqualRoutesText(5)).toBe('Есть ещё 5 маршрутов такой же длины.');
    expect(formatExtraEqualRoutesText(11)).toBe('Есть ещё 11 маршрутов такой же длины.');
    expect(formatExtraEqualRoutesText(12)).toBe('Есть ещё 12 маршрутов такой же длины.');
    expect(formatExtraEqualRoutesText(21)).toBe('Есть ещё 21 маршрут такой же длины.');
    expect(formatExtraEqualRoutesText(22)).toBe('Есть ещё 22 маршрута такой же длины.');
  });

  it('(4g) getFallbackTask passes all rules including constraintsMatter on L2 and L3', () => {
    const cases: Array<[Difficulty, Task4Subtype]> = [
      [1, 'simple'],
      [2, 'simple'],
      [2, 'mandatory_1'],
      [2, 'forbidden_1'],
      [3, 'mandatory_2'],
      [3, 'mandatory_1_forbidden_1'],
      [3, 'mandatory_2_forbidden_1'],
    ];
    for (const [level, subtype] of cases) {
      const fb = getFallbackTask(level, subtype);
      expect(fb.level).toBe(level);
      expect(fb.subtype).toBe(subtype);
      verifyTask4Item(fb);

      if (subtype !== 'simple') {
        const startIdx = fb.vertices.indexOf(fb.startNode);
        const endIdx = fb.vertices.indexOf(fb.endNode);
        const mandIdx = fb.mandatoryNodes.map((v) => fb.vertices.indexOf(v));
        const forbIdx =
          fb.forbiddenNode !== undefined ? fb.vertices.indexOf(fb.forbiddenNode) : undefined;
        expect(constraintsMatter(fb.matrix, startIdx, endIdx, mandIdx, forbIdx)).toBe(true);
      }
    }
  });

  it('(4h) L1 answers for seeds 1..50 match HEAD baseline identically', () => {
    const actual = Array.from({ length: 50 }, (_, idx) => {
      const seed = idx + 1;
      return task4.generate(1, makeRng(seed)).correctAnswer;
    });
    expect(actual).toEqual(HEAD_L1_ANSWERS_1_TO_50);
  });

  it('(L1 unchanged) L1 still permits 2-route / no-1.3x-competitor graphs', () => {
    const l1HasTwoRoutesOrNoCloseCompetitor = dataByLevel[1].some((data) => {
      const allPaths = findAllPaths(
        data.matrix,
        data.vertices.indexOf(data.startNode),
        data.vertices.indexOf(data.endNode)
      );
      const sortedLens = allPaths.map((p) => p.totalLength).sort((a, b) => a - b);
      return allPaths.length === 2 || sortedLens[1] > sortedLens[0] * 1.3 + 1e-9;
    });
    expect(l1HasTwoRoutesOrNoCloseCompetitor).toBe(true);
  });
});
