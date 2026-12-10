// Allowed: hooks -> store, written with the alias
// fallow-ignore-next-line unresolved-import
import { store } from '@/store/app.store.js';

export const useCount = () => { return store.count; };
