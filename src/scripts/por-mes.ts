// En la gráfica de barras por mes, dice el mes y cuántas hubo. Adaptado de brechas.es.
export {};

const n = new Intl.NumberFormat('es-MX');
const f = new Intl.DateTimeFormat('es-MX', { month: 'long', year: 'numeric', timeZone: 'UTC' });

document.querySelectorAll<HTMLElement>('.por-mes').forEach((caja) => {
  const barras = [...caja.querySelectorAll('rect')];
  const dice = caja.querySelector('output')!;
  let en = -1;

  const elige = (i: number) => {
    if (i === en) return;
    barras[en]?.classList.remove('activa');
    en = i;
    dice.hidden = i < 0;
    const b = barras[i];
    if (!b) return;
    b.classList.add('activa');
    dice.innerHTML = `<b>${n.format(Number(b.dataset.n))} ${caja.dataset.unidad}</b> ${f.format(new Date(`${b.dataset.mes}-01T00:00:00Z`))}`;
    const ancho = caja.clientWidth;
    const x = ((i + 0.5) / barras.length) * ancho - dice.offsetWidth / 2;
    dice.style.left = `${Math.max(0, Math.min(ancho - dice.offsetWidth, x))}px`;
  };

  const dentro = (i: number) => Math.max(0, Math.min(barras.length - 1, i));
  const apunta = (e: PointerEvent) => {
    const r = caja.getBoundingClientRect();
    elige(dentro(Math.floor(((e.clientX - r.left) / r.width) * barras.length)));
  };

  caja.addEventListener('pointermove', apunta);
  caja.addEventListener('pointerdown', apunta);
  caja.addEventListener('pointerleave', (e) => {
    if (e.pointerType !== 'touch') elige(-1);
  });
  caja.addEventListener('focus', () => {
    if (en < 0) elige(barras.length - 1);
  });
  caja.addEventListener('blur', () => elige(-1));
  caja.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') elige(-1);
    const a = { ArrowLeft: en - 1, ArrowRight: en + 1, Home: 0, End: barras.length - 1 }[e.key];
    if (a === undefined) return;
    e.preventDefault();
    elige(dentro(a));
  });
});
