/**
 * The packages whose marks the brand build makes (brand-assets spec, BUILD-1 and FAM-3a), one entry each,
 * with a color for every role of its master in both colorways. The light colors are the approved light
 * drawing's, and the dark colors the dark drawing's (IMG-10), in `docs/brand/<folder>/drawings/`.
 *
 * @type {readonly import('./build.mjs').BrandPackage[]}
 */
export const PACKAGES = Object.freeze([
  {
    black: '#1F2421',
    cutouts: [],
    dark: {
      branch: '#F3ECDD',
      foot: '#B5603C',
      moss: '#7A9A5B',
      pine: '#2F4A3A',
      pot: '#B5603C',
      rim: '#B5603C',
      soil: '#2F4A3A',
      trunk: '#F3ECDD',
    },
    faviconGround: '#1F2421',
    faviconWidth: 56,
    folder: 'eslint-config',
    light: {
      branch: '#1F2421',
      foot: '#B5603C',
      moss: '#7A9A5B',
      pine: '#2F4A3A',
      pot: '#B5603C',
      rim: '#B5603C',
      soil: '#1F2421',
      trunk: '#1F2421',
    },
    mark: 'bonsai',
  },
  {
    black: '#1F2421',
    cutouts: ['glass', 'pebble-cream', 'pebble-warm'],
    dark: {
      glass: '#3B3F3A',
      highlight: '#FFFFFF',
      leaf: '#7A9A5B',
      lid: '#F3ECDD',
      moss: '#2F4A3A',
      'pebble-cream': '#F3ECDD',
      'pebble-warm': '#B5603C',
      rim: '#F3ECDD',
    },
    faviconGround: '#1F2421',
    faviconWidth: 48,
    folder: 'biome-config',
    light: {
      glass: '#EADFCB',
      highlight: '#FFFFFF',
      leaf: '#7A9A5B',
      lid: '#1F2421',
      moss: '#2F4A3A',
      'pebble-cream': '#F3ECDD',
      'pebble-warm': '#B5603C',
      rim: '#1F2421',
    },
    mark: 'terrarium',
  },
]);
