# Compose the illustrations from parts, and build eslint-config's hero and social preview: implementation plan

**Goal:** Teach the brand build to read the hand-drawn parts, check every color against the palette, and compose
illustrations from recipes, then build eslint-config's hero and social preview (with its PNG) from the approved
renders, with the palette, notice and brand README brought up to date.

**Architecture:** `scripts/brand/build.mjs` reads a part with the same strict reader as a master (IMG-8c) and
checks colors against `PALETTE`, a new list in `scripts/brand/packages.mjs` (BUILD-10). A new
`scripts/brand/compose.mjs` turns a recipe (`scripts/brand/recipes.mjs`) into an SVG by copying the light logo's
and the parts' paths inline, each layer in a `<g>` with its transform (IMG-8, IMG-8a). `scripts/brand.mjs` reads
every `parts/` folder, composes each recipe into the package's `illustrations/` folder, and `check:brand` holds
those files and the social preview PNG's hash as it holds the logos. This is the first of the illustrations'
three stacked pull requests; eslint-config's spots and the shared spot are the second, biome-config's images the
third.

**Spec:** docs/specs/2026-11-09-brand-assets-design.md

**Implements:** PAL-5, BUILD-10, DOC-5, IMG-8, IMG-8a, IMG-8b, IMG-8c, IMG-8d, IMG-11, IMG-14, IMG-16

## Global constraints

- The build and the check use only Node's standard library (BUILD-4).
- A part holds a root `<svg>` with a `viewBox` and `<path>` elements only, each with `d` and only `fill`,
  `stroke`, `stroke-width`, `stroke-linecap`, `stroke-linejoin`, `transform` and, for its ground,
  `data-role="ground"`; the build refuses anything else (IMG-8c, IMG-14).
- Every color the build writes, and every `fill` or `stroke` in a part, is in the palette or `none` (BUILD-10).
  The palette is the nine colors of PAL-1 plus Copper `#C27A43` and Wood `#8B5A36` (PAL-5).
- Every illustration sits on Warm cream `#F3ECDD`, with no drop shadows (IMG-8b); the logo is drawn in its light
  colors and never edited, redrawn or recolored (IMG-8).
- A social preview's one line of text is a single `<text>` in Charcoal, font stack
  `"Segoe UI", "Helvetica Neue", Arial, sans-serif` (IMG-8d).
- The hero and social preview are 1280 × 640; the social preview's PNG is rendered at that size with Edge, and its
  recipe records the SHA-256 of the SVG it came from (IMG-11).
- No committed file names a computer's host name or a repository outside this organization (DOC-4).

## The decisions I make

- **The hero and social preview are exactly the renders the owner approved on 2026-12-04.** Their transforms
  were found by rendering in a scratch copy of this plan's code; the built SVGs are byte for byte what the owner
  saw, so the social preview's SHA-256 is known now and written into its recipe.
- **No ids to prefix.** IMG-8a asks the build to prefix each `id` a part or logo defines. Neither defines one:
  both hold only paths, and a path may not carry `id` (the reader refuses it). The composer says so in its header
  instead of carrying prefixing code that has nothing to prefix.
- **The family's built folder comes with the shared spot.** IMG-8a's `docs/brand/family/illustrations/` is made
  by the next plan, with IMG-13's recipe, the first thing that writes there.
- **A part's path has one paint.** A stroked path's fill must be `none`, because the built file draws a stroked
  path with `fill="none"`; a part with both would lose its fill silently, which BUILD-9's spirit forbids.
- **Palette problems stop both modes before anything is written,** as a master's do (BUILD-8), and each is
  printed on its own line. A stale PNG fails `check:brand` and is a warning in `npm run brand`, as a stray file is.
- **Recipe colors are checked in the composer** (`recipePaletteProblems`), because the text color lives there; the
  logo and part colors in `build.mjs` (`paletteProblems`).
- **The text value is escaped** (`&`, `<`, `>`), so a package name can never break the SVG.
- **`check:brand`'s success line** becomes "all 14 built files match their masters and recipes".
- **The family layouts are written from the approved renders' numbers** into the brand README (IMG-8b): the
  hero's bench, subject and tool, and the social preview's subject and text. The spot layout is added by the next
  plan, with the first spot.
- **The README's Stitch drafting section becomes "Drawing a part"** (IMG-14) and a short record of what the
  Stitch scripts did (IMG-16); the scripts themselves are untouched.

## Review focus

- **The composed images matching what the owner approved.** No test compares pictures. The built SVGs were
  checked byte for byte against the approved renders in the scratch copy; Task 2's render step shows the PNG
  again, and `check:brand` pins the SVGs from then on.
- **A part drawn with a color outside the palette, or a palette table that drifts.** Pinned by
  `passes for the listed packages and every committed part` and `lists the same colors as the palette table`
  in Task 1.
- **A stale social preview PNG.** The hash catches a changed SVG (`names a PNG rendered from an older SVG`, Task 2);
  a wrong PNG for an unchanged SVG is caught only by eye when it is rendered.
- **A stray non-SVG file in a `parts/` folder** fails the build loudly, naming the file, since it can't be read as
  a part. That is intended: `parts/` holds approved parts only.
- **Inserting a part between a logo's roles**, used first by the terrarium's scenes in the third pull request.
  Pinned now by `leaves out a role, and draws a part after a role` in Task 2.

### Task 1: Read parts, check every color against the palette, and add copper and wood

**Implements:** PAL-5, BUILD-10, DOC-5, IMG-8c

**Test:** `npx vitest run __tests__/brand-build.test.ts`

**Files:**
- Modify: `scripts/brand/build.mjs`, `scripts/brand/packages.mjs`, `scripts/brand.mjs`,
  `__tests__/brand-build.test.ts`, `docs/brand/README.md`, `docs/brand/NOTICE.md`, `.stitch/prompts/brand.md`,
  `.cspell/dabay6.txt`

**Interfaces:**
- Consumes: the masters and `PACKAGES` as they stand; the six committed parts under `docs/brand/parts/` and
  `docs/brand/<package>/parts/`.
- Produces: `parsePart(svg): Master`, whose paths carry `color` (their own stroke or fill) and `fill`;
  `paletteProblems(palette, packages, parts): string[]`; `PALETTE: readonly string[]`; `scripts/brand.mjs`
  reading every `parts/` folder and stopping on a color outside the palette.

- [ ] **Step 1: Write the failing tests**

