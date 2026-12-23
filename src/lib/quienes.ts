// “¿Quién tiene tus datos?”: los nombres para marcar y lo que sale al marcarlos. Se dibuja igual al compilar y en el navegador.
import { masRepetidos, SELLO, sello, sellos } from './piezas';
import { ruta } from './ruta';
import {
  casosN,
  cuentan,
  esc,
  fechaCorta,
  NOMBRE_ESTADO,
  queSalio,
  resumen,
  riesgo,
  une,
  vago,
  type Breve,
} from './vistas';

/** Nombres de uso diario, por tipo. Cada uno junta los casos donde aparece. */
export const GRUPOS_DE_MARCAS: [string, [string, RegExp][]][] = [
  [
    'Gobierno',
    [
      ['SAT', /\bSAT\b/],
      ['IMSS', /\bIMSS\b/],
      ['INE', /\bINE\b/],
      ['ISSSTE', /ISSSTE/],
      ['Infonavit', /Infonavit/],
      ['SEP', /\bSEP\b/],
      ['CURP (RENAPO)', /RENAPO|^IMSS y otras/],
      ['CFE', /^CFE/],
      ['Pemex', /Pemex/],
      ['Llave CDMX', /Llave CDMX/],
    ],
  ],
  [
    'Bancos y seguros',
    [
      ['BBVA', /BBVA/],
      ['Banorte', /Banorte/],
      ['Santander', /Santander/],
      ['Banco Azteca', /Banco Azteca/],
      ['American Express', /American Express/],
      ['Buró de Crédito', /^Buró de Crédito/],
      ['Quálitas', /Quálitas/],
      ['Clip', /^Clip$/],
      ['Bitso', /Bitso/],
    ],
  ],
  [
    'Teléfono e internet',
    [
      ['Telcel', /Telcel/],
      ['Telmex', /Telmex/],
      ['Izzi', /Izzi/],
      ['Virgin Mobile', /Virgin/],
      ['Facebook', /Facebook/],
    ],
  ],
  [
    'Compras y viajes',
    [
      ['Mercado Libre', /Mercado Libre/],
      ['Coppel', /Coppel/],
      ['Ticketmaster', /Ticketmaster/],
      ['Volaris', /Volaris/],
      ['Aeroméxico', /Aeroméxico/],
    ],
  ],
  [
    'Escuela y salud',
    [
      ['UNAM', /UNAM/],
      ['Tec de Monterrey', /^Tecnológico de Monterrey/],
      ['Hospital Español', /Hospital Español/],
    ],
  ],
];

export const MARCAS = GRUPOS_DE_MARCAS.flatMap(([, l]) => l);
export const MARCADOS = ['SAT', 'IMSS', 'INE'];

export const boton = (k: string, si: boolean) =>
  `<button class="ficha-quien" type="button" data-k="${esc(k)}" aria-pressed="${si}"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>${esc(k)}</button>`;

/** Los nombres por tipo. Los que alguien encontró con el buscador van en su propio grupo. */
export function muro(marcados: string[]) {
  const otros = marcados.filter((k) => !MARCAS.some(([m]) => m === k));
  const grupos: [string, string[]][] = [
    ...(otros.length ? [['Los que agregaste', otros] as [string, string[]]] : []),
    ...GRUPOS_DE_MARCAS.map(([t, l]) => [t, l.map(([k]) => k)] as [string, string[]]),
  ];
  return grupos
    .map(
      ([t, l]) =>
        `<div role="group" aria-label="${t}"><h2>${t}</h2><div>${l.map((k) => boton(k, marcados.includes(k))).join('')}</div></div>`,
    )
    .join('');
}

const casosDe = <T extends Breve>(k: string, casos: T[]) => {
  const m = MARCAS.find((x) => x[0] === k);
  return casos.filter((c) => (m ? m[1].test(c.entidad) : c.entidad === k));
};

/** Los casos de todos los marcados. El que toca a varios sale una sola vez. */
export function suyos<T extends Breve>(marcados: string[], casos: T[]) {
  const ids = new Set(marcados.flatMap((k) => casosDe(k, casos)));
  return casos.filter((c) => ids.has(c));
}

/** Las guías que más sirven para esos casos, de la más a la menos repetida. */
export function guiasPara(l: Breve[]) {
  const m = new Map<string, number>();
  for (const g of cuentan(l).flatMap((c) => c.guias)) m.set(g, (m.get(g) ?? 0) + 1);
  return [...m]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([k]) => k);
}

