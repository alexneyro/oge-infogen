import React, { useState } from 'react';
import { TaskModule, Difficulty, TaskModuleState } from '../types';
import { RNG } from '../utils/rng';
import {
  StatementBlock,
  StatementText,
  StatementQuestion,
  SubBlock,
  BlockLabel,
  AnswerField,
  AnswerChip,
  VerdictBox,
  HintBox,
} from '../components/task-ui';

export type Language = 'Python' | 'Паскаль' | 'Алгоритмический' | 'Бейсик' | 'С++';
export const LANGUAGES: Language[] = ['Python', 'Паскаль', 'Алгоритмический', 'Бейсик', 'С++'];

export type ComparisonOp = '>' | '<' | '>=' | '<=' | '==' | '!=';
export type LogicalOp = 'or' | 'and';

export interface Clause {
  variable: 's' | 't';
  arith?: {
    op: '%' | '//';
    operand: number | 's' | 't';
  };
  op: ComparisonOp;
  value: number | 'A' | 's' | 't';
  mul?: { k: 2 | 3 };
  negate?: boolean;
}

export interface ProgramModel {
  clause1: Clause;
  clause2?: Clause;
  logicalOp?: LogicalOp;
  clause3?: Clause;
  op2?: LogicalOp;
  shape?: 'flat' | 'left' | 'right';
  omitParens?: boolean;
  negate?: boolean;
}

export interface VarNames {
  s: string;
  t: string;
}

export const VARIABLE_NAME_PAIRS: Array<readonly [string, string]> = [
  ['y', 'z'],
  ['m', 'n'],
  ['p', 'q'],
  ['s', 'k'],
];
export const L2_RENAME_PROB = 0.15;
export const L3_RENAME_PROB = 0.5;

export function renameVariables(text: string, names?: VarNames): string {
  if (!names || (names.s === 's' && names.t === 't')) return text;
  return text.replace(/(?<![A-Za-z0-9_\\])(s|t)(?![A-Za-z0-9_])/g, (tok) =>
    tok === 's' ? names.s : names.t
  );
}

function pickVarNames(level: 1 | 2 | 3, rng: RNG): VarNames | undefined {
  if (level === 1) return undefined;
  const prob = level === 2 ? L2_RENAME_PROB : L3_RENAME_PROB;
  if (rng.next() >= prob) return undefined;
  const pair = rng.pick(VARIABLE_NAME_PAIRS);
  return { s: pair[0], t: pair[1] };
}

export function formatClauseIndex(clause: Clause): string {
  const varStr = clause.variable === 's' ? 'i[0]' : 'i[1]';
  let lhs = varStr;
  if (clause.arith) {
    let operandStr: string;
    if (typeof clause.arith.operand === 'number') {
      operandStr = String(clause.arith.operand);
    } else {
      operandStr = clause.arith.operand === 's' ? 'i[0]' : 'i[1]';
    }
    lhs = `(${varStr} ${clause.arith.op} ${operandStr})`;
  }
  let valStr: string;
  if (clause.mul) {
    const otherVarIndex = clause.variable === 's' ? 'i[1]' : 'i[0]';
    valStr = `${clause.mul.k} * ${otherVarIndex}`;
  } else if (typeof clause.value === 'number') {
    valStr = String(clause.value);
  } else if (clause.value === 'A') {
    valStr = 'A';
  } else {
    valStr = clause.value === 's' ? 'i[0]' : 'i[1]';
  }
  const expr = `${lhs} ${clause.op} ${valStr}`;
  return clause.negate ? `not (${expr})` : expr;
}

export const L3_OMIT_PAREN_PROB = 0.5;

export function formatConditionIndex(model: ProgramModel): string {
  const c1 = formatClauseIndex(model.clause1);
  let cond: string;
  if (!model.clause2 || !model.logicalOp) {
    cond = c1;
  } else if (!model.clause3 || !model.op2) {
    const c2 = formatClauseIndex(model.clause2);
    const op = model.logicalOp === 'or' ? 'or' : 'and';
    cond = `(${c1}) ${op} (${c2})`;
  } else {
    const c2 = formatClauseIndex(model.clause2);
    const c3 = formatClauseIndex(model.clause3);
    const op1 = model.logicalOp === 'or' ? 'or' : 'and';
    const op2 = model.op2 === 'or' ? 'or' : 'and';
    const shape = model.shape ?? (model.logicalOp === model.op2 ? 'flat' : 'left');
    const keepGroupParens = !model.omitParens;
    if (shape === 'left') {
      const grp = keepGroupParens ? `((${c1}) ${op1} (${c2}))` : `(${c1}) ${op1} (${c2})`;
      cond = `${grp} ${op2} (${c3})`;
    } else if (shape === 'right') {
      const grp = keepGroupParens ? `((${c2}) ${op2} (${c3}))` : `(${c2}) ${op2} (${c3})`;
      cond = `(${c1}) ${op1} ${grp}`;
    } else {
      cond = `(${c1}) ${op1} (${c2}) ${op2} (${c3})`;
    }
  }
  return model.negate ? `not (${cond})` : cond;
}

export function buildIfCondIndex(model: ProgramModel, target: 'YES' | 'NO'): string {
  if (model.negate && target === 'NO') {
    return formatConditionIndex({ ...model, negate: false });
  }
  const condIndex = formatConditionIndex(model);
  return target === 'YES' ? condIndex : `not (${condIndex})`;
}

export function pluralTimes(n: number): string {
  const absN = Math.abs(Math.trunc(n));
  const mod100 = absN % 100;
  const mod10 = absN % 10;
  if (mod100 >= 11 && mod100 <= 14) return 'раз';
  if (mod10 >= 2 && mod10 <= 4) return 'раза';
  return 'раз';
}

export function formatClause(clause: Clause, lang: Language = 'Python'): string {
  const varStr = clause.variable;
  let lhs: string = varStr;
  if (clause.arith) {
    if (lang === 'Алгоритмический') {
      const funcName = clause.arith.op === '%' ? 'mod' : 'div';
      const operandStr = typeof clause.arith.operand === 'number' ? String(clause.arith.operand) : clause.arith.operand;
      lhs = `${funcName}(${varStr}, ${operandStr})`;
    } else {
      let arithOpStr = '';
      if (clause.arith.op === '%') {
        if (lang === 'Паскаль') {
          arithOpStr = 'mod';
        } else if (lang === 'Бейсик') {
          arithOpStr = 'MOD';
        } else {
          arithOpStr = '%';
        }
      } else if (clause.arith.op === '//') {
        if (lang === 'Паскаль') {
          arithOpStr = 'div';
        } else if (lang === 'Бейсик') {
          arithOpStr = '\\';
        } else if (lang === 'С++') {
          arithOpStr = '/';
        } else {
          arithOpStr = '//';
        }
      }
      const operandStr = typeof clause.arith.operand === 'number' ? String(clause.arith.operand) : clause.arith.operand;
      if (lang === 'С++' || lang === 'Бейсик') {
        lhs = `${varStr} ${arithOpStr} ${operandStr}`;
      } else {
        lhs = `(${varStr} ${arithOpStr} ${operandStr})`;
      }
    }
  }

  let opStr: string = clause.op;
  if (clause.op === '==') {
    if (lang === 'Python' || lang === 'С++') {
      opStr = '==';
    } else {
      opStr = '=';
    }
  } else if (clause.op === '!=') {
    if (lang === 'Python' || lang === 'С++') {
      opStr = '!=';
    } else {
      opStr = '<>';
    }
  }

  const valStr = clause.mul
    ? `${clause.mul.k} * ${clause.variable === 's' ? 't' : 's'}`
    : typeof clause.value === 'number'
      ? String(clause.value)
      : String(clause.value);

  const expr = `${lhs} ${opStr} ${valStr}`;
  if (clause.negate) {
    switch (lang) {
      case 'Python':
      case 'Паскаль':
        return `not (${expr})`;
      case 'Алгоритмический':
        return `не (${expr})`;
      case 'Бейсик':
        return `NOT (${expr})`;
      case 'С++':
        return `!(${expr})`;
    }
  }
  return expr;
}

export function formatCondition(model: ProgramModel, lang: Language): string {
  const c1 = formatClause(model.clause1, lang);
  let cond: string;
  if (!model.clause2 || !model.logicalOp) {
    cond = c1;
  } else if (!model.clause3 || !model.op2) {
    const c2 = formatClause(model.clause2, lang);

    switch (lang) {
      case 'Python': {
        const op = model.logicalOp === 'or' ? 'or' : 'and';
        cond = `(${c1}) ${op} (${c2})`;
        break;
      }
      case 'Паскаль': {
        const op = model.logicalOp === 'or' ? 'or' : 'and';
        cond = `(${c1}) ${op} (${c2})`;
        break;
      }
      case 'Алгоритмический': {
        const op = model.logicalOp === 'or' ? 'или' : 'и';
        cond = `${c1} ${op} ${c2}`;
        break;
      }
      case 'Бейсик': {
        const op = model.logicalOp === 'or' ? 'OR' : 'AND';
        cond = `${c1} ${op} ${c2}`;
        break;
      }
      case 'С++': {
        const op = model.logicalOp === 'or' ? '||' : '&&';
        cond = `${c1} ${op} ${c2}`;
        break;
      }
    }
  } else {
    const c2 = formatClause(model.clause2, lang);
    const c3 = formatClause(model.clause3, lang);
    const shape = model.shape ?? (model.logicalOp === model.op2 ? 'flat' : 'left');
    const langOp = (op: LogicalOp): string => {
      switch (lang) {
        case 'Python':
        case 'Паскаль':
          return op === 'or' ? 'or' : 'and';
        case 'Алгоритмический':
          return op === 'or' ? 'или' : 'и';
        case 'Бейсик':
          return op === 'or' ? 'OR' : 'AND';
        case 'С++':
          return op === 'or' ? '||' : '&&';
      }
    };
    const op1 = langOp(model.logicalOp);
    const op2 = langOp(model.op2);
    const wrapClause = (expr: string) =>
      lang === 'Python' || lang === 'Паскаль' ? `(${expr})` : expr;
    const w1 = wrapClause(c1);
    const w2 = wrapClause(c2);
    const w3 = wrapClause(c3);
    // Убираем скобки группы при model.omitParens (только для and внутри or)
    const keepGroupParens = !model.omitParens;

    if (shape === 'left') {
      const grp = keepGroupParens ? `(${w1} ${op1} ${w2})` : `${w1} ${op1} ${w2}`;
      cond = `${grp} ${op2} ${w3}`;
    } else if (shape === 'right') {
      const grp = keepGroupParens ? `(${w2} ${op2} ${w3})` : `${w2} ${op2} ${w3}`;
      cond = `${w1} ${op1} ${grp}`;
    } else {
      cond = `${w1} ${op1} ${w2} ${op2} ${w3}`;
    }
  }

  if (model.negate) {
    switch (lang) {
      case 'Python':
      case 'Паскаль':
        return `not (${cond})`;
      case 'Алгоритмический':
        return `не (${cond})`;
      case 'Бейсик':
        return `NOT (${cond})`;
      case 'С++':
        return `!(${cond})`;
    }
  }
  return cond;
}

export function renderProgram(
  model: ProgramModel,
  lang: Language,
  hasA = false,
  varNames?: VarNames
): string {
  const effectiveHasA =
    hasA ||
    model.clause1?.value === 'A' ||
    model.clause2?.value === 'A' ||
    model.clause3?.value === 'A';
  const cond = formatCondition(model, lang);

  let code = '';
  switch (lang) {
    case 'Python':
      code = `s = int(input())
t = int(input())${effectiveHasA ? '\nA = int(input())' : ''}
if ${cond}:
    print("YES")
else:
    print("NO")`;
      break;

    case 'Паскаль':
      code = `var s, t${effectiveHasA ? ', A' : ''}: integer;
begin
  readln(s);
  readln(t);${effectiveHasA ? '\n  readln(A);' : ''}
  if ${cond} then
    writeln('YES')
  else
    writeln('NO')
end.`;
      break;

    case 'Алгоритмический':
      code = `алг
нач
  цел s, t${effectiveHasA ? ', A' : ''}
  ввод s
  ввод t${effectiveHasA ? '\n  ввод A' : ''}
  если ${cond}
    то вывод "YES"
    иначе вывод "NO"
  все
кон`;
      break;

    case 'Бейсик':
      code = `DIM s, t${effectiveHasA ? ', A' : ''} AS INTEGER
INPUT s
INPUT t${effectiveHasA ? '\nINPUT A' : ''}
IF ${cond} THEN
  PRINT "YES"
ELSE
  PRINT "NO"
ENDIF`;
      break;

    case 'С++':
      code = `#include <iostream>
using namespace std;

int main() {
    int s, t${effectiveHasA ? ', A' : ''};
    cin >> s;
    cin >> t;${effectiveHasA ? '\n    cin >> A;' : ''}
    if (${cond})
        cout << "YES";
    else
        cout << "NO";
    return 0;
}`;
      break;
  }
  return renameVariables(code, varNames);
}

export function evalClause(clause: Clause, s: number, t: number, A: number): boolean {
  let val = clause.variable === 's' ? s : t;
  if (clause.arith) {
    let m: number;
    if (typeof clause.arith.operand === 'number') {
      m = clause.arith.operand;
    } else {
      m = clause.arith.operand === 's' ? s : t;
    }
    if (m === 0) return false;
    if (clause.arith.op === '%') {
      val = ((val % m) + m) % m;
    } else if (clause.arith.op === '//') {
      val = Math.floor(val / m);
    }
  }
  let target: number;
  if (clause.mul) {
    const otherVal = clause.variable === 's' ? t : s;
    target = clause.mul.k * otherVal;
  } else if (typeof clause.value === 'number') {
    target = clause.value;
  } else if (clause.value === 'A') {
    target = A;
  } else {
    target = clause.value === 's' ? s : t;
  }
  let result: boolean;
  switch (clause.op) {
    case '>': result = val > target; break;
    case '<': result = val < target; break;
    case '>=': result = val >= target; break;
    case '<=': result = val <= target; break;
    case '==': result = val === target; break;
    case '!=': result = val !== target; break;
  }
  return clause.negate === true ? !result : result;
}

export function evalModel(model: ProgramModel, s: number, t: number, A: number): boolean {
  const r1 = evalClause(model.clause1, s, t, A);
  let result = r1;
  if (model.clause2 && model.logicalOp) {
    const r2 = evalClause(model.clause2, s, t, A);
    if (model.clause3 && model.op2) {
      const r3 = evalClause(model.clause3, s, t, A);
      const applyOp = (a: boolean, b: boolean, op: LogicalOp) => (op === 'or' ? a || b : a && b);
      if (model.shape === 'right') {
        const inner = applyOp(r2, r3, model.op2);
        result = applyOp(r1, inner, model.logicalOp);
      } else {
        const inner = applyOp(r1, r2, model.logicalOp);
        result = applyOp(inner, r3, model.op2);
      }
    } else {
      result = model.logicalOp === 'or' ? r1 || r2 : r1 && r2;
    }
  }
  return model.negate === true ? !result : result;
}

function combine2Bools(op1Or: boolean, mNeg: boolean, r1: boolean, r2: boolean): boolean {
  const res = op1Or ? r1 || r2 : r1 && r2;
  return mNeg ? !res : res;
}

function combine3Bools(
  op1Or: boolean,
  op2Or: boolean,
  isRight: boolean,
  mNeg: boolean,
  r1: boolean,
  r2: boolean,
  r3: boolean
): boolean {
  let res: boolean;
  if (isRight) {
    const inner = op2Or ? r2 || r3 : r2 && r3;
    res = op1Or ? r1 || inner : r1 && inner;
  } else {
    const inner = op1Or ? r1 || r2 : r1 && r2;
    res = op2Or ? inner || r3 : inner && r3;
  }
  return mNeg ? !res : res;
}

function opToCmpCode(op: ComparisonOp): number {
  switch (op) {
    case '>': return 0;
    case '<': return 1;
    case '>=': return 2;
    case '<=': return 3;
    case '==': return 4;
    case '!=': return 5;
  }
}

function flipCmpCode(code: number): number {
  switch (code) {
    case 0: return 3;
    case 1: return 2;
    case 2: return 1;
    case 3: return 0;
    case 4: return 5;
    default: return 4;
  }
}

function evalCmpCode(lhs: number, code: number, rhs: number): boolean {
  switch (code) {
    case 0: return lhs > rhs;
    case 1: return lhs < rhs;
    case 2: return lhs >= rhs;
    case 3: return lhs <= rhs;
    case 4: return lhs === rhs;
    default: return lhs !== rhs;
  }
}

