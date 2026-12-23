// “Mis empresas”. La lista se guarda en el navegador y no sale de ahí, salvo que alguien pida alertas.
import { cajaDePregunta } from '../lib/pregunta';
import { boton, casosDe, enCorto, guiasPara, MARCAS, muro, saldo, suyos } from '../lib/quienes';
import { llano, type Breve } from '../lib/vistas';
import { avisaDe } from './alertas';
import { $, conCasos } from './casos';

const mio = $<HTMLInputElement>('mio');
const GUARDADA = 'mis-empresas';
const marcados = new Set(lee());

function lee(): string[] {
  try {
    const l: unknown = JSON.parse(localStorage.getItem(GUARDADA) ?? '[]');
    return Array.isArray(l) ? l.filter((k): k is string => typeof k === 'string') : [];
  } catch {
    return [];
  }
}
function guarda() {
  try {
    if (marcados.size) localStorage.setItem(GUARDADA, JSON.stringify([...marcados]));
    else localStorage.removeItem(GUARDADA);
  } catch {
    /* Sin permiso para guardar, la lista dura lo que la página abierta. */
  }
}

/** Solo agrega y quita. Así no se pierde lo que alguien ya escribió en un correo. */
function dibujaCorreos(l: string[], casos: Breve[]) {
  const caja = $('correos');
  const ya = new Map([...caja.querySelectorAll<HTMLElement>('[data-p]')].map((d) => [d.dataset.p!, d]));
  for (const [k, d] of ya) if (!marcados.has(k)) d.remove();
  for (const k of l) {
    if (!ya.has(k)) caja.insertAdjacentHTML('beforeend', cajaDePregunta(k, casosDe(k, casos)));
  }
  $('preguntas').hidden = !caja.childElementCount;
}

const dibujaSaldo = () => {
  const l = [...marcados];
  avisaDe(l);
  conCasos((casos) => {
    $('saldo').innerHTML = saldo(l, casos);
    dibujaCorreos(l, casos);
    $('van').textContent = l.length
      ? `${l.length} ${l.length === 1 ? 'marcado' : 'marcados'}, ${enCorto(l, casos)}`
      : 'Ninguno marcado';
    $('quitar').hidden = !l.length;
    $('flota').hidden = !l.length;
    $('flota').firstElementChild!.textContent =
      `${l.length === 1 ? 'Sale' : 'Salen'} en ${enCorto(l, casos)}`;
    const guias = guiasPara(suyos(l, casos));
    $('que-hacer').hidden = !guias.length;
    for (const li of $('que-hacer').querySelectorAll<HTMLElement>('[data-g]')) {
      const i = guias.indexOf(li.dataset.g!);
      li.hidden = i < 0;
      li.style.order = String(i);
    }
  }, 'saldo');
};

const dibujaHallados = () =>
  conCasos((casos) => {
    const p = llano(mio.value).trim();
    const otros = [...new Set(casos.map((c) => c.entidad))].filter((e) => !MARCAS.some(([, r]) => r.test(e)));
    const l =
      p.length < 2
        ? []
        : [...MARCAS.map(([k]) => k), ...otros].filter((k) => llano(k).includes(p)).slice(0, 8);
    $('hallados').innerHTML =
      l.length || p.length < 2
        ? l.map((k) => boton(k, marcados.has(k))).join('')
        : 'Ninguna empresa o institución se llama así en los casos desde 2020. Prueba con “Buscar en todos”.';
  }, 'hallados');

/** Vuelve a dibujar los nombres y deja el foco donde estaba. */
function dibujaMuro(foco?: string) {
  $('muro').innerHTML = muro([...marcados]);
  if (foco) {
    $('muro')
      .querySelector<HTMLElement>(`[data-k="${CSS.escape(foco)}"]`)
      ?.focus();
  }
}

for (const id of ['muro', 'hallados']) {
  $(id).addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-k]');
    if (!b) return;
    const k = b.dataset.k!;
    const si = !marcados.has(k);
    if (si) marcados.add(k);
    else marcados.delete(k);
    guarda();
    if (id === 'hallados' || !MARCAS.some(([m]) => m === k)) dibujaMuro(id === 'muro' ? k : undefined);
    b.setAttribute('aria-pressed', String(si));
    if (id === 'muro') dibujaHallados();
    dibujaSaldo();
  });
}

mio.addEventListener('input', dibujaHallados);

$('quitar').addEventListener('click', () => {
  marcados.clear();
  guarda();
  dibujaMuro();
  dibujaHallados();
  dibujaSaldo();
  mio.focus({ preventScroll: true });
});

avisaDe([...marcados]);
if (marcados.size) {
  dibujaMuro();
  conCasos((casos) => {
    // Un nombre guardado que ya no está en el registro se quita.
    const hay = new Set([...MARCAS.map(([k]) => k), ...casos.map((c) => c.entidad)]);
    const sobran = [...marcados].filter((k) => !hay.has(k));
    if (sobran.length) {
      for (const k of sobran) marcados.delete(k);
      guarda();
      dibujaMuro();
    }
    dibujaSaldo();
  }, 'saldo');
}
