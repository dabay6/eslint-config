// DISALLOWED: store -> hooks, written with the alias and no extension
import { useCount } from '@/hooks/use-count';

export const bad = () => { return useCount(); };
