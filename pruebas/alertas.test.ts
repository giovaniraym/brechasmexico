import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { afterEach, beforeEach, mock, test } from 'node:test';
import { correoAviso, TOPE } from '../src/lib/alertas.ts';
import { toca } from '../src/lib/marcas.ts';
import type { Base, Sentencia } from '../worker/alertas/base.ts';
import { rebotes } from '../worker/alertas/envio.ts';
import { llaves } from '../worker/alertas/llaves.ts';
import { reparte } from '../worker/alertas/reparto.ts';
import worker, { type Entorno } from '../worker/index.ts';

const original = globalThis.fetch;

beforeEach(() => mock.timers.enable({ apis: ['Date'], now: Date.UTC(2026, 11, 23, 10) }));
afterEach(() => {
  globalThis.fetch = original;
  mock.timers.reset();
});

const LLAVE = Buffer.alloc(32, 7).toString('base64');
// El ejemplo público de Svix. Va partido para que nadie lo confunda con una clave real.
const WEBHOOK = ['whsec', 'plJ3nmyCDGBKInavdOK15jsl'].join('_');
const SITIO = 'https://sitio.example';

/** Una base de verdad en memoria, con la forma en que la usa Cloudflare. */
function d1(migracion: string): Base & { sql: DatabaseSync } {
  const sql = new DatabaseSync(':memory:');
  sql.exec(readFileSync(new URL(`../${migracion}`, import.meta.url), 'utf8'));
  type Interna = Sentencia & { corre(): unknown[] };
  const prepara = (q: string, v: unknown[] = []): Interna => {
    const corre = () => sql.prepare(q).all(...(v as SQLInputValue[]));
    return { bind: (...x) => prepara(q, x), corre, all: async <T>() => ({ results: corre() as T[] }) };
  };
  return {
    sql,
    prepare: (q) => prepara(q),
    batch: async (l) => {
      sql.exec('BEGIN');
      try {
        for (const s of l) (s as Interna).corre();
        sql.exec('COMMIT');
      } catch (e) {
        sql.exec('ROLLBACK');
        throw e;
      }
    },
  };
}
const caso = (id: string, entidad: string, mas: object = {}) => ({
  id,
  entidad,
  fecha: '2026-12-10',
  prec: 'dia',
  estado: 'presunta',
  riesgo: 'alto',
  titulo: `Título de ${id}`,
  datos: ['CURP', 'No precisado'],
  fuentes: ['https://medio.example/nota'],
  conteo: { estado: 'cuenta' },
  ...mas,
});

interface Carta {
  to: string[];
  subject: string;
  text: string;
  html: string;
  headers?: Record<string, string>;
}

