// Las alertas por correo: lo que comparten la web y el Worker, y cómo se ve cada correo.
import { SITIO } from '../config.ts';
import { esc, fechaLarga, NOMBRE_ESTADO, queSalio, RIESGOS, une, type Breve } from './vistas.ts';

/** Más nombres que estos no se guardan. */
export const TOPE = 30;
/** Horas para confirmar. Después, lo que se escribió se borra. */
export const HORAS = 48;
export const esCorreo = (x: string) => x.length <= 200 && /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/.test(x);

/** Qué tan comprobado está, dicho completo. Va arriba de cada aviso, antes que el caso. */
const QUE_TANTO: Record<string, [string, string, string]> = {
  confirmada: ['#0a9a58', '#ffffff', 'La entidad o una autoridad lo reconoce.'],
  documentada: ['#8fe5b0', '#111111', 'Prensa o investigadores revisaron evidencia.'],
  presunta: [
    '#ffe08f',
    '#111111',
    'Solo consta la denuncia o lo que dice el atacante. Todavía no está comprobado.',
  ],
  disputada: [
    '#d4d4d4',
    '#111111',
    'La entidad lo niega o lo contradice, y no localizamos una prueba que lo resuelva.',
  ],
  desmentida: ['#ffffff', '#111111', 'Hay pruebas de que no ocurrió como se dijo.'],
};
/** Lo que el correo dice de cada caso. */
export type EnCorreo = Pick<
  Breve,
  'id' | 'fecha' | 'prec' | 'entidad' | 'titulo' | 'estado' | 'datos' | 'riesgo' | 'guias'
>;
export interface Correo {
  asunto: string;
  html: string;
  texto: string;
}
/** Las direcciones de cada persona. Llevan su clave después del “#”, así que no le llegan a Vercel. */
export interface Enlaces {
  cambiar: string;
  baja: string;
}

const LETRA = "font-family:'Instrument Sans',-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const p = (t: string, mas = '') =>
  `<p style="margin:0 0 14px;font-size:16px;line-height:1.5;${mas}">${t}</p>`;
const boton = (t: string, h: string) =>
  `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:22px 0"><tr><td style="background:#111111;border-radius:8px"><a href="${esc(h)}" style="display:inline-block;padding:14px 24px;color:#ffffff;font-size:17px;font-weight:600;text-decoration:none">${t}</a></td></tr></table>`;
const hoja = (
  previo: string,
  dentro: string,
  pie: string,
) => `<!doctype html><html lang="es-MX"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light"></head><body style="margin:0;background:#ffffff;color:#111111;${LETRA}">
<div style="display:none;max-height:0;overflow:hidden">${esc(previo)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:28px 20px 40px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:540px"><tr><td style="${LETRA};text-align:left">
<p style="margin:0 0 26px;font-size:18px;font-weight:700;letter-spacing:-.02em">${SITIO.nombre}</p>
${dentro}
<div style="margin-top:30px;padding-top:18px;border-top:1px solid #d4d4d4;color:#5b5b5b">${pie}</div>
</td></tr></table></td></tr></table></body></html>`;
const chico = (t: string) => `<p style="margin:0 0 8px;font-size:14px;line-height:1.5">${t}</p>`;
const liga = (t: string, h: string) => `<a href="${esc(h)}" style="color:#111111">${t}</a>`;

export function correoConfirmar(nombres: string[], enlace: string): Correo {
  const de = une(nombres);
  return {
    asunto: 'Confirma tus alertas',
    html: hoja(
      'Falta un paso para activarlas.',
      `<h1 style="margin:0 0 14px;font-size:28px;line-height:1.15;letter-spacing:-.025em">Confirma tus alertas</h1>
${p(`Alguien escribió este correo para recibir un aviso cuando registremos un caso nuevo de <b>${esc(de)}</b>.`)}${boton('Confirmar mis alertas', enlace)}${p('Si no fuiste tú, no hagas nada. No te vamos a escribir otra vez por esto.')}`,
      chico(`El enlace vence en ${HORAS} horas. Si no lo usas, borramos este correo de nuestra base.`),
    ),
    texto: `Confirma tus alertas\n\nAlguien escribió este correo para recibir un aviso cuando registremos un caso nuevo de ${de}.\n\nConfirmar mis alertas: ${enlace}\n\nSi no fuiste tú, no hagas nada. No te vamos a escribir otra vez por esto. El enlace vence en ${HORAS} horas.`,
  };
}

