// Allowed: hooks -> store, written with the alias
// fallow-ignore-next-line unresolved-import
import { store } from '@/store/app.store.ts';

export const useCount = () => { return store.count; };
