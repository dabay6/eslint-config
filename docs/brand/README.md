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
| Copper | `#C27A43` | the wire; parts only |
| Wood | `#8B5A36` | the bench; parts only |

The color of each part of each logo, in both colorways, lives only in `scripts/brand/packages.mjs`, beside
`PALETTE`, the list of these hex values. `npm run brand` and `check:brand` fail when a logo color, or a color in
any file under a `parts/` folder, is not in that list, and a test fails when this table and the list differ. A
palette change edits this table, `PALETTE`, the logo colors and `.stitch/prompts/brand.md` in one commit,
recolors each part that used a changed color (a recolored part is approved again), and rebuilds.

## The rules

- **The logos are never redrawn.** Every image uses a logo as its master draws it, placed and scaled.
- **No hand, no person.** Tools act on their own, metal in Charcoal and grips in the accent mustard.
- **Flat shapes only:** no gradients, shadows or grain on a logo; no outlines on the bonsai.
- **The terrarium's highlights stay inside the glass**, clear of the rim, and nothing in the jar crosses it.
- **Every image is self-contained SVG:** no `class`, `style`, scripts or external links.
- **Every illustration sits on Warm cream,** the social previews included, with no drop shadows: the parts have
  one set of colors, and their Charcoal metal would vanish on a dark ground.

## What is here

