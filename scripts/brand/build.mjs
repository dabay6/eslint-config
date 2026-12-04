/**
 * Builds a package's logo colorways and favicon from its SVG master (brand-assets spec, BUILD-1,
 * BUILD-7 and BUILD-8). Each path of a master carries a `data-role`; a colorway is the same paths with
 * each role's color, and the favicon is the dark colorway on a square ground. Nothing here reads or
 * writes a file: scripts/brand.mjs does, so the output can be checked in memory.
 */

/** The width, in pixels, every logo file is drawn at. */
const LOGO_WIDTH = 1024;

/** The favicon's side, in its own units. */
const FAVICON_SIZE = 64;

/** The one-color white mark's color. */
const WHITE = '#FFFFFF';

/** Finds the viewBox of the master's root `<svg>` element. */
const VIEW_BOX_PATTERN = /<svg\b[^>]*\sviewBox="(?<box>[^"]+)"/u;

/** Finds each `<path>` element of the master, reading past a `>` inside a quoted value. */
const PATH_PATTERN = /<path\b(?:[^>"']|"[^"]*"|'[^']*')*>/gu;

/** The start and end of a path's tag, which hold no attributes. */
const PATH_TAG_ENDS = /^<path|\/?>$/gu;

/** Finds each element's opening tag, so anything but `<svg>` and `<path>` can be refused. */
const ELEMENT_PATTERN = /<(?<name>[A-Za-z][\w:-]*)\b/gu;

/** The attributes a master's path may carry (BUILD-9); the build reads all of them but `fill` and `stroke`. */
const PATH_ATTRIBUTES = new Set([
  'd',
  'data-role',
  'fill',
  'stroke',
  'stroke-linecap',
  'stroke-linejoin',
  'stroke-width',
  'transform',
]);

/** The stroke attributes a stroked path keeps, in the order the built files write them. */
const STROKE_ATTRIBUTES = Object.freeze(['stroke-width', 'stroke-linecap', 'stroke-linejoin']);

/** Finds each attribute of one element, quoted either way and with any name, so none escapes the refusal. */
const ATTRIBUTE_PATTERN = /\s(?<name>[^\s=/>]+)\s*=\s*(?<quote>["'])(?<value>.*?)\k<quote>/gsu;

/** Splits a viewBox into its four numbers. */
const VIEW_BOX_SEPARATOR = /[\s,]+/u;

/**
 * A package's mark, as the build makes it: where its files go, and each role's colors.
 *
 * @typedef {object} BrandPackage
 * @property {string} black - The one-color black mark's color: the palette's darkest.
 * @property {readonly string[]} cutouts - The roles left as holes in the one-color marks.
 * @property {Readonly<Record<string, string>>} dark - Each role's color on dark grounds.
 * @property {string} faviconGround - The favicon's ground: a palette color no dark role uses.
 * @property {number} faviconWidth - The mark's width on the 64-unit favicon, centered.
 * @property {string} folder - Its subtree under docs/brand, such as `eslint-config`.
 * @property {Readonly<Record<string, string>>} light - Each role's color on light grounds.
 * @property {string} mark - The first word of its file names, such as `bonsai`.
 */

/**
 * The area a master draws in: its viewBox.
 *
 * @typedef {object} ViewBox
 * @property {number} height - Its height.
 * @property {number} minX - Its left edge.
 * @property {number} minY - Its top edge.
 * @property {string} text - The viewBox as the master writes it.
 * @property {number} width - Its width.
 */

/**
 * A path of a master.
 *
 * @typedef {object} MarkPath
 * @property {string} color - Its own `stroke` when it has a `stroke-width`, its own `fill` otherwise: a master's
 * own colors are ignored, and a part's are the only colors it has.
 * @property {string} drawing - Its `d`.
 * @property {string} fill - Its own `fill`, or empty when it has none.
 * @property {string} role - Its `data-role`: what it draws; empty when a part's path has none.
 * @property {string} stroke - Its stroke attributes, as written, when it has a `stroke-width`; empty when it is filled.
 * @property {string} strokeColor - Its own `stroke`, or empty when it has none.
 * @property {string} transform - Its `transform`, or empty when it has none.
 */

/**
 * A master, read.
 *
 * @typedef {object} Master
 * @property {ViewBox} box - The area it draws in.
 * @property {MarkPath[]} paths - Its paths, in drawing order.
 */

/**
 * Rounds a number to six places, so the SVGs hold no floating-point noise.
 *
 * @param {number} value - The number.
 * @returns {number} It, rounded.
 */
const round = (value) => {
  return Number(value.toFixed(6));
};

/**
 * Reads an element's attributes.
 *
 * @param {string} element - The element's opening tag.
 * @returns {Map<string, string>} Each attribute's value, by its name.
 */
const attributesOf = (element) => {
  /** @type {Map<string, string>} */
  const attributes = new Map();

  for (const match of element.matchAll(ATTRIBUTE_PATTERN)) {
    attributes.set(match.groups?.name ?? '', match.groups?.value ?? '');
  }

  return attributes;
};

/**
 * A path's stroke attributes, as a built file writes them.
 *
 * @param {ReadonlyMap<string, string>} attributes - The path's attributes.
 * @returns {string} Each stroke attribute it has, with a leading space; empty when it has no `stroke-width`.
 */
const strokeOf = (attributes) => {
  if (!attributes.has('stroke-width')) {
    return '';
  }

  return STROKE_ATTRIBUTES.filter((name) => {
    return attributes.has(name);
  })
    .map((name) => {
      return ` ${name}="${attributes.get(name) ?? ''}"`;
    })
    .join('');
};

/**
 * Reads a drawing's viewBox and paths: a master's, or a part's.
 *
 * @param {string} svg - The drawing's text.
 * @param {string} noun - What the drawing is, as its errors name it: `master` or `part`.
 * @param {boolean} roles - Whether every path must have a `data-role`, as a master's must.
 * @returns {Master} Its viewBox and its paths.
 * @throws {Error} When it has no viewBox, a viewBox that isn't four numbers, an element other than `<svg>`
 * and `<path>`, no paths, or a path with no `d`, with no `data-role` when roles are required, or with an
 * attribute the build does not use.
 */
const parseDrawing = (svg, noun, roles) => {
  const text = VIEW_BOX_PATTERN.exec(svg)?.groups?.box?.trim();

  if (text === undefined) {
    throw new Error(`the ${noun} has no viewBox on its <svg> element`);
  }

  const numbers = text.split(VIEW_BOX_SEPARATOR).map(Number);

  if (
    numbers.length !== 4 ||
    numbers.some((value) => {
      return Number.isNaN(value);
    })
  ) {
    throw new Error(`the ${noun}'s viewBox "${text}" is not four numbers`);
  }

  const [minX = 0, minY = 0, width = 0, height = 0] = numbers;

  let pathTags = 0;

  for (const match of svg.matchAll(ELEMENT_PATTERN)) {
    const name = match.groups?.name ?? '';

    if (name !== 'svg' && name !== 'path') {
      throw new Error(`the ${noun} has a <${name}> element; a ${noun} holds only <path> elements`);
    }

    if (name === 'path') {
      pathTags += 1;
    }
  }

  const paths = [...svg.matchAll(PATH_PATTERN)].map((match, index) => {
    const attributes = attributesOf(match[0]);
    const rest = match[0].replace(ATTRIBUTE_PATTERN, '').replace(PATH_TAG_ENDS, '').trim();

    if (rest) {
      throw new Error(`path ${index + 1} of the ${noun} has text the build cannot read as attributes: ${rest}`);
    }

    const role = attributes.get('data-role') ?? '';
    const drawing = attributes.get('d');

    if (roles && !role) {
      throw new Error(`path ${index + 1} of the ${noun} has no data-role`);
    }

    if (!drawing) {
      throw new Error(`path ${index + 1} of the ${noun} has no d`);
    }

    for (const name of attributes.keys()) {
      if (!PATH_ATTRIBUTES.has(name)) {
        throw new Error(`path ${index + 1} of the ${noun} has the attribute ${name}, which the build does not use`);
      }
    }

    const stroke = strokeOf(attributes);
    const fill = attributes.get('fill') ?? '';
    const color = stroke ? (attributes.get('stroke') ?? '') : fill;

    return {
      color,
      drawing,
      fill,
      role,
      stroke,
      strokeColor: attributes.get('stroke') ?? '',
      transform: attributes.get('transform') ?? '',
    };
  });

  // PATH_PATTERN skips a tag whose quotes don't pair up, so a path it could not read is one it did not match.
  if (paths.length < pathTags) {
    throw new Error(`the ${noun} has a <path> element the build cannot read: one of its quotes never closes`);
  }

  if (paths.length === 0) {
    throw new Error(`the ${noun} has no paths`);
  }

  return { box: { height, minX, minY, text, width }, paths };
};

/**
 * Reads a master's viewBox and paths.
 *
 * @param {string} svg - The master's text.
 * @returns {Master} Its viewBox and its paths.
 * @throws {Error} When it has no viewBox, a viewBox that isn't four numbers, an element other than `<svg>`
 * and `<path>`, no paths, or a path with no `data-role` or `d`, or with an attribute the build does not use.
 */
export const parseMaster = (svg) => {
  return parseDrawing(svg, 'master', true);
};

/**
 * Reads a part's viewBox and paths (IMG-8c): each path carries its own one color, and only its ground has a role.
 *
 * @param {string} svg - The part's text.
 * @returns {Master} Its viewBox and its paths, its ground among them.
 * @throws {Error} When it can't be read as a master can't, a path has no color of its own, a stroked path
 * has a fill, or a filled path has a stroke, either of which the build would drop, or a path has a role other
 * than `ground`.
 */
export const parsePart = (svg) => {
  const part = parseDrawing(svg, 'part', false);

  part.paths.forEach((path, index) => {
    if (!path.color) {
      throw new Error(`path ${index + 1} of the part has no ${path.stroke ? 'stroke' : 'fill'}`);
    }

    if (path.stroke && path.fill && path.fill !== 'none') {
      throw new Error(
        `path ${index + 1} of the part has a stroke and the fill ${path.fill}; a stroked path's fill is none`
      );
    }

    if (!path.stroke && path.strokeColor && path.strokeColor !== 'none') {
      throw new Error(`path ${index + 1} of the part has a stroke but no stroke-width`);
    }

    if (path.role && path.role !== 'ground') {
      throw new Error(
        `path ${index + 1} of the part has the data-role "${path.role}"; only a part's ground has a role, "ground"`
      );
    }
  });

  return part;
};

/**
 * Checks that a package's colors and cut-outs name exactly the roles its master has (BUILD-8).
 *
 * @param {BrandPackage} brandPackage - The package.
 * @param {readonly MarkPath[]} paths - Its master's paths.
 * @throws {Error} Naming every role that has no color, and every color or cut-out naming a role the master
 * does not have.
 */
const checkRoles = (brandPackage, paths) => {
  const roles = new Set(
    paths.map((path) => {
      return path.role;
    })
  );
  /** @type {string[]} */
  const problems = [];

  for (const [name, table] of /** @type {const} */ ([
    ['light', brandPackage.light],
    ['dark', brandPackage.dark],
  ])) {
    for (const role of [...roles].toSorted()) {
      if (!Object.hasOwn(table, role)) {
        problems.push(`the ${name} colors have no color for the role "${role}"`);
      }
    }

    for (const role of Object.keys(table).toSorted()) {
      if (!roles.has(role)) {
        problems.push(`the ${name} colors name the role "${role}", which the master does not have`);
      }
    }
  }

  for (const role of brandPackage.cutouts) {
    if (!roles.has(role)) {
      problems.push(`the cut-outs name the role "${role}", which the master does not have`);
    }
  }

  if (problems.length > 0) {
    throw new Error(problems.join('; '));
  }
};

/**
 * One path, as a built file draws it: a filled path in its color, or a stroked one with its stroke in its
 * color and no fill (BUILD-9).
 *
 * @param {MarkPath} path - The path.
 * @param {string} color - Its color.
 * @param {string} indent - The spaces before it.
 * @returns {string} Its `<path>` line.
 */
export const pathLine = (path, color, indent) => {
  const transform = path.transform ? ` transform="${path.transform}"` : '';
  const paint = path.stroke ? `${path.stroke} stroke="${color}" fill="none"` : ` fill="${color}"`;

  return `${indent}<path d="${path.drawing}"${transform}${paint}/>`;
};

/**
 * The mark's paths in one colorway.
 *
 * @param {readonly MarkPath[]} paths - The master's paths.
 * @param {Readonly<Record<string, string>>} colors - Each role's color.
 * @returns {string} One `<path>` line per path.
 */
const markBody = (paths, colors) => {
  return paths
    .map((path) => {
      return pathLine(path, colors[path.role] ?? '', '  ');
    })
    .join('\n');
};

/**
 * The one-color mark: a mask, white where the mark is solid and black where a cut-out is, over one
 * rectangle of the color (BUILD-7).
 *
 * @param {Master} master - The master.
 * @param {string} color - The mark's color, or `currentColor`.
 * @param {ReadonlySet<string>} cutouts - The roles left as holes.
 * @param {string} id - The mask's id, unique to the file.
 * @returns {string} The mask and the rectangle it shapes.
 */
const monoBody = ({ box, paths }, color, cutouts, id) => {
  const area = `x="${box.minX}" y="${box.minY}" width="${box.width}" height="${box.height}"`;

  return [
    `  <defs><mask id="${id}" maskUnits="userSpaceOnUse" ${area}>`,
    `    <rect ${area} fill="black"/>`,
    ...paths.map((path) => {
      return pathLine(path, cutouts.has(path.role) ? 'black' : 'white', '    ');
    }),
    '  </mask></defs>',
    `  <rect ${area} fill="${color}" mask="url(#${id})"/>`,
  ].join('\n');
};

/**
 * A logo file: a body on the master's viewBox, drawn 1024 wide.
 *
 * @param {ViewBox} box - The master's viewBox.
 * @param {string} body - What it draws.
 * @returns {string} The SVG.
 */
const logoSvg = (box, body) => {
  const height = round((LOGO_WIDTH * box.height) / box.width);

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box.text}" width="${LOGO_WIDTH}" height="${height}">`,
    body,
    '</svg>',
    '',
  ].join('\n');
};

/**
 * The favicon: a square ground, then the dark mark scaled to its width and centered.
 *
 * @param {ViewBox} box - The master's viewBox.
 * @param {string} body - The dark mark's paths.
 * @param {string} ground - The ground's color.
 * @param {number} width - The mark's width on the favicon.
 * @returns {string} The SVG.
 */
const faviconSvg = (box, body, ground, width) => {
  const scale = round(width / box.width);
  const left = round((FAVICON_SIZE - width) / 2);
  const top = round((FAVICON_SIZE - box.height * scale) / 2);
  const size = `width="${FAVICON_SIZE}" height="${FAVICON_SIZE}"`;

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${FAVICON_SIZE} ${FAVICON_SIZE}" ${size}>`,
    `  <rect ${size} fill="${ground}"/>`,
    `  <g transform="translate(${left} ${top}) scale(${scale}) translate(${round(-box.minX)} ${round(-box.minY)})">`,
    body,
    '  </g>',
    '</svg>',
    '',
  ].join('\n');
};

/**
 * Where a package's master is.
 *
 * @param {BrandPackage} brandPackage - The package.
 * @returns {string} Its path under docs/brand.
 */
export const masterPathOf = (brandPackage) => {
  return `${brandPackage.folder}/source/${brandPackage.mark}-mark.svg`;
};

/**
 * The folders the build writes for a package, and owns: `check:brand` reads every file in them.
 *
 * @param {BrandPackage} brandPackage - The package.
 * @returns {string[]} Each folder's path under docs/brand.
 */
export const builtFoldersOf = (brandPackage) => {
  return [`${brandPackage.folder}/icons`, `${brandPackage.folder}/illustrations`, `${brandPackage.folder}/logo`];
};

/**
 * Builds a package's five logo colorways and its favicon from its master.
 *
 * @param {BrandPackage} brandPackage - The package.
 * @param {string} masterText - Its master's text.
 * @returns {Map<string, string>} Each file's SVG text, by its path under docs/brand.
 * @throws {Error} When the master can't be read, or its roles and the package's colors disagree (BUILD-8).
 */
export const buildPackage = (brandPackage, masterText) => {
  const master = parseMaster(masterText);

  checkRoles(brandPackage, master.paths);

  const { folder, mark } = brandPackage;
  const cutouts = new Set(brandPackage.cutouts);
  const dark = markBody(master.paths, brandPackage.dark);
  const logo = `${folder}/logo/${mark}-mark`;

  /**
   * One one-color logo file.
   *
   * @param {string} color - Its color.
   * @param {string} colorway - Its colorway's name, which its file name and mask id end with.
   * @returns {string} The SVG.
   */
  const mono = (color, colorway) => {
    return logoSvg(master.box, monoBody(master, color, cutouts, `${folder}-${colorway}`));
  };

  const favicon = faviconSvg(master.box, dark, brandPackage.faviconGround, brandPackage.faviconWidth);

  return new Map([
    [`${folder}/icons/favicon.svg`, favicon],
    [`${logo}-dark.svg`, logoSvg(master.box, dark)],
    [`${logo}-light.svg`, logoSvg(master.box, markBody(master.paths, brandPackage.light))],
    [`${logo}-mono-black.svg`, mono(brandPackage.black, 'mono-black')],
    [`${logo}-mono-currentcolor.svg`, mono('currentColor', 'mono-currentcolor')],
    [`${logo}-mono-white.svg`, mono(WHITE, 'mono-white')],
  ]);
};

/**
 * Checks every color the build writes for the logos, and every color each part uses, against the palette
 * (BUILD-10).
 *
 * @param {readonly string[]} palette - The palette's hex values.
 * @param {readonly BrandPackage[]} packages - The packages.
 * @param {ReadonlyMap<string, Master>} parts - Each part, by its path under docs/brand.
 * @returns {string[]} One line per color that is not in the palette; empty when every color is.
 */
export const paletteProblems = (palette, packages, parts) => {
  const known = new Set(palette);
  /** @type {string[]} */
  const problems = [];

  /**
   * Notes a color that is not in the palette.
   *
   * @param {string} color - The color.
   * @param {string} where - What uses it.
   */
  const check = (color, where) => {
    if (!known.has(color)) {
      problems.push(`${where} uses ${color}, which is not in the palette`);
    }
  };

  check(WHITE, 'the white one-color mark');

  for (const brandPackage of packages) {
    check(brandPackage.black, `the ${brandPackage.folder} black one-color mark`);
    check(brandPackage.faviconGround, `the ${brandPackage.folder} favicon ground`);

    for (const [colorway, table] of /** @type {const} */ ([
      ['light', brandPackage.light],
      ['dark', brandPackage.dark],
    ])) {
      for (const [role, color] of Object.entries(table)) {
        check(color, `the ${brandPackage.folder} ${colorway} color for the role "${role}"`);
      }
    }
  }

  for (const [name, part] of parts) {
    part.paths.forEach((path, index) => {
      if (path.color !== 'none') {
        check(path.color, `path ${index + 1} of docs/brand/${name}`);
      }
    });
  }

  return problems;
};

/**
 * Compares what the masters build with what the built folders hold (BUILD-5).
 *
 * @param {ReadonlyMap<string, string>} built - What the build made.
 * @param {ReadonlyMap<string, string>} onDisk - Every file in the built folders, by its path under docs/brand.
 * @returns {string[]} One line per problem, sorted; empty when they match.
 */
export const checkBrand = (built, onDisk) => {
  /** @type {string[]} */
  const problems = [];

  for (const [path, text] of built) {
    const found = onDisk.get(path);

    if (found === undefined) {
      problems.push(`${path}: missing; run \`npm run brand\``);
    } else if (found !== text) {
      problems.push(
        `${path}: differs from what its master builds; run \`npm run brand\` (built files are never edited by hand)`
      );
    }
  }

  for (const path of onDisk.keys()) {
    if (!built.has(path)) {
      problems.push(`${path}: not made by the build; remove it, or add it to the build`);
    }
  }

  return problems.toSorted();
};
