# The lint configs' brand

A family of two marks in one style: a **bonsai** for `@dabay6/eslint-config` and a **terrarium** for
`@dabay6/biome-config`. Both are made here, and `@dabay6/biome-config` receives copies of its finished
files. The images are not under the code's license; see [NOTICE.md](NOTICE.md).

The palette, the brand's rules and the file table are written here once the two logos are approved.

## What you need

Making images runs on Windows only:

- PowerShell 7 (`pwsh`);
- the Stitch CLI, Google's command-line client for Stitch: `npm install -g @google/stitch@0.12.1`, then
  run `stitch` once to sign in. It keeps an OAuth token in `~/.stitch/credentials.json`, which the scripts
  read to download each screen, and send only to `https://stitch.googleapis.com`;
- for the one-off trace of a master, `uv`, which fetches Python 3.13 and vtracer itself.

Rebuilding the logo files needs only Node, on any system.

## The Stitch projects

Two Stitch projects, shared by both packages and named in the root `.stitch.json`: **dabay6 lint configs
Drafts** (`drafts`), where every image is generated, and **dabay6 lint configs** (`project`), which holds
only approved screens. Create both by hand in Stitch's web app, signed in to the account the CLI uses, and
copy each project's id (the digits in its web address) into `.stitch.json`. Every script stops until both
ids are there.

Every screen title starts with `ESL` (eslint-config), `BIO` (biome-config) or `FAM` (an image both use),
because the scripts name each screen's output folder after its title and match promoted screens by title.

**Keep the base drafts.** Each package has three bases, which every other image is a variant of: `light`
(the light logo), `dark` (a recolor of it) and `scene` (the subject at full size with the gloved hand).
When a base is made, copy the id `generate.ps1` prints into `.stitch.json`, under
`bases.<package>.<base>`. Bases are never deleted. Any other draft may be deleted once its screen is
promoted.

## Making an image

The two light logos come from prompts alone:

```powershell
./.stitch/generate.ps1 -Kind mark -Title 'ESL LIGHT Bonsai logo' -Parts base, brand, kinds/mark, screens/esl-light
./.stitch/generate.ps1 -Kind mark -Title 'BIO LIGHT Terrarium logo' -Parts base, brand, kinds/mark, screens/bio-light
```

Every other image is a frame of `images.ps1`, made as a variant of its base:

```powershell
./.stitch/images.ps1 -Frame ESL-DARK, BIO-DARK      # then ESL-SCENE, BIO-SCENE, and the rest
```

Each run writes `.stitch/out/<slug>/` (git-ignored), where the slug is the title in lower case with each run
of other characters turned into one hyphen: `prompt.txt`, `response.json`, `screen.html`, `screen.png` and
`image.jpg`, the full-size image. A new image is a prompt file `.stitch/prompts/screens/<frame>.md` and a
line in `images.ps1`'s frames.

Running a title again overwrites its folder: the folder always holds the latest run, and only the latest
run is approved and promoted.

### When a script fails

Each script stops at the first failure and says which step failed:

- **"No drafts project id" / "No main project id":** `.stitch.json` is missing an id (above).
- **"listing the main project failed" or an authentication error:** the token has expired; run `stitch` to
  sign in again.
- **"The main project already holds …":** that title is promoted, and promoted screens are final. Use a
  version suffix, such as `ESL S1v2 …`, and delete the old screen by hand in Stitch's web app once the new
  one is promoted.
- **"Refusing to send the Stitch token to …":** Stitch returned a link on another host. Nothing was sent.
  Allowing a new host is a reviewed change to `generate.ps1`.
- **A failed download or "no image in its HTML":** the screen exists in the drafts project, and its id is in
  `response.json`. Running the script again makes a new screen; delete the stranded one by hand.

## Promoting an approved image

```powershell
./.stitch/promote.ps1 -Title 'ESL S1 Spot a rule catches a problem'
```

It uploads the screen's `screen.html` under its title, confirms it landed, and logs it to
`.stitch/out/promoted.txt`. A screen can only be promoted from the machine that generated it. Then copy its
`image.jpg` into this folder.

## Rebuilding the logo files

```bash
npm run brand         # writes each package's logo/ and icons/ from its master
npm run check:brand   # a CI step: fails when a built file differs from its master
```

Change the colors in `scripts/brand/packages.mjs`, never by editing a built file: `check:brand` fails on a
hand edit, and on a file in `logo/` or `icons/` that the build doesn't make.

## The social preview

GitHub has no API for it, so it is uploaded by hand, and only once the repository is public: GitHub hides
the **Social preview** section on a private repository that never had an image. Then:

1. Open the repository on GitHub, then **Settings**, then **General**.
2. Under **Social preview**, choose **Edit**, then **Upload an image**.
3. Pick the package's `social-preview.png` from this folder and save.
4. Check it: paste the repository's URL into a chat app or a link-preview tool.
