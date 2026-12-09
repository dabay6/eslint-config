// DISALLOWED: module -> another module's internals, written with the tsconfig alias
import { calc } from '@/billing/internal/calc.ts';

export const bad = calc();
