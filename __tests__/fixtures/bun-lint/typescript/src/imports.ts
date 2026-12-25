// cspell:ignore sqlte
import { file } from 'bun';
import { dlopen } from 'bun:ffi';
import { jscDescribe } from 'bun:jsc';
import { Database } from 'bun:sqlite';
import { expect } from 'bun:test';
import inspector from 'inspector';
import nodeInspector from 'node:inspector';
import inspectorPromises from 'node:inspector/promises';
import repl from 'node:repl';
import sea from 'node:sea';
import { DatabaseSync } from 'node:sqlite';
import misspelled from 'node:sqlte';
import test from 'node:test';
import reporters from 'node:test/reporters';
import traceEvents from 'node:trace_events';

export const loaded = [
  file,
  dlopen,
  jscDescribe,
  Database,
  expect,
  inspector,
  nodeInspector,
  inspectorPromises,
  repl,
  sea,
  DatabaseSync,
  misspelled,
  test,
  reporters,
  traceEvents,
];
