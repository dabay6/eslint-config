# Brand tooling: the Stitch scripts, the logo build and its check: implementation plan

**Goal:** Build everything the brand's images are made with, before any image exists: the Stitch scripts
and prompts, the logo build with its check in CI, and the brand's notice and how-to.

**Architecture:** The Stitch side is three PowerShell scripts under `.stitch/`, ported from the earlier
setup and made to serve both packages, driven by `.stitch.json` and Markdown prompts. The logo build is a
pure engine (`scripts/brand/build.mjs`) that turns one SVG master and a package's color tables into
its logo files and favicon, a list of packages (`scripts/brand/packages.mjs`), and a thin command-line
wrapper (`scripts/brand.mjs`) that reads and writes `docs/brand/`, in the shape of
`scripts/typegen.mjs`. The package list starts empty: a package is added, with its colors, by the second
plan, once its master has been traced.

**Spec:** docs/specs/2026-11-09-brand-assets-design.md

**Implements:** FAM-2, STI-1, STI-1a, STI-1b, STI-1c, STI-2, STI-3, STI-4, BUILD-1 to BUILD-5, BUILD-7, BUILD-8, DOC-2

## Global constraints

- The build and the check use only Node's standard library, with no new dependency, and pass on
  `ubuntu-latest` (BUILD-4).
- `package.json` scripts are named `brand` and `check:brand` (BUILD-2), and `check:brand` runs as its own
  CI step in a job the `ci` job needs, never inside `npm run lint` (BUILD-3).
- The Stitch CLI is `@google/stitch` at `0.12.1` (Terms). The scripts run on Windows only, with
  PowerShell 7 (STI-4).
- The OAuth token is only ever sent to `https://stitch.googleapis.com` (STI-1).
- Screen titles start with `ESL`, `BIO` or `FAM` (FAM-2).
- No committed file names a computer's host name or a repository outside this organization (DOC-4).

## The decisions I make

- **Two plans.** This plan builds the tooling. The masters, the color tables in `packages.mjs`, the built
  files, the Stitch originals, the brand README's palette and file table, the trace scripts (BUILD-6) and
  the root README's logo (DOC-3) come in a second plan, written once the logos are drafted and traced.
  Their colors and roles can't be written before then. Until then, `PACKAGES` is empty and
  `check:brand` passes with a line saying so.
- **The build reads the master's own `viewBox`** instead of fixing one, because each package's trace
  makes its own. Each logo file is drawn 1024 wide, and its height follows the master's aspect ratio.
- **File names.** A package entry names its subtree (`folder`) and the first word of its files
  (`mark`): the master is `<folder>/source/<mark>-mark.svg`, the logos are
  `<folder>/logo/<mark>-mark-{light,dark,mono-black,mono-white,mono-currentcolor}.svg`, and the favicon is
  `<folder>/icons/favicon.svg`. The mask id is `<folder>-<colorway>`, such as
  `eslint-config-mono-black` (BUILD-7).
- **The favicon** is a 64-unit square: a ground rectangle, then the dark colorway scaled to the entry's
  `faviconWidth` and centered.
- **The test imports the engine through `package.json` `imports` (`#scripts/*`)**, not a `../`
  path, and `tsconfig.json` gains `allowJs` so the test's typecheck reads the engine's JSDoc types.
  `checkJs` stays off, so no existing `.mjs` file starts being typechecked.
- **The full-size image.** `generate.ps1` saves `image.jpg` from the `<img>` in the screen's HTML, with
  `=s0` appended for full size, as the earlier setup's `images.ps1` did. That link isn't on
  `stitch.googleapis.com`, and it is fetched **without** the token. So the host check guards exactly the
  requests that carry the token, which is what STI-1 protects. A screen whose HTML has no image fails at
  that step (STI-1c).
- **Kinds.** `generate.ps1` keeps only `mark` (one image of a logo on a plain square ground, the trace's
  input) and `card` (one image filling a 1280 × 640 frame). The earlier setup's desktop, terminal and art
  kinds, their checks and Edge are dropped.
- **`generate.ps1` refuses a promoted title** by listing the main project before it generates
  (STI-1b). So the main project's id must be in `.stitch.json` before anything is generated; until then,
  every script stops with a message pointing at the brand README.
- **`images.ps1` makes every derived image**, including the dark logos (a recolor-only `mark` variant) and
  the scenes (a `card` variant of the light logo). Each frame carries its own kind, range and aspects. The
  two light logos come from prompts alone, through `generate.ps1` directly, as the brand README shows.
- **The provisional palette in `brand.md`.** The prompt starts the family on deep pine green, moss,
  terracotta, warm cream, charcoal and one saturated accent for the glove (mustard yellow). PAL-1 settles
  the real palette while the logos are drafted, and the second plan writes it into the prompt and the
  README.
- **`.stitch.json` starts with empty ids.** The owner creates the two projects (FAM-1a) and fills in the
  ids, and each base's id as it is made, during the art phase. Those edits are committed with the
  second plan.

## Review focus

- **A master with a `<path>` written over several lines, or with single-quoted attributes.** The engine's
  pattern reads one `<path ...>` element at a time, attributes double-quoted, which is how vtracer writes
  them. A hand-edited master that breaks that would fail as "no data-role". Pinned by the test
  `a path with no data-role` in Task 1. A multi-line element still matches, because `[^>]*` crosses lines.
- **The check on a Windows checkout.** `.gitattributes` forces LF, so the comparison is exact. No test runs
  on Windows. `check:brand` in CI on ubuntu is the pin (Task 2).
- **Floating-point noise in transforms.** Every computed number goes through `round` (six places).
  Pinned by the favicon test's exact `transform` string in Task 1.
- **`generate.ps1` on a screen with no `<img>`.** The script throws "no image in the screen". Nothing
  tests PowerShell here. The README's how-to says what each failure prints (Task 4).

### Task 1: The logo engine

**Implements:** BUILD-1, BUILD-7, BUILD-8

**Test:** `npx vitest run __tests__/brand-build.test.ts`

**Files:**
- Create: `scripts/brand/build.mjs`, `scripts/brand/packages.mjs`, `__tests__/brand-build.test.ts`
- Modify: `package.json` (an `imports` entry), `tsconfig.json` (`allowJs`), `.cspell/dabay6.txt` (new words)

**Interfaces:**
- Consumes: nothing.
- Produces: `buildPackage(brandPackage, masterText): Map<string, string>`, `parseMaster(svg)`,
  `checkBrand(built, onDisk): string[]`, `masterPathOf(brandPackage): string`,
  `builtFoldersOf(brandPackage): string[]`, the `BrandPackage` typedef, and `PACKAGES` (empty).

- [ ] **Step 1: Write the failing test**

```ts path=__tests__/brand-build.test.ts
import { describe, expect, test } from 'vitest';

import { buildPackage, builtFoldersOf, checkBrand, masterPathOf, parseMaster } from '#scripts/brand/build.mjs';
import { PACKAGES } from '#scripts/brand/packages.mjs';

/** A package entry for a two-role test mark: a tree, and a gap that is cut out of the one-color marks. */
const TEST_PACKAGE = {
  black: '#111111',
  cutouts: ['gap'],
  dark: { gap: '#222222', tree: '#EEEEEE' },
  faviconGround: '#333333',
  faviconWidth: 48,
  folder: 'test-config',
  light: { gap: '#444444', tree: '#555555' },
  mark: 'tree',
};

/** A master holding one path per attribute string, on the given viewBox. */
const masterOf = (paths: readonly string[], viewBox = '0 0 100 100'): string => {
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" width="1024" height="1024">`,
    ...paths.map((attributes) => {
      return `  <path ${attributes}/>`;
    }),
    '</svg>',
    '',
  ].join('\n');
};

/** The test mark's paths, as vtracer writes them, with a role added to each. */
const PATHS = [
  'data-role="tree" d="M0 0L10 10Z" transform="translate(1,2)" fill="#000000"',
  'data-role="gap" d="M5 5L6 6Z" fill="#000000"',
];

/** The test master. */
const MASTER = masterOf(PATHS);

