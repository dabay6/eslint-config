/*!
 * dabay6/no-import-dist is ported from the no-import-dist rule of eslint-plugin-antfu
 * (https://github.com/antfu/eslint-plugin-antfu), commit dd881422981abf6257cf4b57eab6af0954523476.
 *
 * MIT License
 *
 * Copyright (c) 2021-PRESENT Anthony Fu <https://github.com/antfu>
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */
import type { Rule } from 'eslint';

import { moduleSpecifierVisitors } from './helpers/module-specifiers.ts';

/** A `dist` path segment: `/dist` followed by `/` or the end of the specifier. */
const DIST_SEGMENT = /\/dist(?:\/|$)/;

/**
 * Whether a specifier points into a local `dist` folder: exactly `dist`, or a specifier starting with
 * `.` that has a `dist` path segment. Package, absolute and alias specifiers are left alone.
 *
 * @param specifier - The module specifier
 * @returns True when it points into a local `dist` folder
 */
const isLocalDist = (specifier: string): boolean => {
  return specifier === 'dist' || (specifier.startsWith('.') && DIST_SEGMENT.test(specifier));
};

/**
 * Disallow importing from a local `dist` folder. Build output is generated, may be stale or missing,
 * and ties the importing file to how the project is built; import the source instead.
 */
const rule: Rule.RuleModule = {
  create(context) {
    return moduleSpecifierVisitors((source, specifier) => {
      if (isLocalDist(specifier)) {
        context.report({ data: { specifier }, messageId: 'noImportDist', node: source });
      }
    });
  },
  meta: {
    docs: {
      description: 'Disallow importing from a local `dist` folder (`./dist`, `../dist/x`); import the source instead',
    },
    messages: {
      noImportDist: 'Do not import from a local `dist` folder: `{{specifier}}`. Import the source instead.',
    },
    schema: [],
    type: 'problem',
  },
};

export default rule;
