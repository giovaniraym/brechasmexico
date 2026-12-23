import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { LOGOS } from '../src/data/logos.ts';
import { TECNOLOGIAS } from '../src/data/tecnologias.ts';

const datos = JSON.parse(readFileSync(new URL('../src/data/cve.json', import.meta.url), 'utf8'));

test('cada tecnología tiene su cuenta y su logo', () => {
  assert.deepEqual(
    Object.keys(datos.tecnologias),
    TECNOLOGIAS.map((t) => t.id),
  );
  for (const { id } of TECNOLOGIAS) {
    assert.ok(LOGOS[id]?.[1], `falta el logo de ${id}`);
    assert.ok(datos.tecnologias[id].fallas > 0, `${id} salió en cero`);
  }
});

test('los meses no tienen huecos y llegan hasta la fecha de corte', () => {
  const anios = Object.entries<number[]>(datos.porMes);
  const [anio, mes] = datos.corte.split('-').map(Number);
  assert.equal(anios.length, anio - 2000 + 1);
  anios.forEach(([a, l]) => assert.equal(l.length, Number(a) === anio ? mes : 12));
  assert.ok(anios.every(([, l]) => l.every((n) => n > 0)));
});
