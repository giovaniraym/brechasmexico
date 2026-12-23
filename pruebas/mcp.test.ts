import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { enArchivos, enFilas } from '../scripts/piezas.mjs';
import { mcp, quien, type EntornoMcp } from '../worker/mcp.ts';

const no = { estado: 'no-localizada', nota: 'No localizamos.', fuente: null };

const caso = (id: string, mas: object = {}) => ({
  id,
  fecha: '2026-03-10',
  prec: 'dia',
  entidad: 'INE',
  sector: 'Gobierno federal',
  tipo: 'organismo',
  estado: 'confirmada',
  riesgo: 'alto',
  personas: null,
  unidad: null,
  alcance: 'Alcance desconocido',
  titulo: `Título de ${id}`,
  hechos: 'Hechos.',
  datos: ['CURP'],
  respuesta: 'Lo reconoció.',
  fuentes: ['https://medio.example/nota'],
  ambito: 'nacional',
  estados: [],
  contraste: 'una-fuente',
  relacionados: [],
  confirmacion: { estado: 'entidad', nota: '' },
  investigacion: { ...no, autoridad: null },
  sancion_estado: no,
  aviso: { personas: { estado: 'consta', parcial: false, nota: '', fuente: null } },
  conteo: { estado: 'cuenta', en: null, nota: null },
  ...mas,
});

const DATOS = {
  'casos.json': {
    actualizado: '2026-12-01',
    reclamos: 1,
    supuestos: [
      {
        fecha: '2026-12-01',
        entidad: 'Empresa Secreta',
        estado: 'sin-confirmar',
        grupo: 'X',
        dice: null,
        fuente: 'https://a.example',
      },
    ],
    casos: [
      caso('ine-2026'),
      caso('ine-personal-2025', {
        entidad: 'INE (personal)',
        fecha: '2025-05-01',
        prec: 'mes',
        estado: 'presunta',
        alcance: 'Unas 5,000 personas, según el atacante',
        datos: ['Identificación oficial', 'Teléfono'],
      }),
      caso('cine-2024', {
        entidad: 'Cinepremio',
        tipo: 'empresa',
        fecha: '2024-01-01',
        prec: 'anio',
        estado: 'disputada',
        alcance: '300 registros',
        ambito: 'estatal',
        estados: ['Ciudad de México'],
        riesgo: 'medio',
      }),
      caso('hospital-2023', {
        entidad: 'Hospital Uno',
        sector: 'Salud',
        fecha: '2023-02-01',
        datos: ['Salud'],
        ambito: 'estatal',
        estados: ['Jalisco'],
        estado: 'documentada',
        alcance: '1,000 expedientes',
        relacionados: ['cine-2024'],
        conteo: { estado: 'sin-datos', en: null, nota: null },
      }),
    ],
  },
  'respuestas.json': [
    {
      caso: 'cine-2024',
      fecha: '2024-02-01',
      firma: 'Cinepremio',
      texto: 'No fuimos nosotros.',
      comprobada: 'Por correo',
    },
  ],
  'cantidades.json': { 'cine-2024': { n: 300, unidad: 'registros' } },
  'instituciones.json': {
    instituciones: [{ n: 'INE', e: ['INE', 'INE (personal)'], m: ['cine-2024'], nota: 'Antes IFE.' }],
    reparto: {},
    aparte: [],
  },
  'cortos.json': {},
  'anexos/lista.csv': 'a,b\n"x; \'y\'",2\n',
};

const base = new DatabaseSync(':memory:');
base.exec(readFileSync(new URL('../migraciones/0001_esquema.sql', import.meta.url), 'utf8'));
const filas = enFilas(DATOS);

for (const c of filas.casos) {
  base.prepare('INSERT INTO casos (id, orden, ficha) VALUES (?, ?, ?)').run(c.id, c.orden, c.ficha);
}

for (const p of filas.piezas) {
  base
    .prepare('INSERT INTO piezas (archivo, parte, clave, orden, valor) VALUES (?, ?, ?, ?, ?)')
    .run(p.archivo, p.parte, p.clave, p.orden, p.valor);
}

const vistas: string[] = [];

const prepara = (sql: string, v: unknown[] = []): ReturnType<NonNullable<EntornoMcp['BD']>['prepare']> => ({
  bind: (...x) => prepara(sql, x),
  all: async <T>() => {
    const results = base.prepare(sql).all(...(v as string[])) as T[];
    vistas.push(JSON.stringify(results));
    return { results };
  },
});