```ts edit path=__tests__/brand-build.test.ts
<<<<<<< find
import { describe, expect, test } from 'vitest';

import { buildPackage, builtFoldersOf, checkBrand, masterPathOf, parseMaster } from '#scripts/brand/build.mjs';
import { PACKAGES } from '#scripts/brand/packages.mjs';

=======
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';

import {
  buildPackage,
  builtFoldersOf,
  checkBrand,
  masterPathOf,
  paletteProblems,
  parseMaster,
  parsePart,
} from '#scripts/brand/build.mjs';
import { PACKAGES, PALETTE } from '#scripts/brand/packages.mjs';

>>>>>>> replace
<<<<<<< find

describe('checkBrand', () => {
  const built = new Map([
=======

describe('parsePart', () => {
  const part = parsePart(
    masterOf([
      'data-role="ground" d="M0 0H100V100H0Z" fill="#F3ECDD"',
      'd="M1 1Z" fill="#1F2421"',
      'd="M2 2L3 3" stroke="#E0A526" stroke-width="4" fill="none"',
    ])
  );

  test('reads each path in its own color, the stroke of a stroked one, with a role only on the ground', () => {
    expect(
      part.paths.map((path) => {
        return [path.role, path.color];
      })
    ).toEqual([
      ['ground', '#F3ECDD'],
      ['', '#1F2421'],
      ['', '#E0A526'],
    ]);
  });

  test('refuses a path with no color of its own', () => {
    expect(() => {
      return parsePart(masterOf(['d="M1 1Z"']));
    }).toThrow('path 1 of the part has no fill');
  });

  test('refuses a stroked path that also has a fill, which the build would drop', () => {
    expect(() => {
      return parsePart(masterOf(['d="M1 1Z" stroke="#E0A526" stroke-width="4" fill="#1F2421"']));
    }).toThrow('path 1 of the part has a stroke and the fill #1F2421; a stroked path\'s fill is none');
  });

  test('refuses an element other than a path, naming it a part', () => {
    expect(() => {
      return parsePart(masterOf(['d="M1 1Z" fill="#1F2421"']).replace('</svg>', '  <g/>\n</svg>'));
    }).toThrow('the part has a <g> element; a part holds only <path> elements');
  });
});

describe('paletteProblems', () => {
  const part = parsePart(
    masterOf(['d="M1 1Z" fill="#123456"', 'd="M2 2L3 3" stroke="#E0A526" stroke-width="4" fill="none"'])
  );


  test('names each color the build writes, and each part color, that is not in the palette', () => {
    expect(paletteProblems(['#E0A526'], [TEST_PACKAGE], new Map([['test-config/parts/x.svg', part]]))).toEqual([
      'the white one-color mark uses #FFFFFF, which is not in the palette',
      'the test-config black one-color mark uses #111111, which is not in the palette',
      'the test-config favicon ground uses #333333, which is not in the palette',
      'the test-config light color for the role "gap" uses #444444, which is not in the palette',
      'the test-config light color for the role "tree" uses #555555, which is not in the palette',
      'the test-config dark color for the role "gap" uses #222222, which is not in the palette',
      'the test-config dark color for the role "tree" uses #EEEEEE, which is not in the palette',
      'path 1 of docs/brand/test-config/parts/x.svg uses #123456, which is not in the palette',
    ]);
  });

  test('passes for the listed packages and every committed part', () => {
    const brand = new URL('../docs/brand/', import.meta.url);
    const folders = [
      'parts',
      ...PACKAGES.map((entry) => {
        return `${entry.folder}/parts`;
      }),
    ];
    const parts = new Map(
      folders.flatMap((folder) => {
        return readdirSync(new URL(folder, brand)).map((name) => {
          return [`${folder}/${name}`, parsePart(readFileSync(new URL(`${folder}/${name}`, brand), 'utf8'))] as const;
        });
      })
    );

    expect(parts.size).toBe(6);
    expect(paletteProblems(PALETTE, PACKAGES, parts)).toEqual([]);
  });

  test('lists the same colors as the palette table in docs/brand/README.md', () => {
    const readme = readFileSync(new URL('../docs/brand/README.md', import.meta.url), 'utf8');
    const table = readme.slice(readme.indexOf('## The palette'), readme.indexOf('## The rules'));
    const hexes = [...table.matchAll(/^\|[^|]+\| `(?<hex>#[\dA-F]{6})` \|/gmu)].map((match) => {
      return match.groups?.hex;
    });

    expect(hexes).toEqual([...PALETTE]);
  });
});

describe('checkBrand', () => {

  const built = new Map([
>>>>>>> replace
```

Run: `npx vitest run __tests__/brand-build.test.ts`
Expected: FAIL. The file fails to load, because `build.mjs` exports no `parsePart` or `paletteProblems`, and
`packages.mjs` no `PALETTE`.

- [ ] **Step 2: Read parts, and check colors against the palette**

```js edit path=scripts/brand/build.mjs
<<<<<<< find
 * @typedef {object} MarkPath
 * @property {string} drawing - Its `d`.
 * @property {string} role - Its `data-role`: what it draws.
 * @property {string} stroke - Its stroke attributes, as written, when it has a `stroke-width`; empty when it is filled.
=======
 * @typedef {object} MarkPath
 * @property {string} color - Its own `stroke` when it has a `stroke-width`, its own `fill` otherwise: a master's
 * own colors are ignored, and a part's are the only colors it has.
 * @property {string} drawing - Its `d`.
 * @property {string} fill - Its own `fill`, or empty when it has none.
 * @property {string} role - Its `data-role`: what it draws; empty when a part's path has none.
 * @property {string} stroke - Its stroke attributes, as written, when it has a `stroke-width`; empty when it is filled.
>>>>>>> replace
<<<<<<< find
/**
 * Reads a master's viewBox and paths.
 *
 * @param {string} svg - The master's text.
 * @returns {Master} Its viewBox and its paths.
 * @throws {Error} When it has no viewBox, a viewBox that isn't four numbers, an element other than `<svg>`
 * and `<path>`, no paths, or a path with no `data-role` or `d`, or with an attribute the build does not use.
 */
export const parseMaster = (svg) => {
  const text = VIEW_BOX_PATTERN.exec(svg)?.groups?.box?.trim();
=======
/**
 * Reads a drawing's viewBox and paths: a master's, or a part's.
 *
 * @param {string} svg - The drawing's text.
 * @param {string} noun - What the drawing is, as its errors name it: `master` or `part`.
 * @param {boolean} roles - Whether every path must have a `data-role`, as a master's must.
 * @returns {Master} Its viewBox and its paths.
 * @throws {Error} When it has no viewBox, a viewBox that isn't four numbers, an element other than `<svg>`
 * and `<path>`, no paths, or a path with no `d`, with no `data-role` when roles are required, or with an
 * attribute the build does not use.
 */
const parseDrawing = (svg, noun, roles) => {
  const text = VIEW_BOX_PATTERN.exec(svg)?.groups?.box?.trim();
>>>>>>> replace
<<<<<<< find
  if (text === undefined) {
    throw new Error('the master has no viewBox on its <svg> element');
  }
=======
  if (text === undefined) {
    throw new Error(`the ${noun} has no viewBox on its <svg> element`);
  }
>>>>>>> replace
<<<<<<< find
  ) {
    throw new Error(`the master's viewBox "${text}" is not four numbers`);
  }
=======
  ) {
    throw new Error(`the ${noun}'s viewBox "${text}" is not four numbers`);
  }
>>>>>>> replace
<<<<<<< find
    if (name !== 'svg' && name !== 'path') {
      throw new Error(`the master has a <${name}> element; a master holds only <path> elements`);
    }
=======
    if (name !== 'svg' && name !== 'path') {
      throw new Error(`the ${noun} has a <${name}> element; a ${noun} holds only <path> elements`);
    }
>>>>>>> replace
<<<<<<< find
    if (rest) {
      throw new Error(`path ${index + 1} of the master has text the build cannot read as attributes: ${rest}`);
    }

    const role = attributes.get('data-role');
    const drawing = attributes.get('d');

    if (!role) {
      throw new Error(`path ${index + 1} of the master has no data-role`);
    }
=======
    if (rest) {
      throw new Error(`path ${index + 1} of the ${noun} has text the build cannot read as attributes: ${rest}`);
    }

    const role = attributes.get('data-role') ?? '';
    const drawing = attributes.get('d');

    if (roles && !role) {
      throw new Error(`path ${index + 1} of the ${noun} has no data-role`);
    }
>>>>>>> replace
<<<<<<< find
    if (!drawing) {
      throw new Error(`path ${index + 1} of the master has no d`);
    }
=======
    if (!drawing) {
      throw new Error(`path ${index + 1} of the ${noun} has no d`);
    }
>>>>>>> replace
<<<<<<< find
      if (!PATH_ATTRIBUTES.has(name)) {
        throw new Error(`path ${index + 1} of the master has the attribute ${name}, which the build does not use`);
      }
=======
      if (!PATH_ATTRIBUTES.has(name)) {
        throw new Error(`path ${index + 1} of the ${noun} has the attribute ${name}, which the build does not use`);
      }
>>>>>>> replace
<<<<<<< find

    return { drawing, role, stroke: strokeOf(attributes), transform: attributes.get('transform') ?? '' };
  });
=======

    const stroke = strokeOf(attributes);
    const fill = attributes.get('fill') ?? '';
    const color = stroke ? (attributes.get('stroke') ?? '') : fill;

    return { color, drawing, fill, role, stroke, transform: attributes.get('transform') ?? '' };
  });
