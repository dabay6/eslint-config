# Build eslint-config's six spots and the shared spot: implementation plan

**Goal:** Add the three spot pieces the owner approved (a stray branch, the wire wrapped on the trunk and a soil
spill) as parts, and build eslint-config's five spots and the shared "works with Biome" spot from recipes, with
the family's built folder and the spot layout in the brand README.

**Architecture:** Nothing new in the composer: each spot is a recipe in `scripts/brand/recipes.mjs`, built by the
code the last plan added. `scripts/brand.mjs` gains the family's built folder, `docs/brand/family/illustrations/`,
so `check:brand` holds the shared spot as it holds each package's images. The pieces drawn on the logo (the stray
branch, the wrapped wire) are drawn in the logo master's own coordinates on their 1280 canvas, so a recipe places
them with the logo's transform, inserted between its roles. This is the second of the illustrations' three
stacked pull requests; biome-config's images are the third.

**Spec:** docs/specs/2026-11-09-brand-assets-design.md

**Implements:** IMG-5, IMG-9a, IMG-13, IMG-15, IMG-8b

## Global constraints

- A part holds only paths, each with its own palette color, its ground the only path with a role
  (`data-role="ground"`), on a 1280 × 1280 viewBox; the build refuses anything else (IMG-8c, IMG-14, BUILD-10).
- Every spot is 640 × 640 on Warm cream `#F3ECDD`, with no drop shadows; the logo is drawn in its light colors and
  never edited, redrawn or recolored, only placed, scaled and rotated (IMG-8, IMG-8b).
- The tools act on their own, and every scene with a tool carries the mustard accent: the shears in the rule spot,
  the wire cutters beside the copper wire in the autofix spot (IMG-9a, IMG-15).
- The shared spot is built once, into `docs/brand/family/illustrations/` (IMG-13).
- No committed file names a computer's host name or a repository outside this organization (DOC-4).

## The decisions I make

- **The spots are exactly the sketches the owner approved on 2026-12-04.** The recipes are the sketches'
  transforms, and the built SVGs are byte for byte the sketches the owner saw, except the rule spot's shears,
  whose `rotate(0)` is left out of the transform: it draws the same.
- **The wire is wrapped on the trunk.** IMG-5 says "a branch wired back into shape", but the bonsai's side
  branches are almost hidden behind its pads, so the trunk is the one branch a viewer can see wired. The owner
  approved it in the sketch. The wrapped wire is inserted after the logo's `trunk` role, so the pads cover its
  ends, and the stray branch after the `branch` role, so the top pad covers its base.
- **The toppled pot is caught tipping,** about 30° over on its right foot, with soil spilling from its rim. A
  shallow pot lying fully on its side read as standing on end; the owner approved the tipping pot and the spill.
- **The finished tree stands on the bench,** as in the hero, and the shared spot's terrarium is drawn a little
  smaller than the bonsai so it doesn't tower over it. Both are the owner's approved tuning.
- **File names:** `spot-rule`, `spot-autofix`, `spot-presets`, `spot-clean` and `spot-error` under
  `eslint-config/illustrations/`, after IMG-5's moments, and `spot-together` for the shared spot, a name that
  reads the same from either package.
- **The part names say what each piece is:** `stray-branch.svg`, `wire-wrapped.svg` and `soil-spill.svg`, in
  eslint-config's `parts/`, as only its scenes use them (IMG-9).
- **The family folder is a constant in `scripts/brand.mjs`,** not a package entry: it has no master and no logo,
  only the shared spot.
- **The README's spot layout is written from the approved recipes' numbers** (IMG-8b), so biome-config's spots can
  follow it.

## Review focus

- **The spots matching what the owner approved.** No test compares pictures: the built SVGs were checked against
  the approved sketches in a scratch copy of this plan's code, and `check:brand` pins them from then on.
- **A new part with a color outside the palette, or a role other than the ground.** Refused by the build, and
  pinned by `passes for the listed packages and every committed part`, which now counts nine parts.
- **The family folder being checked.** A file left in `docs/brand/family/illustrations/` that the build doesn't
  make, or a missing shared spot, fails `check:brand`; the command test pins the count of 20 built files.

### Task 1: Add the spot pieces, the recipes and the family folder

**Implements:** IMG-5, IMG-9a, IMG-13, IMG-15, IMG-8b

**Test:** `npx vitest run __tests__/brand-build.test.ts __tests__/brand-compose.test.ts __tests__/brand-command.test.ts`

