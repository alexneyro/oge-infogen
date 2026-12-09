import React, { useState, useEffect, useRef } from 'react';
import { TaskModule, Difficulty } from '../types';
import { makeRng, hashSeed } from '../utils/rng';
import { runPythonTests, killWorker, PyTestResult } from '../utils/pyRunner';
import { compareOutput } from '../utils/answerCompare';
import { StatementBlock, StatementText, BlockLabel, DataTable, Th, Td } from '../components/task-ui';

export type ProgrammingLanguage = 'Python' | 'Паскаль' | 'С++';
export const PROGRAMMING_LANGUAGES: ProgrammingLanguage[] = ['Python', 'Паскаль', 'С++'];

function langToKey(lang: ProgrammingLanguage): string {
  switch (lang) {
    case 'Python':
      return 'python';
    case 'Паскаль':
      return 'pascal';
    case 'С++':
      return 'cpp';
  }
}

function keyToLang(key: string): ProgrammingLanguage {
  switch ((key || '').toLowerCase()) {
    case 'pascal':
      return 'Паскаль';
    case 'cpp':
      return 'С++';
    case 'alg':
    case 'basic':
    case 'python':
    default:
      return 'Python';
  }
}

export interface Task16DiagnosticMeta {
  families: string[];
  negatedFlags?: boolean[];
  kValues?: number[];
  dValues?: number[];
  attempts?: number;
  conditionAttempts?: number;
  totalConditionAttempts?: number;
  fallbackUsed?: boolean;
  isIntegerMode?: boolean;
  connective?: 'single' | 'and' | 'or';
  condFamilies?: string[];
  orPairKind?: 'diff_families' | 'div_div' | 'compare_range';
  compoundPairKind?: 'diff_families' | 'div_div' | 'compare_range';
  outputMode?: 'single' | 'two';
  outputShape?: 'single' | 'flag' | 'index';
  aggregation?: 'sum' | 'count' | 'max' | 'min' | 'avg';
  secondAggregation?: 'sum' | 'count' | 'max' | 'min';
  inputMode?: 'n_for' | 'sentinel_zero' | 'fixed_k';
  fixedK?: number;
}

export interface Task16Data {
  statement: string;
  sampleInput: string;
  sampleOutput: string;
  tests: { input: string; expected: string }[];
  solutionCode: {
    python: string;
    pascal: string;
    cpp: string;
  };
  hint: string;
  explanation: string;
  kind?: 'for' | 'while' | 'radix';
  aggregation?: 'sum' | 'count' | 'max' | 'min' | 'avg';
  meta?: Task16DiagnosticMeta;
}

export interface ParsedAnswer16 {
  score: number;
  maxScore: number;
  passed: number;
  total: number;
  source: 'auto' | 'self';
  lang: string;
  code: string;
}

export async function runTests16(
  taskData: any,
  code: string,
  lang: 'python' | 'pascal' | 'cpp',
  opts?: { timeoutMs?: number }
): Promise<{ score: number; maxScore: number; ran: boolean; details: string[]; passed?: number; total?: number }> {
  const normLang = (lang || '').toLowerCase();
  if (normLang !== 'python') {
    return {
      score: 0,
      maxScore: 2,
      ran: false,
      details: ['автопроверка доступна только для Python']
    };
  }

  const trimmedCode = (code || '').trim();
  if (!trimmedCode) {
    return {
      score: 0,
      maxScore: 2,
      ran: false,
      details: ['код программы не предоставлен']
    };
  }

  const tests: { input: string; expected: string }[] = taskData?.tests || [];
  if (!tests.length) {
    return {
      score: 0,
      maxScore: 2,
      ran: false,
      details: ['в задании отсутствуют тесты для проверки']
    };
  }

  const timeoutMs = opts?.timeoutMs ?? 5000;
  const details: string[] = [];

  let results: PyTestResult[];
  try {
    results = await runPythonTests(
      trimmedCode,
      tests,
      undefined,
      undefined,
      undefined,
      timeoutMs
    );
  } catch {
    return {
      score: 0,
      maxScore: 2,
      ran: false,
      details: ['не удалось загрузить среду Python']
    };
  }

  if (!results || results.length !== tests.length) {
    return {
      score: 0,
      maxScore: 2,
      ran: false,
      details: ['не удалось завершить выполнение всех тестов']
    };
  }

  let failedCount = 0;
  for (let i = 0; i < tests.length; i++) {
    const test = tests[i];
    const res = results[i];

    if (res.timedOut) {
      failedCount++;
      details.push(`тест ${i + 1}: превышено время (возможен бесконечный цикл)`);
    } else if (res.error) {
      failedCount++;
      details.push(`тест ${i + 1}: ошибка выполнения (${res.error})`);
    } else {
      const isPass = compareOutput(test.expected, res.output);
      if (isPass) {
        details.push(`тест ${i + 1}: пройден`);
      } else {
        failedCount++;
        const rawExpected = String(test.expected ?? '');
        const expectedStr = rawExpected.length > 120 ? `${rawExpected.slice(0, 120)}…` : rawExpected;
        const received = (res.output || '').trim() || '—';
        const receivedStr = received.length > 120 ? `${received.slice(0, 120)}…` : received;
        details.push(
          `тест ${i + 1}: не пройден (ожидалось: "${expectedStr}", получено: "${receivedStr}")`
        );
      }
    }
  }

  let score = 0;
  if (failedCount === 0) {
    score = 2;
  } else if (failedCount === 1) {
    score = 1;
  } else {
    score = 0;
  }

  return {
    score,
    maxScore: 2,
    ran: true,
    details,
    passed: tests.length - failedCount,
    total: tests.length,
  };
}

export function parseUserAnswer16(raw: string): ParsedAnswer16 {
  if (!raw) {
    return { score: -1, maxScore: 2, passed: 0, total: 0, source: 'auto', lang: 'python', code: '' };
  }
  const codeIndex = raw.indexOf('@@CODE@@');
  if (codeIndex === -1) {
    return { score: -1, maxScore: 2, passed: 0, total: 0, source: 'auto', lang: 'python', code: raw };
  }

  const header = raw.substring(0, codeIndex);
  const code = raw.substring(codeIndex + 8);

  if (header.includes('@@SRC@@')) {
    const [scorePart, rest] = header.split('@@SRC@@');
    const [scoreStr, maxScoreStr] = (scorePart || '-1/2').split('/');
    const parsedScore = parseInt(scoreStr, 10);
    const score = isNaN(parsedScore) ? -1 : parsedScore;
    const maxScore = parseInt(maxScoreStr, 10) || 2;

    let source: 'auto' | 'self' = 'auto';
    let lang = 'python';

    if (rest) {
      const [srcStr, langStr] = rest.split('@@LANG@@');
      if (srcStr === 'self' || srcStr === 'auto') {
        source = srcStr;
      }
      if (langStr) {
        lang = langStr;
      }
    }

    return { score, maxScore, passed: 0, total: 0, source, lang, code };
  } else {
    // Old format: `${passed}/${total}`
    const [passedStr, totalStr] = header.split('/');
    const passed = parseInt(passedStr, 10) || 0;
    const total = parseInt(totalStr, 10) || 0;

    let score = -1;
    if (total > 0) {
      const failed = total - passed;
      if (failed === 0) score = 2;
      else if (failed === 1) score = 1;
      else score = 0;
    }

    return { score, maxScore: 2, passed, total, source: 'auto', lang: 'python', code };
  }
}

export function encodeUserAnswer16(
  score: number,
  maxScore: number,
  source: 'auto' | 'self',
  lang: string,
  code: string
): string {
  return `${score}/${maxScore}@@SRC@@${source}@@LANG@@${lang}@@CODE@@${code}`;
}

export interface EvaluatedTestResult extends PyTestResult {
  passed: boolean;
}

export function pickTrialRunCase(
  taskData: Pick<Task16Data, 'sampleInput' | 'sampleOutput' | 'tests'>
): { input: string; expected: string } {
  const sampleInput = taskData?.sampleInput;
  const sampleOutput = taskData?.sampleOutput;
  if (
    typeof sampleInput === 'string' &&
    sampleInput.trim().length > 0 &&
    typeof sampleOutput === 'string' &&
    sampleOutput.trim().length > 0
  ) {
    return { input: sampleInput, expected: sampleOutput };
  }
  const fallback = taskData?.tests?.[0];
  return fallback ? { input: fallback.input, expected: fallback.expected } : { input: '', expected: '' };
}

function Task16Component({
  taskData,
  state
}: {
  taskData: Task16Data;
  state: {
    userAnswer: string;
    setUserAnswer: (val: string) => void;
    isSubmitted?: boolean;
    showHints?: boolean;
    isCorrect?: boolean;
  };
}) {
  const parsed = parseUserAnswer16(state.userAnswer);

  const [selectedLang, setSelectedLang] = useState<ProgrammingLanguage>(() => keyToLang(parsed.lang));
  const [codeBuffers, setCodeBuffers] = useState<Record<ProgrammingLanguage, string>>({
    'Python': parsed.lang === 'python' ? parsed.code : '',
    'Паскаль': parsed.lang === 'pascal' ? parsed.code : '',
    'С++': parsed.lang === 'cpp' ? parsed.code : ''
  });

  const [solutionLang, setSolutionLang] = useState<'Python' | 'Паскаль' | 'С++'>('Python');

  // Execution states (Python auto-test runner)
  const [isRunningTrial, setIsRunningTrial] = useState<boolean>(false);
  const [isRunningFull, setIsRunningFull] = useState<boolean>(false);
  const [isPyodideLoading, setIsPyodideLoading] = useState<boolean>(false);
  const [loadSeconds, setLoadSeconds] = useState<number>(0);
  const [currentTestIndex, setCurrentTestIndex] = useState<number>(0);

  // Results
  const [trialResult, setTrialResult] = useState<EvaluatedTestResult | null>(null);
  const [fullResults, setFullResults] = useState<EvaluatedTestResult[]>([]);

  const [pyodideError, setPyodideError] = useState<string | null>(null);

  const abortRef = useRef<{ cancelled: boolean }>({ cancelled: false });
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const hasRunFullRef = useRef<boolean>(false);

  const currentCode = codeBuffers[selectedLang] || '';

  // Sync external state changes
  useEffect(() => {
    const currentParsed = parseUserAnswer16(state.userAnswer);
    const parsedLang = keyToLang(currentParsed.lang);
    setCodeBuffers((prev) => {
      if (prev[parsedLang] !== currentParsed.code && currentParsed.code) {
        return {
          ...prev,
          [parsedLang]: currentParsed.code
        };
      }
      return prev;
    });
    if (currentParsed.lang) {
      setSelectedLang(parsedLang);
    }
  }, [state.userAnswer]);

  // Clean up timer on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const handleSelectLang = (lang: ProgrammingLanguage) => {
    if (state.isSubmitted) return;
    setSelectedLang(lang);
    const langCode = codeBuffers[lang] || '';
    const langKey = langToKey(lang);
    const isPy = lang === 'Python';
    const source = (isPy && !pyodideError) ? 'auto' : 'self';
    const initialScore = (isPy && !pyodideError) ? 0 : -1;
    state.setUserAnswer(encodeUserAnswer16(initialScore, 2, source, langKey, langCode));
  };

  const handleCodeChange = (newCode: string) => {
    setCodeBuffers((prev) => ({
      ...prev,
      [selectedLang]: newCode
    }));

    hasRunFullRef.current = false;
    setTrialResult(null);
    setFullResults([]);

    const isPy = selectedLang === 'Python';
    const source = (isPy && !pyodideError) ? 'auto' : 'self';
    const langKey = langToKey(selectedLang);

    if (!state.isSubmitted) {
      const score = (isPy && !pyodideError) ? 0 : -1;
      state.setUserAnswer(encodeUserAnswer16(score, 2, source, langKey, newCode));
    } else {
      state.setUserAnswer(encodeUserAnswer16(parsed.score, 2, parsed.source, langKey, newCode));
    }
  };

  const handleSelfScoreChange = (scoreVal: number) => {
    const langKey = langToKey(selectedLang);
    state.setUserAnswer(encodeUserAnswer16(scoreVal, 2, 'self', langKey, currentCode));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const newCode = currentCode.substring(0, start) + '    ' + currentCode.substring(end);
      handleCodeChange(newCode);
      setTimeout(() => {
        target.selectionStart = target.selectionEnd = start + 4;
      }, 0);
    }
  };

  const handleCancelRun = () => {
    abortRef.current.cancelled = true;
    killWorker();
    if (timerRef.current) clearInterval(timerRef.current);
    setIsRunningTrial(false);
    setIsRunningFull(false);
    setIsPyodideLoading(false);
    setLoadSeconds(0);
  };

  const trialCase = pickTrialRunCase(taskData);

  // Trial Run for Python (runs sampleInput / sampleOutput, falling back to tests[0])
  const handleTrialRun = async () => {
    if (!currentCode.trim() || isRunningTrial || isRunningFull || state.isSubmitted || selectedLang !== 'Python') return;

    abortRef.current = { cancelled: false };
    setIsRunningTrial(true);
    setIsPyodideLoading(true);
    setLoadSeconds(0);
    setTrialResult(null);
    setPyodideError(null);

    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setLoadSeconds((prev) => prev + 1);
    }, 1000);

    try {
      const runResults = await runPythonTests(
        currentCode,
        [trialCase],
        (_currIndex, _total, statusMsg) => {
          if (statusMsg.includes('Выполняется тест')) {
            setIsPyodideLoading(false);
            if (timerRef.current) clearInterval(timerRef.current);
          }
        },
        (_testIdx, rawRes) => {
          setIsPyodideLoading(false);
          if (timerRef.current) clearInterval(timerRef.current);
          const isPass =
            !rawRes.error &&
            !rawRes.timedOut &&
            compareOutput(trialCase.expected, rawRes.output);

          setTrialResult({
            ...rawRes,
            passed: isPass
          });
        },
        () => abortRef.current.cancelled
      );

      if (!abortRef.current.cancelled && runResults.length > 0) {
        const res0 = runResults[0];
        const isPass = !res0.error && !res0.timedOut && compareOutput(trialCase.expected, res0.output);
        setTrialResult({
          ...res0,
          passed: isPass
        });
      }
    } catch (err) {
      setPyodideError(
        'Интерпретатор Python не загрузился. Оцените решение самостоятельно после отправки ответа.'
      );
      const langKey = langToKey(selectedLang);
      state.setUserAnswer(encodeUserAnswer16(-1, 2, 'self', langKey, currentCode));
    } finally {
      if (timerRef.current) clearInterval(timerRef.current);
      setIsRunningTrial(false);
      setIsPyodideLoading(false);
    }
  };

  // Full Run on submission for Python
  const runFullTests = async () => {
    if (!currentCode.trim() || isRunningFull || selectedLang !== 'Python') return;

    hasRunFullRef.current = true;
    abortRef.current = { cancelled: false };
    setIsRunningFull(true);
    setIsPyodideLoading(true);
    setLoadSeconds(0);
    setCurrentTestIndex(1);
    setFullResults([]);
    setPyodideError(null);

    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setLoadSeconds((prev) => prev + 1);
    }, 1000);

    try {
      const runResults = await runPythonTests(
        currentCode,
        taskData.tests,
        (currIndex, _total, statusMsg) => {
          if (statusMsg.includes('Выполняется тест')) {
            setIsPyodideLoading(false);
            if (timerRef.current) clearInterval(timerRef.current);
          }
          setCurrentTestIndex(currIndex);
        },
        (testIdx, rawRes) => {
          setIsPyodideLoading(false);
          if (timerRef.current) clearInterval(timerRef.current);

          const isPass =
            !rawRes.error &&
            !rawRes.timedOut &&
            compareOutput(taskData.tests[testIdx].expected, rawRes.output);

          const evalRes: EvaluatedTestResult = {
            ...rawRes,
            passed: isPass
          };

          setFullResults((prev) => {
            const next = [...prev];
            next[testIdx] = evalRes;
            return next;
          });
        },
        () => abortRef.current.cancelled
      );

      if (!abortRef.current.cancelled) {
        const evalResults: EvaluatedTestResult[] = runResults.map((res, i) => {
          const isPass = !res.error && !res.timedOut && compareOutput(taskData.tests[i].expected, res.output);
          return {
            ...res,
            passed: isPass
          };
        });

        const passedCount = evalResults.filter((r) => r.passed).length;
        const failedCount = evalResults.length - passedCount;
        let score = 0;
        if (failedCount === 0) score = 2;
        else if (failedCount === 1) score = 1;
        else score = 0;

        setFullResults(evalResults);
        state.setUserAnswer(encodeUserAnswer16(score, 2, 'auto', 'python', currentCode));
      }
    } catch (err) {
      setPyodideError(
        'Интерпретатор Python не загрузился. Оцените решение самостоятельно после отправки ответа.'
      );
      const langKey = langToKey(selectedLang);
      state.setUserAnswer(encodeUserAnswer16(-1, 2, 'self', langKey, currentCode));
    } finally {
      if (timerRef.current) clearInterval(timerRef.current);
      setIsRunningFull(false);
      setIsPyodideLoading(false);
    }
  };

  // Trigger full test suite automatically when submitted for Python
  useEffect(() => {
    if (state.isSubmitted && selectedLang === 'Python' && !hasRunFullRef.current && !isRunningFull && currentCode.trim()) {
      runFullTests();
    }
  }, [state.isSubmitted, selectedLang]);

  const isRunning = isRunningTrial || isRunningFull;

  const fullPassedCount = fullResults.filter((r) => r.passed).length;
  const fullTotalCount = taskData.tests.length;
  const fullFailedCount = fullTotalCount - fullPassedCount;
  let pointsText = '0 баллов';
  if (fullFailedCount === 0) {
    pointsText = '2 балла';
  } else if (fullFailedCount === 1) {
    pointsText = '1 балл';
  }
  const fullSummaryLine = `Пройдено ${fullPassedCount} из ${fullTotalCount} тестов — ${pointsText}`;

  const editorLabels: Record<ProgrammingLanguage, string> = {
    'Python': 'Исходный код программы (Python 3):',
    'Паскаль': 'Исходный код программы (Паскаль):',
    'С++': 'Исходный код программы (C++):'
  };

  const editorPlaceholders: Record<ProgrammingLanguage, string> = {
    'Python': '# Напишите ваше решение на Python\nn = int(input())\n# ...',
    'Паскаль': '// Напишите ваше решение на Паскале\nvar n: integer;\n// ...',
    'С++': '// Напишите ваше решение на C++\n#include <iostream>\nusing namespace std;\n// ...'
  };

  return (
    <div className="space-y-6 text-theme-text">
      {/* Statement */}
      <StatementBlock>
        <StatementText>
          {taskData.statement}
        </StatementText>

        {/* Sample Input/Output Table */}
        <div className="space-y-2 pt-1">
          <BlockLabel className="mb-0">
            Пример работы программы:
          </BlockLabel>
          <DataTable className="max-w-lg">
            <thead>
              <tr>
                <Th className="text-left w-1/2 font-mono text-xs">
                  Входные данные
                </Th>
                <Th className="text-left w-1/2 font-mono text-xs">
                  Выходные данные
                </Th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <Td className="whitespace-pre align-top font-mono text-xs text-left">
                  {taskData.sampleInput}
                </Td>
                <Td className="whitespace-pre align-top font-mono text-xs font-bold text-left !text-emerald-600 dark:!text-emerald-400">
                  {taskData.sampleOutput}
                </Td>
              </tr>
            </tbody>
          </DataTable>
        </div>
      </StatementBlock>

      {/* Language Selector Bar */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-slate-900 border border-slate-800 rounded-xl">
          {PROGRAMMING_LANGUAGES.map((lang) => {
            const isActive = selectedLang === lang;
            const label = lang === 'Python' ? 'Python' : `${lang} (без автопроверки)`;
            return (
              <button
                key={lang}
                type="button"
                disabled={state.isSubmitted}
                onClick={() => handleSelectLang(lang)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all duration-150 ${
                  state.isSubmitted ? 'cursor-not-allowed opacity-75' : 'cursor-pointer'
                } ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Code Editor */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <BlockLabel className="mb-0">
            {editorLabels[selectedLang]}
          </BlockLabel>
          <span className="text-xs text-theme-text-muted">
            Нажмите Tab для отступа в 4 пробела
          </span>
        </div>

        <div className="relative rounded-xl overflow-hidden border border-slate-700 bg-slate-900 shadow-inner">
          <textarea
            rows={10}
            disabled={state.isSubmitted || isRunning}
            value={currentCode}
            onChange={(e) => handleCodeChange(e.target.value)}
            onKeyDown={handleKeyDown}
            spellCheck={false}
            placeholder={editorPlaceholders[selectedLang]}
            style={{ fontVariantLigatures: 'none', fontFeatureSettings: '"liga" 0, "calt" 0' }}
            className="w-full min-h-[260px] p-4 font-mono text-sm leading-relaxed text-slate-100 bg-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/50 resize-y"
          />
        </div>

        {/* Loading Indicator / Timeout Notice for Python */}
        {selectedLang === 'Python' && isPyodideLoading && (
          <div className="p-4 bg-blue-500/10 border border-blue-500/30 rounded-xl space-y-2">
            <div className="flex items-center space-x-3">
              <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin shrink-0" />
              <div>
                <div className="text-xs font-bold text-blue-700 dark:text-blue-300">
                  Загрузка интерпретатора Python... ({loadSeconds} сек.)
                </div>
                <div className="text-[11px] text-theme-text-muted">
                  первый запуск, около 10 МБ, дальше будет быстро
                </div>
              </div>
            </div>

            {loadSeconds > 45 && (
              <div className="pt-2 border-t border-blue-500/20 flex items-center justify-between gap-3">
                <span className="text-xs font-medium text-amber-600 dark:text-amber-400">
                  Что-то долго. Проверьте интернет-соединение
                </span>
                <button
                  type="button"
                  onClick={handleCancelRun}
                  className="px-3 py-1 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-xs font-bold cursor-pointer"
                >
                  Отменить
                </button>
              </div>
            )}
          </div>
        )}

        {/* Progress Bar when running full tests on submission */}
        {selectedLang === 'Python' && isRunningFull && !isPyodideLoading && (
          <div className="p-4 bg-slate-800 border border-slate-700 rounded-xl space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-slate-200">
              <span>Проверка: тест {Math.min(currentTestIndex, taskData.tests.length)} из {taskData.tests.length}</span>
              <button
                type="button"
                onClick={handleCancelRun}
                className="text-slate-400 hover:text-white text-[11px] underline cursor-pointer"
              >
                Отменить
              </button>
            </div>
            <div className="w-full bg-slate-700 h-2 rounded-full overflow-hidden">
              <div
                style={{ width: `${(fullResults.length / taskData.tests.length) * 100}%` }}
                className="bg-blue-500 h-full transition-all duration-300"
              />
            </div>
          </div>
        )}

        {/* Run Button Bar or Non-Python Explanation */}
        {selectedLang === 'Python' ? (
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              disabled={!currentCode.trim() || isRunning || state.isSubmitted}
              onClick={handleTrialRun}
              className={`px-5 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center gap-2 shadow-md transition-all cursor-pointer ${
                !currentCode.trim() || isRunning || state.isSubmitted
                  ? 'bg-slate-200 text-slate-500 dark:bg-slate-700 dark:text-slate-400 cursor-not-allowed opacity-60 shadow-none'
                  : 'bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white'
              }`}
            >
              {isRunningTrial ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Запуск...</span>
                </>
              ) : (
                <>
                  <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                  <span>Запустить программу</span>
                </>
              )}
            </button>
          </div>
        ) : (
          <div className="p-4 bg-blue-500/10 border border-blue-500/30 rounded-xl text-xs text-blue-700 dark:text-blue-300 font-medium leading-relaxed">
            Автоматическая проверка доступна только для Python. Напишите решение и сверьте его с примером в разборе после отправки ответа.
          </div>
        )}
      </div>

      {/* Fallback Self-Check Option if Pyodide Error */}
      {selectedLang === 'Python' && pyodideError && (
        <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-xl space-y-2">
          <div className="text-xs text-amber-700 dark:text-amber-300 font-medium">
            {pyodideError}
          </div>
        </div>
      )}

      {/* Trial Run Results Table for Python (1 test only) */}
      {!state.isSubmitted && selectedLang === 'Python' && trialResult && (
        <div className="space-y-2 pt-2">
          <BlockLabel>
            Результат запуска
          </BlockLabel>
          <DataTable>
            <thead>
              <tr>
                <Th className="text-center w-12 font-mono text-xs">№</Th>
                <Th className="text-left font-mono text-xs">Входные данные</Th>
                <Th className="text-left font-mono text-xs">Ожидалось</Th>
                <Th className="text-left font-mono text-xs">Получено</Th>
                <Th className="text-center w-36 font-mono text-xs">Статус</Th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <Td className="text-center font-bold font-mono text-xs text-theme-text-sec">1</Td>
                <Td className="text-left whitespace-pre font-mono text-xs">
                  {trialCase.input}
                </Td>
                <Td className="text-left font-mono text-xs font-bold whitespace-pre-line !text-emerald-600 dark:!text-emerald-400">
                  {trialCase.expected}
                </Td>
                <Td className="text-left font-mono text-xs whitespace-pre-line">
                  {trialResult.output.trim() || '—'}
                </Td>
                <Td className="text-center font-mono text-xs">
                  {trialResult.timedOut ? (
                    <span className="inline-block px-2 py-0.5 rounded font-sans text-[10px] font-bold bg-rose-500/20 text-rose-400 border border-rose-500/30">
                      Превышено время
                    </span>
                  ) : trialResult.error ? (
                    <span className="inline-block px-2 py-0.5 rounded font-sans text-[10px] font-bold bg-amber-500/20 text-amber-400 border border-amber-500/30">
                      Ошибка
                    </span>
                  ) : trialResult.passed ? (
                    <span className="inline-block px-2 py-0.5 rounded font-sans text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                      Пройден
                    </span>
                  ) : (
                    <span className="inline-block px-2 py-0.5 rounded font-sans text-[10px] font-bold bg-rose-500/20 text-rose-400 border border-rose-500/30">
                      Не пройден
                    </span>
                  )}
                </Td>
              </tr>

              {trialResult.timedOut && (
                <tr className="bg-rose-50 dark:bg-rose-950/30">
                  <Td colSpan={5} className="font-mono text-xs text-rose-700 dark:text-rose-400 text-left">
                    <strong>Сообщение:</strong> Превышено время выполнения (5 секунд) — возможно, в программе бесконечный цикл.
                  </Td>
                </tr>
              )}

              {trialResult.error && !trialResult.timedOut && (
                <tr className="bg-rose-50 dark:bg-rose-950/30">
                  <Td colSpan={5} className="font-mono text-xs text-rose-700 dark:text-rose-400 text-left">
                    <strong>Сообщение об ошибке:</strong> {trialResult.error}
                  </Td>
                </tr>
              )}
            </tbody>
          </DataTable>
          <p className="text-xs text-theme-text-muted italic pt-1">
            При проверке ответа программа будет запущена и на других тестах.
          </p>
        </div>
      )}

      {/* Submitted Results Table for Python (All tests) */}
      {state.isSubmitted && selectedLang === 'Python' && fullResults.length > 0 && (
        <div className="space-y-3 pt-2">
          <div className="p-3 bg-theme-bg border border-theme-border rounded-xl text-xs font-bold text-theme-text">
            {fullSummaryLine}
          </div>

          <BlockLabel>
            Результаты тестирования:
          </BlockLabel>
          <DataTable>
            <thead>
              <tr>
                <Th className="text-center w-12 font-mono text-xs">№</Th>
                <Th className="text-left font-mono text-xs">Входные данные</Th>
                <Th className="text-left font-mono text-xs">Ожидалось</Th>
                <Th className="text-left font-mono text-xs">Получено</Th>
                <Th className="text-center w-36 font-mono text-xs">Статус</Th>
              </tr>
            </thead>
            <tbody>
              {taskData.tests.map((test, idx) => {
                const res = fullResults[idx];
                return (
                  <React.Fragment key={idx}>
                    <tr>
                      <Td className="text-center font-bold font-mono text-xs text-theme-text-sec">
                        {idx + 1}
                      </Td>
                      <Td className="text-left whitespace-pre font-mono text-xs">
                        {test.input}
                      </Td>
                      <Td className="text-left font-mono text-xs font-bold whitespace-pre-line !text-emerald-600 dark:!text-emerald-400">
                        {test.expected}
                      </Td>
                      <Td className="text-left font-mono text-xs whitespace-pre-line">
                        {res ? res.output.trim() || '—' : '—'}
                      </Td>
                      <Td className="text-center font-mono text-xs">
                        {!res ? (
                          <span className="text-theme-text-muted font-sans">—</span>
                        ) : res.timedOut ? (
                          <span className="inline-block px-2 py-0.5 rounded font-sans text-[10px] font-bold bg-rose-500/20 text-rose-400 border border-rose-500/30">
                            Превышено время
                          </span>
                        ) : res.error ? (
                          <span className="inline-block px-2 py-0.5 rounded font-sans text-[10px] font-bold bg-amber-500/20 text-amber-400 border border-amber-500/30">
                            Ошибка
                          </span>
                        ) : res.passed ? (
                          <span className="inline-block px-2 py-0.5 rounded font-sans text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                            Пройден
                          </span>
                        ) : (
                          <span className="inline-block px-2 py-0.5 rounded font-sans text-[10px] font-bold bg-rose-500/20 text-rose-400 border border-rose-500/30">
                            Не пройден
                          </span>
                        )}
                      </Td>
                    </tr>

                    {res && res.timedOut && (
                      <tr className="bg-rose-50 dark:bg-rose-950/30">
                        <Td colSpan={5} className="font-mono text-xs text-rose-700 dark:text-rose-400 text-left">
                          <strong>Сообщение:</strong> Превышено время выполнения (5 секунд) — возможно, в программе бесконечный цикл.
                        </Td>
                      </tr>
                    )}

                    {res && res.error && !res.timedOut && (
                      <tr className="bg-rose-50 dark:bg-rose-950/30">
                        <Td colSpan={5} className="font-mono text-xs text-rose-700 dark:text-rose-400 text-left">
                          <strong>Сообщение об ошибке:</strong> {res.error}
                        </Td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </DataTable>
        </div>
      )}

      {/* Explanation and Solution Examples when Submitted */}
      {state.isSubmitted && (
        <div className="p-5 bg-blue-500/10 border border-blue-500/30 rounded-2xl space-y-4 mt-4">
          <div className="text-sm font-bold text-blue-800 dark:text-blue-300 flex items-center gap-2">
            <span>Разбор задачи и пример решения:</span>
          </div>

          <p className="text-xs md:text-sm leading-relaxed whitespace-pre-line text-theme-text">
            {taskData.explanation}
          </p>

          <div className="space-y-2">
            <BlockLabel>
              Пример решения:
            </BlockLabel>

            <div className="rounded-xl border border-slate-700 bg-slate-900 text-slate-100 overflow-hidden shadow-lg">
              <div className="flex flex-wrap items-center gap-1.5 p-2 bg-slate-950 border-b border-slate-800">
                {(['Python', 'Паскаль', 'С++'] as const).map((lang) => {
                  const isActive = solutionLang === lang;
                  return (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => setSolutionLang(lang)}
                      className={`px-3 py-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-all duration-150 cursor-pointer ${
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

              <div className="p-4 overflow-x-auto bg-slate-900/90">
                <pre
                  style={{ fontVariantLigatures: 'none', fontFeatureSettings: '"liga" 0, "calt" 0' }}
                  className="font-mono text-xs sm:text-sm leading-relaxed text-slate-100 whitespace-pre"
                >
                  {solutionLang === 'Python' && taskData.solutionCode.python}
                  {solutionLang === 'Паскаль' && taskData.solutionCode.pascal}
                  {solutionLang === 'С++' && taskData.solutionCode.cpp}
                </pre>
              </div>
            </div>
          </div>

          {/* Test cases table for non-Python */}
          {selectedLang !== 'Python' && (
            <div className="space-y-2 pt-2">
              <BlockLabel>
                Тестовые данные для проверки:
              </BlockLabel>
              <DataTable>
                <thead>
                  <tr>
                    <Th className="text-center w-12 font-mono text-xs">№</Th>
                    <Th className="text-left font-mono text-xs">Входные данные</Th>
                    <Th className="text-left font-mono text-xs">Ожидаемый вывод</Th>
                  </tr>
                </thead>
                <tbody>
                  {taskData.tests.map((test, idx) => (
                    <tr key={idx}>
                      <Td className="text-center font-bold font-mono text-xs text-theme-text-sec">
                        {idx + 1}
                      </Td>
                      <Td className="text-left whitespace-pre font-mono text-xs">
                        {test.input}
                      </Td>
                      <Td className="text-left font-mono text-xs font-bold whitespace-pre-line !text-emerald-600 dark:!text-emerald-400">
                        {test.expected}
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </DataTable>
              <p className="text-xs text-theme-text-muted italic pt-1">
                Запустите свою программу с этими данными и сверьте результат.
              </p>
            </div>
          )}

          {/* Self-Assessment Block for Non-Python */}
          {(parsed.source === 'self' || selectedLang !== 'Python') && (
            <div className="p-4 bg-theme-card border border-theme-border rounded-xl space-y-3 mt-3">
              <BlockLabel>
                Оцените своё решение по критериям ОГЭ
              </BlockLabel>
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { val: 2, label: '2 — программа работает верно на всех тестах' },
                  { val: 1, label: '1 — программа даёт неверный результат ровно на одном тесте' },
                  { val: 0, label: '0 — программа не работает или содержит существенные ошибки' }
                ].map((opt) => {
                  const isSelected = parsed.score === opt.val;
                  return (
                    <button
                      key={opt.val}
                      type="button"
                      onClick={() => handleSelfScoreChange(opt.val)}
                      className={`px-3 py-2 text-xs font-semibold rounded-lg border transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                          : 'bg-theme-bg text-theme-text-muted border-theme-border hover:border-theme-text-sec'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
              <div className="text-[11px] text-theme-text-muted italic">
                Балл выставлен самостоятельно и в статистике учитывается отдельно.
              </div>
            </div>
          )}
        </div>
      )}

      {/* Hint Callout */}
      {state.showHints && (
        <div className="p-4 bg-amber-500/10 border border-amber-500/20 text-xs text-amber-700 dark:text-amber-300 rounded-xl space-y-1">
          <strong className="font-bold">Подсказка к заданию:</strong>
          <p className="leading-relaxed">{taskData.hint}</p>
        </div>
      )}
    </div>
  );
}

type CondFamily =
  | 'parity'
  | 'divisibility'
  | 'compare'
  | 'decimal'
  | 'ends_digit'
  | 'digit_count'
  | 'radix_sum_div'
  | 'radix_has_digit'
  | 'perfect_square'
  | 'decimal_palindrome'
  | 'decimal_sum_div'
  | 'decimal_first_digit'
  | 'div_and_not_div';

interface ConditionPreamble {
  py?: string;
  pas?: string;
  cpp?: string;
  varPas?: string;
  varCpp?: string;
}

interface Condition {
  family: CondFamily;
  textPlural: string;            // фрагмент для мн. ч., напр. «кратны 7»
  textSingular: string;          // фрагмент для ед. ч., напр. «кратен 7»
  textGenitivePlural?: string;   // фрагмент для количества, напр. «чисел, кратных 7,»
  textNeuter?: string;           // согласованное определение среднего рода («чётное», «двузначное», «кратное 9»)
  test: (x: number) => boolean; // предикат для расчёта ответа
  py: string;                   // выражение для if в Python, напр. 'x % 7 == 0'
  pas: string;                  // то же для Паскаля, напр. 'x mod 7 = 0'
  cpp: string;                  // то же для C++, напр. 'x % 7 == 0'
  preamble?: ConditionPreamble; // вычисляемый перед ифом блок
  diagFamily?: string;          // диагностическое семейство (ends_digit / digit_count для L2 и decimal sub)
  divK?: number;                // k для кратности
  endDigit?: number;            // d для оканчивается на d
  negated?: boolean;            // признак отрицания
  compareSub?: 'gt' | 'lt' | 'gte' | 'lte';
  compareX?: number;
  digitSub?: 'two_digit' | 'three_digit';
  compoundInfo?: {
    connective: 'and' | 'or';
    pairKind: 'diff_families' | 'div_div' | 'compare_range';
    cond1: Condition;
    cond2: Condition;
  };
}

function formatNum(x: number): string {
  if (x < 0) {
    return '−' + Math.abs(x);
  }
  return String(x);
}

function toAfterIsSingular(cond: Condition): string {
  const s = cond.textSingular;
  if (s.startsWith('является ')) return s.slice('является '.length);
  if (s === 'чётно') return 'чётным';
  if (s === 'нечётно') return 'нечётным';
  if (s.startsWith('кратно ')) return 'кратным ' + s.slice('кратно '.length);
  if (s.startsWith('не кратно ')) return 'не кратным ' + s.slice('не кратно '.length);
  if (s.startsWith('оканчивается ')) return 'оканчивающимся ' + s.slice('оканчивается '.length);
  if (s.startsWith('не оканчивается ')) return 'не оканчивающимся ' + s.slice('не оканчивается '.length);
  if (s.startsWith('строго больше ')) return 'строго большим ' + s.slice('строго больше '.length);
  if (s.startsWith('строго меньше ')) return 'строго меньшим ' + s.slice('строго меньше '.length);
  if (s.startsWith('не меньше ')) return 'не меньшим ' + s.slice('не меньше '.length);
  if (s.startsWith('не превышает ')) return 'не превышающим ' + s.slice('не превышает '.length);
  return s;
}

function formatSingularCondPair(c1: Condition, c2: Condition, connWord: string): string {
  if (c1.textSingular.startsWith('является ')) {
    return `которое ${c1.textSingular} ${connWord} ${toAfterIsSingular(c2)}`;
  }
  return `которое ${c1.textSingular} ${connWord} ${c2.textSingular}`;
}

function indentCode(code: string | undefined, spaces: number): string {
  if (!code) return '';
  const pad = ' '.repeat(spaces);
  return code.split('\n').map((line) => (line.trim() ? pad + line : '')).join('\n') + '\n';
}

export const L3_RADIX_BASES: number[] = [3, 4, 5, 6, 7, 9, 11, 12, 13, 14, 15];

function getRadixName(p: number): string {
  if (p === 2) return 'в двоичной системе счисления';
  if (p === 8) return 'в восьмеричной системе счисления';
  if (p === 16) return 'в шестнадцатеричной системе счисления';
  return `в системе счисления с основанием ${p}`;
}

function getAggStr(agg: 'max' | 'min' | 'sum' | 'count', cond: Condition): string {
  const neuter = cond.textNeuter;
  const isSingleWord = neuter && !neuter.includes(' ');
  if (isSingleWord) {
    if (agg === 'max') return `наибольшее ${neuter} число последовательности`;
    if (agg === 'min') return `наименьшее ${neuter} число последовательности`;
    if (agg === 'sum') return `сумму ${neuter} чисел последовательности`;
    if (agg === 'count') return `количество ${neuter} чисел последовательности`;
  }
  if (agg === 'max') return `наибольшее число последовательности, которое ${cond.textSingular}`;
  if (agg === 'min') return `наименьшее число последовательности, которое ${cond.textSingular}`;
  if (agg === 'sum') return `сумму элементов последовательности, которые ${cond.textPlural}`;
  return `количество элементов последовательности, которые ${cond.textPlural}`;
}

function gcdInt(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x;
}

function lcmInt(a: number, b: number): number {
  return (Math.abs(a) * Math.abs(b)) / gcdInt(a, b);
}

function makeDivisibilityCondition(k: number, negated: boolean = false): Condition {
  if (!negated) {
    return {
      family: 'divisibility',
      textPlural: `кратны ${k}`,
      textSingular: `кратно ${k}`,
      textGenitivePlural: `чисел, кратных ${k},`,
      textNeuter: `кратное ${k}`,
      test: (x) => x % k === 0,
      py: `x % ${k} == 0`,
      pas: `x mod ${k} = 0`,
      cpp: `x % ${k} == 0`,
      divK: k,
      negated: false,
    };
  }
  return {
    family: 'divisibility',
    textPlural: `не кратны ${k}`,
    textSingular: `не кратно ${k}`,
    textGenitivePlural: `чисел, не кратных ${k},`,
    textNeuter: `не кратное ${k}`,
    test: (x) => x % k !== 0,
    py: `x % ${k} != 0`,
    pas: `x mod ${k} <> 0`,
    cpp: `x % ${k} != 0`,
    divK: k,
    negated: true,
  };
}

function makeEndsDigitCondition(d: number, negated: boolean = false): Condition {
  if (!negated) {
    return {
      family: 'ends_digit',
      textPlural: `оканчиваются на цифру ${d}`,
      textSingular: `оканчивается на цифру ${d}`,
      textGenitivePlural: `чисел, оканчивающихся на цифру ${d},`,
      textNeuter: `оканчивающееся на цифру ${d}`,
      test: (x) => Math.abs(x) % 10 === d,
      py: `x % 10 == ${d}`,
      pas: `x mod 10 = ${d}`,
      cpp: `x % 10 == ${d}`,
      diagFamily: 'ends_digit',
      endDigit: d,
      negated: false,
    };
  }
  return {
    family: 'ends_digit',
    textPlural: `не оканчиваются на цифру ${d}`,
    textSingular: `не оканчивается на цифру ${d}`,
    textGenitivePlural: `чисел, не оканчивающихся на цифру ${d},`,
    textNeuter: `не оканчивающееся на цифру ${d}`,
    test: (x) => Math.abs(x) % 10 !== d,
    py: `x % 10 != ${d}`,
    pas: `x mod 10 <> ${d}`,
    cpp: `x % 10 != ${d}`,
    diagFamily: 'ends_digit',
    endDigit: d,
    negated: true,
  };
}

function makeDigitCountCondition(sub: 'two_digit' | 'three_digit'): Condition {
  if (sub === 'two_digit') {
    return {
      family: 'digit_count',
      textPlural: 'являются двузначными',
      textSingular: 'является двузначным',
      textGenitivePlural: 'двузначных чисел',
      textNeuter: 'двузначное',
      test: (x) => x >= 10 && x <= 99,
      py: '10 <= x <= 99',
      pas: '(x >= 10) and (x <= 99)',
      cpp: 'x >= 10 && x <= 99',
      diagFamily: 'digit_count',
      digitSub: 'two_digit',
    };
  }
  return {
    family: 'digit_count',
    textPlural: 'являются трёхзначными',
    textSingular: 'является трёхзначным',
    textGenitivePlural: 'трёхзначных чисел',
    textNeuter: 'трёхзначное',
    test: (x) => x >= 100 && x <= 999,
    py: '100 <= x <= 999',
    pas: '(x >= 100) and (x <= 999)',
    cpp: 'x >= 100 && x <= 999',
    diagFamily: 'digit_count',
    digitSub: 'three_digit',
  };
}

function makeCompareCondition(sub: 'gt' | 'lt' | 'gte' | 'lte', X: number): Condition {
  const formattedX = formatNum(X);
  if (sub === 'gt') {
    return {
      family: 'compare',
      textPlural: `строго больше ${formattedX}`,
      textSingular: `строго больше ${formattedX}`,
      textGenitivePlural: `чисел, строго больших ${formattedX},`,
      textNeuter: `строго большее ${formattedX}`,
      test: (x) => x > X,
      py: `x > ${X}`,
      pas: `x > ${X}`,
      cpp: `x > ${X}`,
      compareSub: sub,
      compareX: X,
    };
  }
  if (sub === 'lt') {
    return {
      family: 'compare',
      textPlural: `строго меньше ${formattedX}`,
      textSingular: `строго меньше ${formattedX}`,
      textGenitivePlural: `чисел, строго меньших ${formattedX},`,
      textNeuter: `строго меньшее ${formattedX}`,
      test: (x) => x < X,
      py: `x < ${X}`,
      pas: `x < ${X}`,
      cpp: `x < ${X}`,
      compareSub: sub,
      compareX: X,
    };
  }
  if (sub === 'gte') {
    return {
      family: 'compare',
      textPlural: `не меньше ${formattedX}`,
      textSingular: `не меньше ${formattedX}`,
      textGenitivePlural: `чисел, не меньших ${formattedX},`,
      textNeuter: `не меньшее ${formattedX}`,
      test: (x) => x >= X,
      py: `x >= ${X}`,
      pas: `x >= ${X}`,
      cpp: `x >= ${X}`,
      compareSub: sub,
      compareX: X,
    };
  }
  return {
    family: 'compare',
    textPlural: `не превышают ${formattedX}`,
    textSingular: `не превышает ${formattedX}`,
    textGenitivePlural: `чисел, не превышающих ${formattedX},`,
    textNeuter: `не превышающее ${formattedX}`,
    test: (x) => x <= X,
    py: `x <= ${X}`,
    pas: `x <= ${X}`,
    cpp: `x <= ${X}`,
    compareSub: sub,
    compareX: X,
  };
}

function makeConditionForFamily(
  family: CondFamily,
  rng: ReturnType<typeof makeRng>,
  LIMIT: number,
  isIntegerMode: boolean = false,
  agg?: 'sum' | 'count' | 'max' | 'min' | 'avg',
  varSuffix: string = ''
): Condition {
  const s = varSuffix;
  switch (family) {
    case 'parity': {
      const isEven = rng.pick([true, false]);
      if (isEven) {
        return {
          family: 'parity',
          textPlural: 'чётны',
          textSingular: 'чётно',
          textGenitivePlural: 'чётных чисел',
          textNeuter: 'чётное',
          test: (x) => x % 2 === 0,
          py: 'x % 2 == 0',
          pas: 'x mod 2 = 0',
          cpp: 'x % 2 == 0'
        };
      } else {
        return {
          family: 'parity',
          textPlural: 'нечётны',
          textSingular: 'нечётно',
          textGenitivePlural: 'нечётных чисел',
          textNeuter: 'нечётное',
          test: (x) => x % 2 !== 0,
          py: 'x % 2 != 0',
          pas: 'x mod 2 <> 0',
          cpp: 'x % 2 != 0'
        };
      }
    }

    case 'divisibility': {
      const k = rng.int(3, 9);
      return {
        family: 'divisibility',
        textPlural: `кратны ${k}`,
        textSingular: `кратно ${k}`,
        textGenitivePlural: `чисел, кратных ${k},`,
        textNeuter: `кратное ${k}`,
        test: (x) => x % k === 0,
        py: `x % ${k} == 0`,
        pas: `x mod ${k} = 0`,
        cpp: `x % ${k} == 0`,
        divK: k
      };
    }

    case 'compare': {
      let minX = 10;
      let maxX = Math.max(minX + 10, Math.floor(LIMIT * 0.5));
      if (isIntegerMode) {
        minX = -Math.floor(LIMIT * 0.5);
        maxX = Math.floor(LIMIT * 0.5);
      } else {
        minX = Math.max(10, Math.floor(LIMIT * 0.1));
      }

      const rawX = rng.int(minX, maxX);
      let X = rawX;
      if (LIMIT <= 1000) {
        X = Math.round(rawX / 10) * 10;
      } else if (LIMIT <= 5000) {
        X = Math.round(rawX / 100) * 100;
      } else {
        X = Math.round(rawX / 1000) * 1000;
      }
      if (isIntegerMode) {
        if (X === 0) X = rng.pick([-10, 10]);
        X = Math.max(-Math.floor(LIMIT * 0.5), Math.min(X, Math.floor(LIMIT * 0.5)));
      } else {
        X = Math.max(10, Math.min(X, Math.floor(LIMIT * 0.5)));
      }

      let allowedSubs: ('gt' | 'lt' | 'gte' | 'lte')[] = ['gt', 'lt', 'gte', 'lte'];
      if (agg === 'min') {
        allowedSubs = ['gte', 'gt'];
      } else if (agg === 'max') {
        allowedSubs = ['lte', 'lt'];
      }

      const sub = rng.pick(allowedSubs);
      const formattedX = formatNum(X);

      if (sub === 'gt') {
        return {
          family: 'compare',
          textPlural: `строго больше ${formattedX}`,
          textSingular: `строго больше ${formattedX}`,
          textGenitivePlural: `чисел, строго больших ${formattedX},`,
          textNeuter: `строго большее ${formattedX}`,
          test: (x) => x > X,
          py: `x > ${X}`,
          pas: `x > ${X}`,
          cpp: `x > ${X}`,
          compareSub: sub,
          compareX: X,
        };
      } else if (sub === 'lt') {
        return {
          family: 'compare',
          textPlural: `строго меньше ${formattedX}`,
          textSingular: `строго меньше ${formattedX}`,
          textGenitivePlural: `чисел, строго меньших ${formattedX},`,
          textNeuter: `строго меньшее ${formattedX}`,
          test: (x) => x < X,
          py: `x < ${X}`,
          pas: `x < ${X}`,
          cpp: `x < ${X}`,
          compareSub: sub,
          compareX: X,
        };
      } else if (sub === 'gte') {
        return {
          family: 'compare',
          textPlural: `не меньше ${formattedX}`,
          textSingular: `не меньше ${formattedX}`,
          textGenitivePlural: `чисел, не меньших ${formattedX},`,
          textNeuter: `не меньшее ${formattedX}`,
          test: (x) => x >= X,
          py: `x >= ${X}`,
          pas: `x >= ${X}`,
          cpp: `x >= ${X}`,
          compareSub: sub,
          compareX: X,
        };
      } else {
        return {
          family: 'compare',
          textPlural: `не превышают ${formattedX}`,
          textSingular: `не превышает ${formattedX}`,
          textGenitivePlural: `чисел, не превышающих ${formattedX},`,
          textNeuter: `не превышающее ${formattedX}`,
          test: (x) => x <= X,
          py: `x <= ${X}`,
          pas: `x <= ${X}`,
          cpp: `x <= ${X}`,
          compareSub: sub,
          compareX: X,
        };
      }
    }

    case 'decimal': {
      const sub = rng.pick(['ends_d', 'two_digit', 'three_digit']);
      if (sub === 'ends_d') {
        const d = rng.int(0, 9);
        return {
          family: 'decimal',
          textPlural: `оканчиваются на цифру ${d}`,
          textSingular: `оканчивается на цифру ${d}`,
          textGenitivePlural: `чисел, оканчивающихся на цифру ${d},`,
          textNeuter: `оканчивающееся на цифру ${d}`,
          test: (x) => Math.abs(x) % 10 === d,
          py: `x % 10 == ${d}`,
          pas: `x mod 10 = ${d}`,
          cpp: `x % 10 == ${d}`,
          diagFamily: 'ends_digit',
          endDigit: d
        };
      } else if (sub === 'two_digit') {
        return {
          family: 'decimal',
          textPlural: 'являются двузначными',
          textSingular: 'является двузначным',
          textGenitivePlural: 'двузначных чисел',
          textNeuter: 'двузначное',
          test: (x) => x >= 10 && x <= 99,
          py: '10 <= x <= 99',
          pas: '(x >= 10) and (x <= 99)',
          cpp: 'x >= 10 && x <= 99',
          diagFamily: 'digit_count'
        };
      } else {
        return {
          family: 'decimal',
          textPlural: 'являются трёхзначными',
          textSingular: 'является трёхзначным',
          textGenitivePlural: 'трёхзначных чисел',
          textNeuter: 'трёхзначное',
          test: (x) => x >= 100 && x <= 999,
          py: '100 <= x <= 999',
          pas: '(x >= 100) and (x <= 999)',
          cpp: 'x >= 100 && x <= 999',
          diagFamily: 'digit_count'
        };
      }
    }

    case 'ends_digit': {
      const d = rng.int(0, 9);
      return makeEndsDigitCondition(d, false);
    }

    case 'digit_count': {
      const sub = rng.pick(['two_digit', 'three_digit'] as const);
      return makeDigitCountCondition(sub);
    }

    case 'radix_sum_div': {
      const p = rng.pick(L3_RADIX_BASES);
      const k = rng.int(2, 9);
      const radName = getRadixName(p);
      return {
        family: 'radix_sum_div',
        textPlural: `имеют сумму цифр ${radName}, кратную ${k}`,
        textSingular: `имеет сумму цифр ${radName}, кратную ${k}`,
        textGenitivePlural: `чисел, сумма цифр которых ${radName} кратна ${k},`,
        textNeuter: `с суммой цифр ${radName}, кратной ${k}`,
        test: (x) => {
          let temp = Math.abs(x);
          let sum = 0;
          while (temp > 0) {
            sum += temp % p;
            temp = Math.floor(temp / p);
          }
          return sum % k === 0;
        },
        py: `sum_d${s} % ${k} == 0`,
        pas: `sum_d${s} mod ${k} = 0`,
        cpp: `sum_d${s} % ${k} == 0`,
        preamble: {
          py: `sum_d${s} = 0\ntemp_x${s} = x\nwhile temp_x${s} > 0:\n    sum_d${s} += temp_x${s} % ${p}\n    temp_x${s} //= ${p}`,
          pas: `sum_d${s} := 0;\ntemp_x${s} := x;\nwhile temp_x${s} > 0 do\nbegin\n  sum_d${s} := sum_d${s} + (temp_x${s} mod ${p});\n  temp_x${s} := temp_x${s} div ${p};\nend;`,
          cpp: `sum_d${s} = 0;\ntemp_x${s} = x;\nwhile (temp_x${s} > 0) {\n    sum_d${s} += temp_x${s} % ${p};\n    temp_x${s} /= ${p};\n}`,
          varPas: `sum_d${s}, temp_x${s}: integer;`,
          varCpp: `int sum_d${s}, temp_x${s};`
        }
      };
    }

    case 'radix_has_digit': {
      const p = rng.pick(L3_RADIX_BASES);
      const d = rng.int(0, Math.min(p - 1, 9));
      const dStr = p === 16 && d >= 10 ? 'ABCDEF'[d - 10] : String(d);
      const isNamed = p === 2 || p === 8 || p === 16;
      const radName = getRadixName(p);

      const textSingular = isNamed
        ? `содержит цифру ${dStr} в записи ${radName}`
        : `содержит цифру ${dStr} в записи по основанию ${p}`;

      const textPlural = isNamed
        ? `содержат цифру ${dStr} в записи ${radName}`
        : `содержат цифру ${dStr} в записи по основанию ${p}`;

      const textGenitivePlural = isNamed
        ? `чисел, в записи которых ${radName} есть цифра ${dStr},`
        : `чисел, в записи которых по основанию ${p} есть цифра ${dStr},`;

      const textNeuter = isNamed
        ? `содержащее цифру ${dStr} в записи ${radName}`
        : `содержащее цифру ${dStr} в записи по основанию ${p}`;

      return {
        family: 'radix_has_digit',
        textPlural,
        textSingular,
        textGenitivePlural,
        textNeuter,
        test: (x) => {
          let temp = Math.abs(x);
          while (temp > 0) {
            if (temp % p === d) return true;
            temp = Math.floor(temp / p);
          }
          return false;
        },
        py: `has_d${s}`,
        pas: `has_d${s}`,
        cpp: `has_d${s}`,
        preamble: {
          py: `has_d${s} = False\ntemp_x${s} = x\nwhile temp_x${s} > 0:\n    if temp_x${s} % ${p} == ${d}:\n        has_d${s} = True\n        break\n    temp_x${s} //= ${p}`,
          pas: `has_d${s} := false;\ntemp_x${s} := x;\nwhile temp_x${s} > 0 do\nbegin\n  if temp_x${s} mod ${p} = ${d} then\n  begin\n    has_d${s} := true;\n    break;\n  end;\n  temp_x${s} := temp_x${s} div ${p};\nend;`,
          cpp: `has_d${s} = false;\ntemp_x${s} = x;\nwhile (temp_x${s} > 0) {\n    if (temp_x${s} % ${p} == ${d}) {\n        has_d${s} = true;\n        break;\n    }\n    temp_x${s} /= ${p};\n}`,
          varPas: `has_d${s}: boolean; temp_x${s}: integer;`,
          varCpp: `bool has_d${s}; int temp_x${s};`
        }
      };
    }

    case 'perfect_square': {
      return {
        family: 'perfect_square',
        textPlural: 'являются квадратами натуральных чисел',
        textSingular: 'является квадратом натурального числа',
        textGenitivePlural: 'чисел, являющихся квадратами натуральных чисел,',
        textNeuter: 'являющееся квадратом натурального числа',
        test: (x) => {
          if (x < 1) return false;
          const r = Math.round(Math.sqrt(x));
          return r * r === x;
        },
        py: `is_sq${s}`,
        pas: `is_sq${s}`,
        cpp: `is_sq${s}`,
        preamble: {
          py: `is_sq${s} = False\nr${s} = 1\nwhile r${s} * r${s} < x:\n    r${s} += 1\nif r${s} * r${s} == x:\n    is_sq${s} = True`,
          pas: `is_sq${s} := false;\nr${s} := 1;\nwhile r${s} * r${s} < x do\n  r${s} := r${s} + 1;\nif r${s} * r${s} = x then\n  is_sq${s} := true;`,
          cpp: `is_sq${s} = false;\nr${s} = 1;\nwhile (r${s} * r${s} < x) {\n    r${s}++;\n}\nif (r${s} * r${s} == x) {\n    is_sq${s} = true;\n}`,
          varPas: `is_sq${s}: boolean; r${s}: integer;`,
          varCpp: `bool is_sq${s}; int r${s};`
        }
      };
    }

    case 'decimal_palindrome': {
      return {
        family: 'decimal_palindrome',
        textPlural: 'являются палиндромами в десятичной записи',
        textSingular: 'является палиндромом в десятичной записи',
        textGenitivePlural: 'чисел, являющихся палиндромами в десятичной записи,',
        textNeuter: 'являющееся палиндромом',
        test: (x) => {
          let temp = Math.abs(x);
          let rev = 0;
          while (temp > 0) {
            rev = rev * 10 + (temp % 10);
            temp = Math.floor(temp / 10);
          }
          return rev === Math.abs(x);
        },
        py: `is_pal${s}`,
        pas: `is_pal${s}`,
        cpp: `is_pal${s}`,
        preamble: {
          py: `rev${s} = 0\ntemp_x${s} = x\nwhile temp_x${s} > 0:\n    rev${s} = rev${s} * 10 + (temp_x${s} % 10)\n    temp_x${s} //= 10\nis_pal${s} = (rev${s} == x)`,
          pas: `rev${s} := 0;\ntemp_x${s} := x;\nwhile temp_x${s} > 0 do\nbegin\n  rev${s} := rev${s} * 10 + (temp_x${s} mod 10);\n  temp_x${s} := temp_x${s} div 10;\nend;\nis_pal${s} := (rev${s} = x);`,
          cpp: `rev${s} = 0;\ntemp_x${s} = x;\nwhile (temp_x${s} > 0) {\n    rev${s} = rev${s} * 10 + (temp_x${s} % 10);\n    temp_x${s} /= 10;\n}\nis_pal${s} = (rev${s} == x);`,
          varPas: `is_pal${s}: boolean; rev${s}, temp_x${s}: integer;`,
          varCpp: `bool is_pal${s}; int rev${s}, temp_x${s};`
        }
      };
    }

    case 'decimal_sum_div': {
      const k = rng.int(2, 9);
      return {
        family: 'decimal_sum_div',
        textPlural: `имеют сумму цифр десятичной записи, кратную ${k}`,
        textSingular: `имеет сумму цифр десятичной записи, кратную ${k}`,
        textGenitivePlural: `чисел, сумма цифр десятичной записи которых кратна ${k},`,
        textNeuter: `с суммой цифр, кратной ${k}`,
        test: (x) => {
          let temp = Math.abs(x);
          let sum = 0;
          while (temp > 0) {
            sum += temp % 10;
            temp = Math.floor(temp / 10);
          }
          return sum % k === 0;
        },
        py: `sum_d${s} % ${k} == 0`,
        pas: `sum_d${s} mod ${k} = 0`,
        cpp: `sum_d${s} % ${k} == 0`,
        preamble: {
          py: `sum_d${s} = 0\ntemp_x${s} = x\nwhile temp_x${s} > 0:\n    sum_d${s} += temp_x${s} % 10\n    temp_x${s} //= 10`,
          pas: `sum_d${s} := 0;\ntemp_x${s} := x;\nwhile temp_x${s} > 0 do\nbegin\n  sum_d${s} := sum_d${s} + (temp_x${s} mod 10);\n  temp_x${s} := temp_x${s} div 10;\nend;`,
          cpp: `sum_d${s} = 0;\ntemp_x${s} = x;\nwhile (temp_x${s} > 0) {\n    sum_d${s} += temp_x${s} % 10;\n    temp_x${s} /= 10;\n}`,
          varPas: `sum_d${s}, temp_x${s}: integer;`,
          varCpp: `int sum_d${s}, temp_x${s};`
        }
      };
    }

    case 'decimal_first_digit': {
      const d = rng.int(1, 9);
      return {
        family: 'decimal_first_digit',
        textPlural: `имеют первую цифру десятичной записи, равную ${d}`,
        textSingular: `имеет первую цифру десятичной записи, равную ${d}`,
        textGenitivePlural: `чисел, первая цифра десятичной записи которых равна ${d},`,
        textNeuter: `с первой цифрой ${d}`,
        test: (x) => {
          let temp = Math.abs(x);
          while (temp >= 10) temp = Math.floor(temp / 10);
          return temp === d;
        },
        py: `first_d${s} == ${d}`,
        pas: `first_d${s} = ${d}`,
        cpp: `first_d${s} == ${d}`,
        preamble: {
          py: `first_d${s} = x\nwhile first_d${s} >= 10:\n    first_d${s} //= 10`,
          pas: `first_d${s} := x;\nwhile first_d${s} >= 10 do\n  first_d${s} := first_d${s} div 10;`,
          cpp: `first_d${s} = x;\nwhile (first_d${s} >= 10) {\n    first_d${s} /= 10;\n}`,
          varPas: `first_d${s}: integer;`,
          varCpp: `int first_d${s};`
        }
      };
    }

    case 'div_and_not_div': {
      const a = rng.int(3, 9);
      let b = rng.int(2, 9);
      while (b === a) b = rng.int(2, 9);
      return {
        family: 'div_and_not_div',
        textPlural: `делятся на ${a}, но не делятся на ${b}`,
        textSingular: `делится на ${a}, но не делится на ${b}`,
        textGenitivePlural: `чисел, делящихся на ${a}, но не делящихся на ${b},`,
        textNeuter: `делящееся на ${a}, но не делящееся на ${b}`,
        test: (x) => x % a === 0 && x % b !== 0,
        py: `x % ${a} == 0 and x % ${b} != 0`,
        pas: `(x mod ${a} = 0) and (x mod ${b} <> 0)`,
        cpp: `x % ${a} == 0 && x % ${b} != 0`
      };
    }
  }
}

function safePick<T>(arr: T[] | undefined | null, rng: ReturnType<typeof makeRng>): T | null {
  if (!arr || arr.length === 0) return null;
  return rng.pick(arr);
}

interface CondContext {
  kind: 'for' | 'while' | 'radix';
  agg: 'sum' | 'count' | 'max' | 'min';
  connective: 'and' | 'or';
  orPairKind?: 'diff_families' | 'div_div' | 'compare_range';
  isIntegerMode: boolean;
  LIMIT: number;
  NMAX: number;
  radixP: number;
  radixM: number;
  radixD: number;
  radixDStr: string;
  cond1: Condition | null;
  cond2: Condition | null;
  matching: number[];
  nonMatching: number[];
  combinedTest: (x: number) => boolean;
  poolA: number[];
  poolB: number[];
  poolBoth: number[];
  conditionAttempts?: number;
  fallbackUsed?: boolean;
}

type BoundaryCompOp = '>' | '>=' | '<' | '<=';

interface BoundaryCompareMutant {
  id: string;
  op: BoundaryCompOp;
  mutatedOp: BoundaryCompOp;
  threshold: number;
  testMutated: (x: number) => boolean;
}

function evalBoundaryCompOp(x: number, op: BoundaryCompOp, t: number): boolean {
  if (op === '>') return x > t;
  if (op === '>=') return x >= t;
  if (op === '<') return x < t;
  return x <= t;
}

function flipBoundaryCompOp(op: BoundaryCompOp): BoundaryCompOp {
  if (op === '>') return '>=';
  if (op === '>=') return '>';
  if (op === '<') return '<=';
  return '<';
}

function extractCompareAtomFromCond(c: Condition): { op: BoundaryCompOp; threshold: number } | null {
  if (c.family !== 'compare') return null;
  if (c.compareSub && typeof c.compareX === 'number') {
    const op: BoundaryCompOp =
      c.compareSub === 'gt' ? '>' : c.compareSub === 'gte' ? '>=' : c.compareSub === 'lt' ? '<' : '<=';
    return { op, threshold: c.compareX };
  }
  const m = c.py.trim().match(/^x (>|<|>=|<=) (-?\d+)$/);
  if (m) {
    return { op: m[1] as BoundaryCompOp, threshold: Number(m[2]) };
  }
  return null;
}

function extractL2BoundaryMutants(
  cond1: Condition | null,
  cond2: Condition | null,
  connective: 'and' | 'or'
): BoundaryCompareMutant[] {
  if (!cond1 || !cond2) return [];
  const res: BoundaryCompareMutant[] = [];
  const a1 = extractCompareAtomFromCond(cond1);
  if (a1) {
    const mOp = flipBoundaryCompOp(a1.op);
    res.push({
      id: 'a.0',
      op: a1.op,
      mutatedOp: mOp,
      threshold: a1.threshold,
      testMutated: (x: number) => {
        const v1 = evalBoundaryCompOp(x, mOp, a1.threshold);
        return connective === 'or' ? v1 || cond2.test(x) : v1 && cond2.test(x);
      },
    });
  }
  const a2 = extractCompareAtomFromCond(cond2);
  if (a2) {
    const mOp = flipBoundaryCompOp(a2.op);
    res.push({
      id: 'a.1',
      op: a2.op,
      mutatedOp: mOp,
      threshold: a2.threshold,
      testMutated: (x: number) => {
        const v2 = evalBoundaryCompOp(x, mOp, a2.threshold);
        return connective === 'or' ? cond1.test(x) || v2 : cond1.test(x) && v2;
      },
    });
  }
  return res;
}

function sameBoundaryOutputs(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function applyL2BoundaryImplanting(
  suite: number[][],
  ctx1: CondContext,
  ctx2: CondContext | null,
  fixedK: number | null,
  calcWithCond: (nums: number[], testFn: (x: number) => boolean, ctx: CondContext) => number,
  checkSignificance: (s: number[][], ctx: CondContext) => boolean
): number[][] {
  if (ctx1.kind === 'radix' || !ctx1.cond1 || !ctx1.cond2) return suite;

  const mutants = extractL2BoundaryMutants(ctx1.cond1, ctx1.cond2, ctx1.connective);
  const minAllowed = ctx1.isIntegerMode ? -ctx1.LIMIT : 1;
  const maxAllowed = ctx1.LIMIT;
  const hasZeroTerm = ctx1.kind === 'while';

  const nonEquivMutants = mutants.filter((m) => {
    const T = m.threshold;
    if (T < minAllowed || T > maxAllowed) return false;
    if (hasZeroTerm && T === 0) return false;
    return ctx1.combinedTest(T) !== m.testMutated(T);
  });
  if (nonEquivMutants.length === 0) return suite;

  const evalL2 = (s: number[][], pred: (x: number) => boolean): string[] =>
    s.map((nums) =>
      ctx2
        ? `${calcWithCond(nums, pred, ctx1)}\n${calcWithCond(nums, pred, ctx2)}`
        : String(calcWithCond(nums, pred, ctx1))
    );

  const origExp = evalL2(suite, ctx1.combinedTest);
  const hasIndist = nonEquivMutants.some((m) => sameBoundaryOutputs(origExp, evalL2(suite, m.testMutated)));
  if (!hasIndist) return suite;

  const origV0Differs = !sameBoundaryOutputs(origExp, evalL2(suite, () => true));
  const hasAnyMaxMin =
    ctx1.agg === 'max' || ctx1.agg === 'min' || ctx2?.agg === 'max' || ctx2?.agg === 'min';

  const checkInvariants = (cand: number[][], mustCatchIds: Set<string>, requireTest2AllMatch: boolean): boolean => {
    for (let t = 0; t < 5; t++) {
      const nums = cand[t];
      if (nums.length === 0) return false;
      if (fixedK !== null ? nums.length !== fixedK : nums.length > ctx1.NMAX) return false;
      for (let i = 0; i < nums.length; i++) {
        const x = nums[i];
        if (x < minAllowed || x > maxAllowed) return false;
        if (hasZeroTerm && x === 0) return false;
        if (fixedK !== null && x <= 0) return false;
      }
      if (ctx1.isIntegerMode && !nums.some((x) => x < 0)) return false;
      if (hasAnyMaxMin && nums.filter(ctx1.combinedTest).length === 0) return false;
    }

    if (requireTest2AllMatch && !cand[1].every(ctx1.combinedTest)) return false;
    if (!checkSignificance(cand, ctx1)) return false;
    if (ctx2 && !checkSignificance(cand, ctx2)) return false;

    const candExp = evalL2(cand, ctx1.combinedTest);
    if (origV0Differs && sameBoundaryOutputs(candExp, evalL2(cand, () => true))) return false;

    if (!ctx2 && ctx1.connective === 'or' && (ctx1.agg === 'max' || ctx1.agg === 'min')) {
      const c1Test = ctx1.cond1!.test;
      const c2Test = ctx1.cond2!.test;
      const isMax = ctx1.agg === 'max';
      const mutatesNoParens = (nums: number[]): boolean => {
        const trueVal = calcWithCond(nums, ctx1.combinedTest, ctx1);
        let res = isMax ? (ctx1.isIntegerMode ? -ctx1.LIMIT - 1 : 0) : ctx1.LIMIT + 1;
        for (const x of nums) {
          if (c1Test(x) || (c2Test(x) && (isMax ? x > res : x < res))) {
            res = x;
          }
        }
        return res !== trueVal;
      };
      if (!cand.slice(1).some(mutatesNoParens)) return false;
    }

    for (const id of mustCatchIds) {
      const pm = nonEquivMutants.find((mm) => mm.id === id);
      if (pm && sameBoundaryOutputs(candExp, evalL2(cand, pm.testMutated))) return false;
    }
    return true;
  };

  let curSuite = suite.map((a) => [...a]);
  const caughtIds = new Set<string>();
  const origTest2AllMatch = suite[1].every(ctx1.combinedTest);

  for (const m of nonEquivMutants) {
    const curExp = evalL2(curSuite, ctx1.combinedTest);
    if (!sameBoundaryOutputs(curExp, evalL2(curSuite, m.testMutated))) {
      caughtIds.add(m.id);
      continue;
    }

    const T = m.threshold;
    let fixed = false;
    const tryCand = (tIdx: number, newNums: number[], requireAllMatch2: boolean): boolean => {
      const cand = curSuite.map((a, idx) => (idx === tIdx ? newNums : a));
      const candExp = evalL2(cand, ctx1.combinedTest);
      const candMut = evalL2(cand, m.testMutated);
      if (candExp[tIdx] === candMut[tIdx]) return false;
      if (!checkInvariants(cand, caughtIds, requireAllMatch2)) return false;
      curSuite = cand;
      caughtIds.add(m.id);
      fixed = true;
      return true;
    };

    for (const requireAllMatch2 of origTest2AllMatch ? [true, false] : [false]) {
      // Pass 1: replace one element in tests 2..5 (indices 1..4)
      for (const tIdx of [1, 2, 3, 4]) {
        const nums = curSuite[tIdx];
        for (let pos = 0; pos < nums.length; pos++) {
          if (nums[pos] === T) continue;
          const cand = [...nums];
          cand[pos] = T;
          if (tryCand(tIdx, cand, requireAllMatch2)) break;
        }
        if (fixed) break;
      }
      if (fixed) break;

      // Pass 2: append T at the end (only when length is not fixedK)
      if (fixedK === null) {
        for (const tIdx of [1, 2, 3, 4]) {
          const nums = curSuite[tIdx];
          if (nums.length + 1 > ctx1.NMAX) continue;
          if (tryCand(tIdx, [...nums, T], requireAllMatch2)) break;
        }
        if (fixed) break;
      }
    }
  }

  return curSuite;
}

function generateL2(rng: ReturnType<typeof makeRng>): Task16Data {
  const LIMIT_CANDIDATES = [1000, 3000, 5000, 10000, 30000];
  const L2_OR_PROB = 0.46;

  const calcWithCond = (nums: number[], testFn: (x: number) => boolean, ctx: CondContext): number => {
    const matched = nums.filter(testFn);
    if (ctx.agg === 'sum') return matched.reduce((a, b) => a + b, 0);
    if (ctx.agg === 'count') return matched.length;
    if (ctx.agg === 'max') {
      if (matched.length === 0) return ctx.isIntegerMode ? -ctx.LIMIT - 1 : 0;
      return Math.max(...matched);
    }
    if (ctx.agg === 'min') {
      if (matched.length === 0) {
        if (ctx.kind === 'radix') {
          const maxVal = Math.pow(ctx.radixP, ctx.radixM) - 1;
          return maxVal + 1;
        }
        return ctx.LIMIT + 1;
      }
      return Math.min(...matched);
    }
    return 0;
  };

  const checkSignificance = (suite: number[][], ctx: CondContext): boolean => {
    let testCond1: (x: number) => boolean;
    let testCond2: (x: number) => boolean;

    if (ctx.kind === 'radix') {
      const minVal = Math.pow(ctx.radixP, ctx.radixM - 1);
      const maxVal = Math.pow(ctx.radixP, ctx.radixM) - 1;
      testCond1 = (x: number) => x >= minVal && x <= maxVal;
      testCond2 = (x: number) => x % ctx.radixP === ctx.radixD;
    } else {
      if (!ctx.cond1 || !ctx.cond2) return true;
      testCond1 = ctx.cond1.test;
      testCond2 = ctx.cond2.test;
    }

    const allCond1Same = suite.every(
      (tc) => calcWithCond(tc, testCond1, ctx) === calcWithCond(tc, ctx.combinedTest, ctx)
    );
    const allCond2Same = suite.every(
      (tc) => calcWithCond(tc, testCond2, ctx) === calcWithCond(tc, ctx.combinedTest, ctx)
    );

    if (allCond1Same || allCond2Same) {
      return false;
    }

    if (ctx.connective === 'or') {
      const andTest = (x: number) => testCond1(x) && testCond2(x);
      const allAndSame = suite.every(
        (tc) => calcWithCond(tc, andTest, ctx) === calcWithCond(tc, ctx.combinedTest, ctx)
      );
      if (allAndSame) return false;

      const flat = suite.flat();
      if (!flat.some((x) => testCond1(x) && !testCond2(x))) return false;
      if (!flat.some((x) => !testCond1(x) && testCond2(x))) return false;
      if (!flat.some((x) => !testCond1(x) && !testCond2(x))) return false;
      if (ctx.poolBoth.length > 0 && !flat.some((x) => testCond1(x) && testCond2(x))) return false;
    }

    return true;
  };

  const buildFallbackConditions = (
    kind: 'for' | 'while' | 'radix',
    agg: 'sum' | 'count' | 'max' | 'min',
    isIntegerMode: boolean,
    LIMIT: number,
    NMAX: number,
    radixP: number,
    radixM: number,
    radixD: number,
    radixDStr: string
  ): CondContext => {
    const cond1: Condition = {
      family: 'parity',
      textPlural: 'чётны',
      textSingular: 'чётно',
      test: (x: number) => x % 2 === 0,
      py: 'x % 2 == 0',
      pas: 'x mod 2 = 0',
      cpp: 'x % 2 == 0'
    };

    let sub: 'gte' | 'lte' = 'lte';
    if (agg === 'min') {
      sub = 'gte';
    } else if (agg === 'max') {
      sub = 'lte';
    } else {
      sub = isIntegerMode ? 'gte' : 'lte';
    }

    let limitThresh = 0;
    if (sub === 'gte') {
      limitThresh = isIntegerMode ? -Math.round(LIMIT * 0.2) : Math.round(LIMIT * 0.2);
    } else {
      limitThresh = Math.round(LIMIT * 0.4);
    }

    let matching: number[] = [];
    let nonMatching: number[] = [];

    for (let fbAttempt = 0; fbAttempt < 5; fbAttempt++) {
      let roundedThresh = limitThresh;
      if (LIMIT <= 1000) roundedThresh = Math.round(roundedThresh / 10) * 10;
      else if (LIMIT <= 5000) roundedThresh = Math.round(roundedThresh / 100) * 100;
      else roundedThresh = Math.round(roundedThresh / 1000) * 1000;

      const testFn = (x: number) => (sub === 'gte' ? x >= roundedThresh : x <= roundedThresh);

      let c1Count = 0;
      let c2Count = 0;
      let bothCount = 0;
      const mList: number[] = [];
      const nmList: number[] = [];
      const startX = isIntegerMode ? -LIMIT : 1;
      for (let x = startX; x <= LIMIT; x++) {
        if (x === 0) continue;
        const t1 = cond1.test(x);
        const t2 = testFn(x);
        if (t1) c1Count++;
        if (t2) c2Count++;
        if (t1 && t2) {
          bothCount++;
          mList.push(x);
        } else {
          nmList.push(x);
        }
      }

      if (bothCount !== c1Count && bothCount !== c2Count && mList.length >= 20) {
        limitThresh = roundedThresh;
        matching = mList;
        nonMatching = nmList;
        break;
      }

      const shift = Math.round(LIMIT * 0.1);
      if (sub === 'gte') {
        limitThresh += isIntegerMode ? shift : -shift;
      } else {
        limitThresh += shift;
      }
    }

    if (matching.length < 20) {
      sub = 'lte';
      const roundedThresh = Math.round(LIMIT * 0.5);
      limitThresh = roundedThresh;
      matching = [];
      nonMatching = [];
      const startX = isIntegerMode ? -LIMIT : 1;
      for (let x = startX; x <= LIMIT; x++) {
        if (x === 0) continue;
        const t1 = cond1.test(x);
        const t2 = x <= limitThresh;
        if (t1 && t2) {
          matching.push(x);
        } else {
          nonMatching.push(x);
        }
      }
    }

    const f = formatNum(limitThresh);
    const codeStr = sub === 'gte' ? `>= ${limitThresh}` : `<= ${limitThresh}`;
    const cond2: Condition = {
      family: 'compare',
      textPlural: sub === 'gte' ? `не меньше ${f}` : `не превышают ${f}`,
      textSingular: sub === 'gte' ? `не меньше ${f}` : `не превышает ${f}`,
      test: (x: number) => (sub === 'gte' ? x >= limitThresh : x <= limitThresh),
      py: `x ${codeStr}`,
      pas: `x ${codeStr}`,
      cpp: `x ${codeStr}`,
      compareSub: sub,
      compareX: limitThresh,
    };

    const combinedTest = (x: number) => cond1.test(x) && cond2.test(x);
    const poolA: number[] = [];
    const poolB: number[] = [];
    const startX = isIntegerMode ? -LIMIT : 1;
    for (let x = startX; x <= LIMIT; x++) {
      if (x === 0) continue;
      const t1 = cond1.test(x);
      const t2 = cond2.test(x);
      if (t1 && !t2) poolA.push(x);
      if (!t1 && t2) poolB.push(x);
    }

    return {
      kind, agg, connective: 'and', isIntegerMode, LIMIT, NMAX, radixP, radixM, radixD, radixDStr,
      cond1, cond2, matching, nonMatching, combinedTest, poolA, poolB, poolBoth: matching,
      conditionAttempts: 0, fallbackUsed: true
    };
  };

  const poolsViable = (ctx: CondContext): boolean => {
    if (ctx.matching.length === 0) return false;
    const { agg, connective, matching, nonMatching, poolA, poolB } = ctx;
    if (connective === 'or') {
      if (poolA.length === 0 || poolB.length === 0 || nonMatching.length === 0) return false;
      if (agg === 'sum' || agg === 'count') {
        const hasPoolA = poolA.some((x) => Math.abs(x) > 10);
        const hasPoolB = poolB.some((x) => Math.abs(x) > 10);
        return hasPoolA && hasPoolB;
      }
      return true;
    }
    if (agg === 'max') {
      let mMin = Infinity;
      for (let i = 0; i < matching.length; i++) {
        if (matching[i] < mMin) mMin = matching[i];
      }
      const hasPoolA = poolA.some((x) => x > mMin);
      const hasPoolB = poolB.some((x) => x > mMin);
      return hasPoolA && hasPoolB;
    } else if (agg === 'min') {
      let mMax = -Infinity;
      for (let i = 0; i < matching.length; i++) {
        if (matching[i] > mMax) mMax = matching[i];
      }
      const hasPoolA = poolA.some((x) => x < mMax);
      const hasPoolB = poolB.some((x) => x < mMax);
      return hasPoolA && hasPoolB;
    } else {
      const hasPoolA = poolA.some((x) => Math.abs(x) > 10);
      const hasPoolB = poolB.some((x) => Math.abs(x) > 10);
      return hasPoolA && hasPoolB;
    }
  };

  const buildConditions = (): CondContext | null => {
    const kind = rng.pick(['for', 'while', 'radix'] as const);
    const agg = rng.pick(['sum', 'count', 'max', 'min'] as const);

    const NMAX = rng.pick([100, 300, 500, 1000]);

    const isIntegerMode = (kind === 'for' || kind === 'while') && rng.pick([true, false, false]);

    let LIMIT = 10000;
    let radixP = 8;
    let radixM = 2;
    let radixD = 0;
    let radixDStr = '0';

    if (kind === 'for' || kind === 'while') {
      LIMIT = rng.pick(LIMIT_CANDIDATES);
    } else {
      radixP = rng.pick([8, 16]);
      radixM = rng.pick([2, 3]);
      radixD = rng.int(0, radixP - 1);
      radixDStr = radixD.toString(radixP).toUpperCase();

      let validLimits = LIMIT_CANDIDATES.filter((lim) => lim >= 2 * Math.pow(radixP, radixM));
      while (validLimits.length === 0 && radixM > 1) {
        radixM--;
        validLimits = LIMIT_CANDIDATES.filter((lim) => lim >= 2 * Math.pow(radixP, radixM));
      }
      LIMIT = rng.pick(validLimits);
    }

    if (kind === 'radix') {
      const minVal = Math.pow(radixP, radixM - 1);
      const maxVal = Math.pow(radixP, radixM) - 1;
      const combinedTest = (x: number) => x % radixP === radixD && x >= minVal && x <= maxVal;

      const matching: number[] = [];
      const nonMatching: number[] = [];
      const poolA: number[] = [];
      const poolB: number[] = [];

      for (let x = 1; x <= LIMIT; x++) {
        if (combinedTest(x)) matching.push(x);
        else nonMatching.push(x);

        if (x >= minVal && x <= maxVal && x % radixP !== radixD) poolA.push(x);
        if ((x < minVal || x > maxVal) && x % radixP === radixD) poolB.push(x);
      }

      const ctx: CondContext = {
        kind, agg, connective: 'and', isIntegerMode, LIMIT, NMAX, radixP, radixM, radixD, radixDStr,
        cond1: null, cond2: null, matching, nonMatching, combinedTest, poolA, poolB, poolBoth: matching,
        conditionAttempts: 1, fallbackUsed: false
      };
      if (!poolsViable(ctx)) return null;
      return ctx;
    }

    let cond1: Condition | null = null;
    let cond2: Condition | null = null;
    let matching: number[] = [];
    let nonMatching: number[] = [];
    let condAttempts = 0;

    const L2_NEGATION_PROB = 0.17;
    const roundThreshold = (raw: number): number => {
      if (LIMIT <= 1000) return Math.round(raw / 10) * 10;
      if (LIMIT <= 5000) return Math.round(raw / 100) * 100;
      return Math.round(raw / 1000) * 1000;
    };

    const pickCompareCond = (allowedSubs?: ('gt' | 'lt' | 'gte' | 'lte')[]): Condition => {
      const defaultSubs: ('gt' | 'lt' | 'gte' | 'lte')[] =
        agg === 'min' ? ['gte', 'gt'] : agg === 'max' ? ['lte', 'lt'] : ['gt', 'lt', 'gte', 'lte'];
      const sub = rng.pick(allowedSubs ?? defaultSubs);
      const halfLimit = Math.floor(LIMIT * 0.5);
      if (isIntegerMode) {
        const minAbsNeg = LIMIT <= 1000 ? 90 : 100;
        if (sub === 'gt' || sub === 'gte') {
          const raw = rng.int(-halfLimit, -minAbsNeg);
          let X = roundThreshold(raw);
          X = Math.max(-halfLimit, Math.min(-minAbsNeg, X));
          return makeCompareCondition(sub, X);
        } else {
          const raw = rng.int(minAbsNeg, halfLimit);
          let X = roundThreshold(raw);
          X = Math.max(minAbsNeg, Math.min(halfLimit, X));
          return makeCompareCondition(sub, X);
        }
      } else {
        const minX = Math.max(10, Math.floor(LIMIT * 0.1));
        const raw = rng.int(minX, halfLimit);
        let X = roundThreshold(raw);
        X = Math.max(minX, Math.min(halfLimit, X));
        return makeCompareCondition(sub, X);
      }
    };

    const pickWeightedL2Family = (fams: CondFamily[]): CondFamily => {
      if (fams.length === 1) return fams[0];
      let totalWeight = 0;
      for (const f of fams) {
        totalWeight += f === 'compare' ? 0.5 : 1;
      }
      let r = rng.next() * totalWeight;
      for (const f of fams) {
        const w = f === 'compare' ? 0.5 : 1;
        if (r < w) return f;
        r -= w;
      }
      return fams[fams.length - 1];
    };

    const buildL2Pair = (): [Condition, Condition] => {
      const families: CondFamily[] = isIntegerMode
        ? ['parity', 'divisibility', 'compare']
        : ['parity', 'divisibility', 'compare', 'ends_digit', 'digit_count'];

      const fam1 = pickWeightedL2Family(families);
      let c1: Condition;

      if (fam1 === 'parity') {
        c1 = makeConditionForFamily('parity', rng, LIMIT, isIntegerMode, agg);
      } else if (fam1 === 'divisibility') {
        const k = rng.int(3, 9);
        const neg1 = rng.next() < L2_NEGATION_PROB;
        c1 = makeDivisibilityCondition(k, neg1);
      } else if (fam1 === 'compare') {
        c1 = pickCompareCond();
      } else if (fam1 === 'ends_digit') {
        const d = rng.int(0, 9);
        const neg1 = rng.next() < L2_NEGATION_PROB;
        c1 = makeEndsDigitCondition(d, neg1);
      } else {
        c1 = makeDigitCountCondition(rng.pick(['two_digit', 'three_digit'] as const));
      }

      const compatibleFam2 = families.filter((f2) => {
        if (f2 === fam1) return false;
        if (f2 === 'parity') {
          if (c1.family === 'divisibility' && !c1.negated && (c1.divK! % 2 === 0)) return false;
          if (c1.family === 'ends_digit' && !c1.negated) return false;
          return true;
        }
        if (f2 === 'divisibility') {
          return true;
        }
        if (f2 === 'ends_digit') {
          if (c1.family === 'divisibility' && c1.negated && c1.divK === 5) return false;
          return true;
        }
        if (f2 === 'digit_count') {
          if (c1.family === 'compare') {
            if (agg === 'max' || agg === 'min') return false;
            const xVal = c1.compareX ?? 0;
            return xVal >= 200 && xVal <= 800;
          }
          return true;
        }
        if (f2 === 'compare') {
          if (c1.family === 'digit_count' && (agg === 'max' || agg === 'min')) return false;
          return true;
        }
        return true;
      });

      const fam2 = pickWeightedL2Family(compatibleFam2);
      let c2: Condition;

      if (fam2 === 'parity') {
        if (c1.family === 'divisibility' && c1.negated && (c1.divK! % 2 === 0)) {
          // нечётно гарантирует x % (чётное k) != 0, поэтому чётно
          c2 = {
            family: 'parity',
            textPlural: 'чётны',
            textSingular: 'чётно',
            textGenitivePlural: 'чётных чисел',
            textNeuter: 'чётное',
            test: (x) => x % 2 === 0,
            py: 'x % 2 == 0',
            pas: 'x mod 2 = 0',
            cpp: 'x % 2 == 0'
          };
        } else {
          c2 = makeConditionForFamily('parity', rng, LIMIT, isIntegerMode, agg);
        }
      } else if (fam2 === 'divisibility') {
        const allKs = [3, 4, 5, 6, 7, 8, 9];
        const canNeg2 = !c1.negated;
        let neg2 = canNeg2 && rng.next() < L2_NEGATION_PROB;

        const getValidKs = (isNeg: boolean): number[] => {
          if (c1.family === 'parity') {
            const c1Even = c1.py === 'x % 2 == 0';
            if (!isNeg || !c1Even) return [3, 5, 7, 9];
            return allKs;
          }
          if (c1.family === 'ends_digit') {
            const d = c1.endDigit!;
            return allKs.filter((k) => {
              if (d % gcdInt(k, 10) !== 0) return false;
              if (k === 5) {
                // кратно 5 и оканчивается на 0/5 избыточно; не кратно 5 и оканчивается на 0/5 пусто
                // работает только (не оканчивается на 0/5) и (кратно 5)
                return Boolean(c1.negated) && !isNeg;
              }
              if (!c1.negated && !isNeg) {
                return Math.floor(LIMIT / lcmInt(k, 10)) >= 30;
              }
              return true;
            });
          }
          if (c1.family === 'digit_count' && c1.digitSub === 'two_digit' && !isNeg) {
            return [3];
          }
          return allKs;
        };

        let validKs = getValidKs(neg2);
        if (validKs.length === 0) {
          neg2 = canNeg2 ? !neg2 : false;
          validKs = getValidKs(neg2);
        }
        const k2 = rng.pick(validKs);
        c2 = makeDivisibilityCondition(k2, neg2);
      } else if (fam2 === 'ends_digit') {
        let neg2 = !c1.negated && rng.next() < L2_NEGATION_PROB;
        if (c1.family === 'parity') {
          neg2 = true;
        } else if (c1.family === 'digit_count' && c1.digitSub === 'two_digit') {
          neg2 = true;
        } else if (c1.family === 'divisibility') {
          const k = c1.divK!;
          if (k === 5) neg2 = true;
          else if (!c1.negated && LIMIT < 3000 && k >= 7) neg2 = true;
        } else if (
          c1.family === 'compare' &&
          LIMIT === 1000 &&
          (c1.compareSub === 'lt' || c1.compareSub === 'lte') &&
          (c1.compareX ?? 0) < 310
        ) {
          neg2 = true;
        }

        let validDs: number[];
        if (c1.family === 'parity') {
          const c1Even = c1.py === 'x % 2 == 0';
          validDs = c1Even ? [0, 2, 4, 6, 8] : [1, 3, 5, 7, 9];
        } else if (c1.family === 'divisibility') {
          const k = c1.divK!;
          if (k === 5) {
            validDs = [0, 5];
          } else {
            const g = gcdInt(k, 10);
            validDs = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => d % g === 0);
          }
        } else {
          validDs = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
        }

        const d2 = rng.pick(validDs);
        c2 = makeEndsDigitCondition(d2, neg2);
      } else if (fam2 === 'digit_count') {
        let validSubs: ('two_digit' | 'three_digit')[] = ['two_digit', 'three_digit'];
        if (c1.family === 'divisibility' && !c1.negated && (c1.divK! >= 4)) {
          validSubs = ['three_digit'];
        } else if (c1.family === 'ends_digit' && !c1.negated) {
          validSubs = ['three_digit'];
        } else if (c1.family === 'compare') {
          validSubs = ['three_digit'];
        }
        c2 = makeDigitCountCondition(rng.pick(validSubs));
      } else {
        // fam2 === 'compare'
        if (c1.family === 'digit_count') {
          if (c1.digitSub === 'two_digit') {
            const sub = rng.pick(['gt', 'gte'] as const);
            const X = rng.pick([30, 40, 50, 60]);
            c2 = makeCompareCondition(sub, X);
          } else {
            const sub = rng.pick(['gt', 'lt', 'gte', 'lte'] as const);
            const X = rng.pick([200, 300, 400, 500, 600, 700, 800]);
            c2 = makeCompareCondition(sub, X);
          }
        } else if (c1.family === 'ends_digit' && !c1.negated && LIMIT === 1000) {
          const allowedSubs: ('gt' | 'lt' | 'gte' | 'lte')[] =
            agg === 'min' ? ['gte', 'gt'] : agg === 'max' ? ['lte', 'lt'] : ['gt', 'lt', 'gte', 'lte'];
          const sub = rng.pick(allowedSubs);
          if (sub === 'lt' || sub === 'lte') {
            const X = rng.pick([310, 320, 330, 340, 350, 360, 370, 380, 390, 400, 410, 420, 430, 440, 450, 460, 470, 480, 490, 500]);
            c2 = makeCompareCondition(sub, X);
          } else {
            c2 = pickCompareCond([sub]);
          }
        } else {
          c2 = pickCompareCond();
        }
      }

      return [c1, c2];
    };

    for (let attempt = 0; attempt < 20; attempt++) {
      condAttempts = attempt + 1;
      const [c1, c2] = buildL2Pair();

      let c1Count = 0;
      let c2Count = 0;
      let bothCount = 0;
      const mList: number[] = [];
      const nmList: number[] = [];

      const startX = isIntegerMode ? -LIMIT : 1;
      for (let x = startX; x <= LIMIT; x++) {
        if (x === 0) continue;
        const t1 = c1.test(x);
        const t2 = c2.test(x);
        if (t1) c1Count++;
        if (t2) c2Count++;
        if (t1 && t2) {
          bothCount++;
          mList.push(x);
        } else {
          nmList.push(x);
        }
      }

      if (bothCount === c1Count || bothCount === c2Count) continue;

      const negMCount = mList.filter((x) => x < 0).length;
      const posMCount = mList.filter((x) => x > 0).length;

      if (isIntegerMode) {
        if (negMCount >= 10 && posMCount >= 10) {
          cond1 = c1;
          cond2 = c2;
          matching = mList;
          nonMatching = nmList;
          break;
        }
      } else {
        if (mList.length >= 30) {
          cond1 = c1;
          cond2 = c2;
          matching = mList;
          nonMatching = nmList;
          break;
        }
      }
    }

    if (matching.length < 20) {
      const fbCtx = buildFallbackConditions(kind, agg, isIntegerMode, LIMIT, NMAX, radixP, radixM, radixD, radixDStr);
      fbCtx.conditionAttempts = condAttempts;
      fbCtx.fallbackUsed = true;
      if (!poolsViable(fbCtx)) return null;
      return fbCtx;
    }

    const combinedTest = (x: number) => cond1!.test(x) && cond2!.test(x);
    const poolA: number[] = [];
    const poolB: number[] = [];
    const startX = isIntegerMode ? -LIMIT : 1;
    for (let x = startX; x <= LIMIT; x++) {
      if (x === 0) continue;
      const t1 = cond1!.test(x);
      const t2 = cond2!.test(x);
      if (t1 && !t2) poolA.push(x);
      if (!t1 && t2) poolB.push(x);
    }

    const ctx: CondContext = {
      kind, agg, connective: 'and', isIntegerMode, LIMIT, NMAX, radixP, radixM, radixD, radixDStr,
      cond1, cond2, matching, nonMatching, combinedTest, poolA, poolB, poolBoth: matching,
      conditionAttempts: condAttempts, fallbackUsed: false
    };
    if (!poolsViable(ctx)) return null;
    return ctx;
  };

  const buildOrTestSuite = (ctx: CondContext): number[][] | null => {
    const { agg, matching, nonMatching, combinedTest, poolA, poolB, poolBoth } = ctx;
    const pickA = () => safePick(poolA, rng);
    const pickB = () => safePick(poolB, rng);
    const pickNM = () => safePick(nonMatching, rng);
    const pickM = () => safePick(matching, rng);
    const pickBoth = () => safePick(poolBoth, rng);

    const a1 = pickA();
    const b1 = pickB();
    const nm1 = pickNM();
    if (a1 === null || b1 === null || nm1 === null) return null;

    // test 1: sample test with A, B, NM (and Both if available)
    const n1 = rng.int(4, 5);
    const test1: number[] = [a1, nm1, b1];
    if (poolBoth.length > 0) {
      const bt = pickBoth();
      if (bt !== null) test1.push(bt);
    }
    while (test1.length < n1) {
      const v = rng.pick([true, false]) ? pickM() : pickNM();
      if (v === null) return null;
      test1.push(v);
    }

    // test 2: all matching (mixing poolA, poolB, poolBoth)
    const n2 = rng.int(6, 8);
    const a2 = pickA();
    const b2 = pickB();
    if (a2 === null || b2 === null) return null;
    const test2: number[] = [a2, b2];
    if (poolBoth.length > 0) {
      const bt2 = pickBoth();
      if (bt2 !== null) test2.push(bt2);
    }
    while (test2.length < n2) {
      const v = pickM();
      if (v === null) return null;
      test2.push(v);
    }

    // test 3: anti-c2-only and anti-AND test (uses poolA without poolB)
    const n3 = rng.int(6, 8);
    const candPoolA = (agg === 'sum' || agg === 'count')
      ? poolA.filter((x) => Math.abs(x) > 10)
      : poolA;
    const keyA = safePick(candPoolA, rng);
    if (keyA === null) return null;
    const test3: number[] = [keyA];
    if (agg === 'max') {
      const higherNM = nonMatching.filter((x) => x > keyA);
      const nmTrap = higherNM.length > 0 ? safePick(higherNM, rng) : pickNM();
      if (nmTrap === null) return null;
      test3.push(nmTrap);
      const safeBoth = poolBoth.filter((x) => x < keyA);
      while (test3.length < n3) {
        const v = (safeBoth.length > 0 && rng.pick([true, false])) ? safePick(safeBoth, rng) : pickNM();
        if (v === null) return null;
        test3.push(v);
      }
    } else if (agg === 'min') {
      const lowerNM = nonMatching.filter((x) => x < keyA);
      const nmTrap = lowerNM.length > 0 ? safePick(lowerNM, rng) : pickNM();
      if (nmTrap === null) return null;
      test3.push(nmTrap);
      const safeBoth = poolBoth.filter((x) => x > keyA);
      while (test3.length < n3) {
        const v = (safeBoth.length > 0 && rng.pick([true, false])) ? safePick(safeBoth, rng) : pickNM();
        if (v === null) return null;
        test3.push(v);
      }
    } else {
      while (test3.length < n3) {
        const v = (poolBoth.length > 0 && rng.pick([true, false, false]))
          ? pickBoth()
          : (rng.pick([true, false]) ? safePick(candPoolA, rng) : pickNM());
        if (v === null) return null;
        test3.push(v);
      }
    }

    // test 4: short test
    const n4 = rng.int(1, 2);
    const m4 = poolBoth.length > 0 ? pickBoth() : pickM();
    if (m4 === null) return null;
    const test4: number[] = [m4];
    if (n4 > 1) {
      const nm4 = pickNM();
      if (nm4 === null) return null;
      test4.push(nm4);
    }

    // test 5: anti-c1-only and anti-AND test (uses poolB without poolA)
    const n5 = rng.int(6, 8);
    const candPoolB = (agg === 'sum' || agg === 'count')
      ? poolB.filter((x) => Math.abs(x) > 10)
      : poolB;
    const keyB = safePick(candPoolB, rng);
    if (keyB === null) return null;
    const test5: number[] = [keyB];
    if (agg === 'max') {
      const higherNM = nonMatching.filter((x) => x > keyB);
      const nmTrap = higherNM.length > 0 ? safePick(higherNM, rng) : pickNM();
      if (nmTrap === null) return null;
      test5.push(nmTrap);
      const safeBoth = poolBoth.filter((x) => x < keyB);
      while (test5.length < n5) {
        const v = (safeBoth.length > 0 && rng.pick([true, false])) ? safePick(safeBoth, rng) : pickNM();
        if (v === null) return null;
        test5.push(v);
      }
    } else if (agg === 'min') {
      const lowerNM = nonMatching.filter((x) => x < keyB);
      const nmTrap = lowerNM.length > 0 ? safePick(lowerNM, rng) : pickNM();
      if (nmTrap === null) return null;
      test5.push(nmTrap);
      const safeBoth = poolBoth.filter((x) => x > keyB);
      while (test5.length < n5) {
        const v = (safeBoth.length > 0 && rng.pick([true, false])) ? safePick(safeBoth, rng) : pickNM();
        if (v === null) return null;
        test5.push(v);
      }
    } else {
      while (test5.length < n5) {
        const v = (poolBoth.length > 0 && rng.pick([true, false, false]))
          ? pickBoth()
          : (rng.pick([true, false]) ? safePick(candPoolB, rng) : pickNM());
        if (v === null) return null;
        test5.push(v);
      }
    }

    const suite = [
      rng.shuffle(test1),
      rng.shuffle(test2),
      rng.shuffle(test3),
      test4,
      rng.shuffle(test5),
    ];

    if (agg === 'max' || agg === 'min') {
      for (const tc of suite) {
        if (tc.filter(combinedTest).length === 0) return null;
      }

      const c1Test = ctx.cond1!.test;
      const c2Test = ctx.cond2!.test;
      const isMax = agg === 'max';

      const mutatesWithoutParens = (nums: number[]): boolean => {
        const trueVal = calcWithCond(nums, combinedTest, ctx);
        let res = isMax ? 0 : ctx.LIMIT + 1;
        for (const x of nums) {
          if (c1Test(x) || (c2Test(x) && (isMax ? x > res : x < res))) {
            res = x;
          }
        }
        return res !== trueVal;
      };

      if (!suite.slice(1).some(mutatesWithoutParens)) {
        const t2 = [...suite[1]];
        const trueExt = isMax ? Math.max(...t2) : Math.min(...t2);

        // Case A: an element in t2 already satisfies c1 and is strictly worse than trueExt -> move it to the end
        const existingIdx = t2.findIndex(
          (x) => c1Test(x) && (isMax ? x < trueExt : x > trueExt)
        );
        if (existingIdx !== -1) {
          const [worseEl] = t2.splice(existingIdx, 1);
          t2.push(worseEl);
          suite[1] = t2;
        } else {
          // Find a replaceable index in t2 that preserves trueExt and pool representation
          const poolACount = t2.filter((x) => c1Test(x) && !c2Test(x)).length;
          const poolBCount = t2.filter((x) => !c1Test(x) && c2Test(x)).length;
          const poolBothCount = t2.filter((x) => c1Test(x) && c2Test(x)).length;
          const trueExtCount = t2.filter((x) => x === trueExt).length;

          const isProtected = (x: number): boolean => {
            if (x === trueExt && trueExtCount <= 1) return true;
            if (c1Test(x) && !c2Test(x) && poolACount <= 1) return true;
            if (!c1Test(x) && c2Test(x) && poolBCount <= 1) return true;
            if (poolBoth.length > 0 && c1Test(x) && c2Test(x) && poolBothCount <= 1) return true;
            return false;
          };

          const worseC1Candidates = matching.filter(
            (x) => c1Test(x) && (isMax ? x < trueExt : x > trueExt)
          );
          const repIdx = t2.findIndex((x) => !isProtected(x));

          if (worseC1Candidates.length > 0 && repIdx !== -1) {
            const worseEl = safePick(worseC1Candidates, rng);
            if (worseEl === null) return null;
            t2.splice(repIdx, 1);
            t2.push(worseEl);
            suite[1] = t2;
          } else {
            // Rare edge: trueExt itself is the worst element of c1; insert a better same-pool c1 element before it and move trueExt to end
            const trueExtInPoolA = c1Test(trueExt) && !c2Test(trueExt);
            const betterSamePool = (trueExtInPoolA ? poolA : poolBoth).filter((x) =>
              isMax ? x > trueExt : x < trueExt
            );
            const betterFallback = matching.filter(
              (x) => c1Test(x) && (isMax ? x > trueExt : x < trueExt)
            );
            const betterEl = safePick(
              betterSamePool.length > 0 ? betterSamePool : betterFallback,
              rng
            );
            const extIdx = t2.indexOf(trueExt);
            if (betterEl === null || extIdx === -1) return null;
            t2[extIdx] = betterEl;
            const repIdx2 = t2.findIndex((x, i) => i !== extIdx && !isProtected(x));
            if (repIdx2 !== -1) {
              t2.splice(repIdx2, 1);
            }
            t2.push(trueExt);
            suite[1] = t2;
          }
        }

        if (!mutatesWithoutParens(suite[1])) {
          return null;
        }
      }
    }
    return suite;
  };

  const buildTestSuite = (ctx: CondContext): number[][] | null => {
    if (ctx.connective === 'or') {
      return buildOrTestSuite(ctx);
    }
    const { kind, agg, isIntegerMode, LIMIT, matching, nonMatching, combinedTest, poolA, poolB } = ctx;

    const matchingNeg = matching.filter((x) => x < 0);
    const nonMatchingNeg = nonMatching.filter((x) => x < 0);

    const pickM = () => safePick(matching, rng);
    const pickNM = () => safePick(nonMatching, rng);

    // test 1: sample test
    const n1 = rng.int(3, 5);
    const m1 = pickM();
    const nm1 = pickNM();
    if (m1 === null || nm1 === null) return null;
    const test1: number[] = [m1, nm1];
    while (test1.length < n1) {
      const v = rng.pick([true, false]) ? pickM() : pickNM();
      if (v === null) return null;
      test1.push(v);
    }

    if (agg === 'count') {
      let it1 = 0;
      while (calcWithCond(test1, combinedTest, ctx) === test1.length || calcWithCond(test1, combinedTest, ctx) === 0) {
        if (++it1 > 50) return null;
        const freshM = pickM();
        const freshNM = pickNM();
        if (freshM === null || freshNM === null) return null;
        test1[0] = freshM;
        test1[1] = freshNM;
        for (let i = 2; i < test1.length; i++) {
          const v = rng.pick([true, false]) ? pickM() : pickNM();
          if (v === null) return null;
          test1[i] = v;
        }
      }
    } else {
      let it1 = 0;
      while (test1.filter(combinedTest).length === 0 || test1.filter(combinedTest).length === test1.length) {
        if (++it1 > 50) return null;
        const freshM = pickM();
        const freshNM = pickNM();
        if (freshM === null || freshNM === null) return null;
        test1[0] = freshM;
        test1[1] = freshNM;
      }
    }

    // test 2: long matching test
    const n2 = rng.int(6, 8);
    const test2: number[] = [];
    for (let i = 0; i < n2; i++) {
      const v = (isIntegerMode && matchingNeg.length > 0) ? safePick(matchingNeg, rng) : pickM();
      if (v === null) return null;
      test2.push(v);
    }

    // test 3: long mixed test with contender A (from poolA)
    const n3 = rng.int(6, 8);
    const test3: number[] = [];
    for (let i = 0; i < n3; i++) {
      const v = i % 2 === 0 ? pickM() : pickNM();
      if (v === null) return null;
      test3.push(v);
    }

    const ans3 = calcWithCond(test3, combinedTest, ctx);
    let candPoolA: number[] = [];
    if (agg === 'max') candPoolA = poolA.filter((x) => x > ans3);
    else if (agg === 'min') candPoolA = poolA.filter((x) => x < ans3);
    else candPoolA = poolA.filter((x) => Math.abs(x) > 10);

    const contenderA = safePick(candPoolA, rng);
    if (contenderA === null || contenderA === 0) return null;

    const targetIdx3 = rng.int(0, test3.length - 1);
    let contenderIdx3 = -1;
    for (let offset = 0; offset < test3.length; offset++) {
      const i = (targetIdx3 + offset) % test3.length;
      const isM = combinedTest(test3[i]);
      if (isM && test3.filter(combinedTest).length <= 1) continue;
      contenderIdx3 = i;
      break;
    }
    if (contenderIdx3 === -1) return null;
    test3[contenderIdx3] = contenderA;

    // test 4: short test
    const n4 = rng.int(1, 2);
    const m4 = pickM();
    if (m4 === null) return null;
    const test4: number[] = [m4];
    if (n4 > 1) {
      const nm4 = pickNM();
      if (nm4 === null) return null;
      test4.push(nm4);
    }

    // test 5: specialized test with contender B (from poolB)
    let test5: number[] = [];
    if (agg === 'count' || agg === 'sum') {
      const n5 = rng.int(4, 6);
      for (let i = 0; i < n5; i++) {
        const v = pickNM();
        if (v === null) return null;
        test5.push(v);
      }
    } else if (agg === 'max') {
      const n5 = rng.int(6, 8);
      let nmMax = -Infinity;
      for (let i = 0; i < nonMatching.length; i++) {
        if (nonMatching[i] > nmMax) nmMax = nonMatching[i];
      }
      const validCandidates = matching.filter((x) => x < nmMax);
      const targetMax = safePick(validCandidates, rng);
      if (targetMax === null) return null;

      const greaterNM = nonMatching.filter((nm) => nm > targetMax);
      const smallerM = matching.filter((m) => m < targetMax);
      if (greaterNM.length === 0 || smallerM.length === 0) return null;

      const nm1 = safePick(greaterNM, rng);
      const nm2 = safePick(greaterNM, rng);
      const m1 = safePick(smallerM, rng);
      const m2 = safePick(smallerM, rng);
      if (nm1 === null || nm2 === null || m1 === null || m2 === null) return null;

      test5 = [m1, nm1, targetMax, m2, nm2];
      while (test5.length < n5) {
        const v = (rng.pick([true, false]) && greaterNM.length > 0) ? safePick(greaterNM, rng) : pickNM();
        if (v === null) return null;
        test5.push(v);
      }
    } else { // min
      const n5 = rng.int(6, 8);
      let nmMin = Infinity;
      for (let i = 0; i < nonMatching.length; i++) {
        if (nonMatching[i] < nmMin) nmMin = nonMatching[i];
      }
      const validCandidates = matching.filter((x) => x > nmMin);
      const targetMin = safePick(validCandidates, rng);
      if (targetMin === null) return null;

      const smallerNM = nonMatching.filter((nm) => nm < targetMin);
      const greaterM = matching.filter((m) => m > targetMin);
      if (smallerNM.length === 0 || greaterM.length === 0) return null;

      const nm1 = safePick(smallerNM, rng);
      const nm2 = safePick(smallerNM, rng);
      const m1 = safePick(greaterM, rng);
      const m2 = safePick(greaterM, rng);
      if (nm1 === null || nm2 === null || m1 === null || m2 === null) return null;

      test5 = [m1, nm1, targetMin, m2, nm2];
      while (test5.length < n5) {
        const v = (rng.pick([true, false]) && smallerNM.length > 0) ? safePick(smallerNM, rng) : pickNM();
        if (v === null) return null;
        test5.push(v);
      }
    }

    const ans5 = calcWithCond(test5, combinedTest, ctx);
    let candPoolB: number[] = [];
    if (agg === 'max') candPoolB = poolB.filter((x) => x > ans5);
    else if (agg === 'min') candPoolB = poolB.filter((x) => x < ans5);
    else candPoolB = poolB.filter((x) => Math.abs(x) > 10);

    const contenderB = safePick(candPoolB, rng);
    if (contenderB === null || contenderB === 0) return null;

    const targetIdx5 = rng.int(0, test5.length - 1);
    let contenderIdx5 = -1;
    for (let offset = 0; offset < test5.length; offset++) {
      const i = (targetIdx5 + offset) % test5.length;
      if ((agg === 'max' || agg === 'min') && i === 2) continue;
      const isM = combinedTest(test5[i]);
      if (isM && test5.filter(combinedTest).length <= 1) continue;
      contenderIdx5 = i;
      break;
    }
    if (contenderIdx5 === -1) return null;
    test5[contenderIdx5] = contenderB;

    const suite = [test1, test2, test3, test4, test5];

    if (isIntegerMode) {
      for (let tcIdx = 0; tcIdx < suite.length; tcIdx++) {
        const tc = suite[tcIdx];
        const hasNeg = tc.some((x) => x < 0);
        if (!hasNeg) {
          const negVal = safePick(nonMatchingNeg.length > 0 ? nonMatchingNeg : matchingNeg, rng);
          if (negVal === null) return null;
          const matchingCount = tc.filter(combinedTest).length;

          let safeIdx = -1;
          for (let i = tc.length - 1; i >= 0; i--) {
            if (tcIdx === 2 && i === contenderIdx3) continue;
            if (tcIdx === 4 && i === contenderIdx5) continue;
            if (tcIdx === 4 && (agg === 'max' || agg === 'min') && i === 2) continue;
            const isMatching = combinedTest(tc[i]);
            if (isMatching && matchingCount <= 1 && !combinedTest(negVal)) continue;
            safeIdx = i;
            break;
          }

          if (safeIdx !== -1) {
            tc[safeIdx] = negVal;
          } else {
            tc.push(negVal);
          }
        }
      }
    }

    if (agg === 'max' || agg === 'min') {
      for (const tc of suite) {
        if (tc.filter(combinedTest).length === 0) {
          return null;
        }
      }
    }

    return suite;
  };

  let lastCtx: CondContext | null = null;
  let finalCtx: CondContext | null = null;
  let finalSuite: number[][] | null = null;
  let outerAttempts = 0;
  let totalCondAttempts = 0;
  let anyFallbackUsed = false;

  for (let genAttempt = 0; genAttempt < 8; genAttempt++) {
    outerAttempts = genAttempt + 1;
    const ctx = buildConditions();
    if (ctx) {
      lastCtx = ctx;
      totalCondAttempts += ctx.conditionAttempts ?? 0;
      if (ctx.fallbackUsed) anyFallbackUsed = true;
    } else {
      totalCondAttempts += 1;
    }
    if (!ctx) continue;
    for (let testAttempt = 0; testAttempt < 10; testAttempt++) {
      const suite = buildTestSuite(ctx);
      if (!suite) continue;
      if (!checkSignificance(suite, ctx)) continue;
      finalCtx = ctx;
      finalSuite = suite;
      break;
    }
    if (finalSuite) break;
  }

  if (!finalSuite || !finalCtx) {
    anyFallbackUsed = true;
    const fallbackKind = (lastCtx?.kind === 'radix' || !lastCtx) ? 'while' : lastCtx.kind;
    const fallbackAgg = lastCtx ? lastCtx.agg : 'max';
    const fallbackIsIntegerMode = lastCtx ? lastCtx.isIntegerMode : false;
    const fallbackNMAX = lastCtx ? lastCtx.NMAX : 1000;
    const fallbackLimit = (lastCtx?.kind === 'radix' || !lastCtx)
      ? rng.pick(LIMIT_CANDIDATES)
      : lastCtx.LIMIT;

    finalCtx = buildFallbackConditions(
      fallbackKind,
      fallbackAgg,
      fallbackIsIntegerMode,
      fallbackLimit,
      fallbackNMAX,
      8,
      2,
      0,
      '0'
    );
    for (let attempt = 0; attempt < 10; attempt++) {
      const suite = buildTestSuite(finalCtx);
      if (suite) {
        finalSuite = suite;
        break;
      }
    }

    if (!finalSuite) {
      finalCtx = buildFallbackConditions(
        fallbackKind,
        'count',
        fallbackIsIntegerMode,
        fallbackLimit,
        fallbackNMAX,
        8,
        2,
        0,
        '0'
      );
      for (let attempt = 0; attempt < 10; attempt++) {
        const suite = buildTestSuite(finalCtx);
        if (suite) {
          finalSuite = suite;
          break;
        }
      }
    }
  }

  const buildOrConditions = (
    kind: 'for' | 'while',
    agg: 'sum' | 'count' | 'max' | 'min',
    LIMIT: number,
    NMAX: number
  ): CondContext | null => {
    const roundThreshold = (raw: number): number => {
      if (LIMIT <= 1000) return Math.round(raw / 10) * 10;
      if (LIMIT <= 5000) return Math.round(raw / 100) * 100;
      return Math.round(raw / 1000) * 1000;
    };

    const pickCompareCond = (allowedSubs?: ('gt' | 'lt' | 'gte' | 'lte')[]): Condition => {
      const defaultSubs: ('gt' | 'lt' | 'gte' | 'lte')[] =
        agg === 'min' ? ['gte', 'gt'] : agg === 'max' ? ['lte', 'lt'] : ['gt', 'lt', 'gte', 'lte'];
      const sub = rng.pick(allowedSubs ?? defaultSubs);
      const halfLimit = Math.floor(LIMIT * 0.5);
      const minX = Math.max(10, Math.floor(LIMIT * 0.1));
      const raw = rng.int(minX, halfLimit);
      let X = roundThreshold(raw);
      X = Math.max(minX, Math.min(halfLimit, X));
      return makeCompareCondition(sub, X);
    };

    const pickWeightedL2Family = (fams: CondFamily[]): CondFamily => {
      if (fams.length === 1) return fams[0];
      let totalWeight = 0;
      for (const f of fams) {
        totalWeight += f === 'compare' ? 0.5 : 1;
      }
      let r = rng.next() * totalWeight;
      for (const f of fams) {
        const w = f === 'compare' ? 0.5 : 1;
        if (r < w) return f;
        r -= w;
      }
      return fams[fams.length - 1];
    };

    const buildL2OrPair = (): { c1: Condition; c2: Condition; orKind: 'diff_families' | 'div_div' | 'compare_range' } => {
      const orRoll = rng.next();
      if (orRoll < 0.12) {
        const k1 = rng.int(3, 9);
        const coprimeKs = [3, 4, 5, 6, 7, 8, 9].filter((k) => k !== k1 && gcdInt(k1, k) === 1);
        const k2 = rng.pick(coprimeKs);
        return {
          c1: makeDivisibilityCondition(k1, false),
          c2: makeDivisibilityCondition(k2, false),
          orKind: 'div_div'
        };
      }
      if (orRoll < 0.26) {
        const minGap = Math.max(100, Math.floor(LIMIT * 0.1));
        for (let t = 0; t < 30; t++) {
          const candA = pickCompareCond(['lt']);
          const candB = pickCompareCond(['gt']);
          if ((candB.compareX ?? 0) - (candA.compareX ?? 0) >= minGap) {
            return { c1: candA, c2: candB, orKind: 'compare_range' };
          }
        }
        const minX = roundThreshold(Math.max(10, Math.floor(LIMIT * 0.1)));
        const maxX = roundThreshold(Math.floor(LIMIT * 0.5));
        return {
          c1: makeCompareCondition('lt', Math.max(10, minX)),
          c2: makeCompareCondition('gt', Math.max(minX + minGap, maxX)),
          orKind: 'compare_range'
        };
      }

      const families: CondFamily[] = ['parity', 'divisibility', 'compare', 'ends_digit', 'digit_count'];
      const fam1 = pickWeightedL2Family(families);
      let c1: Condition;

      if (fam1 === 'parity') {
        c1 = makeConditionForFamily('parity', rng, LIMIT, false, agg);
      } else if (fam1 === 'divisibility') {
        c1 = makeDivisibilityCondition(rng.int(3, 9), false);
      } else if (fam1 === 'compare') {
        c1 = pickCompareCond();
      } else if (fam1 === 'ends_digit') {
        c1 = makeEndsDigitCondition(rng.int(0, 9), false);
      } else {
        c1 = makeDigitCountCondition(rng.pick(['two_digit', 'three_digit'] as const));
      }

      const compatibleFam2 = families.filter((f2) => {
        if (f2 === fam1) return false;
        if (f2 === 'parity') {
          if (c1.family === 'divisibility' && c1.divK! % 2 === 0) return false;
          if (c1.family === 'ends_digit') return false;
          return true;
        }
        if (f2 === 'ends_digit') {
          if (c1.family === 'parity') return false;
          if (c1.family === 'divisibility' && c1.divK === 5) return false;
          return true;
        }
        if (f2 === 'digit_count') {
          if (c1.family === 'compare') {
            const xVal = c1.compareX ?? 0;
            return xVal >= 200 && xVal <= 800;
          }
          return true;
        }
        if (f2 === 'compare') {
          if (c1.family === 'digit_count' && c1.digitSub === 'two_digit') return false;
          return true;
        }
        return true;
      });

      const fam2 = pickWeightedL2Family(compatibleFam2);
      let c2: Condition;

      if (fam2 === 'parity') {
        c2 = makeConditionForFamily('parity', rng, LIMIT, false, agg);
      } else if (fam2 === 'divisibility') {
        const allKs = [3, 4, 5, 6, 7, 8, 9];
        let validKs = allKs;
        if (c1.family === 'parity') {
          validKs = [3, 5, 7, 9];
        } else if (c1.family === 'ends_digit') {
          const d = c1.endDigit!;
          validKs = allKs.filter((k) => k !== 5 && d % gcdInt(k, 10) === 0);
        }
        c2 = makeDivisibilityCondition(rng.pick(validKs), false);
      } else if (fam2 === 'ends_digit') {
        let validDs = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
        if (c1.family === 'divisibility') {
          const g = gcdInt(c1.divK!, 10);
          validDs = validDs.filter((d) => d % g === 0);
        }
        c2 = makeEndsDigitCondition(rng.pick(validDs), false);
      } else if (fam2 === 'digit_count') {
        const validSubs: ('two_digit' | 'three_digit')[] =
          c1.family === 'compare' ? ['three_digit'] : ['two_digit', 'three_digit'];
        c2 = makeDigitCountCondition(rng.pick(validSubs));
      } else {
        if (c1.family === 'digit_count') {
          const sub = rng.pick(['gt', 'lt', 'gte', 'lte'] as const);
          const X = rng.pick([200, 300, 400, 500, 600, 700, 800]);
          c2 = makeCompareCondition(sub, X);
        } else {
          c2 = pickCompareCond();
        }
      }

      return { c1, c2, orKind: 'diff_families' };
    };

    let cond1: Condition | null = null;
    let cond2: Condition | null = null;
    let orPairKind: 'diff_families' | 'div_div' | 'compare_range' = 'diff_families';
    let matching: number[] = [];
    let nonMatching: number[] = [];
    let condAttempts = 0;

    for (let attempt = 0; attempt < 20; attempt++) {
      condAttempts = attempt + 1;
      const { c1, c2, orKind } = buildL2OrPair();

      let c1Count = 0;
      let c2Count = 0;
      let bothCount = 0;
      let eitherCount = 0;
      const mList: number[] = [];
      const nmList: number[] = [];

      for (let x = 1; x <= LIMIT; x++) {
        const t1 = c1.test(x);
        const t2 = c2.test(x);
        if (t1) c1Count++;
        if (t2) c2Count++;
        if (t1 && t2) bothCount++;
        if (t1 || t2) {
          eitherCount++;
          mList.push(x);
        } else {
          nmList.push(x);
        }
      }

      if (eitherCount === c1Count || eitherCount === c2Count) continue;
      if (orKind !== 'compare_range' && bothCount === 0) continue;

      if (mList.length >= 30 && nmList.length >= 10) {
        cond1 = c1;
        cond2 = c2;
        orPairKind = orKind;
        matching = mList;
        nonMatching = nmList;
        break;
      }
    }

    if (!cond1 || !cond2 || matching.length < 30) {
      cond1 = makeDivisibilityCondition(3, false);
      cond2 = makeDivisibilityCondition(5, false);
      orPairKind = 'div_div';
      matching = [];
      nonMatching = [];
      for (let x = 1; x <= LIMIT; x++) {
        if (cond1.test(x) || cond2.test(x)) matching.push(x);
        else nonMatching.push(x);
      }
    }

    const combinedTest = (x: number) => cond1!.test(x) || cond2!.test(x);
    const poolA: number[] = [];
    const poolB: number[] = [];
    const poolBoth: number[] = [];
    for (let x = 1; x <= LIMIT; x++) {
      const t1 = cond1!.test(x);
      const t2 = cond2!.test(x);
      if (t1 && !t2) poolA.push(x);
      else if (!t1 && t2) poolB.push(x);
      else if (t1 && t2) poolBoth.push(x);
    }

    const ctx: CondContext = {
      kind, agg, connective: 'or', orPairKind, isIntegerMode: false, LIMIT, NMAX,
      radixP: 8, radixM: 2, radixD: 0, radixDStr: '0',
      cond1, cond2, matching, nonMatching, combinedTest, poolA, poolB, poolBoth,
      conditionAttempts: condAttempts, fallbackUsed: false
    };
    if (!poolsViable(ctx)) return null;
    return ctx;
  };

  // Separate rng roll after the existing path completes so AND/radix/integer RNG paths are untouched
  if (finalCtx && finalSuite && !anyFallbackUsed && finalCtx.kind !== 'radix' && !finalCtx.isIntegerMode) {
    if (rng.next() < L2_OR_PROB) {
      for (let orOuter = 0; orOuter < 5; orOuter++) {
        const orCtx = buildOrConditions(finalCtx.kind, finalCtx.agg, finalCtx.LIMIT, finalCtx.NMAX);
        if (!orCtx) continue;
        totalCondAttempts += orCtx.conditionAttempts ?? 1;
        let foundOrSuite: number[][] | null = null;
        for (let testAttempt = 0; testAttempt < 10; testAttempt++) {
          const suite = buildOrTestSuite(orCtx);
          if (!suite) continue;
          if (!checkSignificance(suite, orCtx)) continue;
          foundOrSuite = suite;
          break;
        }
        if (foundOrSuite) {
          finalCtx = orCtx;
          finalSuite = foundOrSuite;
          break;
        }
      }
    }
  }

  type L2Agg = 'sum' | 'count' | 'max' | 'min';
  const L2_TWO_OUT_PROB = 0.10;
  const TWO_OUT_PAIRS: [L2Agg, L2Agg][] = [
    ['count', 'sum'],
    ['count', 'max'],
    ['count', 'min'],
    ['sum', 'max'],
    ['sum', 'min'],
    ['max', 'min'],
  ];
  let secondAgg: L2Agg | null = null;

  const buildTwoOutSuite = (ctx1: CondContext, ctx2: CondContext): number[][] | null => {
    const a1 = ctx1.agg;
    const a2 = ctx2.agg;
    const hasMax = a1 === 'max' || a2 === 'max';
    const hasMin = a1 === 'min' || a2 === 'min';
    const driverAgg: L2Agg = hasMax ? 'max' : hasMin ? 'min' : a1;
    const driverCtx: CondContext = { ...ctx1, agg: driverAgg };
    const suite = buildTestSuite(driverCtx);
    if (!suite) return null;

    if (hasMax && hasMin) {
      if (ctx1.connective === 'and') {
        // Augment test3 and test5 so min also differentiates c1 vs M and c2 vs M
        const minCtx: CondContext = a1 === 'min' ? ctx1 : ctx2;
        if (!checkSignificance(suite, minCtx)) {
          const t3 = suite[2];
          const ans3Min = calcWithCond(t3, ctx1.combinedTest, minCtx);
          const extraA = ctx1.poolA.filter((x) => x < ans3Min);
          if (extraA.length > 0) {
            const aMin = safePick(extraA, rng);
            if (aMin !== null) {
              const repIdx = t3.findIndex((x) => !ctx1.combinedTest(x) && !ctx1.cond1!.test(x));
              if (repIdx !== -1) t3[repIdx] = aMin;
              else t3.push(aMin);
            }
          }

          const t5 = suite[4];
          const ans5Max = calcWithCond(t5, ctx1.combinedTest, a1 === 'max' ? ctx1 : ctx2);
          const ans5Min = calcWithCond(t5, ctx1.combinedTest, minCtx);
          const extraB = ctx1.poolB.filter((x) => x < ans5Min);
          if (extraB.length > 0) {
            const bMin = safePick(extraB, rng);
            if (bMin !== null) {
              const nmGreaterCount = t5.filter((x) => !ctx1.combinedTest(x) && x > ans5Max).length;
              const repIdx = t5.findIndex((x) => {
                if (ctx1.combinedTest(x) || ctx1.cond2!.test(x)) return false;
                if (x > ans5Max && nmGreaterCount <= 1) return false;
                return true;
              });
              if (repIdx !== -1) t5[repIdx] = bMin;
              else t5.push(bMin);
            }
          }
        }
      } else {
        // OR mode: ensure test3 and test5 don't hide min/max difference behind poolBoth elements
        if (!checkSignificance(suite, ctx1) || !checkSignificance(suite, ctx2)) {
          const cleanTest = (tc: number[], keepPred: (x: number) => boolean) => {
            const keepEl = tc.find(keepPred);
            if (keepEl === undefined) return tc;
            return tc.map((x) => {
              if (ctx1.cond1!.test(x) && ctx1.cond2!.test(x)) {
                return safePick(ctx1.nonMatching, rng) ?? x;
              }
              return x;
            });
          };
          suite[2] = cleanTest(suite[2], (x) => ctx1.cond1!.test(x) && !ctx1.cond2!.test(x));
          suite[4] = cleanTest(suite[4], (x) => !ctx1.cond1!.test(x) && ctx1.cond2!.test(x));
        }
      }
    }

    if (hasMax || hasMin) {
      for (const tc of suite) {
        if (tc.filter(ctx1.combinedTest).length === 0) return null;
      }
    }
    if (!checkSignificance(suite, ctx1) || !checkSignificance(suite, ctx2)) return null;
    return suite;
  };

  // Separate rng roll after AND/OR path so all single-output RNG paths remain byte-identical
  if (finalCtx && finalSuite && !anyFallbackUsed && finalCtx.kind !== 'radix' && !finalCtx.isIntegerMode) {
    if (rng.next() < L2_TWO_OUT_PROB) {
      const startPairIdx = rng.int(0, TWO_OUT_PAIRS.length - 1);
      for (let pairOffset = 0; pairOffset < TWO_OUT_PAIRS.length; pairOffset++) {
        const [candAgg1, candAgg2] = TWO_OUT_PAIRS[(startPairIdx + pairOffset) % TWO_OUT_PAIRS.length];
        const ctx1: CondContext = { ...finalCtx, agg: candAgg1 };
        const ctx2: CondContext = { ...finalCtx, agg: candAgg2 };
        if (!poolsViable(ctx1) || !poolsViable(ctx2)) continue;

        let chosenSuite: number[][] | null = null;
        for (let testAttempt = 0; testAttempt < 20; testAttempt++) {
          const candSuite = buildTwoOutSuite(ctx1, ctx2);
          if (candSuite) {
            chosenSuite = candSuite;
            break;
          }
        }
        if (chosenSuite) {
          finalCtx = ctx1;
          finalSuite = chosenSuite;
          secondAgg = candAgg2;
          break;
        }
      }
    }
  }

  const L2_FIXED_K_PROB = 0.10;
  const FIXED_K_CANDIDATES = [5, 6, 7, 8, 10, 12];
  let fixedK: number | null = null;

  const buildFixedKSuite = (kVal: number, ctx1: CondContext, ctx2?: CondContext | null): number[][] | null => {
    const a1 = ctx1.agg;
    const a2 = ctx2?.agg ?? null;
    const hasMax = a1 === 'max' || a2 === 'max';
    const hasMin = a1 === 'min' || a2 === 'min';
    const { matching, nonMatching, combinedTest, poolA, poolB, poolBoth } = ctx1;

    const pickM = () => safePick(matching, rng);
    const pickNM = () => safePick(nonMatching, rng);
    const pickA = () => safePick(poolA, rng);
    const pickB = () => safePick(poolB, rng);
    const pickBoth = () => safePick(poolBoth, rng);

    const fillToLen = (arr: number[], filler: () => number | null): number[] | null => {
      while (arr.length < kVal) {
        const v = filler();
        if (v === null) return null;
        arr.push(v);
      }
      return arr;
    };

    let suite: number[][] | null = null;

    if (ctx1.connective === 'or') {
      // test1: sample test
      const a1El = pickA();
      const b1El = pickB();
      const nm1El = pickNM();
      if (a1El === null || b1El === null || nm1El === null) return null;
      const test1: number[] = [a1El, nm1El, b1El];
      if (poolBoth.length > 0 && test1.length < kVal) {
        const bt1 = pickBoth();
        if (bt1 !== null) test1.push(bt1);
      }
      if (!fillToLen(test1, () => (rng.pick([true, false]) ? pickM() : pickNM()))) return null;

      // test2: all matching
      const a2El = pickA();
      const b2El = pickB();
      if (a2El === null || b2El === null) return null;
      const test2: number[] = [a2El, b2El];
      if (poolBoth.length > 0 && test2.length < kVal) {
        const bt2 = pickBoth();
        if (bt2 !== null) test2.push(bt2);
      }
      if (!fillToLen(test2, pickM)) return null;

      // test3: anti-c2 and anti-AND (only poolA + nonMatching)
      const candPoolA = (!hasMax && !hasMin) ? poolA.filter((x) => Math.abs(x) > 10) : poolA;
      const keyA = safePick(candPoolA, rng);
      if (keyA === null) return null;
      const test3: number[] = [keyA];
      if (hasMax && test3.length < kVal) {
        const higherNM = nonMatching.filter((x) => x > keyA);
        const nmTrap = higherNM.length > 0 ? safePick(higherNM, rng) : pickNM();
        if (nmTrap === null) return null;
        test3.push(nmTrap);
      }
      if (hasMin && test3.length < kVal) {
        const lowerNM = nonMatching.filter((x) => x < keyA);
        const nmTrap = lowerNM.length > 0 ? safePick(lowerNM, rng) : pickNM();
        if (nmTrap === null) return null;
        test3.push(nmTrap);
      }
      if (!fillToLen(test3, () => ((!hasMax && !hasMin && rng.pick([true, false])) ? safePick(candPoolA, rng) : pickNM()))) return null;

      // test4: short-like boundary with 1 matching (from poolBoth if non-empty) + kVal-1 nonMatching
      const m4 = poolBoth.length > 0 ? pickBoth() : pickM();
      if (m4 === null) return null;
      const test4: number[] = [m4];
      if (!fillToLen(test4, pickNM)) return null;

      // test5: anti-c1 and anti-AND (only poolB + nonMatching)
      const candPoolB = (!hasMax && !hasMin) ? poolB.filter((x) => Math.abs(x) > 10) : poolB;
      const keyB = safePick(candPoolB, rng);
      if (keyB === null) return null;
      const test5: number[] = [keyB];
      if (hasMax && test5.length < kVal) {
        const higherNM = nonMatching.filter((x) => x > keyB);
        const nmTrap = higherNM.length > 0 ? safePick(higherNM, rng) : pickNM();
        if (nmTrap === null) return null;
        test5.push(nmTrap);
      }
      if (hasMin && test5.length < kVal) {
        const lowerNM = nonMatching.filter((x) => x < keyB);
        const nmTrap = lowerNM.length > 0 ? safePick(lowerNM, rng) : pickNM();
        if (nmTrap === null) return null;
        test5.push(nmTrap);
      }
      if (!fillToLen(test5, () => ((!hasMax && !hasMin && rng.pick([true, false])) ? safePick(candPoolB, rng) : pickNM()))) return null;

      suite = [
        rng.shuffle(test1),
        rng.shuffle(test2),
        rng.shuffle(test3),
        rng.shuffle(test4),
        rng.shuffle(test5),
      ];

      if (!ctx2 && (a1 === 'max' || a1 === 'min')) {
        const c1Test = ctx1.cond1!.test;
        const c2Test = ctx1.cond2!.test;
        const isMax = a1 === 'max';

        const mutatesWithoutParens = (nums: number[]): boolean => {
          const trueVal = calcWithCond(nums, combinedTest, ctx1);
          let res = isMax ? 0 : ctx1.LIMIT + 1;
          for (const x of nums) {
            if (c1Test(x) || (c2Test(x) && (isMax ? x > res : x < res))) {
              res = x;
            }
          }
          return res !== trueVal;
        };

        if (!suite.slice(1).some(mutatesWithoutParens)) {
          const t2 = [...suite[1]];
          const trueExt = isMax ? Math.max(...t2) : Math.min(...t2);
          const existingIdx = t2.findIndex((x) => c1Test(x) && (isMax ? x < trueExt : x > trueExt));
          if (existingIdx !== -1) {
            const [worseEl] = t2.splice(existingIdx, 1);
            t2.push(worseEl);
            suite[1] = t2;
          } else {
            const poolACount = t2.filter((x) => c1Test(x) && !c2Test(x)).length;
            const poolBCount = t2.filter((x) => !c1Test(x) && c2Test(x)).length;
            const poolBothCount = t2.filter((x) => c1Test(x) && c2Test(x)).length;
            const trueExtCount = t2.filter((x) => x === trueExt).length;
            const isProtected = (x: number): boolean => {
              if (x === trueExt && trueExtCount <= 1) return true;
              if (c1Test(x) && !c2Test(x) && poolACount <= 1) return true;
              if (!c1Test(x) && c2Test(x) && poolBCount <= 1) return true;
              if (poolBoth.length > 0 && c1Test(x) && c2Test(x) && poolBothCount <= 1) return true;
              return false;
            };
            const worseC1Candidates = matching.filter((x) => c1Test(x) && (isMax ? x < trueExt : x > trueExt));
            const repIdx = t2.findIndex((x) => !isProtected(x));
            if (worseC1Candidates.length > 0 && repIdx !== -1) {
              const worseEl = safePick(worseC1Candidates, rng);
              if (worseEl === null) return null;
              t2.splice(repIdx, 1);
              t2.push(worseEl);
              suite[1] = t2;
            } else {
              const trueExtInPoolA = c1Test(trueExt) && !c2Test(trueExt);
              const betterSamePool = (trueExtInPoolA ? poolA : poolBoth).filter((x) => isMax ? x > trueExt : x < trueExt);
              const betterFallback = matching.filter((x) => c1Test(x) && (isMax ? x > trueExt : x < trueExt));
              const betterEl = safePick(betterSamePool.length > 0 ? betterSamePool : betterFallback, rng);
              const extIdx = t2.indexOf(trueExt);
              if (betterEl === null || extIdx === -1) return null;
              t2[extIdx] = betterEl;
              const repIdx2 = t2.findIndex((x, i) => i !== extIdx && !isProtected(x));
              if (repIdx2 === -1) return null;
              t2.splice(repIdx2, 1);
              t2.push(trueExt);
              suite[1] = t2;
            }
          }
          if (!mutatesWithoutParens(suite[1])) return null;
        }
      }
    } else {
      // connective === 'and'
      // test1: sample test (strictly has >= 1 M and >= 1 NM)
      const m1 = pickM();
      const nm1 = pickNM();
      if (m1 === null || nm1 === null) return null;
      const test1: number[] = [m1, nm1];
      if (!fillToLen(test1, () => (rng.pick([true, false]) ? pickM() : pickNM()))) return null;

      // test2: all matching
      const test2: number[] = [];
      if (!fillToLen(test2, pickM)) return null;

      // test3: mixed M/NM + contenderA from poolA
      const m3 = pickM();
      const nm3 = pickNM();
      if (m3 === null || nm3 === null) return null;
      const test3: number[] = [m3, nm3];
      const baseTarget3 = Math.max(2, kVal - (hasMax && hasMin ? 2 : 1));
      while (test3.length < baseTarget3) {
        const v = test3.length % 2 === 0 ? pickM() : pickNM();
        if (v === null) return null;
        test3.push(v);
      }
      const maxCtx3: CondContext = a1 === 'max' ? ctx1 : (ctx2 && a2 === 'max' ? ctx2 : ctx1);
      const minCtx3: CondContext = a1 === 'min' ? ctx1 : (ctx2 && a2 === 'min' ? ctx2 : ctx1);
      if (hasMax && hasMin) {
        const ansMax = calcWithCond(test3, combinedTest, maxCtx3);
        const ansMin = calcWithCond(test3, combinedTest, minCtx3);
        const candMaxA = poolA.filter((x) => x > ansMax);
        const candMinA = poolA.filter((x) => x < ansMin);
        const contMaxA = candMaxA.length > 0 ? safePick(candMaxA, rng) : pickA();
        const contMinA = candMinA.length > 0 ? safePick(candMinA, rng) : pickA();
        if (contMaxA === null || contMinA === null) return null;
        test3.push(contMaxA, contMinA);
      } else {
        const ans3 = calcWithCond(test3, combinedTest, hasMax ? maxCtx3 : hasMin ? minCtx3 : ctx1);
        const candPoolA = hasMax
          ? poolA.filter((x) => x > ans3)
          : hasMin
            ? poolA.filter((x) => x < ans3)
            : poolA.filter((x) => Math.abs(x) > 10);
        const contA = safePick(candPoolA, rng);
        if (contA === null) return null;
        test3.push(contA);
      }

      // test4: 1 matching + kVal-1 nonMatching
      const m4 = pickM();
      if (m4 === null) return null;
      const test4: number[] = [m4];
      if (!fillToLen(test4, pickNM)) return null;

      // test5: specialized test with trap NM (for max/min) and contenderB from poolB
      const test5: number[] = [];
      if (!hasMax && !hasMin) {
        const contB = safePick(poolB.filter((x) => Math.abs(x) > 10), rng);
        if (contB === null) return null;
        test5.push(contB);
        if (!fillToLen(test5, pickNM)) return null;
      } else {
        const m5 = pickM();
        if (m5 === null) return null;
        test5.push(m5);
        if (hasMax) {
          const greaterNM = nonMatching.filter((nm) => nm > m5);
          const nmTrap = greaterNM.length > 0 ? safePick(greaterNM, rng) : pickNM();
          if (nmTrap === null) return null;
          test5.push(nmTrap);
          const candMaxB = poolB.filter((x) => x > m5);
          const contMaxB = candMaxB.length > 0 ? safePick(candMaxB, rng) : pickB();
          if (contMaxB === null) return null;
          test5.push(contMaxB);
        }
        if (hasMin && test5.length < kVal) {
          const smallerNM = nonMatching.filter((nm) => nm < m5);
          const nmTrap = smallerNM.length > 0 ? safePick(smallerNM, rng) : pickNM();
          if (nmTrap === null) return null;
          test5.push(nmTrap);
          if (test5.length < kVal) {
            const candMinB = poolB.filter((x) => x < m5);
            const contMinB = candMinB.length > 0 ? safePick(candMinB, rng) : pickB();
            if (contMinB === null) return null;
            test5.push(contMinB);
          }
        }
        if (!fillToLen(test5, pickNM)) return null;
      }

      suite = [
        rng.shuffle(test1),
        rng.shuffle(test2),
        rng.shuffle(test3),
        rng.shuffle(test4),
        rng.shuffle(test5),
      ];
    }

    if (!suite || suite.some((tc) => tc.length !== kVal)) return null;
    if (hasMax || hasMin) {
      for (const tc of suite) {
        if (tc.filter(combinedTest).length === 0) return null;
      }
    }
    if (!checkSignificance(suite, ctx1)) return null;
    if (ctx2 && !checkSignificance(suite, ctx2)) return null;
    return suite;
  };

  // Separate rng roll after AND/OR & two-output paths so all non-fixedK RNG paths remain byte-identical
  if (finalCtx && finalSuite && !anyFallbackUsed && finalCtx.kind !== 'radix' && !finalCtx.isIntegerMode) {
    if (rng.next() < L2_FIXED_K_PROB) {
      const ctxForFixed: CondContext = { ...finalCtx, kind: 'for' };
      const ctx2ForFixed: CondContext | null = secondAgg !== null ? { ...ctxForFixed, agg: secondAgg } : null;
      const startKIdx = rng.int(0, FIXED_K_CANDIDATES.length - 1);
      for (let kOffset = 0; kOffset < FIXED_K_CANDIDATES.length; kOffset++) {
        const kCand = FIXED_K_CANDIDATES[(startKIdx + kOffset) % FIXED_K_CANDIDATES.length];
        let chosenKSuite: number[][] | null = null;
        for (let attempt = 0; attempt < 25; attempt++) {
          const candSuite = buildFixedKSuite(kCand, ctxForFixed, ctx2ForFixed);
          if (candSuite) {
            chosenKSuite = candSuite;
            break;
          }
        }
        if (chosenKSuite) {
          finalCtx = ctxForFixed;
          finalSuite = chosenKSuite;
          fixedK = kCand;
          break;
        }
      }
    }
  }

  // Safety net if finalSuite is still null
  if (!finalSuite || !finalCtx) {
    throw new Error('Failed to generate valid test suite for Task 16 L2');
  }

  const { kind, agg, connective, orPairKind, isIntegerMode, LIMIT, NMAX, radixP, radixM, radixD, radixDStr, cond1, cond2 } = finalCtx;
  const isFixedK = fixedK !== null;
  const isTwoOut = secondAgg !== null;
  const ctxSecond: CondContext | null = isTwoOut ? { ...finalCtx, agg: secondAgg! } : null;

  finalSuite = applyL2BoundaryImplanting(finalSuite, finalCtx, ctxSecond, fixedK, calcWithCond, checkSignificance);

  const tests = finalSuite.map((nums) => {
    let inputStr = '';
    if (isFixedK) {
      inputStr = nums.join('\n');
    } else if (kind === 'for') {
      inputStr = `${nums.length}\n${nums.join('\n')}`;
    } else {
      inputStr = `${nums.join('\n')}\n0`;
    }
    const expectedStr = isTwoOut
      ? `${calcWithCond(nums, finalCtx!.combinedTest, finalCtx!)}\n${calcWithCond(nums, finalCtx!.combinedTest, ctxSecond!)}`
      : String(calcWithCond(nums, finalCtx!.combinedTest, finalCtx!));
    return {
      input: inputStr,
      expected: expectedStr
    };
  });

  const sampleInput = tests[0].input;
  const sampleOutput = tests[0].expected;

  let aggMain = '';
  let aggOut = '';
  if (agg === 'count') {
    aggMain = 'количество элементов';
    aggOut = 'количество искомых элементов последовательности';
  } else if (agg === 'sum') {
    aggMain = 'сумму элементов';
    aggOut = 'сумму искомых элементов последовательности';
  } else if (agg === 'max') {
    aggMain = 'наибольшее число';
    aggOut = 'значение максимального искомого элемента последовательности';
  } else {
    aggMain = 'наименьшее число';
    aggOut = 'значение минимального искомого элемента последовательности';
  }

  const outShortTwo = (a: L2Agg): string => {
    if (a === 'count') return 'количество';
    if (a === 'sum') return 'сумму';
    if (a === 'max') return 'наибольшее из таких чисел';
    return 'наименьшее из таких чисел';
  };
  const secondClauseTwo = secondAgg === 'sum'
    ? 'и сумму этих элементов'
    : secondAgg === 'max'
      ? 'и наибольшее из таких чисел'
      : 'и наименьшее из таких чисел';
  const twoHasExtremum = isTwoOut && (agg === 'max' || agg === 'min' || secondAgg === 'max' || secondAgg === 'min');

  let statement = '';
  const seqTypeStr = isIntegerMode ? 'целых' : 'натуральных';
  const seqTypeAcc = isIntegerMode ? 'целые' : 'натуральные';

  let p1 = '';
  let p2 = '';
  const p4 = isTwoOut
    ? `Программа должна напечатать два числа: в первой строке — ${outShortTwo(agg)}, во второй — ${outShortTwo(secondAgg!)}` +
      (twoHasExtremum ? ' (гарантируется, что хотя бы одно такое число в последовательности есть)' : '') + '.'
    : `Программа должна напечатать одно число — ${aggOut}` +
      ((agg === 'max' || agg === 'min') ? ' (гарантируется, что хотя бы одно такое число в последовательности есть)' : '') + '.';

  const connWord = connective === 'or' ? 'или' : 'и';

  if (kind === 'for') {
    const condRelStr = (agg === 'count' || agg === 'sum')
      ? `которые ${cond1!.textPlural} ${connWord} ${cond2!.textPlural}`
      : formatSingularCondPair(cond1!, cond2!, connWord);
    const limStr = isIntegerMode ? `по модулю не превышающих ${LIMIT}` : `не превышающих ${LIMIT}`;
    p1 = isTwoOut
      ? `Напишите программу, которая определяет ${aggMain} последовательности ${seqTypeStr} чисел, ${condRelStr}, ${secondClauseTwo}.`
      : `Напишите программу, которая определяет ${aggMain} последовательности ${seqTypeStr} чисел, ${condRelStr}.`;
    p2 = isFixedK
      ? `Программа получает на вход ${fixedK} ${seqTypeStr} чисел, ${limStr}, каждое с новой строки.`
      : `Программа получает на вход число N (1 ≤ N ≤ ${NMAX}), а затем N ${seqTypeStr} чисел, ${limStr}, каждое с новой строки.`;
  } else if (kind === 'while') {
    const condRelStr = (agg === 'count' || agg === 'sum')
      ? `которые ${cond1!.textPlural} ${connWord} ${cond2!.textPlural}`
      : formatSingularCondPair(cond1!, cond2!, connWord);
    const limStr = isIntegerMode ? `по модулю не превышающие ${LIMIT}` : `не превышающие ${LIMIT}`;
    p1 = isTwoOut
      ? `Напишите программу, которая определяет ${aggMain} последовательности ${seqTypeStr} чисел, ${condRelStr}, ${secondClauseTwo}.`
      : `Напишите программу, которая определяет ${aggMain} последовательности ${seqTypeStr} чисел, ${condRelStr}.`;
    p2 = `Программа получает на вход ${seqTypeAcc} числа, ${limStr}. Количество введённых чисел неизвестно, но не превышает ${NMAX}. Последовательность чисел заканчивается числом 0 (0 — признак окончания ввода, не входит в последовательность).`;
  } else {
    const radixSystemStr = radixP === 8 ? 'восьмеричной' : 'шестнадцатеричной';
    const radixDigitStr = radixM === 2 ? 'двузначна' : 'трёхзначна';
    const relWord = (agg === 'count' || agg === 'sum') ? 'запись которых' : 'запись которого';
    const condRelStr = `${relWord} в ${radixSystemStr} системе счисления ${radixDigitStr} и оканчивается на цифру ${radixDStr}`;
    p1 = `Напишите программу, которая определяет ${aggMain} последовательности натуральных чисел, ${condRelStr}.`;
    p2 = `Программа получает на вход натуральные числа. Количество введённых чисел неизвестно, но не превышает ${NMAX}. Последовательность чисел заканчивается числом 0 (0 — признак окончания ввода, не входит в последовательность).`;
  }

  statement = `${p1}\n\n${p2}\n\n${p4}`;

  let pyCode = '';
  let pasCode = '';
  let cppCode = '';
  let pyInit = '0';
  let pasInit = '0';
  let cppInit = '0';

  if (isTwoOut) {
    const pairAggs: [L2Agg, L2Agg] = [agg, secondAgg!];
    const varNameOf = (a: L2Agg): string => (a === 'count' ? 'count' : a === 'sum' ? 's' : a === 'max' ? 'mx' : 'mn');
    const initValOf = (a: L2Agg): number => (a === 'min' ? LIMIT + 1 : 0);

    const v1 = varNameOf(agg);
    const v2 = varNameOf(secondAgg!);

    const pyOpTwo = (c: Condition) => (c.family === 'digit_count' ? `(${c.py})` : c.py);
    const pyCondTwo = connective === 'or'
      ? `${pyOpTwo(cond1!)} or ${pyOpTwo(cond2!)}`
      : `${cond1!.py} and ${cond2!.py}`;
    const pasCondTwo = connective === 'or'
      ? `(${cond1!.pas}) or (${cond2!.pas})`
      : `(${cond1!.pas}) and (${cond2!.pas})`;
    const cppCondTwo = connective === 'or'
      ? `(${cond1!.cpp}) || (${cond2!.cpp})`
      : `${cond1!.cpp} && ${cond2!.cpp}`;

    const pyInits = pairAggs.map((a) => `${varNameOf(a)} = ${initValOf(a)}`).join('\n');
    const pyUpdates = pairAggs.map((a) => {
      if (a === 'count') return '        count += 1';
      if (a === 'sum') return '        s += x';
      if (a === 'max') return '        if x > mx:\n            mx = x';
      return '        if x < mn:\n            mn = x';
    }).join('\n');

    if (isFixedK) {
      pyCode = `${pyInits}\nfor _ in range(${fixedK}):\n    x = int(input())\n    if ${pyCondTwo}:\n${pyUpdates}\nprint(${v1})\nprint(${v2})`;
    } else if (kind === 'for') {
      pyCode = `n = int(input())\n${pyInits}\nfor _ in range(n):\n    x = int(input())\n    if ${pyCondTwo}:\n${pyUpdates}\nprint(${v1})\nprint(${v2})`;
    } else {
      pyCode = `x = int(input())\n${pyInits}\nwhile x != 0:\n    if ${pyCondTwo}:\n${pyUpdates}\n    x = int(input())\nprint(${v1})\nprint(${v2})`;
    }

    const intAggs = pairAggs.filter((a) => a !== 'sum');
    const hasSum = pairAggs.includes('sum');

    const pasIntVars = [...(isFixedK ? ['i', 'x'] : kind === 'for' ? ['n', 'i', 'x'] : ['x']), ...intAggs.map(varNameOf)];
    const pasVarDecl = `var ${pasIntVars.join(', ')}: integer;` + (hasSum ? '\n  s: int64;' : '');
    const pasInits = pairAggs.map((a) => `  ${varNameOf(a)} := ${initValOf(a)};`).join('\n');
    const pasUpdates = pairAggs.map((a) => {
      if (a === 'count') return '      count := count + 1;';
      if (a === 'sum') return '      s := s + x;';
      if (a === 'max') return '      if x > mx then\n        mx := x;';
      return '      if x < mn then\n        mn := x;';
    }).join('\n');

    if (isFixedK) {
      pasCode = `${pasVarDecl}\nbegin\n${pasInits}\n  for i := 1 to ${fixedK} do\n  begin\n    readln(x);\n    if ${pasCondTwo} then\n    begin\n${pasUpdates}\n    end;\n  end;\n  writeln(${v1});\n  writeln(${v2});\nend.`;
    } else if (kind === 'for') {
      pasCode = `${pasVarDecl}\nbegin\n  readln(n);\n${pasInits}\n  for i := 1 to n do\n  begin\n    readln(x);\n    if ${pasCondTwo} then\n    begin\n${pasUpdates}\n    end;\n  end;\n  writeln(${v1});\n  writeln(${v2});\nend.`;
    } else {
      pasCode = `${pasVarDecl}\nbegin\n  readln(x);\n${pasInits}\n  while x <> 0 do\n  begin\n    if ${pasCondTwo} then\n    begin\n${pasUpdates}\n    end;\n    readln(x);\n  end;\n  writeln(${v1});\n  writeln(${v2});\nend.`;
    }

    const cppIntDecls = [
      ...(isFixedK ? ['x'] : kind === 'for' ? ['n', 'x'] : ['x']),
      ...intAggs.map((a) => `${varNameOf(a)} = ${initValOf(a)}`),
    ];
    const cppVarDecl = `    int ${cppIntDecls.join(', ')};` + (hasSum ? '\n    long long s = 0;' : '');
    const cppUpdates = pairAggs.map((a) => {
      if (a === 'count') return '            count++;';
      if (a === 'sum') return '            s += x;';
      if (a === 'max') return '            if (x > mx) mx = x;';
      return '            if (x < mn) mn = x;';
    }).join('\n');

    if (isFixedK) {
      cppCode = `#include <iostream>\nusing namespace std;\n\nint main() {\n${cppVarDecl}\n    for (int i = 0; i < ${fixedK}; i++) {\n        cin >> x;\n        if (${cppCondTwo}) {\n${cppUpdates}\n        }\n    }\n    cout << ${v1} << endl << ${v2};\n    return 0;\n}`;
    } else if (kind === 'for') {
      cppCode = `#include <iostream>\nusing namespace std;\n\nint main() {\n${cppVarDecl}\n    cin >> n;\n    for (int i = 0; i < n; i++) {\n        cin >> x;\n        if (${cppCondTwo}) {\n${cppUpdates}\n        }\n    }\n    cout << ${v1} << endl << ${v2};\n    return 0;\n}`;
    } else {
      cppCode = `#include <iostream>\nusing namespace std;\n\nint main() {\n${cppVarDecl}\n    cin >> x;\n    while (x != 0) {\n        if (${cppCondTwo}) {\n${cppUpdates}\n        }\n        cin >> x;\n    }\n    cout << ${v1} << endl << ${v2};\n    return 0;\n}`;
    }
  } else {
    let pyCond = '';
    let pasCond = '';
    let cppCond = '';

    if (kind === 'radix') {
      const minVal = Math.pow(radixP, radixM - 1);
      const maxVal = Math.pow(radixP, radixM) - 1;
      pyCond = `${minVal} <= x <= ${maxVal} and x % ${radixP} == ${radixD}`;
      pasCond = `(x >= ${minVal}) and (x <= ${maxVal}) and (x mod ${radixP} = ${radixD})`;
      cppCond = `x >= ${minVal} && x <= ${maxVal} && x % ${radixP} == ${radixD}`;
    } else if (connective === 'or') {
      const pyOp = (c: Condition) => (c.family === 'digit_count' ? `(${c.py})` : c.py);
      const pyOr = `${pyOp(cond1!)} or ${pyOp(cond2!)}`;
      pyCond = (agg === 'max' || agg === 'min') ? `(${pyOr})` : pyOr;
      pasCond = `(${cond1!.pas}) or (${cond2!.pas})`;
      const cppOr = `(${cond1!.cpp}) || (${cond2!.cpp})`;
      cppCond = (agg === 'max' || agg === 'min') ? `(${cppOr})` : cppOr;
    } else {
      pyCond = `${cond1!.py} and ${cond2!.py}`;
      pasCond = `(${cond1!.pas}) and (${cond2!.pas})`;
      cppCond = `${cond1!.cpp} && ${cond2!.cpp}`;
    }

    if (agg === 'sum' || agg === 'count') {
      pyInit = '0';
      pasInit = '0';
      cppInit = '0';
    } else if (agg === 'max') {
      if (isIntegerMode) {
        const initVal = -LIMIT - 1;
        pyInit = String(initVal);
        pasInit = String(initVal);
        cppInit = String(initVal);
      } else {
        pyInit = '0';
        pasInit = '0';
        cppInit = '0';
      }
    } else { // min
      if (kind === 'radix') {
        const maxVal = Math.pow(radixP, radixM) - 1;
        const initVal = maxVal + 1;
        pyInit = String(initVal);
        pasInit = String(initVal);
        cppInit = String(initVal);
      } else {
        const initVal = LIMIT + 1;
        pyInit = String(initVal);
        pasInit = String(initVal);
        cppInit = String(initVal);
      }
    }

    // Python solution
    if (isFixedK) {
      if (agg === 'count') {
        pyCode = `count = 0\nfor _ in range(${fixedK}):\n    x = int(input())\n    if ${pyCond}:\n        count += 1\nprint(count)`;
      } else if (agg === 'sum') {
        pyCode = `s = 0\nfor _ in range(${fixedK}):\n    x = int(input())\n    if ${pyCond}:\n        s += x\nprint(s)`;
      } else if (agg === 'max') {
        pyCode = `mx = ${pyInit}\nfor _ in range(${fixedK}):\n    x = int(input())\n    if ${pyCond} and x > mx:\n        mx = x\nprint(mx)`;
      } else {
        pyCode = `mn = ${pyInit}\nfor _ in range(${fixedK}):\n    x = int(input())\n    if ${pyCond} and x < mn:\n        mn = x\nprint(mn)`;
      }
    } else if (kind === 'for') {
      if (agg === 'count') {
        pyCode = `n = int(input())\ncount = 0\nfor _ in range(n):\n    x = int(input())\n    if ${pyCond}:\n        count += 1\nprint(count)`;
      } else if (agg === 'sum') {
        pyCode = `n = int(input())\ns = 0\nfor _ in range(n):\n    x = int(input())\n    if ${pyCond}:\n        s += x\nprint(s)`;
      } else if (agg === 'max') {
        pyCode = `n = int(input())\nmx = ${pyInit}\nfor _ in range(n):\n    x = int(input())\n    if ${pyCond} and x > mx:\n        mx = x\nprint(mx)`;
      } else {
        pyCode = `n = int(input())\nmn = ${pyInit}\nfor _ in range(n):\n    x = int(input())\n    if ${pyCond} and x < mn:\n        mn = x\nprint(mn)`;
      }
    } else {
      if (agg === 'count') {
        pyCode = `x = int(input())\ncount = 0\nwhile x != 0:\n    if ${pyCond}:\n        count += 1\n    x = int(input())\nprint(count)`;
      } else if (agg === 'sum') {
        pyCode = `x = int(input())\ns = 0\nwhile x != 0:\n    if ${pyCond}:\n        s += x\n    x = int(input())\nprint(s)`;
      } else if (agg === 'max') {
        pyCode = `x = int(input())\nmx = ${pyInit}\nwhile x != 0:\n    if ${pyCond} and x > mx:\n        mx = x\n    x = int(input())\nprint(mx)`;
      } else {
        pyCode = `x = int(input())\nmn = ${pyInit}\nwhile x != 0:\n    if ${pyCond} and x < mn:\n        mn = x\n    x = int(input())\nprint(mn)`;
      }
    }

    // Pascal solution
    if (isFixedK) {
      if (agg === 'max') {
        pasCode = `var i, x, mx: integer;\nbegin\n  mx := ${pasInit};\n  for i := 1 to ${fixedK} do\n  begin\n    readln(x);\n    if (${pasCond}) and (x > mx) then\n      mx := x;\n  end;\n  writeln(mx);\nend.`;
      } else if (agg === 'min') {
        pasCode = `var i, x, mn: integer;\nbegin\n  mn := ${pasInit};\n  for i := 1 to ${fixedK} do\n  begin\n    readln(x);\n    if (${pasCond}) and (x < mn) then\n      mn := x;\n  end;\n  writeln(mn);\nend.`;
      } else if (agg === 'sum') {
        pasCode = `var i, x: integer;\n  s: int64;\nbegin\n  s := 0;\n  for i := 1 to ${fixedK} do\n  begin\n    readln(x);\n    if ${pasCond} then\n      s := s + x;\n  end;\n  writeln(s);\nend.`;
      } else {
        pasCode = `var i, x, count: integer;\nbegin\n  count := 0;\n  for i := 1 to ${fixedK} do\n  begin\n    readln(x);\n    if ${pasCond} then\n      count := count + 1;\n  end;\n  writeln(count);\nend.`;
      }
    } else if (kind === 'for') {
      if (agg === 'max') {
        pasCode = `var n, i, x, mx: integer;\nbegin\n  readln(n);\n  mx := ${pasInit};\n  for i := 1 to n do\n  begin\n    readln(x);\n    if (${pasCond}) and (x > mx) then\n      mx := x;\n  end;\n  writeln(mx);\nend.`;
      } else if (agg === 'min') {
        pasCode = `var n, i, x, mn: integer;\nbegin\n  readln(n);\n  mn := ${pasInit};\n  for i := 1 to n do\n  begin\n    readln(x);\n    if (${pasCond}) and (x < mn) then\n      mn := x;\n  end;\n  writeln(mn);\nend.`;
      } else if (agg === 'sum') {
        pasCode = `var n, i, x: integer;\n  s: int64;\nbegin\n  readln(n);\n  s := 0;\n  for i := 1 to n do\n  begin\n    readln(x);\n    if ${pasCond} then\n      s := s + x;\n  end;\n  writeln(s);\nend.`;
      } else {
        pasCode = `var n, i, x, count: integer;\nbegin\n  readln(n);\n  count := 0;\n  for i := 1 to n do\n  begin\n    readln(x);\n    if ${pasCond} then\n      count := count + 1;\n  end;\n  writeln(count);\nend.`;
      }
    } else {
      if (agg === 'max') {
        pasCode = `var x, mx: integer;\nbegin\n  readln(x);\n  mx := ${pasInit};\n  while x <> 0 do\n  begin\n    if (${pasCond}) and (x > mx) then\n      mx := x;\n    readln(x);\n  end;\n  writeln(mx);\nend.`;
      } else if (agg === 'min') {
        pasCode = `var x, mn: integer;\nbegin\n  readln(x);\n  mn := ${pasInit};\n  while x <> 0 do\n  begin\n    if (${pasCond}) and (x < mn) then\n      mn := x;\n    readln(x);\n  end;\n  writeln(mn);\nend.`;
      } else if (agg === 'sum') {
        pasCode = `var x: integer;\n  s: int64;\nbegin\n  readln(x);\n  s := 0;\n  while x <> 0 do\n  begin\n    if ${pasCond} then\n      s := s + x;\n    readln(x);\n  end;\n  writeln(s);\nend.`;
      } else {
        pasCode = `var x, count: integer;\nbegin\n  readln(x);\n  count := 0;\n  while x <> 0 do\n  begin\n    if ${pasCond} then\n      count := count + 1;\n    readln(x);\n  end;\n  writeln(count);\nend.`;
      }
    }

    // C++ solution
    if (isFixedK) {
      if (agg === 'max') {
        cppCode = `#include <iostream>\nusing namespace std;\n\nint main() {\n    int x, mx = ${cppInit};\n    for (int i = 0; i < ${fixedK}; i++) {\n        cin >> x;\n        if (${cppCond} && x > mx) {\n            mx = x;\n        }\n    }\n    cout << mx;\n    return 0;\n}`;
      } else if (agg === 'min') {
        cppCode = `#include <iostream>\nusing namespace std;\n\nint main() {\n    int x, mn = ${cppInit};\n    for (int i = 0; i < ${fixedK}; i++) {\n        cin >> x;\n        if (${cppCond} && x < mn) {\n            mn = x;\n        }\n    }\n    cout << mn;\n    return 0;\n}`;
      } else if (agg === 'sum') {
        cppCode = `#include <iostream>\nusing namespace std;\n\nint main() {\n    int x;\n    long long s = 0;\n    for (int i = 0; i < ${fixedK}; i++) {\n        cin >> x;\n        if (${cppCond}) {\n            s += x;\n        }\n    }\n    cout << s;\n    return 0;\n}`;
      } else {
        cppCode = `#include <iostream>\nusing namespace std;\n\nint main() {\n    int x, count = 0;\n    for (int i = 0; i < ${fixedK}; i++) {\n        cin >> x;\n        if (${cppCond}) {\n            count++;\n        }\n    }\n    cout << count;\n    return 0;\n}`;
      }
    } else if (kind === 'for') {
      if (agg === 'max') {
        cppCode = `#include <iostream>\nusing namespace std;\n\nint main() {\n    int n, x, mx = ${cppInit};\n    cin >> n;\n    for (int i = 0; i < n; i++) {\n        cin >> x;\n        if (${cppCond} && x > mx) {\n            mx = x;\n        }\n    }\n    cout << mx;\n    return 0;\n}`;
      } else if (agg === 'min') {
        cppCode = `#include <iostream>\nusing namespace std;\n\nint main() {\n    int n, x, mn = ${cppInit};\n    cin >> n;\n    for (int i = 0; i < n; i++) {\n        cin >> x;\n        if (${cppCond} && x < mn) {\n            mn = x;\n        }\n    }\n    cout << mn;\n    return 0;\n}`;
      } else if (agg === 'sum') {
        cppCode = `#include <iostream>\nusing namespace std;\n\nint main() {\n    int n, x;\n    long long s = 0;\n    cin >> n;\n    for (int i = 0; i < n; i++) {\n        cin >> x;\n        if (${cppCond}) {\n            s += x;\n        }\n    }\n    cout << s;\n    return 0;\n}`;
      } else {
        cppCode = `#include <iostream>\nusing namespace std;\n\nint main() {\n    int n, x, count = 0;\n    cin >> n;\n    for (int i = 0; i < n; i++) {\n        cin >> x;\n        if (${cppCond}) {\n            count++;\n        }\n    }\n    cout << count;\n    return 0;\n}`;
      }
    } else {
      if (agg === 'max') {
        cppCode = `#include <iostream>\nusing namespace std;\n\nint main() {\n    int x, mx = ${cppInit};\n    cin >> x;\n    while (x != 0) {\n        if (${cppCond} && x > mx) {\n            mx = x;\n        }\n        cin >> x;\n    }\n    cout << mx;\n    return 0;\n}`;
      } else if (agg === 'min') {
        cppCode = `#include <iostream>\nusing namespace std;\n\nint main() {\n    int x, mn = ${cppInit};\n    cin >> x;\n    while (x != 0) {\n        if (${cppCond} && x < mn) {\n            mn = x;\n        }\n        cin >> x;\n    }\n    cout << mn;\n    return 0;\n}`;
      } else if (agg === 'sum') {
        cppCode = `#include <iostream>\nusing namespace std;\n\nint main() {\n    int x;\n    long long s = 0;\n    cin >> x;\n    while (x != 0) {\n        if (${cppCond}) {\n            s += x;\n        }\n        cin >> x;\n    }\n    cout << s;\n    return 0;\n}`;
      } else {
        cppCode = `#include <iostream>\nusing namespace std;\n\nint main() {\n    int x, count = 0;\n    cin >> x;\n    while (x != 0) {\n        if (${cppCond}) {\n            count++;\n        }\n        cin >> x;\n    }\n    cout << count;\n    return 0;\n}`;
      }
    }
  }

  const solutionCode = {
    python: pyCode,
    pascal: pasCode,
    cpp: cppCode
  };

  // Hint text
  let hint = '';
  if (isFixedK) {
    hint += `Так как количество чисел известно заранее (${fixedK}), цикл выполняется ровно ${fixedK} раз, при этом само число ${fixedK} из входных данных считывать не нужно. `;
  } else if (kind === 'for') {
    hint += `Сначала считывается количество чисел N, после чего в цикле от 1 до N поочерёдно обрабатывается каждое введённое число. `;
  } else {
    hint += `Так как признаком окончания ввода служит ноль, первое число считывается до цикла, а каждое следующее — в конце его тела. `;
  }

  if (kind === 'radix') {
    const minVal = Math.pow(radixP, radixM - 1);
    const maxVal = Math.pow(radixP, radixM) - 1;
    hint += `Разрядность числа в системе счисления с основанием ${radixP} проверяется сравнением с границами диапазона от ${minVal} до ${maxVal}, а последняя цифра — остатком от деления на ${radixP}. `;
  } else if (connective === 'or') {
    hint += `Условия объединяются внутри цикла с помощью логической связки «ИЛИ» (достаточно выполнения хотя бы одного из них). `;
  } else {
    hint += `Оба условия проверяются одновременно внутри цикла с помощью логической связки «И». `;
  }

  const initDisplay = formatNum(Number(pyInit));
  const condMatchDesc = connective === 'or' ? 'при выполнении хотя бы одного из условий' : 'при выполнении условий';

  if (isTwoOut) {
    const hintInitDesc = (a: L2Agg): string => {
      if (a === 'count') return 'переменная-счётчик count нулём';
      if (a === 'sum') return 'переменная суммы s нулём';
      if (a === 'max') return 'переменная максимума mx нулём';
      return `переменная минимума mn числом ${LIMIT + 1} (заведомо больше любого элемента)`;
    };
    const hintNeedsExt = agg === 'max' || agg === 'min' || secondAgg === 'max' || secondAgg === 'min';
    hint += `Перед циклом инициализируются две переменные: ${hintInitDesc(agg)} и ${hintInitDesc(secondAgg!)}. Обе величины обновляются внутри одного общего блока if ${condMatchDesc}` +
      (hintNeedsExt ? ' (для поиска максимума или минимума используется дополнительное внутреннее условие x > mx / x < mn, не добавляйте его в заголовок внешнего if)' : '') +
      `. В конце выводятся оба результата с новой строки в требуемом порядке.`;
  } else if (agg === 'count') {
    hint += `Переменная-счётчик перед началом цикла инициализируется нулём и увеличивается на единицу ${condMatchDesc}.`;
  } else if (agg === 'sum') {
    hint += `Переменная для накопления суммы перед началом цикла инициализируется нулём и увеличивается на величину текущего числа ${condMatchDesc}.`;
  } else if (agg === 'max') {
    if (isIntegerMode) {
      hint += `Переменная для поиска максимума инициализируется числом ${initDisplay} (значение меньше любого возможного элемента), так как все числа по модулю не превышают ${LIMIT}, и любое введённое число гарантированно превысит стартовое значение.`;
    } else {
      hint += `Переменная для поиска максимума инициализируется нулём, так как все введённые числа по условию являются натуральными.`;
    }
  } else {
    if (kind === 'radix') {
      const maxVal = Math.pow(radixP, radixM) - 1;
      hint += `Переменная для поиска минимума перед циклом инициализируется числом ${maxVal + 1} (верхняя граница диапазона разрядности плюс единица), чтобы любое подходящее число оказалось меньше неё.`;
    } else {
      hint += `Переменная для поиска минимума перед циклом инициализируется числом ${LIMIT + 1} (число, заведомо большее любого возможного элемента), так как все числа ${isIntegerMode ? 'по модулю ' : ''}не превышают ${LIMIT}, чтобы первое же подходящее число обновляло её значение.`;
    }
  }

  // Explanation text
  let step1 = '';
  let step2 = '';
  let step3 = '';
  let step4 = '';
  let step5 = '5. Вывести итоговый результат на экран.';

  const varInfoTwo = (a: L2Agg): string => {
    if (a === 'count') return 'count = 0';
    if (a === 'sum') return 's = 0';
    if (a === 'max') return 'mx = 0';
    return `mn = ${LIMIT + 1}`;
  };
  const varNameOnlyTwo = (a: L2Agg): string => (a === 'count' ? 'count' : a === 'sum' ? 's' : a === 'max' ? 'mx' : 'mn');

  if (isTwoOut) {
    if (isFixedK) {
      step1 = `1. Инициализировать две переменные ответа (${varInfoTwo(agg)} и ${varInfoTwo(secondAgg!)}).`;
      step2 = `2. Организовать цикл ровно на ${fixedK} повторений (от 1 до ${fixedK}) для считывания каждого очередного числа (количество чисел во входных данных отдельно не задано).`;
    } else if (kind === 'for') {
      step1 = `1. Считать количество элементов N и инициализировать две переменные ответа (${varInfoTwo(agg)} и ${varInfoTwo(secondAgg!)}).`;
      step2 = '2. Организовать цикл от 1 до N для считывания каждого очередного числа.';
    } else {
      step1 = `1. Инициализировать две переменные ответа (${varInfoTwo(agg)} и ${varInfoTwo(secondAgg!)}) и считать первое число последовательности.`;
      step2 = '2. Организовать цикл while, выполняющийся до появления числа 0 (признака окончания ввода).';
    }
  } else if (isFixedK) {
    step1 = `1. Инициализировать переменную ответа (${agg === 'max' || agg === 'min' ? initDisplay : '0'}).`;
    step2 = `2. Организовать цикл ровно на ${fixedK} повторений (от 1 до ${fixedK}) для считывания каждого очередного числа (количество чисел во входных данных отдельно не задано).`;
  } else if (kind === 'for') {
    step1 = `1. Считать количество элементов N и инициализировать переменную ответа (${agg === 'max' || agg === 'min' ? initDisplay : '0'}).`;
    step2 = '2. Организовать цикл от 1 до N для считывания каждого очередного числа.';
  } else {
    step1 = `1. Инициализировать переменную ответа (${agg === 'max' || agg === 'min' ? initDisplay : '0'}) и считать первое число последовательности.`;
    step2 = '2. Организовать цикл while, выполняющийся до появления числа 0 (признака окончания ввода).';
  }

  if (kind === 'radix') {
    const minVal = Math.pow(radixP, radixM - 1);
    const maxVal = Math.pow(radixP, radixM) - 1;
    const radixSystemStr = radixP === 8 ? 'восьмеричной' : 'шестнадцатеричной';
    const digitWord = radixM === 2 ? 'двузначные' : 'трёхзначные';
    const expMin = radixM === 2 ? `${radixP}¹` : `${radixP}²`;
    const expMax = radixM === 2 ? `${radixP}²` : `${radixP}³`;
    const digitExpl = `${digitWord} в ${radixSystemStr} системе счисления — это числа от ${minVal} = ${expMin} до ${maxVal} = ${expMax} − 1`;
    const remainderExpl = radixD === 0
      ? `оканчивается ли ${radixSystemStr} запись на 0, то есть равен ли нулю остаток от деления на ${radixP}`
      : `оканчивается ли ${radixSystemStr} запись на ${radixDStr}, то есть равен ли остаток от деления на ${radixP} цифре ${radixDStr}`;
    step3 = `3. Внутри цикла проверить, является ли число подходящей разрядности (${digitExpl}) и ${remainderExpl}.`;
  } else if (connective === 'or') {
    step3 = '3. Внутри цикла проверить выполнение хотя бы одного из двух заданных условий (связка «ИЛИ»).';
  } else {
    step3 = '3. Внутри цикла проверить одновременное выполнение обоих заданных условий.';
  }

  const singleActionDesc = (a: L2Agg): string => (
    a === 'count' ? 'увеличить счётчик на 1' :
    a === 'sum' ? 'прибавить число к сумме' :
    a === 'max' ? 'обновить максимум при x > mx' :
    'обновить минимум при x < mn'
  );

  const actionStr = isTwoOut
    ? `внутри одного блока if ${singleActionDesc(agg)} и ${singleActionDesc(secondAgg!)}`
    : agg === 'count' ? 'увеличить счётчик на 1' :
      agg === 'sum' ? 'прибавить число к сумме' :
      agg === 'max' ? 'обновить максимум при превышении' :
      'обновить минимум при меньшем значении';

  const step4CondPrefix = connective === 'or'
    ? 'Если выполнено хотя бы одно из условий'
    : 'Если условие выполняется';

  if (kind === 'for') {
    step4 = `4. ${step4CondPrefix}, ${actionStr}.`;
  } else {
    step4 = `4. ${step4CondPrefix}, ${actionStr}, после чего считать следующее число в конце тела цикла.`;
  }

  if (isTwoOut) {
    step5 = `5. Вывести в первой строке ${varNameOnlyTwo(agg)}, во второй строке — ${varNameOnlyTwo(secondAgg!)}.`;
  }

  let typError = '';
  const hasParity = cond1?.family === 'parity' || cond2?.family === 'parity';

  if (isTwoOut) {
    typError = 'Типичная ошибка: использование двух отдельных проверок условия (двух разных if) вместо одного, а также вывод обоих значений в одну строку или в обратном порядке.';
    if (agg === 'max' || agg === 'min' || secondAgg === 'max' || secondAgg === 'min') {
      typError += ' Кроме того, нельзя добавлять проверку x > mx / x < mn в заголовок общего if — иначе нарушится вычисление второй величины.';
    }
    if (kind === 'while' && !isFixedK) {
      typError += ' В цикле while важно считать первое число до цикла, а следующее — в конце его тела, чтобы не обработать завершающий ноль.';
    }
    if (isFixedK) {
      typError += ` Не нужно считывать количество чисел n перед циклом — на вход сразу подаются ровно ${fixedK} чисел.`;
    }
    if (connective === 'or') {
      typError += ' При связке «или» все подходящие элементы обрабатываются внутри одного общего условия с or / ||.';
    }
  } else {
    if (isIntegerMode && agg === 'max') {
      typError = 'Типичная ошибка: инициализация максимума нулём (mx = 0), из-за чего при последовательности из одних отрицательных чисел программа выведет 0 вместо верного отрицательного максимума.';
    } else if (isIntegerMode && agg === 'min') {
      typError = 'Типичная ошибка: инициализация минимума нулём или недостаточно большим числом.';
    } else if (!isFixedK && (kind === 'while' || kind === 'radix')) {
      if (agg === 'max' || agg === 'min') {
        typError = 'Типичная ошибка: поиск экстремума среди всех введённых чисел без учёта условия, а также обработка завершающего нуля как элемента последовательности.';
      } else {
        typError = 'Типичная ошибка: считывание числа только внутри цикла, из-за чего теряется первый элемент, или объявление переменной-накопителя внутри цикла.';
      }
    } else {
      if (agg === 'max' || agg === 'min') {
        typError = 'Типичная ошибка: поиск экстремума среди всех введённых чисел с проверкой условия только при выводе результата.';
      } else {
        typError = 'Типичная ошибка: объявление переменной-накопителя внутри тела цикла, из-за чего её значение сбрасывается на каждой итерации.';
      }
    }

    if (isFixedK) {
      typError += ` Кроме того, не нужно пытаться сначала считать количество чисел n — во входных данных уже ровно ${fixedK} чисел.`;
    }

    if (connective === 'or') {
      if (agg === 'sum' || agg === 'count') {
        typError += ' Также часта ошибка — два отдельных if вместо одного условия с «или»: число, подходящее под оба условия, будет учтено дважды.';
      } else {
        const cmpExpr = agg === 'max' ? 'x > mx' : 'x < mn';
        typError += ` Также часта ошибка — отсутствие скобок вокруг условия с «или» перед проверкой ${cmpExpr}, так как у and приоритет выше, чем у or.`;
      }
    }

    if (isIntegerMode && hasParity) {
      typError += ' Дополнительно обратите внимание: проверка нечётности вида x % 2 == 1 даёт неверный результат для отрицательных чисел в C++ и Pascal (где -3 % 2 равно -1), используйте x % 2 != 0.';
    }
  }

  const explanation = `Алгоритм решения:\n${step1}\n${step2}\n${step3}\n${step4}\n${step5}\n\n${typError}`;

  const diagConds = [cond1, cond2].filter((c): c is Condition => Boolean(c));
  const diagFamilies = kind === 'radix'
    ? ['radix']
    : diagConds.map((c) => c.diagFamily ?? c.family);
  const diagNegated = diagConds.map((c) => Boolean(c.negated));
  const diagKValues = diagConds.map((c) => c.divK).filter((v): v is number => typeof v === 'number');
  const diagDValues = diagConds.map((c) => c.endDigit).filter((v): v is number => typeof v === 'number');

  return {
    kind,
    aggregation: agg,
    statement,
    sampleInput,
    sampleOutput,
    tests,
    solutionCode,
    hint,
    explanation,
    meta: {
      families: diagFamilies,
      negatedFlags: diagNegated,
      kValues: diagKValues,
      dValues: diagDValues,
      attempts: outerAttempts,
      conditionAttempts: finalCtx.conditionAttempts ?? 0,
      totalConditionAttempts: totalCondAttempts,
      fallbackUsed: anyFallbackUsed || Boolean(finalCtx.fallbackUsed),
      isIntegerMode,
      connective,
      ...(orPairKind ? { orPairKind } : {}),
      ...(isTwoOut ? { outputMode: 'two' as const, secondAggregation: secondAgg! } : {}),
      ...(isFixedK ? { inputMode: 'fixed_k' as const, fixedK: fixedK! } : {}),
    }
  };
}

function buildShortSampleL3(
  LIMIT: number,
  NMAX: number,
  isIntegerMode: boolean,
  agg: 'avg' | 'sum' | 'count' | 'max' | 'min',
  scheme: 'A' | 'B',
  threshold: number,
  direction: 'gte' | 'lte',
  condA: Condition | null,
  condB: Condition | null,
  outputMode: 'two' | 'one' | 'pair',
  loopKind: 'for' | 'while',
  fallbackTest: { input: string; expected: string; nums: number[] }
): { input: string; expected: string } {
  const sampleSeedStr = `${loopKind}|${outputMode}|${scheme}|${agg}|${LIMIT}|${NMAX}|${isIntegerMode}|${threshold}|${direction}|${condA?.textSingular ?? ''}|${condB?.textSingular ?? ''}|${fallbackTest.input}|shortSample`;
  const sRng = makeRng(hashSeed(sampleSeedStr));

  const minVal = isIntegerMode ? -LIMIT : 1;
  const candidates: number[] = [];
  for (let x = minVal; x <= LIMIT; x++) {
    if (x !== 0) candidates.push(x);
  }

  const formatInput = (nums: number[]) =>
    loopKind === 'while' ? `${nums.join('\n')}\n0` : `${nums.length}\n${nums.join('\n')}`;

  const computeAvg10 = (vals: number[]): string | null => {
    const n = vals.length;
    const sum = vals.reduce((a, b) => a + b, 0);
    if (Math.abs(20 * sum) % (2 * n) === n) return null;
    const avg10 = Math.floor((10 * sum + Math.floor(n / 2)) / n);
    return `${Math.floor(avg10 / 10)}.${Math.abs(avg10 % 10)}`;
  };

  const evaluateCandidate = (nums: number[], requireStrict: boolean): string | null => {
    if (nums.length < 3 || nums.length > Math.min(6, NMAX)) return null;
    if (nums.some((x) => x === 0 || x < minVal || x > LIMIT)) return null;
    if (requireStrict && isIntegerMode && !nums.some((x) => x < 0)) return null;

    if (outputMode === 'pair' || outputMode === 'one') {
      const aNums = nums.filter((x) => condA!.test(x));
      if (aNums.length === 0 || aNums.length === nums.length) return null;

      if (condA?.compoundInfo && requireStrict) {
        const { connective, cond1: c1, cond2: c2 } = condA.compoundInfo;
        const hasAOnly = nums.some((x) => c1.test(x) && !c2.test(x));
        const hasBOnly = nums.some((x) => !c1.test(x) && c2.test(x));
        if (!hasAOnly || !hasBOnly) return null;
        if (connective === 'and' && nums.length >= 4 && candidates.some((x) => !c1.test(x) && !c2.test(x))) {
          if (!nums.some((x) => !c1.test(x) && !c2.test(x))) return null;
        }
      }

      if (outputMode === 'pair') {
        let bestVal = 0;
        let bestIdx = 0;
        let found = false;
        for (let i = 0; i < nums.length; i++) {
          const x = nums[i];
          if (condA!.test(x)) {
            if (!found || (agg === 'max' ? x > bestVal : x < bestVal)) {
              bestVal = x;
              bestIdx = i + 1;
              found = true;
            }
          }
        }
        if (!found) return null;
        if (nums.filter((x) => x === bestVal).length !== 1) return null;
        const globalExt = agg === 'max' ? Math.max(...nums) : Math.min(...nums);
        if (requireStrict && bestVal === globalExt) return null;
        return `${bestVal}\n${bestIdx}`;
      } else {
        if (requireStrict && nums.length >= 4 && aNums.length < 2) return null;
        const extOfA = agg === 'max' ? Math.max(...aNums) : Math.min(...aNums);
        const globalExt = agg === 'max' ? Math.max(...nums) : Math.min(...nums);
        if (requireStrict && extOfA === globalExt) return null;
        return String(extOfA);
      }
    }

    // outputMode === 'two' (flag)
    const bNums = nums.filter((x) => condB!.test(x));
    const cntB = bNums.length;
    if (cntB === 0 || cntB === nums.length) return null;

    if (requireStrict && condB?.compoundInfo) {
      const { connective, cond1: c1, cond2: c2 } = condB.compoundInfo;
      if (connective === 'and') {
        if (!nums.some((x) => c1.test(x) && !c2.test(x)) || !nums.some((x) => !c1.test(x) && c2.test(x))) {
          return null;
        }
      } else if (!(scheme === 'A' && direction === 'lte' && threshold === 1)) {
        if (!nums.some((x) => c1.test(x) && !c2.test(x)) || !nums.some((x) => !c1.test(x) && c2.test(x))) {
          return null;
        }
      }
    }

    let line1 = '';
    let trapLine1: string | null = null;
    if (scheme === 'A') {
      if (agg === 'avg') {
        const avgStr = computeAvg10(nums);
        if (!avgStr) return null;
        line1 = avgStr;
        trapLine1 = computeAvg10(bNums);
      } else if (agg === 'sum') {
        const sum = nums.reduce((a, b) => a + b, 0);
        if (requireStrict && sum === 0) return null;
        line1 = String(sum);
        trapLine1 = String(bNums.reduce((a, b) => a + b, 0));
      } else if (agg === 'max') {
        line1 = String(Math.max(...nums));
        trapLine1 = String(Math.max(...bNums));
      } else {
        line1 = String(Math.min(...nums));
        trapLine1 = String(Math.min(...bNums));
      }
    } else {
      const aNums = nums.filter((x) => condA!.test(x));
      if (aNums.length === 0 || aNums.length === nums.length) return null;

      if (requireStrict && condA?.compoundInfo) {
        const { connective, cond1: c1, cond2: c2 } = condA.compoundInfo;
        const hasAOnly = nums.some((x) => c1.test(x) && !c2.test(x));
        const hasBOnly = nums.some((x) => !c1.test(x) && c2.test(x));
        if (!hasAOnly || !hasBOnly) return null;
        if (connective === 'and' && nums.length >= 4 && candidates.some((x) => !c1.test(x) && !c2.test(x))) {
          if (!nums.some((x) => !c1.test(x) && !c2.test(x))) return null;
        }
      }

      if (agg === 'sum') {
        const sumA = aNums.reduce((a, b) => a + b, 0);
        if (requireStrict && sumA === 0) return null;
        line1 = String(sumA);
        trapLine1 = String(bNums.reduce((a, b) => a + b, 0));
      } else if (agg === 'count') {
        line1 = String(aNums.length);
        trapLine1 = String(bNums.length);
      } else if (agg === 'max') {
        line1 = String(Math.max(...aNums));
        trapLine1 = String(Math.max(...bNums));
      } else {
        line1 = String(Math.min(...aNums));
        trapLine1 = String(Math.min(...bNums));
      }
    }

    if (requireStrict && trapLine1 !== null && line1 === trapLine1) return null;

    const flagYes = direction === 'gte' ? cntB >= threshold : cntB <= threshold;
    if (requireStrict && !flagYes) return null;
    return `${line1}\n${flagYes ? 'YES' : 'NO'}`;
  };

  const sampleWithBuckets = (n: number): number[] | null => {
    const pick = <T,>(arr: T[]): T | null => (arr.length > 0 ? sRng.pick(arr) : null);

    if (outputMode === 'pair' || outputMode === 'one') {
      const matchA = candidates.filter((x) => condA!.test(x));
      const nonMatchA = candidates.filter((x) => !condA!.test(x));
      if (matchA.length === 0 || nonMatchA.length === 0) return null;

      const sortedMatch = [...matchA].sort((a, b) => (agg === 'max' ? a - b : b - a));
      const midLow = Math.floor(sortedMatch.length * 0.25);
      const midHigh = Math.max(midLow, Math.floor(sortedMatch.length * 0.85) - 1);
      const optCandidates = sortedMatch.slice(midLow, midHigh + 1);
      const optSeed = optCandidates.length > 0 ? sRng.pick(optCandidates) : sRng.pick(matchA);
      const extNM = nonMatchA.filter((x) => (agg === 'max' ? x > optSeed : x < optSeed));

      if (condA?.compoundInfo) {
        const { connective, cond1: c1, cond2: c2 } = condA.compoundInfo;
        const pBoth = candidates.filter((x) => c1.test(x) && c2.test(x));
        const pAOnly = candidates.filter((x) => c1.test(x) && !c2.test(x));
        const pBOnly = candidates.filter((x) => !c1.test(x) && c2.test(x));
        const pNeither = candidates.filter((x) => !c1.test(x) && !c2.test(x));

        const nums: number[] = [];
        if (connective === 'or') {
          const elA = pick(pAOnly);
          const elB = pick(pBOnly);
          const nmTrap = pick(extNM.filter((x) => !c1.test(x) && !c2.test(x))) ?? pick(pNeither);
          if (elA === null || elB === null || nmTrap === null) return null;
          nums.push(elA, elB, nmTrap);
          if (n >= 4 && pBoth.length > 0) nums.push(sRng.pick(pBoth));
          while (nums.length < n) {
            const extra = sRng.next() < 0.5 ? pick(matchA) : pick(nonMatchA);
            if (extra === null) return null;
            nums.push(extra);
          }
        } else {
          const elBoth = pick(pBoth);
          const elA = pick(pAOnly);
          const elB = pick(pBOnly);
          if (elBoth === null || elA === null || elB === null) return null;
          nums.push(elBoth, elA, elB);
          if (n >= 4) {
            if (extNM.length > 0 && sRng.next() < 0.7) nums.push(sRng.pick(extNM));
            else if (pNeither.length > 0) nums.push(sRng.pick(pNeither));
            else nums.push(sRng.pick(nonMatchA));
          }
          while (nums.length < n) {
            const subPool = outputMode === 'one' && sRng.next() < 0.6 ? pBoth : nonMatchA;
            const extra = pick(subPool);
            if (extra === null) return null;
            nums.push(extra);
          }
        }
        return sRng.shuffle(nums);
      }

      const nums: number[] = [optSeed];
      const trapEl = extNM.length > 0 ? sRng.pick(extNM) : sRng.pick(nonMatchA);
      nums.push(trapEl);
      const matchSub = matchA.filter((x) => (agg === 'max' ? x < optSeed : x > optSeed));
      if (n >= 4 && matchSub.length > 0) {
        nums.push(sRng.pick(matchSub));
      }
      while (nums.length < n) {
        const pool = sRng.next() < 0.45 && matchSub.length > 0 ? matchSub : nonMatchA;
        nums.push(sRng.pick(pool));
      }
      return sRng.shuffle(nums);
    }

    // outputMode === 'two' (flag)
    if (scheme === 'A') {
      const matchB = candidates.filter((x) => condB!.test(x));
      const nonMatchB = candidates.filter((x) => !condB!.test(x));
      if (matchB.length === 0 || nonMatchB.length === 0) return null;

      const targetCntB = direction === 'gte'
        ? Math.min(threshold, n - 1)
        : Math.min(threshold, 2, n - 1);

      const nums: number[] = [];
      if (condB?.compoundInfo) {
        const { connective, cond1: c1, cond2: c2 } = condB.compoundInfo;
        const pBoth = candidates.filter((x) => c1.test(x) && c2.test(x));
        const pAOnly = candidates.filter((x) => c1.test(x) && !c2.test(x));
        const pBOnly = candidates.filter((x) => !c1.test(x) && c2.test(x));
        const pNeither = candidates.filter((x) => !c1.test(x) && !c2.test(x));

        if (connective === 'or') {
          if (targetCntB >= 2 && pAOnly.length > 0 && pBOnly.length > 0) {
            nums.push(sRng.pick(pAOnly), sRng.pick(pBOnly));
            while (nums.length < targetCntB) {
              const extraM = pick(pBoth.length > 0 ? pBoth : matchB);
              if (extraM === null) return null;
              nums.push(extraM);
            }
          } else {
            const firstM = pick(pBoth.length > 0 ? pBoth : matchB);
            if (firstM === null) return null;
            nums.push(firstM);
            while (nums.length < targetCntB) {
              const extraM = pick(matchB);
              if (extraM === null) return null;
              nums.push(extraM);
            }
          }
          while (nums.length < n) {
            const nm = pick(pNeither.length > 0 ? pNeither : nonMatchB);
            if (nm === null) return null;
            nums.push(nm);
          }
        } else {
          for (let i = 0; i < targetCntB; i++) {
            const el = pick(pBoth);
            if (el === null) return null;
            nums.push(el);
          }
          if (nums.length < n && pAOnly.length > 0) nums.push(sRng.pick(pAOnly));
          if (nums.length < n && pBOnly.length > 0) nums.push(sRng.pick(pBOnly));
          while (nums.length < n) {
            const nm = pick(pNeither.length > 0 ? pNeither : nonMatchB);
            if (nm === null) return null;
            nums.push(nm);
          }
        }
        return sRng.shuffle(nums);
      }

      for (let i = 0; i < targetCntB; i++) nums.push(sRng.pick(matchB));
      while (nums.length < n) nums.push(sRng.pick(nonMatchB));
      return sRng.shuffle(nums);
    }

    // scheme === 'B'
    const vBoth = candidates.filter((x) => condA!.test(x) && condB!.test(x));
    const vAOnly = candidates.filter((x) => condA!.test(x) && !condB!.test(x));
    const vBOnly = candidates.filter((x) => !condA!.test(x) && condB!.test(x));
    const vNeither = candidates.filter((x) => !condA!.test(x) && !condB!.test(x));

    const matchA = candidates.filter((x) => condA!.test(x));
    const nonMatchA = candidates.filter((x) => !condA!.test(x));
    const matchB = candidates.filter((x) => condB!.test(x));
    const nonMatchB = candidates.filter((x) => !condB!.test(x));
    if (matchA.length === 0 || nonMatchA.length === 0 || matchB.length === 0 || nonMatchB.length === 0) {
      return null;
    }

    const pickFromA = (arr: number[]): number | null => {
      if (arr.length === 0) return null;
      if (condA?.compoundInfo) {
        const { cond1: c1, cond2: c2 } = condA.compoundInfo;
        const c1Sub = arr.filter((x) => c1.test(x) && !c2.test(x));
        const c2Sub = arr.filter((x) => !c1.test(x) && c2.test(x));
        const subPools = [c1Sub, c2Sub, arr].filter((p) => p.length > 0);
        return sRng.pick(sRng.pick(subPools));
      }
      return sRng.pick(arr);
    };

    const targetCntB = direction === 'gte'
      ? Math.min(threshold, n - 1)
      : Math.min(threshold, 2, n - 1);

    const nums: number[] = [];
    if (targetCntB >= 2 && vBoth.length > 0 && vBOnly.length > 0 && vAOnly.length > 0) {
      nums.push(pickFromA(vBoth)!);
      nums.push(pickFromA(vBOnly)!);
      while (nums.length < targetCntB) {
        const el = pickFromA(sRng.next() < 0.5 ? vBOnly : vBoth);
        if (el === null) return null;
        nums.push(el);
      }
      nums.push(pickFromA(vAOnly)!);
      while (nums.length < n) {
        const el = pickFromA(vNeither.length > 0 ? vNeither : nonMatchB);
        if (el === null) return null;
        nums.push(el);
      }
    } else {
      for (let i = 0; i < targetCntB; i++) {
        const pool = i === 0 && vBOnly.length > 0 ? vBOnly : matchB;
        const el = pickFromA(pool);
        if (el === null) return null;
        nums.push(el);
      }
      const needA = Math.max(1, 2 - nums.filter((x) => condA!.test(x)).length);
      for (let i = 0; i < needA && nums.length < n; i++) {
        const el = pickFromA(vAOnly.length > 0 ? vAOnly : matchA);
        if (el === null) return null;
        nums.push(el);
      }
      while (nums.length < n) {
        const el = pickFromA(vNeither.length > 0 ? vNeither : nonMatchB);
        if (el === null) return null;
        nums.push(el);
      }
    }
    return sRng.shuffle(nums);
  };

  const tryLength = (n: number, requireStrict: boolean, maxAttempts: number): { input: string; expected: string } | null => {
    for (let att = 0; att < maxAttempts; att++) {
      const nums = sampleWithBuckets(n);
      if (!nums) continue;
      const expected = evaluateCandidate(nums, requireStrict);
      if (expected !== null) {
        return { input: formatInput(nums), expected };
      }
    }
    return null;
  };

  const preferredLens = sRng.shuffle([4, 5]).concat([3]);
  for (const n of preferredLens) {
    const res = tryLength(n, true, 80);
    if (res) return res;
  }
  const res6Strict = tryLength(6, true, 120);
  if (res6Strict) return res6Strict;

  for (const n of [...preferredLens, 6]) {
    const res = tryLength(n, false, 100);
    if (res) return res;
  }

  return { input: fallbackTest.input, expected: fallbackTest.expected };
}

interface L3BoundaryMutant {
  id: string;
  place: 'a' | 'b';
  op: BoundaryCompOp;
  mutatedOp: BoundaryCompOp;
  threshold: number;
  testMutated: (x: number) => boolean;
}

function extractL3CompareMutantsFromCond(cond: Condition | null, place: 'a' | 'b'): L3BoundaryMutant[] {
  if (!cond) return [];
  if (cond.compoundInfo) {
    const { connective, cond1, cond2 } = cond.compoundInfo;
    const res: L3BoundaryMutant[] = [];
    const a1 = extractCompareAtomFromCond(cond1);
    if (a1) {
      const mOp = flipBoundaryCompOp(a1.op);
      res.push({
        id: `${place}.0`,
        place,
        op: a1.op,
        mutatedOp: mOp,
        threshold: a1.threshold,
        testMutated: (x: number) => {
          const v1 = evalBoundaryCompOp(x, mOp, a1.threshold);
          return connective === 'or' ? v1 || cond2.test(x) : v1 && cond2.test(x);
        },
      });
    }
    const a2 = extractCompareAtomFromCond(cond2);
    if (a2) {
      const mOp = flipBoundaryCompOp(a2.op);
      res.push({
        id: `${place}.1`,
        place,
        op: a2.op,
        mutatedOp: mOp,
        threshold: a2.threshold,
        testMutated: (x: number) => {
          const v2 = evalBoundaryCompOp(x, mOp, a2.threshold);
          return connective === 'or' ? cond1.test(x) || v2 : cond1.test(x) && v2;
        },
      });
    }
    return res;
  }

  const a = extractCompareAtomFromCond(cond);
  if (!a) return [];
  const mOp = flipBoundaryCompOp(a.op);
  return [
    {
      id: place,
      place,
      op: a.op,
      mutatedOp: mOp,
      threshold: a.threshold,
      testMutated: (x: number) => evalBoundaryCompOp(x, mOp, a.threshold),
    },
  ];
}

function applyL3BoundaryImplanting(
  LIMIT: number,
  NMAX: number,
  isIntegerMode: boolean,
  agg: 'avg' | 'sum' | 'count' | 'max' | 'min',
  scheme: 'A' | 'B',
  threshold: number,
  direction: 'gte' | 'lte',
  condA: Condition | null,
  condB: Condition | null,
  tests: { input: string; expected: string; nums: number[] }[],
  outputMode: 'two' | 'one' | 'pair',
  loopKind: 'for' | 'while'
): { input: string; expected: string; nums: number[] }[] {
  const minAllowed = isIntegerMode ? -LIMIT : 1;
  const maxAllowed = LIMIT;

  const allMutants: L3BoundaryMutant[] = [
    ...extractL3CompareMutantsFromCond(condA, 'a'),
    ...extractL3CompareMutantsFromCond(condB, 'b'),
  ];

  const nonEquivMutants = allMutants.filter((m) => {
    const T = m.threshold;
    if (T < minAllowed || T > maxAllowed || T === 0) return false;
    const origCond = m.place === 'a' ? condA : condB;
    if (!origCond) return false;
    return origCond.test(T) !== m.testMutated(T);
  });

  if (nonEquivMutants.length === 0) return tests;

  const basePredA = condA ? condA.test : () => true;
  const basePredB = condB ? condB.test : () => true;
  const baseKOp: BoundaryCompOp = direction === 'gte' ? '>=' : '<=';

  const evalSingleL3 = (
    nums: number[],
    predA: (x: number) => boolean,
    predB: (x: number) => boolean,
    activeKOp: BoundaryCompOp
  ): string => {
    if (outputMode === 'pair') {
      let found = false;
      let bestVal = 0;
      let bestIdx = 0;
      for (let i = 0; i < nums.length; i++) {
        const x = nums[i];
        if (predA(x)) {
          if (!found || (agg === 'max' ? x > bestVal : x < bestVal)) {
            bestVal = x;
            bestIdx = i + 1;
            found = true;
          }
        }
      }
      return found ? `${bestVal}\n${bestIdx}` : '__INVALID__';
    }

    if (outputMode === 'one') {
      let found = false;
      let best = 0;
      for (let i = 0; i < nums.length; i++) {
        const x = nums[i];
        if (predA(x)) {
          if (!found || (agg === 'max' ? x > best : x < best)) {
            best = x;
            found = true;
          }
        }
      }
      return found ? String(best) : 'NO';
    }

    let line1 = '';
    if (scheme === 'A') {
      if (agg === 'avg') {
        let sum = 0;
        for (let i = 0; i < nums.length; i++) sum += nums[i];
        const avg10 = Math.floor((10 * sum + Math.floor(nums.length / 2)) / nums.length);
        line1 = `${Math.floor(avg10 / 10)}.${Math.abs(avg10 % 10)}`;
      } else if (agg === 'sum') {
        let sum = 0;
        for (let i = 0; i < nums.length; i++) sum += nums[i];
        line1 = String(sum);
      } else if (agg === 'max') {
        let best = nums[0];
        for (let i = 1; i < nums.length; i++) if (nums[i] > best) best = nums[i];
        line1 = String(best);
      } else {
        let best = nums[0];
        for (let i = 1; i < nums.length; i++) if (nums[i] < best) best = nums[i];
        line1 = String(best);
      }
    } else {
      let sum = 0;
      let cnt = 0;
      let best = 0;
      let found = false;
      for (let i = 0; i < nums.length; i++) {
        const x = nums[i];
        if (predA(x)) {
          cnt++;
          sum += x;
          if (!found || (agg === 'max' ? x > best : x < best)) {
            best = x;
            found = true;
          }
        }
      }
      if (agg === 'sum') line1 = String(sum);
      else if (agg === 'count') line1 = String(cnt);
      else if (agg === 'max') line1 = found ? String(best) : String(isIntegerMode ? -LIMIT - 1 : 0);
      else line1 = found ? String(best) : String(LIMIT + 1);
    }

    let cntB = 0;
    for (let i = 0; i < nums.length; i++) if (predB(nums[i])) cntB++;
    const yes = evalBoundaryCompOp(cntB, activeKOp, threshold);
    return `${line1}\n${yes ? 'YES' : 'NO'}`;
  };

  const evalL3 = (
    suiteNums: number[][],
    mut?: L3BoundaryMutant,
    opts?: {
      predAOverride?: (x: number) => boolean;
      predBOverride?: (x: number) => boolean;
      kOpOverride?: BoundaryCompOp;
    }
  ): string[] => {
    const predA = opts?.predAOverride ?? (mut?.place === 'a' ? mut.testMutated : basePredA);
    const predB = opts?.predBOverride ?? (mut?.place === 'b' ? mut.testMutated : basePredB);
    const activeKOp: BoundaryCompOp = opts?.kOpOverride ?? baseKOp;
    return suiteNums.map((nums) => evalSingleL3(nums, predA, predB, activeKOp));
  };

  const origNums = tests.map((t) => [...t.nums]);
  const origExp = evalL3(origNums);

  const hasIndist = nonEquivMutants.some((m) => sameBoundaryOutputs(origExp, evalL3(origNums, m)));
  if (!hasIndist) return tests;

  const extraSeed = `${origNums.map((n) => n.join(',')).join('|')}|${LIMIT}|${NMAX}|${agg}|${scheme}|${outputMode}|${loopKind}|${condA?.py ?? ''}|${condB?.py ?? ''}|${threshold}|${direction}-boundary-l3`;
  const extraRng = makeRng(hashSeed(extraSeed));

  const origFlat = origNums.flat();
  const origHasNeg = origFlat.some((x) => x < 0);

  // Precompute V0 checks
  const origV0ADiffers =
    condA !== null && !sameBoundaryOutputs(origExp, evalL3(origNums, undefined, { predAOverride: () => true }));
  const origV0BDiffers =
    outputMode === 'two' &&
    scheme === 'A' &&
    condB !== null &&
    !sameBoundaryOutputs(origExp, evalL3(origNums, undefined, { predBOverride: () => true }));

  // Precompute compound Venn / V1 / V2 / V3 / V4 invariants
  const compCond = condA?.compoundInfo ? condA : condB?.compoundInfo ? condB : null;
  const compPlace: 'a' | 'b' | null = condA?.compoundInfo ? 'a' : condB?.compoundInfo ? 'b' : null;
  const compInfo = compCond?.compoundInfo ?? null;
  const compC1 = compInfo?.cond1 ?? null;
  const compC2 = compInfo?.cond2 ?? null;
  const compConn = compInfo?.connective ?? null;

  const origCompVenn = compInfo
    ? {
        hasAOnly: origFlat.some((x) => compC1!.test(x) && !compC2!.test(x)),
        hasBOnly: origFlat.some((x) => !compC1!.test(x) && compC2!.test(x)),
        hasBoth: origFlat.some((x) => compC1!.test(x) && compC2!.test(x)),
        hasNeither: origFlat.some((x) => !compC1!.test(x) && !compC2!.test(x)),
        hasNegMatchOrNon:
          isIntegerMode &&
          ((compC1!.diagFamily ?? compC1!.family) === 'ends_digit' ||
            (compC2!.diagFamily ?? compC2!.family) === 'ends_digit') &&
          (origFlat.some((x) => x < 0 && compCond!.test(x)) || origFlat.some((x) => x < 0 && !compCond!.test(x))),
      }
    : null;

  const evalCompVariant = (suiteNums: number[][], pred: (x: number) => boolean): string[] =>
    compPlace === 'a'
      ? evalL3(suiteNums, undefined, { predAOverride: pred })
      : evalL3(suiteNums, undefined, { predBOverride: pred });

  const origV1Differs = compInfo ? !sameBoundaryOutputs(origExp, evalCompVariant(origNums, compC1!.test)) : false;
  const origV2Differs = compInfo ? !sameBoundaryOutputs(origExp, evalCompVariant(origNums, compC2!.test)) : false;
  const origAndDiffers =
    compInfo && compConn === 'or'
      ? !sameBoundaryOutputs(origExp, evalCompVariant(origNums, (x) => compC1!.test(x) && compC2!.test(x)))
      : false;

  const evalLine2Flags = (suiteNums: number[][], predB: (x: number) => boolean): boolean[] =>
    suiteNums.map((nums) => {
      let cnt = 0;
      for (let i = 0; i < nums.length; i++) if (predB(nums[i])) cnt++;
      return direction === 'gte' ? cnt >= threshold : cnt <= threshold;
    });

  const origLine2V1Diff =
    outputMode === 'two' && scheme === 'A' && compInfo
      ? evalLine2Flags(origNums, compC1!.test).some((v, i) => v !== evalLine2Flags(origNums, compCond!.test)[i])
      : false;
  const origLine2V2Diff =
    outputMode === 'two' && scheme === 'A' && compInfo
      ? evalLine2Flags(origNums, compC2!.test).some((v, i) => v !== evalLine2Flags(origNums, compCond!.test)[i])
      : false;

  const catchesOrNoParensL3 = (suiteNums: number[][], expArr: string[]): boolean => {
    if (!compC1 || !compC2 || compConn !== 'or' || (agg !== 'max' && agg !== 'min')) return true;
    const isMax = agg === 'max';
    return suiteNums.some((nums, idx) => {
      const expFirst = expArr[idx].split('\n')[0];
      if (expFirst === 'NO') return false;
      let res = isMax ? (isIntegerMode ? -LIMIT - 1 : 0) : LIMIT + 1;
      for (let i = 0; i < nums.length; i++) {
        const x = nums[i];
        if (compC1.test(x) || (compC2.test(x) && (isMax ? x > res : x < res))) {
          res = x;
        }
      }
      return String(res) !== expFirst;
    });
  };
  const origNeedsV4 =
    compPlace === 'a' && compConn === 'or' && (agg === 'max' || agg === 'min') && catchesOrNoParensL3(origNums, origExp);

  // Output-mode specific role baselines
  const origSingleRoles =
    outputMode === 'one'
      ? origNums.map((nums) => {
          const c = nums.filter(condA!.test).length;
          return c === 0 ? 0 : c === 1 ? 1 : 2;
        })
      : [];
  const origSingleAllTrap =
    outputMode === 'one' &&
    origNums.every((nums) => {
      const sub = nums.filter(condA!.test);
      if (sub.length === 0) return true;
      const g = agg === 'max' ? Math.max(...nums) : Math.min(...nums);
      const e = agg === 'max' ? Math.max(...sub) : Math.min(...sub);
      return e !== g;
    });
  const origSingleHasSpecial =
    outputMode === 'one' &&
    isIntegerMode &&
    origNums.some((nums) => {
      const sub = nums.filter(condA!.test);
      return sub.length > 0 && (agg === 'max' ? sub.every((x) => x < 0) : sub.every((x) => x > 0));
    });

  const analyzeIndexTest = (nums: number[]) => {
    let found = false;
    let bestVal = 0;
    let bestIdx = 0;
    for (let i = 0; i < nums.length; i++) {
      const x = nums[i];
      if (condA!.test(x)) {
        if (!found || (agg === 'max' ? x > bestVal : x < bestVal)) {
          bestVal = x;
          bestIdx = i + 1;
          found = true;
        }
      }
    }
    const idxBest: number[] = [];
    if (found) {
      for (let i = 0; i < nums.length; i++) {
        if (nums[i] === bestVal) idxBest.push(i + 1);
      }
    }
    let hasLater = false;
    if (found) {
      for (let i = bestIdx; i < nums.length; i++) {
        if (condA!.test(nums[i])) {
          hasLater = true;
          break;
        }
      }
    }
    const isDupMax = idxBest.length >= 2 && idxBest[1] >= idxBest[0] + 2;
    return { found, bestVal, bestIdx, idxBest, hasLater, isDupMax };
  };

  const origIndexRoles =
    outputMode === 'pair'
      ? origNums.map((nums) => {
          const info = analyzeIndexTest(nums);
          if (info.isDupMax) return 'dupMax' as const;
          if (info.bestIdx === 1) return 'firstPos' as const;
          if (info.bestIdx === nums.length) return 'lastPos' as const;
          return 'laterSuitable' as const;
        })
      : [];

  // Flag invariants
  const evalTrapDiffForTest = (nums: number[]): boolean => {
    const bNums = nums.filter(condB!.test);
    if (bNums.length === 0) return true;
    let line1 = '';
    if (scheme === 'A') {
      if (agg === 'avg') {
        const s = nums.reduce((a, b) => a + b, 0);
        const a10 = Math.floor((10 * s + Math.floor(nums.length / 2)) / nums.length);
        line1 = `${Math.floor(a10 / 10)}.${Math.abs(a10 % 10)}`;
      } else if (agg === 'sum') line1 = String(nums.reduce((a, b) => a + b, 0));
      else if (agg === 'max') line1 = String(Math.max(...nums));
      else line1 = String(Math.min(...nums));
    } else {
      const aNums = nums.filter(condA!.test);
      if (agg === 'sum') line1 = String(aNums.reduce((a, b) => a + b, 0));
      else if (agg === 'count') line1 = String(aNums.length);
      else if (agg === 'max') line1 = aNums.length === 0 ? String(isIntegerMode ? -LIMIT - 1 : 0) : String(Math.max(...aNums));
      else line1 = aNums.length === 0 ? String(LIMIT + 1) : String(Math.min(...aNums));
    }
    let trapLine1 = '';
    if (agg === 'avg') {
      const sB = bNums.reduce((a, b) => a + b, 0);
      const a10B = Math.floor((10 * sB + Math.floor(bNums.length / 2)) / bNums.length);
      trapLine1 = `${Math.floor(a10B / 10)}.${Math.abs(a10B % 10)}`;
    } else if (agg === 'sum') trapLine1 = String(bNums.reduce((a, b) => a + b, 0));
    else if (agg === 'count') trapLine1 = String(bNums.length);
    else if (agg === 'max') trapLine1 = String(Math.max(...bNums));
    else trapLine1 = String(Math.min(...bNums));
    return line1 !== trapLine1;
  };

  const origCnts = outputMode === 'two' ? origNums.map((n) => n.filter(condB!.test).length) : [];
  const origRequiredCnts =
    outputMode === 'two'
      ? [threshold, threshold > 1 ? threshold - 1 : -1, 0, threshold + 1].filter(
          (v) => v >= 0 && origCnts.includes(v)
        )
      : [];
  const origHasYes = outputMode === 'two' && origExp.some((e) => e.endsWith('YES'));
  const origHasNo = outputMode === 'two' && origExp.some((e) => e.endsWith('NO'));
  const origTrapCount = outputMode === 'two' ? origNums.filter(evalTrapDiffForTest).length : 0;
  const origNZTrapCount =
    outputMode === 'two' ? origNums.filter((n) => n.some(condB!.test) && evalTrapDiffForTest(n)).length : 0;
  const origAllNZTrap =
    outputMode === 'two' && origNums.every((n) => !n.some(condB!.test) || evalTrapDiffForTest(n));
  const origSchemeBNonEmptyMaxMin =
    outputMode === 'two' && scheme === 'B' && (agg === 'max' || agg === 'min') && origNums.every((n) => n.some(condA!.test));
  const origCatchesC =
    outputMode === 'two' &&
    !sameBoundaryOutputs(origExp, evalL3(origNums, undefined, { kOpOverride: direction === 'gte' ? '>' : '<' }));

  const minLen = outputMode === 'pair' ? 3 : 2;
  const mutantById = new Map(nonEquivMutants.map((mm) => [mm.id, mm]));

  let curNums = origNums.map((n) => [...n]);
  let curExp = [...origExp];
  let curCnts = [...origCnts];
  let curTraps = outputMode === 'two' ? curNums.map(evalTrapDiffForTest) : [];
  const curV0A = origV0ADiffers ? evalL3(curNums, undefined, { predAOverride: () => true }) : [];
  const curV0B = origV0BDiffers ? evalL3(curNums, undefined, { predBOverride: () => true }) : [];
  const curV1 = origV1Differs ? evalCompVariant(curNums, compC1!.test) : [];
  const curV2 = origV2Differs ? evalCompVariant(curNums, compC2!.test) : [];
  const curAnd = origAndDiffers ? evalCompVariant(curNums, (x) => compC1!.test(x) && compC2!.test(x)) : [];
  const curCatchC = origCatchesC ? evalL3(curNums, undefined, { kOpOverride: direction === 'gte' ? '>' : '<' }) : [];
  const curMutCache = new Map<string, string[]>();

  const caughtIds = new Set<string>();
  let replPoolCache: number[] | null = null;

  const getReplPool = (): number[] => {
    if (replPoolCache) return replPoolCache;
    const buckets: number[][] = Array.from({ length: 32 }, () => []);
    const hasB = condB !== null;
    const hasA = condA !== null;
    const hasC1 = compC1 !== null;
    const hasC2 = compC2 !== null;
    for (let x = minAllowed; x <= maxAllowed; x++) {
      if (x === 0) continue;
      let bKey = x < 0 ? 4 : 0;
      if (hasB && condB!.test(x)) bKey |= 1;
      if (hasA && condA!.test(x)) bKey |= 2;
      if (hasC1 && compC1!.test(x)) bKey |= 8;
      if (hasC2 && compC2!.test(x)) bKey |= 16;
      buckets[bKey].push(x);
    }
    const picked: number[] = [];
    const seen = new Set<number>();
    for (let b = 0; b < 32; b++) {
      const arr = buckets[b];
      if (arr.length === 0) continue;
      const choices = [arr[0], arr[Math.floor(arr.length / 2)], arr[arr.length - 1], extraRng.pick(arr)];
      for (const c of choices) {
        if (!seen.has(c)) {
          seen.add(c);
          picked.push(c);
        }
      }
    }
    replPoolCache = picked;
    return picked;
  };

  // Process Part A ('a') before Part B ('b')
  const orderedMutants = [
    ...nonEquivMutants.filter((m) => m.place === 'a'),
    ...nonEquivMutants.filter((m) => m.place === 'b'),
  ];

  for (const m of orderedMutants) {
    const mPredA = m.place === 'a' ? m.testMutated : basePredA;
    const mPredB = m.place === 'b' ? m.testMutated : basePredB;
    const curMut = curNums.map((nums) => evalSingleL3(nums, mPredA, mPredB, baseKOp));
    if (!sameBoundaryOutputs(curExp, curMut)) {
      caughtIds.add(m.id);
      curMutCache.set(m.id, curMut);
      continue;
    }

    const T = m.threshold;
    let fixed = false;

    const tryCand = (tIdx: number, newNums: number[]): boolean => {
      if (newNums.length < minLen || newNums.length > NMAX) return false;
      for (let i = 0; i < newNums.length; i++) {
        const x = newNums[i];
        if (!Number.isInteger(x) || x === 0 || x < minAllowed || x > maxAllowed) return false;
      }
      if (outputMode === 'two' && scheme === 'A' && agg === 'avg') {
        let s = 0;
        for (let i = 0; i < newNums.length; i++) s += newNums[i];
        if (Math.abs(20 * s) % (2 * newNums.length) === newNums.length) return false;
      }

      // Single-test check first (fastest rejection)
      const newExpSingle = evalSingleL3(newNums, basePredA, basePredB, baseKOp);
      if (newExpSingle === '__INVALID__') return false;
      const newMutSingle = evalSingleL3(newNums, mPredA, mPredB, baseKOp);
      if (newExpSingle === newMutSingle) return false;

      // Single-test role checks
      if (outputMode === 'one') {
        const sub = newNums.filter(condA!.test);
        const roleBucket = sub.length === 0 ? 0 : sub.length === 1 ? 1 : 2;
        if (roleBucket !== origSingleRoles[tIdx]) return false;
        if (origSingleAllTrap && sub.length >= 1) {
          const g = agg === 'max' ? Math.max(...newNums) : Math.min(...newNums);
          const e = agg === 'max' ? Math.max(...sub) : Math.min(...sub);
          if (e === g) return false;
        }
      } else if (outputMode === 'pair') {
        const info = analyzeIndexTest(newNums);
        if (!info.found) return false;
        const role = origIndexRoles[tIdx];
        if (role === 'dupMax') {
          if (!info.isDupMax) return false;
        } else {
          if (info.idxBest.length !== 1) return false;
          if (role === 'firstPos' && info.bestIdx !== 1) return false;
          if (role === 'lastPos' && info.bestIdx !== newNums.length) return false;
          if (role === 'laterSuitable' && !info.hasLater) return false;
        }
      } else {
        let newCntB = 0;
        for (let i = 0; i < newNums.length; i++) if (condB!.test(newNums[i])) newCntB++;
        for (const reqV of origRequiredCnts) {
          let hasReq = newCntB === reqV;
          if (!hasReq) {
            for (let j = 0; j < 5; j++) {
              if (j !== tIdx && curCnts[j] === reqV) {
                hasReq = true;
                break;
              }
            }
          }
          if (!hasReq) return false;
        }
        if (origAllNZTrap && newCntB > 0 && !evalTrapDiffForTest(newNums)) return false;
        if (origSchemeBNonEmptyMaxMin && !newNums.some(condA!.test)) return false;
      }

      const cand = curNums.map((a, idx) => (idx === tIdx ? newNums : a));
      const candExp = curExp.map((v, idx) => (idx === tIdx ? newExpSingle : v));

      if (origHasNeg) {
        let hasNeg = false;
        outerNeg: for (let j = 0; j < 5; j++) {
          const arr = cand[j];
          for (let i = 0; i < arr.length; i++) {
            if (arr[i] < 0) { hasNeg = true; break outerNeg; }
          }
        }
        if (!hasNeg) return false;
      }

      if (origV0ADiffers) {
        const v0Single = evalSingleL3(newNums, () => true, basePredB, baseKOp);
        const candV0 = curV0A.map((v, idx) => (idx === tIdx ? v0Single : v));
        if (sameBoundaryOutputs(candExp, candV0)) return false;
      }
      if (origV0BDiffers) {
        const v0Single = evalSingleL3(newNums, basePredA, () => true, baseKOp);
        const candV0 = curV0B.map((v, idx) => (idx === tIdx ? v0Single : v));
        if (sameBoundaryOutputs(candExp, candV0)) return false;
      }

      if (compInfo && origCompVenn) {
        let hA = false, hB = false, hBoth = false, hNeither = false, hNeg = false;
        for (let j = 0; j < 5; j++) {
          const arr = cand[j];
          for (let i = 0; i < arr.length; i++) {
            const x = arr[i];
            const c1 = compC1!.test(x);
            const c2 = compC2!.test(x);
            if (c1 && !c2) hA = true;
            else if (!c1 && c2) hB = true;
            else if (c1 && c2) hBoth = true;
            else hNeither = true;
            if (x < 0 && origCompVenn.hasNegMatchOrNon) {
              const cc = compCond!.test(x);
              if (cc || !cc) hNeg = true;
            }
          }
        }
        if (origCompVenn.hasAOnly && !hA) return false;
        if (origCompVenn.hasBOnly && !hB) return false;
        if (origCompVenn.hasBoth && !hBoth) return false;
        if (origCompVenn.hasNeither && !hNeither) return false;
        if (origCompVenn.hasNegMatchOrNon && !hNeg) return false;

        if (origV1Differs) {
          const s1 = compPlace === 'a'
            ? evalSingleL3(newNums, compC1!.test, basePredB, baseKOp)
            : evalSingleL3(newNums, basePredA, compC1!.test, baseKOp);
          if (sameBoundaryOutputs(candExp, curV1.map((v, idx) => (idx === tIdx ? s1 : v)))) return false;
        }
        if (origV2Differs) {
          const s2 = compPlace === 'a'
            ? evalSingleL3(newNums, compC2!.test, basePredB, baseKOp)
            : evalSingleL3(newNums, basePredA, compC2!.test, baseKOp);
          if (sameBoundaryOutputs(candExp, curV2.map((v, idx) => (idx === tIdx ? s2 : v)))) return false;
        }
        if (origAndDiffers) {
          const andPred = (x: number) => compC1!.test(x) && compC2!.test(x);
          const sA = compPlace === 'a'
            ? evalSingleL3(newNums, andPred, basePredB, baseKOp)
            : evalSingleL3(newNums, basePredA, andPred, baseKOp);
          if (sameBoundaryOutputs(candExp, curAnd.map((v, idx) => (idx === tIdx ? sA : v)))) return false;
        }
        if (origLine2V1Diff) {
          const f1 = evalLine2Flags(cand, compC1!.test);
          const fFull = evalLine2Flags(cand, compCond!.test);
          if (!f1.some((v, i) => v !== fFull[i])) return false;
        }
        if (origLine2V2Diff) {
          const f2 = evalLine2Flags(cand, compC2!.test);
          const fFull = evalLine2Flags(cand, compCond!.test);
          if (!f2.some((v, i) => v !== fFull[i])) return false;
        }
        if (origNeedsV4 && !catchesOrNoParensL3(cand, candExp)) return false;
      }

      if (outputMode === 'one' && origSingleHasSpecial) {
        const okSpecial = cand.some((nums) => {
          const sub = nums.filter(condA!.test);
          return sub.length > 0 && (agg === 'max' ? sub.every((x) => x < 0) : sub.every((x) => x > 0));
        });
        if (!okSpecial) return false;
      }

      let newTrapBool = false;
      if (outputMode === 'two') {
        if (origHasYes && !candExp.some((e) => e.endsWith('YES'))) return false;
        if (origHasNo && !candExp.some((e) => e.endsWith('NO'))) return false;
        newTrapBool = evalTrapDiffForTest(newNums);
        let tCount = 0;
        let nzTCount = 0;
        for (let j = 0; j < 5; j++) {
          const isTrap = j === tIdx ? newTrapBool : curTraps[j];
          if (isTrap) {
            tCount++;
            if (cand[j].some(condB!.test)) nzTCount++;
          }
        }
        if (tCount < Math.min(3, origTrapCount)) return false;
        if (nzTCount < Math.min(2, origNZTrapCount)) return false;
        if (origCatchesC) {
          const sC = evalSingleL3(newNums, basePredA, basePredB, direction === 'gte' ? '>' : '<');
          if (sameBoundaryOutputs(candExp, curCatchC.map((v, idx) => (idx === tIdx ? sC : v)))) return false;
        }
      }

      const prevUpdatedMuts: Array<[string, string[]]> = [];
      for (const id of caughtIds) {
        const pm = mutantById.get(id);
        if (pm) {
          const pmPredA = pm.place === 'a' ? pm.testMutated : basePredA;
          const pmPredB = pm.place === 'b' ? pm.testMutated : basePredB;
          const prevArr = curMutCache.get(id)!;
          const sPm = evalSingleL3(newNums, pmPredA, pmPredB, baseKOp);
          const nextArr = prevArr.map((v, idx) => (idx === tIdx ? sPm : v));
          if (sameBoundaryOutputs(candExp, nextArr)) return false;
          prevUpdatedMuts.push([id, nextArr]);
        }
      }

      // Commit accepted candidate & update caches
      curNums = cand;
      curExp = candExp;
      if (outputMode === 'two') {
        let newCntB = 0;
        for (let i = 0; i < newNums.length; i++) if (condB!.test(newNums[i])) newCntB++;
        curCnts[tIdx] = newCntB;
        curTraps[tIdx] = newTrapBool;
      }
      if (origV0ADiffers) curV0A[tIdx] = evalSingleL3(newNums, () => true, basePredB, baseKOp);
      if (origV0BDiffers) curV0B[tIdx] = evalSingleL3(newNums, basePredA, () => true, baseKOp);
      if (origV1Differs) {
        curV1[tIdx] = compPlace === 'a'
          ? evalSingleL3(newNums, compC1!.test, basePredB, baseKOp)
          : evalSingleL3(newNums, basePredA, compC1!.test, baseKOp);
      }
      if (origV2Differs) {
        curV2[tIdx] = compPlace === 'a'
          ? evalSingleL3(newNums, compC2!.test, basePredB, baseKOp)
          : evalSingleL3(newNums, basePredA, compC2!.test, baseKOp);
      }
      if (origAndDiffers) {
        const andPred = (x: number) => compC1!.test(x) && compC2!.test(x);
        curAnd[tIdx] = compPlace === 'a'
          ? evalSingleL3(newNums, andPred, basePredB, baseKOp)
          : evalSingleL3(newNums, basePredA, andPred, baseKOp);
      }
      if (origCatchesC) curCatchC[tIdx] = evalSingleL3(newNums, basePredA, basePredB, direction === 'gte' ? '>' : '<');
      for (const [id, arr] of prevUpdatedMuts) curMutCache.set(id, arr);
      curMutCache.set(m.id, curMut.map((v, idx) => (idx === tIdx ? newMutSingle : v)));
      caughtIds.add(m.id);
      fixed = true;
      return true;
    };

    // Pass 1: 1-element replacement with T across tests 2..5 (indices 1..4)
    for (const tIdx of [1, 2, 3, 4]) {
      const nums = curNums[tIdx];
      for (let pos = 0; pos < nums.length; pos++) {
        if (nums[pos] === T) continue;
        const cand = [...nums];
        cand[pos] = T;
        if (tryCand(tIdx, cand)) break;
      }
      if (fixed) break;
    }

    // Pass 2: append T at the end across tests 2..5
    if (!fixed) {
      for (const tIdx of [1, 2, 3, 4]) {
        const nums = curNums[tIdx];
        if (nums.length + 1 > NMAX) continue;
        if (tryCand(tIdx, [...nums, T])) break;
      }
    }

    // Pass 2.5 (Part A max/min): place T and neutralize up to 2 extreme blockers in one test in 2..5
    if (!fixed && m.place === 'a' && condA && (agg === 'max' || agg === 'min')) {
      const pool = getReplPool();
      const nonACandidates = pool.filter((v) => !condA.test(v));
      if (nonACandidates.length > 0) {
        for (const tIdx of [1, 2, 3, 4]) {
          const nums = curNums[tIdx];
          const blockers: number[] = [];
          for (let i = 0; i < nums.length; i++) {
            const x = nums[i];
            if (condA.test(x) && (agg === 'max' ? x > T : x < T)) blockers.push(i);
          }
          if (blockers.length >= 1 && blockers.length <= 3) {
            const pickNeutral = (origVal: number): number[] => {
              if (!condB) return nonACandidates.slice(0, 3);
              const wantB = condB.test(origVal);
              const sameB = nonACandidates.filter((v) => condB.test(v) === wantB);
              return (sameB.length > 0 ? sameB : nonACandidates).slice(0, 3);
            };
            // Case 1: put T into blockers[0] and neutralize remaining blockers
            if (blockers.length <= 3) {
              const bRest = blockers.slice(1);
              if (bRest.length === 1) {
                for (const r1 of pickNeutral(nums[bRest[0]])) {
                  const cand = [...nums];
                  cand[blockers[0]] = T;
                  cand[bRest[0]] = r1;
                  if (tryCand(tIdx, cand)) break;
                }
              } else if (bRest.length === 2) {
                for (const r1 of pickNeutral(nums[bRest[0]])) {
                  for (const r2 of pickNeutral(nums[bRest[1]])) {
                    const cand = [...nums];
                    cand[blockers[0]] = T;
                    cand[bRest[0]] = r1;
                    cand[bRest[1]] = r2;
                    if (tryCand(tIdx, cand)) break;
                  }
                  if (fixed) break;
                }
              }
            }
            // Case 2: neutralize ALL blockers (if <= 2) and put T in another slot or append
            if (!fixed && blockers.length <= 2) {
              const altPos = nums.findIndex((_, idx) => !blockers.includes(idx) && nums[idx] !== T);
              if (blockers.length === 1 && altPos !== -1) {
                for (const r1 of pickNeutral(nums[blockers[0]])) {
                  const cand = [...nums];
                  cand[blockers[0]] = r1;
                  cand[altPos] = T;
                  if (tryCand(tIdx, cand)) break;
                }
              } else if (blockers.length === 2 && altPos !== -1) {
                for (const r1 of pickNeutral(nums[blockers[0]])) {
                  for (const r2 of pickNeutral(nums[blockers[1]])) {
                    const cand = [...nums];
                    cand[blockers[0]] = r1;
                    cand[blockers[1]] = r2;
                    cand[altPos] = T;
                    if (tryCand(tIdx, cand)) break;
                  }
                  if (fixed) break;
                }
              }
            }
          }
          if (fixed) break;
        }
      }
    }

    // Pass 3 (Part B only): up to 2 replacements on one test in 2..5 to reach boundary cntB
    if (!fixed && m.place === 'b' && condB) {
      const tMatchesB = condB.test(T) ? 1 : 0;
      const neededCntB = tMatchesB === 1
        ? (direction === 'gte' ? threshold : threshold + 1)
        : (direction === 'gte' ? threshold - 1 : threshold);
      const pool = getReplPool();
      const bMatchesCache = pool.map((v) => (condB.test(v) ? 1 : 0));

      for (const tIdx of [1, 2, 3, 4]) {
        const nums = curNums[tIdx];
        const baseCntB = nums.reduce((acc, x) => acc + (condB.test(x) ? 1 : 0), 0);
        for (let pos1 = 0; pos1 < nums.length; pos1++) {
          if (nums[pos1] === T) continue;
          const cntAfterPos1 = baseCntB - (condB.test(nums[pos1]) ? 1 : 0) + tMatchesB;
          for (let pos2 = 0; pos2 < nums.length; pos2++) {
            if (pos2 === pos1) continue;
            const needReplB = neededCntB - (cntAfterPos1 - (condB.test(nums[pos2]) ? 1 : 0));
            if (needReplB !== 0 && needReplB !== 1) continue;
            for (let ri = 0; ri < pool.length; ri++) {
              if (bMatchesCache[ri] !== needReplB) continue;
              const cand = [...nums];
              cand[pos1] = T;
              cand[pos2] = pool[ri];
              if (tryCand(tIdx, cand)) break;
            }
            if (fixed) break;
          }
          if (fixed) break;
        }
        if (fixed) break;
      }
    }
  }

  return curNums.map((nums, idx) => {
    if (idx === 0) return tests[0];
    return {
      input: loopKind === 'while' ? `${nums.join('\n')}\n0` : `${nums.length}\n${nums.join('\n')}`,
      expected: curExp[idx],
      nums,
    };
  });
}

function buildTask16L3Data(
  LIMIT: number,
  NMAX: number,
  isIntegerMode: boolean,
  agg: 'avg' | 'sum' | 'count' | 'max' | 'min',
  scheme: 'A' | 'B',
  threshold: number,
  direction: 'gte' | 'lte',
  condA: Condition | null,
  condB: Condition | null,
  tests: { input: string; expected: string; nums: number[] }[],
  outputMode: 'two' | 'one' | 'pair',
  loopKind: 'for' | 'while'
): Task16Data {
  const shortSample = tests[0].nums.length > 6
    ? buildShortSampleL3(
        LIMIT,
        NMAX,
        isIntegerMode,
        agg,
        scheme,
        threshold,
        direction,
        condA,
        condB,
        outputMode,
        loopKind,
        tests[0]
      )
    : null;
  const sampleInput = shortSample ? shortSample.input : tests[0].input;
  const sampleOutput = shortSample ? shortSample.expected : tests[0].expected;

  tests = applyL3BoundaryImplanting(
    LIMIT,
    NMAX,
    isIntegerMode,
    agg,
    scheme,
    threshold,
    direction,
    condA,
    condB,
    tests,
    outputMode,
    loopKind
  );

  if (outputMode === 'pair') {
    const seqTypeStr = isIntegerMode ? 'целых' : 'натуральных';
    const limitStr = isIntegerMode ? `по модулю не превышающих ${LIMIT}` : `не превышающих ${LIMIT}`;
    const seqTypeAccStr = isIntegerMode ? 'целые числа' : 'натуральные числа';
    const limitStrWhile = isIntegerMode ? `по модулю не превышающие ${LIMIT}` : `не превышающие ${LIMIT}`;
    const aggStr = getAggStr(agg as 'max' | 'min', condA!);

    const inputStr = loopKind === 'for'
      ? `Программа получает на вход число N (1 ≤ N ≤ ${NMAX}), затем N ${seqTypeStr} чисел, ${limitStr}, каждое с новой строки.`
      : `Программа получает на вход ${seqTypeAccStr}, ${limitStrWhile}, каждое с новой строки. ` +
        `Количество чисел не превышает ${NMAX}, признак окончания последовательности — число 0 (в последовательность оно не входит).`;

    const statement =
      `Напишите программу, которая обрабатывает последовательность ${seqTypeStr} чисел.\n\n` +
      `${inputStr}\n\n` +
      `Программа должна вывести:\n` +
      `— в первой строке: ${aggStr} (гарантируется, что такое число в последовательности есть);\n` +
      `— во второй строке: его порядковый номер в последовательности. Элементы последовательности нумеруются начиная с единицы.\n\n` +
      `Если такое значение встречается несколько раз, программа должна вывести номер его первого вхождения.`;

    const varName = agg === 'max' ? 'mx' : 'mn';
    const idxName = agg === 'max' ? 'mx_idx' : 'mn_idx';
    const compOp = agg === 'max' ? '>' : '<';

    let pyCode = '';
    let pasCode = '';
    let cppCode = '';

    if (loopKind === 'for') {
      pyCode =
        `n = int(input())\n` +
        `found = False\n` +
        `${varName} = 0\n` +
        `${idxName} = 0\n` +
        `for i in range(1, n + 1):\n` +
        `    x = int(input())\n` +
        `    if ${condA!.py}:\n` +
        `        if not found or x ${compOp} ${varName}:\n` +
        `            ${varName} = x\n` +
        `            ${idxName} = i\n` +
        `            found = True\n` +
        `print(${varName})\n` +
        `print(${idxName})`;

      pasCode =
        `var n, i, x, ${varName}, ${idxName}: integer;\n` +
        `    found: boolean;\n` +
        `begin\n` +
        `  readln(n);\n` +
        `  found := false;\n` +
        `  ${varName} := 0;\n` +
        `  ${idxName} := 0;\n` +
        `  for i := 1 to n do\n` +
        `  begin\n` +
        `    readln(x);\n` +
        `    if ${condA!.pas} then\n` +
        `    begin\n` +
        `      if not found or (x ${compOp} ${varName}) then\n` +
        `      begin\n` +
        `        ${varName} := x;\n` +
        `        ${idxName} := i;\n` +
        `        found := true;\n` +
        `      end;\n` +
        `    end;\n` +
        `  end;\n` +
        `  writeln(${varName});\n` +
        `  writeln(${idxName});\n` +
        `end.`;

      cppCode =
        `#include <iostream>\n` +
        `using namespace std;\n\n` +
        `int main() {\n` +
        `    int n, x, ${varName} = 0, ${idxName} = 0;\n` +
        `    bool found = false;\n` +
        `    cin >> n;\n` +
        `    for (int i = 1; i <= n; i++) {\n` +
        `        cin >> x;\n` +
        `        if (${condA!.cpp}) {\n` +
        `            if (!found || x ${compOp} ${varName}) {\n` +
        `                ${varName} = x;\n` +
        `                ${idxName} = i;\n` +
        `                found = true;\n` +
        `            }\n` +
        `        }\n` +
        `    }\n` +
        `    cout << ${varName} << endl;\n` +
        `    cout << ${idxName} << endl;\n` +
        `    return 0;\n` +
        `}`;
    } else {
      pyCode =
        `x = int(input())\n` +
        `found = False\n` +
        `${varName} = 0\n` +
        `${idxName} = 0\n` +
        `i = 1\n` +
        `while x != 0:\n` +
        `    if ${condA!.py}:\n` +
        `        if not found or x ${compOp} ${varName}:\n` +
        `            ${varName} = x\n` +
        `            ${idxName} = i\n` +
        `            found = True\n` +
        `    i += 1\n` +
        `    x = int(input())\n` +
        `print(${varName})\n` +
        `print(${idxName})`;

      pasCode =
        `var x, i, ${varName}, ${idxName}: integer;\n` +
        `    found: boolean;\n` +
        `begin\n` +
        `  readln(x);\n` +
        `  found := false;\n` +
        `  ${varName} := 0;\n` +
        `  ${idxName} := 0;\n` +
        `  i := 1;\n` +
        `  while x <> 0 do\n` +
        `  begin\n` +
        `    if ${condA!.pas} then\n` +
        `    begin\n` +
        `      if not found or (x ${compOp} ${varName}) then\n` +
        `      begin\n` +
        `        ${varName} := x;\n` +
        `        ${idxName} := i;\n` +
        `        found := true;\n` +
        `      end;\n` +
        `    end;\n` +
        `    i := i + 1;\n` +
        `    readln(x);\n` +
        `  end;\n` +
        `  writeln(${varName});\n` +
        `  writeln(${idxName});\n` +
        `end.`;

      cppCode =
        `#include <iostream>\n` +
        `using namespace std;\n\n` +
        `int main() {\n` +
        `    int x, i = 1, ${varName} = 0, ${idxName} = 0;\n` +
        `    bool found = false;\n` +
        `    cin >> x;\n` +
        `    while (x != 0) {\n` +
        `        if (${condA!.cpp}) {\n` +
        `            if (!found || x ${compOp} ${varName}) {\n` +
        `                ${varName} = x;\n` +
        `                ${idxName} = i;\n` +
        `                found = true;\n` +
        `            }\n` +
        `        }\n` +
        `        i++;\n` +
        `        cin >> x;\n` +
        `    }\n` +
        `    cout << ${varName} << endl;\n` +
        `    cout << ${idxName} << endl;\n` +
        `    return 0;\n` +
        `}`;
    }

    const hint = loopKind === 'for'
      ? `Заведите переменные для хранения ${agg === 'max' ? 'максимума' : 'минимума'} и его порядкового номера (${idxName}), а также логический флаг found, изначально ложный.\n` +
        `Считывая числа по порядку (нумерация от 1 до N), при выполнении условия обновляйте ${agg === 'max' ? 'максимум' : 'минимум'} и его номер только при первом совпадении (found == False) или при строгом ${agg === 'max' ? 'увеличении' : 'уменьшении'} (x ${compOp} ${varName}).\n` +
        `ВАЖНО: использование нестрогого сравнения (${agg === 'max' ? '≥' : '≤'}) приведёт к сохранению номера последнего вхождения ${agg === 'max' ? 'максимума' : 'минимума'}, а не первого.`
      : `Заведите переменные для хранения ${agg === 'max' ? 'максимума' : 'минимума'}, его порядкового номера (${idxName}), счётчик позиции i (начиная с 1) и логический флаг found, изначально ложный.\n` +
        `Так как признаком окончания ввода служит ноль, считывайте числа в цикле while x != 0. Порядковый номер i увеличивается на 1 на каждом шаге цикла. Завершающий ноль в последовательность не входит и не обрабатывается.\n` +
        `При выполнении условия обновляйте ${agg === 'max' ? 'максимум' : 'минимум'} и его номер только при первом совпадении (found == False) или при строгом ${agg === 'max' ? 'увеличении' : 'уменьшении'} (x ${compOp} ${varName}).\n` +
        `ВАЖНО: использование нестрогого сравнения (${agg === 'max' ? '≥' : '≤'}) приведёт к сохранению номера последнего вхождения ${agg === 'max' ? 'максимума' : 'минимума'}, а не первого.`;

    const explanation = loopKind === 'for'
      ? `Алгоритм решения:\n` +
        `1. Считать количество элементов N.\n` +
        `2. Инициализировать переменные ${varName}, ${idxName} и логический флаг found = False.\n` +
        `3. В цикле от i = 1 до N считывать очередной элемент x.\n` +
        `4. Если x ${condA!.textSingular}:\n` +
        `   — Если found == False или x ${compOp} ${varName}, обновить значение (${varName} = x), номер (${idxName} = i) и установить found = True.\n` +
        `5. Вывести в первой строке ${varName}, во второй строке ${idxName}.\n\n` +
        `Разбор частых ошибок:\n` +
        `— Использование нестрогого сравнения (x ${agg === 'max' ? '≥' : '≤'} ${varName}): при равенстве значений номер перезапишется, и программа выведет номер ПОСЛЕДНЕГО вхождения ${agg === 'max' ? 'максимума' : 'минимума'}, а не первого.\n` +
        `— Вывод номера последнего подходящего элемента: если обновлять номер вне условия строгого ${agg === 'max' ? 'максимума' : 'минимума'} (или обновлять его при любом подходящем элементе), будет выведен номер последнего прочитанного числа, удовлетворяющего условию.\n` +
        `— Нумерация только подходящих элементов: номер i должен увеличиваться на каждом шаге цикла для ВСЕХ чисел последовательности, а не только для тех, что прошли проверку.`
      : `Алгоритм решения:\n` +
        `1. Инициализировать переменные ${varName}, ${idxName}, счётчик i = 1, логический флаг found = False и считать первое число x.\n` +
        `2. В цикле while x != 0 обрабатывать текущий элемент.\n` +
        `3. Если x ${condA!.textSingular}:\n` +
        `   — Если found == False или x ${compOp} ${varName}, обновить значение (${varName} = x), номер (${idxName} = i) и установить found = True.\n` +
        `4. Увеличить счётчик i на 1 и считать следующее число x в конце тела цикла.\n` +
        `5. Вывести в первой строке ${varName}, во второй строке ${idxName}.\n\n` +
        `Разбор частых ошибок:\n` +
        `— Использование нестрогого сравнения (x ${agg === 'max' ? '≥' : '≤'} ${varName}): при равенстве значений номер перезапишется, и программа выведет номер ПОСЛЕДНЕГО вхождения ${agg === 'max' ? 'максимума' : 'минимума'}, а не первого.\n` +
        `— Обработка завершающего нуля: ноль является признаком конца ввода и не должен влиять на результат или позицию.\n` +
        `— Увеличение счётчика i только для подходящих чисел: номер i должен увеличиваться на каждом шаге цикла для ВСЕХ чисел последовательности.`;

    const l3CompPair = condA?.compoundInfo;
    if (cppCode.includes('abs(')) {
      cppCode = cppCode.replace('#include <iostream>\n', '#include <iostream>\n#include <cstdlib>\n');
    }
    const hintWithCompound = l3CompPair?.connective === 'or'
      ? hint + '\nУсловия объединяются связкой «ИЛИ» (достаточно выполнения хотя бы одного из них). При использовании составного условия с «ИЛИ» в одном выражении с дополнительными проверками обязательно ставьте скобки вокруг части с or / ||.'
      : l3CompPair?.connective === 'and'
        ? hint + '\nОба условия отбора должны выполняться одновременно (логическая связка «И»).'
        : hint;
    const explanationWithCompound = l3CompPair?.connective === 'or'
      ? explanation + `\n— При связке «или» объединяйте оба условия в одном if с помощью or / ||, а при записи составного условия с x ${compOp} ${varName} в одном выражении заключайте часть с «или» в скобки (у and приоритет выше, чем у or).`
      : explanation;

    const l3Conds = l3CompPair ? [l3CompPair.cond1, l3CompPair.cond2] : [condA, condB].filter((c): c is Condition => Boolean(c));
    return {
      kind: loopKind,
      aggregation: agg,
      statement,
      sampleInput,
      sampleOutput,
      tests: tests.map((t) => ({ input: t.input, expected: t.expected })),
      solutionCode: {
        python: pyCode,
        pascal: pasCode,
        cpp: cppCode
      },
      hint: hintWithCompound,
      explanation: explanationWithCompound,
      meta: {
        families: l3Conds.map((c) => c.family),
        condFamilies: l3Conds.map((c) => c.diagFamily ?? c.family),
        connective: l3CompPair ? l3CompPair.connective : 'single',
        negatedFlags: l3Conds.map((c) => Boolean(c.negated)),
        ...(l3CompPair ? { compoundPairKind: l3CompPair.pairKind } : {}),
        outputShape: 'index',
        aggregation: agg,
        isIntegerMode,
      }
    };
  } else if (outputMode === 'one') {
    const seqTypeStr = isIntegerMode ? 'целых' : 'натуральных';
    const limitStr = isIntegerMode ? `по модулю не превышающих ${LIMIT}` : `не превышающих ${LIMIT}`;
    const seqTypeAccStr = isIntegerMode ? 'целые числа' : 'натуральные числа';
    const limitStrWhile = isIntegerMode ? `по модулю не превышающие ${LIMIT}` : `не превышающие ${LIMIT}`;
    const aggStr = getAggStr(agg as 'max' | 'min', condA!);

    const inputStr = loopKind === 'for'
      ? `Программа получает на вход число N (1 ≤ N ≤ ${NMAX}), затем N ${seqTypeStr} чисел, ${limitStr}, каждое с новой строки.`
      : `Программа получает на вход ${seqTypeAccStr}, ${limitStrWhile}, каждое с новой строки. ` +
        `Количество чисел не превышает ${NMAX}, признак окончания последовательности — число 0 (в последовательность оно не входит).`;

    const statement =
      `Напишите программу, которая обрабатывает последовательность ${seqTypeStr} чисел.\n\n` +
      `${inputStr}\n\n` +
      `Программа должна вывести ${aggStr}.\nЕсли таких чисел в последовательности нет, программа должна вывести NO.`;

    const varName = agg === 'max' ? 'mx' : 'mn';
    const compOp = agg === 'max' ? '>' : '<';

    const preamblePy = indentCode(condA?.preamble?.py, 4);
    const varPasPreamble = condA?.preamble?.varPas ? `    ${condA.preamble.varPas}\n` : '';
    const preamblePas = indentCode(condA?.preamble?.pas, 4);
    const varCppPreamble = condA?.preamble?.varCpp ? `    ${condA.preamble.varCpp}\n` : '';
    const preambleCpp = indentCode(condA?.preamble?.cpp, 8);

    let pyCode = '';
    let pasCode = '';
    let cppCode = '';

    if (loopKind === 'for') {
      pyCode =
        `n = int(input())\n` +
        `found = False\n` +
        `${varName} = 0\n` +
        `for _ in range(n):\n` +
        `    x = int(input())\n` +
        preamblePy +
        `    if ${condA!.py}:\n` +
        `        if not found or x ${compOp} ${varName}:\n` +
        `            ${varName} = x\n` +
        `            found = True\n` +
        `if found:\n` +
        `    print(${varName})\n` +
        `else:\n` +
        `    print("NO")`;

      pasCode =
        `var n, i, x, ${varName}: integer;\n` +
        `    found: boolean;\n` +
        varPasPreamble +
        `begin\n` +
        `  readln(n);\n` +
        `  found := false;\n` +
        `  ${varName} := 0;\n` +
        `  for i := 1 to n do\n` +
        `  begin\n` +
        `    readln(x);\n` +
        preamblePas +
        `    if ${condA!.pas} then\n` +
        `    begin\n` +
        `      if not found or (x ${compOp} ${varName}) then\n` +
        `      begin\n` +
        `        ${varName} := x;\n` +
        `        found := true;\n` +
        `      end;\n` +
        `    end;\n` +
        `  end;\n` +
        `  if found then\n` +
        `    writeln(${varName})\n` +
        `  else\n` +
        `    writeln('NO');\n` +
        `end.`;

      cppCode =
        `#include <iostream>\n` +
        `using namespace std;\n\n` +
        `int main() {\n` +
        `    int n, x, ${varName} = 0;\n` +
        `    bool found = false;\n` +
        varCppPreamble +
        `    cin >> n;\n` +
        `    for (int i = 0; i < n; i++) {\n` +
        `        cin >> x;\n` +
        preambleCpp +
        `        if (${condA!.cpp}) {\n` +
        `            if (!found || x ${compOp} ${varName}) {\n` +
        `                ${varName} = x;\n` +
        `                found = true;\n` +
        `            }\n` +
        `        }\n` +
        `    }\n` +
        `    if (found) {\n` +
        `        cout << ${varName} << endl;\n` +
        `    } else {\n` +
        `        cout << "NO" << endl;\n` +
        `    }\n` +
        `    return 0;\n` +
        `}`;
    } else {
      pyCode =
        `x = int(input())\n` +
        `found = False\n` +
        `${varName} = 0\n` +
        `while x != 0:\n` +
        preamblePy +
        `    if ${condA!.py}:\n` +
        `        if not found or x ${compOp} ${varName}:\n` +
        `            ${varName} = x\n` +
        `            found = True\n` +
        `    x = int(input())\n` +
        `if found:\n` +
        `    print(${varName})\n` +
        `else:\n` +
        `    print("NO")`;

      pasCode =
        `var x, ${varName}: integer;\n` +
        `    found: boolean;\n` +
        varPasPreamble +
        `begin\n` +
        `  readln(x);\n` +
        `  found := false;\n` +
        `  ${varName} := 0;\n` +
        `  while x <> 0 do\n` +
        `  begin\n` +
        preamblePas +
        `    if ${condA!.pas} then\n` +
        `    begin\n` +
        `      if not found or (x ${compOp} ${varName}) then\n` +
        `      begin\n` +
        `        ${varName} := x;\n` +
        `        found := true;\n` +
        `      end;\n` +
        `    end;\n` +
        `    readln(x);\n` +
        `  end;\n` +
        `  if found then\n` +
        `    writeln(${varName})\n` +
        `  else\n` +
        `    writeln('NO');\n` +
        `end.`;

      cppCode =
        `#include <iostream>\n` +
        `using namespace std;\n\n` +
        `int main() {\n` +
        `    int x, ${varName} = 0;\n` +
        `    bool found = false;\n` +
        varCppPreamble +
        `    cin >> x;\n` +
        `    while (x != 0) {\n` +
        preambleCpp +
        `        if (${condA!.cpp}) {\n` +
        `            if (!found || x ${compOp} ${varName}) {\n` +
        `                ${varName} = x;\n` +
        `                found = true;\n` +
        `            }\n` +
        `        }\n` +
        `        cin >> x;\n` +
        `    }\n` +
        `    if (found) {\n` +
        `        cout << ${varName} << endl;\n` +
        `    } else {\n` +
        `        cout << "NO" << endl;\n` +
        `    }\n` +
        `    return 0;\n` +
        `}`;
    }

    const hint = loopKind === 'for'
      ? `Заведите переменную для хранения ${agg === 'max' ? 'максимума' : 'минимума'} и логический флаг found, изначально ложный, показывающий, был ли найден хотя бы один подходящий элемент.\n` +
        `В цикле N раз считывайте числа. Если очередной элемент удовлетворяет условию, обновите ${agg === 'max' ? 'максимум' : 'минимум'} (при первом совпадении или если новое число ${agg === 'max' ? 'больше' : 'меньше'} текущего) и установите found = True.\n` +
        `После завершения цикла выведите результат или «NO», если found == False.`
      : `Заведите переменную для хранения ${agg === 'max' ? 'максимума' : 'минимума'} и логический флаг found, изначально ложный.\n` +
        `Так как признаком окончания ввода служит ноль, считывайте числа в цикле while x != 0 (первое число считывается до цикла, следующее — в конце тела цикла). Число 0 в последовательность не входит.\n` +
        `Если очередной элемент удовлетворяет условию, обновите ${agg === 'max' ? 'максимум' : 'минимум'} (при первом совпадении или если новое число ${agg === 'max' ? 'больше' : 'меньше'} текущего) и установите found = True.\n` +
        `После завершения цикла выведите результат или «NO», если found == False.`;

    const initExample = agg === 'max' ? (isIntegerMode ? -LIMIT - 1 : 0) : LIMIT + 1;
    const explanation = loopKind === 'for'
      ? `Алгоритм решения:\n` +
        `1. Считать количество элементов N.\n` +
        `2. Инициализировать логическую переменную found = False (или признак того, что элемент не найден).\n` +
        `3. В цикле N раз считывать очередной элемент x.\n` +
        `4. Если x ${condA!.textSingular}:\n` +
        `   — Если found == False или x ${compOp} ${varName}, обновлять значение (${varName} = x) и устанавливать found = True.\n` +
        `5. После завершения цикла выводим значение (${varName}), если found == True, иначе выводим «NO».\n\n` +
        `Способы проверки наличия подходящих элементов:\n` +
        `— Использование логического флага (found): начальное значение False, при найденном элементе меняется на True.\n` +
        `— Инициализация начальным экстремумом: присвоить переменной заведомо невозможное значение (например, ${initExample}), а в конце проверить, изменилось ли значение переменной.`
      : `Алгоритм решения:\n` +
        `1. Инициализировать логическую переменную found = False и считать первое число x.\n` +
        `2. В цикле while x != 0 обрабатывать числа до появления нуля.\n` +
        `3. Если x ${condA!.textSingular}:\n` +
        `   — Если found == False или x ${compOp} ${varName}, обновлять значение (${varName} = x) и устанавливать found = True.\n` +
        `4. Считывать следующее число x в конце тела цикла.\n` +
        `5. После завершения цикла выводим значение (${varName}), если found == True, иначе выводим «NO».\n\n` +
        `Способы проверки наличия подходящих элементов:\n` +
        `— Использование логического флага (found): начальное значение False, при найденном элементе меняется на True.\n` +
        `— Инициализация начальным экстремумом: присвоить переменной заведомо невозможное значение (например, ${initExample}), а в конце проверить, изменилось ли значение переменной.`;

    const l3CompOne = condA?.compoundInfo;
    if (cppCode.includes('abs(')) {
      cppCode = cppCode.replace('#include <iostream>\n', '#include <iostream>\n#include <cstdlib>\n');
    }
    const hintOneFinal = l3CompOne?.connective === 'or'
      ? hint + '\nУсловия объединяются связкой «ИЛИ» (достаточно выполнения хотя бы одного из них). При записи составного условия с дополнительными проверками обязательно заключайте «или» в скобки.'
      : l3CompOne?.connective === 'and'
        ? hint + '\nОба условия отбора должны выполняться одновременно (логическая связка «И»).'
        : hint;
    const explanationOneFinal = l3CompOne?.connective === 'or'
      ? explanation + `\n\nДополнительно: при связке «или» оба условия проверяются внутри одного общего if через or / ||; если сочетать проверку условия с сравнением x ${compOp} ${varName} в одном заголовке if, часть с «или» обязательно берется в скобки (приоритет and выше or).`
      : explanation;

    const l3CondsOne = l3CompOne ? [l3CompOne.cond1, l3CompOne.cond2] : [condA, condB].filter((c): c is Condition => Boolean(c));
    return {
      kind: loopKind,
      aggregation: agg,
      statement,
      sampleInput,
      sampleOutput,
      tests: tests.map((t) => ({ input: t.input, expected: t.expected })),
      solutionCode: {
        python: pyCode,
        pascal: pasCode,
        cpp: cppCode
      },
      hint: hintOneFinal,
      explanation: explanationOneFinal,
      meta: {
        families: l3CondsOne.map((c) => c.family),
        condFamilies: l3CondsOne.map((c) => c.diagFamily ?? c.family),
        connective: l3CompOne ? l3CompOne.connective : 'single',
        negatedFlags: l3CondsOne.map((c) => Boolean(c.negated)),
        ...(l3CompOne ? { compoundPairKind: l3CompOne.pairKind } : {}),
        outputShape: 'single',
        aggregation: agg,
        isIntegerMode,
      }
    };
  } else {
    if (!condB) {
      throw new Error('condB is required for outputMode two');
    }

    let aggStr = '';
    if (scheme === 'A') {
      if (agg === 'avg') aggStr = 'среднее арифметическое всех элементов последовательности, округлив до одного знака после запятой';
      else if (agg === 'sum') aggStr = 'сумму всех элементов последовательности';
      else if (agg === 'max') aggStr = 'максимальный элемент последовательности';
      else if (agg === 'min') aggStr = 'минимальный элемент последовательности';
    } else {
      aggStr = getAggStr(agg as 'max' | 'min' | 'sum' | 'count', condA!);
    }

    const numWord = threshold === 1 ? 'одного' : threshold === 2 ? 'двух' : 'трёх';
    const dirText = direction === 'gte' ? 'не менее' : 'не более';
    let flagStr = '';
    if (threshold === 1 && direction === 'gte') {
      flagStr = `в последовательности есть хотя бы одно число, которое ${condB.textSingular}`;
    } else if (condB.textGenitivePlural) {
      flagStr = `количество ${condB.textGenitivePlural} ${dirText} ${numWord}`;
    } else {
      flagStr = `количество чисел, которые ${condB.textPlural}, ${dirText} ${numWord}`;
    }

    const seqTypeStr = isIntegerMode ? 'целых' : 'натуральных';
    const limitStr = isIntegerMode ? `по модулю не превышающих ${LIMIT}` : `не превышающих ${LIMIT}`;
    const seqTypeAccStr = isIntegerMode ? 'целые числа' : 'натуральные числа';
    const limitStrWhile = isIntegerMode ? `по модулю не превышающие ${LIMIT}` : `не превышающие ${LIMIT}`;
    const line1Guarantee = (scheme === 'B' && (agg === 'max' || agg === 'min'))
      ? ' (гарантируется, что такое число в последовательности есть)'
      : '';

    const inputStr = loopKind === 'for'
      ? `Программа получает на вход число N (1 ≤ N ≤ ${NMAX}), затем N ${seqTypeStr} чисел, ${limitStr}, каждое с новой строки.`
      : `Программа получает на вход ${seqTypeAccStr}, ${limitStrWhile}, каждое с новой строки. ` +
        `Количество чисел не превышает ${NMAX}, признак окончания последовательности — число 0 (в последовательность оно не входит).`;

    const statement =
      `Напишите программу, которая обрабатывает последовательность ${seqTypeStr} чисел.\n\n` +
      `${inputStr}\n\n` +
      `Программа должна вывести:\n` +
      `— в первой строке: ${aggStr}${line1Guarantee};\n` +
      `— во второй строке: «YES», если ${flagStr}, иначе «NO».`;

    let pyInit = '';
    let pasInit = '';
    let cppInit = '';

    if (agg === 'avg' || agg === 'sum') {
      pyInit = 's = 0\n';
      pasInit = '  s := 0;\n';
      cppInit = '    int s = 0;\n';
    } else if (agg === 'count') {
      pyInit = 'cnt_agg = 0\n';
      pasInit = '  cnt_agg := 0;\n';
      cppInit = '    int cnt_agg = 0;\n';
    } else if (agg === 'max') {
      const initVal = isIntegerMode ? -LIMIT - 1 : 0;
      pyInit = `mx = ${initVal}\n`;
      pasInit = `  mx := ${initVal};\n`;
      cppInit = `    int mx = ${initVal};\n`;
    } else if (agg === 'min') {
      const initVal = LIMIT + 1;
      pyInit = `mn = ${initVal}\n`;
      pasInit = `  mn := ${initVal};\n`;
      cppInit = `    int mn = ${initVal};\n`;
    }

    let pyAggBody = '';
    let pasAggBody = '';
    let cppAggBody = '';

    const cppStandalone = (c: Condition): string =>
      c.compoundInfo?.connective === 'or' && c.cpp.startsWith('(') && c.cpp.endsWith(')')
        ? c.cpp.slice(1, -1)
        : c.cpp;

    if (scheme === 'A') {
      if (agg === 'avg' || agg === 'sum') {
        pyAggBody = 's += x\n';
        pasAggBody = '    s := s + x;\n';
        cppAggBody = '        s += x;\n';
      } else if (agg === 'max') {
        pyAggBody = 'if x > mx:\n        mx = x\n';
        pasAggBody = '    if x > mx then mx := x;\n';
        cppAggBody = '        if (x > mx) mx = x;\n';
      } else if (agg === 'min') {
        pyAggBody = 'if x < mn:\n        mn = x\n';
        pasAggBody = '    if x < mn then mn := x;\n';
        cppAggBody = '        if (x < mn) mn = x;\n';
      }
    } else {
      if (agg === 'sum') {
        pyAggBody = `if ${condA!.py}:\n        s += x\n`;
        pasAggBody = `    if ${condA!.pas} then\n      s := s + x;\n`;
        cppAggBody = `        if (${cppStandalone(condA!)}) s += x;\n`;
      } else if (agg === 'count') {
        pyAggBody = `if ${condA!.py}:\n        cnt_agg += 1\n`;
        pasAggBody = `    if ${condA!.pas} then\n      cnt_agg := cnt_agg + 1;\n`;
        cppAggBody = `        if (${cppStandalone(condA!)}) cnt_agg++;\n`;
      } else if (agg === 'max') {
        pyAggBody = `if ${condA!.py} and x > mx:\n        mx = x\n`;
        pasAggBody = `    if (${condA!.pas}) and (x > mx) then\n      mx := x;\n`;
        cppAggBody = `        if (${condA!.cpp} && x > mx) mx = x;\n`;
      } else if (agg === 'min') {
        pyAggBody = `if ${condA!.py} and x < mn:\n        mn = x\n`;
        pasAggBody = `    if (${condA!.pas}) and (x < mn) then\n      mn := x;\n`;
        cppAggBody = `        if (${condA!.cpp} && x < mn) mn = x;\n`;
      }
    }

    const preamblePyA = scheme === 'B' ? indentCode(condA?.preamble?.py, 4) : '';
    const preamblePyB = indentCode(condB.preamble?.py, 4);

    const varPasA = scheme === 'B' && condA?.preamble?.varPas ? `    ${condA.preamble.varPas}\n` : '';
    const varPasB = condB.preamble?.varPas ? `    ${condB.preamble.varPas}\n` : '';
    const preamblePasA = scheme === 'B' ? indentCode(condA?.preamble?.pas, 4) : '';
    const preamblePasB = indentCode(condB.preamble?.pas, 4);

    const varCppA = scheme === 'B' && condA?.preamble?.varCpp ? `    ${condA.preamble.varCpp}\n` : '';
    const varCppB = condB.preamble?.varCpp ? `    ${condB.preamble.varCpp}\n` : '';
    const preambleCppA = scheme === 'B' ? indentCode(condA?.preamble?.cpp, 8) : '';
    const preambleCppB = indentCode(condB.preamble?.cpp, 8);

    let pyCode = '';
    let pasCode = '';
    let cppCode = '';

    if (loopKind === 'for') {
      pyCode =
        `n = int(input())\n` +
        pyInit +
        `cnt_flag = 0\n` +
        `for _ in range(n):\n` +
        `    x = int(input())\n` +
        preamblePyA +
        (pyAggBody ? `    ${pyAggBody}` : '') +
        preamblePyB +
        `    if ${condB.py}:\n` +
        `        cnt_flag += 1\n` +
        (agg === 'avg'
          ? `avg10 = (10 * s + n // 2) // n\nprint(f"{avg10 // 10}.{avg10 % 10}")\n`
          : agg === 'sum'
          ? `print(s)\n`
          : agg === 'count'
          ? `print(cnt_agg)\n`
          : agg === 'max'
          ? `print(mx)\n`
          : `print(mn)\n`) +
        `if cnt_flag ${direction === 'gte' ? '>=' : '<='} ${threshold}:\n` +
        `    print("YES")\n` +
        `else:\n` +
        `    print("NO")`;

      pasCode =
        `var n, i, x, ${agg === 'sum' ? 's, ' : ''}${agg === 'count' ? 'cnt_agg, ' : ''}${agg === 'max' ? 'mx, ' : ''}${agg === 'min' ? 'mn, ' : ''}cnt_flag${agg === 'avg' ? ', avg10' : ''}: integer;\n` +
        (agg === 'avg' ? `    s: int64;\n` : '') +
        varPasA +
        varPasB +
        `begin\n` +
        `  readln(n);\n` +
        pasInit +
        `  cnt_flag := 0;\n` +
        `  for i := 1 to n do\n` +
        `  begin\n` +
        `    readln(x);\n` +
        preamblePasA +
        pasAggBody +
        preamblePasB +
        `    if ${condB.pas} then\n` +
        `      cnt_flag := cnt_flag + 1;\n` +
        `  end;\n` +
        (agg === 'avg'
          ? `  avg10 := (10 * s + n div 2) div n;\n  writeln(avg10 div 10, '.', avg10 mod 10);\n`
          : agg === 'sum'
          ? `  writeln(s);\n`
          : agg === 'count'
          ? `  writeln(cnt_agg);\n`
          : agg === 'max'
          ? `  writeln(mx);\n`
          : `  writeln(mn);\n`) +
        `  if cnt_flag ${direction === 'gte' ? '>=' : '<='} ${threshold} then\n` +
        `    writeln('YES')\n` +
        `  else\n` +
        `    writeln('NO');\n` +
        `end.`;

      cppCode =
        `#include <iostream>\n` +
        `using namespace std;\n\n` +
        `int main() {\n` +
        `    int n, x, cnt_flag = 0;\n` +
        cppInit +
        varCppA +
        varCppB +
        `    cin >> n;\n` +
        `    for (int i = 0; i < n; i++) {\n` +
        `        cin >> x;\n` +
        preambleCppA +
        cppAggBody +
        preambleCppB +
        `        if (${cppStandalone(condB)}) {\n` +
        `            cnt_flag++;\n` +
        `        }\n` +
        `    }\n` +
        (agg === 'avg'
          ? `    int avg10 = (10 * s + n / 2) / n;\n    cout << avg10 / 10 << "." << avg10 % 10 << endl;\n`
          : agg === 'sum'
          ? `    cout << s << endl;\n`
          : agg === 'count'
          ? `    cout << cnt_agg << endl;\n`
          : agg === 'max'
          ? `    cout << mx << endl;\n`
          : `    cout << mn << endl;\n`) +
        `    if (cnt_flag ${direction === 'gte' ? '>=' : '<='} ${threshold}) {\n` +
        `        cout << "YES" << endl;\n` +
        `    } else {\n` +
        `        cout << "NO" << endl;\n` +
        `    }\n` +
        `    return 0;\n` +
        `}`;
    } else {
      if (agg === 'avg') {
        pyCode =
          `x = int(input())\n` +
          `s = 0\n` +
          `cnt_all = 0\n` +
          `cnt_flag = 0\n` +
          `while x != 0:\n` +
          `    cnt_all += 1\n` +
          `    s += x\n` +
          preamblePyB +
          `    if ${condB.py}:\n` +
          `        cnt_flag += 1\n` +
          `    x = int(input())\n` +
          `avg10 = (10 * s + cnt_all // 2) // cnt_all\n` +
          `print(f"{avg10 // 10}.{avg10 % 10}")\n` +
          `if cnt_flag ${direction === 'gte' ? '>=' : '<='} ${threshold}:\n` +
          `    print("YES")\n` +
          `else:\n` +
          `    print("NO")`;

        pasCode =
          `var x, cnt_flag, cnt_all, avg10: integer;\n` +
          `    s: int64;\n` +
          varPasB +
          `begin\n` +
          `  readln(x);\n` +
          `  s := 0;\n` +
          `  cnt_all := 0;\n` +
          `  cnt_flag := 0;\n` +
          `  while x <> 0 do\n` +
          `  begin\n` +
          `    cnt_all := cnt_all + 1;\n` +
          `    s := s + x;\n` +
          preamblePasB +
          `    if ${condB.pas} then\n` +
          `      cnt_flag := cnt_flag + 1;\n` +
          `    readln(x);\n` +
          `  end;\n` +
          `  avg10 := (10 * s + cnt_all div 2) div cnt_all;\n` +
          `  writeln(avg10 div 10, '.', avg10 mod 10);\n` +
          `  if cnt_flag ${direction === 'gte' ? '>=' : '<='} ${threshold} then\n` +
          `    writeln('YES')\n` +
          `  else\n` +
          `    writeln('NO');\n` +
          `end.`;

        cppCode =
          `#include <iostream>\n` +
          `using namespace std;\n\n` +
          `int main() {\n` +
          `    int x, cnt_flag = 0, cnt_all = 0;\n` +
          `    long long s = 0;\n` +
          varCppB +
          `    cin >> x;\n` +
          `    while (x != 0) {\n` +
          `        cnt_all++;\n` +
          `        s += x;\n` +
          preambleCppB +
          `        if (${cppStandalone(condB)}) {\n` +
          `            cnt_flag++;\n` +
          `        }\n` +
          `        cin >> x;\n` +
          `    }\n` +
          `    int avg10 = (10 * s + cnt_all / 2) / cnt_all;\n` +
          `    cout << avg10 / 10 << "." << avg10 % 10 << endl;\n` +
          `    if (cnt_flag ${direction === 'gte' ? '>=' : '<='} ${threshold}) {\n` +
          `        cout << "YES" << endl;\n` +
          `    } else {\n` +
          `        cout << "NO" << endl;\n` +
          `    }\n` +
          `    return 0;\n` +
          `}`;
      } else {
        pyCode =
          `x = int(input())\n` +
          pyInit +
          `cnt_flag = 0\n` +
          `while x != 0:\n` +
          preamblePyA +
          (pyAggBody ? `    ${pyAggBody}` : '') +
          preamblePyB +
          `    if ${condB.py}:\n` +
          `        cnt_flag += 1\n` +
          `    x = int(input())\n` +
          (agg === 'sum'
            ? `print(s)\n`
            : agg === 'count'
            ? `print(cnt_agg)\n`
            : agg === 'max'
            ? `print(mx)\n`
            : `print(mn)\n`) +
          `if cnt_flag ${direction === 'gte' ? '>=' : '<='} ${threshold}:\n` +
          `    print("YES")\n` +
          `else:\n` +
          `    print("NO")`;

        pasCode =
          `var x, ${agg === 'sum' ? 's, ' : ''}${agg === 'count' ? 'cnt_agg, ' : ''}${agg === 'max' ? 'mx, ' : ''}${agg === 'min' ? 'mn, ' : ''}cnt_flag: integer;\n` +
          varPasA +
          varPasB +
          `begin\n` +
          `  readln(x);\n` +
          pasInit +
          `  cnt_flag := 0;\n` +
          `  while x <> 0 do\n` +
          `  begin\n` +
          preamblePasA +
          pasAggBody +
          preamblePasB +
          `    if ${condB.pas} then\n` +
          `      cnt_flag := cnt_flag + 1;\n` +
          `    readln(x);\n` +
          `  end;\n` +
          (agg === 'sum'
            ? `  writeln(s);\n`
            : agg === 'count'
            ? `  writeln(cnt_agg);\n`
            : agg === 'max'
            ? `  writeln(mx);\n`
            : `  writeln(mn);\n`) +
          `  if cnt_flag ${direction === 'gte' ? '>=' : '<='} ${threshold} then\n` +
          `    writeln('YES')\n` +
          `  else\n` +
          `    writeln('NO');\n` +
          `end.`;

        cppCode =
          `#include <iostream>\n` +
          `using namespace std;\n\n` +
          `int main() {\n` +
          `    int x, cnt_flag = 0;\n` +
          cppInit +
          varCppA +
          varCppB +
          `    cin >> x;\n` +
          `    while (x != 0) {\n` +
          preambleCppA +
          cppAggBody +
          preambleCppB +
          `        if (${cppStandalone(condB)}) {\n` +
          `            cnt_flag++;\n` +
          `        }\n` +
          `        cin >> x;\n` +
          `    }\n` +
          (agg === 'sum'
            ? `    cout << s << endl;\n`
            : agg === 'count'
            ? `    cout << cnt_agg << endl;\n`
            : agg === 'max'
            ? `    cout << mx << endl;\n`
            : `    cout << mn << endl;\n`) +
          `    if (cnt_flag ${direction === 'gte' ? '>=' : '<='} ${threshold}) {\n` +
          `        cout << "YES" << endl;\n` +
          `    } else {\n` +
          `        cout << "NO" << endl;\n` +
          `    }\n` +
          `    return 0;\n` +
          `}`;
      }
    }

    const hint = loopKind === 'for'
      ? `Заведите отдельные переменные для ответа первой строки (агрегации) и для подсчёта количества элементов, удовлетворяющих условию второй строки (флага).\n` +
        `В цикле N раз считывайте числа, обновляйте значение первой строки и увеличивайте счётчик флага при выполнении соответствующего условия.\n` +
        `После завершения цикла выведите результат агрегации в первой строке и «YES»/«NO» во второй.` +
        (agg === 'avg' ? '\nДля вычисления среднего с 1 знаком после запятой используйте целочисленную формулу с округлением, чтобы избежать погрешностей вещественной арифметики.' : '')
      : `Заведите отдельные переменные для ответа первой строки (агрегации) и для подсчёта количества элементов, удовлетворяющих условию второй строки (флага).\n` +
        `Считывайте числа в цикле while x != 0 (первое число считывается до цикла, каждое следующее — в конце тела цикла). Завершающий ноль в последовательность не входит.\n` +
        `Внутри цикла обновляйте значение первой строки и увеличивайте счётчик флага при выполнении соответствующего условия.\n` +
        `После завершения цикла выведите результат агрегации в первой строке и «YES»/«NO» во второй.` +
        (agg === 'avg' ? '\nДля вычисления среднего с 1 знаком после запятой ведите также счётчик всех обработанных элементов и используйте целочисленную формулу с округлением.' : '');

    let aggStepText = '';
    if (scheme === 'A') {
      if (agg === 'avg') aggStepText = 'Вычислять сумму s всех элементов последовательности.';
      else if (agg === 'sum') aggStepText = 'Добавлять x к общей сумме s.';
      else if (agg === 'max') aggStepText = 'Если x > mx, обновлять значение максимума mx = x.';
      else if (agg === 'min') aggStepText = 'Если x < mn, обновлять значение минимума mn = x.';
    } else {
      if (agg === 'sum') aggStepText = `Если x ${condA!.textSingular}, добавлять x к общей сумме s.`;
      else if (agg === 'count') aggStepText = `Если x ${condA!.textSingular}, увеличивать счётчик cnt_agg на 1.`;
      else if (agg === 'max') aggStepText = `Если x ${condA!.textSingular} и x > mx, обновлять значение максимума mx = x.`;
      else if (agg === 'min') aggStepText = `Если x ${condA!.textSingular} и x < mn, обновлять значение минимума mn = x.`;
    }

    const numberSteps = (items: string[]): string => items.map((item, idx) => `${idx + 1}. ${item}`).join('\n');

    const altFlagMethodText = (direction === 'gte' && threshold === 1)
      ? `\n— Альтернативный способ (для порога 1): использовать логическую флаг-переменную, переключаемую в True при первом совпадении.`
      : '';

    const explanation = loopKind === 'for'
      ? `Алгоритм решения:\n` +
        numberSteps([
          'Считать количество элементов N.',
          'Инициализировать переменные для агрегации и счётчик флага (cnt_flag = 0).',
          'В цикле N раз считывать очередной элемент x.',
          aggStepText,
          'Проверять условие флага (вторая строка): если x удовлетворяет условию, увеличивать cnt_flag на 1.',
          `После завершения цикла выводим сначала результат первой строки, а во второй строке «YES», если ${flagStr}, иначе «NO».`,
        ]) +
        `\n\nСпособы проверки флага:\n` +
        `— Основной способ: вести счётчик подходящих элементов и по окончании цикла сравнить его с порогом ${threshold}.` +
        altFlagMethodText +
        (agg === 'avg' && scheme === 'A'
          ? `\n\nТипичная ошибка: делить сумму подходящих под условие флага элементов на их количество, тогда как требуется среднее арифметическое ВСЕХ N элементов всей последовательности.`
          : scheme === 'B'
          ? `\n\nТипичная ошибка: путать условия для первой и второй строк и вычислять агрегацию по условию флага.`
          : '')
      : `Алгоритм решения:\n` +
        numberSteps([
          'Инициализировать переменные для агрегации, счётчик флага (cnt_flag = 0) и считать первое число x.',
          'В цикле while x != 0 обрабатывать элементы до появления нуля.',
          aggStepText,
          'Проверять условие флага (вторая строка): если x удовлетворяет условию, увеличивать cnt_flag на 1.',
          'Считывать следующее число x в конце тела цикла.',
          `После завершения цикла выводим сначала результат первой строки, а во второй строке «YES», если ${flagStr}, иначе «NO».`,
        ]) +
        `\n\nСпособы проверки флага:\n` +
        `— Основной способ: вести счётчик подходящих элементов и по окончании цикла сравнить его с порогом ${threshold}.` +
        altFlagMethodText +
        (agg === 'avg' && scheme === 'A'
          ? `\n\nТипичная ошибка: делить сумму подходящих под условие флага элементов на их количество, тогда как требуется среднее арифметическое ВСЕХ элементов всей последовательности.`
          : scheme === 'B'
          ? `\n\nТипичная ошибка: путать условия для первой и второй строк и вычислять агрегацию по условию флага.`
          : '');

    const l3CompTwo = condA?.compoundInfo ?? condB.compoundInfo;
    if (cppCode.includes('abs(')) {
      cppCode = cppCode.replace('#include <iostream>\n', '#include <iostream>\n#include <cstdlib>\n');
    }
    let hintTwoFinal = hint;
    let explanationTwoFinal = explanation;
    if (l3CompTwo?.connective === 'or') {
      if (condA?.compoundInfo?.connective === 'or' && (agg === 'max' || agg === 'min')) {
        hintTwoFinal += '\nУсловия со связкой «ИЛИ» объединяются в одном блоке if с помощью or / ||; при объединении с дополнительной проверкой через and / && обязательно заключайте «ИЛИ» в скобки.';
        explanationTwoFinal += `\n\nОшибка со скобками при связке «или»: запись вида ${condA.compoundInfo.cond1.py} or ${condA.compoundInfo.cond2.py} and x ${agg === 'max' ? '>' : '<'} ${agg === 'max' ? 'mx' : 'mn'} без скобок неверна, так как у and приоритет выше, чем у or.`;
      } else {
        hintTwoFinal += '\nУсловия со связкой «ИЛИ» объединяются в одном блоке if с помощью or / ||.';
        explanationTwoFinal += '\n\nОшибка двойного учёта при связке «или»: использование двух отдельных проверок if вместо одного условия с or / || приведёт к тому, что число, подходящее под оба условия, будет учтено дважды.';
      }
    } else if (l3CompTwo?.connective === 'and') {
      hintTwoFinal += '\nСоставное условие со связкой «И» требует одновременного выполнения обеих частей.';
    }

    const l3CondsTwo = l3CompTwo ? [l3CompTwo.cond1, l3CompTwo.cond2] : [condA, condB].filter((c): c is Condition => Boolean(c));
    return {
      kind: loopKind,
      aggregation: agg,
      statement,
      sampleInput,
      sampleOutput,
      tests: tests.map((t) => ({ input: t.input, expected: t.expected })),
      solutionCode: {
        python: pyCode,
        pascal: pasCode,
        cpp: cppCode
      },
      hint: hintTwoFinal,
      explanation: explanationTwoFinal,
      meta: {
        families: l3CondsTwo.map((c) => c.family),
        condFamilies: l3CondsTwo.map((c) => c.diagFamily ?? c.family),
        connective: l3CompTwo ? l3CompTwo.connective : 'single',
        negatedFlags: l3CondsTwo.map((c) => Boolean(c.negated)),
        ...(l3CompTwo ? { compoundPairKind: l3CompTwo.pairKind } : {}),
        outputShape: 'flag',
        aggregation: agg,
        isIntegerMode,
      }
    };
  }
}

const LIGHT_FAMILIES: CondFamily[] = [
  'parity',
  'divisibility',
  'compare',
  'decimal',
  'div_and_not_div'
];

const HEAVY_FAMILIES: CondFamily[] = [
  'radix_sum_div',
  'radix_has_digit',
  'perfect_square',
  'decimal_palindrome',
  'decimal_sum_div',
  'decimal_first_digit'
];

const INTEGER_FAMILIES: CondFamily[] = ['parity', 'divisibility', 'compare'];

interface L3BaseParams {
  loopKind: 'for' | 'while';
  outputMode: 'two' | 'one' | 'pair';
  LIMIT: number;
  NMAX: number;
  agg: 'avg' | 'sum' | 'count' | 'max' | 'min';
  isIntegerMode: boolean;
  scheme: 'A' | 'B';
  threshold: number;
  direction: 'gte' | 'lte';
  condA: Condition | null;
  condB: Condition | null;
}

function generateBaseL3WithMeta(rng: ReturnType<typeof makeRng>): { data: Task16Data; params: L3BaseParams } {
  for (let attempt = 0; attempt < 200; attempt++) {
    const loopKind = rng.pick(['for', 'while'] as const);
    const outputMode = rng.pick(['two', 'one', 'pair'] as const);
    const LIMIT = rng.pick([100, 300, 500, 1000, 3000, 5000, 10000]);
    const NMAX = rng.pick([30, 50, 100, 300, 1000]);

    if (outputMode === 'pair') {
      const agg = rng.pick(['max', 'min'] as const);
      const isIntegerMode = rng.pick([true, false]);

      const families: CondFamily[] = isIntegerMode
        ? INTEGER_FAMILIES
        : [...LIGHT_FAMILIES, ...HEAVY_FAMILIES];

      const famA = rng.pick(families);
      if (LIMIT < 1000 && HEAVY_FAMILIES.includes(famA)) continue;

      const condA = makeConditionForFamily(famA, rng, LIMIT, isIntegerMode, agg, '_a');
      if (condA.preamble) continue;

      const minVal = isIntegerMode ? -LIMIT : 1;
      const maxVal = LIMIT;
      const candidates: number[] = [];

      for (let x = minVal; x <= maxVal; x++) {
        if (x !== 0) candidates.push(x);
      }

      const poolA: number[] = [];
      const poolNotA: number[] = [];
      for (let i = 0; i < candidates.length; i++) {
        const x = candidates[i];
        if (condA.test(x)) poolA.push(x);
        else poolNotA.push(x);
      }

      if (poolA.length < 5 || poolNotA.length < 5) continue;

      const sortedPoolA = [...poolA].sort((a, b) => (agg === 'max' ? a - b : b - a));

      const otherRoles = rng.shuffle([
        'dupMax',
        'laterSuitable',
        'firstPos',
        'lastPos'
      ] as const);

      const roles: ('unsuitablePrefix' | 'dupMax' | 'laterSuitable' | 'firstPos' | 'lastPos')[] = [
        'unsuitablePrefix',
        ...otherRoles
      ];

      const shortIdx = rng.pick([0, 1, 2, 3, 4]);
      const remainingIndices = [0, 1, 2, 3, 4].filter((i) => i !== shortIdx);
      const longIdx = rng.pick(remainingIndices);

      const testNs: number[] = [];
      for (let t = 0; t < 5; t++) {
        if (t === shortIdx) {
          testNs.push(rng.int(3, 5));
        } else if (t === longIdx) {
          testNs.push(rng.int(20, 30));
        } else {
          testNs.push(rng.int(6, 12));
        }
      }

      const tests: { input: string; expected: string; nums: number[] }[] = [];
      let validSuite = true;

      for (let t = 0; t < 5; t++) {
        const N = testNs[t];
        const role = roles[t];
        let testBuilt = false;

        for (let testAttempt = 0; testAttempt < 20; testAttempt++) {
          const halfStart = Math.floor(sortedPoolA.length / 2);
          const optVal = sortedPoolA[rng.int(halfStart, sortedPoolA.length - 1)];

          const poolASub = poolA.filter((x) => (agg === 'max' ? x < optVal : x > optVal));
          if (poolASub.length < 1) continue;

          const nums: number[] = new Array(N);

          if (role === 'firstPos') {
            nums[0] = optVal;
            const numOtherA = Math.min(rng.int(1, 3), N - 1);
            const otherVals: number[] = [];
            for (let i = 0; i < numOtherA; i++) otherVals.push(rng.pick(poolASub));
            for (let i = 0; i < (N - 1 - numOtherA); i++) otherVals.push(rng.pick(poolNotA));
            const shuffledRest = rng.shuffle(otherVals);
            for (let i = 0; i < N - 1; i++) nums[i + 1] = shuffledRest[i];
          } else if (role === 'lastPos') {
            nums[N - 1] = optVal;
            const numOtherA = Math.min(rng.int(1, 3), N - 1);
            const otherVals: number[] = [];
            for (let i = 0; i < numOtherA; i++) otherVals.push(rng.pick(poolASub));
            for (let i = 0; i < (N - 1 - numOtherA); i++) otherVals.push(rng.pick(poolNotA));
            const shuffledRest = rng.shuffle(otherVals);
            for (let i = 0; i < N - 1; i++) nums[i] = shuffledRest[i];
          } else if (role === 'unsuitablePrefix') {
            const pOpt = N <= 3 ? 2 : rng.int(2, N - 1);
            nums[pOpt] = optVal;
            for (let i = 0; i < pOpt; i++) nums[i] = rng.pick(poolNotA);
            const numOtherA = Math.min(rng.int(1, 3), N - 1 - pOpt);
            const remainingVals: number[] = [];
            for (let i = 0; i < numOtherA; i++) remainingVals.push(rng.pick(poolASub));
            for (let i = 0; i < (N - 1 - pOpt - numOtherA); i++) remainingVals.push(rng.pick(poolNotA));
            const shuffledRest = rng.shuffle(remainingVals);
            for (let i = pOpt + 1; i < N; i++) nums[i] = shuffledRest[i - (pOpt + 1)];
          } else if (role === 'laterSuitable') {
            const pOpt = rng.int(0, N - 2);
            nums[pOpt] = optVal;
            const pSub = rng.int(pOpt + 1, N - 1);
            nums[pSub] = rng.pick(poolASub);
            for (let i = 0; i < N; i++) {
              if (i !== pOpt && i !== pSub) {
                nums[i] = rng.pick(rng.pick([true, false]) ? poolASub : poolNotA);
              }
            }
          } else if (role === 'dupMax') {
            const p1 = rng.int(0, Math.max(0, N - 3));
            const p2 = p1 + rng.int(2, Math.max(2, N - 1 - p1));
            nums[p1] = optVal;
            nums[p2] = optVal;
            for (let i = 0; i < N; i++) {
              if (i !== p1 && i !== p2) {
                nums[i] = rng.pick(rng.pick([true, false]) ? poolASub : poolNotA);
              }
            }
          }

          let bestVal = 0;
          let bestIdx = 0;
          let found = false;

          for (let i = 0; i < N; i++) {
            const x = nums[i];
            if (condA.test(x)) {
              if (!found || (agg === 'max' ? x > bestVal : x < bestVal)) {
                bestVal = x;
                bestIdx = i + 1;
                found = true;
              }
            }
          }

          if (!found) continue;

          if (role === 'firstPos' && bestIdx !== 1) continue;
          if (role === 'lastPos' && bestIdx !== N) continue;
          if (role === 'unsuitablePrefix') {
            if (bestIdx < 3) continue;
            let unsuitBefore = 0;
            for (let i = 0; i < bestIdx - 1; i++) {
              if (!condA.test(nums[i])) unsuitBefore++;
            }
            if (unsuitBefore < 2) continue;
          }
          if (role === 'laterSuitable') {
            let hasLater = false;
            for (let i = bestIdx; i < N; i++) {
              if (condA.test(nums[i])) { hasLater = true; break; }
            }
            if (!hasLater) continue;
          }
          if (role === 'dupMax') {
            const indicesOfBest: number[] = [];
            for (let i = 0; i < N; i++) {
              if (nums[i] === bestVal) indicesOfBest.push(i + 1);
            }
            if (indicesOfBest.length < 2 || indicesOfBest[1] < indicesOfBest[0] + 2) {
              continue;
            }
          }

          const testInput = loopKind === 'while'
            ? `${nums.join('\n')}\n0`
            : `${N}\n${nums.join('\n')}`;

          tests.push({
            input: testInput,
            expected: `${bestVal}\n${bestIdx}`,
            nums
          });
          testBuilt = true;
          break;
        }

        if (!testBuilt) {
          validSuite = false;
          break;
        }
      }

      if (!validSuite || tests.length < 5) continue;

      return {
        data: buildTask16L3Data(LIMIT, NMAX, isIntegerMode, agg, 'B', 1, 'gte', condA, null, tests, 'pair', loopKind),
        params: { loopKind, outputMode, LIMIT, NMAX, agg, isIntegerMode, scheme: 'B', threshold: 1, direction: 'gte', condA, condB: null },
      };
    } else if (outputMode === 'one') {
      const agg = rng.pick(['max', 'min'] as const);
      const isIntegerMode = rng.pick([true, false]);

      const families: CondFamily[] = isIntegerMode
        ? INTEGER_FAMILIES
        : [...LIGHT_FAMILIES, ...HEAVY_FAMILIES];

      const famA = rng.pick(families);
      if (LIMIT < 1000 && HEAVY_FAMILIES.includes(famA)) continue;

      const condA = makeConditionForFamily(famA, rng, LIMIT, isIntegerMode, agg, '_a');
      if (loopKind === 'while' && condA.preamble) continue;

      const minVal = isIntegerMode ? -LIMIT : 1;
      const maxVal = LIMIT;
      const candidates: number[] = [];

      for (let x = minVal; x <= maxVal; x++) {
        if (x !== 0) candidates.push(x);
      }

      const poolA: number[] = [];
      const poolNotA: number[] = [];
      for (let i = 0; i < candidates.length; i++) {
        const x = candidates[i];
        if (condA.test(x)) poolA.push(x);
        else poolNotA.push(x);
      }

      if (poolA.length < 5 || poolNotA.length < 5) continue;

      let poolASpecial: number[] = [];
      if (isIntegerMode) {
        if (agg === 'max') {
          poolASpecial = poolA.filter((x) => x < 0);
        } else {
          poolASpecial = poolA.filter((x) => x > 0);
        }
        if (poolASpecial.length < 2) continue;
      }

      const availableForNo = [1, 2, 3, 4];
      const noIdx = rng.pick(availableForNo);
      const availableForOne = [1, 2, 3, 4].filter((i) => i !== noIdx);
      const oneIdx = rng.pick(availableForOne);
      const remainingForSpecial = [0, 1, 2, 3, 4].filter((i) => i !== noIdx && i !== oneIdx);
      const specialIdx = rng.pick(remainingForSpecial);

      const testNs: number[] = [];
      const targetACnts: number[] = [];

      for (let t = 0; t < 5; t++) {
        if (t === noIdx) {
          testNs.push(rng.int(3, 5));
          targetACnts.push(0);
        } else if (t === oneIdx) {
          testNs.push(t === 4 ? rng.int(20, 30) : rng.int(5, 10));
          targetACnts.push(1);
        } else if (t === specialIdx) {
          testNs.push(t === 4 ? rng.int(20, 30) : rng.int(6, 12));
          targetACnts.push(rng.int(2, 4));
        } else if (t === 4) {
          testNs.push(rng.int(20, 30));
          targetACnts.push(rng.int(2, 5));
        } else {
          testNs.push(rng.int(6, 12));
          targetACnts.push(rng.int(2, 4));
        }
      }

      const tests: { input: string; expected: string; nums: number[]; cntA: number; allASpecial: boolean; trapDiff: boolean }[] = [];
      let validSuite = true;

      for (let t = 0; t < 5; t++) {
        const N = testNs[t];
        const targetA = targetACnts[t];
        if (targetA > N) {
          validSuite = false;
          break;
        }
        const targetNotA = N - targetA;

        let testBuilt = false;
        for (let testAttempt = 0; testAttempt < 20; testAttempt++) {
          let nums: number[] = [];
          if (isIntegerMode && t === specialIdx) {
            for (let i = 0; i < targetA; i++) nums.push(rng.pick(poolASpecial));
          } else {
            for (let i = 0; i < targetA; i++) nums.push(rng.pick(poolA));
          }
          for (let i = 0; i < targetNotA; i++) nums.push(rng.pick(poolNotA));
          nums = rng.shuffle(nums);

          const aNums = nums.filter((x) => condA.test(x));
          const cntA = aNums.length;

          if (cntA !== targetA) continue;

          const globalExt = agg === 'max' ? Math.max(...nums) : Math.min(...nums);
          const extOfA = cntA === 0 ? null : (agg === 'max' ? Math.max(...aNums) : Math.min(...aNums));
          const trapDiff = cntA === 0 || extOfA !== globalExt;

          if (targetA >= 1 && !trapDiff) continue;

          const allASpecial = cntA > 0 && (
            agg === 'max'
              ? aNums.every((x) => x < 0)
              : aNums.every((x) => x > 0)
          );
          const expected = cntA === 0 ? 'NO' : String(extOfA);

          const testInput = loopKind === 'while'
            ? `${nums.join('\n')}\n0`
            : `${N}\n${nums.join('\n')}`;

          tests.push({
            input: testInput,
            expected,
            nums,
            cntA,
            allASpecial,
            trapDiff
          });
          testBuilt = true;
          break;
        }

        if (!testBuilt) {
          validSuite = false;
          break;
        }
      }

      if (!validSuite || tests.length < 5) continue;

      const hasZero = tests.some((t) => t.cntA === 0);
      const hasOne = tests.some((t) => t.cntA === 1);
      const ge2Count = tests.filter((t) => t.cntA >= 2).length;
      const hasSpecialTest = isIntegerMode ? tests.some((t) => t.cntA > 0 && t.allASpecial) : true;
      const sampleValid = tests[0].cntA >= 2;

      // trapDiff гарантирован внутри ретрая генерации nums
      if (!hasZero || !hasOne || ge2Count < 3 || !hasSpecialTest || !sampleValid) continue;

      return {
        data: buildTask16L3Data(LIMIT, NMAX, isIntegerMode, agg, 'B', 1, 'gte', condA, null, tests, 'one', loopKind),
        params: { loopKind, outputMode, LIMIT, NMAX, agg, isIntegerMode, scheme: 'B', threshold: 1, direction: 'gte', condA, condB: null },
      };
    } else {
      const scheme = rng.pick(['A', 'B'] as const);
      const agg = scheme === 'A'
        ? rng.pick(['avg', 'sum', 'max', 'min'] as const)
        : rng.pick(['sum', 'count', 'max', 'min'] as const);
      if (loopKind === 'while' && agg === 'avg') continue;
      const isIntegerMode = agg === 'avg' ? false : rng.pick([true, false]);

      const threshold = rng.int(1, 3);
      const direction = rng.pick(['gte', 'lte'] as const);

      const families: CondFamily[] = isIntegerMode
        ? INTEGER_FAMILIES
        : [...LIGHT_FAMILIES, ...HEAVY_FAMILIES];

      let condA: Condition | null = null;
      let condB: Condition;

      if (scheme === 'B') {
        const famA = rng.pick(families);
        const isHeavyA = HEAVY_FAMILIES.includes(famA);
        const possibleB = isHeavyA
          ? families.filter((f) => LIGHT_FAMILIES.includes(f) && f !== famA)
          : families.filter((f) => f !== famA);

        if (possibleB.length === 0) continue;

        const famB = rng.pick(possibleB);
        if (LIMIT < 1000 && (HEAVY_FAMILIES.includes(famA) || HEAVY_FAMILIES.includes(famB)))
          continue;

        condA = makeConditionForFamily(famA, rng, LIMIT, isIntegerMode, agg, '_a');
        condB = makeConditionForFamily(famB, rng, LIMIT, isIntegerMode, undefined, '_b');

        if (condA.preamble && condB.preamble) continue;
        if (loopKind === 'while' && (condA.preamble || condB.preamble)) continue;
      } else {
        const famB = rng.pick(families);
        if (LIMIT < 1000 && HEAVY_FAMILIES.includes(famB)) continue;

        condB = makeConditionForFamily(famB, rng, LIMIT, isIntegerMode, undefined, '_b');
        if (loopKind === 'while' && condB.preamble) continue;
      }

      const minVal = isIntegerMode ? -LIMIT : 1;
      const maxVal = LIMIT;
      const candidates: number[] = [];

      for (let x = minVal; x <= maxVal; x++) {
        if (x !== 0) candidates.push(x);
      }

      const targetCnts = [
        threshold,
        threshold === 1 ? rng.pick([3, 4]) : threshold - 1,
        0,
        threshold + 1,
        rng.pick([threshold, threshold + 1, 0])
      ];

      const maxTarget = Math.max(...targetCnts);
      let assignedLong = false;
      let assignedShort = false;

      const testNs: number[] = [];
      for (let t = 0; t < 5; t++) {
        if (!assignedShort && targetCnts[t] === 0) {
          testNs.push(rng.int(2, 4));
          assignedShort = true;
        } else if (!assignedLong && targetCnts[t] === maxTarget) {
          testNs.push(rng.int(20, 30));
          assignedLong = true;
        } else {
          testNs.push(rng.int(6, 12));
        }
      }

      let validSuite = true;

      if (scheme === 'A') {
        const poolB = candidates.filter((x) => condB.test(x));
        const poolNotB = candidates.filter((x) => !condB.test(x));

        if (poolB.length < 5 || poolNotB.length < 5) continue;

        const tests: { input: string; expected: string; nums: number[]; cntB: number; trapDiff: boolean; bNumsCount: number }[] = [];

        for (let t = 0; t < 5; t++) {
          const N = testNs[t];
          const targetB = targetCnts[t];
          if (targetB > N) {
            validSuite = false;
            break;
          }
          const targetNotB = N - targetB;

          let nums: number[] = [];
          let sum = 0;
          let cntB = 0;
          let validNums = false;
          let line1 = '';
          let bNums: number[] = [];
          let trapDiff = false;

          for (let numAttempt = 0; numAttempt < 20; numAttempt++) {
            nums = [];
            for (let i = 0; i < targetB; i++) nums.push(rng.pick(poolB));
            for (let i = 0; i < targetNotB; i++) nums.push(rng.pick(poolNotB));
            nums = rng.shuffle(nums);

            sum = nums.reduce((a, b) => a + b, 0);
            cntB = nums.filter((x) => condB.test(x)).length;

            if (cntB !== targetB) continue;

            if (agg === 'avg') {
              if (Math.abs(20 * sum) % (2 * N) === N) {
                continue;
              }
            }

            if (agg === 'avg') {
              const avg10 = Math.floor((10 * sum + Math.floor(N / 2)) / N);
              line1 = `${Math.floor(avg10 / 10)}.${Math.abs(avg10 % 10)}`;
            } else if (agg === 'sum') {
              line1 = String(sum);
            } else if (agg === 'max') {
              line1 = String(Math.max(...nums));
            } else {
              line1 = String(Math.min(...nums));
            }

            bNums = nums.filter((x) => condB.test(x));
            trapDiff = false;
            if (bNums.length === 0) {
              trapDiff = true;
            } else {
              let trapLine1 = '';
              if (agg === 'avg') {
                const sumB = bNums.reduce((a, b) => a + b, 0);
                const NB = bNums.length;
                const avg10B = Math.floor((10 * sumB + Math.floor(NB / 2)) / NB);
                trapLine1 = `${Math.floor(avg10B / 10)}.${Math.abs(avg10B % 10)}`;
              } else if (agg === 'sum') {
                trapLine1 = String(bNums.reduce((a, b) => a + b, 0));
              } else if (agg === 'max') {
                trapLine1 = String(Math.max(...bNums));
              } else {
                trapLine1 = String(Math.min(...bNums));
              }
              trapDiff = line1 !== trapLine1;
            }

            if (bNums.length >= 1 && !trapDiff) continue;

            validNums = true;
            break;
          }

          if (!validNums) {
            validSuite = false;
            break;
          }

          const flag = direction === 'gte' ? cntB >= threshold : cntB <= threshold;

          const testInput = loopKind === 'while'
            ? `${nums.join('\n')}\n0`
            : `${N}\n${nums.join('\n')}`;

          tests.push({
            input: testInput,
            expected: `${line1}\n${flag ? 'YES' : 'NO'}`,
            nums,
            cntB,
            trapDiff,
            bNumsCount: bNums.length
          });
        }

        if (!validSuite || tests.length < 5) continue;

        const hasThreshold = tests.some((t) => t.cntB === threshold);
        const hasZero = tests.some((t) => t.cntB === 0);
        const hasThresholdMinus1 = threshold > 1 ? tests.some((t) => t.cntB === threshold - 1) : true;
        const hasYes = tests.some((t) => t.expected.endsWith('YES'));
        const hasNo = tests.some((t) => t.expected.endsWith('NO'));
        const trapDiffCount = tests.filter((t) => t.trapDiff).length;
        const nonZeroTrapDiffCount = tests.filter((t) => t.bNumsCount >= 1 && t.trapDiff).length;
        const hasSampleTrapDiff = tests[0].trapDiff;

        if (!hasThreshold || !hasZero || !hasThresholdMinus1 || !hasYes || !hasNo || !hasSampleTrapDiff || trapDiffCount < 3 || nonZeroTrapDiffCount < 2) continue;

        return {
          data: buildTask16L3Data(LIMIT, NMAX, isIntegerMode, agg, scheme, threshold, direction, null, condB, tests, 'two', loopKind),
          params: { loopKind, outputMode, LIMIT, NMAX, agg, isIntegerMode, scheme, threshold, direction, condA: null, condB },
        };
      } else {
        const poolBoth: number[] = [];
        const poolAOnly: number[] = [];
        const poolBOnly: number[] = [];
        const poolNeither: number[] = [];
        for (let i = 0; i < candidates.length; i++) {
          const x = candidates[i];
          const tA = condA!.test(x);
          const tB = condB.test(x);
          if (tA && tB) poolBoth.push(x);
          else if (tA && !tB) poolAOnly.push(x);
          else if (!tA && tB) poolBOnly.push(x);
          else poolNeither.push(x);
        }

        if (
          poolBoth.length < 3 ||
          poolAOnly.length < 3 ||
          poolBOnly.length < 3 ||
          poolNeither.length < 3
        ) {
          continue;
        }

        const tests: { input: string; expected: string; nums: number[]; cntB: number; trapDiff: boolean; bNumsCount: number }[] = [];

        for (let t = 0; t < 5; t++) {
          const N = testNs[t];
          const targetB = targetCnts[t];
          if (targetB > N) {
            validSuite = false;
            break;
          }

          const targetNotB = N - targetB;

          let kBoth = targetB > 0 ? rng.int(1, Math.min(targetB, poolBoth.length)) : 0;
          let kBOnly = targetB - kBoth;
          if (kBOnly > poolBOnly.length) {
            kBOnly = poolBOnly.length;
            kBoth = targetB - kBOnly;
          }

          let kAOnly = targetNotB > 0 ? rng.int(0, Math.min(targetNotB, poolAOnly.length)) : 0;
          let kNeither = targetNotB - kAOnly;
          if (kNeither > poolNeither.length) {
            kNeither = poolNeither.length;
            kAOnly = targetNotB - kNeither;
          }

          if (kBoth + kAOnly === 0) {
            if (kAOnly < poolAOnly.length && kNeither > 0) {
              kAOnly++;
              kNeither--;
            } else if (kBoth < poolBoth.length && kBOnly > 0) {
              kBoth++;
              kBOnly--;
            } else {
              validSuite = false;
              break;
            }
          }

          let nums: number[] = [];
          for (let i = 0; i < kBoth; i++) nums.push(rng.pick(poolBoth));
          for (let i = 0; i < kBOnly; i++) nums.push(rng.pick(poolBOnly));
          for (let i = 0; i < kAOnly; i++) nums.push(rng.pick(poolAOnly));
          for (let i = 0; i < kNeither; i++) nums.push(rng.pick(poolNeither));

          nums = rng.shuffle(nums);

          const aNums = nums.filter((x) => condA!.test(x));
          const bNums = nums.filter((x) => condB.test(x));
          const cntB = bNums.length;

          if (cntB !== targetB || ((agg === 'max' || agg === 'min') && aNums.length === 0)) {
            validSuite = false;
            break;
          }

          const flag = direction === 'gte' ? cntB >= threshold : cntB <= threshold;

          let line1 = '';
          if (agg === 'sum') {
            line1 = String(aNums.reduce((a, b) => a + b, 0));
          } else if (agg === 'count') {
            line1 = String(aNums.length);
          } else if (agg === 'max') {
            line1 = String(Math.max(...aNums));
          } else {
            line1 = String(Math.min(...aNums));
          }

          let trapDiff = false;
          if (bNums.length === 0) {
            trapDiff = true;
          } else {
            let trapLine1 = '';
            if (agg === 'sum') {
              trapLine1 = String(bNums.reduce((a, b) => a + b, 0));
            } else if (agg === 'count') {
              trapLine1 = String(bNums.length);
            } else if (agg === 'max') {
              trapLine1 = String(Math.max(...bNums));
            } else {
              trapLine1 = String(Math.min(...bNums));
            }
            trapDiff = line1 !== trapLine1;
          }

          const testInput = loopKind === 'while'
            ? `${nums.join('\n')}\n0`
            : `${N}\n${nums.join('\n')}`;

          tests.push({
            input: testInput,
            expected: `${line1}\n${flag ? 'YES' : 'NO'}`,
            nums,
            cntB,
            trapDiff,
            bNumsCount: bNums.length
          });
        }

        if (!validSuite || tests.length < 5) continue;

        const hasThreshold = tests.some((t) => t.cntB === threshold);
        const hasZero = tests.some((t) => t.cntB === 0);
        const hasThresholdMinus1 = threshold > 1 ? tests.some((t) => t.cntB === threshold - 1) : true;
        const hasYes = tests.some((t) => t.expected.endsWith('YES'));
        const hasNo = tests.some((t) => t.expected.endsWith('NO'));
        const trapDiffCount = tests.filter((t) => t.trapDiff).length;
        const nonZeroTrapDiffCount = tests.filter((t) => t.bNumsCount >= 1 && t.trapDiff).length;
        const hasSampleTrapDiff = tests[0].trapDiff;

        if (!hasThreshold || !hasZero || !hasThresholdMinus1 || !hasYes || !hasNo || !hasSampleTrapDiff || trapDiffCount < 3 || nonZeroTrapDiffCount < 2) continue;

        return {
          data: buildTask16L3Data(LIMIT, NMAX, isIntegerMode, agg, scheme, threshold, direction, condA, condB, tests, 'two', loopKind),
          params: { loopKind, outputMode, LIMIT, NMAX, agg, isIntegerMode, scheme, threshold, direction, condA, condB },
        };
      }
    }
  }

  // Fallback variant to guarantee no throw
  const fbLimit = 1000;
  const fbAgg = 'sum';
  const fbScheme = 'A';
  const fbIsInteger = false;
  const fbThreshold = 2;
  const fbDirection = 'gte';
  const fbCondB: Condition = {
    family: 'parity',
    textPlural: 'чётны',
    textSingular: 'чётно',
    textGenitivePlural: 'чётных чисел',
    test: (x) => x % 2 === 0,
    py: 'x % 2 == 0',
    pas: 'x mod 2 = 0',
    cpp: 'x % 2 == 0'
  };

  const fbCandidates: number[] = [];
  for (let x = 1; x <= fbLimit; x++) fbCandidates.push(x);

  const fbPoolB = fbCandidates.filter((x) => fbCondB.test(x));
  const fbPoolNotB = fbCandidates.filter((x) => !fbCondB.test(x));

  const fbTestNs = [4, 25, 8, 8, 8];
  const fbTargetCnts = [2, 1, 0, 3, 2];

  const tests: { input: string; expected: string; nums: number[] }[] = [];
  for (let t = 0; t < 5; t++) {
    const N = fbTestNs[t];
    const targetB = Math.min(N, fbTargetCnts[t]);
    const targetNotB = N - targetB;

    let nums: number[] = [];
    for (let i = 0; i < targetB; i++) nums.push(rng.pick(fbPoolB));
    for (let i = 0; i < targetNotB; i++) nums.push(rng.pick(fbPoolNotB));
    nums = rng.shuffle(nums);

    const sum = nums.reduce((a, b) => a + b, 0);
    const cntB = nums.filter((x) => fbCondB.test(x)).length;
    const flag = cntB >= fbThreshold;
    tests.push({
      input: `${N}\n${nums.join('\n')}`,
      expected: `${sum}\n${flag ? 'YES' : 'NO'}`,
      nums
    });
  }

  const fbNMAX = rng.pick([30, 50, 100, 300, 1000]);

  return {
    data: buildTask16L3Data(fbLimit, fbNMAX, fbIsInteger, fbAgg, fbScheme, fbThreshold, fbDirection, null, fbCondB, tests, 'two', 'for'),
    params: { loopKind: 'for', outputMode: 'two', LIMIT: fbLimit, NMAX: fbNMAX, agg: fbAgg, isIntegerMode: fbIsInteger, scheme: fbScheme, threshold: fbThreshold, direction: fbDirection, condA: null, condB: fbCondB },
  };
}

function makeL3EndsDigitCondition(d: number, negated: boolean = false, isIntegerMode: boolean = true): Condition {
  const base = makeEndsDigitCondition(d, negated);
  if (!isIntegerMode) return base;
  const signNote = ' (знак числа при определении последней цифры не учитывается)';
  return {
    ...base,
    textPlural: `${base.textPlural}${signNote}`,
    textSingular: `${base.textSingular}${signNote}`,
    textGenitivePlural: base.textGenitivePlural
      ? base.textGenitivePlural.replace(/,$/, `${signNote},`)
      : undefined,
    py: negated ? `abs(x) % 10 != ${d}` : `abs(x) % 10 == ${d}`,
    pas: negated ? `abs(x) mod 10 <> ${d}` : `abs(x) mod 10 = ${d}`,
    cpp: negated ? `abs(x) % 10 != ${d}` : `abs(x) % 10 == ${d}`,
  };
}

function makeL3CompoundCondition(
  rng: ReturnType<typeof makeRng>,
  LIMIT: number,
  isIntegerMode: boolean,
  agg?: 'avg' | 'sum' | 'count' | 'max' | 'min',
  forcedConnective?: 'and' | 'or'
): Condition | null {
  type CompFam = 'parity' | 'divisibility' | 'compare' | 'ends_digit';
  const COMP_FAMS: CompFam[] = ['parity', 'divisibility', 'compare', 'ends_digit'];

  const connective = forcedConnective ?? rng.pick(['and', 'or'] as const);
  const pRoll = rng.next();
  const pairKind: 'diff_families' | 'div_div' | 'compare_range' =
    pRoll < 0.70 ? 'diff_families' : pRoll < 0.85 ? 'div_div' : 'compare_range';

  const roundStep = LIMIT <= 1000 ? 10 : LIMIT <= 5000 ? 100 : 1000;
  const roundThresh = (raw: number): number => Math.round(raw / roundStep) * roundStep;

  const pickCompare = (forceDir?: 'gt' | 'lt' | 'gte' | 'lte'): Condition => {
    const allowed: ('gt' | 'lt' | 'gte' | 'lte')[] = forceDir
      ? [forceDir]
      : (connective === 'and' && agg === 'max')
        ? ['lte', 'lt']
        : (connective === 'and' && agg === 'min')
          ? ['gte', 'gt']
          : ['gt', 'lt', 'gte', 'lte'];
    const sub = rng.pick(allowed);
    const halfLim = Math.floor(LIMIT * 0.5);
    let X: number;
    if (isIntegerMode) {
      const minAbs = Math.max(roundStep, Math.floor(LIMIT * 0.1));
      const raw = rng.int(-halfLim, halfLim);
      X = roundThresh(raw);
      if (X === 0) X = rng.pick([-minAbs, minAbs]);
      X = Math.max(-halfLim, Math.min(halfLim, X));
    } else {
      const minX = Math.max(10, Math.floor(LIMIT * 0.1));
      const raw = rng.int(minX, halfLim);
      X = Math.max(minX, Math.min(halfLim, roundThresh(raw)));
    }
    return makeCompareCondition(sub, X);
  };

  let c1: Condition | null = null;
  let c2: Condition | null = null;

  if (pairKind === 'div_div') {
    const DIV_POOL = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
    const k1 = rng.pick(DIV_POOL);
    const validK2 = DIV_POOL.filter((k2) => {
      if (k2 === k1) return false;
      if (connective === 'or') return gcdInt(k1, k2) === 1;
      return k1 % k2 !== 0 && k2 % k1 !== 0 && lcmInt(k1, k2) <= Math.floor(LIMIT / 4);
    });
    if (validK2.length === 0) return null;
    const k2 = rng.pick(validK2);
    const useNeg = rng.next() < 0.28;
    const negSide = useNeg ? rng.pick([1, 2]) : 0;
    c1 = makeDivisibilityCondition(k1, negSide === 1);
    c2 = makeDivisibilityCondition(k2, negSide === 2);
  } else if (pairKind === 'compare_range') {
    const lowMin = isIntegerMode ? -Math.floor(LIMIT * 0.65) : Math.max(roundStep, Math.floor(LIMIT * 0.1));
    const lowMax = isIntegerMode ? Math.floor(LIMIT * 0.15) : Math.floor(LIMIT * 0.4);
    const highMax = isIntegerMode ? Math.floor(LIMIT * 0.65) : Math.floor(LIMIT * 0.8);
    let A = roundThresh(rng.int(lowMin, lowMax));
    if (isIntegerMode && A === 0) A = -roundStep;
    const minB = A + 2 * roundStep;
    if (minB > highMax) return null;
    let B = roundThresh(rng.int(minB, highMax));
    if (isIntegerMode && B === 0) B = roundStep;
    if (B - A < 2 * roundStep) return null;
    if (connective === 'or') {
      c1 = makeCompareCondition('lt', A);
      c2 = makeCompareCondition('gt', B);
    } else {
      c1 = makeCompareCondition('gt', A);
      c2 = makeCompareCondition('lt', B);
    }
  } else {
    const f1 = rng.pick(COMP_FAMS);
    const validF2 = COMP_FAMS.filter((f) => {
      if (f === f1) return false;
      // ends_digit determines parity, so parity + ends_digit always degenerates
      if ((f1 === 'parity' && f === 'ends_digit') || (f1 === 'ends_digit' && f === 'parity')) return false;
      return true;
    });
    const f2 = rng.pick(validF2);

    const eligibleNegIndices: number[] = [];
    if (f1 === 'divisibility' || f1 === 'ends_digit') eligibleNegIndices.push(0);
    if (f2 === 'divisibility' || f2 === 'ends_digit') eligibleNegIndices.push(1);
    const useNeg = eligibleNegIndices.length > 0 && rng.next() < 0.28;
    const negIdx = useNeg ? rng.pick(eligibleNegIndices) : -1;

    const buildPart = (fam: CompFam, otherFam: CompFam, isNeg: boolean): Condition => {
      if (fam === 'parity') {
        return makeConditionForFamily('parity', rng, LIMIT, isIntegerMode, agg);
      }
      if (fam === 'divisibility') {
        const pool = otherFam === 'parity'
          ? [3, 5, 7, 9, 11]
          : otherFam === 'ends_digit'
            ? [3, 7, 9, 11]
            : [3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
        return makeDivisibilityCondition(rng.pick(pool), isNeg);
      }
      if (fam === 'ends_digit') {
        return makeL3EndsDigitCondition(rng.int(0, 9), isNeg, isIntegerMode);
      }
      return pickCompare();
    };

    c1 = buildPart(f1, f2, negIdx === 0);
    c2 = buildPart(f2, f1, negIdx === 1);
  }

  if (!c1 || !c2) return null;

  const connWord = connective === 'or' ? 'или' : 'и';

  return {
    family: c1.family,
    textPlural: `${c1.textPlural} ${connWord} ${c2.textPlural}`,
    textSingular: `${c1.textSingular} ${connWord} ${c2.textSingular}`,
    test: connective === 'or'
      ? (x: number) => c1!.test(x) || c2!.test(x)
      : (x: number) => c1!.test(x) && c2!.test(x),
    py: connective === 'or'
      ? `(${c1.py} or ${c2.py})`
      : `${c1.py} and ${c2.py}`,
    pas: connective === 'or'
      ? `(${c1.pas}) or (${c2.pas})`
      : `(${c1.pas}) and (${c2.pas})`,
    cpp: connective === 'or'
      ? `((${c1.cpp}) || (${c2.cpp}))`
      : `${c1.cpp} && ${c2.cpp}`,
    compoundInfo: {
      connective,
      pairKind,
      cond1: c1,
      cond2: c2,
    },
  };
}

function tryBuildCompoundL3(rng: ReturnType<typeof makeRng>, params: L3BaseParams): Task16Data | null {
  const { loopKind, outputMode, LIMIT, NMAX, agg, isIntegerMode, scheme, threshold, direction } = params;
  const minVal = isIntegerMode ? -LIMIT : 1;
  const candidates: number[] = [];
  for (let x = minVal; x <= LIMIT; x++) {
    if (x !== 0) candidates.push(x);
  }

  const targetConnective = rng.pick(['and', 'or'] as const);
  for (let attempt = 0; attempt < 90; attempt++) {
    const compCond = makeL3CompoundCondition(
      rng,
      LIMIT,
      isIntegerMode,
      outputMode === 'two' && scheme === 'A' ? undefined : agg,
      attempt < 75 ? targetConnective : undefined
    );
    if (!compCond?.compoundInfo) continue;

    const { connective, cond1: c1, cond2: c2 } = compCond.compoundInfo;
    const poolBoth: number[] = [];
    const poolAOnly: number[] = [];
    const poolBOnly: number[] = [];
    const poolNeither: number[] = [];
    for (let i = 0; i < candidates.length; i++) {
      const x = candidates[i];
      const t1 = c1.test(x);
      const t2 = c2.test(x);
      if (t1 && t2) poolBoth.push(x);
      else if (t1 && !t2) poolAOnly.push(x);
      else if (!t1 && t2) poolBOnly.push(x);
      else poolNeither.push(x);
    }

    const compMatching = connective === 'or' ? [...poolBoth, ...poolAOnly, ...poolBOnly] : poolBoth;
    const compNonMatching = connective === 'or' ? poolNeither : [...poolAOnly, ...poolBOnly, ...poolNeither];

    if (poolAOnly.length < 4 || poolBOnly.length < 4 || compMatching.length < 8 || compNonMatching.length < 8) continue;
    if (connective === 'or' && poolNeither.length < 6) continue;
    if (isIntegerMode && (!compMatching.some((x) => x < 0) || !compNonMatching.some((x) => x < 0))) continue;

    const hasEndsDigitComp = (c1.diagFamily ?? c1.family) === 'ends_digit' || (c2.diagFamily ?? c2.family) === 'ends_digit';
    const checkVennAndSignificance = (allNumsSuites: number[][], lineAgg: 'count' | 'max' | 'min' | 'sum'): boolean => {
      const flat = allNumsSuites.flat();
      if (!flat.some((x) => c1.test(x) && !c2.test(x))) return false;
      if (!flat.some((x) => !c1.test(x) && c2.test(x))) return false;
      if (poolBoth.length > 0 && !flat.some((x) => c1.test(x) && c2.test(x))) return false;
      if (poolNeither.length > 0 && !flat.some((x) => !c1.test(x) && !c2.test(x))) return false;
      if (isIntegerMode && !flat.some((x) => x < 0)) return false;
      if (isIntegerMode && hasEndsDigitComp) {
        if (!flat.some((x) => x < 0 && compCond.test(x)) && !flat.some((x) => x < 0 && !compCond.test(x))) {
          return false;
        }
      }

      const evalPred = (nums: number[], pred: (x: number) => boolean): string => {
        const sub = nums.filter(pred);
        if (lineAgg === 'count') return String(sub.length);
        if (lineAgg === 'sum') return String(sub.reduce((a, b) => a + b, 0));
        if (sub.length === 0) return 'EMPTY';
        return lineAgg === 'max' ? String(Math.max(...sub)) : String(Math.min(...sub));
      };

      const ansComp = allNumsSuites.map((tc) => evalPred(tc, compCond.test));
      const ansC1 = allNumsSuites.map((tc) => evalPred(tc, c1.test));
      const ansC2 = allNumsSuites.map((tc) => evalPred(tc, c2.test));
      if (ansC1.every((v, i) => v === ansComp[i])) return false;
      if (ansC2.every((v, i) => v === ansComp[i])) return false;
      if (connective === 'or') {
        const ansAnd = allNumsSuites.map((tc) => evalPred(tc, (x) => c1.test(x) && c2.test(x)));
        if (ansAnd.every((v, i) => v === ansComp[i])) return false;
      }
      return true;
    };

    const mutatesOrNoParens = (nums: number[], expectedVal: number, isMax: boolean): boolean => {
      let res = isMax ? (isIntegerMode ? -LIMIT - 1 : 0) : LIMIT + 1;
      for (const x of nums) {
        if (c1.test(x) || (c2.test(x) && (isMax ? x > res : x < res))) {
          res = x;
        }
      }
      return res !== expectedVal;
    };

    const pickDiverseMatching = (poolSubset?: number[]): number => {
      const base = poolSubset && poolSubset.length > 0 ? poolSubset : compMatching;
      if (connective === 'or') {
        const bucket = rng.pick([poolAOnly, poolBOnly, poolBoth.length > 0 ? poolBoth : poolAOnly]);
        const filtered = base === compMatching ? bucket : bucket.filter((x) => base.includes(x));
        if (filtered.length > 0) return rng.pick(filtered);
      }
      return rng.pick(base);
    };

    const pickDiverseNonMatching = (): number => {
      if (connective === 'and') {
        const nonEmpty = [poolAOnly, poolBOnly, ...(poolNeither.length > 0 ? [poolNeither] : [])];
        return rng.pick(rng.pick(nonEmpty));
      }
      return rng.pick(poolNeither);
    };

    if (outputMode === 'pair') {
      const sortedPoolM = [...compMatching].sort((a, b) => (agg === 'max' ? a - b : b - a));
      const otherRoles = rng.shuffle(['dupMax', 'laterSuitable', 'firstPos', 'lastPos'] as const);
      const roles: ('unsuitablePrefix' | 'dupMax' | 'laterSuitable' | 'firstPos' | 'lastPos')[] = ['unsuitablePrefix', ...otherRoles];

      const shortIdx = rng.pick([0, 1, 2, 3, 4]);
      const longIdx = rng.pick([0, 1, 2, 3, 4].filter((i) => i !== shortIdx));
      const testNs = [0, 1, 2, 3, 4].map((t) => (t === shortIdx ? rng.int(3, 5) : t === longIdx ? rng.int(20, 30) : rng.int(6, 12)));

      const tests: { input: string; expected: string; nums: number[] }[] = [];
      let validSuite = true;

      for (let t = 0; t < 5; t++) {
        const N = testNs[t];
        const role = roles[t];
        let testBuilt = false;

        for (let testAttempt = 0; testAttempt < 25; testAttempt++) {
          const halfStart = Math.floor(sortedPoolM.length / 2);
          const optVal = sortedPoolM[rng.int(halfStart, sortedPoolM.length - 1)];
          const poolMSub = compMatching.filter((x) => (agg === 'max' ? x < optVal : x > optVal));
          if (poolMSub.length < 1) continue;

          const nums: number[] = new Array(N);
          if (role === 'firstPos') {
            nums[0] = optVal;
            const numOther = Math.min(rng.int(1, 3), N - 1);
            const rest: number[] = [];
            for (let i = 0; i < numOther; i++) rest.push(pickDiverseMatching(poolMSub));
            for (let i = 0; i < N - 1 - numOther; i++) rest.push(pickDiverseNonMatching());
            const sh = rng.shuffle(rest);
            for (let i = 0; i < N - 1; i++) nums[i + 1] = sh[i];
          } else if (role === 'lastPos') {
            nums[N - 1] = optVal;
            const numOther = Math.min(rng.int(1, 3), N - 1);
            const rest: number[] = [];
            for (let i = 0; i < numOther; i++) rest.push(pickDiverseMatching(poolMSub));
            for (let i = 0; i < N - 1 - numOther; i++) rest.push(pickDiverseNonMatching());
            const sh = rng.shuffle(rest);
            for (let i = 0; i < N - 1; i++) nums[i] = sh[i];
          } else if (role === 'unsuitablePrefix') {
            const pOpt = N <= 3 ? 2 : rng.int(2, N - 1);
            nums[pOpt] = optVal;
            for (let i = 0; i < pOpt; i++) nums[i] = pickDiverseNonMatching();
            const numOther = Math.min(rng.int(1, 3), N - 1 - pOpt);
            const rest: number[] = [];
            for (let i = 0; i < numOther; i++) rest.push(pickDiverseMatching(poolMSub));
            for (let i = 0; i < N - 1 - pOpt - numOther; i++) rest.push(pickDiverseNonMatching());
            const sh = rng.shuffle(rest);
            for (let i = pOpt + 1; i < N; i++) nums[i] = sh[i - (pOpt + 1)];
          } else if (role === 'laterSuitable') {
            const pOpt = rng.int(0, N - 2);
            nums[pOpt] = optVal;
            const pSub = rng.int(pOpt + 1, N - 1);
            nums[pSub] = pickDiverseMatching(poolMSub);
            for (let i = 0; i < N; i++) {
              if (i !== pOpt && i !== pSub) {
                nums[i] = rng.pick([true, false]) ? pickDiverseMatching(poolMSub) : pickDiverseNonMatching();
              }
            }
            if (connective === 'or') {
              const worseA = poolAOnly.filter((x) => (agg === 'max' ? x < optVal : x > optVal));
              if (worseA.length > 0) nums[N - 1] = rng.pick(worseA);
            }
          } else {
            const p1 = rng.int(0, Math.max(0, N - 3));
            const p2 = p1 + rng.int(2, Math.max(2, N - 1 - p1));
            nums[p1] = optVal;
            nums[p2] = optVal;
            for (let i = 0; i < N; i++) {
              if (i !== p1 && i !== p2) {
                nums[i] = rng.pick([true, false]) ? pickDiverseMatching(poolMSub) : pickDiverseNonMatching();
              }
            }
          }

          let bestVal = 0;
          let bestIdx = 0;
          let found = false;
          for (let i = 0; i < N; i++) {
            const x = nums[i];
            if (compCond.test(x)) {
              if (!found || (agg === 'max' ? x > bestVal : x < bestVal)) {
                bestVal = x;
                bestIdx = i + 1;
                found = true;
              }
            }
          }
          if (!found) continue;
          if (role === 'firstPos' && bestIdx !== 1) continue;
          if (role === 'lastPos' && bestIdx !== N) continue;
          if (role === 'unsuitablePrefix') {
            if (bestIdx < 3) continue;
            let unsuit = 0;
            for (let i = 0; i < bestIdx - 1; i++) if (!compCond.test(nums[i])) unsuit++;
            if (unsuit < 2) continue;
          }
          if (role === 'laterSuitable') {
            let hasLater = false;
            for (let i = bestIdx; i < N; i++) if (compCond.test(nums[i])) { hasLater = true; break; }
            if (!hasLater) continue;
          }
          if (role === 'dupMax') {
            const idxBest: number[] = [];
            for (let i = 0; i < N; i++) if (nums[i] === bestVal) idxBest.push(i + 1);
            if (idxBest.length < 2 || idxBest[1] < idxBest[0] + 2) continue;
          }

          tests.push({
            input: loopKind === 'while' ? `${nums.join('\n')}\n0` : `${N}\n${nums.join('\n')}`,
            expected: `${bestVal}\n${bestIdx}`,
            nums,
          });
          testBuilt = true;
          break;
        }
        if (!testBuilt) { validSuite = false; break; }
      }

      if (!validSuite || tests.length < 5) continue;
      if (!checkVennAndSignificance(tests.map((t) => t.nums), agg as 'max' | 'min')) continue;
      if (connective === 'or') {
        const catches = tests.some((t) => mutatesOrNoParens(t.nums, Number(t.expected.split('\n')[0]), agg === 'max'));
        if (!catches) continue;
      }

      return buildTask16L3Data(LIMIT, NMAX, isIntegerMode, agg, 'B', 1, 'gte', compCond, null, tests, 'pair', loopKind);
    } else if (outputMode === 'one') {
      let poolSpecial: number[] = [];
      if (isIntegerMode) {
        poolSpecial = agg === 'max' ? compMatching.filter((x) => x < 0) : compMatching.filter((x) => x > 0);
        if (poolSpecial.length < 2) continue;
      }

      const noIdx = rng.pick([1, 2, 3, 4]);
      const oneIdx = rng.pick([1, 2, 3, 4].filter((i) => i !== noIdx));
      const specialIdx = rng.pick([0, 1, 2, 3, 4].filter((i) => i !== noIdx && i !== oneIdx));

      const testNs: number[] = [];
      const targetACnts: number[] = [];
      for (let t = 0; t < 5; t++) {
        if (t === noIdx) {
          testNs.push(rng.int(3, 5));
          targetACnts.push(0);
        } else if (t === oneIdx) {
          testNs.push(t === 4 ? rng.int(20, 30) : rng.int(5, 10));
          targetACnts.push(1);
        } else if (t === specialIdx) {
          testNs.push(t === 4 ? rng.int(20, 30) : rng.int(6, 12));
          targetACnts.push(rng.int(2, 4));
        } else if (t === 4) {
          testNs.push(rng.int(20, 30));
          targetACnts.push(rng.int(2, 5));
        } else {
          testNs.push(rng.int(6, 12));
          targetACnts.push(rng.int(2, 4));
        }
      }

      const tests: { input: string; expected: string; nums: number[]; cntA: number; allASpecial: boolean }[] = [];
      let validSuite = true;

      for (let t = 0; t < 5; t++) {
        const N = testNs[t];
        const targetA = targetACnts[t];
        if (targetA > N) { validSuite = false; break; }
        const targetNotA = N - targetA;

        let testBuilt = false;
        for (let testAttempt = 0; testAttempt < 30; testAttempt++) {
          let nums: number[] = [];
          if (isIntegerMode && t === specialIdx) {
            for (let i = 0; i < targetA; i++) nums.push(rng.pick(poolSpecial));
          } else {
            for (let i = 0; i < targetA; i++) nums.push(pickDiverseMatching());
          }
          for (let i = 0; i < targetNotA; i++) nums.push(pickDiverseNonMatching());
          nums = rng.shuffle(nums);

          const aNums = nums.filter((x) => compCond.test(x));
          if (aNums.length !== targetA) continue;

          if (connective === 'or' && targetA >= 2 && t !== specialIdx) {
            const bestVal = agg === 'max' ? Math.max(...aNums) : Math.min(...aNums);
            const worseA = poolAOnly.filter((x) => (agg === 'max' ? x < bestVal : x > bestVal));
            if (worseA.length > 0) {
              const lastIdx = nums.length - 1;
              if (compCond.test(nums[lastIdx]) && nums[lastIdx] !== bestVal) {
                nums[lastIdx] = rng.pick(worseA);
              } else {
                const swapIdx = nums.findIndex((x) => compCond.test(x) && x !== bestVal);
                if (swapIdx !== -1) {
                  nums[swapIdx] = rng.pick(worseA);
                  const [wEl] = nums.splice(swapIdx, 1);
                  nums.push(wEl);
                }
              }
            }
          }

          const aNumsFinal = nums.filter((x) => compCond.test(x));
          if (aNumsFinal.length !== targetA) continue;

          const globalExt = agg === 'max' ? Math.max(...nums) : Math.min(...nums);
          const extOfA = targetA === 0 ? null : (agg === 'max' ? Math.max(...aNumsFinal) : Math.min(...aNumsFinal));
          if (targetA >= 1 && extOfA === globalExt) continue;

          const allASpecial = targetA > 0 && (agg === 'max' ? aNumsFinal.every((x) => x < 0) : aNumsFinal.every((x) => x > 0));
          if (isIntegerMode && t === specialIdx && !allASpecial) continue;

          tests.push({
            input: loopKind === 'while' ? `${nums.join('\n')}\n0` : `${N}\n${nums.join('\n')}`,
            expected: targetA === 0 ? 'NO' : String(extOfA),
            nums,
            cntA: targetA,
            allASpecial,
          });
          testBuilt = true;
          break;
        }
        if (!testBuilt) { validSuite = false; break; }
      }

      if (!validSuite || tests.length < 5) continue;
      if (!tests.some((t) => t.cntA === 0) || !tests.some((t) => t.cntA === 1) || tests.filter((t) => t.cntA >= 2).length < 3) continue;
      if (isIntegerMode && !tests.some((t) => t.cntA > 0 && t.allASpecial)) continue;
      if (!checkVennAndSignificance(tests.map((t) => t.nums), agg as 'max' | 'min')) continue;
      if (connective === 'or') {
        const catches = tests.some((t) => t.cntA > 0 && mutatesOrNoParens(t.nums, Number(t.expected), agg === 'max'));
        if (!catches) continue;
      }

      return buildTask16L3Data(LIMIT, NMAX, isIntegerMode, agg, 'B', 1, 'gte', compCond, null, tests, 'one', loopKind);
    } else {
      // outputMode === 'two' ('flag')
      const targetCnts = [
        threshold,
        threshold === 1 ? rng.pick([3, 4]) : threshold - 1,
        0,
        threshold + 1,
        rng.pick([threshold, threshold + 1, 0]),
      ];
      const maxTarget = Math.max(...targetCnts);
      let assignedLong = false;
      let assignedShort = false;
      const testNs: number[] = [];
      for (let t = 0; t < 5; t++) {
        if (!assignedShort && targetCnts[t] === 0) {
          testNs.push(rng.int(2, 4));
          assignedShort = true;
        } else if (!assignedLong && targetCnts[t] === maxTarget) {
          testNs.push(rng.int(20, 30));
          assignedLong = true;
        } else {
          testNs.push(rng.int(6, 12));
        }
      }

      if (scheme === 'A') {
        const tests: { input: string; expected: string; nums: number[]; cntB: number; trapDiff: boolean; bNumsCount: number }[] = [];
        let validSuite = true;

        for (let t = 0; t < 5; t++) {
          const N = testNs[t];
          const targetB = targetCnts[t];
          if (targetB > N) { validSuite = false; break; }
          const targetNotB = N - targetB;

          let testBuilt = false;
          for (let numAttempt = 0; numAttempt < 30; numAttempt++) {
            let nums: number[] = [];
            for (let i = 0; i < targetB; i++) nums.push(pickDiverseMatching());
            for (let i = 0; i < targetNotB; i++) nums.push(pickDiverseNonMatching());
            nums = rng.shuffle(nums);

            const bNums = nums.filter((x) => compCond.test(x));
            if (bNums.length !== targetB) continue;

            const sum = nums.reduce((a, b) => a + b, 0);
            if (agg === 'avg' && Math.abs(20 * sum) % (2 * N) === N) continue;

            let line1 = '';
            if (agg === 'avg') {
              const avg10 = Math.floor((10 * sum + Math.floor(N / 2)) / N);
              line1 = `${Math.floor(avg10 / 10)}.${Math.abs(avg10 % 10)}`;
            } else if (agg === 'sum') {
              line1 = String(sum);
            } else if (agg === 'max') {
              line1 = String(Math.max(...nums));
            } else {
              line1 = String(Math.min(...nums));
            }

            let trapDiff = false;
            if (bNums.length === 0) {
              trapDiff = true;
            } else {
              let trapLine1 = '';
              if (agg === 'avg') {
                const sumB = bNums.reduce((a, b) => a + b, 0);
                const avg10B = Math.floor((10 * sumB + Math.floor(bNums.length / 2)) / bNums.length);
                trapLine1 = `${Math.floor(avg10B / 10)}.${Math.abs(avg10B % 10)}`;
              } else if (agg === 'sum') {
                trapLine1 = String(bNums.reduce((a, b) => a + b, 0));
              } else if (agg === 'max') {
                trapLine1 = String(Math.max(...bNums));
              } else {
                trapLine1 = String(Math.min(...bNums));
              }
              trapDiff = line1 !== trapLine1;
            }

            if (bNums.length >= 1 && !trapDiff) continue;
            const flag = direction === 'gte' ? bNums.length >= threshold : bNums.length <= threshold;
            tests.push({
              input: loopKind === 'while' ? `${nums.join('\n')}\n0` : `${N}\n${nums.join('\n')}`,
              expected: `${line1}\n${flag ? 'YES' : 'NO'}`,
              nums,
              cntB: bNums.length,
              trapDiff,
              bNumsCount: bNums.length,
            });
            testBuilt = true;
            break;
          }
          if (!testBuilt) { validSuite = false; break; }
        }

        if (!validSuite || tests.length < 5) continue;
        if (!tests.some((t) => t.cntB === threshold) || !tests.some((t) => t.cntB === 0)) continue;
        if (threshold > 1 && !tests.some((t) => t.cntB === threshold - 1)) continue;
        if (!tests.some((t) => t.expected.endsWith('YES')) || !tests.some((t) => t.expected.endsWith('NO'))) continue;
        if (!tests[0].trapDiff || tests.filter((t) => t.trapDiff).length < 3 || tests.filter((t) => t.bNumsCount >= 1 && t.trapDiff).length < 2) continue;
        if (!checkVennAndSignificance(tests.map((t) => t.nums), 'count')) continue;

        const evalFlagPred = (nums: number[], pred: (x: number) => boolean): boolean => {
          const cnt = nums.filter(pred).length;
          return direction === 'gte' ? cnt >= threshold : cnt <= threshold;
        };
        const hasV1DiffInit = tests.some((t) => evalFlagPred(t.nums, c1.test) !== evalFlagPred(t.nums, compCond.test));
        const hasV2DiffInit = tests.some((t) => evalFlagPred(t.nums, c2.test) !== evalFlagPred(t.nums, compCond.test));

        if (!hasV1DiffInit || !hasV2DiffInit) {
          const extraSeed = `${tests.map((t) => t.nums.join(',')).join('|')}|${c1.py}|${c2.py}|${direction}|${threshold}|flagA`;
          const extraRng = makeRng(hashSeed(extraSeed));
          type FlagATestItem = typeof tests[number];

          const buildPatchedTest = (
            tIdx: number,
            bCnt: number,
            aCnt: number,
            cCnt: number
          ): FlagATestItem | null => {
            const N = tests[tIdx].nums.length;
            const nCnt = N - bCnt - aCnt - cCnt;
            if (bCnt < 0 || aCnt < 0 || cCnt < 0 || nCnt < 0) return null;
            if (bCnt > 0 && poolBoth.length === 0) return null;
            if (aCnt > 0 && poolAOnly.length === 0) return null;
            if (cCnt > 0 && poolBOnly.length === 0) return null;
            const nPool = poolNeither.length > 0 ? poolNeither : compNonMatching;
            if (nCnt > 0 && nPool.length === 0) return null;

            for (let att = 0; att < 60; att++) {
              let nums: number[] = [];
              for (let i = 0; i < bCnt; i++) nums.push(extraRng.pick(poolBoth));
              for (let i = 0; i < aCnt; i++) nums.push(extraRng.pick(poolAOnly));
              for (let i = 0; i < cCnt; i++) nums.push(extraRng.pick(poolBOnly));
              for (let i = 0; i < nCnt; i++) nums.push(extraRng.pick(nPool));
              nums = extraRng.shuffle(nums);

              const bNums = nums.filter((x) => compCond.test(x));
              const sum = nums.reduce((a, b) => a + b, 0);
              if (agg === 'avg' && Math.abs(20 * sum) % (2 * N) === N) continue;

              let line1 = '';
              if (agg === 'avg') {
                const avg10 = Math.floor((10 * sum + Math.floor(N / 2)) / N);
                line1 = `${Math.floor(avg10 / 10)}.${Math.abs(avg10 % 10)}`;
              } else if (agg === 'sum') {
                line1 = String(sum);
              } else if (agg === 'max') {
                line1 = String(Math.max(...nums));
              } else {
                line1 = String(Math.min(...nums));
              }

              let trapDiff = false;
              if (bNums.length === 0) {
                trapDiff = true;
              } else {
                let trapLine1 = '';
                if (agg === 'avg') {
                  const sumB = bNums.reduce((a, b) => a + b, 0);
                  const avg10B = Math.floor((10 * sumB + Math.floor(bNums.length / 2)) / bNums.length);
                  trapLine1 = `${Math.floor(avg10B / 10)}.${Math.abs(avg10B % 10)}`;
                } else if (agg === 'sum') {
                  trapLine1 = String(bNums.reduce((a, b) => a + b, 0));
                } else if (agg === 'max') {
                  trapLine1 = String(Math.max(...bNums));
                } else {
                  trapLine1 = String(Math.min(...bNums));
                }
                trapDiff = line1 !== trapLine1;
              }
              if (bNums.length >= 1 && !trapDiff) continue;

              const flag = direction === 'gte' ? bNums.length >= threshold : bNums.length <= threshold;
              return {
                input: loopKind === 'while' ? `${nums.join('\n')}\n0` : `${N}\n${nums.join('\n')}`,
                expected: `${line1}\n${flag ? 'YES' : 'NO'}`,
                nums,
                cntB: bNums.length,
                trapDiff,
                bNumsCount: bNums.length,
              };
            }
            return null;
          };

          const suiteOk = (cand: FlagATestItem[]): boolean => {
            if (!cand.some((t) => t.cntB === threshold) || !cand.some((t) => t.cntB === 0)) return false;
            if (threshold > 1 && !cand.some((t) => t.cntB === threshold - 1)) return false;
            if (!cand.some((t) => t.expected.endsWith('YES')) || !cand.some((t) => t.expected.endsWith('NO'))) return false;
            if (!cand[0].trapDiff || cand.filter((t) => t.trapDiff).length < 3 || cand.filter((t) => t.bNumsCount >= 1 && t.trapDiff).length < 2) return false;
            if (!checkVennAndSignificance(cand.map((t) => t.nums), 'count')) return false;
            if (!cand.some((t) => evalFlagPred(t.nums, c1.test) !== evalFlagPred(t.nums, compCond.test))) return false;
            if (!cand.some((t) => evalFlagPred(t.nums, c2.test) !== evalFlagPred(t.nums, compCond.test))) return false;
            return true;
          };

          const getPlansFor = (tIdx: number, needV1: boolean, needV2: boolean): Array<[number, number, number]> => {
            const origB = tests[tIdx].cntB;
            const plans: Array<[number, number, number]> = [];
            if (connective === 'or') {
              if (direction === 'gte') {
                const targets = Array.from(new Set([origB, threshold, threshold + 1])).filter((v) => v >= threshold);
                for (const tb of targets) {
                  if (needV1 && needV2 && threshold >= 2) {
                    const a = threshold - 1;
                    const c = tb - a;
                    if (c >= 1 && c < threshold) plans.push([0, a, c]);
                  } else if (needV1 && !needV2) {
                    const a = threshold - 1;
                    const c = tb - a;
                    if (c >= 1) plans.push([0, a, c]);
                  } else if (needV2 && !needV1) {
                    const c = threshold - 1;
                    const a = tb - c;
                    if (a >= 1) plans.push([0, a, c]);
                  }
                }
              } else {
                const targets = Array.from(new Set([origB, threshold + 1])).filter((v) => v >= threshold + 1);
                for (const tb of targets) {
                  if (needV1 && needV2) {
                    const a = Math.ceil(tb / 2);
                    const c = tb - a;
                    if (a <= threshold && c <= threshold) plans.push([0, a, c]);
                  } else if (needV1 && !needV2) {
                    const a = Math.min(threshold, tb - 1);
                    const c = tb - a;
                    if (c >= 1) plans.push([0, a, c]);
                  } else if (needV2 && !needV1) {
                    const c = Math.min(threshold, tb - 1);
                    const a = tb - c;
                    if (a >= 1) plans.push([0, a, c]);
                  }
                }
              }
            } else {
              if (direction === 'gte') {
                const bOpts = Array.from(new Set([origB, threshold - 1, 0])).filter((v) => v >= 0 && v < threshold);
                for (const b of bOpts) {
                  const a = needV1 ? threshold - b : 0;
                  const c = needV2 ? threshold - b : 0;
                  plans.push([b, a, c]);
                }
              } else {
                const bOpts = Array.from(new Set([origB, threshold, 0])).filter((v) => v >= 0 && v <= threshold);
                for (const b of bOpts) {
                  const a = needV1 ? threshold + 1 - b : 0;
                  const c = needV2 ? threshold + 1 - b : 0;
                  plans.push([b, a, c]);
                }
              }
            }
            return plans;
          };

          let patched = false;
          const indicesToTry = [3, 1, 4, 2].filter((idx) => idx < tests.length);
          const preserveOrder = (a: number, b: number) => {
            const aPreserve = getPlansFor(a, !hasV1DiffInit, !hasV2DiffInit).some(([bc, ac, cc]) => {
              const cnt = connective === 'or' ? bc + ac + cc : bc;
              return cnt === tests[a].cntB;
            });
            const bPreserve = getPlansFor(b, !hasV1DiffInit, !hasV2DiffInit).some(([bc, ac, cc]) => {
              const cnt = connective === 'or' ? bc + ac + cc : bc;
              return cnt === tests[b].cntB;
            });
            return Number(bPreserve) - Number(aPreserve);
          };
          const orderedIndices = [...indicesToTry].sort(preserveOrder);

          // 1) Prefer fixing in a single test (tests 2..5)
          for (const tIdx of orderedIndices) {
            for (const [bCnt, aCnt, cCnt] of getPlansFor(tIdx, !hasV1DiffInit, !hasV2DiffInit)) {
              const repl = buildPatchedTest(tIdx, bCnt, aCnt, cCnt);
              if (!repl) continue;
              const cand = tests.map((t, i) => (i === tIdx ? repl : t));
              if (suiteOk(cand)) {
                tests.splice(0, tests.length, ...cand);
                patched = true;
                break;
              }
            }
            if (patched) break;
          }

          // 2) Fallback: two separate tests (e.g., connective === 'or', gte, threshold === 1)
          if (!patched && !hasV1DiffInit && !hasV2DiffInit) {
            for (const t1 of indicesToTry) {
              for (const t2 of indicesToTry) {
                if (t1 === t2) continue;
                for (const [b1, a1, c1Cnt] of getPlansFor(t1, true, false)) {
                  const r1 = buildPatchedTest(t1, b1, a1, c1Cnt);
                  if (!r1) continue;
                  for (const [b2, a2, c2Cnt] of getPlansFor(t2, false, true)) {
                    const r2 = buildPatchedTest(t2, b2, a2, c2Cnt);
                    if (!r2) continue;
                    const cand = tests.map((t, i) => (i === t1 ? r1 : i === t2 ? r2 : t));
                    if (suiteOk(cand)) {
                      tests.splice(0, tests.length, ...cand);
                      patched = true;
                      break;
                    }
                  }
                  if (patched) break;
                }
                if (patched) break;
              }
              if (patched) break;
            }
          }
        }

        return buildTask16L3Data(LIMIT, NMAX, isIntegerMode, agg, 'A', threshold, direction, null, compCond, tests, 'two', loopKind);
      } else {
        // scheme === 'B': condA is compCond, condB is a single condition distinct from compCond parts
        const usedFams = new Set<string>([c1.diagFamily ?? c1.family, c2.diagFamily ?? c2.family]);
        const bFamChoices: CondFamily[] = isIntegerMode
          ? (['parity', 'divisibility', 'compare'] as CondFamily[]).filter((f) => !usedFams.has(f))
          : (['parity', 'divisibility', 'compare', 'ends_digit'] as CondFamily[]).filter((f) => !usedFams.has(f));
        if (bFamChoices.length === 0) continue;
        const bFam = rng.pick(bFamChoices);
        const condB = bFam === 'ends_digit'
          ? makeL3EndsDigitCondition(rng.int(0, 9), false, isIntegerMode)
          : makeConditionForFamily(bFam, rng, LIMIT, isIntegerMode, undefined, '_b');

        const vBoth: number[] = [];
        const vAOnly: number[] = [];
        const vBOnly: number[] = [];
        const vNeither: number[] = [];
        for (let i = 0; i < candidates.length; i++) {
          const x = candidates[i];
          const tA = compCond.test(x);
          const tB = condB.test(x);
          if (tA && tB) vBoth.push(x);
          else if (tA && !tB) vAOnly.push(x);
          else if (!tA && tB) vBOnly.push(x);
          else vNeither.push(x);
        }
        if (vBoth.length < 3 || vAOnly.length < 3 || vBOnly.length < 3 || vNeither.length < 3) continue;

        const pickFromABucket = (arr: number[]): number => {
          if (connective === 'or') {
            const c1Sub = arr.filter((x) => c1.test(x) && !c2.test(x));
            const c2Sub = arr.filter((x) => !c1.test(x) && c2.test(x));
            const bSub = arr.filter((x) => c1.test(x) && c2.test(x));
            const nonEmpty = [c1Sub, c2Sub, bSub].filter((a) => a.length > 0);
            if (nonEmpty.length > 0) return rng.pick(rng.pick(nonEmpty));
          }
          return rng.pick(arr);
        };

        const tests: { input: string; expected: string; nums: number[]; cntB: number; trapDiff: boolean; bNumsCount: number }[] = [];
        let validSuite = true;

        for (let t = 0; t < 5; t++) {
          const N = testNs[t];
          const targetB = targetCnts[t];
          if (targetB > N) { validSuite = false; break; }
          const targetNotB = N - targetB;

          let testBuilt = false;
          for (let numAttempt = 0; numAttempt < 25; numAttempt++) {
            let kBoth = targetB > 0 ? rng.int(1, Math.min(targetB, vBoth.length)) : 0;
            let kBOnly = targetB - kBoth;
            if (kBOnly > vBOnly.length) {
              kBOnly = vBOnly.length;
              kBoth = targetB - kBOnly;
            }
            let kAOnly = targetNotB > 0 ? rng.int(0, Math.min(targetNotB, vAOnly.length)) : 0;
            let kNeither = targetNotB - kAOnly;
            if (kNeither > vNeither.length) {
              kNeither = vNeither.length;
              kAOnly = targetNotB - kNeither;
            }
            if (kBoth + kAOnly === 0) {
              if (kAOnly < vAOnly.length && kNeither > 0) { kAOnly++; kNeither--; }
              else if (kBoth < vBoth.length && kBOnly > 0) { kBoth++; kBOnly--; }
              else continue;
            }

            let nums: number[] = [];
            for (let i = 0; i < kBoth; i++) nums.push(pickFromABucket(vBoth));
            for (let i = 0; i < kBOnly; i++) nums.push(rng.pick(vBOnly));
            for (let i = 0; i < kAOnly; i++) nums.push(pickFromABucket(vAOnly));
            for (let i = 0; i < kNeither; i++) nums.push(rng.pick(vNeither));
            nums = rng.shuffle(nums);

            const aNums = nums.filter((x) => compCond.test(x));
            const bNums = nums.filter((x) => condB.test(x));
            if (bNums.length !== targetB || ((agg === 'max' || agg === 'min') && aNums.length === 0)) continue;

            if (connective === 'or' && (agg === 'max' || agg === 'min') && aNums.length >= 2) {
              const bestVal = agg === 'max' ? Math.max(...aNums) : Math.min(...aNums);
              const worseA = poolAOnly.filter((x) => (agg === 'max' ? x < bestVal : x > bestVal));
              if (worseA.length > 0 && !mutatesOrNoParens(nums, bestVal, agg === 'max')) {
                const candidatePool = worseA.filter((x) => condB.test(x));
                const replIdx = nums.findIndex((x) => compCond.test(x) && x !== bestVal && (candidatePool.length > 0 ? condB.test(x) : !condB.test(x)));
                const replPool = candidatePool.length > 0 ? candidatePool : worseA.filter((x) => !condB.test(x));
                if (replIdx !== -1 && replPool.length > 0) {
                  nums.splice(replIdx, 1);
                  nums.push(rng.pick(replPool));
                }
              }
            }

            const aNumsF = nums.filter((x) => compCond.test(x));
            const bNumsF = nums.filter((x) => condB.test(x));
            if (bNumsF.length !== targetB || ((agg === 'max' || agg === 'min') && aNumsF.length === 0)) continue;

            const line1 = agg === 'sum'
              ? String(aNumsF.reduce((a, b) => a + b, 0))
              : agg === 'count'
                ? String(aNumsF.length)
                : agg === 'max'
                  ? String(Math.max(...aNumsF))
                  : String(Math.min(...aNumsF));

            let trapDiff = false;
            if (bNumsF.length === 0) {
              trapDiff = true;
            } else {
              const trapLine1 = agg === 'sum'
                ? String(bNumsF.reduce((a, b) => a + b, 0))
                : agg === 'count'
                  ? String(bNumsF.length)
                  : agg === 'max'
                    ? String(Math.max(...bNumsF))
                    : String(Math.min(...bNumsF));
              trapDiff = line1 !== trapLine1;
            }
            if (bNumsF.length >= 1 && !trapDiff) continue;

            const flag = direction === 'gte' ? bNumsF.length >= threshold : bNumsF.length <= threshold;
            tests.push({
              input: loopKind === 'while' ? `${nums.join('\n')}\n0` : `${N}\n${nums.join('\n')}`,
              expected: `${line1}\n${flag ? 'YES' : 'NO'}`,
              nums,
              cntB: bNumsF.length,
              trapDiff,
              bNumsCount: bNumsF.length,
            });
            testBuilt = true;
            break;
          }
          if (!testBuilt) { validSuite = false; break; }
        }

        if (!validSuite || tests.length < 5) continue;
        if (!tests.some((t) => t.cntB === threshold) || !tests.some((t) => t.cntB === 0)) continue;
        if (threshold > 1 && !tests.some((t) => t.cntB === threshold - 1)) continue;
        if (!tests.some((t) => t.expected.endsWith('YES')) || !tests.some((t) => t.expected.endsWith('NO'))) continue;
        if (!tests[0].trapDiff || tests.filter((t) => t.trapDiff).length < 3 || tests.filter((t) => t.bNumsCount >= 1 && t.trapDiff).length < 2) continue;
        if (!checkVennAndSignificance(tests.map((t) => t.nums), agg as 'sum' | 'count' | 'max' | 'min')) continue;
        if (connective === 'or' && (agg === 'max' || agg === 'min')) {
          const catches = tests.some((t) => mutatesOrNoParens(t.nums, Number(t.expected.split('\n')[0]), agg === 'max'));
          if (!catches) continue;
        }

        return buildTask16L3Data(LIMIT, NMAX, isIntegerMode, agg, 'B', threshold, direction, compCond, condB, tests, 'two', loopKind);
      }
    }
  }

  return null;
}

export function generateL3(rng: ReturnType<typeof makeRng>): Task16Data {
  const L3_COMPOUND_PROB = 0.89;
  const base = generateBaseL3WithMeta(rng);
  const { condA, condB } = base.params;

  const isSpecial =
    Boolean(condA && HEAVY_FAMILIES.includes(condA.family)) ||
    Boolean(condB && HEAVY_FAMILIES.includes(condB.family));
  if (isSpecial) {
    return base.data;
  }

  if (rng.next() >= L3_COMPOUND_PROB) {
    return base.data;
  }

  const compoundData = tryBuildCompoundL3(rng, base.params);
  return compoundData ?? base.data;
}

export const task16: TaskModule = {
  id: 16,
  title: 'Программирование (Обработка числовой последовательности)',
  description: 'Написание и отладка программы обработки последовательности чисел на Python.',
  topics: ['Программирование', 'Обработка последовательностей'], // TODO: уточнить формулировки
  maxPoints: 2,

  generate: (difficulty: Difficulty, rng: ReturnType<typeof makeRng>): Task16Data => {
    if (difficulty === 3) {
      return generateL3(rng);
    }
    if (difficulty === 2) {
      return generateL2(rng);
    }
    const LIMIT = rng.pick([1000, 3000, 5000, 10000, 30000]);
    const NMAX = rng.pick([100, 300, 500, 1000]);

    const templates = [
      'sum',
      'count_even',
      'count_odd',
      'count_gt_x',
      'max',
      'min',
      'count_div_k'
    ];

    const chosenTemplate = rng.pick(templates);

    let statement = '';
    let solutionCode = {
      python: '',
      pascal: '',
      cpp: ''
    };
    let explanation = '';
    let hint = '';
    let calc: (nums: number[]) => number = () => 0;

    let testCases: number[][] = [];
    let X = 0;
    let k = 0;

    switch (chosenTemplate) {
      case 'sum': {
        statement =
          'Напишите программу, которая вычисляет сумму последовательности натуральных чисел.\n' +
          `Программа получает на вход число N (1 ≤ N ≤ ${NMAX}), а затем N натуральных чисел, не превышающих ${LIMIT}, каждое с новой строки.\n` +
          'Программа должна вывести одно число — сумму всех введённых чисел.';

        calc = (nums) => nums.reduce((a, b) => a + b, 0);

        hint =
          'Так как количество элементов N известно, число повторений цикла задано заранее. До начала цикла создайте переменную-накопитель и присвойте ей значение 0. Внутри цикла считывайте очередное число и прибавляйте его к накопителю. Результат выводите один раз после завершения цикла, а не на каждом шаге.';

        explanation =
          `Алгоритм решения:\n` +
          `1. Считываем количество элементов N.\n` +
          `2. Создаём переменную-накопитель s = 0 для хранения текущей суммы.\n` +
          `3. В цикле N раз считываем очередное число x и прибавляем его к сумме (s += x).\n` +
          `4. По завершении цикла выводим полученную сумму s.\n` +
          `Типичная ошибка: вывод внутри цикла вместо вывода после него.`;

        solutionCode = {
          python: `n = int(input())\ns = 0\nfor _ in range(n):\n    x = int(input())\n    s += x\nprint(s)`,
          pascal: `var n, i, x: integer;\n  s: int64;\nbegin\n  readln(n);\n  s := 0;\n  for i := 1 to n do\n  begin\n    readln(x);\n    s := s + x;\n  end;\n  writeln(s);\nend.`,
          cpp: `#include <iostream>\nusing namespace std;\n\nint main() {\n    int n, x;\n    long long s = 0;\n    cin >> n;\n    for (int i = 0; i < n; i++) {\n        cin >> x;\n        s += x;\n    }\n    cout << s;\n    return 0;\n}`
        };

        const nSample = rng.int(3, 5);
        const sampleNums = Array.from({ length: nSample }, () => rng.int(5, 50));

        const n2 = rng.int(6, 8);
        const test2 = Array.from({ length: n2 }, (_, i) => {
          if (i % 3 === 0) return rng.int(1, Math.min(100, LIMIT));
          if (i % 3 === 1) return rng.int(Math.floor(LIMIT / 4), Math.floor(LIMIT / 2));
          return rng.int(Math.floor(LIMIT / 2), LIMIT);
        });

        const test3 = [rng.int(10, Math.min(500, LIMIT))];

        const n4 = rng.int(3, 6);
        const test4 = Array.from({ length: n4 }, () => 1);

        const n5 = rng.int(3, 6);
        const test5 = Array.from({ length: n5 }, () => rng.int(Math.max(1, LIMIT - 20), LIMIT));

        testCases = [sampleNums, test2, test3, test4, test5];
        break;
      }

      case 'count_even': {
        statement =
          'Напишите программу, которая определяет количество чётных чисел в последовательности.\n' +
          `Программа получает на вход число N (1 ≤ N ≤ ${NMAX}), а затем N натуральных чисел, не превышающих ${LIMIT}, каждое с новой строки.\n` +
          'Программа должна вывести одно число — количество чётных чисел.';

        calc = (nums) => nums.filter((x) => x % 2 === 0).length;

        hint =
          'Заведите переменную-счётчик и перед циклом присвойте ей ноль. Внутри цикла проверяйте остаток от деления очередного числа на 2. Если число чётное, увеличивайте счётчик ровно на единицу, а не прибавляйте само введённое число. Выведите счётчик по окончании цикла.';

        explanation =
          `Алгоритм решения:\n` +
          `1. Считываем количество элементов N.\n` +
          `2. Создаём переменную-счётчик count = 0.\n` +
          `3. В цикле N раз считываем очередное число x и проверяем условие чётности (x % 2 == 0). Если остаток от деления на 2 равен 0, увеличиваем счётчик count на 1.\n` +
          `4. По завершении цикла выводим значение счётчика count.\n` +
          `Типичная ошибка: прибавляют само число вместо единицы.`;

        solutionCode = {
          python: `n = int(input())\ncount = 0\nfor _ in range(n):\n    x = int(input())\n    if x % 2 == 0:\n        count += 1\nprint(count)`,
          pascal: `var n, i, x, count: integer;\nbegin\n  readln(n);\n  count := 0;\n  for i := 1 to n do\n  begin\n    readln(x);\n    if x mod 2 = 0 then\n      count := count + 1;\n  end;\n  writeln(count);\nend.`,
          cpp: `#include <iostream>\nusing namespace std;\n\nint main() {\n    int n, x, count = 0;\n    cin >> n;\n    for (int i = 0; i < n; i++) {\n        cin >> x;\n        if (x % 2 == 0) count++;\n    }\n    cout << count;\n    return 0;\n}`
        };

        const nSample = rng.int(3, 5);
        const sampleNums = Array.from({ length: nSample }, () => rng.int(1, 100));

        const n2 = rng.int(6, 8);
        const test2 = Array.from({ length: n2 }, () => {
          const mult = rng.int(1, Math.max(1, Math.floor(LIMIT / 2)));
          return mult * 2;
        });

        const n3 = rng.int(3, 6);
        const test3 = Array.from({ length: n3 }, () => rng.int(1, Math.min(50, Math.floor(LIMIT / 2))) * 2 - 1);

        const test4 = [rng.int(1, 100)];

        const test5 = [1, 2, Math.max(1, LIMIT - 1), LIMIT, 5];

        testCases = [sampleNums, test2, test3, test4, test5];
        break;
      }

      case 'count_odd': {
        statement =
          'Напишите программу, которая определяет количество нечётных чисел в последовательности.\n' +
          `Программа получает на вход число N (1 ≤ N ≤ ${NMAX}), а затем N натуральных чисел, не превышающих ${LIMIT}, каждое с новой строки.\n` +
          'Программа должна вывести одно число — количество нечётных чисел.';

        calc = (nums) => nums.filter((x) => x % 2 === 1).length;

        hint =
          'Заведите переменную-счётчик и перед циклом присвойте ей ноль. Внутри цикла проверяйте остаток от деления очередного числа на 2. Если число нечётное, увеличивайте счётчик ровно на единицу, а не прибавляйте само введённое число. Выведите счётчик по окончании цикла.';

        explanation =
          `Алгоритм решения:\n` +
          `1. Считываем количество элементов N.\n` +
          `2. Создаём переменную-счётчик count = 0.\n` +
          `3. В цикле N раз считываем очередное число x и проверяем условие нечётности (x % 2 != 0). Если остаток от деления на 2 не равен 0, увеличиваем счётчик count на 1.\n` +
          `4. По завершении цикла выводим значение счётчика count.\n` +
          `Типичная ошибка: прибавляют само число вместо единицы.`;

        solutionCode = {
          python: `n = int(input())\ncount = 0\nfor _ in range(n):\n    x = int(input())\n    if x % 2 != 0:\n        count += 1\nprint(count)`,
          pascal: `var n, i, x, count: integer;\nbegin\n  readln(n);\n  count := 0;\n  for i := 1 to n do\n  begin\n    readln(x);\n    if x mod 2 <> 0 then\n      count := count + 1;\n  end;\n  writeln(count);\nend.`,
          cpp: `#include <iostream>\nusing namespace std;\n\nint main() {\n    int n, x, count = 0;\n    cin >> n;\n    for (int i = 0; i < n; i++) {\n        cin >> x;\n        if (x % 2 != 0) count++;\n    }\n    cout << count;\n    return 0;\n}`
        };

        const nSample = rng.int(3, 5);
        const sampleNums = Array.from({ length: nSample }, () => rng.int(1, 100));

        const n2 = rng.int(6, 8);
        const test2 = Array.from({ length: n2 }, () => {
          const mult = rng.int(0, Math.max(0, Math.floor((LIMIT - 1) / 2)));
          return mult * 2 + 1;
        });

        const n3 = rng.int(3, 6);
        const test3 = Array.from({ length: n3 }, () => rng.int(1, Math.min(50, Math.floor(LIMIT / 2))) * 2);

        const test4 = [rng.int(1, 100)];

        const test5 = [1, 2, Math.max(1, LIMIT - 1), LIMIT, 4];

        testCases = [sampleNums, test2, test3, test4, test5];
        break;
      }

      case 'count_gt_x': {
        const minX = Math.max(20, Math.floor(LIMIT / 10));
        const maxX = Math.max(minX, Math.floor(LIMIT / 2));
        X = rng.int(minX, maxX);
        statement =
          `Напишите программу, которая определяет количество чисел в последовательности, строго больших ${X}.\n` +
          `Программа получает на вход число N (1 ≤ N ≤ ${NMAX}), а затем N натуральных чисел, не превышающих ${LIMIT}, каждое с новой строки.\n` +
          `Программа должна вывести одно число — количество чисел, больших ${X}.`;

        calc = (nums) => nums.filter((x) => x > X).length;

        hint =
          `Инициализируйте счётчик нулём до начала цикла. Внутри цикла сравнивайте каждое прочитанное число с числом ${X}. Для подсчёта подходят только числа, строго большие ${X}, само число ${X} подходить не должно. Увеличивайте счётчик на единицу при выполнении условия и выведите его после цикла.`;

        explanation =
          `Алгоритм решения:\n` +
          `1. Считываем количество элементов N.\n` +
          `2. Создаём переменную-счётчик count = 0.\n` +
          `3. В цикле N раз считываем очередное число x и проверяем условие x > ${X}. Если число строго больше ${X}, увеличиваем счётчик count на 1.\n` +
          `4. По завершении цикла выводим значение счётчика count.\n` +
          `Типичная ошибка: нестрогое неравенство вместо строгого.`;

        solutionCode = {
          python: `n = int(input())\ncount = 0\nfor _ in range(n):\n    x = int(input())\n    if x > ${X}:\n        count += 1\nprint(count)`,
          pascal: `var n, i, x, count: integer;\nbegin\n  readln(n);\n  count := 0;\n  for i := 1 to n do\n  begin\n    readln(x);\n    if x > ${X} then\n      count := count + 1;\n  end;\n  writeln(count);\nend.`,
          cpp: `#include <iostream>\nusing namespace std;\n\nint main() {\n    int n, x, count = 0;\n    cin >> n;\n    for (int i = 0; i < n; i++) {\n        cin >> x;\n        if (x > ${X}) count++;\n    }\n    cout << count;\n    return 0;\n}`
        };

        const nSample = rng.int(3, 5);
        const sampleNums = Array.from({ length: nSample }, () => rng.int(Math.max(1, X - 10), Math.min(LIMIT, X + 20)));

        const n2 = rng.int(6, 8);
        const test2 = Array.from({ length: n2 }, () => rng.int(X + 1, LIMIT));

        const n3 = rng.int(3, 6);
        const test3 = Array.from({ length: n3 }, () => rng.int(Math.max(1, X - 100), X));

        const test4 = [rng.int(Math.floor(LIMIT * 0.6), LIMIT)];

        const test5 = [Math.max(1, X - 5), X, Math.min(LIMIT, X + 1), X, rng.int(Math.floor(LIMIT * 0.5), LIMIT)];

        testCases = [sampleNums, test2, test3, test4, test5];
        break;
      }

      case 'max': {
        statement =
          'Напишите программу, которая находит максимальное число в последовательности натуральных чисел.\n' +
          `Программа получает на вход число N (1 ≤ N ≤ ${NMAX}), а затем N натуральных чисел, не превышающих ${LIMIT}, каждое с новой строки.\n` +
          'Программа должна вывести одно число — наибольшее из введённых чисел.';

        calc = (nums) => Math.max(...nums);

        hint =
          'До начала цикла запишите в переменную для ответа начальное значение 0, находящееся за пределами диапазона натуральных чисел. В цикле N раз считывайте очередное число и сравнивайте его с текущим максимумом. Если введённое число больше сохранённого ответа, обновляйте его значение. После завершения цикла выведите найденный максимум.';

        explanation =
          `Алгоритм решения:\n` +
          `1. Считываем количество элементов N.\n` +
          `2. Инициализируем переменную mx нулём. Поскольку все числа последовательности натуральные (не меньше 1), ноль гарантированно меньше любого введённого числа, и первое же прочитанное число заменит его.\n` +
          `3. В цикле N раз считываем очередное число x и сравниваем его с mx. Если x > mx, обновляем максимум: mx = x.\n` +
          `4. По завершении цикла выводим найденное значение mx.\n` +
          `Типичная ошибка: взять для максимума слишком большое начальное значение — тогда ни одно число последовательности его не превысит, и в ответе останется это начальное значение.`;

        solutionCode = {
          python: `n = int(input())\nmx = 0\nfor _ in range(n):\n    x = int(input())\n    if x > mx:\n        mx = x\nprint(mx)`,
          pascal: `var n, i, x, mx: integer;\nbegin\n  readln(n);\n  mx := 0;\n  for i := 1 to n do\n  begin\n    readln(x);\n    if x > mx then\n      mx := x;\n  end;\n  writeln(mx);\nend.`,
          cpp: `#include <iostream>\nusing namespace std;\n\nint main() {\n    int n, x, mx = 0;\n    cin >> n;\n    for (int i = 0; i < n; i++) {\n        cin >> x;\n        if (x > mx) mx = x;\n    }\n    cout << mx;\n    return 0;\n}`
        };

        const nSample = rng.int(3, 5);
        const sampleNums = Array.from({ length: nSample }, () => rng.int(10, Math.min(200, LIMIT)));

        const n2 = rng.int(6, 8);
        const val2 = rng.int(Math.floor(LIMIT / 4), Math.floor(LIMIT * 0.8));
        const test2 = Array.from({ length: n2 }, () => val2);

        const test3 = [rng.int(Math.floor(LIMIT * 0.6), LIMIT)];

        const test4 = [LIMIT, rng.int(1, Math.floor(LIMIT / 2)), rng.int(1, Math.floor(LIMIT / 2)), rng.int(1, Math.floor(LIMIT / 2))];

        const n5 = rng.int(6, 8);
        const maxVal5 = LIMIT;
        const maxIndex5 = rng.int(1, n5 - 2);
        const test5 = Array.from({ length: n5 }, (_, i) => {
          if (i === maxIndex5) return maxVal5;
          return rng.int(1, Math.max(1, Math.floor(LIMIT / 2)));
        });

        testCases = [sampleNums, test2, test3, test4, test5];
        break;
      }

      case 'min': {
        statement =
          'Напишите программу, которая находит минимальное число в последовательности натуральных чисел.\n' +
          `Программа получает на вход число N (1 ≤ N ≤ ${NMAX}), а затем N натуральных чисел, не превышающих ${LIMIT}, каждое с новой строки.\n` +
          'Программа должна вывести одно число — наименьшее из введённых чисел.';

        calc = (nums) => Math.min(...nums);

        hint =
          `До начала цикла сохраните в переменную для ответа границу ${LIMIT + 1}, заведомо превышающую любое допустимое число. В цикле N раз считывайте очередное число и сравнивайте его с текущим минимумом. Если новое число меньше текущего ответа, записывайте его в переменную. По окончании цикла выведите полученный минимум.`;

        explanation =
          `Алгоритм решения:\n` +
          `1. Считываем количество элементов N.\n` +
          `2. Инициализируем переменную mn значением ${LIMIT + 1}. По условию задачи числа не превышают ${LIMIT}, поэтому ${LIMIT + 1} гарантированно больше любого введённого числа, и первое же прочитанное число заменит его.\n` +
          `3. В цикле N раз считываем очередное число x и сравниваем его с mn. Если x < mn, обновляем минимум: mn = x.\n` +
          `4. По завершении цикла выводим найденное значение mn.\n` +
          `Типичная ошибка: взять для минимума ноль — тогда ответ всегда нуль; или подставить границу, не сверив её с условием задачи.`;

        solutionCode = {
          python: `n = int(input())\nmn = ${LIMIT + 1}\nfor _ in range(n):\n    x = int(input())\n    if x < mn:\n        mn = x\nprint(mn)`,
          pascal: `var n, i, x, mn: integer;\nbegin\n  readln(n);\n  mn := ${LIMIT + 1};\n  for i := 1 to n do\n  begin\n    readln(x);\n    if x < mn then\n      mn := x;\n  end;\n  writeln(mn);\nend.`,
          cpp: `#include <iostream>\nusing namespace std;\n\nint main() {\n    int n, x, mn = ${LIMIT + 1};\n    cin >> n;\n    for (int i = 0; i < n; i++) {\n        cin >> x;\n        if (x < mn) mn = x;\n    }\n    cout << mn;\n    return 0;\n}`
        };

        const nSample = rng.int(3, 5);
        const sampleNums = Array.from({ length: nSample }, () => rng.int(10, Math.min(200, LIMIT)));

        const n2Len = rng.int(6, 8);
        const val2 = rng.int(Math.floor(LIMIT * 0.6), LIMIT);
        const test2 = Array.from({ length: n2Len }, () => val2);

        const test3 = [rng.int(Math.floor(LIMIT * 0.7), LIMIT)];

        const test4 = [1, rng.int(Math.floor(LIMIT * 0.5), LIMIT), rng.int(Math.floor(LIMIT * 0.5), LIMIT), rng.int(Math.floor(LIMIT * 0.5), LIMIT)];

        const n5Len = rng.int(6, 8);
        const minVal5 = rng.int(Math.floor(LIMIT * 0.6), Math.floor(LIMIT * 0.7));
        const minIndex5 = rng.int(1, n5Len - 2);
        const test5 = Array.from({ length: n5Len }, (_, i) => {
          if (i === minIndex5) return minVal5;
          return rng.int(minVal5 + 10, LIMIT);
        });

        testCases = [sampleNums, test2, test3, test4, test5];
        break;
      }

      case 'count_div_k': {
        k = rng.int(2, 9);
        statement =
          `Напишите программу, которая определяет количество чисел в последовательности, кратных ${k}.\n` +
          `Программа получает на вход число N (1 ≤ N ≤ ${NMAX}), а затем N натуральных чисел, не превышающих ${LIMIT}, каждое с новой строки.\n` +
          `Программа должна вывести одно число — количество чисел, кратных ${k}.`;

        calc = (nums) => nums.filter((x) => x % k === 0).length;

        hint =
          `До начала цикла обнулите переменную-счётчик. Внутри цикла проверяйте, равен ли нулю остаток от деления очередного числа на ${k}. Используйте операцию взятия остатка, а не результат целочисленного деления. Если условие выполняется, прибавляйте единицу к счётчику.`;

        explanation =
          `Алгоритм решения:\n` +
          `1. Считываем количество элементов N.\n` +
          `2. Создаём переменную-счётчик count = 0.\n` +
          `3. В цикле N раз считываем очередное число x и проверяем условие кратности ${k} (x % ${k} == 0). Если остаток от деления на ${k} равен 0, увеличиваем счётчик count на 1.\n` +
          `4. По завершении цикла выводим значение счётчика count.\n` +
          `Типичная ошибка: путают остаток (%) и целочисленное деление (//).`;

        solutionCode = {
          python: `n = int(input())\ncount = 0\nfor _ in range(n):\n    x = int(input())\n    if x % ${k} == 0:\n        count += 1\nprint(count)`,
          pascal: `var n, i, x, count: integer;\nbegin\n  readln(n);\n  count := 0;\n  for i := 1 to n do\n  begin\n    readln(x);\n    if x mod ${k} = 0 then\n      count := count + 1;\n  end;\n  writeln(count);\nend.`,
          cpp: `#include <iostream>\nusing namespace std;\n\nint main() {\n    int n, x, count = 0;\n    cin >> n;\n    for (int i = 0; i < n; i++) {\n        cin >> x;\n        if (x % ${k} == 0) count++;\n    }\n    cout << count;\n    return 0;\n}`
        };

        const nSample = rng.int(3, 5);
        const sampleNums = [k, k + 1, k * 2, k * 3 + 1, k * 4];

        const n2Len = rng.int(6, 8);
        const test2 = Array.from({ length: n2Len }, () => {
          const mult = rng.int(1, Math.max(1, Math.floor(LIMIT / k)));
          return mult * k;
        });

        const n3 = rng.int(3, 6);
        const startMult = Math.max(1, Math.floor(LIMIT / (2 * k)));
        const test3 = Array.from({ length: n3 }, (_, i) => (startMult + i) * k + 1).filter((x) => x <= LIMIT);

        const test4 = [(Math.floor(LIMIT / k) - 1) * k];

        const test5 = [k, Math.max(1, k - 1), k * 2, Math.floor(LIMIT / 2), LIMIT - (LIMIT % k)];

        testCases = [sampleNums, test2, test3, test4, test5];
        break;
      }
    }

    const tests = testCases.map((nums) => {
      const inputStr = `${nums.length}\n${nums.join('\n')}`;
      const expectedStr = String(calc(nums));
      return {
        input: inputStr,
        expected: expectedStr
      };
    });

    const sampleInput = tests[0].input;
    const sampleOutput = tests[0].expected;

    return {
      statement,
      sampleInput,
      sampleOutput,
      tests,
      solutionCode,
      hint,
      explanation
    };
  },

  render: (taskData, state) => {
    return <Task16Component taskData={taskData as Task16Data} state={state} />;
  },

  check: (_taskData, userAnswer) => {
    const { score, maxScore } = parseUserAnswer16(userAnswer);
    if (score < 0) return false;
    return score === maxScore && maxScore > 0;
  },

  checkScore: (_taskData, userAnswer) => {
    const { score, maxScore, code } = parseUserAnswer16(userAnswer);
    if (!code.trim()) {
      return { score: 0, maxScore: 2 };
    }
    return { score: Math.max(0, score), maxScore: maxScore || 2 };
  }
};
