import React, { useState } from 'react';
import { Download, FolderArchive, FolderTree } from 'lucide-react';
import { TaskModule, Difficulty, TaskModuleState } from '../types';
import { RNG } from '../utils/rng';
import { saveBlob } from '../utils/download';
import {
  ROOT_DIRS_POOL,
  GENRE_AUTHORS,
  EXTENSION_GROUPS,
  EXTENSIONS,
  NAME_TEMPLATES,
  MASK_SINGLE_LETTERS,
  MASK_LETTER_PAIRS,
  ALLOWED_MASK_LETTERS,
  FOLDER_WORD_FORMS,
  FolderWordKey,
  FolderWordForms,
  QUESTION_OPENINGS,
  LOCATION_VERBS,
  SizeComparison,
  SIZE_COMPARISON_PHRASES,
  SizeUnit,
  L2_SIZE_UNITS,
  L3_SIZE_UNITS,
  L2_SIZE_KB_THRESHOLDS,
  L2_SIZE_BYTE_THRESHOLDS,
  L3_SIZE_KB_THRESHOLDS,
  L3_SIZE_BYTE_THRESHOLDS,
  L3_RANGE_KB_PAIRS,
  L3_RANGE_BYTE_PAIRS,
  TASK12_CONDITION_TYPES,
  TASK12_EXTENSION_EXCLUSION_RULES,
  TASK12_SIZE_QUERY_FORMAT,
  TASK12_MAX_ARCHIVE_BYTES,
  TASK12_L1_MAX_FILES,
  TASK12_L1_MIN_BYTES,
  TASK12_L1_MAX_BYTES,
  TASK12_L2_MIN_ANSWER,
  TASK12_L3_MAX_ANSWER,
  TASK12_SIZE_HINT_TEXT,
  TASK12_RANGE_QUERY_ENABLED,
} from '../data/task12Data';
import {
  StatementBlock,
  StatementText,
  SubBlock,
  BlockLabel,
  DataTable,
  Th,
  Td,
  AnswerField,
  AnswerChip,
  ActionButton,
  VerdictBox,
  HintBox,
} from '../components/task-ui';

export interface FileNode {
  name: string;        // e.g. "rasskaz_01"
  ext: string;         // e.g. "txt", "html", "htm", "pdf", "png", "jpg", "jpeg"
  fullName: string;    // e.g. "rasskaz_01.txt"
  sizeBytes: number;   // size in bytes
  genre: string;       // e.g. "Проза"
  author: string;      // e.g. "Чехов"
  relPath: string;     // e.g. "Проза/Чехов/rasskaz_01.txt"
}

export interface SubdirSummary {
  path: string;        // e.g. "Проза/Чехов"
  genre: string;
  author: string;
  totalFiles: number;
  matchingFiles: number;
  ext1MatchingFiles?: number;
  ext2MatchingFiles?: number;
}

export type ScopeKind =
  | 'root'
  | 'genre'
  | 'single_author'
  | 'two_authors_same_genre'
  | 'two_genres_of_three'
  | 'all_except_author'
  | 'multi_authors';

export interface ScopeSpec {
  kind: ScopeKind;
  genre?: string;
  genres?: string[];
  author?: string;
  authors?: string[];
  authorEntries?: { genre: string; author: string }[];
}

export interface SizeThresholdSpec {
  comparison: SizeComparison;
  bytes: number;
  displayValue: number;
  unit: SizeUnit;
  text: string;
}

export interface SizeRangeSpec {
  minBytes: number;
  maxBytes: number;
  minDisplayValue: number;
  maxDisplayValue: number;
  unit: SizeUnit;
  minText: string;
  maxText: string;
  minComparison?: 'more' | 'at_least';
  maxComparison?: 'less' | 'at_most';
}

export type MaskKind = 'starts_with' | 'contains';

export interface MaskSpec {
  kind: MaskKind;
  pattern: string;
}

export interface FilterSpec {
  extMode: 'any' | 'single' | 'two' | 'not_single';
  exts: string[];
  sizeMode: 'none' | 'compare' | 'range';
  size?: SizeThresholdSpec;
  range?: SizeRangeSpec;
  mask?: MaskSpec;
}

export interface ConditionClause {
  scope: ScopeSpec;
  filter: FilterSpec;
}

export interface Task12ConditionSpec {
  conditionType: string;
  clauses: ConditionClause[];
  isSum: boolean;
}

export interface Task12Data {
  level: Difficulty;
  rootDir: string;
  files: FileNode[];
  statement: string;
  correctAnswer: string;
  questionType: string;
  criteriaDesc: string;
  hintText: string;
  explanationSteps: string[];
  subdirSummaries: SubdirSummary[];
  extensionsInfo?: {
    ext1: string;
    ext2: string;
  };
  conditionSpec?: Task12ConditionSpec;
  regenerationAttempts?: number;
}

interface SubdirEntry {
  genre: string;
  author: string;
  path: string;
}

export async function buildTask12ZipBlob(rootDir: string, files: FileNode[]): Promise<Blob> {
  const { default: JSZip } = await import('jszip');
  const zip = new JSZip();
  const rootFolder = zip.folder(rootDir) || zip;

  for (const file of files) {
    const genreFolder = rootFolder.folder(file.genre) || rootFolder;
    const authorFolder = genreFolder.folder(file.author) || genreFolder;
    const buffer = new Uint8Array(file.sizeBytes);
    authorFolder.file(file.fullName, buffer);
  }

  return await zip.generateAsync({
    type: 'blob',
    mimeType: 'application/zip',
    compression: 'DEFLATE',
    compressionOptions: { level: 1 },
  });
}

export async function downloadTask12Zip(rootDir: string, files: FileNode[]): Promise<void> {
  const blob = await buildTask12ZipBlob(rootDir, files);
  saveBlob(blob, `${rootDir}.zip`);
}

function getRandomInt(min: number, max: number, rng: RNG): number {
  return rng.int(min, max);
}

function getRandomItem<T>(arr: T[], rng: RNG): T {
  return rng.pick(arr);
}

function getRandomItems<T>(arr: T[], count: number, rng: RNG): T[] {
  return rng.shuffle(arr).slice(0, Math.min(count, arr.length));
}

function formatNumberPlain(n: number): string {
  return String(n);
}

function isKilobaitFormValid(n: number): boolean {
  const mod100 = n % 100;
  const mod10 = n % 10;
  if (mod100 >= 11 && mod100 <= 14) return true;
  if (mod10 >= 5 || mod10 === 0) return true;
  return false;
}

function getTwinExt(ext: string): string | null {
  const lower = ext.toLowerCase();
  if (lower === 'html') return 'htm';
  if (lower === 'htm') return 'html';
  if (lower === 'jpg') return 'jpeg';
  if (lower === 'jpeg') return 'jpg';
  if (lower === 'txt') return 'rtf';
  if (lower === 'rtf') return 'txt';
  return null;
}

function getGroupPeerExts(ext: string): string[] {
  const lower = ext.toLowerCase();
  const group = EXTENSION_GROUPS.find(g => g.extensions.some(e => e.toLowerCase() === lower));
  if (!group) return [];
  return group.extensions.filter(e => e.toLowerCase() !== lower);
}

export function extractNameRoot(name: string): string {
  return name.replace(/_\d+$/, '').toLowerCase();
}

export function getForbiddenArchiveExts(spec: Task12ConditionSpec): Set<string> {
  const used = new Set<string>();
  for (const cl of spec.clauses) {
    for (const ext of cl.filter.exts) {
      used.add(ext.toLowerCase());
    }
  }
  const forbidden = new Set<string>();
  for (const rule of TASK12_EXTENSION_EXCLUSION_RULES) {
    if (used.has(rule.whenConditionUsesExt.toLowerCase())) {
      for (const ex of rule.forbidInArchiveExts) {
        forbidden.add(ex.toLowerCase());
      }
    }
  }
  return forbidden;
}

export function isNearDistractorForClause(
  file: FileNode,
  cl: ConditionClause,
  contextFiles?: FileNode[]
): boolean {
  if (!matchesScope(file, cl.scope) || matchesClause(file, cl)) return false;
  const f = cl.filter;
  const fileExt = file.ext.toLowerCase();

  if (f.mask) {
    return f.exts.some(e => e.toLowerCase() === fileExt) && !matchesMask(file.name, f.mask);
  }

  const extMatchesBase =
    f.extMode === 'any' ||
    (f.extMode === 'not_single'
      ? fileExt !== f.exts[0].toLowerCase()
      : f.exts.some(e => e.toLowerCase() === fileExt));

  if (f.sizeMode === 'compare' && f.size) {
    return extMatchesBase && Math.abs(file.sizeBytes - f.size.bytes) <= 1024;
  }

  if (f.sizeMode === 'range' && f.range) {
    return (
      extMatchesBase &&
      (Math.abs(file.sizeBytes - f.range.minBytes) <= 1024 ||
        Math.abs(file.sizeBytes - f.range.maxBytes) <= 1024)
    );
  }

  if (f.extMode === 'not_single') {
    return fileExt === f.exts[0].toLowerCase();
  }

  if (f.extMode === 'single' || f.extMode === 'two') {
    for (const targetExt of f.exts) {
      const twin = getTwinExt(targetExt);
      if (twin && twin.toLowerCase() === fileExt) return true;
      const peers = getGroupPeerExts(targetExt);
      if (peers.some(p => p.toLowerCase() === fileExt)) return true;
      if (file.name.toLowerCase().includes(targetExt.toLowerCase())) return true;
    }
    if (contextFiles) {
      const fileRoot = extractNameRoot(file.name);
      if (contextFiles.some(m => matchesClause(m, cl) && extractNameRoot(m.name) === fileRoot)) {
        return true;
      }
    }
  }

  return false;
}

function pickNoiseExt(
  excludedExts: string[],
  rng: RNG,
  forbiddenArchiveExts?: Set<string>
): string {
  const excludedSet = new Set(excludedExts.map(e => e.toLowerCase()));
  if (forbiddenArchiveExts) {
    for (const fe of forbiddenArchiveExts) excludedSet.add(fe.toLowerCase());
  }
  const twins = excludedExts
    .map(getTwinExt)
    .filter((t): t is string => Boolean(t) && !excludedSet.has(t!.toLowerCase()));
  if (twins.length > 0 && rng.next() < 0.45) {
    return getRandomItem(twins, rng);
  }
  const available = EXTENSIONS.filter(e => !excludedSet.has(e.toLowerCase()));
  return available.length > 0 ? getRandomItem(available, rng) : EXTENSIONS[0];
}

export function matchesScope(file: FileNode, scope: ScopeSpec): boolean {
  switch (scope.kind) {
    case 'root':
      return true;
    case 'genre':
      return file.genre === scope.genre;
    case 'single_author':
      return file.genre === scope.genre && file.author === scope.author;
    case 'two_authors_same_genre':
      return file.genre === scope.genre && Boolean(scope.authors?.includes(file.author));
    case 'two_genres_of_three':
      return Boolean(scope.genres?.includes(file.genre));
    case 'all_except_author':
      return !(file.genre === scope.genre && file.author === scope.author);
    case 'multi_authors':
      return Boolean(scope.authorEntries?.some(e => e.genre === file.genre && e.author === file.author));
  }
}

export function matchesMask(name: string, mask: MaskSpec): boolean {
  const lowerName = name.toLowerCase();
  const lowerPattern = mask.pattern.toLowerCase();
  if (mask.kind === 'starts_with') {
    return lowerName.startsWith(lowerPattern);
  }
  return lowerName.includes(lowerPattern);
}

export function matchesFilter(file: FileNode, filter: FilterSpec): boolean {
  const fileExt = file.ext.toLowerCase();
  if (filter.extMode === 'single') {
    if (fileExt !== filter.exts[0].toLowerCase()) return false;
  } else if (filter.extMode === 'two') {
    if (!filter.exts.some(e => e.toLowerCase() === fileExt)) return false;
  } else if (filter.extMode === 'not_single') {
    if (fileExt === filter.exts[0].toLowerCase()) return false;
  }

  if (filter.sizeMode === 'compare' && filter.size) {
    const t = filter.size.bytes;
    switch (filter.size.comparison) {
      case 'more':
        if (!(file.sizeBytes > t)) return false;
        break;
      case 'less':
        if (!(file.sizeBytes < t)) return false;
        break;
      case 'at_most':
        if (!(file.sizeBytes <= t)) return false;
        break;
      case 'at_least':
        if (!(file.sizeBytes >= t)) return false;
        break;
    }
  } else if (filter.sizeMode === 'range' && filter.range) {
    if (!(file.sizeBytes > filter.range.minBytes && file.sizeBytes < filter.range.maxBytes)) {
      return false;
    }
  }

  if (filter.mask) {
    if (!matchesMask(file.name, filter.mask)) return false;
  }

  return true;
}

export function matchesClause(file: FileNode, clause: ConditionClause): boolean {
  return matchesScope(file, clause.scope) && matchesFilter(file, clause.filter);
}

export function evaluateConditionSpec(files: FileNode[], spec: Task12ConditionSpec): number {
  if (spec.clauses.length === 1) {
    return files.filter(f => matchesClause(f, spec.clauses[0])).length;
  }
  return spec.clauses.reduce(
    (sum, clause) => sum + files.filter(f => matchesClause(f, clause)).length,
    0
  );
}

function resolveScopeSubdirs(scope: ScopeSpec, subdirsList: SubdirEntry[]): SubdirEntry[] {
  return subdirsList.filter(s =>
    matchesScope(
      {
        name: 'probe',
        ext: 'txt',
        fullName: 'probe.txt',
        sizeBytes: 1024,
        genre: s.genre,
        author: s.author,
        relPath: `${s.path}/probe.txt`,
      },
      scope
    )
  );
}

export function areScopesDisjoint(
  s1: ScopeSpec,
  s2: ScopeSpec,
  subdirsList: SubdirEntry[]
): boolean {
  const paths1 = new Set(resolveScopeSubdirs(s1, subdirsList).map(s => s.path));
  const sub2 = resolveScopeSubdirs(s2, subdirsList);
  return sub2.every(s => !paths1.has(s.path));
}

function possibleFilterExtensions(filter: FilterSpec): Set<string> {
  if (filter.extMode === 'single') {
    return new Set([filter.exts[0].toLowerCase()]);
  }
  if (filter.extMode === 'two') {
    return new Set(filter.exts.map(e => e.toLowerCase()));
  }
  if (filter.extMode === 'not_single') {
    const excluded = filter.exts[0].toLowerCase();
    return new Set(EXTENSIONS.map(e => e.toLowerCase()).filter(e => e !== excluded));
  }
  return new Set(EXTENSIONS.map(e => e.toLowerCase()));
}

export function areFiltersMutuallyExclusive(f1: FilterSpec, f2: FilterSpec): boolean {
  const exts1 = possibleFilterExtensions(f1);
  const exts2 = possibleFilterExtensions(f2);
  let hasCommonExt = false;
  for (const e of exts1) {
    if (exts2.has(e)) {
      hasCommonExt = true;
      break;
    }
  }
  if (!hasCommonExt) return true;

  // Check disjoint size intervals if both have size bounds
  const getInterval = (f: FilterSpec): { min: number; minInc: boolean; max: number; maxInc: boolean } => {
    if (f.sizeMode === 'compare' && f.size) {
      const b = f.size.bytes;
      switch (f.size.comparison) {
        case 'more':
          return { min: b, minInc: false, max: Infinity, maxInc: false };
        case 'at_least':
          return { min: b, minInc: true, max: Infinity, maxInc: false };
        case 'less':
          return { min: -Infinity, minInc: false, max: b, maxInc: false };
        case 'at_most':
          return { min: -Infinity, minInc: false, max: b, maxInc: true };
      }
    }
    if (f.sizeMode === 'range' && f.range) {
      return { min: f.range.minBytes, minInc: false, max: f.range.maxBytes, maxInc: false };
    }
    return { min: -Infinity, minInc: false, max: Infinity, maxInc: false };
  };

  const iv1 = getInterval(f1);
  const iv2 = getInterval(f2);
  if (iv1.max < iv2.min || (iv1.max === iv2.min && !(iv1.maxInc && iv2.minInc))) return true;
  if (iv2.max < iv1.min || (iv2.max === iv1.min && !(iv2.maxInc && iv1.minInc))) return true;

  return false;
}

