// Al pasar por la gráfica de fallas, dice el mes y cuántas hubo.
const n = new Intl.NumberFormat('es-MX');
const f = new Intl.DateTimeFormat('es-MX', { month: 'long', year: 'numeric', timeZone: 'UTC' });

document.querySelectorAll<HTMLElement>('.fallas .plano').forEach((plano) => {
  const meses = plano.dataset.meses!.split(',').map(Number);
  const guia = Object.assign(document.createElement('div'), { className: 'guia', hidden: true });
  const texto = guia.appendChild(document.createElement('span'));
  plano.append(guia);
  const mueve = (e: PointerEvent) => {
    const r = plano.getBoundingClientRect();
    const i = Math.round(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * (meses.length - 1));
    const ultimo = i === meses.length - 1;
    guia.style.setProperty('--x', String(i / (meses.length - 1)));
    texto.textContent = `${f.format(Date.UTC(Number(plano.dataset.desde), i))}: ${ultimo ? `${n.format(Number(plano.dataset.estimado))}, estimado` : n.format(meses[i]!)}`;
    guia.hidden = false;
  };
  plano.addEventListener('pointermove', mueve);
  plano.addEventListener('pointerdown', mueve);
  plano.addEventListener('pointerleave', () => {
    guia.hidden = true;
  });
});
