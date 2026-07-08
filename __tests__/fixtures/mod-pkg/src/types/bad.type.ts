// DISALLOWED: types -> a module (src/types may only import src/types)
import { rate } from '../billing/billing.ts';

export type Bad = typeof rate;
