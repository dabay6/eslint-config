import { describe, expect, test } from 'vitest';

import { parseMaster, parsePart } from '#scripts/brand/build.mjs';
import { composeRecipe, previewProblems, recipePaletteProblems, sha256Of } from '#scripts/brand/compose.mjs';

/** A drawing holding one path per attribute string. */
const drawingOf = (paths: readonly string[]): string => {
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">',
    ...paths.map((attributes) => {
      return `  <path ${attributes}/>`;
    }),
    '</svg>',
  ].join('\n');
};

/** A two-role test logo: a jar, then its lid. */
const LOGO = {
  colors: { jar: '#111111', lid: '#222222' },
  master: parseMaster(drawingOf(['data-role="jar" d="M1 1Z"', 'data-role="lid" d="M2 2Z"'])),
};

/** A test part with a ground, which the build leaves out. */
const PART = parsePart(drawingOf(['data-role="ground" d="M0 0Z" fill="#F3ECDD"', 'd="M3 3Z" fill="#333333"']));

/** What the test recipes draw from. */
const SOURCES = {
  logos: new Map([['test-config', LOGO]]),
  parts: new Map([['parts/tool.svg', PART]]),
};

/** A test recipe: the logo, then the part. */
const RECIPE = {
  file: 'test-config/illustrations/scene.svg',
  ground: '#F3ECDD',
  height: 50,
  layers: [
    { kind: 'logo', source: 'test-config', transform: 'scale(0.5)' },
    { kind: 'part', source: 'parts/tool.svg', transform: 'translate(10 0)' },
  ],
  width: 100,
} as const;

describe('composeRecipe', () => {
  test('draws the ground, then each layer in a group with its transform, the part without its ground', () => {
    expect(composeRecipe(RECIPE, SOURCES)).toBe(
      [
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 50" width="100" height="50">',
        '  <rect width="100" height="50" fill="#F3ECDD"/>',
        '  <g transform="scale(0.5)">',
        '    <path d="M1 1Z" fill="#111111"/>',
        '    <path d="M2 2Z" fill="#222222"/>',
        '  </g>',
        '  <g transform="translate(10 0)">',
        '    <path d="M3 3Z" fill="#333333"/>',
        '  </g>',
        '</svg>',
        '',
      ].join('\n')
    );
  });

  test('leaves out a role, and draws a part after a role, between the logo layers', () => {
    const svg = composeRecipe(
      {
        ...RECIPE,
        layers: [
          {
            insert: [{ after: 'jar', part: 'parts/tool.svg', transform: 'rotate(5)' }],
            kind: 'logo',
            omit: ['lid'],
            source: 'test-config',
            transform: 'scale(0.5)',
          },
        ],
      },
      SOURCES
    );

    expect(svg).toContain(
      [
        '  <g transform="scale(0.5)">',
        '    <path d="M1 1Z" fill="#111111"/>',
        '  </g>',
        '  <g transform="rotate(5)">',
        '    <path d="M3 3Z" fill="#333333"/>',
        '  </g>',
        '</svg>',
      ].join('\n')
    );
    expect(svg).not.toContain('#222222');
  });

  test('writes a social preview text as one escaped <text> line in Charcoal', () => {
    const text = { baseline: 340, left: 560, size: 56, value: 'a & <b>' };

    expect(composeRecipe({ ...RECIPE, text }, SOURCES)).toContain(
      [
        '  <text x="560" y="340"',
        'font-family=\'"Segoe UI", "Helvetica Neue", Arial, sans-serif\'',
        'font-size="56" font-weight="600" fill="#1F2421">a &amp; &lt;b&gt;</text>',
      ].join(' ')
    );
  });

  test.each([
    [
      'a part that is not there',
      { kind: 'part', source: 'parts/nope.svg', transform: '' },
      'there is no part parts/nope.svg',
    ],
    [
      'a package that is not there',
      { kind: 'logo', source: 'nope-config', transform: '' },
      'there is no package nope-config',
    ],
    [
      'a role the logo does not have',
      { kind: 'logo', omit: ['pot'], source: 'test-config', transform: '' },
      'the test-config logo has no role "pot"',
    ],
    [
      'a part drawn after a role the recipe leaves out',
      {
        insert: [{ after: 'lid', part: 'parts/tool.svg', transform: '' }],
        kind: 'logo',
        omit: ['lid'],
        source: 'test-config',
        transform: '',
      },
      'a part is drawn after the role "lid", which the recipe leaves out',
    ],
  ] as const)('refuses %s', (_case, layer, message) => {
    expect(() => {
      return composeRecipe({ ...RECIPE, layers: [layer] }, SOURCES);
    }).toThrow(message);
  });
});

describe('previewProblems', () => {
  const svg = composeRecipe(RECIPE, SOURCES);
  const built = new Map([[RECIPE.file, svg]]);

  test('passes when the PNG was rendered from the SVG the build makes', () => {
    const preview = { png: 'test-config/p.png', sha256: sha256Of(svg) };

    expect(previewProblems([{ ...RECIPE, preview }], built)).toEqual([]);
  });

  test('names a PNG rendered from an older SVG', () => {
    const preview = { png: 'test-config/p.png', sha256: 'old' };

    expect(previewProblems([{ ...RECIPE, preview }], built)).toEqual([
      [
        'docs/brand/test-config/p.png: rendered from an older test-config/illustrations/scene.svg;',
        'render it again (docs/brand/README.md) and record the SVG\'s new SHA-256 in its recipe',
      ].join(' '),
    ]);
  });
});

describe('recipePaletteProblems', () => {
  test('names a ground or a text color that is not in the palette', () => {
    const text = { baseline: 0, left: 0, size: 1, value: 'x' };

    expect(recipePaletteProblems(['#ABCDEF'], [{ ...RECIPE, text }])).toEqual([
      'the ground of test-config/illustrations/scene.svg uses #F3ECDD, which is not in the palette',
      'the text of test-config/illustrations/scene.svg uses #1F2421, which is not in the palette',
    ]);
  });
});

