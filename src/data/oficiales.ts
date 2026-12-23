// Lo que publican las autoridades. Los incidentes y las resoluciones están en oficiales.json, copiados de cada documento.
import datos from './oficiales.json';

export interface Incidente {
  mes: string;
  /** Como la nombra Banxico, que no dice quién es. */
  entidad: string;
  que: string;
  /** Lo que le costó a la entidad, en millones de pesos. 0 es sin afectación y null, pendiente. */
  millones: number | null;
  /** La descripción dice que salió información. */
  salio?: boolean;
}

export const CORTE_BANXICO = datos.banxico.corte;

const anios: { anio: string; url: string; incidentes: Incidente[] }[] = datos.banxico.anios;

export const BANXICO = anios.map((a) => {
  const montos = a.incidentes.flatMap((i) => (i.millones ? [i.millones] : []));
  return { ...a, conMonto: montos.length, millones: montos.reduce((s, n) => s + n, 0) };
});

const suma = (f: (a: (typeof BANXICO)[number]) => number) => BANXICO.reduce((s, a) => s + f(a), 0);

export const TOTAL_BANXICO = {
  incidentes: suma((a) => a.incidentes.length),
  salio: suma((a) => a.incidentes.filter((i) => i.salio).length),
  conMonto: suma((a) => a.conMonto),
  millones: suma((a) => a.millones),
};

/** Las resoluciones contra instituciones públicas que localizamos, y los casos en los que hubo una filtración. */
export const INAI = datos.inai;

/** Los casos en los que el INAI concluyó que no se avisó a las personas, no a todas o no a tiempo. */
export const SIN_AVISO = INAI.avisos.map((a) => {
  const c = INAI.casos.find((x) => x.caso === a.caso)!;
  return {
    ...a,
    entidad: c.entidad,
    anio: a.caso.slice(-4),
    url: `${c.resoluciones[a.resolucion]}#page=${a.pagina}`,
  };
});

/** Segundo Informe de Labores 2025-2026, en la copia de la Secretaría de Gobernación. */
export const INFORME_SABG =
  'http://sil.gobernacion.gob.mx/Archivos/Documentos/2026/10/asun_5151046_20261006_1791324268.pdf';