| Path | What it is | Made by |
|---|---|---|
| `<package>/drawings/logo-light.svg`, `logo-dark.svg` | The approved drawings: the light logo as drawn in Stitch (the terrarium's composed from two drafts), the dark one recolored by hand | Stitch, then by hand |
| `eslint-config/source/bonsai-mark.svg`, `biome-config/source/terrarium-mark.svg` | The masters: each light drawing as paths with roles | by hand, from the drawing |
| `<package>/logo/<mark>-mark-light.svg`, `-dark.svg` | The logo for light and dark grounds | `npm run brand` |
| `<package>/logo/<mark>-mark-mono-black.svg`, `-mono-white.svg`, `-mono-currentcolor.svg` | The one-color mark (`currentColor` works only when the SVG is inlined in a page) | `npm run brand` |
| `<package>/icons/favicon.svg` | The favicon: the dark logo on Charcoal | `npm run brand` |
| `parts/bench.svg`; `eslint-config/parts/shears.svg`, `wire.svg`, `cutters.svg`, `stray-branch.svg`, `wire-wrapped.svg`, `soil-spill.svg`; `biome-config/parts/tweezers.svg`, `mister.svg`, `weed.svg`, `pebbles-tilted.svg`, `fog.svg` | The approved parts the illustrations are composed from: `parts/` for both packages, a package's own `parts/` for one | drawn by hand as SVG by an AI coding assistant, with the owner's direction and approval |
| `eslint-config/illustrations/hero.svg`, `social-preview.svg` | The hero and the social preview, composed from the light logo and the parts | `npm run brand`, from `scripts/brand/recipes.mjs` |
| `eslint-config/social-preview.png` | The social preview as GitHub needs it, 1280 × 640 | rendered with Edge from the SVG |
| `eslint-config/illustrations/spot-rule.svg`, `spot-autofix.svg`, `spot-presets.svg`, `spot-clean.svg`, `spot-error.svg` | eslint-config's spots: a rule catches a stray branch, autofix wires the trunk, three presets, all clean, and a tipped pot | `npm run brand`, from `scripts/brand/recipes.mjs` |
| `family/illustrations/spot-together.svg` | The shared spot, the bonsai beside the terrarium, which biome-config copies | `npm run brand`, from `scripts/brand/recipes.mjs` |
| `biome-config/illustrations/hero.svg`, `social-preview.svg`, `spot-rule.svg`, `spot-format.svg`, `spot-presets.svg`, `spot-clean.svg`, `spot-error.svg` | biome-config's hero, social preview and spots: the mister misting the open jar, the tweezers lifting a weed and setting a pebble, three jars, all clean, and fogged glass with the lid lifted to air it | `npm run brand`, from `scripts/brand/recipes.mjs` |
| `biome-config/social-preview.png` | biome-config's social preview as GitHub needs it, 1280 × 640 | rendered with Edge from the SVG |
| `NOTICE.md` | The art's notice | |

The roles: the bonsai's `foot`, `pot`, `rim`, `soil`, `trunk`, `branch`, `moss` and `pine`; the terrarium's
`lid`, `glass`, `moss`, `leaf`, `pebble-warm`, `pebble-cream`, `rim` and `highlight`. The terrarium's
one-color mark leaves its glass and pebbles open.

## What you need

Rebuilding the logos and the illustrations needs only Node, on any system. Rendering an image to check it, and
rendering the social preview's PNG, needs Microsoft Edge (below). The Stitch scripts, which drafted the logos
and run on Windows only, need:

- PowerShell 7 (`pwsh`);
- the Stitch CLI, Google's command-line client for Stitch: `npm install -g @google/stitch@0.12.1`, then run
  `stitch` once to sign in. It keeps an OAuth token in `~/.stitch/credentials.json`, which the scripts read to
  download each screen, and send only to `https://stitch.googleapis.com`;
- Microsoft Edge.

## The Stitch projects

Two Stitch projects, shared by both packages and named in the root `.stitch.json`: **dabay6 lint configs
Drafts** (`drafts`), where everything is drafted, and **dabay6 lint configs** (`project`), which holds only
the two approved light logos. No new art goes through Stitch: the parts are drawn by hand, and the scripts below
stay as the record of how the logos were drafted. Every screen title starts with
`ESL` (eslint-config), `BIO` (biome-config) or `FAM` (both), because the scripts name each screen's output
folder after its title and match promoted screens by title.

`.stitch.json`'s `bases` records the approved logo screens: each package's `light`, and the `dark` uploads of
2026-11-10, kept as history. A generated screen's id is 32 hex characters; an uploaded screen's is digits.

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
| Hero | 1280 × 640 | The bench, centered at x 560, its top at y 388. The subject stands on it, centered at about x 550, about 350 px tall (55% of the frame). The tool works at the subject's right edge, rotated, its grips outside the subject. A tool that works from above, as the mister mists an open jar, takes the space over the subject, so the bench and subject are drawn smaller (the bench's legs at the bottom edge, the subject about 315 px tall) to fit it; an open jar's lid rests beside it at the jar's own size |
| Social preview | 1280 × 640 | The subject on the left, from x 68, about 430 px tall (68% of the frame), centered on the frame's height. The package's name at x 560, its baseline at y 340, 56 px, in Charcoal |
| Spot | 640 × 640 | One subject, centered at x 320, about 450 px tall (70% of the frame), its base at y 600; standing on the bench instead, about 390 px tall with the bench's legs at the bottom edge. A tool sits beside it at about a fifth of its height, its grips clear of the frame's edges, and a piece of the scene drawn on the logo (a stray branch, the wrapped wire) uses the logo's own transform. Several subjects stand side by side, scaled to fit, on one baseline between y 560 and 585 |

An image is approved from an Edge render at its size (below); then `npm run brand` writes it.

## Rebuilding

```bash
npm run brand         # writes each package's logo/, icons/ and illustrations/
npm run check:brand   # a CI step: fails when a built file differs from what the build makes
```

Change the colors in `scripts/brand/packages.mjs` and the images in `scripts/brand/recipes.mjs`, never by
editing a built file: `check:brand` fails on a hand edit, and on a file in `logo/`, `icons/` or `illustrations/`
that the build doesn't make.

## Rendering to check

To see an SVG at an exact size, put it on a small HTML page that shows it at that size, and screenshot the page
with Edge, in PowerShell 7:

```powershell
& "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe" --headless=new --hide-scrollbars --window-size=1024,1024 --screenshot="$PWD\render.png" "file:///$PWD/page.html"
```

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

GitHub has no API for it, so it is uploaded by hand, and only once the repository is public: GitHub hides the
**Social preview** section on a private repository that never had an image. Then:

1. Open the repository on GitHub, then **Settings**, then **General**.
2. Under **Social preview**, choose **Edit**, then **Upload an image**.
3. Pick the package's `social-preview.png`, such as `eslint-config/social-preview.png`, and save.

4. Check it: paste the repository's URL into a chat app or a link-preview tool.
