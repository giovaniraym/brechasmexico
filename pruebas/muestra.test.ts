import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const carpeta = new URL('../datos-muestra/', import.meta.url);
const lee = (f: string) => JSON.parse(readFileSync(new URL(f, carpeta), 'utf8'));

test('la muestra está marcada y trae pocos casos', () => {
  const m = lee('casos.json');
  assert.equal(m.muestra, true);
  assert.ok(m.casos.length <= 40);
});

test('la muestra no lleva supuestos, ingresos ni listas', () => {
  assert.deepEqual(lee('casos.json').supuestos, []);
  assert.deepEqual(lee('ingresos.json').entidades, []);
  assert.ok(readdirSync(carpeta).every((f) => f.endsWith('.json')));
});

test('los datos completos están fuera del repositorio', () => {
  assert.match(readFileSync(new URL('../.gitignore', import.meta.url), 'utf8'), /^\/datos\/$/m);
});