describe('buildPackage', () => {
  const built = buildPackage(TEST_PACKAGE, MASTER);

  test('makes the five logo colorways and the favicon under the package folder', () => {
    expect(new Set(built.keys())).toEqual(
      new Set([
        'test-config/icons/favicon.svg',
        'test-config/logo/tree-mark-dark.svg',
        'test-config/logo/tree-mark-light.svg',
        'test-config/logo/tree-mark-mono-black.svg',
        'test-config/logo/tree-mark-mono-currentcolor.svg',
        'test-config/logo/tree-mark-mono-white.svg',
      ])
    );
  });

  test('colors each path by its role, on the master viewBox', () => {
    expect(built.get('test-config/logo/tree-mark-light.svg')).toBe(
      [
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="1024" height="1024">',
        '  <path d="M0 0L10 10Z" transform="translate(1,2)" fill="#555555"/>',
        '  <path d="M5 5L6 6Z" fill="#444444"/>',
        '</svg>',
        '',
      ].join('\n')
    );
    expect(built.get('test-config/logo/tree-mark-dark.svg')).toContain('fill="#EEEEEE"');
    expect(built.get('test-config/logo/tree-mark-dark.svg')).toContain('fill="#222222"');
  });

  test('keeps the master aspect ratio at 1024 wide', () => {
    const wide = buildPackage(TEST_PACKAGE, masterOf(PATHS, '0 0 200 100'));

    expect(wide.get('test-config/logo/tree-mark-light.svg')).toContain(
      'viewBox="0 0 200 100" width="1024" height="512"'
    );
  });

  test('cuts the cut-out roles out of the one-color marks, with a mask id unique to the file', () => {
    const black = built.get('test-config/logo/tree-mark-mono-black.svg') ?? '';

    expect(black).toContain(
      '<defs><mask id="test-config-mono-black" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100">'
    );
    expect(black).toContain('<path d="M0 0L10 10Z" transform="translate(1,2)" fill="white"/>');
    expect(black).toContain('<path d="M5 5L6 6Z" fill="black"/>');
    expect(black).toContain(
      '<rect x="0" y="0" width="100" height="100" fill="#111111" mask="url(#test-config-mono-black)"/>'
    );
    expect(built.get('test-config/logo/tree-mark-mono-white.svg')).toContain(
      'fill="#FFFFFF" mask="url(#test-config-mono-white)"'
    );
    expect(built.get('test-config/logo/tree-mark-mono-currentcolor.svg')).toContain(
      'fill="currentColor" mask="url(#test-config-mono-currentcolor)"'
    );
  });

  test('puts the dark mark on the favicon ground, centered at its width', () => {
    const favicon = built.get('test-config/icons/favicon.svg') ?? '';

    expect(favicon).toContain('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">');
    expect(favicon).toContain('<rect width="64" height="64" fill="#333333"/>');
    expect(favicon).toContain('<g transform="translate(8 8) scale(0.48) translate(0 0)">');
    expect(favicon).toContain('fill="#EEEEEE"');
  });
});

describe('buildPackage refuses a master and colors that disagree', () => {
  test('a path with no data-role', () => {
    expect(() => {
      return buildPackage(TEST_PACKAGE, masterOf(['d="M0 0Z"']));
    }).toThrow('path 1 of the master has no data-role');
  });

  test('a role with no color', () => {
    expect(() => {
      return buildPackage(TEST_PACKAGE, masterOf([...PATHS, 'data-role="pot" d="M1 1Z"']));
    }).toThrow('the light colors have no color for the role "pot"');
  });

  test('a color for a role the master does not have', () => {
    const extra = { ...TEST_PACKAGE, light: { ...TEST_PACKAGE.light, pot: '#666666' } };

    expect(() => {
      return buildPackage(extra, MASTER);
    }).toThrow('the light colors name the role "pot", which the master does not have');
  });

  test('a cut-out the master does not have', () => {
    expect(() => {
      return buildPackage({ ...TEST_PACKAGE, cutouts: ['pot'] }, MASTER);
    }).toThrow('the cut-outs name the role "pot", which the master does not have');
  });

  test('a master with no viewBox', () => {
    expect(() => {
      return parseMaster('<svg><path data-role="tree" d="M0 0Z"/></svg>');
    }).toThrow('the master has no viewBox on its <svg> element');
  });
});

describe('checkBrand', () => {
  const built = new Map([
    ['a/logo/x.svg', 'x'],
    ['a/logo/y.svg', 'y'],
  ]);

  test('passes when the built folders hold exactly what the build makes', () => {
    expect(checkBrand(built, new Map(built))).toEqual([]);
  });

  test('names a changed file, a missing file and a stray file', () => {
    const onDisk = new Map([
      ['a/logo/x.svg', 'edited'],
      ['a/logo/z.svg', 'z'],
    ]);

    expect(checkBrand(built, onDisk)).toEqual([
      'a/logo/x.svg: differs from what its master builds; run `npm run brand` (built files are never edited by hand)',
      'a/logo/y.svg: missing; run `npm run brand`',
      'a/logo/z.svg: not made by the build; remove it, or add it to the build',
    ]);
  });
});

describe('where a package lives', () => {
  test('its master and its built folders', () => {
    expect(masterPathOf(TEST_PACKAGE)).toBe('test-config/source/tree-mark.svg');
    expect(builtFoldersOf(TEST_PACKAGE)).toEqual(['test-config/icons', 'test-config/logo']);
  });

  test('no package is listed until its master is traced', () => {
    expect(PACKAGES).toEqual([]);
  });
});
```

```json edit path=package.json
<<<<<<< find
  "main": "./dist/index.js",
=======
  "imports": {
    "#scripts/*": "./scripts/*"
  },
  "main": "./dist/index.js",
>>>>>>> replace
```

```json edit path=tsconfig.json
<<<<<<< find
    "strict": true,
=======
    "strict": true,
    "allowJs": true,
>>>>>>> replace
```

The spell check now reads the code too, so the words this plan's files use, and the words already in the
files it edits, go into the project's word list:

```text edit path=.cspell/dabay6.txt
<<<<<<< find
BrickLog
commitlint
=======
BrickLog
codegraph
commitlint
currentcolor
>>>>>>> replace
<<<<<<< find
dabay6
generalises
gnu
=======
dabay6
dogfood
favicons
generalises
gnu
graphify
>>>>>>> replace
<<<<<<< find
jsonc
lockfile
=======
jsonc
LASTEXITCODE
lockfile
matrixed
>>>>>>> replace
<<<<<<< find
noEmit
npmrc
=======
noEmit
npmjs
npmrc
>>>>>>> replace
<<<<<<< find
vitest
webawesome
=======
vitest
vtracer
webawesome
worktrees
>>>>>>> replace
```

- [ ] **Step 2: Run it and see it fail**

```
npx vitest run __tests__/brand-build.test.ts
```

Expected: FAIL, because `#scripts/brand/build.mjs` does not exist.

- [ ] **Step 3: Write the engine and the empty package list**

```js path=scripts/brand/build.mjs
/**
 * Builds a package's logo colorways and favicon from its SVG master (brand-assets spec, BUILD-1,
 * BUILD-7 and BUILD-8). Each path of a master carries a `data-role`; a colorway is the same paths with
 * each role's color, and the favicon is the dark colorway on a square ground. Nothing here reads or
 * writes a file: scripts/brand.mjs does, so the output can be checked in memory.
 */

/** The width, in pixels, every logo file is drawn at. */
const LOGO_WIDTH = 1024;

/** The favicon's side, in its own units. */
const FAVICON_SIZE = 64;

/** The one-color white mark's color. */
const WHITE = '#FFFFFF';

/** Finds the viewBox of the master's root `<svg>` element. */
const VIEW_BOX_PATTERN = /<svg\b[^>]*\sviewBox="(?<box>[^"]+)"/u;

/** Finds each `<path>` element of the master. */
const PATH_PATTERN = /<path\b[^>]*>/gu;

/** Finds each double-quoted attribute of one element. */
const ATTRIBUTE_PATTERN = /\s(?<name>[A-Za-z-]+)="(?<value>[^"]*)"/gu;

/** Splits a viewBox into its four numbers. */
const VIEW_BOX_SEPARATOR = /[\s,]+/u;

/**
 * A package's mark, as the build makes it: where its files go, and each role's colors.
 *
 * @typedef {object} BrandPackage
 * @property {string} black - The one-color black mark's color: the palette's darkest.
 * @property {readonly string[]} cutouts - The roles left as holes in the one-color marks.
 * @property {Readonly<Record<string, string>>} dark - Each role's color on dark grounds.
 * @property {string} faviconGround - The favicon's ground: a palette color no dark role uses.
 * @property {number} faviconWidth - The mark's width on the 64-unit favicon, centered.
 * @property {string} folder - Its subtree under docs/brand, such as `eslint-config`.
 * @property {Readonly<Record<string, string>>} light - Each role's color on light grounds.
 * @property {string} mark - The first word of its file names, such as `bonsai`.
 */

/**
 * The area a master draws in: its viewBox.
 *
 * @typedef {object} ViewBox
 * @property {number} height - Its height.
 * @property {number} minX - Its left edge.
 * @property {number} minY - Its top edge.
 * @property {string} text - The viewBox as the master writes it.
 * @property {number} width - Its width.
 */

/**
 * A path of a master.
 *
 * @typedef {object} MarkPath
 * @property {string} drawing - Its `d`.
 * @property {string} role - Its `data-role`: what it draws.
 * @property {string} transform - Its `transform`, or empty when it has none.
 */

/**
 * A master, read.
 *
 * @typedef {object} Master
 * @property {ViewBox} box - The area it draws in.
 * @property {MarkPath[]} paths - Its paths, in drawing order.
 */

/**
 * Rounds a number to six places, so the SVGs hold no floating-point noise.
 *
 * @param {number} value - The number.
 * @returns {number} It, rounded.
 */
const round = (value) => {
  return Number(value.toFixed(6));
};

/**
 * Reads an element's attributes.
 *
 * @param {string} element - The element's opening tag.
 * @returns {Map<string, string>} Each attribute's value, by its name.
 */
const attributesOf = (element) => {
  /** @type {Map<string, string>} */
  const attributes = new Map();

  for (const match of element.matchAll(ATTRIBUTE_PATTERN)) {
    attributes.set(match.groups?.name ?? '', match.groups?.value ?? '');
  }

  return attributes;
};

/**
 * Reads a master's viewBox and paths.
 *
 * @param {string} svg - The master's text.
 * @returns {Master} Its viewBox and its paths.
 * @throws {Error} When it has no viewBox, a viewBox that isn't four numbers, no paths, or a path with no
 * `data-role` or `d`.
 */
export const parseMaster = (svg) => {
  const text = VIEW_BOX_PATTERN.exec(svg)?.groups?.box?.trim();

  if (text === undefined) {
    throw new Error('the master has no viewBox on its <svg> element');
  }

  const numbers = text.split(VIEW_BOX_SEPARATOR).map(Number);

  if (
    numbers.length !== 4 ||
    numbers.some((value) => {
      return Number.isNaN(value);
    })
  ) {
    throw new Error(`the master's viewBox "${text}" is not four numbers`);
  }

  const [minX = 0, minY = 0, width = 0, height = 0] = numbers;

  const paths = [...svg.matchAll(PATH_PATTERN)].map((match, index) => {
    const attributes = attributesOf(match[0]);
    const role = attributes.get('data-role');
    const drawing = attributes.get('d');

    if (!role) {
      throw new Error(`path ${index + 1} of the master has no data-role`);
    }

    if (!drawing) {
      throw new Error(`path ${index + 1} of the master has no d`);
    }

    return { drawing, role, transform: attributes.get('transform') ?? '' };
  });

  if (paths.length === 0) {
    throw new Error('the master has no paths');
  }

  return { box: { height, minX, minY, text, width }, paths };
};

