<!-- BEGIN hsp-dev-os generated — do not edit; managed by hsp-dev-os apply -->
> Auto-generated from `rules/*.md` in hsp-dev-os. Edit those, not this block.
> Run `hsp-dev-os apply` to regenerate.

## When principles conflict

The principles above are not independent — they pull against each other. "Simplicity first" and
"surgical changes" disagree the moment the simplest version of a change is not the smallest one.
When two conflict, prefer them in this order:

**testability → readability → consistency → simplicity → reversibility**

Read it as: prefer the option that is easier to test; if they test equally, prefer the one easier to
read; and so on down. A later principle never overrides an earlier one — a simpler design that
cannot be tested loses to a slightly larger one that can.

Reversibility is last because it is a tiebreaker, not a goal: it decides between options that are
otherwise equal, and is not a reason to leave something harder to test or read.

---

## Roadmap

Deferred and planned work is tracked as **GitHub issues**, never a file. There
is no `roadmap.md`/`future.md`. The issue tracker *is* the roadmap; each managed
repo's tracker is its own roadmap.

Every roadmap issue carries **exactly one `priority:` label and one `type:`
label**:

- **priority:** `priority:next` (actively next) · `priority:soon` (on deck) ·
  `priority:backlog` (future / maybe)
- **type:** `type:feat` · `type:fix` · `type:chore` · `type:docs` ·
  `type:question` (open design question)

**Confirm-then-file.** When a brainstorm or plan (superpowers or the
`dabay6-team-*` skills) produces deferred / out-of-scope items, do **not** write
them to a file and do **not** file them silently. Instead:

1. Present the deferred items as a list, each with a proposed `priority` and
   `type`.
2. On the user's approval, file each as an issue via
   `hsp-dev-os roadmap add --title "…" --body "…" --priority <p> --type <t>`.

The body should carry the item's context (why it's deferred, open questions,
spec cross-references). The `/dabay6-roadmap` skill is the manual entry point for
adding a single item. `hsp-dev-os roadmap list` renders the current roadmap;
`hsp-dev-os roadmap labels sync` provisions the canonical labels in a repo
(`hsp-dev-os doctor` also flags/fixes missing labels).

---

# Commit messages — Conventional Commits

All commits in dabay6 repos follow the Conventional Commits format: `type(scope): description`. Each commit represents one logical change.

### Type reference

| Commit Type | Title                    | Description                                                                                                 |
| ----------- | ------------------------ | ----------------------------------------------------------------------------------------------------------- |
| `feat`      | Features                 | A new feature                                                                                               |
| `fix`       | Bug Fixes                | A bug fix                                                                                                   |
| `docs`      | Documentation            | Documentation only changes                                                                                  |
| `style`     | Styles                   | Changes that do not affect the meaning of the code (white-space, formatting, missing semicolons, etc)       |
| `refactor`  | Code Refactoring         | A code change that neither fixes a bug nor adds a feature                                                   |
| `perf`      | Performance Improvements | A code change that improves performance                                                                     |
| `test`      | Tests                    | Adding missing tests or correcting existing tests                                                           |
| `build`     | Builds                   | Changes that affect the build system or external dependencies (example scopes: gulp, broccoli, npm)         |
| `ci`        | Continuous Integration   | Changes to our CI configuration files and scripts (example scopes: Travis, Circle, BrowserStack, SauceLabs) |
| `chore`     | Chores                   | Other changes that don't modify src or test files                                                           |
| `revert`    | Reverts                  | Reverts a previous commit                                                                                   |

Use `fix` only for bug fixes — not cleanup or refactoring. If a file is renamed or moved without significant changes to the underlying logic, classify the commit as `refactor` (e.g. `refactor: rename UserService to CustomerService`).

### Subject

- Use imperative mood: `add feature`, not `added feature`.
- Do not start with ALLCAPS or PascalCase (e.g. avoid `ADD feature` or `AddFeature`).
- Don't end with a period.
- Aim for 50–60 characters; 72 is the hard limit (not including the `type(scope):` prefix).
- Do not reference file names, paths, or function names in the subject.
- Use standard English words; avoid uncommon abbreviations or invented shorthand.

### Scope

- Include scope when relevant. Scope is always lowercase and kebab-case.
- If a change spans multiple scopes, pick the most relevant one or omit the scope entirely.
- Each project documents its own canonical scope list (typical examples: `api`, `core`, `ui`, `hooks`, `types`, plus project-specific surface names) in its own CLAUDE.md.

### Body

- Only include a body if the subject alone doesn't fully convey the intent or context of the change.
- Wrap body text at 72 characters.
- Explain *what* changed and *why*, not *how* the implementation works.
- Use imperative mood in body bullets, consistent with the subject.
- Use bullet points (`*`) for clarity.

