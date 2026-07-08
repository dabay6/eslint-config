// Allowed: module -> another module root, and module -> shared types
import { rate } from '../billing/billing.ts';
import type { Order } from '../types/order.type.ts';

export const orders: Order[] = [];
export const total = rate;