**Files:**
- Create: `docs/brand/eslint-config/parts/stray-branch.svg`, `wire-wrapped.svg`, `soil-spill.svg`; the six spots
  under `docs/brand/eslint-config/illustrations/` and `docs/brand/family/illustrations/` (written by
  `npm run brand`)
- Modify: `scripts/brand/recipes.mjs`, `scripts/brand.mjs`, `__tests__/brand-build.test.ts`,
  `__tests__/brand-command.test.ts`, `docs/brand/README.md`

**Interfaces:**
- Consumes: `composeRecipe`, `parsePart` and the palette check from the last plan; `RECIPES`; the bonsai's and
  terrarium's masters and light colors; the approved parts.
- Produces: six more recipes in `RECIPES`; three more parts; `scripts/brand.mjs` reading and checking
  `docs/brand/family/illustrations/`.

- [ ] **Step 1: Write the failing tests**

```ts edit path=__tests__/brand-build.test.ts
<<<<<<< find

    expect(parts.size).toBe(6);
    expect(paletteProblems(PALETTE, PACKAGES, parts)).toEqual([]);
=======

    expect(parts.size).toBe(9);
    expect(paletteProblems(PALETTE, PACKAGES, parts)).toEqual([]);
>>>>>>> replace
```

```ts edit path=__tests__/brand-command.test.ts
<<<<<<< find

    expect(output).toBe('check:brand: all 14 built files match their masters and recipes\n');
  });
=======

    expect(output).toBe('check:brand: all 20 built files match their masters and recipes\n');
  });
>>>>>>> replace
```

Run: `npx vitest run __tests__/brand-build.test.ts __tests__/brand-compose.test.ts __tests__/brand-command.test.ts`
Expected: FAIL. The committed parts number six, not nine, and the command reports 14 built files, not 20.

- [ ] **Step 2: Add the three pieces as parts**

```svg path=docs/brand/eslint-config/parts/stray-branch.svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 1280">
  <path data-role="ground" d="M 0 0 H 1280 V 1280 H 0 Z" fill="#F3ECDD"/>
  <path d="M 676 250 C 700 206 736 160 790 104 C 798 104 804 110 802 118 C 752 170 720 214 700 258 Z" fill="#1F2421"/>
  <path d="M 744 166 C 758 150 778 140 806 136 C 808 142 806 148 800 150 C 780 152 764 160 752 174 Z" fill="#1F2421"/>
  <path d="M 768 104 A 34 18 0 1 0 836 104 A 34 18 0 1 0 768 104 Z" fill="#7A9A5B"/>
  <path d="M 780 108 A 22 10 0 1 0 824 108 A 22 10 0 1 0 780 108 Z" fill="#2F4A3A"/>
  <path d="M 796 138 A 22 12 0 1 0 840 138 A 22 12 0 1 0 796 138 Z" fill="#7A9A5B"/>
</svg>
```

```svg path=docs/brand/eslint-config/parts/wire-wrapped.svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 1280">
  <path data-role="ground" d="M 0 0 H 1280 V 1280 H 0 Z" fill="#F3ECDD"/>
  <path d="M 604 726 C 620 716 660 704 694 694" stroke="#C27A43" stroke-width="12" stroke-linecap="round" fill="none"/>
  <path d="M 586 676 C 604 664 640 652 676 642" stroke="#C27A43" stroke-width="12" stroke-linecap="round" fill="none"/>
  <path d="M 566 626 C 584 612 620 600 654 592" stroke="#C27A43" stroke-width="12" stroke-linecap="round" fill="none"/>
  <path d="M 546 574 C 564 560 598 548 630 540" stroke="#C27A43" stroke-width="12" stroke-linecap="round" fill="none"/>
  <path d="M 534 520 C 552 506 584 496 612 490" stroke="#C27A43" stroke-width="12" stroke-linecap="round" fill="none"/>
  <path d="M 544 468 C 562 454 592 444 616 440" stroke="#C27A43" stroke-width="12" stroke-linecap="round" fill="none"/>
  <path d="M 694 694 C 716 690 732 700 726 716" stroke="#C27A43" stroke-width="12" stroke-linecap="round" fill="none"/>
</svg>
```

