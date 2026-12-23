// Las piezas que repiten los casos, las instituciones y “¿Quién tiene tus datos?”. No importa el registro completo.
import { ruta } from './ruta';
import { cuantosEn, esc, NOMBRE_ESTADO, slug } from './vistas';

/** El trazo de cada icono. Sale una sola vez en la página, y solo los que use el caso. */
export const TRAZOS_DATO = {
  id: 'M3 5.5h18v13H3ZM8.5 9a1.8 1.8 0 1 1 0 3.6 1.8 1.8 0 0 1 0-3.6ZM5.8 15.8c.6-2 4.8-2 5.4 0M14.5 10h3.5M14.5 13.5h3.5',
  persona: 'M12 4.5a3.8 3.8 0 1 1 0 7.6 3.8 3.8 0 0 1 0-7.6ZM4.8 20c.6-6 13.8-6 14.4 0',
  telefono: 'M7.5 3h9v18h-9ZM11 17.8h2',
  correo: 'M3 5.5h18v13H3ZM3.5 6.5 12 13l8.5-6.5',
  lugar:
    'M12 21c-4-4.5-6.5-7.6-6.5-11a6.5 6.5 0 0 1 13 0c0 3.4-2.5 6.5-6.5 11ZM12 7.8a2.3 2.3 0 1 1 0 4.6 2.3 2.3 0 0 1 0-4.6Z',
  salud: 'M9.5 4h5v5.5H20v5h-5.5V20h-5v-5.5H4v-5h5.5Z',
  dinero: 'M3 6h18v12H3ZM3 10h18M7 14.5h4',
  clave: 'M6 11h12v9H6ZM8.5 11V8a3.5 3.5 0 0 1 7 0v3M12 14.5v2',
  trabajo: 'M4 8h16v11H4ZM9 8V5h6v3M4 13h16',
  escuela: 'M2.5 9 12 4.5 21.5 9 12 13.5ZM6.5 11v5c3 2.6 8 2.6 11 0v-5M21.5 9v6',
  justicia: 'M12 4v16M7.5 20h9M5 7h14M5 7l-2.5 6h5ZM19 7l-2.5 6h5Z',
  foto: 'M3.5 7.5h4L9 5h6l1.5 2.5h4v11h-17ZM12 9.8a3.2 3.2 0 1 1 0 6.4 3.2 3.2 0 0 1 0-6.4Z',
  papel: 'M6 3.5h9l3.5 3.5v13.5H6ZM9.5 10h5.5M9.5 13.5h5.5M9.5 17h3',
} as const;

type Icono = keyof typeof TRAZOS_DATO;

const ICONO: [Icono, RegExp][] = [
  ['id', /CURP|RFC|NSS|Identificación|Pasaporte|Visa|Licencia|Acta|Biométricos/],
  ['justicia', /judicial|penales|Denuncias|víctimas|policías|militares/i],
  ['salud', /Salud|sangre|médicos/],
  ['telefono', /Teléfono|Contacto|SIM/],
  ['correo', /Correo/],
  ['lugar', /Domicilio|Ubicación/],
  ['dinero', /bancaria|financieros|Salario|Saldo|atrimoni|Póliza|Facturas|Compras/],
  ['clave', /Contraseña|Claves|Usuario|IP|internet|redes/],
  ['trabajo', /laborales/],
  ['escuela', /académicos/],
  ['foto', /Fotografía|Video/],
  ['papel', /Documentos|Contratos|Código|Vehículo/],
];

export const iconoDato = (d: string): Icono => ICONO.find(([, r]) => r.test(d))?.[0] ?? 'persona';

/** Los que suben el riesgo a alto o muy alto, según /criterios/#riesgo. */
const DELICADO =
  /^(Salud|Biométricos|Tarjeta bancaria|Cuenta bancaria|CURP|NSS|Pasaporte|Visa|Contraseña|Claves de acceso|Salario|Saldo|Domicilio|Ubicación|Póliza|Tipo de sangre|Religión|Denuncias|Patrimonio|Declaración patrimonial|Antecedentes penales|Datos financieros)$|Identificación|Licencia|^Acta|víctimas|menores|policías|militares|judicial|sexual/;