/**
 * Checks that a package's colors and cut-outs name exactly the roles its master has (BUILD-8).
 *
 * @param {BrandPackage} brandPackage - The package.
 * @param {readonly MarkPath[]} paths - Its master's paths.
 * @throws {Error} Naming every role that has no color, and every color or cut-out naming a role the master
 * does not have.
 */
const checkRoles = (brandPackage, paths) => {
  const roles = new Set(
    paths.map((path) => {
      return path.role;
    })
  );
  /** @type {string[]} */
  const problems = [];

  for (const [name, table] of /** @type {const} */ ([
    ['light', brandPackage.light],
    ['dark', brandPackage.dark],
  ])) {
    for (const role of [...roles].toSorted()) {
      if (!Object.hasOwn(table, role)) {
        problems.push(`the ${name} colors have no color for the role "${role}"`);
      }
    }

    for (const role of Object.keys(table).toSorted()) {
      if (!roles.has(role)) {
        problems.push(`the ${name} colors name the role "${role}", which the master does not have`);
      }
    }
  }

  for (const role of brandPackage.cutouts) {
    if (!roles.has(role)) {
      problems.push(`the cut-outs name the role "${role}", which the master does not have`);
    }
  }

  if (problems.length > 0) {
    throw new Error(problems.join('; '));
  }
};

/**
 * One path, as a built file draws it.
 *
 * @param {MarkPath} path - The path.
 * @param {string} fill - Its color.
 * @param {string} indent - The spaces before it.
 * @returns {string} Its `<path>` line.
 */
const pathLine = (path, fill, indent) => {
  const transform = path.transform ? ` transform="${path.transform}"` : '';

  return `${indent}<path d="${path.drawing}"${transform} fill="${fill}"/>`;
};

/**
 * The mark's paths in one colorway.
 *
 * @param {readonly MarkPath[]} paths - The master's paths.
 * @param {Readonly<Record<string, string>>} colors - Each role's color.
 * @returns {string} One `<path>` line per path.
 */
const markBody = (paths, colors) => {
  return paths
    .map((path) => {
      return pathLine(path, colors[path.role] ?? '', '  ');
    })
    .join('\n');
};

/**
 * The one-color mark: a mask, white where the mark is solid and black where a cut-out is, over one
 * rectangle of the color (BUILD-7).
 *
 * @param {Master} master - The master.
 * @param {string} color - The mark's color, or `currentColor`.
 * @param {ReadonlySet<string>} cutouts - The roles left as holes.
 * @param {string} id - The mask's id, unique to the file.
 * @returns {string} The mask and the rectangle it shapes.
 */
const monoBody = ({ box, paths }, color, cutouts, id) => {
  const area = `x="${box.minX}" y="${box.minY}" width="${box.width}" height="${box.height}"`;

  return [
    `  <defs><mask id="${id}" maskUnits="userSpaceOnUse" ${area}>`,
    `    <rect ${area} fill="black"/>`,
    ...paths.map((path) => {
      return pathLine(path, cutouts.has(path.role) ? 'black' : 'white', '    ');
    }),
    '  </mask></defs>',
    `  <rect ${area} fill="${color}" mask="url(#${id})"/>`,
  ].join('\n');
};

/**
 * A logo file: a body on the master's viewBox, drawn 1024 wide.
 *
 * @param {ViewBox} box - The master's viewBox.
 * @param {string} body - What it draws.
 * @returns {string} The SVG.
 */
const logoSvg = (box, body) => {
  const height = round((LOGO_WIDTH * box.height) / box.width);

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box.text}" width="${LOGO_WIDTH}" height="${height}">`,
    body,
    '</svg>',
    '',
  ].join('\n');
};

/**
 * The favicon: a square ground, then the dark mark scaled to its width and centered.
 *
 * @param {ViewBox} box - The master's viewBox.
 * @param {string} body - The dark mark's paths.
 * @param {string} ground - The ground's color.
 * @param {number} width - The mark's width on the favicon.
 * @returns {string} The SVG.
 */
const faviconSvg = (box, body, ground, width) => {
  const scale = round(width / box.width);
  const left = round((FAVICON_SIZE - width) / 2);
  const top = round((FAVICON_SIZE - box.height * scale) / 2);
  const size = `width="${FAVICON_SIZE}" height="${FAVICON_SIZE}"`;

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${FAVICON_SIZE} ${FAVICON_SIZE}" ${size}>`,
    `  <rect ${size} fill="${ground}"/>`,
    `  <g transform="translate(${left} ${top}) scale(${scale}) translate(${round(-box.minX)} ${round(-box.minY)})">`,
    body,
    '  </g>',
    '</svg>',
    '',
  ].join('\n');
};

/**
 * Where a package's master is.
 *
 * @param {BrandPackage} brandPackage - The package.
 * @returns {string} Its path under docs/brand.
 */
export const masterPathOf = (brandPackage) => {
  return `${brandPackage.folder}/source/${brandPackage.mark}-mark.svg`;
};

/**
 * The folders the build writes for a package, and owns: `check:brand` reads every file in them.
 *
 * @param {BrandPackage} brandPackage - The package.
 * @returns {string[]} Each folder's path under docs/brand.
 */
export const builtFoldersOf = (brandPackage) => {
  return [`${brandPackage.folder}/icons`, `${brandPackage.folder}/logo`];
};

/**
 * Builds a package's five logo colorways and its favicon from its master.
 *
 * @param {BrandPackage} brandPackage - The package.
 * @param {string} masterText - Its master's text.
 * @returns {Map<string, string>} Each file's SVG text, by its path under docs/brand.
 * @throws {Error} When the master can't be read, or its roles and the package's colors disagree (BUILD-8).
 */
export const buildPackage = (brandPackage, masterText) => {
  const master = parseMaster(masterText);

  checkRoles(brandPackage, master.paths);

  const { folder, mark } = brandPackage;
  const cutouts = new Set(brandPackage.cutouts);
  const dark = markBody(master.paths, brandPackage.dark);
  const logo = `${folder}/logo/${mark}-mark`;

  /**
   * One one-color logo file.
   *
   * @param {string} color - Its color.
   * @param {string} colorway - Its colorway's name, which its file name and mask id end with.
   * @returns {string} The SVG.
   */
  const mono = (color, colorway) => {
    return logoSvg(master.box, monoBody(master, color, cutouts, `${folder}-${colorway}`));
  };

  const favicon = faviconSvg(master.box, dark, brandPackage.faviconGround, brandPackage.faviconWidth);

  return new Map([
    [`${folder}/icons/favicon.svg`, favicon],
    [`${logo}-dark.svg`, logoSvg(master.box, dark)],
    [`${logo}-light.svg`, logoSvg(master.box, markBody(master.paths, brandPackage.light))],
    [`${logo}-mono-black.svg`, mono(brandPackage.black, 'mono-black')],
    [`${logo}-mono-currentcolor.svg`, mono('currentColor', 'mono-currentcolor')],
    [`${logo}-mono-white.svg`, mono(WHITE, 'mono-white')],
  ]);
};

