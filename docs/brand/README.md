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

## What is here

| Path | What it is | Made by |
|---|---|---|
| `<package>/drawings/logo-light.svg`, `logo-dark.svg` | The approved drawings: the light logo as drawn in Stitch (the terrarium's composed from two drafts), the dark one recolored by hand | Stitch, then by hand |
| `eslint-config/source/bonsai-mark.svg`, `biome-config/source/terrarium-mark.svg` | The masters: each light drawing as paths with roles | by hand, from the drawing |
| `<package>/logo/<mark>-mark-light.svg`, `-dark.svg` | The logo for light and dark grounds | `npm run brand` |
| `<package>/logo/<mark>-mark-mono-black.svg`, `-mono-white.svg`, `-mono-currentcolor.svg` | The one-color mark (`currentColor` works only when the SVG is inlined in a page) | `npm run brand` |
| `<package>/icons/favicon.svg` | The favicon: the dark logo on Charcoal | `npm run brand` |
| `parts/bench.svg`; `eslint-config/parts/shears.svg`, `wire.svg`, `cutters.svg`; `biome-config/parts/tweezers.svg`, `mister.svg` | The approved parts the illustrations are composed from: `parts/` for both packages, a package's own `parts/` for one | drawn by hand as SVG by an AI coding assistant, with the owner's direction and approval |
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
