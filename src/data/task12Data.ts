import type { Difficulty } from '../types';

export const ROOT_DIRS_POOL: string[] = [
  'DEMO-12',
  'OGE_12',
  'Files',
  'PART-2',
  'ARCHIVE_12',
  'DATA-12',
  'WORK-12',
  'TASK-12',
];

export const GENRE_AUTHORS: Record<string, string[]> = {
  'Проза': ['Чехов', 'Гоголь', 'Достоевский', 'Тургенев'],
  'Поэзия': ['Пушкин', 'Блок', 'Есенин', 'Лермонтов'],
  'Драма': ['Островский', 'Грибоедов', 'Булгаков', 'Сухово-Кобылин'],
  'Фантастика': ['Беляев', 'Стругацкие', 'Булычёв', 'Ефремов'],
  'Детективы': ['Дойл', 'Кристи', 'Сименон', 'Честертон'],
  'Сказки': ['Бажов', 'Андерсен', 'Перро', 'Ершов'],
  'Публицистика': ['Герцен', 'Белинский', 'Добролюбов', 'Писарев'],
};

export interface ExtensionGroup {
  id: string;
  label: string;
  extensions: string[];
}

export const EXTENSION_GROUPS: ExtensionGroup[] = [
  { id: 'text', label: 'Текстовые файлы', extensions: ['txt', 'rtf'] },
  { id: 'web', label: 'Веб-страницы', extensions: ['html', 'htm'] },
  { id: 'document', label: 'Документы', extensions: ['pdf'] },
  { id: 'image', label: 'Изображения', extensions: ['png', 'jpg', 'jpeg'] },
];

export const EXTENSIONS: string[] = EXTENSION_GROUPS.flatMap(g => g.extensions);

export const NAME_TEMPLATES: string[] = [
  'rasskaz',
  'povest',
  'glava',
  'stihotvorenie',
  'pismo',
  'zametka',
  'konspekt',
  'otryvok',
  'tekst',
  'dnevnik',
  'statias',
  'otchet',
  'fraza',
  'izdanie',
  'tom_sobranij',
  'monografiya',
  'kniga',
  'sbornik',
  'almanah',
  'broshura',
  'uchebnik',
  'rukopis',
  'tom_1',
  'tom_2',
  'sochineniya',
  'illustration',
  'portret',
  'risunok',
  'skan',
  'foto',
  'gravyura',
  'oblozhka',
];

// Допустимые буквы масок (без кириллических двойников и похожих на цифры: исключены a,b,c,e,h,k,m,o,p,t,x,y,i,l)
export const ALLOWED_MASK_LETTERS: readonly string[] = [
  'd', 'f', 'g', 'j', 'n', 'q', 'r', 's', 'u', 'v', 'w', 'z',
];

// После исключения букв из EXTENSIONS (d,e,f,g,h,j,l,m,n,p,r,t,x) остаётся ровно 6 букв: q, s, u, v, w, z
export const MASK_SINGLE_LETTERS: string[] = [
  'q',
  's',
  'u',
  'v',
  'w',
  'z',
];

export const MASK_LETTER_PAIRS: string[] = [
  'qu',
  'su',
  'sv',
  'us',
  'uv',
  'uz',
  'vs',
  'vu',
  'vz',
  'ws',
  'wu',
  'wz',
  'zs',
  'zu',
  'zv',
  'zw',
  'qs',
  'sq',
  'sw',
  'uq',
];

export type FolderWordKey = 'catalog' | 'folder' | 'subfolder';

export interface FolderWordForms {
  nomSg: string;
  genSg: string;
  prepSg: string;
  inSg: string;
  nomPl: string;
  genPl: string;
  prepPl: string;
  inPl: string;
  possessiveSg: 'его' | 'её';
}

export const FOLDER_WORD_FORMS: Record<FolderWordKey, FolderWordForms> = {
  catalog: {
    nomSg: 'каталог',
    genSg: 'каталога',
    prepSg: 'каталоге',
    inSg: 'в каталоге',
    nomPl: 'каталоги',
    genPl: 'каталогов',
    prepPl: 'каталогах',
    inPl: 'в каталогах',
    possessiveSg: 'его',
  },
  folder: {
    nomSg: 'папка',
    genSg: 'папки',
    prepSg: 'папке',
    inSg: 'в папке',
    nomPl: 'папки',
    genPl: 'папок',
    prepPl: 'папках',
    inPl: 'в папках',
    possessiveSg: 'её',
  },
  subfolder: {
    nomSg: 'подкаталог',
    genSg: 'подкаталога',
    prepSg: 'подкаталоге',
    inSg: 'в подкаталоге',
    nomPl: 'подкаталоги',
    genPl: 'подкаталогов',
    prepPl: 'подкаталогах',
    inPl: 'в подкаталогах',
    possessiveSg: 'его',
  },
};

export interface QuestionOpening {
  id: 'how_many' | 'determine_count' | 'find_count';
  prefix: string;
  isQuestion: boolean;
}

export const QUESTION_OPENINGS: QuestionOpening[] = [
  { id: 'how_many', prefix: 'Сколько файлов', isQuestion: true },
  { id: 'determine_count', prefix: 'Определите количество файлов', isQuestion: false },
  { id: 'find_count', prefix: 'Найдите число файлов', isQuestion: false },
];

export interface LocationVerbEntry {
  id: 'contains' | 'stored' | 'located';
  sg: string;
  pl: string;
  participlePl: string;
}