export function checkSpecNecessity(
  files: FileNode[],
  subdirsList: SubdirEntry[],
  spec: Task12ConditionSpec,
  level: Difficulty
): boolean {
  const totalCount = evaluateConditionSpec(files, spec);
  if (totalCount <= 0) return false;

  const forbiddenArchiveExts = getForbiddenArchiveExts(spec);
  if (forbiddenArchiveExts.size > 0 && files.some(f => forbiddenArchiveExts.has(f.ext.toLowerCase()))) {
    return false;
  }

  // Level-specific constraints
  if (level === 1) {
    if (files.length > TASK12_L1_MAX_FILES) return false;
    if (files.some(f => f.sizeBytes < TASK12_L1_MIN_BYTES || f.sizeBytes > TASK12_L1_MAX_BYTES)) {
      return false;
    }
  }
  if (level === 2 && totalCount < TASK12_L2_MIN_ANSWER) {
    return false;
  }
  if (level === 3 && totalCount > TASK12_L3_MAX_ANSWER) {
    return false;
  }

  const totalBytes = files.reduce((sum, f) => sum + f.sizeBytes, 0);
  if (totalBytes > TASK12_MAX_ARCHIVE_BYTES) return false;

  // Check unique lowercased fullName per folder and valid relPath
  const seenPerFolder = new Map<string, Set<string>>();
  for (const f of files) {
    const folderKey = `${f.genre}/${f.author}`;
    let set = seenPerFolder.get(folderKey);
    if (!set) {
      set = new Set<string>();
      seenPerFolder.set(folderKey, set);
    }
    const lowerName = f.fullName.toLowerCase();
    if (set.has(lowerName)) return false;
    set.add(lowerName);
    if (f.fullName !== `${f.name}.${f.ext}`) return false;
    if (f.relPath !== `${folderKey}/${f.fullName}`) return false;
  }

  // If 2 clauses, ensure non-overlapping unless mutually exclusive, and each clause contributes > 0
  if (spec.clauses.length === 2) {
    const [c1, c2] = spec.clauses;
    if (!areScopesDisjoint(c1.scope, c2.scope, subdirsList) && !areFiltersMutuallyExclusive(c1.filter, c2.filter)) {
      return false;
    }
  }

  // Per-clause necessity checks
  for (const c of spec.clauses) {
    const cMatches = files.filter(f => matchesClause(f, c));
    if (cMatches.length === 0) return false;

    // 1. Scope necessity
    if (c.scope.kind !== 'root') {
      const expandedCount = files.filter(f => matchesFilter(f, c.filter)).length;
      if (expandedCount === cMatches.length) return false;
    }
    if (c.scope.kind === 'two_authors_same_genre' && c.scope.authors) {
      for (const a of c.scope.authors) {
        if (!cMatches.some(f => f.genre === c.scope.genre && f.author === a)) return false;
      }
    }
    if (c.scope.kind === 'two_genres_of_three' && c.scope.genres) {
      for (const g of c.scope.genres) {
        if (!cMatches.some(f => f.genre === g)) return false;
      }
    }
    if (c.scope.kind === 'all_except_author') {
      const excludedMatches = files.filter(
        f => f.genre === c.scope.genre && f.author === c.scope.author && matchesFilter(f, c.filter)
      );
      if (excludedMatches.length === 0) return false;
    }
    if (c.scope.kind === 'multi_authors' && c.scope.authorEntries) {
      for (const entry of c.scope.authorEntries) {
        if (!cMatches.some(f => f.genre === entry.genre && f.author === entry.author)) return false;
      }
    }

    // 2. Filter necessity (removing entire filter increases count inside scope)
    const inScopeFiles = files.filter(f => matchesScope(f, c.scope));
    if (inScopeFiles.length === cMatches.length) return false;

    // 3. Extension two-variant necessity: both extensions must contribute
    if (c.filter.extMode === 'two') {
      const [e1, e2] = c.filter.exts;
      const withoutE1 = inScopeFiles.filter(f =>
        matchesFilter(f, { ...c.filter, extMode: 'single', exts: [e2] })
      ).length;
      const withoutE2 = inScopeFiles.filter(f =>
        matchesFilter(f, { ...c.filter, extMode: 'single', exts: [e1] })
      ).length;
      if (withoutE1 === cMatches.length || withoutE2 === cMatches.length) return false;
    }

    // 4. Combined ext + size/mask: both ext and size/mask must be necessary
    if (c.filter.extMode !== 'any' && (c.filter.sizeMode !== 'none' || c.filter.mask)) {
      const withoutExt = inScopeFiles.filter(f =>
        matchesFilter(f, { ...c.filter, extMode: 'any', exts: [] })
      ).length;
      if (withoutExt === cMatches.length) return false;

      const withoutSizeOrMask = inScopeFiles.filter(f =>
        matchesFilter(f, { ...c.filter, sizeMode: 'none', size: undefined, range: undefined, mask: undefined })
      ).length;
      if (withoutSizeOrMask === cMatches.length) return false;
    }

    // 5. Boundary files & strictness for compare / range
    if (c.filter.sizeMode === 'compare' && c.filter.size) {
      const t = c.filter.size.bytes;
      const baseExtOk = (f: FileNode) =>
        matchesFilter(f, { ...c.filter, sizeMode: 'none', size: undefined });
      const hasBoundary = inScopeFiles.some(f => baseExtOk(f) && f.sizeBytes === t);
      if (!hasBoundary) return false;

      // Also check that flipped strictness (less vs at_most / more vs at_least) gives a different count
      const altComp: SizeComparison =
        c.filter.size.comparison === 'less'
          ? 'at_most'
          : c.filter.size.comparison === 'at_most'
          ? 'less'
          : c.filter.size.comparison === 'more'
          ? 'at_least'
          : 'more';
      const altCount = inScopeFiles.filter(f =>
        matchesFilter(f, {
          ...c.filter,
          size: { ...c.filter.size!, comparison: altComp },
        })
      ).length;
      if (altCount === cMatches.length) return false;
    }

    if (c.filter.sizeMode === 'range' && c.filter.range) {
      const { minBytes, maxBytes } = c.filter.range;
      const baseExtOk = (f: FileNode) =>
        matchesFilter(f, { ...c.filter, sizeMode: 'none', range: undefined });
      const hasMinBoundary = inScopeFiles.some(f => baseExtOk(f) && f.sizeBytes === minBytes);
      const hasMaxBoundary = inScopeFiles.some(f => baseExtOk(f) && f.sizeBytes === maxBytes);
      if (!hasMinBoundary || !hasMaxBoundary) return false;

      const withoutLower = inScopeFiles.filter(
        f => baseExtOk(f) && f.sizeBytes < maxBytes
      ).length;
      const withoutUpper = inScopeFiles.filter(
        f => baseExtOk(f) && f.sizeBytes > minBytes
      ).length;
      if (withoutLower === cMatches.length || withoutUpper === cMatches.length) return false;
    }

    // 6. Mask non-matching distractors in scope
    if (c.filter.mask) {
      const mask = c.filter.mask;
      const hasExtNonMask = inScopeFiles.some(
        f => f.ext.toLowerCase() === c.filter.exts[0].toLowerCase() && !matchesMask(f.name, mask)
      );
      if (!hasExtNonMask) return false;
    }
  }

  // 7. In every folder of the condition scope: non-matching >= matching and non-matching >= 4
  const targetFolderPaths = new Set<string>();
  for (const c of spec.clauses) {
    for (const s of resolveScopeSubdirs(c.scope, subdirsList)) {
      targetFolderPaths.add(s.path);
    }
  }
  for (const folderPath of targetFolderPaths) {
    const folderFiles = files.filter(f => `${f.genre}/${f.author}` === folderPath);
    const matchedHere = folderFiles.filter(f => spec.clauses.some(cl => matchesClause(f, cl))).length;
    const nonMatchedHere = folderFiles.length - matchedHere;
    if (nonMatchedHere < 4 || nonMatchedHere < matchedHere) {
      return false;
    }
  }

  // 8. Subfolder minimums (>= 4 on L1, >= 5 on L2/L3) and small spread across all subfolders (max <= 2 * min)
  const minSubRequired = level === 1 ? 4 : 5;
  const folderCounts = subdirsList.map(
    s => files.filter(f => f.genre === s.genre && f.author === s.author).length
  );
  if (folderCounts.length === 0) return false;
  const minFolderCount = Math.min(...folderCounts);
  const maxFolderCount = Math.max(...folderCounts);
  if (minFolderCount < minSubRequired) return false;
  if (maxFolderCount > 2 * minFolderCount) return false;

  // 9. Target area share <= 40% (except root-wide scopes: root and all_except_author)
  const targetAreaFiles = files.filter(f => targetFolderPaths.has(`${f.genre}/${f.author}`));
  const isRootWide = spec.clauses.some(
    cl => cl.scope.kind === 'root' || cl.scope.kind === 'all_except_author'
  );
  if (!isRootWide && files.length > 0 && targetAreaFiles.length / files.length > 0.4) {
    return false;
  }

  // 10. Inside target area: >= 5 non-matching files and >= 2 near distractors (<= 50% on L1)
  const targetAreaNonMatched = targetAreaFiles.filter(
    f => !spec.clauses.some(cl => matchesClause(f, cl))
  );
  if (targetAreaNonMatched.length < 5) return false;
  const nearDistractorsCount = targetAreaNonMatched.filter(f =>
    spec.clauses.some(cl => isNearDistractorForClause(f, cl, targetAreaFiles))
  ).length;
  if (nearDistractorsCount < 2) return false;
  if (level === 1 && nearDistractorsCount > Math.floor(targetAreaNonMatched.length * 0.5)) {
    return false;
  }

  // 11. Outside target area: files matching filter (3..6 on L1, >= 3 on L2, >= 1 on L3 when outside folders exist)
  const outsideFiles = files.filter(f => !targetFolderPaths.has(`${f.genre}/${f.author}`));
  if (targetFolderPaths.size < subdirsList.length) {
    const outsideFilterMatches = outsideFiles.filter(f =>
      spec.clauses.some(cl => matchesFilter(f, cl.filter))
    ).length;
    const minOutsideMatches = level === 1 || level === 2 ? 3 : 1;
    if (outsideFilterMatches < minOutsideMatches) return false;
    if (level === 1 && outsideFilterMatches > 6) return false;
  }

  return true;
}

// ---------- Formatting & Word Assembly ----------

function pickRootFolderForms(rng: RNG): FolderWordForms {
  const keys: FolderWordKey[] = ['catalog', 'folder'];
  return FOLDER_WORD_FORMS[getRandomItem(keys, rng)];
}

function pickFolderForms(rng: RNG): FolderWordForms {
  const keys: FolderWordKey[] = ['catalog', 'folder', 'subfolder'];
  return FOLDER_WORD_FORMS[getRandomItem(keys, rng)];
}

function formatExt(ext: string, useDotExt: boolean): string {
  return useDotExt ? `.${ext}` : ext;
}

type PathStyle = 'words' | 'backslash';

function renderScopeText(
  scope: ScopeSpec,
  rootDir: string,
  style: PathStyle,
  rootWord: FolderWordForms,
  rng: RNG
): string {
  const w1 = pickFolderForms(rng);
  const w2 = pickFolderForms(rng);

  switch (scope.kind) {
    case 'root': {
      // Корень без вложенности: только имя корня (без слэшей), слово «подкаталог» к корню не применяется
      if (rng.next() < 0.5) {
        return `${rootWord.inSg} ${rootDir} и всех ${rootWord.possessiveSg} подкаталогах`;
      }
      return `в подкаталогах ${rootWord.genSg} ${rootDir}`;
    }
    case 'genre': {
      const usePrefixSubfolders = rng.next() < 0.5;
      if (style === 'words') {
        if (usePrefixSubfolders) {
          const gw = pickRootFolderForms(rng);
          return `в подкаталогах ${gw.genSg} ${scope.genre} ${rootWord.genSg} ${rootDir}`;
        }
        return `${w1.inSg} ${scope.genre} ${rootWord.genSg} ${rootDir} и всех ${w1.possessiveSg} подкаталогах`;
      }
      if (usePrefixSubfolders) {
        const gw = pickRootFolderForms(rng);
        return `в подкаталогах ${gw.genSg} ${rootDir}\\${scope.genre}`;
      }
      return `${w1.inSg} ${rootDir}\\${scope.genre} и всех ${w1.possessiveSg} подкаталогах`;
    }
    case 'single_author': {
      if (style === 'words') {
        return `${w1.inSg} ${scope.author} ${w2.genSg} ${scope.genre} ${rootWord.genSg} ${rootDir}`;
      }
      return `${w1.inSg} ${rootDir}\\${scope.genre}\\${scope.author}`;
    }
    case 'two_authors_same_genre': {
      const [a1, a2] = scope.authors || [];
      if (style === 'words') {
        return `${w1.inPl} ${a1} и ${a2} ${w2.genSg} ${scope.genre} ${rootWord.genSg} ${rootDir}`;
      }
      return `${w1.inPl} ${rootDir}\\${scope.genre}\\${a1} и ${rootDir}\\${scope.genre}\\${a2}`;
    }
    case 'two_genres_of_three': {
      const [g1, g2] = scope.genres || [];
      const usePrefixSubfolders = rng.next() < 0.5;
      if (style === 'words') {
        if (usePrefixSubfolders) {
          const gw = pickRootFolderForms(rng);
          return `в подкаталогах ${gw.genPl} ${g1} и ${g2} ${rootWord.genSg} ${rootDir}`;
        }
        return `${w1.inPl} ${g1} и ${g2} ${rootWord.genSg} ${rootDir} и всех их подкаталогах`;
      }
      if (usePrefixSubfolders) {
        const gw = pickRootFolderForms(rng);
        return `в подкаталогах ${gw.genPl} ${rootDir}\\${g1} и ${rootDir}\\${g2}`;
      }
      return `${w1.inPl} ${rootDir}\\${g1} и ${rootDir}\\${g2} и всех их подкаталогах`;
    }
    case 'all_except_author': {
      const w3 = pickFolderForms(rng);
      const w4 = pickFolderForms(rng);
      if (style === 'words') {
        return `во всех подкаталогах ${rootWord.genSg} ${rootDir}, кроме ${w3.genSg} ${scope.author} ${w4.genSg} ${scope.genre}`;
      }
      return `во всех подкаталогах ${rootWord.genSg} ${rootDir}, кроме ${rootDir}\\${scope.genre}\\${scope.author}`;
    }
    case 'multi_authors': {
      const entries = scope.authorEntries || [];
      const joinGroup = (items: string[]): string =>
        items.length <= 2
          ? items.join(' и ')
          : `${items.slice(0, -1).join(', ')}, а также ${items[items.length - 1]}`;
      const allSameGenre = entries.length > 0 && entries.every(e => e.genre === entries[0].genre);
      if (style === 'words') {
        if (allSameGenre) {
          return `${w1.inPl} ${joinGroup(entries.map(e => e.author))} ${w2.genSg} ${entries[0].genre} ${rootWord.genSg} ${rootDir}`;
        }
        const parts = entries.map((e, idx) => {
          const wa = idx === 0 ? w1 : pickFolderForms(rng);
          const wg = pickFolderForms(rng);
          return `${wa.inSg} ${e.author} ${wg.genSg} ${e.genre} ${rootWord.genSg} ${rootDir}`;
        });
        return joinGroup(parts);
      }
      return `${entries.length > 1 ? w1.inPl : w1.inSg} ${joinGroup(entries.map(e => `${rootDir}\\${e.genre}\\${e.author}`))}`;
    }
  }
}

function renderScopePlain(scope: ScopeSpec, rootDir: string): string {
  const joinGroup = (items: string[]): string =>
    items.length <= 2
      ? items.join(' и ')
      : `${items.slice(0, -1).join(', ')}, а также ${items[items.length - 1]}`;
  switch (scope.kind) {
    case 'root':
      return `в каталоге ${rootDir} и всех его подкаталогах`;
    case 'genre':
      return `в ${rootDir}\\${scope.genre} и всех его подкаталогах`;
    case 'single_author':
      return `в ${rootDir}\\${scope.genre}\\${scope.author}`;
    case 'two_authors_same_genre':
      return `в ${(scope.authors || []).map(a => `${rootDir}\\${scope.genre}\\${a}`).join(' и ')}`;
    case 'two_genres_of_three':
      return `в ${(scope.genres || []).map(g => `${rootDir}\\${g}`).join(' и ')} и всех их подкаталогах`;
    case 'all_except_author':
      return `во всех подкаталогах каталога ${rootDir}, кроме ${rootDir}\\${scope.genre}\\${scope.author}`;
    case 'multi_authors':
      return `в ${joinGroup((scope.authorEntries || []).map(e => `${rootDir}\\${e.genre}\\${e.author}`))}`;
  }
}