```svg path=docs/brand/eslint-config/parts/soil-spill.svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 1280">
  <path data-role="ground" d="M 0 0 H 1280 V 1280 H 0 Z" fill="#F3ECDD"/>
  <path d="M 700 1200 C 730 1150 790 1128 850 1138 C 930 1152 1010 1178 1040 1200 Z" fill="#1F2421"/>
  <path d="M 1060 1194 A 12 8 0 1 0 1084 1194 A 12 8 0 1 0 1060 1194 Z" fill="#1F2421"/>
  <path d="M 1104 1196 A 8 5 0 1 0 1120 1196 A 8 5 0 1 0 1104 1196 Z" fill="#1F2421"/>
</svg>
```

- [ ] **Step 3: Add the recipes and the family folder**

```js edit path=scripts/brand/recipes.mjs
<<<<<<< find
  },
]);
=======
  },
  {
    file: 'eslint-config/illustrations/spot-rule.svg',
    ground: '#F3ECDD',
    height: 640,
    layers: [
      {
        insert: [
          { after: 'branch', part: 'eslint-config/parts/stray-branch.svg', transform: 'translate(-60 43) scale(0.62)' },
        ],
        kind: 'logo',
        source: 'eslint-config',
        transform: 'translate(-60 43) scale(0.62)',
      },
      {
        kind: 'part',
        source: 'eslint-config/parts/shears.svg',
        transform: 'translate(486 168) scale(0.21) translate(-600 -640)',
      },
    ],
    width: 640,
  },
  {
    file: 'eslint-config/illustrations/spot-autofix.svg',
    ground: '#F3ECDD',
    height: 640,
    layers: [
      {
        insert: [
          { after: 'trunk', part: 'eslint-config/parts/wire-wrapped.svg', transform: 'translate(-75 23) scale(0.64)' },
        ],
        kind: 'logo',
        source: 'eslint-config',
        transform: 'translate(-75 23) scale(0.64)',
      },
      {
        kind: 'part',
        source: 'eslint-config/parts/cutters.svg',
        transform: 'translate(520 570) rotate(-20) scale(0.22) translate(-640 -640)',
      },
    ],
    width: 640,
  },
  {
    file: 'eslint-config/illustrations/spot-presets.svg',
    ground: '#F3ECDD',
    height: 640,
    layers: [
      { kind: 'logo', source: 'eslint-config', transform: 'translate(-54 330) scale(0.28)' },
      { kind: 'logo', source: 'eslint-config', transform: 'translate(147 330) scale(0.28)' },
      { kind: 'logo', source: 'eslint-config', transform: 'translate(348 330) scale(0.28)' },
    ],
    width: 640,
  },
  {
    file: 'family/illustrations/spot-together.svg',
    ground: '#F3ECDD',
    height: 640,
    layers: [
      { kind: 'logo', source: 'eslint-config', transform: 'translate(-80 181) scale(0.42)' },
      { kind: 'logo', source: 'biome-config', transform: 'translate(214 175) scale(0.39)' },
    ],
    width: 640,
  },
  {
    file: 'eslint-config/illustrations/spot-clean.svg',
    ground: '#F3ECDD',
    height: 640,
    layers: [
      { kind: 'part', source: 'parts/bench.svg', transform: 'translate(-51 88) scale(0.58)' },
      { kind: 'logo', source: 'eslint-config', transform: 'translate(-25.5 -75) scale(0.56)' },
    ],
    width: 640,
  },
  {
    file: 'eslint-config/illustrations/spot-error.svg',
    ground: '#F3ECDD',
    height: 640,
    layers: [
      {
        kind: 'logo',
        source: 'eslint-config',
        transform: 'translate(300 600) rotate(30) scale(0.55) translate(-810 -894)',
      },
      { kind: 'part', source: 'eslint-config/parts/soil-spill.svg', transform: 'scale(0.5)' },
    ],
    width: 640,
  },
]);
>>>>>>> replace
```

```js edit path=scripts/brand.mjs
<<<<<<< find
const BRAND = fileURLToPath(new URL('../docs/brand/', import.meta.url));

=======
const BRAND = fileURLToPath(new URL('../docs/brand/', import.meta.url));

/** The family's own built folder, for the images both packages share (IMG-8a, IMG-13). */
const FAMILY_FOLDER = 'family/illustrations';

>>>>>>> replace
<<<<<<< find
/**
 * Reads every file in the built folders of every listed package.
 *
=======
/**
 * Reads every file in the built folders of every listed package, and in the family's.
 *
>>>>>>> replace
<<<<<<< find
const readBuilt = async () => {
  const folders = PACKAGES.flatMap((brandPackage) => {
    return builtFoldersOf(brandPackage);
  });

=======
const readBuilt = async () => {
  const folders = [
    ...PACKAGES.flatMap((brandPackage) => {
      return builtFoldersOf(brandPackage);
    }),
    FAMILY_FOLDER,
  ];

>>>>>>> replace
```

