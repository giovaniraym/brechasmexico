// Lo que se dibuja igual al compilar y en el navegador. No importa el registro completo.
import { ruta } from './ruta.ts';

/** Lo mínimo de cada caso para buscar, contar y dibujar la portada. */
export interface Breve {
  id: string;
  fecha: string;
  prec: 'dia' | 'mes' | 'anio';
  entidad: string;
  titulo: string;
  sector: string;
  tipo: 'empresa' | 'organismo' | 'partido';
  estado: string;
  estados: string[];
  datos: string[];
  /** Las guías que le sirven a quien salga aquí. */
  guias: string[];
  riesgo: string;
  /** Su etiqueta, si se cuenta aparte. En la portada solo la llevan los ataques en los que no consta que salieran datos. */
  fuera?: string;
}

export const MES =
  'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(' ');

export const NOMBRE_ESTADO: Record<string, string> = {
  confirmada: 'Confirmado',
  documentada: 'Con pruebas revisadas',
  presunta: 'Reportado',
  disputada: 'En disputa',
  desmentida: 'Desmentido con pruebas',
};

/** Para ordenar por prueba: arriba lo más comprobado. */
export const NIVEL_PRUEBA = ['desmentida', 'disputada', 'presunta', 'documentada', 'confirmada'];

export const GRUPOS: Record<string, string> = {
  gob: 'Gobierno',
  emp: 'Empresas',
  esc: 'Escuelas',
  sal: 'Salud',
};

export const grupoDe = (c: Breve) =>
  c.sector === 'Educación' ? 'esc' : c.sector === 'Salud' ? 'sal' : c.tipo === 'empresa' ? 'emp' : 'gob';

export const ANIOS = ['2020', '2021', '2022', '2023', '2024', '2025', '2026'];

export const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export const llano = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

export const slug = (s: string) =>
  llano(s)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

export const pal = (t: string, id: string) => `<a class="pal" href="${ruta(`/palabras/#${id}`)}">${t}</a>`;
export const casosN = (n: number) => `${n} ${n === 1 ? 'caso' : 'casos'}`;
/** Los que entran en las gráficas y los totales. */
export const cuentan = <T extends Breve>(l: T[]) => l.filter((c) => !c.fuera);

/** "67 casos y 6 ataques aparte": en esos no consta que salieran datos, y no se suman. */
export function resumen(l: Breve[]) {
  const n = cuentan(l).length;
  const x = l.length - n;
  return [(n || !x) && casosN(n), x && `${x} ${x === 1 ? 'ataque' : 'ataques'}${n ? ' aparte' : ''}`]
    .filter(Boolean)
    .join(' y ');
}

/** Reportado o en disputa. */
export const vago = (c: { estado: string }) => c.estado === 'presunta' || c.estado === 'disputada';

export function fechaLarga(c: Pick<Breve, 'fecha' | 'prec'>) {
  const [a, m, d] = c.fecha.split('-').map(Number) as [number, number, number];
  return c.prec === 'anio'
    ? `${a}`
    : c.prec === 'mes'
      ? `${MES[m - 1]} de ${a}`
      : `${d} de ${MES[m - 1]} de ${a}`;
}

/** "3 dic 2026" */
export function fechaCorta(c: Pick<Breve, 'fecha' | 'prec'>) {
  const [a, m, d] = c.fecha.split('-').map(Number) as [number, number, number];
  return [c.prec === 'dia' && d, c.prec !== 'anio' && MES[m - 1]!.slice(0, 3), a].filter(Boolean).join(' ');
}

export function une(l: string[]) {
  const fin = l.at(-1) ?? '';
  return l.length > 1 ? l.slice(0, -1).join(', ') + (/^[iI][^aeo]/.test(fin) ? ' e ' : ' y ') + fin : fin;
}

/** "Salud, CURP, teléfono y más": lo más delicado va primero. */
const DELICADO =
  /Salud|sangre|menores|policías|víctimas|Biométricos|Tarjeta|Denuncias|Identificación|CURP|NSS|Contraseña/;

export function queSalio(datos: string[]) {
  const l = [...datos]
    .sort((a, b) => +DELICADO.test(b) - +DELICADO.test(a))
    .map((d, i) => (i && /^\p{Lu}\p{Ll}/u.test(d) ? d[0]!.toLowerCase() + d.slice(1) : d));
  return une(l.length > 4 ? [...l.slice(0, 3), 'más'] : l);
}