function renderFilterText(filter: FilterSpec, useDotExt: boolean): string {
  const parts: string[] = [];

  if (filter.extMode === 'single') {
    parts.push(`с расширением ${formatExt(filter.exts[0], useDotExt)}`);
  } else if (filter.extMode === 'two') {
    parts.push(
      `с расширением ${formatExt(filter.exts[0], useDotExt)} или ${formatExt(filter.exts[1], useDotExt)}`
    );
  } else if (filter.extMode === 'not_single') {
    parts.push(`с расширением, отличным от ${formatExt(filter.exts[0], useDotExt)}`);
  }

  if (filter.sizeMode === 'compare' && filter.size) {
    const compWord = SIZE_COMPARISON_PHRASES[filter.size.comparison];
    parts.push(`размером ${compWord} ${filter.size.text}`);
  } else if (filter.sizeMode === 'range' && filter.range) {
    parts.push(`размером более ${filter.range.minText} и менее ${filter.range.maxText}`);
  }

  let base = parts.join(filter.extMode === 'not_single' && filter.sizeMode !== 'none' ? ', ' : ' ');

  if (filter.mask) {
    const p = filter.mask.pattern;
    if (filter.mask.kind === 'starts_with') {
      const startDesc = p.length === 1 ? `начинается с буквы «${p}»` : `начинается с букв «${p}»`;
      base = `${base}, у которых имя ${startDesc}`;
    } else {
      const contDesc = p.length === 1 ? `содержит букву «${p}»` : `содержит «${p}»`;
      base = `${base}, у которых имя ${contDesc}`;
    }
  }

  return base;
}

function needsClosingCommaBeforeVerb(filter: FilterSpec): boolean {
  return Boolean(filter.mask) || (filter.extMode === 'not_single' && filter.sizeMode === 'none');
}

function renderFilterPlain(filter: FilterSpec): string {
  const parts: string[] = [];
  if (filter.extMode === 'single') {
    parts.push(`.${filter.exts[0]}`);
  } else if (filter.extMode === 'two') {
    parts.push(`.${filter.exts[0]} или .${filter.exts[1]}`);
  } else if (filter.extMode === 'not_single') {
    parts.push(`с расширением ≠ .${filter.exts[0]}`);
  }

  if (filter.sizeMode === 'compare' && filter.size) {
    parts.push(`размером ${SIZE_COMPARISON_PHRASES[filter.size.comparison]} ${filter.size.text}`);
  } else if (filter.sizeMode === 'range' && filter.range) {
    parts.push(`размером более ${filter.range.minText} и менее ${filter.range.maxText}`);
  }

  if (filter.mask) {
    parts.push(
      filter.mask.kind === 'starts_with'
        ? `имя начинается с «${filter.mask.pattern}»`
        : `имя содержит «${filter.mask.pattern}»`
    );
  }

  return parts.join(', ');
}

interface BuiltStatementResult {
  statement: string;
  orderedClauses: { clause: ConditionClause; scopeText: string }[];
}

function buildStatement(clauses: ConditionClause[], rootDir: string, rng: RNG): BuiltStatementResult {
  const opening = getRandomItem(QUESTION_OPENINGS, rng);
  const verb = getRandomItem(LOCATION_VERBS, rng);
  const pathStyle: PathStyle = getRandomItem(['words', 'backslash'], rng);
  const useDotExt = rng.next() < 0.5;
  const rootWord = pickRootFolderForms(rng);

  if (clauses.length === 1) {
    const c = clauses[0];
    const filterText = renderFilterText(c.filter, useDotExt);
    const scopeText = renderScopeText(c.scope, rootDir, pathStyle, rootWord, rng);

    let raw: string;
    if (opening.isQuestion) {
      const sep = needsClosingCommaBeforeVerb(c.filter) ? ', ' : ' ';
      raw = `${opening.prefix} ${filterText}${sep}${verb.sg} ${scopeText}? В ответе укажите только число.`;
    } else {
      raw = `${opening.prefix} ${filterText}, ${verb.participlePl} ${scopeText}. В ответе укажите только число.`;
    }
    return {
      statement: raw.replace(/ {2,}/g, ' ').trim(),
      orderedClauses: [{ clause: c, scopeText }],
    };
  }

  // Sum of 2 conditions: randomize order by rng, keep unified pathStyle, useDotExt, and rootWord
  const ordered = rng.shuffle(clauses);
  const f1 = renderFilterText(ordered[0].filter, useDotExt);
  const s1 = renderScopeText(ordered[0].scope, rootDir, pathStyle, rootWord, rng);
  const f2 = renderFilterText(ordered[1].filter, useDotExt);
  const s2 = renderScopeText(ordered[1].scope, rootDir, pathStyle, rootWord, rng);
  const dashSep = needsClosingCommaBeforeVerb(ordered[1].filter) ? ', — ' : ' — ';

  let raw: string;
  if (opening.isQuestion) {
    const sep1 = needsClosingCommaBeforeVerb(ordered[0].filter) ? ', ' : ' ';
    raw = `${opening.prefix} ${f1}${sep1}${verb.sg} ${s1} и файлов ${f2}${dashSep}${s2}? В ответе укажите только число.`;
  } else {
    raw = `${opening.prefix} ${f1}, ${verb.participlePl} ${s1}, и файлов ${f2}${dashSep}${s2}. В ответе укажите только число.`;
  }
  return {
    statement: raw.replace(/ {2,}/g, ' ').trim(),
    orderedClauses: [
      { clause: ordered[0], scopeText: s1 },
      { clause: ordered[1], scopeText: s2 },
    ],
  };
}

// ---------- Size Spec Builders ----------

function pickSizeSpecForLevel(level: 2 | 3, rng: RNG, comparisonOverride?: SizeComparison): SizeThresholdSpec {
  const comparisons: SizeComparison[] = ['more', 'less', 'at_most', 'at_least'];
  const comparison = comparisonOverride || getRandomItem(comparisons, rng);
  const unitsPool = level === 2 ? L2_SIZE_UNITS : L3_SIZE_UNITS;
  const kbThresholds = level === 2 ? L2_SIZE_KB_THRESHOLDS : L3_SIZE_KB_THRESHOLDS;
  const byteThresholds = level === 2 ? L2_SIZE_BYTE_THRESHOLDS : L3_SIZE_BYTE_THRESHOLDS;

  const useBytes = rng.next() < 0.35;
  if (useBytes) {
    const val = getRandomItem(byteThresholds, rng);
    return {
      comparison,
      bytes: val,
      displayValue: val,
      unit: 'байт',
      text: `${formatNumberPlain(val)} байт`,
    };
  }

  const val = getRandomItem(kbThresholds, rng);
  const kbUnits = unitsPool.filter(u => u !== 'байт' && (u !== 'килобайт' || isKilobaitFormValid(val)));
  const unit = getRandomItem(kbUnits, rng);
  return {
    comparison,
    bytes: val * 1024,
    displayValue: val,
    unit,
    text: `${formatNumberPlain(val)} ${unit}`,
  };
}

function pickSizeRangeSpecL3(rng: RNG): SizeRangeSpec {
  const useBytes = rng.next() < 0.35;
  if (useBytes) {
    const [a, b] = getRandomItem(L3_RANGE_BYTE_PAIRS, rng);
    return {
      minBytes: a,
      maxBytes: b,
      minDisplayValue: a,
      maxDisplayValue: b,
      unit: 'байт',
      minText: `${formatNumberPlain(a)} байт`,
      maxText: `${formatNumberPlain(b)} байт`,
    };
  }

  const [a, b] = getRandomItem(L3_RANGE_KB_PAIRS, rng);
  const kbUnits = L3_SIZE_UNITS.filter(
    u => u !== 'байт' && (u !== 'килобайт' || (isKilobaitFormValid(a) && isKilobaitFormValid(b)))
  );
  const unit = getRandomItem(kbUnits, rng);
  return {
    minBytes: a * 1024,
    maxBytes: b * 1024,
    minDisplayValue: a,
    maxDisplayValue: b,
    unit,
    minText: `${formatNumberPlain(a)} ${unit}`,
    maxText: `${formatNumberPlain(b)} ${unit}`,
  };
}

// ---------- Spec Picker ----------

function pickScopeByKind(kind: ScopeKind, subdirsList: SubdirEntry[], rng: RNG): ScopeSpec {
  const genres = Array.from(new Set(subdirsList.map(s => s.genre)));
  const countByGenre = new Map<string, number>();
  for (const g of genres) {
    countByGenre.set(g, subdirsList.filter(s => s.genre === g).length);
  }

  switch (kind) {
    case 'root':
      return { kind: 'root' };
    case 'genre': {
      const minCount = Math.min(...genres.map(g => countByGenre.get(g) ?? 0));
      const smallGenres = genres.filter(g => (countByGenre.get(g) ?? 0) <= Math.max(2, minCount));
      return { kind: 'genre', genre: getRandomItem(smallGenres.length > 0 ? smallGenres : genres, rng) };
    }
    case 'single_author': {
      const s = getRandomItem(subdirsList, rng);
      return { kind: 'single_author', genre: s.genre, author: s.author };
    }
    case 'two_authors_same_genre': {
      const eligibleGenres = genres.filter(g => (countByGenre.get(g) ?? 0) >= 2);
      const g = eligibleGenres.length > 0 ? getRandomItem(eligibleGenres, rng) : genres[0];
      const authors = subdirsList.filter(s => s.genre === g).map(s => s.author);
      if (authors.length >= 2) {
        return { kind: 'two_authors_same_genre', genre: g, authors: getRandomItems(authors, 2, rng) };
      }
      return { kind: 'single_author', genre: g, author: authors[0] };
    }
    case 'two_genres_of_three': {
      if (genres.length === 3) {
        const sorted = [...genres].sort((a, b) => (countByGenre.get(a) ?? 0) - (countByGenre.get(b) ?? 0));
        const maxAllowed = countByGenre.get(sorted[1]) ?? 2;
        const smallPool = genres.filter(g => (countByGenre.get(g) ?? 0) <= maxAllowed);
        if (smallPool.length >= 2) {
          return { kind: 'two_genres_of_three', genres: getRandomItems(smallPool, 2, rng) };
        }
        return { kind: 'two_genres_of_three', genres: getRandomItems(genres, 2, rng) };
      }
      return { kind: 'genre', genre: getRandomItem(genres, rng) };
    }
    case 'all_except_author': {
      const s = getRandomItem(subdirsList, rng);
      return { kind: 'all_except_author', genre: s.genre, author: s.author };
    }
    case 'multi_authors': {
      const picked = getRandomItems(subdirsList, Math.min(2, subdirsList.length), rng);
      return {
        kind: 'multi_authors',
        authorEntries: picked.map(p => ({ genre: p.genre, author: p.author })),
      };
    }
  }
}

function pickCompatibleSecondExt(firstExt: string, rng: RNG): string {
  const lower = firstExt.toLowerCase();
  const blocked = new Set<string>([lower]);
  for (const rule of TASK12_EXTENSION_EXCLUSION_RULES) {
    if (rule.whenConditionUsesExt.toLowerCase() === lower) {
      for (const f of rule.forbidInArchiveExts) blocked.add(f.toLowerCase());
    }
    if (rule.forbidInArchiveExts.some(f => f.toLowerCase() === lower)) {
      blocked.add(rule.whenConditionUsesExt.toLowerCase());
    }
  }
  const pool = EXTENSIONS.filter(e => !blocked.has(e.toLowerCase()));
  return getRandomItem(pool.length > 0 ? pool : EXTENSIONS.filter(e => e.toLowerCase() !== lower), rng);
}

function pickTwoCompatibleExts(rng: RNG): [string, string] {
  const e1 = getRandomItem(EXTENSIONS, rng);
  return [e1, pickCompatibleSecondExt(e1, rng)];
}

