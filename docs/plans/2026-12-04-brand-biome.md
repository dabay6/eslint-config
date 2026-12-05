# Build biome-config's hero, social preview and spots: implementation plan

**Goal:** Add the three pieces the owner approved for biome-config's scenes (a weed, tilted pebbles and fog on the
glass) as parts, and build biome-config's hero, social preview (with its PNG) and its five own spots from
recipes, with the brand README brought up to date.

**Architecture:** Nothing new in the build: each image is a recipe in `scripts/brand/recipes.mjs`, composed by the
code the earlier plans added. The three pieces are drawn in the terrarium master's own coordinates (each path
carries the master's transform), so a recipe places them with the logo's transform, inserted between its roles.
An open jar leaves out the logo's `lid` role, and its lid is drawn by a second logo layer that leaves out every
other role, so nothing in the logo is redrawn. This is the last of the illustrations' three stacked pull
requests; biome-config then copies its finished files.

**Spec:** docs/specs/2026-11-09-brand-assets-design.md

**Implements:** IMG-3, IMG-4, IMG-5a, IMG-9a, IMG-11, IMG-15, IMG-8b

## Global constraints

- A part holds only paths, each with its own palette color, its ground the only path with a role
  (`data-role="ground"`), on a 1280 × 1280 viewBox; the build refuses anything else (IMG-8c, IMG-14, BUILD-10).
- Every illustration sits on Warm cream `#F3ECDD`, with no drop shadows; the logo is drawn in its light colors and
  never edited, redrawn or recolored, only placed, scaled, rotated, or left without some of its roles (IMG-8,
  IMG-8b).
- The tools act on their own, and every scene with a tool carries the mustard accent (IMG-9a): the tweezers'
  grips in the rule and formatting spots, the mister's trigger in the hero.
- The hero and social preview are 1280 × 640 and the spots 640 × 640; the social preview's PNG is rendered at
  1280 × 640 with Edge, and its recipe records the SHA-256 of the SVG it came from (IMG-11).
- A social preview's one line of text is its package's name, a single `<text>` in Charcoal (IMG-8d).
- No committed file names a computer's host name or a repository outside this organization (DOC-4).

## The decisions I make

- **The images are exactly the sketches the owner approved on 2026-12-05,** after their corrections. The built
  SVGs are byte for byte the sketches, except the error spot's lifted lid, whose
  `translate(808 389) rotate(14) translate(-808 -389)` is written as the equivalent `rotate(14 808 389)` to fit the
  line length. It draws the same.
- **The fogged jar has its lid lifted ajar, with no tool.** IMG-5a's draft said "the mister held ready", but a
  mister beside a jar that is already too wet read wrongly, and lifting the lid to air it is the real remedy; the
  owner approved it. IMG-5a is the session's draft, which the owner may change when approving an image. With no
  tool, that spot carries no mustard, as the clean spot doesn't.
- **The hero is the mister misting the open jar,** as IMG-9a describes, with the lid resting on the bench. The
  mister works from above, so the bench and jar are drawn smaller than eslint-config's hero to fit it; the
  README's hero layout records that.
- **An open jar's lid is the logo's own lid,** drawn by a logo layer that leaves out every other role
  (`ALL_BUT_LID` in `recipes.mjs`), at the jar's own size.
- **File names:** `spot-rule`, `spot-format`, `spot-presets`, `spot-clean` and `spot-error` under
  `biome-config/illustrations/`, after IMG-5a's moments; `hero` and `social-preview` as eslint-config's. The
  parts are `weed.svg`, `pebbles-tilted.svg` and `fog.svg`, in biome-config's `parts/`, as only its scenes use
  them (IMG-9).
- **Copying the finished files into biome-config's repository** is not part of this plan: that is work in
  another repository, done after this merges.

## Review focus

- **The images matching what the owner approved.** No test compares pictures: the built SVGs were checked against
  the approved sketches in a scratch copy of this plan's code, Step 6 shows the PNG again, and `check:brand` pins
  the SVGs and the PNG's hash from then on.
- **A new part with a color outside the palette, or a role other than the ground.** Refused by the build, and
  pinned by `passes for the listed packages and every committed part`, which now counts twelve parts.
- **A stale biome-config social preview PNG.** `check:brand` fails when the SVG's hash differs from its recipe's.

### Task 1: Add the pieces, the recipes and the social preview's PNG

**Implements:** IMG-3, IMG-4, IMG-5a, IMG-9a, IMG-11, IMG-15, IMG-8b

**Test:** `npx vitest run __tests__/brand-build.test.ts __tests__/brand-compose.test.ts __tests__/brand-command.test.ts`

