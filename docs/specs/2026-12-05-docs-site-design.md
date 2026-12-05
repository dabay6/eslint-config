# A documentation site for the lint configs

**Status:** draft.

**Work item:** `2026-11-10-docs-site` in this repository. No issue. Related items:
`2026-11-10-go-public-npm` (this repository; makes the repository and package public, and waits on
this work), `2026-12-05-docs-site` in `dabay6/biome-config` (the Biome config's own docs), and
`2026-11-05-brand-assets` (this repository; the brand's illustrations and palette).

"The owner's call" marks a choice the repository's owner made; "the session's call" marks one made
while writing this spec, which the owner reviews on approval.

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
- Docs for each release version. The site shows `main` (CI-2).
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
  base path is `/eslint-config/`, and VitePress's `cleanUrls` is on, so page URLs have no `.html`
  (`/rules/<rule>`, as LINK-1 needs); GitHub Pages serves `<page>.html` for such a URL.
- **SITE-4** The home page says in a few lines what the package is, shows the minimal install and
  config, and links to the Guide's first page and to the Rules section.
- **SITE-5** The brand's illustrations are optional: the hero illustration goes in the home page's
  `hero.image` (a default-theme field), and a spot illustration may sit at the top of a section's
  first page as a plain image. With none in place the pages read correctly with text alone, and the
  site launches without them (the session's call). An
  illustration, when added, is an SVG or an image no larger than 200 KB.
- **SITE-6** The install steps describe installing from the public npm registry
  (`npm i -D @dabay6/eslint-config eslint`), since the site goes live with `go-public-npm`. The
  GitHub Packages steps (`.npmrc`, token) do not appear on the site.

### The guide

- **GUIDE-1** All of the README's content below its introduction moves to the site: the rules table
  and the Credits paragraph to the Rules index (RULES-4), everything else into guide pages under
  `site/guide/`, split into short pages grouped in the sidebar. The grouping is a reading order for a
  newcomer: getting started (install, the preset one-liner, the factory path, available presets),
  then the opt-in presets (Zod, JSX, HTML), then configuration (each per-consumer option), then
  architectural boundaries, then using Biome as the formatter, then reference (exports, appended
  blocks, using the rules without the presets, the config inspector, enforced stock rules, test-file
  exemptions). The pull request's description lists each README heading and the page it moved to,
  and each in-page anchor link and its new target, as the checklist the reviewer works through.
  Nothing is cut in the move, with one exception: the GitHub Packages install steps
  (`.npmrc`, token) are replaced by SITE-6's public install, since the site and the trimmed README go
  live with `go-public-npm` (the session's call, following the owner's). A section may be reworded only to make it stand on its own
  page. Three pages have fixed paths because tests or rule docs point at them:
  `site/guide/test-file-exemptions.md` and `site/guide/config-inspector.md` (CHECK-1), and
  `site/guide/import-paths.md`, the `importPaths` option (RULES-1).
- **GUIDE-2** The test-file exemptions page carries what DOC-4 kept in the README: the test globs,
  the stock rules turned off there, the `.vue` note, and the list of rules that are off in test
  files, each linked to its rule page as `` [`<rule>`](/rules/<rule>) `` (RULES-4). Every other link
  on a guide page that points at `src/rules/<rule>.md` today takes the same form. Replaces the README location in DOC-4; the rest of DOC-4
  stands.
- **GUIDE-3** The config inspector section of DOC-9 moves to a guide page unchanged in substance.
  Replaces the README location in DOC-9.
- **GUIDE-4** The guide's Biome page links to the Biome config's repository. Pointing it at that
  config's docs site, once there is one, is part of the biome-config docs item, not this one.

### The rule pages

- **RULES-1** Each `src/rules/<rule>.md` is published as the page `/eslint-config/rules/<rule>` with
  its content unchanged, with one exception: a rule doc that sends the reader to a README section
  this work moves (today only `prefer-relative-import.md`, "Where it applies") is changed to link to
  the guide page instead, as the absolute site URL
  `https://dabay6.github.io/eslint-config/guide/import-paths`, which works the same from GitHub and
  from the site whatever mechanism publishes the rule docs. The rule docs stay where they are and stay the only copy: no rule doc is
  copied into `site/` in git.
- **RULES-1a** VitePress's source folder is `site/`, never the repository root, so `docs/` and the
  README are never published. The rule docs reach it by a copy step that runs before each build and
  dev server: it first removes every `site/rules/*.md` except `index.md`, so a renamed or removed
  rule leaves no stale page, then copies each `src/rules/<rule>.md` to `site/rules/<rule>.md`. The copies are listed
  in the root `.gitignore` (`site/rules/*.md` with `!site/rules/index.md`). The rule docs' sibling
  links (`./<rule>.md`) then resolve on the site as they do on GitHub. Choosing a copy over VitePress
  `rewrites` or a plugin is the session's call: it is the least configuration and the easiest to
  test.
- **RULES-2** The rule docs keep their DOC-2 format exactly: no front matter, line 1 stays
  `# dabay6/<rule>`. Anything the site needs per page (title, sidebar entry) comes from the file name
  and that title line.
- **RULES-3** The links between rule docs stay relative `./<rule>.md` links, so they work when the
  file is read on GitHub, and work on the site as links to the rule's page.
- **RULES-4** The Rules section's index page, `site/rules/index.md`, holds the README's Credits
  paragraph (the eslint-plugin-antfu attribution) unchanged except that its rule links take the form
  below, and the rules table that DOC-5 kept in the README, with
  the same columns (rule, wired in, severity, what it enforces) and the same rules about
  `meta.docs.description`. Each rule name links to its page as `` [`<rule>`](/rules/<rule>) ``, a
  site-root link that VitePress prefixes with the base path. The session's call: one link form for
  every site page that names a rule, so the tests match one pattern. Replaces the README location
  in DOC-5; the rest of DOC-5 stands.
- **RULES-5** The Rules sidebar is generated when the site builds, from the `src/rules/*.md` files
  (one entry per file, sorted by rule name), not kept as a hand-written list. DOC-1 already fails
  when a registered rule has no doc or a doc names no rule, so the sidebar can't miss a rule or list
  anything else. Generating it rather than testing a written list is the session's call: a root
  test can't import the VitePress config without VitePress, which SITE-2 keeps out of the root.

### The rule doc links

- **LINK-1** Every rule's `meta.docs.url` is `https://dabay6.github.io/eslint-config/rules/<rule>`.
  Replaces DOC-6. It is still set in one place, in `src/rules/helpers/with-docs-url.ts` (DOC-7).
- **LINK-2** The `@see` links in `src/types/rule-options.generated.ts` follow, by running
  `npm run build` then `npm run typegen` (typegen reads the built package), not by hand.

### The README

- **README-1** `README.md` keeps a short introduction: what the package is, the install command
  (SITE-6), the minimal preset one-liner, and a prominent link to the site's Guide and Rules. It
  stays readable as the npm and GitHub page. Everything else in it moves under GUIDE-1.
- **README-2** The README carries no rules table, no test-file exemptions list and no per-option
  sections, so nothing in it can disagree with the site.

### Checks

- **CHECK-1** The checks `__tests__/rule-docs.test.ts` makes on the README today move with the
  content to the site's pages, matching the link form of RULES-4: the rules-table checks (DOC-5,
  DOC-8, DOC-8a) read `site/rules/index.md`; the test-file exemptions check (DOC-4) reads
  `site/guide/test-file-exemptions.md`; the config-inspector check (DOC-9) reads
  `site/guide/config-inspector.md`; and the no-rule-notes check (DOC-3: no `### Rule notes` heading,
  the README's old home for per-rule prose) reads every page under `site/guide/` and the README. No
  check is dropped. The check that every rule has a doc and every doc names a rule (DOC-1) stays as it is.
- **CHECK-2** `__tests__/rule-docs-url.test.ts` expects the LINK-1 URL. Replaces the URL in DOC-8.
- **CHECK-2a** A test fails when the README has a `## Custom rules`, `### Test-file exemptions` or
  `## Per-consumer configuration` heading again, so README-2 holds.
- **CHECK-2b** A test fails when `site/guide/import-paths.md` is missing, since a rule doc links to
  its page by absolute URL (RULES-1), which CHECK-4 doesn't check.
- **CHECK-4** The site's build fails on a link to a page that doesn't exist, so a moved guide page or
  a renamed rule can't leave a broken link (VitePress does this by default; it is not turned off). It
  does not check `#anchors` within a page: the README's in-page anchor links that become links between
  guide pages are checked by the GUIDE-1 checklist instead.
- **CHECK-5** The site's own build output and cache (`site/.vitepress/dist` and
  `site/.vitepress/cache`) are listed in the root `.gitignore` and ignored by ESLint (`eslint .`
  lints the whole tree apart from its ignores in `eslint.config.mjs`). The whole `site/` folder is
  added to the ignores in `eslint.config.mjs`, with the reason written next to it: the repository's
  preset is type-aware against the root `tsconfig.json`, which doesn't include `site/`, and its
  `import-x/no-unresolved` would fail on `vitepress`, which the lint job doesn't install (SITE-2).
  The site's build (CI-1) is what checks its config. Biome checks only `src/**` (`biome.json`) and cspell runs
  only on commit messages (`commitlint.config.mjs`), so neither needs a change.

### Build and deploy

- **CI-1** A new job in `.github/workflows/ci.yml` installs the site's dependencies and builds the
  site on every pull request and push to `main`. It does not need the GitHub Packages token. It is
  added to the `needs` of the aggregate `ci` job, so a failed site build (including CHECK-4) blocks
  a merge.
- **CI-2** A workflow of its own, `.github/workflows/pages.yml`, builds the site from `main` and
  publishes it to GitHub Pages on every push to `main`, and on manual dispatch. Deploying from `main`
  follows the owner's call in DOC-6 that the rule links track `main`, not a release tag; it is the
  session's call to apply it to the whole site. A push to `main` made by merging a pull request starts
  workflows normally, unlike events made with the default `GITHUB_TOKEN`.
- **CI-3** The deploy workflow sets `permissions` itself: `contents: read`, `pages: write` and
  `id-token: write`, and nothing else. It has a concurrency group with
  `cancel-in-progress: false`, so two deploys never run at once and a deploy in progress is never cut
  off.
- **CI-4** The deploy runs only from `main` (`github.ref == 'refs/heads/main'`, so a dispatch on
  another branch publishes nothing) and only when the repository is public, read from the event payload's
  `github.event.repository.private` being `false` (the builder confirms the field is present in both
  the push and the dispatch payloads). The guard applies to both triggers. While the repository is
  private the deploy is skipped, not failed, so pushes before `go-public-npm` stay green.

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
- **Deploying only on release** (a job in `release.yml` gated on release-please's
  `release_created`). Rejected (the session's call): it goes against DOC-6's owner call to track
  `main`, a docs-only fix would wait for a release that `docs:` commits don't trigger, a held release
  could leave the first deploy with a tag that has no `site/`, and a manual redeploy would rerun
  release-please.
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
- **The README pointing at a site that isn't live yet.** README-1 and SITE-6 cut the README down and
  switch its install line to public npm when this work merges, while the package still publishes to
  GitHub Packages and the site isn't deployed until `go-public-npm`. While the repository is private,
  its only readers are the owner and the owner's own projects, which already install it, so the gap
  costs nothing outside. Handled the same way as the rule links: `go-public-npm` follows this work.
- **GitHub Pages on a private repository.** It isn't available on every plan. Handled by CI-4: no
  deploy runs until the repository is public, and the first deploy follows from `go-public-npm`
  enabling Pages and making the repository public, by a manual dispatch of CI-2 or the next push
  to `main`.
- **Content lost in the README move.** Handled by GUIDE-1 (nothing cut), by the checks moving with
  the content (CHECK-1), and by the dead-link check (CHECK-4). The reviewer of the change compares the
  old README's sections against the new pages.
- **Rule doc cross-links breaking on one of the two places they are read.** Handled by RULES-3 (the
  links stay as they are on GitHub, and the site resolves them) and CHECK-4.
- **The rules sidebar falling out of step with the rules.** Handled by RULES-5: the sidebar is generated from the rule docs, which DOC-1 keeps in step with the rules.
- **Site tooling breaking the package's CI or leaking into the package.** Handled by SITE-2 (own
  folder and `package.json`, nothing in `dist/`), CI-1 (its own job) and CHECK-5.
- **ESLint on the site's files.** `eslint .` runs the repository's strict preset over the whole
  tree. Handled by CHECK-5: the `site/` folder is ignored by ESLint, with the reason, and the
  site's own build checks its config.
- **Brand illustrations not ready.** Handled by SITE-5: optional slots, text-only fallback.
- **Two deploys at once.** Handled by CI-3's concurrency group.
- **The site describing changes not yet released.** Deploying from `main` (CI-2) means a merged but
  unreleased rule or option appears on the site before it is installable. The rule links have
  tracked `main` since DOC-6, so this is the accepted trade-off; release-please cuts releases from
  `main` often enough that the gap is short.

## Left to the builder

- How the copy step of RULES-1a is written (a script run before `vitepress build` and
  `vitepress dev`, or a VitePress build hook).
- How the guide is split into pages within GUIDE-1's grouping, the page names other than its three fixed paths, and the wording of
  section introductions.
- The home page's wording and layout within SITE-4.
- Whether the site's config is TypeScript or JavaScript.
- Commit types: a change only to `site/` is committed as `docs:`, so it doesn't cut a package
  release (`release-please-config.json` has no path exclusions).
- The site's colors and logo, within the palette of `2026-11-05-brand-assets` where it exists.
