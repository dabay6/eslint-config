// DISALLOWED: store -> hooks, written with the alias
import { useCount } from '@/hooks/use-count.js';

export const bad = () => { return useCount(); };
