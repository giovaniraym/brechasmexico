// Las alertas por correo: pedirlas, confirmarlas, cambiar la lista y darse de baja. El envío está en reparto.ts.
// De cada persona se guarda su correo cifrado y lo que marcó. Cómo funciona: docs/alertas.md
import { SITIO } from '../../src/config.ts';
import { esCorreo, HORAS, TOPE } from '../../src/lib/alertas.ts';
import { TRAMPA } from '../../src/lib/formularios.ts';
import { MARCAS } from '../../src/lib/marcas.ts';
import { contesta, desdeLaWeb, entrega, lee, noEsHumano } from '../comun.ts';
import { ahora, borra, cabeHoy, hace, prepara, todos, type EntornoAlertas, type Listo } from './base.ts';
import { rebotes } from './envio.ts';
import { nuevoId } from './llaves.ts';
import { mandaConfirmar } from './reparto.ts';

export type { EntornoAlertas } from './base.ts';

const VENCIDO = 'Este enlace ya venció o ya se usó.';
/** Con más correos que estos esperando, llegarían después de un día. Mejor decirlo que hacer esperar. */
const ESPERANDO = 90;

type Datos = Record<string, unknown>;

export async function alertas(
  pedido: Request,
  env: EntornoAlertas,
  url: URL,
  ctx?: { waitUntil(p: Promise<unknown>): void },
): Promise<Response> {
  const [, , , que = '', ficha] = url.pathname.split('/');
  if (que === 'resend') return avisaResend(pedido, env);
  if (que === 'baja' && ficha) return bajaDirecta(pedido, env, ficha);
  return desdeLaWeb(pedido, url, async () => {
    const sigue = que === '' ? pide : Object.hasOwn(CON_FICHA, que) ? CON_FICHA[que]! : undefined;
    if (!sigue || ficha) return contesta(404, 'No existe.');
    const listo = await prepara(env);
    if (!listo || !env.TURNSTILE_SECRETO) return contesta(503, 'Las alertas todavía no están abiertas.');
    const datos = await lee(pedido);
    if (datos instanceof Response) return datos;
    return sigue(listo, datos, pedido, ctx);
  });
}

/** Los nombres que se pueden pedir: los de la lista y los que ya están en el registro. Así nadie nos hace enviar un texto suyo. */
async function losConocidos({ registro }: Listo, x: unknown): Promise<string[] | undefined> {
  if (!Array.isArray(x) || !x.length || x.length > TOPE) return undefined;
  if (!x.every((n): n is string => typeof n === 'string' && n.length <= 200)) return undefined;
  const nombres = [...new Set(x)];
  const otros = nombres.filter((n) => !MARCAS.some(([k]) => k === n));
  if (!otros.length) return nombres;
  const [r] = await todos<{ n: number }>(
    registro,
    'SELECT count(DISTINCT entidad) AS n FROM casos WHERE entidad IN (SELECT value FROM json_each(?))',
    JSON.stringify(otros),
  );
  return r!.n === otros.length ? nombres : undefined;
}
const MAL_LOS_NOMBRES = `Marca entre 1 y ${TOPE} nombres de la lista.`;

async function pide(
  l: Listo,
  datos: Datos,
  pedido: Request,
  ctx?: { waitUntil(p: Promise<unknown>): void },
): Promise<Response> {
  const { base, env } = l;
  // A un programa se le dice que sí, para que no pruebe otra vez.
  if (datos[TRAMPA]) return contesta(200);
  const correo = typeof datos.correo === 'string' ? datos.correo.trim() : '';
  if (!esCorreo(correo)) return contesta(400, 'Revisa el correo.');
  const nombres = await losConocidos(l, datos.nombres);
  if (!nombres) return contesta(400, MAL_LOS_NOMBRES);
  // La dirección IP solo se usa para contar en este minuto. No se guarda.
  const ip = pedido.headers.get('CF-Connecting-IP') ?? '';
  if (env.LIMITE_ALERTAS && !(await env.LIMITE_ALERTAS.limit({ key: ip })).success) {
    return contesta(429, 'Son muchos intentos seguidos. Espera un minuto.');
  }
  const spam = await noEsHumano(env.TURNSTILE_SECRETO!, datos.prueba_humana);
  if (spam) return spam;

  const [{ n }] = (await todos<{ n: number }>(
    base,
    'SELECT count(*) AS n FROM pedidos WHERE enviado IS NULL',
  )) as [{ n: number }];
  if (n >= ESPERANDO) return contesta(503, 'Hoy ya no podemos enviar más correos. Inténtalo mañana.');

  const huella = await l.llaves.huella(correo);
  const tarde = !(await cabeHoy(base));
  const [antes] = await todos<{ id: string }>(base, 'SELECT id FROM pedidos WHERE huella = ?', huella);
  const id = antes?.id ?? nuevoId();
  // A cada dirección se le manda como mucho un correo al día. Si ya lo tiene, el mismo enlace trae la lista nueva.
  await todos(
    base,
    `INSERT INTO pedidos (id, huella, correo, nombres, creado) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT (huella) DO UPDATE SET nombres = excluded.nombres, enviado = CASE WHEN enviado < ? THEN NULL ELSE enviado END`,
    id,
    huella,
    await l.llaves.cifra(correo, id),
    JSON.stringify(nombres),
    ahora(),
    hace(24),
  );
  // Se envía después de contestar: ni la respuesta ni lo que tarda dicen si ese correo ya estaba.
  const envio = mandaConfirmar(l, huella);
  if (ctx) ctx.waitUntil(envio);
  else await envio;
  return entrega(tarde ? { ok: true, tarde } : { ok: true });
}

