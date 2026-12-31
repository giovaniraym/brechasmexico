// Dónde va cada cuadro del informe. Solo son cuentas: no toca la página, para poder probarlo.

export interface Caja {
  n: number;
  ancho: number;
  alto: number;
}

export interface Punto {
  x: number;
  y: number;
}

/** El espacio entre cuadros, en partes de su lado. */
const HUECO = 0.26;

const cuantasCaben = (largo: number, lado: number) =>
  Math.floor((largo + lado * HUECO + 0.01) / (lado * (1 + HUECO)));

/** El lado más grande con el que todos caben en sus cajas, para que un cuadro mida lo mismo en toda la página. */
export function lado(cajas: Caja[], tope: number) {
  for (let s = tope; s > 2; s -= 0.5) {
    if (cajas.every((c) => cuantasCaben(c.ancho, s) * cuantasCaben(c.alto, s) >= c.n)) return s;
  }
  return 2;
}

/** De izquierda a derecha y de arriba abajo. Con `sube`, se apilan desde el piso. */
export function acomoda(c: Caja, s: number, sube = false): Punto[] {
  const paso = s * (1 + HUECO);
  const columnas = Math.max(1, cuantasCaben(c.ancho, s));
  const margen = sube ? (c.ancho - (columnas * paso - s * HUECO)) / 2 : 0;
  return Array.from({ length: c.n }, (_, i) => {
    const y = Math.floor(i / columnas) * paso;
    return { x: margen + (i % columnas) * paso, y: sube ? c.alto - s - y : y };
  });
}

/** Un número fijo entre 0 y 1 para cada cuadro: parece azar, pero sale igual siempre. */
export const suerte = (i: number) => {
  const x = Math.sin((i + 1) * 127.1) * 43758.5453;
  return x - Math.floor(x);
};

/** Los que salen de la huella. Cerca de ella van juntos y se separan al alejarse.
    Todo va en las medidas de su dibujo, donde sus tres cuadros bajan en diagonal hacia la izquierda. */
export function suelta(n: number, ancho: number, alto: number, s = 11): Punto[] {
  const paso = s * 1.42;
  const libres: (Punto & { d: number })[] = [];
  for (let x = 0; x + s <= ancho; x += paso) {
    for (let y = 0; y + s <= alto; y += paso) {
      const d = (31 * x + 34 * y - 12800) / 46;
      if (d < 0) continue;
      const lejos = Math.hypot(x - 196, y - 178);
      libres.push({ x, y, d: lejos + suerte(libres.length) * 120 });
    }
  }
  return libres
    .sort((a, b) => a.d - b.d)
    .slice(0, n)
    .map(({ x, y }) => ({ x, y }));
}
