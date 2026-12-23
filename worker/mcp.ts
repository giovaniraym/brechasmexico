// Servidor MCP público y de solo lectura, en /mcp: deja que un asistente de IA consulte el registro.
// Aquí va el protocolo. Lo que lee está en mcp/registro.ts y lo que ofrece, en mcp/herramientas.ts.
// El protocolo sin sesiones está adaptado de brechas.es, de Miguel Ángel Durán (midudev), con licencia MIT.
// Su aviso está en LICENSES/brechas.es.txt.
import { SITIO } from '../src/config.ts';
import { exige, HERRAMIENTAS, Invalido } from './mcp/herramientas.ts';
import type { EntornoMcp } from './mcp/registro.ts';

export type { EntornoMcp };

// Desde la versión 2026-07-28 no hay sesiones: cada petición dice su versión en `_meta` y la repite en las cabeceras.
// Las anteriores empiezan con `initialize`, y muchos clientes todavía las usan.
const ACTUAL = '2026-07-28';
const ANTERIORES = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];
const SERVIDOR = { name: 'brechas-mexico', title: SITIO.nombre, version: '1.0.0', websiteUrl: SITIO.url };
const CAPACIDADES = { tools: {} };

const INSTRUCCIONES =
  'Consulta de solo lectura del registro ciudadano de filtraciones de datos personales en México. Al responder: di qué tan probado está cada caso (confirmado, con pruebas revisadas, reportado, en disputa o desmentido), di quién dio la cifra si no está confirmada, y enlaza la página del caso. No presentes un caso reportado o en disputa como un hecho. No sumes las cifras de varios casos: pueden repetir a las mismas personas.';

const campo = (n: string) => `io.modelcontextprotocol/${n}`;
const COMPLETO = { resultType: 'complete', _meta: { [campo('serverInfo')]: SERVIDOR } };
const GUARDABLE = { ...COMPLETO, ttlMs: 3_600_000, cacheScope: 'public' };
const LISTA = { tools: HERRAMIENTAS.map((h) => h.definicion) };
const MAXIMO = 65_536;

// Los datos son públicos y no hay cuentas ni permisos que robar, así que se aceptan peticiones desde cualquier sitio.
const CABECERAS = {
  'Access-Control-Allow-Origin': '*',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
};

const PREVIO = {
  ...CABECERAS,
  'Access-Control-Allow-Methods': 'POST',
  'Access-Control-Allow-Headers': '*, Authorization',
  'Access-Control-Max-Age': '86400',
};

class Fallo extends Error {
  code: number;
  status: number;
  data?: object;
  constructor(code: number, message: string, status = 200, data?: object) {
    super(message);
    this.code = code;
    this.status = status;
    this.data = data;
  }
}

type Params = Record<string, unknown> | undefined;

const esObjeto = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/** Las IPv6 van por bloque de /64, que es lo que se le da a una sola casa. */
export function quien(ip: string) {
  if (!ip.includes(':')) return ip;
  const [a = '', b] = ip.split('::');
  const izq = a.split(':').filter(Boolean);
  const der = b?.split(':').filter(Boolean) ?? [];
  const todo =
    b === undefined
      ? izq
      : [...izq, ...Array<string>(Math.max(0, 8 - izq.length - der.length)).fill('0'), ...der];
  return todo
    .slice(0, 4)
    .map((g) => g.replace(/^0+(?=.)/, '').toLowerCase())
    .join(':');
}

async function llama(params: Params, pedido: Request, env: EntornoMcp) {
  const h = HERRAMIENTAS.find((x) => x.definicion.name === params?.name);
  if (!h) throw new Fallo(-32602, 'Unknown tool');
  const a = params?.arguments ?? {};
  if (!esObjeto(a)) throw new Fallo(-32602, 'arguments must be an object');
  const error = (text: string) => ({ isError: true, content: [{ type: 'text', text }] });
  try {
    // La IP solo se usa para contar. No se guarda ni se escribe en ningún registro.
    if (
      env.LIMITE_MCP &&
      !(await env.LIMITE_MCP.limit({ key: quien(pedido.headers.get('CF-Connecting-IP') ?? '') })).success
    ) {
      return error('Demasiadas consultas. Espera un minuto y vuelve a intentar.');
    }
    if (!env.BD) return error('El registro no está disponible en este momento.');
    for (const k of Object.keys(a)) {
      exige(
        Object.hasOwn(h.definicion.inputSchema.properties, k),
        `No existe el argumento ${k.slice(0, 40)}. Los que hay son: ${Object.keys(h.definicion.inputSchema.properties).join(', ')}.`,
      );
    }
    const datos = await h.corre(a, env.BD);
    return { structuredContent: datos, content: [{ type: 'text', text: JSON.stringify(datos) }] };
  } catch (e) {
    // El motivo de una falla de la base no se le cuenta a nadie.
    return error(
      e instanceof Invalido
        ? e.message
        : 'El registro no está disponible en este momento. Intenta más tarde.',
    );
  }
}

/** Una cabecera. Las que no caben en ASCII llegan como =?base64?…?= */
function cabecera(pedido: Request, nombre: string) {
  const v = pedido.headers.get(nombre);
  const b = v?.match(/^=\?base64\?(.*)\?=$/)?.[1];
  if (b === undefined) return v;
  try {
    return new TextDecoder().decode(Uint8Array.from(atob(b), (c) => c.charCodeAt(0)));
  } catch {
    return null;
  }
}

