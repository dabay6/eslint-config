// DISALLOWED: store -> hooks, written with the alias
// fallow-ignore-next-line unresolved-import
import { useCount } from '@/hooks/use-count.js';

export const bad = () => { return useCount(); };
