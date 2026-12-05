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
]);
