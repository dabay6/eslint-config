/*!
 * dabay6/no-import-node-modules-by-path is ported from the no-import-node-modules-by-path rule of eslint-plugin-antfu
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

/**
 * Disallow importing a package by a path through `node_modules`, relative or absolute. Such a path
 * depends on where the package manager put the package; import it by its package name instead.
 */
const rule: Rule.RuleModule = {
  create(context) {
    return moduleSpecifierVisitors((source, specifier) => {
      if (specifier.includes('/node_modules/')) {
        context.report({ data: { specifier }, messageId: 'noImportNodeModulesByPath', node: source });
      }
    });
  },
  meta: {
    docs: {
      description: 'Do not import a package by a path through `node_modules`; import it by its package name',
    },
    messages: {
      noImportNodeModulesByPath:
        'Do not import by a path through `node_modules`: `{{specifier}}`. Import the package by its name instead.',
    },
    schema: [],
    type: 'problem',
  },
};

export default rule;
