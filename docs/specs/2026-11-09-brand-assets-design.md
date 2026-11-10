# Brand assets: the bonsai, half of a brand family with biome-config

**Status:** draft.

**Work item:** `2026-11-05-brand-assets`. No GitHub issue.

## Intent

`@dabay6/eslint-config` has no logo, no favicon and no images of any kind. Its README opens with a
plain heading. The next work planned for the package is to make the repository public and publish to
the public npm registry instead of GitHub Packages (its own work item). At that point the README
header, the npm page and the GitHub link preview are what people see first, and today all of them
are blank.

This work gives the package a brand. The brand is one half of a **family** with its sibling package
`@dabay6/biome-config`: the two share an art style, a palette and a frame, and each has its own
subject. eslint-config is a **bonsai**, a tree pruned and shaped by firm rules. biome-config is a
**terrarium**, a whole sealed environment, as Biome is a formatter and a linter in one. The family
is separate from any other dabay6 brand.

The images are made in Google Stitch, an AI design tool. The working method copies an earlier
dabay6 brand setup that has already been proven: a drafts project and a main project in Stitch,
PowerShell scripts that generate and promote screens, a logo traced once into an SVG master, and
a Node build that makes every logo colorway and the favicon from that master. (Where that setup
lives is on this item's record. This spec doesn't name it.)

The work is needed now, not when the repository goes public, for two reasons. The family's style has
to be settled once for both packages, and biome-config is being branded at the same time. And
going public should be a small step, not one that also waits on artwork.

## Goals, non-goals and anti-goals

**Goals:**

- A bonsai logo for light grounds, dark grounds and one color, built from one SVG master.
- An SVG favicon, a GitHub social preview, a hero illustration and six spot illustrations, all in
  the family style.
- The terrarium logo for biome-config, to the same point as the bonsai logo: drafts, SVG master and
  built colorways. The family palette can't be settled on one logo alone (PAL-1).
- A family palette and style that biome-config's terrarium uses too, recorded in
  `docs/brand/README.md`.
- One home for the Stitch side of both packages: the scripts, the Stitch configuration, the prompts
  and the promotion log all live in this repository.
- A check in CI that fails when a built logo or favicon file no longer matches its master.

**Non-goals:**

- Desktop, iOS, Android or system-tray icons. A lint config never runs as an app. They are made
  when something needs them.
- PNG renders of the logo or favicon. None is needed yet.
- A documentation site. The hero and spots are raw material for one, and none is planned.
- Choosing a license for the code. That belongs to the going-public work.
- Uploading the social preview. GitHub hides that setting on a private repository that never had
  an image, so it is uploaded by hand once the repository is public.