function buildConditionSpec(
  level: Difficulty,
  conditionType: string,
  subdirsList: SubdirEntry[],
  rng: RNG
): Task12ConditionSpec {
  if (level === 1) {
    const ext = getRandomItem(EXTENSIONS, rng);
    const scopeMap: Record<string, ScopeKind> = {
      l1_root_ext: 'root',
      l1_genre_ext: 'genre',
      l1_single_author_ext: 'single_author',
      l1_two_authors_ext: 'two_authors_same_genre',
    };
    const scope = pickScopeByKind(scopeMap[conditionType] || 'root', subdirsList, rng);
    return {
      conditionType,
      isSum: false,
      clauses: [
        {
          scope,
          filter: { extMode: 'single', exts: [ext], sizeMode: 'none' },
        },
      ],
    };
  }

  if (level === 2) {
    switch (conditionType) {
      case 'l2_ext_in_scope': {
        const ext = getRandomItem(EXTENSIONS, rng);
        const scopeKind = getRandomItem<ScopeKind>(['root', 'single_author', 'two_authors_same_genre'], rng);
        return {
          conditionType,
          isSum: false,
          clauses: [
            {
              scope: pickScopeByKind(scopeKind, subdirsList, rng),
              filter: { extMode: 'single', exts: [ext], sizeMode: 'none' },
            },
          ],
        };
      }
      case 'l2_two_exts_in_scope': {
        const [e1, e2] = pickTwoCompatibleExts(rng);
        const scopeKind = getRandomItem<ScopeKind>(['root', 'genre', 'two_authors_same_genre', 'single_author'], rng);
        return {
          conditionType,
          isSum: false,
          clauses: [
            {
              scope: pickScopeByKind(scopeKind, subdirsList, rng),
              filter: { extMode: 'two', exts: [e1, e2], sizeMode: 'none' },
            },
          ],
        };
      }
      case 'l2_two_genres_of_three': {
        const useTwo = rng.next() < 0.4;
        const exts = useTwo ? pickTwoCompatibleExts(rng) : [getRandomItem(EXTENSIONS, rng)];
        return {
          conditionType,
          isSum: false,
          clauses: [
            {
              scope: pickScopeByKind('two_genres_of_three', subdirsList, rng),
              filter: { extMode: useTwo ? 'two' : 'single', exts, sizeMode: 'none' },
            },
          ],
        };
      }
      case 'l2_all_except_author': {
        const useTwo = rng.next() < 0.35;
        const exts = useTwo ? pickTwoCompatibleExts(rng) : [getRandomItem(EXTENSIONS, rng)];
        return {
          conditionType,
          isSum: false,
          clauses: [
            {
              scope: pickScopeByKind('all_except_author', subdirsList, rng),
              filter: { extMode: useTwo ? 'two' : 'single', exts, sizeMode: 'none' },
            },
          ],
        };
      }
      case 'l2_ext_one_other_many': {
        const ext1 = getRandomItem(EXTENSIONS, rng);
        const ext2 = pickCompatibleSecondExt(ext1, rng);
        const shuffledSubs = rng.shuffle(subdirsList);
        const sub1 = shuffledSubs[0];
        const remaining = shuffledSubs.slice(1);
        const others = remaining.slice(0, Math.min(2, remaining.length));
        return {
          conditionType,
          isSum: true,
          clauses: [
            {
              scope: { kind: 'single_author', genre: sub1.genre, author: sub1.author },
              filter: { extMode: 'single', exts: [ext1], sizeMode: 'none' },
            },
            {
              scope: {
                kind: 'multi_authors',
                authorEntries: others.map(o => ({ genre: o.genre, author: o.author })),
              },
              filter: { extMode: 'single', exts: [ext2], sizeMode: 'none' },
            },
          ],
        };
      }
      case 'l2_sum_two_conditions': {
        const sameExt = rng.next() < 0.4;
        const ext1 = getRandomItem(EXTENSIONS, rng);
        const ext2 = sameExt ? ext1 : pickCompatibleSecondExt(ext1, rng);

        const genres = Array.from(new Set(subdirsList.map(s => s.genre)));
        const smallGenres = genres.filter(g => subdirsList.filter(s => s.genre === g).length <= 2);
        if (sameExt || rng.next() < 0.65) {
          // Disjoint scopes keeping <= 40% target area
          if (rng.next() < 0.5 && smallGenres.length >= 2 && genres.length >= 3) {
            const [g1, g2] = getRandomItems(smallGenres, 2, rng);
            const g1Subs = subdirsList.filter(s => s.genre === g1);
            const g2Subs = subdirsList.filter(s => s.genre === g2);
            const s1: ScopeSpec =
              rng.next() < 0.5
                ? { kind: 'genre', genre: g1 }
                : { kind: 'single_author', genre: g1, author: getRandomItem(g1Subs, rng).author };
            const s2: ScopeSpec =
              rng.next() < 0.5
                ? { kind: 'genre', genre: g2 }
                : { kind: 'single_author', genre: g2, author: getRandomItem(g2Subs, rng).author };
            return {
              conditionType,
              isSum: true,
              clauses: [
                { scope: s1, filter: { extMode: 'single', exts: [ext1], sizeMode: 'none' } },
                { scope: s2, filter: { extMode: 'single', exts: [ext2], sizeMode: 'none' } },
              ],
            };
          }
          const shuffledSubs = rng.shuffle(subdirsList);
          const a1 = shuffledSubs[0];
          const a2 = shuffledSubs[1];
          return {
            conditionType,
            isSum: true,
            clauses: [
              {
                scope: { kind: 'single_author', genre: a1.genre, author: a1.author },
                filter: { extMode: 'single', exts: [ext1], sizeMode: 'none' },
              },
              {
                scope: { kind: 'single_author', genre: a2.genre, author: a2.author },
                filter: { extMode: 'single', exts: [ext2], sizeMode: 'none' },
              },
            ],
          };
        } else {
          // Overlapping scopes with different extensions (pick small genre so target <= 40%)
          const g1 = getRandomItem(smallGenres.length > 0 ? smallGenres : genres, rng);
          const sub1 = getRandomItem(subdirsList.filter(s => s.genre === g1), rng);
          return {
            conditionType,
            isSum: true,
            clauses: [
              {
                scope: { kind: 'single_author', genre: sub1.genre, author: sub1.author },
                filter: { extMode: 'single', exts: [ext1], sizeMode: 'none' },
              },
              {
                scope: { kind: 'genre', genre: g1 },
                filter: { extMode: 'single', exts: [ext2], sizeMode: 'none' },
              },
            ],
          };
        }
      }
      case 'l2_size_only':
      default: {
        const scopeKind = getRandomItem<ScopeKind>(
          ['root', 'genre', 'two_genres_of_three', 'all_except_author', 'two_authors_same_genre'],
          rng
        );
        return {
          conditionType: 'l2_size_only',
          isSum: false,
          clauses: [
            {
              scope: pickScopeByKind(scopeKind, subdirsList, rng),
              filter: {
                extMode: 'any',
                exts: [],
                sizeMode: 'compare',
                size: pickSizeSpecForLevel(2, rng),
              },
            },
          ],
        };
      }
    }
  }

  // Level 3
  switch (conditionType) {
    case 'l3_ext_and_size': {
      const ext = getRandomItem(EXTENSIONS, rng);
      const scopeKind = getRandomItem<ScopeKind>(
        ['root', 'genre', 'single_author', 'two_authors_same_genre', 'two_genres_of_three', 'all_except_author'],
        rng
      );
      return {
        conditionType,
        isSum: false,
        clauses: [
          {
            scope: pickScopeByKind(scopeKind, subdirsList, rng),
            filter: {
              extMode: 'single',
              exts: [ext],
              sizeMode: 'compare',
              size: pickSizeSpecForLevel(3, rng),
            },
          },
        ],
      };
    }
    case 'l3_ext_and_range': {
      const ext = getRandomItem(EXTENSIONS, rng);
      const scopeKind = getRandomItem<ScopeKind>(
        ['root', 'genre', 'two_authors_same_genre', 'two_genres_of_three', 'all_except_author'],
        rng
      );
      return {
        conditionType,
        isSum: false,
        clauses: [
          {
            scope: pickScopeByKind(scopeKind, subdirsList, rng),
            filter: {
              extMode: 'single',
              exts: [ext],
              sizeMode: 'range',
              range: pickSizeRangeSpecL3(rng),
            },
          },
        ],
      };
    }
    case 'l3_two_exts_and_size': {
      const [e1, e2] = pickTwoCompatibleExts(rng);
      const scopeKind = getRandomItem<ScopeKind>(
        ['root', 'genre', 'two_authors_same_genre', 'two_genres_of_three', 'all_except_author'],
        rng
      );
      return {
        conditionType,
        isSum: false,
        clauses: [
          {
            scope: pickScopeByKind(scopeKind, subdirsList, rng),
            filter: {
              extMode: 'two',
              exts: [e1, e2],
              sizeMode: 'compare',
              size: pickSizeSpecForLevel(3, rng),
            },
          },
        ],
      };
    }
    case 'l3_not_ext': {
      const ext = getRandomItem(EXTENSIONS, rng);
      const scopeKind = getRandomItem<ScopeKind>(
        ['single_author', 'two_authors_same_genre', 'genre', 'two_genres_of_three'],
        rng
      );
      return {
        conditionType,
        isSum: false,
        clauses: [
          {
            scope: pickScopeByKind(scopeKind, subdirsList, rng),
            filter: { extMode: 'not_single', exts: [ext], sizeMode: 'none' },
          },
        ],
      };
    }
    case 'l3_not_ext_and_size': {
      const ext = getRandomItem(EXTENSIONS, rng);
      const scopeKind = getRandomItem<ScopeKind>(
        ['root', 'genre', 'two_authors_same_genre', 'two_genres_of_three', 'all_except_author'],
        rng
      );
      return {
        conditionType,
        isSum: false,
        clauses: [
          {
            scope: pickScopeByKind(scopeKind, subdirsList, rng),
            filter: {
              extMode: 'not_single',
              exts: [ext],
              sizeMode: 'compare',
              size: pickSizeSpecForLevel(3, rng),
            },
          },
        ],
      };
    }
    case 'l3_sum_two_conditions': {
      const sameExt = rng.next() < 0.35;
      const ext1 = getRandomItem(EXTENSIONS, rng);
      const ext2 = sameExt ? ext1 : pickCompatibleSecondExt(ext1, rng);
      const genres = Array.from(new Set(subdirsList.map(s => s.genre)));
      const smallGenres = genres.filter(g => subdirsList.filter(s => s.genre === g).length <= 2);
      const useRangeForFirst = rng.next() < 0.3;

      const filter1: FilterSpec = useRangeForFirst
        ? { extMode: 'single', exts: [ext1], sizeMode: 'range', range: pickSizeRangeSpecL3(rng) }
        : { extMode: 'single', exts: [ext1], sizeMode: 'compare', size: pickSizeSpecForLevel(3, rng) };

      const filter2: FilterSpec = {
        extMode: 'single',
        exts: [ext2],
        sizeMode: 'compare',
        size: pickSizeSpecForLevel(3, rng),
      };

      if (sameExt || rng.next() < 0.6) {
        if (genres.length >= 3 && smallGenres.length >= 2 && rng.next() < 0.5) {
          const [g1, g2] = getRandomItems(smallGenres, 2, rng);
          return {
            conditionType,
            isSum: true,
            clauses: [
              { scope: { kind: 'genre', genre: g1 }, filter: filter1 },
              { scope: { kind: 'genre', genre: g2 }, filter: filter2 },
            ],
          };
        }
        const [s1, s2] = getRandomItems(subdirsList, 2, rng);
        return {
          conditionType,
          isSum: true,
          clauses: [
            { scope: { kind: 'single_author', genre: s1.genre, author: s1.author }, filter: filter1 },
            { scope: { kind: 'single_author', genre: s2.genre, author: s2.author }, filter: filter2 },
          ],
        };
      } else {
        const g1 = getRandomItem(smallGenres.length > 0 ? smallGenres : genres, rng);
        const s1 = getRandomItem(subdirsList.filter(s => s.genre === g1), rng);
        return {
          conditionType,
          isSum: true,
          clauses: [
            { scope: { kind: 'single_author', genre: s1.genre, author: s1.author }, filter: filter1 },
            { scope: { kind: 'genre', genre: g1 }, filter: filter2 },
          ],
        };
      }
    }
    case 'l3_mask_and_ext':
    default: {
      const ext = getRandomItem(EXTENSIONS, rng);
      const maskKind: MaskKind = rng.next() < 0.5 ? 'starts_with' : 'contains';
      const pattern =
        rng.next() < 0.5
          ? getRandomItem(MASK_SINGLE_LETTERS, rng)
          : getRandomItem(MASK_LETTER_PAIRS, rng);
      const scopeKind = getRandomItem<ScopeKind>(
        ['root', 'genre', 'two_authors_same_genre', 'two_genres_of_three', 'all_except_author', 'single_author'],
        rng
      );
      return {
        conditionType: 'l3_mask_and_ext',
        isSum: false,
        clauses: [
          {
            scope: pickScopeByKind(scopeKind, subdirsList, rng),
            filter: {
              extMode: 'single',
              exts: [ext],
              sizeMode: 'none',
              mask: { kind: maskKind, pattern },
            },
          },
        ],
      };
    }
  }
}

// ---------- File Population ----------

function varyCase(str: string, rng: RNG): string {
  const roll = rng.next();
  if (roll < 0.65) return str.toLowerCase();
  if (roll < 0.85) return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
  return str.toUpperCase();
}

function buildMaskMatchingName(mask: MaskSpec, rng: RNG): string {
  const candidates = NAME_TEMPLATES.filter(t => matchesMask(t, mask));
  if (candidates.length > 0 && rng.next() < 0.7) {
    const base = getRandomItem(candidates, rng);
    if (rng.next() < 0.25) {
      return base.charAt(0).toUpperCase() + base.slice(1);
    }
    return base;
  }
  const base = getRandomItem(NAME_TEMPLATES, rng);
  const pat = varyCase(mask.pattern, rng);
  if (mask.kind === 'starts_with') {
    return `${pat}_${base}`;
  }
  return `${base}_${pat}`;
}

function buildMaskNonMatchingName(mask: MaskSpec, rng: RNG): string {
  const candidates = NAME_TEMPLATES.filter(t => !matchesMask(t, mask));
  if (candidates.length > 0) {
    const base = getRandomItem(candidates, rng);
    if (rng.next() < 0.2) {
      return base.charAt(0).toUpperCase() + base.slice(1);
    }
    return base;
  }
  return getRandomItem(NAME_TEMPLATES, rng);
}

function buildNearMaskNonMatchingName(mask: MaskSpec, rng: RNG): string {
  const pat = mask.pattern.toLowerCase();
  const nonMatchingTemplates = NAME_TEMPLATES.filter(t => !matchesMask(t, mask));
  const pool = nonMatchingTemplates.length > 0 ? nonMatchingTemplates : NAME_TEMPLATES;
  if (mask.kind === 'starts_with') {
    // Похожее имя из общего пула с тем же буквосочетанием на другой позиции (не в начале)
    const base = getRandomItem(pool, rng);
    const candidate = `${base}_${varyCase(pat, rng)}`;
    if (!matchesMask(candidate, mask)) return candidate;
  }
  if (mask.kind === 'contains' && pat.length === 2) {
    // Переставленные или разделённые буквы вместе с шаблоном из общего пула
    const base = getRandomItem(pool, rng);
    const rev = `${pat[1]}${pat[0]}`;
    const split = `${pat[0]}_${pat[1]}`;
    const candidate = rng.next() < 0.5 ? `${rev}_${base}` : `${base}_${split}`;
    if (!matchesMask(candidate, mask)) return candidate;
  }
  // Другая буква из допустимого алфавита масок в похожей позиции
  const otherAllowed = ALLOWED_MASK_LETTERS.filter(ch => !pat.includes(ch));
  const altChar = otherAllowed.length > 0 ? getRandomItem([...otherAllowed], rng) : 'd';
  const safeBase = buildMaskNonMatchingName(mask, rng);
  const candidate = mask.kind === 'starts_with' ? `${altChar}_${safeBase}` : `${safeBase}_${altChar}`;
  if (!matchesMask(candidate, mask)) return candidate;
  return safeBase;
}

function pickSizeAbove(threshold: number, rng: RNG): number {
  const maxExtra = threshold >= 200 * 1024 ? 1800 : Math.min(18 * 1024, Math.max(1200, Math.floor(threshold * 0.15)));
  return threshold + getRandomInt(100, maxExtra, rng);
}

function pickSizeBelow(threshold: number, rng: RNG, minFloor = 300): number {
  const safeMin = Math.min(minFloor, Math.max(100, threshold - 200));
  const maxLow = Math.max(safeMin, threshold - 100);
  if (threshold >= 100 * 1024 && rng.next() < 0.7) {
    const wideLow = Math.max(safeMin, Math.floor(threshold * 0.1));
    return getRandomInt(wideLow, maxLow, rng);
  }
  const lowBound = Math.max(safeMin, threshold - Math.min(20 * 1024, Math.floor(threshold * 0.6)));
  return getRandomInt(lowBound, maxLow, rng);
}

function pickNearNonMatchingSizes(size: SizeThresholdSpec, rng: RNG): [number, number] {
  const t = size.bytes;
  switch (size.comparison) {
    case 'more':
      return [t, Math.max(100, t - getRandomInt(100, 900, rng))];
    case 'at_least':
      return [
        Math.max(100, t - getRandomInt(50, 450, rng)),
        Math.max(100, t - getRandomInt(500, 950, rng)),
      ];
    case 'less':
      return [t, t + getRandomInt(100, 900, rng)];
    case 'at_most':
      return [
        t + getRandomInt(50, 450, rng),
        t + getRandomInt(500, 950, rng),
      ];
  }
}

function pickMatchingSize(filter: FilterSpec, level: Difficulty, rng: RNG): number {
  if (level === 1) {
    return getRandomInt(TASK12_L1_MIN_BYTES, TASK12_L1_MAX_BYTES, rng);
  }
  if (filter.sizeMode === 'compare' && filter.size) {
    const t = filter.size.bytes;
    switch (filter.size.comparison) {
      case 'more':
      case 'at_least':
        return pickSizeAbove(t, rng);
      case 'less':
      case 'at_most':
        return pickSizeBelow(t, rng, 1024);
    }
  }
  if (filter.sizeMode === 'range' && filter.range) {
    const lo = filter.range.minBytes + 50;
    const hi = filter.range.maxBytes - 50;
    return lo <= hi ? getRandomInt(lo, hi, rng) : Math.floor((filter.range.minBytes + filter.range.maxBytes) / 2);
  }
  return getRandomInt(1024, 12 * 1024, rng);
}

function pickMatchingExt(
  filter: FilterSpec,
  rng: RNG,
  indexHint = 0,
  forbiddenArchiveExts?: Set<string>
): string {
  if (filter.extMode === 'single') {
    return filter.exts[0];
  }
  if (filter.extMode === 'two') {
    return filter.exts[indexHint % 2];
  }
  if (filter.extMode === 'not_single') {
    const excluded = filter.exts[0].toLowerCase();
    const allowed = EXTENSIONS.filter(
      e => e.toLowerCase() !== excluded && !forbiddenArchiveExts?.has(e.toLowerCase())
    );
    return allowed[indexHint % allowed.length];
  }
  const allowedAny = forbiddenArchiveExts
    ? EXTENSIONS.filter(e => !forbiddenArchiveExts.has(e.toLowerCase()))
    : EXTENSIONS;
  return allowedAny[indexHint % allowedAny.length];
}

function pickWrongExt(
  filter: FilterSpec,
  rng: RNG,
  forbiddenArchiveExts?: Set<string>
): string {
  if (filter.extMode === 'single' || filter.extMode === 'two') {
    return pickNoiseExt(filter.exts, rng, forbiddenArchiveExts);
  }
  if (filter.extMode === 'not_single') {
    return filter.exts[0];
  }
  const allowed = forbiddenArchiveExts
    ? EXTENSIONS.filter(e => !forbiddenArchiveExts.has(e.toLowerCase()))
    : EXTENSIONS;
  return getRandomItem(allowed, rng);
}

function pickSafeNonMatchingExtForClauses(
  clauses: ConditionClause[],
  rng: RNG,
  forbiddenArchiveExts?: Set<string>,
  avoidNearExts = false
): string | null {
  const forbidden = new Set<string>();
  if (forbiddenArchiveExts) {
    for (const fe of forbiddenArchiveExts) forbidden.add(fe.toLowerCase());
  }
  for (const cl of clauses) {
    if (cl.filter.extMode === 'any') return null;
    if (cl.filter.extMode === 'not_single') {
      const excluded = cl.filter.exts[0].toLowerCase();
      for (const e of EXTENSIONS) {
        if (e.toLowerCase() !== excluded) forbidden.add(e.toLowerCase());
      }
    } else {
      for (const e of cl.filter.exts) forbidden.add(e.toLowerCase());
    }
  }
  if (avoidNearExts) {
    const nearBlocked = new Set<string>(forbidden);
    for (const cl of clauses) {
      for (const ext of cl.filter.exts) {
        const twin = getTwinExt(ext);
        if (twin) nearBlocked.add(twin.toLowerCase());
        for (const p of getGroupPeerExts(ext)) nearBlocked.add(p.toLowerCase());
      }
    }
    const plainSafe = EXTENSIONS.filter(e => !nearBlocked.has(e.toLowerCase()));
    if (plainSafe.length > 0) {
      return getRandomItem(plainSafe, rng);
    }
  }
  const preferredTwins = clauses
    .flatMap(cl => (cl.filter.extMode === 'single' || cl.filter.extMode === 'two' ? cl.filter.exts : []))
    .map(getTwinExt)
    .filter((t): t is string => Boolean(t) && !forbidden.has(t!.toLowerCase()));
  if (preferredTwins.length > 0 && rng.next() < 0.65) {
    return getRandomItem(preferredTwins, rng);
  }
  const safe = EXTENSIONS.filter(e => !forbidden.has(e.toLowerCase()));
  return safe.length > 0 ? getRandomItem(safe, rng) : null;
}

