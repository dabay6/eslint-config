/**
 * The terrarium's roles other than its lid: a layer that leaves them all out draws the lid alone, set down beside
 * an open jar or lifted off it (IMG-8).
 *
 * @type {readonly string[]}
 */
const ALL_BUT_LID = Object.freeze(['glass', 'moss', 'leaf', 'pebble-warm', 'pebble-cream', 'rim', 'highlight']);

/**
 * The composed images (brand-assets spec, IMG-8a): each one's frame, ground and layers, laid out as the family
 * layouts in docs/brand/README.md say (IMG-8b). A transform places a logo in its master's viewBox, or a part in
 * its 1280-square one, in the image's own coordinates.
 *
 * @type {readonly import('./compose.mjs').Recipe[]}
 */
export const RECIPES = Object.freeze([
  {
    file: 'eslint-config/illustrations/hero.svg',
    ground: '#F3ECDD',
    height: 640,
    layers: [
      { kind: 'part', source: 'parts/bench.svg', transform: 'translate(122.2 -15.6) scale(0.684)' },
      { kind: 'logo', source: 'eslint-config', transform: 'translate(240 -59) scale(0.5)' },
      {
        kind: 'part',
        source: 'eslint-config/parts/shears.svg',
        transform: 'translate(815 245) rotate(25) scale(0.4) translate(-600 -640)',
      },
    ],
    width: 1280,
  },
  {
    file: 'eslint-config/illustrations/social-preview.svg',
    ground: '#F3ECDD',
    height: 640,
    layers: [{ kind: 'logo', source: 'eslint-config', transform: 'translate(-96.8 5.7) scale(0.62)' }],
    preview: {
      png: 'eslint-config/social-preview.png',
      sha256: '25b0ab74da15d756834578d9d3703a38e46e5be2df0ec102eb69c4f7b7d0fbc9',
    },
    text: { baseline: 340, left: 560, size: 56, value: '@dabay6/eslint-config' },
    width: 1280,
  },
  {
    file: 'eslint-config/illustrations/spot-rule.svg',
    ground: '#F3ECDD',
    height: 640,
    layers: [
      {
        insert: [
          { after: 'branch', part: 'eslint-config/parts/stray-branch.svg', transform: 'translate(-60 43) scale(0.62)' },
        ],
        kind: 'logo',
        source: 'eslint-config',
        transform: 'translate(-60 43) scale(0.62)',
      },
      {
        kind: 'part',
        source: 'eslint-config/parts/shears.svg',
        transform: 'translate(486 168) scale(0.21) translate(-600 -640)',
      },
    ],
    width: 640,
  },
  {
    file: 'eslint-config/illustrations/spot-autofix.svg',
    ground: '#F3ECDD',
    height: 640,
    layers: [
      {
        insert: [
          { after: 'trunk', part: 'eslint-config/parts/wire-wrapped.svg', transform: 'translate(-75 23) scale(0.64)' },
        ],
        kind: 'logo',
        source: 'eslint-config',
        transform: 'translate(-75 23) scale(0.64)',
      },
      {
        kind: 'part',
        source: 'eslint-config/parts/cutters.svg',
        transform: 'translate(520 570) rotate(-20) scale(0.22) translate(-640 -640)',
      },
    ],
    width: 640,
  },
  {
    file: 'eslint-config/illustrations/spot-presets.svg',
    ground: '#F3ECDD',
    height: 640,
    layers: [
      { kind: 'logo', source: 'eslint-config', transform: 'translate(-54 330) scale(0.28)' },
      { kind: 'logo', source: 'eslint-config', transform: 'translate(147 330) scale(0.28)' },
      { kind: 'logo', source: 'eslint-config', transform: 'translate(348 330) scale(0.28)' },
    ],
    width: 640,
  },
  {
    file: 'family/illustrations/spot-together.svg',
    ground: '#F3ECDD',
    height: 640,
    layers: [
      { kind: 'logo', source: 'eslint-config', transform: 'translate(-80 181) scale(0.42)' },
      { kind: 'logo', source: 'biome-config', transform: 'translate(214 175) scale(0.39)' },
    ],
    width: 640,
  },
  {
    file: 'eslint-config/illustrations/spot-clean.svg',
    ground: '#F3ECDD',
    height: 640,
    layers: [
      { kind: 'part', source: 'parts/bench.svg', transform: 'translate(-51 88) scale(0.58)' },
      { kind: 'logo', source: 'eslint-config', transform: 'translate(-25.5 -75) scale(0.56)' },
    ],
    width: 640,
  },
  {
    file: 'eslint-config/illustrations/spot-error.svg',
    ground: '#F3ECDD',
    height: 640,
    layers: [
      {
        kind: 'logo',
        source: 'eslint-config',
        transform: 'translate(300 600) rotate(30) scale(0.55) translate(-810 -894)',
      },
      { kind: 'part', source: 'eslint-config/parts/soil-spill.svg', transform: 'scale(0.5)' },
    ],
    width: 640,
  },
  {
    file: 'biome-config/illustrations/hero.svg',
    ground: '#F3ECDD',
    height: 640,
    layers: [
      { kind: 'part', source: 'parts/bench.svg', transform: 'translate(125 28) scale(0.68)' },
      {
        kind: 'logo',
        omit: ALL_BUT_LID,
        source: 'biome-config',
        transform: 'translate(372 429) rotate(-6) scale(0.45) translate(-640 -389)',
      },
      { kind: 'logo', omit: ['lid'], source: 'biome-config', transform: 'translate(312 -16.5) scale(0.45)' },
      {
        kind: 'part',
        source: 'biome-config/parts/mister.svg',
        transform: 'translate(690 118) rotate(-42) scale(-0.32 0.32) translate(-846 -463)',
      },
    ],
    width: 1280,
  },
  {
    file: 'biome-config/illustrations/social-preview.svg',
    ground: '#F3ECDD',
    height: 640,
    layers: [{ kind: 'logo', source: 'biome-config', transform: 'translate(-145.3 -48.8) scale(0.62)' }],
    preview: {
      png: 'biome-config/social-preview.png',
      sha256: '8e38ac9f1b94fb796a2384364aaecb701223245f9480cd261ccf884ffac208f6',
    },
    text: { baseline: 340, left: 560, size: 56, value: '@dabay6/biome-config' },
    width: 1280,
  },
  {
    file: 'biome-config/illustrations/spot-rule.svg',
    ground: '#F3ECDD',
    height: 640,
    layers: [
      {
        insert: [
          { after: 'leaf', part: 'biome-config/parts/weed.svg', transform: 'translate(-143.3 25.8) scale(0.58)' },
          {
            after: 'leaf',
            part: 'biome-config/parts/tweezers.svg',
            transform: 'translate(183.6 399.7) scale(0.3) translate(-387 -988)',
          },
        ],
        kind: 'logo',
        omit: ['lid'],
        source: 'biome-config',
        transform: 'translate(-143.3 25.8) scale(0.58)',
      },
      {
        kind: 'logo',
        omit: ALL_BUT_LID,
        source: 'biome-config',
        transform: 'translate(490 600) rotate(-6) scale(0.58) translate(-640 -389)',
      },
    ],
    width: 640,
  },
  {
    file: 'biome-config/illustrations/spot-format.svg',
    ground: '#F3ECDD',
    height: 640,
    layers: [
      {
        insert: [
          {
            after: 'pebble-cream',
            part: 'biome-config/parts/pebbles-tilted.svg',
            transform: 'translate(-143.3 25.8) scale(0.58)',
          },
          {
            after: 'pebble-cream',
            part: 'biome-config/parts/tweezers.svg',
            transform: 'translate(304.5 518.8) rotate(-46) scale(0.36) translate(-387 -988)',
          },
        ],
        kind: 'logo',
        omit: ['lid'],
        source: 'biome-config',
        transform: 'translate(-143.3 25.8) scale(0.58)',
      },
      {
        kind: 'logo',
        omit: ALL_BUT_LID,
        source: 'biome-config',
        transform: 'translate(490 600) rotate(-6) scale(0.58) translate(-640 -389)',
      },
    ],
    width: 640,
  },
  {
    file: 'biome-config/illustrations/spot-presets.svg',
    ground: '#F3ECDD',
    height: 640,
    layers: [
      { kind: 'logo', source: 'biome-config', transform: 'translate(-72.2 304.8) scale(0.28)' },
      { kind: 'logo', source: 'biome-config', transform: 'translate(140.8 304.8) scale(0.28)' },
      { kind: 'logo', source: 'biome-config', transform: 'translate(353.8 304.8) scale(0.28)' },
    ],
    width: 640,
  },
  {
    file: 'biome-config/illustrations/spot-clean.svg',
    ground: '#F3ECDD',
    height: 640,
    layers: [
      { kind: 'part', source: 'parts/bench.svg', transform: 'translate(-51 88) scale(0.58)' },
      { kind: 'logo', source: 'biome-config', transform: 'translate(-12.8 -84.8) scale(0.52)' },
    ],
    width: 640,
  },
  {
    file: 'biome-config/illustrations/spot-error.svg',
    ground: '#F3ECDD',
    height: 640,
    layers: [
      {
        insert: [
          {
            after: 'pebble-cream',
            part: 'biome-config/parts/fog.svg',
            transform: 'translate(-89.6 -33.6) scale(0.64)',
          },
        ],
        kind: 'logo',
        omit: ['lid'],
        source: 'biome-config',
        transform: 'translate(-89.6 -33.6) scale(0.64)',
      },
      {
        kind: 'logo',
        omit: ALL_BUT_LID,
        source: 'biome-config',
        transform: 'translate(-89.6 -33.6) scale(0.64) rotate(14 808 389) translate(0 -40)',
      },
    ],
    width: 640,
  },
]);