export const delicado = (d: string) => DELICADO.test(d);

export const SELLO: Record<string, string> = {
  confirmada: 'si',
  documentada: 'pruebas',
  presunta: 'falta',
  disputada: 'disputa',
  desmentida: 'no',
};

export const TRAZOS_SELLO: Record<string, string> = {
  si: 'M5 12.5l4.5 4.5L19 7.5',
  pruebas: 'M10.5 4.5a6 6 0 1 1 0 12 6 6 0 0 1 0-12ZM15 15l5 5M8 10.6l2 2 3.4-3.8',
  falta: 'M4 5h16v11.5h-9L6.5 20.5v-4H4ZM8.5 10.8h7',
  disputa: 'M4 8.5h14M14.5 5l3.5 3.5L14.5 12M20 15.5H6M9.5 12 6 15.5 9.5 19',
  no: 'M6 6l12 12M18 6 6 18',
};

const svg = (d: string) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
export const sello = (estado: string) => svg(TRAZOS_SELLO[SELLO[estado]!]!);

export interface Parte {
  estado: string;
  n: number;
}

/** De más a menos probado. */
const ORDEN = ['confirmada', 'documentada', 'presunta', 'disputada', 'desmentida'];

export const reparto = (l: { estado: string }[]): Parte[] =>
  ORDEN.map((estado) => ({ estado, n: l.filter((c) => c.estado === estado).length })).filter((x) => x.n);

/** La barra y los sellos: qué tan probados están esos casos. */
export function sellos(l: { estado: string }[]) {
  const partes = reparto(l);
  const uno = l.length === 1;
  return `${uno ? '' : `<div class="reparto" aria-hidden="true">${partes.map((x) => `<i class="${x.estado}" style="flex:${x.n}"></i>`).join('')}</div>`}
<ul class="sellos">${partes.map((x) => `<li class="${SELLO[x.estado]}"><a class="pal" href="${ruta('/palabras/#confirmado')}">${sello(x.estado)}${uno ? NOMBRE_ESTADO[x.estado] : cuantosEn(x)}</a></li>`).join('')}</ul>`;
}

const A_LA_VISTA = 8;

/** Los datos con su icono, primero los que más se repiten. `l` trae los datos de cada caso. */
export function masRepetidos(l: string[][], resto = 'en sus casos') {
  const m = new Map<string, number>();
  for (const d of l.flat()) m.set(d, (m.get(d) ?? 0) + 1);
  const datos = [...m].sort(
    (a, b) => b[1] - a[1] || +delicado(b[0]) - +delicado(a[0]) || a[0].localeCompare(b[0], 'es'),
  );
  if (!datos.length) return '';
  const varios = l.length > 1;
  const vistos = datos.slice(0, A_LA_VISTA);
  const mas = datos.length - vistos.length;
  const nota = [
    vistos.some(([d]) => delicado(d)) && 'En rojo, lo que más daño puede hacer.',
    mas > 0 && `Hay ${mas} más ${resto}.`,
  ]
    .filter(Boolean)
    .join(' ');
  return `<div class="salio"><p class="rotulo"><b>${varios ? 'Los datos que más se repiten' : 'Datos que se mencionan'}</b>${varios ? '<span>En cuántos casos</span>' : ''}</p>
<ul>${vistos.map(([d, n]) => `<li><a${delicado(d) ? ' class="fuerte"' : ''} href="${ruta(`/dato/${slug(d)}/`)}">${svg(TRAZOS_DATO[iconoDato(d)])}${esc(d)}${varios ? `<b>${n}</b>` : ''}</a></li>`).join('')}</ul>${nota ? `<p class="clave-datos">${nota}</p>` : ''}</div>`;
}
