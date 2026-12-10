// Allowed: module -> another module's public root, written with the alias
import { rate } from '@/billing/billing.ts';

export const total = rate;
