// Lo que el servidor MCP lee de la base y cómo cuenta un caso. Solo pide los casos: los anuncios sin confirmar
// (`supuestos`) no se leen nunca.
import { SITIO } from '../../src/config.ts';
import { agrupa, type Grupos } from '../../src/lib/agrupa.ts';

type Fila = Record<string, unknown>;

interface Sentencia {
  bind(...v: unknown[]): Sentencia;
  all<T = Fila>(): Promise<{ results: T[] }>;
}

export interface EntornoMcp {
  BD?: { prepare(sql: string): Sentencia };
  LIMITE_MCP?: { limit(o: { key: string }): Promise<{ success: boolean }> };
}

type Estado = 'confirmada' | 'documentada' | 'presunta' | 'disputada' | 'desmentida';

interface Caso {
  id: string;
  fecha: string;
  prec: 'dia' | 'mes' | 'anio';
  entidad: string;
  sector: string;
  tipo: string;
  estado: Estado;
  riesgo: string;
  personas: number | null;
  unidad: 'personas' | 'registros' | null;
  alcance: string;
  titulo: string;
  hechos: string;
  datos: string[];
  respuesta: string;
  fuentes: string[];
  ambito: string;
  estados: string[];
  contraste: string;
  proveedor?: string;
  relacionados: string[];
  confirmacion: { estado: string; nota: string };
  investigacion: { estado: string; autoridad: string | null; nota: string; fuente: string | null };
  sancion_estado: { estado: string; nota: string; fuente: string | null };
  aviso: { personas: { estado: string; parcial: boolean; nota: string; fuente: string | null } };
  conteo: { estado: string; en: string | null; nota: string | null };
}

interface Breve {
  id: string;
  fecha: string;
  entidad: string;
  estado: Estado;
  riesgo: string;
  conteo: string;
  ambito: string;
  datos: string[];
  estados: string[];
  instituciones: string[];
  busca: string;
}

interface Indice {
  casos: Breve[];
  respuestas: { caso: string; fecha: string; firma: string; texto: string; enlace?: string }[];
  cantidades: Record<string, { n: number; unidad: 'personas' | 'registros' }>;
  grupos: Grupos;
  suyas: ReturnType<typeof agrupa>;
  hasta: number;
}

export const CERTEZA: Record<Estado, { nombre: string; que: string }> = {
  confirmada: { nombre: 'Confirmado', que: 'La entidad o una autoridad lo reconoce.' },
  documentada: { nombre: 'Con pruebas revisadas', que: 'Prensa o investigadores revisaron evidencia.' },
  presunta: { nombre: 'Reportado', que: 'Solo consta la denuncia o lo que dice el atacante.' },
  disputada: {
    nombre: 'En disputa',
    que: 'La entidad lo niega o lo contradice, y no localizamos una prueba que lo resuelva.',
  },
  desmentida: {
    nombre: 'Desmentido con pruebas',
    que: 'Se demostró que los datos no eran reales o no eran de la entidad.',
  },
};

export const ESTADOS = Object.keys(CERTEZA) as Estado[];
export const RIESGOS = ['muy-alto', 'alto', 'medio', 'bajo', 'sin-evaluar'];

const CONTRASTE: Record<string, string> = {
  'varias-fuentes': 'Varias fuentes independientes',
  'fuente-primaria': 'Una sola fuente, pero es un documento oficial',
  'misma-origen': 'Las fuentes parten del mismo origen',
  'una-fuente': 'Una sola fuente',
};

const CONTEO: Record<string, string> = {
  'sin-datos': 'No consta que salieran datos personales. Se cuenta aparte.',
  'fuera-mexico': 'No consta que las personas afectadas estén en México. No entra en las cifras.',
  contenido: 'Es parte de otro caso y ya se cuenta ahí.',
};

export const REPUBLICA = [
  'Aguascalientes',
  'Baja California',
  'Baja California Sur',
  'Campeche',
  'Chiapas',
  'Chihuahua',
  'Ciudad de México',
  'Coahuila',
  'Colima',
  'Durango',
  'Estado de México',
  'Guanajuato',
  'Guerrero',
  'Hidalgo',
  'Jalisco',
  'Michoacán',
  'Morelos',
  'Nayarit',
  'Nuevo León',
  'Oaxaca',
  'Puebla',
  'Querétaro',
  'Quintana Roo',
  'San Luis Potosí',
  'Sinaloa',
  'Sonora',
  'Tabasco',
  'Tamaulipas',
  'Tlaxcala',
  'Veracruz',
  'Yucatán',
  'Zacatecas',
];