/**
 * Compares what the masters build with what the built folders hold (BUILD-5).
 *
 * @param {ReadonlyMap<string, string>} built - What the build made.
 * @param {ReadonlyMap<string, string>} onDisk - Every file in the built folders, by its path under docs/brand.
 * @returns {string[]} One line per problem, sorted; empty when they match.
 */
export const checkBrand = (built, onDisk) => {
  /** @type {string[]} */
  const problems = [];

  for (const [path, text] of built) {
    const found = onDisk.get(path);

    if (found === undefined) {
      problems.push(`${path}: missing; run \`npm run brand\``);
    } else if (found !== text) {
      problems.push(
        `${path}: differs from what its master builds; run \`npm run brand\` (built files are never edited by hand)`
      );
    }
  }

  for (const path of onDisk.keys()) {
    if (!built.has(path)) {
      problems.push(`${path}: not made by the build; remove it, or add it to the build`);
    }
  }

  return problems.toSorted();
};
```

```js path=scripts/brand/packages.mjs
/**
 * The packages whose marks the brand build makes (brand-assets spec, BUILD-1 and FAM-3a), one entry
 * each. A package is listed once its master is traced and its roles are assigned (BUILD-6), with a
 * color for every role in both colorways.
 *
 * @type {readonly import('./build.mjs').BrandPackage[]}
 */
export const PACKAGES = Object.freeze([]);
```

- [ ] **Step 4: Run it and see it pass**

```
npx vitest run __tests__/brand-build.test.ts
```

Expected: PASS, 14 tests.

- [ ] **Step 5: Typecheck and commit**

```
npm run typecheck
git add scripts/brand __tests__/brand-build.test.ts package.json tsconfig.json .cspell/dabay6.txt
git commit -m "feat(brand): build logo colorways and a favicon from a master"
```

Expected: the typecheck prints no errors, and the commit is made.

### Task 2: The command, its scripts and the CI step

**Implements:** BUILD-1, BUILD-2, BUILD-3, BUILD-4, BUILD-5

**Test:** `npx vitest run __tests__/brand-command.test.ts`

**Files:**
- Create: `scripts/brand.mjs`, `__tests__/brand-command.test.ts`
- Modify: `package.json` (two scripts), `.github/workflows/ci.yml` (one step)

**Interfaces:**
- Consumes: `buildPackage`, `builtFoldersOf`, `checkBrand`, `masterPathOf` and `PACKAGES` from Task 1.
- Produces: `npm run brand` and `npm run check:brand`, and the `check:brand` step in the `build` job.

- [ ] **Step 1: Write the failing test**

```ts path=__tests__/brand-command.test.ts
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';

/** The brand command. */
const COMMAND = fileURLToPath(new URL('../scripts/brand.mjs', import.meta.url));

describe('the brand command', () => {
  test('passes its check, saying so, while no package is listed', () => {
    const output = execFileSync(process.execPath, [COMMAND, '--check'], { encoding: 'utf8' });

    expect(output).toBe('check:brand: no packages are listed in scripts/brand/packages.mjs yet\n');
  });
});
```

- [ ] **Step 2: Run it and see it fail**

```
npx vitest run __tests__/brand-command.test.ts
```

Expected: FAIL, because `scripts/brand.mjs` does not exist.

- [ ] **Step 3: Write the command, its scripts and the CI step**

```js path=scripts/brand.mjs
/**
 * `npm run brand` writes every listed package's logo colorways and favicon from its master, and
 * `npm run check:brand` writes nothing and fails when a committed built file differs from what its
 * master builds, is missing, or is not made by the build (brand-assets spec, BUILD-1 to BUILD-5).
 * Both stop before writing anything when a master and its package's colors disagree (BUILD-8).
 * docs/brand/README.md says when to run which.
 */
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildPackage, builtFoldersOf, checkBrand, masterPathOf } from './brand/build.mjs';
import { PACKAGES } from './brand/packages.mjs';

/** docs/brand, where the masters live and the build writes. */
const BRAND = fileURLToPath(new URL('../docs/brand/', import.meta.url));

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
 * Reads every file in the built folders of every listed package.
 *
 * @returns {Promise<Map<string, string>>} Each file's text, by its path under docs/brand.
 */
const readBuilt = async () => {
  const folders = PACKAGES.flatMap((brandPackage) => {
    return builtFoldersOf(brandPackage);
  });

  return new Map((await Promise.all(folders.map(readFolder))).flat());
};

/**
 * Builds every listed package's files in memory.
 *
 * @returns {Promise<Map<string, string>>} Each file's text, by its path under docs/brand.
 * @throws {Error} When a master can't be read or disagrees with its package's colors; the message starts
 * with the master's path.
 */
const buildAll = async () => {
  const files = await Promise.all(
    PACKAGES.map(async (brandPackage) => {
      const master = `docs/brand/${masterPathOf(brandPackage)}`;

      try {
        return [...buildPackage(brandPackage, await readFile(join(BRAND, masterPathOf(brandPackage)), 'utf8'))];
      } catch (error) {
        throw new Error(`${master}: ${messageOf(error)}`, { cause: error });
      }
    })
  );

  return new Map(files.flat());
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

  try {
    built = await buildAll();
  } catch (error) {
    process.stderr.write(`${NAME}: ${messageOf(error)}\n`);

    return 1;
  }

  if (CHECK) {
    const problems = checkBrand(built, await readBuilt());

    for (const problem of problems) {
      process.stderr.write(`${NAME}: ${problem}\n`);
    }

    if (problems.length > 0) {
      return 1;
    }

    process.stdout.write(`${NAME}: all ${built.size} built files match their masters\n`);

    return 0;
  }

  await Promise.all(
    [...built].map(async ([path, text]) => {
      await mkdir(dirname(join(BRAND, path)), { recursive: true });
      await writeFile(join(BRAND, path), text);
    })
  );

  for (const problem of checkBrand(built, await readBuilt())) {
    process.stderr.write(`${NAME}: ${problem}\n`);
  }

  process.stdout.write(`${NAME}: wrote ${built.size} files under docs/brand\n`);

  return 0;
};

process.exitCode = await run();
```

```json edit path=package.json
<<<<<<< find
    "check:typegen": "node scripts/typegen.mjs --check",
=======
    "check:typegen": "node scripts/typegen.mjs --check",
    "brand": "node scripts/brand.mjs",
    "check:brand": "node scripts/brand.mjs --check",
>>>>>>> replace
```

```yaml edit path=.github/workflows/ci.yml
<<<<<<< find
      - run: npm run check:typegen
=======
      - run: npm run check:typegen
      # The committed logo files and favicons must match what their SVG masters
      # build; a hand edit to a built file, or a master changed without
      # `npm run brand`, fails here. It is not part of `npm run lint`.
      - run: npm run check:brand
>>>>>>> replace
```

- [ ] **Step 4: Run it and see it pass**

```
npx vitest run __tests__/brand-command.test.ts
npm run check:brand
```

Expected: the test passes, and the check prints
`check:brand: no packages are listed in scripts/brand/packages.mjs yet` and exits 0.

- [ ] **Step 5: Commit**

```
git add scripts/brand.mjs __tests__/brand-command.test.ts package.json .github/workflows/ci.yml
git commit -m "ci(brand): check the built logo files against their masters"
```

Expected: the commit is made.

### Task 3: The Stitch scripts, their configuration and the prompts

**Implements:** FAM-2, STI-1, STI-1a, STI-1b, STI-1c, STI-2, STI-3

**Files:**
- Create: `.stitch.json`, `.stitch/generate.ps1`, `.stitch/images.ps1`, `.stitch/promote.ps1`,
  `.stitch/prompts/base.md`, `.stitch/prompts/brand.md`, `.stitch/prompts/kinds/mark.md`,
  `.stitch/prompts/kinds/card.md`, and the screen prompts under `.stitch/prompts/screens/`
- Modify: `.gitignore`

**Interfaces:**
- Consumes: the Stitch CLI at `0.12.1`, signed in; `.stitch.json`'s ids, filled in by hand (FAM-1a).
- Produces: `generate.ps1 -Kind <mark|card> -Title <t> -Parts <p...> [-FromScreen <id> -Aspects <a...> -Range <r>]`,
  `images.ps1 -Frame <label...>`, `promote.ps1 -Title <t...> [-DryRun]`, each writing under
  `.stitch/out/<slug>/`.

- [ ] **Step 1: Ignore the Stitch output**

```text edit path=.gitignore
<<<<<<< find
*.log
=======
*.log
# Each Stitch run's prompt, response and images, and the promotion log (docs/brand/README.md).
.stitch/out/
>>>>>>> replace
```

- [ ] **Step 2: Write the configuration**

```json path=.stitch.json
{
  "project": "",
  "drafts": "",
  "bases": {
    "eslint-config": {},
    "biome-config": {}
  }
}
```

- [ ] **Step 3: Write the scripts**

```powershell path=.stitch/generate.ps1
#Requires -Version 7
<#
.SYNOPSIS
  Make one screen in the brand's Stitch drafts project, from prompt parts, or as a variant of a screen, and
  download it (brand-assets spec, STI-1).

