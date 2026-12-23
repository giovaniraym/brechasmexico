// Servidor MCP público y de solo lectura, en /mcp: deja que un asistente de IA consulte el registro.
// Solo lee los casos. Los anuncios sin confirmar (`supuestos`) no se piden nunca a la base.
// El protocolo sin sesiones está adaptado de brechas.es, de Miguel Ángel Durán (midudev), con licencia MIT.
// Su aviso está en LICENSES/brechas.es.txt.
import { agrupa, type Grupos } from '../src/lib/agrupa.ts';
import { SITIO } from '../src/config.ts';

type Fila = Record<string, unknown>;

interface Sentencia {
  bind(...v: unknown[]): Sentencia;
  all<T = Fila>(): Promise<{ results: T[] }>;
}

export interface EntornoMcp {
  BD?: { prepare(sql: string): Sentencia };
  LIMITE_MCP?: { limit(o: { key: string }): Promise<{ success: boolean }> };
}

// ---------- El registro ----------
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

const CERTEZA: Record<Estado, { nombre: string; que: string }> = {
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

const ESTADOS = Object.keys(CERTEZA) as Estado[];
const RIESGOS = ['muy-alto', 'alto', 'medio', 'bajo', 'sin-evaluar'];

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

const REPUBLICA = [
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

const APODOS: Record<string, string> = {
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
const DATO: Record<string, string> = {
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

const enSiglas = (s: string) => (Object.hasOwn(SIGLAS, s.trim()) ? ` ${SIGLAS[s.trim()]} ` : s);

const AVISO =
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
const contiene = (texto: string, buscado: string) =>
  texto.includes(buscado.trim().length <= 4 ? buscado : buscado.trimEnd());

const slug = (s: string) => llano(s).trim().replaceAll(' ', '-');

const MINUTOS = 10;
let guardado: { bd: unknown; indice: Indice } | undefined;

async function lee(bd: NonNullable<EntornoMcp['BD']>): Promise<Indice> {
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

async function fichas(bd: NonNullable<EntornoMcp['BD']>, ids: string[]): Promise<Caso[]> {
  if (!ids.length) return [];
  const { results } = await bd
    .prepare(`SELECT id, ficha FROM casos WHERE id IN (${ids.map(() => '?').join(',')})`)
    .bind(...ids)
    .all<{ id: string; ficha: string }>();
  const m = new Map(results.map((r) => [r.id, JSON.parse(r.ficha) as Caso]));
  return ids.flatMap((id) => m.get(id) ?? []);
}

const pagina = (id: string) => `${SITIO.url}/caso/${id}/`;

const certeza = (c: Pick<Caso, 'estado' | 'contraste'>) => ({
  nivel: c.estado,
  ...CERTEZA[c.estado],
  fuentes: CONTRASTE[c.contraste],
});

function cifra(c: Caso, x: Indice) {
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

const fecha = (c: Pick<Caso, 'fecha' | 'prec'>) => ({
  fecha: c.prec === 'anio' ? c.fecha.slice(0, 4) : c.prec === 'mes' ? c.fecha.slice(0, 7) : c.fecha,
});

const resumen = (c: Caso, x: Indice) => ({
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

// ---------- Las herramientas ----------
/** Un argumento que no sirve. El mensaje se le devuelve al asistente para que corrija su búsqueda. */
class Invalido extends Error {}

const exige = (bien: boolean, mensaje: string) => {
  if (!bien) throw new Invalido(mensaje);
};

type Args = Record<string, unknown>;
const TEXTO = 100;

function texto(a: Args, k: string) {
  if (a[k] === undefined || a[k] === null) return '';
  const v = a[k];
  const s = typeof v === 'string' && v.length <= TEXTO ? llano(v) : '';
  exige(s.trim() !== '', `${k} debe ser un texto de 1 a ${TEXTO} caracteres.`);
  return s;
}

function dia(a: Args, k: string) {
  if (a[k] === undefined || a[k] === null) return undefined;
  const v = a[k];
  const d = typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) ? new Date(`${v}T00:00:00Z`) : new Date(NaN);
  // Date pasa el 30 de febrero al mes siguiente.
  exige(
    !Number.isNaN(+d) && d.toISOString().startsWith(v as string),
    `${k} debe ser una fecha que exista, como 2026-03-31.`,
  );
  return v as string;
}

function uno<T extends string>(a: Args, k: string, lista: readonly T[]) {
  if (a[k] === undefined || a[k] === null) return undefined;
  exige(lista.includes(a[k] as T), `${k} debe ser uno de estos: ${lista.join(', ')}.`);
  return a[k] as T;
}

function entero(a: Args, k: string, defecto: number, min: number, max: number) {
  const v = a[k] ?? defecto;
  exige(
    Number.isSafeInteger(v) && (v as number) >= min && (v as number) <= max,
    `${k} debe ser un número entero de ${min} a ${max}.`,
  );
  return v as number;
}

const cadena = (description: string, mas = {}) => ({
  type: 'string',
  description,
  minLength: 1,
  maxLength: TEXTO,
  ...mas,
});

const objeto = (properties: Record<string, object>, required: string[] = []) => ({
  type: 'object',
  properties,
  required,
  additionalProperties: false,
});

const LIMITE = {
  type: 'integer',
  minimum: 1,
  maximum: 10,
  default: 5,
  description: 'Cuántos casos devolver.',
};

/** Una búsqueda enseña hasta 50 casos: sirve para consultar, no para bajar el registro completo. */
const TOPE = 40;

const SALTAR = {
  type: 'integer',
  minimum: 0,
  maximum: TOPE,
  default: 0,
  description: 'Cuántos casos saltar. Usa el valor de `siguiente` del resultado anterior.',
};

const sigue = (n: number, total: number) => (n < total && n <= TOPE ? n : null);

const annotations = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
};

type Corre = (a: Args, bd: NonNullable<EntornoMcp['BD']>) => Promise<object>;

const HERRAMIENTAS: {
  definicion: {
    name: string;
    title: string;
    description: string;
    inputSchema: ReturnType<typeof objeto>;
    annotations: object;
  };
  corre: Corre;
}[] = [
  {
    definicion: {
      name: 'buscar_casos',
      title: 'Buscar casos',
      description:
        'Busca filtraciones de datos personales en México en el registro ciudadano Brechas México. Todos los filtros son opcionales y se combinan. Devuelve los casos del más reciente al más antiguo, cada uno con qué tan probado está, quién dio la cifra, sus fuentes y su enlace. Usa esta herramienta para preguntas por fecha, tipo de dato, riesgo o estado de la República; si la pregunta es sobre una sola institución, usa ver_institucion.',
      inputSchema: objeto({
        institucion: cadena('Nombre o parte del nombre de la institución o empresa, como IMSS o Banorte.'),
        desde: cadena('Desde qué día, incluido (AAAA-MM-DD).', { format: 'date', maxLength: 10 }),
        hasta: cadena('Hasta qué día, incluido (AAAA-MM-DD).', { format: 'date', maxLength: 10 }),
        certeza: {
          type: 'string',
          enum: ESTADOS,
          description: `Qué tan probado está. ${ESTADOS.map((e) => `${e}: ${CERTEZA[e].que}`).join(' ')}`,
        },
        dato: cadena('Un tipo de dato filtrado, como CURP, NSS, Salud, Identificación oficial o Contraseña.'),
        riesgo: {
          type: 'string',
          enum: RIESGOS,
          description: 'Qué tanto daño puede hacer lo que salió, según el registro.',
        },
        entidad_federativa: cadena('Estado de la República, como Jalisco o Ciudad de México.'),
        limite: LIMITE,
        saltar: SALTAR,
      }),
      annotations,
    },
    async corre(a, bd) {
      const institucion = enSiglas(texto(a, 'institucion')),
        dato = texto(a, 'dato'),
        lugar = texto(a, 'entidad_federativa');
      const desde = dia(a, 'desde'),
        hasta = dia(a, 'hasta');
      exige(!desde || !hasta || desde <= hasta, 'desde no puede ser después de hasta.');
      const nivel = uno(a, 'certeza', ESTADOS),
        riesgo = uno(a, 'riesgo', RIESGOS);
      const limite = entero(a, 'limite', 5, 1, 10),
        saltar = entero(a, 'saltar', 0, 0, TOPE);
      const x = await lee(bd);
      let estado: string | undefined;
      if (lugar) {
        const k = APODOS[lugar.trim()] ?? lugar.trim();
        estado = REPUBLICA.find((e) => llano(e).trim() === k);
        exige(!!estado, `No reconozco ese estado de la República. Son: ${REPUBLICA.join(', ')}.`);
      }
      let tipos: Set<string> | undefined;
      if (dato) {
        const k = ` ${Object.hasOwn(DATO, dato.trim()) ? DATO[dato.trim()] : dato.trim()} `;
        const todos = [...new Set(x.casos.flatMap((c) => c.datos))];
        const exacto = todos.filter((d) => llano(d) === k);
        tipos = new Set(exacto.length ? exacto : todos.filter((d) => contiene(llano(d), k)));
        exige(
          tipos.size > 0,
          `Ningún caso tiene ese tipo de dato. Los que hay son: ${todos.sort((p, q) => p.localeCompare(q, 'es')).join(', ')}.`,
        );
      }
      const sinLugar = x.casos.filter(
        (c) =>
          (!institucion || contiene(c.busca, institucion)) &&
          (!desde || c.fecha >= desde) &&
          (!hasta || c.fecha <= hasta) &&
          (!nivel || c.estado === nivel) &&
          (!riesgo || c.riesgo === riesgo) &&
          (!tipos || c.datos.some((d) => tipos.has(d))),
      );
      const l = estado ? sinLugar.filter((c) => c.estados.includes(estado)) : sinLugar;
      const nacionales = estado ? sinLugar.filter((c) => c.ambito === 'nacional').length : 0;
      const casos = (
        await fichas(
          bd,
          l.slice(saltar, saltar + limite).map((c) => c.id),
        )
      ).map((c) => resumen(c, x));
      return {
        total: l.length,
        casos,
        siguiente: sigue(saltar + limite, l.length),
        ...(l.length > TOPE + 10 && {
          muchos:
            'Son más de los que se pueden recorrer con una sola búsqueda. Usa filtros, por ejemplo un rango de fechas.',
        }),
        ...(tipos && { tipos_de_dato: [...tipos] }),
        ...(nacionales && {
          ademas: `Hay ${nacionales} ${nacionales === 1 ? 'caso' : 'casos'} de alcance nacional con los mismos filtros. También pueden afectar a personas de ${estado}. Para verlos, repite la búsqueda sin entidad_federativa.`,
        }),
        ...(!l.length && {
          nada: 'No localizamos casos con esos filtros. Eso no prueba que no haya pasado.',
        }),
        aviso: AVISO,
      };
    },
  },
  {
    definicion: {
      name: 'abrir_caso',
      title: 'Abrir un caso',
      description:
        'Devuelve todo lo que se sabe de un caso: los hechos, qué datos salieron, qué tan probado está, quién dio la cifra, qué respondió la entidad, si avisó a las personas, si hubo investigación o sanción, y las fuentes. Necesita el id que dan las otras herramientas.',
      inputSchema: objeto(
        { id: cadena('El id del caso, como telcel-2026, o su enlace en el registro.', { maxLength: 200 }) },
        ['id'],
      ),
      annotations,
    },
    async corre(a, bd) {
      const id =
        typeof a.id === 'string' && a.id.length <= 200
          ? a.id
              .trim()
              .toLowerCase()
              .replace(/^https?:\/\/[^/]+\/caso\//, '')
              .replace(/\/$/, '')
          : '';
      exige(/^[a-z0-9-]{1,100}$/.test(id), 'id debe ser el de un caso, como telcel-2026.');
      const x = await lee(bd);
      const [c] = await fichas(bd, [id]);
      if (!c) throw new Invalido('No hay un caso con ese id. Búscalo con buscar_casos o ver_institucion.');
      const publicadas = x.respuestas
        .filter((r) => r.caso === id)
        .map(({ fecha: f, firma, texto: t, enlace }) => ({
          fecha: f,
          firma,
          texto: t,
          ...(enlace && { enlace }),
        }));
      const { sector, tipo, ambito, estados, hechos, confirmacion, investigacion, proveedor } = c;
      return {
        ...resumen(c, x),
        sector,
        tipo,
        ambito,
        estados,
        hechos,
        ...(proveedor && { proveedor }),
        confirmacion,
        ...(publicadas.length && { respuestas_publicadas: publicadas }),
        aviso_a_las_personas: c.aviso.personas,
        investigacion,
        sancion: c.sancion_estado,
        instituciones: x.suyas(c),
        ...(c.conteo.en && { parte_de: pagina(c.conteo.en) }),
        relacionados: c.relacionados.map((r) => ({ id: r, enlace: pagina(r) })),
        aviso: AVISO,
      };
    },
  },
  {
    definicion: {
      name: 'ver_institucion',
      title: 'Ver una institución',
      description:
        'Junta los casos de una institución o empresa: cuántos hay, qué tan probado está cada uno y cuáles son. Aparte dice en qué otros casos se le menciona sin que conste que los datos salieron de ella.',
      inputSchema: objeto(
        {
          nombre: cadena('Nombre de la institución, como IMSS, SAT o Coppel.'),
          limite: LIMITE,
          saltar: SALTAR,
        },
        ['nombre'],
      ),
      annotations,
    },
    async corre(a, bd) {
      const buscado = enSiglas(texto(a, 'nombre'));
      exige(buscado !== '', 'Falta nombre.');
      const limite = entero(a, 'limite', 5, 1, 10),
        saltar = entero(a, 'saltar', 0, 0, TOPE);
      const x = await lee(bd);
      const todas = [...new Set(x.casos.flatMap((c) => c.instituciones))];
      let l = todas.filter((n) => llano(n) === buscado);
      if (!l.length) l = todas.filter((n) => contiene(llano(n), buscado));
      // "Seguro Social" o "Llave CDMX" pueden estar solo en el nombre con el que aparece en un caso.
      if (!l.length) {
        l = [...new Set(x.casos.filter((c) => contiene(c.busca, buscado)).flatMap((c) => c.instituciones))];
      }
      if (!l.length) {
        return {
          nada: 'No localizamos casos de esa institución. Eso no prueba que no haya pasado. Prueba con otro nombre o con sus siglas.',
          aviso: AVISO,
        };
      }
      if (l.length > 1) {
        return {
          varias: l.slice(0, 20),
          que_hacer: 'Hay varias con ese nombre. Repite la consulta con una de estas.',
          aviso: AVISO,
        };
      }
      const nombre = l[0]!;
      const suyos = x.casos.filter((c) => c.instituciones.includes(nombre));
      const ficha = x.grupos.instituciones.find((i) => i.n === nombre);
      const menciones = (ficha?.m ?? []).flatMap(
        (id) => x.casos.find((c) => c.id === id && !c.instituciones.includes(nombre)) ?? [],
      );
      return {
        institucion: nombre,
        ...(ficha?.nota && { nota: ficha.nota }),
        total: suyos.length,
        por_certeza: Object.fromEntries(
          ESTADOS.map((e) => [CERTEZA[e].nombre, suyos.filter((c) => c.estado === e).length] as const).filter(
            ([, n]) => n,
          ),
        ),
        en_los_que_no_consta_que_salieran_datos: suyos.filter((c) => c.conteo === 'sin-datos').length,
        casos: (
          await fichas(
            bd,
            suyos.slice(saltar, saltar + limite).map((c) => c.id),
          )
        ).map((c) => resumen(c, x)),
        siguiente: sigue(saltar + limite, suyos.length),
        ...(menciones.length && {
          se_le_menciona_en: menciones.map((c) => ({
            id: c.id,
            entidad: c.entidad,
            certeza: CERTEZA[c.estado].nombre,
            enlace: pagina(c.id),
          })),
        }),
        enlace: `${SITIO.url}/institucion/${slug(nombre)}/`,
        aviso: AVISO,
      };
    },
  },
];

// ---------- El protocolo ----------
// Desde la versión 2026-07-28 no hay sesiones: cada petición dice su versión en `_meta` y la repite en las cabeceras.
// Las anteriores empiezan con `initialize`, y muchos clientes todavía las usan.
const ACTUAL = '2026-07-28';
const ANTERIORES = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];
const SERVIDOR = { name: 'brechas-mexico', title: SITIO.nombre, version: '1.0.0', websiteUrl: SITIO.url };
const CAPACIDADES = { tools: {} };

const INSTRUCCIONES =
  'Consulta de solo lectura del registro ciudadano de filtraciones de datos personales en México. Al responder: di qué tan probado está cada caso (confirmado, con pruebas revisadas, reportado, en disputa o desmentido), di quién dio la cifra si no está confirmada, y enlaza la página del caso. No presentes un caso reportado o en disputa como un hecho. No sumes las cifras de varios casos: pueden repetir a las mismas personas.';

const campo = (n: string) => `io.modelcontextprotocol/${n}`;
const COMPLETO = { resultType: 'complete', _meta: { [campo('serverInfo')]: SERVIDOR } };
const GUARDABLE = { ...COMPLETO, ttlMs: 3_600_000, cacheScope: 'public' };
const LISTA = { tools: HERRAMIENTAS.map((h) => h.definicion) };
const MAXIMO = 65_536;

// Los datos son públicos y no hay cuentas ni permisos que robar, así que se aceptan peticiones desde cualquier sitio.
const CABECERAS = {
  'Access-Control-Allow-Origin': '*',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
};

const PREVIO = {
  ...CABECERAS,
  'Access-Control-Allow-Methods': 'POST',
  'Access-Control-Allow-Headers': '*, Authorization',
  'Access-Control-Max-Age': '86400',
};

class Fallo extends Error {
  code: number;
  status: number;
  data?: object;
  constructor(code: number, message: string, status = 200, data?: object) {
    super(message);
    this.code = code;
    this.status = status;
    this.data = data;
  }
}

type Params = Record<string, unknown> | undefined;

const esObjeto = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/** Las IPv6 van por bloque de /64, que es lo que se le da a una sola casa. */
export function quien(ip: string) {
  if (!ip.includes(':')) return ip;
  const [a = '', b] = ip.split('::');
  const izq = a.split(':').filter(Boolean);
  const der = b?.split(':').filter(Boolean) ?? [];
  const todo =
    b === undefined
      ? izq
      : [...izq, ...Array<string>(Math.max(0, 8 - izq.length - der.length)).fill('0'), ...der];
  return todo
    .slice(0, 4)
    .map((g) => g.replace(/^0+(?=.)/, '').toLowerCase())
    .join(':');
}

async function llama(params: Params, pedido: Request, env: EntornoMcp) {
  const h = HERRAMIENTAS.find((x) => x.definicion.name === params?.name);
  if (!h) throw new Fallo(-32602, 'Unknown tool');
  const a = params?.arguments ?? {};
  if (!esObjeto(a)) throw new Fallo(-32602, 'arguments must be an object');
  const error = (text: string) => ({ isError: true, content: [{ type: 'text', text }] });
  try {
    // La IP solo se usa para contar. No se guarda ni se escribe en ningún registro.
    if (
      env.LIMITE_MCP &&
      !(await env.LIMITE_MCP.limit({ key: quien(pedido.headers.get('CF-Connecting-IP') ?? '') })).success
    ) {
      return error('Demasiadas consultas. Espera un minuto y vuelve a intentar.');
    }
    if (!env.BD) return error('El registro no está disponible en este momento.');
    for (const k of Object.keys(a)) {
      exige(
        Object.hasOwn(h.definicion.inputSchema.properties, k),
        `No existe el argumento ${k.slice(0, 40)}. Los que hay son: ${Object.keys(h.definicion.inputSchema.properties).join(', ')}.`,
      );
    }
    const datos = await h.corre(a, env.BD);
    return { structuredContent: datos, content: [{ type: 'text', text: JSON.stringify(datos) }] };
  } catch (e) {
    // El motivo de una falla de la base no se le cuenta a nadie.
    return error(
      e instanceof Invalido
        ? e.message
        : 'El registro no está disponible en este momento. Intenta más tarde.',
    );
  }
}

/** Una cabecera. Las que no caben en ASCII llegan como =?base64?…?= */
function cabecera(pedido: Request, nombre: string) {
  const v = pedido.headers.get(nombre);
  const b = v?.match(/^=\?base64\?(.*)\?=$/)?.[1];
  if (b === undefined) return v;
  try {
    return new TextDecoder().decode(Uint8Array.from(atob(b), (c) => c.charCodeAt(0)));
  } catch {
    return null;
  }
}

async function actual(method: string, params: Params, pedido: Request, env: EntornoMcp) {
  const meta = esObjeto(params?._meta) ? params._meta : {};
  const version = meta[campo('protocolVersion')];
  const coincide = (nombre: string, valor: unknown) => {
    if (cabecera(pedido, nombre) !== valor) {
      throw new Fallo(-32020, `Header mismatch: ${nombre} must match the request body`, 400);
    }
  };
  if (typeof version !== 'string') {
    throw new Fallo(-32602, `Missing _meta field: ${campo('protocolVersion')}`, 400);
  }
  coincide('MCP-Protocol-Version', version);
  if (version !== ACTUAL) {
    throw new Fallo(-32022, 'Unsupported protocol version', 400, {
      supported: [ACTUAL],
      requested: version.slice(0, 40),
    });
  }
  if (!esObjeto(meta[campo('clientCapabilities')])) {
    throw new Fallo(-32602, `Missing _meta field: ${campo('clientCapabilities')}`, 400);
  }
  coincide('Mcp-Method', method);
  if (method === 'tools/call') coincide('Mcp-Name', params?.name ?? null);

  if (method === 'server/discover') {
    return {
      ...GUARDABLE,
      supportedVersions: [ACTUAL],
      capabilities: CAPACIDADES,
      instructions: INSTRUCCIONES,
    };
  }
  if (method === 'tools/list') return { ...GUARDABLE, ...LISTA };
  if (method === 'tools/call') return { ...COMPLETO, ...(await llama(params, pedido, env)) };
  throw new Fallo(-32601, 'Method not found', 404);
}

async function anterior(method: string, params: Params, pedido: Request, env: EntornoMcp) {
  if (method === 'initialize') {
    const v = params?.protocolVersion;
    return {
      protocolVersion: ANTERIORES.includes(v as string) ? v : ANTERIORES[0],
      capabilities: CAPACIDADES,
      serverInfo: SERVIDOR,
      instructions: INSTRUCCIONES,
    };
  }
  const version = pedido.headers.get('MCP-Protocol-Version');
  if (version && !ANTERIORES.includes(version)) {
    throw new Fallo(
      -32600,
      `Unsupported protocol version. Supported: ${[ACTUAL, ...ANTERIORES].join(', ')}`,
      400,
    );
  }
  if (method === 'ping') return {};
  if (method === 'tools/list') return LISTA;
  if (method === 'tools/call') return llama(params, pedido, env);
  throw new Fallo(-32601, 'Method not found');
}

/** La respuesta a un mensaje. Las notificaciones no llevan. */
async function atiende(m: unknown, pedido: Request, env: EntornoMcp) {
  const { jsonrpc, id, method, params } = esObjeto(m) ? m : {};
  const conId = typeof id === 'string' || typeof id === 'number';
  try {
    const esRespuesta = esObjeto(m) && (m.result !== undefined || m.error !== undefined);
    if (jsonrpc !== '2.0' || (typeof method !== 'string' && !esRespuesta)) {
      throw new Fallo(-32600, 'Invalid JSON-RPC message', 400);
    }
    if (id === undefined || esRespuesta) return undefined;
    if (!conId) throw new Fallo(-32600, 'Invalid request id', 400);
    if (params !== undefined && !esObjeto(params)) throw new Fallo(-32602, 'params must be an object', 400);
    const p = params as Params;
    const declara = esObjeto(p?._meta) && p._meta[campo('protocolVersion')] !== undefined;
    const nueva =
      method !== 'initialize' && (declara || pedido.headers.get('MCP-Protocol-Version') === ACTUAL);
    return {
      status: 200,
      cuerpo: {
        jsonrpc: '2.0',
        id,
        result: await (nueva ? actual : anterior)(method as string, p, pedido, env),
      },
    };
  } catch (e) {
    if (!(e instanceof Fallo)) throw e;
    return {
      status: e.status,
      cuerpo: {
        jsonrpc: '2.0',
        id: conId ? id : null,
        error: { code: e.code, message: e.message, data: e.data },
      },
    };
  }
}

/** Lee el cuerpo hasta el máximo, aunque no diga cuánto mide. */
async function cuerpo(pedido: Request) {
  const lector = pedido.body?.getReader();
  if (!lector) return '';
  const trozos: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await lector.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAXIMO) {
      await lector.cancel();
      return undefined;
    }
    trozos.push(value);
  }
  const todo = new Uint8Array(total);
  let i = 0;
  for (const t of trozos) {
    todo.set(t, i);
    i += t.byteLength;
  }
  return new TextDecoder().decode(todo);
}

export async function mcp(pedido: Request, env: EntornoMcp): Promise<Response> {
  if (pedido.method === 'OPTIONS') return new Response(null, { status: 204, headers: PREVIO });
  // A quien abre la dirección en su navegador se le explica cómo conectarla.
  if (pedido.method === 'GET' && pedido.headers.get('Accept')?.includes('text/html')) {
    return new Response(null, { status: 302, headers: { ...CABECERAS, Location: `${SITIO.url}/conectar/` } });
  }
  if (pedido.method !== 'POST') {
    return new Response(null, { status: 405, headers: { ...CABECERAS, Allow: 'POST, OPTIONS' } });
  }
  const rechaza = (status: number, code: number, message: string) =>
    Response.json({ jsonrpc: '2.0', id: null, error: { code, message } }, { status, headers: CABECERAS });
  const crudo = await cuerpo(pedido);
  if (crudo === undefined) return rechaza(413, -32600, 'Request too large');
  let m: unknown;
  try {
    m = JSON.parse(crudo);
  } catch {
    return rechaza(400, -32700, 'Invalid JSON');
  }
  // Los lotes solo existieron en 2025-03-26 y casi nadie los usa. Aceptarlos permitiría saltarse el límite.
  if (Array.isArray(m)) return rechaza(400, -32600, 'Send a single message per request');
  const r = await atiende(m, pedido, env);
  return r
    ? Response.json(r.cuerpo, { status: r.status, headers: CABECERAS })
    : new Response(null, { status: 202, headers: CABECERAS });
}
