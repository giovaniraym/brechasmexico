import { z } from 'astro/zod';
// @datos es datos/ si existe y, si no, datos-muestra/. Lo decide astro.config.mjs.
import cantidades from '@datos/cantidades.json';
import crudo from '@datos/casos.json';
import ingresosCrudos from '@datos/ingresos.json';
import respuestasCrudas from '@datos/respuestas.json';
import { CONTORNOS } from '../data/mapa';
import { DOMINIOS, MAPA } from '../data/textos';
import {
  Cantidades,
  conCantidad,
  Ingresos,
  precision,
  Registro,
  Respuesta,
  type Caso,
  type Estado,
  type Riesgo,
} from './esquema';
import { SIN_DUENO, slug } from './vistas';

export { slug };
export type { Caso, Cifra, Estado, Riesgo } from './esquema';

// Si el archivo trae un dato mal formado, la compilación se detiene y dice cuál.
const registro = Registro.parse(crudo);
const repetidos = registro.casos.map((c) => c.id).filter((id, i, a) => a.indexOf(id) !== i);
if (repetidos.length) throw new Error(`Hay casos con el mismo id: ${repetidos.join(', ')}`);

const existe = (id: string) => registro.casos.some((c) => c.id === id);

for (const c of registro.casos) {
  for (const id of [...c.relacionados, ...(c.conteo.en ? [c.conteo.en] : [])]) {
    if (!existe(id)) {
      throw new Error(`${c.id} apunta a un caso que no existe: ${id}`);
    }
  }
}

const ingresos = Ingresos.parse(ingresosCrudos);

for (const e of [...ingresos.entidades, ...ingresos.sin_dato]) {
  for (const id of e.casos) {
    if (!existe(id)) {
      throw new Error(`ingresos.json habla de un caso que no existe: ${id}`);
    }
  }
}

export const dineroDe = (c: Caso) => ({
  cifras: ingresos.entidades.filter((e) => e.casos.includes(c.id)).flatMap((e) => e.cifras),
  sinCifra: ingresos.sin_dato.find((e) => e.casos.includes(c.id))?.razon,
});

const respuestas = z.array(Respuesta).parse(respuestasCrudas);

for (const r of respuestas) {
  if (!existe(r.caso)) {
    throw new Error(`Hay una respuesta para un caso que no existe: ${r.caso}`);
  }
}

const cuentas = Cantidades.parse(cantidades);

for (const id of Object.keys(cuentas)) {
  if (!existe(id)) {
    throw new Error(`cantidades.json habla de un caso que no existe: ${id}`);
  }
}

registro.casos = registro.casos.map((c) => conCantidad(c, cuentas));

export const respuestasDe = (c: Caso) =>
  respuestas.filter((r) => r.caso === c.id).sort((a, b) => b.fecha.localeCompare(a.fecha));

/** Las gráficas y las cifras empiezan en este año. Lo anterior sigue en el registro. */
export const ENFOQUE = 2020;
export const muestra = registro.muestra;
export const actualizado = registro.actualizado;
export const casos = registro.casos.sort((a, b) => b.fecha.localeCompare(a.fecha));
export const reclamos = registro.reclamos;
export const supuestos = registro.supuestos.sort((a, b) => b.fecha.localeCompare(a.fecha));

/** Los más graves de los últimos doce meses: riesgo muy alto, probados y con más de una fuente. */
const haceUnAnio = `${+actualizado.slice(0, 4) - 1}${actualizado.slice(4)}`;
const probado = (c: Caso) => c.estado === 'confirmada' || c.estado === 'documentada';

export const graves = casos.filter(
  (c) =>
    c.conteo.estado === 'cuenta' &&
    c.riesgo === 'muy-alto' &&
    probado(c) &&
    c.fuentes.length > 1 &&
    c.fecha >= haceUnAnio,
);