function arma(o: { env?: Partial<Entorno> } = {}) {
  const registro = d1('migraciones/0001_esquema.sql');
  const base = d1('migraciones-alertas/0001_alertas.sql');
  const casos = new Map<string, ReturnType<typeof caso>>();
  const cartas: (Carta & { unica: string })[] = [];
  const m = {
    registro: registro.sql,
    base: base.sql,
    cartas,
    /** Lo que ya se ve en la web, que puede ir atrás de la base. */
    enLaWeb: casos,
    humano: true,
    resend: () => Response.json({ id: 'x' }),
    n: (tabla: string) => base.sql.prepare(`SELECT count(*) AS n FROM ${tabla}`).get()!.n as number,
    pon(c: ReturnType<typeof caso>, publicado = true) {
      registro.sql
        .prepare(
          'INSERT INTO casos (id, ficha) VALUES (?, ?) ON CONFLICT (id) DO UPDATE SET ficha = excluded.ficha',
        )
        .run(c.id, JSON.stringify(c));
      if (publicado) casos.set(c.id, c);
    },
    anota: (id: string, tipo = 'nuevo') =>
      void base.sql.prepare('INSERT INTO avisos (caso, tipo) VALUES (?, ?)').run(id, tipo),
    env: {
      BD: registro,
      ALERTAS: base,
      ALERTAS_LLAVE: LLAVE,
      RESEND_CLAVE: 're_prueba',
      RESEND_WEBHOOK: WEBHOOK,
      TURNSTILE_SECRETO: 's',
      CORREO: { send: async () => undefined },
      ...o.env,
    } as Entorno,
    async llama(ruta: string, cuerpo: object, origen: string | null = SITIO) {
      const r = await worker.fetch(
        new Request(`${SITIO}/api/alertas${ruta}`, {
          method: 'POST',
          headers: { ...(origen && { Origin: origen }), 'CF-Connecting-IP': '203.0.113.9' },
          body: JSON.stringify(cuerpo),
        }),
        m.env,
      );
      const t = await r.text();
      return { estado: r.status, crudo: t, j: (t ? JSON.parse(t) : {}) as Record<string, unknown> };
    },
    pide: (correo: string, nombres: string[]) => m.llama('', { correo, nombres, prueba_humana: 'x' }),
    /** Pide, abre el correo y confirma. Devuelve la clave de sus enlaces. */
    async alta(correo: string, nombres: string[]) {
      assert.equal((await m.pide(correo, nombres)).estado, 200);
      const r = await m.llama('/confirmar', { ficha: enlace(cartas.at(-1)!, 'confirmar') });
      assert.equal(r.estado, 200, r.crudo);
      return r.j.ficha as string;
    },
  };
  registro.sql
    .prepare(
      "INSERT INTO piezas (archivo, parte, clave, orden, valor) VALUES ('instituciones.json', ?, ?, ?, ?)",
    )
    .run('instituciones', '', -1, '"lista"');
  registro.sql
    .prepare(
      "INSERT INTO piezas (archivo, parte, clave, orden, valor) VALUES ('instituciones.json', ?, ?, ?, ?)",
    )
    .run(
      'instituciones',
      'Hospital Uno',
      0,
      '{"n":"Hospital Uno","e":["Hospital Uno","Clínica del Hospital Uno"]}',
    );
  m.pon(caso('ine-2025', 'INE'));
  m.pon(caso('hospital-2025', 'Hospital Uno'));
  globalThis.fetch = (async (u: unknown, i?: RequestInit) => {
    const url = String(u);
    if (url.includes('turnstile')) return Response.json({ success: m.humano });
    if (url === 'https://api.resend.com/emails') {
      const r = m.resend();
      if (r.ok) {
        const unica = new Headers(i!.headers).get('Idempotency-Key')!;
        cartas.push({ ...(JSON.parse(String(i!.body)) as Carta), unica });
      }
      return r;
    }
    const c = casos.get(url.match(/^https:\/\/brechasmexico\.com\/caso\/([\w-]+)\/$/)?.[1] ?? '');
    return c ? new Response(`<article data-estado="${c.estado}">`) : new Response('', { status: 404 });
  }) as typeof fetch;
  return m;
}
const enlace = (c: Carta, que: string) => c.text.match(new RegExp(`#${que}=([\\w-]+)`))![1]!;
const pasan = (horas: number) => mock.timers.setTime(Date.now() + horas * 36e5);