const BD: EntornoMcp['BD'] = { prepare: (sql) => prepara(sql) };

// La respuesta es JSON libre: cada prueba revisa la parte que le toca.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Json = any;
type R = { status: number; j: Json };

async function manda(
  cuerpo: unknown,
  cabeceras: Record<string, string> = {},
  env: EntornoMcp = { BD },
): Promise<R> {
  const r = await mcp(
    new Request('https://sitio.example/mcp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '203.0.113.9', ...cabeceras },
      body: typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo),
    }),
    env,
  );
  const t = await r.text();
  return { status: r.status, j: t ? JSON.parse(t) : undefined };
}

const rpc = (method: string, params?: object) => ({ jsonrpc: '2.0', id: 1, method, params });

async function usa(name: string, args: object, env?: EntornoMcp) {
  const { j } = await manda(rpc('tools/call', { name, arguments: args }), {}, env);
  return {
    mal: j.result.isError === true,
    texto: j.result.content[0].text as string,
    d: j.result.structuredContent,
  };
}

const ids = (d: Json) => d.casos.map((c: Json) => c.id);

test('los archivos pasan por la base y regresan iguales', () => {
  assert.deepEqual(enArchivos({ casos: filas.casos, piezas: filas.piezas }), DATOS);
});

test('busca por institución, fecha, certeza, dato, riesgo y estado de la República', async () => {
  for (const [a, espera] of [
    [{}, ['ine-2026', 'ine-personal-2025', 'cine-2024', 'hospital-2023']],
    [{ institucion: 'ine' }, ['ine-2026', 'ine-personal-2025']],
    [{ institucion: 'cinep' }, ['cine-2024']],
    [{ institucion: 'Instituto Nacional Electoral' }, ['ine-2026', 'ine-personal-2025']],
    [{ desde: '2024-01-01', hasta: '2025-12-31' }, ['ine-personal-2025', 'cine-2024']],
    [{ certeza: 'documentada' }, ['hospital-2023']],
    [{ dato: 'teléfonos'.slice(0, 8) }, ['ine-personal-2025']],
    [{ dato: 'INE' }, ['ine-personal-2025']],
    [{ riesgo: 'medio' }, ['cine-2024']],
    [{ entidad_federativa: 'cdmx' }, ['cine-2024']],
    [{ entidad_federativa: 'JALISCO', dato: 'salud' }, ['hospital-2023']],
    [{ institucion: 'nadie' }, []],
  ] as const) {
    assert.deepEqual(ids((await usa('buscar_casos', a)).d), espera, JSON.stringify(a));
  }
  const p = (await usa('buscar_casos', { limite: 1, saltar: 1 })).d;
  assert.deepEqual([ids(p), p.total, p.siguiente], [['ine-personal-2025'], 4, 2]);
});

test('cada caso dice su certeza, quién dio la cifra, sus fuentes y su enlace', async () => {
  const { d } = await usa('buscar_casos', {});
  for (const c of d.casos) {
    assert.ok(
      c.certeza.nombre &&
        c.certeza.que &&
        (c.cifra.quien_la_dio || c.cifra.cantidad === null) &&
        c.fuentes.length,
    );
    assert.match(c.enlace, new RegExp(`^https://.+/caso/${c.id}/$`));
  }
  assert.match(d.casos[0].cifra.nota, /No se sabe/);
  assert.equal(d.casos[1].cifra.quien_la_dio, 'el atacante');
  assert.equal(d.casos[1].cifra.nota, 'No es una cifra confirmada.');
  assert.deepEqual([d.casos[2].cifra.cantidad, d.casos[2].cifra.unidad], [300, 'registros']);
  assert.match(d.casos[2].cifra.quien_la_dio, /No es una cifra confirmada/);
  assert.equal(d.casos[1].fecha, '2025-05');
  assert.match(d.casos[3].ojo, /No consta que salieran datos/);
});

test('abre un caso por su id o su enlace, con la respuesta que mandó la entidad', async () => {
  for (const id of ['cine-2024', 'https://brechasmexico.com/caso/cine-2024/']) {
    assert.equal((await usa('abrir_caso', { id })).d.respuestas_publicadas[0].texto, 'No fuimos nosotros.');
  }
  assert.ok((await usa('abrir_caso', { id: 'no-existe' })).mal);
});

