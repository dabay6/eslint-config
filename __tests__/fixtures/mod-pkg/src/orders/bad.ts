// DISALLOWED: module -> another module's internals
import { calc } from '../billing/internal/calc.ts';

export const bad = calc();
