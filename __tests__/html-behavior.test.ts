import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';

import { withArchitecture } from '@/architecture.ts';
import { withBase } from '@/base.ts';
import { withHtml } from '@/html.ts';
import { withInk } from '@/ink.ts';
import { withModularity } from '@/modularity.ts';
import { withPreact } from '@/preact.ts';
import { withReact } from '@/react.ts';
import { withTailwind } from '@/tailwind.ts';
import { withTypescript } from '@/typescript.ts';
import { withVue } from '@/vue.ts';

/** Build an ESLint instance from a withHtml config. */
const makeEslint = (options?: Parameters<typeof withHtml>[0]) => {
  return new ESLint({
    overrideConfig: withHtml(options) as ESLint.Options['overrideConfig'],
    overrideConfigFile: true,
  });
};

/** Lint one HTML string as a .html file; return its messages. */
const lintHtml = async (eslint: ESLint, code: string) => {
  const [result] = await eslint.lintText(code, { filePath: 'fragment.html' });

  return result.messages;
};

describe('withHtml behavior', () => {
  it('lints a clean htmx fragment with no errors (fragment-safe, hx-* allowed)', async () => {
    // Attribute order must satisfy sort-attrs (priority id,type,class,style then
    // alphabetical): id, class, then alphabetical hx-get, hx-on:click.
    const code = [
      '<div',
      '  id="rows"',
      '  class="card"',
      '  hx-get="/rows"',
      '  hx-on:click="doThing()"',
      '>',
      '  <button type="button">Load</button>',
      '</div>',
      '',
    ].join('\n');

    const messages = await lintHtml(makeEslint(), code);

    expect(messages).toEqual([]);
  });

  it('flags multiple attributes on one line (attrs-newline)', async () => {
    const messages = await lintHtml(makeEslint(), '<div id="a" class="b" hx-get="/x"></div>\n');

    expect(messages.some((m) => { return m.ruleId === 'html/attrs-newline' })).toBe(true);
  });

  it('does not require a doctype on a fragment by default', async () => {
    const messages = await lintHtml(makeEslint(), '<span>hi</span>\n');

    expect(messages.some((m) => { return m.ruleId === 'html/require-doctype' })).toBe(false);
  });

  it('requires a doctype on a page template when pageFiles matches', async () => {
    const eslint = new ESLint({
      overrideConfig: withHtml({ pageFiles: ['**/*.page.html'] }) as ESLint.Options['overrideConfig'],
      overrideConfigFile: true,
    });
    const [result] = await eslint.lintText('<html><body>x</body></html>\n', {
      filePath: 'home.page.html',
    });

    expect(result.messages.some((m) => { return m.ruleId === 'html/require-doctype' })).toBe(true);
  });

  it('applies document rules on a pageFiles glob that does not overlap **/*.html (self-contained block)', async () => {
    const eslint = new ESLint({
      overrideConfig: withHtml({ pageFiles: ['**/*.page.htm'] }) as ESLint.Options['overrideConfig'],
      overrideConfigFile: true,
    });
    // `.htm` is NOT matched by the dabay6/html block (**/*.html), so the pages block
    // must carry its own language + plugin; otherwise html/* rules would error out.
    const [result] = await eslint.lintText('<html><body>x</body></html>\n', { filePath: 'home.page.htm' });

    expect(result.messages.some((m) => { return m.ruleId === 'html/require-doctype' })).toBe(true);
    expect(result.messages.some((m) => { return m.fatal })).toBe(false);
  });

  it('lints html`` template literals via templateFiles without a require-li-container false positive', async () => {
    const eslint = new ESLint({
      overrideConfig: withHtml({ templateFiles: ['**/*.ts'] }) as ESLint.Options['overrideConfig'],
      overrideConfigFile: true,
    });
    // The taskList example, type-free so ESLint's default parser handles it; the
    // point is the nested html`` in .map() and the interpolated attr/children.
    const code = [
      'const taskList = (tasks) => html`',
      '  <ul id="task-list">',
      '    ${tasks.map((t) => html`',
      '      <li>',
      '        <a hx-get="/tasks/${t.id}" hx-target="#detail">${t.name}</a>',
      '        <p>${t.description}</p>',
      '      </li>`)}',
      '  </ul>`;',
      '',
    ].join('\n');
    const [result] = await eslint.lintText(code, { filePath: 'views/tasks.ts' });

    // The detached <li> lives in a different template literal from its <ul>;
    // require-li-container is excluded from the template surface, so it must NOT fire.
    expect(result.messages.some((m) => { return m.ruleId === 'html/require-li-container' })).toBe(false);
    // No fatal parse error on the nested/interpolated template.
    expect(result.messages.some((m) => { return m.fatal })).toBe(false);
  });

  it('actively lints html`` templates: a mis-ordered attribute trips sort-attrs', async () => {
    const eslint = new ESLint({
      overrideConfig: withHtml({ templateFiles: ['**/*.ts'] }) as ESLint.Options['overrideConfig'],
      overrideConfigFile: true,
    });
    // hx-target before hx-get is not alphabetical; sort-attrs must fire — a positive
    // signal proving @html-eslint actually analyzes the template literal (a purely
    // negative assertion would pass even if the templateFiles block were a no-op).
    const code = 'const link = () => html`<a hx-target="#d" hx-get="/x">go</a>`;\n';
    const [result] = await eslint.lintText(code, { filePath: 'views/link.ts' });

    expect(result.messages.some((m) => { return m.ruleId === 'html/sort-attrs' })).toBe(true);
  });
});

