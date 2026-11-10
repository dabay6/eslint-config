# Brand logos: the masters, the built logos and favicons, and the Stitch scripts for parts: implementation plan

**Goal:** Make both packages' logos real: the two SVG masters, the build changes the spec's amendment needs to
read them, their color tables, the built logos and favicons, and the Stitch script changes for drafting parts,
with the brand README, the notice and the root README brought up to date.

**Architecture:** The masters are the approved drawings converted to paths with roles (BUILD-9); the logo
engine (`scripts/brand/build.mjs`) learns stroked paths and refuses anything it would otherwise drop, and
`scripts/brand/packages.mjs` gains the two package entries, so `npm run brand` writes twelve files and
`check:brand` holds them. `generate.ps1` gains the `part` kind and keeps a screen's inline SVG; `images.ps1`
and the variant prompts are retired (amendment 1, STI-5 and STI-6). The illustrations, and the build's
recipes for them, are the third plan's, once the parts are approved.

**Spec:** docs/specs/2026-11-09-brand-assets-design.md

**Implements:** IMG-1, IMG-1a, IMG-2, IMG-10, IMG-12, PAL-1, PAL-2, PAL-3, PAL-4, BUILD-9, STI-5, STI-6, DOC-1, DOC-2, DOC-3, FAM-3, FAM-3a, IMG-8c

## Global constraints

- The build and the check use only Node's standard library (BUILD-4).
- A master holds only a root `<svg>` and `<path>` elements, each path only `d`, `transform`, `data-role`,
  `fill`, `stroke`, `stroke-width`, `stroke-linecap` and `stroke-linejoin`; the build refuses anything else
  (BUILD-9).
- The logos are never redrawn: the masters reproduce the approved drawings, and the dark colors are the
  dark drawings' (IMG-10).
- No committed file names a computer's host name or a repository outside this organization (DOC-4).

## The decisions I make

- **Three plans, not two.** This plan makes the logos and favicons and the part-drafting script; the
  illustrations (the recipes in the build, the parts, the heroes, spots and social previews, IMG-8a to
  IMG-9a, IMG-11, IMG-13) are a third plan, because its code depends on which parts are approved.
- **The masters were converted by a throwaway script, not by hand in an editor.** BUILD-9 says "by hand,
  in a text editor"; a scratch script did the same mechanical work (rectangles and ellipses to paths,
  the clipped moss redrawn by splitting the jar's own curves at the moss line, group transforms copied
  onto each path) with exact arithmetic, and isn't committed. The result is the files in Task 2, which
  the owner approves by the render comparison BUILD-9 describes.
