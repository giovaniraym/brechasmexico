// Las siete frases, si ya son ley y qué pasa en los hechos. Las cifras se calculan de los casos.
import { datosDe, recientes, type Caso } from '../lib/datos';
import { cita } from './leyes';

// Un aviso solo se puede exigir cuando está confirmado y se sabe qué datos salieron.
const base = recientes.filter((c) => c.estado === 'confirmada' && datosDe(c).length > 0);
const publicos = base.filter((c) => c.tipo !== 'empresa');
const negados = recientes.filter((c) => c.aviso.negativa);
const cuenta = (l: Caso[], si: (c: Caso) => boolean) => l.filter(si).length;
const avisados = cuenta(base, (c) => c.aviso.personas.estado === 'consta');

const explicados = cuenta(
  base,
  (c) => c.aviso.puntos?.que_datos === 'consta' && c.aviso.puntos.que_hacer === 'consta',
);

const alaAutoridad = cuenta(publicos, (c) => c.aviso.autoridad.clase === 'datos-personales');
const aOtra = cuenta(publicos, (c) => c.aviso.autoridad.clase === 'otra');
const revisados = cuenta(negados, (c) => c.aviso.negativa!.explica === 'consta');
const concluidos = cuenta(recientes, (c) => c.investigacion.estado === 'concluida');
const sinDenuncia = cuenta(recientes, (c) => c.investigacion.estado === 'no-localizada');

/** En cuántos casos localizamos un aviso. Lo usan la tabla de frases y Cifras oficiales. */
export const AVISOS = {
  casos: base.length,
  avisados,
  parciales: cuenta(base, (c) => c.aviso.personas.estado === 'consta' && c.aviso.personas.parcial),
  empresas: base.length - publicos.length,
  empresasAvisaron: avisados - cuenta(publicos, (c) => c.aviso.personas.estado === 'consta'),
  publicos: publicos.length,
  publicosAvisaron: cuenta(publicos, (c) => c.aviso.personas.estado === 'consta'),
  alaAutoridad,
  aOtra,
};

const seVe = (a: number, b: number) =>
  a / b < 0.1
    ? 'En los hechos casi no se ve.'
    : a / b < 0.5
      ? 'En los hechos se ve poco.'
      : 'En los hechos se ve en más de la mitad.';

/** El color de la barra: rojo si se cumplió en menos de la mitad, ámbar si pasó la mitad y verde solo cerca del total. */
export const nivel = ({ a, b }: { a: number; b: number }) =>
  a / b < 0.5 ? 'poco' : a / b < 0.9 ? 'medio' : 'casi-todo';

export interface Frase {
  t: string;
  sello: 'Ya es ley' | 'Propuesta' | 'Nuestro compromiso';
  /** A quién obliga, si no es a todos. */
  para?: string;
  real?: { a: number; b: number; de: string; nota: string };
  /** Lo que va en la tercera columna cuando no hay una cifra. */
  dicho?: string;
  /** Lo que se abre con "Ver artículo". */
  detalle?: string;
}

export const FRASES: Frase[] = [
  {
    t: 'Avísame directamente.',
    sello: 'Ya es ley',
    para: 'avisar, aunque no dice directamente',
    real: { a: avisados, b: base.length, de: 'casos', nota: seVe(avisados, base.length) },
    detalle: `La ley pide avisar sin dilación si te afecta de forma significativa, pero no dice que sea directamente. ${cita('general', 34)}. ${cita('federal', 19)}. Eso solo está en los Lineamientos para el gobierno federal y los partidos. ${cita('lineamientos', 68)}. Exigimos que sea directo para todos. De ${base.length} casos confirmados en los que se sabe qué datos salieron, localizamos un aviso a las personas en ${avisados}.`,
  },
  {
    t: 'Dime qué datos fueron, qué hiciste y qué puedo hacer yo.',
    sello: 'Ya es ley',
    para: 'para el gobierno',
    real: { a: explicados, b: base.length, de: 'casos', nota: seVe(explicados, base.length) },
    detalle: `Para empresas está en el Reglamento. ${cita('general', 35)}. ${cita('reglamento', 65)}. De ${base.length} casos confirmados en los que se sabe qué datos salieron, en ${explicados} localizamos que se dijera qué datos salieron y qué hacer.`,
  },
  {
    t: 'Avisa también a la autoridad, seas gobierno o empresa.',
    sello: 'Ya es ley',
    para: 'para el gobierno',
    real: {
      a: alaAutoridad,
      b: publicos.length,
      de: 'casos de gobierno y partidos',
      nota: seVe(alaAutoridad, publicos.length),
    },
    detalle: `${cita('general', 34)}. De ${publicos.length} casos confirmados de gobierno y partidos en los que se sabe qué datos salieron, localizamos un aviso a la autoridad que le toca en ${alaAutoridad}. En otros ${aOtra} consta un aviso o una denuncia ante otra, como una fiscalía.`,
  },
  {
    t: 'Da un primer aviso en 48 horas desde que lo confirmes.',
    sello: 'Propuesta',
    dicho: 'Las dos leyes piden avisar sin dilación, pero no fijan horas.',
    detalle: `Aunque falten datos. El informe completo puede venir después. Los Lineamientos ya dan 72 horas al gobierno federal y a los partidos, y no localizamos pruebas de que la autoridad los aplique. ${cita('lineamientos', 66)}.`,
  },
  {
    t: 'Si lo niegas, explica qué revisaste y quién lo comprobó.',
    sello: 'Propuesta',
    real: {
      a: revisados,
      b: negados.length,
      de: 'casos negados',
      nota: 'En esos localizamos qué se revisó.',
    },
  },
  {
    t: 'Cuando se cierre, publica cómo terminó la investigación y si hubo sanción.',
    sello: 'Propuesta',
    real: {
      a: concluidos,
      b: recientes.length,
      de: 'casos',
      nota: 'En esos localizamos cómo terminó la investigación.',
    },
    detalle: `El gobierno ya debe publicar a las personas con sanción firme. ${cita('transparencia', 65)}. En ${sinDenuncia} de ${recientes.length} casos no localizamos ni una denuncia.`,
  },
  {
    t: 'Si no pasó nada, muestra qué revisaste y quién lo comprobó. Lo publicamos con la misma visibilidad.',
    sello: 'Nuestro compromiso',
    dicho: 'Nos toca a nosotros. Cada respuesta se publica completa, junto al caso.',
  },
];
