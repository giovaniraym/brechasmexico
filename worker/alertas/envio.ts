// Lo único que sabe de Resend. Para cambiar de servicio basta con reescribir este archivo.
import type { Correo } from '../../src/lib/alertas.ts';
import { SITIO } from '../../src/config.ts';
import { hmac, iguales } from './llaves.ts';

/** Lo que permite el plan gratis en un día, menos diez para pruebas. El día empieza a medianoche UTC, como el de Resend. */
export const POR_DIA = 90;
/** Mientras haya avisos en cola, estos se apartan para quienes están confirmando su correo. */
export const PARA_CONFIRMAR = 30;

export interface EntornoEnvio {
  RESEND_CLAVE?: string;
  RESEND_WEBHOOK?: string;
  /** Solo en tu computadora: en lugar de enviar, escribe el correo en la terminal. */
  ALERTAS_PRUEBA?: string;
}
export interface Carta extends Correo {
  para: string;
  /** Con la misma clave, Resend no manda dos veces el mismo correo durante 24 horas. */
  unica: string;
  /** Dirección para el botón de cancelar la suscripción que ponen Gmail y otros. */
  baja?: string;
}
/** `tope`: ya no caben más hoy. `luego`: falló y se puede repetir. `mal`: ese correo no se va a poder enviar. */
export type Resultado = 'enviado' | 'tope' | 'luego' | 'mal';

export async function envia(env: EntornoEnvio, c: Carta): Promise<Resultado> {
  if (env.ALERTAS_PRUEBA) {
    // Los enlaces van a la web de tu computadora, para poder abrirlos.
    const texto = c.texto.replaceAll(SITIO.url, 'http://localhost:8787');
    console.log(
      `\n--- Correo de prueba. No se envió ---\nPara: ${c.para}\nAsunto: ${c.asunto}\n\n${texto}\n`,
    );
    return 'enviado';
  }
  let r: Response;
  try {
    r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_CLAVE}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': c.unica,
      },
      body: JSON.stringify({
        from: `${SITIO.nombre} <${SITIO.correos.alertas}>`,
        to: [c.para],
        reply_to: SITIO.correos.contacto,
        subject: c.asunto,
        html: c.html,
        text: c.texto,
        ...(c.baja && {
          headers: {
            'List-Unsubscribe': `<${c.baja}>`,
            'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
          },
        }),
      }),
    });
  } catch {
    return 'luego';
  }
  if (r.ok) return 'enviado';
  const { name = '' } = (await r.json().catch(() => ({}))) as { name?: string };
  if (/quota_exceeded/.test(name)) return 'tope';
  // Ya se había enviado con esta clave y el texto cambió después. Repetirlo sería mandarlo dos veces.
  if (name === 'invalid_idempotent_request') return 'enviado';
  // Una clave vencida o un dominio sin verificar no es culpa de la dirección: se queda en la cola.
  return r.status === 400 || r.status === 422 ? 'mal' : 'luego';
}

const TOLERANCIA = 5 * 60;

/** Los correos que rebotaron o que alguien marcó como spam. `undefined` si el mensaje no viene de Resend. */
export async function rebotes(
  pedido: Request,
  crudo: string,
  secreto: string,
): Promise<string[] | undefined> {
  const de = (n: string) => pedido.headers.get(`svix-${n}`) ?? '';
  if (!(Math.abs(Date.now() / 1000 - Number(de('timestamp'))) < TOLERANCIA)) return undefined;
  const clave = Uint8Array.from(atob(secreto.replace(/^whsec_/, '')), (c) => c.charCodeAt(0));
  const firma = btoa(String.fromCharCode(...(await hmac(clave, `${de('id')}.${de('timestamp')}.${crudo}`))));
  if (
    !de('signature')
      .split(' ')
      .some((x) => iguales(x, `v1,${firma}`))
  ) {
    return undefined;
  }
  let m: { type?: string; data?: { to?: string[] | string; bounce?: { type?: string } } };
  try {
    m = JSON.parse(crudo);
  } catch {
    return [];
  }
  // Solo el rebote definitivo. Uno pasajero, como un buzón lleno, no le quita sus alertas a nadie.
  const fuera =
    m.type === 'email.complained' || (m.type === 'email.bounced' && m.data?.bounce?.type === 'Permanent');
  return fuera ? [m.data?.to ?? []].flat() : [];
}
