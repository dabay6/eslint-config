import type { InitValue } from '@/rules/types/init-value.type.ts';

/**
 * Minimal shape for nodes that may have an `init` (VariableDeclarator)
 * or `value` (PropertyDefinition class field) at rule runtime.
 */
export type InitNode = { init?: InitValue | null; value?: InitValue | null };