function pickPlainTemplateName(
  excludedRoots: Set<string>,
  targetExts: string[],
  rng: RNG
): string {
  const lowerExts = targetExts.map(e => e.toLowerCase());
  const candidates = NAME_TEMPLATES.filter(
    t => !excludedRoots.has(t.toLowerCase()) && !lowerExts.some(ext => t.toLowerCase().includes(ext))
  );
  if (candidates.length > 0) return getRandomItem(candidates, rng);
  const fallback = NAME_TEMPLATES.filter(t => !excludedRoots.has(t.toLowerCase()));
  return getRandomItem(fallback.length > 0 ? fallback : NAME_TEMPLATES, rng);
}

function makeNonMatchingFileParams(
  sub: SubdirEntry,
  clausesCoveringSub: ConditionClause[],
  level: Difficulty,
  rng: RNG,
  forbiddenArchiveExts?: Set<string>,
  l1PlainOptions?: { matchingRoots: Set<string>; targetExts: string[] }
): { name: string; ext: string; sizeBytes: number; mustMatchMask?: boolean } {
  const safeExt = pickSafeNonMatchingExtForClauses(
    clausesCoveringSub,
    rng,
    forbiddenArchiveExts,
    Boolean(l1PlainOptions)
  );
  if (safeExt) {
    const sizeBytes =
      level === 1 ? getRandomInt(TASK12_L1_MIN_BYTES, TASK12_L1_MAX_BYTES, rng) : getRandomInt(800, 8 * 1024, rng);
    const name = l1PlainOptions
      ? pickPlainTemplateName(l1PlainOptions.matchingRoots, l1PlainOptions.targetExts, rng)
      : getRandomItem(NAME_TEMPLATES, rng);
    return { name, ext: safeExt, sizeBytes, mustMatchMask: false };
  }

  // Fallback when extensions alone can match (e.g. extMode 'any' or 'not_single' + another clause)
  const primary = clausesCoveringSub[0];
  const ext = primary.filter.extMode === 'not_single'
    ? primary.filter.exts[0]
    : pickWrongExt(primary.filter, rng, forbiddenArchiveExts);
  let sizeBytes =
    level === 1 ? getRandomInt(TASK12_L1_MIN_BYTES, TASK12_L1_MAX_BYTES, rng) : getRandomInt(800, 8 * 1024, rng);

  // Pick a size that fails ALL size clauses covering sub
  for (let tries = 0; tries < 8; tries++) {
    const candidateSize =
      tries === 0 && primary.filter.sizeMode === 'compare' && primary.filter.size
        ? primary.filter.size.comparison === 'more' || primary.filter.size.comparison === 'at_least'
          ? getRandomInt(800, Math.max(900, Math.min(8 * 1024, primary.filter.size.bytes - 100)), rng)
          : pickSizeAbove(primary.filter.size.bytes, rng)
        : tries === 0 && primary.filter.sizeMode === 'range' && primary.filter.range
        ? getRandomInt(200, Math.max(300, primary.filter.range.minBytes - 100), rng)
        : getRandomInt(800, 8 * 1024, rng);

    const probe: FileNode = {
      name: 'probe',
      ext,
      fullName: `probe.${ext}`,
      sizeBytes: candidateSize,
      genre: sub.genre,
      author: sub.author,
      relPath: `${sub.path}/probe.${ext}`,
    };
    if (!clausesCoveringSub.some(cl => matchesClause(probe, cl))) {
      sizeBytes = candidateSize;
      break;
    }
  }

  const name = primary.filter.mask
    ? buildNearMaskNonMatchingName(primary.filter.mask, rng)
    : getRandomItem(NAME_TEMPLATES, rng);
  return { name, ext, sizeBytes, mustMatchMask: false };
}