>>>>>>> replace
<<<<<<< find
  if (paths.length < pathTags) {
    throw new Error('the master has a <path> element the build cannot read: one of its quotes never closes');
  }
=======
  if (paths.length < pathTags) {
    throw new Error(`the ${noun} has a <path> element the build cannot read: one of its quotes never closes`);
  }
>>>>>>> replace
<<<<<<< find
  if (paths.length === 0) {
    throw new Error('the master has no paths');
  }
=======
  if (paths.length === 0) {
    throw new Error(`the ${noun} has no paths`);
  }
>>>>>>> replace
<<<<<<< find
  return { box: { height, minX, minY, text, width }, paths };
};
=======
  return { box: { height, minX, minY, text, width }, paths };
};

/**
 * Reads a master's viewBox and paths.
 *
 * @param {string} svg - The master's text.
 * @returns {Master} Its viewBox and its paths.
 * @throws {Error} When it has no viewBox, a viewBox that isn't four numbers, an element other than `<svg>`
 * and `<path>`, no paths, or a path with no `data-role` or `d`, or with an attribute the build does not use.
 */
export const parseMaster = (svg) => {
  return parseDrawing(svg, 'master', true);
};

/**
 * Reads a part's viewBox and paths (IMG-8c): each path carries its own one color, and only its ground has a role.
 *
 * @param {string} svg - The part's text.
 * @returns {Master} Its viewBox and its paths, its ground among them.
 * @throws {Error} When it can't be read as a master can't, a path has no color of its own, or a stroked path
 * has a fill, which the build would drop.
 */
export const parsePart = (svg) => {
  const part = parseDrawing(svg, 'part', false);

  part.paths.forEach((path, index) => {
    if (!path.color) {
      throw new Error(`path ${index + 1} of the part has no ${path.stroke ? 'stroke' : 'fill'}`);
    }

    if (path.stroke && path.fill && path.fill !== 'none') {
      throw new Error(
        `path ${index + 1} of the part has a stroke and the fill ${path.fill}; a stroked path's fill is none`
      );

    }
  });

  return part;
};
>>>>>>> replace
<<<<<<< find
/**
 * Compares what the masters build with what the built folders hold (BUILD-5).
=======
/**
 * Checks every color the build writes for the logos, and every color each part uses, against the palette
 * (BUILD-10).
 *
 * @param {readonly string[]} palette - The palette's hex values.
 * @param {readonly BrandPackage[]} packages - The packages.
 * @param {ReadonlyMap<string, Master>} parts - Each part, by its path under docs/brand.
 * @returns {string[]} One line per color that is not in the palette; empty when every color is.
 */
export const paletteProblems = (palette, packages, parts) => {
  const known = new Set(palette);
  /** @type {string[]} */
  const problems = [];

  /**
   * Notes a color that is not in the palette.
   *
   * @param {string} color - The color.
   * @param {string} where - What uses it.
   */
  const check = (color, where) => {
    if (!known.has(color)) {
      problems.push(`${where} uses ${color}, which is not in the palette`);
    }
  };

  check(WHITE, 'the white one-color mark');

  for (const brandPackage of packages) {
    check(brandPackage.black, `the ${brandPackage.folder} black one-color mark`);
    check(brandPackage.faviconGround, `the ${brandPackage.folder} favicon ground`);

    for (const [colorway, table] of /** @type {const} */ ([
      ['light', brandPackage.light],
      ['dark', brandPackage.dark],
    ])) {
      for (const [role, color] of Object.entries(table)) {
        check(color, `the ${brandPackage.folder} ${colorway} color for the role "${role}"`);
      }
    }
  }

  for (const [name, part] of parts) {
    part.paths.forEach((path, index) => {
      if (path.color !== 'none') {
        check(path.color, `path ${index + 1} of docs/brand/${name}`);
      }
    });
  }

  return problems;
};

/**
 * Compares what the masters build with what the built folders hold (BUILD-5).
>>>>>>> replace
```

```js edit path=scripts/brand/packages.mjs
<<<<<<< find
]);

=======
]);

/**
 * The family palette (brand-assets spec, PAL-1, PAL-5 and BUILD-10), in the order of the palette table in
 * docs/brand/README.md, which lists the same values: every color the build writes, and every color a part
 * uses, is one of these.
 *
 * @type {readonly string[]}
 */
export const PALETTE = Object.freeze([
  '#2F4A3A',
  '#7A9A5B',
  '#B5603C',
  '#F3ECDD',
  '#1F2421',
  '#E0A526',
  '#EADFCB',
  '#3B3F3A',
  '#FFFFFF',
  '#C27A43',
  '#8B5A36',
]);

>>>>>>> replace
```

```js edit path=scripts/brand.mjs
<<<<<<< find
 * master builds, is missing, or is not made by the build (brand-assets spec, BUILD-1 to BUILD-5).
 * Both stop before writing anything when a master and its package's colors disagree (BUILD-8).
 * docs/brand/README.md says when to run which.
=======
 * master builds, is missing, or is not made by the build (brand-assets spec, BUILD-1 to BUILD-5).
 * Both stop before writing anything when a master and its package's colors disagree (BUILD-8), or when
 * a color the build writes or a part uses is not in the palette (BUILD-10).
 * docs/brand/README.md says when to run which.
>>>>>>> replace
<<<<<<< find

import { buildPackage, builtFoldersOf, checkBrand, masterPathOf } from './brand/build.mjs';
import { PACKAGES } from './brand/packages.mjs';

=======

import { buildPackage, builtFoldersOf, checkBrand, masterPathOf, paletteProblems, parsePart } from './brand/build.mjs';
import { PACKAGES, PALETTE } from './brand/packages.mjs';

>>>>>>> replace
<<<<<<< find
/**
 * Builds every listed package's files in memory.
=======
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
 * Builds every listed package's files in memory.
>>>>>>> replace
<<<<<<< find
  let built;

=======
  let built;
  /** @type {string[]} */
  let offPalette;

