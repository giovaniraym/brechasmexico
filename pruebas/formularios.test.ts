import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { datoPersonal, FORMULARIOS, revisa } from '../src/lib/formularios.ts';
import worker, { type Entorno } from '../worker/index.ts';

const original = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = original;
});

const bien = { tipo: 'reporte', paso: 'Mandaron una base a otra persona.', prueba_humana: 'x' };

async function manda(
  cuerpo: unknown,
  o: { env?: Partial<Entorno>; humano?: boolean; origen?: string; falla?: boolean } = {},
) {
  const correos: Parameters<Entorno['CORREO']['send']>[0][] = [];
  const pedidos: string[] = [];
  globalThis.fetch = (async (_u: unknown, i: RequestInit) => {
    pedidos.push(String(i.body));
    return Response.json({ success: o.humano ?? true });
  }) as typeof fetch;
  const env: Entorno = {
    DESTINO: 'yo@example.com',
    REMITENTE: 'f@example.com',
    TURNSTILE_SECRETO: 's',
    CORREO: {
      send: async (m) => {
        if (o.falla) throw new Error('no');
        correos.push(m);
      },
    },
    ...o.env,
  };
  const r = await worker.fetch(
    new Request('https://sitio.example/api/formularios', {
      method: 'POST',
      headers: { Origin: o.origen ?? 'https://sitio.example', 'CF-Connecting-IP': '203.0.113.9' },
      body: typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo),
    }),
    env,
  );
  return { estado: r.status, error: ((await r.json()) as { error?: string }).error, correos, pedidos };
}

test('un reporte anónimo llega sin correo de respuesta ni dirección IP', async () => {
  const r = await manda(bien);
  assert.equal(r.estado, 200);
  assert.equal(r.correos.length, 1);
  assert.equal(r.correos[0]!.to, 'yo@example.com');
  assert.equal(r.correos[0]!.replyTo, undefined);
  assert.doesNotMatch(JSON.stringify([r.correos, r.pedidos]), /203\.0\.113\.9/);
});

test('el asunto no admite saltos de línea y lo que no es un campo se descarta', async () => {
  const r = await manda({
    ...bien,
    paso: 'Una empresa perdió datos\r\nBcc: otra@example.com',
    extra: 'no va',
    to: 'otra@example.com',
  });
  assert.doesNotMatch(r.correos[0]!.subject, /[\r\n]/);
  assert.match(r.correos[0]!.subject, /^Reporte de un caso: Una empresa perdió datos/);
  assert.equal(r.correos[0]!.to, 'yo@example.com');
  assert.doesNotMatch(r.correos[0]!.text, /no va/);
});

