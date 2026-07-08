// hooks -> store (allowed)
import { store } from '../store/app.store.ts';

export const useCount = () => { return store.count; };