>>>>>>> replace
<<<<<<< find
    built = await buildAll();
  } catch (error) {
    process.stderr.write(`${NAME}: ${messageOf(error)}\n`);
=======
    built = await buildAll();
    offPalette = paletteProblems(PALETTE, PACKAGES, await readParts());
  } catch (error) {

    process.stderr.write(`${NAME}: ${messageOf(error)}\n`);
>>>>>>> replace
<<<<<<< find

  if (CHECK) {
    const problems = checkBrand(built, await readBuilt());
=======

  for (const problem of offPalette) {
    process.stderr.write(`${NAME}: ${problem}\n`);
  }

  if (offPalette.length > 0) {
    return 1;
  }

  if (CHECK) {

    const problems = checkBrand(built, await readBuilt());
>>>>>>> replace
```

- [ ] **Step 3: Add copper and wood to the palette table, the notice and the brand prompt, and the new words to
  the dictionary**

```md edit path=docs/brand/README.md
<<<<<<< find
| White | `#FFFFFF` | the glass highlights |

The color of each part of each logo, in both colorways, lives only in `scripts/brand/packages.mjs`; a palette
change edits this table, those colors and `.stitch/prompts/brand.md` in one commit, and rebuilds.

=======
| White | `#FFFFFF` | the glass highlights |
| Copper | `#C27A43` | the wire; parts only |
| Wood | `#8B5A36` | the bench; parts only |

The color of each part of each logo, in both colorways, lives only in `scripts/brand/packages.mjs`, beside
`PALETTE`, the list of these hex values. `npm run brand` and `check:brand` fail when a logo color, or a color in
any file under a `parts/` folder, is not in that list, and a test fails when this table and the list differ. A
palette change edits this table, `PALETTE`, the logo colors and `.stitch/prompts/brand.md` in one commit,
recolors each part that used a changed color (a recolored part is approved again), and rebuilds.

>>>>>>> replace
<<<<<<< find
| `<package>/icons/favicon.svg` | The favicon: the dark logo on Charcoal | `npm run brand` |
| `NOTICE.md` | The art's notice | |
=======
| `<package>/icons/favicon.svg` | The favicon: the dark logo on Charcoal | `npm run brand` |
| `parts/bench.svg`; `eslint-config/parts/shears.svg`, `wire.svg`, `cutters.svg`; `biome-config/parts/tweezers.svg`, `mister.svg` | The approved parts the illustrations are composed from: `parts/` for both packages, a package's own `parts/` for one | drawn by hand as SVG by an AI coding assistant, with the owner's direction and approval |

| `NOTICE.md` | The art's notice | |
>>>>>>> replace
```

```md edit path=docs/brand/NOTICE.md
<<<<<<< find

These images were drawn with an AI design tool (Google Stitch), then edited and recolored by hand. Some places
may not treat AI-generated images as copyrightable; this notice states the project's intent and claims no
more than the law allows.

=======

How each kind of image was made:

- **The logos** were drawn with an AI design tool (Google Stitch), then edited and recolored by hand.
- **The parts** (the tools, the bench and the other pieces the illustrations use) were drawn by hand as SVG,
  by an AI coding assistant with the owner's direction and approval, or by the owner. The brand README
  records each part's drawer.
- **The illustrations** are composed from the logos and the parts by the build in `scripts/`.

Some places may not treat AI-generated images as copyrightable; this notice states the project's intent and
claims no more than the law allows.


>>>>>>> replace
```

```md edit path=.stitch/prompts/brand.md
<<<<<<< find
- Glass on light #EADFCB; glass on dark #3B3F3A; glass highlights white

=======
- Glass on light #EADFCB; glass on dark #3B3F3A; glass highlights white
- Copper #C27A43 (the wire; parts only)
- Wood #8B5A36 (the bench; parts only)


>>>>>>> replace
```
```text edit path=.cspell/dabay6.txt
<<<<<<< find
myscope
noEmit
=======
myscope
Neue
noEmit
>>>>>>> replace
<<<<<<< find
rollup
tsconfig
=======
rollup
Segoe
tsconfig
>>>>>>> replace
<<<<<<< find
worktrees

=======
worktrees
xlink

>>>>>>> replace
```


- [ ] **Step 4: Run the tests and the check**

Run: `npx vitest run __tests__/brand-build.test.ts`
Expected: PASS, 32 tests.

Run: `npm run check:brand`
Expected: `check:brand: all 12 built files match their masters`

- [ ] **Step 5: Format, check and commit**

Run: `yak stack format`, then `yak stack check`
Expected: no problems in the files above.

```bash
git add scripts/brand/build.mjs scripts/brand/packages.mjs scripts/brand.mjs __tests__/brand-build.test.ts docs/brand/README.md docs/brand/NOTICE.md .stitch/prompts/brand.md .cspell/dabay6.txt
git commit -m "feat(brand): check every color against the palette, and add copper and wood"
```
Expected: the commit hooks pass and the commit is made.

### Task 2: Compose the illustrations, and build eslint-config's hero and social preview

**Implements:** IMG-8, IMG-8a, IMG-8b, IMG-8d, IMG-11, IMG-14, IMG-16

**Test:** `npx vitest run __tests__/brand-build.test.ts __tests__/brand-compose.test.ts __tests__/brand-command.test.ts`

**Files:**
- Create: `scripts/brand/compose.mjs`, `scripts/brand/recipes.mjs`, `__tests__/brand-compose.test.ts`,
  `docs/brand/eslint-config/illustrations/hero.svg` and `social-preview.svg` (written by `npm run brand`),
  `docs/brand/eslint-config/social-preview.png` (rendered)
- Modify: `scripts/brand/build.mjs`, `scripts/brand.mjs`, `__tests__/brand-build.test.ts`,
  `__tests__/brand-command.test.ts`, `docs/brand/README.md`

**Interfaces:**
- Consumes: Task 1's `parsePart`, `parseMaster`, `paletteProblems`, `PALETTE`; `pathLine` from `build.mjs`,
  exported here.
- Produces: `composeRecipe(recipe, sources): string`, `sha256Of(text): string`,
  `previewProblems(recipes, built): string[]` and `recipePaletteProblems(palette, recipes): string[]` from
  `compose.mjs`; the `Recipe`, `Layer`, `InsertedPart`, `RecipeText`, `RecipePreview`, `RecipeLogo` and `Sources`
  typedefs; `RECIPES` from `recipes.mjs`; `builtFoldersOf` returning `icons`, `illustrations` and `logo`.

- [ ] **Step 1: Write the failing tests**

```ts path=__tests__/brand-compose.test.ts
import { describe, expect, test } from 'vitest';

import { parseMaster, parsePart } from '#scripts/brand/build.mjs';
import { composeRecipe, previewProblems, recipePaletteProblems, sha256Of } from '#scripts/brand/compose.mjs';

/** A drawing holding one path per attribute string. */
const drawingOf = (paths: readonly string[]): string => {
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">',
    ...paths.map((attributes) => {
      return `  <path ${attributes}/>`;
    }),
    '</svg>',
  ].join('\n');
};

/** A two-role test logo: a jar, then its lid. */
const LOGO = {
  colors: { jar: '#111111', lid: '#222222' },
  master: parseMaster(drawingOf(['data-role="jar" d="M1 1Z"', 'data-role="lid" d="M2 2Z"'])),
};

/** A test part with a ground, which the build leaves out. */
const PART = parsePart(drawingOf(['data-role="ground" d="M0 0Z" fill="#F3ECDD"', 'd="M3 3Z" fill="#333333"']));

/** What the test recipes draw from. */
const SOURCES = {
  logos: new Map([['test-config', LOGO]]),
  parts: new Map([['parts/tool.svg', PART]]),
};

/** A test recipe: the logo, then the part. */
const RECIPE = {
  file: 'test-config/illustrations/scene.svg',
  ground: '#F3ECDD',
  height: 50,
  layers: [
    { kind: 'logo', source: 'test-config', transform: 'scale(0.5)' },
    { kind: 'part', source: 'parts/tool.svg', transform: 'translate(10 0)' },
  ],
  width: 100,
} as const;

describe('composeRecipe', () => {
  test('draws the ground, then each layer in a group with its transform, the part without its ground', () => {
    expect(composeRecipe(RECIPE, SOURCES)).toBe(
      [
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 50" width="100" height="50">',
        '  <rect width="100" height="50" fill="#F3ECDD"/>',
        '  <g transform="scale(0.5)">',
        '    <path d="M1 1Z" fill="#111111"/>',
        '    <path d="M2 2Z" fill="#222222"/>',
        '  </g>',
        '  <g transform="translate(10 0)">',
        '    <path d="M3 3Z" fill="#333333"/>',
        '  </g>',
        '</svg>',
        '',
      ].join('\n')
    );
  });

  test('leaves out a role, and draws a part after a role, between the logo layers', () => {
    const svg = composeRecipe(
      {
        ...RECIPE,
        layers: [
          {
            insert: [{ after: 'jar', part: 'parts/tool.svg', transform: 'rotate(5)' }],
            kind: 'logo',
            omit: ['lid'],
            source: 'test-config',
            transform: 'scale(0.5)',
          },
        ],
      },
      SOURCES
    );

    expect(svg).toContain(
      [
        '  <g transform="scale(0.5)">',
        '    <path d="M1 1Z" fill="#111111"/>',
        '  </g>',
        '  <g transform="rotate(5)">',
        '    <path d="M3 3Z" fill="#333333"/>',
        '  </g>',
        '</svg>',
      ].join('\n')
    );
    expect(svg).not.toContain('#222222');
  });

  test('writes a social preview text as one escaped <text> line in Charcoal', () => {
    const text = { baseline: 340, left: 560, size: 56, value: 'a & <b>' };

    expect(composeRecipe({ ...RECIPE, text }, SOURCES)).toContain(
      [
        '  <text x="560" y="340"',
        'font-family=\'"Segoe UI", "Helvetica Neue", Arial, sans-serif\'',
        'font-size="56" font-weight="600" fill="#1F2421">a &amp; &lt;b&gt;</text>',
      ].join(' ')
    );
  });

  test.each([
    [
      'a part that is not there',
      { kind: 'part', source: 'parts/nope.svg', transform: '' },
      'there is no part parts/nope.svg',
    ],
    [
      'a package that is not there',
      { kind: 'logo', source: 'nope-config', transform: '' },
      'there is no package nope-config',
    ],
    [
      'a role the logo does not have',
      { kind: 'logo', omit: ['pot'], source: 'test-config', transform: '' },
      'the test-config logo has no role "pot"',
    ],
    [
      'a part drawn after a role the recipe leaves out',
      {
        insert: [{ after: 'lid', part: 'parts/tool.svg', transform: '' }],
        kind: 'logo',
        omit: ['lid'],
        source: 'test-config',
        transform: '',
      },
      'a part is drawn after the role "lid", which the recipe leaves out',
    ],
  ] as const)('refuses %s', (_case, layer, message) => {
    expect(() => {
      return composeRecipe({ ...RECIPE, layers: [layer] }, SOURCES);
    }).toThrow(message);
  });
});

describe('previewProblems', () => {
  const svg = composeRecipe(RECIPE, SOURCES);
  const built = new Map([[RECIPE.file, svg]]);

  test('passes when the PNG was rendered from the SVG the build makes', () => {
    const preview = { png: 'test-config/p.png', sha256: sha256Of(svg) };

    expect(previewProblems([{ ...RECIPE, preview }], built)).toEqual([]);
  });

  test('names a PNG rendered from an older SVG', () => {
    const preview = { png: 'test-config/p.png', sha256: 'old' };

    expect(previewProblems([{ ...RECIPE, preview }], built)).toEqual([
      [
        'docs/brand/test-config/p.png: rendered from an older test-config/illustrations/scene.svg;',
        'render it again (docs/brand/README.md) and record the SVG\'s new SHA-256 in its recipe',
      ].join(' '),
    ]);
  });
});

describe('recipePaletteProblems', () => {
  test('names a ground or a text color that is not in the palette', () => {
    const text = { baseline: 0, left: 0, size: 1, value: 'x' };

    expect(recipePaletteProblems(['#ABCDEF'], [{ ...RECIPE, text }])).toEqual([
      'the ground of test-config/illustrations/scene.svg uses #F3ECDD, which is not in the palette',
      'the text of test-config/illustrations/scene.svg uses #1F2421, which is not in the palette',
    ]);
  });
});

```

```ts edit path=__tests__/brand-build.test.ts
<<<<<<< find
    expect(masterPathOf(TEST_PACKAGE)).toBe('test-config/source/tree-mark.svg');
    expect(builtFoldersOf(TEST_PACKAGE)).toEqual(['test-config/icons', 'test-config/logo']);
  });