- [ ] **Step 4: Record the spots and their layout in the brand README**

```md edit path=docs/brand/README.md
<<<<<<< find
| `<package>/icons/favicon.svg` | The favicon: the dark logo on Charcoal | `npm run brand` |
| `parts/bench.svg`; `eslint-config/parts/shears.svg`, `wire.svg`, `cutters.svg`; `biome-config/parts/tweezers.svg`, `mister.svg` | The approved parts the illustrations are composed from: `parts/` for both packages, a package's own `parts/` for one | drawn by hand as SVG by an AI coding assistant, with the owner's direction and approval |
| `eslint-config/illustrations/hero.svg`, `social-preview.svg` | The hero and the social preview, composed from the light logo and the parts | `npm run brand`, from `scripts/brand/recipes.mjs` |
| `eslint-config/social-preview.png` | The social preview as GitHub needs it, 1280 × 640 | rendered with Edge from the SVG |
| `NOTICE.md` | The art's notice | |
=======
| `<package>/icons/favicon.svg` | The favicon: the dark logo on Charcoal | `npm run brand` |
| `parts/bench.svg`; `eslint-config/parts/shears.svg`, `wire.svg`, `cutters.svg`, `stray-branch.svg`, `wire-wrapped.svg`, `soil-spill.svg`; `biome-config/parts/tweezers.svg`, `mister.svg` | The approved parts the illustrations are composed from: `parts/` for both packages, a package's own `parts/` for one | drawn by hand as SVG by an AI coding assistant, with the owner's direction and approval |
| `eslint-config/illustrations/hero.svg`, `social-preview.svg` | The hero and the social preview, composed from the light logo and the parts | `npm run brand`, from `scripts/brand/recipes.mjs` |
| `eslint-config/social-preview.png` | The social preview as GitHub needs it, 1280 × 640 | rendered with Edge from the SVG |
| `eslint-config/illustrations/spot-rule.svg`, `spot-autofix.svg`, `spot-presets.svg`, `spot-clean.svg`, `spot-error.svg` | eslint-config's spots: a rule catches a stray branch, autofix wires the trunk, three presets, all clean, and a tipped pot | `npm run brand`, from `scripts/brand/recipes.mjs` |
| `family/illustrations/spot-together.svg` | The shared spot, the bonsai beside the terrarium, which biome-config copies | `npm run brand`, from `scripts/brand/recipes.mjs` |
| `NOTICE.md` | The art's notice | |
>>>>>>> replace
<<<<<<< find
| Social preview | 1280 × 640 | The subject on the left, from x 68, about 430 px tall (68% of the frame), centered on the frame's height. The package's name at x 560, its baseline at y 340, 56 px, in Charcoal |

=======
| Social preview | 1280 × 640 | The subject on the left, from x 68, about 430 px tall (68% of the frame), centered on the frame's height. The package's name at x 560, its baseline at y 340, 56 px, in Charcoal |
| Spot | 640 × 640 | One subject, centered at x 320, about 450 px tall (70% of the frame), its base at y 600; standing on the bench instead, about 390 px tall with the bench's legs at the bottom edge. A tool sits beside it at about a fifth of its height, its grips clear of the frame's edges, and a piece of the scene drawn on the logo (a stray branch, the wrapped wire) uses the logo's own transform. Several subjects stand side by side, scaled to fit, on one baseline between y 560 and 585 |

>>>>>>> replace
```

- [ ] **Step 5: Build the spots**

Run: `npm run brand`
Expected: `brand: wrote 20 files under docs/brand`, with no other line.

- [ ] **Step 6: Run the tests and the check**

Run: `npx vitest run __tests__/brand-build.test.ts __tests__/brand-compose.test.ts __tests__/brand-command.test.ts`
Expected: PASS, 45 tests.

Run: `npm run check:brand`
Expected: `check:brand: all 20 built files match their masters and recipes`

- [ ] **Step 7: Format, check and commit**

Run: `yak stack format`, then `yak stack check`
Expected: no problems in the files above.

```bash
git add docs/brand/eslint-config/parts scripts/brand/recipes.mjs scripts/brand.mjs __tests__/brand-build.test.ts __tests__/brand-command.test.ts docs/brand/README.md docs/brand/eslint-config/illustrations docs/brand/family
git commit -m "feat(brand): build eslint-config's spots and the shared spot"
```
Expected: the commit hooks pass and the commit is made.
