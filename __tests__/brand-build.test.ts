import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';

import {
  buildPackage,
  builtFoldersOf,
  checkBrand,
  masterPathOf,
  paletteProblems,
  parseMaster,
  parsePart,
} from '#scripts/brand/build.mjs';
import { PACKAGES, PALETTE } from '#scripts/brand/packages.mjs';

/** A package entry for a two-role test mark: a tree, and a gap that is cut out of the one-color marks. */
const TEST_PACKAGE = {
  black: '#111111',
  cutouts: ['gap'],
  dark: { gap: '#222222', tree: '#EEEEEE' },
  faviconGround: '#333333',
  faviconWidth: 48,
  folder: 'test-config',
  light: { gap: '#444444', tree: '#555555' },
  mark: 'tree',
};

/** A master holding one path per attribute string, on the given viewBox. */
const masterOf = (paths: readonly string[], viewBox = '0 0 100 100'): string => {
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" width="1024" height="1024">`,
    ...paths.map((attributes) => {
      return `  <path ${attributes}/>`;
    }),
    '</svg>',
    '',
  ].join('\n');
};

/** The test mark's paths, as vtracer writes them, with a role added to each. */
const PATHS = [
  'data-role="tree" d="M0 0L10 10Z" transform="translate(1,2)" fill="#000000"',
  'data-role="gap" d="M5 5L6 6Z" fill="#000000"',
];

/** The test master. */
const MASTER = masterOf(PATHS);

describe('buildPackage', () => {
  const built = buildPackage(TEST_PACKAGE, MASTER);

  test('makes the five logo colorways and the favicon under the package folder', () => {
    expect(new Set(built.keys())).toEqual(
      new Set([
        'test-config/icons/favicon.svg',
        'test-config/logo/tree-mark-dark.svg',
        'test-config/logo/tree-mark-light.svg',
        'test-config/logo/tree-mark-mono-black.svg',
        'test-config/logo/tree-mark-mono-currentcolor.svg',
        'test-config/logo/tree-mark-mono-white.svg',
      ])
    );
  });

  test('colors each path by its role, on the master viewBox', () => {
    expect(built.get('test-config/logo/tree-mark-light.svg')).toBe(
      [
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="1024" height="1024">',
        '  <path d="M0 0L10 10Z" transform="translate(1,2)" fill="#555555"/>',
        '  <path d="M5 5L6 6Z" fill="#444444"/>',
        '</svg>',
        '',
      ].join('\n')
    );
    expect(built.get('test-config/logo/tree-mark-dark.svg')).toContain('fill="#EEEEEE"');
    expect(built.get('test-config/logo/tree-mark-dark.svg')).toContain('fill="#222222"');
  });

  test('keeps the master aspect ratio at 1024 wide', () => {
    const wide = buildPackage(TEST_PACKAGE, masterOf(PATHS, '0 0 200 100'));

    expect(wide.get('test-config/logo/tree-mark-light.svg')).toContain(
      'viewBox="0 0 200 100" width="1024" height="512"'
    );
  });

  test('cuts the cut-out roles out of the one-color marks, with a mask id unique to the file', () => {
    const black = built.get('test-config/logo/tree-mark-mono-black.svg') ?? '';

    expect(black).toContain(
      '<defs><mask id="test-config-mono-black" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100">'
    );
    expect(black).toContain('<path d="M0 0L10 10Z" transform="translate(1,2)" fill="white"/>');
    expect(black).toContain('<path d="M5 5L6 6Z" fill="black"/>');
    expect(black).toContain(
      '<rect x="0" y="0" width="100" height="100" fill="#111111" mask="url(#test-config-mono-black)"/>'
    );
    expect(built.get('test-config/logo/tree-mark-mono-white.svg')).toContain(
      'fill="#FFFFFF" mask="url(#test-config-mono-white)"'
    );
    expect(built.get('test-config/logo/tree-mark-mono-currentcolor.svg')).toContain(
      'fill="currentColor" mask="url(#test-config-mono-currentcolor)"'
    );
  });

  test('puts the dark mark on the favicon ground, centered at its width', () => {
    const favicon = built.get('test-config/icons/favicon.svg') ?? '';

    expect(favicon).toContain('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">');
    expect(favicon).toContain('<rect width="64" height="64" fill="#333333"/>');
    expect(favicon).toContain('<g transform="translate(8 8) scale(0.48) translate(0 0)">');
    expect(favicon).toContain('fill="#EEEEEE"');
  });
});

