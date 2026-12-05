import React from 'react';
import { TaskModule, Difficulty, TaskModuleState } from '../types';
import { RNG } from '../utils/rng';
import {
  StatementBlock,
  StatementText,
  StatementQuestion,
  SubBlock,
  BlockLabel,
  DataTable,
  Th,
  Td,
  AnswerField,
  AnswerChip,
  VerdictBox,
  HintBox,
} from '../components/task-ui';

export const CITIES = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];

export type Task4Subtype =
  | 'simple'
  | 'mandatory_1'
  | 'forbidden_1'
  | 'mandatory_2'
  | 'mandatory_1_forbidden_1'
  | 'mandatory_2_forbidden_1';

export const TASK4_SUBTYPE_SHARES: Record<Difficulty, Partial<Record<Task4Subtype, number>>> = {
  1: {
    simple: 1,
  },
  2: {
    simple: 0.25,
    mandatory_1: 0.5,
    forbidden_1: 0.25,
  },
  3: {
    mandatory_2: 0.45,
    mandatory_1_forbidden_1: 0.35,
    mandatory_2_forbidden_1: 0.2,
  },
};

export const TASK4_MIN_VALID_ROUTES: Record<2 | 3, number> = {
  2: 3,
  3: 3,
};

export const TASK4_COMPETITOR_RATIO: Record<2 | 3, number> = {
  2: 1.3,
  3: 1.3,
};

export const TASK4_CONSTRAINT_MATTERS_SHARE: Record<2 | 3, number> = {
  2: 0.9,
  3: 0.9,
};

function pickSubtypeForDifficulty(difficulty: Difficulty, rng: RNG): Task4Subtype {
  const shares = TASK4_SUBTYPE_SHARES[difficulty];
  const entries = Object.entries(shares) as [Task4Subtype, number][];
  const r = rng.next();
  let acc = 0;
  for (let i = 0; i < entries.length; i++) {
    acc += entries[i][1];
    if (r < acc || i === entries.length - 1) {
      return entries[i][0];
    }
  }
  return entries[0][0];
}

export interface PathResult {
  nodes: number[]; // Index of vertices, e.g. [0, 2, 4] -> A -> C -> E
  edges: number[]; // Edge weights, e.g. [5, 3]
  totalLength: number;
}

export interface Task4Data {
  level: Difficulty;
  subtype: Task4Subtype;
  vertices: string[];              // e.g. ['A', 'B', 'C', 'D', 'E', 'F']
  matrix: (number | null)[][];    // N x N adjacency matrix
  startNode: string;              // 'A'
  endNode: string;                // 'F'
  mandatoryNodes: string[];       // e.g. ['C'] or ['C', 'E']
  forbiddenNode?: string;         // e.g. 'D'
  correctAnswer: string;          // e.g. "14"
  statementIntro: string;
  questionText: string;
  shortHint: string;
  explanation: string;
}

/**
 * Finds ALL simple paths in a weighted graph from startNode to endNode.
 */
export function findAllPaths(
  matrix: (number | null)[][],
  startNode: number,
  endNode: number,
  forbiddenNode?: number
): PathResult[] {
  const n = matrix.length;
  const results: PathResult[] = [];

  function dfs(
    curr: number,
    visited: boolean[],
    currentNodes: number[],
    currentEdges: number[],
    currentLength: number
  ) {
    if (curr === endNode) {
      results.push({
        nodes: [...currentNodes],
        edges: [...currentEdges],
        totalLength: currentLength
      });
      return;
    }

    for (let next = 0; next < n; next++) {
      if (forbiddenNode !== undefined && next === forbiddenNode) continue;
      if (visited[next]) continue;
      const weight = matrix[curr][next];
      if (weight !== null) {
        visited[next] = true;
        currentNodes.push(next);
        currentEdges.push(weight);
        dfs(next, visited, currentNodes, currentEdges, currentLength + weight);
        currentNodes.pop();
        currentEdges.pop();
        visited[next] = false;
      }
    }
  }

  const visited = new Array(n).fill(false);
  visited[startNode] = true;
  if (forbiddenNode !== undefined) visited[forbiddenNode] = true;

  dfs(startNode, visited, [startNode], [], 0);
  return results;
}

/**
 * Finds the shortest walk (vertices and edges may repeat) from start to end
 * passing through all mandatoryIdx vertices and avoiding forbiddenIdx.
 */
export function findShortestWalk(
  matrix: (number | null)[][],
  start: number,
  end: number,
  mandatoryIdx: number[],
  forbiddenIdx?: number
): PathResult | null {
  const n = matrix.length;
  if (start < 0 || start >= n || end < 0 || end >= n) return null;
  if (forbiddenIdx !== undefined && (start === forbiddenIdx || end === forbiddenIdx)) {
    return null;
  }

  const k = mandatoryIdx.length;
  const mandatoryBit = new Array<number>(n).fill(0);
  for (let i = 0; i < k; i++) {
    const m = mandatoryIdx[i];
    if (m === forbiddenIdx || m < 0 || m >= n) return null;
    mandatoryBit[m] |= 1 << i;
  }

  const numMasks = 1 << k;
  const fullMask = numMasks - 1;
  const totalStates = n * numMasks;

  const dist = new Array<number>(totalStates).fill(Infinity);
  const visited = new Array<boolean>(totalStates).fill(false);
  const parentState = new Array<number>(totalStates).fill(-1);
  const parentEdge = new Array<number>(totalStates).fill(0);

  const encode = (node: number, mask: number) => node * numMasks + mask;

  const startState = encode(start, mandatoryBit[start]);
  dist[startState] = 0;

  for (let iter = 0; iter < totalStates; iter++) {
    let bestState = -1;
    let bestDist = Infinity;
    for (let s = 0; s < totalStates; s++) {
      if (!visited[s] && dist[s] < bestDist) {
        bestDist = dist[s];
        bestState = s;
      }
    }
    if (bestState === -1 || !isFinite(bestDist)) break;

    const currNode = Math.floor(bestState / numMasks);
    const currMask = bestState % numMasks;

    if (currNode === end && currMask === fullMask) {
      const nodes: number[] = [];
      const edges: number[] = [];
      let cur = bestState;
      while (cur !== -1) {
        nodes.push(Math.floor(cur / numMasks));
        if (parentState[cur] !== -1) {
          edges.push(parentEdge[cur]);
        }
        cur = parentState[cur];
      }
      nodes.reverse();
      edges.reverse();
      return { nodes, edges, totalLength: bestDist };
    }

    visited[bestState] = true;

    for (let next = 0; next < n; next++) {
      if (forbiddenIdx !== undefined && next === forbiddenIdx) continue;
      const w = matrix[currNode][next];
      if (w === null) continue;
      const nextMask = currMask | mandatoryBit[next];
      const nextState = encode(next, nextMask);
      const candDist = bestDist + w;
      if (candDist < dist[nextState]) {
        dist[nextState] = candDist;
        parentState[nextState] = bestState;
        parentEdge[nextState] = w;
      }
    }
  }

  return null;
}

