// DISALLOWED: store -> hooks (reverse of the allowed direction)
import { useCount } from '../hooks/use-count.ts';

export const bad = () => { return useCount(); };