test('una corrección lleva el enlace del caso y el correo para contestar', async () => {
  const r = await manda({
    tipo: 'correccion',
    caso: 'telcel-2026',
    frase: 'a',
    correcto: 'b',
    prueba: 'c',
    correo: 'ana@example.com',
    prueba_humana: 'x',
  });
  assert.match(r.correos[0]!.text, /https:\/\/brechasmexico\.com\/caso\/telcel-2026\//);
  assert.equal(r.correos[0]!.replyTo, 'ana@example.com');
});

test('la respuesta de una entidad lleva los avisos y el cierre, y puede ir sin ellos', async () => {
  const minima = {
    tipo: 'respuesta',
    caso: 'telcel-2026',
    postura: 'Sí ocurrió',
    paso: 'a',
    origen: 'b',
    usuarios: 'c',
    firma: 'd',
    correo: 'x@example.com',
    prueba_humana: 'x',
  };
  const sin = await manda(minima);
  assert.equal(sin.estado, 200);
  assert.doesNotMatch(sin.correos[0]!.text, /autoridad|investigación/);
  const con = await manda({
    ...minima,
    aviso: 'El 3 de marzo',
    autoridad: 'A la Secretaría',
    cierre: 'Sigue abierta',
  });
  for (const x of [
    /cuándo avisaron\?:\nEl 3 de marzo/,
    /A cuál y cuándo\?:\nA la Secretaría/,
    /publicarán\?:\nSigue abierta/,
  ]) {
    assert.match(con.correos[0]!.text, x);
  }
  assert.equal((await manda({ ...minima, aviso: 'a'.repeat(1001) })).estado, 400);
});

test('rechaza lo que no debe pasar', async () => {
  for (const [cuerpo, o, estado] of [
    [{ ...bien, paso: '' }, {}, 400],
    [{ ...bien, paso: 'a'.repeat(4001) }, {}, 400],
    [{ ...bien, tipo: 'toString' }, {}, 400],
    ['no es json', {}, 400],
    ['null', {}, 400],
    ['a'.repeat(70_000), {}, 413],
    [bien, { humano: false }, 403],
    [bien, { origen: 'https://otro.example' }, 403],
    [bien, { env: { DESTINO: undefined } }, 503],
    [bien, { falla: true }, 502],
    [{ ...bien, paso: 'Muy corto' }, {}, 400],
    [
      { tipo: 'correccion', caso: 'x', frase: 'a', correcto: 'b', prueba: 'c', correo: 'a@b.c, d@e.f' },
      {},
      400,
    ],
  ] as const) {
    const r = await manda(cuerpo, o);
    assert.equal(r.estado, estado);
    assert.ok(r.error);
    assert.equal(r.correos.length, 0);
  }
});

test('la web puede enviar desde su dirección y nadie más', async () => {
  const pide = (method: string, origen: string) =>
    worker.fetch(
      new Request('https://api.example/api/formularios', { method, headers: { Origin: origen } }),
      {} as Entorno,
    );
  const previo = await pide('OPTIONS', 'https://brechasmexico.com');
  assert.equal(previo.status, 204);
  assert.equal(previo.headers.get('Access-Control-Allow-Origin'), 'https://brechasmexico.com');
  // Sin secretos contesta 503, pero el navegador sí puede leer el motivo.
  const cerrado = await pide('POST', 'https://brechasmexico.com');
  assert.equal(cerrado.status, 503);
  assert.equal(cerrado.headers.get('Access-Control-Allow-Origin'), 'https://brechasmexico.com');
  assert.equal(
    (await pide('OPTIONS', 'https://www.brechasmexico.com')).headers.get('Access-Control-Allow-Origin'),
    'https://www.brechasmexico.com',
  );
  for (const m of ['OPTIONS', 'POST']) {
    assert.equal((await pide(m, 'https://otro.example')).headers.get('Access-Control-Allow-Origin'), null);
  }
  assert.equal((await pide('POST', 'https://otro.example')).status, 403);
});

test('la trampa contesta que sí y no manda nada', async () => {
  const r = await manda({ ...bien, sitio_web: 'x' });
  assert.equal(r.estado, 200);
  assert.equal(r.correos.length + r.pedidos.length, 0);
});

test('reconoce datos personales sin confundirlos con enlaces o cifras', () => {
  assert.equal(datoPersonal('mi curp es XEXX010101HNEXXXA4'), 'una CURP');
  assert.equal(datoPersonal('tarjeta 4111 1111 1111 1111'), 'un número de tarjeta');
  assert.equal(datoPersonal('cuenta 032180000118359719'), 'una CLABE');
  for (const t of [
    'https://x.com/a/status/1352674662086402050',
    'Eran 14,614,681 registros',
    'llamen al 55 1234 5678',
    '1385044510334324738',
  ]) {
    assert.equal(datoPersonal(t), null, t);
  }
  assert.match(revisa('reporte', { paso: 'La tarjeta es 4111111111111111' })!, /Quítalo/);
});

test('todos los formularios piden algo', () => {
  for (const f of Object.values(FORMULARIOS)) {
    assert.ok(Object.values(f.campos).some((c) => 'pide' in c && c.pide));
  }
});