**Files:**
- Create: `docs/brand/biome-config/parts/weed.svg`, `pebbles-tilted.svg`, `fog.svg`; the seven images under
  `docs/brand/biome-config/illustrations/` (written by `npm run brand`); `docs/brand/biome-config/social-preview.png`
  (rendered)
- Modify: `scripts/brand/recipes.mjs`, `__tests__/brand-build.test.ts`, `__tests__/brand-command.test.ts`,
  `docs/brand/README.md`

**Interfaces:**
- Consumes: `composeRecipe`, `parsePart`, the palette check and the preview check from the earlier plans;
  `RECIPES`; the terrarium's master and light colors; the approved parts.
- Produces: seven more recipes in `RECIPES`, among them biome-config's social preview with its SHA-256; three
  more parts; `ALL_BUT_LID`.

- [ ] **Step 1: Write the failing tests**

```ts edit path=__tests__/brand-build.test.ts
<<<<<<< find

    expect(parts.size).toBe(9);
    expect(paletteProblems(PALETTE, PACKAGES, parts)).toEqual([]);
=======

    expect(parts.size).toBe(12);
    expect(paletteProblems(PALETTE, PACKAGES, parts)).toEqual([]);
>>>>>>> replace
```

```ts edit path=__tests__/brand-command.test.ts
<<<<<<< find

    expect(output).toBe('check:brand: all 20 built files match their masters and recipes\n');
  });
=======

    expect(output).toBe('check:brand: all 27 built files match their masters and recipes\n');
  });
>>>>>>> replace
```

Run: `npx vitest run __tests__/brand-build.test.ts __tests__/brand-compose.test.ts __tests__/brand-command.test.ts`
Expected: FAIL. The committed parts number nine, not twelve, and the command reports 20 built files, not 27.

- [ ] **Step 2: Add the three pieces as parts**

```svg path=docs/brand/biome-config/parts/weed.svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 1280">
  <path data-role="ground" d="M 0 0 H 1280 V 1280 H 0 Z" fill="#F3ECDD"/>
  <path d="M 438 612 C 434 586 436 562 444 540" stroke="#7A9A5B" stroke-width="7" stroke-linecap="round" fill="none" transform="translate(640 640) scale(1.2) translate(-500 -525) translate(438 612) scale(1.6) translate(-438 -612)"/>
  <path d="M 437 584 C 420 576 408 562 406 546 C 422 550 434 564 437 584 Z" fill="#7A9A5B" transform="translate(640 640) scale(1.2) translate(-500 -525) translate(438 612) scale(1.6) translate(-438 -612)"/>
  <path d="M 440 566 C 456 556 470 540 472 524 C 456 530 444 546 440 566 Z" fill="#7A9A5B" transform="translate(640 640) scale(1.2) translate(-500 -525) translate(438 612) scale(1.6) translate(-438 -612)"/>
  <path d="M 438 612 C 432 622 426 630 418 634" stroke="#1F2421" stroke-width="3" stroke-linecap="round" fill="none" transform="translate(640 640) scale(1.2) translate(-500 -525) translate(438 612) scale(1.6) translate(-438 -612)"/>
  <path d="M 438 612 C 440 624 438 634 432 642" stroke="#1F2421" stroke-width="3" stroke-linecap="round" fill="none" transform="translate(640 640) scale(1.2) translate(-500 -525) translate(438 612) scale(1.6) translate(-438 -612)"/>
  <path d="M 438 612 C 446 620 454 626 462 628" stroke="#1F2421" stroke-width="3" stroke-linecap="round" fill="none" transform="translate(640 640) scale(1.2) translate(-500 -525) translate(438 612) scale(1.6) translate(-438 -612)"/>
</svg>
```

```svg path=docs/brand/biome-config/parts/pebbles-tilted.svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 1280">
  <path data-role="ground" d="M 0 0 H 1280 V 1280 H 0 Z" fill="#F3ECDD"/>
  <path d="M 362 766 A 20 12 0 1 0 402 766 A 20 12 0 1 0 362 766 Z" fill="#B5603C" transform="translate(640 640) scale(1.2) translate(-500 -525)"/>
  <path d="M 420 772 A 20 12 0 1 0 460 772 A 20 12 0 1 0 420 772 Z" fill="#F3ECDD" transform="translate(640 640) scale(1.2) translate(-500 -525)"/>
  <path d="M 478 774 A 20 12 0 1 0 518 774 A 20 12 0 1 0 478 774 Z" fill="#B5603C" transform="translate(640 640) scale(1.2) translate(-500 -525)"/>
  <path d="M 536 768 A 20 12 0 1 0 576 768 A 20 12 0 1 0 536 768 Z" fill="#F3ECDD" transform="translate(640 640) scale(1.2) translate(-500 -525) rotate(-28 556 768)"/>
  <path d="M 590 700 A 20 12 0 1 0 630 700 A 20 12 0 1 0 590 700 Z" fill="#B5603C" transform="translate(640 640) scale(1.2) translate(-500 -525) rotate(32 610 700)"/>
</svg>
```