export const RIESGO: Record<Riesgo, { nombre: string; nivel: number }> = {
  'muy-alto': { nombre: 'Muy alto', nivel: 4 },
  alto: { nombre: 'Alto', nivel: 3 },
  medio: { nombre: 'Medio', nivel: 2 },
  bajo: { nombre: 'Bajo', nivel: 1 },
  'sin-evaluar': { nombre: 'Sin evaluar', nivel: 0 },
};

export const ESTADO: Record<Estado, { nombre: string; que: string }> = {
  confirmada: { nombre: 'Confirmado', que: 'La entidad o una autoridad lo reconoce.' },
  documentada: { nombre: 'Con pruebas revisadas', que: 'Prensa o investigadores revisaron evidencia.' },
  presunta: { nombre: 'Reportado', que: 'Solo consta la denuncia o lo que dice el atacante.' },
  disputada: {
    nombre: 'En disputa',
    que: 'La entidad lo niega o lo contradice, y no localizamos una prueba que lo resuelva.',
  },
  desmentida: {
    nombre: 'Desmentido con pruebas',
    que: 'Se demostró que los datos no eran reales o no eran de la entidad, con algo que cualquiera puede consultar.',
  },
};

const CORTO = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

const LARGO = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

export function fecha(f: string, prec: z.infer<typeof precision> = 'dia', larga = false) {
  const [a, m, d] = f.split('-').map(Number) as [number, number, number];
  if (prec === 'anio') return `${a}`;
  const mes = (larga ? LARGO : CORTO)[m - 1];
  const de = larga ? ' de ' : ' ';
  return prec === 'mes' ? `${mes}${de}${a}` : `${d}${de}${mes}${de}${a}`;
}

export const numero = (n: number, dec = 0) => n.toLocaleString('es-MX', { maximumFractionDigits: dec });
export const casosN = (n: number) => `${numero(n)} ${n === 1 ? 'caso' : 'casos'}`;
const enDias = (f: string) => Date.parse(`${f}T00:00:00Z`) / 864e5;
export const diasEntre = (a: string, b: string) => enDias(b) - enDias(a);

export const llano = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

/** Entidad sin la aclaración entre paréntesis, para agrupar sus casos. */
export const grupo = (c: Caso) => c.entidad.replace(/ \(.*$/, '');
export const SIN_PRECISAR = 'No precisado';
export const datosDe = (c: Caso) => c.datos.filter((d) => d !== SIN_PRECISAR);
export const resumenDatos = (c: Caso) => datosDe(c).join(', ') || 'Datos sin precisar';

export function medio(u: string): string {
  const copia = u.match(/^https:\/\/web\.archive\.org\/web\/\d+\/(https?:.+)$/);
  if (copia) return `${medio(copia[1]!)} (copia archivada)`;
  const host = new URL(u).hostname.replace(/^www\./, '');
  const k = Object.keys(DOMINIOS)
    .sort((a, b) => b.length - a.length)
    .find((k) => host === k || host.endsWith(`.${k}`));
  return k ? DOMINIOS[k]! : host;
}

export function cuenta(lista: Caso[], f: (c: Caso) => string | string[]) {
  const m = new Map<string, number>();
  for (const c of lista) for (const k of [f(c)].flat()) m.set(k, (m.get(k) ?? 0) + 1);
  return [...m].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'es'));
}

export const guiasDe = (c: Caso) => Object.keys(MAPA).filter((k) => c.datos.some((d) => MAPA[k]!.test(d)));
export const entidades = cuenta(casos, grupo).sort((a, b) => a[0].localeCompare(b[0], 'es'));

/** Por qué un caso no entra en las cifras. Conserva su página y su lugar en la lista. */
export const CONTEO: Record<Exclude<Caso['conteo']['estado'], 'cuenta'>, { nombre: string; que: string }> = {
  'sin-datos': {
    nombre: 'No consta que salieran datos personales',
    que: 'Hubo un ataque o un anuncio, pero las fuentes no acreditan que salieran datos personales.',
  },
  'fuera-mexico': {
    nombre: 'Afectados fuera de México',
    que: 'La entidad opera en México, pero no consta que las personas afectadas estén aquí.',
  },
  contenido: { nombre: 'Parte de otro caso', que: 'Ya se cuenta dentro de otro más grande.' },
};

