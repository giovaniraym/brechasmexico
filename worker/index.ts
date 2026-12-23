// Recibe los formularios y los manda por correo. No los guarda ni escribe en el registro.
// El servidor MCP está en mcp.ts y las alertas por correo en alertas/. La web va aparte, en Vercel, así que el navegador
// llama desde otra dirección.
import { SITIO } from '../src/config.ts';
import { FORMULARIOS, limpia, redacta, revisa, TRAMPA, type Tipo } from '../src/lib/formularios.ts';
import { alertas, type EntornoAlertas } from './alertas/index.ts';
import { reparte } from './alertas/reparto.ts';
import { contesta, desdeLaWeb, lee, noEsHumano } from './comun.ts';
import { mcp, type EntornoMcp } from './mcp.ts';

export interface Entorno extends EntornoMcp, EntornoAlertas {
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

/** Lo que Cloudflare deja terminar después de contestar. */
export interface Contexto {
  waitUntil(p: Promise<unknown>): void;
}

export default {
  async fetch(pedido: Request, env: Entorno, ctx?: Contexto): Promise<Response> {
    const url = new URL(pedido.url);
    if (url.pathname === '/') return Response.redirect(SITIO.url, 302);
    if (url.pathname === '/mcp' || url.pathname === '/mcp/') return mcp(pedido, env);
    if (url.pathname === '/api/formularios') return desdeLaWeb(pedido, url, () => recibe(pedido, env));
    if (/^\/api\/alertas(\/|$)/.test(url.pathname)) return alertas(pedido, env, url, ctx);
    return contesta(404, 'No existe.');
  },
  /** Cada 15 minutos: envía las alertas que estén en la cola. */
  async scheduled(_: unknown, env: Entorno): Promise<void> {
    await reparte(env);
  },
};

async function recibe(pedido: Request, env: Entorno): Promise<Response> {
  if (!env.DESTINO || !env.REMITENTE || !env.TURNSTILE_SECRETO) {
    return contesta(503, 'El buzón todavía no está abierto.');
  }
  const datos = await lee(pedido);
  if (datos instanceof Response) return datos;
  if (typeof datos.tipo !== 'string' || !Object.hasOwn(FORMULARIOS, datos.tipo)) {
    return contesta(400, 'Ese formulario no existe.');
  }
  // A un programa se le dice que sí, para que no pruebe otra vez.
  if (datos[TRAMPA]) return contesta(200);

  const tipo = datos.tipo as Tipo;
  const v = limpia(tipo, datos);
  const mal = revisa(tipo, v);
  if (mal) return contesta(400, mal);
  const spam = await noEsHumano(env.TURNSTILE_SECRETO, datos.prueba_humana);
  if (spam) return spam;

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