function isSimpleAClause(clause: Clause | undefined): boolean {
  return Boolean(clause && !clause.mul && clause.value === 'A');
}

function precomputeClauseLhsRaw(clause: Clause, s: number, t: number): number {
  let val = clause.variable === 's' ? s : t;
  if (clause.arith) {
    const m =
      typeof clause.arith.operand === 'number'
        ? clause.arith.operand
        : clause.arith.operand === 's'
          ? s
          : t;
    if (m === 0) return 0;
    if (clause.arith.op === '%') {
      return ((val % m) + m) % m;
    }
    if (clause.arith.op === '//') {
      return Math.floor(val / m);
    }
  }
  return val;
}

function isClauseZeroDiv(clause: Clause, s: number, t: number): boolean {
  if (!clause.arith) return false;
  const m =
    typeof clause.arith.operand === 'number'
      ? clause.arith.operand
      : clause.arith.operand === 's'
        ? s
        : t;
  return m === 0;
}

export function collectValidAsFast(
  model: ProgramModel,
  pairs: ReadonlyArray<[number, number]>,
  target: 'YES' | 'NO',
  N: number,
  outValidAs: number[] = []
): number[] {
  outValidAs.length = 0;
  const len = pairs.length;
  const wantYes = target === 'YES';
  const c1 = model.clause1;
  const c2 = model.clause2;
  const c3 = model.clause3;
  const hasC2 = Boolean(c2 && model.logicalOp);
  const hasC3 = Boolean(hasC2 && c3 && model.op2);
  const op1Or = model.logicalOp === 'or';
  const op2Or = model.op2 === 'or';
  const isRight = model.shape === 'right';
  const mNeg = model.negate === true;

  const isA1 = isSimpleAClause(c1);
  const isA2 = hasC2 && isSimpleAClause(c2);
  const isA3 = hasC3 && isSimpleAClause(c3);
  const aCount = (isA1 ? 1 : 0) + (isA2 ? 1 : 0) + (isA3 ? 1 : 0);

  if (aCount === 1) {
    const aClause = isA1 ? c1 : isA2 ? c2! : c3!;
    const aOpRaw = opToCmpCode(aClause.op);
    const aNeg = aClause.negate === true;
    const depLhs: number[] = [];
    const depOp: number[] = [];
    let baseMatches = 0;

    for (let p = 0; p < len; p++) {
      const pair = pairs[p];
      const s = pair[0];
      const t = pair[1];
      let outF: boolean;
      let outT: boolean;

      if (!hasC2) {
        outF = mNeg;
        outT = !mNeg;
      } else if (!hasC3) {
        if (isA1) {
          const b2 = evalClause(c2!, s, t, 0);
          outF = combine2Bools(op1Or, mNeg, false, b2);
          outT = combine2Bools(op1Or, mNeg, true, b2);
        } else {
          const b1 = evalClause(c1, s, t, 0);
          outF = combine2Bools(op1Or, mNeg, b1, false);
          outT = combine2Bools(op1Or, mNeg, b1, true);
        }
      } else if (isA1) {
        const b2 = evalClause(c2!, s, t, 0);
        const b3 = evalClause(c3!, s, t, 0);
        outF = combine3Bools(op1Or, op2Or, isRight, mNeg, false, b2, b3);
        outT = combine3Bools(op1Or, op2Or, isRight, mNeg, true, b2, b3);
      } else if (isA2) {
        const b1 = evalClause(c1, s, t, 0);
        const b3 = evalClause(c3!, s, t, 0);
        outF = combine3Bools(op1Or, op2Or, isRight, mNeg, b1, false, b3);
        outT = combine3Bools(op1Or, op2Or, isRight, mNeg, b1, true, b3);
      } else {
        const b1 = evalClause(c1, s, t, 0);
        const b2 = evalClause(c2!, s, t, 0);
        outF = combine3Bools(op1Or, op2Or, isRight, mNeg, b1, b2, false);
        outT = combine3Bools(op1Or, op2Or, isRight, mNeg, b1, b2, true);
      }

      if (outF === outT || isClauseZeroDiv(aClause, s, t)) {
        if (outF === wantYes) baseMatches++;
      } else {
        const wantR = outT === wantYes;
        const wantCmp = aNeg ? !wantR : wantR;
        depLhs.push(precomputeClauseLhsRaw(aClause, s, t));
        depOp.push(wantCmp ? aOpRaw : flipCmpCode(aOpRaw));
      }
    }

    const depCount = depLhs.length;
    if (baseMatches > N || baseMatches + depCount < N) {
      return outValidAs;
    }

    const need = N - baseMatches;
    for (let A = -200; A <= 200; A++) {
      let matches = 0;
      for (let d = 0; d < depCount; d++) {
        if (evalCmpCode(depLhs[d], depOp[d], A)) {
          matches++;
          if (matches > need) break;
        } else if (matches + (depCount - 1 - d) < need) {
          break;
        }
      }
      if (matches === need) {
        outValidAs.push(A);
      }
    }
    return outValidAs;
  }

  // Fallback for 0 or >= 2 A-clauses
  const b1Arr = new Uint8Array(len);
  const b2Arr = new Uint8Array(len);
  const b3Arr = new Uint8Array(len);
  const lhs1Arr = new Int32Array(len);
  const lhs2Arr = new Int32Array(len);
  const lhs3Arr = new Int32Array(len);
  const zd1Arr = new Uint8Array(len);
  const zd2Arr = new Uint8Array(len);
  const zd3Arr = new Uint8Array(len);
  for (let p = 0; p < len; p++) {
    const s = pairs[p][0];
    const t = pairs[p][1];
    if (isA1) {
      zd1Arr[p] = isClauseZeroDiv(c1, s, t) ? 1 : 0;
      lhs1Arr[p] = precomputeClauseLhsRaw(c1, s, t);
    } else {
      b1Arr[p] = evalClause(c1, s, t, 0) ? 1 : 0;
    }
    if (hasC2) {
      if (isA2) {
        zd2Arr[p] = isClauseZeroDiv(c2!, s, t) ? 1 : 0;
        lhs2Arr[p] = precomputeClauseLhsRaw(c2!, s, t);
      } else {
        b2Arr[p] = evalClause(c2!, s, t, 0) ? 1 : 0;
      }
    }
    if (hasC3) {
      if (isA3) {
        zd3Arr[p] = isClauseZeroDiv(c3!, s, t) ? 1 : 0;
        lhs3Arr[p] = precomputeClauseLhsRaw(c3!, s, t);
      } else {
        b3Arr[p] = evalClause(c3!, s, t, 0) ? 1 : 0;
      }
    }
  }
  const opCode1 = opToCmpCode(c1.op);
  const neg1 = c1.negate === true;
  const opCode2 = c2 ? opToCmpCode(c2.op) : 0;
  const neg2 = c2?.negate === true;
  const opCode3 = c3 ? opToCmpCode(c3.op) : 0;
  const neg3 = c3?.negate === true;

  for (let A = -200; A <= 200; A++) {
    let matches = 0;
    for (let p = 0; p < len; p++) {
      const r1 = isA1 ? (zd1Arr[p] ? false : neg1 ? !evalCmpCode(lhs1Arr[p], opCode1, A) : evalCmpCode(lhs1Arr[p], opCode1, A)) : b1Arr[p] === 1;
      let res: boolean;
      if (!hasC2) {
        res = mNeg ? !r1 : r1;
      } else {
        const r2 = isA2 ? (zd2Arr[p] ? false : neg2 ? !evalCmpCode(lhs2Arr[p], opCode2, A) : evalCmpCode(lhs2Arr[p], opCode2, A)) : b2Arr[p] === 1;
        if (!hasC3) {
          res = combine2Bools(op1Or, mNeg, r1, r2);
        } else {
          const r3 = isA3 ? (zd3Arr[p] ? false : neg3 ? !evalCmpCode(lhs3Arr[p], opCode3, A) : evalCmpCode(lhs3Arr[p], opCode3, A)) : b3Arr[p] === 1;
          res = combine3Bools(op1Or, op2Or, isRight, mNeg, r1, r2, r3);
        }
      }
      if (res === wantYes) {
        matches++;
        if (matches > N) break;
      } else if (matches + (len - 1 - p) < N) {
        break;
      }
    }
    if (matches === N) outValidAs.push(A);
  }
  return outValidAs;
}

export function classifyPairsByA(
  model: ProgramModel,
  pairs: [number, number][],
  target: 'YES' | 'NO'
): { alwaysMatches: string[]; neverMatches: string[]; dependsOnA: string[] } {
  const alwaysMatches: string[] = [];
  const neverMatches: string[] = [];
  const dependsOnA: string[] = [];

  const wantYes = target === 'YES';
  const c1 = model.clause1;
  const c2 = model.clause2;
  const c3 = model.clause3;
  const hasC2 = Boolean(c2 && model.logicalOp);
  const hasC3 = Boolean(hasC2 && c3 && model.op2);
  const op1Or = model.logicalOp === 'or';
  const op2Or = model.op2 === 'or';
  const isRight = model.shape === 'right';
  const mNeg = model.negate === true;

  const isA1 = isSimpleAClause(c1);
  const isA2 = hasC2 && isSimpleAClause(c2);
  const isA3 = hasC3 && isSimpleAClause(c3);
  const aCount = (isA1 ? 1 : 0) + (isA2 ? 1 : 0) + (isA3 ? 1 : 0);

  if (aCount === 1) {
    const aClause = isA1 ? c1 : isA2 ? c2! : c3!;
    const aOpCode = opToCmpCode(aClause.op);
    const aNeg = aClause.negate === true;

    for (let i = 0; i < pairs.length; i++) {
      const [s, t] = pairs[i];
      let outF: boolean;
      let outT: boolean;

      if (!hasC2) {
        outF = mNeg;
        outT = !mNeg;
      } else if (!hasC3) {
        if (isA1) {
          const b2 = evalClause(c2!, s, t, 0);
          outF = combine2Bools(op1Or, mNeg, false, b2);
          outT = combine2Bools(op1Or, mNeg, true, b2);
        } else {
          const b1 = evalClause(c1, s, t, 0);
          outF = combine2Bools(op1Or, mNeg, b1, false);
          outT = combine2Bools(op1Or, mNeg, b1, true);
        }
      } else if (isA1) {
        const b2 = evalClause(c2!, s, t, 0);
        const b3 = evalClause(c3!, s, t, 0);
        outF = combine3Bools(op1Or, op2Or, isRight, mNeg, false, b2, b3);
        outT = combine3Bools(op1Or, op2Or, isRight, mNeg, true, b2, b3);
      } else if (isA2) {
        const b1 = evalClause(c1, s, t, 0);
        const b3 = evalClause(c3!, s, t, 0);
        outF = combine3Bools(op1Or, op2Or, isRight, mNeg, b1, false, b3);
        outT = combine3Bools(op1Or, op2Or, isRight, mNeg, b1, true, b3);
      } else {
        const b1 = evalClause(c1, s, t, 0);
        const b2 = evalClause(c2!, s, t, 0);
        outF = combine3Bools(op1Or, op2Or, isRight, mNeg, b1, b2, false);
        outT = combine3Bools(op1Or, op2Or, isRight, mNeg, b1, b2, true);
      }

      const label = `(${s}, ${t})`;
      if (outF === outT || isClauseZeroDiv(aClause, s, t)) {
        if (outF === wantYes) alwaysMatches.push(label);
        else neverMatches.push(label);
      } else {
        const wantR = outT === wantYes;
        const wantCmp = aNeg ? !wantR : wantR;
        const effOp = wantCmp ? aOpCode : flipCmpCode(aOpCode);
        const lhs = precomputeClauseLhsRaw(aClause, s, t);
        let hasMatch = false;
        let hasNoMatch = false;
        for (let A = -200; A <= 200; A++) {
          if (evalCmpCode(lhs, effOp, A)) {
            hasMatch = true;
          } else {
            hasNoMatch = true;
          }
          if (hasMatch && hasNoMatch) break;
        }
        if (hasMatch && !hasNoMatch) alwaysMatches.push(label);
        else if (!hasMatch && hasNoMatch) neverMatches.push(label);
        else dependsOnA.push(label);
      }
    }
    return { alwaysMatches, neverMatches, dependsOnA };
  }

  for (let i = 0; i < pairs.length; i++) {
    const [s, t] = pairs[i];
    let hasMatch = false;
    let hasNoMatch = false;

    for (let A = -200; A <= 200; A++) {
      const res = evalModel(model, s, t, A);
      const isTarget = wantYes ? res : !res;
      if (isTarget) {
        hasMatch = true;
      } else {
        hasNoMatch = true;
      }
      if (hasMatch && hasNoMatch) break;
    }

    const label = `(${s}, ${t})`;
    if (hasMatch && !hasNoMatch) {
      alwaysMatches.push(label);
    } else if (!hasMatch && hasNoMatch) {
      neverMatches.push(label);
    } else {
      dependsOnA.push(label);
    }
  }

  return { alwaysMatches, neverMatches, dependsOnA };
}

function getArithDescription(clause: Clause): string {
  if (!clause.arith) return '';
  const v = clause.variable;
  const k = clause.arith.operand;
  if (clause.arith.op === '%') {
    if (typeof k === 'number') {
      if (clause.value === 's' || clause.value === 't') {
        return `"${v} % ${k}" — остаток от деления числа ${v} на ${k}; сравнивается со значением ${clause.value}`;
      }
      if (k === 2 && clause.op === '==' && clause.value === 0) {
        return `"${v} % 2 == 0" означает, что число ${v} чётное`;
      }
      if (k === 2 && clause.op === '==' && clause.value === 1) {
        return `"${v} % 2 == 1" означает, что число ${v} нечётное`;
      }
      if (clause.op === '==' && clause.value === 0) {
        return `"${v} % ${k} == 0" означает, что число ${v} делится на ${k} без остатка`;
      }
      if (clause.op === '!=' && clause.value === 0) {
        return `"${v} % ${k} != 0" означает, что число ${v} не делится на ${k} нацело`;
      }
      return `"${v} % ${k}" — остаток от деления числа ${v} на ${k}`;
    } else {
      return `"${v} % ${k}" — остаток от деления числа ${v} на ${k}`;
    }
  } else if (clause.arith.op === '//') {
    if (typeof k === 'number' && (clause.value === 's' || clause.value === 't')) {
      return `"${v} // ${k}" — результат целочисленного деления числа ${v} на ${k}; сравнивается со значением ${clause.value}`;
    }
    return `"${v} // ${k}" — результат целочисленного деления числа ${v} на ${k}`;
  }
  return '';
}

function getMulDescription(clause: Clause): string {
  if (!clause.mul) return '';
  const otherVar = clause.variable === 's' ? 't' : 's';
  return `${clause.mul.k} * ${otherVar} — это число ${otherVar}, умноженное на ${clause.mul.k}`;
}

export function getModelClauses(model: ProgramModel): Clause[] {
  const clauses: Clause[] = [model.clause1];
  if (model.clause2) clauses.push(model.clause2);
  if (model.clause3) clauses.push(model.clause3);
  return clauses;
}

export function hasBranchCoverage(
  model: ProgramModel,
  pairs: [number, number][],
  A: number
): boolean {
  const len = pairs.length;
  if (len === 0) return false;
  let c1True = 0;
  for (let i = 0; i < len; i++) {
    if (evalClause(model.clause1, pairs[i][0], pairs[i][1], A)) c1True++;
  }
  if (c1True === 0 || c1True === len) return false;

  if (model.clause2) {
    let c2True = 0;
    for (let i = 0; i < len; i++) {
      if (evalClause(model.clause2, pairs[i][0], pairs[i][1], A)) c2True++;
    }
    if (c2True === 0 || c2True === len) return false;
  }

  if (model.clause3) {
    let c3True = 0;
    for (let i = 0; i < len; i++) {
      if (evalClause(model.clause3, pairs[i][0], pairs[i][1], A)) c3True++;
    }
    if (c3True === 0 || c3True === len) return false;
  }
  return true;
}

