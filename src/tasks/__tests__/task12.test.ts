import { describe, it, expect } from 'vitest';
import JSZip from 'jszip';
import {
  task12,
  Task12Data,
  Task12ConditionSpec,
  generateTask12Data,
  buildTask12ZipBlob,
  matchesScope,
  matchesFilter,
  matchesClause,
  evaluateConditionSpec,
  areScopesDisjoint,
  areFiltersMutuallyExclusive,
  checkSpecNecessity,
  isNearDistractorForClause,
  extractNameRoot,
  getForbiddenArchiveExts,
} from '../task12';
import {
  ROOT_DIRS_POOL,
  GENRE_AUTHORS,
  EXTENSIONS,
  ALLOWED_MASK_LETTERS,
  TASK12_CONDITION_TYPES,
  TASK12_EXTENSION_EXCLUSION_RULES,
  TASK12_SIZE_QUERY_FORMAT,
  TASK12_SIZE_HINT_TEXT,
  TASK12_MAX_ARCHIVE_BYTES,
  TASK12_L1_MAX_FILES,
  TASK12_L1_MIN_BYTES,
  TASK12_L1_MAX_BYTES,
  TASK12_L2_MIN_ANSWER,
  TASK12_L3_MAX_ANSWER,
  TASK12_RANGE_QUERY_ENABLED,
  SizeComparison,
} from '../../data/task12Data';
import { Difficulty } from '../../types';
import { hashSeed, makeRng } from '../../utils/rng';

const SEEDS_COUNT = 200;

function generateForLevel(level: Difficulty, count = SEEDS_COUNT): Task12Data[] {
  const results: Task12Data[] = [];
  for (let i = 0; i < count; i++) {
    const rng = makeRng(hashSeed(`task12-test-L${level}-seed-${i}`));
    results.push(task12.generate(level, rng) as Task12Data);
  }
  return results;
}

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

