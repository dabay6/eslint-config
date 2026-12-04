# Brand assets: the bonsai and the terrarium, a brand family for the two lint configs

**Status:** draft.

**Work item:** `2026-11-05-brand-assets`. No GitHub issue.

## Intent

`@dabay6/eslint-config` has no logo, no favicon and no images of any kind. Its README opens with a
plain heading. The next work planned for the package is to make the repository public and publish to
the public npm registry instead of GitHub Packages (its own work item). At that point the README
header, the npm page and the GitHub link preview are what people see first, and today all of them
are blank.

This work gives the package a brand, and makes its sibling package `@dabay6/biome-config`'s brand
too, from this repository, so that one place keeps the two consistent (owner's decision). The two
brands are a **family**: the two share an art style, a palette and a frame, and each has its own
subject. eslint-config is a **bonsai**, a tree pruned and shaped by firm rules. biome-config is a
**terrarium**, a whole sealed environment, as Biome is a formatter and a linter in one. The family
is separate from any other dabay6 brand.

The images are made in Google Stitch, an AI design tool. The working method copies an earlier
dabay6 brand setup that has already been proven: a drafts project and a main project in Stitch,
PowerShell scripts that generate and promote screens, a logo traced once into an SVG master, and
a Node build that makes every logo colorway and the favicon from that master. This spec describes
everything this work keeps from that setup (STI-1, BUILD-1, BUILD-6), so the setup itself is a
convenience, not a dependency: its scripts can be copied and adapted instead of written from
scratch. Its location is in the idea brief on this item's record, which
`yak work brainstorm-show --item 2026-11-05-brand-assets` prints. Committed files in this
repository don't name other repositories, so this spec doesn't either.

The work is needed now, not when the repository goes public, for two reasons. The family's style has
to be settled once for both packages, and biome-config is being branded at the same time. And
going public should be a small step, not one that also waits on artwork.

### Terms

- **The owner** is the package's maintainer, who made the decisions this spec records and approves
  each image. **The session's call** marks a choice the spec's author made rather than the owner;
  the owner can overrule it while reviewing the spec.
- **This item's record** is the work item's brainstorm record, kept by the project's work tracker
  (`yak`); the command above prints it.
- **Google Stitch** is Google's AI design tool. It works in **projects**, each holding
  **screens**: one generated design, each with an id (32 hex characters), a title, an HTML file, a
  screenshot, and for image screens a full-size image. A **variant** is a new screen generated from
  an existing one plus a prompt, so it keeps that screen's look. Two options steer a variant:
  **aspects**, which parts may change (for example `IMAGES` or `COLOR_SCHEME`), and **range**, how
  far it may move (`REFINE` keeps close, `EXPLORE` moves further, `REIMAGINE` furthest).
- **The Stitch CLI** is Google's command-line client for Stitch, the npm package `@google/stitch`,
  pinned at version `0.12.1` (installed globally: `npm install -g @google/stitch@0.12.1`). The
  commands, flags and reply fields this spec names are those of that version, as the earlier setup
  uses them; `stitch <command> --help` at that version is where to check them. Running
  `stitch` once signs in, and leaves an OAuth token in `~/.stitch/credentials.json`, which the
  scripts read to download each screen.
- **A draft** is a screen in the drafts project. **A base** is a draft that other images are made
  as variants of. It is kept for good.
- **A kind** is `generate.ps1`'s name for the sort of image a screen is, which sets what the prompt
  says about the canvas. This work uses `mark` (a logo on a square artboard) and `card` (one image
  filling the frame). The earlier setup's `art` kind, the only one that needs Microsoft Edge (Edge
  renders the screen's HTML to a PNG at an exact size), isn't needed here, so neither is Edge.
- **vtracer** is an open-source tool that traces a raster image into SVG paths. It is used from
  Python, at version `0.6.15` on Python 3.13 (it crashed on 3.14), run through `uv`, a Python
  package runner.
- **A role** is the name, in a path's `data-role` attribute, of what that path draws (for example
  `trunk`, `foliage`, `pot`). **A colorway** is the mark with one set of colors for its roles.
  **The silhouette** is the mark's outline filled with one color. **A cut-out** is a role left as a
  hole in the silhouette, so that the one-color mark still shows a key detail (for example the gap
  between the pot and the tree).

## Goals, non-goals and anti-goals

**Goals:**

- A bonsai logo for light grounds, dark grounds and one color, built from one SVG master.
- An SVG favicon, a GitHub social preview, a hero illustration and six spot illustrations, all in
  the family style.
