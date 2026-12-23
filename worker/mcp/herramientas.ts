// Las herramientas del servidor MCP: qué recibe cada una, cómo se revisa y qué contesta.
import { SITIO } from '../../src/config.ts';
import {
  APODOS,
  AVISO,
  CERTEZA,
  contiene,
  DATO,
  enSiglas,
  type EntornoMcp,
  ESTADOS,
  fichas,
  lee,
  llano,
  pagina,
  REPUBLICA,
  resumen,
  RIESGOS,
  slug,
} from './registro.ts';

/** Un argumento que no sirve. El mensaje se le devuelve al asistente para que corrija su búsqueda. */
export class Invalido extends Error {}

export const exige = (bien: boolean, mensaje: string) => {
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

export const HERRAMIENTAS: {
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