function populateFilesForSpec(
  subdirsList: SubdirEntry[],
  spec: Task12ConditionSpec,
  level: Difficulty,
  rng: RNG
): FileNode[] {
  const files: FileNode[] = [];
  const usedNamesBySubdir = new Map<string, Set<string>>();

  for (const s of subdirsList) {
    usedNamesBySubdir.set(s.path, new Set<string>());
  }

  let globalCounter = 1;
  const activeMask = spec.clauses.find(c => c.filter.mask)?.filter.mask;
  const forbiddenArchiveExts = getForbiddenArchiveExts(spec);

  const addFile = (
    sub: SubdirEntry,
    rawBase: string,
    ext: string,
    sizeBytes: number,
    mustMatchMask?: boolean
  ): FileNode => {
    const used = usedNamesBySubdir.get(sub.path)!;
    let base = rawBase;
    if (mustMatchMask === false && activeMask && matchesMask(base, activeMask)) {
      base = buildMaskNonMatchingName(activeMask, rng);
    }

    let attemptName = `${base}_${String(globalCounter).padStart(2, '0')}`;
    globalCounter++;
    let fullName = `${attemptName}.${ext}`;
    while (used.has(fullName.toLowerCase())) {
      attemptName = `${base}_${String(globalCounter).padStart(2, '0')}`;
      globalCounter++;
      fullName = `${attemptName}.${ext}`;
    }
    used.add(fullName.toLowerCase());

    const node: FileNode = {
      name: attemptName,
      ext,
      fullName,
      sizeBytes: Math.max(100, Math.round(sizeBytes)),
      genre: sub.genre,
      author: sub.author,
      relPath: `${sub.path}/${fullName}`,
    };
    files.push(node);
    return node;
  };

  const clausesInSub = (sub: SubdirEntry): ConditionClause[] =>
    spec.clauses.filter(cl =>
      matchesScope(
        {
          name: 'probe',
          ext: 'txt',
          fullName: 'probe.txt',
          sizeBytes: 1024,
          genre: sub.genre,
          author: sub.author,
          relPath: `${sub.path}/probe.txt`,
        },
        cl.scope
      )
    );

  const countInSub = (sub: SubdirEntry): number =>
    files.filter(f => f.genre === sub.genre && f.author === sub.author).length;

  const unionTargetSet = new Set<string>();
  for (const cl of spec.clauses) {
    for (const s of resolveScopeSubdirs(cl.scope, subdirsList)) {
      unionTargetSet.add(s.path);
    }
  }
  const unionTargetSubs = subdirsList.filter(s => unionTargetSet.has(s.path));
  const unionOutsideSubs = subdirsList.filter(s => !unionTargetSet.has(s.path));
  const isRootWide = spec.clauses.some(
    cl => cl.scope.kind === 'root' || cl.scope.kind === 'all_except_author'
  );
  const minSubRequired = level === 1 ? 4 : 5;
  const clauseCount = spec.clauses.length;

  // На Л1 ограничиваем пул шаблонов для подходящих файлов, чтобы всегда оставались свободные корни для обычных файлов-отвлечений
  const l1MatchingTemplatePool = rng.shuffle(NAME_TEMPLATES).slice(0, 12);
  const l1MatchingRootsInScope = new Set<string>();
  const l1TargetExts = Array.from(new Set(spec.clauses.flatMap(c => c.filter.exts)));

  // Распределяем целевое число файлов по подпапкам случайно (не константой) в допустимых границах
  const distributeRandomCounts = (
    total: number,
    bucketCount: number,
    minPerBucket: number,
    maxPerBucket: number
  ): number[] => {
    if (bucketCount <= 0) return [];
    const clampedTotal = Math.max(
      bucketCount * minPerBucket,
      Math.min(bucketCount * maxPerBucket, total)
    );
    const counts: number[] = [];
    let remaining = clampedTotal;
    for (let i = 0; i < bucketCount - 1; i++) {
      const remBuckets = bucketCount - 1 - i;
      const lo = Math.max(minPerBucket, remaining - remBuckets * maxPerBucket);
      const hi = Math.min(maxPerBucket, remaining - remBuckets * minPerBucket);
      const picked = getRandomInt(lo, hi, rng);
      counts.push(picked);
      remaining -= picked;
    }
    counts.push(remaining);
    return rng.shuffle(counts);
  };

  // Предварительный выбор целевого ответа до построения архива:
  // Л1: 2..18 (1..7 на подпапку), Л2: 20..45 (с учётом бюджета 25 МБ при крупных порогах), Л3: 8..40
  const clauseTargetTotals: number[] = [];
  if (level === 1) {
    const subs0 = resolveScopeSubdirs(spec.clauses[0].scope, subdirsList);
    const tCount = subs0.length;
    if (tCount === 0) {
      clauseTargetTotals.push(0);
    } else {
      const minL1 = Math.max(2, tCount);
      const maxL1 = Math.min(18, 7 * tCount);
      clauseTargetTotals.push(getRandomInt(minL1, maxL1, rng));
    }
  } else if (level === 2) {
    const hasHugeMoreThreshold = spec.clauses.some(
      cl =>
        cl.filter.sizeMode === 'compare' &&
        cl.filter.size &&
        (cl.filter.size.comparison === 'more' || cl.filter.size.comparison === 'at_least') &&
        cl.filter.size.bytes >= 450 * 1024
    );
    const hasHighMoreThreshold = spec.clauses.some(
      cl =>
        cl.filter.sizeMode === 'compare' &&
        cl.filter.size &&
        (cl.filter.size.comparison === 'more' || cl.filter.size.comparison === 'at_least') &&
        cl.filter.size.bytes >= 300 * 1024
    );
    const maxL2 = hasHugeMoreThreshold ? 30 : hasHighMoreThreshold ? 38 : 45;
    const targetAnswerL2 = getRandomInt(20, maxL2, rng);
    if (clauseCount === 1) {
      clauseTargetTotals.push(targetAnswerL2);
    } else {
      const t1 = resolveScopeSubdirs(spec.clauses[0].scope, subdirsList).length;
      const t2 = resolveScopeSubdirs(spec.clauses[1].scope, subdirsList).length;
      const minC1 = Math.max(t1, 4);
      const minC2 = Math.max(t2, 4);
      const c1Total = getRandomInt(minC1, Math.max(minC1, targetAnswerL2 - minC2), rng);
      clauseTargetTotals.push(c1Total, targetAnswerL2 - c1Total);
    }
  } else {
    const targetAnswerL3 = getRandomInt(8, 40, rng);
    if (clauseCount === 1) {
      clauseTargetTotals.push(targetAnswerL3);
    } else {
      const t1 = resolveScopeSubdirs(spec.clauses[0].scope, subdirsList).length;
      const t2 = resolveScopeSubdirs(spec.clauses[1].scope, subdirsList).length;
      const minC1 = Math.max(t1, 2);
      const minC2 = Math.max(t2, 2);
      const c1Total = getRandomInt(minC1, Math.max(minC1, targetAnswerL3 - minC2), rng);
      clauseTargetTotals.push(c1Total, targetAnswerL3 - c1Total);
    }
  }

  // Phase A & B: Matching files and near distractors per clause
  for (let cIdx = 0; cIdx < clauseCount; cIdx++) {
    const clause = spec.clauses[cIdx];
    const targetSubs = resolveScopeSubdirs(clause.scope, subdirsList);
    const clOutsideSubs = subdirsList.filter(s => !targetSubs.some(t => t.path === s.path));
    const filter = clause.filter;

    const desiredTotal = Math.max(targetSubs.length, clauseTargetTotals[cIdx] ?? targetSubs.length);
    const perSubCounts =
      targetSubs.length === 0
        ? []
        : level === 1
        ? distributeRandomCounts(desiredTotal, targetSubs.length, 1, 7)
        : distributeRandomCounts(desiredTotal, targetSubs.length, 1, desiredTotal);

    const needsBoundaryMatch =
      filter.sizeMode === 'compare' &&
      filter.size &&
      (filter.size.comparison === 'at_least' || filter.size.comparison === 'at_most');

    targetSubs.forEach((sub, sIdx) => {
      const countHere = perSubCounts[sIdx] ?? 1;
      for (let k = 0; k < countHere; k++) {
        const isBoundaryFile = Boolean(needsBoundaryMatch && sIdx === 0 && k === 0 && filter.size);
        const ext = pickMatchingExt(filter, rng, sIdx + k, forbiddenArchiveExts);
        const name =
          isBoundaryFile || !filter.mask
            ? level === 1
              ? getRandomItem(l1MatchingTemplatePool, rng)
              : getRandomItem(NAME_TEMPLATES, rng)
            : buildMaskMatchingName(filter.mask, rng);
        const sizeBytes = isBoundaryFile ? filter.size!.bytes : pickMatchingSize(filter, level, rng);
        const added = addFile(sub, name, ext, sizeBytes, filter.mask && !isBoundaryFile ? true : undefined);
        if (level === 1) {
          l1MatchingRootsInScope.add(extractNameRoot(added.name));
        }
      }
    });

    if (level === 1 && targetSubs.length > 0) {
      // На Л1 «почти подходящие» в области: >= 2 и <= 50% от неподходящих внутри области.
      // Обязательно включаем: (1) парное/групповое расширение (jpg/jpeg, html/htm, txt/rtf и т.д. или имя_ext),
      // (2) тот же корень имени, что и у подходящего файла, с другим расширением.
      const totalL1NearTarget = targetSubs.length <= 2 ? 2 : Math.min(4, targetSubs.length);
      for (let idx = 0; idx < totalL1NearTarget; idx++) {
        const sub = targetSubs[idx % targetSubs.length];
        const covering = clausesInSub(sub);
        const targetExt = filter.exts[0];
        const twin = getTwinExt(targetExt);
        const peers = getGroupPeerExts(targetExt);
        const allowedTwinPeers = [
          ...(twin ? [twin] : []),
          ...peers.filter(p => p.toLowerCase() !== twin?.toLowerCase()),
        ].filter(e => !forbiddenArchiveExts.has(e.toLowerCase()));

        if (idx % 2 === 0) {
          // Вид 1: парное/групповое расширение (приоритетно jpg/jpeg, html/htm, txt/rtf) или имя содержит ext
          const wExt =
            allowedTwinPeers.length > 0
              ? allowedTwinPeers[0]
              : pickSafeNonMatchingExtForClauses(covering, rng, forbiddenArchiveExts, true) ||
                pickWrongExt(filter, rng, forbiddenArchiveExts);
          const wName =
            allowedTwinPeers.length === 0
              ? `${pickPlainTemplateName(l1MatchingRootsInScope, l1TargetExts, rng)}_${targetExt}`
              : pickPlainTemplateName(l1MatchingRootsInScope, l1TargetExts, rng);
          const wSize = pickMatchingSize(filter, level, rng);
          addFile(sub, wName, wExt, wSize, false);
        } else {
          // Вид 2: тот же корень имени, что у подходящего файла в этой папке/области, с другим (непарным) расширением
          const folderMatching = files.filter(
            f => f.genre === sub.genre && f.author === sub.author && matchesClause(f, clause)
          );
          const sampleMatch = folderMatching[0] || files.find(f => matchesClause(f, clause));
          const sameRoot = sampleMatch ? extractNameRoot(sampleMatch.name) : getRandomItem(l1MatchingTemplatePool, rng);
          const wExt =
            pickSafeNonMatchingExtForClauses(covering, rng, forbiddenArchiveExts, true) ||
            pickWrongExt(filter, rng, forbiddenArchiveExts);
          const wSize = pickMatchingSize(filter, level, rng);
          addFile(sub, sameRoot, wExt, wSize, false);
        }
      }
    } else {
      // L2 и L3 — прежняя логика ловушек (без служебных префиксов и с учётом forbiddenArchiveExts)
      targetSubs.forEach((sub, sIdx) => {
        const covering = clausesInSub(sub);
        const isValidFake = (ext: string, name: string, sizeBytes: number): boolean => {
          if (forbiddenArchiveExts.has(ext.toLowerCase())) return false;
          const probe: FileNode = {
            name,
            ext,
            fullName: `${name}.${ext}`,
            sizeBytes,
            genre: sub.genre,
            author: sub.author,
            relPath: `${sub.path}/${name}.${ext}`,
          };
          return !covering.some(cl => matchesClause(probe, cl));
        };

        // 1) «Почти» по расширению (htm/html при допустимости, jpg/jpeg, rtf/txt, группа png/jpg, или имя содержит ext, или исключённое для not_single)
        if (filter.extMode !== 'any') {
          const twinCandidates = (
            filter.extMode === 'not_single'
              ? [filter.exts[0]]
              : [
                  ...filter.exts.map(getTwinExt).filter((t): t is string => Boolean(t)),
                  ...filter.exts.flatMap(getGroupPeerExts),
                ]
          ).filter(e => !forbiddenArchiveExts.has(e.toLowerCase()));

          const extFakeCount = 2;
          for (let k = 0; k < extFakeCount; k++) {
            let wExt =
              twinCandidates.length > 0
                ? twinCandidates[k % twinCandidates.length]
                : pickWrongExt(filter, rng, forbiddenArchiveExts);
            const wName = filter.mask
              ? buildMaskMatchingName(filter.mask, rng)
              : twinCandidates.length === 0 && filter.extMode !== 'not_single'
              ? `${getRandomItem(NAME_TEMPLATES, rng)}_${filter.exts[k % filter.exts.length]}`
              : getRandomItem(NAME_TEMPLATES, rng);
            const wSize = pickMatchingSize(filter, level, rng);
            if (!isValidFake(wExt, wName, wSize)) {
              const safeAlt = pickSafeNonMatchingExtForClauses(covering, rng, forbiddenArchiveExts);
              if (safeAlt) wExt = safeAlt;
            }
            if (isValidFake(wExt, wName, wSize)) {
              addFile(sub, wName, wExt, wSize, filter.mask ? true : undefined);
            }
          }
        }

        // 2) «Почти» по размеру: граница и значения в пределах 1 КБ от порога
        // При крупном пороге на L2 (bytes >= 250 КБ) и >= 4 папках в области ставим крупные ловушки в 3 папки, чтобы не раздувать архив за 25 МБ
        const placeLargeSizeTrapsHere =
          !(level === 2 && filter.size && filter.size.bytes >= 250 * 1024 && targetSubs.length >= 4 && sIdx >= 3);
        if (filter.sizeMode === 'compare' && filter.size && placeLargeSizeTrapsHere) {
          const [near1, near2] = pickNearNonMatchingSizes(filter.size, rng);
          const ext1 = pickMatchingExt(filter, rng, sIdx, forbiddenArchiveExts);
          const ext2 = pickMatchingExt(filter, rng, sIdx + 1, forbiddenArchiveExts);
          const name1 = getRandomItem(NAME_TEMPLATES, rng);
          const name2 = getRandomItem(NAME_TEMPLATES, rng);
          if (isValidFake(ext1, name1, near1)) {
            addFile(sub, name1, ext1, near1, false);
          }
          if (isValidFake(ext2, name2, near2)) {
            addFile(sub, name2, ext2, near2, false);
          }

          const oppSize =
            filter.size.comparison === 'more' || filter.size.comparison === 'at_least'
              ? getRandomInt(1024, Math.min(8 * 1024, Math.max(2048, filter.size.bytes - 1024)), rng)
              : pickSizeAbove(filter.size.bytes, rng);
          const oppExt = pickMatchingExt(filter, rng, sIdx + 2, forbiddenArchiveExts);
          const oppName = getRandomItem(NAME_TEMPLATES, rng);
          if (isValidFake(oppExt, oppName, oppSize)) {
            addFile(sub, oppName, oppExt, oppSize, false);
          }
        }

        if (filter.sizeMode === 'range' && filter.range) {
          const { minBytes, maxBytes } = filter.range;
          const bExt1 = pickMatchingExt(filter, rng, sIdx, forbiddenArchiveExts);
          const bExt2 = pickMatchingExt(filter, rng, sIdx + 1, forbiddenArchiveExts);
          addFile(sub, getRandomItem(NAME_TEMPLATES, rng), bExt1, minBytes, false);
          addFile(sub, getRandomItem(NAME_TEMPLATES, rng), bExt2, maxBytes, false);
          addFile(
            sub,
            getRandomItem(NAME_TEMPLATES, rng),
            bExt1,
            Math.max(150, minBytes - getRandomInt(150, 800, rng)),
            false
          );
          addFile(
            sub,
            getRandomItem(NAME_TEMPLATES, rng),
            bExt2,
            maxBytes + getRandomInt(150, 800, rng),
            false
          );
        }

        // 3) «Почти» по маске: похожие буквы или другое положение буквы
        if (filter.mask) {
          const mExt = pickMatchingExt(filter, rng, sIdx, forbiddenArchiveExts);
          for (let k = 0; k < 2; k++) {
            const nearName = buildNearMaskNonMatchingName(filter.mask, rng);
            const mSize = getRandomInt(1024, 12 * 1024, rng);
            addFile(sub, nearName, mExt, mSize, false);
          }
        }
      });
    }

    // Phase C1: Для пересекающихся 2-условных задач — дистракторы за пределами области текущего клауза (внутри других папок)
    for (const sub of clOutsideSubs) {
      const isExcludedAuthor =
        clause.scope.kind === 'all_except_author' &&
        sub.genre === clause.scope.genre &&
        sub.author === clause.scope.author;
      const isOutsideUnion = unionOutsideSubs.some(u => u.path === sub.path);
      if (!isExcludedAuthor && isOutsideUnion) continue;

      const covering = clausesInSub(sub);
      const count = isExcludedAuthor ? 3 : 1;
      for (let k = 0; k < count; k++) {
        const oExt = pickMatchingExt(filter, rng, k, forbiddenArchiveExts);
        const oName = filter.mask
          ? buildMaskMatchingName(filter.mask, rng)
          : getRandomItem(NAME_TEMPLATES, rng);
        const oSize = pickMatchingSize(filter, level, rng);
        const probe: FileNode = {
          name: oName,
          ext: oExt,
          fullName: `${oName}.${oExt}`,
          sizeBytes: oSize,
          genre: sub.genre,
          author: sub.author,
          relPath: `${sub.path}/${oName}.${oExt}`,
        };
        if (isExcludedAuthor || !covering.some(c => matchesClause(probe, c))) {
          addFile(sub, oName, oExt, oSize, filter.mask ? true : undefined);
        }
      }
    }
  }

  // Phase C2: В нецелевых папках (вне unionTargetSubs) — 3..6 подходящих по фильтру на Л1, 4..9 на Л2/Л3
  if (unionOutsideSubs.length > 0) {
    const isAllExcept = spec.clauses.some(cl => cl.scope.kind === 'all_except_author');
    const totalToPlace =
      level === 1
        ? getRandomInt(3, 6, rng)
        : isAllExcept
        ? getRandomInt(1, 6, rng)
        : getRandomInt(4, 9, rng);
    for (let k = 0; k < totalToPlace; k++) {
      const sub = unionOutsideSubs[k % unionOutsideSubs.length];
      const cl = spec.clauses[k % clauseCount];
      const oExt = pickMatchingExt(cl.filter, rng, k, forbiddenArchiveExts);
      const oName = cl.filter.mask
        ? buildMaskMatchingName(cl.filter.mask, rng)
        : getRandomItem(NAME_TEMPLATES, rng);
      const oSize = pickMatchingSize(cl.filter, level, rng);
      addFile(sub, oName, oExt, oSize, cl.filter.mask ? true : undefined);
    }

    // Частичные дистракторы (то же расширение / другой размер или другое имя, без случайного совпадения с фильтром)
    for (const sub of unionOutsideSubs) {
      const cl = spec.clauses[0];
      if (cl.filter.extMode !== 'any' && (cl.filter.sizeMode !== 'none' || cl.filter.mask)) {
        const pExt =
          cl.filter.extMode === 'not_single'
            ? cl.filter.exts[0]
            : pickMatchingExt(cl.filter, rng, 0, forbiddenArchiveExts);
        let pSize =
          level === 1
            ? getRandomInt(TASK12_L1_MIN_BYTES, TASK12_L1_MAX_BYTES, rng)
            : getRandomInt(800, 6 * 1024, rng);
        if (
          cl.filter.sizeMode === 'compare' &&
          cl.filter.size &&
          (cl.filter.size.comparison === 'less' || cl.filter.size.comparison === 'at_most') &&
          cl.filter.size.bytes <= 60 * 1024
        ) {
          pSize = pickSizeAbove(cl.filter.size.bytes, rng);
        } else if (cl.filter.sizeMode === 'range' && cl.filter.range) {
          pSize = getRandomInt(200, Math.max(300, cl.filter.range.minBytes - 100), rng);
        }
        const pName = getRandomItem(NAME_TEMPLATES, rng);
        const probe: FileNode = {
          name: pName,
          ext: pExt,
          fullName: `${pName}.${pExt}`,
          sizeBytes: pSize,
          genre: sub.genre,
          author: sub.author,
          relPath: `${sub.path}/${pName}.${pExt}`,
        };
        if (!spec.clauses.some(c => matchesFilter(probe, c.filter))) {
          addFile(sub, pName, pExt, pSize, false);
        }
      }
    }
  }

  const l1PlainOpts =
    level === 1 ? { matchingRoots: l1MatchingRootsInScope, targetExts: l1TargetExts } : undefined;

  // Phase D: Гарантия для каждой папки области:
  // неподходящих >= подходящих, неподходящих >= 4 (или >= 5 при 1 папке в области), >= 2 «почти подходящих» в области
  for (const sub of unionTargetSubs) {
    const covering = clausesInSub(sub);
    const inFolder = files.filter(f => `${f.genre}/${f.author}` === sub.path);
    const matchedCount = inFolder.filter(f => covering.some(c => matchesClause(f, c))).length;
    const nonMatchedCount = inFolder.length - matchedCount;
    const minNonMatchedHere = unionTargetSubs.length === 1 ? 5 : 4;
    const needed = Math.max(minNonMatchedHere, matchedCount) - nonMatchedCount;

    for (let k = 0; k < needed; k++) {
      const params = makeNonMatchingFileParams(sub, covering, level, rng, forbiddenArchiveExts, l1PlainOpts);
      addFile(sub, params.name, params.ext, params.sizeBytes, params.mustMatchMask);
    }
  }

  // На Л1 дополнительно гарантируем, что «почти подходящие» составляют <= 50% от неподходящих внутри области
  if (level === 1 && unionTargetSubs.length > 0) {
    let targetFilesNow = files.filter(f => unionTargetSet.has(`${f.genre}/${f.author}`));
    let targetNonMatchedNow = targetFilesNow.filter(
      f => !spec.clauses.some(cl => matchesClause(f, cl))
    );
    let nearNow = targetNonMatchedNow.filter(f =>
      spec.clauses.some(cl => isNearDistractorForClause(f, cl, targetFilesNow))
    ).length;
    let padIdx = 0;
    while (nearNow > Math.floor(targetNonMatchedNow.length * 0.5) && padIdx < 20) {
      const sub = [...unionTargetSubs].sort((a, b) => countInSub(a) - countInSub(b))[0];
      const covering = clausesInSub(sub);
      const params = makeNonMatchingFileParams(sub, covering, level, rng, forbiddenArchiveExts, l1PlainOpts);
      addFile(sub, params.name, params.ext, params.sizeBytes, params.mustMatchMask);
      padIdx++;
      targetFilesNow = files.filter(f => unionTargetSet.has(`${f.genre}/${f.author}`));
      targetNonMatchedNow = targetFilesNow.filter(
        f => !spec.clauses.some(cl => matchesClause(f, cl))
      );
      nearNow = targetNonMatchedNow.filter(f =>
        spec.clauses.some(cl => isNearDistractorForClause(f, cl, targetFilesNow))
      ).length;
    }
  }

  // Выравнивание целевых папок между собой (если при пересечении двух условий одна папка намного больше другой)
  if (unionTargetSubs.length > 1) {
    const maxTargetNow = Math.max(...unionTargetSubs.map(countInSub));
    const minAllowedTarget = Math.max(minSubRequired, Math.ceil(maxTargetNow / 2));
    for (const sub of unionTargetSubs) {
      const covering = clausesInSub(sub);
      while (countInSub(sub) < minAllowedTarget) {
        const params = makeNonMatchingFileParams(sub, covering, level, rng, forbiddenArchiveExts, l1PlainOpts);
        addFile(sub, params.name, params.ext, params.sizeBytes, params.mustMatchMask);
      }
    }
  }

  // Phase E: Баланс числа файлов по всем подпапкам (min >= 4/5, max <= 2 * min, доля целевой области <= 40%)
  const allTargetExts = Array.from(new Set(spec.clauses.flatMap(c => c.filter.exts)));
  const addOutsideFiller = (sub: SubdirEntry) => {
    const fExt =
      rng.next() < 0.45 && allTargetExts.length > 0 && spec.clauses.every(c => c.filter.sizeMode !== 'none')
        ? getRandomItem(allTargetExts, rng)
        : pickNoiseExt(allTargetExts, rng, forbiddenArchiveExts);
    const fSize =
      level === 1
        ? getRandomInt(TASK12_L1_MIN_BYTES, TASK12_L1_MAX_BYTES, rng)
        : getRandomInt(800, 6 * 1024, rng);
    const probe: FileNode = {
      name: 'filler',
      ext: fExt,
      fullName: `filler.${fExt}`,
      sizeBytes: fSize,
      genre: sub.genre,
      author: sub.author,
      relPath: `${sub.path}/filler.${fExt}`,
    };
    // Избегаем случайного прохождения по фильтру (включая not_single), чтобы не раздувать число внешних совпадений
    const safeExt = spec.clauses.some(c => matchesFilter(probe, c.filter))
      ? pickSafeNonMatchingExtForClauses(spec.clauses, rng, forbiddenArchiveExts) ||
        pickNoiseExt(allTargetExts, rng, forbiddenArchiveExts)
      : fExt;
    addFile(sub, getRandomItem(NAME_TEMPLATES, rng), safeExt, fSize, false);
  };

  if (unionOutsideSubs.length === 0) {
    // root scope
    const maxTargetNow = Math.max(...unionTargetSubs.map(countInSub));
    const floor = Math.max(minSubRequired, Math.ceil(maxTargetNow / 2));
    for (const sub of unionTargetSubs) {
      const covering = clausesInSub(sub);
      while (countInSub(sub) < floor) {
        const params = makeNonMatchingFileParams(sub, covering, level, rng, forbiddenArchiveExts, l1PlainOpts);
        addFile(sub, params.name, params.ext, params.sizeBytes, params.mustMatchMask);
      }
    }
  } else if (isRootWide) {
    // all_except_author: outside (1 folder) balanced with target folders
    const targetCounts = unionTargetSubs.map(countInSub);
    const minTarget = Math.min(...targetCounts);
    const maxTarget = Math.max(...targetCounts);
    const desiredOut = Math.max(
      minSubRequired,
      Math.ceil(maxTarget / 2),
      Math.min(2 * minTarget, Math.round((minTarget + maxTarget) / 2))
    );
    for (const sub of unionOutsideSubs) {
      while (countInSub(sub) < desiredOut) {
        addOutsideFiller(sub);
      }
    }
    const minAll = Math.min(...subdirsList.map(countInSub));
    const maxAll = Math.max(...subdirsList.map(countInSub));
    if (maxAll > 2 * minAll) {
      const floor = Math.max(minSubRequired, Math.ceil(maxAll / 2));
      for (const sub of unionTargetSubs) {
        const covering = clausesInSub(sub);
        while (countInSub(sub) < floor) {
          const params = makeNonMatchingFileParams(sub, covering, level, rng, forbiddenArchiveExts, l1PlainOpts);
          addFile(sub, params.name, params.ext, params.sizeBytes, params.mustMatchMask);
        }
      }
    }
  } else {
    // Обычные области: доля целевой области <= 40%, maxSub <= 2 * minSub, non-target >= 4 (L1) / 5 (L2/L3)
    const targetTotal = unionTargetSubs.reduce((sum, s) => sum + countInSub(s), 0);
    const targetCounts = unionTargetSubs.map(countInSub);
    const minTarget = Math.min(...targetCounts);
    const maxTarget = Math.max(...targetCounts);

    // Чтобы target / (target + outside) <= 0.40, нужно outside >= ceil(1.5 * target)
    // Берём небольшой запас (1.58 * target -> доля ~38.7%)
    const neededOutsideTotal = Math.ceil(targetTotal * 1.58);
    const minPerOutside = Math.max(minSubRequired, Math.ceil(maxTarget / 2));
    const evenTargetTotal = Math.max(neededOutsideTotal, minPerOutside * unionOutsideSubs.length);

    const basePerOut = Math.floor(evenTargetTotal / unionOutsideSubs.length);
    const remOut = evenTargetTotal % unionOutsideSubs.length;

    unionOutsideSubs.forEach((sub, idx) => {
      const cap = 2 * minTarget;
      const desired = Math.max(minPerOutside, basePerOut + (idx < remOut ? 1 : 0));
      const boundedDesired = Math.min(Math.max(desired, minPerOutside), Math.max(desired, cap));
      while (countInSub(sub) < boundedDesired) {
        addOutsideFiller(sub);
      }
    });

    // Страховочная проверка на 40% и max <= 2 * min
    let guard = 0;
    while (guard < 40) {
      guard++;
      const curTarget = unionTargetSubs.reduce((s, sub) => s + countInSub(sub), 0);
      const curOut = unionOutsideSubs.reduce((s, sub) => s + countInSub(sub), 0);
      const share = curTarget / (curTarget + curOut);
      const allCounts = subdirsList.map(countInSub);
      const minAll = Math.min(...allCounts);
      const maxAll = Math.max(...allCounts);
      if (share <= 0.398 && maxAll <= 2 * minAll) break;
      if (share > 0.398) {
        const smallestOut = [...unionOutsideSubs].sort((a, b) => countInSub(a) - countInSub(b))[0];
        addOutsideFiller(smallestOut);
      } else if (maxAll > 2 * minAll) {
        const smallestSub = [...subdirsList].sort((a, b) => countInSub(a) - countInSub(b))[0];
        if (unionTargetSet.has(smallestSub.path)) {
          const covering = clausesInSub(smallestSub);
          const params = makeNonMatchingFileParams(smallestSub, covering, level, rng, forbiddenArchiveExts, l1PlainOpts);
          addFile(smallestSub, params.name, params.ext, params.sizeBytes, params.mustMatchMask);
        } else {
          addOutsideFiller(smallestSub);
        }
      }
    }
  }

  // Phase F: Бюджет (250 файлов на Л1, 25 МБ суммарно, 80 ответ на Л3)
  const isOverBudget = (): boolean => {
    const totalBytes = files.reduce((s, f) => s + f.sizeBytes, 0);
    if (totalBytes > TASK12_MAX_ARCHIVE_BYTES) return true;
    if (level === 1 && files.length > TASK12_L1_MAX_FILES) return true;
    if (level === 3 && evaluateConditionSpec(files, spec) > TASK12_L3_MAX_ANSWER) return true;
    return false;
  };

  while (isOverBudget()) {
    const currentTotalMatches = evaluateConditionSpec(files, spec);
    if (level === 2 && currentTotalMatches <= TASK12_L2_MIN_ANSWER) break;

    let bestRemoveIdx = -1;
    let bestScore = -1;

    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      const matchedClauses = spec.clauses.filter(cl => matchesClause(f, cl));
      if (matchedClauses.length === 0) continue; // Фейковые файлы не удаляем!

      const folderFiles = files.filter(x => x.genre === f.genre && x.author === f.author);
      if (folderFiles.length - 1 < minSubRequired) continue;
      const folderMatches = folderFiles.filter(x => spec.clauses.some(cl => matchesClause(x, cl))).length;
      if (folderMatches <= 1) continue;

      // Сохраняем точные граничные файлы
      const isExactBoundary = matchedClauses.some(
        cl => cl.filter.sizeMode === 'compare' && cl.filter.size && f.sizeBytes === cl.filter.size.bytes
      );
      if (isExactBoundary) continue;

      if (f.sizeBytes > bestScore) {
        bestScore = f.sizeBytes;
        bestRemoveIdx = i;
      }
    }

    if (bestRemoveIdx === -1) break;
    files.splice(bestRemoveIdx, 1);
  }

  // Перемешиваем список файлов внутри каждой папки, затем перемешиваем по архиву
  // и назначаем уникальные суффиксные номера _01.._N после перемешивания
  const shuffledPerFolder: FileNode[] = [];
  for (const sub of subdirsList) {
    const subFiles = files.filter(f => f.genre === sub.genre && f.author === sub.author);
    shuffledPerFolder.push(...rng.shuffle(subFiles));
  }
  const finalOrder = rng.shuffle(shuffledPerFolder);
  const numWidth = Math.max(2, String(finalOrder.length).length);
  finalOrder.forEach((file, idx) => {
    const baseStem = file.name.replace(/_\d+$/, '');
    const numberedName = `${baseStem}_${String(idx + 1).padStart(numWidth, '0')}`;
    file.name = numberedName;
    file.fullName = `${numberedName}.${file.ext}`;
    file.relPath = `${file.genre}/${file.author}/${file.fullName}`;
  });

  return finalOrder;
}