export const APODOS: Record<string, string> = {
  cdmx: 'ciudad de mexico',
  'distrito federal': 'ciudad de mexico',
  df: 'ciudad de mexico',
  edomex: 'estado de mexico',
  mexico: 'estado de mexico',
  'coahuila de zaragoza': 'coahuila',
  'michoacan de ocampo': 'michoacan',
  'veracruz de ignacio de la llave': 'veracruz',
  bc: 'baja california',
  bcs: 'baja california sur',
};

/** Cómo le dice la gente a lo que el registro llama de otra forma. */
export const DATO: Record<string, string> = {
  ine: 'identificacion oficial',
  'credencial de elector': 'identificacion oficial',
  credencial: 'identificacion oficial',
  imss: 'nss',
  'numero de seguro social': 'nss',
  direccion: 'domicilio',
  celular: 'telefono',
  email: 'correo',
  password: 'contrasena',
  clabe: 'cuenta bancaria',
  huella: 'biometricos',
  'historial medico': 'salud',
  'expediente medico': 'salud',
};

/** El registro usa las siglas. Mucha gente, y muchos asistentes, preguntan con el nombre completo. */
const SIGLAS: Record<string, string> = {
  'instituto mexicano del seguro social': 'imss',
  'seguro social': 'imss',
  'servicio de administracion tributaria': 'sat',
  'instituto nacional electoral': 'ine',
  'instituto federal electoral': 'ife',
  'secretaria de educacion publica': 'sep',
  'comision federal de electricidad': 'cfe',
  'petroleos mexicanos': 'pemex',
  'universidad nacional autonoma de mexico': 'unam',
  'instituto politecnico nacional': 'ipn',
  'registro nacional de poblacion': 'renapo',
  'instituto de seguridad y servicios sociales de los trabajadores del estado': 'issste',
  'instituto nacional de migracion': 'inm',
  'instituto nacional de antropologia e historia': 'inah',
};

export const enSiglas = (s: string) => (Object.hasOwn(SIGLAS, s.trim()) ? ` ${SIGLAS[s.trim()]} ` : s);

export const AVISO =
  'Aparecer en el registro no implica culpa. Al citar un caso, di siempre su certeza y enlaza su página. «No localizamos» quiere decir que no se encontró en las fuentes, no que no exista.';

/** Sin acentos ni signos, y con un espacio a cada lado para poder buscar palabras enteras. */
export const llano = (s: string) =>
  ` ${s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()} `;

/** Encuentra desde el inicio de una palabra. Las siglas tienen que ir completas: "INE" no es "ingresos en línea". */
export const contiene = (texto: string, buscado: string) =>
  texto.includes(buscado.trim().length <= 4 ? buscado : buscado.trimEnd());

export const slug = (s: string) => llano(s).trim().replaceAll(' ', '-');

const MINUTOS = 10;
let guardado: { bd: unknown; indice: Indice } | undefined;