describe('buildPackage refuses a master and colors that disagree', () => {
  test('a path with no data-role', () => {
    expect(() => {
      return buildPackage(TEST_PACKAGE, masterOf(['d="M0 0Z"']));
    }).toThrow('path 1 of the master has no data-role');
  });

  test('a role with no color', () => {
    expect(() => {
      return buildPackage(TEST_PACKAGE, masterOf([...PATHS, 'data-role="pot" d="M1 1Z"']));
    }).toThrow('the light colors have no color for the role "pot"');
  });

  test('a color for a role the master does not have', () => {
    const extra = { ...TEST_PACKAGE, light: { ...TEST_PACKAGE.light, pot: '#666666' } };

    expect(() => {
      return buildPackage(extra, MASTER);
    }).toThrow('the light colors name the role "pot", which the master does not have');
  });

  test('a cut-out the master does not have', () => {
    expect(() => {
      return buildPackage({ ...TEST_PACKAGE, cutouts: ['pot'] }, MASTER);
    }).toThrow('the cut-outs name the role "pot", which the master does not have');
  });

  test('an element other than a path', () => {
    expect(() => {
      return buildPackage(TEST_PACKAGE, MASTER.replace('</svg>', '  <rect width="1" height="1"/>\n</svg>'));
    }).toThrow('the master has a <rect> element; a master holds only <path> elements');
  });

  test('an attribute the build does not use', () => {
    expect(() => {
      return buildPackage(TEST_PACKAGE, masterOf([PATHS[0] ?? '', 'data-role="gap" d="M5 5Z" class="x"']));
    }).toThrow('path 2 of the master has the attribute class, which the build does not use');
  });

  test('an attribute in single quotes', () => {
    expect(() => {
      return buildPackage(TEST_PACKAGE, masterOf([PATHS[0] ?? '', 'data-role="gap" d="M5 5Z" style=\'fill:red\'']));
    }).toThrow('path 2 of the master has the attribute style, which the build does not use');
  });

  test('an attribute with a prefixed name', () => {
    expect(() => {
      return buildPackage(TEST_PACKAGE, masterOf([PATHS[0] ?? '', 'data-role="gap" d="M5 5Z" xlink:href="#a"']));
    }).toThrow('path 2 of the master has the attribute xlink:href, which the build does not use');
  });

  test.each([
    ['unquoted', 'data-role="gap" d="M5 5Z" style=fill:red', 'style=fill:red'],
    ['with no value', 'data-role="gap" d="M5 5Z" hidden', 'hidden'],
    ['with no space before it', 'data-role="gap" d="M5 5Z"style="x"', 'style="x"'],
  ])('an attribute %s', (_form, attributes, rest) => {
    expect(() => {
      return buildPackage(TEST_PACKAGE, masterOf([PATHS[0] ?? '', attributes]));
    }).toThrow(`path 2 of the master has text the build cannot read as attributes: ${rest}`);
  });

  test('a path with a quote that never closes', () => {
    expect(() => {
      return buildPackage(TEST_PACKAGE, masterOf([PATHS[0] ?? '', 'data-role="gap" d="M5 5Z']));
    }).toThrow('the master has a <path> element the build cannot read: one of its quotes never closes');
  });

  test('a ">" inside a single-quoted value', () => {
    expect(() => {
      return buildPackage(TEST_PACKAGE, masterOf([PATHS[0] ?? '', 'data-role="gap" d="M5 5Z" style=\'a>b\'']));
    }).toThrow('path 2 of the master has the attribute style, which the build does not use');
  });

  test('a master with no viewBox', () => {
    expect(() => {
      return parseMaster('<svg><path data-role="tree" d="M0 0Z"/></svg>');
    }).toThrow('the master has no viewBox on its <svg> element');
  });
});

describe('stroked paths', () => {
  const stroked = buildPackage(
    {
      ...TEST_PACKAGE,
      dark: { ...TEST_PACKAGE.dark, rim: '#777777' },
      light: { ...TEST_PACKAGE.light, rim: '#888888' },
    },
    masterOf([...PATHS, 'data-role="rim" d="M1 1L9 9" stroke="#000000" stroke-width="4" stroke-linecap="round"'])
  );

  test('keeps the stroke attributes and colors the stroke, with no fill', () => {
    expect(stroked.get('test-config/logo/tree-mark-light.svg')).toContain(
      '<path d="M1 1L9 9" stroke-width="4" stroke-linecap="round" stroke="#888888" fill="none"/>'
    );
  });

  test('draws a stroked path into the one-color mask with the same stroke', () => {
    expect(stroked.get('test-config/logo/tree-mark-mono-black.svg')).toContain(
      '<path d="M1 1L9 9" stroke-width="4" stroke-linecap="round" stroke="white" fill="none"/>'
    );
  });
});