/**
 * Computes shortest walk length via Dijkstra over (vertex, visitedMandatoryMask) states.
 * Vertices and edges may be repeated; forbiddenIdx cannot appear in the walk.
 */
export function shortestWalkLength(
  matrix: (number | null)[][],
  start: number,
  end: number,
  mandatoryIdx: number[],
  forbiddenIdx?: number
): number {
  const res = findShortestWalk(matrix, start, end, mandatoryIdx, forbiddenIdx);
  return res ? res.totalLength : Infinity;
}

/**
 * Computes standard greedy path from startNode to endNode by picking smallest unvisited edge at each step.
 */
export function getGreedyPath(
  matrix: (number | null)[][],
  startNode: number,
  endNode: number
): PathResult | null {
  const n = matrix.length;
  const visited = new Array(n).fill(false);
  const nodes = [startNode];
  const edges: number[] = [];
  let current = startNode;
  visited[current] = true;
  let totalLen = 0;

  while (current !== endNode) {
    let bestNext = -1;
    let minW = Infinity;

    for (let next = 0; next < n; next++) {
      if (!visited[next] && matrix[current][next] !== null) {
        const w = matrix[current][next]!;
        if (w < minW) {
          minW = w;
          bestNext = next;
        }
      }
    }

    if (bestNext === -1) return null; // Stuck

    visited[bestNext] = true;
    nodes.push(bestNext);
    edges.push(minW);
    totalLen += minW;
    current = bestNext;
  }

  return { nodes, edges, totalLength: totalLen };
}

/**
 * Computes greedy path from startNode to endNode ONLY if at every step
 * there is a unique minimum-weight edge to an unvisited vertex (no ties)
 * and the walk reaches endNode.
 */
export function getStrictGreedyPath(
  matrix: (number | null)[][],
  startNode: number,
  endNode: number
): PathResult | null {
  const n = matrix.length;
  const visited = new Array(n).fill(false);
  const nodes = [startNode];
  const edges: number[] = [];
  let current = startNode;
  visited[current] = true;
  let totalLen = 0;

  while (current !== endNode) {
    let bestNext = -1;
    let minW = Infinity;
    let minCount = 0;

    for (let next = 0; next < n; next++) {
      if (!visited[next] && matrix[current][next] !== null) {
        const w = matrix[current][next]!;
        if (w < minW) {
          minW = w;
          bestNext = next;
          minCount = 1;
        } else if (w === minW) {
          minCount++;
        }
      }
    }

    if (bestNext === -1 || minCount !== 1) return null;

    visited[bestNext] = true;
    nodes.push(bestNext);
    edges.push(minW);
    totalLen += minW;
    current = bestNext;
  }

  return { nodes, edges, totalLength: totalLen };
}

/**
 * Checks if path satisfies mandatory and forbidden constraints.
 */
export function isValidUnderConstraint(
  path: PathResult,
  mandatoryIndices: number[],
  forbiddenIdx?: number
): boolean {
  if (forbiddenIdx !== undefined && path.nodes.includes(forbiddenIdx)) {
    return false;
  }
  for (const m of mandatoryIndices) {
    if (!path.nodes.includes(m)) return false;
  }
  return true;
}

/**
 * Checks that EVERY constraint in C is strictly significant:
 * for each single constraint c in C, the shortest SIMPLE path satisfying C \ {c}
 * is strictly shorter than the answer satisfying all of C.
 */
export function constraintsMatter(
  matrix: (number | null)[][],
  startIdx: number,
  endIdx: number,
  mandatoryIndices: number[],
  forbiddenIdx?: number
): boolean {
  if (mandatoryIndices.length === 0 && forbiddenIdx === undefined) {
    return false;
  }

  const allUnfiltered = findAllPaths(matrix, startIdx, endIdx);
  const validPaths = allUnfiltered.filter(p =>
    isValidUnderConstraint(p, mandatoryIndices, forbiddenIdx)
  );
  if (validPaths.length === 0) return false;

  let answerLen = Infinity;
  for (const p of validPaths) {
    if (p.totalLength < answerLen) answerLen = p.totalLength;
  }

  for (const m of mandatoryIndices) {
    const restMandatory = mandatoryIndices.filter(x => x !== m);
    const pathsWithoutM = allUnfiltered.filter(p =>
      isValidUnderConstraint(p, restMandatory, forbiddenIdx)
    );
    if (pathsWithoutM.length === 0) return false;
    let minWithoutM = Infinity;
    for (const p of pathsWithoutM) {
      if (p.totalLength < minWithoutM) minWithoutM = p.totalLength;
    }
    if (!(minWithoutM < answerLen)) {
      return false;
    }
  }

  if (forbiddenIdx !== undefined) {
    const pathsWithoutForbidden = allUnfiltered.filter(p =>
      isValidUnderConstraint(p, mandatoryIndices, undefined)
    );
    if (pathsWithoutForbidden.length === 0) return false;
    let minWithoutForbidden = Infinity;
    for (const p of pathsWithoutForbidden) {
      if (p.totalLength < minWithoutForbidden) minWithoutForbidden = p.totalLength;
    }
    if (!(minWithoutForbidden < answerLen)) {
      return false;
    }
  }

  return true;
}

/**
 * Formats Russian pluralized message for additional optimal routes of equal length.
 */
export function formatExtraEqualRoutesText(count: number): string {
  if (count === 1) {
    return 'Есть ещё один маршрут такой же длины.';
  }
  const mod100 = count % 100;
  const mod10 = count % 10;
  let noun = 'маршрутов';
  if (mod100 < 11 || mod100 > 14) {
    if (mod10 === 1) noun = 'маршрут';
    else if (mod10 >= 2 && mod10 <= 4) noun = 'маршрута';
  }
  return `Есть ещё ${count} ${noun} такой же длины.`;
}

