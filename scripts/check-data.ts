import { TASK13_TEXTS, TASK13_TABLES } from '../src/data/task13data';
import { WORKS, Work, Character } from '../src/data/texts11';
import { evaluateRelationQuestionData, countValidQuestionsForWork } from '../src/tasks/task11';
import { RAW_SENTENCES } from '../src/data/sentences';
import {
  LAST_NAMES_MALE,
  LAST_NAMES_FEMALE,
  FIRST_NAMES_MALE,
  FIRST_NAMES_FEMALE,
  DISTRICTS,
  SCHOOL_SUBJECTS,
  PRODUCT_CATEGORIES,
  PRODUCTS,
  SHOPS,
  DEPARTMENTS,
  CITIES,
  COUNTRIES,
  SPORTS,
  CAR_BRANDS,
  WEATHER_MONTHS,
  WIND_DIRECTIONS,
  TASK14_THEMES,
} from '../src/data/task14themes';
import {
  FILE_NAMES,
  EXTENSIONS,
  SITES,
  ZONES,
  PROTOCOLS,
  DIRS,
  DIRS_DATED,
  MAIL_DOMAINS,
  MAIL_LOGINS,
  INTRO_TEMPLATES_URL,
  INTRO_TEMPLATES_MAIL,
  MOVE_TEMPLATES,
} from '../src/data/urls';
import { rawWords, MALE_NAMES, FEMALE_NAMES } from '../src/data/words';
import {
  ROOT_DIRS_POOL,
  GENRE_AUTHORS,
  EXTENSION_GROUPS,
  EXTENSIONS as TASK12_EXTENSIONS,
  NAME_TEMPLATES,
  MASK_SINGLE_LETTERS,
  MASK_LETTER_PAIRS,
  ALLOWED_MASK_LETTERS,
  FOLDER_WORD_FORMS,
  QUESTION_OPENINGS,
  LOCATION_VERBS,
  TASK12_CONDITION_TYPES,
  TASK12_EXTENSION_EXCLUSION_RULES,
  TASK12_SIZE_QUERY_FORMAT,
  TASK12_SIZE_HINT_TEXT,
  TASK12_RANGE_QUERY_ENABLED,
} from '../src/data/task12Data';
import fs from 'fs';
import path from 'path';

interface Defect {
  datasetId: string;
  location: string;
  message: string;
  code?: string;
}

// Whitelist коротких значений (< 3 символов)
// Банки данных и поля, в которых допустимы значения короче 3 символов:
// - WIND_DIRECTIONS: одно- и двухбуквенные стороны света («С», «Ю», «СВ» и т.д.)
// - ZONES: короткие доменные зоны («ru», «su», «io» и т.д.)
// - EXTENSIONS: расширения файлов («7z», «gz», «py», «js» и т.д.)
// - CAR_BRANDS: короткие названия автомобильных марок («ИЖ», «GMC», «RAM» и т.д.)
// - FIRST_NAMES_MALE: короткие мужские имена («Ян» и т.д.)
// - FIRST_NAMES_FEMALE: короткие женские имена («Ия» и т.д.)
// - TASK13_TABLES_UNIT: единицы измерения в таблицах задания 13 («м», «кг», «%», «‰», «°C»)
const SHORT_ITEM_WHITELIST = new Set<string>([
  'WIND_DIRECTIONS',
  'ZONES',
  'EXTENSIONS',
  'CAR_BRANDS',
  'FIRST_NAMES_MALE',
  'FIRST_NAMES_FEMALE',
  'TASK13_TABLES_UNIT',
]);

// Минимальные размеры банков, от которых зависят циклы выбора в task14
const MIN_BANK_SIZES: Record<string, number> = {
  DISTRICTS: 4,
  SHOPS: 5,
  PRODUCT_CATEGORIES: 5,
  DEPARTMENTS: 4,
  CITIES: 4,
  COUNTRIES: 4,
  CAR_BRANDS: 4,
  WEATHER_MONTHS: 4,
};

interface BankStats {
  name: string;
  elements: number;
  errors: number;
  warnings: number;
  task12ConditionTypes?: string;
}
const bankStatsList: BankStats[] = [];

const FORBIDDEN_E_WORDS = [
  { wrong: /(?:^|[^а-яёА-ЯЁ])лед(?:$|[^а-яёА-ЯЁ])|подледн/i, right: 'лёд' },
  { wrong: /(?:^|[^а-яёА-ЯЁ])тверд/i, right: 'твёрд' },
  { wrong: /(?:^|[^а-яёА-ЯЁ])желоб/i, right: 'жёлоб' },
  { wrong: /(?:^|[^а-яёА-ЯЁ])соленос/i, right: 'солёнос' }
];

const defects: Defect[] = [];

