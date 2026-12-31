// La imagen que sale al compartir un enlace en X, WhatsApp o Facebook. Se dibuja al armar la web, una por caso y por institución.
// Las letras se convierten en trazos, así sale igual en cualquier computadora aunque no tenga la fuente instalada.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as fontkit from 'fontkit';
import sharp from 'sharp';
import { SITIO } from '../config';
import type { Estado } from './esquema';
import { SELLO, TRAZOS_SELLO, type Parte } from './piezas';
import { cuantosEn } from './vistas';

export const ANCHO = 1200;
export const ALTO = 630;
const MARGEN = 80;
const TINTA = '#111';
const SUAVE = '#5b5b5b';

/** Los mismos colores que los sellos de la web en modo claro. */
const COLOR: Record<Estado, string> = {
  confirmada: '#0a9a58',
  documentada: '#8fe5b0',
  presunta: '#ffe08f',
  disputada: '#b4b4b4',
  desmentida: '#f3f3f3',
};

const archivo = join(
  process.cwd(),
  'node_modules/@fontsource-variable/instrument-sans/files/instrument-sans-latin-wght-normal.woff2',
);

const letra = fontkit.create(readFileSync(archivo)) as fontkit.Font;
const PESOS = { 400: letra.getVariation({ wght: 400 }), 600: letra.getVariation({ wght: 600 }) };
type Peso = keyof typeof PESOS;

const forma = (t: string, peso: Peso) => PESOS[peso].layout(t);
const junta = (px: number) => (px > 40 ? -0.022 : -0.005) * px;

const mide = (t: string, px: number, peso: Peso) =>
  (forma(t, peso).advanceWidth * px) / letra.unitsPerEm + junta(px) * t.length;

function texto(t: string, x: number, y: number, px: number, { peso = 600 as Peso, color = TINTA } = {}) {
  const { glyphs, positions } = forma(t, peso);
  const k = px / letra.unitsPerEm;
  let en = 0;
  const trazos = glyphs.map((g, i) => {
    const d = g.path.toSVG();
    const s = d && `<path d="${d}" transform="translate(${en.toFixed(1)} 0)"/>`;
    en += positions[i]!.xAdvance + junta(px) / k;
    return s;
  });
  return `<g fill="${color}" transform="translate(${x} ${y}) scale(${k} ${-k})">${trazos.join('')}</g>`;
}

function renglones(t: string, px: number, ancho: number, peso: Peso) {
  const r: string[] = [];
  for (const p of t.split(' ')) {
    const con = r.length ? `${r.at(-1)} ${p}` : p;
    if (r.length && mide(con, px, peso) <= ancho) r[r.length - 1] = con;
    else r.push(p);
  }
  return r;
}

/** El tamaño más grande en el que cabe sin pasarse de renglones. */
function acomoda(t: string, tamanos: number[], maximo: number, peso: Peso, ancho = ANCHO - MARGEN * 2) {
  for (const px of tamanos) {
    const r = renglones(t, px, ancho, peso);
    if (r.length <= maximo && r.every((x) => mide(x, px, peso) <= ancho)) return { px, r };
  }
  const px = tamanos.at(-1)!;
  const r = renglones(t, px, ancho, peso);
  const corta = r.slice(0, maximo);
  if (r.length > maximo) corta[maximo - 1] = `${corta[maximo - 1]!.replace(/ \S+$/, '')}…`;
  return { px, r: corta };
}

const HUELLA =
  'M125.05 18.46C184.95 18.46 233.57 66.75 234.1 126.53H234.11V127.51H200.7C200.7 85.73 166.83 51.86 125.05 51.86C83.27 51.86 49.4 85.73 49.4 127.51V194.32H16V126.53H16C16.53 66.75 65.15 18.46 125.05 18.46ZM125.05 77.4C152.4 77.4 174.63 99.31 175.15 126.53H175.16V166.81H141.75V127.51C141.75 118.28 134.28 110.81 125.05 110.81C115.83 110.81 108.35 118.28 108.35 127.51V237.54H74.95V126.53H74.96C75.48 99.31 97.71 77.4 125.05 77.4Z';

const huella = (x: number, y: number, lado: number) =>
  `<g transform="translate(${x} ${y}) scale(${lado / 256})"><path fill="${TINTA}" d="${HUELLA}"/><path fill="#0a9a58" d="M206.6 149.12H240V182.53H206.6ZM147.65 188.42H181.05V221.82H147.65Z"/></g>`;

const marca = huella(MARGEN - 4, 52, 62) + texto(SITIO.nombre, MARGEN + 70, 95, 34);

function pastilla(estado: Estado, t: string, x: number, y: number) {
  const ancho = 24 + 30 + 12 + mide(t, 28, 600) + 28;
  const color = estado === 'confirmada' ? '#fff' : TINTA;
  return {
    ancho,
    svg: `<rect x="${x}" y="${y}" width="${ancho}" height="60" rx="30" fill="${COLOR[estado]}"/><path transform="translate(${x + 24} ${y + 15}) scale(1.25)" d="${TRAZOS_SELLO[SELLO[estado]!]}" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>${texto(t, x + 66, y + 40, 28, { color })}`,
  };
}