.DESCRIPTION
  -Kind says what the screen is:
    mark  one image of a logo on a plain square ground: the input of the master's trace
    card  one image filling a 1280 x 640 frame: the scenes, the hero, the spots, the social preview

  Every title starts with ESL, BIO or FAM (FAM-2). A title the main project already holds is refused: a
  promoted screen is final, and its replacement gets a version suffix (STI-1b).

  Writes .stitch/out/<slug>/ (git-ignored): prompt.txt, response.json (written before any download),
  screen.html, screen.png and image.jpg, the full-size image. Stops at the first failure, naming the step
  (STI-1c). Runs on Windows only. The Stitch token is read from ~/.stitch/credentials.json and sent only to
  https://stitch.googleapis.com.

.EXAMPLE
  ./.stitch/generate.ps1 -Kind mark -Title 'ESL LIGHT Bonsai logo' -Parts base, brand, kinds/mark, screens/esl-light
#>
param(
  [Parameter(Mandatory)] [ValidateSet('mark', 'card')] [string] $Kind,
  [Parameter(Mandatory)] [ValidatePattern('^(ESL|BIO|FAM) ')] [string] $Title,
  [Parameter(Mandatory)] [string[]] $Parts,
  [hashtable] $Vars = @{},
  [string] $FromScreen,
  [string[]] $Aspects = @('LAYOUT', 'TEXT_CONTENT'),
  [ValidateSet('REFINE', 'EXPLORE', 'REIMAGINE')] [string] $Range = 'REFINE',
  [switch] $PromptOnly
)
$ErrorActionPreference = 'Stop'
$PSNativeCommandArgumentPassing = 'Standard'

# The only host the Stitch token may be sent to (STI-1).
$StitchHost = 'stitch.googleapis.com'

function Assert-StitchUrl([string] $Url) {
  $uri = $null
  if (-not [Uri]::TryCreate($Url, [UriKind]::Absolute, [ref] $uri) -or $uri.Scheme -ne 'https' -or $uri.Host -ne $StitchHost) {
    throw "Refusing to send the Stitch token to '$Url': only https://$StitchHost gets it."
  }
}

$config = Get-Content (Join-Path $PSScriptRoot '..\.stitch.json') -Raw | ConvertFrom-Json
if ($config.drafts -notmatch '^[0-9]+$') { throw "No drafts project id in .stitch.json's drafts; see docs/brand/README.md." }
if ($config.project -notmatch '^[0-9]+$') { throw "No main project id in .stitch.json's project; see docs/brand/README.md." }

$prompt = ($Parts | ForEach-Object {
    $path = Join-Path $PSScriptRoot "prompts\$_.md"
    if (-not (Test-Path $path)) { throw "No prompt part at $path" }
    (Get-Content $path -Raw).Trim()
  }) -join "`n`n"

$screenName = if ($FromScreen) { "$Title (refined)" } else { $Title }
$prompt = "SCREEN NAME: name this screen exactly `"$screenName`".`n`n$prompt"
foreach ($key in $Vars.Keys) { $prompt = $prompt.Replace("{{$key}}", $Vars[$key]) }
$left = [regex]::Matches($prompt, '\{\{([a-z0-9-]+)\}\}') | ForEach-Object { $_.Groups[1].Value } | Sort-Object -Unique
if ($left) { throw "Unfilled placeholders: $($left -join ', '). Pass them in -Vars." }

$slug = ($Title.ToLowerInvariant() -replace '[^a-z0-9]+', '-').Trim('-')
$out = Join-Path $PSScriptRoot "out\$slug"
New-Item -ItemType Directory -Force $out | Out-Null
Set-Content -Path "$out\prompt.txt" -Value $prompt -Encoding utf8NoBOM
if ($PromptOnly) { Write-Output "Prompt written to $out\prompt.txt"; return }

# A promoted screen is final (STI-1b).
$listed = stitch find screens --project $config.project --json --no-cache --limit 1000 2>$null | Out-String
if ($LASTEXITCODE -ne 0) { throw 'Step: listing the main project failed, so the title could not be checked. Run `stitch` to sign in again if the token expired.' }
if (@(($listed | ConvertFrom-Json).data.items).title -contains $Title) {
  throw "The main project already holds '$Title'. A promoted screen is final: give the new one a version suffix, such as '$($Title -replace '^(\S+ \S+)', '$1v2')'."
}

$errFile = Join-Path $out 'stderr.txt'
if ($FromScreen) {
  $raw = stitch generate variants --project $config.drafts --screen $FromScreen --prompt $prompt --count 1 `
    --creative-range $Range "--aspects=$($Aspects -join ',')" --json 2>$errFile | Out-String
} else {
  # Every kind is drawn on the desktop canvas; the prompt sets the frame.
  $raw = stitch generate screen --project $config.drafts --prompt $prompt --device DESKTOP --json 2>$errFile | Out-String
}
$exit = $LASTEXITCODE
$stderr = if (Test-Path $errFile) { (Get-Content $errFile -Raw) } else { '' }
Set-Content -Path "$out\response.json" -Value $raw -Encoding utf8NoBOM

$result = try { $raw | ConvertFrom-Json } catch { $null }
if ($exit -ne 0 -or -not $result) {
  $message = if ($result.error.message) { $result.error.message } elseif ($stderr -and $stderr.Trim()) { $stderr.Trim() } else { $raw.Trim() }
  throw "Step: the Stitch call exited $exit : $message"
}
if (-not $result.success) { throw "Step: Stitch refused the screen: $($result.error.message)" }

$id = [regex]::Match($raw, 'screens/([0-9a-f]{32})').Groups[1].Value
$image = [regex]::Match($raw, '"imageUrl"\s*:\s*"([^"]+)"').Groups[1].Value
$html = [regex]::Match($raw, '"downloadUrl"\s*:\s*"([^"]+)"').Groups[1].Value
Assert-StitchUrl $image
Assert-StitchUrl $html

# The file links need the CLI's OAuth token; the generate call just refreshed it.
$token = (Get-Content (Join-Path $HOME '.stitch\credentials.json') -Raw | ConvertFrom-Json).access_token
$auth = @{ Authorization = "Bearer $token" }
try {
  $png = (Invoke-RestMethod $image -Headers $auth).dataString
  [IO.File]::WriteAllBytes("$out\screen.png", [Convert]::FromBase64String($png))
} catch { throw "Step: downloading the screenshot of screen $id failed: $_" }
try {
  $code = (Invoke-RestMethod $html -Headers $auth).dataString
  Set-Content -Path "$out\screen.html" -Value $code -Encoding utf8NoBOM
} catch { throw "Step: downloading the HTML of screen $id failed: $_" }

# The full-size image is the screen's <img>; its link is not on the Stitch host, so it gets no token.
$url = [regex]::Match($code, '<img\b[^>]*src="([^"]+)"').Groups[1].Value
if (-not $url) { throw "Step: screen $id has no image in its HTML, so there is no image.jpg." }
try { Invoke-WebRequest -Uri "$url=s0" -OutFile "$out\image.jpg" }
catch { throw "Step: downloading the full-size image of screen $id failed: $_" }

$body = $code.Substring([Math]::Max(0, $code.IndexOf('<body')))
$checks = [ordered]@{
  'no title attributes' = -not ($code -match '\stitle="')
  'no footer'           = -not ($body -match '<footer')
  'one image'           = ([regex]::Matches($body, '<img\b')).Count -eq 1
}

Write-Output "screen $id  ->  $out"
foreach ($check in $checks.GetEnumerator()) { Write-Output ("  {0} {1}" -f ($(if ($check.Value) { 'ok  ' } else { 'FAIL' }), $check.Key)) }
```

```powershell path=.stitch/images.ps1
#Requires -Version 7
<#
.SYNOPSIS
  Remake brand images, one per frame, each a Stitch variant of its package's base, so the bonsai, the
  terrarium and the glove stay the same from image to image (brand-assets spec, IMG-6, STI-1a).

.DESCRIPTION
  Each frame is one image. Its prompt is prompts/screens/<frame, lower case>.md, after the shared base,
  brand and kind parts. Its base is <package>.<base> under .stitch.json's bases (STI-2). The two light logos
  are not frames: they are made from prompts alone with generate.ps1 (docs/brand/README.md). To add an image,
  write its prompt file and add a line to $frames.

.EXAMPLE
  ./.stitch/images.ps1 -Frame ESL-S1, ESL-S2
#>
param([Parameter(Mandatory)] [string[]] $Frame)
$ErrorActionPreference = 'Stop'
$generate = Join-Path $PSScriptRoot 'generate.ps1'
$config = Get-Content (Join-Path $PSScriptRoot '..\.stitch.json') -Raw | ConvertFrom-Json