/** Los que sí mencionan datos personales van antes. Cada grupo conserva su orden. */
export const conDatos = (c: Caso) => c.conteo.estado !== 'sin-datos';
export const primeroConDatos = <T>(l: T[], si: (x: T) => boolean) => [
  ...l.filter(si),
  ...l.filter((x) => !si(x)),
];

/** Ataques sin datos personales acreditados. Salen en la lista principal con su etiqueta y se cuentan aparte. */
export const porAclarar = casos.filter(
  (c) => c.conteo.estado === 'sin-datos' && c.estado !== 'desmentida' && +c.fecha.slice(0, 4) >= ENFOQUE,
);

/** Los únicos que entran en totales, gráficas, mapa y frases. */
export const contados = casos.filter((c) => c.conteo.estado === 'cuenta' && c.estado !== 'desmentida');
export const anteriores = contados.filter((c) => +c.fecha.slice(0, 4) < ENFOQUE);
export const recientes = contados.filter((c) => +c.fecha.slice(0, 4) >= ENFOQUE);
/** Siguen en el registro, a la vista, pero no cuentan como brechas. */
export const desmentidos = casos.filter((c) => c.estado === 'desmentida');
export const tiposDeDato = cuenta(contados, datosDe);

/** Qué se sabe de cada caso. "No localizada" quiere decir que no la encontramos, no que no exista. */
export const CONFIRMACION: Record<Caso['confirmacion']['estado'], string> = {
  entidad: 'La entidad lo reconoció',
  autoridad: 'Lo reconoció una autoridad',
  negada: 'La entidad lo negó',
  'sin-respuesta-localizada': 'Lo que se sabe de su respuesta',
};

export const INVESTIGACION: Record<Caso['investigacion']['estado'], string> = {
  abierta: 'Se abrió una investigación',
  concluida: 'Hubo una investigación y concluyó',
  denuncia: 'Hay una denuncia',
  'no-localizada': 'No localizamos una investigación',
};

export const SANCION: Record<Caso['sancion_estado']['estado'], string> = {
  multa: 'Hubo una multa',
  infraccion: 'Se declaró una infracción, sin multa',
  anulada: 'La resolución quedó sin efectos',
  'sin-sancion-segun-fuente': 'No hubo sanción, según la fuente',
  'no-localizada': 'No localizamos una sanción',
};

export const CONTRASTE: Record<Caso['contraste'], { nombre: string; que: string }> = {
  'varias-fuentes': {
    nombre: 'Varias fuentes independientes',
    que: 'Al menos dos fuentes lo cuentan por separado.',
  },
  'fuente-primaria': {
    nombre: 'Documento oficial',
    que: 'Hay una sola fuente, pero es un documento o comunicado oficial.',
  },
  'misma-origen': {
    nombre: 'Un solo origen',
    que: 'Las notas que encontramos parten de la misma investigación o del mismo anuncio.',
  },
  'una-fuente': { nombre: 'Una sola fuente', que: 'Buscamos otra independiente y no la localizamos.' },
};

/** Los casos en los que consta que dijo algo. En los demás se dice que no la localizamos. */
export const hablo = (c: Caso) =>
  c.confirmacion.estado !== 'sin-respuesta-localizada' ||
  !/^(No localizamos|Sin confirmación|La nota consultada no|No se conoce)|no había emitido/.test(c.respuesta);

/** Lo que buscamos de cada caso y no apareció. Va junto, para no repetirlo en cada apartado. */
export function sinLocalizar(c: Caso) {
  // Si la nota dice algo más, conserva su apartado.
  const unaFrase = /^[^.]+\.$/.test(c.respuesta);
  return {
    respuesta: !hablo(c) && unaFrase && respuestasDe(c).length === 0,
    aviso: c.aviso.personas.estado === 'no-localizado',
    investigacion: c.investigacion.estado === 'no-localizada',
    sancion:
      c.sancion_estado.estado === 'no-localizada' &&
      c.sancion_estado.nota.startsWith('Ninguna de las fuentes'),
  };
}