export const enCorto = (marcados: string[], casos: Breve[]) => {
  const l = suyos(marcados, casos);
  const n = cuentan(l).length;
  return n || !l.length ? casosN(n) : `${l.length} ${l.length === 1 ? 'ataque' : 'ataques'}`;
};

const NIVEL = ['muy-alto', 'alto', 'medio', 'bajo', 'sin-evaluar'];

const relevancia = (a: Breve, b: Breve) =>
  +!!a.fuera - +!!b.fuera ||
  +vago(a) - +vago(b) ||
  NIVEL.indexOf(a.riesgo) - NIVEL.indexOf(b.riesgo) ||
  b.fecha.localeCompare(a.fecha);

function linea(c: Breve, tambien: string[]) {
  const nivel =
    c.riesgo === 'sin-evaluar'
      ? ''
      : riesgo(c.riesgo).replace(/>([^<]+)</, (_, t: string) => `>Riesgo ${t.toLowerCase()}<`);
  return `<li class="${SELLO[c.estado]}"><span class="pal" aria-hidden="true">${sello(c.estado)}</span><a href="${ruta(`/caso/${c.id}/`)}">
<p class="cuando"><time datetime="${c.fecha}">${fechaCorta(c)}</time><span>${NOMBRE_ESTADO[c.estado]}</span></p><h4>${esc(c.titulo)}</h4>
<p class="que">${c.fuera ?? esc(c.datos.length ? queSalio(c.datos) : 'No se sabe qué datos')}${nivel}</p>${tambien.length ? `<p class="nota-caso">También toca a ${esc(une(tambien))}</p>` : ''}</a></li>`;
}

const lineas = (l: Breve[], k: string, marcados: string[]) =>
  `<ul class="sus-casos sueltos">${l
    .map((c) =>
      linea(
        c,
        marcados.filter((x) => x !== k && casosDe(x, [c]).length),
      ),
    )
    .join('')}</ul>`;

const PRIMEROS = 3;
/** Con más de estos, cada institución va cerrada para que la página no se alargue. */
const ABIERTAS = 4;

export function saldo(marcados: string[], casos: Breve[]) {
  if (!marcados.length) {
    return '<div class="foco"><div><p class="sin-cifra">Marca al menos un nombre y aquí verás qué salió.</p></div></div>';
  }
  const todos = suyos(marcados, casos);
  const l = cuentan(todos);
  const x = todos.length - l.length;
  const quienes = marcados.length < 5 ? esc(une(marcados)) : `alguno de los ${marcados.length} que marcaste`;
  const n = l.length || x;
  const que = l.length ? (n === 1 ? 'caso' : 'casos') : n === 1 ? 'ataque' : 'ataques';
  const porQuien = marcados
    .map((k) => [k, casosDe(k, todos).sort(relevancia)] as const)
    .filter(([, s]) => s.length);
  const suma = porQuien.reduce((s, [, y]) => s + cuentan(y).length, 0);
  const cerradas = porQuien.length > ABIERTAS;
  const aparte = !l.length
    ? 'No consta que salieran datos personales.'
    : x
      ? `Aparte hay ${x === 1 ? 'un ataque' : `${x} ataques`} en ${x === 1 ? 'el' : 'los'} que no consta que salieran datos personales.`
      : '';
  return `<div class="foco"><div><p class="cifra"><strong>${n}</strong><span>${que} donde ${marcados.length > 1 && marcados.length < 5 ? 'salen' : 'sale'} ${quienes}</span></p>
${sellos(l.length ? l : todos)}${aparte ? `<p class="ojo">${aparte}</p>` : ''}</div>${masRepetidos(l.map((c) => c.datos))}</div>
<p class="no-seguro"><b>No quiere decir que tus datos estén ahí.</b> Quiere decir que vale la pena preguntar y cuidarte.</p>
<h2>${porQuien.length === 1 ? 'Sus casos' : 'Caso por caso'}</h2>${suma > l.length ? '<p class="ojo">Un caso que toca a varios sale con cada uno, pero en el total cuenta una vez.</p>' : ''}
${porQuien
  .map(([k, s]) => {
    const nombre = `${esc(k)} <small>${resumen(s)}</small>`;
    const resto = s.slice(PRIMEROS);
    const dentro = `${lineas(s.slice(0, PRIMEROS), k, marcados)}${resto.length ? `<details><summary>Ver ${resto.length === 1 ? 'el otro' : `los otros ${resto.length}`}</summary>${lineas(resto, k, marcados)}</details>` : ''}`;
    return cerradas
      ? `<details class="de-quien"><summary>${nombre}</summary>${dentro}</details>`
      : `<div class="de-quien"><h3>${nombre}</h3>${dentro}</div>`;
  })
  .join('')}`;
}
