// DISALLOWED: store -> hooks, written with the alias
import { useCount } from '@/hooks/use-count.ts';

export const bad = () => { return useCount(); };
