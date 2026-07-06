import type { Accessibility } from '@/rules/types/accessibility.type.ts';

/**
 * Minimal shape for nodes that may carry a TypeScript accessibility modifier
 * (e.g. `private`, `protected`, `public`) at rule runtime.
 */
export type AccessibilityNode = { accessibility?: Accessibility };
