import fs from 'node:fs';
import { expect, test } from 'vitest';

test('biome.json takes its schema from the installed Biome, so an update leaves nothing to edit (PIN-1)', () => {
  const { $schema: schema } = JSON.parse(fs.readFileSync('biome.json', 'utf8')) as { $schema: string };

  expect(schema).toBe('./node_modules/@biomejs/biome/configuration_schema.json');
  expect(fs.existsSync(schema)).toBe(true);
});
