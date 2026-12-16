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

export function renderProgram(model: ProgramModel, lang: Language, hasA = false): string {
  const effectiveHasA =
    hasA ||
    model.clause1?.value === 'A' ||
    model.clause2?.value === 'A' ||
    model.clause3?.value === 'A';
  const cond = formatCondition(model, lang);

  switch (lang) {
    case 'Python':
      return `s = int(input())
t = int(input())${effectiveHasA ? '\nA = int(input())' : ''}
if ${cond}:
    print("YES")
else:
    print("NO")`;

    case 'Паскаль':
      return `var s, t${effectiveHasA ? ', A' : ''}: integer;
begin
  readln(s);
  readln(t);${effectiveHasA ? '\n  readln(A);' : ''}
  if ${cond} then
    writeln('YES')
  else
    writeln('NO')
end.`;

    case 'Алгоритмический':
      return `алг
нач
  цел s, t${effectiveHasA ? ', A' : ''}
  ввод s
  ввод t${effectiveHasA ? '\n  ввод A' : ''}
  если ${cond}
    то вывод "YES"
    иначе вывод "NO"
  все
кон`;

    case 'Бейсик':
      return `DIM s, t${effectiveHasA ? ', A' : ''} AS INTEGER
INPUT s
INPUT t${effectiveHasA ? '\nINPUT A' : ''}
IF ${cond} THEN
  PRINT "YES"
ELSE
  PRINT "NO"
ENDIF`;

    case 'С++':
      return `#include <iostream>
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
  }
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

export function classifyPairsByA(
  model: ProgramModel,
  pairs: [number, number][],
  target: 'YES' | 'NO'
): { alwaysMatches: string[]; neverMatches: string[]; dependsOnA: string[] } {
  const alwaysMatches: string[] = [];
  const neverMatches: string[] = [];
  const dependsOnA: string[] = [];

  for (let i = 0; i < pairs.length; i++) {
    const [s, t] = pairs[i];
    let hasMatch = false;
    let hasNoMatch = false;

    for (let A = -200; A <= 200; A++) {
      const res = evalModel(model, s, t, A);
      const isTarget = target === 'YES' ? res : !res;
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
  if (pairs.length === 0) return false;
  for (const clause of getModelClauses(model)) {
    let trueCount = 0;
    for (const [s, t] of pairs) {
      if (evalClause(clause, s, t, A)) trueCount++;
    }
    if (trueCount === 0 || trueCount === pairs.length) {
      return false;
    }
  }
  return true;
}

export function hasClauseSignificance(
  model: ProgramModel,
  pairs: [number, number][],
  A: number
): boolean {
  const clauses = getModelClauses(model);
  for (let idx = 0; idx < clauses.length; idx++) {
    const flippedClause: Clause = { ...clauses[idx], negate: !clauses[idx].negate };
    const flippedModel: ProgramModel =
      idx === 0
        ? { ...model, clause1: flippedClause }
        : idx === 1
          ? { ...model, clause2: flippedClause }
          : { ...model, clause3: flippedClause };
    let changed = false;
    for (const [s, t] of pairs) {
      if (evalModel(model, s, t, A) !== evalModel(flippedModel, s, t, A)) {
        changed = true;
        break;
      }
    }
    if (!changed) return false;
  }
  return true;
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

const generateLevel1 = (rng: RNG) => {
  const logicalOps: LogicalOp[] = ['or', 'and'];

  let model: ProgramModel = { clause1: { variable: 's', op: '>', value: 10 } };
  let pairs: [number, number][] = [];
  let target: 'YES' | 'NO' = 'YES';
  let targetCount = 0;

  let attempts = 0;
  while (attempts < 200) {
    attempts++;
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

      if (!eqRuleOk) continue;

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
        if (!allInRange) continue;
      }

      // Branch coverage check
      let c1TrueCount = 0;
      let c2TrueCount = 0;
      for (const [s, t] of pairs) {
        if (evalClause(model.clause1, s, t, 0)) c1TrueCount++;
        if (model.clause2 && evalClause(model.clause2, s, t, 0)) c2TrueCount++;
      }

      if (c1TrueCount === 0 || c1TrueCount === 9) continue;
      if (model.clause2 && (c2TrueCount === 0 || c2TrueCount === 9)) continue;

      let yesCount = 0;
      for (const [s, t] of pairs) {
        if (evalModel(model, s, t, 0)) {
          yesCount++;
        }
      }
      const noCount = pairs.length - yesCount;
      targetCount = target === 'YES' ? yesCount : noCount;

      if (yesCount > 0 && noCount > 0 && targetCount > 0) {
        validPairsFound = true;
        break;
      }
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

type Level2QuestionType = 'count' | 'max' | 'min';

const generateLevel2 = (rng: RNG) => {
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

      correctAnswer = currentAns;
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
    questionStr,
    shortHint,
    hint,
    pythonSnippet
  };
};

const L3_WIDE_PROB = 0.75;
export const L3_THREE_PROB = 0.35;

export interface L3RejectStats {
  pairChecks: number;
  emptyValidAs: number;
  wide: number;
  filters: number;
  coverage: number;
  significance: number;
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
}

function emptyRejectStats(): L3RejectStats {
  return {
    pairChecks: 0,
    emptyValidAs: 0,
    wide: 0,
    filters: 0,
    coverage: 0,
    significance: 0,
    accepted: 0,
  };
}

function isClauseSignificantAt(
  model: ProgramModel,
  clauseIdx: number,
  pairs: [number, number][],
  A: number
): boolean {
  const clauses = getModelClauses(model);
  const c = clauses[clauseIdx];
  const flippedClause: Clause = { ...c, negate: !c.negate };
  const flippedModel: ProgramModel =
    clauseIdx === 0
      ? { ...model, clause1: flippedClause }
      : clauseIdx === 1
        ? { ...model, clause2: flippedClause }
        : { ...model, clause3: flippedClause };
  for (const [s, t] of pairs) {
    if (evalModel(model, s, t, A) !== evalModel(flippedModel, s, t, A)) {
      return true;
    }
  }
  return false;
}

function isModelSignificantForL3(
  model: ProgramModel,
  pairs: [number, number][],
  refA: number
): boolean {
  const clauses = getModelClauses(model);
  for (let idx = 0; idx < clauses.length; idx++) {
    if (clauses[idx].value !== 'A') {
      if (!isClauseSignificantAt(model, idx, pairs, refA)) {
        return false;
      }
    }
  }
  for (let idx = 0; idx < clauses.length; idx++) {
    if (clauses[idx].value === 'A') {
      if (isClauseSignificantAt(model, idx, pairs, refA)) {
        continue;
      }
      let anySig = false;
      for (let A = -200; A <= 200; A++) {
        if (isClauseSignificantAt(model, idx, pairs, A)) {
          anySig = true;
          break;
        }
      }
      if (!anySig) return false;
    }
  }
  return true;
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

    const modelClauses = getModelClauses(model);
    const sUnderArith = modelClauses.some((c) => c.variable === 's' && Boolean(c.arith));
    const tUnderArith = modelClauses.some((c) => c.variable === 't' && Boolean(c.arith));
    const freeVarUseNegatives = (!sUnderArith || !tUnderArith) && rng.next() < 0.75;

    const sIsDivisor = modelClauses.some((c) => c.arith?.operand === 's');
    const tIsDivisor = modelClauses.some((c) => c.arith?.operand === 't');

    target = rng.next() < 0.5 ? 'YES' : 'NO';
    questionType = rng.pick(questionTypes);
    N = rng.int(2, 7); // 2..7
    const requireWide = rng.next() < L3_WIDE_PROB;

    let pairAttempts = 0;
    let validModelPairsFound = false;

    while (pairAttempts < 50) {
      pairAttempts++;
      if (bucket) bucket.pairChecks++;

      pairs = [];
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

      if (validAs.length === 0) {
        if (bucket) bucket.emptyValidAs++;
        continue;
      }

      const includesMinBoundary = validAs.includes(-200);
      const includesMaxBoundary = validAs.includes(200);

      if (requireWide && validAs.length < 2) {
        if (bucket) bucket.wide++;
        continue;
      }

      let currentAns = '';
      let refA: number | null = null;

      if (questionType === 'count') {
        if (includesMinBoundary || includesMaxBoundary || validAs.length < 1 || validAs.length > 10) {
          if (bucket) bucket.filters++;
          continue;
        }
        currentAns = String(validAs.length);
        refA = validAs[0];
      } else if (questionType === 'max') {
        if (includesMaxBoundary) {
          if (bucket) bucket.filters++;
          continue;
        }
        const maxA = Math.max(...validAs);
        currentAns = String(maxA);
        refA = maxA;
      } else if (questionType === 'min') {
        if (includesMinBoundary) {
          if (bucket) bucket.filters++;
          continue;
        }
        const minA = Math.min(...validAs);
        currentAns = String(minA);
        refA = minA;
      }

      if (refA === null) {
        if (bucket) bucket.filters++;
        continue;
      }

      if (!hasBranchCoverage(model, pairs, refA)) {
        if (bucket) bucket.coverage++;
        continue;
      }

      if (!isModelSignificantForL3(model, pairs, refA)) {
        if (bucket) bucket.significance++;
        continue;
      }

      if (bucket) bucket.accepted++;
      correctAnswer = currentAns;
      refAForExplain = refA;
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
        const wrongValidAs: number[] = [];
        for (let A = -200; A <= 200; A++) {
          let matches = 0;
          for (const [s, t] of pairs) {
            const isYes = evalModel(wrongModel, s, t, A);
            if ((target === 'YES' && isYes) || (target === 'NO' && !isYes)) {
              matches++;
            }
          }
          if (matches === N) wrongValidAs.push(A);
        }
        const wrongAns =
          wrongValidAs.length === 0
            ? ''
            : questionType === 'count'
              ? String(wrongValidAs.length)
              : questionType === 'max'
                ? String(Math.max(...wrongValidAs))
                : String(Math.min(...wrongValidAs));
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
    questionStr,
    shortHint,
    hint,
    pythonSnippet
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
  const codeText = renderProgram(taskData.model, selectedLang, hasA);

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