```svg path=docs/brand/biome-config/parts/fog.svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 1280">
  <path data-role="ground" d="M 0 0 H 1280 V 1280 H 0 Z" fill="#F3ECDD"/>
  <path d="M 330 450 C 336 414 372 394 410 398 C 440 400 452 418 478 414 C 510 408 524 396 556 400 C 600 406 620 436 610 466 C 600 494 566 496 540 490 C 512 484 494 500 462 498 C 430 496 420 480 392 484 C 356 488 324 478 330 450 Z" fill="#FFFFFF" transform="translate(640 640) scale(1.2) translate(-500 -525)"/>
  <path d="M 590 520 C 610 502 650 504 676 516 C 698 528 700 552 680 560 C 656 570 632 556 610 560 C 588 564 574 538 590 520 Z" fill="#FFFFFF" transform="translate(640 640) scale(1.2) translate(-500 -525)"/>
  <path d="M 300 560 C 316 546 344 548 362 558 C 380 568 378 590 358 594 C 336 598 322 588 306 590 C 292 586 290 570 300 560 Z" fill="#FFFFFF" transform="translate(640 640) scale(1.2) translate(-500 -525)"/>
  <path d="M 452 498 C 456 516 454 528 448 536 C 442 528 442 516 452 498 Z" fill="#FFFFFF" transform="translate(640 640) scale(1.2) translate(-500 -525)"/>
  <path d="M 646 562 C 650 580 648 592 642 600 C 636 592 636 580 646 562 Z" fill="#FFFFFF" transform="translate(640 640) scale(1.2) translate(-500 -525)"/>
</svg>
```

- [ ] **Step 3: Add the recipes**

