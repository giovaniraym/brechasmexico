import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const datos = JSON.parse(readFileSync(new URL('../src/data/oficiales.json', import.meta.url), 'utf8'));

test('las tablas de Banxico tienen los incidentes y montos de cada documento', () => {
  const cuenta = datos.banxico.anios.map((a: { anio: string; incidentes: { millones: number | null }[] }) => [
    a.anio,
    a.incidentes.length,
    +a.incidentes.reduce((s, i) => s + (i.millones ?? 0), 0).toFixed(2),
  ]);
  // El total de 2019 lo publica Banxico. Los demás son sumas nuestras.
  assert.deepEqual(cuenta, [
    ['2019', 8, 784.7],
    ['2020', 4, 0],
    ['2021', 10, 570.8],
    ['2022', 2, 25.25],
    ['2023', 4, 89.08],
    ['2024', 4, 483.85],
    ['2025', 4, 42.73],
    ['2026', 18, 125.63],
  ]);
});

test('las partes de las resoluciones del INAI suman el total', () => {
  const { resoluciones, filtraciones, pocas, otras, sinLeer, casos } = datos.inai;
  assert.equal(filtraciones + pocas + otras + sinLeer, resoluciones);
  assert.equal(
    casos.reduce((s: number, c: { resoluciones: string[] }) => s + c.resoluciones.length, 0),
    filtraciones,
  );
});

test('cada falta de aviso apunta a una resolución de la lista', () => {
  for (const a of datos.inai.avisos) {
    const caso = datos.inai.casos.find((c: { caso: string }) => c.caso === a.caso);
    assert.ok(caso?.resoluciones[a.resolucion], a.caso);
  }
});
