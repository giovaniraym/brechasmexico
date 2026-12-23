import assert from 'node:assert/strict';
import { test } from 'node:test';
import { seGuardan } from '../scripts/sin-conexion.mjs';

test('sin internet abren las listas, las guías y lo que necesitan', () => {
  const si = ['index.html', 'casos/index.html', 'guias/curp/index.html', 'lista.json', '_astro/a.B1.css'];
  assert.equal(seGuardan(si).length, si.length);
  assert.deepEqual(seGuardan(['guias\\index.html']), ['/guias/']);
});

test('no se guardan formularios, páginas con datos de alguien ni el registro entero', () => {
  const no = [
    'reportar/index.html',
    'responder/index.html',
    'correccion/index.html',
    'alertas/index.html',
    'caso/telcel-2026/index.html',
    'supuestos/index.html',
    'og/portada.png',
  ];
  assert.deepEqual(seGuardan(no), []);
});
