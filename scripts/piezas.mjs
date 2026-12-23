// Convierte los archivos de datos/ en filas de D1 y al revés, sin perder ni cambiar nada.
export const ARCHIVOS = [
  'casos.json',
  'ingresos.json',
  'respuestas.json',
  'cantidades.json',
  'cortos.json',
  'instituciones.json',
];

/** D1 no acepta instrucciones de más de 100 KB. */
const MAXIMO = 90_000;
const esMapa = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Con qué se reconoce un elemento de una lista, para que mover otro no lo marque como cambiado. */
const nombre = (v) =>
  (esMapa(v)
    ? (v.id ?? v.n ?? [v.caso, v.entidad, v.fecha, v.fuente].filter((x) => typeof x === 'string').join(' | '))
    : typeof v === 'string'
      ? v
      : '') || JSON.stringify(v).slice(0, 80);

function parte(filas, archivo, nombreParte, v) {
  const mete = (clave, orden, valor) => {
    const texto = JSON.stringify(valor);
    if (Buffer.byteLength(texto) > MAXIMO) {
      throw new Error(`${archivo}: "${clave}" es demasiado grande para guardarlo en una sola fila.`);
    }
    filas.push({ archivo, parte: nombreParte, clave, orden, valor: texto });
  };
  // La primera fila dice de qué tipo es la parte. Sin ella se perderían las listas vacías.
  if (Array.isArray(v)) {
    mete('', -1, 'lista');
    const usadas = new Set(['']);
    v.forEach((x, i) => {
      const base = nombre(x);
      let clave = base;
      for (let n = 2; usadas.has(clave); n++) clave = `${base} #${n}`;
      usadas.add(clave);
      mete(clave, i, x);
    });
  } else if (esMapa(v)) {
    mete('', -1, 'mapa');
    Object.entries(v).forEach(([k, x], i) => {
      if (!k) throw new Error(`${archivo}: hay un nombre vacío.`);
      mete(k, i, x);
    });
  } else mete('', 0, { valor: v });
}

/** `datos` es { 'casos.json': {...}, 'anexos/x.csv': 'texto' }. */
export function enFilas(datos) {
  const casos = [];
  const piezas = [];
  for (const [archivo, v] of Object.entries(datos)) {
    if (archivo === 'casos.json') {
      const { casos: l, ...resto } = v;
      l.forEach((c, orden) => casos.push({ id: c.id, orden, ficha: JSON.stringify(c) }));
      const ids = casos.map((c) => c.id);
      const doble = ids.find((id, i) => ids.indexOf(id) !== i);
      if (doble) throw new Error(`Hay dos casos con el id ${doble}.`);
      for (const [k, x] of Object.entries(resto)) parte(piezas, archivo, k, x);
    } else if (typeof v === 'string' || Array.isArray(v)) parte(piezas, archivo, '', v);
    // Con listas adentro, cada una es una parte. Un mapa de ids es una sola.
    else if (Object.values(v).some(Array.isArray)) {
      for (const [k, x] of Object.entries(v)) parte(piezas, archivo, k, x);
    } else parte(piezas, archivo, '', v);
  }
  return { casos, piezas };
}

const porOrden = (a, b) => a.orden - b.orden;

export function enArchivos({ casos, piezas }) {
  const datos = {};
  const partes = new Map();
  for (const p of piezas) {
    const k = JSON.stringify([p.archivo, p.parte]);
    partes.set(k, [...(partes.get(k) ?? []), p]);
  }
  for (const [k, filas] of partes) {
    const [archivo, nombreParte] = JSON.parse(k);
    const cabeza = filas.find((f) => f.clave === '');
    const tipo = cabeza && JSON.parse(cabeza.valor);
    const resto = filas.filter((f) => f !== cabeza).sort(porOrden);
    const v =
      tipo === 'lista'
        ? resto.map((f) => JSON.parse(f.valor))
        : tipo === 'mapa'
          ? Object.fromEntries(resto.map((f) => [f.clave, JSON.parse(f.valor)]))
          : tipo?.valor;
    if (v === undefined) throw new Error(`Falta la primera fila de ${archivo} ${nombreParte}.`);
    if (nombreParte === '') datos[archivo] = v;
    else (datos[archivo] ??= {})[nombreParte] = v;
  }
  if (casos.length) {
    (datos['casos.json'] ??= {}).casos = [...casos].sort(porOrden).map((c) => JSON.parse(c.ficha));
  }
  return datos;
}

/** El mismo texto para el mismo contenido, sin importar el orden de los campos. */
export const canonico = (v) =>
  JSON.stringify(v, (_, x) =>
    esMapa(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1))) : x,
  );