# A recolor stays close (REFINE, colors only); every other image moves further (EXPLORE, images only).
$recolor = @{ Kind = 'mark'; Range = 'REFINE'; Aspects = @('COLOR_SCHEME') }
$picture = @{ Kind = 'card'; Range = 'EXPLORE'; Aspects = @('IMAGES') }

$frames = [ordered]@{
  'ESL-DARK'  = $recolor + @{ Title = 'ESL DARK Bonsai logo on dark'; Base = 'eslint-config.light' }
  'ESL-SCENE' = $picture + @{ Title = 'ESL SCENE Bonsai with the gloved hand'; Base = 'eslint-config.light' }
  'ESL-HERO'  = $picture + @{ Title = 'ESL HERO Hero illustration'; Base = 'eslint-config.scene' }
  'ESL-SOC'   = $picture + @{ Title = 'ESL SOC Social preview'; Base = 'eslint-config.scene' }
  'ESL-S1'    = $picture + @{ Title = 'ESL S1 Spot a rule catches a problem'; Base = 'eslint-config.scene' }
  'ESL-S2'    = $picture + @{ Title = 'ESL S2 Spot autofix'; Base = 'eslint-config.scene' }
  'ESL-S3'    = $picture + @{ Title = 'ESL S3 Spot presets'; Base = 'eslint-config.scene' }
  'ESL-S5'    = $picture + @{ Title = 'ESL S5 Spot all clean'; Base = 'eslint-config.scene' }
  'ESL-S6'    = $picture + @{ Title = 'ESL S6 Spot something went wrong'; Base = 'eslint-config.scene' }
  'FAM-S4'    = $picture + @{ Title = 'FAM S4 Spot working together'; Base = 'eslint-config.scene' }
  'BIO-DARK'  = $recolor + @{ Title = 'BIO DARK Terrarium logo on dark'; Base = 'biome-config.light' }
  'BIO-SCENE' = $picture + @{ Title = 'BIO SCENE Terrarium with the gloved hand'; Base = 'biome-config.light' }
  'BIO-HERO'  = $picture + @{ Title = 'BIO HERO Hero illustration'; Base = 'biome-config.scene' }
  'BIO-SOC'   = $picture + @{ Title = 'BIO SOC Social preview'; Base = 'biome-config.scene' }
  'BIO-S1'    = $picture + @{ Title = 'BIO S1 Spot a rule catches a problem'; Base = 'biome-config.scene' }
  'BIO-S2'    = $picture + @{ Title = 'BIO S2 Spot formatting'; Base = 'biome-config.scene' }
  'BIO-S3'    = $picture + @{ Title = 'BIO S3 Spot presets'; Base = 'biome-config.scene' }
  'BIO-S5'    = $picture + @{ Title = 'BIO S5 Spot all clean'; Base = 'biome-config.scene' }
  'BIO-S6'    = $picture + @{ Title = 'BIO S6 Spot something went wrong'; Base = 'biome-config.scene' }
}

foreach ($key in $Frame) {
  $f = $frames[$key]
  if (-not $f) { Write-Output "No frame $key; the frames are $($frames.Keys -join ', ')"; continue }
  $package, $base = $f.Base -split '\.', 2
  $from = $config.bases.$package.$base
  if ($from -notmatch '^[0-9a-f]{32}$') { throw "No base draft '$($f.Base)' under bases in .stitch.json" }
  $parts = @('base', 'brand', "kinds/$($f.Kind)", "screens/$($key.ToLowerInvariant())")
  try { & $generate -Kind $f.Kind -Title $f.Title -FromScreen $from -Range $f.Range -Aspects $f.Aspects -Parts $parts }
  catch { Write-Output "FAILED $key : $_"; continue }
}
```

```powershell path=.stitch/promote.ps1
#Requires -Version 7
<#
.SYNOPSIS
  Copy approved screens from the brand's drafts project into its main Stitch project (brand-assets spec,
  STI-1).

.DESCRIPTION
  Each screen is named by the -Title it was generated with. The script uploads that screen's latest HTML from
  .stitch/out/<slug>/screen.html (running a title again overwrites it, so it is always the latest run, the one
  the owner approved) to the main project, under that title. Promote a screen only once the owner has approved
  it: the main project is never edited by hand, except to delete a screen a versioned one replaces (STI-1b),
  and promoting a screen twice leaves two copies.

  An upload can answer success without the screen landing, and it never returns the new screen's id, so each
  screen is confirmed by listing the project afterwards. A 403 is retried.

.EXAMPLE
  ./.stitch/promote.ps1 -Title 'ESL S1 Spot a rule catches a problem', 'ESL S2 Spot autofix'
#>
param(
  [Parameter(Mandatory)] [string[]] $Title,
  [switch] $DryRun
)
$ErrorActionPreference = 'Stop'
$PSNativeCommandArgumentPassing = 'Standard'

$config = Get-Content (Join-Path $PSScriptRoot '..\.stitch.json') -Raw | ConvertFrom-Json
if ($config.project -notmatch '^[0-9]+$') { throw "No main project id in .stitch.json's project; see docs/brand/README.md." }
$log = Join-Path $PSScriptRoot 'out\promoted.txt'
New-Item -ItemType Directory -Force (Split-Path $log) | Out-Null

function Get-MainScreens {
  $raw = stitch find screens --project $config.project --json --no-cache --limit 1000 2>$null | Out-String
  if ($LASTEXITCODE -ne 0) { throw 'Step: listing the main project failed; not promoting on an unknown state.' }
  @(($raw | ConvertFrom-Json).data.items)
}

foreach ($name in $Title) {
  $slug = ($name.ToLowerInvariant() -replace '[^a-z0-9]+', '-').Trim('-')
  $html = Join-Path $PSScriptRoot "out\$slug\screen.html"
  if (-not (Test-Path $html)) { throw "No generated screen at $html. Generate '$name' on this machine first." }

  $logged = (Test-Path $log) -and [bool](Get-Content $log | Where-Object { ($_ -split "`t", 2)[1] -ceq $name })
  if ($logged -or ((Get-MainScreens).title -contains $name)) {
    Write-Output "skip  $name (already in the main project; promoting again would leave two copies)"
    continue
  }

  if ($DryRun) {
    stitch upload screen $html --project $config.project --title $name --dry-run --json 2>&1 | Out-Null
    Write-Output "dry   $name"
    continue
  }

  $landed = $false
  $uploaded = $false
  for ($try = 1; $try -le 3 -and -not $uploaded; $try++) {
    # A 403 from Stitch is often brief, so each retry waits a little longer than the last.
    if ($try -gt 1) { Start-Sleep -Seconds (5 * ($try - 1)) }
    $raw = stitch upload screen $html --project $config.project --title $name --json 2>&1 | Out-String
    $result = $raw | ConvertFrom-Json -ErrorAction SilentlyContinue
    if (-not $result.success -and $result.error.code -ne 'AUTH_FAILED') { throw "Step: the upload of '$name' was refused: $raw" }
    $uploaded = [bool]$result.success
  }
  if (-not $uploaded) { throw "Step: the upload of '$name' failed after 3 tries. Run ``stitch`` to sign in again if the token expired." }

  # An upload that reported success is never repeated: only the listing is polled.
  # A failed listing counts as "not landed yet"; only the last poll decides what to report.
  $listError = $null
  for ($poll = 1; $poll -le 6 -and -not $landed; $poll++) {
    Start-Sleep -Seconds 5
    try {
      $landed = (Get-MainScreens).title -contains $name
    } catch {
      $listError = $_.Exception.Message
    }
  }
  if (-not $landed -and $listError) {
    throw "'$name' uploaded, but listing the main project failed; check the main project before promoting again (a re-upload leaves two copies). Last error: $listError"
  }
  if (-not $landed) { throw "'$name' uploaded but is not listed yet; check the main project before promoting again (a re-upload leaves two copies)." }

  Add-Content -Path $log -Value "$(Get-Date -Format s)`t$name" -Encoding utf8NoBOM
  Write-Output "ok    $name"
}
```

- [ ] **Step 4: Write the shared prompts**

```markdown path=.stitch/prompts/base.md
PRODUCT: a family of two lint configuration packages for software developers. @dabay6/eslint-config is a set of ESLint rules and presets; @dabay6/biome-config is a set of Biome presets. Audience: software developers. Tone: calm, precise, a little dry; never cute, never marketing.

RULES:
- Use only the copy written in this prompt. Do not invent text, stats, badges, footers, version numbers, testimonials, marketing lines or placeholder sections. Most images have no text at all.
- No logos of any company, product or framework anywhere: no ESLint, Biome, Node, React, Vue, GitHub or npm marks.
- Never use the HTML title attribute.
- No page footer, no navigation, no buttons, no links.
```

```markdown path=.stitch/prompts/brand.md
BRAND FAMILY: two sibling marks in one style. @dabay6/eslint-config is a BONSAI: a small tree pruned and shaped by firm rules. @dabay6/biome-config is a TERRARIUM: a whole small ecosystem sealed under glass. They read as siblings: the same drawing style, palette, ground and framing, a different subject.