describe('Task 12 generator & validator suite (200 seeds per level)', () => {
  const dataByLevel: Record<Difficulty, Task12Data[]> = {
    1: generateForLevel(1),
    2: generateForLevel(2),
    3: generateForLevel(3),
  };

  it('1. correctAnswer matches direct evaluation over files across all 200 seeds per level', () => {
    for (const level of [1, 2, 3] as Difficulty[]) {
      for (const data of dataByLevel[level]) {
        expect(data.conditionSpec).toBeDefined();
        const directCount = evaluateConditionSpec(data.files, data.conditionSpec!);
        expect(directCount).toBe(Number(data.correctAnswer));
        expect(directCount).toBeGreaterThan(0);
      }
    }
  });

  it('2. necessity check holds: removing any condition or sub-condition changes the answer', () => {
    for (const level of [1, 2, 3] as Difficulty[]) {
      for (const data of dataByLevel[level]) {
        const spec = data.conditionSpec!;
        const subdirsMap = new Map<string, { genre: string; author: string; path: string }>();
        for (const s of data.subdirSummaries) {
          subdirsMap.set(s.path, { genre: s.genre, author: s.author, path: s.path });
        }
        const subdirsList = Array.from(subdirsMap.values());

        expect(checkSpecNecessity(data.files, subdirsList, spec, level)).toBe(true);

        const total = Number(data.correctAnswer);
        if (spec.clauses.length === 2) {
          const only0 = data.files.filter(f => matchesClause(f, spec.clauses[0])).length;
          const only1 = data.files.filter(f => matchesClause(f, spec.clauses[1])).length;
          expect(only0).toBeLessThan(total);
          expect(only1).toBeLessThan(total);
        }

        for (const c of spec.clauses) {
          const cCount = data.files.filter(f => matchesClause(f, c)).length;
          if (c.scope.kind !== 'root') {
            const withoutScope = data.files.filter(f => matchesFilter(f, c.filter)).length;
            expect(withoutScope).not.toBe(cCount);
          }
          const inScope = data.files.filter(f => matchesScope(f, c.scope));
          expect(inScope.length).not.toBe(cCount);

          if (c.filter.extMode === 'two') {
            const [e1, e2] = c.filter.exts;
            const onlyE1 = inScope.filter(f =>
              matchesFilter(f, { ...c.filter, extMode: 'single', exts: [e1] })
            ).length;
            const onlyE2 = inScope.filter(f =>
              matchesFilter(f, { ...c.filter, extMode: 'single', exts: [e2] })
            ).length;
            expect(onlyE1).toBeLessThan(cCount);
            expect(onlyE2).toBeLessThan(cCount);
          }

          if (c.filter.sizeMode === 'range' && c.filter.range) {
            const baseExtOk = (f: typeof data.files[number]) =>
              matchesFilter(f, { ...c.filter, sizeMode: 'none', range: undefined });
            const noMin = inScope.filter(f => baseExtOk(f) && f.sizeBytes < c.filter.range!.maxBytes).length;
            const noMax = inScope.filter(f => baseExtOk(f) && f.sizeBytes > c.filter.range!.minBytes).length;
            expect(noMin).toBeGreaterThan(cCount);
            expect(noMax).toBeGreaterThan(cCount);
          }
        }
      }
    }
  });

  it('3. no duplicate filenames (case-insensitive) inside any folder and relPath matches genre/author/fullName', () => {
    const violations: string[] = [];
    for (const level of [1, 2, 3] as Difficulty[]) {
      for (const data of dataByLevel[level]) {
        const seenPerFolder = new Map<string, Set<string>>();
        for (const f of data.files) {
          if (f.fullName !== `${f.name}.${f.ext}`) {
            violations.push(`L${level}: fullName mismatch ${f.fullName} != ${f.name}.${f.ext}`);
          }
          const folder = `${f.genre}/${f.author}`;
          if (f.relPath !== `${folder}/${f.fullName}`) {
            violations.push(`L${level}: relPath mismatch ${f.relPath}`);
          }
          if (f.relPath.split('/').length !== 3 || !f.relPath.endsWith(f.fullName)) {
            violations.push(`L${level}: invalid relPath ${f.relPath}`);
          }

          let set = seenPerFolder.get(folder);
          if (!set) {
            set = new Set<string>();
            seenPerFolder.set(folder, set);
          }
          const lower = f.fullName.toLowerCase();
          if (set.has(lower)) {
            violations.push(`L${level}: duplicate file ${folder}/${lower}`);
          }
          set.add(lower);
        }
      }
    }
    expect(violations).toEqual([]);
  });

  it('4. in 2-clause sums, overlapping extensions imply disjoint scopes (unless size intervals are disjoint)', () => {
    for (const level of [2, 3] as Difficulty[]) {
      for (const data of dataByLevel[level]) {
        const spec = data.conditionSpec!;
        if (spec.clauses.length !== 2) continue;
        const [c1, c2] = spec.clauses;
        const subdirsList = data.subdirSummaries.map(s => ({ genre: s.genre, author: s.author, path: s.path }));
        const disjointScopes = areScopesDisjoint(c1.scope, c2.scope, subdirsList);
        const exclusiveFilters = areFiltersMutuallyExclusive(c1.filter, c2.filter);
        expect(disjointScopes || exclusiveFilters).toBe(true);

        const exts1 = new Set(c1.filter.exts.map(e => e.toLowerCase()));
        const exts2 = new Set(c2.filter.exts.map(e => e.toLowerCase()));
        const sameExt = [...exts1].some(e => exts2.has(e));
        if (sameExt && c1.filter.sizeMode === 'none' && c2.filter.sizeMode === 'none') {
          expect(disjointScopes).toBe(true);
        }
      }
    }
  });

  it('5. level-specific limits: L1 max 250 files & 1..10KB & 4 types only; L2 answer >= 20; L3 answer <= 80', () => {
    expect(TASK12_CONDITION_TYPES[1]).toEqual([
      'l1_root_ext',
      'l1_genre_ext',
      'l1_single_author_ext',
      'l1_two_authors_ext',
    ]);
    const allowedL1 = new Set(TASK12_CONDITION_TYPES[1]);

    for (const data of dataByLevel[1]) {
      expect(allowedL1.has(data.questionType)).toBe(true);
      expect(data.files.length).toBeLessThanOrEqual(TASK12_L1_MAX_FILES);
      for (const f of data.files) {
        expect(f.sizeBytes).toBeGreaterThanOrEqual(TASK12_L1_MIN_BYTES);
        expect(f.sizeBytes).toBeLessThanOrEqual(TASK12_L1_MAX_BYTES);
      }
    }
    for (const data of dataByLevel[2]) {
      expect(Number(data.correctAnswer)).toBeGreaterThanOrEqual(TASK12_L2_MIN_ANSWER);
    }
    for (const data of dataByLevel[3]) {
      expect(Number(data.correctAnswer)).toBeLessThanOrEqual(TASK12_L3_MAX_ANSWER);
    }
  });

  it('6. total unpacked archive size <= 25 MB across all levels and seeds', () => {
    for (const level of [1, 2, 3] as Difficulty[]) {
      for (const data of dataByLevel[level]) {
        const totalBytes = data.files.reduce((sum, f) => sum + f.sizeBytes, 0);
        expect(totalBytes).toBeLessThanOrEqual(TASK12_MAX_ARCHIVE_BYTES);
      }
    }
  });

  it('7. statement contains no unresolved placeholders, slashes, mixed styles, and properly renders scopes & commas', () => {
    const extAlt = EXTENSIONS.join('|');
    const extOccurrenceRe = new RegExp(`(?:^|\\s)(\\.?)(${extAlt})(?=[\\s,?.;!]|$)`, 'g');
    const genresAndAuthors = [
      ...Object.keys(GENRE_AUTHORS),
      ...Object.values(GENRE_AUTHORS).flat(),
    ].map(escapeRegex).join('|');
    const wordPathRe = new RegExp(
      `(?:в|во|кроме)\\s+(?:подкаталогах\\s+)?(?:каталог|папк|подкаталог)[а-яё]*\\s+(?:${genresAndAuthors})(?=[\\s,?.;!]|$)`
    );

    for (const level of [1, 2, 3] as Difficulty[]) {
      for (const data of dataByLevel[level]) {
        const s = data.statement;
        const spec = data.conditionSpec!;
        expect(s).not.toMatch(/[{}]/);
        expect(s).not.toMatch(/\bundefined\b|\bNaN\b|\bnull\b/);
        expect(s).not.toContain('  ');
        expect(s).not.toContain('/');
        expect(s.endsWith('В ответе укажите только число.')).toBe(true);

        // No mixing backslash path and word-based path inside one condition
        const hasBackslash = s.includes('\\');
        const hasWordPath = wordPathRe.test(s);
        expect(hasBackslash && hasWordPath).toBe(false);

        // No leading/trailing backslash on rootDir
        expect(s).not.toContain(`\\${data.rootDir}\\`);

        // Word «подкаталог» never applies to root (i.e. rootDir not followed by \subdir)
        const rootSubfolderRe = new RegExp(`подкаталог[а-яё]*\\s+${escapeRegex(data.rootDir)}(?![\\\\])(?=[\\s,?.;!]|$)`, 'i');
        expect(s).not.toMatch(rootSubfolderRe);

        // Explicit subfolder mention for root, genre, and two_genres_of_three scopes
        for (const cl of spec.clauses) {
          if (cl.scope.kind === 'root' || cl.scope.kind === 'genre' || cl.scope.kind === 'two_genres_of_three') {
            expect(s).toMatch(/подкаталогах/i);
          }
        }

        // Closing commas on «отличным от» and «у которых»
        if (s.includes('отличным от')) {
          expect(s).toMatch(/отличным от \.?[a-z0-9]+,/i);
        }
        if (s.includes('у которых')) {
          expect(s).toMatch(/у которых [^,]+,/i);
        }

        // Root explicitly present for every group in complex conditions (ext_one_other_many, sum_two_conditions)
        if (
          data.questionType === 'l2_ext_one_other_many' ||
          data.questionType === 'l2_sum_two_conditions' ||
          data.questionType === 'l3_sum_two_conditions'
        ) {
          const rootMatches = s.match(new RegExp(escapeRegex(data.rootDir), 'g')) || [];
          let expectedRootMentions = spec.clauses.length;
          for (const cl of spec.clauses) {
            if (cl.scope.kind === 'multi_authors' && cl.scope.authorEntries) {
              const allSameGenre = cl.scope.authorEntries.every(
                e => e.genre === cl.scope.authorEntries![0].genre
              );
              if (!allSameGenre) {
                expectedRootMentions += cl.scope.authorEntries.length - 1;
              }
            }
          }
          expect(rootMatches.length).toBeGreaterThanOrEqual(expectedRootMentions);
        }

        // Unified extension format (all with dot or all without dot) inside one statement
        const dots = Array.from(s.matchAll(extOccurrenceRe), m => m[1]);
        if (dots.length > 1) {
          expect(new Set(dots).size).toBe(1);
        }
      }
    }
  });

  it('8. boundary strictness, 1 KB = 1024 bytes, threshold file, no spaces in numbers, and size query format', () => {
    expect(TASK12_SIZE_QUERY_FORMAT.template(TASK12_SIZE_QUERY_FORMAT.operators.at_least, 1500, TASK12_SIZE_QUERY_FORMAT.units.bytes)).toBe('размер:>=1500байт');
    expect(TASK12_SIZE_QUERY_FORMAT.template(TASK12_SIZE_QUERY_FORMAT.operators.more, 25000, TASK12_SIZE_QUERY_FORMAT.units.bytes)).toBe('размер:>25000байт');
    expect(TASK12_SIZE_QUERY_FORMAT.template(TASK12_SIZE_QUERY_FORMAT.operators.at_least, 20, TASK12_SIZE_QUERY_FORMAT.units.kb)).toBe('размер:>=20КБ');
    expect(TASK12_SIZE_QUERY_FORMAT.template(TASK12_SIZE_QUERY_FORMAT.operators.less, 60, TASK12_SIZE_QUERY_FORMAT.units.kb)).toBe('размер:<60КБ');
    expect(TASK12_SIZE_QUERY_FORMAT.template(TASK12_SIZE_QUERY_FORMAT.operators.at_least, 1, TASK12_SIZE_QUERY_FORMAT.units.mb)).toBe('размер:>=1МБ');
    expect(TASK12_SIZE_QUERY_FORMAT.rangeTemplate('>', 10, '<', 40, 'КБ')).toBe('размер:>10КБ <40КБ');
    expect(TASK12_SIZE_QUERY_FORMAT.rangeTemplate('>', 10000, '<', 40000, 'байт')).toBe('размер:>10000байт <40000байт');
    expect(TASK12_SIZE_HINT_TEXT).toContain('размер:<=100КБ');

    for (const level of [2, 3] as Difficulty[]) {
      for (const data of dataByLevel[level]) {
        const spec = data.conditionSpec!;

        // No spaces inside numbers across statement, hint, and steps
        expect(data.statement).not.toMatch(/\d[\s\u00A0]\d/);
        expect(data.hintText).not.toMatch(/\d[\s\u00A0]\d/);
        expect(data.hintText).not.toMatch(/Кбайт|килобайт|Кб/);
        for (const step of data.explanationSteps) {
          expect(step).not.toMatch(/\d[\s\u00A0]\d/);
          // No duplicate byte unit in parens like "10000 байт (10000 байт)"
          expect(step).not.toMatch(/\d+\s*байт\s*\(\d+\s*байт\)/);
          const queryMatches = step.match(/размер:[^\s»]+/g) || [];
          for (const qm of queryMatches) {
            expect(qm).not.toMatch(/Кбайт|килобайт|Кб/);
            expect(qm).toMatch(/^размер:(?:>=|<=|>|<)\d+(?:байт|КБ|МБ)$/);
          }
          // Ensure no trailing space between number and unit in size query
          expect(step).not.toMatch(/размер:(?:>=|<=|>|<)\d+\s+(?:байт|КБ|МБ|Кбайт|килобайт|Кб)/);
        }

        const stepsJoined = data.explanationSteps.join(' ');
        for (const c of spec.clauses) {
          if (c.filter.sizeMode === 'range' && c.filter.range) {
            const r = c.filter.range;
            const ext = c.filter.exts[0];
            const minOp = TASK12_SIZE_QUERY_FORMAT.operators[r.minComparison ?? 'more'];
            const maxOp = TASK12_SIZE_QUERY_FORMAT.operators[r.maxComparison ?? 'less'];
            const queryUnit =
              r.unit === 'байт' ? TASK12_SIZE_QUERY_FORMAT.units.bytes : TASK12_SIZE_QUERY_FORMAT.units.kb;
            if (TASK12_RANGE_QUERY_ENABLED) {
              const expectedQuery = `*.${ext} ${TASK12_SIZE_QUERY_FORMAT.rangeTemplate(
                minOp,
                r.minDisplayValue,
                maxOp,
                r.maxDisplayValue,
                queryUnit
              )}`;
              expect(stepsJoined).toContain(expectedQuery);
              if (r.unit !== queryUnit) {
                expect(stepsJoined).toContain(`в условии «${r.unit}», в запросе пишется ${queryUnit}`);
              } else {
                expect(stepsJoined).not.toContain(`(${r.minBytes} байт)`);
              }
            }
          }
          if (c.filter.sizeMode === 'compare' && c.filter.size) {
            if (c.filter.size.unit !== 'байт' && c.filter.size.unit !== 'КБ') {
              expect(stepsJoined).toContain('в запросе пишется КБ');
            }
            if (c.filter.size.unit !== 'байт') {
              expect(c.filter.size.bytes).toBe(c.filter.size.displayValue * 1024);
            }

            const inScope = data.files.filter(f => matchesScope(f, c.scope));
            const baseExtOk = (f: typeof data.files[number]) =>
              matchesFilter(f, { ...c.filter, sizeMode: 'none', size: undefined });
            expect(inScope.some(f => baseExtOk(f) && f.sizeBytes === c.filter.size!.bytes)).toBe(true);

            const altComp: SizeComparison =
              c.filter.size.comparison === 'less'
                ? 'at_most'
                : c.filter.size.comparison === 'at_most'
                ? 'less'
                : c.filter.size.comparison === 'more'
                ? 'at_least'
                : 'more';

            const origCount = data.files.filter(f => matchesClause(f, c)).length;
            const altCount = data.files.filter(f =>
              matchesClause(f, {
                scope: c.scope,
                filter: {
                  ...c.filter,
                  size: { ...c.filter.size!, comparison: altComp },
                },
              })
            ).length;
            expect(altCount).not.toBe(origCount);
          }
          if (c.filter.sizeMode === 'range' && c.filter.range) {
            if (c.filter.range.unit !== 'байт') {
              expect(c.filter.range.minBytes).toBe(c.filter.range.minDisplayValue * 1024);
              expect(c.filter.range.maxBytes).toBe(c.filter.range.maxDisplayValue * 1024);
            }
            const inScope = data.files.filter(f => matchesScope(f, c.scope));
            const baseExtOk = (f: typeof data.files[number]) =>
              matchesFilter(f, { ...c.filter, sizeMode: 'none', range: undefined });
            const hasMinBoundary = inScope.some(
              f => baseExtOk(f) && f.sizeBytes === c.filter.range!.minBytes
            );
            const hasMaxBoundary = inScope.some(
              f => baseExtOk(f) && f.sizeBytes === c.filter.range!.maxBytes
            );
            expect(hasMinBoundary).toBe(true);
            expect(hasMaxBoundary).toBe(true);
          }
        }
      }
    }
  });

  it('9. mask tasks match case-insensitive RegExp on filename only, include 1- and 2-letter masks, and avoid ext collisions', () => {
    const extLetters = new Set(EXTENSIONS.join('').toLowerCase().split(''));
    const allowedSet = new Set(ALLOWED_MASK_LETTERS.map(c => c.toLowerCase()));
    let maskCount = 0;
    let twoLetterMaskCount = 0;

    for (const data of dataByLevel[3]) {
      const spec = data.conditionSpec!;
      const clause = spec.clauses[0];
      if (!clause.filter.mask) continue;

      maskCount++;
      const mask = clause.filter.mask;
      if (mask.pattern.length === 2) twoLetterMaskCount++;
      const targetExt = clause.filter.exts[0].toLowerCase();

      // Mask letters are strictly in allowed set and do not appear in any extension
      for (const ch of mask.pattern.toLowerCase()) {
        expect(allowedSet.has(ch)).toBe(true);
        expect(extLetters.has(ch)).toBe(false);
      }

      // Statement contains mask letter(s) inside guillemets «...»
      expect(data.statement).toContain(`«${mask.pattern}»`);

      const re =
        mask.kind === 'starts_with'
          ? new RegExp(`^${mask.pattern}`, 'i')
          : new RegExp(mask.pattern, 'i');

      const matchedByRegex = data.files.filter(
        f => matchesScope(f, clause.scope) && f.ext.toLowerCase() === targetExt && re.test(f.name)
      );
      expect(matchedByRegex.length).toBe(Number(data.correctAnswer));

      const nonMatchedInScope = data.files.filter(
        f => matchesScope(f, clause.scope) && f.ext.toLowerCase() === targetExt && !re.test(f.name)
      );
      expect(matchedByRegex.length).toBeGreaterThan(0);
      expect(nonMatchedInScope.length).toBeGreaterThan(0);

      expect(clause.filter.sizeMode).toBe('none');
    }

    expect(maskCount).toBeGreaterThan(0);
    expect(twoLetterMaskCount).toBeGreaterThan(0);
  });

  it('10. buildTask12ZipBlob produces exact file entries, unique paths, and matching byte sizes', async () => {
    const samples = [dataByLevel[1][0], dataByLevel[2][0], dataByLevel[3][0]];
    for (const data of samples) {
      const blob = await buildTask12ZipBlob(data.rootDir, data.files);
      expect(blob.size).toBeGreaterThan(0);

      const zip = await JSZip.loadAsync(await blob.arrayBuffer());
      const fileEntries: JSZip.JSZipObject[] = [];
      zip.forEach((_rel, entry) => {
        if (!entry.dir) fileEntries.push(entry);
      });

      expect(fileEntries.length).toBe(data.files.length);

      const seenZipPaths = new Set<string>();
      for (const entry of fileEntries) {
        expect(seenZipPaths.has(entry.name)).toBe(false);
        seenZipPaths.add(entry.name);
      }

      for (const f of data.files) {
        const expectedPath = `${data.rootDir}/${f.genre}/${f.author}/${f.fullName}`;
        const entry = zip.file(expectedPath);
        expect(entry).not.toBeNull();
        const content = await entry!.async('uint8array');
        expect(content.length).toBe(f.sizeBytes);
      }
    }
  });

  it('11. wording diversity, condition type coverage, determinism, and check() across 200 seeds', () => {
    const allStatements = [...dataByLevel[1], ...dataByLevel[2], ...dataByLevel[3]].map(d => d.statement);

    // All 3 folder words (catalog / folder / subfolder)
    expect(allStatements.some(s => /каталог/i.test(s) && !/подкаталог/i.test(s))).toBe(true);
    expect(allStatements.some(s => /папк/i.test(s))).toBe(true);
    expect(allStatements.some(s => /подкаталог/i.test(s))).toBe(true);

    // Extension format with and without dot
    const extAlt = EXTENSIONS.join('|');
    const withDotRe = new RegExp(`(?:^|\\s)\\.(?:${extAlt})(?=[\\s,?.;!]|$)`);
    const withoutDotRe = new RegExp(`(?:^|\\s)(?:${extAlt})(?=[\\s,?.;!]|$)`);
    expect(allStatements.some(s => withDotRe.test(s))).toBe(true);
    expect(allStatements.some(s => withoutDotRe.test(s))).toBe(true);

    // Both path styles: words (no \) and backslash (\), and zero slash (/)
    expect(allStatements.some(s => !s.includes('\\'))).toBe(true);
    expect(allStatements.some(s => s.includes('\\'))).toBe(true);
    expect(allStatements.every(s => !s.includes('/'))).toBe(true);

    // All 3 openings
    expect(allStatements.some(s => s.startsWith('Сколько файлов'))).toBe(true);
    expect(allStatements.some(s => s.startsWith('Определите количество файлов'))).toBe(true);
    expect(allStatements.some(s => s.startsWith('Найдите число файлов'))).toBe(true);

    // All 3 verbs (finite or participle)
    expect(allStatements.some(s => /содерж/i.test(s))).toBe(true);
    expect(allStatements.some(s => /хран/i.test(s))).toBe(true);
    expect(allStatements.some(s => /наход/i.test(s))).toBe(true);

    // All condition types for each level appear across 200 seeds
    for (const level of [1, 2, 3] as Difficulty[]) {
      const seenTypes = new Set(dataByLevel[level].map(d => d.questionType));
      for (const expectedType of TASK12_CONDITION_TYPES[level]) {
        expect(seenTypes.has(expectedType)).toBe(true);
      }
    }

    // Determinism check
    for (const level of [1, 2, 3] as Difficulty[]) {
      const a = task12.generate(level, makeRng(hashSeed(`determinism-${level}`))) as Task12Data;
      const b = task12.generate(level, makeRng(hashSeed(`determinism-${level}`))) as Task12Data;
      expect(a.statement).toBe(b.statement);
      expect(a.correctAnswer).toBe(b.correctAnswer);
      expect(a.files.length).toBe(b.files.length);
      expect(a.files.map(f => `${f.relPath}:${f.sizeBytes}`)).toEqual(
        b.files.map(f => `${f.relPath}:${f.sizeBytes}`)
      );

      expect(task12.check(a, a.correctAnswer)).toBe(true);
      expect(task12.check(a, `  ${a.correctAnswer}  `)).toBe(true);
      expect(task12.check(a, String(Number(a.correctAnswer) + 1))).toBe(false);
      expect(task12.check(a, '')).toBe(false);
      expect(task12.check(a, 'abc')).toBe(false);
      expect(task12.check(a, `${a.correctAnswer}.5`)).toBe(false);
    }
  });

  it('12. neutral roots: >= 8 roots and no genre/author stems or theme words', () => {
    expect(ROOT_DIRS_POOL.length).toBeGreaterThanOrEqual(8);
    const forbiddenWords = ['poetry', 'prose', 'drama', 'fiction', 'lit', 'book', 'text'];
    const stems: string[] = [];
    for (const [genre, authors] of Object.entries(GENRE_AUTHORS)) {
      for (const word of [genre, ...authors]) {
        const low = word.toLowerCase();
        const stripped = low.replace(
          /(ский|цкий|ова|ева|ика|ия|ая|ое|ие|ые|ий|ый|ой|ы|и|а|я|о|е|у|ю|ь|й)$/i,
          ''
        );
        stems.push(stripped.length >= 3 ? stripped : low);
      }
    }

    for (const root of ROOT_DIRS_POOL) {
      const low = root.toLowerCase();
      for (const fw of forbiddenWords) {
        expect(low.includes(fw)).toBe(false);
      }
      for (const stem of stems) {
        expect(low.includes(stem)).toBe(false);
      }
    }
  });

  it('13. in every folder of condition scope, non-matching files >= matching files and >= 4', () => {
    for (const level of [1, 2, 3] as Difficulty[]) {
      for (const data of dataByLevel[level]) {
        const spec = data.conditionSpec!;
        const targetSubPaths = new Set<string>();
        for (const s of data.subdirSummaries) {
          const probe = {
            name: 'probe',
            ext: 'txt',
            fullName: 'probe.txt',
            sizeBytes: 1024,
            genre: s.genre,
            author: s.author,
            relPath: `${s.path}/probe.txt`,
          };
          if (spec.clauses.some(cl => matchesScope(probe, cl.scope))) {
            targetSubPaths.add(s.path);
          }
        }
        expect(targetSubPaths.size).toBeGreaterThan(0);

        for (const folderPath of targetSubPaths) {
          const folderFiles = data.files.filter(f => `${f.genre}/${f.author}` === folderPath);
          const matchedHere = folderFiles.filter(f =>
            spec.clauses.some(cl => matchesClause(f, cl))
          ).length;
          const nonMatchedHere = folderFiles.length - matchedHere;
          expect(nonMatchedHere).toBeGreaterThanOrEqual(4);
          expect(nonMatchedHere).toBeGreaterThanOrEqual(matchedHere);
        }
      }
    }
  });

  it('14. hints & explanations: size hint contains "размер:", not_single uses subtraction, no "/" in hints/steps', () => {
    for (const level of [1, 2, 3] as Difficulty[]) {
      for (const data of dataByLevel[level]) {
        const spec = data.conditionSpec!;
        const hasAnySize = spec.clauses.some(c => c.filter.sizeMode !== 'none');
        if (hasAnySize) {
          expect(data.hintText).toContain('размер:');
        }
        expect(data.hintText).not.toContain('/');
        for (const step of data.explanationSteps) {
          expect(step).not.toContain('/');
        }

        const hasNotSingle = spec.clauses.some(c => c.filter.extMode === 'not_single');
        if (hasNotSingle) {
          const stepsJoined = data.explanationSteps.join(' ');
          expect(stepsJoined).toMatch(/строк[аеи] состояния|Ctrl\+A/i);
          expect(stepsJoined).toMatch(/Вычтите|разности/i);
        }
      }
    }
  });

  it('15. forced regeneration: checkSpecNecessity rejects redundant spec, increments regenerationAttempts, and triggers fallback', () => {
    const rng = makeRng(hashSeed('forced-regen-test'));
    const subdirs = [
      { genre: 'Проза', author: 'Чехов', path: 'Проза/Чехов' },
      { genre: 'Поэзия', author: 'Пушкин', path: 'Поэзия/Пушкин' },
    ];

    // 1) Прямая проверка отклонения заведомо ненужного условия (только подходящие файлы, без дистракторов и фейков)
    const redundantSpec: Task12ConditionSpec = {
      conditionType: 'l1_single_author_ext',
      isSum: false,
      clauses: [
        {
          scope: { kind: 'single_author', genre: 'Проза', author: 'Чехов' },
          filter: { extMode: 'single', exts: ['txt'], sizeMode: 'none' },
        },
      ],
    };
    const badFiles = [
      {
        name: 'only',
        ext: 'txt',
        fullName: 'only.txt',
        sizeBytes: 2048,
        genre: 'Проза',
        author: 'Чехов',
        relPath: 'Проза/Чехов/only.txt',
      },
    ];
    expect(checkSpecNecessity(badFiles, subdirs, redundantSpec, 1)).toBe(false);

    // 2) Принудительная подача заведомо ненужного условия (scope = all_except_author без лишних файлов в исключённой папке? —
    // лучше всего: two_genres_of_three с несуществующим жанром 'НесуществующийЖанр', что гарантированно даст 0 совпадений и провал checkSpecNecessity)
    const impossibleSpec: Task12ConditionSpec = {
      conditionType: 'l2_two_genres_of_three',
      isSum: false,
      clauses: [
        {
          scope: { kind: 'genre', genre: 'НесуществующийЖанр' },
          filter: { extMode: 'single', exts: ['txt'], sizeMode: 'none' },
        },
      ],
    };

    // Первые 4 попытки — невозможная спецификация, на 5-й — валидная
    const validSpec: Task12ConditionSpec = {
      conditionType: 'l1_root_ext',
      isSum: false,
      clauses: [
        {
          scope: { kind: 'root' },
          filter: { extMode: 'single', exts: ['txt'], sizeMode: 'none' },
        },
      ],
    };
    const partialRetryData = generateTask12Data(1, makeRng(hashSeed('forced-partial')), {
      buildSpecOverride: (attempt) => (attempt < 4 ? impossibleSpec : validSpec),
    });
    expect(partialRetryData.regenerationAttempts).toBe(4);
    expect(partialRetryData.questionType).toBe('l1_root_ext');
    expect(Number(partialRetryData.correctAnswer)).toBeGreaterThan(0);

    // Все 50 попыток — заведомо ненужная спецификация => срабатывает запасной шаблон (fallback)
    const fallbackData = generateTask12Data(2, rng, {
      buildSpecOverride: () => impossibleSpec,
    });
    expect(fallbackData.regenerationAttempts).toBe(50);
    expect(fallbackData.questionType).toBe('l2_ext_in_scope');
    expect(Number(fallbackData.correctAnswer)).toBeGreaterThanOrEqual(TASK12_L2_MIN_ANSWER);
    const fbSubdirs = fallbackData.subdirSummaries.map(s => ({ genre: s.genre, author: s.author, path: s.path }));
    expect(checkSpecNecessity(fallbackData.files, fbSubdirs, fallbackData.conditionSpec!, 2)).toBe(true);
  });

  it('16. subfolder balance, <= 40% target area share, near distractors >= 2, non-matched >= 5, outside filter matches', () => {
    for (const level of [1, 2, 3] as Difficulty[]) {
      const minRequired = level === 1 ? 4 : 5;
      for (const data of dataByLevel[level]) {
        const spec = data.conditionSpec!;
        const targetSubPaths = new Set<string>();
        for (const s of data.subdirSummaries) {
          const probe = {
            name: 'probe',
            ext: 'txt',
            fullName: 'probe.txt',
            sizeBytes: 1024,
            genre: s.genre,
            author: s.author,
            relPath: `${s.path}/probe.txt`,
          };
          if (spec.clauses.some(cl => matchesScope(probe, cl.scope))) {
            targetSubPaths.add(s.path);
          }
        }

        const counts = data.subdirSummaries.map(s => s.totalFiles);
        const minCount = Math.min(...counts);
        const maxCount = Math.max(...counts);
        expect(minCount).toBeGreaterThanOrEqual(minRequired);
        expect(maxCount).toBeLessThanOrEqual(2 * minCount);

        const isRootWide = spec.clauses.some(
          cl => cl.scope.kind === 'root' || cl.scope.kind === 'all_except_author'
        );
        const targetAreaFiles = data.files.filter(f => targetSubPaths.has(`${f.genre}/${f.author}`));
        if (!isRootWide) {
          expect(targetAreaFiles.length / data.files.length).toBeLessThanOrEqual(0.4);
        }

        const targetNonMatched = targetAreaFiles.filter(
          f => !spec.clauses.some(cl => matchesClause(f, cl))
        );
        expect(targetNonMatched.length).toBeGreaterThanOrEqual(5);
        const nearCount = targetNonMatched.filter(f =>
          spec.clauses.some(cl => isNearDistractorForClause(f, cl, data.files))
        ).length;
        expect(nearCount).toBeGreaterThanOrEqual(2);
        if (level === 1) {
          expect(nearCount).toBeLessThanOrEqual(Math.floor(targetNonMatched.length * 0.5));
        }

        if (targetSubPaths.size < data.subdirSummaries.length) {
          const outsideFiles = data.files.filter(f => !targetSubPaths.has(`${f.genre}/${f.author}`));
          const outsideMatches = outsideFiles.filter(f =>
            spec.clauses.some(cl => matchesFilter(f, cl.filter))
          ).length;
          expect(outsideMatches).toBeGreaterThanOrEqual(level === 1 || level === 2 ? 3 : 1);
          if (level === 1) {
            expect(outsideMatches).toBeLessThanOrEqual(6);
          }
        }
      }
    }
  });

  it('17. L2 excludes l2_genre_full and keeps l2_ext_in_scope <= 5% over 200 seeds', () => {
    expect(TASK12_CONDITION_TYPES[2]).not.toContain('l2_genre_full');
    const l2Types = dataByLevel[2].map(d => d.questionType);
    expect(l2Types.includes('l2_genre_full')).toBe(false);
    const l2ExtInScopeCount = l2Types.filter(t => t === 'l2_ext_in_scope').length;
    expect(l2ExtInScopeCount).toBeLessThanOrEqual(Math.floor(SEEDS_COUNT * 0.05));
  });

  it('18. htm/html rule: if htm is in condition, zero .html files in archive; if target is html, .htm serves as distractor', () => {
    expect(
      TASK12_EXTENSION_EXCLUSION_RULES.some(
        r => r.whenConditionUsesExt === 'htm' && r.forbidInArchiveExts.includes('html')
      )
    ).toBe(true);

    for (const level of [1, 2, 3] as Difficulty[]) {
      let htmlTargetSeeds = 0;
      let htmDistractorWhenHtmlTarget = 0;

      for (const data of dataByLevel[level]) {
        const spec = data.conditionSpec!;
        const forbidden = getForbiddenArchiveExts(spec);
        const htmInCondition = spec.clauses.some(cl =>
          cl.filter.exts.some(e => e.toLowerCase() === 'htm')
        );
        if (htmInCondition) {
          expect(forbidden.has('html')).toBe(true);
          expect(data.files.some(f => f.ext.toLowerCase() === 'html')).toBe(false);
        }

        const htmlIsTarget =
          !htmInCondition &&
          spec.clauses.some(
            cl =>
              cl.filter.extMode !== 'not_single' &&
              cl.filter.exts.some(e => e.toLowerCase() === 'html')
          );
        if (htmlIsTarget) {
          htmlTargetSeeds++;
          const hasHtmTrap = data.files.some(
            f =>
              f.ext.toLowerCase() === 'htm' &&
              spec.clauses.some(cl => matchesScope(f, cl.scope) && !matchesClause(f, cl))
          );
          if (hasHtmTrap) htmDistractorWhenHtmlTarget++;
        }
      }

      expect(htmlTargetSeeds).toBeGreaterThan(0);
      expect(htmDistractorWhenHtmlTarget).toBeGreaterThan(0);
    }
  });

  it('19. L1 outside matches vary across 3..6 and L1 near distractors include same-root and jpg/jpeg traps', () => {
    const outsideCountsSeen = new Set<number>();
    let sameRootSeeds = 0;
    let jpgJpegPairSeeds = 0;

    for (const data of dataByLevel[1]) {
      const spec = data.conditionSpec!;
      const cl = spec.clauses[0];
      const targetSubPaths = new Set<string>();
      for (const s of data.subdirSummaries) {
        const probe = {
          name: 'probe',
          ext: 'txt',
          fullName: 'probe.txt',
          sizeBytes: 1024,
          genre: s.genre,
          author: s.author,
          relPath: `${s.path}/probe.txt`,
        };
        if (matchesScope(probe, cl.scope)) targetSubPaths.add(s.path);
      }

      if (targetSubPaths.size < data.subdirSummaries.length) {
        const outsideMatches = data.files.filter(
          f => !targetSubPaths.has(`${f.genre}/${f.author}`) && matchesFilter(f, cl.filter)
        ).length;
        expect(outsideMatches).toBeGreaterThanOrEqual(3);
        expect(outsideMatches).toBeLessThanOrEqual(6);
        outsideCountsSeen.add(outsideMatches);
      }

      const targetFiles = data.files.filter(f => targetSubPaths.has(`${f.genre}/${f.author}`));
      const matchingRoots = new Set(
        targetFiles.filter(f => matchesClause(f, cl)).map(f => extractNameRoot(f.name))
      );
      const hasSameRootTrap = targetFiles.some(
        f => !matchesClause(f, cl) && matchingRoots.has(extractNameRoot(f.name))
      );
      if (hasSameRootTrap) sameRootSeeds++;

      const targetExt = cl.filter.exts[0]?.toLowerCase();
      if (targetExt === 'jpg' || targetExt === 'jpeg') {
        const peerExt = targetExt === 'jpg' ? 'jpeg' : 'jpg';
        const hasPairTrap = targetFiles.some(f => f.ext.toLowerCase() === peerExt);
        expect(hasPairTrap).toBe(true);
        jpgJpegPairSeeds++;
      }
    }

    expect(outsideCountsSeen.size).toBeGreaterThanOrEqual(3);
    expect(sameRootSeeds).toBeGreaterThan(SEEDS_COUNT * 0.8);
    expect(jpgJpegPairSeeds).toBeGreaterThan(0);
  });

  it('20. filenames have no service prefixes and shuffled target suffix numbers avoid 01..K (<10% seeds)', () => {
    const forbiddenNameWordRe = /(?:^|_)(?:near|noise|large|small|boundary|doc1|doc2|item|exact|twin|other_size|alt)(?:_|$)/i;
    const violations: string[] = [];

    for (const level of [1, 2, 3] as Difficulty[]) {
      let consecutiveRangeSeeds = 0;

      for (const data of dataByLevel[level]) {
        const spec = data.conditionSpec!;
        const targetNums: number[] = [];

        for (const f of data.files) {
          if (forbiddenNameWordRe.test(f.name) || forbiddenNameWordRe.test(f.fullName)) {
            violations.push(`L${level}: forbidden word in ${f.fullName}`);
          }
          if (spec.clauses.some(cl => matchesClause(f, cl))) {
            const m = f.name.match(/_(\d+)$/);
            if (!m) {
              violations.push(`L${level}: missing numeric suffix on ${f.fullName}`);
            } else {
              targetNums.push(Number(m[1]));
            }
          }
        }

        targetNums.sort((a, b) => a - b);
        const isContiguousFromOne =
          targetNums.length > 0 && targetNums.every((n, idx) => n === idx + 1);
        if (isContiguousFromOne) consecutiveRangeSeeds++;
      }

      expect(consecutiveRangeSeeds / SEEDS_COUNT).toBeLessThan(0.1);
    }

    expect(violations).toEqual([]);
  });

  it('21. answer diversity across 200 seeds: top share <= 12% per level, distinct >= 10/15/18, L1 folder counts 1..7', () => {
    const minDistinctByLevel: Record<Difficulty, number> = { 1: 10, 2: 15, 3: 18 };
    const seenL1PerSubCounts = new Set<number>();

    for (const level of [1, 2, 3] as Difficulty[]) {
      const freq = new Map<number, number>();
      for (const data of dataByLevel[level]) {
        const ans = Number(data.correctAnswer);
        freq.set(ans, (freq.get(ans) || 0) + 1);
        if (level === 1) {
          expect(ans).toBeGreaterThanOrEqual(2);
          expect(ans).toBeLessThanOrEqual(18);
          for (const sub of data.subdirSummaries) {
            if (sub.matchingFiles > 0) {
              expect(sub.matchingFiles).toBeGreaterThanOrEqual(1);
              expect(sub.matchingFiles).toBeLessThanOrEqual(7);
              seenL1PerSubCounts.add(sub.matchingFiles);
            }
          }
        } else if (level === 2) {
          expect(ans).toBeGreaterThanOrEqual(20);
          expect(ans).toBeLessThanOrEqual(45);
        } else {
          expect(ans).toBeGreaterThanOrEqual(8);
          expect(ans).toBeLessThanOrEqual(40);
        }
      }

      const topCount = Math.max(...freq.values());
      expect(topCount / SEEDS_COUNT).toBeLessThanOrEqual(0.12);
      expect(freq.size).toBeGreaterThanOrEqual(minDistinctByLevel[level]);
    }

    expect(seenL1PerSubCounts.size).toBeGreaterThanOrEqual(5);
  });

  it('22. L2 and L3 outside filter matches vary across 4..9 on regular conditions', () => {
    for (const level of [2, 3] as Difficulty[]) {
      const regularCountsSeen = new Set<number>();
      for (const data of dataByLevel[level]) {
        const spec = data.conditionSpec!;
        const targetSubPaths = new Set<string>();
        for (const s of data.subdirSummaries) {
          const probe = {
            name: 'probe',
            ext: 'txt',
            fullName: 'probe.txt',
            sizeBytes: 1024,
            genre: s.genre,
            author: s.author,
            relPath: `${s.path}/probe.txt`,
          };
          if (spec.clauses.some(cl => matchesScope(probe, cl.scope))) {
            targetSubPaths.add(s.path);
          }
        }
        if (targetSubPaths.size >= data.subdirSummaries.length) continue;

        const isAllExcept = spec.clauses.some(cl => cl.scope.kind === 'all_except_author');
        const isSizeOnlySmallCap = spec.clauses.some(
          cl =>
            cl.filter.extMode === 'any' &&
            cl.filter.sizeMode === 'compare' &&
            cl.filter.size &&
            (cl.filter.size.comparison === 'less' || cl.filter.size.comparison === 'at_most')
        );
        if (isAllExcept || isSizeOnlySmallCap) continue;

        const outsideFiles = data.files.filter(f => !targetSubPaths.has(`${f.genre}/${f.author}`));
        const outsideMatches = outsideFiles.filter(f =>
          spec.clauses.some(cl => matchesFilter(f, cl.filter))
        ).length;
        expect(outsideMatches).toBeGreaterThanOrEqual(4);
        expect(outsideMatches).toBeLessThanOrEqual(9);
        regularCountsSeen.add(outsideMatches);
      }
      expect(regularCountsSeen.size).toBeGreaterThanOrEqual(4);
    }
  });

  it('23. l2_ext_one_other_many has <= 2 areas per group and <= 2 "и" between areas of one group', () => {
    let checked = 0;
    for (const data of dataByLevel[2]) {
      if (data.questionType !== 'l2_ext_one_other_many') continue;
      checked++;
      const spec = data.conditionSpec!;
      for (const cl of spec.clauses) {
        if (cl.scope.kind === 'multi_authors' && cl.scope.authorEntries) {
          expect(cl.scope.authorEntries.length).toBeLessThanOrEqual(2);
        }
      }

      // Inspect each clause's scope segment in statement
      const parts = data.statement.split(/\s+и\s+файлов\s+/);
      for (const part of parts) {
        const clean = part.replace(/^.*?(?:содерж\S*|хран\S*|наход\S*|—)\s+/, '');
        const conjMatches = clean.match(/\s+и\s+/g) || [];
        expect(conjMatches.length).toBeLessThanOrEqual(2);
      }
      expect(data.statement).not.toMatch(/\s+и\s+[^?.,]+?\s+и\s+[^?.,]+?\s+и\s+/);
    }
    expect(checked).toBeGreaterThan(0);
  });
});