/** Filtros de la lista. Las cifras de la portada salen de aquí. */
export const FALTA = {
  confirmar: {
    nombre: 'Sin reconocer por la entidad',
    si: (c: Caso) =>
      c.confirmacion.estado === 'negada' || c.confirmacion.estado === 'sin-respuesta-localizada',
  },
  respuesta: {
    nombre: 'Sin respuesta localizada',
    si: (c: Caso) => c.confirmacion.estado === 'sin-respuesta-localizada',
  },
  negada: { nombre: 'Negado por la entidad', si: (c: Caso) => c.confirmacion.estado === 'negada' },
  aviso: {
    nombre: 'Sin aviso a las personas localizado',
    si: (c: Caso) => c.aviso.personas.estado !== 'consta',
  },
  contenido: {
    nombre: 'Sin decir qué datos salieron y qué hacer',
    si: (c: Caso) => !(c.aviso.puntos?.que_datos === 'consta' && c.aviso.puntos.que_hacer === 'consta'),
  },
  autoridad: {
    nombre: 'Gobierno sin aviso a la autoridad de datos',
    si: (c: Caso) => c.tipo !== 'empresa' && c.aviso.autoridad.clase !== 'datos-personales',
  },
  negativa: {
    nombre: 'Negado sin explicar qué revisó',
    si: (c: Caso) => c.aviso.negativa !== null && c.aviso.negativa.explica !== 'consta',
  },
  investigacion: {
    nombre: 'Sin investigación localizada',
    si: (c: Caso) => c.investigacion.estado === 'no-localizada',
  },
  sancion: { nombre: 'Sin sanción localizada', si: (c: Caso) => c.sancion_estado.estado === 'no-localizada' },
  fuente: {
    nombre: 'Sin segunda fuente independiente',
    si: (c: Caso) => c.contraste === 'una-fuente' || c.contraste === 'misma-origen',
  },
};

export const falta = (c: Caso) =>
  Object.entries(FALTA)
    .filter(([, f]) => f.si(c))
    .map(([k]) => k);

export const cuantosFalta = (k: keyof typeof FALTA, lista = recientes) => lista.filter(FALTA[k].si).length;

/** Los 32 estados con sus casos desde ENFOQUE. Los de alcance nacional o sin lugar conocido van aparte. */
export const estados = CONTORNOS.map(([nombre]) => {
  const suyos = (l: Caso[]) => l.filter((c) => c.estados.includes(nombre));
  return { nombre, slug: slug(nombre), casos: suyos(recientes), antes: suyos(anteriores) };
});

export const nacionales = recientes.filter((c) => c.ambito === 'nacional');
export const sinLugar = recientes.filter((c) => c.ambito === 'sin-precisar');
export const curp = recientes.filter((c) => c.datos.includes('CURP'));

/** Desde cuántos registros se trata un caso como de los más grandes, en la portada. */
export const GRANDE = 10_000_000;

export const grandes = recientes
  .filter((c) => (c.personas ?? 0) >= GRANDE)
  .sort((a, b) => b.personas! - a.personas!);

/** 36500000 se escribe "36.5 millones"; 2700, "2,700". */
export const cantidad = (n: number) =>
  n >= 1e6 ? `${numero(n / 1e6, 1)} ${n < 1.05e6 ? 'millón' : 'millones'}` : numero(n);

const PALABRAS = [
  'cero',
  'uno',
  'dos',
  'tres',
  'cuatro',
  'cinco',
  'seis',
  'siete',
  'ocho',
  'nueve',
  'diez',
  'once',
  'doce',
  'trece',
  'catorce',
  'quince',
  'dieciséis',
  'diecisiete',
  'dieciocho',
  'diecinueve',
  'veinte',
];

export const enPalabras = (n: number) => PALABRAS[n] ?? numero(n);
export const mayuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export const sanciones = casos
  .filter((c) => c.sancion)
  .sort((a, b) => (b.sancion!.importe ?? 0) - (a.sancion!.importe ?? 0));