const lienzo = (dentro: string) =>
  sharp(
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${ANCHO}" height="${ALTO}"><rect width="100%" height="100%" fill="#fff"/>${dentro}</svg>`,
    ),
  )
    .png({ palette: true, effort: 1 })
    .toBuffer();

export function portada() {
  const px = 96;
  const [a, b, c] = ['Tus datos son tuyos.', 'Hasta que se', 'les filtran.'] as const;
  const marcado = (t: string, y: number) =>
    `<rect x="${MARGEN - 14}" y="${y - 88}" width="${mide(t, px, 600) + 28}" height="114" fill="#8fe5b0"/>`;
  return lienzo(
    `${marca}${marcado(b, 338)}${marcado(c, 452)}${texto(a, MARGEN, 224, px)}${texto(b, MARGEN, 338, px)}${texto(c, MARGEN, 452, px)}${texto('Quién perdió datos personales en México, caso por caso', MARGEN, 556, 32, { peso: 400, color: SUAVE })}${huella(850, 224, 270)}`,
  );
}

/** La del informe del año. También es la imagen que se descarga. */
export function tarjetaInforme(anio: string, total: number, cifras: [number, string][]) {
  const [a, b] = ['Las filtraciones', `de ${anio}`] as const;
  const grande = 92;
  let s = `${marca}<rect x="${MARGEN - 14}" y="${330 - 84}" width="${mide(b, grande, 600) + 28}" height="110" fill="#8fe5b0"/>`;
  s += texto(a, MARGEN, 224, grande) + texto(b, MARGEN, 330, grande);
  s += texto(`${total} casos con datos personales en México`, MARGEN, 408, 34, { peso: 400, color: SUAVE });
  cifras.forEach(([n, que], i) => {
    const x = MARGEN + i * 262;
    s += texto(String(n), x, 512, 72);
    renglones(que, 24, 236, 400).forEach((r, j) => {
      s += texto(r, x, 548 + j * 30, 24, { peso: 400, color: SUAVE });
    });
  });
  return lienzo(s + huella(880, 130, 240));
}

export interface TarjetaCaso {
  entidad: string;
  titulo: string;
  estado: Estado;
  sello: string;
  fecha: string;
  nota?: string;
}

export function tarjetaCaso(c: TarjetaCaso) {
  const t = acomoda(c.titulo, [40, 36, 33], 3, 400);
  // Si el título ocupa varios renglones, el nombre se achica para que no choque con el sello.
  const n =
    [
      [92, 78, 66, 56],
      [78, 66, 56],
      [66, 56],
    ]
      .map((px) => acomoda(c.entidad, px, 2, 600))
      .find((x) => 172 + x.r.length * x.px * 1.06 + t.r.length * t.px * 1.3 < 470) ??
    acomoda(c.entidad, [56], 2, 600);
  let y = 172 + n.px * 0.8;
  let s = marca;
  for (const r of n.r) {
    s += texto(r, MARGEN, y, n.px);
    y += n.px * 1.06;
  }
  y += t.px * 0.5 - n.px * 0.2;
  for (const r of t.r) {
    s += texto(r, MARGEN, y, t.px, { peso: 400, color: SUAVE });
    y += t.px * 1.3;
  }
  const p = pastilla(c.estado, c.sello, MARGEN, 506);
  s += p.svg + texto(c.fecha, MARGEN + p.ancho + 26, c.nota ? 531 : 546, 28);
  if (c.nota) s += texto(c.nota, MARGEN + p.ancho + 26, 565, 24, { peso: 400, color: SUAVE });
  return lienzo(s);
}

export interface TarjetaInstitucion {
  nombre: string;
  n: number;
  partes: Parte[];
  nota?: string;
}

export function tarjetaInstitucion(i: TarjetaInstitucion) {
  const t = acomoda(i.nombre, [92, 78, 66, 56], 2, 600);
  let y = 172 + t.px * 0.8;
  let s = marca;
  for (const r of t.r) {
    s += texto(r, MARGEN, y, t.px);
    y += t.px * 1.06;
  }
  y += 40;
  const cuantos = String(i.n);
  s +=
    texto(cuantos, MARGEN, y + 30, 84) +
    texto(
      i.n === 1 ? 'caso en el registro' : 'casos en el registro',
      MARGEN + mide(cuantos, 84, 600) + 18,
      y + 30,
      38,
      { peso: 400, color: SUAVE },
    );
  if (i.nota) s += texto(i.nota, MARGEN, y + 78, 26, { peso: 400, color: SUAVE });
  let x = 0;
  const sellos = i.partes.map((parte) => {
    const p = pastilla(parte.estado as Estado, cuantosEn(parte), x, 0);
    x += p.ancho + 12;
    return p.svg;
  });
  // Tienen que verse todos, así que si no caben se achican juntos.
  const k = Math.min(1, (ANCHO - MARGEN * 2) / (x - 12));
  return lienzo(`${s}<g transform="translate(${MARGEN} ${580 - 60 * k}) scale(${k})">${sellos.join('')}</g>`);
}

export const png = (b: Buffer) =>
  new Response(new Uint8Array(b), { headers: { 'Content-Type': 'image/png' } });