```js edit path=scripts/brand/recipes.mjs
<<<<<<< find
/**
=======
/**
 * The terrarium's roles other than its lid: a layer that leaves them all out draws the lid alone, set down beside
 * an open jar or lifted off it (IMG-8).
 *
 * @type {readonly string[]}
 */
const ALL_BUT_LID = Object.freeze(['glass', 'moss', 'leaf', 'pebble-warm', 'pebble-cream', 'rim', 'highlight']);

/**
>>>>>>> replace
<<<<<<< find
  },
]);
=======
  },
  {
    file: 'biome-config/illustrations/hero.svg',
    ground: '#F3ECDD',
    height: 640,
    layers: [
      { kind: 'part', source: 'parts/bench.svg', transform: 'translate(125 28) scale(0.68)' },
      {
        kind: 'logo',
        omit: ALL_BUT_LID,
        source: 'biome-config',
        transform: 'translate(372 429) rotate(-6) scale(0.45) translate(-640 -389)',
      },
      { kind: 'logo', omit: ['lid'], source: 'biome-config', transform: 'translate(312 -16.5) scale(0.45)' },
      {
        kind: 'part',
        source: 'biome-config/parts/mister.svg',
        transform: 'translate(690 118) rotate(-42) scale(-0.32 0.32) translate(-846 -463)',
      },
    ],
    width: 1280,
  },
  {
    file: 'biome-config/illustrations/social-preview.svg',
    ground: '#F3ECDD',
    height: 640,
    layers: [{ kind: 'logo', source: 'biome-config', transform: 'translate(-145.3 -48.8) scale(0.62)' }],
    preview: {
      png: 'biome-config/social-preview.png',
      sha256: '8e38ac9f1b94fb796a2384364aaecb701223245f9480cd261ccf884ffac208f6',
    },
    text: { baseline: 340, left: 560, size: 56, value: '@dabay6/biome-config' },
    width: 1280,
  },
  {
    file: 'biome-config/illustrations/spot-rule.svg',
    ground: '#F3ECDD',
    height: 640,
    layers: [
      {
        insert: [
          { after: 'leaf', part: 'biome-config/parts/weed.svg', transform: 'translate(-143.3 25.8) scale(0.58)' },
          {
            after: 'leaf',
            part: 'biome-config/parts/tweezers.svg',
            transform: 'translate(183.6 399.7) scale(0.3) translate(-387 -988)',
          },
        ],
        kind: 'logo',
        omit: ['lid'],
        source: 'biome-config',
        transform: 'translate(-143.3 25.8) scale(0.58)',
      },
      {
        kind: 'logo',
        omit: ALL_BUT_LID,
        source: 'biome-config',
        transform: 'translate(490 600) rotate(-6) scale(0.58) translate(-640 -389)',
      },
    ],
    width: 640,
  },
  {
    file: 'biome-config/illustrations/spot-format.svg',
    ground: '#F3ECDD',
    height: 640,
    layers: [
      {
        insert: [
          {
            after: 'pebble-cream',
            part: 'biome-config/parts/pebbles-tilted.svg',
            transform: 'translate(-143.3 25.8) scale(0.58)',
          },
          {
            after: 'pebble-cream',
            part: 'biome-config/parts/tweezers.svg',
            transform: 'translate(304.5 518.8) rotate(-46) scale(0.36) translate(-387 -988)',
          },
        ],
        kind: 'logo',
        omit: ['lid'],
        source: 'biome-config',
        transform: 'translate(-143.3 25.8) scale(0.58)',
      },
      {
        kind: 'logo',
        omit: ALL_BUT_LID,
        source: 'biome-config',
        transform: 'translate(490 600) rotate(-6) scale(0.58) translate(-640 -389)',
      },
    ],
    width: 640,
  },
  {
    file: 'biome-config/illustrations/spot-presets.svg',
    ground: '#F3ECDD',
    height: 640,
    layers: [
      { kind: 'logo', source: 'biome-config', transform: 'translate(-72.2 304.8) scale(0.28)' },
      { kind: 'logo', source: 'biome-config', transform: 'translate(140.8 304.8) scale(0.28)' },
      { kind: 'logo', source: 'biome-config', transform: 'translate(353.8 304.8) scale(0.28)' },
    ],
    width: 640,
  },
  {
    file: 'biome-config/illustrations/spot-clean.svg',
    ground: '#F3ECDD',
    height: 640,
    layers: [
      { kind: 'part', source: 'parts/bench.svg', transform: 'translate(-51 88) scale(0.58)' },
      { kind: 'logo', source: 'biome-config', transform: 'translate(-12.8 -84.8) scale(0.52)' },
    ],
    width: 640,
  },
  {
    file: 'biome-config/illustrations/spot-error.svg',
    ground: '#F3ECDD',
    height: 640,
    layers: [
      {
        insert: [
          {
            after: 'pebble-cream',
            part: 'biome-config/parts/fog.svg',
            transform: 'translate(-89.6 -33.6) scale(0.64)',
          },
        ],
        kind: 'logo',
        omit: ['lid'],
        source: 'biome-config',
        transform: 'translate(-89.6 -33.6) scale(0.64)',
      },
      {
        kind: 'logo',
        omit: ALL_BUT_LID,
        source: 'biome-config',
        transform: 'translate(-89.6 -33.6) scale(0.64) rotate(14 808 389) translate(0 -40)',
      },
    ],
    width: 640,
  },
]);
>>>>>>> replace
```

- [ ] **Step 4: Record the images in the brand README**

