# A documentation site for the lint configs

**Status:** draft.

**Work item:** `2026-11-10-docs-site`. No issue. `2026-11-10-go-public-npm` waits on it.

**Amends:** `docs/specs/2026-11-08-antfu-rules-and-rule-docs-design.md`, its "Rule docs" section:
DOC-4, DOC-5 and DOC-9 (what the README holds moves to the site's guide) and DOC-6 and DOC-8 (where
`meta.docs.url` points). DOC-1, DOC-2, DOC-3, DOC-7 and DOC-8a to DOC-8d stand as written, except that
"the README table" in DOC-8a now means the rules table on the site (RULES-4).

## Intent

`@dabay6/eslint-config` is a shared ESLint flat config plus 24 custom rules, registered under the
`dabay6/` prefix. Its documentation today is two things:

- `README.md`, 720 lines in one page: install, presets, JSX and HTML opt-ins, appended blocks,
  exports, every per-consumer option (`overrides`, `gitignore`, `idLength`, `importPaths`,
  `testFiles` and the rest), architectural boundaries (`withArchitecture`, `withModularity`,
  `withWorkspace`) and using Biome as the formatter. The owner finds it "isn't exactly neatly
  organized".
- One page per custom rule, `src/rules/<rule>.md`, beside the rule's source. Each has a summary, a
  facts list, incorrect and correct examples and its options (the format DOC-2 of the 2026-11-08 spec
  set). `package.json` publishes only `dist`, so a user reaches these only by browsing GitHub, which
  the owner dislikes: "I've never been a big fan of navigating around in GitHub through markdown
  files."