test('junta los casos de una institución y separa donde solo se le menciona', async () => {
  const { d } = await usa('ver_institucion', { nombre: 'ine' });
  assert.deepEqual(
    [d.institucion, d.total, ids(d), d.se_le_menciona_en[0].id],
    ['INE', 2, ['ine-2026', 'ine-personal-2025'], 'cine-2024'],
  );
  assert.match((await usa('ver_institucion', { nombre: 'Nadie' })).d.nada, /No prueba|no prueba/);
});

test('los anuncios sin confirmar nunca se piden a la base ni salen', async () => {
  for (const a of [{ institucion: 'Empresa Secreta' }, {}]) {
    assert.doesNotMatch((await usa('buscar_casos', a)).texto, /Secreta/);
  }
  assert.doesNotMatch(
    (await usa('ver_institucion', { nombre: 'Empresa Secreta' })).texto,
    /Secreta|sin-confirmar/,
  );
  assert.doesNotMatch(vistas.join(), /Secreta|supuestos/);
});

test('rechaza entradas maliciosas sin tocar la base', async () => {
  const antes = base.prepare('SELECT count(*) AS n FROM cambios').get()!.n;
  for (const [h, a] of [
    ['abrir_caso', { id: "x' OR 1=1 --" }],
    ['abrir_caso', { id: ['ine-2026'] }],
    ['abrir_caso', { id: '../../etc' }],
    ['abrir_caso', {}],
    ['abrir_caso', { id: 'a'.repeat(5000) }],
    ['buscar_casos', { institucion: 'a'.repeat(101) }],
    ['buscar_casos', { institucion: { $ne: '' } }],
    ['buscar_casos', { institucion: '%%%' }],
    ['buscar_casos', { limite: 1e9 }],
    ['buscar_casos', { limite: 1.5 }],
    ['buscar_casos', { saltar: -1 }],
    ['buscar_casos', { saltar: 41 }],
    ['buscar_casos', { desde: '2026-02-30' }],
    ['buscar_casos', { desde: '2026-05-01', hasta: '2026-01-01' }],
    ['buscar_casos', { certeza: 'toString' }],
    ['buscar_casos', { riesgo: 'x' }],
    ['buscar_casos', { entidad_federativa: 'constructor' }],
    ['buscar_casos', { dato: 'constructor' }],
    ['buscar_casos', { sql: 'DROP TABLE casos' }],
    ['ver_institucion', { nombre: '' }],
  ] as const) {
    assert.ok((await usa(h, a)).mal, `${h} ${JSON.stringify(a).slice(0, 80)}`);
  }
  assert.equal((await usa('buscar_casos', { institucion: "'; DROP TABLE casos; --" })).d.total, 0);
  assert.ok((await usa('buscar_casos', JSON.parse('{"__proto__": 1}'))).mal);
  assert.equal(base.prepare('SELECT count(*) AS n FROM cambios').get()!.n, antes);
});

test('una falla de la base no cuenta detalles', async () => {
  const r = await usa(
    'buscar_casos',
    {},
    {
      BD: {
        prepare: () => {
          throw new Error('D1_ERROR secreto');
        },
      },
    },
  );
  assert.ok(r.mal);
  assert.doesNotMatch(r.texto, /secreto|D1/);
});

test('hay un límite por dirección IP, y las IPv6 de una misma casa cuentan juntas', async () => {
  const claves: string[] = [];
  const r = await usa(
    'buscar_casos',
    {},
    {
      BD,
      LIMITE_MCP: {
        limit: async ({ key }) => {
          claves.push(key);
          return { success: false };
        },
      },
    },
  );
  assert.ok(r.mal);
  assert.match(r.texto, /Espera un minuto/);
  assert.deepEqual(claves, ['203.0.113.9']);
  assert.equal(quien('2001:db8:1:2:aaaa::1'), quien('2001:0DB8:1:2:bbbb:0:0:9'));
  assert.notEqual(quien('2001:db8:1:2::1'), quien('2001:db8:1:3::1'));
  assert.equal(quien('2001:db8::1'), '2001:db8:0:0');
});

const V = '2026-07-28';

const meta = (version = V) => ({
  _meta: {
    'io.modelcontextprotocol/protocolVersion': version,
    'io.modelcontextprotocol/clientCapabilities': {},
  },
});