function describeConstraintViolation(
  pNodes: string[],
  mandatoryNodes: string[],
  forbiddenNode?: string
): string {
  const reasons: string[] = [];
  if (forbiddenNode && pNodes.includes(forbiddenNode)) {
    reasons.push(`проходит через запрещённый пункт ${forbiddenNode}`);
  }
  if (mandatoryNodes.length > 0) {
    const missing = mandatoryNodes.filter(m => !pNodes.includes(m));
    if (missing.length === 1) {
      reasons.push(`не проходит через обязательный пункт ${missing[0]}`);
    } else if (missing.length > 1) {
      reasons.push(`не проходит через обязательные пункты ${missing.join(' и ')}`);
    }
  }
  return reasons.length > 0 ? reasons.join(' и ') : 'не удовлетворяет ограничениям задачи';
}

/**
 * Builds step-by-step plain text explanation without Markdown/LaTeX/backticks/Python.
 * Shows optimal route, 3-5 closest valid competitors, and 1-2 key traps.
 */
function buildExplanation(
  vertices: string[],
  startNode: string,
  endNode: string,
  subtype: Task4Subtype,
  mandatoryNodes: string[],
  forbiddenNode: string | undefined,
  allPaths: PathResult[],
  validPaths: PathResult[],
  minLen: number,
  strictGreedyPath: PathResult | null,
  unfilteredPaths?: PathResult[]
): string {
  const lines: string[] = [];

  lines.push('ШАГ 1. УСЛОВИЕ И ОГРАНИЧЕНИЯ');
  lines.push(`Начальный пункт: ${startNode}.`);
  lines.push(`Конечный пункт: ${endNode}.`);

  if (subtype === 'mandatory_1') {
    lines.push(`Обязательный промежуточный пункт: ${mandatoryNodes[0]}.`);
  } else if (subtype === 'mandatory_2') {
    lines.push(`Обязательные промежуточные пункты: ${mandatoryNodes.join(' и ')} (в любом порядке).`);
  } else if (subtype === 'forbidden_1') {
    lines.push(`Запрещённый пункт (маршрут не должен проходить через него): ${forbiddenNode}.`);
  } else if (subtype === 'mandatory_1_forbidden_1') {
    lines.push(`Обязательный промежуточный пункт: ${mandatoryNodes[0]}.`);
    lines.push(`Запрещённый пункт (маршрут не должен проходить через него): ${forbiddenNode}.`);
  } else if (subtype === 'mandatory_2_forbidden_1') {
    lines.push(`Обязательные промежуточные пункты: ${mandatoryNodes.join(' и ')} (в любом порядке).`);
    lines.push(`Запрещённый пункт (маршрут не должен проходить через него): ${forbiddenNode}.`);
  } else {
    lines.push('Ограничения по промежуточным пунктам отсутствуют.');
  }
  lines.push('Передвигаться можно только по дорогам, длина которых указана в таблице.');
  lines.push('');

  lines.push('ШАГ 2. АНАЛИЗ КЛЮЧЕВЫХ МАРШРУТОВ');

  const routeKey = (p: PathResult) => p.nodes.join(',');
  const routeStr = (p: PathResult) => p.nodes.map(i => vertices[i]).join(' -> ');
  const formatLenExpr = (p: PathResult) =>
    p.edges.length <= 1 ? `${p.totalLength} км` : `${p.edges.join(' + ')} = ${p.totalLength} км`;

  const sortedValid = [...validPaths].sort(
    (a, b) => a.totalLength - b.totalLength || routeStr(a).localeCompare(routeStr(b))
  );
  const optimalPath = sortedValid[0];
  const equalBestCount = sortedValid.filter(p => p.totalLength === minLen).length - 1;

  lines.push('1) Кратчайший допустимый маршрут:');
  lines.push(`   Маршрут: ${routeStr(optimalPath)}`);
  lines.push(`   Длина: ${formatLenExpr(optimalPath)}.`);
  if (equalBestCount > 0) {
    lines.push(`   ${formatExtraEqualRoutesText(equalBestCount)}`);
  }
  lines.push('');

  // 3 closest valid competing routes
  const competitors = sortedValid.slice(1, 4);
  if (competitors.length > 0) {
    lines.push('2) Ближайшие конкурирующие допустимые маршруты:');
    competitors.forEach((p) => {
      const diff = p.totalLength - minLen;
      const diffText = diff === 0 ? 'такой же длины' : `длиннее на ${diff} км`;
      lines.push(`   • ${routeStr(p)}: ${formatLenExpr(p)} (${diffText}).`);
    });
    lines.push('');
  }

  const hasConstraints = subtype !== 'simple';
  if (hasConstraints) {
    // Only simple routes violating constraints, sorted strictly ascending by length
    const validKeys = new Set(validPaths.map(routeKey));
    const poolForInvalid = unfilteredPaths ?? allPaths;
    const seenInvalid = new Set<string>();
    const invalidPaths = poolForInvalid
      .filter(p => {
        const key = routeKey(p);
        if (validKeys.has(key) || seenInvalid.has(key)) return false;
        seenInvalid.add(key);
        return true;
      })
      .sort((a, b) => a.totalLength - b.totalLength || routeStr(a).localeCompare(routeStr(b)));

    const trapsToShow = invalidPaths.slice(0, 2);
    if (trapsToShow.length > 0) {
      lines.push('3) Характерные маршруты-ловушки:');
      trapsToShow.forEach((p) => {
        const pNodes = p.nodes.map(i => vertices[i]);
        const reason = describeConstraintViolation(pNodes, mandatoryNodes, forbiddenNode);
        lines.push(`   • ${routeStr(p)} (${formatLenExpr(p)}): НЕ ПОДХОДИТ (${reason}).`);
      });
      lines.push('');
    }
  } else if (strictGreedyPath && strictGreedyPath.totalLength > minLen) {
    lines.push('3) Характерные маршруты-ловушки:');
    lines.push(
      `   • ${routeStr(strictGreedyPath)} (${formatLenExpr(strictGreedyPath)}): если на каждом шаге идти по самой короткой из доступных дорог (не возвращаясь в посещённые пункты), получится именно этот маршрут; он длиннее кратчайшего на ${strictGreedyPath.totalLength - minLen} км.`
    );
    lines.push('');
  }

  lines.push('ШАГ 3. ИТОГОВЫЙ ВЫВОД');
  if (hasConstraints) {
    const poolUnfiltered = unfilteredPaths ?? allPaths;
    let unconstrainedMinLen = Infinity;
    for (const p of poolUnfiltered) {
      if (p.totalLength < unconstrainedMinLen) unconstrainedMinLen = p.totalLength;
    }

    if (unconstrainedMinLen < minLen) {
      const bestUnfiltered = poolUnfiltered
        .filter(p => p.totalLength === unconstrainedMinLen)
        .sort((a, b) => routeStr(a).localeCompare(routeStr(b)))[0];
      const bestNodes = bestUnfiltered.nodes.map(i => vertices[i]);
      const reason = describeConstraintViolation(bestNodes, mandatoryNodes, forbiddenNode);
      lines.push(
        `Без ограничений кратчайшим был бы маршрут ${routeStr(bestUnfiltered)} длиной ${bestUnfiltered.totalLength} км, но он ${reason}. Поэтому с учётом ограничений ответ — ${minLen} км.`
      );
    } else {
      lines.push('Ограничения в этом задании не меняют ответ: кратчайший маршрут и так их выполняет.');
    }
  } else {
    lines.push(`Минимальная длина кратчайшего пути с учётом всех условий: ${minLen} км.`);
  }
  lines.push(`Ответ: ${minLen}.`);

  return lines.join('\n');
}

