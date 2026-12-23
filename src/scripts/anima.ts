// Al pasar el cursor o llegar con el teclado, el icono del menú se vuelve a dibujar y la huella suelta sus cuadros.
// Cada animación termina antes de poder repetirse. Con movimiento reducido no hay ninguna, porque el CSS no las define.
const corriendo = (e: Element) => e.getAnimations({ subtree: true });

function anima(destino: EventTarget | null) {
  const e = destino instanceof Element ? destino.closest('.hu, header .accion, .marca') : null;
  if (!e) return;
  if (e.matches('.hu')) {
    if (corriendo(e).length) return;
    e.classList.add('quieta');
    e.getBoundingClientRect();
    e.classList.remove('quieta');
    return;
  }
  const svg = e.querySelector('svg');
  if (!svg || svg.classList.contains('va')) return;
  svg.classList.add('va');
  void Promise.allSettled(corriendo(svg).map((a) => a.finished)).then(() => svg.classList.remove('va'));
}

document.addEventListener('pointerover', (ev) => {
  if (ev.pointerType !== 'mouse') return;
  // Moverse dentro del mismo enlace no cuenta como entrar otra vez.
  const de =
    ev.relatedTarget instanceof Element ? ev.relatedTarget.closest('.hu, header .accion, .marca') : null;
  if (de && de.contains(ev.target as Node)) return;
  anima(ev.target);
});

document.addEventListener('focusin', (ev) => {
  if ((ev.target as Element).matches(':focus-visible')) anima(ev.target);
});