describe('withHtml after another preset', () => {
  const rootDir = process.cwd();
  const presets = {
    withArchitecture: [...withTypescript(), ...withArchitecture({ rootDir })],
    withBase: withBase(),
    withInk: withInk(),
    withModularity: [...withTypescript(), ...withModularity({ rootDir })],
    withPreact: withPreact(),
    withReact: withReact(),
    withTailwind: [...withReact(), ...withTailwind()],
    withTypescript: withTypescript(),
    withVue: withVue(),
  };

  /** Build an ESLint instance from a preset with withHtml spread after it, as the guide shows. */
  const makeCombined = (preset: ReturnType<typeof withBase>, options?: Parameters<typeof withHtml>[0]) => {
    return new ESLint({
      overrideConfig: [...preset, ...withHtml(options)] as ESLint.Options['overrideConfig'],
      overrideConfigFile: true,
    });
  };

  it.each(Object.entries(presets))('%s: reports the same as withHtml alone', async (_name, preset) => {
    const code = '<div id="a" class="b"></div>\n<button>Go</button>\n\n\n\n<p>x</p>';
    const alone = await lintHtml(makeEslint(), code);
    const combined = await lintHtml(makeCombined(preset), code);

    expect(alone).not.toEqual([]);
    expect(combined).toEqual(alone);
  });

  it.each(Object.entries(presets))('%s: leaves only html rules on for an .html file', async (_name, preset) => {
    const config = (await makeCombined(preset).calculateConfigForFile('fragment.html')) as {
      rules: Record<string, [number, ...unknown[]]>;
    };
    const others = Object.entries(config.rules).filter(([rule, [severity]]) => {
      return severity !== 0 && !rule.startsWith('html/');
    });

    expect(others).toEqual([]);
  });

  it('lints a pageFiles glob with another extension', async () => {
    const eslint = makeCombined(withTypescript(), { pageFiles: ['**/*.page.htm'] });
    const [result] = await eslint.lintText('<html><body>x</body></html>\n', { filePath: 'home.page.htm' });

    expect(result.messages.some((m) => { return m.ruleId === 'html/require-doctype' })).toBe(true);
  });

  it('copes with a rule turned on by the overrides of the preset', async () => {
    const preset = withBase({ overrides: { 'no-var': 'error', 'unicorn/no-null': 'error' } });
    const messages = await lintHtml(makeCombined(preset), '<span>hi</span>\n');

    expect(messages).toEqual([]);
  });

  it('copes with a deprecated core rule turned on by the overrides of the preset', async () => {
    const preset = withBase({ overrides: { 'eol-last': 'error', indent: ['error', 2] } });
    const messages = await lintHtml(makeCombined(preset), '<span>hi</span>');

    expect(messages).toEqual([]);
  });

  it('keeps the rules of the preset on for a .js file', async () => {
    const eslint = makeCombined(withBase());
    const [result] = await eslint.lintText('export const list = new Array(1);\n', { filePath: 'list.js' });

    expect(result.messages.some((m) => { return m.ruleId === 'unicorn/no-new-array' })).toBe(true);
  });
});