- The same set for biome-config's terrarium: its logo (light, dark and one color, from its own SVG
  master), favicon, social preview, hero and six spot illustrations, one of them the spot shared
  with eslint-config (owner's decision).
- A family palette and style that biome-config's terrarium uses too, recorded in
  `docs/brand/README.md`.
- One home for the Stitch side of both packages: the scripts, the Stitch configuration and the
  prompts are committed in this repository, and they are run only from here.
- A check in CI that fails when a built logo or favicon file no longer matches its master.

**Non-goals:**

- Desktop, iOS, Android or system-tray icons. A lint config never runs as an app. They are made
  when something needs them.
- PNG renders of the logo or favicon. None is needed yet.
- A documentation site. The hero and spots are raw material for one, and none is planned.
- Choosing a license for the code. That belongs to the going-public work.
- Uploading the social preview. GitHub hides that setting on a private repository that never had
  an image, so it is uploaded by hand once the repository is public.
- Copying biome-config's finished files into its own repository, with its own brand README and
  notice. That is biome-config's work item, now a small change.
- Any change to the package's code, rules or published `dist`.

**Anti-goals,** failures even if it technically works:

- The bonsai or the terrarium drifts from image to image: a different tree, pot, jar or glove in
  each picture.
- The two packages look unrelated, or one looks like a copy of the other with the subject swapped
  and nothing else.
- The brand looks like part of another dabay6 brand rather than its own family.
- A spot scene needs a caption to be understood.
- Contributors who change only lint rules start seeing failures caused by the brand files.
- The art becomes covered by whatever license the code gets.

## Requirements

### Scope across the two packages

The owner decided that the Stitch side has one home, in this repository, that this work makes both
packages' images, and that biome-config receives only finished files. The rest of this section follows from that, and is the session's call
except where marked.

- **FAM-1** Both packages share one pair of Stitch projects: a drafts project, where every image is
  generated, and a main project, which holds only approved screens. (Owner's decision.)
- **FAM-1a** Neither project exists yet, and this work creates both. They are created by hand in
  Stitch's web app, signed in to the same account the CLI uses, as **dabay6 lint configs Drafts** and
  **dabay6 lint configs**. Each project's id (the digits in its web address) is then written into
  `.stitch.json` (STI-2). The scripts never create projects. (Session's call; the names can change
  without changing anything else.)
- **FAM-2** Every Stitch screen title starts with a package prefix: `ESL` for eslint-config, `BIO`
  for biome-config, and `FAM` for an image used by both (for example `ESL S1 Spot a rule catches a
  problem`). Without the prefix, the two packages' screens collide: the scripts name each screen's
  output folder after its title, and `promote.ps1` matches screens in the main project by title
  (STI-1).
- **FAM-3** This repository holds all of the terrarium's source and finished files too: its Stitch
  originals, its SVG master, its built logo and favicon, and its illustrations. biome-config's own
  repository receives copies of the finished files. Copying them there is biome-config's work item.
  (Owner's decision.)
- **FAM-3a** Each package's files sit in their own subtree, `docs/brand/eslint-config/` and
  `docs/brand/biome-config/`, with the family's shared files (the brand README `docs/brand/README.md`, the notice, the shared
  "works with Biome" image) at `docs/brand/`. A later move of the terrarium's files to its own
  repository is then one folder and one entry in the build's package table. (Session's call.)
- **FAM-4** The "works with Biome" scene is one image, made once, and copied into both packages.
  (Session's call.)
- **FAM-4a** That scene is made last, once both packages' scene bases exist (IMG-6). It is a Stitch
  variant of eslint-config's scene base, and its prompt describes the terrarium from biome-config's
  scene base. Before it is promoted, the owner compares its terrarium with that base by eye: the same
  jar, lid and planting, in the same colors. If three attempts don't match, it is made instead as a
  variant of biome-config's scene base, and its bonsai is compared the same way. (Session's call.)

### The palette and style

- **PAL-1** The family palette is settled in Stitch while the two light logos are drafted, before
  any other image, and the owner
  approves it. The spec doesn't fix hex values in advance: in the earlier setup, the palette changed
  as the drafts were made. (Session's call.)
- **PAL-2** The glove color of the helper (HLP-1) is the family's accent color, and is one of the
  palette's colors.
- **PAL-3** `docs/brand/README.md` is the record of the approved palette's hex values and the
  brand's rules, a short list of what every
  image must keep or avoid (for example the glove's color and cuff, or a color never used on the
  subject), added to as drafts are approved and rejected. The color of each role in each master is
  written only in the build's tables (BUILD-1), which `check:brand` holds the built files to; the
  README points there instead of copying them. The Stitch brand prompt repeats the palette to guide
  new drafts, and is checked by eye when a draft is approved. A palette change edits the README, the
  build's tables and the prompt in one commit. (Session's call.)

### The helper

- **HLP-1** A gardener's gloved hand is the one recurring figure. It has the same glove, cuff and
  sleeve in every image it appears in. (Owner's decision.)
- **HLP-2** The hand appears only in the larger images: the hero, the social preview and the spots.
  It never appears in the logo or the favicon. (Owner's decision.)
- **HLP-3** On the bonsai, the hand uses shears and long tweezers. (On the terrarium, it uses a
  mister, the lid and the same long tweezers.) (Owner's decision.)

### The image set

- **IMG-1** The logo is a bonsai mark: a light colorway, a dark colorway, and a one-color mark in
  black, white and `currentColor` (an SVG that takes its color from the surrounding CSS, which works
  only when the SVG is inlined in a page; through `<img>` or a README, use the black or white file).
- **IMG-1a** The terrarium logo has the same colorways as IMG-1, from its own traced master
  (BUILD-6), with its built files under `docs/brand/biome-config/`. (Owner's decision.)
- **IMG-2** Each package has one favicon: an SVG built from its master in its dark colorway on a square ground of a palette color that no role of the dark colorway uses. The owner
  judges that it reads at 16 × 16, by looking at it in a browser tab.
- **IMG-3** The social preview is a 1280 × 640 PNG, cut by hand from a Stitch image. No script
  cuts it, because a script would need an image library, and it is cut once.
- **IMG-3a** Each package has its own social preview, hero and spots. Everything IMG-3 to IMG-5a
  says applies to both, with the package's own subject.
- **IMG-4** The hero is one illustration of the package's subject with the hand at work.
- **IMG-5** eslint-config has six spot illustrations, one moment each in using the package
  (owner's decision on the set):
  1. **A rule catches a problem:** the hand snips a stray branch.
  2. **Autofix:** a branch wired back into shape.
  3. **Presets:** three potted bonsai, standing for the base preset (`withBase`), React and Vue.
     Nothing labels them, so the picture is the same whichever presets they stand for.
  4. **Works with Biome:** the bonsai beside the terrarium (the shared image, FAM-4).
  5. **All clean:** the finished tree.
  6. **Something went wrong:** a toppled pot.
- **IMG-5a** biome-config has six spot illustrations on the same pattern, each a moment in using
  Biome with the terrarium (session's draft; the owner can change any scene while reviewing the spec
  or when approving its image):
  1. **A rule catches a problem:** the long tweezers lift a weed out of the moss.
  2. **Formatting:** the hand sets tilted pebbles back into a neat path.
  3. **Presets:** three small jars, standing for biome-config's Node, React and Vue presets.
     Nothing labels them.
  4. **Works with ESLint:** the terrarium beside the bonsai (the shared image, FAM-4).
  5. **All clean:** the sealed jar, its glass clear.
  6. **Something went wrong:** the glass fogged over, the mister held ready.
- **IMG-6** Each package has three bases, made in this order, so that the subject and the glove stay
  the same from image to image (session's call):
  1. **The light logo** (`light`), generated from prompts alone with the `mark` kind.
  2. **The dark logo** (`dark`), a recolor-only variant of the light logo (aspects `COLOR_SCHEME`,
     range `REFINE`), so it is the same drawing for dark grounds.
  3. **The scene** (`scene`), a variant of the light logo with the `card` kind: the subject at full
     size, with the gloved hand at work.

  The two packages' scenes are made together, with the same glove, framing and light, so they read
  as a pair. Every other image is a variant of one of these bases. The hero, the spots and the
  social preview are all variants of their package's scene. The bases are never deleted, and their screen ids are recorded in `.stitch.json`.
- **IMG-6a** The dark logo draft is a color reference, not a second master. The built dark colorway
  is the light master (BUILD-6) with a dark color for each role. Those colors are picked by hand
  from the dark draft's image, one per role, while the roles are assigned. The owner approves them
  by looking at the built dark logo beside the draft. They are then written into the build's table
  (PAL-3). (Session's call.)
- **IMG-7** For each of the three bases, the hero, the spots and the social preview, the full-size
  image Stitch returns (`image.jpg`, which `generate.ps1` saves for every screen, STI-1) is committed
  under the package's subtree in `docs/brand/` as its Stitch original. The shared "works with Biome"
  image sits at `docs/brand/` instead (FAM-3a). (Session's call.)

### The Stitch scripts

- **STI-1** The three PowerShell scripts of the earlier setup are carried into `.stitch/` in this
  repository, with any mention of other repositories taken out. Their prompts go in
  `.stitch/prompts/`, rewritten for the family style: `base.md` (how Stitch should behave, shared by
  every screen), `brand.md` (the family style and palette), `kinds/<kind>.md` (the canvas), and
  `screens/<label>.md` (one image). What each script does, which this work keeps:
  - `generate.ps1` makes one screen in the drafts project. It takes a kind, a title, a list of
    prompt parts (paths under `.stitch/prompts/` without `.md`, joined in order), and optionally a
    screen id to make a variant of, with its aspects and range. It calls
    `stitch generate screen --project <drafts> --prompt <prompt> --device DESKTOP --json`, or for a
    variant `stitch generate variants --project <drafts> --screen <id> --prompt <prompt> --count 1
    --creative-range <range> --aspects=<aspects> --json`. From the JSON reply it takes the new
    screen's id and the download links of its screenshot, its HTML and its full-size image. It
    downloads those with the OAuth token from `~/.stitch/credentials.json` as a bearer token. Before
    sending the token, it checks that each link is `https` on the host `stitch.googleapis.com`, and
    stops with an error naming the link if one isn't, so the token never goes anywhere else. That
    every link is on that host is an assumption carried from the earlier setup, where it held for
    every image made. If Stitch changes it, the error shows the new host, and allowing it is a
    reviewed change to the script. It writes everything to `.stitch/out/<slug>/`, where
    the slug is the title in lower case with each run of other characters turned into one hyphen
    (`ESL S1 Spot` becomes `esl-s1-spot`): `prompt.txt`, `response.json`, `screen.html`,
    `screen.png` and `image.jpg`. It prints the new screen's id.
  - `images.ps1` remakes named image types. Each image type is one entry in a table in the script:
    a label, a full screen title and its base (STI-2). Its prompt is
    `.stitch/prompts/screens/<label>.md`. For each label asked for, it calls `generate.ps1` as a
    variant of that base.
  - `promote.ps1` takes a screen title and finds that screen's output folder by the title's slug.
    It skips the title if `stitch find screens --project <main> --json` already lists a screen with
    that title, because uploading twice leaves two copies. Otherwise, it uploads the folder's
    `screen.html` with `stitch upload screen <file> --project <main> --title <title> --json`,
    lists the main project again to confirm the screen landed (an upload can report success without
    it), and appends the title to `.stitch/out/promoted.txt`. So a screen can only be promoted
    from the machine that generated it.
- **STI-1b** Running a title again overwrites its output folder, so the folder always holds the
  title's latest run, and the owner approves only that latest run before it is promoted. A promoted
  screen is final. `generate.ps1` refuses a title the main project already holds, naming it and
  saying to use a version suffix, so a promoted image and its committed original can't diverge. To replace it, the new screen gets a new title with a version suffix (`ESL S1v2
  ...`), and the old one is deleted by hand in Stitch's web app. (Session's call, keeping the earlier
  setup's behavior.)
- **STI-1c** Every script stops at the first failure with a message naming the step that failed
  (the Stitch call, which download, or the upload) and Stitch's own error text when there is one. A
  screen Stitch made before a later step failed stays in the drafts project, and `response.json` in
  its folder (written before any download) holds its id. Running the script again makes a new
  screen, which costs one more generation; the stranded one is deleted by hand. An expired token shows as Stitch's
  authentication error, and running `stitch` again signs in.
- **STI-1a** The scripts serve both packages. Every entry in `images.ps1`'s table carries its
  package prefix (FAM-2) in its title and label, and each package has its own prompt parts for its
  subject (bonsai or terrarium) beside the shared family prompts. (Session's call.)
- **STI-2** The root `.stitch.json` names the drafts project (`drafts`) and the main project
  (`project`), each by its Stitch project id (a string of digits), and the base draft ids under
  `bases`. Whoever makes a base writes its id there by hand, from what `generate.ps1` prints. The
  bases are keyed by package and then by base, for example
  `bases.eslint-config.light`. Each package's bases are `light`, `dark` and `scene` (IMG-6), and an
  `images.ps1` entry names its base as `<package>.<base>`, such as `eslint-config.scene`.
  Both packages' three bases are made in this work.
- **STI-3** `.stitch/out/` (each run's downloaded prompt, response and images) is ignored by git.
  The promotion log lives there too, as in the earlier setup, so the record of what was promoted is
  the main Stitch project itself. `docs/brand/README.md` says so, and lists each image's draft
  screen id (the id a variant is made from).
- **STI-4** The scripts run on Windows only. `docs/brand/README.md` lists what they need:
  PowerShell 7 (`pwsh`), the Stitch CLI at `0.12.1`, and a signed-in Stitch account; and, for the
  one-off trace (BUILD-6), `uv`, which fetches Python 3.13 and vtracer itself. Nothing in CI runs
  them.

### The logo build and check

- **BUILD-1** One Node script under `scripts/` builds every logo colorway and the favicon, for both
  packages, from each package's SVG master. Run with `--check`, it writes nothing, and fails when a
  committed built file differs from what its master builds. It follows the shape of
  `scripts/typegen.mjs`, and ports the earlier setup's build, parameterized by package. The way
  it works, which this work keeps: the master is one SVG whose paths each carry a `data-role`
  (BUILD-6). For each colorway, the build has a table from role to fill color, and writes a copy of
  the master with each path's fill set from that table. The one-color marks fill the silhouette's
  roles with the one color, with the cut-outs the table names as holes (BUILD-7). The favicon places
  the mark on a square ground. Each package's tables (its colors per role, and its
  cut-outs) are in the script, in one entry per package.
- **BUILD-2** `package.json` gains `brand` (build) and `check:brand` (check) scripts, following the
  existing `typegen` / `check:typegen` naming.
- **BUILD-3** `check:brand` runs as its own step in the existing CI workflow, in a job listed in
  the aggregate `ci` job's `needs`, so branch protection requires it. It does not run inside `npm run lint`, so a change to lint rules never fails on
  a brand file that `lint:fix` can't repair. (Session's call.)
- **BUILD-4** The build and the check use only Node's standard library, with no new dependency, and
  the check passes in CI on `ubuntu-latest`. (`.gitattributes` already checks text files out with LF
  line endings on every platform, so the built SVGs compare equal on a Windows checkout too.)
- **BUILD-5** The build writes only into folders that hold nothing else: in each package's subtree,
  a `logo/` folder and an `icons/` folder for the favicon, apart from the
  Stitch originals, the master and the trace inputs. The check fails when a built file differs from
  what its master builds, when a built file is missing, and when a built folder holds a file the
  build doesn't make. It names each such
  file, prints the command that fixes it (`npm run brand`), and says that built files are never
  edited by hand.
- **BUILD-6** Each package's master is made once, by hand, in two steps. First, its approved light
  logo draft's image is traced with vtracer (0.6.15, through `uv` on Python 3.13) by a short Python
  script, committed beside the master with its input image and the exact command in its header.
  Second, the paths that make up the mark are kept, and each is given a `data-role` naming what it
  draws; the roles are chosen while doing this, and their colors go in the build's tables (PAL-3).
  The build never traces.
- **BUILD-7** The one-color marks are drawn as a mask: one rectangle filled with the one color (or
  `currentColor`), masked white by every path except the cut-out roles, which are painted black on
  top, so each cut-out is a real hole. The silhouette is every role not listed as a cut-out in the
  package's entry in the build. The mask's id is unique to its file (it names the package and the
  colorway), so two marks inlined in one page never share an id.
- **BUILD-8** The build fails, naming the problem, when a master path has no `data-role`, when a
  role in a master has no color in a colorway's table, and when a table or the cut-out list names a
  role the master doesn't have. A failing build writes nothing.

### Where it lives, and the notice

- **DOC-1** The images, masters, trace inputs and brand documents live under `docs/brand/`; the
  Stitch scripts and prompts under `.stitch/`; the build under `scripts/`; and the Stitch project and
  base ids in the root `.stitch.json`.
  `docs/brand/README.md` covers the rules, the palette, a table of every file and how it was made,
  the Stitch screens and their ids, how to make a new image, how to rebuild the logos, how the
  social preview was cut, and the steps to upload it by hand once the repository is public.
- **DOC-2** `docs/brand/NOTICE.md` says that the logos, the illustrations and the other images in
  `docs/brand/` are all rights reserved, and are excluded from whatever license the code has or
  later gets. It allows using them to refer to the package, and forbids using them as another
  product's branding. It says the images were made with an AI design tool, and claims no more than
  the law allows. It says that the build script (in `scripts/`), the Stitch scripts (in `.stitch/`) and the trace
  scripts beside each master are code, and are covered by the code's license. It
  doesn't name a license, so it stays true whether the code stays `UNLICENSED` or gets one.
  (Owner's decision.)
- **DOC-3** The root `README.md` opens with the logo, using a `<picture>` element so it shows the light
  colorway on light themes and the dark colorway on dark themes, with relative paths. The going-
  public work switches these to absolute URLs, because `files: ["dist"]` leaves `docs/` out of the
  published package, and the npm page can't resolve a relative path. (Session's call.)
- **DOC-4** Spell check in this repository runs on commit messages only (commitlint's cspell plugin,
  with the word list `.cspell/dabay6.txt`). Every new word a commit message uses for the brand (such
  as `vtracer` or `terrarium`) is added to that list in the same commit. No computer's host name,
  and no repository outside this organization, is added to the list or written into any committed
  file.

## Alternatives considered

- **A border collie, herding stray code into line.** A character carries a mascot and spot scenes
  well. Rejected because biome-config has no matching animal, and the owner wanted the two packages'
  brands to be similar.
- **A seed packet (offered for biome-config), or a spirit level or plumb bob.** The seed packet has
  no partner on the eslint-config side. The spirit level makes a clean mark, but gives the
  illustrations nothing to do.
- **Still lifes with no helper.** Simpler, but the spot scenes would have nothing acting in them. The
  gloved hand gives them a doer without putting a character into the logo.
- **Logo and favicon only, the rest later.** All three reviewers of the idea, before this spec was written, raised this, because only the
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
- **Drawing the master by hand in a vector editor, instead of tracing.** Cleaner paths, but it needs
  an illustrator's time and drifts from the approved draft. Tracing once keeps the master the drawing
  the owner approved; the trace is cleaned up by hand when roles are assigned (BUILD-6).
- **A design tool other than Stitch.** Stitch's variants are what keep the subject the same across
  images, and the earlier setup already works with it; changing tools would mean writing a new
  harness for no gain the owner asked for.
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
  runs once, and the brand README gives the exact command.
- **The art's legal status.** AI-generated images may not be copyrightable everywhere. The notice
  (DOC-2) states the intent, and claims no more than the law allows.
- **The root README's logo is broken on the npm page.** Relative paths work on the repository's GitHub page, and it is
  private today, so few people read the README anywhere else. The going-public work switches them to absolute URLs (DOC-3).
- **Stitch's limits.** Stitch may limit how many screens an account can generate in a period,
  and this spec doesn't rely on a figure. Each image takes a handful of generations; if a limit is
  reached, the work pauses until it resets.
- **The trace starts from a JPEG.** Compression specks can become stray paths. The trace script drops
  specks below a set size, and the hand clean-up when roles are assigned removes the rest.
- **Spell check rejects a commit.** New brand words go into `.cspell/dabay6.txt` (DOC-4).

## Left to the builder

- The names of the files under `docs/brand/`, within the layout of FAM-3a and BUILD-5, the
  build script's name, and the Stitch screen labels after the prefix.
- How the family style is described in the prompts, within HLP-1 to HLP-3 and the scenes in IMG-5.
- Which CI job carries the `check:brand` step.
- What tool cuts the social preview by hand, as long as the brand README records the crop.
- The favicon's layout: the full mark's size and position on its ground, as long as it reads at
  16 × 16. It is always built from the master (BUILD-1); a simplified mark would need its own
  master, which is not part of this work.
- Which draft becomes the base full scene for the illustrations.

## Amendments

### 2026-11-10: Compose the images by hand from approved SVG parts

**Why.** The art phase found that Google Stitch draws this family's images as inline SVG, not as raster
pictures, and that every variant **redraws** its subject instead of keeping it. Over seven drafts, no "recolor
only" or "keep the same bonsai" prompt held: the dark logo variants came back with different shapes and sizes, and
both scene variants came back with a different bonsai and jar, a badly drawn gloved hand, and the wrong frame. So
the spec's way of keeping images consistent, a Stitch variant of an approved base (IMG-6), doesn't work for this
style. What did work, and was approved by the owner, was editing the SVG directly: the terrarium light logo was
composed by hand from two drafts, and both dark logos are hand recolors of the approved light drawings. The owner
decided that every image from here on is composed from approved parts rather than generated, because Stitch "keeps
changing" the subject, and its scene drafts "look terrible".

This entry also records what the art phase changed about the masters and the scripts, and lists the earlier
requirements it makes obsolete. Words it uses:

- **The tooling plan** is `docs/plans/2026-11-09-brand-tooling.md`, merged as PR #23: the scripts, the logo build
  and its check. **The art phase** is the Stitch drafting that followed it, on branch `feat/brand-art`.
- **An uploaded screen** is one sent to Stitch with `stitch upload screen` rather than generated. Its id is a
  string of digits, not the 32 hex characters a generated screen's id has (amends the Terms' screen id).
- **A drawing** is an approved SVG of a logo: the bonsai's light logo as Stitch drew it, the terrarium's light logo
  composed by hand from two Stitch drafts and uploaded to the drafts project (so its id is digits), and the dark
  logos as hand recolors of those. They live in `docs/brand/<package>/drawings/`, as `logo-light.svg` and
  `logo-dark.svg`. The art phase first committed them under `docs/brand/<package>/stitch/`; they move to
  `drawings/`. The terrarium's light logo replaces IMG-6 item 1's "generated from prompts alone" for that package.
- **`<mark>`** is a package entry's `mark` in the build (`bonsai` or `terrarium`), the first word of its file names.
- **A part** is one approved standalone element an image is built from: a tool, a prop such as the bench, or a
  spot's own piece. **A recipe** is the build's description of one composed image (IMG-8a).
- **The light glass tint** is the pale fill of the terrarium's glass on light grounds; **the bench** is the low,
  plain wooden bench some scenes stand the subject on.

**Requirements:**

- **IMG-8** Every illustration (the heroes, the social previews and the spots) is composed in SVG from approved
  parts, not generated. A composed image embeds the package's logo in its light colorway, the same drawing and colors
  as the built `logo/<mark>-mark-light.svg` (BUILD-1). The build makes that layer in memory from the master and its
  `light` table, where each path still has its role, so a recipe can leave roles out or insert parts after one; the
  masters are made before any image is composed. The logo is placed, scaled and, where a scene needs it, rotated
  (the toppled pot). A recipe may also leave out whole roles of the logo (the terrarium's lid, when the jar is open)
  and insert parts between its layers, after a named role (tweezers inside the glass, behind the rim), and draw
  parts over or beside it (a stray branch, a weed, fog on the glass). The shapes it keeps are
  never edited, redrawn or recolored. Replaces IMG-6's "every other image is a variant of one of these": the light
  logos stay as IMG-6 describes, and its scene base is no longer made. (Owner's decision.)
- **IMG-8a** Composed images are made by the build, not by hand. Each image is a recipe in the build: its frame
  size, its ground, and a list of the logo colorways and parts it uses, each with a `transform` in the image's own
  coordinates, applied to the file's paths as they sit in its own `viewBox` (the logo's is the master's cropped
  box). A logo entry may name roles to leave out, and a part entry may name the logo role it is drawn after. `npm run brand`
  writes each image by copying those files' paths inline, each inside a `<g>` with its `transform`, leaving out each
  file's own ground rectangle, and prefixing every `id` it defines, and every reference to one, with the part's name
  and its position in the list, so no two ids collide even when a part is used more than once (the presets spots).
  `check:brand` holds every composed image to its recipe, as it holds the logos to their masters, so a part or a
  logo that changes without its images being rebuilt fails CI. Amends BUILD-1 and BUILD-5: each package's built
  folders gain `illustrations/`, and the family gains one built folder, `docs/brand/family/illustrations/`, for the
  shared spot (IMG-13). (Session's call.)
- **IMG-8b** Because no scene base gives the images a shared look any more, the brand README records a family layout
  for each image type, and every recipe follows it: the ground (Warm cream for every illustration, the social
  previews included, because the parts keep one set of colors, and dark parts such as the shears' blades would vanish
  on a Charcoal ground; this replaces the social preview prompts' Charcoal ground), the subject's height as a share of
  the frame and its baseline, where the tool sits beside it, and no drop shadows. A hero or a
  spot of one package and the same image of the other use the same layout. (Session's call.)
- **IMG-8d** A social preview shows its package's name, `@dabay6/eslint-config` or `@dabay6/biome-config`, in
  Charcoal on its Warm cream ground, beside the subject. Its recipe holds that one line of text, and the build writes
  it as a single `<text>` element in a system sans-serif font stack (`"Segoe UI", "Helvetica Neue", Arial,
  sans-serif`), the only text any recipe may hold. The PNG is what GitHub shows, and Edge renders the text into it,
  so the SVG's font fallback on other systems doesn't matter. Replaces the social preview prompts' "Warm cream"
  text. (Session's call.)
- **IMG-8c** Every approved part, drawing and master is self-contained SVG, so it renders the same on GitHub as in
  Edge. A part file holds a root `<svg>` with a `viewBox`, and `<path>` elements only, each with `d` and its own
  `fill` or `stroke` attributes (`fill`, `stroke`, `stroke-width`, `stroke-linecap`, `stroke-linejoin`,
  `transform`), which are its only colors: a part has no colorways. Its ground, if it has one, is the path with
  `data-role="ground"`, which the build leaves out. The
  root's own attributes are not copied. The build fails, naming the file and the element, on any other element
  (`<rect>`, `<g>`, `<foreignObject>`, `<script>`) or attribute (`class`, `style`, `href`, any `on…` handler).
  When a Stitch draft is approved as a part, it is converted to this form by hand, the same way BUILD-9 makes a
  master: its rectangles, ellipses and circles rewritten as paths, its group transforms moved onto each path, its
  Tailwind classes removed, and its look unchanged, checked by rendering both. That conversion is the one edit
  IMG-12's "without hand edits" allows: the promoted screen is the Stitch draft itself, and the converted file is in
  git. (Session's call.)
- **IMG-9** Each part an image needs, the tools (the shears, the long tweezers, the mister, the wire), the bench, and
  each spot's own pieces, is drafted in Stitch as one standalone
  drawing with `generate.ps1`, using a new kind, `part`: one SVG drawing of one element on a plain square ground,
  with no rule about reading at 16 px, prompted by a new `kinds/part.md` after `base` and `brand` and before its own
  `screens/<label>.md` (amends STI-1's kinds). It is used only once the owner approves it. Approved parts are
  committed as SVG under `docs/brand/parts/` when both packages use them, and under the package's subtree otherwise.
  A part changed after approval is approved again, and `npm run brand` rebuilds every image whose recipe uses it.
  (Session's call on the layout.)
- **IMG-9a** There is no hand. The tools act on their own: the shears mid-snip at a stray branch, the wire bending a
  branch back, the tweezers lifting a weed or setting a pebble, the mister misting the open jar, the lid resting
  beside it. Every scene in IMG-5 and IMG-5a keeps its action, done by the tool alone, and a scene with no tool (all
  clean) is unchanged. The family accent, PAL-2's glove color, becomes the color of the tools' handles and grips, so
  every scene with a tool still carries it. Replaces HLP-1, HLP-2 and HLP-3, and PAL-2's "the glove color". Neither
  a session drawing nor Stitch drew a hand that reads as a hand in the family's few-shape style, and the owner chose
  tools alone over a hidden hand or a raster one. (Owner's decision; the accent's new use is the session's call.)
- **IMG-10** The dark logos are the light drawings with a dark color for each role, chosen by hand and approved by
  the owner beside the light ones. The two approved on 2026-11-10 are each package's `drawings/logo-dark.svg`. They
  are the reference the build's `dark` table is filled from, role by role, when the masters are made (BUILD-9); the
  owner then approves the built dark logo by comparing it with that reference, as BUILD-9 describes. Replaces IMG-6
  item 2 (a recolor-only Stitch variant) and IMG-6a (colors picked from a dark draft). (Owner's decision on the
  method.)
- **IMG-11** Each composed image is rendered at its target size, 1280 × 640 for a hero or a social preview and
  640 × 640 for a spot, and shown to the owner, who approves its recipe or asks for changes. Only the social preview
  is also committed as a PNG, because GitHub needs a raster image, at `docs/brand/<package>/social-preview.png`,
  outside the built folders. It is rendered at 1280 × 640 directly, so it needs no crop. Its recipe records the
  SHA-256 of the SVG it was rendered from, and `check:brand` fails when the built SVG's hash differs, so a stale PNG
  is caught; the PNG itself is checked by the owner when it is rendered again.
  Renders use Microsoft Edge in headless mode, run by its full path (it isn't on PATH by default) on a small HTML
  page that shows the SVG at exactly the target size:
  `& "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe" --headless=new --hide-scrollbars --window-size=<w>,<h> --screenshot=<absolute png path> <page>`
  in PowerShell 7.
  Edge joins STI-4's Windows prerequisites; the repository gains no renderer dependency, and nothing in CI renders.
  The brand README records the command and the page. Replaces IMG-7 for every image except the two light logos,
  whose drawings are committed, and IMG-3's "cut by hand from a Stitch image". (Session's call.)
- **IMG-12** The main Stitch project holds the approved Stitch drafts used as they were drawn: the two light logos
  and each part approved without hand edits, promoted with `promote.ps1`, which uploads the screen's saved
  `screen.html` from its output folder. The terrarium's light logo is promoted the same way, from the page uploaded
  for it; that page is the light drawing wrapped in a 1280-square HTML page, and is made again from
  `drawings/logo-light.svg` when `.stitch/out/` no longer holds it. A part that was hand-edited or drawn by hand has no Stitch screen and lives in git only, as do the
  composed images and the dark logos. The two dark logos uploaded on 2026-11-10 stay in the drafts project as
  history and are never promoted; nothing else is uploaded. Drafts that weren't used are deleted by hand in Stitch's
  web app, because the CLI can't delete a screen. Git is the record of every approved file; the main project records
  only the approved Stitch drafts. Replaces IMG-6's "the bases are never deleted" for drafts that are no longer
  bases, and the risk section's "the main Stitch project ... is the record that matters". (Session's call.)
- **IMG-13** The shared "works with Biome" spot is a recipe like every other image, using both packages' logos and
  the approved parts, built once into `docs/brand/family/illustrations/`; biome-config's repository receives a copy.
  Replaces FAM-4a (a variant of eslint-config's scene base, compared by eye with biome-config's). FAM-4 (one image,
  copied into both packages) stands. FAM-3a's claim that moving the terrarium out is "one folder and one entry"
  now also needs the parts its recipes use and the family folder copied.
- **BUILD-9** Each package's master is made by hand, in a text editor, from its light drawing. It is cropped to the
  mark's own bounds without its ground rectangle. Each group's `transform` is moved onto the `transform` attribute of
  every path in it (combined with the path's own, which the build already keeps), so no coordinates are recomputed.
  Its ellipses and rectangles are rewritten as `<path>` elements, and every path carries a `data-role`, without
  changing how it looks. Wherever the dark drawing gives two shapes different colors, they get different roles
  (the bonsai's soil band and its trunk, both charcoal on light). The terrarium's neck and glass, two near-identical
  tints in the drawing, take the one glass tint. A shape the drawing clips (the terrarium's moss) is redrawn as one path whose edge follows
  the glass's inner curve, reusing the jar path's own segments, so no clip path is left. A stroked line (the
  terrarium's rim and highlights) stays a stroked path: the build keeps a path's `stroke-width`, `stroke-linecap` and
  `stroke-linejoin`, colors its `stroke` from its role and writes `fill="none"` when it has a `stroke-width`, colors
  its `fill` otherwise, and draws a stroked cut-out or silhouette role into the one-color mask with the same stroke.
  The build ignores a path's own `fill` and `stroke`, and fails, naming the element, on any element in a master other
  than the root `<svg>` and `<path>`, and on any attribute other than `d`, `transform`, `data-role`, `fill`,
  `stroke` and those three stroke attributes, so nothing in a master can be silently dropped. Amends BUILD-1, BUILD-7
  and BUILD-8. Before the master is committed, the built light logo (the master after `npm run brand`, not the
  master file itself) is placed back at the crop's offset in a frame the drawing's size, on the drawing's ground;
  both are rendered with Edge at 1024 px wide, side by side, and the owner approves the master when no difference
  shows at that size; IMG-10's check compares the built dark logo with the dark drawing the same way. Replaces BUILD-6 (a
  vtracer trace of a raster logo): there is no trace, no trace script, and no `uv` or vtracer prerequisite, which
  removes them from STI-4's list.
- **STI-5** `generate.ps1` saves the first inline `<svg>` in a screen's `<body>` as `mark.svg` (`part.svg` for the
  `part` kind) when its HTML has no `<img>`, and writes `image.jpg` only when it has one, instead of failing at that
  step. The "one image" line it prints after each run (from the tooling plan) passes when the screen has one `<img>`
  or one inline `<svg>`. Amends STI-1.
- **STI-6** `generate.ps1` drops the `card` kind and the art-kind wording left in its help, and `images.ps1` is
  retired, because it only makes variants of a base, and no image is made that way any more (IMG-8). The prompts
  only it used (`kinds/card.md` and the scene, hero, social preview and spot prompts) are retired with it; their
  scene descriptions move into the recipes' notes in the brand README. Parts are
  drafted with `generate.ps1` directly (IMG-9). `.stitch.json`'s `bases` stays as the record of the approved logo
  screens: each package's `light`, and the `dark` uploads made on 2026-11-10, kept as history; no `scene` key is
  made. The brand README's "recolor only" advice is replaced by IMG-10's method. Amends STI-1, STI-1a and STI-2, and
  the brand README the tooling plan wrote.
- **PAL-4** The family palette gains a glass tint for dark grounds, a solid dark grey-green chosen to look like glass
  over charcoal, used only for the terrarium's glass on dark, and keeps the light glass tint (BUILD-9 folds the
  drawing's slightly different neck tint into it). PAL-3's record, the brand README, lists both with their hex
  values. A palette change is then one commit that edits the README, the
  build's tables and the brand prompt, rebuilds every logo and image, and renders the social preview again.

**Made obsolete by this entry,** read with it: the Intent's "a logo traced once into an SVG master", IMG-1a's
"its own traced master", BUILD-1's description of a traced master, the Terms' entry for vtracer, the Terms' `card` kind (no image is a
Stitch card now) and the Terms' "neither is Edge" (IMG-11 brings Edge back for renders); DOC-4's example word
`vtracer`; the alternative "Drawing the master by hand in a vector editor, instead of tracing"; the risks "The trace
is fragile", "The trace starts from a JPEG" and "Stitch drifts between images" (replaced below); "Which draft becomes
the base full scene" in Left to the builder; STI-4's list without Edge; DOC-1's "how the social preview was cut";
STI-3's and DOC-1's list of every image's draft screen id (only the approved Stitch drafts have one now); DOC-2's
"trace scripts kept beside each master"; and DOC-1's and BUILD-5's "trace inputs" (there are none). The alternative
"A design tool other than Stitch" now rests only on Stitch drafting the logos and the parts, not on its variants.
Outside the spec, the brand's `NOTICE.md`, which the tooling plan wrote, says the images were "traced and
recolored"; it changes to "drawn in Stitch, then edited and recolored by hand".

**A new risk, replacing "Stitch drifts between images":** composed images could drift from each other, or go stale
when a part changes. The build makes every image from the master's colorways and the approved parts, never from
redrawn copies, and `check:brand` fails when an image no longer matches its recipe (IMG-8a). The social preview's
PNG is checked by the owner when it is rendered again, and `check:brand` catches it going stale (IMG-11).

**Alternatives weighed for this entry:**

- **More Stitch variants, with stricter prompts.** Rejected after seven drafts: no prompt kept the subject.
- **Raster images, as the earlier setup made them.** Stitch drew this family's logos and scenes as SVG even for the
  `card` kind, and the brand asks for flat vector; a raster variant would still be a redraw of the subject, and
  couldn't be checked against the masters.
- **Composing each image by hand in an editor.** The first draft of this entry. Rejected for the build's recipes
  (IMG-8a), because hand copies of parts go stale with nothing to catch it.
- **A gloved hand, as HLP-1 to HLP-3 planned.** Rejected: Stitch's hand drafts and a hand drawn by the session both
  read as "5 fingers sticking out the end of the arm" or as a mitten, and a hand clear enough to read doesn't match
  the logos' few-shape style. **A hand hidden behind the subject, showing only the cuff and sleeve** was rejected
  because it constrains every composition, and **a raster hand from another tool** because it clashes with the flat
  vector style and the build can't check it. The tools acting alone (IMG-9a) were chosen instead.

### 2026-12-04: Draw the parts by hand, and add copper and wood

**Why.** The first entry kept Stitch for drafting the parts (IMG-9). It failed there too. Stitch's shears drafts
drew the overall look but got the joins wrong: blades not attached to the shanks, a stray spike, and in one draft
three abandoned tries at the same blade stacked on top of each other. Across this project's earlier brands the owner
found that Stitch never redraws the same image twice, even from the same exact prompt. The AI coding assistant
working with the owner redrew the shears by hand. The owner preferred that version, then approved a chunkier redraw
of the shears and hand-drawn long tweezers, mister, wire and bench, on 2026-12-04. While drawing them, two colors
turned out to be missing. The wire, drawn first in terracotta, blended with the bonsai's terracotta pot. And the
palette had no color for "the low, plain wooden bench". The owner chose a copper and a wood. (Owner's decisions.)

Words this entry uses:

- **Drawn by hand** means written directly as SVG path data, a shape at a time, and checked by rendering it; not
  generated by an image tool such as Stitch. The **drawer** is whoever does that: the AI coding assistant working
  with the owner, as for the five parts below, or the owner.
- **The illustrations plan** is the next plan for this item, the one that composes the spots, heroes and social
  previews from the parts (IMG-8). It makes the changes this entry assigns to "the plan".

**Requirements:**

- **IMG-14** Each part is drawn by hand, not drafted in Stitch. Replaces IMG-9's "is drafted in Stitch as one
  standalone drawing with `generate.ps1`, using a new kind, `part` … prompted by a new `kinds/part.md`"; the rest of
  IMG-9 stands: a part is used only once the owner approves it, it is committed under `docs/brand/parts/` when both
  packages use it or under `docs/brand/<package>/parts/` when one does, and a part changed after approval is approved
  again. A part file has IMG-8c's form. This entry adds only that:
  - it is drawn on a 1280 × 1280 `viewBox`, its first path the Warm cream ground, marked `data-role="ground"` so the
    build leaves it out (IMG-8a);
  - every color in it is a palette color, which the build checks (BUILD-10);
  - a hole is a second subpath drawn in the opposite direction to the first: SVG's default nonzero fill rule then
    leaves it unfilled, and IMG-8c allows no `fill-rule` attribute to ask for another rule. A hole too small to show
    anything behind it, such as the dot in the shears' pivot, may instead be a small Warm cream shape painted on
    top; a hole large enough to show the scene behind the part, such as a shears loop, is a true hole;
  - every color is opaque, as IMG-8c's attributes allow no opacity: a soft effect such as fog on the glass is drawn
    as opaque white shapes over the glass (the glass tint would not show against the glass).

  The owner approves a part from an Edge render of it at full size, and at a size where the drawing itself (not the
  1280 canvas) is about 96 px across, roughly the size a tool takes inside a spot. (Owner's decision on drawing by hand; the drawing rules are the session's call.)
- **IMG-15** The six tool and prop parts the owner approved on 2026-12-04 are the shears, the long tweezers, the
  mister, the wire, the wire cutters and the bench. They are committed with this entry, as approved, so they are versioned before any
  plan uses them, in the folders IMG-9 gives by which package's scenes use each (IMG-5, IMG-5a, IMG-9a):
  `docs/brand/eslint-config/parts/shears.svg`, `wire.svg` and `cutters.svg`; `docs/brand/biome-config/parts/tweezers.svg` and
  `mister.svg`; and `docs/brand/parts/bench.svg`, shared, because either subject may stand on it. The spots' own
  pieces (a stray branch, a weed, fog on the glass, tilted pebbles, and the wire wrapped around a branch for the
  autofix spot, since the approved wire is a loose coil and IMG-8 forbids editing the logo's branch) are drawn and
  approved the same way, by the illustrations plan, and each is approved in its scene as well as alone. The copper
  wire is a material, not a tool: it has no grip, and its copper is not tool metal, so IMG-9a's accent and the brand
  rule "metal in Charcoal" don't apply to it. The autofix spot shows the wire cutters, whose grips are mustard,
  beside the wire, so that scene still carries the accent IMG-9a asks of every scene with a tool. `parts/` is not a built folder:
  the build reads it and writes nothing there. (Owner's decision on the five; the folders follow IMG-9.)
- **IMG-16** No new art goes through Stitch. The main Stitch project keeps only the two light logos (IMG-12), and a
  hand-drawn part is never uploaded to it. The Stitch scripts stay in the repository unchanged: `generate.ps1` with
  the `part` kind IMG-9 added to it and its prompt `kinds/part.md`, and `promote.ps1`. Removing them is separate
  cleanup. (Session's call.)
- **BUILD-10** The build holds the palette as one list of hex values, exported from `scripts/brand/packages.mjs`
  beside the role colors. It fails, naming the file and the color, when the `fill` or `stroke` of any part file
  under a `parts/` folder (whether or not a recipe uses it yet) is neither in that list nor `none`, or when any color
  the build writes is not in the list: each role color, the one-color marks' black and white, and each favicon's
  ground. The brand README's palette table
  stays the readable record (PAL-3), and a test in `__tests__/brand-build.test.ts`, run by `npm test` in CI, fails
  when the table's hex values and the list differ, so the two can't drift. A palette change (PAL-3) edits that list too,
  and recolors each part that used a changed color; a recolored part is approved again (IMG-9). Amends PAL-3's list
  of what a palette change edits. (Session's call.)
- **PAL-5** The family palette gains two colors, used only by parts: **Copper `#C27A43`**, the wire, and
  **Wood `#8B5A36`**, the bench. Neither has a dark version, because every illustration sits on the Warm cream
  ground with one set of part colors (IMG-8b). They join the brand README's palette table, the build's palette list
  (BUILD-10) and `.stitch/prompts/brand.md`, as PAL-3 asks of every palette change. The illustrations plan makes
  those three changes, BUILD-10's check and DOC-5's notice in its first task, before any recipe uses a part; until
  then the committed parts use two colors those files don't list yet. The parts are committed with this entry only
  so the approved drawings are versioned; the rest waits for the plan because BUILD-10 is code, which comes through
  a plan with its tests, and the README, notice and prompt change in the same task so they agree with it. (Owner's decision on the colors; the order is
  the session's call.)
- **DOC-5** `docs/brand/NOTICE.md` says how each kind of image was made: the logos were drawn with Google Stitch,
  then edited and recolored by hand; the parts were drawn by hand as SVG, by an AI coding assistant with the owner's
  direction and approval or by the owner, each part's drawer recorded in the brand README; and the illustrations are
  composed from those by the build. Amends DOC-2's "the images
  were made with an AI design tool". (Session's call.)

**Made obsolete by this entry,** read with it:

- In the spec: the Intent's "The images are made in Google Stitch" (only the two light logos were); the Goals'
  "One home for the Stitch side of both packages" as a reason for this repository (the Stitch side holds only the
  logos' history now); IMG-9's Stitch drafting of parts; IMG-8c's sentences on converting an approved Stitch draft
  into a part ("When a Stitch draft is approved as a part …" to the end of IMG-8c); IMG-12's "and each part approved
  without hand edits" (the main project holds only the two light logos); and STI-6's "Parts are drafted with
  `generate.ps1` directly (IMG-9)".
- Outside the spec, in the brand README, which the illustrations plan changes: in "Drafting a part", the command
  that drafts a part in Stitch and the paragraph on converting an approved part, replaced by how to draw a part by
  hand. The section's description of the output folder, its dark-logo method (IMG-10) and its list of script
  failures stay. Also "What you need", which lists only what drafting in Stitch needs (drawing a part needs only
  Edge, to render it); "The Stitch projects" paragraph's "where everything is drafted" and "and each part approved as
  drawn"; and the `FAM SHEARS`
  examples under "When a script fails" and "Promoting an approved draft", which take a logo's title instead.
- The alternative "A design tool other than Stitch" now rests only on Stitch having drafted the two light logos.

**A new risk:** hand-drawn parts are only as good as the drawer makes them; the owner judged the first shears
"not something to write home about". Each part is approved by the owner before it is used. Because the build
accepts any part that has IMG-8c's form, a better drawing can replace a part later, and `npm run brand` rebuilds
every image that uses it. A second risk is that hand-drawn parts drift from the logos' style. They use the same
palette, which BUILD-10 enforces, and flat fills, and the owner judges each one beside the logos.

**Alternatives weighed for this entry:**

- **Stitch drafts with stricter prompts.** Rejected: no prompt kept a joint attached, and Stitch doesn't redraw the
  same image twice.
- **An image model with a LoRA (ComfyUI, which the owner has installed).** Rejected: it makes raster images, which
  would need tracing into paths, the approach the first entry dropped. A LoRA keeps a style consistent, not a given
  object, and there is no training set in this style beyond the two logos.
- **Allowing `fill-rule="evenodd"` for holes.** Rejected: drawing the hole's subpath the other way round needs no
  change to IMG-8c, and each hole is checked by rendering the part.
- **Terracotta for the wire.** Rejected: it blends with the bonsai's pot, which the wire would be wrapped above.
  Copper `#C27A43` is lighter and more orange than terracotta `#B5603C`. The owner chose it from a render of the
  copper and terracotta wires beside the bonsai with its pot (`.stitch/out/parts/colors.png`, a local render).
- **A charcoal bench.** Rejected: the spec calls the bench wooden, and charcoal reads as metal.
  Wood `#8B5A36` was then rendered under the terracotta pot and the terrarium, and the owner judged it distinct
  (`.stitch/out/parts/bench-scene.png`, a local render).
- **A lighter oak (`#A6774C`) or a darker copper (`#9C5B34`).** Shown to the owner and not chosen: each sits too
  close to the other color, and the wire and bench may share a scene.
