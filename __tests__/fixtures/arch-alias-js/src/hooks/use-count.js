// Allowed: hooks -> store, written with the alias
import { store } from '@/store/app.store.js';

export const useCount = () => { return store.count; };