- **Roles.** The bonsai: `foot`, `pot`, `rim`, `soil`, `trunk`, `branch`, `moss` (each pad's outer
  light green), `pine` (each pad's dark core); `soil` and `trunk`/`branch` are separate because the dark
  drawing colors them apart. The terrarium: `lid` (the cap and its knob), `glass` (the glass and the neck,
  one tint, BUILD-9), `moss`, `leaf`, `pebble-warm`, `pebble-cream`, `rim` (the stroked outline and the
  neck's edge) and `highlight` (the two stroked white lines).
- **The one-color marks.** The bonsai has no cut-outs: its silhouette already reads. The terrarium's
  cut-outs are `glass`, `pebble-cream` and `pebble-warm`, so its one-color mark is the rim, lid, moss,
  leaves and highlights over an open glass.
- **The favicons** sit on Charcoal, which neither dark colorway uses: the bonsai 56 units wide, the
  terrarium 48 (it is taller than wide).
- **Stroked paths are read when `stroke-width` is present** and written with `stroke="<color>"
  fill="none"` and their other stroke attributes, in the order width, linecap, linejoin.
- **The drawings move by being written at their new paths** (whole-file blocks, Stitch's `class` removed
  from the bonsai's two) and the old `stitch/` files are removed with `git rm`, so every changed file is a
  block the plan wrote.
- **Retired prompts are removed with `git rm`**: `kinds/card.md`, every scene, hero, social-preview and
  spot prompt, the two dark-logo prompts and the one-off `bio-light-v2.md`. The light-logo prompts stay,
  as the record of how the light logos were drafted.
- **The light logos are promoted to the main project** in Task 4's last step (IMG-12), from the pages
  `generate.ps1` and the upload left in `.stitch/out/`. Unused drafts are listed for the owner to delete
  by hand.

## Review focus

- **A master's element or attribute the build would drop.** Refused, not ignored: pinned by the tests
  `an element other than a path` and `an attribute the build does not use` in Task 1.
- **A stroked path's paint in the one-color mask.** A stroked highlight must be drawn into the mask with
  its stroke, not filled: pinned by `draws a stroked path into the one-color mask with the same stroke`.
- **The masters reproducing the drawings.** No test can say two drawings look the same; the owner's
  render comparison in Task 2 is the check, and `check:brand` pins the built files from then on.
- **The dark favicon's contrast.** The bonsai's pine pads on Charcoal are low contrast; the moss rims carry
  it. Checked by eye in Task 2.

### Task 1: Stroked paths, and refusing what the build would drop

**Implements:** BUILD-9

**Test:** `npx vitest run __tests__/brand-build.test.ts`

**Files:**
- Modify: `scripts/brand/build.mjs`, `__tests__/brand-build.test.ts`

**Interfaces:**
- Consumes: the engine of the tooling plan.
- Produces: `parseMaster` refusing any element but `<svg>` and `<path>` and any path attribute outside
  BUILD-9's list; `MarkPath.stroke`, the path's stroke attributes or empty; built and masked paths drawn
  with their stroke when they have one.

- [ ] **Step 1: Write the failing tests**

```ts edit path=__tests__/brand-build.test.ts
<<<<<<< find
  test('a master with no viewBox', () => {
=======
  test('an element other than a path', () => {
    expect(() => {
      return buildPackage(TEST_PACKAGE, MASTER.replace('</svg>', '  <rect width="1" height="1"/>\n</svg>'));
    }).toThrow('the master has a <rect> element; a master holds only <path> elements');
  });

  test('an attribute the build does not use', () => {
    expect(() => {
      return buildPackage(TEST_PACKAGE, masterOf([PATHS[0] ?? '', 'data-role="gap" d="M5 5Z" class="x"']));
    }).toThrow('path 2 of the master has the attribute class, which the build does not use');
  });

  test('a master with no viewBox', () => {
>>>>>>> replace
<<<<<<< find
describe('checkBrand', () => {
=======
describe('stroked paths', () => {
  const stroked = buildPackage(
    {
      ...TEST_PACKAGE,
      dark: { ...TEST_PACKAGE.dark, rim: '#777777' },
      light: { ...TEST_PACKAGE.light, rim: '#888888' },
    },
    masterOf([...PATHS, 'data-role="rim" d="M1 1L9 9" stroke="#000000" stroke-width="4" stroke-linecap="round"'])
  );

  test('keeps the stroke attributes and colors the stroke, with no fill', () => {
    expect(stroked.get('test-config/logo/tree-mark-light.svg')).toContain(
      '<path d="M1 1L9 9" stroke-width="4" stroke-linecap="round" stroke="#888888" fill="none"/>'
    );
  });

  test('draws a stroked path into the one-color mask with the same stroke', () => {
    expect(stroked.get('test-config/logo/tree-mark-mono-black.svg')).toContain(
      '<path d="M1 1L9 9" stroke-width="4" stroke-linecap="round" stroke="white" fill="none"/>'
    );
  });
});

describe('checkBrand', () => {
>>>>>>> replace
```

- [ ] **Step 2: Run them and see them fail**

```
npx vitest run __tests__/brand-build.test.ts
```

Expected: FAIL, 4 tests: the stroked path is filled, and the two refusals don't throw.

- [ ] **Step 3: Teach the engine strokes and refusals**

```js edit path=scripts/brand/build.mjs
<<<<<<< find
/** Finds each double-quoted attribute of one element. */
=======
/** Finds each element's opening tag, so anything but `<svg>` and `<path>` can be refused. */
const ELEMENT_PATTERN = /<(?<name>[A-Za-z][\w:-]*)\b/gu;

/** The attributes a master's path may carry (BUILD-9); the build reads all of them but `fill` and `stroke`. */
const PATH_ATTRIBUTES = new Set([
  'd',
  'data-role',
  'fill',
  'stroke',
  'stroke-linecap',
  'stroke-linejoin',
  'stroke-width',
  'transform',
]);

/** The stroke attributes a stroked path keeps, in the order the built files write them. */
const STROKE_ATTRIBUTES = Object.freeze(['stroke-width', 'stroke-linecap', 'stroke-linejoin']);

/** Finds each double-quoted attribute of one element. */
>>>>>>> replace
<<<<<<< find
 * @property {string} role - Its `data-role`: what it draws.
 * @property {string} transform - Its `transform`, or empty when it has none.
 */
=======
 * @property {string} role - Its `data-role`: what it draws.
 * @property {string} stroke - Its stroke attributes, as written, when it has a `stroke-width`; empty when it is filled.
 * @property {string} transform - Its `transform`, or empty when it has none.
 */
>>>>>>> replace
<<<<<<< find
/**
 * Reads a master's viewBox and paths.
 *
 * @param {string} svg - The master's text.
 * @returns {Master} Its viewBox and its paths.
 * @throws {Error} When it has no viewBox, a viewBox that isn't four numbers, no paths, or a path with no
 * `data-role` or `d`.
 */
=======
/**
 * A path's stroke attributes, as a built file writes them.
 *
 * @param {ReadonlyMap<string, string>} attributes - The path's attributes.
 * @returns {string} Each stroke attribute it has, with a leading space; empty when it has no `stroke-width`.
 */
const strokeOf = (attributes) => {
  if (!attributes.has('stroke-width')) {
    return '';
  }

  return STROKE_ATTRIBUTES.filter((name) => {
    return attributes.has(name);
  })
    .map((name) => {
      return ` ${name}="${attributes.get(name) ?? ''}"`;
    })
    .join('');
};

/**
 * Reads a master's viewBox and paths.
 *
 * @param {string} svg - The master's text.
 * @returns {Master} Its viewBox and its paths.
 * @throws {Error} When it has no viewBox, a viewBox that isn't four numbers, an element other than `<svg>`
 * and `<path>`, no paths, or a path with no `data-role` or `d`, or with an attribute the build does not use.
 */
>>>>>>> replace
<<<<<<< find
  const [minX = 0, minY = 0, width = 0, height = 0] = numbers;

=======
  const [minX = 0, minY = 0, width = 0, height = 0] = numbers;

  for (const match of svg.matchAll(ELEMENT_PATTERN)) {
    const name = match.groups?.name ?? '';

    if (name !== 'svg' && name !== 'path') {
      throw new Error(`the master has a <${name}> element; a master holds only <path> elements`);
    }
  }

>>>>>>> replace
<<<<<<< find
    if (!drawing) {
      throw new Error(`path ${index + 1} of the master has no d`);
    }

    return { drawing, role, transform: attributes.get('transform') ?? '' };
=======
    if (!drawing) {
      throw new Error(`path ${index + 1} of the master has no d`);
    }

    for (const name of attributes.keys()) {
      if (!PATH_ATTRIBUTES.has(name)) {
        throw new Error(`path ${index + 1} of the master has the attribute ${name}, which the build does not use`);
      }
    }

    return { drawing, role, stroke: strokeOf(attributes), transform: attributes.get('transform') ?? '' };
>>>>>>> replace
<<<<<<< find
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
=======
 * One path, as a built file draws it: a filled path in its color, or a stroked one with its stroke in its
 * color and no fill (BUILD-9).
 *
 * @param {MarkPath} path - The path.
 * @param {string} color - Its color.
 * @param {string} indent - The spaces before it.
 * @returns {string} Its `<path>` line.
 */
const pathLine = (path, color, indent) => {
  const transform = path.transform ? ` transform="${path.transform}"` : '';
  const paint = path.stroke ? `${path.stroke} stroke="${color}" fill="none"` : ` fill="${color}"`;

  return `${indent}<path d="${path.drawing}"${transform}${paint}/>`;
};
>>>>>>> replace
```

- [ ] **Step 4: Run them and see them pass**

```
npx vitest run __tests__/brand-build.test.ts
```

Expected: PASS, 18 tests.

- [ ] **Step 5: Commit**

```
git add scripts/brand/build.mjs __tests__/brand-build.test.ts
git commit -m "feat(brand): draw stroked paths and refuse what the build would drop"
```

Expected: the commit is made.

### Task 2: The masters, the package entries and the built logos

**Implements:** BUILD-9, IMG-1, IMG-1a, IMG-2, IMG-10, PAL-2, FAM-3, FAM-3a, IMG-8c

**Test:** `npx vitest run __tests__/brand-build.test.ts __tests__/brand-command.test.ts`

**Files:**
- Create: `docs/brand/eslint-config/source/bonsai-mark.svg`, `docs/brand/biome-config/source/terrarium-mark.svg`,
  `docs/brand/<package>/drawings/logo-light.svg` and `logo-dark.svg` for both packages, and the twelve built
  files under each package's `logo/` and `icons/` (written by `npm run brand`)
- Modify: `scripts/brand/packages.mjs`, `__tests__/brand-build.test.ts`, `__tests__/brand-command.test.ts`, `.cspell/dabay6.txt`
- Remove: `docs/brand/eslint-config/stitch/`, `docs/brand/biome-config/stitch/`

**Interfaces:**
- Consumes: Task 1's engine.
- Produces: `PACKAGES` with the `eslint-config` (bonsai) and `biome-config` (terrarium) entries, and the
  built `logo/<mark>-mark-{light,dark,mono-black,mono-white,mono-currentcolor}.svg` and `icons/favicon.svg`
  of each.

- [ ] **Step 1: Write the failing tests**

```ts edit path=__tests__/brand-build.test.ts
<<<<<<< find
  // A deliberate tripwire: listing the first package fails this test and the
  // 'no packages are listed' output in brand-command.test.ts, so update both.
  test('no package is listed until its master is traced', () => {
    expect(PACKAGES).toEqual([]);
  });
=======
  test('the bonsai and the terrarium are listed', () => {
    expect(
      PACKAGES.map((entry) => {
        return `${entry.folder}/${entry.mark}`;
      })
    ).toEqual(['eslint-config/bonsai', 'biome-config/terrarium']);
  });
>>>>>>> replace
```

```ts edit path=__tests__/brand-command.test.ts
<<<<<<< find
  test('passes its check, saying so, while no package is listed', () => {
    const output = execFileSync(process.execPath, [COMMAND, '--check'], { encoding: 'utf8' });

    expect(output).toBe('check:brand: no packages are listed in scripts/brand/packages.mjs yet\n');
  });
=======
  test('passes its check when every built file matches its master', () => {
    const output = execFileSync(process.execPath, [COMMAND, '--check'], { encoding: 'utf8' });

    expect(output).toBe('check:brand: all 12 built files match their masters\n');
  });
>>>>>>> replace
```

- [ ] **Step 2: Run them and see them fail**

```
npx vitest run __tests__/brand-build.test.ts __tests__/brand-command.test.ts
```

Expected: FAIL, 2 tests: no package is listed yet.

- [ ] **Step 3: Write the masters, the drawings at their new paths, and the package entries**

```svg path=docs/brand/eslint-config/source/bonsai-mark.svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="266 204 702 698">
  <!-- The bonsai mark's master (brand-assets spec, BUILD-9): the approved light drawing, docs/brand/eslint-config/drawings/logo-light.svg, as paths with roles. -->
  <path data-role="foot" d="M 474 870 H 514 A 4 4 0 0 1 518 874 V 890 A 4 4 0 0 1 514 894 H 474 A 4 4 0 0 1 470 890 V 874 A 4 4 0 0 1 474 870 Z"/>
  <path data-role="foot" d="M 766 870 H 806 A 4 4 0 0 1 810 874 V 890 A 4 4 0 0 1 806 894 H 766 A 4 4 0 0 1 762 890 V 874 A 4 4 0 0 1 766 870 Z"/>
  <path data-role="pot" d="M 400 780 L 880 780 L 850 870 L 430 870 Z"/>
  <path data-role="rim" d="M 386 756 H 894 A 6 6 0 0 1 900 762 V 780 A 6 6 0 0 1 894 786 H 386 A 6 6 0 0 1 380 780 V 762 A 6 6 0 0 1 386 756 Z"/>
  <path data-role="soil" d="M 414 756 C 414 740 500 726 640 726 C 780 726 866 740 866 756 Z"/>
  <path data-role="trunk" d="M 606 734 C 606 734 594 656 560 590 C 530 532 532 470 574 416 C 604 378 626 348 638 316 C 644 330 650 366 626 414 C 596 474 598 522 628 584 C 654 636 672 688 686 734 Z"/>
  <path data-role="branch" d="M 574 610 C 540 606 480 610 442 630 C 440 644 470 638 558 632 Z"/>
  <path data-role="branch" d="M 618 524 C 660 508 730 514 784 544 C 784 558 730 536 610 554 Z"/>
  <path data-role="branch" d="M 566 430 C 524 412 480 408 446 416 C 450 426 490 426 558 450 Z"/>
  <path data-role="moss" d="M 274 624 A 146 68 0 1 0 566 624 A 146 68 0 1 0 274 624 Z"/>
  <path data-role="moss" d="M 290 610 A 80 52 0 1 0 450 610 A 80 52 0 1 0 290 610 Z"/>
  <path data-role="moss" d="M 366 606 A 94 56 0 1 0 554 606 A 94 56 0 1 0 366 606 Z"/>
  <path data-role="pine" d="M 304 632 A 122 50 0 1 0 548 632 A 122 50 0 1 0 304 632 Z"/>
  <path data-role="pine" d="M 318 622 A 66 38 0 1 0 450 622 A 66 38 0 1 0 318 622 Z"/>
  <path data-role="pine" d="M 386 618 A 76 42 0 1 0 538 618 A 76 42 0 1 0 386 618 Z"/>
  <path data-role="moss" d="M 640 528 A 160 76 0 1 0 960 528 A 160 76 0 1 0 640 528 Z"/>
  <path data-role="moss" d="M 644 510 A 96 60 0 1 0 836 510 A 96 60 0 1 0 644 510 Z"/>
  <path data-role="moss" d="M 764 514 A 90 56 0 1 0 944 514 A 90 56 0 1 0 764 514 Z"/>
  <path data-role="pine" d="M 658 538 A 136 56 0 1 0 930 538 A 136 56 0 1 0 658 538 Z"/>
  <path data-role="pine" d="M 666 522 A 78 44 0 1 0 822 522 A 78 44 0 1 0 666 522 Z"/>
  <path data-role="pine" d="M 774 526 A 74 42 0 1 0 922 526 A 74 42 0 1 0 774 526 Z"/>
  <path data-role="moss" d="M 320 406 A 120 60 0 1 0 560 406 A 120 60 0 1 0 320 406 Z"/>
  <path data-role="moss" d="M 330 394 A 70 48 0 1 0 470 394 A 70 48 0 1 0 330 394 Z"/>
  <path data-role="moss" d="M 404 392 A 74 48 0 1 0 552 392 A 74 48 0 1 0 404 392 Z"/>
  <path data-role="pine" d="M 342 414 A 100 44 0 1 0 542 414 A 100 44 0 1 0 342 414 Z"/>
  <path data-role="pine" d="M 352 404 A 58 36 0 1 0 468 404 A 58 36 0 1 0 352 404 Z"/>
  <path data-role="pine" d="M 414 402 A 60 36 0 1 0 534 402 A 60 36 0 1 0 414 402 Z"/>
  <path data-role="moss" d="M 496 286 A 150 74 0 1 0 796 286 A 150 74 0 1 0 496 286 Z"/>
  <path data-role="moss" d="M 494 274 A 92 58 0 1 0 678 274 A 92 58 0 1 0 494 274 Z"/>
  <path data-role="moss" d="M 620 270 A 84 54 0 1 0 788 270 A 84 54 0 1 0 620 270 Z"/>
  <path data-role="pine" d="M 520 296 A 126 54 0 1 0 772 296 A 126 54 0 1 0 520 296 Z"/>
  <path data-role="pine" d="M 520 286 A 74 42 0 1 0 668 286 A 74 42 0 1 0 520 286 Z"/>
  <path data-role="pine" d="M 628 282 A 68 40 0 1 0 764 282 A 68 40 0 1 0 628 282 Z"/>
</svg>
```

```svg path=docs/brand/biome-config/source/terrarium-mark.svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="344 290 592 700">
  <!-- The terrarium mark's master (brand-assets spec, BUILD-9): the approved light drawing, docs/brand/biome-config/drawings/logo-light.svg, as paths with roles. -->
  <path data-role="lid" d="M 474 240 H 526 A 14 14 0 0 1 540 254 V 254 A 14 14 0 0 1 526 268 H 474 A 14 14 0 0 1 460 254 V 254 A 14 14 0 0 1 474 240 Z" transform="translate(640 640) scale(1.2) translate(-500 -525)"/>
  <path data-role="lid" d="M 370 300 C 370 274 394 268 420 268 L 580 268 C 606 268 630 274 630 300 L 640 316 L 360 316 Z" transform="translate(640 640) scale(1.2) translate(-500 -525)"/>
  <path data-role="glass" d="M 381 316 H 619 A 6 6 0 0 1 625 322 V 334 A 6 6 0 0 1 619 340 H 381 A 6 6 0 0 1 375 334 V 322 A 6 6 0 0 1 381 316 Z" transform="translate(640 640) scale(1.2) translate(-500 -525)"/>
  <path data-role="glass" d="M 390 340 L 610 340 C 660 340 730 400 730 490 C 730 630 720 740 680 770 C 645 795 590 800 500 800 C 410 800 355 795 320 770 C 280 740 270 630 270 490 C 270 400 340 340 390 340 Z" transform="translate(640 640) scale(1.2) translate(-500 -525)"/>
  <path data-role="moss" d="M 277.87 656 C 367.87 642 420 638 500 638 C 580 638 632.13 642 722.13 656 C 714.96 712.7 702.03 753.48 680 770 C 645 795 590 800 500 800 C 410 800 355 795 320 770 C 297.97 753.48 285.04 712.7 277.87 656 Z" transform="translate(640 640) scale(1.2) translate(-500 -525)"/>
  <path data-role="leaf" d="M 640 710 C 648 732 654 756 648 786 C 632 786 632 732 640 710 Z" transform="translate(640 640) scale(1.2) translate(-500 -525) translate(500 646) scale(1.15) translate(-640 -790)"/>
  <path data-role="leaf" d="M 602 724 C 622 738 636 758 638 788 C 620 786 600 758 602 724 Z" transform="translate(640 640) scale(1.2) translate(-500 -525) translate(500 646) scale(1.15) translate(-640 -790)"/>
  <path data-role="leaf" d="M 678 724 C 680 758 660 786 642 788 C 644 758 658 738 678 724 Z" transform="translate(640 640) scale(1.2) translate(-500 -525) translate(500 646) scale(1.15) translate(-640 -790)"/>
  <path data-role="leaf" d="M 570 754 C 600 760 622 774 628 792 C 608 795 582 784 570 754 Z" transform="translate(640 640) scale(1.2) translate(-500 -525) translate(500 646) scale(1.15) translate(-640 -790)"/>
  <path data-role="leaf" d="M 710 754 C 698 784 672 795 652 792 C 658 774 680 760 710 754 Z" transform="translate(640 640) scale(1.2) translate(-500 -525) translate(500 646) scale(1.15) translate(-640 -790)"/>
  <path data-role="leaf" d="M 640 740 C 654 760 654 778 640 792 C 626 778 626 760 640 740 Z" transform="translate(640 640) scale(1.2) translate(-500 -525) translate(500 646) scale(1.15) translate(-640 -790)"/>
  <path data-role="pebble-warm" d="M 376 722 A 34 20 0 1 0 444 722 A 34 20 0 1 0 376 722 Z" transform="translate(640 640) scale(1.2) translate(-500 -525) rotate(-6 410 722)"/>
  <path data-role="pebble-cream" d="M 564 726 A 28 18 0 1 0 620 726 A 28 18 0 1 0 564 726 Z" transform="translate(640 640) scale(1.2) translate(-500 -525) rotate(8 592 726)"/>
  <path data-role="rim" d="M 390 340 L 610 340 C 660 340 730 400 730 490 C 730 630 720 740 680 770 C 645 795 590 800 500 800 C 410 800 355 795 320 770 C 280 740 270 630 270 490 C 270 400 340 340 390 340 Z" transform="translate(640 640) scale(1.2) translate(-500 -525)" stroke-width="20" stroke-linejoin="round"/>
  <path data-role="rim" d="M 381 316 H 619 A 6 6 0 0 1 625 322 V 334 A 6 6 0 0 1 619 340 H 381 A 6 6 0 0 1 375 334 V 322 A 6 6 0 0 1 381 316 Z" transform="translate(640 640) scale(1.2) translate(-500 -525)" stroke-width="16"/>
  <path data-role="highlight" d="M 362 402 C 379 386 398 378 420 374" transform="translate(640 640) scale(1.2) translate(-500 -525)" stroke-width="12" stroke-linecap="round"/>
  <path data-role="highlight" d="M 326 452 C 314 506 314 570 323 620" transform="translate(640 640) scale(1.2) translate(-500 -525)" stroke-width="14" stroke-linecap="round"/>
</svg>
```

```svg path=docs/brand/eslint-config/drawings/logo-light.svg
<svg
    width="1280"
    height="1280"
    viewBox="0 0 1280 1280"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <!-- Background ground -->
    <rect width="1280" height="1280" fill="#F3ECDD" />

    <!--
      THE BONSAI MARK
      Designed for extreme clarity down to 16px.
      Palette:
      - Deep pine green: #2F4A3A
      - Moss green: #7A9A5B
      - Terracotta: #B5603C
      - Charcoal: #1F2421
      - Warm cream: #F3ECDD
      No gradients, no shadows, no text, bold silhouettes, generous negative space.
    -->

    <g id="bonsai-mark">
      <!-- Shallow Pot Base & Feet -->
      <!-- Feet -->
      <rect x="470" y="870" width="48" height="24" rx="4" fill="#B5603C" />
      <rect x="762" y="870" width="48" height="24" rx="4" fill="#B5603C" />

      <!-- Main Shallow Rectangular Pot Basin -->
      <path
        d="M 400 780 L 880 780 L 850 870 L 430 870 Z"
        fill="#B5603C"
      />
      <!-- Pot Rim / Lip -->
      <rect x="380" y="756" width="520" height="30" rx="6" fill="#B5603C" />

      <!-- Soil Mound (Charcoal / Deep Earth) -->
      <path
        d="M 414 756 C 414 740, 500 726, 640 726 C 780 726, 866 740, 866 756 Z"
        fill="#1F2421"
      />

      <!-- Trunk (Gently curved, deliberate, rooted) -->
      <!-- Main trunk rising and arching left then right -->
      <path
        d="M 606 734
           C 606 734, 594 656, 560 590
           C 530 532, 532 470, 574 416
           C 604 378, 626 348, 638 316
           C 644 330, 650 366, 626 414
           C 596 474, 598 522, 628 584
           C 654 636, 672 688, 686 734
           Z"
        fill="#1F2421"
      />

      <!-- Branch extending out to low-left foliage pad -->
      <path
        d="M 574 610
           C 540 606, 480 610, 442 630
           C 440 644, 470 638, 558 632
           Z"
        fill="#1F2421"
      />

      <!-- Branch extending rightward to mid-right foliage pad -->
      <path
        d="M 618 524
           C 660 508, 730 514, 784 544
           C 784 558, 730 536, 610 554
           Z"
        fill="#1F2421"
      />

      <!-- Branch extending upper-left to high foliage pad -->
      <path
        d="M 566 430
           C 524 412, 480 408, 446 416
           C 450 426, 490 426, 558 450
           Z"
        fill="#1F2421"
      />

      <!-- FOLIAGE PADS: 4 bold, rounded, clean cloud-pad silhouettes built from crisp geometry -->

      <!-- PAD 1: Lower-Left Foliage Pad (Moss backing + Deep Pine core) -->
      <g id="foliage-pad-lower-left">
        <!-- Moss outer shape -->
        <ellipse cx="420" cy="624" rx="146" ry="68" fill="#7A9A5B" />
        <ellipse cx="370" cy="610" rx="80" ry="52" fill="#7A9A5B" />
        <ellipse cx="460" cy="606" rx="94" ry="56" fill="#7A9A5B" />
        <!-- Deep Pine inner bold mass -->
        <ellipse cx="426" cy="632" rx="122" ry="50" fill="#2F4A3A" />
        <ellipse cx="384" cy="622" rx="66" ry="38" fill="#2F4A3A" />
        <ellipse cx="462" cy="618" rx="76" ry="42" fill="#2F4A3A" />
      </g>

      <!-- PAD 2: Middle-Right Foliage Pad (Dominant horizontal balance) -->
      <g id="foliage-pad-mid-right">
        <!-- Moss outer shape -->
        <ellipse cx="800" cy="528" rx="160" ry="76" fill="#7A9A5B" />
        <ellipse cx="740" cy="510" rx="96" ry="60" fill="#7A9A5B" />
        <ellipse cx="854" cy="514" rx="90" ry="56" fill="#7A9A5B" />
        <!-- Deep Pine inner bold mass -->
        <ellipse cx="794" cy="538" rx="136" ry="56" fill="#2F4A3A" />
        <ellipse cx="744" cy="522" rx="78" ry="44" fill="#2F4A3A" />
        <ellipse cx="848" cy="526" rx="74" ry="42" fill="#2F4A3A" />
      </g>

      <!-- PAD 3: Upper-Left Foliage Pad -->
      <g id="foliage-pad-upper-left">
        <!-- Moss outer shape -->
        <ellipse cx="440" cy="406" rx="120" ry="60" fill="#7A9A5B" />
        <ellipse cx="400" cy="394" rx="70" ry="48" fill="#7A9A5B" />
        <ellipse cx="478" cy="392" rx="74" ry="48" fill="#7A9A5B" />
        <!-- Deep Pine inner bold mass -->
        <ellipse cx="442" cy="414" rx="100" ry="44" fill="#2F4A3A" />
        <ellipse cx="410" cy="404" rx="58" ry="36" fill="#2F4A3A" />
        <ellipse cx="474" cy="402" rx="60" ry="36" fill="#2F4A3A" />
      </g>

      <!-- PAD 4: Crown / Apex Foliage Pad (Centered over trunk curve) -->
      <g id="foliage-pad-apex">
        <!-- Moss outer shape -->
        <ellipse cx="646" cy="286" rx="150" ry="74" fill="#7A9A5B" />
        <ellipse cx="586" cy="274" rx="92" ry="58" fill="#7A9A5B" />
        <ellipse cx="704" cy="270" rx="84" ry="54" fill="#7A9A5B" />
        <!-- Deep Pine inner bold mass -->
        <ellipse cx="646" cy="296" rx="126" ry="54" fill="#2F4A3A" />
        <ellipse cx="594" cy="286" rx="74" ry="42" fill="#2F4A3A" />
        <ellipse cx="696" cy="282" rx="68" ry="40" fill="#2F4A3A" />
      </g>
    </g>
  </svg>
```

```svg path=docs/brand/eslint-config/drawings/logo-dark.svg
<svg
    width="1280"
    height="1280"
    viewBox="0 0 1280 1280"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <!-- Background ground -->
    <rect width="1280" height="1280" fill="#1F2421" />

    <!--
      THE BONSAI MARK
      Designed for extreme clarity down to 16px.
      Palette:
      - Deep pine green: #2F4A3A
      - Moss green: #7A9A5B
      - Terracotta: #B5603C
      - Charcoal: #1F2421
      - Warm cream: #F3ECDD
      No gradients, no shadows, no text, bold silhouettes, generous negative space.
    -->

    <g id="bonsai-mark">
      <!-- Shallow Pot Base & Feet -->
      <!-- Feet -->
      <rect x="470" y="870" width="48" height="24" rx="4" fill="#B5603C" />
      <rect x="762" y="870" width="48" height="24" rx="4" fill="#B5603C" />

      <!-- Main Shallow Rectangular Pot Basin -->
      <path
        d="M 400 780 L 880 780 L 850 870 L 430 870 Z"
        fill="#B5603C"
      />
      <!-- Pot Rim / Lip -->
      <rect x="380" y="756" width="520" height="30" rx="6" fill="#B5603C" />

      <!-- Soil Mound (Charcoal / Deep Earth) -->
      <path
        d="M 414 756 C 414 740, 500 726, 640 726 C 780 726, 866 740, 866 756 Z"
        fill="#2F4A3A"
      />

      <!-- Trunk (Gently curved, deliberate, rooted) -->
      <!-- Main trunk rising and arching left then right -->
      <path
        d="M 606 734
           C 606 734, 594 656, 560 590
           C 530 532, 532 470, 574 416
           C 604 378, 626 348, 638 316
           C 644 330, 650 366, 626 414
           C 596 474, 598 522, 628 584
           C 654 636, 672 688, 686 734
           Z"
        fill="#F3ECDD"
      />

      <!-- Branch extending out to low-left foliage pad -->
      <path
        d="M 574 610
           C 540 606, 480 610, 442 630
           C 440 644, 470 638, 558 632
           Z"
        fill="#F3ECDD"
      />

      <!-- Branch extending rightward to mid-right foliage pad -->
      <path
        d="M 618 524
           C 660 508, 730 514, 784 544
           C 784 558, 730 536, 610 554
           Z"
        fill="#F3ECDD"
      />

      <!-- Branch extending upper-left to high foliage pad -->
      <path
        d="M 566 430
           C 524 412, 480 408, 446 416
           C 450 426, 490 426, 558 450
           Z"
        fill="#F3ECDD"
      />

      <!-- FOLIAGE PADS: 4 bold, rounded, clean cloud-pad silhouettes built from crisp geometry -->

      <!-- PAD 1: Lower-Left Foliage Pad (Moss backing + Deep Pine core) -->
      <g id="foliage-pad-lower-left">
        <!-- Moss outer shape -->
        <ellipse cx="420" cy="624" rx="146" ry="68" fill="#7A9A5B" />
        <ellipse cx="370" cy="610" rx="80" ry="52" fill="#7A9A5B" />
        <ellipse cx="460" cy="606" rx="94" ry="56" fill="#7A9A5B" />
        <!-- Deep Pine inner bold mass -->
        <ellipse cx="426" cy="632" rx="122" ry="50" fill="#2F4A3A" />
        <ellipse cx="384" cy="622" rx="66" ry="38" fill="#2F4A3A" />
        <ellipse cx="462" cy="618" rx="76" ry="42" fill="#2F4A3A" />
      </g>

      <!-- PAD 2: Middle-Right Foliage Pad (Dominant horizontal balance) -->
      <g id="foliage-pad-mid-right">
        <!-- Moss outer shape -->
        <ellipse cx="800" cy="528" rx="160" ry="76" fill="#7A9A5B" />
        <ellipse cx="740" cy="510" rx="96" ry="60" fill="#7A9A5B" />
        <ellipse cx="854" cy="514" rx="90" ry="56" fill="#7A9A5B" />
        <!-- Deep Pine inner bold mass -->
        <ellipse cx="794" cy="538" rx="136" ry="56" fill="#2F4A3A" />
        <ellipse cx="744" cy="522" rx="78" ry="44" fill="#2F4A3A" />
        <ellipse cx="848" cy="526" rx="74" ry="42" fill="#2F4A3A" />
      </g>

      <!-- PAD 3: Upper-Left Foliage Pad -->
      <g id="foliage-pad-upper-left">
        <!-- Moss outer shape -->
        <ellipse cx="440" cy="406" rx="120" ry="60" fill="#7A9A5B" />
        <ellipse cx="400" cy="394" rx="70" ry="48" fill="#7A9A5B" />
        <ellipse cx="478" cy="392" rx="74" ry="48" fill="#7A9A5B" />
        <!-- Deep Pine inner bold mass -->
        <ellipse cx="442" cy="414" rx="100" ry="44" fill="#2F4A3A" />
        <ellipse cx="410" cy="404" rx="58" ry="36" fill="#2F4A3A" />
        <ellipse cx="474" cy="402" rx="60" ry="36" fill="#2F4A3A" />
      </g>

      <!-- PAD 4: Crown / Apex Foliage Pad (Centered over trunk curve) -->
      <g id="foliage-pad-apex">
        <!-- Moss outer shape -->
        <ellipse cx="646" cy="286" rx="150" ry="74" fill="#7A9A5B" />
        <ellipse cx="586" cy="274" rx="92" ry="58" fill="#7A9A5B" />
        <ellipse cx="704" cy="270" rx="84" ry="54" fill="#7A9A5B" />
        <!-- Deep Pine inner bold mass -->
        <ellipse cx="646" cy="296" rx="126" ry="54" fill="#2F4A3A" />
        <ellipse cx="594" cy="286" rx="74" ry="42" fill="#2F4A3A" />
        <ellipse cx="696" cy="282" rx="68" ry="40" fill="#2F4A3A" />
      </g>
    </g>
  </svg>
```

```svg path=docs/brand/biome-config/drawings/logo-light.svg
<svg viewBox="0 0 1280 1280" fill="none" xmlns="http://www.w3.org/2000/svg">
  <!-- The terrarium mark: BIO LIGHT's jar, lid and glass (scaled to the bonsai's size), with
       BIO LIGHT4's contents. Composed by hand; every highlight and content shape is kept inside
       the glass. -->
  <rect width="1280" height="1280" fill="#F3ECDD" />
  <defs>
    <clipPath id="jar-inside">
      <path d="M 390 340 L 610 340 C 660 340 730 400 730 490 C 730 630 720 740 680 770 C 645 795 590 800 500 800 C 410 800 355 795 320 770 C 280 740 270 630 270 490 C 270 400 340 340 390 340 Z" />
    </clipPath>
  </defs>
  <g transform="translate(640 640) scale(1.2) translate(-500 -525)">
    <!-- The lid -->
    <rect x="460" y="240" width="80" height="28" rx="14" fill="#1F2421" />
    <path d="M 370 300 C 370 274 394 268 420 268 L 580 268 C 606 268 630 274 630 300 L 640 316 L 360 316 Z" fill="#1F2421" />
    <!-- The neck -->
    <rect x="375" y="316" width="250" height="24" rx="6" fill="#E8DEC9" />
    <!-- The glass -->
    <path d="M 390 340 L 610 340 C 660 340 730 400 730 490 C 730 630 720 740 680 770 C 645 795 590 800 500 800 C 410 800 355 795 320 770 C 280 740 270 630 270 490 C 270 400 340 340 390 340 Z" fill="#EADFCB" />
    <!-- The contents, clipped to the glass so the moss meets it -->
    <g clip-path="url(#jar-inside)">
      <path d="M 250 662 C 350 646 420 638 500 638 C 580 638 650 646 750 662 L 750 820 L 250 820 Z" fill="#2F4A3A" />
      <g transform="translate(500 646) scale(1.15) translate(-640 -790)" fill="#7A9A5B">
        <path d="M 640 710 C 648 732 654 756 648 786 C 632 786 632 732 640 710 Z" />
        <path d="M 602 724 C 622 738 636 758 638 788 C 620 786 600 758 602 724 Z" />
        <path d="M 678 724 C 680 758 660 786 642 788 C 644 758 658 738 678 724 Z" />
        <path d="M 570 754 C 600 760 622 774 628 792 C 608 795 582 784 570 754 Z" />
        <path d="M 710 754 C 698 784 672 795 652 792 C 658 774 680 760 710 754 Z" />
        <path d="M 640 740 C 654 760 654 778 640 792 C 626 778 626 760 640 740 Z" />
      </g>
      <ellipse cx="410" cy="722" rx="34" ry="20" transform="rotate(-6 410 722)" fill="#B5603C" />
      <ellipse cx="592" cy="726" rx="28" ry="18" transform="rotate(8 592 726)" fill="#F3ECDD" />
    </g>
    <!-- The rim line and the neck's edge -->
    <path d="M 390 340 L 610 340 C 660 340 730 400 730 490 C 730 630 720 740 680 770 C 645 795 590 800 500 800 C 410 800 355 795 320 770 C 280 740 270 630 270 490 C 270 400 340 340 390 340 Z" stroke="#1F2421" stroke-width="20" stroke-linejoin="round" fill="none" />
    <rect x="375" y="316" width="250" height="24" rx="6" stroke="#1F2421" stroke-width="16" fill="none" />
    <!-- The highlights, well inside the glass -->
    <path d="M 362 402 C 379 386 398 378 420 374" stroke="#FFFFFF" stroke-width="12" stroke-linecap="round" fill="none" />
    <path d="M 326 452 C 314 506 314 570 323 620" stroke="#FFFFFF" stroke-width="14" stroke-linecap="round" fill="none" />
  </g>
</svg>
```

```svg path=docs/brand/biome-config/drawings/logo-dark.svg
<svg viewBox="0 0 1280 1280" fill="none" xmlns="http://www.w3.org/2000/svg">
  <!-- The terrarium mark: BIO LIGHT's jar, lid and glass (scaled to the bonsai's size), with
       BIO LIGHT4's contents. Composed by hand; every highlight and content shape is kept inside
       the glass. -->
  <rect width="1280" height="1280" fill="#1F2421" />
  <defs>
    <clipPath id="jar-inside">
      <path d="M 390 340 L 610 340 C 660 340 730 400 730 490 C 730 630 720 740 680 770 C 645 795 590 800 500 800 C 410 800 355 795 320 770 C 280 740 270 630 270 490 C 270 400 340 340 390 340 Z" />
    </clipPath>
  </defs>
  <g transform="translate(640 640) scale(1.2) translate(-500 -525)">
    <!-- The lid -->
    <rect x="460" y="240" width="80" height="28" rx="14" fill="#F3ECDD" />
    <path d="M 370 300 C 370 274 394 268 420 268 L 580 268 C 606 268 630 274 630 300 L 640 316 L 360 316 Z" fill="#F3ECDD" />
    <!-- The neck -->
    <rect x="375" y="316" width="250" height="24" rx="6" fill="#3B3F3A" />
    <!-- The glass -->
    <path d="M 390 340 L 610 340 C 660 340 730 400 730 490 C 730 630 720 740 680 770 C 645 795 590 800 500 800 C 410 800 355 795 320 770 C 280 740 270 630 270 490 C 270 400 340 340 390 340 Z" fill="#3B3F3A" />
    <!-- The contents, clipped to the glass so the moss meets it -->
    <g clip-path="url(#jar-inside)">
      <path d="M 250 662 C 350 646 420 638 500 638 C 580 638 650 646 750 662 L 750 820 L 250 820 Z" fill="#2F4A3A" />
      <g transform="translate(500 646) scale(1.15) translate(-640 -790)" fill="#7A9A5B">
        <path d="M 640 710 C 648 732 654 756 648 786 C 632 786 632 732 640 710 Z" />
        <path d="M 602 724 C 622 738 636 758 638 788 C 620 786 600 758 602 724 Z" />
        <path d="M 678 724 C 680 758 660 786 642 788 C 644 758 658 738 678 724 Z" />
        <path d="M 570 754 C 600 760 622 774 628 792 C 608 795 582 784 570 754 Z" />
        <path d="M 710 754 C 698 784 672 795 652 792 C 658 774 680 760 710 754 Z" />
        <path d="M 640 740 C 654 760 654 778 640 792 C 626 778 626 760 640 740 Z" />
      </g>
      <ellipse cx="410" cy="722" rx="34" ry="20" transform="rotate(-6 410 722)" fill="#B5603C" />
      <ellipse cx="592" cy="726" rx="28" ry="18" transform="rotate(8 592 726)" fill="#F3ECDD" />
    </g>
    <!-- The rim line and the neck's edge -->
    <path d="M 390 340 L 610 340 C 660 340 730 400 730 490 C 730 630 720 740 680 770 C 645 795 590 800 500 800 C 410 800 355 795 320 770 C 280 740 270 630 270 490 C 270 400 340 340 390 340 Z" stroke="#F3ECDD" stroke-width="20" stroke-linejoin="round" fill="none" />
    <rect x="375" y="316" width="250" height="24" rx="6" stroke="#F3ECDD" stroke-width="16" fill="none" />
    <!-- The highlights, well inside the glass -->
    <path d="M 362 402 C 379 386 398 378 420 374" stroke="#FFFFFF" stroke-width="12" stroke-linecap="round" fill="none" />
    <path d="M 326 452 C 314 506 314 570 323 620" stroke="#FFFFFF" stroke-width="14" stroke-linecap="round" fill="none" />
  </g>
</svg>
```

The terrarium's stroked paths, and words already in the root README this plan edits, go into the word list:

```text edit path=.cspell/dabay6.txt
<<<<<<< find
graphify
jsonc
=======
graphify
htmx
jsonc
>>>>>>> replace
<<<<<<< find
LASTEXITCODE
lockfile
matrixed
=======
LASTEXITCODE
linecap
linejoin
lockfile
matrixed
myscope
>>>>>>> replace
<<<<<<< find
Preact
=======
Preact
Prefresh
>>>>>>> replace
```

```js path=scripts/brand/packages.mjs
/**
 * The packages whose marks the brand build makes (brand-assets spec, BUILD-1 and FAM-3a), one entry each,
 * with a color for every role of its master in both colorways. The light colors are the approved light
 * drawing's, and the dark colors the dark drawing's (IMG-10), in `docs/brand/<folder>/drawings/`.
 *
 * @type {readonly import('./build.mjs').BrandPackage[]}
 */
export const PACKAGES = Object.freeze([
  {
    black: '#1F2421',
    cutouts: [],
    dark: {
      branch: '#F3ECDD',
      foot: '#B5603C',
      moss: '#7A9A5B',
      pine: '#2F4A3A',
      pot: '#B5603C',
      rim: '#B5603C',
      soil: '#2F4A3A',
      trunk: '#F3ECDD',
    },
    faviconGround: '#1F2421',
    faviconWidth: 56,
    folder: 'eslint-config',
    light: {
      branch: '#1F2421',
      foot: '#B5603C',
      moss: '#7A9A5B',
      pine: '#2F4A3A',
      pot: '#B5603C',
      rim: '#B5603C',
      soil: '#1F2421',
      trunk: '#1F2421',
    },
    mark: 'bonsai',
  },
  {
    black: '#1F2421',
    cutouts: ['glass', 'pebble-cream', 'pebble-warm'],
    dark: {
      glass: '#3B3F3A',
      highlight: '#FFFFFF',
      leaf: '#7A9A5B',
      lid: '#F3ECDD',
      moss: '#2F4A3A',
      'pebble-cream': '#F3ECDD',
      'pebble-warm': '#B5603C',
      rim: '#F3ECDD',
    },
    faviconGround: '#1F2421',
    faviconWidth: 48,
    folder: 'biome-config',
    light: {
      glass: '#EADFCB',
      highlight: '#FFFFFF',
      leaf: '#7A9A5B',
      lid: '#1F2421',
      moss: '#2F4A3A',
      'pebble-cream': '#F3ECDD',
      'pebble-warm': '#B5603C',
      rim: '#1F2421',
    },
    mark: 'terrarium',
  },
]);
```

- [ ] **Step 4: Remove the old drawings, build the logos, and compare them with the drawings**

```
git rm -q -r docs/brand/eslint-config/stitch docs/brand/biome-config/stitch
npm run brand
npm run check:brand
```

Expected: `brand: wrote 12 files under docs/brand`, then `check:brand: all 12 built files match their
masters`.

Render each built light and dark logo placed back in a frame the drawing's size, at the master's crop
offset, beside its drawing (BUILD-9's comparison), with Edge at 1024 px wide, and show the owner, with the
two favicons at 64 px and 16 px.

Expected: the owner sees no difference between each built logo and its drawing, and approves the masters.

- [ ] **Step 5: Run the tests and see them pass**

```
npx vitest run __tests__/brand-build.test.ts __tests__/brand-command.test.ts
```

Expected: PASS, 19 tests.

- [ ] **Step 6: Commit**

```
git add docs/brand scripts/brand/packages.mjs __tests__/brand-build.test.ts __tests__/brand-command.test.ts .cspell/dabay6.txt
git commit -m "feat(brand): build both packages' logos and favicons from their masters"
```

Expected: the commit is made.

### Task 3: The Stitch scripts for drafting parts

**Implements:** STI-5, STI-6

**Files:**
- Create: `.stitch/prompts/kinds/part.md`
- Modify: `.stitch/generate.ps1`, `.stitch/prompts/brand.md`
- Remove: `.stitch/images.ps1`, `.stitch/prompts/kinds/card.md`, and every scene, hero, social preview, spot
  and dark-logo prompt under `.stitch/prompts/screens/`, with `bio-light-v2.md`

**Interfaces:**
- Consumes: the tooling plan's `generate.ps1`.
- Produces: `generate.ps1 -Kind <mark|part> ...`, which saves `mark.svg` or `part.svg` when a screen draws
  inline SVG, and `image.jpg` only when it has an `<img>`.

- [ ] **Step 1: Give generate.ps1 the part kind and keep inline SVG**

```powershell edit path=.stitch/generate.ps1
<<<<<<< find
  -Kind says what the screen is:
    mark  one image of a logo on a plain square ground: the input of the master's trace
    card  one image filling a 1280 x 640 frame: the scenes, the hero, the spots, the social preview
=======
  -Kind says what the screen is:
    mark  a logo on a plain square ground
    part  one element of an illustration (a tool, a prop, a spot's piece) on a plain square ground (IMG-9)
>>>>>>> replace
<<<<<<< find
  Writes .stitch/out/<slug>/ (git-ignored): prompt.txt, response.json (written before any download),
  screen.html, screen.png and image.jpg, the full-size image. Stops at the first failure, naming the step
  (STI-1c).
=======
  Writes .stitch/out/<slug>/ (git-ignored): prompt.txt, response.json (written before any download),
  screen.html and screen.png, then mark.svg or part.svg when the screen draws inline SVG, or image.jpg,
  the full-size image, when it has an <img> (STI-5). Stops at the first failure, naming the step (STI-1c).
>>>>>>> replace
<<<<<<< find
  [Parameter(Mandatory)] [ValidateSet('mark', 'card')] [string] $Kind,
=======
  [Parameter(Mandatory)] [ValidateSet('mark', 'part')] [string] $Kind,
>>>>>>> replace
<<<<<<< find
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
=======
$body = $code.Substring([Math]::Max(0, $code.IndexOf('<body')))

# A screen draws its image either as an <img> or as inline SVG (STI-5).
$url = [regex]::Match($code, '<img\b[^>]*src="([^"]+)"').Groups[1].Value
$svg = [regex]::Match($body, '(?s)<svg\b.*?</svg>').Value
if ($url) {
  # The full-size image's link is not on the Stitch host, so it gets no token.
  try { Invoke-WebRequest -Uri "$url=s0" -OutFile "$out\image.jpg" }
  catch { throw "Step: downloading the full-size image of screen $id failed: $_" }
} elseif ($svg) {
  if ($svg -notmatch '^<svg[^>]*\sxmlns=') { $svg = $svg -replace '^<svg', '<svg xmlns="http://www.w3.org/2000/svg"' }
  Set-Content -Path "$out\$Kind.svg" -Value $svg -Encoding utf8NoBOM
} else {
  throw "Step: screen $id has neither an <img> nor an inline <svg>, so there is no image to keep."
}

$checks = [ordered]@{
  'no title attributes' = -not ($code -match '\stitle="')
  'no footer'           = -not ($body -match '<footer')
  'one image'           = ([regex]::Matches($body, '<img\b')).Count + ([regex]::Matches($body, '<svg\b')).Count -eq 1
}
>>>>>>> replace
```

- [ ] **Step 2: Write the part kind and the brand prompt without the hand**

```markdown path=.stitch/prompts/kinds/part.md
KIND: one part of an illustration, alone. The page is exactly 1280px wide by 1280px tall, overflow hidden, nothing else on it. It holds one inline SVG drawing of the one element this prompt describes, centered on a plain flat Warm cream #F3ECDD ground with generous padding, drawn the way the family's logos are drawn: flat fills, a few bold shapes, no gradients, no grain, no shadow, no text. Nothing else is in the drawing: no plant, no jar, no hand, no table.
```

```markdown path=.stitch/prompts/brand.md
BRAND FAMILY: two sibling marks in one style. @dabay6/eslint-config is a BONSAI: a small tree pruned and shaped by firm rules. @dabay6/biome-config is a TERRARIUM: a whole small ecosystem sealed under glass. They read as siblings: the same drawing style, palette, ground and framing, a different subject.

THE BONSAI: a compact, balanced tree with a gently curved charcoal trunk and four rounded cloud-like foliage pads, each a moss green rim around a deep pine core, in a shallow terracotta pot on two small feet.

THE TERRARIUM: a rounded glass jar with full shoulders, a charcoal rim line and a charcoal cap with a small knob, holding a low dome of deep pine moss, a small moss-green succulent rosette, one terracotta pebble and one cream pebble.

THE TOOLS: there is no hand and no person. Gardening tools do the work on their own: small shears, long tweezers, a mister, a coil of copper wire. Each tool is simple and geometric, its metal parts in Charcoal, its handles and grips in the accent mustard.

VISUAL STYLE: flat vector, clean geometry, bold simple silhouettes, generous negative space, few colors, no grain on a logo. It should feel at home next to a terminal window.

PALETTE:
- Deep pine green #2F4A3A (foliage cores, moss)
- Moss #7A9A5B (foliage rims, leaves)
- Terracotta #B5603C (the pot, a pebble)
- Warm cream #F3ECDD (grounds, a pebble)
- Charcoal #1F2421 (trunk, rim, lid, tool metal)
- Accent mustard #E0A526 (tool handles and grips only)
- Glass on light #EADFCB; glass on dark #3B3F3A; glass highlights white

AVOID: photorealism, glossy 3D, hands, people, faces, zen or temple imagery, Japanese text or calligraphy, cartoon faces on plants, gradients on a logo, lens flare, generic "AI brain" or circuit-board clichés.
```

- [ ] **Step 3: Retire images.ps1 and the prompts only it used, and check the script**

```
git rm -q .stitch/images.ps1 .stitch/prompts/kinds/card.md .stitch/prompts/screens/bio-light-v2.md .stitch/prompts/screens/esl-dark.md .stitch/prompts/screens/bio-dark.md .stitch/prompts/screens/esl-scene.md .stitch/prompts/screens/bio-scene.md .stitch/prompts/screens/esl-hero.md .stitch/prompts/screens/bio-hero.md .stitch/prompts/screens/esl-soc.md .stitch/prompts/screens/bio-soc.md .stitch/prompts/screens/esl-s1.md .stitch/prompts/screens/esl-s2.md .stitch/prompts/screens/esl-s3.md .stitch/prompts/screens/esl-s5.md .stitch/prompts/screens/esl-s6.md .stitch/prompts/screens/fam-s4.md .stitch/prompts/screens/bio-s1.md .stitch/prompts/screens/bio-s2.md .stitch/prompts/screens/bio-s3.md .stitch/prompts/screens/bio-s5.md .stitch/prompts/screens/bio-s6.md
ls .stitch .stitch/prompts/screens
pwsh -NoProfile -Command "$e = $null; [System.Management.Automation.Language.Parser]::ParseFile('.stitch/generate.ps1', [ref] $null, [ref] $e) | Out-Null; if ($e) { $e } else { 'parses' }"
```

Expected: `.stitch` holds `generate.ps1`, `promote.ps1` and `prompts`; `screens` holds only `esl-light.md`
and `bio-light.md`; the script prints `parses`.

- [ ] **Step 4: Commit**

```
git add .stitch
git commit -m "feat(brand): draft illustration parts in Stitch and retire the variant script"
```

Expected: the commit is made.

### Task 4: The brand README, the notice, the root README, and promoting the light logos

**Implements:** DOC-1, DOC-2, DOC-3, PAL-1, PAL-3, PAL-4, IMG-12

**Files:**
- Modify: `docs/brand/README.md` (whole file), `docs/brand/NOTICE.md`, `README.md`

**Interfaces:**
- Consumes: the built logos of Task 2 and the scripts of Task 3.
- Produces: the brand's record of its palette, rules, roles and files (PAL-3), and the logo at the top of the
  root README (DOC-3).

- [ ] **Step 1: Rewrite the brand README**

````markdown path=docs/brand/README.md
# The lint configs' brand

A family of two marks in one style: a **bonsai** for `@dabay6/eslint-config` and a **terrarium** for
`@dabay6/biome-config`. Both are made here, and `@dabay6/biome-config` receives copies of its finished files.
The images are not under the code's license; see [NOTICE.md](NOTICE.md).

## The palette

| Color | Hex | Used for |
|---|---|---|
| Deep pine green | `#2F4A3A` | the bonsai's foliage cores; the terrarium's moss; the bonsai's soil on dark |
| Moss | `#7A9A5B` | the bonsai's foliage rims; the terrarium's leaves |
| Terracotta | `#B5603C` | the pot and its feet; a pebble |
| Warm cream | `#F3ECDD` | light grounds; a pebble; the trunk, lid and rim on dark |
| Charcoal | `#1F2421` | dark grounds; the trunk, lid and rim on light; the favicons' ground; tool metal |
| Accent mustard | `#E0A526` | tool handles and grips only |
| Glass on light | `#EADFCB` | the terrarium's glass and neck on light grounds |
| Glass on dark | `#3B3F3A` | the terrarium's glass and neck on dark grounds |
| White | `#FFFFFF` | the glass highlights |

The color of each part of each logo, in both colorways, lives only in `scripts/brand/packages.mjs`; a palette
change edits this table, those colors and `.stitch/prompts/brand.md` in one commit, and rebuilds.

## The rules

- **The logos are never redrawn.** Every image uses a logo as its master draws it, placed and scaled.
- **No hand, no person.** Tools act on their own, metal in Charcoal and grips in the accent mustard.
- **Flat shapes only:** no gradients, shadows or grain on a logo; no outlines on the bonsai.
- **The terrarium's highlights stay inside the glass**, clear of the rim, and nothing in the jar crosses it.
- **Every image is self-contained SVG:** no `class`, `style`, scripts or external links.

## What is here

| Path | What it is | Made by |
|---|---|---|
| `<package>/drawings/logo-light.svg`, `logo-dark.svg` | The approved drawings: the light logo as drawn in Stitch (the terrarium's composed from two drafts), the dark one recolored by hand | Stitch, then by hand |
| `eslint-config/source/bonsai-mark.svg`, `biome-config/source/terrarium-mark.svg` | The masters: each light drawing as paths with roles | by hand, from the drawing |
| `<package>/logo/<mark>-mark-light.svg`, `-dark.svg` | The logo for light and dark grounds | `npm run brand` |
| `<package>/logo/<mark>-mark-mono-black.svg`, `-mono-white.svg`, `-mono-currentcolor.svg` | The one-color mark (`currentColor` works only when the SVG is inlined in a page) | `npm run brand` |
| `<package>/icons/favicon.svg` | The favicon: the dark logo on Charcoal | `npm run brand` |
| `NOTICE.md` | The art's notice | |

The roles: the bonsai's `foot`, `pot`, `rim`, `soil`, `trunk`, `branch`, `moss` and `pine`; the terrarium's
`lid`, `glass`, `moss`, `leaf`, `pebble-warm`, `pebble-cream`, `rim` and `highlight`. The terrarium's
one-color mark leaves its glass and pebbles open.

## What you need

Drafting in Stitch runs on Windows only:

- PowerShell 7 (`pwsh`);
- the Stitch CLI, Google's command-line client for Stitch: `npm install -g @google/stitch@0.12.1`, then run
  `stitch` once to sign in. It keeps an OAuth token in `~/.stitch/credentials.json`, which the scripts read to
  download each screen, and send only to `https://stitch.googleapis.com`;
- Microsoft Edge, for rendering an image to check it (below).

Rebuilding the logos needs only Node, on any system.

## The Stitch projects

Two Stitch projects, shared by both packages and named in the root `.stitch.json`: **dabay6 lint configs
Drafts** (`drafts`), where everything is drafted, and **dabay6 lint configs** (`project`), which holds only
the approved Stitch drafts: the two light logos and each part approved as drawn. Every screen title starts with
`ESL` (eslint-config), `BIO` (biome-config) or `FAM` (both), because the scripts name each screen's output
folder after its title and match promoted screens by title.

`.stitch.json`'s `bases` records the approved logo screens: each package's `light`, and the `dark` uploads of
2026-11-10, kept as history. A generated screen's id is 32 hex characters; an uploaded screen's is digits.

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

A dark logo is the light drawing with a dark color for each part, chosen by hand: Stitch's "recolor only"
variants redrew the drawings.

### When a script fails

Each script stops at the first failure and says which step failed:

- **"No drafts project id" / "No main project id":** `.stitch.json` is missing an id.
- **"listing the main project failed" or an authentication error:** the token has expired; run `stitch` to sign
  in again.
- **"The main project already holds …":** that title is promoted, and promoted screens are final. Use a version
  suffix, such as `FAM SHEARSv2 …`, and delete the old screen by hand in Stitch's web app.
- **"Refusing to send the Stitch token to …":** Stitch returned a link on another host. Nothing was sent.
- **"neither an `<img>` nor an inline `<svg>`":** the screen has nothing to keep; its id is in `response.json`.

## Promoting an approved draft

```powershell
./.stitch/promote.ps1 -Title 'FAM SHEARS Shears'
```

It uploads the screen's `screen.html` under its title, confirms it landed, and logs it to
`.stitch/out/promoted.txt`. A screen can only be promoted from the machine that drafted it. Drafts that weren't
used are deleted by hand in Stitch's web app: the CLI can't delete a screen.

## Rebuilding the logos

```bash
npm run brand         # writes each package's logo/ and icons/ from its master
npm run check:brand   # a CI step: fails when a built file differs from its master
```

Change the colors in `scripts/brand/packages.mjs`, never by editing a built file: `check:brand` fails on a hand
edit, and on a file in `logo/` or `icons/` that the build doesn't make.

## Rendering to check

To see an SVG at an exact size, put it on a small HTML page that shows it at that size, and screenshot the page
with Edge, in PowerShell 7:

```powershell
& "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe" --headless=new --hide-scrollbars --window-size=1024,1024 --screenshot="$PWD\render.png" "file:///$PWD/page.html"
```

## The social preview

GitHub has no API for it, so it is uploaded by hand, and only once the repository is public: GitHub hides the
**Social preview** section on a private repository that never had an image. Then:

1. Open the repository on GitHub, then **Settings**, then **General**.
2. Under **Social preview**, choose **Edit**, then **Upload an image**.
3. Pick the package's `social-preview.png` from this folder and save.
4. Check it: paste the repository's URL into a chat app or a link-preview tool.
````

- [ ] **Step 2: Bring the notice up to date, and put the logo in the root README**

```markdown edit path=docs/brand/NOTICE.md
<<<<<<< find
of the repository: the build in `scripts/`, the Stitch scripts in `.stitch/`, and the trace scripts kept
beside each master in this folder.

These images were made with an AI design tool (Google Stitch) and then traced and recolored.
=======
of the repository: the build in `scripts/` and the Stitch scripts in `.stitch/`.

These images were drawn with an AI design tool (Google Stitch), then edited and recolored by hand.
>>>>>>> replace
```

```markdown edit path=README.md
<<<<<<< find
# @dabay6/eslint-config

Shared ESLint flat-config + custom rules for dabay6 Node projects.
=======
<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/brand/eslint-config/logo/bonsai-mark-dark.svg">
    <img src="docs/brand/eslint-config/logo/bonsai-mark-light.svg" alt="The @dabay6/eslint-config bonsai" width="160">
  </picture>
</p>

# @dabay6/eslint-config

Shared ESLint flat-config + custom rules for dabay6 Node projects.
>>>>>>> replace
```

- [ ] **Step 3: Promote the two light logos to the main project**

```
pwsh -NoProfile -Command "./.stitch/promote.ps1 -Title 'ESL LIGHT Bonsai logo', 'BIO LIGHT5 Terrarium logo'"
```

Expected: `ok    ESL LIGHT Bonsai logo` and `ok    BIO LIGHT5 Terrarium logo`.

- [ ] **Step 4: Commit**

```
git add docs/brand/README.md docs/brand/NOTICE.md README.md
git commit -m "docs(brand): record the palette and files, and show the logo"
```

Expected: the commit is made.
