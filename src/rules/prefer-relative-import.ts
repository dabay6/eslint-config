import type { Rule } from 'eslint';
import type { Literal } from 'estree';
import fs from 'node:fs';
import path from 'node:path';

import type { ExistsProbe } from './types/exists-probe.type.ts';
import type { PreferRelativeImportOption } from './types/prefer-relative-import-option.type.ts';

/** Module extensions probed when checking whether a resolved target exists. */
const EXTENSIONS = ['.d.ts', '.ts', '.tsx', '.mts', '.cts', '.js', '.jsx', '.mjs', '.cjs'];

/** Specifier prefixes that are never project-relative paths. */
const SKIPPED_PREFIXES = ['.', 'node:', 'data:', 'http:', 'https:', 'file:', 'bun:'];

/**
 * How long an existence probe stays cached. ESLint also runs as a long-lived
 * language server, where a permanently cached probe would mean a file created
 * after a negative check never starts being reported, and a deleted one keeps
 * being fixed toward. Expiry bounds that staleness to a few seconds while still
 * collapsing the repeated probes within a single lint pass.
 */
const EXISTS_CACHE_TTL_MS = 5000;

/** Entry count past which expired probes are dropped, bounding growth in a long-lived process. */
const EXISTS_CACHE_PRUNE_AT = 5000;

/** Cache of on-disk existence probes, keyed by candidate path. */
const existsCache = new Map<string, ExistsProbe>();

/** Normalize `target` to posix separators so paths compare cleanly on Windows. */
const toPosix = (target: string) => {
  return target.split(path.sep).join('/');
};

/** Strip a recognized module extension from `target`, leaving other dotted suffixes intact. */
const stripExtension = (target: string) => {
  const match = EXTENSIONS.find((extension) => {
    return target.endsWith(extension);
  });

  return match == null ? target : target.slice(0, -match.length);
};

/** Drop probes past their TTL. They would be recomputed anyway, so this cannot change behavior. */
const pruneExpiredProbes = (now: number) => {
  for (const [candidate, probe] of existsCache) {
    if (now - probe.checkedAt >= EXISTS_CACHE_TTL_MS) {
      existsCache.delete(candidate);
    }
  }
};

/** Whether `candidate` resolves to a real file, probing extensions and `index.*`. */
const targetExists = (candidate: string) => {
  const now = Date.now();
  const cached = existsCache.get(candidate);

  if (cached != null && now - cached.checkedAt < EXISTS_CACHE_TTL_MS) {
    return cached.found;
  }

  const found =
    isFile(candidate) ||
    EXTENSIONS.some((extension) => {
      return isFile(`${candidate}${extension}`) || isFile(`${candidate}/index${extension}`);
    });

  if (existsCache.size >= EXISTS_CACHE_PRUNE_AT) {
    pruneExpiredProbes(now);
  }

  existsCache.set(candidate, { checkedAt: now, found });

  return found;
};

/** Whether `candidate` exists and is a regular file. */
const isFile = (candidate: string) => {
  try {
    return fs.statSync(candidate).isFile();
  } catch {
    return false;
  }
};

/**
 * Resolve `specifier` through `aliases` using TypeScript's longest-prefix rule.
 * When the winning pattern lists several targets, the first that exists on disk
 * wins. Returns `undefined` when no pattern matches.
 */
const resolveAlias = (specifier: string, aliases: Record<string, string[]>) => {
  let bestTargets: string[] | undefined;
  let bestPrefixLength = -1;
  let capture = '';

  for (const [pattern, targets] of Object.entries(aliases)) {
    const star = pattern.indexOf('*');

    if (star === -1) {
      if (specifier === pattern && pattern.length > bestPrefixLength) {
        bestTargets = targets;
        bestPrefixLength = pattern.length;
        capture = '';
      }

      continue;
    }

    const prefix = pattern.slice(0, star);
    const suffix = pattern.slice(star + 1);
    const fits = specifier.length >= prefix.length + suffix.length;

    if (fits && specifier.startsWith(prefix) && specifier.endsWith(suffix) && prefix.length > bestPrefixLength) {
      bestTargets = targets;
      bestPrefixLength = prefix.length;
      capture = specifier.slice(prefix.length, specifier.length - suffix.length);
    }
  }

  if (bestTargets == null) {
    return undefined;
  }

  const candidates = bestTargets.map((target) => {
    return target.replace('*', capture);
  });

  // A single mapping is taken on faith; only a `paths` fallback list is worth
  // the stat calls to find the entry that actually resolves.
  if (candidates.length < 2) {
    return candidates[0];
  }

  return (
    candidates.find((candidate) => {
      return targetExists(candidate);
    }) ?? candidates[0]
  );
};

