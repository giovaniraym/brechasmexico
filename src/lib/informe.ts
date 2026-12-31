// Lo que cuenta el informe del año. Todo sale del registro al compilar.
import { cuenta, datosDe, mayuscula, porAclarar, recientes, type Caso } from './datos';
import { breve } from './marcador';
import { fechaCorta, GRUPOS, grupoDe, MES } from './vistas';

export const ANIO = '2026';

const delAnio = (c: Caso) => c.fecha.startsWith(ANIO);
export const casos = recientes.filter(delAnio);
export const aparte = porAclarar.filter(delAnio).length;

/** Cada mes con sus casos. Los que solo tienen año no entran. */
export const meses = MES.map((nombre, i) => ({
  nombre,
  n: casos.filter((c) => c.prec !== 'anio' && +c.fecha.slice(5, 7) === i + 1).length,
}));
export const mayor = meses.reduce((a, b) => (b.n > a.n ? b : a));

const grupo = (c: Caso) => grupoDe(breve(c));
export const quienes = Object.entries(GRUPOS)
  .map(([k, nombre]) => ({
    k,
    nombre: k === 'gob' && casos.some((c) => c.tipo === 'partido') ? 'Gobierno y partidos' : nombre,
    n: casos.filter((c) => grupo(c) === k).length,
  }))
  .sort((a, b) => b.n - a.n);

const conEstado = (e: Caso['estado']) => casos.filter((c) => c.estado === e).length;
export const pruebas = [
  { k: 'confirmada', nombre: 'Confirmados', que: 'La entidad o una autoridad lo reconoce' },
  { k: 'documentada', nombre: 'Con pruebas revisadas', que: 'Prensa o investigadores vieron evidencia' },
  { k: 'presunta', nombre: 'Reportados', que: 'Solo consta la denuncia o lo que dice el atacante' },
  { k: 'disputada', nombre: 'En disputa', que: 'La entidad lo niega o lo contradice' },
].map((p) => ({ ...p, n: conEstado(p.k as Caso['estado']) }));
export const firmes = conEstado('confirmada') + conEstado('documentada');

/** El nombre sale en casi todos y por sí solo dice poco. */
export const datos = cuenta(casos, datosDe)
  .filter(([d]) => !['Nombre', 'Contacto', 'Datos personales'].includes(d))
  .slice(0, 8);

const deEstado = casos.filter((c) => c.ambito === 'estatal');
export const lugares = {
  estados: new Map(cuenta(deEstado, (c) => c.estados)),
  conEstado: deEstado.length,
  nacional: casos.filter((c) => c.ambito === 'nacional').length,
  sinPrecisar: casos.filter((c) => c.ambito === 'sin-precisar').length,
};

const aviso = (c: Caso) => c.aviso.personas.estado === 'consta';
const investigado = (c: Caso) => c.investigacion.estado !== 'no-localizada';
export const avisaron = casos.filter(aviso).length;
export const investigados = casos.filter(investigado).length;
export const sancionados = casos.filter((c) =>
  ['multa', 'infraccion'].includes(c.sancion_estado.estado),
).length;

/** Lo que cada cuadro necesita para saber a dónde ir en cada página. Del más antiguo al más reciente. */
export const cuadros = [...casos].reverse().map((c) => ({
  id: c.id,
  entidad: c.entidad,
  fecha: mayuscula(fechaCorta(c)),
  titulo: c.titulo,
  mes: c.prec === 'anio' ? '' : String(+c.fecha.slice(5, 7)),
  quien: grupo(c),
  prueba: c.estado,
  datos: datosDe(c).filter((d) => datos.some(([x]) => x === d)),
  lugar: c.ambito === 'estatal' ? c.estados[0]! : c.ambito,
  aviso: aviso(c) ? 'si' : 'no',
  sigue: investigado(c) ? 'si' : 'no',
}));

export type Cuadro = (typeof cuadros)[number];