The owner wants the documentation ready before the package goes public (`go-public-npm`). A newcomer
must be able to find out what the package does and how to configure everything. This work builds a
static documentation site with two sections, **Guide** and **Rules**, modelled loosely on (not copied
from) [eslint.style](https://eslint.style/), served from GitHub Pages at
`https://dabay6.github.io/eslint-config/`. The site goes live together with `go-public-npm`, when the
repository becomes public (the owner's call). The repository is private today, so until then the site
is built and checked on every pull request but not deployed.

## Goals, non-goals and anti-goals

**Goals:**

- A newcomer can learn what the package does, install it and configure every option from the
  Guide, reading short pages in a set order instead of one long one.
- Each custom rule has its own page on the site, built from its `src/rules/<rule>.md`, which stays
  the only copy.
- The "Docs" link editors and ESLint show for a rule opens that rule's page on the site.
- The existing documentation tests keep holding: a rule with no doc, a doc with no rule, or facts
  that disagree with the presets still fail the build.

**Non-goals:**

- Documenting `@dabay6/biome-config`. It gets its own docs under its own work item
  (`dabay6/biome-config`, `2026-12-05-docs-site`), the owner's call.
- Making the repository public, enabling GitHub Pages in its settings, or switching the publish
  registry. Those belong to `go-public-npm`.
- Docs for each release version. The site shows the latest release only (the session's call).
- New content beyond what the README and the rule docs say today, apart from the short home page,
  the section introductions that link the pages together, and the install steps of SITE-6.
- Search, a blog, translations, or a playground.

**Anti-goals,** failures even if it technically works:

- A second copy of any rule doc, or a guide page that copies the README instead of replacing it, so
  the two drift apart.
- Content lost in moving the README to the guide.
- Anything the site needs ending up in the published package, or the site's tooling slowing down or
  breaking the package's own CI jobs.
- The site launch held up by the brand illustrations.

## Requirements

### The site

- **SITE-1** The site is built with [VitePress](https://vitepress.dev/) using its default theme. The
  owner asked for the generator that is easiest and needs the least configuration; choosing VitePress
  is the session's call (see Alternatives). Theme customization is limited to the site title, nav,
  sidebars, logo, colors and the home page's hero.
- **SITE-2** The site lives in its own folder at the repository root, `site/`, with its own
  `package.json` and lock file, so VitePress is not a dependency of the package and the package's CI
  jobs don't install it. The folder name is the session's call. `docs/` stays the home of internal
  specs, plans and research and is not part of the site. Nothing the site builds goes into `dist/`.
- **SITE-3** The top nav has **Guide** and **Rules**. Each section has its own sidebar. The site's
  base path is `/eslint-config/`.
- **SITE-4** The home page says in a few lines what the package is, shows the minimal install and
  config, and links to the Guide's first page and to the Rules section.
- **SITE-5** The home page and the section introductions have optional slots for the brand's hero and
  spot illustrations (made under the brand-assets work item). With no illustration in place the pages
  read correctly with text alone, and the site launches without them (the session's call). An
  illustration, when added, is an SVG or an image no larger than 200 KB.
- **SITE-6** The install steps describe installing from the public npm registry
  (`npm i -D @dabay6/eslint-config eslint`), since the site goes live with `go-public-npm`. The
  GitHub Packages steps (`.npmrc`, token) do not appear on the site.

### The guide

- **GUIDE-1** All of the README's content below its introduction moves into guide pages under
  `site/guide/`, split into short pages grouped in the sidebar. The grouping is a reading order for a
  newcomer: getting started (install, the preset one-liner, the factory path, available presets),
  then the opt-in presets (Zod, JSX, HTML), then configuration (each per-consumer option), then
  architectural boundaries, then using Biome as the formatter, then reference (exports, appended
  blocks, using the rules without the presets, the config inspector, enforced stock rules, test-file
  exemptions). Nothing is cut in the move. A section may be reworded only to make it stand on its own
  page.
- **GUIDE-2** The test-file exemptions page carries what DOC-4 kept in the README: the test globs,
  the stock rules turned off there, the `.vue` note, and the list of rules that are off in test
  files, each linked to its rule page. Replaces the README location in DOC-4; the rest of DOC-4
  stands.
- **GUIDE-3** The config inspector section of DOC-9 moves to a guide page unchanged in substance.
  Replaces the README location in DOC-9.
- **GUIDE-4** The guide's Biome page links to the Biome config's own docs once they exist, and to its
  repository until then.

### The rule pages

- **RULES-1** Each `src/rules/<rule>.md` is published as the page `/eslint-config/rules/<rule>` with
  its content unchanged. The rule docs stay where they are and stay the only copy: no rule doc is
  copied into `site/` in git. If the build copies them, the copies are generated and ignored by git.
- **RULES-2** The rule docs keep their DOC-2 format exactly: no front matter, line 1 stays
  `# dabay6/<rule>`. Anything the site needs per page (title, sidebar entry) comes from the file name
  and that title line.
- **RULES-3** The links between rule docs stay relative `./<rule>.md` links, so they work when the
  file is read on GitHub, and work on the site as links to the rule's page.
- **RULES-4** The Rules section's index page holds the rules table that DOC-5 kept in the README, with
  the same columns (rule, wired in, severity, what it enforces) and the same rules about
  `meta.docs.description`. Each rule name links to its page on the site. Replaces the README location
  in DOC-5; the rest of DOC-5 stands.
- **RULES-5** The Rules sidebar lists every registered rule, in the same order as the index table,
  and no page that isn't a rule.

### The rule doc links

- **LINK-1** Every rule's `meta.docs.url` is `https://dabay6.github.io/eslint-config/rules/<rule>`.
  Replaces DOC-6. It is still set in one place, in `src/rules/helpers/with-docs-url.ts` (DOC-7).
- **LINK-2** The `@see` links in `src/types/rule-options.generated.ts` follow, by running
  `npm run typegen`, not by hand.

### The README

- **README-1** `README.md` keeps a short introduction: what the package is, the install command
  (SITE-6), the minimal preset one-liner, and a prominent link to the site's Guide and Rules. It
  stays readable as the npm and GitHub page. Everything else in it moves under GUIDE-1.
- **README-2** The README carries no rules table, no test-file exemptions list and no per-option
  sections, so nothing in it can disagree with the site.

### Checks

- **CHECK-1** The checks `__tests__/rule-docs.test.ts` makes on the README today move with the
  content to the site's pages: the rules-table checks (DOC-5, DOC-8, DOC-8a) read the Rules index
  page (RULES-4), the test-file exemptions check (DOC-4) reads the guide page (GUIDE-2), and the
  no-rule-notes and config-inspector check (DOC-3, DOC-9) reads the guide pages. No check is
  dropped. The check that every rule has a doc and every doc names a rule (DOC-1) stays as it is.
- **CHECK-2** `__tests__/rule-docs-url.test.ts` expects the LINK-1 URL. Replaces the URL in DOC-8.
- **CHECK-3** A test fails when the Rules sidebar (RULES-5) misses a registered rule or lists
  anything else.
- **CHECK-4** The site's build fails on a dead internal link, so a moved guide section or a renamed
  rule can't leave a broken link (VitePress does this by default; it is not turned off).
- **CHECK-5** The site's own build output and cache are ignored by git, by ESLint and by Biome. The
  site's source files (its config and pages) are checked by the repository's existing lint and spell
  checks, or explicitly excluded from them with the reason written next to the exclusion.

### Build and deploy

- **CI-1** A new job in `.github/workflows/ci.yml` installs the site's dependencies and builds the
  site on every pull request and push to `main`. It does not need the GitHub Packages token.
- **CI-2** A deploy workflow builds the site and publishes it to GitHub Pages when release-please
  creates a release, and on manual dispatch. Deploying on release rather than on every push to `main`
  is the session's call: the site then matches the published package.
- **CI-3** The deploy workflow has the `pages: write` and `id-token: write` permissions only on its
  deploy job, and a concurrency group so two deploys never run at once.
- **CI-4** The deploy runs only when the repository is public. While it is private the deploy job is
  skipped, not failed, so releases before `go-public-npm` stay green.

## Alternatives considered

- **Keep the README and improve its structure.** Rejected: it leaves the rule docs reachable only
  through GitHub's file browser, the thing the owner wants gone, and a 720-line page stays a long
  page however well it is ordered.
- **Astro Starlight.** It does about as much as VitePress out of the box. Rejected because it takes
  more setup for the same result, and its layout is further from eslint.style's, which the owner
  pointed to.
- **Docusaurus.** Rejected: heavier (React and MDX), with more configuration than the owner wants.
- **GitHub's own rendering (a `docs/` folder or the wiki).** Rejected: that is the GitHub markdown
  browsing the owner dislikes, and a wiki is a second copy outside the code.
- **Copying the rule docs into the site in git.** Rejected: two copies drift, and DOC-1 to DOC-8d test
  the copy in `src/rules/`.
- **Going live before the repository is public** (a custom domain or a separate public repository
  for Pages). Rejected by the owner: the site launches together with `go-public-npm`.
- **Deploying on every push to `main`.** Rejected (the session's call): the site would describe
  unreleased rules and options that the installed package doesn't have.
- **A docs folder under `docs/`.** Rejected: `docs/` holds internal specs, plans and research that
  must not be published.
- **VitePress as a root dev dependency.** Rejected: every CI job would install it, and it would sit
  in the package's own dependency tree.
- **Docs per release version.** Rejected for now as over-built: there is one maintained version.

## Risks

- **Links to a site that isn't live yet.** LINK-1 changes the rule links in `dist`. A release made
  after this work merges but before `go-public-npm` makes the repository public ships links to a site
  that isn't deployed. Today's links point into a private repository, which no outside user can open
  either, so nothing gets worse for them. For the owner, rule links in an editor stop opening the
  GitHub file until the site is live. Handled by having `go-public-npm` follow this work, as already
  planned. The owner may hold the release until then.
- **GitHub Pages on a private repository.** It isn't available on every plan. Handled by CI-4: no
  deploy runs until the repository is public, and the first deploy follows from `go-public-npm`
  enabling Pages and making the repository public.
- **Content lost in the README move.** Handled by GUIDE-1 (nothing cut), by the checks moving with
  the content (CHECK-1), and by the dead-link check (CHECK-4). The reviewer of the change compares the
  old README's sections against the new pages.
- **Rule doc cross-links breaking on one of the two places they are read.** Handled by RULES-3 (the
  links stay as they are on GitHub, and the site resolves them) and CHECK-4.
- **The rules sidebar falling out of step with the rules.** Handled by RULES-5 and CHECK-3.
- **Site tooling breaking the package's CI or leaking into the package.** Handled by SITE-2 (own
  folder and `package.json`, nothing in `dist/`), CI-1 (its own job) and CHECK-5.
- **Lint and spell checks on the site's files.** The repository runs a strict ESLint preset, Biome
  and cspell over the whole tree. Handled by CHECK-5: build output is ignored, and the site's source
  either passes or is excluded with a reason.
- **Brand illustrations not ready.** Handled by SITE-5: optional slots, text-only fallback.
- **Two deploys at once.** Handled by CI-3's concurrency group.

## Left to the builder

- How VitePress picks up the rule docs from `src/rules/` (its `srcDir` and `rewrites`, a
  generated copy at build time, or a small plugin), provided RULES-1 to RULES-3 hold.
- How the Rules sidebar is produced (generated from the rules at build time, or a committed list that
  CHECK-3 tests).
- How the guide is split into pages within GUIDE-1's grouping, the page names, and the wording of
  section introductions.
- The home page's wording and layout within SITE-4.
- Whether the site's config is TypeScript or JavaScript, and whether it is linted or excluded under
  CHECK-5.
- The deploy workflow's file name, and whether it is a job in `release.yml` triggered by
  `release_created` or its own workflow triggered by the release.
- The site's colors and logo, within the brand's palette where it exists.