export function hasClauseSignificance(
  model: ProgramModel,
  pairs: [number, number][],
  A: number
): boolean {
  const c1 = model.clause1;
  const c2 = model.clause2;
  const c3 = model.clause3;
  const hasC2 = Boolean(c2 && model.logicalOp);
  const hasC3 = Boolean(hasC2 && c3 && model.op2);
  const op1Or = model.logicalOp === 'or';
  const op2Or = model.op2 === 'or';
  const isRight = model.shape === 'right';
  const mNeg = model.negate === true;

  let sig1 = false;
  let sig2 = !hasC2;
  let sig3 = !hasC3;

  for (let i = 0; i < pairs.length; i++) {
    const s = pairs[i][0];
    const t = pairs[i][1];
    const r1 = evalClause(c1, s, t, A);
    if (!hasC2) {
      if (!isClauseZeroDiv(c1, s, t)) sig1 = true;
      if (sig1) break;
      continue;
    }
    const r2 = evalClause(c2!, s, t, A);
    if (!hasC3) {
      const base = combine2Bools(op1Or, mNeg, r1, r2);
      if (!sig1 && !isClauseZeroDiv(c1, s, t) && combine2Bools(op1Or, mNeg, !r1, r2) !== base) sig1 = true;
      if (!sig2 && !isClauseZeroDiv(c2!, s, t) && combine2Bools(op1Or, mNeg, r1, !r2) !== base) sig2 = true;
      if (sig1 && sig2) break;
    } else {
      const r3 = evalClause(c3!, s, t, A);
      const base = combine3Bools(op1Or, op2Or, isRight, mNeg, r1, r2, r3);
      if (!sig1 && !isClauseZeroDiv(c1, s, t) && combine3Bools(op1Or, op2Or, isRight, mNeg, !r1, r2, r3) !== base) sig1 = true;
      if (!sig2 && !isClauseZeroDiv(c2!, s, t) && combine3Bools(op1Or, op2Or, isRight, mNeg, r1, !r2, r3) !== base) sig2 = true;
      if (!sig3 && !isClauseZeroDiv(c3!, s, t) && combine3Bools(op1Or, op2Or, isRight, mNeg, r1, r2, !r3) !== base) sig3 = true;
      if (sig1 && sig2 && sig3) break;
    }
  }
  return sig1 && sig2 && sig3;
}

const R1_B1 = new Uint8Array(961);
const R1_B2 = new Uint8Array(961);
const R1_B3 = new Uint8Array(961);
const R1_AFALSE = new Uint8Array(961);
const R1_ATRUE = new Uint8Array(961);