=======
    expect(masterPathOf(TEST_PACKAGE)).toBe('test-config/source/tree-mark.svg');
    expect(builtFoldersOf(TEST_PACKAGE)).toEqual([
      'test-config/icons',
      'test-config/illustrations',
      'test-config/logo',
    ]);

  });
>>>>>>> replace
```

```ts edit path=__tests__/brand-command.test.ts
<<<<<<< find

    expect(output).toBe('check:brand: all 12 built files match their masters\n');
  });
=======

    expect(output).toBe('check:brand: all 14 built files match their masters and recipes\n');
  });
>>>>>>> replace
```

Run: `npx vitest run __tests__/brand-build.test.ts __tests__/brand-compose.test.ts __tests__/brand-command.test.ts`
Expected: FAIL. `brand-compose.test.ts` fails to load, as there is no `compose.mjs`; `builtFoldersOf` has no
`illustrations`; and the command still reports 12 files.

- [ ] **Step 2: Write the composer and the recipes**

```js path=scripts/brand/compose.mjs
/**
 * Composes the illustrations from recipes (brand-assets spec, IMG-8 to IMG-8d, IMG-11 and BUILD-10). A recipe
 * places a package's logo, in its light colorway, and approved parts on a ground; the build copies their paths
 * inline, each layer inside a `<g>` with its `transform`, and leaves each part's ground out. Neither a logo nor a
 * part defines an `id` (each holds only paths, and a path may carry no `id`), so there is none to prefix. Nothing
 * here reads or writes a file: scripts/brand.mjs does.
 */
import { createHash } from 'node:crypto';

import { pathLine } from './build.mjs';

/** The color of a social preview's text: Charcoal (IMG-8d). */
const TEXT_COLOR = '#1F2421';

/** The font stack of a social preview's text (IMG-8d). */
const TEXT_FONT = '"Segoe UI", "Helvetica Neue", Arial, sans-serif';

/** The role of a part's ground, which the build leaves out (IMG-8a). */
const GROUND_ROLE = 'ground';

/** Finds each character a text's value must escape in SVG. */
const ESCAPED_PATTERN = /[&<>]/gu;

/** Each escaped character's entity. */
const ENTITIES = Object.freeze({ '&': '&amp;', '<': '&lt;', '>': '&gt;' });

/** What a problem with a stale social preview says to do (IMG-11). */
const RENDER_AGAIN = 'render it again (docs/brand/README.md) and record the SVG\'s new SHA-256 in its recipe';

/**
 * A part drawn after one role of a logo, between its layers (IMG-8): tweezers inside the glass, behind the rim.
 *
 * @typedef {object} InsertedPart
 * @property {string} after - The logo role it is drawn after: after that role's last path.
 * @property {string} part - The part's path under docs/brand.
 * @property {string} transform - Where it goes, in the image's own coordinates.
 */

/**
 * One layer of a recipe: a package's logo or a part, drawn in the order the recipe lists them.
 *
 * @typedef {object} Layer
 * @property {readonly InsertedPart[]} [insert] - A logo's parts drawn between its layers.
 * @property {'logo' | 'part'} kind - What it draws.
 * @property {readonly string[]} [omit] - A logo's roles left out, such as the lid of an open jar.
 * @property {string} source - The package's folder for a logo, such as `eslint-config`, or the part's path
 * under docs/brand.
 * @property {string} transform - Where it goes, in the image's own coordinates, applied to the logo's paths in
 * its master's viewBox or the part's in its own.
 */

/**
 * A social preview's one line of text: its package's name (IMG-8d).
 *
 * @typedef {object} RecipeText
 * @property {number} baseline - The y of its baseline.
 * @property {number} left - The x of its left edge.
 * @property {number} size - Its font size.
 * @property {string} value - What it says.
 */

/**
 * The PNG rendered from a recipe's image, and the SHA-256 of the SVG it was rendered from (IMG-11).
 *
 * @typedef {object} RecipePreview
 * @property {string} png - The PNG's path under docs/brand.
 * @property {string} sha256 - The SHA-256, in hex, of the built SVG the PNG was rendered from.
 */

/**
 * One composed image (IMG-8a).
 *
 * @typedef {object} Recipe
 * @property {string} file - The image's path under docs/brand.
 * @property {string} ground - Its ground's color.
 * @property {number} height - Its height.
 * @property {readonly Layer[]} layers - What it draws, in order.
 * @property {RecipePreview} [preview] - The PNG rendered from it, for a social preview.
 * @property {RecipeText} [text] - Its one line of text, for a social preview.
 * @property {number} width - Its width.
 */

/**
 * A package's logo as a recipe draws it: its master and its light colors.
 *
 * @typedef {object} RecipeLogo
 * @property {Readonly<Record<string, string>>} colors - Each role's light color.
 * @property {import('./build.mjs').Master} master - Its master.
 */

/**
 * What the recipes draw from: each package's logo, and each part.
 *
 * @typedef {object} Sources
 * @property {ReadonlyMap<string, RecipeLogo>} logos - Each package's logo, by its folder.
 * @property {ReadonlyMap<string, import('./build.mjs').Master>} parts - Each part, by its path under docs/brand.
 */

