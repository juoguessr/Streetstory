import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const expected = ['cities_1.geojson', 'cities_2.geojson', 'mountains_1.geojson', 'mountains_2.geojson', 'poi_1.geojson', 'poi_2.geojson'];
const read = (path) => readFileSync(resolve(root, path), 'utf8');
test('les six données sont réunies dans public/assets sans sous-dossier', () => {
 assert.deepEqual(readdirSync(resolve(root, 'public/assets')).sort(), expected);
 const source = read('src/components/streets/StreetMap.tsx');
 const paths = [...source.matchAll(/publicAsset\("(assets\/[^"\n]+)"\)/g)].map(m => m[1]).sort();
 assert.deepEqual(paths, expected.map(name => `assets/${name}`));
 for (const path of paths) assert.equal(new URL(`./${path}`, 'https://example.github.io/streetstory/').pathname, `/streetstory/${path}`);
});
test('le manifeste désigne les six fichiers avec leurs empreintes intactes', () => {
 const manifest = JSON.parse(read('ASSET-MANIFEST.json'));
 assert.deepEqual(manifest.map(row => row.file).sort(), expected.map(name => `public/assets/${name}`));
 for (const row of manifest) {
  const bytes = readFileSync(resolve(root, row.file));
  assert.equal(bytes.length, row.bytes);
  assert.equal(createHash('sha256').update(bytes).digest('hex'), row.sha256);
 }
});
test('docs contient un site compilé publiable directement dans GitHub Pages', () => {
 const html = read('docs/index.html');
 assert.ok(existsSync(resolve(root, 'docs/.nojekyll')));
 assert.equal(html.includes('/src/main.tsx'), false);
 const scripts = [...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map(m => m[1]);
 assert.ok(scripts.length > 0);
 for (const path of scripts) {
  assert.ok(path.startsWith('./assets/'));
  assert.ok(existsSync(resolve(root, 'docs', path)));
  assert.ok(new URL(path, 'https://example.github.io/streetstory/').pathname.startsWith('/streetstory/assets/'));
 }
 for (const name of expected) assert.equal(read(`docs/assets/${name}`), read(`public/assets/${name}`));
});