THE BONSAI: a compact, balanced tree with a gently curved trunk and three or four rounded foliage pads, in a shallow rectangular pot. Calm, tidy, deliberate.

THE TERRARIUM: a rounded glass jar with a simple lid, holding a bed of moss, a few pebbles and one or two small plants. Calm, tidy, self-contained.

THE HELPER (larger images only, never in a logo): a gardener's gloved hand entering from the edge of the frame. Always the same glove, cuff and sleeve: a plain work glove in the accent color, a simple folded cuff, a plain dark sleeve. With the bonsai it holds small shears or long tweezers; with the terrarium a mister, the lid or the same long tweezers. Only the hand and forearm, never a face or a whole person.

VISUAL STYLE: flat vector, clean geometry, bold simple silhouettes, generous negative space, few colors, a very subtle grain allowed on illustrations only, never on a logo. It should feel at home next to a terminal window.

PALETTE (provisional; settled while the two logos are drafted):
- Deep pine green #2F4A3A (foliage, moss)
- Moss #7A9A5B (lighter leaves)
- Terracotta #B5603C (the pot)
- Warm cream #F3ECDD (light grounds)
- Charcoal #1F2421 (dark grounds, outlines, the sleeve)
- Accent, mustard yellow #E0A526 (the glove, used for nothing else)
- Glass is drawn as a pale cream tint with a few clean white highlight lines.

AVOID: photorealism, glossy 3D, zen or temple imagery, Japanese text or calligraphy, cartoon faces on plants, gradients on a logo, lens flare, generic "AI brain" or circuit-board clichés.
```

```markdown path=.stitch/prompts/kinds/mark.md
KIND: a logo. The page is exactly 1280px wide by 1280px tall, overflow hidden, nothing else on it. It holds one image, filling the page: the mark alone, centered on a plain flat ground, with generous padding. Flat colors only, no gradients, no grain, no text, no shadow. It must still read at 16px: few shapes, no fine detail. One mark only.
```

```markdown path=.stitch/prompts/kinds/card.md
KIND: one image, exactly 1280px wide by 640px tall, drawn as the whole page with overflow hidden; nothing is outside that rectangle. It is a single static composition, not a web page. No text unless this prompt gives it.

ICONS: none. Do not load any icon font.
```

- [ ] **Step 5: Write the logo prompts**

```markdown path=.stitch/prompts/screens/esl-light.md
THE MARK: the bonsai, on a plain Warm cream #F3ECDD ground. A gently curved trunk rising from a shallow Terracotta pot, three or four rounded foliage pads in Deep pine green and Moss, built from a few bold shapes. Seen straight from the front, centered.
```

```markdown path=.stitch/prompts/screens/bio-light.md
THE MARK: the terrarium, on a plain Warm cream #F3ECDD ground. A rounded glass jar with a simple Charcoal lid, holding a bed of Deep pine green moss, two Warm cream pebbles and one small Moss plant, built from a few bold shapes. The glass is a pale tint with two clean white highlight lines. Seen straight from the front, centered.
```

```markdown path=.stitch/prompts/screens/esl-dark.md
RECOLOR ONLY. Keep the drawing exactly as it is: every shape, outline and position stays the same. Change only the colors, for a plain Charcoal #1F2421 ground: the ground becomes Charcoal, and any part of the mark that would vanish against it (dark outlines, the darkest foliage) becomes lighter, in Moss or Warm cream. The pot stays Terracotta.
```

```markdown path=.stitch/prompts/screens/bio-dark.md
RECOLOR ONLY. Keep the drawing exactly as it is: every shape, outline and position stays the same. Change only the colors, for a plain Charcoal #1F2421 ground: the ground becomes Charcoal, the lid becomes Warm cream, and any part of the mark that would vanish against it becomes lighter, in Moss or Warm cream. The glass highlights stay white.
```

- [ ] **Step 6: Write the scene, hero and social prompts**

```markdown path=.stitch/prompts/screens/esl-scene.md
Keep the page exactly as it is: one image filling it, nothing else. Change only the image.

Regenerate the image as a wide illustration with THE SAME bonsai as the current image: the same trunk, the same foliage pads, the same pot, the same colors, now drawn larger, standing on a plain Warm cream ground, slightly left of center. The gloved hand enters from the right edge, holding small shears near one foliage pad, mid-trim. Calm and tidy; lots of empty space.
```

```markdown path=.stitch/prompts/screens/bio-scene.md
Keep the page exactly as it is: one image filling it, nothing else. Change only the image.

Regenerate the image as a wide illustration with THE SAME terrarium as the current image: the same jar, the same lid, the same moss, pebbles and plant, the same colors, now drawn larger, standing on a plain Warm cream ground, slightly left of center. The gloved hand enters from the right edge, holding a small mister aimed at the open jar, the lid resting beside it. Calm and tidy; lots of empty space.
```

```markdown path=.stitch/prompts/screens/esl-hero.md
Keep the page exactly as it is: one image filling it, nothing else. Change only the image.

Regenerate the image as the hero illustration with THE SAME bonsai, pot and gloved hand as the current image, in the same style and colors: the bonsai on a low, plain wooden bench, the hand holding long tweezers, placing one small leaf just so. The composition leaves the left third empty and calm.
```

```markdown path=.stitch/prompts/screens/bio-hero.md
Keep the page exactly as it is: one image filling it, nothing else. Change only the image.

Regenerate the image as the hero illustration with THE SAME terrarium and gloved hand as the current image, in the same style and colors: the terrarium on a low, plain wooden bench, the hand holding long tweezers, setting one small pebble just so inside the open jar. The composition leaves the left third empty and calm.
```

```markdown path=.stitch/prompts/screens/esl-soc.md
Keep the page exactly as it is: one image filling it, nothing else. Change only the image.

Regenerate the image as a social preview banner with THE SAME bonsai and gloved hand as the current image, in the same style and colors, on a plain Charcoal #1F2421 ground. The bonsai sits right of center; the hand holds shears beside it. On the left, in a clean geometric sans-serif in Warm cream, the only text: "@dabay6/eslint-config". Keep everything inside a 64px margin, and keep the top and bottom 64px empty.
```

```markdown path=.stitch/prompts/screens/bio-soc.md
Keep the page exactly as it is: one image filling it, nothing else. Change only the image.

Regenerate the image as a social preview banner with THE SAME terrarium and gloved hand as the current image, in the same style and colors, on a plain Charcoal #1F2421 ground. The terrarium sits right of center; the hand holds the lid above it. On the left, in a clean geometric sans-serif in Warm cream, the only text: "@dabay6/biome-config". Keep everything inside a 64px margin, and keep the top and bottom 64px empty.
```

- [ ] **Step 7: Write the spot prompts**

```markdown path=.stitch/prompts/screens/esl-s1.md
Keep the page exactly as it is: one image filling it, nothing else. Change only the image. No text.

Regenerate the image as a small spot illustration, centered with generous empty space on a plain Warm cream ground, with THE SAME bonsai, pot and gloved hand as the current image. SCENE: one thin branch has grown out of line, sticking out of the tidy shape; the hand's shears close on it, mid-snip.
```

```markdown path=.stitch/prompts/screens/esl-s2.md
Keep the page exactly as it is: one image filling it, nothing else. Change only the image. No text.

Regenerate the image as a small spot illustration, centered with generous empty space on a plain Warm cream ground, with THE SAME bonsai, pot and gloved hand as the current image. SCENE: a thin copper wire wraps one branch, and the hand gently bends it back into line with the rest of the tree.
```

```markdown path=.stitch/prompts/screens/esl-s3.md
Keep the page exactly as it is: one image filling it, nothing else. Change only the image. No text, no labels.

Regenerate the image as a small spot illustration, centered with generous empty space on a plain Warm cream ground, in the same style and colors as the current image. SCENE: three small bonsai in a row, each in the same Terracotta pot, each shaped a little differently: one upright, one leaning, one wide. The gloved hand rests beside the row.
```

```markdown path=.stitch/prompts/screens/esl-s5.md
Keep the page exactly as it is: one image filling it, nothing else. Change only the image. No text.

Regenerate the image as a small spot illustration, centered with generous empty space on a plain Warm cream ground, with THE SAME bonsai and pot as the current image: the finished tree, perfectly shaped, nothing out of line, a few fallen clippings swept into a neat pile beside the pot. No hand.
```

```markdown path=.stitch/prompts/screens/esl-s6.md
Keep the page exactly as it is: one image filling it, nothing else. Change only the image. No text.

Regenerate the image as a small spot illustration, centered with generous empty space on a plain Warm cream ground, with THE SAME bonsai and pot as the current image: the pot has tipped onto its side, a little soil spilled, the tree unharmed. The gloved hand reaches in to set it upright. Calm, not dramatic.
```

```markdown path=.stitch/prompts/screens/fam-s4.md
Keep the page exactly as it is: one image filling it, nothing else. Change only the image. No text.