/**
 * A layer's paths inside a `<g>` with its transform.
 *
 * @param {string} transform - The layer's transform.
 * @param {readonly string[]} lines - Its `<path>` lines.
 * @returns {string[]} The group's lines; none when it draws nothing.
 */
const group = (transform, lines) => {
  if (lines.length === 0) {
    return [];
  }

  return [`  <g transform="${transform}">`, ...lines, '  </g>'];
};

/**
 * A part's paths, in its own colors, without its ground.
 *
 * @param {import('./build.mjs').Master} part - The part.
 * @returns {string[]} One `<path>` line per path.
 */
const partLines = (part) => {
  return part.paths
    .filter((path) => {
      return path.role !== GROUND_ROLE;
    })
    .map((path) => {
      return pathLine(path, path.color, '    ');
    });
};

/**
 * Finds a part a recipe names.
 *
 * @param {Sources} sources - What the recipes draw from.
 * @param {string} name - The part's path under docs/brand.
 * @returns {import('./build.mjs').Master} The part.
 * @throws {Error} When there is no such part.
 */
const partOf = (sources, name) => {
  const part = sources.parts.get(name);

  if (part === undefined) {
    throw new Error(`there is no part ${name}`);
  }

  return part;
};

/**
 * A logo layer's groups: the logo's paths in its light colors, without the roles it leaves out, split around
 * each part inserted after one of its roles.
 *
 * @param {Layer} layer - The logo layer.
 * @param {Sources} sources - What the recipes draw from.
 * @returns {string[]} Its lines.
 * @throws {Error} When the package, a left-out role or an insert's role isn't there, or a part is inserted
 * after a role the layer leaves out.
 */
const logoLines = (layer, sources) => {
  const logo = sources.logos.get(layer.source);

  if (logo === undefined) {
    throw new Error(`there is no package ${layer.source}`);
  }

  const roles = new Set(
    logo.master.paths.map((path) => {
      return path.role;
    })
  );
  const omit = new Set(layer.omit ?? []);
  const inserts = layer.insert ?? [];

  for (const role of [
    ...omit,
    ...inserts.map((insert) => {
      return insert.after;
    }),
  ]) {
    if (!roles.has(role)) {
      throw new Error(`the ${layer.source} logo has no role "${role}"`);
    }
  }

  for (const insert of inserts) {
    if (omit.has(insert.after)) {
      throw new Error(`a part is drawn after the role "${insert.after}", which the recipe leaves out`);
    }
  }

  /** @type {string[]} */
  const lines = [];
  /** @type {string[]} */
  let pending = [];

  logo.master.paths.forEach((path, index) => {
    if (!omit.has(path.role)) {
      pending.push(pathLine(path, logo.colors[path.role] ?? '', '    '));
    }

    const last = logo.master.paths.slice(index + 1).every((next) => {
      return next.role !== path.role;
    });

    if (!last) {
      return;
    }

    const here = inserts.filter((insert) => {
      return insert.after === path.role;
    });

    if (here.length === 0) {
      return;
    }

    lines.push(...group(layer.transform, pending));
    pending = [];

    for (const insert of here) {
      lines.push(...group(insert.transform, partLines(partOf(sources, insert.part))));
    }
  });

  lines.push(...group(layer.transform, pending));

  return lines;
};

/**
 * Escapes a text's value for SVG.
 *
 * @param {string} value - The text.
 * @returns {string} It, with `&`, `<` and `>` as entities.
 */
const escape = (value) => {
  return value.replace(ESCAPED_PATTERN, (character) => {
    return ENTITIES[/** @type {keyof typeof ENTITIES} */ (character)];
  });
};

/**
 * A social preview's text, as one `<text>` line (IMG-8d).
 *
 * @param {RecipeText} text - The text.
 * @returns {string} Its line.
 */
const textLine = ({ baseline, left, size, value }) => {
  const font = `font-family='${TEXT_FONT}' font-size="${size}" font-weight="600"`;

  return `  <text x="${left}" y="${baseline}" ${font} fill="${TEXT_COLOR}">${escape(value)}</text>`;
};

/**
 * Builds one recipe's image.
 *
 * @param {Recipe} recipe - The recipe.
 * @param {Sources} sources - What the recipes draw from.
 * @returns {string} The SVG.
 * @throws {Error} When the recipe names a package, part or role that isn't there.
 */
export const composeRecipe = (recipe, sources) => {
  const { height, width } = recipe;
  const size = `width="${width}" height="${height}"`;
  const layers = recipe.layers.flatMap((layer) => {
    return layer.kind === 'logo'
      ? logoLines(layer, sources)
      : group(layer.transform, partLines(partOf(sources, layer.source)));
  });
  const text = recipe.text ? [textLine(recipe.text)] : [];

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" ${size}>`,
    `  <rect ${size} fill="${recipe.ground}"/>`,
    ...layers,
    ...text,
    '</svg>',
    '',
  ].join('\n');
};

/**
 * The SHA-256 of a text, in hex.
 *
 * @param {string} text - The text.
 * @returns {string} Its hash.
 */
export const sha256Of = (text) => {
  return createHash('sha256').update(text).digest('hex');
};

/**
 * Checks each recipe's PNG against the SVG it was rendered from (IMG-11).
 *
 * @param {readonly Recipe[]} recipes - The recipes.
 * @param {ReadonlyMap<string, string>} built - What the build made.
 * @returns {string[]} One line per PNG rendered from an SVG that has since changed.
 */
export const previewProblems = (recipes, built) => {
  return recipes.flatMap((recipe) => {
    if (recipe.preview === undefined || sha256Of(built.get(recipe.file) ?? '') === recipe.preview.sha256) {
      return [];
    }

    return [`docs/brand/${recipe.preview.png}: rendered from an older ${recipe.file}; ${RENDER_AGAIN}`];

  });
};

/**
 * Checks the colors the recipes write, each ground and each social preview's text, against the palette
 * (BUILD-10).
 *
 * @param {readonly string[]} palette - The palette's hex values.
 * @param {readonly Recipe[]} recipes - The recipes.
 * @returns {string[]} One line per color that is not in the palette; empty when every color is.
 */
export const recipePaletteProblems = (palette, recipes) => {
  const known = new Set(palette);

  return recipes.flatMap((recipe) => {
    /** @type {[string, string][]} */
    const colors = [[recipe.ground, `the ground of ${recipe.file}`]];

    if (recipe.text) {
      colors.push([TEXT_COLOR, `the text of ${recipe.file}`]);
    }

    return colors
      .filter(([color]) => {
        return !known.has(color);
      })
      .map(([color, where]) => {
        return `${where} uses ${color}, which is not in the palette`;
      });
  });
};
```

```js path=scripts/brand/recipes.mjs
/**
 * The composed images (brand-assets spec, IMG-8a): each one's frame, ground and layers, laid out as the family
 * layouts in docs/brand/README.md say (IMG-8b). A transform places a logo in its master's viewBox, or a part in
 * its 1280-square one, in the image's own coordinates.
 *
 * @type {readonly import('./compose.mjs').Recipe[]}
 */
export const RECIPES = Object.freeze([
  {
    file: 'eslint-config/illustrations/hero.svg',
    ground: '#F3ECDD',
    height: 640,
    layers: [
      { kind: 'part', source: 'parts/bench.svg', transform: 'translate(122.2 -15.6) scale(0.684)' },
      { kind: 'logo', source: 'eslint-config', transform: 'translate(240 -59) scale(0.5)' },
      {
        kind: 'part',
        source: 'eslint-config/parts/shears.svg',
        transform: 'translate(815 245) rotate(25) scale(0.4) translate(-600 -640)',
      },
    ],
    width: 1280,
  },
  {
    file: 'eslint-config/illustrations/social-preview.svg',
    ground: '#F3ECDD',
    height: 640,
    layers: [{ kind: 'logo', source: 'eslint-config', transform: 'translate(-96.8 5.7) scale(0.62)' }],
    preview: {
      png: 'eslint-config/social-preview.png',
      sha256: '25b0ab74da15d756834578d9d3703a38e46e5be2df0ec102eb69c4f7b7d0fbc9',
    },
    text: { baseline: 340, left: 560, size: 56, value: '@dabay6/eslint-config' },
    width: 1280,
  },
]);
```

```js edit path=scripts/brand/build.mjs
<<<<<<< find
 */
