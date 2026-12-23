// Los tres formularios. Lo usan las páginas, el navegador y el Worker, así que cada campo se define una sola vez.
export interface Campo {
  t: string;
  /** Letras que caben. El Worker rechaza lo que pase de aquí. */
  max: number;
  min?: number;
  pide?: boolean;
  tipo?: 'corto' | 'largo' | 'correo' | 'caso' | 'elige';
  opciones?: string[];
}

/** `enviado`, `listo` y `otro` son el título, el texto y el botón que salen cuando ya se envió. */
export interface Formulario {
  asunto: string;
  boton: string;
  enviado: string;
  listo: string;
  otro: string;
  campos: Record<string, Campo>;
}

const contacto: Campo = { t: 'Correo, si quieres que te contestemos', max: 200, tipo: 'correo' };

export const FORMULARIOS = {
  reporte: {
    asunto: 'Reporte de un caso',
    boton: 'Enviar aviso',
    enviado: 'Tu aviso se envió',
    otro: 'Mandar otro aviso',
    listo:
      'Vamos a buscar fuentes públicas que lo respalden. Solo entra al registro lo que se puede comprobar.',
    campos: {
      paso: { t: 'Tu aviso', min: 20, max: 3000, pide: true },
    },
  },
  respuesta: {
    asunto: 'Respuesta de una entidad',
    boton: 'Enviar la respuesta',
    enviado: 'Tu respuesta se envió',
    otro: 'Mandar otra respuesta',
    listo:
      'Antes de publicarla vamos a comprobar que la manda la entidad. Si hace falta algo, te escribimos al correo que dejaste.',
    campos: {
      caso: { t: 'Caso', max: 100, pide: true, tipo: 'caso' },
      postura: {
        t: 'Qué responden',
        max: 100,
        pide: true,
        tipo: 'elige',
        opciones: [
          'Sí ocurrió',
          'Los datos son reales, pero no salieron de nuestros sistemas',
          'No ocurrió',
          'Lo seguimos revisando',
        ],
      },
      paso: { t: 'Qué pasó y cuándo', max: 4000, pide: true },
      origen: { t: 'Los datos que circulan, ¿son reales? ¿De dónde salieron?', max: 4000, pide: true },
      datos: { t: 'Qué datos salieron, cuáles no y de cuántas personas', max: 4000 },
      prueba: { t: 'Cómo lo comprobaron y quién, con un enlace si lo hay', max: 4000 },
      hecho: { t: 'Qué hicieron para corregirlo', max: 4000 },
      usuarios: { t: 'Qué deben hacer los usuarios y dónde pueden preguntar', max: 4000, pide: true },
      aviso: {
        t: '¿Avisaron directamente a las personas afectadas? ¿Cuándo lo confirmaron y cuándo avisaron?',
        max: 1000,
      },
      autoridad: { t: '¿Avisaron a la autoridad? ¿A cuál y cuándo?', max: 1000 },
      cierre: {
        t: 'Cómo terminó la investigación y si hubo sanción. Si sigue abierta, ¿cuándo lo publicarán?',
        max: 1000,
      },
      firma: { t: 'Nombre y cargo de quien firma', max: 200, pide: true, tipo: 'corto' },
      correo: { t: 'Correo de tu dominio oficial', max: 200, pide: true, tipo: 'correo' },
    },
  },
  correccion: {
    asunto: 'Corrección',
    boton: 'Enviar la corrección',
    enviado: 'Tu corrección se envió',
    otro: 'Mandar otra corrección',
    listo: 'Vamos a compararlo con las fuentes. Si se sostiene, lo corregimos.',
    campos: {
      caso: { t: 'Caso', max: 100, pide: true, tipo: 'caso' },
      frase: { t: 'Qué dice que no es correcto', max: 2000, pide: true },
      correcto: { t: 'Qué debería decir', max: 2000, pide: true },
      prueba: { t: 'Un documento o enlace público que lo demuestre', max: 2000, pide: true },
      correo: contacto,
    },
  },
} satisfies Record<string, Formulario>;

export type Tipo = keyof typeof FORMULARIOS;
export type Valores = Record<string, string>;
/** Lo que se elige al corregir algo que no es un caso. */
export const OTRA = 'otra-pagina';
/** Un campo que nadie ve. Si llega lleno, lo llenó un programa. */
export const TRAMPA = 'sitio_web';

const campos = (tipo: Tipo) => Object.entries(FORMULARIOS[tipo].campos as Record<string, Campo>);

const luhn = (n: string) =>
  [...n].reverse().reduce((s, c, i) => {
    const d = +c * (i % 2 ? 2 : 1);
    return s + (d > 9 ? d - 9 : d);
  }, 0) %
    10 ===
  0;

/** Avisa si el texto parece traer un dato personal que no hace falta mandar. */
export function datoPersonal(t: string): string | null {
  if (/\b[A-Z]{4}\d{6}[HMX][A-Z]{5}[A-Z\d]\d\b/i.test(t)) return 'una CURP';
  for (const [n] of t.matchAll(/(?<![\d/=_-])\d(?:[ -]?\d){14,17}(?![\d/_-])/g)) {
    const d = n.replace(/\D/g, '');
    if (d.length === 18) return 'una CLABE';
    if (d.length < 17 && luhn(d)) return 'un número de tarjeta';
  }
  return null;
}

/** Devuelve qué falta o sobra, o null si está bien. */
export function revisa(tipo: Tipo, v: Valores): string | null {
  for (const [k, c] of campos(tipo)) {
    const x = v[k] ?? '';
    if (c.pide && !x) return c.min ? 'Escribe primero qué pasó.' : `Falta llenar “${c.t}”.`;
    if (x && x.length < (c.min ?? 0)) return `Cuéntanos un poco más. Son al menos ${c.min} letras.`;
    if (x.length > c.max) return `“${c.t}” es muy largo. Caben ${c.max} letras.`;
    if (x && c.tipo === 'correo' && !/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/.test(x)) {
      return 'Revisa el correo.';
    }
    if (x && c.tipo === 'caso' && !/^[a-z0-9-]+$/.test(x)) return 'Elige un caso de la lista.';
    if (x && c.opciones && !c.opciones.includes(x)) return `Elige una opción en “${c.t}”.`;
    const d = datoPersonal(x);
    if (d) {
      return `Parece que en “${c.t}” hay ${d}. Quítala o tápala: no la necesitamos.`.replace(
        'un número de tarjeta. Quítala o tápala: no la',
        'un número de tarjeta. Quítalo o tápalo: no lo',
      );
    }
  }
  return null;
}

/** Solo los campos del formulario, sin espacios de sobra. */
export const limpia = (tipo: Tipo, crudo: Record<string, unknown>): Valores =>
  Object.fromEntries(
    campos(tipo).map(([k]) => [
      k,
      typeof crudo[k] === 'string' ? (crudo[k] as string).replace(/\r\n?/g, '\n').trim() : '',
    ]),
  );

/** El texto que llega por correo, y el que se puede copiar si el envío no funciona. */
export const redacta = (tipo: Tipo, v: Valores) =>
  [
    FORMULARIOS[tipo].asunto,
    ...campos(tipo)
      .filter(([k]) => v[k])
      .map(([k, c]) => `${c.t}:\n${v[k]}`),
  ].join('\n\n');
