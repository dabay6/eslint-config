/**
 * Composes the illustrations from recipes (brand-assets spec, IMG-8 to IMG-8d, IMG-11 and BUILD-10). A recipe
 * places a package's logo, in its light colorway, and approved parts on a ground; the build copies their paths
 * inline, each layer inside a `<g>` with its `transform`, and leaves each part's ground out. Neither a logo nor a
 * part defines an `id` (each holds only paths, and a path may carry no `id`), so there is none to prefix. Nothing
 * here reads or writes a file: scripts/brand.mjs does.
 */
import { createHash } from 'node:crypto';

import { pathLine } from './build.mjs';

/** The color of a social preview's text: Charcoal (IMG-8d). */
const TEXT_COLOR = '#1F2421';

/** The font stack of a social preview's text (IMG-8d). */
const TEXT_FONT = '"Segoe UI", "Helvetica Neue", Arial, sans-serif';

/** The role of a part's ground, which the build leaves out (IMG-8a). */
const GROUND_ROLE = 'ground';

/** Finds each character a text's value must escape in SVG. */
const ESCAPED_PATTERN = /[&<>]/gu;

/** Each escaped character's entity. */
const ENTITIES = Object.freeze({ '&': '&amp;', '<': '&lt;', '>': '&gt;' });

/** What a problem with a stale social preview says to do (IMG-11). */
const RENDER_AGAIN = 'render it again (docs/brand/README.md) and record the SVG\'s new SHA-256 in its recipe';

/**
 * A part drawn after one role of a logo, between its layers (IMG-8): tweezers inside the glass, behind the rim.
 *
 * @typedef {object} InsertedPart
 * @property {string} after - The logo role it is drawn after: after that role's last path.
 * @property {string} part - The part's path under docs/brand.
 * @property {string} transform - Where it goes, in the image's own coordinates.
 */

/**
 * One layer of a recipe: a package's logo or a part, drawn in the order the recipe lists them.
 *
 * @typedef {object} Layer
 * @property {readonly InsertedPart[]} [insert] - A logo's parts drawn between its layers.
 * @property {'logo' | 'part'} kind - What it draws.
 * @property {readonly string[]} [omit] - A logo's roles left out, such as the lid of an open jar.
 * @property {string} source - The package's folder for a logo, such as `eslint-config`, or the part's path
 * under docs/brand.
 * @property {string} transform - Where it goes, in the image's own coordinates, applied to the logo's paths in
 * its master's viewBox or the part's in its own.
 */

/**
 * A social preview's one line of text: its package's name (IMG-8d).
 *
 * @typedef {object} RecipeText
 * @property {number} baseline - The y of its baseline.
 * @property {number} left - The x of its left edge.
 * @property {number} size - Its font size.
 * @property {string} value - What it says.
 */

/**
 * The PNG rendered from a recipe's image, and the SHA-256 of the SVG it was rendered from (IMG-11).
 *
 * @typedef {object} RecipePreview
 * @property {string} png - The PNG's path under docs/brand.
 * @property {string} sha256 - The SHA-256, in hex, of the built SVG the PNG was rendered from.
 */

/**
 * One composed image (IMG-8a).
 *
 * @typedef {object} Recipe
 * @property {string} file - The image's path under docs/brand.
 * @property {string} ground - Its ground's color.
 * @property {number} height - Its height.
 * @property {readonly Layer[]} layers - What it draws, in order.
 * @property {RecipePreview} [preview] - The PNG rendered from it, for a social preview.
 * @property {RecipeText} [text] - Its one line of text, for a social preview.
 * @property {number} width - Its width.
 */

/**
 * A package's logo as a recipe draws it: its master and its light colors.
 *
 * @typedef {object} RecipeLogo
 * @property {Readonly<Record<string, string>>} colors - Each role's light color.
 * @property {import('./build.mjs').Master} master - Its master.
 */

/**
 * What the recipes draw from: each package's logo, and each part.
 *
 * @typedef {object} Sources
 * @property {ReadonlyMap<string, RecipeLogo>} logos - Each package's logo, by its folder.
 * @property {ReadonlyMap<string, import('./build.mjs').Master>} parts - Each part, by its path under docs/brand.
 */

/**
 * A layer's paths inside a `<g>` with its transform.
 *
 * @param {string} transform - The layer's transform.
 * @param {readonly string[]} lines - Its `<path>` lines.
 * @returns {string[]} The group's lines; none when it draws nothing.
 */
const group = (transform, lines) => {
  if (lines.length === 0) {
    return [];
  }

  return [`  <g transform="${transform}">`, ...lines, '  </g>'];
};

/**
 * A part's paths, in its own colors, without its ground.
 *
 * @param {import('./build.mjs').Master} part - The part.
 * @returns {string[]} One `<path>` line per path.
 */
const partLines = (part) => {
  return part.paths
    .filter((path) => {
      return path.role !== GROUND_ROLE;
    })
    .map((path) => {
      return pathLine(path, path.color, '    ');
    });
};

/**
 * Finds a part a recipe names.
 *
 * @param {Sources} sources - What the recipes draw from.
 * @param {string} name - The part's path under docs/brand.
 * @returns {import('./build.mjs').Master} The part.
 * @throws {Error} When there is no such part.
 */
const partOf = (sources, name) => {
  const part = sources.parts.get(name);

  if (part === undefined) {
    throw new Error(`there is no part ${name}`);
  }

  return part;
};