describe('parsePart', () => {
  const part = parsePart(
    masterOf([
      'data-role="ground" d="M0 0H100V100H0Z" fill="#F3ECDD"',
      'd="M1 1Z" fill="#1F2421"',
      'd="M2 2L3 3" stroke="#E0A526" stroke-width="4" fill="none"',
    ])
  );

  test('reads each path in its own color, the stroke of a stroked one, with a role only on the ground', () => {
    expect(
      part.paths.map((path) => {
        return [path.role, path.color];
      })
    ).toEqual([
      ['ground', '#F3ECDD'],
      ['', '#1F2421'],
      ['', '#E0A526'],
    ]);
  });

  test('refuses a path with no color of its own', () => {
    expect(() => {
      return parsePart(masterOf(['d="M1 1Z"']));
    }).toThrow('path 1 of the part has no fill');
  });

  test('refuses a stroked path that also has a fill, which the build would drop', () => {
    expect(() => {
      return parsePart(masterOf(['d="M1 1Z" stroke="#E0A526" stroke-width="4" fill="#1F2421"']));
    }).toThrow('path 1 of the part has a stroke and the fill #1F2421; a stroked path\'s fill is none');
  });

  test('refuses a filled path with a stroke but no stroke-width, whose stroke the build would drop', () => {
    expect(() => {
      return parsePart(masterOf(['d="M1 1Z" fill="#F3ECDD" stroke="#123456"']));
    }).toThrow('path 1 of the part has a stroke but no stroke-width');
  });

  test('refuses a path with a role other than the ground\'s', () => {
    expect(() => {
      return parsePart(masterOf(['data-role="trunk" d="M1 1Z" fill="#F3ECDD"']));
    }).toThrow('path 1 of the part has the data-role "trunk"; only a part\'s ground has a role, "ground"');
  });

  test('refuses an element other than a path, naming it a part', () => {
    expect(() => {
      return parsePart(masterOf(['d="M1 1Z" fill="#1F2421"']).replace('</svg>', '  <g/>\n</svg>'));
    }).toThrow('the part has a <g> element; a part holds only <path> elements');
  });
});

describe('paletteProblems', () => {
  const part = parsePart(
    masterOf(['d="M1 1Z" fill="#123456"', 'd="M2 2L3 3" stroke="#E0A526" stroke-width="4" fill="none"'])
  );

  test('names each color the build writes, and each part color, that is not in the palette', () => {
    expect(paletteProblems(['#E0A526'], [TEST_PACKAGE], new Map([['test-config/parts/x.svg', part]]))).toEqual([
      'the white one-color mark uses #FFFFFF, which is not in the palette',
      'the test-config black one-color mark uses #111111, which is not in the palette',
      'the test-config favicon ground uses #333333, which is not in the palette',
      'the test-config light color for the role "gap" uses #444444, which is not in the palette',
      'the test-config light color for the role "tree" uses #555555, which is not in the palette',
      'the test-config dark color for the role "gap" uses #222222, which is not in the palette',
      'the test-config dark color for the role "tree" uses #EEEEEE, which is not in the palette',
      'path 1 of docs/brand/test-config/parts/x.svg uses #123456, which is not in the palette',
    ]);
  });

  test('passes for the listed packages and every committed part', () => {
    const brand = new URL('../docs/brand/', import.meta.url);
    const folders = [
      'parts',
      ...PACKAGES.map((entry) => {
        return `${entry.folder}/parts`;
      }),
    ];
    const parts = new Map(
      folders.flatMap((folder) => {
        return readdirSync(new URL(folder, brand)).map((name) => {
          return [`${folder}/${name}`, parsePart(readFileSync(new URL(`${folder}/${name}`, brand), 'utf8'))] as const;
        });
      })
    );

    expect(parts.size).toBe(12);
    expect(paletteProblems(PALETTE, PACKAGES, parts)).toEqual([]);
  });

  test('lists the same colors as the palette table in docs/brand/README.md', () => {
    const readme = readFileSync(new URL('../docs/brand/README.md', import.meta.url), 'utf8');
    const table = readme.slice(readme.indexOf('## The palette'), readme.indexOf('## The rules'));
    const hexes = [...table.matchAll(/^\|[^|]+\| `(?<hex>#[\dA-F]{6})` \|/gmu)].map((match) => {
      return match.groups?.hex;
    });

    expect(hexes).toEqual([...PALETTE]);
  });
});

describe('checkBrand', () => {
  const built = new Map([
    ['a/logo/x.svg', 'x'],
    ['a/logo/y.svg', 'y'],
  ]);

  test('passes when the built folders hold exactly what the build makes', () => {
    expect(checkBrand(built, new Map(built))).toEqual([]);
  });

  test('names a changed file, a missing file and a stray file', () => {
    const onDisk = new Map([
      ['a/logo/x.svg', 'edited'],
      ['a/logo/z.svg', 'z'],
    ]);

    expect(checkBrand(built, onDisk)).toEqual([
      'a/logo/x.svg: differs from what its master builds; run `npm run brand` (built files are never edited by hand)',
      'a/logo/y.svg: missing; run `npm run brand`',
      'a/logo/z.svg: not made by the build; remove it, or add it to the build',
    ]);
  });
});

describe('where a package lives', () => {
  test('its master and its built folders', () => {
    expect(masterPathOf(TEST_PACKAGE)).toBe('test-config/source/tree-mark.svg');
    expect(builtFoldersOf(TEST_PACKAGE)).toEqual([
      'test-config/icons',
      'test-config/illustrations',
      'test-config/logo',
    ]);
  });

  test('the bonsai and the terrarium are listed', () => {
    expect(
      PACKAGES.map((entry) => {
        return `${entry.folder}/${entry.mark}`;
      })
    ).toEqual(['eslint-config/bonsai', 'biome-config/terrarium']);
  });
});