// ---------- Hint & Explanation Builder ----------

function getSizeOpSymbol(comparison: SizeComparison): { op: string; boundaryNote: string } {
  const op = TASK12_SIZE_QUERY_FORMAT.operators[comparison];
  switch (comparison) {
    case 'more':
    case 'less':
      return { op, boundaryNote: 'граница не входит' };
    case 'at_least':
    case 'at_most':
      return { op, boundaryNote: 'включает границу' };
  }
}

function formatSizeQuery(size: SizeThresholdSpec): string {
  const op = TASK12_SIZE_QUERY_FORMAT.operators[size.comparison];
  const unit =
    size.unit === 'байт' ? TASK12_SIZE_QUERY_FORMAT.units.bytes : TASK12_SIZE_QUERY_FORMAT.units.kb;
  return TASK12_SIZE_QUERY_FORMAT.template(op, size.displayValue, unit);
}

function formatSizeRangeQuery(range: SizeRangeSpec): string {
  const minOp = TASK12_SIZE_QUERY_FORMAT.operators[range.minComparison ?? 'more'];
  const maxOp = TASK12_SIZE_QUERY_FORMAT.operators[range.maxComparison ?? 'less'];
  const unit =
    range.unit === 'байт' ? TASK12_SIZE_QUERY_FORMAT.units.bytes : TASK12_SIZE_QUERY_FORMAT.units.kb;
  return TASK12_SIZE_QUERY_FORMAT.rangeTemplate(
    minOp,
    range.minDisplayValue,
    maxOp,
    range.maxDisplayValue,
    unit
  );
}

function getQueryUnitNote(size: SizeThresholdSpec): string {
  const queryUnit =
    size.unit === 'байт' ? TASK12_SIZE_QUERY_FORMAT.units.bytes : TASK12_SIZE_QUERY_FORMAT.units.kb;
  return size.unit !== queryUnit
    ? `в условии «${size.unit}», в запросе пишется ${queryUnit}, 1 КБ = 1024 байта`
    : `единица «${queryUnit}»`;
}

function buildStepsForClause(
  clause: ConditionClause,
  scopeText: string,
  files: FileNode[],
  stepOffset: number
): string[] {
  const f = clause.filter;
  const inScopeFiles = files.filter(file => matchesScope(file, clause.scope));
  const matchedCount = inScopeFiles.filter(file => matchesFilter(file, f)).length;
  const steps: string[] = [];

  steps.push(`${stepOffset}. Откройте нужную область (${scopeText}).`);

  if (f.extMode === 'not_single') {
    const ext = f.exts[0];
    if (f.sizeMode === 'compare' && f.size) {
      const { op, boundaryNote } = getSizeOpSymbol(f.size.comparison);
      const sizeExpr = formatSizeQuery(f.size);
      const unitNote = getQueryUnitNote(f.size);
      const matchSizeFilter: FilterSpec = { extMode: 'any', exts: [], sizeMode: 'compare', size: f.size };
      const allWithSize = inScopeFiles.filter(file => matchesFilter(file, matchSizeFilter)).length;
      const excludedWithSize = inScopeFiles.filter(
        file => file.ext.toLowerCase() === ext.toLowerCase() && matchesFilter(file, matchSizeFilter)
      ).length;
      steps.push(
        `${stepOffset + 1}. Введите в строку поиска Проводника условие размера «${sizeExpr}» (${unitNote}; знак «${op}» ${boundaryNote}), выделите все найденные файлы (Ctrl+A) и посмотрите их количество в строке состояния — ${allWithSize}.`
      );
      steps.push(
        `${stepOffset + 2}. При том же условии размера найдите файлы исключаемого расширения («*.${ext} ${sizeExpr}») и посчитайте их — ${excludedWithSize}.`
      );
      steps.push(
        `${stepOffset + 3}. Вычтите найденные файлы *.${ext} из общего числа с этим размером: ${allWithSize} − ${excludedWithSize} = ${matchedCount}.`
      );
    } else {
      const totalAll = inScopeFiles.length;
      const excludedOnly = inScopeFiles.filter(file => file.ext.toLowerCase() === ext.toLowerCase()).length;
      steps.push(
        `${stepOffset + 1}. Посчитайте все файлы в этой области: выделите всё (Ctrl+A) и посмотрите число в строке состояния — ${totalAll}.`
      );
      steps.push(
        `${stepOffset + 2}. Найдите в этой же области все файлы «*.${ext}» и посчитайте их — ${excludedOnly}.`
      );
      steps.push(
        `${stepOffset + 3}. Ответ равен разности: ${totalAll} − ${excludedOnly} = ${matchedCount}.`
      );
    }
    return steps;
  }

  if (f.mask) {
    const ext = f.exts[0];
    const maskGlob = f.mask.kind === 'starts_with' ? `${f.mask.pattern}*.${ext}` : `*${f.mask.pattern}*.${ext}`;
    steps.push(
      `${stepOffset + 1}. Введите в строку поиска Проводника шаблон «${maskGlob}» (регистр букв не учитывается; сопоставление идёт только по имени файла без расширения) и посчитайте результат — ${matchedCount}.`
    );
    return steps;
  }

  if (f.sizeMode === 'range' && f.range) {
    const ext = f.exts[0];
    const minComp = f.range.minComparison ?? 'more';
    const maxComp = f.range.maxComparison ?? 'less';
    const minOp = TASK12_SIZE_QUERY_FORMAT.operators[minComp];
    const maxOp = TASK12_SIZE_QUERY_FORMAT.operators[maxComp];
    const boundaryDesc =
      minComp === 'more' && maxComp === 'less'
        ? 'границы не входят'
        : minComp === 'at_least' && maxComp === 'at_most'
        ? 'обе границы включены'
        : minComp === 'at_least'
        ? 'нижняя граница включена, верхняя не входит'
        : 'нижняя граница не входит, верхняя включена';

    if (TASK12_RANGE_QUERY_ENABLED) {
      const rangeExpr = formatSizeRangeQuery(f.range);
      const queryUnit =
        f.range.unit === 'байт' ? TASK12_SIZE_QUERY_FORMAT.units.bytes : TASK12_SIZE_QUERY_FORMAT.units.kb;
      const unitNote =
        f.range.unit !== queryUnit
          ? `в условии «${f.range.unit}», в запросе пишется ${queryUnit}, 1 КБ = 1024 байта: ${f.range.minText} (${formatNumberPlain(f.range.minBytes)} байт) и ${f.range.maxText} (${formatNumberPlain(f.range.maxBytes)} байт)`
          : `единица «${queryUnit}»`;
      steps.push(
        `${stepOffset + 1}. Введите в строку поиска условие «*.${ext} ${rangeExpr}» (${unitNote}; знаки «${minOp}» и «${maxOp}», ${boundaryDesc}) и посчитайте результат — ${matchedCount}.`
      );
    } else {
      const minLabel =
        f.range.unit === 'байт'
          ? f.range.minText
          : `${f.range.minText} (${formatNumberPlain(f.range.minBytes)} байт)`;
      const maxLabel =
        f.range.unit === 'байт'
          ? f.range.maxText
          : `${f.range.maxText} (${formatNumberPlain(f.range.maxBytes)} байт)`;
      steps.push(
        `${stepOffset + 1}. Отберите файлы «*.${ext}», включите вид «Таблица» и отсортируйте список по столбцу «Размер».`
      );
      steps.push(
        `${stepOffset + 2}. Посчитайте файлы в интервале строго больше ${minLabel} и строго меньше ${maxLabel}, не включая границы. Получится ${matchedCount}.`
      );
    }
    return steps;
  }

  if (f.sizeMode === 'compare' && f.size) {
    const { op, boundaryNote } = getSizeOpSymbol(f.size.comparison);
    const sizeExpr = formatSizeQuery(f.size);
    const unitNote = getQueryUnitNote(f.size);
    if (f.extMode === 'single') {
      steps.push(
        `${stepOffset + 1}. Введите в строку поиска условие «*.${f.exts[0]} ${sizeExpr}» (${unitNote}; знак «${op}» ${boundaryNote}) и посчитайте результат — ${matchedCount}.`
      );
    } else if (f.extMode === 'two') {
      const c1 = inScopeFiles.filter(
        file => matchesFilter(file, { ...f, extMode: 'single', exts: [f.exts[0]] })
      ).length;
      const c2 = inScopeFiles.filter(
        file => matchesFilter(file, { ...f, extMode: 'single', exts: [f.exts[1]] })
      ).length;
      steps.push(
        `${stepOffset + 1}. Введите в строку поиска условие размера «${sizeExpr}» (${unitNote}; знак «${op}» ${boundaryNote}), отдельно посчитайте «*.${f.exts[0]} ${sizeExpr}» (${c1}) и «*.${f.exts[1]} ${sizeExpr}» (${c2}), затем сложите: ${c1} + ${c2} = ${matchedCount}.`
      );
    } else {
      steps.push(
        `${stepOffset + 1}. Введите в строку поиска условие «${sizeExpr}» (${unitNote}; знак «${op}» ${boundaryNote}) и посчитайте результат — ${matchedCount}.`
      );
    }
    return steps;
  }

  if (f.extMode === 'two') {
    const c1 = inScopeFiles.filter(file => file.ext.toLowerCase() === f.exts[0].toLowerCase()).length;
    const c2 = inScopeFiles.filter(file => file.ext.toLowerCase() === f.exts[1].toLowerCase()).length;
    steps.push(
      `${stepOffset + 1}. Найдите файлы «*.${f.exts[0]}» (${c1}) и «*.${f.exts[1]}» (${c2}), затем сложите: ${c1} + ${c2} = ${matchedCount}.`
    );
    return steps;
  }

  steps.push(
    `${stepOffset + 1}. Найдите файлы по шаблону «*.${f.exts[0]}» и посчитайте результат — ${matchedCount}.`
  );
  return steps;
}

