import assert from 'node:assert/strict';
import { test } from 'node:test';
import { acomoda, lado, suelta, type Punto } from '../src/lib/cuadros.ts';

const encimados = (l: Punto[], s: number) =>
  l.some((a, i) => l.some((b, j) => j > i && Math.abs(a.x - b.x) < s && Math.abs(a.y - b.y) < s));

test('en el informe todos los cuadros caben en su caja y ninguno tapa a otro', () => {
  const cajas = [
    { n: 57, ancho: 300, alto: 120 },
    { n: 3, ancho: 300, alto: 24 },
    { n: 0, ancho: 300, alto: 24 },
  ];
  const s = lado(cajas, 30);
  for (const c of cajas) {
    for (const sube of [false, true]) {
      const l = acomoda(c, s, sube);
      assert.equal(l.length, c.n);
      assert.ok(!encimados(l, s));
      assert.ok(l.every((p) => p.x >= 0 && p.y >= -0.1 && p.x + s <= 300.1 && p.y + s <= c.alto + 0.1));
    }
  }
});

test('de la huella sale un cuadro por caso, sin encimarse', () => {
  const l = suelta(116, 380, 330);
  assert.equal(l.length, 116);
  assert.ok(!encimados(l, 11));
});