const enlaceCaso = (c: EnCorreo) => `${SITIO.url}/caso/${c.id}/`;
const bloque = (c: EnCorreo) => {
  const [fondo, tinta, que] = QUE_TANTO[c.estado]!;
  const filas = [
    ['Cuándo', fechaLarga(c)],
    ['Qué salió', c.datos.length ? queSalio(c.datos) : 'No se sabe qué datos'],
    ['Riesgo', RIESGOS[c.riesgo]!],
  ] as const;
  return `<p style="margin:0 0 10px"><span style="display:inline-block;padding:6px 14px;border-radius:99px;background:${fondo};color:${tinta};font-size:15px;font-weight:600${c.estado === 'desmentida' ? ';border:2px solid #111111' : ''}">${NOMBRE_ESTADO[c.estado]}</span></p>
${p(que, 'color:#5b5b5b')}<h1 style="margin:0 0 16px;font-size:26px;line-height:1.18;letter-spacing:-.025em">${esc(c.titulo)}</h1>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #d4d4d4">${filas.map(([k, v]) => `<tr><td width="90" style="padding:10px 0;border-bottom:1px solid #d4d4d4;color:#5b5b5b;font-size:15px;vertical-align:top">${k}</td><td style="padding:10px 0;border-bottom:1px solid #d4d4d4;font-size:16px">${esc(v)}</td></tr>`).join('')}</table>
${boton('Ver el caso y sus fuentes', enlaceCaso(c))}`;
};
const NO_SEGURO = 'No quiere decir que tus datos estén ahí.';
const SIGUE = 'Quiere decir que vale la pena preguntar y cuidarte.';

/** Los casos nuevos que le tocan a una persona, todos en un solo correo. */
export function correoAviso(casos: EnCorreo[], suyos: string[], e: Enlaces): Correo {
  const uno = casos[0]!;
  const quien = une(suyos);
  // Lo desmentido solo le llega a quien antes recibió el aviso: es una aclaración, no un caso nuevo.
  const falsos = casos.every((c) => c.estado === 'desmentida');
  const asunto = falsos
    ? `${quien}: se desmintió ${casos.length > 1 ? `lo de ${casos.length} casos` : 'un caso del que te avisamos'}`
    : casos.length > 1
      ? `${quien}: ${casos.length} avisos`
      : `${quien}: caso nuevo, ${uno.estado === 'presunta' ? 'reportado y sin confirmar' : NOMBRE_ESTADO[uno.estado]!.toLowerCase()}`;
  const cierre = falsos ? undefined : ([NO_SEGURO, SIGUE] as const);
  const guia = uno.guias[0] ? `${SITIO.url}/guias/${uno.guias[0]}/` : `${SITIO.url}/guias/`;
  return {
    asunto,
    html: hoja(
      uno.titulo,
      `${casos.map(bloque).join('<div style="height:26px"></div>')}${cierre ? p(`<b>${cierre[0]}</b> ${cierre[1]}`) + p(liga('Qué puedes hacer ahora', guia)) : ''}`,
      chico(`Te escribimos porque pediste avisos de ${esc(quien)}.`) +
        chico(`${liga('Cambiar mi lista', e.cambiar)} &nbsp;·&nbsp; ${liga('Darme de baja', e.baja)}`) +
        chico('Nunca te vamos a pedir contraseñas, códigos ni datos personales por correo.'),
    ),
    texto: `${casos.map((c) => `${NOMBRE_ESTADO[c.estado]}. ${QUE_TANTO[c.estado]![2]}\n\n${c.titulo}\nCuándo: ${fechaLarga(c)}\nQué salió: ${c.datos.length ? queSalio(c.datos) : 'No se sabe qué datos'}\nRiesgo: ${RIESGOS[c.riesgo]}\n${enlaceCaso(c)}`).join('\n\n')}${cierre ? `\n\n${cierre.join(' ')}\nQué puedes hacer: ${guia}` : ''}\n\nTe escribimos porque pediste avisos de ${quien}.\nCambiar mi lista: ${e.cambiar}\nDarme de baja: ${e.baja}`,
  };
}
