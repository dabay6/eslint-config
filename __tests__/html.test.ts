import { describe, expect, it } from 'vitest';

import { withHtml } from '@/html.ts';

/** Find a config block by its `name`. */
const block = (configs: ReturnType<typeof withHtml>, name: string) => {
  return configs.find((c) => {
    return (c as { name?: string }).name === name;
  }) as { files?: string[]; name?: string; rules?: Record<string, unknown> } | undefined;
};

describe('withHtml', () => {
  it('emits the dabay6/html block scoped to **/*.html with the dabay6 rule set', () => {
    const htmlBlock = block(withHtml(), 'dabay6/html');

    expect(htmlBlock).toBeDefined();
    expect(htmlBlock?.files).toEqual(['**/*.html']);
    expect(htmlBlock?.rules?.['html/sort-attrs']).toBe('error');
    expect(htmlBlock?.rules?.['html/lowercase']).toBe('error');
    expect(htmlBlock?.rules?.['html/quotes']).toEqual(['error', 'double']);
    expect(htmlBlock?.rules?.['html/indent']).toEqual(['error', 2]);
    expect(htmlBlock?.rules?.['html/attrs-newline']).toEqual(['error', { ifAttrsMoreThan: 1 }]);
    expect(htmlBlock?.rules?.['html/require-button-type']).toBe('error');
  });

  it('omits the document-structure rules by default (fragment-safe)', () => {
    const htmlBlock = block(withHtml(), 'dabay6/html');

    expect(htmlBlock?.rules?.['html/require-doctype']).toBeUndefined();
    expect(htmlBlock?.rules?.['html/require-lang']).toBeUndefined();
    expect(htmlBlock?.rules?.['html/require-title']).toBeUndefined();
  });

  it('re-enables document rules on the pageFiles glob only', () => {
    const configs = withHtml({ pageFiles: ['**/*.page.html'] });
    const pages = block(configs, 'dabay6/html-pages');

    expect(pages?.files).toEqual(['**/*.page.html']);
    expect(pages?.rules?.['html/require-doctype']).toBe('error');
    expect(pages?.rules?.['html/require-lang']).toBe('error');
    expect(pages?.rules?.['html/require-title']).toBe('error');
  });

  it('omits the pages block when pageFiles is empty (default)', () => {
    expect(block(withHtml(), 'dabay6/html-pages')).toBeUndefined();
  });

  it('emits the dabay6/html-templates block with the reduced set (no structural/whitespace/language)', () => {
    const templates = block(withHtml({ templateFiles: ['src/views/**/*.ts'] }), 'dabay6/html-templates');

    expect(templates?.files).toEqual(['src/views/**/*.ts']);
    expect(templates?.rules?.['html/sort-attrs']).toBe('error');
    expect(templates?.rules?.['html/require-button-type']).toBe('error');
    // excluded from the template surface
    expect(templates?.rules?.['html/require-li-container']).toBeUndefined();
    expect(templates?.rules?.['html/indent']).toBeUndefined();
    // dropped: its autofix dedents attrs to column 0, garbling nested/interpolated
    // template literals (see html-behavior.test.ts)
    expect(templates?.rules?.['html/attrs-newline']).toBeUndefined();
    // no HTML language on the template block (TS parser handles the .ts file)
    expect((templates as { language?: string }).language).toBeUndefined();
  });

  it('omits the templates block when templateFiles is empty (default)', () => {
    expect(block(withHtml(), 'dabay6/html-templates')).toBeUndefined();
  });

  it('emits a final dabay6/overrides block scoped to html when overrides given', () => {
    const configs = withHtml({ overrides: { 'html/no-inline-styles': 'error' } });
    const ov = block(configs, 'dabay6/overrides');

    expect(ov?.files).toEqual(['**/*.html']);
    expect(ov?.rules?.['html/no-inline-styles']).toBe('error');
    expect(configs.at(-1)).toBe(ov);
  });
});
