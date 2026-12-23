// La página ya viene dibujada. Esto solo la mueve cuando alguien busca o elige.
import { anios, grupoDe, item, llano, MES, meses, porMes, resumen, titulo } from '../lib/vistas';
import { $, conCasos, type Buscable } from './casos';

const q = $<HTMLInputElement>('q');
const edo = $<HTMLSelectElement>('edo');
const quien = $<HTMLSelectElement>('quien');
const corte = $('casos').dataset.corte!;
let anio = document.querySelector<HTMLElement>('#anios [aria-pressed=true]')!.dataset.y!;
let mes: number | null = null;
let ver = 5;

function filtra(casos: Buscable[]) {
  const palabras = llano(q.value).split(/\s+/).filter(Boolean);
  return casos.filter(
    (c) =>
      (!edo.value || c.estados.includes(edo.value)) &&
      (!quien.value || grupoDe(c) === quien.value) &&
      palabras.every((p) => c.texto.includes(p)),
  );
}

const pinta = () =>
  conCasos((casos) => {
    const l = filtra(casos);
    const delAnio = l.filter((c) => c.fecha.startsWith(anio));
    const v = mes === null ? delAnio : porMes(delAnio)[mes]!;
    $('tit').textContent = titulo(anio, casos, corte);
    $('anios').innerHTML = anios(anio);
    $('meses').innerHTML = meses(delAnio, mes);
    $('cuantos').textContent = l.length
      ? `${resumen(v)} en ${mes === null ? '' : `${MES[mes]} de `}${anio}.${(q.value || edo.value || quien.value) && l.length > v.length ? ` En total, ${resumen(l)} desde 2020.` : ''}`
      : 'No localizamos casos con esa búsqueda. No quiere decir que no haya pasado.';
    $('lista').innerHTML = v.slice(0, ver).map(item).join('');
    $('mas').hidden = v.length <= ver;
  }, 'cuantos');

/** Al buscar, si el año elegido se queda vacío, salta al más reciente que sí tenga casos. */
const busca = () =>
  conCasos((casos) => {
    ver = 5;
    mes = null;
    const l = filtra(casos);
    if (l.length && !l.some((c) => c.fecha.startsWith(anio))) anio = l[0]!.fecha.slice(0, 4);
    pinta();
  }, 'cuantos');

const enfoca = (s: string) => document.querySelector<HTMLElement>(s)?.focus({ preventScroll: true });

q.addEventListener('input', busca);
edo.addEventListener('change', busca);
quien.addEventListener('change', busca);

$('mas').addEventListener('click', () => {
  ver += 15;
  pinta();
});

$('anios').addEventListener('click', async (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('[data-y]');
  if (!b) return;
  anio = b.dataset.y!;
  mes = null;
  ver = 5;
  await pinta();
  enfoca(`[data-y="${anio}"]`);
});

$('meses').addEventListener('click', async (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('[data-m]');
  if (!b) return;
  const m = Number(b.dataset.m);
  mes = mes === m ? null : m;
  ver = mes === null ? 5 : 20;
  await pinta();
  enfoca(`[data-m="${m}"]`);
});

const eligeEstado = (e: Event) => {
  const n = (e.target as Element).closest<SVGElement>('[data-e]')?.dataset.e;
  if (!n) return;
  edo.value = n;
  q.value = '';
  quien.value = '';
  busca();
  $('anios').scrollIntoView({ block: 'center' });
};

$('mapa').addEventListener('click', eligeEstado);

$('mapa').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    eligeEstado(e);
  }
});