/**
 * Flag alias, `baseUrl`-relative, and root-relative imports whose target sits at
 * or below the importing file's own directory, where a shorter `./` specifier
 * says the same thing. Autofixes to that relative specifier; never emits `../`,
 * so it cannot conflict with `dabay6/no-relative-parent-import`.
 */
const rule: Rule.RuleModule = {
  create(context) {
    const { aliases = {}, baseUrl, rootDir } = (context.options[0] ?? {}) as PreferRelativeImportOption;
    const fromDir = path.posix.dirname(toPosix(context.filename));
    const selfPath = stripExtension(toPosix(context.filename));

    /** Resolve `specifier` to an absolute target path, or `undefined` when it is not a project path. */
    function resolveTarget(specifier: string) {
      const aliased = resolveAlias(specifier, aliases);

      if (aliased != null) {
        return aliased;
      }

      // baseUrl and root-relative forms are ambiguous with bare package names,
      // so they only count when the target is really on disk.
      if (specifier.startsWith('/') && rootDir != null) {
        const candidate = path.posix.join(rootDir, specifier);

        return targetExists(candidate) ? candidate : undefined;
      }

      if (baseUrl != null && specifier.includes('/')) {
        const candidate = path.posix.join(baseUrl, specifier);

        return targetExists(candidate) ? candidate : undefined;
      }

      return undefined;
    }

    function checkSource(source: Literal | null | undefined) {
      if (source == null || typeof source.value !== 'string') {
        return;
      }

      const specifier = source.value;
      const skip =
        specifier.length === 0 ||
        specifier.includes('?') ||
        specifier.includes('!') ||
        SKIPPED_PREFIXES.some((prefix) => {
          return specifier.startsWith(prefix);
        });

      if (skip) {
        return;
      }

      const target = resolveTarget(specifier);

      if (target == null || stripExtension(target) === selfPath) {
        return;
      }

      const relative = path.posix.relative(fromDir, target);

      if (relative.length === 0 || relative === '..' || relative.startsWith('../') || relative.startsWith('/')) {
        return;
      }

      const shortened = `./${relative}`;
      const quote = context.sourceCode.getText(source).charAt(0);

      context.report({
        data: { relative: shortened },
        fix(fixer) {
          return fixer.replaceText(source, `${quote}${shortened}${quote}`);
        },
        messageId: 'preferRelative',
        node: source,
      });
    }

    return {
      ExportAllDeclaration(node) {
        checkSource(node.source);
      },
      ExportNamedDeclaration(node) {
        checkSource(node.source);
      },
      ImportDeclaration(node) {
        checkSource(node.source);
      },
      ImportExpression(node) {
        checkSource(node.source as Literal);
      },
    };
  },
  meta: {
    docs: {
      description:
        'An alias, `baseUrl`-relative or root-relative import whose target sits at or below the directory of ' +
        'the importing file must be written as a relative `./` import',
    },
    fixable: 'code',
    messages: {
      preferRelative: 'Import resolves at or below this file — shorten it to the relative import `{{relative}}`.',
    },
    schema: [
      {
        additionalProperties: false,
        properties: {
          aliases: { additionalProperties: { items: { type: 'string' }, type: 'array' }, type: 'object' },
          baseUrl: { type: 'string' },
          rootDir: { type: 'string' },
        },
        type: 'object',
      },
    ],
    type: 'problem',
  },
};

export default rule;