function checkStringBank(
  bankName: string,
  items: string[],
  options?: {
    allowShort?: boolean;
    isSentenceBank?: boolean;
  }
): number {
  let errors = 0;
  const seen = new Set<string>();

  items.forEach((item, idx) => {
    const loc = `[${idx}]`;

    // 1. EMPTY_ITEM
    if (item.length === 0) {
      defects.push({
        datasetId: bankName,
        location: loc,
        message: '[EMPTY_ITEM] Пустая строка в банке',
        code: 'EMPTY_ITEM',
      });
      errors++;
      return;
    }

    // 2. TRIM
    if (item !== item.trim()) {
      defects.push({
        datasetId: bankName,
        location: loc,
        message: `[TRIM] Ведущие или концевые пробелы: "${item}"`,
        code: 'TRIM',
      });
      errors++;
    }

    // 3. DOUBLE_SPACE
    if (/\s{2,}/.test(item)) {
      defects.push({
        datasetId: bankName,
        location: loc,
        message: `[DOUBLE_SPACE] Двойной пробел: "${item}"`,
        code: 'DOUBLE_SPACE',
      });
      errors++;
    }

    // 4. DUP_ITEM
    if (seen.has(item)) {
      defects.push({
        datasetId: bankName,
        location: loc,
        message: `[DUP_ITEM] Точный дубль элемента внутри банка: "${item}"`,
        code: 'DUP_ITEM',
      });
      errors++;
    }
    seen.add(item);

    // 5. SHORT_ITEM (< 3 символов)
    const baseBankName = bankName.split(/[:.]/)[0];
    const isWhitelistedShort =
      options?.allowShort ||
      SHORT_ITEM_WHITELIST.has(bankName) ||
      SHORT_ITEM_WHITELIST.has(baseBankName);

    if (item.length < 3 && !isWhitelistedShort) {
      defects.push({
        datasetId: bankName,
        location: loc,
        message: `[SHORT_ITEM] Элемент короче 3 символов: "${item}"`,
        code: 'SHORT_ITEM',
      });
      errors++;
    }

    // 6. LATIN_HOMOGLYPH
    // Латинские омоглифы в русских словах (a c e o p x y k H B M T и др. внутри слова с кириллицей)
    const tokens = item.split(/[\s,.:;!?\-\/\\()"'`{}<>]+/);
    const hasMixedToken = tokens.some(tok => /[а-яёА-ЯЁ]/.test(tok) && /[a-zA-Z]/.test(tok));
    const isSingleWordBank =
      bankName.startsWith('rawWords') ||
      bankName.includes('NAMES') ||
      bankName === 'CITIES' ||
      bankName === 'COUNTRIES';
    const hasMixedLettersInItem = isSingleWordBank && /[а-яёА-ЯЁ]/.test(item) && /[a-zA-Z]/.test(item);

    if (hasMixedToken || hasMixedLettersInItem) {
      defects.push({
        datasetId: bankName,
        location: loc,
        message: `[LATIN_HOMOGLYPH] Латинские символы/омоглифы в русском слове: "${item}"`,
        code: 'LATIN_HOMOGLYPH',
      });
      errors++;
    }
  });

  bankStatsList.push({
    name: bankName,
    elements: items.length,
    errors,
    warnings: 0,
  });

  return errors;
}

function checkText(datasetId: string, location: string, text: string | undefined | null) {
  if (text === undefined || text === null) {
    defects.push({ datasetId, location, message: 'Отсутствует значение' });
    return;
  }
  if (typeof text !== 'string') return;

  if (text.trim().length === 0) {
    defects.push({ datasetId, location, message: 'Пустая строка / подпись' });
  }
  if (/\s{2,}/.test(text)) {
    defects.push({ datasetId, location, message: `Двойной пробел: "${text}"` });
  }
  FORBIDDEN_E_WORDS.forEach(({ wrong, right }) => {
    if (wrong.test(text) && !text.toLowerCase().includes(right)) {
      defects.push({ datasetId, location, message: `«е» вместо «ё» (ожидалось «${right}»): "${text}"` });
    }
  });
}

// 1. Проверка уникальности ID текстов
const textIds = new Set<string>();
TASK13_TEXTS.forEach(t => {
  if (textIds.has(t.id)) {
    defects.push({ datasetId: t.id, location: 'id', message: `Дублирующийся ID текста: ${t.id}` });
  }
  textIds.add(t.id);
  if (t.hasHeading && t.heading) checkText(t.id, 'heading', t.heading);
  checkText(t.id, 'body', t.body);
});

// 2. Проверка уникальности ID таблиц и структуры
const tableIds = new Set<string>();
TASK13_TABLES.forEach(tbl => {
  if (tableIds.has(tbl.id)) {
    defects.push({ datasetId: tbl.id, location: 'id', message: `Дублирующийся ID таблицы: ${tbl.id}` });
  }
  tableIds.add(tbl.id);

  if (tbl.objectColumnLabel) {
    checkText(tbl.id, 'objectColumnLabel', tbl.objectColumnLabel);
  }

  const rowIds = new Set<string>();
  tbl.rows.forEach(r => {
    if (rowIds.has(r.id)) {
      defects.push({ datasetId: tbl.id, location: `row[${r.id}]`, message: `Дублирующийся ID строки: ${r.id}` });
    }
    rowIds.add(r.id);
    checkText(tbl.id, `row[${r.id}] label`, r.label);
  });

  const colIds = new Set<string>();
  tbl.columns.forEach(c => {
    if (colIds.has(c.id)) {
      defects.push({ datasetId: tbl.id, location: `col[${c.id}]`, message: `Дублирующийся ID столбца: ${c.id}` });
    }
    colIds.add(c.id);
    checkText(tbl.id, `col[${c.id}] label`, c.label);
    if (c.unit) checkText(tbl.id, `col[${c.id}] unit`, c.unit);

    // Проверка заполнения значений по строкам
    tbl.rows.forEach(r => {
      const val = c.values[r.id];
      if (val === undefined || val === null) {
        defects.push({ datasetId: tbl.id, location: `col[${c.id}].values[${r.id}]`, message: 'Отсутствует значение для строки' });
      } else if (typeof val === 'string') {
        checkText(tbl.id, `col[${c.id}].values[${r.id}]`, val);
      } else if (typeof val === 'object') {
        if (val.min > val.max) {
          defects.push({ datasetId: tbl.id, location: `col[${c.id}].values[${r.id}]`, message: `min (${val.min}) > max (${val.max})` });
        }
        if (val.step <= 0) {
          defects.push({ datasetId: tbl.id, location: `col[${c.id}].values[${r.id}]`, message: `step (${val.step}) <= 0` });
        }
      }
    });
  });

  // Проверка titleRow
  if (tbl.titleRow !== undefined && tbl.titleRow !== null) {
    if (typeof tbl.titleRow !== 'string' || tbl.titleRow.trim().length === 0) {
      defects.push({
        datasetId: tbl.id,
        location: 'titleRow',
        message: 'Пустая строка titleRow',
        code: 'EMPTY_ITEM'
      });
    } else {
      checkText(tbl.id, 'titleRow', tbl.titleRow);

      if (tbl.level === 1) {
        defects.push({
          datasetId: tbl.id,
          location: 'titleRow',
          message: `titleRow допустим только на уровнях 2 и 3 (задан на L1): "${tbl.titleRow}"`,
          code: 'TITLE_ON_L1'
        });
      }

      if (tbl.titleRow.length > 60) {
        defects.push({
          datasetId: tbl.id,
          location: 'titleRow',
          message: `Длина titleRow превышает 60 символов (${tbl.titleRow.length}): "${tbl.titleRow}"`,
          code: 'TITLE_TOO_LONG'
        });
      }

      if (tbl.titleRow.trim().endsWith('.')) {
        defects.push({
          datasetId: tbl.id,
          location: 'titleRow',
          message: `titleRow не должен заканчиваться точкой: "${tbl.titleRow}"`,
          code: 'TITLE_TRAILING_DOT'
        });
      }
    }
  }

  // Проверка headerGroups
  tbl.headerGroups?.forEach(hg => {
    checkText(tbl.id, `headerGroup[${hg.label}]`, hg.label);
    if (hg.columnIds.length === 0) {
      defects.push({ datasetId: tbl.id, location: `headerGroup[${hg.label}]`, message: 'Пустой список columnIds' });
    }
    hg.columnIds.forEach(cid => {
      if (!colIds.has(cid)) {
        defects.push({ datasetId: tbl.id, location: `headerGroup[${hg.label}]`, message: `Неизвестный columnId: ${cid}` });
      }
    });
  });

  if (tbl.totalsRow) {
    checkText(tbl.id, 'totalsRow', tbl.totalsRow.label);
  }
});

// 3. Проверка тегов
[1, 2, 3].forEach(lvl => {
  const levelTexts = TASK13_TEXTS.filter(t => t.level === lvl);
  const levelTables = TASK13_TABLES.filter(t => t.level === lvl);
  if (levelTexts.length === 0) {
    defects.push({ datasetId: `level-${lvl}`, location: 'texts', message: `Нет текстов для уровня ${lvl}` });
  }
  if (levelTables.length === 0) {
    defects.push({ datasetId: `level-${lvl}`, location: 'tables', message: `Нет таблиц для уровня ${lvl}` });
  }
  const matchingPairs = levelTexts.flatMap(t =>
    levelTables.filter(tbl => t.tags.some(tag => tbl.tags.includes(tag)))
  );
  if (matchingPairs.length === 0) {
    defects.push({ datasetId: `level-${lvl}`, location: 'tags', message: `Нет совпадающих пар текстов и таблиц по тегам для уровня ${lvl}` });
  }
});

// ==========================================
// 4. Проверка данных Задания 11 (texts11)
// ==========================================

function normalizeForComparison(s: string): string {
  return s.toLowerCase();
}

type Task11IssueCode =
  | 'NOT_FOUND'
  | 'AMBIGUOUS'
  | 'MULTI_LOCAL'
  | 'WRONG_WORK'
  | 'EMPTY'
  | 'DUP_ACTION'
  | 'DUPLICATE'
  | 'NO_ANCHOR'
  | 'COPYPASTE'
  | 'BAD_REF'
  | 'CIRCULAR';

interface Task11Issue {
  workId: string;
  clueType: 'phrase' | 'hook' | 'relation' | 'action' | 'anchor' | 'situation';
  text: string;
  code: Task11IssueCode;
  detail?: string;
  ownCount?: number;
  lines?: number[];
  isWarning?: boolean;
}

const task11Errors: Task11Issue[] = [];
const task11TableItems: Task11Issue[] = [];
const task11Warnings: string[] = [];

// A. Уникальность work.id
const workIds = new Set<string>();
WORKS.forEach(w => {
  if (workIds.has(w.id)) {
    const err: Task11Issue = {
      workId: w.id,
      clueType: 'relation',
      text: w.id,
      code: 'AMBIGUOUS',
      detail: `Дублирующийся work.id: ${w.id}`
    };
    task11Errors.push(err);
    task11TableItems.push(err);
    defects.push({ datasetId: `task11:${w.id}`, location: 'work.id', message: `Дублирующийся work.id: ${w.id}` });
  }
  workIds.add(w.id);
});

// B. Существование файлов по work.path и чтение
const normalizedWorkTexts: Record<string, string> = {};
const workRawTexts: Record<string, string> = {};
const workLines: Record<string, string[]> = {};

WORKS.forEach(w => {
  const fullPath = path.join(process.cwd(), 'public', 'texts', w.path);
  if (!fs.existsSync(fullPath)) {
    const err: Task11Issue = {
      workId: w.id,
      clueType: 'relation',
      text: w.path,
      code: 'NOT_FOUND',
      detail: `Файл не найден по пути: ${w.path}`
    };
    task11Errors.push(err);
    task11TableItems.push(err);
    defects.push({ datasetId: `task11:${w.id}`, location: 'work.path', message: `Файл не найден: public/texts/${w.path}` });
  } else {
    const raw = fs.readFileSync(fullPath, 'utf8');
    if (!raw || !raw.trim()) {
      const err: Task11Issue = {
        workId: w.id,
        clueType: 'relation',
        text: w.path,
        code: 'EMPTY',
        detail: `Файл пуст: ${w.path}`
      };
      task11Errors.push(err);
      task11TableItems.push(err);
      defects.push({ datasetId: `task11:${w.id}`, location: 'work.path', message: `Файл пуст: public/texts/${w.path}` });
    } else {
      normalizedWorkTexts[w.id] = normalizeForComparison(raw);
      workRawTexts[w.id] = raw;
      workLines[w.id] = raw.split(/\r?\n/);
    }
  }
});

// C & E. Проверка подсказок phrase, hook, relation
const countsByType = {
  phrase: 0,
  hook: 0,
  relation: 0,
  action: 0,
  anchor: 0,
  situation: 0
};

const errorsByCode: Record<Task11IssueCode, number> = {
  NOT_FOUND: 0,
  AMBIGUOUS: 0,
  MULTI_LOCAL: 0,
  WRONG_WORK: 0,
  EMPTY: 0,
  DUP_ACTION: 0,
  DUPLICATE: 0,
  NO_ANCHOR: 0,
  COPYPASTE: 0,
  BAD_REF: 0,
  CIRCULAR: 0
};

function recordTask11Error(err: Task11Issue) {
  err.isWarning = false;
  task11Errors.push(err);
  task11TableItems.push(err);
  errorsByCode[err.code] = (errorsByCode[err.code] || 0) + 1;
  defects.push({
    datasetId: `task11:${err.workId}`,
    location: `${err.clueType} [${err.code}]`,
    message: err.detail ? `${err.text.slice(0, 60)} (${err.detail})` : `${err.text.slice(0, 60)}`
  });
}

function formatLineNumbers(lineOccurrences: number[]): string {
  const countsByLine = new Map<number, number>();
  lineOccurrences.forEach(l => {
    countsByLine.set(l, (countsByLine.get(l) || 0) + 1);
  });

  const entries: string[] = [];
  countsByLine.forEach((count, line) => {
    if (count > 1) {
      entries.push(`строка ${line} (×${count})`);
    } else {
      entries.push(`строка ${line}`);
    }
  });

  return entries.join(', ');
}

let multiLocalWarningsCount = 0;
let suppressedMultiLocalCount = 0;

function recordTask11Warning(warn: Task11Issue) {
  warn.isWarning = true;
  task11TableItems.push(warn);
  if (warn.code === 'MULTI_LOCAL') {
    multiLocalWarningsCount++;
  }
  const linesStr = warn.lines && warn.lines.length > 0 ? ` (${formatLineNumbers(warn.lines)})` : '';
  task11Warnings.push(`[${warn.workId}] [${warn.clueType}] MULTI_LOCAL: "${warn.text}" — вхождений в своём файле: ${warn.ownCount}${linesStr}`);
}

function findOccurrencesAndLines(
  workId: string,
  query: string
): { ownCount: number; lines: number[] } {
  const fullText = normalizedWorkTexts[workId] || '';
  const lines = workLines[workId] || [];
  if (!query) {
    return { ownCount: 0, lines: [] };
  }

  let ownCount = 0;
  let pos = 0;
  while ((pos = fullText.indexOf(query, pos)) !== -1) {
    ownCount++;
    pos += query.length;
  }

  const lineNumbers: number[] = [];
  lines.forEach((line, idx) => {
    const lineLower = line.toLowerCase();
    let lPos = 0;
    while ((lPos = lineLower.indexOf(query, lPos)) !== -1) {
      lineNumbers.push(idx + 1);
      lPos += query.length;
    }
  });

  return { ownCount, lines: lineNumbers };
}

function isSelfAnswering(query: string | undefined | null, character: Character | undefined): boolean {
  if (!character || !query) return false;
  const q = query.toLowerCase().trim();
  const parts = [character.name, character.surname, character.patronymic]
    .filter((p): p is string => !!p && !!p.trim())
    .map(p => p.toLowerCase().trim());
  return parts.some(p => p === q || p.includes(q) || q.includes(p));
}

function getAnsweringCharacterForRelation(w: Work, targetName: string): Character | undefined {
  const tLower = targetName.toLowerCase().trim();
  return w.characters.find(c => {
    const parts = [c.name, c.surname, c.patronymic]
      .filter((p): p is string => !!p && !!p.trim())
      .map(p => p.toLowerCase().trim());
    return parts.some(p => p === tLower || tLower.includes(p) || p.includes(tLower));
  });
}

interface SubstringOnlyClue {
  workId: string;
  clueType: string;
  clue: string;
  containerWords: string[];
  lines: number[];
}

const substringOnlyClues: SubstringOnlyClue[] = [];

function checkAndRecordSubstringOnly(workId: string, clueType: string, rawClue: string | undefined | null) {
  if (!rawClue || !rawClue.trim()) return;
  const q = rawClue.toLowerCase().trim();
  const lines = workLines[workId] || [];
  let total = 0;
  let partOfLonger = 0;
  const containers = new Set<string>();
  const lineOccurrences: number[] = [];

  const isLetter = (ch: string) => /\p{L}/u.test(ch);

  lines.forEach((line, idx) => {
    const lLower = line.toLowerCase();
    let pos = 0;
    while ((pos = lLower.indexOf(q, pos)) !== -1) {
      total++;
      const before = pos > 0 ? line[pos - 1] : '';
      const after = pos + q.length < line.length ? line[pos + q.length] : '';
      const isEmbedded = isLetter(before) || isLetter(after);
      if (isEmbedded) {
        partOfLonger++;
        let s = pos;
        while (s > 0 && isLetter(line[s - 1])) s--;
        let e = pos + q.length;
        while (e < line.length && isLetter(line[e])) e++;
        containers.add(line.slice(s, e));
      }
      lineOccurrences.push(idx + 1);
      pos += q.length;
    }
  });

  if (total > 0 && total === partOfLonger) {
    substringOnlyClues.push({
      workId,
      clueType,
      clue: rawClue,
      containerWords: Array.from(containers),
      lines: lineOccurrences
    });
  }
}

function checkLiteralClue(
  workId: string,
  clueType: 'phrase' | 'hook' | 'relation',
  rawText: string | undefined | null,
  seenInWork: Set<string>,
  answeringChar?: Character
) {
  countsByType[clueType]++;
  if (!rawText || !rawText.trim()) {
    recordTask11Error({ workId, clueType, text: '', code: 'EMPTY' });
    return;
  }
  const normQuery = normalizeForComparison(rawText);
  if (!normQuery) {
    recordTask11Error({ workId, clueType, text: rawText, code: 'EMPTY' });
    return;
  }

  checkAndRecordSubstringOnly(workId, clueType, rawText);

  // Проверка дублирования внутри одного произведения
  const clueKey = `${clueType}:${normQuery}`;
  if (seenInWork.has(clueKey)) {
    recordTask11Error({
      workId,
      clueType,
      text: rawText,
      code: 'DUPLICATE',
      detail: `Подсказка типа ${clueType} продублирована внутри одного произведения`
    });
  } else {
    seenInWork.add(clueKey);
  }

  const { ownCount, lines } = findOccurrencesAndLines(workId, normQuery);
  const otherWorks: string[] = [];
  for (const [id, fullText] of Object.entries(normalizedWorkTexts)) {
    if (id !== workId && fullText.includes(normQuery)) {
      otherWorks.push(id);
    }
  }

  if (otherWorks.length >= 1) {
    recordTask11Error({
      workId,
      clueType,
      text: rawText,
      code: 'AMBIGUOUS',
      ownCount,
      lines,
      detail: `Найдено в других работах (${otherWorks.length}): ${otherWorks.join(', ')}`
    });
  } else if (ownCount === 0) {
    recordTask11Error({
      workId,
      clueType,
      text: rawText,
      code: 'NOT_FOUND',
      ownCount: 0,
      lines: [],
      detail: `Не найдено в файле произведения ${workId}`
    });
  } else if (ownCount >= 2) {
    if (isSelfAnswering(rawText, answeringChar)) {
      suppressedMultiLocalCount++;
    } else {
      recordTask11Warning({
        workId,
        clueType,
        text: rawText,
        code: 'MULTI_LOCAL',
        ownCount,
        lines,
        detail: `Вхождений: ${ownCount}, ${formatLineNumbers(lines)}`
      });
    }
  }
}

// D. Проверка action на непустоту и уникальность
const seenActions = new Map<string, { workId: string; charId: string }>();

WORKS.forEach(w => {
  if (w.isStub) return;
  const seenInWork = new Set<string>();

  // E. Проверка наличия хотя бы одной подсказки каждого типа (warning)
  if (w.phrases.length === 0) {
    task11Warnings.push(`[${w.id}] Нет ни одной подсказки типа phrase`);
  }
  if (w.hooks.length === 0) {
    task11Warnings.push(`[${w.id}] Нет ни одной подсказки типа hook`);
  }
  if (w.relations.length === 0) {
    task11Warnings.push(`[${w.id}] Нет ни одной подсказки типа relation`);
  }

  // Phrases
  w.phrases.forEach(p => {
    checkLiteralClue(w.id, 'phrase', p.quote, seenInWork);
    if (p.aboutId !== undefined) {
      const aboutChar = w.characters.find(c => c.id === p.aboutId);
      if (!aboutChar) {
        recordTask11Error({
          workId: w.id,
          clueType: 'phrase',
          text: p.aboutId,
          code: 'BAD_REF',
          detail: `aboutId "${p.aboutId}" не найден среди characters произведения ${w.id}`
        });
      }
    }
  });

  // Situations
  (w.situations || []).forEach(s => {
    countsByType.situation++;
    if (!s.text || !s.text.trim()) {
      recordTask11Error({ workId: w.id, clueType: 'situation', text: '', code: 'EMPTY', detail: 'Пустой text в Situation' });
      return;
    }
    if (!s.anchor || !s.anchor.trim()) {
      recordTask11Error({ workId: w.id, clueType: 'situation', text: s.text, code: 'EMPTY', detail: 'Пустой anchor в Situation' });
      return;
    }

    if (!s.text.toLowerCase().includes(s.anchor.toLowerCase())) {
      recordTask11Error({
        workId: w.id,
        clueType: 'situation',
        text: s.anchor,
        code: 'NO_ANCHOR',
        detail: `anchor "${s.anchor}" отсутствует внутри text "${s.text}"`
      });
    }

    const normText = normalizeForComparison(s.text);
    for (const [fId, fullText] of Object.entries(normalizedWorkTexts)) {
      if (fullText.includes(normText)) {
        recordTask11Error({
          workId: w.id,
          clueType: 'situation',
          text: s.text,
          code: 'COPYPASTE',
          detail: `Текст ситуации целиком скопирован из файла ${fId}`
        });
      }
    }

    checkAndRecordSubstringOnly(w.id, 'situation', s.anchor);

    const normAnchor = normalizeForComparison(s.anchor);
    const { ownCount, lines } = findOccurrencesAndLines(w.id, normAnchor);
    const otherWorks: string[] = [];
    for (const [id, fullText] of Object.entries(normalizedWorkTexts)) {
      if (id !== w.id && fullText.includes(normAnchor)) {
        otherWorks.push(id);
      }
    }

    const answeringChar = w.characters.find(c => c.id === s.answerId);

    if (otherWorks.length >= 1) {
      recordTask11Error({
        workId: w.id,
        clueType: 'situation',
        text: s.anchor,
        code: 'AMBIGUOUS',
        ownCount,
        lines,
        detail: `Найдено в других работах (${otherWorks.length}): ${otherWorks.join(', ')}`
      });
    } else if (ownCount === 0) {
      recordTask11Error({
        workId: w.id,
        clueType: 'situation',
        text: s.anchor,
        code: 'NOT_FOUND',
        ownCount: 0,
        lines: [],
        detail: `Не найдено в файле произведения ${w.id}`
      });
    } else if (ownCount >= 2) {
      if (isSelfAnswering(s.anchor, answeringChar)) {
        suppressedMultiLocalCount++;
      } else {
        recordTask11Warning({
          workId: w.id,
          clueType: 'situation',
          text: s.anchor,
          code: 'MULTI_LOCAL',
          ownCount,
          lines,
          detail: `Вхождений: ${ownCount}, ${formatLineNumbers(lines)}`
        });
      }
    }

    const char = w.characters.find(c => c.id === s.answerId);
    if (!char) {
      recordTask11Error({
        workId: w.id,
        clueType: 'situation',
        text: s.answerId,
        code: 'BAD_REF',
        detail: `answerId "${s.answerId}" не найден среди characters произведения ${w.id}`
      });
    } else {
      const ansNames = [char.name, char.surname].filter((n): n is string => !!n);
      for (const n of ansNames) {
        if (normAnchor.includes(n.toLowerCase())) {
          recordTask11Error({
            workId: w.id,
            clueType: 'situation',
            text: s.anchor,
            code: 'CIRCULAR',
            detail: `anchor "${s.anchor}" содержит имя или фамилию персонажа "${n}"`
          });
        }
      }
    }
  });

  // Hooks
  w.hooks.forEach(h => {
    const ansChar = w.characters.find(c => c.id === h.leadsTo);
    checkLiteralClue(w.id, 'hook', h.word, seenInWork, ansChar);
  });

  // Relations
  w.relations.forEach(r => {
    const ansChar = getAnsweringCharacterForRelation(w, r.targetName);
    checkLiteralClue(w.id, 'relation', r.targetName, seenInWork, ansChar);
  });

  // Characters actions
  w.characters.forEach(c => {
    if (c.action !== undefined) {
      countsByType.action++;
      const actionText = c.action;
      if (!actionText || !actionText.trim()) {
        recordTask11Error({ workId: w.id, clueType: 'action', text: '', code: 'EMPTY' });
      } else {
        const trimmed = actionText.trim();
        if (seenActions.has(trimmed)) {
          const prev = seenActions.get(trimmed)!;
          recordTask11Error({
            workId: w.id,
            clueType: 'action',
            text: trimmed,
            code: 'DUP_ACTION',
            detail: `Дубликат с ${prev.workId}:${prev.charId}`
          });
        } else {
          seenActions.set(trimmed, { workId: w.id, charId: c.id });
        }
      }
    }

    // Role and action CIRCULAR check
    if (c.acts !== false && (c.role || c.action)) {
      const names = [c.name, c.surname].filter((n): n is string => !!n);
      const combined = `${c.role || ''} ${c.action || ''}`.toLowerCase();
      for (const n of names) {
        if (n.length >= 3 && combined.includes(n.toLowerCase())) {
          recordTask11Error({
            workId: w.id,
            clueType: 'action',
            text: `${c.role || ''} ${c.action || ''}`,
            code: 'CIRCULAR',
            detail: `Роль или действие персонажа ${c.id} содержит его имя/фамилию "${n}"`
          });
        }
      }
    }

    // Anchor check for active characters with non-empty action
    if (c.acts !== false && c.action && c.action.trim()) {
      countsByType.anchor++;
      if (!c.anchor || !c.anchor.trim()) {
        recordTask11Error({
          workId: w.id,
          clueType: 'anchor',
          text: `[${c.id}] (нет anchor)`,
          code: 'EMPTY',
          detail: `Отсутствует anchor для действующего персонажа ${c.id}`
        });
      } else {
        checkAndRecordSubstringOnly(w.id, 'anchor', c.anchor);

        const normAnchor = normalizeForComparison(c.anchor);
        const { ownCount, lines } = findOccurrencesAndLines(w.id, normAnchor);
        const otherWorks: string[] = [];
        for (const [id, fullText] of Object.entries(normalizedWorkTexts)) {
          if (id !== w.id && fullText.includes(normAnchor)) {
            otherWorks.push(id);
          }
        }

        if (otherWorks.length >= 1) {
          recordTask11Error({
            workId: w.id,
            clueType: 'anchor',
            text: c.anchor,
            code: 'AMBIGUOUS',
            ownCount,
            lines,
            detail: `Найдено в других работах (${otherWorks.length}): ${otherWorks.join(', ')}`
          });
        } else if (ownCount === 0) {
          recordTask11Error({
            workId: w.id,
            clueType: 'anchor',
            text: c.anchor,
            code: 'NOT_FOUND',
            ownCount: 0,
            lines: [],
            detail: `Не найдено в файле произведения ${w.id}`
          });
        } else if (ownCount >= 2) {
          if (isSelfAnswering(c.anchor, c)) {
            suppressedMultiLocalCount++;
          } else {
            recordTask11Warning({
              workId: w.id,
              clueType: 'anchor',
              text: c.anchor,
              code: 'MULTI_LOCAL',
              ownCount,
              lines,
              detail: `Вхождений: ${ownCount}, ${formatLineNumbers(lines)}`
            });
          }
        }
      }
    }
  });
});

// Вывод отчёта по заданию 11
console.log('\n======================================================');
console.log('            ВАЛИДАЦИЯ ДАННЫХ ЗАДАНИЯ 11');
console.log('======================================================\n');

if (task11TableItems.length > 0) {
  console.log('ТАБЛИЦА ОШИБОК И ПРЕДУПРЕЖДЕНИЙ ЗАДАНИЯ 11:');
  console.log('work.id | тип подсказки | текст подсказки (до 60 симв.) | код проблемы | вхождений в своём файле');
  console.log('---|---|---|---|---');
  task11TableItems.forEach(e => {
    const textSnippet = (e.text.length > 60 ? e.text.slice(0, 57) + '...' : e.text).replace(/\n/g, ' ');
    let occStr = '-';
    if (e.ownCount !== undefined) {
      if (e.code === 'MULTI_LOCAL' && e.lines && e.lines.length > 0) {
        occStr = `${e.ownCount} (${formatLineNumbers(e.lines)})`;
      } else {
        occStr = `${e.ownCount}`;
      }
    }
    console.log(`${e.workId} | ${e.clueType} | "${textSnippet}" | ${e.code} | ${occStr}`);
  });
  console.log('');
}

if (substringOnlyClues.length > 0) {
  console.log('ПОДСКАЗКИ, ВСТРЕЧАЮЩИЕСЯ ТОЛЬКО КАК ЧАСТЬ БОЛЕЕ ДЛИННОГО СЛОВА:');
  console.log('work.id | тип | строка подсказки | найденное слово-контейнер | номера строк');
  console.log('---|---|---|---|---');
  substringOnlyClues.forEach(s => {
    console.log(`${s.workId} | ${s.clueType} | "${s.clue}" | ${s.containerWords.join(', ')} | ${formatLineNumbers(s.lines)}`);
  });
  console.log('');
}

console.log('СВОДКА ЗАДАНИЯ 11:');
console.log(`  - Проверено подсказок по типам:`);
console.log(`      * phrase:    ${countsByType.phrase}`);
console.log(`      * hook:      ${countsByType.hook}`);
console.log(`      * relation:  ${countsByType.relation}`);
console.log(`      * action:    ${countsByType.action}`);
console.log(`      * anchor:    ${countsByType.anchor}`);
console.log(`      * situation: ${countsByType.situation}`);
console.log(`      * ВСЕГО:     ${countsByType.phrase + countsByType.hook + countsByType.relation + countsByType.action + countsByType.anchor + countsByType.situation}`);
console.log(`  - Число ошибок по кодам:`);
console.log(`      * NOT_FOUND:  ${errorsByCode.NOT_FOUND}`);
console.log(`      * AMBIGUOUS:  ${errorsByCode.AMBIGUOUS}`);
console.log(`      * WRONG_WORK: ${errorsByCode.WRONG_WORK}`);
console.log(`      * EMPTY:      ${errorsByCode.EMPTY}`);
console.log(`      * DUP_ACTION: ${errorsByCode.DUP_ACTION}`);
console.log(`      * DUPLICATE:  ${errorsByCode.DUPLICATE}`);
console.log(`      * NO_ANCHOR:  ${errorsByCode.NO_ANCHOR}`);
console.log(`      * COPYPASTE:  ${errorsByCode.COPYPASTE}`);
console.log(`      * BAD_REF:    ${errorsByCode.BAD_REF}`);
console.log(`      * CIRCULAR:   ${errorsByCode.CIRCULAR}`);
console.log(`      * ВСЕГО:      ${task11Errors.length}`);
console.log(`  - Число предупреждений: ${task11Warnings.length}`);
console.log(`      * MULTI_LOCAL (активных):  ${multiLocalWarningsCount}`);
console.log(`      * MULTI_LOCAL (подавлено): ${suppressedMultiLocalCount} (самоотвечающие)`);
task11Warnings.forEach(w => console.log(`      [ПРЕДУПРЕЖДЕНИЕ] ${w}`));

// Таблица пригодности вопросов на Л2 и проверка наличия вопросов на всех уровнях
interface RelationL2Row {
  workId: string;
  validAboutPhrasesL2: number;
  validHooksL2: number;
  valid: number;
  rejectedKind: number;
  rejectedTarget: number;
  rejectedLeak: number;
}
const relationL2Rows: RelationL2Row[] = [];

WORKS.forEach(w => {
  if (w.isStub) return;
  let valid = 0;
  let rejectedKind = 0;
  let rejectedTarget = 0;
  let rejectedLeak = 0;

  w.relations.forEach(rel => {
    const evalRes = evaluateRelationQuestionData(w, rel, 'DEMO-11');
    if (evalRes.data) {
      valid++;
    } else if (evalRes.reason === 'kind') {
      rejectedKind++;
    } else if (evalRes.reason === 'leak') {
      rejectedLeak++;
    } else {
      rejectedTarget++;
    }
  });

  const qCounts = countValidQuestionsForWork(w);

  relationL2Rows.push({
    workId: w.id,
    validAboutPhrasesL2: qCounts.l2AboutPhrases,
    validHooksL2: qCounts.l2Hooks,
    valid,
    rejectedKind,
    rejectedTarget,
    rejectedLeak,
  });

  (['l1', 'l2', 'l3'] as const).forEach((lvlKey, idx) => {
    if (qCounts[lvlKey] === 0) {
      const levelNum = idx + 1;
      defects.push({
        datasetId: w.id,
        location: `L${levelNum}`,
        code: 'NO_VALID_QUESTIONS',
        message: `[NO_VALID_QUESTIONS] У произведения "${w.id}" на уровне Л${levelNum} не осталось ни одного пригодного вопроса без утечки ответа`,
      });
    }
  });
});

const noAboutOrRelL2Count = relationL2Rows.filter(
  row => row.validAboutPhrasesL2 === 0 && row.valid === 0
).length;

console.log('\nТАБЛИЦА ПРИГОДНОСТИ ВОПРОСОВ НА Л2 (ЗАДАНИЕ 11):');
console.log('произведение | пригодных phrase(aboutId) на Л2 | пригодных hook_detail на Л2 | пригодных relation на Л2 | отброшено relation (kind / цель не найдена / утечка)');
console.log('---|---|---|---|---');
relationL2Rows.forEach(row => {
  console.log(`${row.workId} | ${row.validAboutPhrasesL2} | ${row.validHooksL2} | ${row.valid} | ${row.rejectedKind} / ${row.rejectedTarget} / ${row.rejectedLeak}`);
});
console.log(`произведений без phrase(aboutId) и без relation на Л2: ${noAboutOrRelL2Count}`);
console.log('======================================================\n');

// ==========================================
// 5. Проверка банков Задания 14 (task14themes.ts)
// ==========================================

const t14BanksMap: Record<string, string[]> = {
  DISTRICTS,
  SHOPS,
  PRODUCT_CATEGORIES,
  DEPARTMENTS,
  CITIES,
  COUNTRIES,
  CAR_BRANDS,
  WEATHER_MONTHS,
};

// Проверка минимальных размеров банков task14
Object.entries(MIN_BANK_SIZES).forEach(([bankName, minSize]) => {
  const arr = t14BanksMap[bankName];
  if (arr && arr.length < minSize) {
    defects.push({
      datasetId: bankName,
      location: 'size',
      message: `[BANK_TOO_SMALL] Размер банка ${bankName} (${arr.length}) меньше допустимого минимума (${minSize})`,
      code: 'BANK_TOO_SMALL',
    });
  }
});

checkStringBank('LAST_NAMES_MALE', LAST_NAMES_MALE);
checkStringBank('LAST_NAMES_FEMALE', LAST_NAMES_FEMALE);
checkStringBank('FIRST_NAMES_MALE', FIRST_NAMES_MALE);
checkStringBank('FIRST_NAMES_FEMALE', FIRST_NAMES_FEMALE);
checkStringBank('DISTRICTS', DISTRICTS);
checkStringBank('SCHOOL_SUBJECTS', SCHOOL_SUBJECTS);
checkStringBank('PRODUCT_CATEGORIES', PRODUCT_CATEGORIES);
checkStringBank('PRODUCTS', PRODUCTS);
checkStringBank('SHOPS', SHOPS);
checkStringBank('DEPARTMENTS', DEPARTMENTS);
checkStringBank('CITIES', CITIES);
checkStringBank('COUNTRIES', COUNTRIES);
checkStringBank('SPORTS', SPORTS);
checkStringBank('CAR_BRANDS', CAR_BRANDS);
checkStringBank('WEATHER_MONTHS', WEATHER_MONTHS);
checkStringBank('WIND_DIRECTIONS', WIND_DIRECTIONS);

// Проверка структуры TASK14_THEMES
let t14ThemeErrors = 0;
TASK14_THEMES.forEach((theme, idx) => {
  const loc = `[${idx}] (${theme.id})`;
  const requiredFields = [
    { field: 'id', val: theme.id },
    { field: 'title', val: theme.title },
    { field: 'entitySingular', val: theme.entitySingular },
    { field: 'entityGenitivePlural', val: theme.entityGenitivePlural },
    { field: 'entityName', val: theme.entityName },
    { field: 'mainCategoryName', val: theme.mainCategoryName },
  ];
  requiredFields.forEach(({ field, val }) => {
    if (!val || val.length === 0) {
      defects.push({
        datasetId: 'TASK14_THEMES',
        location: `${loc}.${field}`,
        message: `[EMPTY_ITEM] Пустое поле ${field} в описании темы`,
        code: 'EMPTY_ITEM',
      });
      t14ThemeErrors++;
    }
  });

  const allFields = [
    theme.id,
    theme.title,
    theme.entitySingular,
    theme.entityGenitivePlural,
    theme.entityName,
    theme.mainCategoryName,
    theme.numberUnit,
  ];
  allFields.forEach(val => {
    if (val && val !== val.trim()) {
      defects.push({
        datasetId: 'TASK14_THEMES',
        location: loc,
        message: `[TRIM] Ведущие или концевые пробелы в теме: "${val}"`,
        code: 'TRIM',
      });
      t14ThemeErrors++;
    }
    if (val && /\s{2,}/.test(val)) {
      defects.push({
        datasetId: 'TASK14_THEMES',
        location: loc,
        message: `[DOUBLE_SPACE] Двойной пробел в теме: "${val}"`,
        code: 'DOUBLE_SPACE',
      });
      t14ThemeErrors++;
    }
  });
});
bankStatsList.push({
  name: 'TASK14_THEMES',
  elements: TASK14_THEMES.length,
  errors: t14ThemeErrors,
  warnings: 0,
});

// ==========================================
// 6. Проверка банков URL (urls.ts)
// ==========================================

checkStringBank('SITES', SITES);
checkStringBank('ZONES', ZONES);
checkStringBank('PROTOCOLS', PROTOCOLS);
checkStringBank('DIRS', DIRS);
checkStringBank('DIRS_DATED', DIRS_DATED);
checkStringBank('MAIL_DOMAINS', MAIL_DOMAINS);
checkStringBank('MAIL_LOGINS', MAIL_LOGINS);
checkStringBank('INTRO_TEMPLATES_URL', INTRO_TEMPLATES_URL, { isSentenceBank: true });
checkStringBank('INTRO_TEMPLATES_MAIL', INTRO_TEMPLATES_MAIL, { isSentenceBank: true });
checkStringBank('MOVE_TEMPLATES', MOVE_TEMPLATES, { isSentenceBank: true });

// FILE_NAMES по категориям
let fileNamesTotalElements = 0;
let fileNamesTotalErrors = 0;
Object.entries(FILE_NAMES).forEach(([cat, list]) => {
  fileNamesTotalElements += list.length;
  fileNamesTotalErrors += checkStringBank(`FILE_NAMES:${cat}`, list);
});
bankStatsList.push({
  name: 'FILE_NAMES (все категории)',
  elements: fileNamesTotalElements,
  errors: fileNamesTotalErrors,
  warnings: 0,
});

// EXTENSIONS по категориям
let extensionsTotalElements = 0;
let extensionsTotalErrors = 0;
Object.entries(EXTENSIONS).forEach(([cat, list]) => {
  extensionsTotalElements += list.length;
  extensionsTotalErrors += checkStringBank(`EXTENSIONS:${cat}`, list, { allowShort: true });
});
bankStatsList.push({
  name: 'EXTENSIONS (все категории)',
  elements: extensionsTotalElements,
  errors: extensionsTotalErrors,
  warnings: 0,
});

// ==========================================
// 7. Проверка предложений (sentences.ts)
// ==========================================

checkStringBank('RAW_SENTENCES', RAW_SENTENCES, { isSentenceBank: true });

// ==========================================
// 8. Проверка банков слов (words.ts)
// ==========================================

checkStringBank('MALE_NAMES', MALE_NAMES);
checkStringBank('FEMALE_NAMES', FEMALE_NAMES);

// Whitelist коротких слов (< 3 символов) для rawWords:
// "яд" — игровой термин из банка Бравл Старс
const RAW_WORDS_SHORT_ITEM_WHITELIST = new Set<string>([
  'яд',
]);

// rawWords по темам и группам длин
let rawWordsTotalElements = 0;
let rawWordsTotalErrors = 0;

Object.entries(rawWords).forEach(([themeName, themeData]) => {
  let themeElements = 0;
  let themeErrors = 0;
  const themeSeen = new Set<string>();

  Object.entries(themeData.words).forEach(([lenStr, wList]) => {
    themeElements += wList.length;

    (wList as string[]).forEach((word: string, idx: number) => {
      const loc = `${themeName}:${lenStr}[${idx}]`;

      // 1. EMPTY_ITEM
      if (word.length === 0) {
        defects.push({
          datasetId: `rawWords:${themeName}`,
          location: loc,
          message: '[EMPTY_ITEM] Пустая строка в банке',
          code: 'EMPTY_ITEM',
        });
        themeErrors++;
        return;
      }

      // 2. TRIM
      if (word !== word.trim()) {
        defects.push({
          datasetId: `rawWords:${themeName}`,
          location: loc,
          message: `[TRIM] Ведущие или концевые пробелы: "${word}"`,
          code: 'TRIM',
        });
        themeErrors++;
      }

      // 3. DOUBLE_SPACE
      if (/\s{2,}/.test(word)) {
        defects.push({
          datasetId: `rawWords:${themeName}`,
          location: loc,
          message: `[DOUBLE_SPACE] Двойной пробел: "${word}"`,
          code: 'DOUBLE_SPACE',
        });
        themeErrors++;
      }

      // 4. DUP_ITEM (внутри темы)
      if (themeSeen.has(word)) {
        defects.push({
          datasetId: `rawWords:${themeName}`,
          location: loc,
          message: `[DUP_ITEM] Точный дубль элемента внутри темы: "${word}"`,
          code: 'DUP_ITEM',
        });
        themeErrors++;
      }
      themeSeen.add(word);

      // 5. SHORT_ITEM (< 3 символов)
      if (word.length < 3 && !RAW_WORDS_SHORT_ITEM_WHITELIST.has(word)) {
        defects.push({
          datasetId: `rawWords:${themeName}`,
          location: loc,
          message: `[SHORT_ITEM] Элемент короче 3 символов: "${word}"`,
          code: 'SHORT_ITEM',
        });
        themeErrors++;
      }

      // 6. LATIN_HOMOGLYPH
      const tokens = word.split(/[\s,.:;!?\-\/\\()"'`{}<>]+/);
      const hasMixedToken = tokens.some((tok: string) => /[а-яёА-ЯЁ]/.test(tok) && /[a-zA-Z]/.test(tok));
      const hasMixedItem = /[а-яёА-ЯЁ]/.test(word) && /[a-zA-Z]/.test(word);

      if (hasMixedToken || hasMixedItem) {
        defects.push({
          datasetId: `rawWords:${themeName}`,
          location: loc,
          message: `[LATIN_HOMOGLYPH] Латинские символы/омоглифы в русском слове: "${word}"`,
          code: 'LATIN_HOMOGLYPH',
        });
        themeErrors++;
      }
    });
  });

  rawWordsTotalElements += themeElements;
  rawWordsTotalErrors += themeErrors;
  bankStatsList.push({
    name: `rawWords:${themeName}`,
    elements: themeElements,
    errors: themeErrors,
    warnings: 0,
  });
});

bankStatsList.push({
  name: 'rawWords (все темы суммарно)',
  elements: rawWordsTotalElements,
  errors: rawWordsTotalErrors,
  warnings: 0,
});

// ==========================================
// 7. Проверка банков Задания 12 (task12Data.ts)
// ==========================================

const WIN_FORBIDDEN_RE = /[<>:"/\\|?*\x00-\x1F]/;
const WIN_TRAILING_RE = /[. ]$/;
const TASK12_MAX_NAME_LEN = 40;

function checkTask12FsName(datasetId: string, loc: string, val: string): number {
  let err = 0;
  if (!val || val.trim().length === 0) {
    defects.push({ datasetId, location: loc, message: `[EMPTY_ITEM] Пустое имя`, code: 'EMPTY_ITEM' });
    return 1;
  }
  if (val !== val.trim()) {
    defects.push({ datasetId, location: loc, message: `[TRIM] Пробелы по краям: "${val}"`, code: 'TRIM' });
    err++;
  }
  if (/\s{2,}/.test(val)) {
    defects.push({ datasetId, location: loc, message: `[DOUBLE_SPACE] Двойной пробел: "${val}"`, code: 'DOUBLE_SPACE' });
    err++;
  }
  if (WIN_FORBIDDEN_RE.test(val) || WIN_TRAILING_RE.test(val)) {
    defects.push({
      datasetId,
      location: loc,
      message: `[INVALID_FS_NAME] Недопустимые символы Windows или точка/пробел в конце: "${val}"`,
      code: 'INVALID_FS_NAME',
    });
    err++;
  }
  if (val.length > TASK12_MAX_NAME_LEN) {
    defects.push({
      datasetId,
      location: loc,
      message: `[NAME_TOO_LONG] Длина (${val.length}) > ${TASK12_MAX_NAME_LEN}: "${val}"`,
      code: 'NAME_TOO_LONG',
    });
    err++;
  }
  return err;
}

// 7.1 Корневые каталоги
let t12RootsErrors = 0;
const t12RootsSeen = new Set<string>();
const TASK12_FORBIDDEN_ROOT_WORDS = ['poetry', 'prose', 'drama', 'fiction', 'lit', 'book', 'text'];

function getRussianStem(word: string): string {
  const low = word.toLowerCase();
  const stripped = low.replace(/(ский|цкий|ова|ева|ика|ия|ая|ое|ие|ые|ий|ый|ой|ы|и|а|я|о|е|у|ю|ь|й)$/i, '');
  return stripped.length >= 3 ? stripped : low;
}

const t12Stems: { label: string; stem: string }[] = [];
Object.entries(GENRE_AUTHORS).forEach(([genre, authors]) => {
  t12Stems.push({ label: `жанр "${genre}"`, stem: getRussianStem(genre) });
  authors.forEach(a => t12Stems.push({ label: `автор "${a}"`, stem: getRussianStem(a) }));
});

if (ROOT_DIRS_POOL.length < 8) {
  defects.push({
    datasetId: 'TASK12_ROOT_DIRS',
    location: 'root',
    message: `[BANK_TOO_SMALL] Количество корней (${ROOT_DIRS_POOL.length}) < 8`,
    code: 'BANK_TOO_SMALL',
  });
  t12RootsErrors++;
}
ROOT_DIRS_POOL.forEach((r, idx) => {
  t12RootsErrors += checkTask12FsName('TASK12_ROOT_DIRS', `[${idx}]`, r);
  const low = r.toLowerCase();
  if (t12RootsSeen.has(low)) {
    defects.push({ datasetId: 'TASK12_ROOT_DIRS', location: `[${idx}]`, message: `[DUP_ITEM] Дубль корня: "${r}"`, code: 'DUP_ITEM' });
    t12RootsErrors++;
  }
  t12RootsSeen.add(low);

  for (const fw of TASK12_FORBIDDEN_ROOT_WORDS) {
    if (low.includes(fw)) {
      defects.push({
        datasetId: 'TASK12_ROOT_DIRS',
        location: `[${idx}]`,
        message: `[NON_NEUTRAL_ROOT] Корень "${r}" содержит тематическое слово "${fw}"`,
        code: 'NON_NEUTRAL_ROOT',
      });
      t12RootsErrors++;
    }
  }
  for (const { label, stem } of t12Stems) {
    if (low.includes(stem)) {
      defects.push({
        datasetId: 'TASK12_ROOT_DIRS',
        location: `[${idx}]`,
        message: `[ROOT_STEM_COLLISION] Корень "${r}" содержит основу "${stem}" (${label})`,
        code: 'ROOT_STEM_COLLISION',
      });
      t12RootsErrors++;
    }
  }
});
bankStatsList.push({ name: 'TASK12:ROOT_DIRS_POOL', elements: ROOT_DIRS_POOL.length, errors: t12RootsErrors, warnings: 0 });

// 7.2 Жанры и авторы
let t12GenreAuthorErrors = 0;
const t12GenreEntries = Object.entries(GENRE_AUTHORS);
const t12GenresSeen = new Set<string>();
const t12AuthorsGlobalSeen = new Map<string, string>();
let t12TotalAuthors = 0;

if (t12GenreEntries.length < 3) {
  defects.push({
    datasetId: 'TASK12_GENRE_AUTHORS',
    location: 'genres',
    message: `[BANK_TOO_SMALL] Количество жанров (${t12GenreEntries.length}) < 3`,
    code: 'BANK_TOO_SMALL',
  });
  t12GenreAuthorErrors++;
}

t12GenreEntries.forEach(([genre, authors]) => {
  t12GenreAuthorErrors += checkTask12FsName('TASK12_GENRE_AUTHORS', `genre:${genre}`, genre);
  const gLow = genre.toLowerCase();
  if (t12GenresSeen.has(gLow)) {
    defects.push({ datasetId: 'TASK12_GENRE_AUTHORS', location: genre, message: `[DUP_ITEM] Дубль жанра: "${genre}"`, code: 'DUP_ITEM' });
    t12GenreAuthorErrors++;
  }
  t12GenresSeen.add(gLow);

  if (t12RootsSeen.has(gLow)) {
    defects.push({
      datasetId: 'TASK12_GENRE_AUTHORS',
      location: genre,
      message: `[NAME_COLLISION] Имя жанра "${genre}" совпадает с корневым каталогом`,
      code: 'NAME_COLLISION',
    });
    t12GenreAuthorErrors++;
  }

  if (authors.length < 3) {
    defects.push({
      datasetId: 'TASK12_GENRE_AUTHORS',
      location: genre,
      message: `[BANK_TOO_SMALL] В жанре "${genre}" меньше 3 авторов (${authors.length})`,
      code: 'BANK_TOO_SMALL',
    });
    t12GenreAuthorErrors++;
  }

  const localAuthorsSeen = new Set<string>();
  authors.forEach((author, aIdx) => {
    t12TotalAuthors++;
    t12GenreAuthorErrors += checkTask12FsName('TASK12_GENRE_AUTHORS', `${genre}[${aIdx}]`, author);
    const aLow = author.toLowerCase();
    if (localAuthorsSeen.has(aLow)) {
      defects.push({
        datasetId: 'TASK12_GENRE_AUTHORS',
        location: `${genre}[${aIdx}]`,
        message: `[DUP_ITEM] Повтор автора "${author}" в жанре "${genre}"`,
        code: 'DUP_ITEM',
      });
      t12GenreAuthorErrors++;
    }
    localAuthorsSeen.add(aLow);

    if (t12AuthorsGlobalSeen.has(aLow)) {
      defects.push({
        datasetId: 'TASK12_GENRE_AUTHORS',
        location: `${genre}[${aIdx}]`,
        message: `[DUP_AUTHOR_CROSS_GENRE] Автор "${author}" уже есть в жанре "${t12AuthorsGlobalSeen.get(aLow)}"`,
        code: 'DUP_AUTHOR_CROSS_GENRE',
      });
      t12GenreAuthorErrors++;
    } else {
      t12AuthorsGlobalSeen.set(aLow, genre);
    }

    if (t12RootsSeen.has(aLow)) {
      defects.push({
        datasetId: 'TASK12_GENRE_AUTHORS',
        location: `${genre}[${aIdx}]`,
        message: `[NAME_COLLISION] Автор "${author}" совпадает с корневым каталогом`,
        code: 'NAME_COLLISION',
      });
      t12GenreAuthorErrors++;
    }
    if (t12GenresSeen.has(aLow)) {
      defects.push({
        datasetId: 'TASK12_GENRE_AUTHORS',
        location: `${genre}[${aIdx}]`,
        message: `[NAME_COLLISION] Автор "${author}" совпадает с именем жанра`,
        code: 'NAME_COLLISION',
      });
      t12GenreAuthorErrors++;
    }
  });
});
bankStatsList.push({
  name: 'TASK12:GENRE_AUTHORS (жанры/авторы)',
  elements: t12GenreEntries.length + t12TotalAuthors,
  errors: t12GenreAuthorErrors,
  warnings: 0,
});

// 7.3 Расширения и шаблоны имён
let t12ExtErrors = 0;
const t12ExtsSeen = new Set<string>();
TASK12_EXTENSIONS.forEach((ext, idx) => {
  t12ExtErrors += checkTask12FsName('TASK12_EXTENSIONS', `[${idx}]`, ext);
  if (!/^[a-z0-9]+$/.test(ext)) {
    defects.push({ datasetId: 'TASK12_EXTENSIONS', location: `[${idx}]`, message: `[INVALID_EXT] Некорректное расширение: "${ext}"`, code: 'INVALID_EXT' });
    t12ExtErrors++;
  }
  if (t12ExtsSeen.has(ext.toLowerCase())) {
    defects.push({ datasetId: 'TASK12_EXTENSIONS', location: `[${idx}]`, message: `[DUP_ITEM] Дубль расширения: "${ext}"`, code: 'DUP_ITEM' });
    t12ExtErrors++;
  }
  t12ExtsSeen.add(ext.toLowerCase());
});
if (EXTENSION_GROUPS.length === 0) {
  defects.push({ datasetId: 'TASK12_EXTENSION_GROUPS', location: 'root', message: 'EXTENSION_GROUPS пуст', code: 'EMPTY_BANK' });
  t12ExtErrors++;
}

// Проверка правила исключения htm/html и отсутствия других 3-символьных расширений-префиксов
const htmRule = TASK12_EXTENSION_EXCLUSION_RULES.find(
  r => r.whenConditionUsesExt.toLowerCase() === 'htm'
);
if (
  !htmRule ||
  !htmRule.forbidInArchiveExts.some(e => e.toLowerCase() === 'html') ||
  !htmRule.allowReverseAsDistractor
) {
  defects.push({
    datasetId: 'TASK12_EXTENSION_EXCLUSION_RULES',
    location: 'htm_excludes_html',
    message: '[MISSING_RULE] В task12Data.ts отсутствует или некорректно задано правило исключения .html при участии htm',
    code: 'MISSING_RULE',
  });
  t12ExtErrors++;
}

const checkNoUnexpectedThreeCharPrefix = (bankId: string, exts: string[]) => {
  for (const a of exts) {
    const aLow = a.toLowerCase();
    if (aLow.length !== 3) continue;
    for (const b of exts) {
      const bLow = b.toLowerCase();
      if (bLow.length > 3 && bLow.startsWith(aLow)) {
        if (aLow === 'htm' && bLow === 'html') continue;
        defects.push({
          datasetId: bankId,
          location: `${a}/${b}`,
          message: `[PREFIX_EXT_COLLISION] 3-символьное расширение "${a}" является префиксом "${b}" (кроме htm/html не допускается)`,
          code: 'PREFIX_EXT_COLLISION',
        });
        t12ExtErrors++;
      }
    }
  }
};
checkNoUnexpectedThreeCharPrefix('TASK12_EXTENSIONS', TASK12_EXTENSIONS);
EXTENSION_GROUPS.forEach(g => {
  checkNoUnexpectedThreeCharPrefix(`TASK12_EXTENSION_GROUPS:${g.id}`, g.extensions);
});

bankStatsList.push({ name: 'TASK12:EXTENSIONS', elements: TASK12_EXTENSIONS.length, errors: t12ExtErrors, warnings: 0 });

let t12NameTplErrors = 0;
const t12NamesSeen = new Set<string>();
NAME_TEMPLATES.forEach((tpl, idx) => {
  t12NameTplErrors += checkTask12FsName('TASK12_NAME_TEMPLATES', `[${idx}]`, tpl);
  if (tpl.includes('.')) {
    defects.push({ datasetId: 'TASK12_NAME_TEMPLATES', location: `[${idx}]`, message: `[DOT_IN_NAME] Точка в шаблоне имени: "${tpl}"`, code: 'DOT_IN_NAME' });
    t12NameTplErrors++;
  }
  const low = tpl.toLowerCase();
  if (t12NamesSeen.has(low)) {
    defects.push({ datasetId: 'TASK12_NAME_TEMPLATES', location: `[${idx}]`, message: `[DUP_ITEM] Дубль шаблона имени: "${tpl}"`, code: 'DUP_ITEM' });
    t12NameTplErrors++;
  }
  t12NamesSeen.add(low);
});
bankStatsList.push({ name: 'TASK12:NAME_TEMPLATES', elements: NAME_TEMPLATES.length, errors: t12NameTplErrors, warnings: 0 });

// 7.4 Маски (1–2 буквы) и непересечение букв с расширениями
let t12MaskErrors = 0;
const extLettersSet = new Set(TASK12_EXTENSIONS.join('').toLowerCase().split(''));
const allowedMaskSet = new Set(ALLOWED_MASK_LETTERS.map(c => c.toLowerCase()));
const checkMaskList = (bankId: string, list: string[], expectedLen: number) => {
  const seen = new Set<string>();
  list.forEach((pat, idx) => {
    const low = pat.toLowerCase();
    if (!new RegExp(`^[a-z]{${expectedLen}}$`).test(low)) {
      defects.push({
        datasetId: bankId,
        location: `[${idx}]`,
        message: `[INVALID_MASK] Неверная маска (ожидалось ${expectedLen} лат. буквы): "${pat}"`,
        code: 'INVALID_MASK',
      });
      t12MaskErrors++;
    }
    if (seen.has(low)) {
      defects.push({ datasetId: bankId, location: `[${idx}]`, message: `[DUP_ITEM] Дубль маски: "${pat}"`, code: 'DUP_ITEM' });
      t12MaskErrors++;
    }
    seen.add(low);
    for (const ch of low) {
      if (!allowedMaskSet.has(ch)) {
        defects.push({
          datasetId: bankId,
          location: `[${idx}]`,
          message: `[DISALLOWED_MASK_LETTER] Буква '${ch}' в маске "${pat}" не входит в допустимый набор (${ALLOWED_MASK_LETTERS.join(', ')})`,
          code: 'DISALLOWED_MASK_LETTER',
        });
        t12MaskErrors++;
      }
      if (extLettersSet.has(ch)) {
        defects.push({
          datasetId: bankId,
          location: `[${idx}]`,
          message: `[MASK_EXT_COLLISION] Буква '${ch}' в маске "${pat}" пересекается с расширениями (${TASK12_EXTENSIONS.join(', ')})`,
          code: 'MASK_EXT_COLLISION',
        });
        t12MaskErrors++;
      }
    }
  });
};
checkMaskList('TASK12_MASK_SINGLE_LETTERS', MASK_SINGLE_LETTERS, 1);
checkMaskList('TASK12_MASK_LETTER_PAIRS', MASK_LETTER_PAIRS, 2);
bankStatsList.push({
  name: 'TASK12:MASKS (1 и 2 буквы)',
  elements: MASK_SINGLE_LETTERS.length + MASK_LETTER_PAIRS.length,
  errors: t12MaskErrors,
  warnings: 0,
});

// 7.5 Словарные формы и типы условий
let t12DictErrors = 0;
const requiredFolderFormFields = ['nomSg', 'genSg', 'prepSg', 'inSg', 'nomPl', 'genPl', 'prepPl', 'inPl', 'possessiveSg'] as const;
(['catalog', 'folder', 'subfolder'] as const).forEach(key => {
  const forms = FOLDER_WORD_FORMS[key];
  if (!forms) {
    defects.push({ datasetId: 'TASK12_FOLDER_WORD_FORMS', location: key, message: `Отсутствует ключ ${key}`, code: 'MISSING_FIELD' });
    t12DictErrors++;
    return;
  }
  requiredFolderFormFields.forEach(field => {
    const val = forms[field];
    if (!val || val !== val.trim() || /\s{2,}/.test(val)) {
      defects.push({
        datasetId: 'TASK12_FOLDER_WORD_FORMS',
        location: `${key}.${field}`,
        message: `[INVALID_FORM] Некорректная форма "${val}"`,
        code: 'INVALID_FORM',
      });
      t12DictErrors++;
    }
  });
});

if (QUESTION_OPENINGS.length < 3 || LOCATION_VERBS.length < 3) {
  defects.push({
    datasetId: 'TASK12_PHRASES',
    location: 'counts',
    message: '[BANK_TOO_SMALL] Ожидалось >= 3 вступлений и >= 3 глаголов',
    code: 'BANK_TOO_SMALL',
  });
  t12DictErrors++;
}

const allCondTypes = new Set<string>();
let t12TotalCondTypes = 0;
([1, 2, 3] as const).forEach(lvl => {
  const list = TASK12_CONDITION_TYPES[lvl];
  if (!list || list.length === 0) {
    defects.push({ datasetId: 'TASK12_CONDITION_TYPES', location: `L${lvl}`, message: 'Пустой список типов условий', code: 'EMPTY_BANK' });
    t12DictErrors++;
    return;
  }
  list.forEach(ct => {
    t12TotalCondTypes++;
    if (allCondTypes.has(ct)) {
      defects.push({ datasetId: 'TASK12_CONDITION_TYPES', location: `L${lvl}`, message: `[DUP_ITEM] Дубль типа условия: "${ct}"`, code: 'DUP_ITEM' });
      t12DictErrors++;
    }
    allCondTypes.add(ct);
  });
});

if (TASK12_CONDITION_TYPES[2].includes('l2_genre_full')) {
  defects.push({
    datasetId: 'TASK12_CONDITION_TYPES',
    location: 'L2',
    message: '[FORBIDDEN_TYPE] Тип l2_genre_full должен быть исключён из Л2',
    code: 'FORBIDDEN_TYPE',
  });
  t12DictErrors++;
}

if (MASK_LETTER_PAIRS.length < 10) {
  defects.push({
    datasetId: 'TASK12_MASK_LETTER_PAIRS',
    location: 'count',
    message: `[BANK_TOO_SMALL] Двухбуквенных масок (${MASK_LETTER_PAIRS.length}) < 10`,
    code: 'BANK_TOO_SMALL',
  });
  t12DictErrors++;
}

if (
  /Кбайт|килобайт|Кб/.test(TASK12_SIZE_QUERY_FORMAT.units.kb) ||
  /Кбайт|килобайт|Кб/.test(TASK12_SIZE_QUERY_FORMAT.units.bytes) ||
  /Кбайт|килобайт|Кб/.test(TASK12_SIZE_QUERY_FORMAT.units.mb) ||
  /Кбайт|килобайт|Кб/.test(TASK12_SIZE_HINT_TEXT)
) {
  defects.push({
    datasetId: 'TASK12_SIZE_QUERY_FORMAT',
    location: 'units',
    message: '[FORBIDDEN_UNIT] Слова «Кбайт», «килобайт», «Кб» не должны использоваться в запросе размера',
    code: 'FORBIDDEN_UNIT',
  });
  t12DictErrors++;
}

const sampleQueries = [
  {
    got: TASK12_SIZE_QUERY_FORMAT.template(TASK12_SIZE_QUERY_FORMAT.operators.at_least, 1500, TASK12_SIZE_QUERY_FORMAT.units.bytes),
    expected: 'размер:>=1500байт',
  },
  {
    got: TASK12_SIZE_QUERY_FORMAT.template(TASK12_SIZE_QUERY_FORMAT.operators.more, 25000, TASK12_SIZE_QUERY_FORMAT.units.bytes),
    expected: 'размер:>25000байт',
  },
  {
    got: TASK12_SIZE_QUERY_FORMAT.template(TASK12_SIZE_QUERY_FORMAT.operators.at_least, 20, TASK12_SIZE_QUERY_FORMAT.units.kb),
    expected: 'размер:>=20КБ',
  },
  {
    got: TASK12_SIZE_QUERY_FORMAT.template(TASK12_SIZE_QUERY_FORMAT.operators.less, 60, TASK12_SIZE_QUERY_FORMAT.units.kb),
    expected: 'размер:<60КБ',
  },
  {
    got: TASK12_SIZE_QUERY_FORMAT.template(TASK12_SIZE_QUERY_FORMAT.operators.at_least, 1, TASK12_SIZE_QUERY_FORMAT.units.mb),
    expected: 'размер:>=1МБ',
  },
];
for (const sq of sampleQueries) {
  if (sq.got !== sq.expected || /[\s\u00A0]/.test(sq.got)) {
    defects.push({
      datasetId: 'TASK12_SIZE_QUERY_FORMAT',
      location: 'template',
      message: `[INVALID_SIZE_QUERY_FORMAT] Ожидалось "${sq.expected}", получено "${sq.got}"`,
      code: 'INVALID_SIZE_QUERY_FORMAT',
    });
    t12DictErrors++;
  }
}
if (!TASK12_SIZE_HINT_TEXT.includes('размер:<=100КБ') || /\d[\s\u00A0]/.test(TASK12_SIZE_HINT_TEXT)) {
  defects.push({
    datasetId: 'TASK12_SIZE_HINT_TEXT',
    location: 'hint',
    message: `[INVALID_SIZE_HINT] Некорректная подсказка размера: "${TASK12_SIZE_HINT_TEXT}"`,
    code: 'INVALID_SIZE_HINT',
  });
  t12DictErrors++;
}

if (typeof TASK12_RANGE_QUERY_ENABLED !== 'boolean') {
  defects.push({
    datasetId: 'TASK12_RANGE_QUERY_ENABLED',
    location: 'const',
    message: '[INVALID_RANGE_FLAG] TASK12_RANGE_QUERY_ENABLED должен быть boolean',
    code: 'INVALID_RANGE_FLAG',
  });
  t12DictErrors++;
}

const sampleRangeQueries = [
  {
    got: TASK12_SIZE_QUERY_FORMAT.rangeTemplate(
      TASK12_SIZE_QUERY_FORMAT.operators.more,
      10,
      TASK12_SIZE_QUERY_FORMAT.operators.less,
      40,
      TASK12_SIZE_QUERY_FORMAT.units.kb
    ),
    expected: 'размер:>10КБ <40КБ',
  },
  {
    got: TASK12_SIZE_QUERY_FORMAT.rangeTemplate(
      TASK12_SIZE_QUERY_FORMAT.operators.more,
      10000,
      TASK12_SIZE_QUERY_FORMAT.operators.less,
      40000,
      TASK12_SIZE_QUERY_FORMAT.units.bytes
    ),
    expected: 'размер:>10000байт <40000байт',
  },
  {
    got: TASK12_SIZE_QUERY_FORMAT.rangeTemplate(
      TASK12_SIZE_QUERY_FORMAT.operators.at_least,
      10,
      TASK12_SIZE_QUERY_FORMAT.operators.at_most,
      40,
      TASK12_SIZE_QUERY_FORMAT.units.kb
    ),
    expected: 'размер:>=10КБ <=40КБ',
  },
];
for (const srq of sampleRangeQueries) {
  if (srq.got !== srq.expected || /Кбайт|килобайт|Кб/.test(srq.got)) {
    defects.push({
      datasetId: 'TASK12_SIZE_QUERY_FORMAT',
      location: 'rangeTemplate',
      message: `[INVALID_SIZE_RANGE_QUERY] Ожидалось "${srq.expected}", получено "${srq.got}"`,
      code: 'INVALID_SIZE_RANGE_QUERY',
    });
    t12DictErrors++;
  }
}

bankStatsList.push({
  name: 'TASK12:CONDITION_TYPES',
  elements: t12TotalCondTypes,
  errors: t12DictErrors,
  warnings: 0,
  task12ConditionTypes: `L1: ${TASK12_CONDITION_TYPES[1].length}, L2: ${TASK12_CONDITION_TYPES[2].length}, L3: ${TASK12_CONDITION_TYPES[3].length}`,
});

// ==========================================
// Информационные списки
// ==========================================

// words.ts: слова, встречающиеся в двух и более темах
const wordThemeMap = new Map<string, Set<string>>();
for (const [theme, info] of Object.entries(rawWords)) {
  for (const list of Object.values(info.words)) {
    for (const w of list) {
      if (!wordThemeMap.has(w)) wordThemeMap.set(w, new Set());
      wordThemeMap.get(w)!.add(theme);
    }
  }
}
const crossThemeWords = Array.from(wordThemeMap.entries())
  .filter(([_, themes]) => themes.size > 1)
  .sort((a, b) => a[0].localeCompare(b[0], 'ru'));

console.log('======================================================');
console.log('ИНФОРМАЦИОННЫЙ СПИСОК: СЛОВА, ВСТРЕЧАЮЩИЕСЯ В 2+ ТЕМАХ (words.ts):');
console.log('======================================================');
console.log('слово | темы');
console.log('---|---');
crossThemeWords.forEach(([word, themes]) => {
  console.log(`${word} | ${Array.from(themes).join(', ')}`);
});
console.log(`\nВСЕГО слов в нескольких темах: ${crossThemeWords.length}\n`);

// urls.ts EXTENSIONS: дубли между категориями
const extCategoryMap = new Map<string, string[]>();
for (const [cat, exts] of Object.entries(EXTENSIONS)) {
  for (const ext of exts) {
    if (!extCategoryMap.has(ext)) extCategoryMap.set(ext, []);
    extCategoryMap.get(ext)!.push(cat);
  }
}
const crossCategoryExts = Array.from(extCategoryMap.entries())
  .filter(([_, cats]) => cats.length > 1)
  .sort((a, b) => a[0].localeCompare(b[0]));

console.log('======================================================');
console.log('ИНФОРМАЦИОННЫЙ СПИСОК: РАСШИРЕНИЯ В НЕСКОЛЬКИХ КАТЕГОРИЯХ (urls.ts EXTENSIONS):');
console.log('======================================================');
console.log('расширение | категории');
console.log('---|---');
crossCategoryExts.forEach(([ext, cats]) => {
  console.log(`${ext} | ${cats.join(', ')}`);
});
console.log(`\nВСЕГО дублирующихся расширений: ${crossCategoryExts.length}\n`);

// ==========================================
// Итоговая сводка по всем банкам
// ==========================================

console.log('======================================================');
console.log('ИТОГОВАЯ СВОДКА ПО БАНКАМ ДАННЫХ:');
console.log('======================================================');
console.log('банк | элементов | ошибок | предупреждений | task12: типов условий на уровень');
console.log('---|---|---|---|---');

// Статистика по заданию 13 и заданию 11
const task13TextsErrors = defects.filter(d => TASK13_TEXTS.some(t => t.id === d.datasetId)).length;
const task13TablesErrors = defects.filter(d => TASK13_TABLES.some(t => t.id === d.datasetId)).length;

console.log(`TASK13_TEXTS | ${TASK13_TEXTS.length} | ${task13TextsErrors} | 0 | -`);
console.log(`TASK13_TABLES | ${TASK13_TABLES.length} | ${task13TablesErrors} | 0 | -`);
console.log(`WORKS (Задание 11) | ${WORKS.length} | ${task11Errors.length} | ${task11Warnings.length} | -`);

// Все остальные банки
bankStatsList.forEach(stat => {
  console.log(`${stat.name} | ${stat.elements} | ${stat.errors} | ${stat.warnings} | ${stat.task12ConditionTypes ?? '-'}`);
});
console.log('======================================================\n');

if (defects.length > 0) {
  console.error(`\n[CHECK:DATA] Обнаружено дефектов: ${defects.length}\n`);
  defects.forEach(d => {
    console.error(`  - [${d.datasetId}] (${d.location}): ${d.message}`);
  });
  process.exit(1);
} else {
  console.log(`\n[CHECK:DATA] Все данные валидны:`);
  console.log(`  - Задание 13 текстов: ${TASK13_TEXTS.length}`);
  console.log(`  - Задание 13 таблиц: ${TASK13_TABLES.length}`);
  console.log(`  - Задание 11 произведений: ${WORKS.length}`);
  console.log(`  - Задание 12 типов условий: L1=${TASK12_CONDITION_TYPES[1].length}, L2=${TASK12_CONDITION_TYPES[2].length}, L3=${TASK12_CONDITION_TYPES[3].length}`);
  console.log(`  - Дефектов не обнаружено.\n`);
  process.exit(0);
}

