// La página ya viene dibujada. Esto solo la mueve cuando alguien marca o busca.
import { boton, enCorto, guiasPara, MARCADOS, MARCAS, muro, saldo, suyos } from '../lib/quienes';
import { llano } from '../lib/vistas';
import { avisaDe } from './alertas';
import { $, conCasos } from './casos';

const mio = $<HTMLInputElement>('mio');
const marcados = new Set(MARCADOS);

avisaDe(MARCADOS);

const dibujaSaldo = () => {
  const l = [...marcados];
  avisaDe(l);
  conCasos((casos) => {
    $('saldo').innerHTML = saldo(l, casos);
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
    if (id === 'hallados' || !MARCAS.some(([m]) => m === k)) dibujaMuro(id === 'muro' ? k : undefined);
    b.setAttribute('aria-pressed', String(si));
    if (id === 'muro') dibujaHallados();
    dibujaSaldo();
  });
}

mio.addEventListener('input', dibujaHallados);

$('quitar').addEventListener('click', () => {
  marcados.clear();
  dibujaMuro();
  dibujaHallados();
  dibujaSaldo();
  mio.focus({ preventScroll: true });
});