/** El dibujo que acompaña a cada nombre. No usamos logos ni escudos. */
export const ICONOS: Record<string, string> = {
  gob: 'M3.5 9.5 12 4l8.5 5.5ZM3.5 20h17M6 9.5V17m4-7.5V17m4-7.5V17m4-7.5V17',
  emp: 'M4 8h16v11H4ZM9 8V5h6v3M4 13h16',
  esc: 'M2.5 9 12 4.5 21.5 9 12 13.5ZM6.5 11v5c3 2.6 8 2.6 11 0v-5M21.5 9v6',
  sal: 'M9.5 4h5v5.5H20v5h-5.5V20h-5v-5.5H4v-5h5.5Z',
  ban: 'M3 6h18v12H3ZM3 10h18M7 14.5h4',
  par: 'M4 12h16v8H4ZM8 12V4h8v8M9.5 15.5h5',
  des: 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18ZM9.4 9.6a2.7 2.7 0 1 1 3.9 2.4c-.9.4-1.3 1-1.3 1.8M12 16.8h.01',
};

/** No se sabe de quién eran los datos, o son de muchas a la vez. */
export const SIN_DUENO =
  /sin identificar|origen desconocido|^(Al menos )?\d+ instituciones|^Clientes de|^Teléfonos de|^Compilación|^Bases? /;

export const clase = (c: Pick<Breve, 'entidad' | 'sector' | 'tipo'>) =>
  SIN_DUENO.test(c.entidad)
    ? 'des'
    : c.sector === 'Educación'
      ? 'esc'
      : c.sector === 'Salud'
        ? 'sal'
        : c.sector === 'Finanzas'
          ? 'ban'
          : c.tipo === 'partido'
            ? 'par'
            : c.tipo === 'empresa'
              ? 'emp'
              : 'gob';

export const icono = (k: string) =>
  `<span class="ficha-ic"><svg class="i" aria-hidden="true"><use href="#i-${k}"/></svg></span>`;

export const RIESGOS: Record<string, string> = {
  'muy-alto': 'Muy alto',
  alto: 'Alto',
  medio: 'Medio',
  bajo: 'Bajo',
  'sin-evaluar': 'Sin evaluar',
};

export const riesgo = (k: string) => `<span class="risk ${k}">${RIESGOS[k]}</span>`;

/** Una fila de cualquier lista: cuándo, quién, qué datos, qué tan probado está y qué tanto daño puede hacer. */
export const item = (c: Breve) =>
  `<a class="row rej" href="${ruta(`/caso/${c.id}/`)}"><time datetime="${c.fecha}">${fechaCorta(c)}</time><strong>${icono(clase(c))}<span>${esc(c.entidad)}</span></strong><span class="data${c.fuera ? ' sin-datos' : ''}">${c.fuera ?? esc(c.datos.length ? queSalio(c.datos) : 'No se sabe qué datos')}</span><span class="prueba">${NOMBRE_ESTADO[c.estado]}</span>${riesgo(c.riesgo)}</a>`;

/** Un anuncio sin confirmar. Lleva a donde se publicó, porque no tiene página propia. */
export const itemSupuesto = (s: {
  fecha: string;
  entidad: string;
  grupo: string | null;
  dice: string | null;
  fuente: string;
  medio: string;
}) =>
  `<a class="row rej sup" href="${esc(s.fuente)}"><time datetime="${s.fecha}">${fechaCorta({ fecha: s.fecha, prec: 'dia' })}</time><strong><span>${esc(s.entidad)}</span></strong><span class="data${s.dice ? '' : ' sin-datos'}">${s.dice ? `“${esc(s.dice)}”` : 'No dice qué datos'}</span><span class="prueba">${esc(s.grupo ?? 'Sin identificar')}</span><span class="origen">${esc(s.medio)}</span></a>`;

export interface FilaInstitucion {
  nombre: string;
  slug: string;
  clase: string;
  n: number;
  estados: { estado: string; n: number }[];
  ultimo: Pick<Breve, 'fecha' | 'prec'>;
  /** En ninguno de sus casos consta que salieran datos personales. */
  sinDatos: boolean;
}

