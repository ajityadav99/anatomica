import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';

// React calls whatever an effect returns, to clean up after it. In newer
// browsers scrollIntoView() returns a promise, so an effect that is written as
// `useEffect(() => row.scrollIntoView(), [row])` crashes the whole page.
test('no effect returns something by accident', () => {
  const careless = /use(?:Layout)?Effect\(\s*\(\)\s*=>\s*(?!\s|\{|\(\)\s*=>).*/g;
  const files = readdirSync('src', { recursive: true, encoding: 'utf8' }).filter((file) => /\.tsx?$/.test(file));
  assert.ok(files.length > 50);
  const found = files.flatMap((file) =>
    [...readFileSync(`src/${file}`, 'utf8').matchAll(careless)].map(([code]) => `${file}: ${code}`));
  assert.deepEqual(found, []);
});