async function pedidoDe({ base, llaves }: Listo, ficha: unknown) {
  const id = await llaves.abre('confirmar', ficha);
  if (!id) return undefined;
  const [p] = await todos<{ id: string; huella: string; correo: string; nombres: string }>(
    base,
    'SELECT id, huella, correo, nombres FROM pedidos WHERE id = ? AND enviado > ?',
    id,
    hace(HORAS),
  );
  return p;
}
const marcasDe = async (l: Listo, id: string) =>
  (
    await todos<{ nombre: string }>(l.base, 'SELECT nombre FROM marcas WHERE persona = ? ORDER BY nombre', id)
  ).map((m) => m.nombre);

async function ver(l: Listo, { ficha }: Datos): Promise<Response> {
  const p = await pedidoDe(l, ficha);
  if (p) return entrega({ nombres: JSON.parse(p.nombres) as string[] });
  const id = await l.llaves.abre('persona', ficha);
  const nombres = id ? await marcasDe(l, id) : [];
  return nombres.length ? entrega({ nombres }) : contesta(404, VENCIDO);
}

const ponMarcas = (l: Listo, id: string, nombres: string[]) => [
  l.base.prepare('DELETE FROM marcas WHERE persona = ?').bind(id),
  l.base
    .prepare('INSERT INTO marcas (persona, nombre) SELECT ?, value FROM json_each(?)')
    .bind(id, JSON.stringify(nombres)),
];

async function confirmar(l: Listo, { ficha }: Datos): Promise<Response> {
  const p = await pedidoDe(l, ficha);
  if (!p) return contesta(404, VENCIDO);
  const [ya] = await todos<{ id: string }>(l.base, 'SELECT id FROM personas WHERE huella = ?', p.huella);
  const id = ya?.id ?? nuevoId();
  const nuevos = JSON.parse(p.nombres) as string[];
  // Quien ya tenía alertas conserva las suyas. Si no caben todas, van primero las que acaba de pedir.
  const nombres = ya ? [...new Set([...nuevos, ...(await marcasDe(l, id))])].slice(0, TOPE) : nuevos;
  const correo = await l.llaves.cifra(await l.llaves.descifra(p.correo, p.id), id);
  await l.base.batch([
    ...(ya
      ? []
      : [
          l.base
            .prepare('INSERT INTO personas (id, huella, correo, confirmada) VALUES (?, ?, ?, ?)')
            .bind(id, p.huella, correo, ahora()),
        ]),
    ...ponMarcas(l, id, nombres),
    l.base.prepare('DELETE FROM pedidos WHERE id = ?').bind(p.id),
  ]);
  return entrega({ nombres, ficha: await l.llaves.ficha('persona', id) });
}

async function personaDe(l: Listo, ficha: unknown) {
  const id = await l.llaves.abre('persona', ficha);
  if (!id) return undefined;
  return (
    await todos<{ id: string; huella: string }>(l.base, 'SELECT id, huella FROM personas WHERE id = ?', id)
  )[0];
}

async function cambiar(l: Listo, datos: Datos): Promise<Response> {
  const p = await personaDe(l, datos.ficha);
  if (!p) return contesta(404, VENCIDO);
  const nombres = await losConocidos(l, datos.nombres);
  if (!nombres) return contesta(400, MAL_LOS_NOMBRES);
  await l.base.batch(ponMarcas(l, p.id, nombres));
  return entrega({ nombres });
}

/** Si el enlace es nuestro, la respuesta es que sí, aunque ya se haya dado de baja antes. */
async function deBaja(l: Listo, ficha: unknown): Promise<boolean> {
  if (!(await l.llaves.abre('persona', ficha))) return false;
  const p = await personaDe(l, ficha);
  if (p) await borra(l.base, p.huella);
  return true;
}
const baja = async (l: Listo, { ficha }: Datos) =>
  (await deBaja(l, ficha)) ? entrega({ nombres: [] }) : contesta(404, VENCIDO);

const CON_FICHA: Record<string, (l: Listo, datos: Datos) => Promise<Response>> = {
  ver,
  confirmar,
  cambiar,
  baja,
};

/** El botón de cancelar suscripción de Gmail y otros: lo llama su servidor, no la web. */
async function bajaDirecta(pedido: Request, env: EntornoAlertas, ficha: string): Promise<Response> {
  // Quien abre esa dirección en el navegador termina en la página, donde ve que ya quedó.
  if (pedido.method !== 'POST') {
    return Response.redirect(`${SITIO.url}/alertas/#baja=${encodeURIComponent(ficha)}`, 302);
  }
  const l = await prepara(env);
  if (!l) return contesta(503, 'Inténtalo más tarde.');
  return new Response(null, { status: (await deBaja(l, ficha)) ? 200 : 404 });
}

/** Resend avisa cuando un correo ya no existe o alguien lo marcó como spam. Se da de baja solo. */
async function avisaResend(pedido: Request, env: EntornoAlertas): Promise<Response> {
  if (pedido.method !== 'POST') return contesta(405, 'No existe.');
  const l = await prepara(env);
  if (!l || !env.RESEND_WEBHOOK) return contesta(503, 'Falta configurar.');
  const correos = await rebotes(pedido, await pedido.text(), env.RESEND_WEBHOOK);
  if (!correos) return contesta(401, 'La firma no coincide.');
  for (const c of correos) await borra(l.base, await l.llaves.huella(c));
  return contesta(200);
}