/** Un cuadro por caso, del color de su sello. Lo que dicen va siempre escrito al lado. */
export const cuadros = (l: FilaInstitucion['estados']) =>
  `<span class="cuadros" aria-hidden="true">${l.map((x) => `<i class="${x.estado}"></i>`.repeat(x.n)).join('')}</span>`;

const CUANTOS: Record<string, [string, string]> = {
  confirmada: ['confirmado', 'confirmados'],
  documentada: ['con pruebas revisadas', 'con pruebas revisadas'],
  presunta: ['reportado', 'reportados'],
  disputada: ['en disputa', 'en disputa'],
  desmentida: ['desmentido', 'desmentidos'],
};

export const cuantosEn = (x: { estado: string; n: number }) => `${x.n} ${CUANTOS[x.estado]![+(x.n > 1)]}`;

/** "4 comprobados, 3 reportados, 2 en disputa". Comprobado: confirmado o con pruebas revisadas. */
function enCorto(l: FilaInstitucion['estados']) {
  const n = (...e: string[]) => l.filter((x) => e.includes(x.estado)).reduce((s, x) => s + x.n, 0);
  const si = n('confirmada', 'documentada'),
    dicho = n('presunta'),
    no = n('disputada'),
    mal = n('desmentida');
  return [
    si && `${si} ${si === 1 ? 'comprobado' : 'comprobados'}`,
    dicho && `${dicho} ${dicho === 1 ? 'reportado' : 'reportados'}`,
    no && `${no} en disputa`,
    mal && `${mal} ${mal === 1 ? 'desmentido' : 'desmentidos'}`,
  ]
    .filter(Boolean)
    .join(', ');
}

/** Una institución en la lista: quién, cuántos casos y cuándo fue el último. */
export const itemInstitucion = (i: FilaInstitucion) =>
  `<a class="row rej inst" href="${ruta(`/institucion/${i.slug}/`)}"><strong>${icono(i.clase)}<span>${esc(i.nombre)}</span></strong><span class="n"><b>${i.n}</b>${cuadros(i.estados)}<small>${i.n === 1 ? NOMBRE_ESTADO[i.estados[0]!.estado] : enCorto(i.estados)}${i.sinDatos ? '. No consta que salieran datos' : ''}</small></span><time datetime="${i.ultimo.fecha}">${fechaCorta(i.ultimo)}</time></a>`;

/** El corte de los datos: los días del último año se cuentan hasta aquí. */
export function titulo(anio: string, casos: Breve[], corte: string) {
  const n = cuentan(casos).filter((c) => c.fecha.startsWith(anio)).length;
  const fin = corte.startsWith(anio) ? corte : `${anio}-12-31`;
  const dias = (Date.parse(fin) - Date.parse(`${anio}-01-01`)) / 864e5 + 1;
  return `En ${anio} encontramos ${casosN(n)}, más o menos uno cada ${Math.round(dias / n)} días`;
}

export const anios = (y: string) =>
  ANIOS.map((a) => `<button type="button" data-y="${a}" aria-pressed="${a === y}">${a}</button>`).join('');

export const porMes = (l: Breve[]) => MES.map((_, i) => l.filter((c) => +c.fecha.slice(5, 7) === i + 1));

export function meses(l: Breve[], elegido: number | null) {
  const mes = porMes(cuentan(l));
  const mayor = Math.max(4, ...mes.map((k) => k.length));
  const alto = (n: number) => (n / mayor) * 190;
  return mes
    .map((k, i) => {
      const d = k.filter((c) => c.estado === 'disputada').length;
      const s = k.filter((c) => c.estado === 'presunta').length;
      return `<button type="button" data-m="${i}" ${k.length ? '' : 'disabled'} aria-pressed="${elegido === i}" class="${elegido !== null && elegido !== i ? 'otro-mes' : ''}" aria-label="${MES[i]}: ${casosN(k.length)}"><b>${k.length || ''}</b><span><i class="di" style="height:${alto(d)}px"></i><i class="me" style="height:${alto(s)}px"></i><i class="ll" style="height:${alto(k.length - s - d)}px"></i></span>${MES[i]!.slice(0, 3)}</button>`;
    })
    .join('');
}
