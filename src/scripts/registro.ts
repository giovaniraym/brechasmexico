// Buscar, filtrar y ordenar cualquiera de las cuatro listas del registro. Las filas ya vienen en la página.
import { ruta } from '../lib/ruta';
import { esc, llano } from '../lib/vistas';

const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s);
const lista = $('#lista')!;
const filas = [...lista.children] as HTMLElement[];
const q = $<HTMLInputElement>('#q')!;
const filtrar = $('#filtrar')!;
const panel = $('#filtros')!;
const campos = [...panel.querySelectorAll('select')];
const mas = $('#mas')!;
const { uno, varios } = lista.dataset as { uno: string; varios: string };
/** Las otras dos juntan los casos por empresa o por institución. */
const porCasos = uno === 'caso';
const los = porCasos || uno === 'supuesto' ? 'los' : 'las';
const TOPE = 40;
let todas = false;
let orden = '';
let alReves = false;

/** Los casos sin institución, en su propia lista. */
const aparte = [...document.querySelectorAll<HTMLElement>('#aparte [data-t]')];
// Los supuestos están en otra página, fuera de los buscadores. Aquí solo se cuenta cuántos coinciden.
const otros = porCasos ? $<HTMLAnchorElement>('.vistas a[href$="/supuestos/"]') : null;
let supuestos: string[] = [];
let trae: Promise<void> | undefined;

const traeSupuestos = () =>
  (trae ??= (async () => {
    const r = await fetch(otros!.href);
    if (!r.ok) throw new Error(String(r.status));
    const d = new DOMParser().parseFromString(await r.text(), 'text/html');
    supuestos = [...d.querySelectorAll<HTMLElement>('#lista [data-t]')].map((f) => f.dataset.t!);
  })().catch(() => {
    trae = undefined;
  }));

const compara = (a: HTMLElement, b: HTMLElement) => {
  const [x, y] = [a.dataset[orden]!, b.dataset[orden]!];
  // Los que no tienen datos personales van al final, sin importar el orden elegido.
  return (
    +b.dataset.d! - +a.dataset.d! ||
    (orden === 'a' ? x.localeCompare(y) : orden === 'f' ? y.localeCompare(x) : +y - +x) *
      (alReves ? -1 : 1) ||
    filas.indexOf(a) - filas.indexOf(b)
  );
};

function dibuja() {
  const p = llano(q.value).split(/\s+/).filter(Boolean);
  const activos = campos.filter((c) => c.value);
  const dice = (t: string) => p.every((x) => t.includes(x));
  const va = (f: HTMLElement) => dice(f.dataset.t!);
  const muestra = (l: HTMLElement[], si: (f: HTMLElement) => boolean) =>
    l.filter((f) => !(f.hidden = !si(f))).length;
  const hay = filas.filter(
    (f) => va(f) && activos.every((c) => f.dataset[c.dataset.d!]!.split(' ').includes(c.value)),
  );
  const visibles = new Set((orden ? [...hay].sort(compara) : hay).slice(0, todas ? undefined : TOPE));
  for (const f of filas) f.hidden = !visibles.has(f);
  lista.append(...(orden ? [...filas].sort(compara) : filas));
  mas.hidden = todas || hay.length <= TOPE;
  mas.firstChild!.textContent = `Ver ${los} ${hay.length}`;
  $('.titulos-reg')!.hidden = !hay.length;
  // Si buscan una institución con varios casos, su página los tiene juntos.
  let i = 0;
  const suyas = $('#suyas');
  if (suyas) {
    muestra([...suyas.children] as HTMLElement[], (f) => q.value.trim().length > 1 && va(f) && i++ < 4);
    suyas.hidden = !i;
  }
  if (aparte.length) $('#aparte')!.hidden = !muestra(aparte, (f) => va(f) && !activos.length);
  const s = supuestos.filter(dice).length;
  const busqueda = encodeURIComponent(q.value.trim());
  const bajo =
    p.length && s
      ? ` <a href="${ruta('/supuestos/')}?q=${busqueda}">Ver ${s === 1 ? 'un anuncio' : `${s} anuncios`} sin confirmar</a>.`
      : '';
  const enCasos =
    !porCasos && p.length
      ? ` <a href="${ruta('/casos/')}?q=${busqueda}">Buscar “${esc(q.value.trim())}” en los casos</a>`
      : '';
  $('#cuantos')!.innerHTML =
    !p.length && !activos.length
      ? ''
      : hay.length
        ? `${hay.length} ${hay.length === 1 ? uno : varios}.${bajo}${enCasos}`
        : `No localizamos ${varios} con esa búsqueda.${bajo} No quiere decir que no haya pasado.${enCasos || ` <a href="${ruta('/reportar/')}">Reportar un caso</a>`}`;
}

const busca = () => {
  todas = false;
  dibuja();
  if (otros && q.value.trim().length > 1) traeSupuestos().then(dibuja);
};

q.addEventListener('input', busca);
for (const c of campos) c.addEventListener('input', busca);

$('#buscador')!.addEventListener('submit', (e) => {
  e.preventDefault();
  q.blur();
});

const abrePanel = (si: boolean) => {
  panel.hidden = !si;
  filtrar.setAttribute('aria-expanded', String(si));
};

filtrar.addEventListener('click', () => abrePanel(!!panel.hidden));

$('#limpiar')!.addEventListener('click', () => {
  for (const c of campos) c.value = '';
  q.value = '';
  busca();
});

mas.addEventListener('click', () => {
  todas = true;
  dibuja();
});

for (const b of document.querySelectorAll<HTMLElement>('.titulos-reg [data-o]')) {
  b.addEventListener('click', () => {
    alReves = b.getAttribute('aria-pressed') === 'true' && !alReves;
    orden = b.dataset.o!;
    for (const x of document.querySelectorAll('.titulos-reg [data-o]')) {
      x.setAttribute('aria-pressed', String(x === b));
    }
    b.querySelector('.ic')!.classList.toggle('up', alReves);
    b.querySelector('.ic')!.classList.toggle('down', !alReves);
    dibuja();
  });
}

// Lo que alguien pidió desde otra página.
const pedido = new URLSearchParams(location.search);
q.value = pedido.get('q') ?? q.value;
for (const c of campos) c.value = pedido.get(c.name) ?? c.value;
if (pedido.has('filtros') || campos.some((c) => c.value)) abrePanel(true);
if (q.value || campos.some((c) => c.value)) busca();