```md edit path=docs/brand/README.md
<<<<<<< find
| `<package>/icons/favicon.svg` | The favicon: the dark logo on Charcoal | `npm run brand` |
| `parts/bench.svg`; `eslint-config/parts/shears.svg`, `wire.svg`, `cutters.svg`, `stray-branch.svg`, `wire-wrapped.svg`, `soil-spill.svg`; `biome-config/parts/tweezers.svg`, `mister.svg` | The approved parts the illustrations are composed from: `parts/` for both packages, a package's own `parts/` for one | drawn by hand as SVG by an AI coding assistant, with the owner's direction and approval |
| `eslint-config/illustrations/hero.svg`, `social-preview.svg` | The hero and the social preview, composed from the light logo and the parts | `npm run brand`, from `scripts/brand/recipes.mjs` |
=======
| `<package>/icons/favicon.svg` | The favicon: the dark logo on Charcoal | `npm run brand` |
| `parts/bench.svg`; `eslint-config/parts/shears.svg`, `wire.svg`, `cutters.svg`, `stray-branch.svg`, `wire-wrapped.svg`, `soil-spill.svg`; `biome-config/parts/tweezers.svg`, `mister.svg`, `weed.svg`, `pebbles-tilted.svg`, `fog.svg` | The approved parts the illustrations are composed from: `parts/` for both packages, a package's own `parts/` for one | drawn by hand as SVG by an AI coding assistant, with the owner's direction and approval |
| `eslint-config/illustrations/hero.svg`, `social-preview.svg` | The hero and the social preview, composed from the light logo and the parts | `npm run brand`, from `scripts/brand/recipes.mjs` |
>>>>>>> replace
<<<<<<< find
| `family/illustrations/spot-together.svg` | The shared spot, the bonsai beside the terrarium, which biome-config copies | `npm run brand`, from `scripts/brand/recipes.mjs` |
| `NOTICE.md` | The art's notice | |
=======
| `family/illustrations/spot-together.svg` | The shared spot, the bonsai beside the terrarium, which biome-config copies | `npm run brand`, from `scripts/brand/recipes.mjs` |
| `biome-config/illustrations/hero.svg`, `social-preview.svg`, `spot-rule.svg`, `spot-format.svg`, `spot-presets.svg`, `spot-clean.svg`, `spot-error.svg` | biome-config's hero, social preview and spots: the mister misting the open jar, the tweezers lifting a weed and setting a pebble, three jars, all clean, and fogged glass with the lid lifted to air it | `npm run brand`, from `scripts/brand/recipes.mjs` |
| `biome-config/social-preview.png` | biome-config's social preview as GitHub needs it, 1280 × 640 | rendered with Edge from the SVG |
| `NOTICE.md` | The art's notice | |
>>>>>>> replace
<<<<<<< find
|---|---|---|
| Hero | 1280 × 640 | The bench, centered at x 560, its top at y 388. The subject stands on it, centered at about x 550, about 350 px tall (55% of the frame). The tool works at the subject's right edge, rotated, its grips outside the subject |
| Social preview | 1280 × 640 | The subject on the left, from x 68, about 430 px tall (68% of the frame), centered on the frame's height. The package's name at x 560, its baseline at y 340, 56 px, in Charcoal |
=======
|---|---|---|
| Hero | 1280 × 640 | The bench, centered at x 560, its top at y 388. The subject stands on it, centered at about x 550, about 350 px tall (55% of the frame). The tool works at the subject's right edge, rotated, its grips outside the subject. A tool that works from above, as the mister mists an open jar, takes the space over the subject, so the bench and subject are drawn smaller (the bench's legs at the bottom edge, the subject about 315 px tall) to fit it; an open jar's lid rests beside it at the jar's own size |
| Social preview | 1280 × 640 | The subject on the left, from x 68, about 430 px tall (68% of the frame), centered on the frame's height. The package's name at x 560, its baseline at y 340, 56 px, in Charcoal |
>>>>>>> replace
```

- [ ] **Step 5: Build the images**

Run: `npm run brand`
Expected: `brand: wrote 27 files under docs/brand`, with no other line: the social preview's hash in its recipe
already matches the SVG the build writes.

Run: `node -e "const { createHash } = require('node:crypto'); console.log(createHash('sha256').update(require('node:fs').readFileSync(process.argv[1], 'utf8')).digest('hex'))" docs/brand/biome-config/illustrations/social-preview.svg`
Expected: `8e38ac9f1b94fb796a2384364aaecb701223245f9480cd261ccf884ffac208f6`

- [ ] **Step 6: Render the social preview's PNG**

In PowerShell 7, from the repository root:

```powershell
$svg = (Resolve-Path docs/brand/biome-config/illustrations/social-preview.svg).Path -replace '\\', '/'
$page = Join-Path $env:TEMP 'social-preview.html'
Set-Content $page "<html><body style=""margin:0""><img src=""file:///$svg"" width=""1280"" height=""640""></body></html>"
& "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe" --headless=new --hide-scrollbars --window-size=1280,640 --screenshot="$env:TEMP\sp.png" "file:///$($page -replace '\\', '/')"
Copy-Item "$env:TEMP\sp.png" docs/brand/biome-config/social-preview.png
```
Expected: `docs/brand/biome-config/social-preview.png` is a 1280 × 640 PNG showing the terrarium on the left and
`@dabay6/biome-config` in Charcoal on the right, as the owner approved it. Show it to the owner.

- [ ] **Step 7: Run the tests and the check**

Run: `npx vitest run __tests__/brand-build.test.ts __tests__/brand-compose.test.ts __tests__/brand-command.test.ts`
Expected: PASS, 45 tests.

Run: `npm run check:brand`
Expected: `check:brand: all 27 built files match their masters and recipes`

- [ ] **Step 8: Format, check and commit**

Run: `yak stack format`, then `yak stack check`
Expected: no problems in the files above.

```bash
git add docs/brand/biome-config/parts scripts/brand/recipes.mjs __tests__/brand-build.test.ts __tests__/brand-command.test.ts docs/brand/README.md docs/brand/biome-config/illustrations docs/brand/biome-config/social-preview.png
git commit -m "feat(brand): build biome-config's hero, social preview and spots"
```
Expected: the commit hooks pass and the commit is made.