### Footer

- Only add a footer for breaking changes or issue references.
- Reference issues as: `Closes #123` or `Refs #456`.
- Do not use the `!` suffix or `BREAKING CHANGE` footer unless explicitly instructed.

---

# Code Review Instructions

Focus review comments on the modified code in the target diff and on substantive problems.

## Diff scope

- Comment only on the code this pull request actually changes (the target diff). Do not provide feedback or flag issues on surrounding, unchanged code blocks.
- You MAY pull in broader repository or tool context to *understand* a change, but only *review*, and only comment on, the lines the diff modifies.
- When re-reviewing after a new push, prioritize the newly changed lines and avoid repeating comments you already made on unchanged code.

## By file type

- **Planning documents** (`docs/plans/**`, `docs/specs/**`, `docs/research/**`) are point-in-time historical records, **not** specifications of the shipped code. Do **not** comment on their wording, formatting, or any divergence between a plan/spec and the code that shipped — specs are tweaked while planning and code is tweaked during review, and neither requires updating the plan. Comment **only** when a statement is factually misleading to someone implementing from it, or describes unsafe behavior.
- **Operational instruction files** (`skills/**`, `agents/**`, `hooks/**`) express shipped behavior as instructions. Review them for **substance** — does an instruction describe unsafe or incorrect behavior? — not for wording, phrasing, or style.
- **Code** (everything else) — review normally.

A comment is worth making only if it identifies behavior that is wrong, unsafe, or would mislead someone acting on it. Do not comment on wording, phrasing, formatting, "could be more explicit," or plan/spec-vs-code synchronization.

---

## JSDoc

Every function, type, Zod schema, constant, and exported variable carries JSDoc — whether exported or internal. The bar applies to trivial helpers too: a one-line `sum(a, b)` still gets a JSDoc block, even if the summary is a single sentence. Brevity comes from concise summaries, not from skipping the doc.

### General Rules

- Every JSDoc block must have a description summary as the first line.
- Use full TSDoc-compatible tags — VS Code IntelliSense and `{@link}` are the target renderers.
- Descriptions should explain *why* or *what*, not restate the type signature.
- Trivial functions still get JSDoc. Keep the summary short and skip `@param`/`@returns` if the names and types are already self-documenting — but the block must be present.

### Functions

```ts
/**
 * Formats a date value into a localized display string.
 *
 * @param date - The date to format
 * @param locale - BCP 47 locale string, defaults to 'en-US'
 * @returns A formatted date string e.g. "January 1, 2025"
 * @throws {RangeError} If the date value is invalid
 *
 * @example
 * ```ts
 * formatDisplayDate(new Date('2025-01-01')); // "January 1, 2025"
 * formatDisplayDate(new Date('2025-01-01'), 'en-GB'); // "1 January 2025"
 * ```
 */
export const formatDisplayDate = (date: Date, locale = 'en-US'): string => { ... };
```

### Types

```ts
/**
 * Represents the display state of a user card.
 *
 * @see {@link UserCard} for the component that consumes this type
 */
export type UserCardStatus = {
  /** Whether the user account is currently active. */
  isActive: boolean;
  /** ISO 8601 timestamp of the user's last activity. */
  lastSeen: string;
};
```

### Zod Schemas

```ts
/**
 * Validation schema for the user card form.
 *
 * @see {@link UserCardFormData} for the inferred TypeScript type
 */
export const UserCardFormSchema = z.object({ ... });

/**
 * Inferred TypeScript type from {@link UserCardFormSchema}.
 */
export type UserCardFormData = z.infer<typeof UserCardFormSchema>;
```

### Constants

```ts
/**
 * Maximum number of characters allowed in a display name.
 */
export const MAX_DISPLAY_NAME_LENGTH = 50;
```

### Tags Reference

| Tag | Usage |
|---|---|
| `@param name - description` | Document each parameter |
| `@returns description` | Document the return value |
| `@throws {ErrorType} description` | Document thrown errors |
| `@example` | Code example in a fenced ` ```ts ``` ` or ` ```tsx ``` ` block |
| `@see {@link Symbol}` | Link to a related type, function, or component |
| `@deprecated description` | Mark as deprecated with migration guidance |
| `@internal` | Mark as not part of the public API |
| `@defaultValue value` | Document default parameter or prop values |

### What Not to Do

- Do not restate the type signature in prose — `@param name - The name string` adds nothing if the type already says `string`.
- Do not leave `@example` blocks with pseudocode — examples must be valid TypeScript or TSX.
- Do not skip JSDoc on internal helpers because they "feel obvious." If the helper exists, it carries a doc.
<!-- END hsp-dev-os generated -->