Regenerate the image as a small spot illustration, centered with generous empty space on a plain Warm cream ground, with THE SAME bonsai and pot as the current image, and beside it, at the same scale and in the same style, the terrarium: a rounded glass jar with a simple Charcoal lid, holding a bed of Deep pine green moss, two Warm cream pebbles and one small Moss plant, its glass a pale tint with two clean white highlight lines. The two stand side by side on one plain wooden bench, the gloved hand resting between them.
```

```markdown path=.stitch/prompts/screens/bio-s1.md
Keep the page exactly as it is: one image filling it, nothing else. Change only the image. No text.

Regenerate the image as a small spot illustration, centered with generous empty space on a plain Warm cream ground, with THE SAME terrarium and gloved hand as the current image, the lid off. SCENE: one small weed has sprouted in the moss; the hand's long tweezers lift it out by the root.
```

```markdown path=.stitch/prompts/screens/bio-s2.md
Keep the page exactly as it is: one image filling it, nothing else. Change only the image. No text.

Regenerate the image as a small spot illustration, centered with generous empty space on a plain Warm cream ground, with THE SAME terrarium and gloved hand as the current image, the lid off. SCENE: a short path of pebbles inside the jar; one pebble sits crooked, and the hand's long tweezers set it straight in line with the rest.
```

```markdown path=.stitch/prompts/screens/bio-s3.md
Keep the page exactly as it is: one image filling it, nothing else. Change only the image. No text, no labels.

Regenerate the image as a small spot illustration, centered with generous empty space on a plain Warm cream ground, in the same style and colors as the current image. SCENE: three small terrariums in a row, each the same jar and lid, each planted a little differently: one with a fern, one with a succulent, one with moss alone. The gloved hand rests beside the row.
```

```markdown path=.stitch/prompts/screens/bio-s5.md
Keep the page exactly as it is: one image filling it, nothing else. Change only the image. No text.

Regenerate the image as a small spot illustration, centered with generous empty space on a plain Warm cream ground, with THE SAME terrarium as the current image: sealed, its glass perfectly clear, everything inside in its place, a few tiny droplets on the inside of the glass. No hand.
```

```markdown path=.stitch/prompts/screens/bio-s6.md
Keep the page exactly as it is: one image filling it, nothing else. Change only the image. No text.

Regenerate the image as a small spot illustration, centered with generous empty space on a plain Warm cream ground, with THE SAME terrarium as the current image: its glass fogged over so the inside is hard to see. The gloved hand holds the mister ready beside it. Calm, not dramatic.
```

- [ ] **Step 8: Commit**

```
git add .gitignore .stitch.json .stitch
git commit -m "feat(brand): add the Stitch scripts and prompts for both packages"
```

Expected: the commit is made, and `git status --short` shows nothing under `.stitch/out/`.

### Task 4: The notice and the how-to

**Implements:** DOC-2, STI-4

**Files:**
- Create: `docs/brand/NOTICE.md`, `docs/brand/README.md`

**Interfaces:**
- Consumes: the scripts and commands of Tasks 2 and 3.
- Produces: the brand's notice, and a README the second plan completes with the palette, the rules, the
  roles and the file table.

- [ ] **Step 1: Write the notice**

```markdown path=docs/brand/NOTICE.md
# Brand assets notice

The logos, the illustrations and the other images in this folder (`docs/brand/`), for both
`@dabay6/eslint-config` and `@dabay6/biome-config`, are **all rights reserved**. They are not covered by
the license of the code in this repository, whatever that license is now or becomes later.

You may use them to refer to these packages: in an article, a talk, a list of tools, or a link to the
project. You may not use them as your own branding, as the logo or icon of another product, or in a way
that suggests these packages endorse something they do not.

The scripts that make and build these images are code, and are covered by the code's license like the rest
of the repository: the build in `scripts/`, the Stitch scripts in `.stitch/`, and the trace scripts kept
beside each master in this folder.

These images were made with an AI design tool (Google Stitch) and then traced and recolored. Some places
may not treat AI-generated images as copyrightable; this notice states the project's intent and claims no
more than the law allows.
```

- [ ] **Step 2: Write the how-to**

````markdown path=docs/brand/README.md
# The lint configs' brand

A family of two marks in one style: a **bonsai** for `@dabay6/eslint-config` and a **terrarium** for
`@dabay6/biome-config`. Both are made here, and `@dabay6/biome-config` receives copies of its finished
files. The images are not under the code's license; see [NOTICE.md](NOTICE.md).

The palette, the brand's rules and the file table are written here once the two logos are approved.

## What you need

Making images runs on Windows only:

- PowerShell 7 (`pwsh`);
- the Stitch CLI, Google's command-line client for Stitch: `npm install -g @google/stitch@0.12.1`, then
  run `stitch` once to sign in. It keeps an OAuth token in `~/.stitch/credentials.json`, which the scripts
  read to download each screen, and send only to `https://stitch.googleapis.com`;
- for the one-off trace of a master, `uv`, which fetches Python 3.13 and vtracer itself.

Rebuilding the logo files needs only Node, on any system.

## The Stitch projects

Two Stitch projects, shared by both packages and named in the root `.stitch.json`: **dabay6 lint configs
Drafts** (`drafts`), where every image is generated, and **dabay6 lint configs** (`project`), which holds
only approved screens. Create both by hand in Stitch's web app, signed in to the account the CLI uses, and
copy each project's id (the digits in its web address) into `.stitch.json`. Every script stops until both
ids are there.

Every screen title starts with `ESL` (eslint-config), `BIO` (biome-config) or `FAM` (an image both use),
because the scripts name each screen's output folder after its title and match promoted screens by title.

**Keep the base drafts.** Each package has three bases, which every other image is a variant of: `light`
(the light logo), `dark` (a recolor of it) and `scene` (the subject at full size with the gloved hand).
When a base is made, copy the id `generate.ps1` prints into `.stitch.json`, under
`bases.<package>.<base>`. Bases are never deleted. Any other draft may be deleted once its screen is
promoted.

## Making an image

The two light logos come from prompts alone:

```powershell
./.stitch/generate.ps1 -Kind mark -Title 'ESL LIGHT Bonsai logo' -Parts base, brand, kinds/mark, screens/esl-light
./.stitch/generate.ps1 -Kind mark -Title 'BIO LIGHT Terrarium logo' -Parts base, brand, kinds/mark, screens/bio-light
```

Every other image is a frame of `images.ps1`, made as a variant of its base:

```powershell
./.stitch/images.ps1 -Frame ESL-DARK, BIO-DARK      # then ESL-SCENE, BIO-SCENE, and the rest
```

Each run writes `.stitch/out/<slug>/` (git-ignored), where the slug is the title in lower case with each run
of other characters turned into one hyphen: `prompt.txt`, `response.json`, `screen.html`, `screen.png` and
`image.jpg`, the full-size image. A new image is a prompt file `.stitch/prompts/screens/<frame>.md` and a
line in `images.ps1`'s frames.

Running a title again overwrites its folder: the folder always holds the latest run, and only the latest
run is approved and promoted.

### When a script fails

Each script stops at the first failure and says which step failed:

- **"No drafts project id" / "No main project id":** `.stitch.json` is missing an id (above).
- **"listing the main project failed" or an authentication error:** the token has expired; run `stitch` to
  sign in again.
- **"The main project already holds …":** that title is promoted, and promoted screens are final. Use a
  version suffix, such as `ESL S1v2 …`, and delete the old screen by hand in Stitch's web app once the new
  one is promoted.
- **"Refusing to send the Stitch token to …":** Stitch returned a link on another host. Nothing was sent.
  Allowing a new host is a reviewed change to `generate.ps1`.
- **A failed download or "no image in its HTML":** the screen exists in the drafts project, and its id is in
  `response.json`. Running the script again makes a new screen; delete the stranded one by hand.

## Promoting an approved image

```powershell
./.stitch/promote.ps1 -Title 'ESL S1 Spot a rule catches a problem'
```

It uploads the screen's `screen.html` under its title, confirms it landed, and logs it to
`.stitch/out/promoted.txt`. A screen can only be promoted from the machine that generated it. Then copy its
`image.jpg` into this folder.

## Rebuilding the logo files

```bash
npm run brand         # writes each package's logo/ and icons/ from its master
npm run check:brand   # a CI step: fails when a built file differs from its master
```

Change the colors in `scripts/brand/packages.mjs`, never by editing a built file: `check:brand` fails on a
hand edit, and on a file in `logo/` or `icons/` that the build doesn't make.

## The social preview

GitHub has no API for it, so it is uploaded by hand, and only once the repository is public: GitHub hides
the **Social preview** section on a private repository that never had an image. Then:

1. Open the repository on GitHub, then **Settings**, then **General**.
2. Under **Social preview**, choose **Edit**, then **Upload an image**.
3. Pick the package's `social-preview.png` from this folder and save.
4. Check it: paste the repository's URL into a chat app or a link-preview tool.
````

- [ ] **Step 3: Commit**

```
git add docs/brand
git commit -m "docs(brand): add the brand notice and how to make its images"
```

Expected: the commit is made.