const pathLine = (path, color, indent) => {
  const transform = path.transform ? ` transform="${path.transform}"` : '';
=======
 */
export const pathLine = (path, color, indent) => {
  const transform = path.transform ? ` transform="${path.transform}"` : '';
>>>>>>> replace
<<<<<<< find
export const builtFoldersOf = (brandPackage) => {
  return [`${brandPackage.folder}/icons`, `${brandPackage.folder}/logo`];
};
=======
export const builtFoldersOf = (brandPackage) => {
  return [`${brandPackage.folder}/icons`, `${brandPackage.folder}/illustrations`, `${brandPackage.folder}/logo`];

};
>>>>>>> replace
```

```js edit path=scripts/brand.mjs
<<<<<<< find
/**
 * `npm run brand` writes every listed package's logo colorways and favicon from its master, and
 * `npm run check:brand` writes nothing and fails when a committed built file differs from what its
 * master builds, is missing, or is not made by the build (brand-assets spec, BUILD-1 to BUILD-5).
 * Both stop before writing anything when a master and its package's colors disagree (BUILD-8), or when
=======
/**
 * `npm run brand` writes every listed package's logo colorways and favicon from its master, and each composed
 * image from its recipe (IMG-8a), and `npm run check:brand` writes nothing and fails when a committed built file
 * differs from what the build makes, is missing, or is not made by the build (brand-assets spec, BUILD-1 to
 * BUILD-5), or when a social preview's PNG was rendered from an older SVG (IMG-11).
 * Both stop before writing anything when a master and its package's colors disagree (BUILD-8), or when
>>>>>>> replace
<<<<<<< find

import { buildPackage, builtFoldersOf, checkBrand, masterPathOf, paletteProblems, parsePart } from './brand/build.mjs';
import { PACKAGES, PALETTE } from './brand/packages.mjs';

=======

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

>>>>>>> replace
<<<<<<< find
/**
 * Builds every listed package's files in memory.
 *
 * @returns {Promise<Map<string, string>>} Each file's text, by its path under docs/brand.
 * @throws {Error} When a master can't be read or disagrees with its package's colors; the message starts
 * with the master's path.
 */
const buildAll = async () => {
  const files = await Promise.all(
=======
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
>>>>>>> replace
<<<<<<< find
      try {
        return [...buildPackage(brandPackage, await readFile(join(BRAND, masterPathOf(brandPackage)), 'utf8'))];
      } catch (error) {
=======
      try {
        const text = await readFile(join(BRAND, masterPathOf(brandPackage)), 'utf8');
        const logoFiles = [...buildPackage(brandPackage, text)];

        logos.set(brandPackage.folder, { colors: brandPackage.light, master: parseMaster(text) });

        return logoFiles;
      } catch (error) {
>>>>>>> replace
<<<<<<< find
  );

  return new Map(files.flat());
};
=======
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
>>>>>>> replace
<<<<<<< find
  try {
    built = await buildAll();
    offPalette = paletteProblems(PALETTE, PACKAGES, await readParts());
  } catch (error) {
=======
  try {
    const parts = await readParts();

    built = await buildAll(parts);
    offPalette = [...paletteProblems(PALETTE, PACKAGES, parts), ...recipePaletteProblems(PALETTE, RECIPES)];
  } catch (error) {
>>>>>>> replace
<<<<<<< find

    const problems = checkBrand(built, await readBuilt());

=======

    const problems = [...checkBrand(built, await readBuilt()), ...previewProblems(RECIPES, built)];

>>>>>>> replace
<<<<<<< find

    process.stdout.write(`${NAME}: all ${built.size} built files match their masters\n`);

=======

    process.stdout.write(`${NAME}: all ${built.size} built files match their masters and recipes\n`);

>>>>>>> replace
<<<<<<< find
  // Write mode only warns about stray files and still exits 0; `check:brand` is what fails on them.
  for (const problem of checkBrand(built, await readBuilt())) {
    process.stderr.write(`${NAME}: ${problem}\n`);
=======
  // Write mode only warns about stray files and still exits 0; `check:brand` is what fails on them.
  for (const problem of [...checkBrand(built, await readBuilt()), ...previewProblems(RECIPES, built)]) {

    process.stderr.write(`${NAME}: ${problem}\n`);
>>>>>>> replace
```

- [ ] **Step 3: Document drawing a part, composing an image and rendering the social preview**

````md edit path=docs/brand/README.md
<<<<<<< find
- **Every image is self-contained SVG:** no `class`, `style`, scripts or external links.

=======
- **Every image is self-contained SVG:** no `class`, `style`, scripts or external links.
- **Every illustration sits on Warm cream,** the social previews included, with no drop shadows: the parts have
  one set of colors, and their Charcoal metal would vanish on a dark ground.

>>>>>>> replace
<<<<<<< find
| `parts/bench.svg`; `eslint-config/parts/shears.svg`, `wire.svg`, `cutters.svg`; `biome-config/parts/tweezers.svg`, `mister.svg` | The approved parts the illustrations are composed from: `parts/` for both packages, a package's own `parts/` for one | drawn by hand as SVG by an AI coding assistant, with the owner's direction and approval |

=======
| `parts/bench.svg`; `eslint-config/parts/shears.svg`, `wire.svg`, `cutters.svg`; `biome-config/parts/tweezers.svg`, `mister.svg` | The approved parts the illustrations are composed from: `parts/` for both packages, a package's own `parts/` for one | drawn by hand as SVG by an AI coding assistant, with the owner's direction and approval |
| `eslint-config/illustrations/hero.svg`, `social-preview.svg` | The hero and the social preview, composed from the light logo and the parts | `npm run brand`, from `scripts/brand/recipes.mjs` |
| `eslint-config/social-preview.png` | The social preview as GitHub needs it, 1280 × 640 | rendered with Edge from the SVG |

>>>>>>> replace
<<<<<<< find

Drafting in Stitch runs on Windows only:

=======

Rebuilding the logos and the illustrations needs only Node, on any system. Rendering an image to check it, and
rendering the social preview's PNG, needs Microsoft Edge (below). The Stitch scripts, which drafted the logos
and run on Windows only, need:

>>>>>>> replace
<<<<<<< find
  download each screen, and send only to `https://stitch.googleapis.com`;
- Microsoft Edge, for rendering an image to check it (below).

Rebuilding the logos needs only Node, on any system.

=======
  download each screen, and send only to `https://stitch.googleapis.com`;
- Microsoft Edge.

>>>>>>> replace
<<<<<<< find
Drafts** (`drafts`), where everything is drafted, and **dabay6 lint configs** (`project`), which holds only
the approved Stitch drafts: the two light logos and each part approved as drawn. Every screen title starts with
`ESL` (eslint-config), `BIO` (biome-config) or `FAM` (both), because the scripts name each screen's output
=======
Drafts** (`drafts`), where everything is drafted, and **dabay6 lint configs** (`project`), which holds only
the two approved light logos. No new art goes through Stitch: the parts are drawn by hand, and the scripts below
stay as the record of how the logos were drafted. Every screen title starts with
`ESL` (eslint-config), `BIO` (biome-config) or `FAM` (both), because the scripts name each screen's output
>>>>>>> replace
<<<<<<< find

## Drafting a part

Stitch variants redraw their subject, so nothing is made as a variant any more: each new element is drafted as
one standalone part, approved, and composed by the build.

```powershell
./.stitch/generate.ps1 -Kind part -Title 'FAM SHEARS Shears' -Parts base, brand, kinds/part, screens/fam-shears
```

Each run writes `.stitch/out/<slug>/` (git-ignored), where the slug is the title in lower case with each run of
other characters turned into one hyphen: `prompt.txt`, `response.json`, `screen.html`, `screen.png`, and the
drawing as `part.svg` (or `mark.svg` for a logo), or `image.jpg` when Stitch drew a picture instead. Running a
title again overwrites its folder.

An approved part is converted by hand to plain paths (its rectangles and ellipses as paths, its group
transforms moved onto each path, Stitch's classes removed) and committed; its look must not change.

=======

## Drawing a part

A part is one element an image is built from: a tool, a prop such as the bench, or a spot's own piece. It is
drawn by hand, written directly as SVG path data a shape at a time, and checked by rendering it:

- a root `<svg>` with `viewBox="0 0 1280 1280"`, holding only `<path>` elements;
- the first path is the Warm cream ground, `data-role="ground"`, which the build leaves out;
- each path has `d` and its own `fill`, or a `stroke` and `stroke-width` with `fill="none"`, and may have
  `stroke-linecap`, `stroke-linejoin` and `transform`; nothing else, and every color from the palette;
- a hole is a second subpath drawn the opposite way round to the first, as no `fill-rule` is allowed; a hole too
  small to show anything behind it, such as the dot in the shears' pivot, may be a small Warm cream shape on top;
- every color is opaque: a soft effect, such as fog on the glass, is opaque white shapes.

The owner approves a part from an Edge render at full size, and at a size where the drawing is about 96 px
across. It is then committed under `parts/` when both packages use it, or under the package's own `parts/`, and
the table above records who drew it. A part changed after approval is approved again.

## The Stitch scripts

`generate.ps1` drafted the logos. Each run wrote `.stitch/out/<slug>/` (git-ignored), where the slug is the
title in lower case with each run of other characters turned into one hyphen: `prompt.txt`, `response.json`,
`screen.html`, `screen.png`, and the drawing as `mark.svg` (or `part.svg` for a part), or `image.jpg` when Stitch
drew a picture instead. Running a title again overwrote its folder.

>>>>>>> replace
<<<<<<< find

## Rebuilding the logos

```bash
npm run brand         # writes each package's logo/ and icons/ from its master
npm run check:brand   # a CI step: fails when a built file differs from its master
```

Change the colors in `scripts/brand/packages.mjs`, never by editing a built file: `check:brand` fails on a hand
edit, and on a file in `logo/` or `icons/` that the build doesn't make.

=======

## Composing an image

Each illustration is a recipe in `scripts/brand/recipes.mjs`: its file, its frame, its ground and its layers,
drawn in order. A layer is a package's logo, in its light colors, or a part, each with a `transform` in the
image's own coordinates, applied to the logo's paths as they sit in its master's viewBox, or to the part's in its
1280-square one. A logo layer may leave roles out (`omit`), such as an open jar's lid, and draw parts after one
of its roles (`insert`), such as tweezers inside the glass, behind the rim. A social preview also has one line of
text, its package's name. The logos' shapes are never edited, redrawn or recolored.

Every recipe follows its image type's family layout, so the two packages' images match:

| Image | Frame | Layout |
|---|---|---|
| Hero | 1280 × 640 | The bench, centered at x 560, its top at y 388. The subject stands on it, centered at about x 550, about 350 px tall (55% of the frame). The tool works at the subject's right edge, rotated, its grips outside the subject |
| Social preview | 1280 × 640 | The subject on the left, from x 68, about 430 px tall (68% of the frame), centered on the frame's height. The package's name at x 560, its baseline at y 340, 56 px, in Charcoal |

An image is approved from an Edge render at its size (below); then `npm run brand` writes it.

## Rebuilding

```bash
npm run brand         # writes each package's logo/, icons/ and illustrations/
npm run check:brand   # a CI step: fails when a built file differs from what the build makes
```

Change the colors in `scripts/brand/packages.mjs` and the images in `scripts/brand/recipes.mjs`, never by
editing a built file: `check:brand` fails on a hand edit, and on a file in `logo/`, `icons/` or `illustrations/`
that the build doesn't make.

>>>>>>> replace
<<<<<<< find

## The social preview
=======

The page shows the SVG with nothing around it:

```html
<html><body style="margin:0"><img src="file:///C:/path/to/image.svg" width="1024" height="1024"></body></html>
```

Keep the page and the screenshot outside the repository, and give the screenshot a short path: Edge writes
nothing, without an error, when it can't.

### Rendering a social preview

A social preview's PNG is rendered at 1280 × 640 from its built SVG, with the page's `<img>` at that size and
`--window-size=1280,640`, and saved as the package's `social-preview.png`. Its recipe records the SHA-256 of the
SVG it was rendered from, and `check:brand` fails when the built SVG's hash differs. After changing a social
preview, rebuild, render the PNG again, check it by eye, and put the SVG's new hash in its recipe:

```bash
node -e "const { createHash } = require('node:crypto'); console.log(createHash('sha256').update(require('node:fs').readFileSync(process.argv[1], 'utf8')).digest('hex'))" docs/brand/eslint-config/illustrations/social-preview.svg
```


## The social preview
>>>>>>> replace
<<<<<<< find
2. Under **Social preview**, choose **Edit**, then **Upload an image**.
3. Pick the package's `social-preview.png` from this folder and save.
4. Check it: paste the repository's URL into a chat app or a link-preview tool.
=======
2. Under **Social preview**, choose **Edit**, then **Upload an image**.
3. Pick the package's `social-preview.png`, such as `eslint-config/social-preview.png`, and save.

4. Check it: paste the repository's URL into a chat app or a link-preview tool.
>>>>>>> replace
````

- [ ] **Step 4: Build the images**

Run: `npm run brand`
Expected: `brand: wrote 14 files under docs/brand`, with no other line: the social preview's hash in its recipe
already matches the SVG the build writes.

Run: `node -e "const { createHash } = require('node:crypto'); console.log(createHash('sha256').update(require('node:fs').readFileSync(process.argv[1], 'utf8')).digest('hex'))" docs/brand/eslint-config/illustrations/social-preview.svg`
Expected: `25b0ab74da15d756834578d9d3703a38e46e5be2df0ec102eb69c4f7b7d0fbc9`

- [ ] **Step 5: Render the social preview's PNG**

In PowerShell 7, from the repository root:

```powershell
$svg = (Resolve-Path docs/brand/eslint-config/illustrations/social-preview.svg).Path -replace '\\', '/'
$page = Join-Path $env:TEMP 'social-preview.html'
Set-Content $page "<html><body style=""margin:0""><img src=""file:///$svg"" width=""1280"" height=""640""></body></html>"
& "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe" --headless=new --hide-scrollbars --window-size=1280,640 --screenshot="$env:TEMP\sp.png" "file:///$($page -replace '\\', '/')"
Copy-Item "$env:TEMP\sp.png" docs/brand/eslint-config/social-preview.png
```
Expected: `docs/brand/eslint-config/social-preview.png` is a 1280 × 640 PNG showing the bonsai on the left and
`@dabay6/eslint-config` in Charcoal on the right, as the owner approved it. Show it to the owner.

- [ ] **Step 6: Run the tests and the check**

Run: `npx vitest run __tests__/brand-build.test.ts __tests__/brand-compose.test.ts __tests__/brand-command.test.ts`
Expected: PASS, 43 tests.

Run: `npm run check:brand`
Expected: `check:brand: all 14 built files match their masters and recipes`

- [ ] **Step 7: Format, check and commit**

Run: `yak stack format`, then `yak stack check`
Expected: no problems in the files above.

```bash
git add scripts/brand/compose.mjs scripts/brand/recipes.mjs scripts/brand/build.mjs scripts/brand.mjs __tests__/brand-compose.test.ts __tests__/brand-build.test.ts __tests__/brand-command.test.ts docs/brand/README.md docs/brand/eslint-config/illustrations docs/brand/eslint-config/social-preview.png
git commit -m "feat(brand): compose the hero and social preview from recipes"
```
Expected: the commit hooks pass and the commit is made.
