import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cajaDePregunta, esPublica, pregunta } from '../src/lib/pregunta.ts';
import type { Breve } from '../src/lib/vistas.ts';

const caso = (tipo: Breve['tipo']) => ({ tipo }) as Breve;

test('a una empresa se le escribe con la ley federal y al gobierno con la general', () => {
  const empresa = pregunta('Telcel', false);
  assert.match(empresa, /datos personales de Telcel:/);
  assert.match(empresa, /artículo 22 de la Ley Federal .*Particulares/);
  assert.doesNotMatch(empresa, /Sujetos Obligados/);
  const gobierno = pregunta('IMSS (donantes de sangre)', true);
  assert.match(gobierno, /Unidad de Transparencia de IMSS:/);
  assert.match(gobierno, /artículo 38 de la Ley General .*Sujetos Obligados/);
  assert.doesNotMatch(gobierno, /Particulares/);
});

test('el tipo de sus casos dice qué ley le toca', () => {
  assert.equal(esPublica([caso('organismo'), caso('partido')]), true);
  assert.equal(esPublica([caso('empresa'), caso('empresa'), caso('organismo')]), false);
});

test('Buró de Crédito tiene su propio trámite, y sin dueño conocido no hay a quién escribirle', () => {
  const buro = cajaDePregunta('Buró de Crédito', [caso('empresa')]);
  assert.match(buro, /Reporte de Crédito Especial/);
  assert.doesNotMatch(buro, /textarea/);
  assert.equal(cajaDePregunta('Base de CURP de origen desconocido', [caso('organismo')]), '');
  assert.equal(cajaDePregunta('Telcel', []), '');
});
