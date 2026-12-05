/**
 * `npm run brand` writes every listed package's logo colorways and favicon from its master, and each composed
 * image from its recipe (IMG-8a), and `npm run check:brand` writes nothing and fails when a committed built file
 * differs from what the build makes, is missing, or is not made by the build (brand-assets spec, BUILD-1 to
 * BUILD-5), or when a social preview's PNG was rendered from an older SVG (IMG-11).
 * Both stop before writing anything when a master and its package's colors disagree (BUILD-8), or when
 * a color the build writes or a part uses is not in the palette (BUILD-10).
 * docs/brand/README.md says when to run which.
 */
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  buildPackage,
  builtFoldersOf,
  checkBrand,
  masterPathOf,
  paletteProblems,
  parseMaster,
  parsePart,
} from './brand/build.mjs';
import { composeRecipe, previewProblems, recipePaletteProblems } from './brand/compose.mjs';
import { PACKAGES, PALETTE } from './brand/packages.mjs';
import { RECIPES } from './brand/recipes.mjs';

/** docs/brand, where the masters live and the build writes. */
const BRAND = fileURLToPath(new URL('../docs/brand/', import.meta.url));

/** The family's own built folder, for the images both packages share (IMG-8a, IMG-13). */
const FAMILY_FOLDER = 'family/illustrations';

/** Whether this run only checks. */
const CHECK = process.argv.includes('--check');

/** The name every printed line starts with. */
const NAME = CHECK ? 'check:brand' : 'brand';

/**
 * Whether an error is a missing file or folder.
 *
 * @param {unknown} error - What was thrown.
 * @returns {boolean} True for ENOENT.
 */
const isMissing = (error) => {
  return error instanceof Error && 'code' in error && error.code === 'ENOENT';
};

/**
 * An error's message.
 *
 * @param {unknown} error - What was thrown.
 * @returns {string} Its message, or it as text.
 */
const messageOf = (error) => {
  return error instanceof Error ? error.message : String(error);
};

/**
 * Reads every file in one built folder.
 *
 * @param {string} folder - The folder, under docs/brand.
 * @returns {Promise<[string, string][]>} Each file's path under docs/brand and its text; none when the folder
 * is missing.
 */
const readFolder = async (folder) => {
  /** @type {string[]} */
  let names;

  try {
    names = (await readdir(join(BRAND, folder), { withFileTypes: true }))
      .filter((entry) => {
        return entry.isFile();
      })
      .map((entry) => {
        return entry.name;
      });
  } catch (error) {
    if (isMissing(error)) {
      return [];
    }

    throw error;
  }

  return Promise.all(
    names.map(async (name) => {
      /** @type {[string, string]} */
      const entry = [`${folder}/${name}`, await readFile(join(BRAND, folder, name), 'utf8')];

      return entry;
    })
  );
};

/**
 * Reads every file in the built folders of every listed package, and in the family's.
 *
 * @returns {Promise<Map<string, string>>} Each file's text, by its path under docs/brand.
 */
const readBuilt = async () => {
  const folders = [
    ...PACKAGES.flatMap((brandPackage) => {
      return builtFoldersOf(brandPackage);
    }),
    FAMILY_FOLDER,
  ];

  return new Map((await Promise.all(folders.map(readFolder))).flat());
};

/**
 * Reads every part, in the shared `parts/` folder and in each listed package's (IMG-9).
 *
 * @returns {Promise<Map<string, import('./brand/build.mjs').Master>>} Each part, by its path under docs/brand.
 * @throws {Error} When a part can't be read; the message starts with the part's path.
 */
const readParts = async () => {
  const folders = [
    'parts',
    ...PACKAGES.map((brandPackage) => {
      return `${brandPackage.folder}/parts`;
    }),
  ];
  const files = (await Promise.all(folders.map(readFolder))).flat();

  return new Map(
    files.map(([path, text]) => {
      try {
        return [path, parsePart(text)];
      } catch (error) {
        throw new Error(`docs/brand/${path}: ${messageOf(error)}`, { cause: error });
      }
    })
  );
};

/**
 * Builds every listed package's files, and every recipe's image, in memory.
 *
 * @param {ReadonlyMap<string, import('./brand/build.mjs').Master>} parts - Each part, by its path under
 * docs/brand.
 * @returns {Promise<Map<string, string>>} Each file's text, by its path under docs/brand.
 * @throws {Error} When a master can't be read or disagrees with its package's colors, the message starting
 * with the master's path; or when a recipe names a package, part or role that isn't there, the message
 * naming the recipe's image.
 */
const buildAll = async (parts) => {
  /** @type {Map<string, import('./brand/compose.mjs').RecipeLogo>} */
  const logos = new Map();
  const files = await Promise.all(
    PACKAGES.map(async (brandPackage) => {
      const master = `docs/brand/${masterPathOf(brandPackage)}`;

      try {
        const text = await readFile(join(BRAND, masterPathOf(brandPackage)), 'utf8');
        const logoFiles = [...buildPackage(brandPackage, text)];

        logos.set(brandPackage.folder, { colors: brandPackage.light, master: parseMaster(text) });

        return logoFiles;
      } catch (error) {
        throw new Error(`${master}: ${messageOf(error)}`, { cause: error });
      }
    })
  );
  const built = new Map(files.flat());

  for (const recipe of RECIPES) {
    try {
      built.set(recipe.file, composeRecipe(recipe, { logos, parts }));
    } catch (error) {
      throw new Error(`the recipe for docs/brand/${recipe.file}: ${messageOf(error)}`, { cause: error });
    }
  }

  return built;
};

/**
 * Builds or checks.
 *
 * @returns {Promise<number>} The exit code.
 */
const run = async () => {
  if (PACKAGES.length === 0) {
    process.stdout.write(`${NAME}: no packages are listed in scripts/brand/packages.mjs yet\n`);

    return 0;
  }

  /** @type {Map<string, string>} */
  let built;
  /** @type {string[]} */
  let offPalette;

  try {
    const parts = await readParts();

    built = await buildAll(parts);
    offPalette = [...paletteProblems(PALETTE, PACKAGES, parts), ...recipePaletteProblems(PALETTE, RECIPES)];
  } catch (error) {
    process.stderr.write(`${NAME}: ${messageOf(error)}\n`);

    return 1;
  }

  for (const problem of offPalette) {
    process.stderr.write(`${NAME}: ${problem}\n`);
  }

  if (offPalette.length > 0) {
    return 1;
  }

  if (CHECK) {
    const problems = [...checkBrand(built, await readBuilt()), ...previewProblems(RECIPES, built)];

    for (const problem of problems) {
      process.stderr.write(`${NAME}: ${problem}\n`);
    }

    if (problems.length > 0) {
      return 1;
    }

    process.stdout.write(`${NAME}: all ${built.size} built files match their masters and recipes\n`);

    return 0;
  }

  await Promise.all(
    [...built].map(async ([path, text]) => {
      await mkdir(dirname(join(BRAND, path)), { recursive: true });
      await writeFile(join(BRAND, path), text);
    })
  );

  // Write mode only warns about stray files and stale social previews, and still exits 0; `check:brand` fails on them.
  for (const problem of [...checkBrand(built, await readBuilt()), ...previewProblems(RECIPES, built)]) {
    process.stderr.write(`${NAME}: ${problem}\n`);
  }

  process.stdout.write(`${NAME}: wrote ${built.size} files under docs/brand\n`);

  return 0;
};

process.exitCode = await run();
