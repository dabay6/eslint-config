import { type Beta, alpha } from "./types/names.type"
import fs from 'node:fs'
import { alpha as again } from './types/names.type';

namespace Old { export const value = 1 }

type Local = { b: string, a: number };

export interface Shape { Zed: string; alpha: Beta }

export const useThing = (): { value: number } => { return { value: 1 } };

export function pick<T>(value: T, options: { deep: boolean }) {
  let x = new Array(3);
  if (options.deep == true) { return fs.readFileSync('a') }
  return [value, alpha, again, Old.value, x].concat([]) as unknown as Local;
}