test('pedir, confirmar y recibir el aviso de un caso nuevo', async () => {
  const m = arma();
  await m.pide('Ana@Example.com', ['INE', 'Hospital Uno']);
  assert.deepEqual(m.cartas[0]!.to, ['Ana@Example.com']);
  assert.match(m.cartas[0]!.subject, /^Confirma/);
  const ficha = enlace(m.cartas[0]!, 'confirmar');
  assert.deepEqual((await m.llama('/ver', { ficha })).j.nombres, ['INE', 'Hospital Uno']);
  assert.equal(m.n('personas'), 0, 'abrir el enlace no confirma');
  const r = await m.llama('/confirmar', { ficha });
  assert.deepEqual(r.j.nombres, ['INE', 'Hospital Uno']);
  assert.equal(m.n('pedidos'), 0);

  m.pon(caso('clinica-2026', 'Clínica del Hospital Uno'));
  m.pon(caso('telcel-2026', 'Telcel'));
  m.anota('clinica-2026');
  m.anota('telcel-2026');
  await reparte(m.env);
  assert.equal(m.cartas.length, 2, 'solo el que marcó, y no el de Telcel');
  const c = m.cartas[1]!;
  assert.equal(c.subject, 'Hospital Uno: caso nuevo, reportado y sin confirmar');
  assert.match(c.text, /https:\/\/brechasmexico\.com\/caso\/clinica-2026\//);
  assert.match(c.text, /Todavía no está comprobado/);
  assert.doesNotMatch(c.text, /No precisado/);
  assert.match(
    c.headers!['List-Unsubscribe']!,
    /^<https:\/\/api\.brechasmexico\.com\/api\/alertas\/baja\/[\w-]+>$/,
  );

  await reparte(m.env);
  assert.equal(m.cartas.length, 2, 'un caso se avisa una sola vez');
});

test('varios casos llegan juntos en un correo', async () => {
  const m = arma();
  await m.alta('ana@example.com', ['INE', 'Telcel']);
  m.pon(caso('ine-2026', 'INE (personal)'));
  m.pon(caso('telcel-2026', 'Telcel'));
  m.anota('ine-2026');
  m.anota('telcel-2026');
  await reparte(m.env);
  assert.equal(m.cartas.length, 2);
  assert.match(m.cartas[1]!.subject, /: 2 avisos$/);
});

test('el correo no se envía hasta que el caso está en la web con el mismo estado', async () => {
  const m = arma();
  await m.alta('ana@example.com', ['INE']);
  m.pon(caso('ine-2026', 'INE'), false);
  m.anota('ine-2026');
  await reparte(m.env);
  assert.equal(m.cartas.length, 1);
  m.enLaWeb.set('ine-2026', caso('ine-2026', 'INE', { estado: 'disputada' }));
  await reparte(m.env);
  assert.equal(m.cartas.length, 1);
  m.pon(caso('ine-2026', 'INE'));
  await reparte(m.env);
  assert.equal(m.cartas.length, 2);
});

test('los casos que nunca llegan a la web no detienen a los demás', async () => {
  const m = arma();
  await m.alta('ana@example.com', ['INE']);
  for (let i = 0; i < 12; i++) m.anota(`borrado-${i}`);
  m.pon(caso('ine-2026', 'INE'));
  m.anota('ine-2026');
  for (let i = 0; i < 60 && m.cartas.length < 2; i++) await worker.scheduled(null, m.env);
  assert.equal(m.cartas.length, 2);
});

test('el correo se guarda cifrado y la lista de nadie queda junto a una dirección legible', async () => {
  const m = arma();
  await m.alta('ana.secreta@example.com', ['INE']);
  await m.pide('beto.secreto@example.com', ['Telcel']);
  const todo = ['personas', 'marcas', 'pedidos', 'avisos', 'envios', 'dias']
    .map((t) => JSON.stringify(m.base.prepare(`SELECT * FROM ${t}`).all()))
    .join();
  assert.doesNotMatch(todo, /secret|example\.com|203\.0\.113/i);
  const k = await llaves(LLAVE);
  const p = m.base.prepare('SELECT id, correo FROM personas').get() as { id: string; correo: string };
  assert.equal(await k.descifra(p.correo, p.id), 'ana.secreta@example.com');
  await assert.rejects(k.descifra(p.correo, 'otro-id'));
  await assert.rejects((await llaves(Buffer.alloc(32, 8).toString('base64'))).descifra(p.correo, p.id));
});

test('la respuesta es la misma si el correo ya tenía alertas', async () => {
  const m = arma();
  const nuevo = await m.pide('ana@example.com', ['INE']);
  await m.llama('/confirmar', { ficha: enlace(m.cartas[0]!, 'confirmar') });
  const ya = await m.pide('ana@example.com', ['Telcel']);
  assert.deepEqual(ya, nuevo);
  assert.equal(ya.crudo, '{"ok":true}');
});

test('a un correo se le pide confirmar una vez al día aunque lo escriban muchas veces', async () => {
  const m = arma();
  for (const n of ['INE', 'SAT', 'Telcel']) await m.pide('ana@example.com', [n]);
  assert.equal(m.cartas.length, 1);
  const ficha = enlace(m.cartas[0]!, 'confirmar');
  assert.deepEqual((await m.llama('/ver', { ficha })).j.nombres, ['Telcel'], 'el enlace trae lo último');
  pasan(25);
  await m.pide('ana@example.com', ['INE']);
  assert.equal(m.cartas.length, 2);
  assert.notEqual(m.cartas[0]!.unica, m.cartas[1]!.unica);
});

test('lo que no se confirma en 48 horas se borra', async () => {
  const m = arma();
  await m.pide('ana@example.com', ['INE']);
  const ficha = enlace(m.cartas[0]!, 'confirmar');
  pasan(49);
  assert.equal((await m.llama('/confirmar', { ficha })).estado, 404);
  await reparte(m.env);
  assert.equal(m.n('pedidos'), 0);
});

test('quien ya tenía alertas suma las nuevas, sin pasar del máximo', async () => {
  const m = arma();
  const a = await m.alta('ana@example.com', ['INE', 'SAT']);
  const b = await m.alta('ANA@example.com', ['Telcel']);
  assert.equal(a, b);
  assert.equal(m.n('personas'), 1);
  assert.deepEqual((await m.llama('/ver', { ficha: a })).j.nombres, ['INE', 'SAT', 'Telcel']);
});

test('cambiar la lista', async () => {
  const m = arma();
  const ficha = await m.alta('ana@example.com', ['INE']);
  assert.equal((await m.llama('/cambiar', { ficha, nombres: ['Telcel'] })).estado, 200);
  assert.deepEqual((await m.llama('/ver', { ficha })).j.nombres, ['Telcel']);
  assert.equal((await m.llama('/cambiar', { ficha, nombres: [] })).estado, 400);
  m.pon(caso('ine-2026', 'INE'));
  m.anota('ine-2026');
  await reparte(m.env);
  assert.equal(m.cartas.length, 1);
});

test('darse de baja borra todo, desde la página o desde el botón del correo', async () => {
  const m = arma();
  for (const directa of [false, true]) {
    const ficha = await m.alta('ana@example.com', ['INE']);
    await m.pide('ana@example.com', ['SAT']);
    m.base
      .prepare("INSERT INTO envios VALUES ((SELECT id FROM personas), 'ine-2025', 'nuevo', '2026', 0)")
      .run();
    const r = directa ? await m.llama(`/baja/${ficha}`, {}, null) : await m.llama('/baja', { ficha });
    assert.equal(r.estado, 200);
    for (const t of ['personas', 'marcas', 'pedidos', 'envios']) assert.equal(m.n(t), 0, t);
    assert.equal((await m.llama('/baja', { ficha })).estado, 200, 'repetirla no asusta con un error');
    assert.equal((await m.llama('/ver', { ficha })).estado, 404);
  }
  const abre = await worker.fetch(new Request(`${SITIO}/api/alertas/baja/abc`), m.env);
  assert.equal(abre.headers.get('Location'), 'https://brechasmexico.com/alertas/#baja=abc');
});

test('los enlaces inventados, cambiados o de otro uso no abren nada', async () => {
  const m = arma();
  const ficha = await m.alta('ana@example.com', ['INE']);
  await m.pide('beto@example.com', ['SAT']);
  const confirma = enlace(m.cartas.at(-1)!, 'confirmar');
  const otra = (ficha.startsWith('A') ? 'B' : 'A') + ficha.slice(1);
  for (const f of [otra, `${ficha}A`, '', null, { a: 1 }, 'a'.repeat(54)]) {
    for (const q of ['/ver', '/confirmar', '/cambiar', '/baja']) {
      assert.equal((await m.llama(q, { ficha: f, nombres: ['INE'] })).estado, 404);
    }
  }
  assert.equal((await m.llama('/confirmar', { ficha })).estado, 404);
  assert.equal((await m.llama('/baja', { ficha: confirma })).estado, 404);
  assert.equal(m.n('personas'), 1);
});

test('solo se aceptan nombres del registro, para que nadie envíe un texto suyo', async () => {
  const m = arma();
  const muchos = Array.from({ length: TOPE + 1 }, (_, i) => `x${i}`);
  for (const nombres of [
    ['Gana dinero en http://malo.example'],
    ['INE', '<b>x</b>'],
    [],
    muchos,
    'INE',
    [1],
  ]) {
    assert.equal((await m.llama('', { correo: 'a@example.com', nombres, prueba_humana: 'x' })).estado, 400);
  }
  assert.equal((await m.pide('no-es-correo', ['INE'])).estado, 400);
  assert.equal(m.cartas.length, 0);
});

test('sin Turnstile, desde otro sitio, con la trampa o sin secretos no se guarda nada', async () => {
  const m = arma();
  const bien = { correo: 'a@example.com', nombres: ['INE'], prueba_humana: 'x' };
  m.humano = false;
  assert.equal((await m.llama('', bien)).estado, 403);
  m.humano = true;
  assert.equal((await m.llama('', bien, 'https://otro.example')).estado, 403);
  const { TRAMPA } = await import('../src/lib/formularios.ts');
  assert.equal((await m.llama('', { ...bien, [TRAMPA]: 'x' })).estado, 200);
  m.env.LIMITE_ALERTAS = { limit: async () => ({ success: false }) };
  assert.equal((await m.llama('', bien)).estado, 429);
  assert.equal(m.n('pedidos'), 0);
  assert.equal((await arma({ env: { ALERTAS_LLAVE: undefined } }).llama('', bien)).estado, 503);
  assert.equal((await arma({ env: { RESEND_CLAVE: undefined } }).llama('', bien)).estado, 503);
});

test('con el límite del día lleno se avisa que llega mañana, y llega', async () => {
  const m = arma();
  const hoy = new Date().toISOString().slice(0, 10);
  m.base.prepare('INSERT INTO dias VALUES (?, 89, 0)').run(hoy);
  assert.equal((await m.pide('a@example.com', ['INE'])).j.tarde, undefined);
  assert.equal((await m.pide('b@example.com', ['INE'])).j.tarde, true);
  assert.equal(m.cartas.length, 1);
  await reparte(m.env);
  assert.equal(m.cartas.length, 1);
  pasan(24);
  await reparte(m.env);
  assert.equal(m.cartas.length, 2);
});

test('los avisos dejan lugar para quienes están confirmando', async () => {
  const m = arma();
  await m.alta('a@example.com', ['INE']);
  m.base.prepare('UPDATE dias SET avisos = 60').run();
  m.pon(caso('ine-2026', 'INE'));
  m.anota('ine-2026');
  await reparte(m.env);
  assert.equal(m.cartas.length, 1, 'el aviso espera');
  assert.equal(m.n('envios'), 1);
  await m.pide('b@example.com', ['INE']);
  assert.equal(m.cartas.length, 2, 'la confirmación sale');
  m.base.prepare('UPDATE dias SET avisos = 0').run();
  await reparte(m.env);
  assert.equal(m.cartas.length, 3);
});

test('si Resend falla, el aviso se queda en la cola y no gasta el límite', async () => {
  const m = arma();
  await m.alta('a@example.com', ['INE']);
  m.pon(caso('ine-2026', 'INE'));
  m.anota('ine-2026');
  const bien = m.resend;
  for (const [estado, name] of [
    [500, 'application_error'],
    [429, 'daily_quota_exceeded'],
    [401, 'restricted_api_key'],
  ] as const) {
    m.resend = () => Response.json({ name }, { status: estado });
    await reparte(m.env);
    assert.equal(m.n('envios'), 1);
  }
  assert.equal(m.base.prepare('SELECT avisos FROM dias').get()!.avisos, 0);
  m.resend = bien;
  await reparte(m.env);
  assert.equal(m.cartas.length, 2);
  assert.equal(m.n('envios'), 0);
});

test('una dirección que Resend rechaza se deja a los tres intentos y no detiene a las demás', async () => {
  const m = arma();
  await m.alta('a@example.com', ['INE']);
  await m.alta('b@example.com', ['INE']);
  m.pon(caso('ine-2026', 'INE'));
  m.anota('ine-2026');
  m.resend = () => Response.json({ name: 'validation_error' }, { status: 422 });
  await reparte(m.env);
  assert.equal(m.n('envios'), 2);
  await reparte(m.env);
  await reparte(m.env);
  assert.equal(m.n('envios'), 0);
});

test('un desmentido llega solo a quien recibió el primer aviso', async () => {
  const m = arma();
  await m.alta('antes@example.com', ['INE']);
  m.pon(caso('ine-2026', 'INE'));
  m.anota('ine-2026');
  await reparte(m.env);
  pasan(1);
  await m.alta('despues@example.com', ['INE']);
  m.pon(caso('ine-2026', 'INE', { estado: 'desmentida' }));
  m.anota('ine-2026', 'desmentido');
  const antes = m.cartas.length;
  await reparte(m.env);
  assert.deepEqual(
    m.cartas.slice(antes).map((c) => c.to[0]),
    ['antes@example.com'],
  );
  assert.equal(m.cartas.at(-1)!.subject, 'INE: se desmintió un caso del que te avisamos');
  assert.doesNotMatch(m.cartas.at(-1)!.text, /cuidarte/);
});

test('si se desmiente antes de avisar, no se manda ninguno', async () => {
  const m = arma();
  await m.alta('a@example.com', ['INE']);
  m.base.prepare('UPDATE dias SET avisos = 60').run();
  m.pon(caso('ine-2026', 'INE'));
  m.anota('ine-2026');
  await reparte(m.env);
  m.pon(caso('ine-2026', 'INE', { estado: 'desmentida' }));
  m.anota('ine-2026', 'desmentido');
  m.base.prepare('UPDATE dias SET avisos = 0').run();
  await reparte(m.env);
  assert.equal(m.cartas.length, 1);
  assert.equal(m.n('envios'), 0);
});

test('la firma de Resend se comprueba, y un rebote o una queja dan de baja', async () => {
  // El ejemplo que publica Svix, que es quien firma los avisos de Resend.
  const pedido = (firma: string, t = '1731705121') =>
    new Request('https://x.example', {
      method: 'POST',
      headers: { 'svix-id': 'msg_loFOjxBNrRLzqYUf', 'svix-timestamp': t, 'svix-signature': firma },
    });
  const buena = 'v1,rAvfW3dJ/X/qxhsaXPOyyCGmRKsaKWcsNccKXlIktD0=';
  const cuerpo = '{"event_type":"ping","data":{"success":true}}';
  mock.timers.setTime(1731705121_000);
  assert.deepEqual(await rebotes(pedido(buena), cuerpo, WEBHOOK), []);
  assert.deepEqual(await rebotes(pedido(`v1,otra ${buena}`), cuerpo, WEBHOOK), []);
  assert.equal(await rebotes(pedido(buena), `${cuerpo} `, WEBHOOK), undefined);
  assert.equal(await rebotes(pedido(buena.replace('r', 's')), cuerpo, WEBHOOK), undefined);
  mock.timers.setTime(1731709999_000);
  assert.equal(await rebotes(pedido(buena), cuerpo, WEBHOOK), undefined, 'uno viejo no se acepta');

  const m = arma();
  const { createHmac } = await import('node:crypto');
  const manda = async (datos: object, firma?: string) => {
    const t = String(Math.floor(Date.now() / 1000));
    const crudo = JSON.stringify(datos);
    const f = createHmac('sha256', Buffer.from(WEBHOOK.slice(6), 'base64'))
      .update(`m1.${t}.${crudo}`)
      .digest('base64');
    const r = await worker.fetch(
      new Request(`${SITIO}/api/alertas/resend`, {
        method: 'POST',
        headers: { 'svix-id': 'm1', 'svix-timestamp': t, 'svix-signature': firma ?? `v1,${f}` },
        body: crudo,
      }),
      m.env,
    );
    return r.status;
  };
  await m.alta('ana@example.com', ['INE']);
  const rebote = (type: string) => ({
    type: 'email.bounced',
    data: { to: ['ana@example.com'], bounce: { type } },
  });
  assert.equal(await manda(rebote('Permanent'), 'v1,falsa'), 401);
  for (const t of ['Transient', 'Temporary', 'Undetermined']) assert.equal(await manda(rebote(t)), 200);
  assert.equal(m.n('personas'), 1);
  assert.equal(await manda(rebote('Permanent')), 200);
  assert.equal(m.n('personas'), 0);
  await m.alta('ana@example.com', ['INE']);
  assert.equal(await manda({ type: 'email.complained', data: { to: ['ana@example.com'] } }), 200);
  assert.equal(m.n('marcas'), 0);
});

test('a quién le toca un caso', () => {
  const suyas = ({ entidad }: { entidad: string }) =>
    entidad === 'Desconocido' ? [] : [entidad.replace(/ \(.*$/, '')];
  assert.ok(toca('INE', 'INE (personal)', suyas));
  assert.ok(!toca('INE', 'Cinepremio', suyas));
  assert.ok(toca('Hospital Uno', 'Hospital Uno (Puebla)', suyas));
  assert.ok(!toca('Hospital Uno', 'Hospital Dos', suyas));
  assert.ok(!toca('Desconocido', 'Hospital Dos', suyas));
});

test('lo que viene del registro no se vuelve HTML', () => {
  const c = { ...caso('x', 'INE', { titulo: '<img src=x onerror=1>' }), guias: [] };
  const { html } = correoAviso([c as never], ['<b>INE</b>'], {
    cambiar: 'https://a.example',
    baja: 'https://b.example',
  });
  assert.doesNotMatch(html, /<img|<b>INE/);
});