async function actual(method: string, params: Params, pedido: Request, env: EntornoMcp) {
  const meta = esObjeto(params?._meta) ? params._meta : {};
  const version = meta[campo('protocolVersion')];
  const coincide = (nombre: string, valor: unknown) => {
    if (cabecera(pedido, nombre) !== valor) {
      throw new Fallo(-32020, `Header mismatch: ${nombre} must match the request body`, 400);
    }
  };
  if (typeof version !== 'string') {
    throw new Fallo(-32602, `Missing _meta field: ${campo('protocolVersion')}`, 400);
  }
  coincide('MCP-Protocol-Version', version);
  if (version !== ACTUAL) {
    throw new Fallo(-32022, 'Unsupported protocol version', 400, {
      supported: [ACTUAL],
      requested: version.slice(0, 40),
    });
  }
  if (!esObjeto(meta[campo('clientCapabilities')])) {
    throw new Fallo(-32602, `Missing _meta field: ${campo('clientCapabilities')}`, 400);
  }
  coincide('Mcp-Method', method);
  if (method === 'tools/call') coincide('Mcp-Name', params?.name ?? null);

  if (method === 'server/discover') {
    return {
      ...GUARDABLE,
      supportedVersions: [ACTUAL],
      capabilities: CAPACIDADES,
      instructions: INSTRUCCIONES,
    };
  }
  if (method === 'tools/list') return { ...GUARDABLE, ...LISTA };
  if (method === 'tools/call') return { ...COMPLETO, ...(await llama(params, pedido, env)) };
  throw new Fallo(-32601, 'Method not found', 404);
}

async function anterior(method: string, params: Params, pedido: Request, env: EntornoMcp) {
  if (method === 'initialize') {
    const v = params?.protocolVersion;
    return {
      protocolVersion: ANTERIORES.includes(v as string) ? v : ANTERIORES[0],
      capabilities: CAPACIDADES,
      serverInfo: SERVIDOR,
      instructions: INSTRUCCIONES,
    };
  }
  const version = pedido.headers.get('MCP-Protocol-Version');
  if (version && !ANTERIORES.includes(version)) {
    throw new Fallo(
      -32600,
      `Unsupported protocol version. Supported: ${[ACTUAL, ...ANTERIORES].join(', ')}`,
      400,
    );
  }
  if (method === 'ping') return {};
  if (method === 'tools/list') return LISTA;
  if (method === 'tools/call') return llama(params, pedido, env);
  throw new Fallo(-32601, 'Method not found');
}

/** La respuesta a un mensaje. Las notificaciones no llevan. */
async function atiende(m: unknown, pedido: Request, env: EntornoMcp) {
  const { jsonrpc, id, method, params } = esObjeto(m) ? m : {};
  const conId = typeof id === 'string' || typeof id === 'number';
  try {
    const esRespuesta = esObjeto(m) && (m.result !== undefined || m.error !== undefined);
    if (jsonrpc !== '2.0' || (typeof method !== 'string' && !esRespuesta)) {
      throw new Fallo(-32600, 'Invalid JSON-RPC message', 400);
    }
    if (id === undefined || esRespuesta) return undefined;
    if (!conId) throw new Fallo(-32600, 'Invalid request id', 400);
    if (params !== undefined && !esObjeto(params)) throw new Fallo(-32602, 'params must be an object', 400);
    const p = params as Params;
    const declara = esObjeto(p?._meta) && p._meta[campo('protocolVersion')] !== undefined;
    const nueva =
      method !== 'initialize' && (declara || pedido.headers.get('MCP-Protocol-Version') === ACTUAL);
    return {
      status: 200,
      cuerpo: {
        jsonrpc: '2.0',
        id,
        result: await (nueva ? actual : anterior)(method as string, p, pedido, env),
      },
    };
  } catch (e) {
    if (!(e instanceof Fallo)) throw e;
    return {
      status: e.status,
      cuerpo: {
        jsonrpc: '2.0',
        id: conId ? id : null,
        error: { code: e.code, message: e.message, data: e.data },
      },
    };
  }
}

/** Lee el cuerpo hasta el máximo, aunque no diga cuánto mide. */
async function cuerpo(pedido: Request) {
  const lector = pedido.body?.getReader();
  if (!lector) return '';
  const trozos: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await lector.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAXIMO) {
      await lector.cancel();
      return undefined;
    }
    trozos.push(value);
  }
  const todo = new Uint8Array(total);
  let i = 0;
  for (const t of trozos) {
    todo.set(t, i);
    i += t.byteLength;
  }
  return new TextDecoder().decode(todo);
}

export async function mcp(pedido: Request, env: EntornoMcp): Promise<Response> {
  if (pedido.method === 'OPTIONS') return new Response(null, { status: 204, headers: PREVIO });
  // A quien abre la dirección en su navegador se le explica cómo conectarla.
  if (pedido.method === 'GET' && pedido.headers.get('Accept')?.includes('text/html')) {
    return new Response(null, { status: 302, headers: { ...CABECERAS, Location: `${SITIO.url}/conectar/` } });
  }
  if (pedido.method !== 'POST') {
    return new Response(null, { status: 405, headers: { ...CABECERAS, Allow: 'POST, OPTIONS' } });
  }
  const rechaza = (status: number, code: number, message: string) =>
    Response.json({ jsonrpc: '2.0', id: null, error: { code, message } }, { status, headers: CABECERAS });
  const crudo = await cuerpo(pedido);
  if (crudo === undefined) return rechaza(413, -32600, 'Request too large');
  let m: unknown;
  try {
    m = JSON.parse(crudo);
  } catch {
    return rechaza(400, -32700, 'Invalid JSON');
  }
  // Los lotes solo existieron en 2025-03-26 y casi nadie los usa. Aceptarlos permitiría saltarse el límite.
  if (Array.isArray(m)) return rechaza(400, -32600, 'Send a single message per request');
  const r = await atiende(m, pedido, env);
  return r
    ? Response.json(r.cuerpo, { status: r.status, headers: CABECERAS })
    : new Response(null, { status: 202, headers: CABECERAS });
}
