// Lo que comparten los formularios y las alertas: quién puede llamar, cómo se contesta y el filtro contra el spam.
import { SITIO } from '../src/config.ts';

const MAXIMO = 64_000;
const WEB = [SITIO.url, SITIO.url.replace('://', '://www.')];

/** Desde dónde se puede enviar: la web, con www o sin www, o esta misma dirección cuando se prueba en una computadora. */
const permitido = (origen: string | null, url: URL) =>
  (origen !== null && WEB.includes(origen)) || origen === url.origin;

const responde = (estado: number, cuerpo: object) =>
  Response.json(cuerpo, { status: estado, headers: { 'Cache-Control': 'no-store' } });

export const contesta = (estado: number, error?: string) =>
  responde(estado, error ? { error } : { ok: true });
export const entrega = (cuerpo: object) => responde(200, cuerpo);

/** Lo que manda el navegador desde la web: contesta el permiso previo y deja pasar solo lo que viene de ella. */
export async function desdeLaWeb(pedido: Request, url: URL, sigue: () => Promise<Response>) {
  const origen = pedido.headers.get('Origin');
  const si = permitido(origen, url);
  let r: Response;
  if (pedido.method === 'OPTIONS') {
    r = new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Methods': 'POST',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Max-Age': '86400',
      },
    });
  } else if (pedido.method !== 'POST') r = contesta(405, 'Aquí solo se envían formularios.');
  else if (!si) r = contesta(403, 'El formulario se tiene que enviar desde el sitio.');
  else r = await sigue();
  r.headers.set('Vary', 'Origin');
  if (origen && si) r.headers.set('Access-Control-Allow-Origin', origen);
  return r;
}

/** Los datos del formulario, o la respuesta que explica por qué no se pudieron leer. */
export async function lee(pedido: Request): Promise<Record<string, unknown> | Response> {
  const crudo = await pedido.text();
  if (crudo.length > MAXIMO) return contesta(413, 'El mensaje es muy largo.');
  try {
    const datos: unknown = JSON.parse(crudo);
    if (typeof datos === 'object' && datos !== null) return datos as Record<string, unknown>;
  } catch {}
  return contesta(400, 'No se pudo leer el mensaje.');
}

/** La comprobación de Turnstile. Devuelve la respuesta de error, o nada si la pasó. */
export async function noEsHumano(secreto: string, prueba: unknown): Promise<Response | undefined> {
  // La dirección IP es opcional aquí y no se manda.
  let humano: boolean;
  try {
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret: secreto, response: String(prueba ?? '') }),
    });
    humano = ((await r.json()) as { success?: boolean }).success === true;
  } catch {
    return contesta(502, 'No se pudo hacer la comprobación contra el spam.');
  }
  return humano ? undefined : contesta(403, 'No pasó la comprobación contra el spam. Inténtalo otra vez.');
}