export const LOCATION_VERBS: LocationVerbEntry[] = [
  { id: 'contains', sg: 'содержится', pl: 'содержатся', participlePl: 'содержащихся' },
  { id: 'stored', sg: 'хранится', pl: 'хранятся', participlePl: 'хранящихся' },
  { id: 'located', sg: 'находится', pl: 'находятся', participlePl: 'находящихся' },
];

export type SizeComparison = 'more' | 'less' | 'at_most' | 'at_least';

export const SIZE_COMPARISON_PHRASES: Record<SizeComparison, string> = {
  more: 'более',
  less: 'менее',
  at_most: 'не более',
  at_least: 'не менее',
};

export type SizeUnit = 'байт' | 'КБ' | 'Кб' | 'Кбайт' | 'килобайт';

export const L2_SIZE_UNITS: SizeUnit[] = ['Кб', 'Кбайт', 'килобайт', 'байт'];
export const L3_SIZE_UNITS: SizeUnit[] = ['КБ', 'Кб', 'Кбайт', 'килобайт', 'байт'];

// Пороги в КБ для Л2 (15–600 КБ; все оканчиваются так, чтобы форма «килобайт» была грамматически верной)
export const L2_SIZE_KB_THRESHOLDS: number[] = [
  15, 16, 18, 20, 25, 30, 40, 50, 60, 75, 80, 100, 120, 150, 200, 250, 300, 400, 500, 600,
];

export const L2_SIZE_BYTE_THRESHOLDS: number[] = [
  15000, 20000, 25000, 35000, 50000, 75000, 100000, 120000, 150000, 200000, 250000, 300000, 400000, 500000,
];

// Пороги для Л3 (как в исходном генераторе, без мегабайт)
export const L3_SIZE_KB_THRESHOLDS: number[] = [
  2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50, 60,
];

export const L3_SIZE_BYTE_THRESHOLDS: number[] = [
  1200, 1500, 1800, 2000, 2500, 3000, 4000, 5000, 7000, 10000, 12000, 15000, 20000, 25000, 40000, 50000,
];

export const L3_RANGE_KB_PAIRS: [number, number][] = [
  [2, 8],
  [3, 10],
  [4, 15],
  [5, 20],
  [6, 25],
  [8, 30],
  [10, 40],
  [12, 50],
];

export const L3_RANGE_BYTE_PAIRS: [number, number][] = [
  [1500, 5000],
  [2000, 10000],
  [3000, 12000],
  [5000, 20000],
  [7000, 25000],
  [10000, 40000],
];

export const TASK12_CONDITION_TYPES: Record<Difficulty, readonly string[]> = {
  1: [
    'l1_root_ext',
    'l1_genre_ext',
    'l1_single_author_ext',
    'l1_two_authors_ext',
  ],
  2: [
    'l2_ext_in_scope',
    'l2_two_exts_in_scope',
    'l2_two_genres_of_three',
    'l2_all_except_author',
    'l2_ext_one_other_many',
    'l2_sum_two_conditions',
    'l2_size_only',
  ],
  3: [
    'l3_ext_and_size',
    'l3_ext_and_range',
    'l3_two_exts_and_size',
    'l3_not_ext',
    'l3_not_ext_and_size',
    'l3_sum_two_conditions',
    'l3_mask_and_ext',
  ],
};

export interface Task12ExtensionExclusionRule {
  id: string;
  whenConditionUsesExt: string;
  forbidInArchiveExts: readonly string[];
  allowReverseAsDistractor: boolean;
  description: string;
}

export const TASK12_EXTENSION_EXCLUSION_RULES: readonly Task12ExtensionExclusionRule[] = [
  {
    id: 'htm_excludes_html',
    whenConditionUsesExt: 'htm',
    forbidInArchiveExts: ['html'],
    allowReverseAsDistractor: true,
    description:
      'Если в условии участвует htm (цель, «или», «отличным от», маска), в архиве запрещены файлы .html; при цели html файлы .htm допустимы как ловушка и шум.',
  },
];

export interface Task12SizeQueryFormat {
  keyword: string;
  operators: Record<SizeComparison, string>;
  units: {
    bytes: string;
    kb: string;
    mb: string;
  };
  template: (op: string, value: number, unit: string) => string;
  rangeTemplate: (
    minOp: string,
    minValue: number,
    maxOp: string,
    maxValue: number,
    unit: string
  ) => string;
}

export const TASK12_RANGE_QUERY_ENABLED = true;

export const TASK12_SIZE_QUERY_FORMAT: Task12SizeQueryFormat = {
  keyword: 'размер',
  operators: {
    more: '>',
    less: '<',
    at_least: '>=',
    at_most: '<=',
  },
  units: {
    bytes: 'байт',
    kb: 'КБ',
    mb: 'МБ',
  },
  template: (op, value, unit) => `размер:${op}${value}${unit}`,
  rangeTemplate: (minOp, minValue, maxOp, maxValue, unit) =>
    `размер:${minOp}${minValue}${unit} ${maxOp}${maxValue}${unit}`,
};

export const TASK12_MAX_ARCHIVE_BYTES = 25 * 1024 * 1024;
export const TASK12_L1_MAX_FILES = 250;
export const TASK12_L1_MIN_BYTES = 1024;
export const TASK12_L1_MAX_BYTES = 10 * 1024;
export const TASK12_L2_MIN_ANSWER = 20;
export const TASK12_L3_MAX_ANSWER = 80;
export const TASK12_SIZE_HINT_TEXT = `В строке поиска Проводника можно задать условие по размеру, например: ${TASK12_SIZE_QUERY_FORMAT.template(
  TASK12_SIZE_QUERY_FORMAT.operators.at_most,
  100,
  TASK12_SIZE_QUERY_FORMAT.units.kb
)}`;