export const infracciones = casos.filter((c) => c.sancion_estado.estado === 'infraccion' && !c.sancion);
export const multasFirmes = sanciones.filter((c) => c.sancion!.importe && c.sancion!.verificada !== false);
export const totalMultas = multasFirmes.reduce((s, c) => s + c.sancion!.importe!, 0);
export const multasAEmpresas = multasFirmes.filter((c) => c.tipo === 'empresa');

/** Dependencias de un estado o municipio. Las federales, las de origen desconocido y los partidos quedan fuera. */
const esLocal = (c: Caso) =>
  c.tipo === 'organismo' &&
  c.ambito === 'estatal' &&
  c.sector !== 'Gobierno federal' &&
  !/^(SEP|Planteles de la SEP|IMSS|SAT|INE|UNAM|Pemex|Plataformas federales|Autoridad Educativa Federal|Universidad Autónoma Agraria|Sistema de becas SUBES|(11 )?CBTis|Base de electores)\b/.test(
    c.entidad,
  );

/** Ya pasó un año desde los hechos. Si solo se conoce el mes o el año, se toma su último día. */
export function pasoUnAnio(c: Caso, hoy = new Date()) {
  const [a, m, d] = c.fecha.split('-').map(Number) as [number, number, number];
  return (
    Date.UTC(
      a + 1,
      c.prec === 'anio' ? 11 : m - 1 + +(c.prec === 'mes'),
      c.prec === 'anio' ? 31 : c.prec === 'mes' ? 0 : d,
    ) < +hoy
  );
}

/** Hay una institución concreta a la que escribirle. */
export const identificada = (c: Caso) => !SIN_DUENO.test(c.entidad);

export function carta(c: Caso) {
  const pub = c.tipo !== 'empresa';
  const ley = pub
    ? 'el artículo 34 de la Ley General de Protección de Datos Personales en Posesión de Sujetos Obligados' +
      (esLocal(c) ? ' y en la ley de datos personales de mi estado' : '')
    : 'el artículo 19 de la Ley Federal de Protección de Datos Personales en Posesión de los Particulares';
  return `${pub ? 'Unidad de Transparencia' : 'Departamento de Datos Personales'}
${grupo(c)}

Me dirijo a ustedes por el incidente de seguridad conocido en ${fecha(c.fecha, c.prec === 'dia' ? 'mes' : c.prec, true)}, relacionado con información atribuida a su organización.

Con fundamento en mi derecho de acceso y en ${ley}, o la norma equivalente en la fecha de los hechos, les pido que me respondan por escrito:

1. Si tratan o han tratado mis datos personales y cuáles.
2. Si mis datos se vieron afectados y qué datos concretos.
3. Cuándo ocurrió el incidente y cuándo lo detectaron.
4. Qué medidas correctivas tomaron y qué me recomiendan hacer.
5. Con qué terceros compartieron mis datos.

Nombre completo:
Medio para recibir la respuesta:
Fecha:

Adjunto copia de mi identificación con los datos innecesarios cubiertos.`;
}

/** Las primeras frases que caben en la descripción de un buscador. */
export function primerasFrases(t: string, max = 160) {
  let r = '';
  for (const f of t.match(/.+?[.?!](?=\s\p{Lu}|$)/gsu) ?? [t]) {
    if (r && r.length + f.length > max) break;
    r += f;
  }
  return r;
}

const escapar = (s: string) =>
  s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** Convierte [texto](url) en enlaces y **texto** en negritas, y escapa todo lo demás. */
export const conEnlaces = (t: string) =>
  escapar(t)
    .replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g, '<a href="$2">$1</a>')
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');

export const sinPunto = (s: string) => s.replace(/\.$/, '');
/** JSON que se puede escribir dentro de una etiqueta <script>. */
export const enScript = (x: unknown) => JSON.stringify(x).replace(/</g, '\\u003c');
export const enMillones = (c: Caso) => Math.round((c.personas ?? 0) / 1e6);