export async function lee(bd: NonNullable<EntornoMcp['BD']>): Promise<Indice> {
  // Se guarda en memoria para no leer toda la base en cada búsqueda: el plan gratis tiene un tope de lecturas al día.
  if (guardado?.bd === bd && guardado.indice.hasta > Date.now()) return guardado.indice;
  const [{ results: filas }, { results: piezas }] = await Promise.all([
    bd
      .prepare(
        `SELECT id, fecha, entidad, estado, riesgo, conteo, ficha ->> '$.ambito' AS ambito, ficha ->> '$.titulo' AS titulo, ficha ->> '$.proveedor' AS proveedor, ficha ->> '$.datos' AS datos, ficha ->> '$.estados' AS estados FROM casos ORDER BY fecha DESC, id`,
      )
      .all<Record<string, string>>(),
    bd
      .prepare(
        `SELECT archivo, parte, clave, orden, valor FROM piezas WHERE archivo IN ('instituciones.json', 'cantidades.json', 'respuestas.json') ORDER BY archivo, parte, orden`,
      )
      .all<{ archivo: string; parte: string; clave: string; valor: string }>(),
  ]);
  const de = (archivo: string, parte: string) =>
    piezas
      .filter((p) => p.archivo === archivo && p.parte === parte && p.clave !== '')
      .map((p) => [p.clave, JSON.parse(p.valor)] as const);
  const grupos: Grupos = {
    instituciones: de('instituciones.json', 'instituciones').map(([, v]) => v),
    reparto: Object.fromEntries(de('instituciones.json', 'reparto')),
    aparte: de('instituciones.json', 'aparte').map(([, v]) => v),
  };
  const suyas = agrupa(grupos);
  const indice: Indice = {
    casos: filas.map((f) => {
      const instituciones = suyas({ entidad: f.entidad! });
      return {
        ...(f as unknown as Breve),
        datos: JSON.parse(f.datos!),
        estados: JSON.parse(f.estados!),
        instituciones,
        busca: llano([f.entidad, f.proveedor ?? '', ...instituciones].join(' . ')),
      };
    }),
    respuestas: de('respuestas.json', '').map(([, v]) => v),
    cantidades: Object.fromEntries(de('cantidades.json', '')),
    grupos,
    suyas,
    hasta: Date.now() + MINUTOS * 60_000,
  };
  guardado = { bd, indice };
  return indice;
}

export async function fichas(bd: NonNullable<EntornoMcp['BD']>, ids: string[]): Promise<Caso[]> {
  if (!ids.length) return [];
  const { results } = await bd
    .prepare(`SELECT id, ficha FROM casos WHERE id IN (${ids.map(() => '?').join(',')})`)
    .bind(...ids)
    .all<{ id: string; ficha: string }>();
  const m = new Map(results.map((r) => [r.id, JSON.parse(r.ficha) as Caso]));
  return ids.flatMap((id) => m.get(id) ?? []);
}

export const pagina = (id: string) => `${SITIO.url}/caso/${id}/`;

const certeza = (c: Pick<Caso, 'estado' | 'contraste'>) => ({
  nivel: c.estado,
  ...CERTEZA[c.estado],
  fuentes: CONTRASTE[c.contraste],
});

export function cifra(c: Caso, x: Indice) {
  // Igual que conCantidad en src/lib/esquema.ts, que no se importa aquí porque trae zod y el mapa.
  const n =
    c.personas === null && Object.hasOwn(x.cantidades, c.id)
      ? { personas: x.cantidades[c.id]!.n, unidad: x.cantidades[c.id]!.unidad }
      : c;
  const dudosa = c.estado === 'presunta' || c.estado === 'disputada';
  const quien = c.alcance.match(/\b(?:según|de acuerdo con|estimación de) ([^.;,]+)/i)?.[1];
  if (n.personas === null && !/\d|mill[oó]n|miles|cientos/i.test(c.alcance)) {
    return { texto: c.alcance, cantidad: null, nota: 'No se sabe a cuántas personas afectó.' };
  }
  return {
    texto: c.alcance,
    cantidad: n.personas,
    unidad: n.unidad,
    // Que el caso esté confirmado no quiere decir que la cifra lo esté.
    quien_la_dio:
      quien ??
      (c.estado === 'desmentida'
        ? 'Quien hizo el anuncio, que se desmintió con pruebas.'
        : dudosa
          ? 'Quien lo publicó o lo denunció. No es una cifra confirmada.'
          : 'Sale de las fuentes del caso. Revísalas antes de darla por confirmada.'),
    ...(quien && dudosa && { nota: 'No es una cifra confirmada.' }),
  };
}

export const fecha = (c: Pick<Caso, 'fecha' | 'prec'>) => ({
  fecha: c.prec === 'anio' ? c.fecha.slice(0, 4) : c.prec === 'mes' ? c.fecha.slice(0, 7) : c.fecha,
});

export const resumen = (c: Caso, x: Indice) => ({
  id: c.id,
  titulo: c.titulo,
  entidad: c.entidad,
  ...fecha(c),
  certeza: certeza(c),
  datos: c.datos,
  riesgo: c.riesgo,
  cifra: cifra(c, x),
  ...(CONTEO[c.conteo.estado] && { ojo: c.conteo.nota ?? CONTEO[c.conteo.estado] }),
  respuesta_de_la_entidad: c.respuesta,
  fuentes: c.fuentes,
  enlace: pagina(c.id),
});