/**
 * Helper to construct fallback templates if random generator misses constraints after many attempts.
 */
export function getFallbackTask(difficulty: Difficulty, subtype?: Task4Subtype): Task4Data {
  if (difficulty === 1) {
    const vertices = ['A', 'B', 'C', 'D', 'E'];
    const matrix: (number | null)[][] = [
      [null, 3, 4, null, null],
      [3, null, 1, 5, null],
      [4, 1, null, 2, 6],
      [null, 5, 2, null, 3],
      [null, null, 6, 3, null]
    ];
    const allPaths = findAllPaths(matrix, 0, 4);
    const minLen = 9; // A -> C -> D -> E = 4 + 2 + 3 = 9
    const validPaths = allPaths;

    const explanation = buildExplanation(
      vertices, 'A', 'E', 'simple', [], undefined,
      allPaths, validPaths, minLen, getStrictGreedyPath(matrix, 0, 4)
    );

    return {
      level: 1,
      subtype: 'simple',
      vertices,
      matrix,
      startNode: 'A',
      endNode: 'E',
      mandatoryNodes: [],
      correctAnswer: String(minLen),
      statementIntro: 'Между населёнными пунктами A, B, C, D, E построены дороги, протяжённость которых (в километрах) приведена в таблице. Отсутствие числа в таблице означает, что прямой дороги между пунктами нет.',
      questionText: 'Найдите длину кратчайшего пути между пунктами A и E. Передвигаться можно только по дорогам, протяжённость которых указана в таблице.',
      shortHint: '• Постройте дерево путей от начального пункта A к конечному пункту E.\n• Посчитайте сумму расстояний для каждого возможного маршрута.\n• Выберите наименьшее итоговое число.',
      explanation
    };
  }

  if (difficulty === 2) {
    const chosenSub: Task4Subtype =
      subtype === 'simple' || subtype === 'forbidden_1' || subtype === 'mandatory_1'
        ? subtype
        : 'mandatory_1';

    if (chosenSub === 'simple') {
      const vertices = ['A', 'B', 'C', 'D', 'E', 'F'];
      const matrix: (number | null)[][] = [
        [null, 2, 4, null, null, null],
        [2, null, null, 6, null, null],
        [4, null, null, 2, 3, null],
        [null, 6, 2, null, 4, 2],
        [null, null, 3, 4, null, 5],
        [null, null, null, 2, 5, null]
      ];
      const allPaths = findAllPaths(matrix, 0, 5);
      const minLen = 8; // A -> C -> D -> F = 4 + 2 + 2 = 8
      const strictGreedy = getStrictGreedyPath(matrix, 0, 5); // A -> B -> D -> F = 2 + 6 + 2 = 10

      const explanation = buildExplanation(
        vertices, 'A', 'F', 'simple', [], undefined,
        allPaths, allPaths, minLen, strictGreedy
      );

      return {
        level: 2,
        subtype: 'simple',
        vertices,
        matrix,
        startNode: 'A',
        endNode: 'F',
        mandatoryNodes: [],
        correctAnswer: String(minLen),
        statementIntro: 'Между населёнными пунктами A, B, C, D, E, F построены дороги, протяжённость которых (в километрах) приведена в таблице. Отсутствие числа в таблице означает, что прямой дороги между пунктами нет.',
        questionText: 'Найдите длину кратчайшего пути между пунктами A и F. Передвигаться можно только по дорогам, протяжённость которых указана в таблице.',
        shortHint: '• Выпишите все возможные маршруты от начального пункта A к конечному пункту F.\n• Внимание: выбор на каждом шаге самой короткой из доступных дорог не всегда даёт кратчайший итоговый маршрут.\n• Сложите расстояния на каждом звене пути и выберите минимальную итоговую сумму.',
        explanation
      };
    }

    if (chosenSub === 'forbidden_1') {
      const vertices = ['A', 'B', 'C', 'D', 'E', 'F'];
      const matrix: (number | null)[][] = [
        [null, 2, 4, null, null, null],
        [2, null, null, 3, null, 3],
        [4, null, null, 3, 2, null],
        [null, 3, 3, null, 2, 4],
        [null, null, 2, 2, null, 3],
        [null, 3, null, 4, 3, null]
      ];
      const unfilteredPaths = findAllPaths(matrix, 0, 5);
      const allPaths = findAllPaths(matrix, 0, 5, 1);
      const minLen = 9; // A -> C -> E -> F = 4 + 2 + 3 = 9

      const explanation = buildExplanation(
        vertices, 'A', 'F', 'forbidden_1', [], 'B',
        allPaths, allPaths, minLen, null, unfilteredPaths
      );

      return {
        level: 2,
        subtype: 'forbidden_1',
        vertices,
        matrix,
        startNode: 'A',
        endNode: 'F',
        mandatoryNodes: [],
        forbiddenNode: 'B',
        correctAnswer: String(minLen),
        statementIntro: 'Между населёнными пунктами A, B, C, D, E, F построены дороги, протяжённость которых (в километрах) приведена в таблице. Отсутствие числа в таблице означает, что прямой дороги между пунктами нет.',
        questionText: 'Найдите длину кратчайшего пути между пунктами A и F, не проходящего через пункт B. Передвигаться можно только по дорогам, протяжённость которых указана в таблице.',
        shortHint: '• Выпишите все возможные маршруты от начального пункта A к конечному пункту F.\n• Внимание: маршруты, проходящие через пункт B, использовать нельзя!\n• Сложите расстояния на каждом звене допустимого пути и выберите минимальную сумму.',
        explanation
      };
    }

    const vertices = ['A', 'B', 'C', 'D', 'E', 'F'];
    const matrix: (number | null)[][] = [
      [null, 2, 6, 5, null, null],
      [2, null, null, null, 4, null],
      [6, null, null, 2, null, 4],
      [5, null, 2, null, 4, null],
      [null, 4, null, 4, null, 3],
      [null, null, 4, null, 3, null]
    ];
    const allPaths = findAllPaths(matrix, 0, 5);
    const validPaths = allPaths.filter(p => p.nodes.includes(2));
    const minLen = 10; // A -> C -> F = 6 + 4 = 10

    const explanation = buildExplanation(
      vertices, 'A', 'F', 'mandatory_1', ['C'], undefined,
      allPaths, validPaths, minLen, null, allPaths
    );

    return {
      level: 2,
      subtype: 'mandatory_1',
      vertices,
      matrix,
      startNode: 'A',
      endNode: 'F',
      mandatoryNodes: ['C'],
      correctAnswer: String(minLen),
      statementIntro: 'Между населёнными пунктами A, B, C, D, E, F построены дороги, протяжённость которых (в километрах) приведена в таблице. Отсутствие числа в таблице означает, что прямой дороги между пунктами нет.',
      questionText: 'Найдите длину кратчайшего пути между пунктами A и F, проходящего через пункт C. Передвигаться можно только по дорогам, протяжённость которых указана в таблице.',
      shortHint: '• Выпишите из таблицы все возможные варианты движения из A в F.\n• Засчитывайте только те маршруты, которые обязательно проходят через пункт C.\n• Обратите внимание: короткий путь A-B-E-F пропускает пункт C и является ловушкой!',
      explanation
    };
  }

  // Difficulty 3 fallback
  const chosenSub3: Task4Subtype =
    subtype === 'mandatory_1_forbidden_1' || subtype === 'mandatory_2_forbidden_1' || subtype === 'mandatory_2'
      ? subtype
      : 'mandatory_2';

  if (chosenSub3 === 'mandatory_1_forbidden_1') {
    const vertices = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
    const matrix: (number | null)[][] = [
      [null, 2, 5, 1, null, null, null],
      [2, null, 4, null, 3, null, null],
      [5, 4, null, 2, 4, null, 6],
      [1, null, 2, null, null, null, 3],
      [null, 3, 4, null, null, 2, 3],
      [null, null, null, null, 2, null, 4],
      [null, null, 6, 3, 3, 4, null]
    ];
    const unfilteredPaths = findAllPaths(matrix, 0, 6);
    const allPaths = findAllPaths(matrix, 0, 6, 3);
    const validPaths = allPaths.filter(p => p.nodes.includes(2));
    const minLen = 11; // A -> C -> G = 5 + 6 = 11

    const explanation = buildExplanation(
      vertices, 'A', 'G', 'mandatory_1_forbidden_1', ['C'], 'D',
      allPaths, validPaths, minLen, null, unfilteredPaths
    );

    return {
      level: 3,
      subtype: 'mandatory_1_forbidden_1',
      vertices,
      matrix,
      startNode: 'A',
      endNode: 'G',
      mandatoryNodes: ['C'],
      forbiddenNode: 'D',
      correctAnswer: String(minLen),
      statementIntro: 'Между населёнными пунктами A, B, C, D, E, F, G построены дороги, протяжённость которых (в километрах) приведена в таблице. Отсутствие числа в таблице означает, что прямой дороги между пунктами нет.',
      questionText: 'Найдите длину кратчайшего пути между пунктами A и G, проходящего через пункт C и не проходящего через пункт D. Передвигаться можно только по дорогам, протяжённость которых указана в таблице.',
      shortHint: '• Выпишите возможные маршруты от A к G.\n• Засчитывайте только маршруты, которые проходят через обязательный пункт C и не заходят в запрещённый пункт D.\n• Сложите длины дорог и выберите минимальную итоговую сумму.',
      explanation
    };
  }

  if (chosenSub3 === 'mandatory_2_forbidden_1') {
    const vertices = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
    const matrix: (number | null)[][] = [
      [null, 3, 5, 2, null, null, null],
      [3, null, 3, null, 4, null, null],
      [5, 3, null, 2, 3, null, 5],
      [2, null, 2, null, 2, null, 2],
      [null, 4, 3, 2, null, 2, 4],
      [null, null, null, null, 2, null, 3],
      [null, null, 5, 2, 4, 3, null]
    ];
    const unfilteredPaths = findAllPaths(matrix, 0, 6);
    const allPaths = findAllPaths(matrix, 0, 6, 3);
    const validPaths = allPaths.filter(p => p.nodes.includes(2) && p.nodes.includes(4));
    const minLen = 12; // A -> C -> E -> G = 5 + 3 + 4 = 12

    const explanation = buildExplanation(
      vertices, 'A', 'G', 'mandatory_2_forbidden_1', ['C', 'E'], 'D',
      allPaths, validPaths, minLen, null, unfilteredPaths
    );

    return {
      level: 3,
      subtype: 'mandatory_2_forbidden_1',
      vertices,
      matrix,
      startNode: 'A',
      endNode: 'G',
      mandatoryNodes: ['C', 'E'],
      forbiddenNode: 'D',
      correctAnswer: String(minLen),
      statementIntro: 'Между населёнными пунктами A, B, C, D, E, F, G построены дороги, протяжённость которых (в километрах) приведена в таблице. Отсутствие числа в таблице означает, что прямой дороги между пунктами нет.',
      questionText: 'Найдите длину кратчайшего пути между пунктами A и G, проходящего через пункты C и E (в любом порядке) и не проходящего через пункт D. Передвигаться можно только по дорогам, протяжённость которых указана в таблице.',
      shortHint: '• Выпишите возможные маршруты от A к G.\n• Убедитесь, что маршрут проходит через ОБА обязательных пункта (C и E) и не проходит через запрещённый пункт D.\n• Сложите длины дорог и выберите минимальную итоговую сумму.',
      explanation
    };
  }

  const vertices = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
  const matrix: (number | null)[][] = [
    [null, 2, 4, 2, null, null, null],
    [2, null, 2, null, null, null, null],
    [4, 2, null, 3, 3, null, 4],
    [2, null, 3, null, 2, null, 3],
    [null, null, 3, 2, null, 2, 4],
    [null, null, null, null, 2, null, 3],
    [null, null, 4, 3, 4, 3, null]
  ];
  const allPaths = findAllPaths(matrix, 0, 6);
  const validPaths = allPaths.filter(p => p.nodes.includes(2) && p.nodes.includes(4));
  const minLen = 11; // A -> C -> E -> G = 4 + 3 + 4 = 11 OR A -> D -> E -> C -> G = 2 + 2 + 3 + 4 = 11

  const explanation = buildExplanation(
    vertices, 'A', 'G', 'mandatory_2', ['C', 'E'], undefined,
    allPaths, validPaths, minLen, null, allPaths
  );

  return {
    level: 3,
    subtype: 'mandatory_2',
    vertices,
    matrix,
    startNode: 'A',
    endNode: 'G',
    mandatoryNodes: ['C', 'E'],
    correctAnswer: String(minLen),
    statementIntro: 'Между населёнными пунктами A, B, C, D, E, F, G построены дороги, протяжённость которых (в километрах) приведена в таблице. Отсутствие числа в таблице означает, что прямой дороги между пунктами нет.',
    questionText: 'Найдите длину кратчайшего пути между пунктами A и G, проходящего через пункты C и E (в любом порядке). Передвигаться можно только по дорогам, протяжённость которых указана в таблице.',
    shortHint: '• Постройте варианты движения от A к G.\n• Убедитесь, что маршрут содержит ОБА обязательных пункта (C и E).\n• Не выбирайте самый короткий прямой путь A-D-G, так как он пропускает C и E.',
    explanation
  };
}

