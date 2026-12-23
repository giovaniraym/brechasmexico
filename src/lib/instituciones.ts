// Las instituciones con sus casos, a partir de instituciones.json.
import crudo from '@datos/instituciones.json';
import { agrupa, type Grupos } from './agrupa';
import { reparto } from './piezas';
import { clase, itemInstitucion } from './vistas';
import { casos, conDatos, datosDe, RIESGO, slug, cuenta, dineroDe, type Caso, type Cifra } from './datos';

export const TIPOS = {
  gobierno: 'Gobierno',
  empresas: 'Empresas',
  bancos: 'Bancos y finanzas',
  salud: 'Salud',
  escuelas: 'Escuelas',
  partidos: 'Partidos',
} as const;

type Tipo = keyof typeof TIPOS;

export interface Ficha {
  nombre: string;
  slug: string;
  nota?: string;
  casos: Caso[];
  menciones: Caso[];
  tipos: Tipo[];
  datos: string[];
  n: number;
  gravedad: number;
}

const grupos = crudo as Grupos;
const { instituciones: INSTITUCIONES, reparto: REPARTO, aparte: APARTE } = grupos;
const conoce = new Set(casos.map((c) => c.entidad));

for (const e of [...INSTITUCIONES.flatMap((i) => i.e), ...Object.keys(REPARTO), ...APARTE]) {
  if (!conoce.has(e)) {
    throw new Error(`instituciones.json habla de una entidad que no está en el registro: ${e}`);
  }
}

const busca = (id: string) =>
  casos.find((c) => c.id === id) ??
  (() => {
    throw new Error(`instituciones.json habla de un caso que no existe: ${id}`);
  })();

const nombresDe = agrupa(grupos);
/** El caso nombra a varias, así que el dinero que trae puede ser de otra. */
const compartido = (c: Caso) => (REPARTO[c.entidad]?.length ?? 0) > 1;

export function tiposDe(nombre: string, l: Caso[]): Tipo[] {
  const t = new Set<Tipo>();
  for (const c of l) {
    if (c.sector === 'Educación') t.add('escuelas');
    if (c.sector === 'Salud') t.add('salud');
    if (c.sector === 'Finanzas') t.add('bancos');
    if (c.tipo === 'partido') t.add('partidos');
    if (c.tipo === 'empresa' && c.sector !== 'Educación') t.add('empresas');
    if (c.tipo === 'organismo' && c.sector !== 'Educación') t.add('gobierno');
  }
  if (/^(SEP$|SUBES|Gobierno de|Ayuntamiento)/.test(nombre)) t.add('gobierno');
  return [...t];
}

const mapa = new Map<string, Caso[]>();
for (const c of casos) for (const n of nombresDe(c)) mapa.set(n, [...(mapa.get(n) ?? []), c]);

export const instituciones: Ficha[] = [...mapa]
  .map(([nombre, l]) => {
    const i = INSTITUCIONES.find((x) => x.n === nombre);
    const vivos = l.filter((c) => c.estado !== 'desmentida');
    const con = vivos.filter((c) => c.conteo.estado !== 'sin-datos');
    const nivel = (c: Caso) => RIESGO[c.riesgo].nivel;
    const probado = (c: Caso) => c.estado === 'confirmada' || c.estado === 'documentada';
    return {
      nombre,
      slug: slug(nombre),
      nota: i?.nota,
      casos: l,
      menciones: (i?.m ?? []).map(busca).filter((c) => !l.includes(c)),
      tipos: tiposDe(nombre, l),
      datos: cuenta(con, datosDe).map(([d]) => d),
      n: vivos.length,
      gravedad: con.reduce(
        (s, c) => s + (nivel(c) === 4 ? (probado(c) ? 1e4 : 100) : nivel(c) === 3 ? 1 : 0),
        0,
      ),
    };
  })
  .sort((a, b) => b.n - a.n || b.casos[0]!.fecha.localeCompare(a.casos[0]!.fecha));

/** Las escuelas, también las privadas, van con las instituciones. */
export const esEmpresa = (i: Ficha) => i.tipos.includes('empresas');

/** Las dos vistas de la tabla que juntan los casos por quién tenía los datos. */
export const VISTAS = {
  '/empresas/': instituciones.filter(esEmpresa),
  '/instituciones/': instituciones.filter((i) => !esEmpresa(i)),
};

export const vistaDe = (i: Ficha) => (esEmpresa(i) ? '/empresas/' : '/instituciones/');

const repetidas = instituciones.map((i) => i.slug).filter((s, i, a) => a.indexOf(s) !== i);
if (repetidas.length) throw new Error(`Hay instituciones con la misma dirección: ${repetidas.join(', ')}`);

for (const i of INSTITUCIONES) {
  if (!mapa.has(i.n)) throw new Error(`${i.n} no tiene ningún caso propio en instituciones.json`);
}

/** Un solo dibujo por institución, aunque tenga casos de varios sectores. */
/** Los ataques donde ninguna fuente acredita que salieran datos personales. */
export function noConsta(i: Ficha) {
  const n = i.casos.filter((c) => c.conteo.estado === 'sin-datos').length;
  if (!n) return undefined;
  const donde =
    i.casos.length === 1
      ? 'No consta'
      : n === i.casos.length
        ? 'En ninguno consta'
        : `En ${n === 1 ? 'uno' : n} de ellos no consta`;
  return `${donde} que salieran datos personales.`;
}

export const claseDe = (i: Ficha) =>
  /^(Gobierno de|Ayuntamiento|Secretaría)/.test(i.nombre) ? 'gob' : clase(i.casos[0]!);

export const fila = (i: Ficha) =>
  itemInstitucion({
    nombre: i.nombre,
    slug: i.slug,
    clase: claseDe(i),
    n: i.casos.length,
    estados: reparto(i.casos),
    ultimo: i.casos[0]!,
    sinDatos: !i.casos.some(conDatos),
  });

/** En estos, `proveedor` es la misma empresa con otro nombre, o no es un proveedor. */
const MISMA = new Set(['canvas-2026', 'ecd-2024', 'renapo-2026']);

export const terceroDe = (c: Caso) =>
  c.proveedor && !MISMA.has(c.id) && !c.entidad.startsWith(c.proveedor) ? c.proveedor : undefined;

export const sinInstitucion = casos.filter((c) => !nombresDe(c).length);

export const institucionesDe = (c: Caso) =>
  nombresDe(c).map((n) => instituciones.find((i) => i.nombre === n)!);

/** Sus ingresos o presupuesto, sin repetir la misma cifra por cada caso. */
export function dineroDeInstitucion(i: Ficha) {
  if (INSTITUCIONES.find((x) => x.n === i.nombre)?.sinDinero) return { cifras: [], sinCifra: undefined };
  const vistas = new Map<string, Cifra>();
  const l = i.casos.filter((c) => !compartido(c));
  for (const x of l.flatMap((c) => dineroDe(c).cifras)) vistas.set(`${x.tipo}|${x.anio}|${x.monto}`, x);
  // Si está la cifra de toda la institución, las de sus partes sobran.
  const toda = [...vistas.values()].filter((x) => x.titular === i.nombre);
  const cifras = toda.length ? toda : [...vistas.values()];
  return { cifras, sinCifra: cifras.length ? undefined : l.map((c) => dineroDe(c).sinCifra).find(Boolean) };
}