/**
 * A logo layer's groups: the logo's paths in its light colors, without the roles it leaves out, split around
 * each part inserted after one of its roles.
 *
 * @param {Layer} layer - The logo layer.
 * @param {Sources} sources - What the recipes draw from.
 * @returns {string[]} Its lines.
 * @throws {Error} When the package, a left-out role or an insert's role isn't there, or a part is inserted
 * after a role the layer leaves out.
 */
const logoLines = (layer, sources) => {
  const logo = sources.logos.get(layer.source);

  if (logo === undefined) {
    throw new Error(`there is no package ${layer.source}`);
  }

  const roles = new Set(
    logo.master.paths.map((path) => {
      return path.role;
    })
  );
  const omit = new Set(layer.omit ?? []);
  const inserts = layer.insert ?? [];

  for (const role of [
    ...omit,
    ...inserts.map((insert) => {
      return insert.after;
    }),
  ]) {
    if (!roles.has(role)) {
      throw new Error(`the ${layer.source} logo has no role "${role}"`);
    }
  }

  for (const insert of inserts) {
    if (omit.has(insert.after)) {
      throw new Error(`a part is drawn after the role "${insert.after}", which the recipe leaves out`);
    }
  }

  /** @type {string[]} */
  const lines = [];
  /** @type {string[]} */
  let pending = [];

  logo.master.paths.forEach((path, index) => {
    if (!omit.has(path.role)) {
      pending.push(pathLine(path, logo.colors[path.role] ?? '', '    '));
    }

    const last = logo.master.paths.slice(index + 1).every((next) => {
      return next.role !== path.role;
    });

    if (!last) {
      return;
    }

    const here = inserts.filter((insert) => {
      return insert.after === path.role;
    });

    if (here.length === 0) {
      return;
    }

    lines.push(...group(layer.transform, pending));
    pending = [];

    for (const insert of here) {
      lines.push(...group(insert.transform, partLines(partOf(sources, insert.part))));
    }
  });

  lines.push(...group(layer.transform, pending));

  return lines;
};

/**
 * Escapes a text's value for SVG.
 *
 * @param {string} value - The text.
 * @returns {string} It, with `&`, `<` and `>` as entities.
 */
const escape = (value) => {
  return value.replace(ESCAPED_PATTERN, (character) => {
    return ENTITIES[/** @type {keyof typeof ENTITIES} */ (character)];
  });
};

/**
 * A social preview's text, as one `<text>` line (IMG-8d).
 *
 * @param {RecipeText} text - The text.
 * @returns {string} Its line.
 */
const textLine = ({ baseline, left, size, value }) => {
  const font = `font-family='${TEXT_FONT}' font-size="${size}" font-weight="600"`;

  return `  <text x="${left}" y="${baseline}" ${font} fill="${TEXT_COLOR}">${escape(value)}</text>`;
};

/**
 * Builds one recipe's image.
 *
 * @param {Recipe} recipe - The recipe.
 * @param {Sources} sources - What the recipes draw from.
 * @returns {string} The SVG.
 * @throws {Error} When the recipe names a package, part or role that isn't there.
 */
export const composeRecipe = (recipe, sources) => {
  const { height, width } = recipe;
  const size = `width="${width}" height="${height}"`;
  const layers = recipe.layers.flatMap((layer) => {
    return layer.kind === 'logo'
      ? logoLines(layer, sources)
      : group(layer.transform, partLines(partOf(sources, layer.source)));
  });
  const text = recipe.text ? [textLine(recipe.text)] : [];

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" ${size}>`,
    `  <rect ${size} fill="${recipe.ground}"/>`,
    ...layers,
    ...text,
    '</svg>',
    '',
  ].join('\n');
};

/**
 * The SHA-256 of a text, in hex.
 *
 * @param {string} text - The text.
 * @returns {string} Its hash.
 */
export const sha256Of = (text) => {
  return createHash('sha256').update(text).digest('hex');
};

/**
 * Checks each recipe's PNG against the SVG it was rendered from (IMG-11).
 *
 * @param {readonly Recipe[]} recipes - The recipes.
 * @param {ReadonlyMap<string, string>} built - What the build made.
 * @returns {string[]} One line per PNG rendered from an SVG that has since changed.
 */
export const previewProblems = (recipes, built) => {
  return recipes.flatMap((recipe) => {
    if (recipe.preview === undefined || sha256Of(built.get(recipe.file) ?? '') === recipe.preview.sha256) {
      return [];
    }

    return [`docs/brand/${recipe.preview.png}: rendered from an older ${recipe.file}; ${RENDER_AGAIN}`];
  });
};

/**
 * Checks the colors the recipes write, each ground and each social preview's text, against the palette
 * (BUILD-10).
 *
 * @param {readonly string[]} palette - The palette's hex values.
 * @param {readonly Recipe[]} recipes - The recipes.
 * @returns {string[]} One line per color that is not in the palette; empty when every color is.
 */
export const recipePaletteProblems = (palette, recipes) => {
  const known = new Set(palette);

  return recipes.flatMap((recipe) => {
    /** @type {[string, string][]} */
    const colors = [[recipe.ground, `the ground of ${recipe.file}`]];

    if (recipe.text) {
      colors.push([TEXT_COLOR, `the text of ${recipe.file}`]);
    }

    return colors
      .filter(([color]) => {
        return !known.has(color);
      })
      .map(([color, where]) => {
        return `${where} uses ${color}, which is not in the palette`;
      });
  });
};
