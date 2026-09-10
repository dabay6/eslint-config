import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';

import { withHtml } from '@/html.ts';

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