function buildExplanationAndMeta(
  rootDir: string,
  subdirsList: SubdirEntry[],
  files: FileNode[],
  spec: Task12ConditionSpec,
  orderedClauses: { clause: ConditionClause; scopeText: string }[]
): {
  criteriaDesc: string;
  hintText: string;
  explanationSteps: string[];
  subdirSummaries: SubdirSummary[];
  extensionsInfo?: { ext1: string; ext2: string };
} {
  const clauseDescs = orderedClauses.map(
    ({ clause }) => `файлы (${renderFilterPlain(clause.filter)}) ${renderScopePlain(clause.scope, rootDir)}`
  );
  const criteriaDesc = clauseDescs.join(' + ');

  const hasAnySize = spec.clauses.some(c => c.filter.sizeMode !== 'none');
  const firstFilter = spec.clauses[0].filter;

  let hintText = `Откройте нужную папку в каталоге ${rootDir}, примените фильтр по заданным условиям и подсчитайте количество подходящих файлов.`;
  if (hasAnySize) {
    hintText = TASK12_SIZE_HINT_TEXT;
  } else if (firstFilter.mask) {
    const ext = firstFilter.exts[0];
    const pat = firstFilter.mask.pattern;
    const maskExample = firstFilter.mask.kind === 'starts_with' ? `${pat}*.${ext}` : `*${pat}*.${ext}`;
    hintText = `В строке поиска Проводника для нужной области введите маску «${maskExample}» (регистр букв не учитывается; сопоставление идёт только по имени файла без расширения).`;
  } else if (firstFilter.extMode === 'not_single') {
    hintText = `Посчитайте все файлы в указанной области (Ctrl+A), затем найдите файлы *.${firstFilter.exts[0]} и вычтите их количество.`;
  } else if (firstFilter.extMode === 'two') {
    hintText = `Посчитайте файлы отдельно по шаблонам *.${firstFilter.exts[0]} и *.${firstFilter.exts[1]} в заданной области и сложите результаты (.htm и .html, .jpg и .jpeg, .txt и .rtf — разные расширения).`;
  } else if (spec.clauses.length === 2) {
    hintText = `Посчитайте подходящие файлы отдельно для каждой из двух указанных областей и сложите полученные количества.`;
  } else if (firstFilter.extMode === 'single') {
    hintText = `Откройте нужную область в каталоге ${rootDir} и выполните поиск по шаблону *.${firstFilter.exts[0]}.`;
  }

  const explanationSteps: string[] = [];
  if (orderedClauses.length === 1) {
    explanationSteps.push(...buildStepsForClause(orderedClauses[0].clause, orderedClauses[0].scopeText, files, 1));
  } else {
    const steps1 = buildStepsForClause(orderedClauses[0].clause, orderedClauses[0].scopeText, files, 1);
    const steps2 = buildStepsForClause(
      orderedClauses[1].clause,
      orderedClauses[1].scopeText,
      files,
      steps1.length + 1
    );
    const c1Count = files.filter(f => matchesClause(f, orderedClauses[0].clause)).length;
    const c2Count = files.filter(f => matchesClause(f, orderedClauses[1].clause)).length;
    explanationSteps.push(...steps1, ...steps2);
    explanationSteps.push(
      `${steps1.length + steps2.length + 1}. Сложите результаты двух условий: ${c1Count} + ${c2Count} = ${c1Count + c2Count}.`
    );
  }

  // Decide if 2-column extensionsInfo fits cleanly
  let extensionsInfo: { ext1: string; ext2: string } | undefined = undefined;
  let ext1Pred: ((f: FileNode) => boolean) | undefined = undefined;
  let ext2Pred: ((f: FileNode) => boolean) | undefined = undefined;

  if (
    spec.clauses.length === 1 &&
    spec.clauses[0].filter.extMode === 'two' &&
    spec.clauses[0].filter.sizeMode === 'none'
  ) {
    const [e1, e2] = spec.clauses[0].filter.exts;
    if (e1.toLowerCase() !== e2.toLowerCase()) {
      extensionsInfo = { ext1: e1, ext2: e2 };
      ext1Pred = (f: FileNode) =>
        matchesScope(f, spec.clauses[0].scope) && f.ext.toLowerCase() === e1.toLowerCase();
      ext2Pred = (f: FileNode) =>
        matchesScope(f, spec.clauses[0].scope) && f.ext.toLowerCase() === e2.toLowerCase();
    }
  } else if (
    spec.clauses.length === 2 &&
    spec.clauses[0].filter.extMode === 'single' &&
    spec.clauses[1].filter.extMode === 'single' &&
    spec.clauses[0].filter.sizeMode === 'none' &&
    spec.clauses[1].filter.sizeMode === 'none' &&
    !spec.clauses[0].filter.mask &&
    !spec.clauses[1].filter.mask
  ) {
    const e1 = spec.clauses[0].filter.exts[0];
    const e2 = spec.clauses[1].filter.exts[0];
    if (e1.toLowerCase() !== e2.toLowerCase()) {
      extensionsInfo = { ext1: e1, ext2: e2 };
      ext1Pred = (f: FileNode) => matchesClause(f, spec.clauses[0]);
      ext2Pred = (f: FileNode) => matchesClause(f, spec.clauses[1]);
    }
  }

  const totalMatches = evaluateConditionSpec(files, spec);

  const subdirSummaries: SubdirSummary[] = subdirsList.map(sub => {
    const subFiles = files.filter(f => f.genre === sub.genre && f.author === sub.author);
    const matchingFiles =
      spec.clauses.length === 1
        ? subFiles.filter(f => matchesClause(f, spec.clauses[0])).length
        : subFiles.filter(f => matchesClause(f, spec.clauses[0])).length +
          subFiles.filter(f => matchesClause(f, spec.clauses[1])).length;

    if (extensionsInfo && ext1Pred && ext2Pred) {
      return {
        path: sub.path,
        genre: sub.genre,
        author: sub.author,
        totalFiles: subFiles.length,
        matchingFiles,
        ext1MatchingFiles: subFiles.filter(ext1Pred).length,
        ext2MatchingFiles: subFiles.filter(ext2Pred).length,
      };
    }

    return {
      path: sub.path,
      genre: sub.genre,
      author: sub.author,
      totalFiles: subFiles.length,
      matchingFiles,
    };
  });

  if (extensionsInfo) {
    const sum1 = subdirSummaries.reduce((s, x) => s + (x.ext1MatchingFiles || 0), 0);
    const sum2 = subdirSummaries.reduce((s, x) => s + (x.ext2MatchingFiles || 0), 0);
    if (sum1 + sum2 !== totalMatches) {
      extensionsInfo = undefined;
    }
  }

  return { criteriaDesc, hintText, explanationSteps, subdirSummaries, extensionsInfo };
}

// ---------- Generator Entry Point ----------

function buildSubdirsForAttempt(level: Difficulty, conditionType: string, rng: RNG): SubdirEntry[] {
  const availableGenres = Object.keys(GENRE_AUTHORS);
  const numGenres =
    level === 2 || conditionType === 'l2_two_genres_of_three'
      ? Math.min(3, availableGenres.length)
      : getRandomInt(2, 3, rng);
  const selectedGenres = getRandomItems(availableGenres, numGenres, rng);

  let authorCounts: number[];
  if (numGenres === 3) {
    // [2, 2, 4] в случайном порядке гарантирует, что two_genres_of_three и genre всегда имеют <= 40% площади
    authorCounts = rng.shuffle([2, 2, 4]);
  } else {
    const equalCount = getRandomInt(2, 3, rng);
    authorCounts = [equalCount, equalCount];
  }

  const subdirsList: SubdirEntry[] = [];
  selectedGenres.forEach((genre, gIdx) => {
    const authorsPool = GENRE_AUTHORS[genre];
    const numAuthors = Math.min(authorsPool.length, authorCounts[gIdx] ?? 2);
    const authors = getRandomItems(authorsPool, numAuthors, rng);
    for (const author of authors) {
      subdirsList.push({ genre, author, path: `${genre}/${author}` });
    }
  });
  return subdirsList;
}

function pickConditionTypeForLevel(level: Difficulty, rng: RNG): string {
  const list = TASK12_CONDITION_TYPES[level];
  if (level === 2) {
    // l2_ext_in_scope <= 5% (примерно 3%); остальное — равномерно между типами, которых нет в Л1
    if (rng.next() < 0.03) {
      return 'l2_ext_in_scope';
    }
    const others = list.filter(t => t !== 'l2_ext_in_scope');
    return getRandomItem([...others], rng);
  }
  return getRandomItem([...list], rng);
}

export interface Task12GenerateHooks {
  buildSpecOverride?: (
    attempt: number,
    level: Difficulty,
    conditionType: string,
    subdirsList: SubdirEntry[],
    rng: RNG
  ) => Task12ConditionSpec;
}

export function generateTask12Data(
  difficulty: Difficulty = 1,
  rng: RNG,
  hooks?: Task12GenerateHooks
): Task12Data {
  // Перемешиваем состояние ГПСЧ, чтобы подряд идущие числовые сиды (0, 1, 2, ...) не давали смещения на первых вызовах
  for (let w = 0; w < 6; w++) {
    rng.next();
  }

  const level: Difficulty = difficulty === 2 || difficulty === 3 ? difficulty : 1;
  const rootDir = getRandomItem(ROOT_DIRS_POOL, rng);

  const MAX_RETRIES = 50;

  let chosenSubdirs: SubdirEntry[] = [];
  let chosenSpec: Task12ConditionSpec | null = null;
  let chosenFiles: FileNode[] = [];
  let attemptsUsed = 0;

  for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
    attemptsUsed = attempt;
    const conditionType = pickConditionTypeForLevel(level, rng);
    const subdirsList = buildSubdirsForAttempt(level, conditionType, rng);
    const spec = hooks?.buildSpecOverride
      ? hooks.buildSpecOverride(attempt, level, conditionType, subdirsList, rng)
      : buildConditionSpec(level, conditionType, subdirsList, rng);
    const files = populateFilesForSpec(subdirsList, spec, level, rng);

    if (checkSpecNecessity(files, subdirsList, spec, level)) {
      chosenSubdirs = subdirsList;
      chosenSpec = spec;
      chosenFiles = files;
      break;
    }
  }

  // Fallback simple template for the level if all 50 attempts failed
  if (!chosenSpec) {
    attemptsUsed = MAX_RETRIES;
    const fallbackGenres = Object.keys(GENRE_AUTHORS).slice(0, 2);
    const fallbackSubs: SubdirEntry[] = [];
    for (const g of fallbackGenres) {
      for (const a of GENRE_AUTHORS[g].slice(0, 2)) {
        fallbackSubs.push({ genre: g, author: a, path: `${g}/${a}` });
      }
    }
    const ext = EXTENSIONS[0];
    let fallbackSpec: Task12ConditionSpec;
    if (level === 1) {
      fallbackSpec = {
        conditionType: 'l1_root_ext',
        isSum: false,
        clauses: [{ scope: { kind: 'root' }, filter: { extMode: 'single', exts: [ext], sizeMode: 'none' } }],
      };
    } else if (level === 2) {
      fallbackSpec = {
        conditionType: 'l2_ext_in_scope',
        isSum: false,
        clauses: [{ scope: { kind: 'root' }, filter: { extMode: 'single', exts: [ext], sizeMode: 'none' } }],
      };
    } else {
      fallbackSpec = {
        conditionType: 'l3_ext_and_size',
        isSum: false,
        clauses: [
          {
            scope: { kind: 'root' },
            filter: {
              extMode: 'single',
              exts: [ext],
              sizeMode: 'compare',
              size: {
                comparison: 'more',
                bytes: 5 * 1024,
                displayValue: 5,
                unit: 'КБ',
                text: '5 КБ',
              },
            },
          },
        ],
      };
    }
    chosenSubdirs = fallbackSubs;
    chosenSpec = fallbackSpec;
    chosenFiles = populateFilesForSpec(fallbackSubs, fallbackSpec, level, rng);
  }

  const built = buildStatement(chosenSpec.clauses, rootDir, rng);
  const answerNum = evaluateConditionSpec(chosenFiles, chosenSpec);
  const correctAnswer = String(answerNum);
  const meta = buildExplanationAndMeta(rootDir, chosenSubdirs, chosenFiles, chosenSpec, built.orderedClauses);

  return {
    level,
    rootDir,
    files: chosenFiles,
    statement: built.statement,
    correctAnswer,
    questionType: chosenSpec.conditionType,
    criteriaDesc: meta.criteriaDesc,
    hintText: meta.hintText,
    explanationSteps: meta.explanationSteps,
    subdirSummaries: meta.subdirSummaries,
    extensionsInfo: meta.extensionsInfo,
    conditionSpec: chosenSpec,
    regenerationAttempts: attemptsUsed,
  };
}

interface Task12ViewProps {
  taskData: Task12Data;
  state: TaskModuleState;
}

const Task12View: React.FC<Task12ViewProps> = ({ taskData, state }) => {
  const [isDownloading, setIsDownloading] = useState(false);

  const handleDownload = async () => {
    try {
      setIsDownloading(true);
      await downloadTask12Zip(taskData.rootDir, taskData.files);
    } catch (err) {
      console.error('Failed to download zip:', err);
    } finally {
      setIsDownloading(false);
    }
  };

  const isCorrect = state.isSubmitted ? task12.check(taskData, state.userAnswer) : undefined;

  const totalExt1 = taskData.subdirSummaries.reduce((sum, s) => sum + (s.ext1MatchingFiles || 0), 0);
  const totalExt2 = taskData.subdirSummaries.reduce((sum, s) => sum + (s.ext2MatchingFiles || 0), 0);

  return (
    <div className="space-y-4">
      {/* Task statement box */}
      <StatementBlock>
        <StatementText>
          {taskData.statement}
        </StatementText>

        {/* Download button */}
        <div className="pt-1">
          <ActionButton
            onClick={handleDownload}
            disabled={isDownloading}
            icon={<FolderArchive className="w-4 h-4" />}
          >
            <span>{isDownloading ? 'Формирование архива…' : `Скачать архив (${taskData.rootDir}.zip)`}</span>
            <Download className="w-4 h-4 ml-1 opacity-80" />
          </ActionButton>
        </div>
      </StatementBlock>

      {/* Answer input form */}
      <AnswerField
        label="Ответ (целое число — количество файлов):"
        value={state.userAnswer}
        onChange={(val) => state.setUserAnswer(val)}
        onEnter={() => {
          if (state.isSubmitted || state.isCheckDisabled || !state.onCheck) return;
          state.onCheck();
        }}
        disabled={state.isSubmitted}
        placeholder="Например: 14"
      />

      {state.isSubmitted && (
        <VerdictBox status={isCorrect ? 'correct' : 'wrong'}>
          {isCorrect ? (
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

      {/* Hint section (shown before submission when requested) */}
      {state.showHints && !state.isSubmitted && (
        <HintBox>
          <strong className="block font-bold text-sm mb-1.5">💡 Подсказка по поиску средствами ОС:</strong>
          <p className="text-sm leading-relaxed">
            {taskData.hintText}
          </p>
        </HintBox>
      )}

      {/* Explanation section (shown only after submission) */}
      {state.isSubmitted && (
        <SubBlock className="space-y-4">
          <strong className="block font-extrabold text-base text-theme-text">
            📖 Разбор решения (Уровень L{taskData.level})
          </strong>

          <div className="space-y-2 text-sm text-theme-text leading-relaxed">
            <p>
              Критерий отбора: <strong className="font-bold text-theme-text">{taskData.criteriaDesc}</strong>.
            </p>
            {taskData.explanationSteps.map((step, idx) => (
              <p key={idx}>{step}</p>
            ))}
          </div>

          {/* Subdirectory Breakdown Table */}
          <div className="pt-2 space-y-2">
            <BlockLabel className="mb-0 flex items-center gap-1.5">
              <FolderTree className="w-3.5 h-3.5" /> Распределение подходящих файлов по подкаталогам:
            </BlockLabel>
            <DataTable>
              <thead>
                <tr>
                  <Th className="text-left">Подкаталог</Th>
                  <Th className="text-center">Всего файлов</Th>
                  {taskData.extensionsInfo ? (
                    <>
                      <Th className="text-right">Файлы .{taskData.extensionsInfo.ext1}</Th>
                      <Th className="text-right">Файлы .{taskData.extensionsInfo.ext2}</Th>
                    </>
                  ) : (
                    <Th className="text-right">Подходящих по условию</Th>
                  )}
                </tr>
              </thead>
              <tbody>
                {taskData.subdirSummaries.map((summary, idx) => (
                  <tr key={idx} className={summary.matchingFiles > 0 ? 'bg-blue-500/5' : ''}>
                    <Td className="text-left font-medium">
                      /{taskData.rootDir}/{summary.path}/
                    </Td>
                    <Td className="text-center text-theme-text-muted">{summary.totalFiles}</Td>
                    {taskData.extensionsInfo ? (
                      <>
                        <Td className="text-right font-bold text-blue-600 dark:text-blue-400">
                          {summary.ext1MatchingFiles ?? 0}
                        </Td>
                        <Td className="text-right font-bold text-blue-600 dark:text-blue-400">
                          {summary.ext2MatchingFiles ?? 0}
                        </Td>
                      </>
                    ) : (
                      <Td className="text-right font-bold text-blue-600 dark:text-blue-400">
                        {summary.matchingFiles}
                      </Td>
                    )}
                  </tr>
                ))}
              </tbody>
              {taskData.extensionsInfo && (
                <tfoot>
                  <tr className="bg-theme-bg/80 font-semibold text-theme-text border-t-2 border-theme-border">
                    <Td className="text-left font-bold">Итого:</Td>
                    <Td className="text-center text-theme-text-muted">
                      {taskData.subdirSummaries.reduce((sum, s) => sum + s.totalFiles, 0)}
                    </Td>
                    <Td className="text-right text-blue-600 dark:text-blue-400 font-bold">
                      {totalExt1}
                    </Td>
                    <Td className="text-right text-blue-600 dark:text-blue-400 font-bold">
                      {totalExt2}
                    </Td>
                  </tr>
                </tfoot>
              )}
            </DataTable>
          </div>

          <div className="pt-2 text-sm font-semibold text-theme-text flex items-center gap-2 border-t border-theme-border">
            {taskData.extensionsInfo ? (
              <span>Итог: {totalExt1} + {totalExt2} = <AnswerChip>{taskData.correctAnswer}</AnswerChip></span>
            ) : (
              <span>Итого правильный ответ: <AnswerChip>{taskData.correctAnswer}</AnswerChip></span>
            )}
          </div>
        </SubBlock>
      )}
    </div>
  );
};

export const task12: TaskModule = {
  id: 12,
  title: 'Анализ файловой структуры',
  description: 'Подсчёт количества файлов по заданным расширениям, папкам и размерам.',
  topics: ['Файловая система', 'Маски файлов'],
  maxPoints: 1,

  generate: (difficulty: Difficulty, rng: RNG): Task12Data => {
    return generateTask12Data(difficulty, rng);
  },

  render: (taskData: Task12Data, state: TaskModuleState) => {
    return <Task12View taskData={taskData} state={state} />;
  },

  check: (taskData: Task12Data, userAnswer: string): boolean => {
    if (!userAnswer) return false;
    const cleaned = userAnswer.trim();
    if (!/^-?\d+$/.test(cleaned)) {
      return false;
    }
    const userNum = parseInt(cleaned, 10);
    const correctNum = parseInt(taskData.correctAnswer, 10);
    return userNum === correctNum;
  }
};