export function hasRedundantClauseOnGrid(model: ProgramModel): boolean {
  if (!model.clause2 || !model.logicalOp) return false;
  const c1 = model.clause1;
  const c2 = model.clause2;
  const c3 = model.clause3;
  const isThree = Boolean(c3 && model.op2);
  const op1Or = model.logicalOp === 'or';
  const op2Or = model.op2 === 'or';
  const isRight = model.shape === 'right';
  const mNeg = model.negate === true;

  const isA1 = isSimpleAClause(c1);
  const isA2 = isSimpleAClause(c2);
  const isA3 = isThree && isSimpleAClause(c3);
  const aCount = (isA1 ? 1 : 0) + (isA2 ? 1 : 0) + (isA3 ? 1 : 0);

  let sMin = -10;
  let tMin = -10;
  const checkArithBounds = (c: Clause): boolean => {
    if (!c.arith) return true;
    if (c.variable === 's') {
      if (sMin < 0) sMin = 0;
    } else if (tMin < 0) {
      tMin = 0;
    }
    if (typeof c.arith.operand === 'number') {
      if (c.arith.operand <= 0) return false;
    } else if (c.arith.operand === 's') {
      if (sMin < 1) sMin = 1;
    } else {
      if (tMin < 1) tMin = 1;
    }
    return true;
  };
  if (!checkArithBounds(c1) || !checkArithBounds(c2) || (isThree && !checkArithBounds(c3!))) {
    return false;
  }

  // Fallback for >= 2 A-clauses (not generated in L1/L3, kept for completeness)
  if (aCount >= 2) {
    const k = isThree ? 3 : 2;
    for (let idx = 0; idx < k; idx++) {
      for (let pass = 0; pass < 2; pass++) {
        const constVal = pass === 1;
        let sameAll = true;
        for (let s = sMin; s <= 20 && sameAll; s++) {
          for (let t = tMin; t <= 20 && sameAll; t++) {
            for (let A = -20; A <= 20; A++) {
              const r1 = evalClause(c1, s, t, A);
              const r2 = evalClause(c2, s, t, A);
              const r3 = isThree ? evalClause(c3!, s, t, A) : false;
              const orig = isThree
                ? combine3Bools(op1Or, op2Or, isRight, mNeg, r1, r2, r3)
                : combine2Bools(op1Or, mNeg, r1, r2);
              const mod = isThree
                ? combine3Bools(
                    op1Or,
                    op2Or,
                    isRight,
                    mNeg,
                    idx === 0 ? constVal : r1,
                    idx === 1 ? constVal : r2,
                    idx === 2 ? constVal : r3
                  )
                : combine2Bools(
                    op1Or,
                    mNeg,
                    idx === 0 ? constVal : r1,
                    idx === 1 ? constVal : r2
                  );
              if (orig !== mod) {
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
  }

  let cnt = 0;
  const aClause = isA1 ? c1 : isA2 ? c2 : isA3 ? c3! : null;
  const aOp = aClause ? aClause.op : '>';
  const aNeg = aClause ? aClause.negate === true : false;

  for (let s = sMin; s <= 20; s++) {
    for (let t = tMin; t <= 20; t++) {
      if (!isA1) R1_B1[cnt] = evalClause(c1, s, t, 0) ? 1 : 0;
      if (!isA2) R1_B2[cnt] = evalClause(c2, s, t, 0) ? 1 : 0;
      if (isThree && !isA3) R1_B3[cnt] = evalClause(c3!, s, t, 0) ? 1 : 0;
      if (aClause) {
        const lhs = precomputeClauseLhsRaw(aClause, s, t);
        let rt: boolean;
        let rf: boolean;
        switch (aOp) {
          case '>': rt = lhs > -20; rf = lhs <= 20; break;
          case '<': rt = lhs < 20; rf = lhs >= -20; break;
          case '>=': rt = lhs >= -20; rf = lhs < 20; break;
          case '<=': rt = lhs <= 20; rf = lhs > -20; break;
          case '==': rt = lhs >= -20 && lhs <= 20; rf = true; break;
          default: rt = true; rf = lhs >= -20 && lhs <= 20; break;
        }
        R1_ATRUE[cnt] = (aNeg ? rf : rt) ? 1 : 0;
        R1_AFALSE[cnt] = (aNeg ? rt : rf) ? 1 : 0;
      }
      cnt++;
    }
  }

  if (cnt === 0) return false;

  let r0F = true;
  let r0T = true;
  let r1F = true;
  let r1T = true;
  let r2F = isThree;
  let r2T = isThree;

  if (aCount === 0) {
    for (let k = 0; k < cnt; k++) {
      const b1 = R1_B1[k] === 1;
      const b2 = R1_B2[k] === 1;
      if (!isThree) {
        const orig = combine2Bools(op1Or, mNeg, b1, b2);
        if (r0F && combine2Bools(op1Or, mNeg, false, b2) !== orig) r0F = false;
        if (r0T && combine2Bools(op1Or, mNeg, true, b2) !== orig) r0T = false;
        if (r1F && combine2Bools(op1Or, mNeg, b1, false) !== orig) r1F = false;
        if (r1T && combine2Bools(op1Or, mNeg, b1, true) !== orig) r1T = false;
        if (!(r0F || r0T || r1F || r1T)) return false;
      } else {
        const b3 = R1_B3[k] === 1;
        const orig = combine3Bools(op1Or, op2Or, isRight, mNeg, b1, b2, b3);
        if (r0F && combine3Bools(op1Or, op2Or, isRight, mNeg, false, b2, b3) !== orig) r0F = false;
        if (r0T && combine3Bools(op1Or, op2Or, isRight, mNeg, true, b2, b3) !== orig) r0T = false;
        if (r1F && combine3Bools(op1Or, op2Or, isRight, mNeg, b1, false, b3) !== orig) r1F = false;
        if (r1T && combine3Bools(op1Or, op2Or, isRight, mNeg, b1, true, b3) !== orig) r1T = false;
        if (r2F && combine3Bools(op1Or, op2Or, isRight, mNeg, b1, b2, false) !== orig) r2F = false;
        if (r2T && combine3Bools(op1Or, op2Or, isRight, mNeg, b1, b2, true) !== orig) r2T = false;
        if (!(r0F || r0T || r1F || r1T || r2F || r2T)) return false;
      }
    }
  } else {
    const aPos = isA1 ? 0 : isA2 ? 1 : 2;
    for (let k = 0; k < cnt; k++) {
      const cf = R1_AFALSE[k] === 1;
      const ct = R1_ATRUE[k] === 1;
      for (let pass = 0; pass < 2; pass++) {
        const av = pass === 1;
        if (av ? !ct : !cf) continue;
        if (!isThree) {
          const b1 = aPos === 0 ? av : R1_B1[k] === 1;
          const b2 = aPos === 1 ? av : R1_B2[k] === 1;
          const orig = combine2Bools(op1Or, mNeg, b1, b2);
          if (r0F && combine2Bools(op1Or, mNeg, false, b2) !== orig) r0F = false;
          if (r0T && combine2Bools(op1Or, mNeg, true, b2) !== orig) r0T = false;
          if (r1F && combine2Bools(op1Or, mNeg, b1, false) !== orig) r1F = false;
          if (r1T && combine2Bools(op1Or, mNeg, b1, true) !== orig) r1T = false;
          if (!(r0F || r0T || r1F || r1T)) return false;
        } else {
          const b1 = aPos === 0 ? av : R1_B1[k] === 1;
          const b2 = aPos === 1 ? av : R1_B2[k] === 1;
          const b3 = aPos === 2 ? av : R1_B3[k] === 1;
          const orig = combine3Bools(op1Or, op2Or, isRight, mNeg, b1, b2, b3);
          if (r0F && combine3Bools(op1Or, op2Or, isRight, mNeg, false, b2, b3) !== orig) r0F = false;
          if (r0T && combine3Bools(op1Or, op2Or, isRight, mNeg, true, b2, b3) !== orig) r0T = false;
          if (r1F && combine3Bools(op1Or, op2Or, isRight, mNeg, b1, false, b3) !== orig) r1F = false;
          if (r1T && combine3Bools(op1Or, op2Or, isRight, mNeg, b1, true, b3) !== orig) r1T = false;
          if (r2F && combine3Bools(op1Or, op2Or, isRight, mNeg, b1, b2, false) !== orig) r2F = false;
          if (r2T && combine3Bools(op1Or, op2Or, isRight, mNeg, b1, b2, true) !== orig) r2T = false;
          if (!(r0F || r0T || r1F || r1T || r2F || r2T)) return false;
        }
      }
    }
  }

  return r0F || r0T || r1F || r1T || r2F || r2T;
}

function hasDegenerateGroupFast(
  isRight: boolean,
  op1Or: boolean,
  op2Or: boolean,
  aPos: number,
  b1: Uint8Array,
  b2: Uint8Array,
  b3: Uint8Array,
  aLhs: Int32Array,
  aZero: Uint8Array,
  aOpRaw: number,
  aNeg: boolean
): boolean {
  const gOpOr = isRight ? op2Or : op1Or;
  const idxX = isRight ? 1 : 0;
  const idxY = isRight ? 2 : 1;
  const xIsA = aPos === idxX;
  const yIsA = aPos === idxY;

  if (!xIsA && !yIsA) {
    const arrX = idxX === 0 ? b1 : b2;
    const arrY = idxY === 1 ? b2 : b3;
    const first = gOpOr ? (arrX[0] === 1 || arrY[0] === 1) : (arrX[0] === 1 && arrY[0] === 1);
    for (let p = 1; p < 9; p++) {
      const val = gOpOr ? (arrX[p] === 1 || arrY[p] === 1) : (arrX[p] === 1 && arrY[p] === 1);
      if (val !== first) return false;
    }
    return true;
  }

  const fixedArr = xIsA ? (idxY === 1 ? b2 : b3) : (idxX === 0 ? b1 : b2);
  let firstVal: boolean | null = null;
  for (let p = 0; p < 9; p++) {
    const f = fixedArr[p] === 1;
    for (let A = -200; A <= 200; A++) {
      const ra = aZero[p] ? false : (aNeg ? !evalCmpCode(aLhs[p], aOpRaw, A) : evalCmpCode(aLhs[p], aOpRaw, A));
      const v = gOpOr ? (f || ra) : (f && ra);
      if (firstVal === null) firstVal = v;
      else if (v !== firstVal) return false;
    }
  }
  return true;
}

export interface BoundaryPlantStats {
  applied: number;
  skippedNoLhs: number;
  skippedInvariant: number;
  skippedIndist: number;
}

export function emptyPlantStats(): BoundaryPlantStats {
  return {
    applied: 0,
    skippedNoLhs: 0,
    skippedInvariant: 0,
    skippedIndist: 0,
  };
}

function flipM1Op(op: ComparisonOp): ComparisonOp | null {
  switch (op) {
    case '<': return '<=';
    case '<=': return '<';
    case '>': return '>=';
    case '>=': return '>';
    default: return null;
  }
}

function hasDegenerateGroupOnPairs(
  model: ProgramModel,
  pairs: ReadonlyArray<[number, number]>
): boolean {
  if (!model.clause3 || !model.clause2 || !model.logicalOp || !model.op2) return false;
  if (model.shape !== 'left' && model.shape !== 'right') return false;
  const isRight = model.shape === 'right';
  const gA = isRight ? model.clause2 : model.clause1;
  const gB = isRight ? model.clause3 : model.clause2;
  const gOpOr = (isRight ? model.op2 : model.logicalOp) === 'or';
  const aIsFirst = isSimpleAClause(gA);
  const aIsSecond = isSimpleAClause(gB);

  if (!aIsFirst && !aIsSecond) {
    const first = gOpOr
      ? evalClause(gA, pairs[0][0], pairs[0][1], 0) || evalClause(gB, pairs[0][0], pairs[0][1], 0)
      : evalClause(gA, pairs[0][0], pairs[0][1], 0) && evalClause(gB, pairs[0][0], pairs[0][1], 0);
    for (let p = 1; p < pairs.length; p++) {
      const s = pairs[p][0];
      const t = pairs[p][1];
      const v = gOpOr
        ? evalClause(gA, s, t, 0) || evalClause(gB, s, t, 0)
        : evalClause(gA, s, t, 0) && evalClause(gB, s, t, 0);
      if (v !== first) return false;
    }
    return true;
  }

  const aClause = aIsFirst ? gA : gB;
  const fixedClause = aIsFirst ? gB : gA;
  const aOpRaw = opToCmpCode(aClause.op);
  const aNeg = aClause.negate === true;
  let firstVal: boolean | null = null;

  for (let p = 0; p < pairs.length; p++) {
    const s = pairs[p][0];
    const t = pairs[p][1];
    const f = evalClause(fixedClause, s, t, 0);
    const zd = isClauseZeroDiv(aClause, s, t);
    const lhs = zd ? 0 : precomputeClauseLhsRaw(aClause, s, t);
    for (let A = -200; A <= 200; A++) {
      const ra = zd ? false : (aNeg ? !evalCmpCode(lhs, aOpRaw, A) : evalCmpCode(lhs, aOpRaw, A));
      const v = gOpOr ? (f || ra) : (f && ra);
      if (firstVal === null) firstVal = v;
      else if (v !== firstVal) return false;
    }
  }
  return true;
}

interface PlantBoundaryParams {
  level: 1 | 2 | 3;
  model: ProgramModel;
  pairs: [number, number][];
  target: 'YES' | 'NO';
  sMin: number;
  sMax: number;
  tMin: number;
  tMax: number;
  N?: number;
  questionType?: Level2QuestionType;
  requireWide?: boolean;
  validAs?: number[];
  correctAnswer: string;
  refA?: number;
  stats?: BoundaryPlantStats;
}

interface PlantBoundaryResult {
  pairs: [number, number][];
  validAs?: number[];
  correctAnswer: string;
  refA: number;
  plantedCount: number;
}

function clauseLhsRhsForPlant(
  c: Clause,
  s: number,
  t: number
): { lhs: number; rhs: number } | null {
  if (isClauseZeroDiv(c, s, t)) return null;
  const lhs = precomputeClauseLhsRaw(c, s, t);
  let rhs: number;
  if (c.mul) {
    rhs = c.mul.k * (c.variable === 's' ? t : s);
  } else if (typeof c.value === 'number') {
    rhs = c.value;
  } else {
    rhs = c.value === 's' ? s : t;
  }
  return { lhs, rhs };
}

function plantBoundaryPairs(params: PlantBoundaryParams): PlantBoundaryResult {
  const {
    level,
    model,
    pairs,
    target,
    sMin,
    sMax,
    tMin,
    tMax,
    N,
    questionType,
    requireWide,
    stats,
  } = params;

  const curPairs: [number, number][] = pairs.map((p): [number, number] => [p[0], p[1]]);
  let curValidAs = params.validAs;
  let curAns = params.correctAnswer;
  let curRefA = params.refA ?? 0;
  let plantedCount = 0;
  let usedMask = 0;

  const clauses = getModelClauses(model);
  const validAsBuf1: number[] = [];
  const validAsBuf2: number[] = [];
  const wantYes = target === 'YES';

  const l1EqClauses =
    level === 1
      ? clauses.filter((ec) => ec.op === '==' || ec.op === '!=')
      : [];

  for (let ci = 0; ci < clauses.length; ci++) {
    if (plantedCount >= 2) break;
    const cl = clauses[ci];
    if (cl.value === 'A') continue;
    const m1Op = flipM1Op(cl.op);
    if (!m1Op) continue;

    let hasBoundary = false;
    for (let i = 0; i < curPairs.length; i++) {
      const lr = clauseLhsRhsForPlant(cl, curPairs[i][0], curPairs[i][1]);
      if (lr && lr.lhs === lr.rhs) {
        hasBoundary = true;
        break;
      }
    }
    if (hasBoundary) continue;

    const mutClause: Clause = { ...cl, op: m1Op };
    const mutModel: ProgramModel = {
      ...model,
      clause1: ci === 0 ? mutClause : model.clause1,
      clause2: model.clause2 ? (ci === 1 ? mutClause : model.clause2) : undefined,
      clause3: model.clause3 ? (ci === 2 ? mutClause : model.clause3) : undefined,
    };

    const isVarS = cl.variable === 's';
    const vMin = isVarS ? sMin : tMin;
    const vMax = isVarS ? sMax : tMax;

    let sawLhs = false;
    let sawValidInv = false;
    let clausePlanted = false;

    for (let idx = 0; idx < curPairs.length; idx++) {
      if ((usedMask & (1 << idx)) !== 0) continue;
      const origS = curPairs[idx][0];
      const origT = curPairs[idx][1];
      const origV = isVarS ? origS : origT;
      const fixedV = isVarS ? origT : origS;

      let bestV: number | null = null;
      if (!cl.arith) {
        let targetV: number | null = null;
        if (cl.mul) {
          targetV = cl.mul.k * fixedV;
        } else if (typeof cl.value === 'number') {
          targetV = cl.value;
        } else if (cl.value === 's' || cl.value === 't') {
          if (cl.value !== cl.variable) targetV = fixedV;
        }
        if (targetV !== null && targetV >= vMin && targetV <= vMax) {
          bestV = targetV;
        }
      } else {
        let bestDist = Infinity;
        for (let x = vMin; x <= vMax; x++) {
          const cs = isVarS ? x : fixedV;
          const ct = isVarS ? fixedV : x;
          const lr = clauseLhsRhsForPlant(cl, cs, ct);
          if (lr && lr.lhs === lr.rhs) {
            const d = Math.abs(x - origV);
            if (bestV === null || d < bestDist || (d === bestDist && x < bestV)) {
              bestV = x;
              bestDist = d;
            }
          }
        }
      }

      if (bestV === null) continue;
      sawLhs = true;

      const candS = isVarS ? bestV : origS;
      const candT = isVarS ? origT : bestV;
      curPairs[idx] = [candS, candT];

      let invOk = true;
      let candAns = '';
      let candRefA = 0;

      if (level === 1) {
        // L1 invariant 1: equality 3..5 rule for every ==/!= clause (including s == t)
        for (let ei = 0; ei < l1EqClauses.length; ei++) {
          const eqCl: Clause = { ...l1EqClauses[ei], op: '==', negate: false };
          let eqCnt = 0;
          for (let p = 0; p < curPairs.length; p++) {
            if (evalClause(eqCl, curPairs[p][0], curPairs[p][1], 0)) eqCnt++;
          }
          if (eqCnt < 3 || eqCnt > 5) {
            invOk = false;
            break;
          }
        }
        // L1 invariant 2: branch coverage
        if (invOk && !hasBranchCoverage(model, curPairs, 0)) {
          invOk = false;
        }
        // L1 invariant 3: non-degenerate target count
        if (invOk) {
          let yesCnt = 0;
          for (let p = 0; p < curPairs.length; p++) {
            if (evalModel(model, curPairs[p][0], curPairs[p][1], 0)) yesCnt++;
          }
          const noCnt = curPairs.length - yesCnt;
          const tc = wantYes ? yesCnt : noCnt;
          if (yesCnt === 0 || noCnt === 0 || tc === 0) {
            invOk = false;
          } else {
            candAns = String(tc);
          }
        }
      } else {
        collectValidAsFast(model, curPairs, target, N!, validAsBuf1);
        const vLen = validAsBuf1.length;
        if (vLen === 0 || (level === 3 && requireWide && vLen < 2)) {
          invOk = false;
        } else {
          const minAVal = validAsBuf1[0];
          const maxAVal = validAsBuf1[vLen - 1];
          const incMin = minAVal === -200;
          const incMax = maxAVal === 200;

          if (questionType === 'count') {
            if (incMin || incMax || vLen < 1 || vLen > 10) invOk = false;
            else {
              candAns = String(vLen);
              candRefA = minAVal;
            }
          } else if (questionType === 'max') {
            if (incMax) invOk = false;
            else {
              candAns = String(maxAVal);
              candRefA = maxAVal;
            }
          } else {
            if (incMin) invOk = false;
            else {
              candAns = String(minAVal);
              candRefA = minAVal;
            }
          }

          if (invOk && !hasBranchCoverage(model, curPairs, candRefA)) {
            invOk = false;
          }
          if (invOk && level === 3) {
            if (!hasClauseSignificance(model, curPairs, candRefA)) {
              invOk = false;
            } else if (
              model.clause3 &&
              (model.shape === 'left' || model.shape === 'right') &&
              hasDegenerateGroupOnPairs(model, curPairs)
            ) {
              invOk = false;
            }
          }
        }
      }

      if (!invOk) {
        curPairs[idx] = [origS, origT];
        continue;
      }
      sawValidInv = true;

      let mutDistinguishable = false;
      if (level === 1) {
        let mutYes = 0;
        for (let p = 0; p < curPairs.length; p++) {
          if (evalModel(mutModel, curPairs[p][0], curPairs[p][1], 0)) mutYes++;
        }
        const mutTc = wantYes ? mutYes : curPairs.length - mutYes;
        mutDistinguishable = String(mutTc) !== candAns;
      } else {
        collectValidAsFast(mutModel, curPairs, target, N!, validAsBuf2);
        if (validAsBuf2.length === 0) {
          mutDistinguishable = true;
        } else {
          const mutAns =
            questionType === 'count'
              ? String(validAsBuf2.length)
              : questionType === 'max'
                ? String(validAsBuf2[validAsBuf2.length - 1])
                : String(validAsBuf2[0]);
          mutDistinguishable = mutAns !== candAns;
        }
      }

      if (!mutDistinguishable) {
        curPairs[idx] = [origS, origT];
        continue;
      }

      usedMask |= 1 << idx;
      curAns = candAns;
      curRefA = candRefA;
      if (level !== 1) {
        curValidAs = validAsBuf1.slice();
      }
      plantedCount++;
      clausePlanted = true;
      if (stats) stats.applied++;
      break;
    }

    if (!clausePlanted && stats) {
      if (!sawLhs) stats.skippedNoLhs++;
      else if (!sawValidInv) stats.skippedInvariant++;
      else stats.skippedIndist++;
    }
  }

  return {
    pairs: curPairs,
    validAs: curValidAs,
    correctAnswer: curAns,
    refA: curRefA,
    plantedCount,
  };
}

export function buildOperatorNotes(model: ProgramModel): string[] {
  const notes: string[] = [];
  for (const c of getModelClauses(model)) {
    if (c.arith) {
      const desc = getArithDescription(c);
      if (desc) notes.push(`   - ${desc}`);
    }
    if (c.mul) {
      const desc = getMulDescription(c);
      if (desc) notes.push(`   - ${desc}`);
    }
  }
  if (model.clause3 && (model.shape === 'left' || model.shape === 'right')) {
    if (model.omitParens) {
      const c1Py = formatClause(model.clause1, 'Python');
      const c2Py = formatClause(model.clause2!, 'Python');
      const c3Py = formatClause(model.clause3, 'Python');
      if (model.shape === 'right') {
        notes.push(
          `   - И выполняется раньше ИЛИ: запись «${c1Py} или ${c2Py} и ${c3Py}» означает «${c1Py} или (${c2Py} и ${c3Py})»`
        );
      } else {
        notes.push(
          `   - И выполняется раньше ИЛИ: запись «${c1Py} и ${c2Py} или ${c3Py}» означает «(${c1Py} и ${c2Py}) или ${c3Py}»`
        );
      }
    } else {
      notes.push(`   - Скобки задают порядок: сначала вычисляется то, что в скобках`);
    }
  }
  return notes;
}

export function buildBreakdownLines(
  model: ProgramModel,
  pairs: [number, number][],
  target: 'YES' | 'NO',
  A = 0
): string[] {
  const lines: string[] = [];
  if (model.clause3 && model.clause2 && model.logicalOp && model.op2) {
    const op1Ru = model.logicalOp === 'or' ? 'ИЛИ' : 'И';
    const op2Ru = model.op2 === 'or' ? 'ИЛИ' : 'И';
    const shape = model.shape ?? (model.logicalOp === model.op2 ? 'flat' : 'left');
    for (const [s, t] of pairs) {
      const w1 = evalClause(model.clause1, s, t, A) ? 'истина' : 'ложь';
      const w2 = evalClause(model.clause2, s, t, A) ? 'истина' : 'ложь';
      const w3 = evalClause(model.clause3, s, t, A) ? 'истина' : 'ложь';
      const res = evalModel(model, s, t, A);
      let exprRu: string;
      if (shape === 'left') {
        exprRu = `(${w1} ${op1Ru} ${w2}) ${op2Ru} ${w3}`;
      } else if (shape === 'right') {
        exprRu = `${w1} ${op1Ru} (${w2} ${op2Ru} ${w3})`;
      } else {
        exprRu = `${w1} ${op1Ru} ${w2} ${op2Ru} ${w3}`;
      }
      if (model.negate) {
        exprRu = `НЕ (${exprRu})`;
      }
      lines.push(`(${s}, ${t}): ${exprRu} → ${res ? 'истина' : 'ложь'}`);
    }
    return lines;
  }

  for (let i = 0; i < pairs.length; i++) {
    const [s, t] = pairs[i];
    const c1 = evalClause(model.clause1, s, t, A);
    const c2 = model.clause2 ? evalClause(model.clause2, s, t, A) : true;
    const res = evalModel(model, s, t, A);
    const output = res ? 'YES' : 'NO';
    const isTarget = output === target;
    const opRu = model.logicalOp === 'or' ? 'ИЛИ' : 'И';

    let c1Str = formatClause(model.clause1, 'Python');
    c1Str = c1Str.replace(/\bs\b/g, String(s)).replace(/\bt\b/g, String(t));

    let c2Str = model.clause2 ? formatClause(model.clause2, 'Python') : '';
    if (c2Str) {
      c2Str = c2Str.replace(/\bs\b/g, String(s)).replace(/\bt\b/g, String(t));
    }

    let c1Status = c1 ? 'истина' : 'ложь';
    if (model.clause1.negate) {
      const c1Raw = evalClause({ ...model.clause1, negate: false }, s, t, A);
      c1Status = `${c1Raw ? 'истина' : 'ложь'} → после НЕ: ${c1 ? 'истина' : 'ложь'}`;
    }

    let c2Status = c2 ? 'истина' : 'ложь';
    if (model.clause2?.negate) {
      const c2Raw = evalClause({ ...model.clause2, negate: false }, s, t, A);
      c2Status = `${c2Raw ? 'истина' : 'ложь'} → после НЕ: ${c2 ? 'истина' : 'ложь'}`;
    }

    const exprBody =
      `${c1Str} [${c1Status}] ` +
      `${model.clause2 ? `${opRu} ${c2Str} [${c2Status}] ` : ''}`;

    const modelNegNote = model.negate
      ? `not (${exprBody.trimEnd()}) [${!res ? 'истина' : 'ложь'} → после НЕ: ${res ? 'истина' : 'ложь'}] `
      : exprBody;

    lines.push(
      `${i + 1}) Пара (${s}, ${t}): ` +
      modelNegNote +
      `=> результат: ${output} ${isTarget ? '✓' : ''}`
    );
  }
  return lines;
}

export function buildThreeClauseExplanation(
  model: ProgramModel,
  pairs: [number, number][],
  target: 'YES' | 'NO',
  N: number,
  questionType: Level2QuestionType,
  validAs: number[],
  correctAnswer: string
): string {
  const pythonCond = formatCondition(model, 'Python');
  const { alwaysMatches, neverMatches, dependsOnA } = classifyPairsByA(model, pairs, target);
  const explanationLines: string[] = [];
  explanationLines.push(`ПОЛНЫЙ ПОШАГОВЫЙ РАЗБОР:\n`);
  explanationLines.push(`Условие программы (Python): ${pythonCond}`);
  explanationLines.push(`Целевой результат: ровно ${N} ${pluralTimes(N)} выводится "${target}".\n`);
  if (model.negate || model.clause1.negate || model.clause2?.negate || model.clause3?.negate) {
    explanationLines.push(`Пояснение: НЕ (…) меняет результат условия на противоположный: если условие в скобках истинно, то после НЕ оно ложно, и наоборот.\n`);
  }

  explanationLines.push(`1) Пояснение к условным операторам:`);
  explanationLines.push(...buildOperatorNotes(model));
  explanationLines.push(``);

  explanationLines.push(`2) Анализ 9 пар чисел:`);
  explanationLines.push(`   - Пары, которые ВСЕГДА выводят "${target}" (независимо от A): ${alwaysMatches.length > 0 ? alwaysMatches.join(', ') : 'нет'}`);
  explanationLines.push(`   - Пары, которые НИКОГДА не выводят "${target}": ${neverMatches.length > 0 ? neverMatches.join(', ') : 'нет'}`);
  explanationLines.push(`   - Пары, вывод которых зависит от значения A: ${dependsOnA.length > 0 ? dependsOnA.join(', ') : 'нет'}\n`);

  const refA = validAs.length > 0 ? validAs[0] : 0;
  explanationLines.push(`   Построчный разбор для A = ${refA}:`);
  for (const line of buildBreakdownLines(model, pairs, target, refA)) {
    explanationLines.push(`   - ${line}`);
  }
  explanationLines.push(``);

  explanationLines.push(`3) Поиск подходящих значений A:`);
  explanationLines.push(`   Проверив диапазон возможных значений A, находим все целые A, при которых ровно ${N} пар дают результат "${target}".`);
  explanationLines.push(`   Множество подходящих значений A: [${validAs.slice(0, 15).join(', ')}${validAs.length > 15 ? ', ...' : ''}]`);
  if (questionType === 'count') {
    explanationLines.push(`   Вопрос требует найти КОЛИЧЕСТВО таких значений A.`);
    explanationLines.push(`   Всего подходящих значений: ${validAs.length}.`);
  } else if (questionType === 'max') {
    explanationLines.push(`   Вопрос требует найти НАИБОЛЬШЕЕ из этих значений A.`);
    explanationLines.push(`   Максимальное A: ${Math.max(...validAs)}.`);
  } else {
    explanationLines.push(`   Вопрос требует найти НАИМЕНЬШЕЕ из этих значений A.`);
    explanationLines.push(`   Минимальное A: ${Math.min(...validAs)}.`);
  }
  explanationLines.push(`\nПравильный ответ: ${correctAnswer}`);
  return explanationLines.join('\n');
}

const makeSimpleClauseL1 = (varName: 's' | 't', rng: RNG): Clause => {
  const r = rng.next();
  let op: ComparisonOp;
  if (r < 0.2) op = '>';
  else if (r < 0.4) op = '<';
  else if (r < 0.6) op = '>=';
  else if (r < 0.8) op = '<=';
  else if (r < 0.9) op = '==';
  else op = '!=';

  const otherVar = varName === 's' ? 't' : 's';
  const compareWithVar = rng.next() < 0.35;
  if (compareWithVar) {
    return { variable: varName, op, value: otherVar };
  } else {
    const val = rng.int(0, 15); // 0..15
    return { variable: varName, op, value: val };
  }
};

const makeArithClauseL1 = (varName: 's' | 't', rng: RNG): Clause => {
  const ops: ComparisonOp[] = ['>', '<', '>=', '<=', '==', '!='];
  const kList = [2, 3, 4, 5];
  const otherVar = varName === 's' ? 't' : 's';
  const r = rng.next();

  if (r < 0.35) {
    // 35%: X % k op r
    const k = rng.pick(kList);
    const op: ComparisonOp = rng.next() < 0.7 ? '==' : '!=';
    const val = rng.next() < 0.5 ? 0 : (op === '==' && k === 2 ? 1 : rng.int(0, k - 1));
    return { variable: varName, arith: { op: '%', operand: k }, op, value: val };
  } else if (r < 0.55) {
    // 20%: X // k op c
    const k = rng.pick(kList);
    const op = rng.pick(ops);
    const val = rng.int(1, 5); // 1..5
    return { variable: varName, arith: { op: '//', operand: k }, op, value: val };
  } else if (r < 0.85) {
    // 30%: экзаменационная форма X % k == Y / X // k == Y
    const k = rng.pick(kList);
    const arithOp: '%' | '//' = rng.next() < 0.5 ? '%' : '//';
    const op: ComparisonOp = rng.next() < 0.8 ? '==' : '!=';
    return { variable: varName, arith: { op: arithOp, operand: k }, op, value: otherVar };
  } else {
    // 15%: делитель-переменная X % Y op r или X // Y op c
    const arithOp: '%' | '//' = rng.next() < 0.5 ? '%' : '//';
    if (arithOp === '%') {
      const op: ComparisonOp = rng.next() < 0.6
        ? (rng.next() < 0.5 ? '==' : '!=')
        : rng.pick(ops);
      const val = rng.int(0, 3); // 0..3
      return { variable: varName, arith: { op: '%', operand: otherVar }, op, value: val };
    } else {
      const op = rng.pick(ops);
      const val = rng.int(1, 4); // 1..4
      return { variable: varName, arith: { op: '//', operand: otherVar }, op, value: val };
    }
  }
};

function hasDuplicatePairs(pairs: [number, number][]): boolean {
  for (let i = 0; i < pairs.length; i++) {
    const si = pairs[i][0];
    const ti = pairs[i][1];
    for (let j = i + 1; j < pairs.length; j++) {
      if (pairs[j][0] === si && pairs[j][1] === ti) return true;
    }
  }
  return false;
}

export interface L1RejectStats {
  attempts: number;
  redundant: number;
  pairChecks: number;
  eqRule: number;
  coverage: number;
  allSameTarget: number;
  duplicatePairs: number;
  accepted: number;
  plantStats: BoundaryPlantStats;
}

const generateLevel1Core = (rng: RNG, stats?: L1RejectStats) => {
  const logicalOps: LogicalOp[] = ['or', 'and'];

  let model: ProgramModel = { clause1: { variable: 's', op: '>', value: 10 } };
  let pairs: [number, number][] = [];
  let target: 'YES' | 'NO' = 'YES';
  let targetCount = 0;

  let attempts = 0;
  while (attempts < 200) {
    attempts++;
    if (stats) stats.attempts++;
    const singleClause = rng.next() < 0.2;
    if (singleClause) {
      const useArith = rng.next() < 0.3;
      const clause1 = useArith ? makeArithClauseL1('s', rng) : makeSimpleClauseL1('s', rng);
      model = { clause1 };
    } else {
      const useArith = rng.next() < 0.45;
      const logOp = rng.pick(logicalOps);
      if (useArith) {
        if (rng.next() < 0.5) {
          const clause1 = makeArithClauseL1('s', rng);
          const clause2 = makeSimpleClauseL1('t', rng);
          model = { clause1, clause2, logicalOp: logOp };
        } else {
          const clause1 = makeSimpleClauseL1('s', rng);
          const clause2 = makeArithClauseL1('t', rng);
          model = { clause1, clause2, logicalOp: logOp };
        }
      } else {
        const clause1 = makeSimpleClauseL1('s', rng);
        const clause2 = makeSimpleClauseL1('t', rng);
        model = { clause1, clause2, logicalOp: logOp };
      }
    }

    if (model.clause2 && rng.next() < 0.20) {
      const pickFirst = rng.next() < 0.5;
      if (pickFirst) {
        if (model.clause1.op !== '!=') {
          model.clause1.negate = true;
        } else if (model.clause2.op !== '!=') {
          model.clause2.negate = true;
        }
      } else {
        if (model.clause2.op !== '!=') {
          model.clause2.negate = true;
        } else if (model.clause1.op !== '!=') {
          model.clause1.negate = true;
        }
      }
    }

    if (model.clause2 && hasRedundantClauseOnGrid(model)) {
      if (stats) stats.redundant++;
      continue;
    }

    const hasArith = Boolean(model.clause1.arith || model.clause2?.arith);

    const sIsDivisor = (model.clause1.arith?.operand === 's') || (model.clause2?.arith?.operand === 's');
    const tIsDivisor = (model.clause1.arith?.operand === 't') || (model.clause2?.arith?.operand === 't');

    const usesConstDivS = (model.clause1.variable === 's' && model.clause1.arith?.op === '//' && typeof model.clause1.arith.operand === 'number') ||
                         (model.clause2?.variable === 's' && model.clause2?.arith?.op === '//' && typeof model.clause2.arith.operand === 'number');
    const usesConstDivT = (model.clause1.variable === 't' && model.clause1.arith?.op === '//' && typeof model.clause1.arith.operand === 'number') ||
                         (model.clause2?.variable === 't' && model.clause2?.arith?.op === '//' && typeof model.clause2.arith.operand === 'number');

    const sMin = !hasArith ? -10 : (sIsDivisor ? 1 : 0);
    const sMax = !hasArith ? 15 : (usesConstDivS ? 20 : 15);
    const tMin = !hasArith ? -10 : (tIsDivisor ? 1 : 0);
    const tMax = !hasArith ? 15 : (usesConstDivT ? 20 : 15);

    const samplePair = (): [number, number] => [rng.int(sMin, sMax), rng.int(tMin, tMax)];

    const modelClauses: Clause[] = model.clause2 ? [model.clause1, model.clause2] : [model.clause1];
    const eqClauses = modelClauses.filter((c) => c.op === '==' || c.op === '!=');

    target = rng.next() < 0.5 ? 'YES' : 'NO';

    let pairAttempts = 0;
    let validPairsFound = false;

    while (pairAttempts < 50) {
      pairAttempts++;
      if (stats) stats.pairChecks++;
      const numPairs = 9;
      pairs = [];

      for (let i = 0; i < numPairs; i++) {
        pairs.push(samplePair());
      }

      // Правило равенства: для каждого условия с == или != равенство (==) должно выполняться в 3..5 парах из 9
      let eqRuleOk = true;
      for (let ci = 0; ci < eqClauses.length; ci++) {
        const c = eqClauses[ci];
        const eqClause: Clause = { ...c, op: '==', negate: false };
        const eqIndices: number[] = [];
        const nonEqIndices: number[] = [];
        for (let idx = 0; idx < numPairs; idx++) {
          if (evalClause(eqClause, pairs[idx][0], pairs[idx][1], 0)) {
            eqIndices.push(idx);
          } else {
            nonEqIndices.push(idx);
          }
        }

        if (eqIndices.length > 5) {
          eqRuleOk = false;
          break;
        }

        if (eqIndices.length < 3) {
          const desired = rng.int(3, 5);
          const needed = desired - eqIndices.length;

          // Prefer indices where other eq-clauses are not currently satisfied to avoid clobbering
          const otherEqClauses = eqClauses
            .filter((_, j) => j !== ci)
            .map((oc): Clause => ({ ...oc, op: '==', negate: false }));
          const cleanNonEq: number[] = [];
          const sharedNonEq: number[] = [];
          for (const idx of nonEqIndices) {
            const satisfiesOther = otherEqClauses.some((oc) =>
              evalClause(oc, pairs[idx][0], pairs[idx][1], 0)
            );
            if (satisfiesOther) sharedNonEq.push(idx);
            else cleanNonEq.push(idx);
          }
          const chosenIndices = [
            ...rng.shuffle(cleanNonEq),
            ...rng.shuffle(sharedNonEq),
          ].slice(0, needed);

          const isSimpleVarEq = !c.arith && (c.value === 's' || c.value === 't');
          for (const idx of chosenIndices) {
            if (isSimpleVarEq) {
              const [curS, curT] = pairs[idx];
              if (c.variable === 's') {
                if (curS >= tMin && curS <= tMax) {
                  pairs[idx] = [curS, curS];
                } else if (curT >= sMin && curT <= sMax) {
                  pairs[idx] = [curT, curT];
                } else {
                  const v = rng.int(Math.max(sMin, tMin), Math.min(sMax, tMax));
                  pairs[idx] = [v, v];
                }
              } else {
                if (curT >= sMin && curT <= sMax) {
                  pairs[idx] = [curT, curT];
                } else if (curS >= tMin && curS <= tMax) {
                  pairs[idx] = [curS, curS];
                } else {
                  const v = rng.int(Math.max(sMin, tMin), Math.min(sMax, tMax));
                  pairs[idx] = [v, v];
                }
              }
            } else {
              let implanted = false;
              for (let tryCount = 0; tryCount < 300; tryCount++) {
                const [ns, nt] = samplePair();
                if (evalClause(eqClause, ns, nt, 0)) {
                  pairs[idx] = [ns, nt];
                  implanted = true;
                  break;
                }
              }
              if (!implanted) {
                eqRuleOk = false;
                break;
              }
            }
          }
          if (!eqRuleOk) break;
        }
      }

      if (!eqRuleOk) {
        if (stats) stats.eqRule++;
        continue;
      }

      // Финальная перепроверка правила равенства (важно, когда оба условия содержат == / !=)
      if (eqClauses.length > 0) {
        let allInRange = true;
        for (const c of eqClauses) {
          const eqClause: Clause = { ...c, op: '==', negate: false };
          let eqCnt = 0;
          for (const [s, t] of pairs) {
            if (evalClause(eqClause, s, t, 0)) eqCnt++;
          }
          if (eqCnt < 3 || eqCnt > 5) {
            allInRange = false;
            break;
          }
        }
        if (!allInRange) {
          if (stats) stats.eqRule++;
          continue;
        }
      }

      // Branch coverage check
      let c1TrueCount = 0;
      let c2TrueCount = 0;
      for (const [s, t] of pairs) {
        if (evalClause(model.clause1, s, t, 0)) c1TrueCount++;
        if (model.clause2 && evalClause(model.clause2, s, t, 0)) c2TrueCount++;
      }

      if (c1TrueCount === 0 || c1TrueCount === 9) {
        if (stats) stats.coverage++;
        continue;
      }
      if (model.clause2 && (c2TrueCount === 0 || c2TrueCount === 9)) {
        if (stats) stats.coverage++;
        continue;
      }

      let yesCount = 0;
      for (const [s, t] of pairs) {
        if (evalModel(model, s, t, 0)) {
          yesCount++;
        }
      }
      const noCount = pairs.length - yesCount;
      targetCount = target === 'YES' ? yesCount : noCount;

      if (yesCount > 0 && noCount > 0 && targetCount > 0) {
        const attemptPlantStats = stats ? emptyPlantStats() : undefined;
        const planted = plantBoundaryPairs({
          level: 1,
          model,
          pairs,
          target,
          sMin,
          sMax,
          tMin,
          tMax,
          correctAnswer: String(targetCount),
          stats: attemptPlantStats,
        });
        if (hasDuplicatePairs(planted.pairs)) {
          if (stats) stats.duplicatePairs++;
          continue;
        }
        if (stats && attemptPlantStats) {
          stats.plantStats.applied += attemptPlantStats.applied;
          stats.plantStats.skippedNoLhs += attemptPlantStats.skippedNoLhs;
          stats.plantStats.skippedInvariant += attemptPlantStats.skippedInvariant;
          stats.plantStats.skippedIndist += attemptPlantStats.skippedIndist;
        }
        pairs = planted.pairs;
        targetCount = Number(planted.correctAnswer);
        if (stats) stats.accepted++;
        validPairsFound = true;
        break;
      }
      if (stats) stats.allSameTarget++;
    }

    if (validPairsFound) {
      break;
    }
  }

  const pairsFormatted = pairs.map(([s, t]) => `(${s}, ${t})`).join('; ');
  const pairsStr = pairs.map(([s, t]) => `(${s}, ${t})`).join(', ');
  const correctAnswer = String(targetCount);

  const statementIntro = 'Ниже на пяти языках программирования записан один и тот же алгоритм:';
  const questionStr = `Было проведено ${pairs.length} запусков программы, при которых в качестве параметров s и t вводились следующие пары чисел:\n${pairsFormatted}\n\nСколько раз программа выведет "${target}"?`;

  const shortHint = `Для каждого из ${pairs.length} запусков с парой чисел (s, t) подставьте s и t в условие программы. Если условие истинно, программа печатает "YES", иначе — "NO". Посчитайте количество запусков, давших результат "${target}".`;

  const breakdownLines: string[] = [];
  breakdownLines.push(`Проверим условие для каждой из ${pairs.length} пар чисел:\n`);

  const hasNegate = Boolean(model.negate || model.clause1.negate || model.clause2?.negate);
  if (model.clause1.arith || (model.clause2 && model.clause2.arith) || hasNegate) {
    breakdownLines.push(`Пояснение к операторам:`);
    if (model.clause1.arith) {
      const desc = getArithDescription(model.clause1);
      if (desc) breakdownLines.push(`- ${desc}`);
    }
    if (model.clause2 && model.clause2.arith) {
      const desc = getArithDescription(model.clause2);
      if (desc) breakdownLines.push(`- ${desc}`);
    }
    if (hasNegate) {
      breakdownLines.push(`- НЕ (…) меняет результат условия на противоположный: если условие в скобках истинно, то после НЕ оно ложно, и наоборот.`);
    }
    breakdownLines.push(``);
  }

  for (let i = 0; i < pairs.length; i++) {
    const [s, t] = pairs[i];
    const c1 = evalClause(model.clause1, s, t, 0);
    const c2 = model.clause2 ? evalClause(model.clause2, s, t, 0) : true;
    const res = evalModel(model, s, t, 0);
    const output = res ? 'YES' : 'NO';
    const isTarget = output === target;

    const opRu = model.logicalOp === 'or' ? 'ИЛИ' : 'И';

    let c1Str = formatClause(model.clause1, 'Python');
    c1Str = c1Str.replace(/\bs\b/g, String(s)).replace(/\bt\b/g, String(t));

    let c2Str = model.clause2 ? formatClause(model.clause2, 'Python') : '';
    if (c2Str) {
      c2Str = c2Str.replace(/\bs\b/g, String(s)).replace(/\bt\b/g, String(t));
    }

    let c1Status = c1 ? 'истина' : 'ложь';
    if (model.clause1.negate) {
      const c1Raw = evalClause({ ...model.clause1, negate: false }, s, t, 0);
      c1Status = `${c1Raw ? 'истина' : 'ложь'} → после НЕ: ${c1 ? 'истина' : 'ложь'}`;
    }

    let c2Status = c2 ? 'истина' : 'ложь';
    if (model.clause2?.negate) {
      const c2Raw = evalClause({ ...model.clause2, negate: false }, s, t, 0);
      c2Status = `${c2Raw ? 'истина' : 'ложь'} → после НЕ: ${c2 ? 'истина' : 'ложь'}`;
    }

    const exprBody =
      `${c1Str} [${c1Status}] ` +
      `${model.clause2 ? `${opRu} ${c2Str} [${c2Status}] ` : ''}`;

    const modelNegNote = model.negate
      ? `not (${exprBody.trimEnd()}) [${!res ? 'истина' : 'ложь'} → после НЕ: ${res ? 'истина' : 'ложь'}] `
      : exprBody;

    breakdownLines.push(
      `${i + 1}) Пара (${s}, ${t}): ` +
      modelNegNote +
      `=> результат: ${output} ${isTarget ? '✓' : ''}`
    );
  }

  breakdownLines.push(`\nВсего выведено "${target}": ${correctAnswer} ${pluralTimes(targetCount)}.`);

  const ifCond = buildIfCondIndex(model, target);
  const pythonSnippet = 
`x = [${pairsStr}]  # пары чисел (s, t)
cnt = 0
for i in x:  # i[0] — это s, i[1] — это t
    if ${ifCond}:
        cnt += 1
print(cnt)`;

  const hint = breakdownLines.join('\n') + `\n\n--- Решение перебором на Python ---\n\n` + pythonSnippet;

  return {
    level: 1,
    model,
    pairs,
    pairsStr,
    target,
    correctAnswer,
    statementIntro,
    questionStr,
    shortHint,
    hint,
    pythonSnippet
  };
};

export function generateLevel1WithStats(rng: RNG) {
  const stats: L1RejectStats = {
    attempts: 0,
    redundant: 0,
    pairChecks: 0,
    eqRule: 0,
    coverage: 0,
    allSameTarget: 0,
    duplicatePairs: 0,
    accepted: 0,
    plantStats: emptyPlantStats(),
  };
  const data = generateLevel1Core(rng, stats);
  return { data, stats };
}

const generateLevel1 = (rng: RNG) => generateLevel1Core(rng);

type Level2QuestionType = 'count' | 'max' | 'min';

export interface L2GenStats {
  attempts: number;
  pairChecks: number;
  negativeAnswer: number;
  duplicatePairs: number;
  plantStats: BoundaryPlantStats;
}

const generateLevel2Core = (rng: RNG, stats?: L2GenStats) => {
  const ops: ComparisonOp[] = ['>', '<', '>=', '<='];
  const logicalOps: LogicalOp[] = ['or', 'and'];
  const questionTypes: Level2QuestionType[] = ['count', 'max', 'min'];

  let model: ProgramModel = { clause1: { variable: 's', op: '>', value: 10 } };
  let pairs: [number, number][] = [];
  let target: 'YES' | 'NO' = 'YES';
  let questionType: Level2QuestionType = 'count';
  let N = 3;
  let validAs: number[] = [];
  let correctAnswer = '';

  let attempts = 0;
  while (attempts < 300) {
    attempts++;
    if (stats) stats.attempts++;

    const useConstArith = rng.next() < 0.20;
    const aInSecondClause = rng.next() < 0.7;
    const constVar = aInSecondClause ? 's' : 't';
    const aVar = aInSecondClause ? 't' : 's';

    let clauseConst: Clause;
    if (useConstArith) {
      const arithOp: '%' | '//' = rng.next() < 0.5 ? '%' : '//';
      const k = rng.pick([2, 3, 4, 5]);
      if (arithOp === '%') {
        const op: ComparisonOp = rng.next() < 0.7 ? '==' : '!=';
        const val = rng.next() < 0.5 ? 0 : rng.int(0, k - 1);
        clauseConst = { variable: constVar, arith: { op: '%', operand: k }, op, value: val };
      } else {
        const op = rng.pick(ops);
        const val = rng.int(1, 8);
        clauseConst = { variable: constVar, arith: { op: '//', operand: k }, op, value: val };
      }
    } else {
      const opConst = rng.pick(ops);
      const valConst = rng.int(4, 15); // 4..15
      clauseConst = { variable: constVar, op: opConst, value: valConst };
    }

    const opA = rng.pick(ops);
    const logOp = rng.pick(logicalOps);
    const clauseA: Clause = { variable: aVar, op: opA, value: 'A' };

    model = aInSecondClause
      ? { clause1: clauseConst, clause2: clauseA, logicalOp: logOp }
      : { clause1: clauseA, clause2: clauseConst, logicalOp: logOp };

    const hasArith = Boolean(model.clause1.arith || model.clause2?.arith);
    if (!hasArith && rng.next() < 0.25) {
      if (rng.next() < 0.60) {
        if (rng.next() < 0.5) {
          model.clause1.negate = true;
        } else if (model.clause2) {
          model.clause2.negate = true;
        }
      } else {
        model.negate = true;
      }
    }

    const useNegatives = rng.next() < 0.80;

    target = rng.next() < 0.5 ? 'YES' : 'NO';
    questionType = rng.pick(questionTypes);
    N = rng.int(3, 8); // 3..8

    let pairAttempts = 0;
    let validModelPairsFound = false;

    while (pairAttempts < 50) {
      pairAttempts++;
      if (stats) stats.pairChecks++;

      pairs = [];
      for (let i = 0; i < 9; i++) {
        let s: number;
        let t: number;
        if (hasArith) {
          const otherVal = useNegatives ? rng.int(-10, 15) : rng.int(1, 22);
          const constVal = rng.int(0, 20);
          if (constVar === 's') {
            s = constVal;
            t = otherVal;
          } else {
            s = otherVal;
            t = constVal;
          }
        } else if (useNegatives) {
          s = rng.int(-10, 15);
          t = rng.int(-10, 15);
        } else {
          s = rng.int(1, 22);
          t = rng.int(1, 22);
        }
        pairs.push([s, t]);
      }

      validAs = [];
      for (let A = -200; A <= 200; A++) {
        let matches = 0;
        for (const [s, t] of pairs) {
          const isYes = evalModel(model, s, t, A);
          if ((target === 'YES' && isYes) || (target === 'NO' && !isYes)) {
            matches++;
          }
        }
        if (matches === N) {
          validAs.push(A);
        }
      }

      if (validAs.length === 0) continue;

      const includesMinBoundary = validAs.includes(-200);
      const includesMaxBoundary = validAs.includes(200);

      let currentAns = '';
      let refA: number | null = null;

      if (questionType === 'count') {
        if (includesMinBoundary || includesMaxBoundary) continue;
        if (validAs.length < 1 || validAs.length > 10) continue;
        currentAns = String(validAs.length);
        refA = validAs[0];
      } else if (questionType === 'max') {
        if (includesMaxBoundary) continue;
        const maxA = Math.max(...validAs);
        currentAns = String(maxA);
        refA = maxA;
      } else if (questionType === 'min') {
        if (includesMinBoundary) continue;
        const minA = Math.min(...validAs);
        currentAns = String(minA);
        refA = minA;
      }

      if (refA === null) continue;

      // Branch coverage check on refA
      let c1TrueCount = 0;
      let c2TrueCount = 0;
      for (const [s, t] of pairs) {
        if (evalClause(model.clause1, s, t, refA)) c1TrueCount++;
        if (model.clause2 && evalClause(model.clause2, s, t, refA)) c2TrueCount++;
      }

      if (c1TrueCount === 0 || c1TrueCount === 9) continue;
      if (model.clause2 && (c2TrueCount === 0 || c2TrueCount === 9)) continue;

      const sMin = hasArith && constVar === 's' ? 0 : (useNegatives ? -10 : 1);
      const sMax = hasArith && constVar === 's' ? 20 : (useNegatives ? 15 : 22);
      const tMin = hasArith && constVar === 't' ? 0 : (useNegatives ? -10 : 1);
      const tMax = hasArith && constVar === 't' ? 20 : (useNegatives ? 15 : 22);

      const attemptPlantStats = stats ? emptyPlantStats() : undefined;
      const planted = plantBoundaryPairs({
        level: 2,
        model,
        pairs,
        target,
        sMin,
        sMax,
        tMin,
        tMax,
        N,
        questionType,
        validAs,
        correctAnswer: currentAns,
        refA,
        stats: attemptPlantStats,
      });
      if ((questionType === 'max' || questionType === 'min') && Number(planted.correctAnswer) < 0) {
        if (stats) stats.negativeAnswer++;
        continue;
      }
      if (hasDuplicatePairs(planted.pairs)) {
        if (stats) stats.duplicatePairs++;
        continue;
      }
      if (stats && attemptPlantStats) {
        stats.plantStats.applied += attemptPlantStats.applied;
        stats.plantStats.skippedNoLhs += attemptPlantStats.skippedNoLhs;
        stats.plantStats.skippedInvariant += attemptPlantStats.skippedInvariant;
        stats.plantStats.skippedIndist += attemptPlantStats.skippedIndist;
      }
      pairs = planted.pairs;
      validAs = planted.validAs!;
      correctAnswer = planted.correctAnswer;
      validModelPairsFound = true;
      break;
    }

    if (validModelPairsFound) {
      break;
    }
  }

  const pairsFormatted = pairs.map(([s, t]) => `(${s}, ${t})`).join('; ');
  const pairsStr = pairs.map(([s, t]) => `(${s}, ${t})`).join(', ');

  let questionTypeName = '';
  if (questionType === 'count') {
    questionTypeName = `Укажите количество целых значений A, при которых программа выведет "${target}" ровно ${N} ${pluralTimes(N)}.`;
  } else if (questionType === 'max') {
    questionTypeName = `Укажите наибольшее целое значение A, при котором программа выведет "${target}" ровно ${N} ${pluralTimes(N)}.`;
  } else {
    questionTypeName = `Укажите наименьшее целое значение A, при котором программа выведет "${target}" ровно ${N} ${pluralTimes(N)}.`;
  }

  const statementIntro = 'Ниже на пяти языках программирования записан один и тот же алгоритм:';
  const questionStr = `Было проведено 9 запусков программы, при которых в качестве параметров s и t вводились следующие пары чисел:\n${pairsFormatted}\n\n${questionTypeName}`;

  const shortHint = `Определите, какие из 9 пар дают результат "${target}" независимо от значения A, а для остальных пар найдите условие на A. Подберите параметр A так, чтобы получилось ровно ${N} совпадений.`;

  const pythonCond = formatCondition(model, 'Python');

  const { alwaysMatches, neverMatches, dependsOnA } = classifyPairsByA(model, pairs, target);

  const explanationLines: string[] = [];
  explanationLines.push(`ПОЛНЫЙ ПОШАГОВЫЙ РАЗБОР:\n`);
  explanationLines.push(`Условие программы (Python): ${pythonCond}`);
  explanationLines.push(`Целевой результат: ровно ${N} ${pluralTimes(N)} выводится "${target}".\n`);
  if (model.negate || model.clause1.negate || model.clause2?.negate) {
    explanationLines.push(`Пояснение: НЕ (…) меняет результат условия на противоположный: если условие в скобках истинно, то после НЕ оно ложно, и наоборот.\n`);
  }
  if (model.clause1.arith || model.clause2?.arith) {
    explanationLines.push(`Пояснение к условным операторам:`);
    if (model.clause1.arith) {
      const desc = getArithDescription(model.clause1);
      if (desc) explanationLines.push(`   - ${desc}`);
    }
    if (model.clause2?.arith) {
      const desc = getArithDescription(model.clause2);
      if (desc) explanationLines.push(`   - ${desc}`);
    }
    explanationLines.push(``);
  }

  explanationLines.push(`1) Анализ 9 пар чисел:`);
  explanationLines.push(`   - Пары, которые ВСЕГДА выводят "${target}" (независимо от A): ${alwaysMatches.length > 0 ? alwaysMatches.join(', ') : 'нет'}`);
  explanationLines.push(`   - Пары, которые НИКОГДА не выводят "${target}": ${neverMatches.length > 0 ? neverMatches.join(', ') : 'нет'}`);
  explanationLines.push(`   - Пары, вывод которых зависит от значения A: ${dependsOnA.length > 0 ? dependsOnA.join(', ') : 'нет'}\n`);

  explanationLines.push(`2) Поиск подходящих значений A:`);
  explanationLines.push(`   Проверив диапазон возможных значений A, находим все целые A, при которых ровно ${N} пар дают результат "${target}".`);
  explanationLines.push(`   Множество подходящих значений A: [${validAs.slice(0, 15).join(', ')}${validAs.length > 15 ? ', ...' : ''}]`);

  if (questionType === 'count') {
    explanationLines.push(`   Вопрос требует найти КОЛИЧЕСТВО таких значений A.`);
    explanationLines.push(`   Всего подходящих значений: ${validAs.length}.`);
  } else if (questionType === 'max') {
    explanationLines.push(`   Вопрос требует найти НАИБОЛЬШЕЕ из этих значений A.`);
    explanationLines.push(`   Максимальное A: ${Math.max(...validAs)}.`);
  } else {
    explanationLines.push(`   Вопрос требует найти НАИМЕНЬШЕЕ из этих значений A.`);
    explanationLines.push(`   Минимальное A: ${Math.min(...validAs)}.`);
  }

  explanationLines.push(`\nПравильный ответ: ${correctAnswer}`);

  const ifCond = buildIfCondIndex(model, target);

  let pythonSnippet = '';
  if (questionType === 'count') {
    pythonSnippet =
`x = [${pairsStr}]  # пары чисел (s, t)
valid_A = []  # список подходящих значений A
for A in range(-200, 201):  # перебираем возможные A
    cnt = 0
    for i in x:  # i[0] — это s, i[1] — это t
        if ${ifCond}:
            cnt += 1
    if cnt == ${N}:
        valid_A.append(A)

print(len(valid_A))`;
  } else if (questionType === 'max') {
    pythonSnippet =
`x = [${pairsStr}]  # пары чисел (s, t)
result = -200  # для наибольшего A
for A in range(-200, 201):  # перебираем возможные A
    cnt = 0
    for i in x:  # i[0] — это s, i[1] — это t
        if ${ifCond}:
            cnt += 1
    if cnt == ${N}:
        result = max(result, A)  # обновляем максимальное A

print(result)`;
  } else {
    pythonSnippet =
`x = [${pairsStr}]  # пары чисел (s, t)
result = 200  # для наименьшего A
for A in range(-200, 201):  # перебираем возможные A
    cnt = 0
    for i in x:  # i[0] — это s, i[1] — это t
        if ${ifCond}:
            cnt += 1
    if cnt == ${N}:
        result = min(result, A)  # обновляем минимальное A

print(result)`;
  }

  const hint = explanationLines.join('\n') + `\n\n--- Решение перебором на Python ---\n\n` + pythonSnippet;
  const varNames = pickVarNames(2, rng);

  return {
    level: 2,
    model,
    pairs,
    pairsStr,
    target,
    N,
    questionType,
    correctAnswer,
    statementIntro,
    questionStr: renameVariables(questionStr, varNames),
    shortHint: renameVariables(shortHint, varNames),
    hint: renameVariables(hint, varNames),
    pythonSnippet: renameVariables(pythonSnippet, varNames),
    ...(varNames ? { varNames } : {}),
  };
};

export function generateLevel2WithStats(rng: RNG) {
  const stats: L2GenStats = {
    attempts: 0,
    pairChecks: 0,
    negativeAnswer: 0,
    duplicatePairs: 0,
    plantStats: emptyPlantStats(),
  };
  const data = generateLevel2Core(rng, stats);
  return { data, stats };
}

const generateLevel2 = (rng: RNG) => generateLevel2Core(rng);

const L3_WIDE_PROB = 0.75;
export const L3_THREE_PROB = 0.35;

export interface L3RejectStats {
  pairChecks: number;
  redundant: number;
  emptyValidAs: number;
  wide: number;
  filters: number;
  coverage: number;
  significance: number;
  degenerateGroup: number;
  duplicatePairs: number;
  accepted: number;
}

export interface L3GenStats {
  attempts: number;
  twoClause: L3RejectStats;
  threeClause: L3RejectStats;
  eligibleOmitTotal: number;
  eligibleOmitWant: number;
  omittedTotal: number;
  rightOrAndTotal: number;
  rightOrAndEffectiveTrap: number;
  rightOrAndOmitted: number;
  plantStats: BoundaryPlantStats;
}

function emptyRejectStats(): L3RejectStats {
  return {
    pairChecks: 0,
    redundant: 0,
    emptyValidAs: 0,
    wide: 0,
    filters: 0,
    coverage: 0,
    significance: 0,
    degenerateGroup: 0,
    duplicatePairs: 0,
    accepted: 0,
  };
}

function isEligibleOmitParens(model: ProgramModel): boolean {
  if (!model.clause3 || !model.logicalOp || !model.op2) return false;
  return (
    (model.shape === 'left' && model.logicalOp === 'and' && model.op2 === 'or') ||
    (model.shape === 'right' && model.logicalOp === 'or' && model.op2 === 'and')
  );
}

const generateLevel3Core = (rng: RNG, stats?: L3GenStats) => {
  const ops: ComparisonOp[] = ['>', '<', '>=', '<=', '==', '!='];
  const logicalOps: LogicalOp[] = ['or', 'and'];
  const questionTypes: Level2QuestionType[] = ['count', 'max', 'min'];

  let model: ProgramModel = { clause1: { variable: 's', op: '>', value: 10 } };
  let pairs: [number, number][] = [];
  let target: 'YES' | 'NO' = 'YES';
  let questionType: Level2QuestionType = 'count';
  let N = 3;
  let validAs: number[] = [];
  let correctAnswer = '';
  let refAForExplain = 0;

  // Scratch buffers allocated once per task generation (zero allocations inside pairChecks / A-sweep)
  const ps = new Int32Array(9);
  const pt = new Int32Array(9);
  const b1 = new Uint8Array(9);
  const b2 = new Uint8Array(9);
  const b3 = new Uint8Array(9);
  const aLhs = new Int32Array(9);
  const aZero = new Uint8Array(9);
  const depLhs = new Int32Array(9);
  const depOp = new Uint8Array(9);
  const validAsBuf: number[] = [];

  let attempts = 0;
  while (attempts < 300) {
    attempts++;
    if (stats) stats.attempts++;

    const isThreeClause = rng.next() < L3_THREE_PROB;
    const bucket = stats ? (isThreeClause ? stats.threeClause : stats.twoClause) : null;

    const makeClause = (varName: 's' | 't', isA: boolean, hasArith: boolean): Clause => {
      if (!hasArith) {
        const op = rng.pick(ops);
        const val = isA ? 'A' : rng.int(1, 20);
        return { variable: varName, op, value: val };
      }

      const arithOp: '%' | '//' = rng.next() < 0.5 ? '%' : '//';
      if (arithOp === '%') {
        const kList = [2, 3, 4, 5];
        const k = rng.pick(kList);
        if (isA) {
          const op = rng.next() < 0.7 ? '==' : rng.pick(ops);
          return { variable: varName, arith: { op: '%', operand: k }, op, value: 'A' };
        } else {
          const op = rng.next() < 0.7 ? '==' : '!=';
          const val = rng.next() < 0.5 ? 0 : rng.int(0, k - 1);
          return { variable: varName, arith: { op: '%', operand: k }, op, value: val };
        }
      } else {
        const kList = [2, 3, 4, 5];
        const k = rng.pick(kList);
        const op = rng.pick(ops);
        const val = isA ? 'A' : rng.int(1, 8);
        return { variable: varName, arith: { op: '//', operand: k }, op, value: val };
      }
    };

    if (!isThreeClause) {
      const aInSecondClause = rng.next() < 0.5;
      const constVar = aInSecondClause ? 's' : 't';
      const aVar = aInSecondClause ? 't' : 's';

      const constHasArith = rng.next() < 0.6;
      const aHasArith = constHasArith ? (rng.next() < 0.4) : true;

      const clauseConst = makeClause(constVar, false, constHasArith);
      const clauseA = makeClause(aVar, true, aHasArith);
      const logOp = rng.pick(logicalOps);

      model = aInSecondClause
        ? { clause1: clauseConst, clause2: clauseA, logicalOp: logOp }
        : { clause1: clauseA, clause2: clauseConst, logicalOp: logOp };

      if (rng.next() < 0.15) {
        const mulOps: ComparisonOp[] = ['>', '<', '>=', '<='];
        const mulClause: Clause = {
          variable: constVar,
          op: rng.pick(mulOps),
          value: aVar,
          mul: { k: rng.pick([2, 3]) },
        };
        if (aInSecondClause) {
          model.clause1 = mulClause;
        } else {
          model.clause2 = mulClause;
        }
      }

      if (rng.next() < 0.35) {
        const negRoll = rng.next();
        if (negRoll < 0.35) {
          if (rng.next() < 0.5) {
            model.clause1.negate = true;
          } else if (model.clause2) {
            model.clause2.negate = true;
          }
        } else if (negRoll < 0.60) {
          model.clause1.negate = true;
          if (model.clause2) {
            model.clause2.negate = true;
          }
        } else {
          model.negate = true;
        }
      }
    } else {
      const aPos = rng.int(0, 2);
      const vars: Array<'s' | 't'> = [
        rng.next() < 0.5 ? 's' : 't',
        rng.next() < 0.5 ? 's' : 't',
        rng.next() < 0.5 ? 's' : 't',
      ];
      if (vars[0] === vars[1] && vars[1] === vars[2]) {
        const flipIdx = aPos === 0 ? 1 : 0;
        vars[flipIdx] = vars[flipIdx] === 's' ? 't' : 's';
      }

      const makeThreeNonAClause = (varName: 's' | 't', hasArith: boolean): Clause => {
        if (!hasArith) {
          const ineqOps: ComparisonOp[] = ['>', '<', '>=', '<='];
          const op = rng.next() < 0.88 ? rng.pick(ineqOps) : rng.pick(ops);
          const val = rng.int(1, 12);
          return { variable: varName, op, value: val };
        }
        const arithOp: '%' | '//' = rng.next() < 0.5 ? '%' : '//';
        const k = rng.pick([2, 3, 4, 5]);
        if (arithOp === '%') {
          const op = rng.next() < 0.5 ? '==' : '!=';
          const val = rng.next() < 0.5 ? 0 : rng.int(0, k - 1);
          return { variable: varName, arith: { op: '%', operand: k }, op, value: val };
        }
        const ineqOps: ComparisonOp[] = ['>', '<', '>=', '<='];
        const op = rng.next() < 0.85 ? rng.pick(ineqOps) : rng.pick(ops);
        const maxVal = Math.max(1, Math.floor(15 / k));
        const val = rng.int(1, maxVal);
        return { variable: varName, arith: { op: '//', operand: k }, op, value: val };
      };

      const nonAIndices = [0, 1, 2].filter((idx) => idx !== aPos);
      const aHasArith = rng.next() < 0.35;
      let arithCount = aHasArith ? 1 : 0;

      const clauses: Clause[] = new Array(3);
      clauses[aPos] = makeClause(vars[aPos], true, aHasArith);

      for (const idx of nonAIndices) {
        const hasArith = arithCount < 2 && rng.next() < 0.35;
        if (hasArith) arithCount++;
        clauses[idx] = makeThreeNonAClause(vars[idx], hasArith);
      }

      if (rng.next() < 0.15) {
        const noArithNonA = nonAIndices.filter((idx) => !clauses[idx].arith);
        const mulIdx = noArithNonA.length > 0 ? rng.pick(noArithNonA) : rng.pick(nonAIndices);
        const mulOps: ComparisonOp[] = ['>', '<', '>=', '<='];
        const mulVar = vars[mulIdx];
        const otherVar = mulVar === 's' ? 't' : 's';
        clauses[mulIdx] = {
          variable: mulVar,
          op: rng.pick(mulOps),
          value: otherVar,
          mul: { k: rng.pick([2, 3]) },
        };
      }

      const op1 = rng.pick(logicalOps);
      const op2 = rng.pick(logicalOps);
      const shape: 'flat' | 'left' | 'right' =
        op1 === op2 ? 'flat' : rng.next() < 0.5 ? 'left' : 'right';

      model = {
        clause1: clauses[0],
        clause2: clauses[1],
        logicalOp: op1,
        clause3: clauses[2],
        op2,
        shape,
      };

      if (rng.next() < 0.35) {
        const negRoll = rng.next();
        if (negRoll < 0.35) {
          clauses[rng.int(0, 2)].negate = true;
        } else if (negRoll < 0.60) {
          const skip = rng.int(0, 2);
          for (let ci = 0; ci < 3; ci++) {
            if (ci !== skip) clauses[ci].negate = true;
          }
        } else {
          model.negate = true;
        }
      }
    }

    if (hasRedundantClauseOnGrid(model)) {
      if (bucket) bucket.redundant++;
      continue;
    }

    const c1 = model.clause1;
    const c2 = model.clause2!;
    const c3 = model.clause3;
    const isThree = Boolean(c3);

    const sUnderArith =
      (c1.variable === 's' && Boolean(c1.arith)) ||
      (c2.variable === 's' && Boolean(c2.arith)) ||
      (c3 ? c3.variable === 's' && Boolean(c3.arith) : false);
    const tUnderArith =
      (c1.variable === 't' && Boolean(c1.arith)) ||
      (c2.variable === 't' && Boolean(c2.arith)) ||
      (c3 ? c3.variable === 't' && Boolean(c3.arith) : false);
    const freeVarUseNegatives = (!sUnderArith || !tUnderArith) && rng.next() < 0.75;

    const sIsDivisor =
      c1.arith?.operand === 's' ||
      c2.arith?.operand === 's' ||
      (c3 ? c3.arith?.operand === 's' : false);
    const tIsDivisor =
      c1.arith?.operand === 't' ||
      c2.arith?.operand === 't' ||
      (c3 ? c3.arith?.operand === 't' : false);

    target = rng.next() < 0.5 ? 'YES' : 'NO';
    questionType = rng.pick(questionTypes);
    N = rng.int(2, 7); // 2..7
    const requireWide = rng.next() < L3_WIDE_PROB;

    const wantYes = target === 'YES';
    const op1Or = model.logicalOp === 'or';
    const op2Or = model.op2 === 'or';
    const isRight = model.shape === 'right';
    const mNeg = model.negate === true;
    const aPos = c1.value === 'A' ? 0 : c2.value === 'A' ? 1 : 2;
    const aClause = aPos === 0 ? c1 : aPos === 1 ? c2 : c3!;
    const aOpRaw = opToCmpCode(aClause.op);
    const aNeg = aClause.negate === true;

    const sMin = sIsDivisor ? 1 : (!sUnderArith && freeVarUseNegatives ? -10 : 0);
    const sMax = sIsDivisor ? 15 : (!sUnderArith && freeVarUseNegatives ? 15 : 20);
    const tMin = tIsDivisor ? 1 : (!tUnderArith && freeVarUseNegatives ? -10 : 0);
    const tMax = tIsDivisor ? 15 : (!tUnderArith && freeVarUseNegatives ? 15 : 20);

    let pairAttempts = 0;
    let validModelPairsFound = false;

    while (pairAttempts < 50) {
      pairAttempts++;
      if (bucket) bucket.pairChecks++;

      for (let i = 0; i < 9; i++) {
        let s: number;
        let t: number;
        if (sIsDivisor) {
          s = rng.int(1, 15);
        } else if (!sUnderArith && freeVarUseNegatives) {
          s = rng.int(-10, 15);
        } else {
          s = rng.int(0, 20);
        }

        if (tIsDivisor) {
          t = rng.int(1, 15);
        } else if (!tUnderArith && freeVarUseNegatives) {
          t = rng.int(-10, 15);
        } else {
          t = rng.int(0, 20);
        }
        ps[i] = s;
        pt[i] = t;
      }

      let baseMatches = 0;
      let depCount = 0;

      for (let p = 0; p < 9; p++) {
        const s = ps[p];
        const t = pt[p];
        let outF: boolean;
        let outT: boolean;

        if (!isThree) {
          if (aPos === 0) {
            const v2 = evalClause(c2, s, t, 0);
            b2[p] = v2 ? 1 : 0;
            outF = combine2Bools(op1Or, mNeg, false, v2);
            outT = combine2Bools(op1Or, mNeg, true, v2);
          } else {
            const v1 = evalClause(c1, s, t, 0);
            b1[p] = v1 ? 1 : 0;
            outF = combine2Bools(op1Or, mNeg, v1, false);
            outT = combine2Bools(op1Or, mNeg, v1, true);
          }
        } else if (aPos === 0) {
          const v2 = evalClause(c2, s, t, 0);
          const v3 = evalClause(c3!, s, t, 0);
          b2[p] = v2 ? 1 : 0;
          b3[p] = v3 ? 1 : 0;
          outF = combine3Bools(op1Or, op2Or, isRight, mNeg, false, v2, v3);
          outT = combine3Bools(op1Or, op2Or, isRight, mNeg, true, v2, v3);
        } else if (aPos === 1) {
          const v1 = evalClause(c1, s, t, 0);
          const v3 = evalClause(c3!, s, t, 0);
          b1[p] = v1 ? 1 : 0;
          b3[p] = v3 ? 1 : 0;
          outF = combine3Bools(op1Or, op2Or, isRight, mNeg, v1, false, v3);
          outT = combine3Bools(op1Or, op2Or, isRight, mNeg, v1, true, v3);
        } else {
          const v1 = evalClause(c1, s, t, 0);
          const v2 = evalClause(c2, s, t, 0);
          b1[p] = v1 ? 1 : 0;
          b2[p] = v2 ? 1 : 0;
          outF = combine3Bools(op1Or, op2Or, isRight, mNeg, v1, v2, false);
          outT = combine3Bools(op1Or, op2Or, isRight, mNeg, v1, v2, true);
        }

        const zd = isClauseZeroDiv(aClause, s, t);
        aZero[p] = zd ? 1 : 0;
        const lhs = zd ? 0 : precomputeClauseLhsRaw(aClause, s, t);
        aLhs[p] = lhs;

        if (outF === outT || zd) {
          if (outF === wantYes) baseMatches++;
        } else {
          const wantR = outT === wantYes;
          const wantCmp = aNeg ? !wantR : wantR;
          depLhs[depCount] = lhs;
          depOp[depCount] = wantCmp ? aOpRaw : flipCmpCode(aOpRaw);
          depCount++;
        }
      }

      if (baseMatches > N || baseMatches + depCount < N) {
        if (bucket) bucket.emptyValidAs++;
        continue;
      }

      validAsBuf.length = 0;
      const need = N - baseMatches;
      for (let A = -200; A <= 200; A++) {
        let matches = 0;
        for (let d = 0; d < depCount; d++) {
          if (evalCmpCode(depLhs[d], depOp[d], A)) {
            matches++;
            if (matches > need) break;
          } else if (matches + (depCount - 1 - d) < need) {
            break;
          }
        }
        if (matches === need) {
          validAsBuf.push(A);
        }
      }

      const vLen = validAsBuf.length;
      if (vLen === 0) {
        if (bucket) bucket.emptyValidAs++;
        continue;
      }

      const minAVal = validAsBuf[0];
      const maxAVal = validAsBuf[vLen - 1];
      const includesMinBoundary = minAVal === -200;
      const includesMaxBoundary = maxAVal === 200;

      if (requireWide && vLen < 2) {
        if (bucket) bucket.wide++;
        continue;
      }

      let currentAns = '';
      let refA: number | null = null;

      if (questionType === 'count') {
        if (includesMinBoundary || includesMaxBoundary || vLen < 1 || vLen > 10) {
          if (bucket) bucket.filters++;
          continue;
        }
        currentAns = String(vLen);
        refA = minAVal;
      } else if (questionType === 'max') {
        if (includesMaxBoundary) {
          if (bucket) bucket.filters++;
          continue;
        }
        currentAns = String(maxAVal);
        refA = maxAVal;
      } else if (questionType === 'min') {
        if (includesMinBoundary) {
          if (bucket) bucket.filters++;
          continue;
        }
        currentAns = String(minAVal);
        refA = minAVal;
      }

      if (refA === null) {
        if (bucket) bucket.filters++;
        continue;
      }

      // Fast branch coverage check at refA using precomputed non-A booleans & aLhs
      let c1True = 0;
      let c2True = 0;
      let c3True = 0;
      for (let p = 0; p < 9; p++) {
        const ra = aZero[p] ? false : (aNeg ? !evalCmpCode(aLhs[p], aOpRaw, refA) : evalCmpCode(aLhs[p], aOpRaw, refA));
        if (!isThree) {
          const r1 = aPos === 0 ? ra : b1[p] === 1;
          const r2 = aPos === 1 ? ra : b2[p] === 1;
          if (r1) c1True++;
          if (r2) c2True++;
        } else {
          const r1 = aPos === 0 ? ra : b1[p] === 1;
          const r2 = aPos === 1 ? ra : b2[p] === 1;
          const r3 = aPos === 2 ? ra : b3[p] === 1;
          if (r1) c1True++;
          if (r2) c2True++;
          if (r3) c3True++;
        }
      }
      if (c1True === 0 || c1True === 9 || c2True === 0 || c2True === 9 || (isThree && (c3True === 0 || c3True === 9))) {
        if (bucket) bucket.coverage++;
        continue;
      }

      // Fast significance check on precomputed values (non-A clauses at refA, A-clause over pairs)
      let sigOk = true;
      let sig1 = aPos === 0;
      let sig2 = aPos === 1;
      let sig3 = !isThree || aPos === 2;
      let sigA = false;
      for (let p = 0; p < 9; p++) {
        const ra = aZero[p] ? false : (aNeg ? !evalCmpCode(aLhs[p], aOpRaw, refA) : evalCmpCode(aLhs[p], aOpRaw, refA));
        if (!isThree) {
          const r1 = aPos === 0 ? ra : b1[p] === 1;
          const r2 = aPos === 1 ? ra : b2[p] === 1;
          const base = combine2Bools(op1Or, mNeg, r1, r2);
          if (!sig1 && combine2Bools(op1Or, mNeg, !r1, r2) !== base) sig1 = true;
          if (!sig2 && combine2Bools(op1Or, mNeg, r1, !r2) !== base) sig2 = true;
          if (!sigA && !aZero[p] && combine2Bools(op1Or, mNeg, aPos === 0 ? !r1 : r1, aPos === 1 ? !r2 : r2) !== base) {
            sigA = true;
          }
        } else {
          const r1 = aPos === 0 ? ra : b1[p] === 1;
          const r2 = aPos === 1 ? ra : b2[p] === 1;
          const r3 = aPos === 2 ? ra : b3[p] === 1;
          const base = combine3Bools(op1Or, op2Or, isRight, mNeg, r1, r2, r3);
          if (!sig1 && combine3Bools(op1Or, op2Or, isRight, mNeg, !r1, r2, r3) !== base) sig1 = true;
          if (!sig2 && combine3Bools(op1Or, op2Or, isRight, mNeg, r1, !r2, r3) !== base) sig2 = true;
          if (!sig3 && combine3Bools(op1Or, op2Or, isRight, mNeg, r1, r2, !r3) !== base) sig3 = true;
          if (
            !sigA &&
            !aZero[p] &&
            combine3Bools(op1Or, op2Or, isRight, mNeg, aPos === 0 ? !r1 : r1, aPos === 1 ? !r2 : r2, aPos === 2 ? !r3 : r3) !== base
          ) {
            sigA = true;
          }
        }
      }
      if (!sig1 || !sig2 || !sig3) {
        sigOk = false;
      } else if (!sigA) {
        // Flipping A-clause changes output iff outFalse !== outTrue and !aZero[p]
        if (depCount === 0) sigOk = false;
      }
      if (!sigOk) {
        if (bucket) bucket.significance++;
        continue;
      }

      if (
        isThree &&
        (model.shape === 'left' || model.shape === 'right') &&
        hasDegenerateGroupFast(
          isRight,
          op1Or,
          op2Or,
          aPos,
          b1,
          b2,
          b3,
          aLhs,
          aZero,
          aOpRaw,
          aNeg
        )
      ) {
        if (bucket) bucket.degenerateGroup++;
        continue;
      }

      const rawPairs = Array.from({ length: 9 }, (_, idx): [number, number] => [ps[idx], pt[idx]]);
      const attemptPlantStats = stats ? emptyPlantStats() : undefined;
      const planted = plantBoundaryPairs({
        level: 3,
        model,
        pairs: rawPairs,
        target,
        sMin,
        sMax,
        tMin,
        tMax,
        N,
        questionType,
        requireWide,
        validAs: validAsBuf.slice(),
        correctAnswer: currentAns,
        refA,
        stats: attemptPlantStats,
      });
      if (hasDuplicatePairs(planted.pairs)) {
        if (bucket) bucket.duplicatePairs++;
        continue;
      }
      if (stats && attemptPlantStats) {
        stats.plantStats.applied += attemptPlantStats.applied;
        stats.plantStats.skippedNoLhs += attemptPlantStats.skippedNoLhs;
        stats.plantStats.skippedInvariant += attemptPlantStats.skippedInvariant;
        stats.plantStats.skippedIndist += attemptPlantStats.skippedIndist;
      }
      if (bucket) bucket.accepted++;
      pairs = planted.pairs;
      validAs = planted.validAs!;
      correctAnswer = planted.correctAnswer;
      refAForExplain = planted.refA;
      validModelPairsFound = true;
      break;
    }

    if (validModelPairsFound) {
      break;
    }
  }

  if (isEligibleOmitParens(model)) {
    if (stats) stats.eligibleOmitTotal++;
    const wantOmit = rng.next() < L3_OMIT_PAREN_PROB;
    if (wantOmit && stats) stats.eligibleOmitWant++;

    if (model.shape === 'right' && model.logicalOp === 'or' && model.op2 === 'and') {
      if (stats) stats.rightOrAndTotal++;
      if (wantOmit || stats) {
        const wrongModel: ProgramModel = { ...model, shape: 'left' };
        const wrongValidAs = collectValidAsFast(wrongModel, pairs, target, N);
        const wrongAns =
          wrongValidAs.length === 0
            ? ''
            : questionType === 'count'
              ? String(wrongValidAs.length)
              : questionType === 'max'
                ? String(wrongValidAs[wrongValidAs.length - 1])
                : String(wrongValidAs[0]);
        const trapEffective = wrongAns !== correctAnswer;
        if (stats && trapEffective) stats.rightOrAndEffectiveTrap++;
        if (wantOmit && trapEffective) {
          model.omitParens = true;
          if (stats) {
            stats.omittedTotal++;
            stats.rightOrAndOmitted++;
          }
        }
      }
    } else if (wantOmit) {
      model.omitParens = true;
      if (stats) stats.omittedTotal++;
    }
  }

  const pairsFormatted = pairs.map(([s, t]) => `(${s}, ${t})`).join('; ');
  const pairsStr = pairs.map(([s, t]) => `(${s}, ${t})`).join(', ');

  let questionTypeName = '';
  if (questionType === 'count') {
    questionTypeName = `Укажите количество целых значений A, при которых программа выведет "${target}" ровно ${N} ${pluralTimes(N)}.`;
  } else if (questionType === 'max') {
    questionTypeName = `Укажите наибольшее целое значение A, при котором программа выведет "${target}" ровно ${N} ${pluralTimes(N)}.`;
  } else {
    questionTypeName = `Укажите наименьшее целое значение A, при котором программа выведет "${target}" ровно ${N} ${pluralTimes(N)}.`;
  }

  const statementIntro = 'Ниже на пяти языках программирования записан один и тот же алгоритм:';
  const questionStr = `Было проведено 9 запусков программы, при которых в качестве параметров s и t вводились следующие пары чисел:\n${pairsFormatted}\n\n${questionTypeName}`;

  const shortHint = `Определите, какие из 9 пар дают результат "${target}" независимо от значения A, а для остальных пар найдите условие на A (с учётом остатка от деления или целочисленного деления). Подберите параметр A так, чтобы получилось ровно ${N} совпадений.`;

  const pythonCond = formatCondition(model, 'Python');

  const { alwaysMatches, neverMatches, dependsOnA } = classifyPairsByA(model, pairs, target);

  const explanationLines: string[] = [];
  explanationLines.push(`ПОЛНЫЙ ПОШАГОВЫЙ РАЗБОР:\n`);
  explanationLines.push(`Условие программы (Python): ${pythonCond}`);
  explanationLines.push(`Целевой результат: ровно ${N} ${pluralTimes(N)} выводится "${target}".\n`);
  if (model.negate || model.clause1.negate || model.clause2?.negate || model.clause3?.negate) {
    explanationLines.push(`Пояснение: НЕ (…) меняет результат условия на противоположный: если условие в скобках истинно, то после НЕ оно ложно, и наоборот.\n`);
  }

  explanationLines.push(`1) Пояснение к условным операторам:`);
  explanationLines.push(...buildOperatorNotes(model));
  explanationLines.push(``);

  explanationLines.push(`2) Анализ 9 пар чисел:`);
  explanationLines.push(`   - Пары, которые ВСЕГДА выводят "${target}" (независимо от A): ${alwaysMatches.length > 0 ? alwaysMatches.join(', ') : 'нет'}`);
  explanationLines.push(`   - Пары, которые НИКОГДА не выводят "${target}": ${neverMatches.length > 0 ? neverMatches.join(', ') : 'нет'}`);
  explanationLines.push(`   - Пары, вывод которых зависит от значения A: ${dependsOnA.length > 0 ? dependsOnA.join(', ') : 'нет'}\n`);
  if (model.clause3) {
    explanationLines.push(`   Построчный разбор для A = ${refAForExplain}:`);
    for (const line of buildBreakdownLines(model, pairs, target, refAForExplain)) {
      explanationLines.push(`   - ${line}`);
    }
    explanationLines.push(``);
  }
  const mulClauseForExplain = getModelClauses(model).find((c) => Boolean(c.mul)) ?? null;
  if (mulClauseForExplain && mulClauseForExplain.mul) {
    const k = mulClauseForExplain.mul.k;
    explanationLines.push(`   Проверка условия с умножением для 9 пар:`);
    for (const [s, t] of pairs) {
      const lhsVal = mulClauseForExplain.variable === 's' ? s : t;
      const rhsInput = mulClauseForExplain.variable === 's' ? t : s;
      const rhsInputStr = rhsInput < 0 ? `(${rhsInput})` : String(rhsInput);
      const prod = k * rhsInput;
      const rawRes = evalClause({ ...mulClauseForExplain, negate: false }, s, t, 0);
      let status = rawRes ? 'истина' : 'ложь';
      if (mulClauseForExplain.negate) {
        status = `${status} → после НЕ: ${!rawRes ? 'истина' : 'ложь'}`;
      }
      explanationLines.push(`   - (${s}, ${t}): ${lhsVal} ${mulClauseForExplain.op} ${k} * ${rhsInputStr} → ${lhsVal} ${mulClauseForExplain.op} ${prod} → ${status}`);
    }
    explanationLines.push(``);
  }

  explanationLines.push(`3) Поиск подходящих значений A:`);
  explanationLines.push(`   Проверив диапазон возможных значений A, находим все целые A, при которых ровно ${N} пар дают результат "${target}".`);
  explanationLines.push(`   Множество подходящих значений A: [${validAs.slice(0, 15).join(', ')}${validAs.length > 15 ? ', ...' : ''}]`);

  if (questionType === 'count') {
    explanationLines.push(`   Вопрос требует найти КОЛИЧЕСТВО таких значений A.`);
    explanationLines.push(`   Всего подходящих значений: ${validAs.length}.`);
  } else if (questionType === 'max') {
    explanationLines.push(`   Вопрос требует найти НАИБОЛЬШЕЕ из этих значений A.`);
    explanationLines.push(`   Максимальное A: ${Math.max(...validAs)}.`);
  } else {
    explanationLines.push(`   Вопрос требует найти НАИМЕНЬШЕЕ из этих значений A.`);
    explanationLines.push(`   Минимальное A: ${Math.min(...validAs)}.`);
  }

  explanationLines.push(`\nПравильный ответ: ${correctAnswer}`);

  const ifCond = buildIfCondIndex(model, target);

  let pythonSnippet = '';
  if (questionType === 'count') {
    pythonSnippet =
`x = [${pairsStr}]  # пары чисел (s, t)
valid_A = []  # список подходящих значений A
for A in range(-200, 201):  # перебираем возможные A
    cnt = 0
    for i in x:  # i[0] — это s, i[1] — это t
        if ${ifCond}:
            cnt += 1
    if cnt == ${N}:
        valid_A.append(A)

print(len(valid_A))`;
  } else if (questionType === 'max') {
    pythonSnippet =
`x = [${pairsStr}]  # пары чисел (s, t)
result = -200  # для наибольшего A
for A in range(-200, 201):  # перебираем возможные A
    cnt = 0
    for i in x:  # i[0] — это s, i[1] — это t
        if ${ifCond}:
            cnt += 1
    if cnt == ${N}:
        result = max(result, A)  # обновляем максимальное A

print(result)`;
  } else {
    pythonSnippet =
`x = [${pairsStr}]  # пары чисел (s, t)
result = 200  # для наименьшего A
for A in range(-200, 201):  # перебираем возможные A
    cnt = 0
    for i in x:  # i[0] — это s, i[1] — это t
        if ${ifCond}:
            cnt += 1
    if cnt == ${N}:
        result = min(result, A)  # обновляем минимальное A

print(result)`;
  }

  const hint = explanationLines.join('\n') + `\n\n--- Решение перебором на Python ---\n\n` + pythonSnippet;
  const varNames = pickVarNames(3, rng);

  return {
    level: 3,
    model,
    pairs,
    pairsStr,
    target,
    N,
    questionType,
    correctAnswer,
    statementIntro,
    questionStr: renameVariables(questionStr, varNames),
    shortHint: renameVariables(shortHint, varNames),
    hint: renameVariables(hint, varNames),
    pythonSnippet: renameVariables(pythonSnippet, varNames),
    ...(varNames ? { varNames } : {}),
  };
};

export function generateLevel3WithStats(rng: RNG) {
  const stats: L3GenStats = {
    attempts: 0,
    twoClause: emptyRejectStats(),
    threeClause: emptyRejectStats(),
    eligibleOmitTotal: 0,
    eligibleOmitWant: 0,
    omittedTotal: 0,
    rightOrAndTotal: 0,
    rightOrAndEffectiveTrap: 0,
    rightOrAndOmitted: 0,
    plantStats: emptyPlantStats(),
  };
  const data = generateLevel3Core(rng, stats);
  return { data, stats };
}

const generateLevel3 = (rng: RNG) => generateLevel3Core(rng);

const Task6Renderer: React.FC<{ taskData: any; state: TaskModuleState }> = ({ taskData, state }) => {
  const [selectedLang, setSelectedLang] = useState<Language>('Python');

  const hasA =
    taskData.model?.clause1?.value === 'A' ||
    taskData.model?.clause2?.value === 'A' ||
    taskData.model?.clause3?.value === 'A';
  const codeText = renderProgram(taskData.model, selectedLang, hasA, taskData.varNames);

  return (
    <div className="space-y-4">
      <StatementBlock>
        <StatementText>
          {taskData.statementIntro}
        </StatementText>

        {/* Language Switcher Tabs & Code Container */}
        <div className="rounded-xl border border-slate-800 bg-slate-900 overflow-hidden shadow-md">
          <div className="flex flex-wrap items-center gap-1.5 p-2 bg-slate-950 border-b border-slate-800">
            {LANGUAGES.map((lang) => {
              const isActive = selectedLang === lang;
              return (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setSelectedLang(lang)}
                  className={`px-3 py-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-all duration-150 ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-md'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                  }`}
                >
                  {lang}
                </button>
              );
            })}
          </div>

          <pre
            style={{ fontVariantLigatures: 'none', fontFeatureSettings: '"liga" 0, "calt" 0' }}
            className="p-4 overflow-x-auto font-mono text-xs sm:text-sm leading-relaxed text-slate-100 whitespace-pre"
          >
            {codeText}
          </pre>
        </div>

        <StatementQuestion>
          {taskData.questionStr}
        </StatementQuestion>
      </StatementBlock>

      <AnswerField
        label="Ваш ответ (число):"
        value={state.userAnswer}
        onChange={(val) => state.setUserAnswer(val)}
        onEnter={() => {
          if (state.isSubmitted || state.isCheckDisabled || !state.onCheck) return;
          state.onCheck();
        }}
        disabled={state.isSubmitted}
        placeholder="Введите число…"
      />

      {state.showHints && !state.isSubmitted && (
        <HintBox>
          <strong className="block font-bold text-sm mb-1.5">💡 Подсказка:</strong>
          <p className="whitespace-pre-line leading-relaxed">{taskData.shortHint}</p>
        </HintBox>
      )}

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
        <SubBlock className="space-y-3">
          <strong className="block font-extrabold text-base text-theme-text">
            📖 Подробное решение (полный разбор):
          </strong>
          <pre
            style={{ fontVariantLigatures: 'none', fontFeatureSettings: '"liga" 0, "calt" 0' }}
            className="whitespace-pre-wrap font-mono text-xs sm:text-sm bg-theme-input-bg p-4 rounded-lg border border-theme-border overflow-x-auto text-theme-text leading-relaxed"
          >
            {taskData.hint}
          </pre>
        </SubBlock>
      )}
    </div>
  );
};

export const task6: TaskModule = {
  id: 6,
  title: 'Программа с условным оператором',
  description: 'Анализ работы программы с условными операторами и параметрами.',
  topics: ['Ветвление в алгоритмах', 'Анализ программ'], // TODO: уточнить формулировки
  maxPoints: 1,

  generate: (difficulty: Difficulty, rng: RNG) => {
    if (difficulty === 1) {
      return generateLevel1(rng);
    } else if (difficulty === 2) {
      return generateLevel2(rng);
    } else {
      return generateLevel3(rng);
    }
  },

  render: (taskData, state) => {
    return <Task6Renderer taskData={taskData} state={state} />;
  },

  check: (taskData, userAnswer) => {
    return taskData.correctAnswer.trim() === userAnswer.trim();
  }
};