- Making biome-config's terrarium hero, social preview or spot illustrations. Those are
  biome-config's own work item, though they are made with this repository's scripts (see
  [Scope across the two packages](#scope-across-the-two-packages)).
- Any change to the package's code, rules or published `dist`.

**Anti-goals,** failures even if it technically works:

- The bonsai drifts from image to image: a different tree, pot or glove in each picture.
- The two packages look unrelated, or one looks like a copy of the other with the subject swapped
  and nothing else.
- The brand looks like part of another dabay6 brand rather than its own family.
- A spot scene needs a caption to be understood.
- Contributors who change only lint rules start seeing failures caused by the brand files.
- The art becomes covered by whatever license the code gets.

## Requirements

### Scope across the two packages

The owner decided that the Stitch side has one home, in this repository, and that biome-config
receives only finished files. The rest of this section follows from that, and is the session's call
except where marked.

- **FAM-1** Both packages share one pair of Stitch projects: a drafts project, where every image is
  generated, and a main project, which holds only approved screens. (Owner's decision.)
- **FAM-2** Every Stitch screen title starts with a package prefix: `ESL` for eslint-config, `BIO`
  for biome-config, and `FAM` for an image used by both (for example `ESL S1 Spot a rule catches a
  problem`). Without the prefix, the two packages' screens collide, because the scripts find screens
  by title.
- **FAM-3** This repository holds the terrarium logo's source too: its Stitch originals, its SVG
  master and its built colorways. These are needed because the family palette is settled across both
  logos together (PAL-1) and the build lives here (BUILD-1). biome-config's own repository receives
  copies of its built logo files and finished images. Copying them there is biome-config's work
  item. (Session's call.)
- **FAM-3a** Each package's files sit in their own subtree, `docs/brand/eslint-config/` and
  `docs/brand/biome-config/`, with the family's shared files (the README, the notice, the shared
  "works with Biome" image) at `docs/brand/`. A later move of the terrarium's files to its own
  repository is then one folder and one entry in the build's package table. (Session's call.)
- **FAM-4** The "works with Biome" scene is one image, made once, and copied into both packages.
  (Session's call.)
- **FAM-4a** That scene is made last, once both packages' full-scene bases exist (STI-2). It is a
  Stitch variant of eslint-config's scene base. Before it is promoted, the owner compares its
  terrarium with biome-config's scene base, and it is remade if the two differ. If biome-config's
  scene base doesn't exist yet when the rest of the set is done, this work finishes without the
  scene, and the scene is made under biome-config's work item. (Session's call.)

### The palette and style

- **PAL-1** The family palette is settled in Stitch while the two logos are drafted, and the owner
  approves it. The spec doesn't fix hex values in advance: in the earlier setup, the palette changed
  as the drafts were made. (Session's call.)
- **PAL-2** The glove color of the helper (HLP-1) is the family's accent color, and is one of the
  palette's colors.
- **PAL-3** `docs/brand/README.md` is the record of the approved palette: its hex values, the rules
  each image follows, and the hex value for each role in each master's paths. Two other places carry
  the colors for their own jobs, and both must match the README: the build's color tables (BUILD-1),
  which `check:brand` holds the built files to, and the Stitch brand prompt, which only guides new
  drafts and is checked by eye when a draft is approved. A palette change edits all three in one
  commit. (Session's call.)

### The helper

- **HLP-1** A gardener's gloved hand is the one recurring figure. It has the same glove, cuff and
  sleeve in every image it appears in. (Owner's decision.)
- **HLP-2** The hand appears only in the larger images: the hero, the social preview and the spots.
  It never appears in the logo or the favicon. (Owner's decision.)
- **HLP-3** On the bonsai, the hand uses shears and long tweezers. (On the terrarium, it uses a
  mister, the lid and the same long tweezers. That is biome-config's to follow.) (Owner's decision.)

### The image set

- **IMG-1** The logo is a bonsai mark: a light colorway, a dark colorway, and a one-color mark in
  black, white and `currentColor` (an SVG that takes its color from the surrounding CSS).
- **IMG-1a** The terrarium logo is made in this work too, with the same colorways as IMG-1, its own
  traced master (BUILD-6) and its built files under `docs/brand/biome-config/`. Its favicon,
  social preview and illustrations are biome-config's work item. (Session's call, following from
  PAL-1 and FAM-3.)
- **IMG-2** The favicon is an SVG built from the master, readable at 16 × 16.
- **IMG-3** The social preview is a 1280 × 640 PNG, cut by hand from a Stitch image. No script
  cuts it, because a script would need an image library, and it is cut once.
- **IMG-4** The hero is one illustration of the bonsai with the hand at work.
- **IMG-5** There are six spot illustrations, one moment each in using the package (owner's
  decision on the set):
  1. **A rule catches a problem:** the hand snips a stray branch.
  2. **Autofix:** a branch wired back into shape.
  3. **Presets:** three potted bonsai, standing for Node, React and Vue.
  4. **Works with Biome:** the bonsai beside the terrarium (the shared image, FAM-4).
  5. **All clean:** the finished tree.
  6. **Something went wrong:** a toppled pot.
- **IMG-6** Every image except the logo bases is made in Stitch as a variant of an approved base
  draft (the light logo, the dark logo, or a full scene of the bonsai with the hand), so that the
  bonsai and the glove stay the same from image to image. The base drafts are never deleted, and
  their screen ids are recorded in `.stitch.json`.
- **IMG-7** The Stitch originals of the logos, the hero, the spots and the social preview are
  committed under `docs/brand/`.

### The Stitch scripts

- **STI-1** The three PowerShell scripts of the earlier setup are carried into `.stitch/` in this
  repository. Their prompts go in `.stitch/prompts/`, rewritten for the family style. What each
  script does, which this work keeps:
  - `generate.ps1` makes one screen in the drafts project. It takes a kind (such as `card`), a
    title, a list of prompt parts (Markdown files under `.stitch/prompts/`, joined after a shared
    base and brand prompt), and optionally a screen to make a variant of, with Stitch's aspect and
    range options. It writes `.stitch/out/<slug of the title>/`: `prompt.txt`, `response.json`,
    `screen.html` and `screen.png`.
  - `images.ps1` remakes named image types. Each image type is one entry in a table in the script:
    a label, a full screen title and the key of its base in `.stitch.json`. Its prompt is
    `.stitch/prompts/screens/<label>.md`. It calls `generate.ps1` as a variant of the base, and also
    saves the full-size image as `image.jpg`.
  - `promote.ps1` takes a screen title, uploads that screen's `screen.html` to the main project
    under the same title, confirms it landed, and appends a line to `.stitch/out/promoted.txt`.
- **STI-1a** The scripts serve both packages. Every entry in `images.ps1`'s table carries its
  package prefix (FAM-2) in its title and label, and each package has its own prompt parts for its
  subject (bonsai or terrarium) beside the shared family prompts. (Session's call.)
- **STI-2** The root `.stitch.json` names the drafts project (`drafts`), the main project
  (`project`), and the base draft ids under `bases`, keyed by package and then by base, for example
  `bases.eslint-config.light`. Both packages have bases: each has a light logo, a dark logo and a
  full scene with the hand. biome-config's scene base is made under its own work item, and is added
  here when it is.
- **STI-3** `.stitch/out/` (each run's downloaded prompt, response and images) is ignored by git.
  The promotion log lives there too, as in the earlier setup, so the record of what was promoted is
  the main Stitch project itself. The README says so.
- **STI-4** The scripts run on Windows only. `docs/brand/README.md` lists what they need: PowerShell
  7, Microsoft Edge, the Stitch CLI at a pinned version, and a signed-in Stitch account. Nothing in
  CI runs them.

### The logo build and check

- **BUILD-1** One Node script under `scripts/` builds every logo colorway and the favicon, for both
  packages, from each package's SVG master. Run with `--check`, it writes nothing, and fails when a
  committed built file differs from what its master builds. It follows the shape of
  `scripts/typegen.mjs`, and ports the earlier setup's build, parameterized by package. The way
  it works, which this work keeps: the master is one SVG whose paths each carry a `data-role`
  (BUILD-6). For each colorway, the build has a table from role to fill color, and writes a copy of
  the master with each path's fill set from that table. The one-color marks fill the silhouette's
  roles with the one color, and drop every other role except the cut-outs the table names. The
  favicon places the mark on a square ground. Each package's tables (its colors per role, and its
  cut-outs) are in the script, in one entry per package.
- **BUILD-2** `package.json` gains `brand` (build) and `check:brand` (check) scripts, following the
  existing `typegen` / `check:typegen` naming.
- **BUILD-3** `check:brand` runs as its own step in the existing CI workflow, so the aggregate `ci`
  check requires it. It does not run inside `npm run lint`, so a change to lint rules never fails on
  a brand file that `lint:fix` can't repair. (Session's call.)
- **BUILD-4** The build and the check use only Node's standard library, with no new dependency, and
  the check passes in CI on `ubuntu-latest`. (`.gitattributes` already checks text files out with LF
  line endings on every platform, so the built SVGs compare equal on a Windows checkout too.)
- **BUILD-5** When the check fails, it names each file that differs and prints the command that
  fixes it (`npm run brand`), and says that built files are never edited by hand.
- **BUILD-6** The master is traced once with vtracer, at a pinned version, from the approved light
  logo draft. The build never traces. The trace's input image and script are committed beside the
  master, and each path in the master carries a `data-role` attribute that names what it draws, so
  the build can color each role.

### Where it lives, and the notice

- **DOC-1** Everything except the scripts and `.stitch.json` lives under `docs/brand/`.
  `docs/brand/README.md` covers the rules, the palette, a table of every file and how it was made,
  the Stitch screens and their ids, how to make a new image, how to rebuild the logos, how the
  social preview was cut, and the steps to upload it by hand once the repository is public.
- **DOC-2** `docs/brand/NOTICE.md` says that the logos, the illustrations and the other images in
  `docs/brand/` are all rights reserved, and are excluded from whatever license the code has or
  later gets. It allows using them to refer to the package, and forbids using them as another
  product's branding. It says the images were made with an AI design tool, and claims no more than
  the law allows. It says that the build script is code, and is covered by the code's license. It
  doesn't name a license, so it stays true whether the code stays `UNLICENSED` or gets one.
  (Owner's decision.)
- **DOC-3** The README opens with the logo, using a `<picture>` element so it shows the light
  colorway on light themes and the dark colorway on dark themes, with relative paths. The going-
  public work switches these to absolute URLs, because `files: ["dist"]` leaves `docs/` out of the
  published package, and the npm page can't resolve a relative path. (Session's call.)
- **DOC-4** Every new word the brand brings in (such as `vtracer`, `bonsai` or `terrarium`) is added
  to `.cspell/dabay6.txt` when commit messages need it. No machine name, and no repository outside
  this organization, is added to the dictionary or written into any committed file.

## Alternatives considered

- **A border collie, herding stray code into line.** A character carries a mascot and spot scenes
  well. Rejected because biome-config has no matching animal, and the owner wanted the two packages'
  brands to be similar.
- **A seed packet (offered for biome-config), or a spirit level or plumb bob.** The seed packet has
  no partner on the eslint-config side. The spirit level makes a clean mark, but gives the
  illustrations nothing to do.
- **Still lifes with no helper.** Simpler, but the spot scenes would have nothing acting in them. The
  gloved hand gives them a doer without putting a character into the logo.
- **Logo and favicon only, the rest later.** All three idea reviewers raised this, because only the
  logo has a home soon. Rejected by the owner: going public comes next, and settling the family's
  style once, while both packages are being branded, is cheaper than settling it twice.
- **The Stitch scripts in each repository, or one Stitch project pair per package.** Two copies of
  the scripts and prompts would drift. And two repositories driving one project pair would collide
  on titles, with neither able to see the other's prompts or bases. Rejected for one home here
  (owner's decision).
- **A separate repository just for the brand.** It would be one more thing to clone and keep up for
  ten images per package. eslint-config, as the pair's lead package, is enough.
- **`brand:check` inside `npm run lint`, as in the earlier setup.** Rejected (BUILD-3). This
  repository checks generated files in their own CI steps (`check:dist`, `check:typegen`), and a lint
  failure that `lint:fix` can't repair would confuse a contributor who changed only rules.
- **A PNG favicon and PNG logos.** A PNG needs a renderer dependency, and nothing needs a PNG yet.
- **A seventh spot scene (type hygiene: repotting a seedling into the right pot).** Dropped by the
  owner, because it needed a caption to read.

## Risks

- **Stitch drifts between images.** Each new image is a variant of an approved base (IMG-6), and the
  bases are never deleted. If a variant drifts anyway, it isn't promoted, and is remade.
- **The family palette is settled late.** It is fixed while the two logos are drafted (PAL-1),
  before any illustration is made, so no illustration needs recoloring afterward. A recolor-only
  Stitch prompt is the fallback, the method the earlier setup used to make its dark logo.
- **Screen titles collide across the two packages.** The package prefix (FAM-2) prevents it, and
  `promote.ps1` already confirms that the screen it promoted landed.
- **The promotion log is lost on another machine.** It sits in the git-ignored `.stitch/out/`. The
  main Stitch project, which holds only promoted screens, is the record that matters. The base ids
  are committed in `.stitch.json`, and the screen ids in `docs/brand/README.md`.
- **biome-config's copies drift from the files here.** The files here are the source, and
  biome-config's copies are snapshots. When a terrarium logo changes, it is rebuilt here and copied
  again. Checking those copies is biome-config's work item.
- **Making a biome-config image means working in this repository.** The owner accepted this cost.
- **Only one maintainer can run the scripts.** They need Windows and a signed-in Stitch account
  (STI-4). CI checks only the logo build, which is pure Node.
- **The trace is fragile.** vtracer crashed on Python 3.14 in the earlier setup. A new trace makes
  different paths, so every `data-role` has to be assigned again. The version is pinned, the trace
  runs once, and the README gives the exact command.
- **The art's legal status.** AI-generated images may not be copyrightable everywhere. The notice
  (DOC-2) states the intent, and claims no more than the law allows.
- **The README logo is broken on the npm page.** Relative paths work on GitHub, where the package is
  published today. The going-public work switches them to absolute URLs (DOC-3).
- **Spell check rejects a commit.** New brand words go into `.cspell/dabay6.txt` (DOC-4).

## Left to the builder

- The names and layout of the files under `docs/brand/` and of the terrarium's files there, the
  build script's name, and the Stitch screen labels after the prefix.
- How the family style is described in the prompts, within HLP-1 to HLP-3 and the scenes in IMG-5.
- Which CI job carries the `check:brand` step.
- What tool cuts the social preview by hand, as long as the README records the crop.
- The favicon's layout: the full mark or a simplified one, as long as it reads at 16 × 16.
- Which draft becomes the base full scene for the illustrations.