export const task4: TaskModule = {
  id: 4,
  title: 'Формальные описания объектов и процессов',
  description: 'Поиск кратчайшего пути по таблице расстояний (графу).',
  topics: ['Анализ моделей', 'Графы и таблицы'], // TODO: уточнить формулировки
  maxPoints: 1,

  generate: (difficulty: Difficulty, rng: RNG): Task4Data => {
    const weightsPool = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 15];

    const chosenSubtype = pickSubtypeForDifficulty(difficulty, rng);
    const hasConstrainedSubtype =
      chosenSubtype !== 'simple' && (difficulty === 2 || difficulty === 3);
    const requireMatter = hasConstrainedSubtype
      ? rng.next() < TASK4_CONSTRAINT_MATTERS_SHARE[difficulty as 2 | 3]
      : false;

    for (let attempt = 0; attempt < 1000; attempt++) {
      let numVertices = 4;
      if (difficulty === 1) {
        numVertices = rng.next() < 0.5 ? 4 : 5;
      } else if (difficulty === 2) {
        numVertices = rng.next() < 0.5 ? 5 : 6;
      } else {
        numVertices = rng.next() < 0.5 ? 6 : 7;
      }

      const vertices = CITIES.slice(0, numVertices);

      let startIdx = 0;
      let endIdx = numVertices - 1;

      if (difficulty === 2) {
        // End node is arbitrary (1..numVertices - 1)
        startIdx = 0;
        endIdx = rng.int(1, numVertices - 1);
      } else if (difficulty === 3) {
        // Both start and end node are arbitrary (startIdx !== endIdx)
        startIdx = rng.int(0, numVertices - 1);
        do {
          endIdx = rng.int(0, numVertices - 1);
        } while (endIdx === startIdx);
      }

      // Candidate intermediate indices (strictly excluding startIdx and endIdx)
      const midCandidates: number[] = [];
      for (let i = 0; i < numVertices; i++) {
        if (i !== startIdx && i !== endIdx) {
          midCandidates.push(i);
        }
      }

      const subtype: Task4Subtype = chosenSubtype;
      let mandatoryIndices: number[] = [];
      let forbiddenIdx: number | undefined = undefined;

      if (subtype === 'mandatory_1') {
        if (midCandidates.length < 1) continue;
        mandatoryIndices = [rng.pick(midCandidates)];
      } else if (subtype === 'forbidden_1') {
        if (midCandidates.length < 1) continue;
        forbiddenIdx = rng.pick(midCandidates);
      } else if (subtype === 'mandatory_2') {
        if (midCandidates.length < 2) continue;
        const shuffledMids = rng.shuffle(midCandidates);
        mandatoryIndices = [shuffledMids[0], shuffledMids[1]].sort((a, b) => a - b);
      } else if (subtype === 'mandatory_1_forbidden_1') {
        if (midCandidates.length < 2) continue;
        const shuffledMids = rng.shuffle(midCandidates);
        mandatoryIndices = [shuffledMids[0]];
        forbiddenIdx = shuffledMids[1];
      } else if (subtype === 'mandatory_2_forbidden_1') {
        if (midCandidates.length < 3) continue;
        const shuffledMids = rng.shuffle(midCandidates);
        mandatoryIndices = [shuffledMids[0], shuffledMids[1]].sort((a, b) => a - b);
        forbiddenIdx = shuffledMids[2];
      }

      // Generate random symmetric adjacency matrix
      const matrix: (number | null)[][] = Array.from({ length: numVertices }, () =>
        new Array(numVertices).fill(null)
      );

      for (let i = 0; i < numVertices; i++) {
        for (let j = i + 1; j < numVertices; j++) {
          const isDirect = (i === Math.min(startIdx, endIdx) && j === Math.max(startIdx, endIdx));
          const prob = isDirect ? 0.35 : 0.6;
          if (rng.next() < prob) {
            const w = rng.pick(weightsPool);
            matrix[i][j] = w;
            matrix[j][i] = w;
          }
        }
      }

      // Find ALL simple paths in graph from startIdx to endIdx (respecting forbiddenIdx)
      const allPaths = findAllPaths(matrix, startIdx, endIdx, forbiddenIdx);
      if (allPaths.length < 2) continue;

      // Filter paths according to constraints
      const validPaths =
        mandatoryIndices.length === 0
          ? allPaths
          : allPaths.filter(p => mandatoryIndices.every(m => p.nodes.includes(m)));

      if (validPaths.length === 0) continue;

      // Requirement for Level 3: multiple different routes satisfying constraints exist
      if (difficulty === 3 && validPaths.length < 2) continue;

      // Find optimal simple path & min length
      let minLen = Infinity;
      for (const p of validPaths) {
        if (p.totalLength < minLen) {
          minLen = p.totalLength;
        }
      }
      if (!isFinite(minLen)) continue;

      // Check that no walk with repeated vertices is shorter than the best simple path
      const walkMinLen = shortestWalkLength(matrix, startIdx, endIdx, mandatoryIndices, forbiddenIdx);
      if (walkMinLen < minLen) {
        continue;
      }

      // Selection rule for Level 2 and Level 3:
      // - at least TASK4_MIN_VALID_ROUTES[difficulty] valid simple routes
      // - at least one competitor valid simple route (besides one shortest) with length <= minLen * TASK4_COMPETITOR_RATIO[difficulty]
      if (difficulty === 2 || difficulty === 3) {
        const minValidRoutes = TASK4_MIN_VALID_ROUTES[difficulty];
        const competitorRatio = TASK4_COMPETITOR_RATIO[difficulty];
        if (validPaths.length < minValidRoutes) {
          continue;
        }
        const sortedLengths = validPaths.map(p => p.totalLength).sort((a, b) => a - b);
        const secondBestLen = sortedLengths[1];
        if (secondBestLen === undefined || secondBestLen > minLen * competitorRatio + 1e-9) {
          continue;
        }
      }

      // Common guard across all difficulty levels: direct route must not be optimal
      if (matrix[startIdx][endIdx] !== null && matrix[startIdx][endIdx]! <= minLen) {
        continue;
      }
      if (validPaths.some(p => p.totalLength === minLen && p.nodes.length <= 2)) {
        continue;
      }

      // Check greedy path trap for Levels 2 and 3
      const greedyPath = getGreedyPath(matrix, startIdx, endIdx);

      if (difficulty >= 2) {
        let greedyIsTrap = false;
        const directWeight = matrix[startIdx][endIdx];

        if (directWeight !== null) {
          if (mandatoryIndices.length > 0) {
            // Direct edge misses mandatory points! Trap!
            greedyIsTrap = true;
          } else if (forbiddenIdx !== undefined && (startIdx === forbiddenIdx || endIdx === forbiddenIdx)) {
            greedyIsTrap = true;
          } else if (directWeight > minLen) {
            greedyIsTrap = true;
          }
        }

        if (greedyPath) {
          const greedyValid = isValidUnderConstraint(greedyPath, mandatoryIndices, forbiddenIdx);
          if (!greedyValid || greedyPath.totalLength > minLen) {
            greedyIsTrap = true;
          }
        }

        if (!greedyIsTrap) continue;
      }

      if (
        requireMatter &&
        !constraintsMatter(matrix, startIdx, endIdx, mandatoryIndices, forbiddenIdx)
      ) {
        continue;
      }

      // Prepare taskData
      const startNode = vertices[startIdx];
      const endNode = vertices[endIdx];
      const mandatoryNodes = mandatoryIndices.map(i => vertices[i]);
      const forbiddenNode = forbiddenIdx !== undefined ? vertices[forbiddenIdx] : undefined;

      const statementIntro = `Между населёнными пунктами ${vertices.join(', ')} построены дороги, протяжённость которых (в километрах) приведена в таблице. Отсутствие числа в таблице означает, что прямой дороги между пунктами нет.`;

      let questionText = `Найдите длину кратчайшего пути между пунктами ${startNode} и ${endNode}. Передвигаться можно только по дорогам, протяжённость которых указана в таблице.`;

      if (subtype === 'mandatory_1') {
        questionText = `Найдите длину кратчайшего пути между пунктами ${startNode} и ${endNode}, проходящего через пункт ${mandatoryNodes[0]}. Передвигаться можно только по дорогам, протяжённость которых указана в таблице.`;
      } else if (subtype === 'forbidden_1') {
        questionText = `Найдите длину кратчайшего пути между пунктами ${startNode} и ${endNode}, не проходящего через пункт ${forbiddenNode}. Передвигаться можно только по дорогам, протяжённость которых указана в таблице.`;
      } else if (subtype === 'mandatory_2') {
        questionText = `Найдите длину кратчайшего пути между пунктами ${startNode} и ${endNode}, проходящего через пункты ${mandatoryNodes.join(' и ')} (в любом порядке). Передвигаться можно только по дорогам, протяжённость которых указана в таблице.`;
      } else if (subtype === 'mandatory_1_forbidden_1') {
        questionText = `Найдите длину кратчайшего пути между пунктами ${startNode} и ${endNode}, проходящего через пункт ${mandatoryNodes[0]} и не проходящего через пункт ${forbiddenNode}. Передвигаться можно только по дорогам, протяжённость которых указана в таблице.`;
      } else if (subtype === 'mandatory_2_forbidden_1') {
        questionText = `Найдите длину кратчайшего пути между пунктами ${startNode} и ${endNode}, проходящего через пункты ${mandatoryNodes.join(' и ')} (в любом порядке) и не проходящего через пункт ${forbiddenNode}. Передвигаться можно только по дорогам, протяжённость которых указана в таблице.`;
      }

      let shortHint = '• Выпишите все возможные маршруты от начального пункта к конечному.\n• Сложите расстояния на каждом звене пути и выберите минимальную итоговую сумму.';

      if (subtype === 'simple') {
        if (difficulty >= 2) {
          shortHint =
            '• Выпишите все возможные маршруты от начального пункта к конечному.\n• Внимание: выбор на каждом шаге самой короткой из доступных дорог не всегда даёт кратчайший итоговый маршрут.\n• Сложите расстояния на каждом звене пути и выберите минимальную итоговую сумму.';
        } else {
          shortHint =
            '• Постройте дерево путей от начального пункта к конечному.\n• Посчитайте сумму расстояний для каждого возможного маршрута.\n• Выберите наименьшее итоговое число.';
        }
      } else if (subtype === 'mandatory_1' || subtype === 'mandatory_2') {
        shortHint =
          `• Выпишите все возможные маршруты от начального пункта к конечному.\n• Учитывайте только маршруты, проходящие через ${mandatoryNodes.length === 1 ? `обязательный пункт ${mandatoryNodes[0]}` : `оба обязательных пункта: ${mandatoryNodes.join(' и ')}`}.\n• Внимание: более короткий прямой маршрут, пропускающий ${mandatoryNodes.length === 1 ? 'этот пункт' : 'эти пункты'}, не является верным ответом.`;
      } else if (subtype === 'forbidden_1') {
        shortHint =
          `• Выпишите все возможные маршруты от начального пункта к конечному.\n• Внимание: маршруты, проходящие через пункт ${forbiddenNode}, использовать нельзя!\n• Сложите расстояния на каждом звене допустимого пути и выберите минимальную итоговую сумму.`;
      } else if (subtype === 'mandatory_1_forbidden_1' || subtype === 'mandatory_2_forbidden_1') {
        shortHint =
          `• Выпишите возможные маршруты от начального пункта к конечному.\n• Учитывайте только маршруты, проходящие через ${mandatoryNodes.length === 1 ? `обязательный пункт ${mandatoryNodes[0]}` : `оба обязательных пункта: ${mandatoryNodes.join(' и ')}`} и НЕ проходящие через запрещённый пункт ${forbiddenNode}.\n• Сложите расстояния на каждом звене допустимого пути и выберите минимальную итоговую сумму.`;
      }

      const unfilteredPaths =
        forbiddenIdx !== undefined ? findAllPaths(matrix, startIdx, endIdx) : allPaths;
      const strictGreedyPath =
        subtype === 'simple' ? getStrictGreedyPath(matrix, startIdx, endIdx) : null;

      const explanation = buildExplanation(
        vertices, startNode, endNode, subtype,
        mandatoryNodes, forbiddenNode, allPaths, validPaths, minLen, strictGreedyPath, unfilteredPaths
      );

      return {
        level: difficulty,
        subtype,
        vertices,
        matrix,
        startNode,
        endNode,
        mandatoryNodes,
        forbiddenNode,
        correctAnswer: String(minLen),
        statementIntro,
        questionText,
        shortHint,
        explanation
      };
    }

    // Fallback if random attempts fail
    return getFallbackTask(difficulty, chosenSubtype);
  },

  render: (taskData: Task4Data, state: TaskModuleState) => {
    return (
      <div className="space-y-4">
        {/* Statement intro, matrix and question */}
        <StatementBlock>
          <StatementText>
            {taskData.statementIntro}
          </StatementText>

          {/* Adjacency Matrix Table */}
          <DataTable>
            <thead>
              <tr>
                <Th className="w-12 bg-theme-bg/80"></Th>
                {taskData.vertices.map((v) => (
                  <Th key={v} className="text-base">
                    {v}
                  </Th>
                ))}
              </tr>
            </thead>
            <tbody>
              {taskData.vertices.map((rowV, rIdx) => (
                <tr key={rowV}>
                  <Td className="font-bold bg-theme-bg/60 text-base">
                    {rowV}
                  </Td>
                  {taskData.vertices.map((colV, cIdx) => {
                    const val = taskData.matrix[rIdx][cIdx];
                    const isDiag = rIdx === cIdx;
                    return (
                      <Td
                        key={colV}
                        className={`font-mono text-base ${
                          isDiag
                            ? 'text-theme-text-muted bg-slate-100 dark:bg-slate-800/50'
                            : val !== null
                            ? 'font-bold text-theme-text'
                            : 'text-theme-text-muted/40'
                        }`}
                      >
                        {isDiag ? '—' : val !== null ? val : ''}
                      </Td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </DataTable>

          {/* Question Text */}
          <StatementQuestion>
            {taskData.questionText}
          </StatementQuestion>
        </StatementBlock>

        {/* Input Area */}
        <AnswerField
          label="Ваш ответ (длина кратчайшего пути):"
          value={state.userAnswer}
          onChange={(val) => state.setUserAnswer(val)}
          onEnter={() => {
            if (state.isSubmitted || state.isCheckDisabled || !state.onCheck) return;
            state.onCheck();
          }}
          disabled={state.isSubmitted}
          mono
          maxWidth="xs"
          placeholder="Например: 12"
        />

        {/* Hint Box */}
        {state.showHints && !state.isSubmitted && (
          <HintBox>
            <strong className="block font-bold text-sm mb-1.5">💡 Подсказка к решению:</strong>
            <p className="whitespace-pre-line leading-relaxed">{taskData.shortHint}</p>
          </HintBox>
        )}

        {/* Explanation / Solution Display after submission */}
        {state.isSubmitted && (
          <VerdictBox status={state.isCorrect ? 'correct' : 'wrong'}>
            {state.isCorrect ? (
              <span className="flex items-center space-x-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 animate-pulse"></span>
                <span>Верно! Ответ правильный.</span>
              </span>
            ) : (
              <div className="space-y-1.5">
                <span className="flex items-center space-x-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-600"></span>
                  <span>Неверно.</span>
                </span>
                <p className="text-xs font-semibold">
                  Правильный ответ:{' '}
                  <AnswerChip>{taskData.correctAnswer}</AnswerChip>
                </p>
              </div>
            )}
          </VerdictBox>
        )}

        {state.isSubmitted && (
          <SubBlock className="space-y-2">
            <BlockLabel className="mb-0">Подробный разбор решения:</BlockLabel>
            <div className="text-sm leading-relaxed whitespace-pre-line text-theme-text">
              {taskData.explanation}
            </div>
          </SubBlock>
        )}
      </div>
    );
  },

  check: (taskData: Task4Data, userAnswer: string): boolean => {
    if (!userAnswer || !userAnswer.trim()) return false;
    const u = parseInt(userAnswer.trim(), 10);
    const c = parseInt(taskData.correctAnswer.trim(), 10);
    return !isNaN(u) && u === c;
  }
};