test('habla la versión vigente del protocolo', async () => {
  const cab = (m: string, n?: string) => ({
    'MCP-Protocol-Version': V,
    'Mcp-Method': m,
    ...(n && { 'Mcp-Name': n }),
  });
  const d = await manda(rpc('server/discover', meta()), cab('server/discover'));
  assert.deepEqual(
    [d.j.result.resultType, d.j.result.supportedVersions, d.j.result.cacheScope],
    ['complete', [V], 'public'],
  );
  assert.equal((await manda(rpc('tools/list', meta()), cab('tools/list'))).j.result.tools.length, 3);
  assert.equal(
    (
      await manda(
        rpc('tools/call', { name: 'abrir_caso', arguments: { id: 'ine-2026' }, ...meta() }),
        cab('tools/call', 'abrir_caso'),
      )
    ).j.result.structuredContent.id,
    'ine-2026',
  );
  for (const [r, status, code] of [
    [await manda(rpc('tools/list', meta()), cab('tools/call')), 400, -32020],
    [
      await manda(rpc('tools/call', { name: 'abrir_caso', ...meta() }), cab('tools/call', 'otra')),
      400,
      -32020,
    ],
    [
      await manda(rpc('tools/list', meta('2030-01-01')), {
        ...cab('tools/list'),
        'MCP-Protocol-Version': '2030-01-01',
      }),
      400,
      -32022,
    ],
    [await manda(rpc('nada', meta()), cab('nada')), 404, -32601],
    [await manda(rpc('tools/list'), cab('tools/list')), 400, -32602],
  ] as const) {
    assert.deepEqual([r.status, r.j.error.code], [status, code]);
  }
});

test('habla las versiones anteriores, que empiezan con initialize', async () => {
  for (const v of ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05']) {
    assert.equal((await manda(rpc('initialize', { protocolVersion: v }))).j.result.protocolVersion, v);
  }
  assert.equal((await manda({ jsonrpc: '2.0', method: 'notifications/initialized' })).status, 202);
  assert.deepEqual((await manda(rpc('ping'))).j.result, {});
  assert.equal(
    (await manda(rpc('tools/list'), { 'MCP-Protocol-Version': '2025-06-18' })).j.result.tools.length,
    3,
  );
});

test('rechaza lo que no es una petición', async () => {
  for (const [c, status] of [
    ['no es json', 400],
    ['', 400],
    ['null', 400],
    ['[]', 400],
    [[rpc('ping'), rpc('ping')], 400],
    [{ jsonrpc: '1.0', id: 1, method: 'ping' }, 400],
    [{ jsonrpc: '2.0', id: {}, method: 'ping' }, 400],
    [{ jsonrpc: '2.0', id: 1, method: 'ping', params: [] }, 400],
    ['a'.repeat(70_000), 413],
  ] as const) {
    assert.equal((await manda(c)).status, status, JSON.stringify(c).slice(0, 60));
  }
  assert.equal((await manda(rpc('tools/call', { name: 'toString' }))).j.error.code, -32602);
  const pide = (method: string, h: Record<string, string> = {}) =>
    mcp(new Request('https://sitio.example/mcp', { method, headers: h }), { BD });
  assert.equal((await pide('GET')).status, 405);
  assert.equal(
    (await pide('GET', { Accept: 'text/html' })).headers.get('Location'),
    'https://brechasmexico.com/conectar/',
  );
  assert.equal((await pide('OPTIONS')).status, 204);
});

test('la base anota cada cambio y rechaza lo que no es válido', () => {
  base.exec("UPDATE casos SET ficha = json_set(ficha, '$.riesgo', 'bajo') WHERE id = 'ine-2026'");
  const c = base.prepare('SELECT * FROM cambios ORDER BY id DESC LIMIT 1').get()!;
  assert.deepEqual(
    [c.clave, c.motivo, JSON.parse(c.antes as string).riesgo, JSON.parse(c.despues as string).riesgo],
    ['ine-2026', 'Sin motivo: se hizo a mano', 'alto', 'bajo'],
  );
  assert.throws(() =>
    base.exec("UPDATE casos SET ficha = json_set(ficha, '$.estado', 'cierto') WHERE id = 'ine-2026'"),
  );
  assert.throws(() =>
    base.exec("UPDATE casos SET ficha = json_set(ficha, '$.fuentes', json('[]')) WHERE id = 'ine-2026'"),
  );
  assert.throws(() => base.exec("INSERT INTO sesion VALUES (1, 'x', 0)"), /La base cambió/);
});
