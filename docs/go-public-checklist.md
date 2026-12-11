# Launch checklist: going public on npm

<!-- cspell:words EOTP unmarshalling packument -->

Run these in order, once. Merging the go-public pull request is the launch. The first npm version
is published by hand, because npm sets up a trusted publisher from a package's settings page, so
the package has to exist first. Every release after that publishes from CI through trusted
publishing, with no npm token.

## 1. biome-config is on npm

```sh
npm view @dabay6/biome-config@1.3.0 version --@dabay6:registry=https://registry.npmjs.org/
```

It must print `1.3.0`, the version the branch pins. CI installs it from npm, so the pull request
can't go green without it.
Pass the scope's registry, not `--registry`: a user `.npmrc` that maps `@dabay6` to GitHub Packages
overrides `--registry` for scoped packages, and the check would then ask GitHub instead.

The go-public branch already resolves `@dabay6/biome-config` 1.3.0 from npmjs in
`package-lock.json` (the plan's Task 2), so this step only confirms it's still published.

## 2. Merge the go-public pull request

Merge it only once the pre-merge scan is done: the owner has read the write-up, every real secret
is revoked, and every hit chosen for removal is gone. Merge with a merge commit, as this
repository does, so its `feat:` commit reaches `main` as written. release-please then opens a
release pull request for the next minor version.

## 3. Merge the release pull request, then publish it by hand

Leave the `NPM_PUBLISH` repository variable unset. Merging the release pull request creates the
tag (`eslint-config-v<version>`) and the GitHub release, and CI skips the publish.

You need to be a member of the `dabay6` organization on npmjs, with publish rights and two-factor
authentication on.

```sh
git fetch --tags
git checkout eslint-config-v<version>
npm ci
npm run build
npm run check:dist
npm login --registry=https://registry.npmjs.org/
npm publish --dry-run --@dabay6:registry=https://registry.npmjs.org/
```

Check the dry run before anything else:

- it says it is publishing to `https://registry.npmjs.org/`;
- the name is `@dabay6/eslint-config`, the version is the release's, and the access is public;
- the file list holds only `dist/` and the files npm always adds (`package.json`, `README.md`,
  `LICENSE`).

Pass the scope's registry on every command: a user `.npmrc` that maps `@dabay6` to GitHub Packages
overrides both `--registry` and `publishConfig` for scoped packages, and the dry run would then say
`npm.pkg.github.com`. `check:dist` needs the build first; `npm publish` rebuilds through `prepack`
anyway. Then:

```sh
npm publish --@dabay6:registry=https://registry.npmjs.org/
```

With a passkey for two-factor authentication, npm prints an `Authenticate your account at` link and
waits while you sign in the browser. It only does that in an interactive terminal: through a shell
wrapper such as a password manager's npm plugin it fails at once with `EOTP`, so call npm directly
(`command npm ...`). npm may also leave an untagged `0.0.0-stage` placeholder version from staged
publishing; it is harmless.

`prepack` builds `dist` first. This one version has no provenance, because it isn't published from
CI. Every later one has it.

## 4. Make the repository public

Do this straight after step 3. Until then, the npm page's homepage, bugs and repository links don't
open for anyone else.

1. Settings, General, Danger Zone: change the visibility to public.
2. Settings, Pages: set the source to GitHub Actions.
3. Actions, `pages`: run the workflow by hand for the first deploy, and check
   <https://dabay6.github.io/eslint-config/> loads.

## 5. Add the trusted publisher when the next release is ready

Wait until the next release pull request is open and ready to merge. release-please opens one after
the next `feat` or `fix` commit reaches `main`. Then, in one sitting:

1. On npmjs, open `@dabay6/eslint-config`, Settings, and add a trusted publisher for GitHub Actions:
   organization `dabay6`, repository `eslint-config`, workflow filename `release.yml`, no
   environment. Every field is case-sensitive, and npm doesn't check them when you save.
2. In the repository, Settings, Secrets and variables, Actions, Variables: add `NPM_PUBLISH` with
   the value `true`.
3. Merge the release pull request.

Do all three within two days. npm expires a new trusted-publisher configuration that hasn't
published within two days, and an expired one can't be edited: delete it and add it again.

## 6. Check the first CI publish, then lock out tokens

The release's `publish` job should pass, and the npm page should show the new version with a
provenance badge. Then, on npmjs, set the package's publishing access to require two-factor
authentication and disallow tokens. That setting blocks token publishing only. Trusted publishing
keeps working.

If the publish job fails:

- check the trusted publisher's fields against step 5, and that `repository.url` in `package.json`
  still points at `github.com/dabay6/eslint-config`;
- fix it on npmjs, and re-run the failed `publish` job from the Actions tab;
- if that can't be done in time, publish that tag by hand as in step 3.

## 7. Deprecate the GitHub Packages versions

Skipped at launch (2026-12-10): GitHub Packages doesn't support `npm deprecate`. With a token that
can write the package, it answers `400 Bad Request ... unmarshalling packument failed: version.ID
cannot be empty`, and nothing changes. Don't delete anything on GitHub Packages, because existing
lock files still resolve those versions.
