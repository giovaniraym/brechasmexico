// Recibe los formularios y los manda por correo. No guarda nada ni escribe en los registros.
// El servidor MCP está en mcp.ts. La web va aparte, en Vercel, así que el navegador llama desde otra dirección.
import { SITIO } from '../src/config.ts';
import { FORMULARIOS, limpia, redacta, revisa, TRAMPA, type Tipo } from '../src/lib/formularios.ts';
import { mcp, type EntornoMcp } from './mcp.ts';

export interface Entorno extends EntornoMcp {
  CORREO: {
    send(m: {
      to: string;
      from: { email: string; name: string };
      replyTo?: string;
      subject: string;
      text: string;
    }): Promise<unknown>;
  };
  /** A dónde llegan los mensajes. Es un secreto para que no aparezca en el repositorio. */
  DESTINO?: string;
  /** Desde qué dirección de tu dominio salen. */
  REMITENTE?: string;
  TURNSTILE_SECRETO?: string;
}

const MAXIMO = 64_000;
const WEB = [SITIO.url, SITIO.url.replace('://', '://www.')];

/** Desde dónde se puede enviar: la web, con www o sin www, o esta misma dirección cuando se prueba en una computadora. */
const permitido = (origen: string | null, url: URL) =>
  (origen !== null && WEB.includes(origen)) || origen === url.origin;

const contesta = (estado: number, error?: string) =>
  Response.json(error ? { error } : { ok: true }, {
    status: estado,
    headers: { 'Cache-Control': 'no-store' },
  });

export default {
  async fetch(pedido: Request, env: Entorno): Promise<Response> {
    const url = new URL(pedido.url);
    if (url.pathname === '/') return Response.redirect(SITIO.url, 302);
    if (url.pathname === '/mcp' || url.pathname === '/mcp/') return mcp(pedido, env);
    if (url.pathname !== '/api/formularios') return contesta(404, 'No existe.');
    const origen = pedido.headers.get('Origin');
    const r =
      pedido.method === 'OPTIONS'
        ? new Response(null, {
            status: 204,
            headers: {
              'Access-Control-Allow-Methods': 'POST',
              'Access-Control-Allow-Headers': 'Content-Type',
              'Access-Control-Max-Age': '86400',
            },
          })
        : await recibe(pedido, env, url);
    r.headers.set('Vary', 'Origin');
    if (origen && permitido(origen, url)) r.headers.set('Access-Control-Allow-Origin', origen);
    return r;
  },
};

async function recibe(pedido: Request, env: Entorno, url: URL): Promise<Response> {
  if (pedido.method !== 'POST') return contesta(405, 'Aquí solo se envían formularios.');
  if (!permitido(pedido.headers.get('Origin'), url)) {
    return contesta(403, 'El formulario se tiene que enviar desde el sitio.');
  }
  if (!env.DESTINO || !env.REMITENTE || !env.TURNSTILE_SECRETO) {
    return contesta(503, 'El buzón todavía no está abierto.');
  }

  const crudo = await pedido.text();
  if (crudo.length > MAXIMO) return contesta(413, 'El mensaje es muy largo.');
  let datos: Record<string, unknown>;
  try {
    datos = JSON.parse(crudo);
  } catch {
    return contesta(400, 'No se pudo leer el mensaje.');
  }
  if (typeof datos !== 'object' || datos === null) return contesta(400, 'No se pudo leer el mensaje.');
  if (typeof datos.tipo !== 'string' || !Object.hasOwn(FORMULARIOS, datos.tipo)) {
    return contesta(400, 'Ese formulario no existe.');
  }
  // A un programa se le dice que sí, para que no pruebe otra vez.
  if (datos[TRAMPA]) return contesta(200);

  const tipo = datos.tipo as Tipo;
  const v = limpia(tipo, datos);
  const mal = revisa(tipo, v);
  if (mal) return contesta(400, mal);

  // La dirección IP es opcional aquí y no se manda.
  let humano: boolean;
  try {
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret: env.TURNSTILE_SECRETO, response: String(datos.prueba_humana ?? '') }),
    });
    humano = ((await r.json()) as { success?: boolean }).success === true;
  } catch {
    return contesta(502, 'No se pudo hacer la comprobación contra el spam.');
  }
  if (!humano) return contesta(403, 'No pasó la comprobación contra el spam. Inténtalo otra vez.');

  const que = (v.caso || v.paso || '').replace(/\s+/g, ' ').slice(0, 80);
  const enlace = v.caso ? `\n\n${SITIO.url}/caso/${v.caso}/` : '';
  try {
    await env.CORREO.send({
      to: env.DESTINO,
      from: { email: env.REMITENTE, name: 'Formularios' },
      ...(v.correo && { replyTo: v.correo }),
      subject: `${FORMULARIOS[tipo].asunto}: ${que}`,
      text: redacta(tipo, v) + enlace,
    });
  } catch {
    return contesta(502, 'No se pudo enviar.');
  }
  return contesta(200);
}
