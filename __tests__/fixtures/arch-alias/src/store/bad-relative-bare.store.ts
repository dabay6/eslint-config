// DISALLOWED: store -> hooks, written as a relative path with no extension
import { useCount } from '../hooks/use-count';

export const bad = () => { return useCount(); };
