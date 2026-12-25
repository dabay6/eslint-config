import { zebra } from './zoo.js'
import fs from "node:fs";
import { missing } from './zoo.js';
import { nowhere } from './nowhere.js';
import bundled from './dist/bundled.js';

var unused_name = zebra;
const q = new Array(3);

export const animals = { zebra, ant: missing, bear: nowhere };

export function read(name) {
  if (name.indexOf('a') === 0) { return fs.readFileSync(name) }
  debugger;
  const starts = /^foo/.test(name);
  return name.trimLeft().substr(1) + starts + bundled + q
}
