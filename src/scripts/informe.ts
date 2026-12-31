// El informe del año: pasa las páginas y acomoda los cuadros en cada una. Son siempre los mismos, uno por caso.
import { acomoda, lado, suelta, suerte, type Punto } from '../lib/cuadros';
import type { Cuadro } from '../lib/informe';
import { esc } from '../lib/vistas';

interface Lugar extends Punto {
  s: number;
  /** El tono, de los que define informe.css. */
  k?: string;
}

const uno = <T extends Element>(s: string, de: ParentNode = document) => de.querySelector<T>(s)!;
const todos = <T extends Element>(s: string, de: ParentNode = document) => [...de.querySelectorAll<T>(s)];

const informe = uno<HTMLElement>('#informe');
const capa = uno<HTMLElement>('#cuadros');
const cual = uno<HTMLElement>('#cual');
const indice = uno<HTMLDialogElement>('#indice');
const casos: Cuadro[] = JSON.parse(uno('#los-cuadros').textContent!);
const laminas = todos<HTMLElement>('.lamina');
const marcas = todos<HTMLAnchorElement>('.abajo ol a');
const quieto = matchMedia('(prefers-reduced-motion: reduce)');
/** Lo que mide un cuadro antes de escalarlo. */
const BASE = 20;
const SEGUNDOS = 8;

let va = 0;
let mes = uno<HTMLElement>('[data-mes][aria-pressed=true]').dataset.mes!;
let dato = document.querySelector<HTMLElement>('[data-dato]')?.dataset.dato ?? '';

const nodos = casos.map((_, i) => {
  const n = document.createElement('i');
  n.dataset.i = String(i);
  n.style.setProperty('--r', suerte(i).toFixed(3));
  capa.append(n);
  return n;
});

/** Una caja de la página, medida desde la esquina de la capa. */
function mide(e: Element) {
  const o = capa.getBoundingClientRect();
  const r = e.getBoundingClientRect();
  return { x: r.left - o.left, y: r.top - o.top, ancho: r.width, alto: r.height };
}

/** Reparte los cuadros en las cajas de la página, según la clave de cada uno. */
function enCajas(arte: Element, clave: (c: Cuadro) => string, tono: (c: Cuadro) => string, sube = false) {
  const cajas = todos<HTMLElement>('.caja', arte).map((e) => {
    const suyos = casos.flatMap((c, i) => (clave(c) === e.dataset.caja ? [i] : []));
    return { ...mide(e), suyos, n: suyos.length };
  });
  const s = lado(cajas, 34);
  const r: Lugar[] = [];
  for (const c of cajas) {
    acomoda(c, s, sube).forEach((p, j) => {
      const i = c.suyos[j]!;
      r[i] = { x: c.x + p.x, y: c.y + p.y, s, k: tono(casos[i]!) };
    });
  }
  return r;
}

/** Las tres líneas de la huella, en las medidas de la capa. */
function trazos(arte: Element) {
  const o = capa.getBoundingClientRect();
  return todos<SVGPathElement>('.hu path', arte).map((p) => {
    const m = p.getScreenCTM()!;
    return {
      largo: p.getTotalLength(),
      u: m.a,
      en: (d: number) => {
        const q = p.getPointAtLength(d).matrixTransform(m);
        return { x: q.x - o.left, y: q.y - o.top };
      },
    };
  });
}

/** Dentro de la huella: dos filas a lo largo de cada línea. */
function enHuella(arte: Element): Lugar[] {
  const lineas = trazos(arte);
  const largo = lineas.reduce((t, l) => t + l.largo, 0);
  const filas = casos.length > 60 ? 2 : 1;
  const paso = (largo * filas) / casos.length;
  const u = lineas[0]!.u;
  const s = Math.min(filas > 1 ? 10 : 20, paso * 0.78) * u;
  return casos.map((_, i) => {
    let d = (Math.floor(i / filas) + 0.5) * paso;
    let l = lineas[0]!;
    for (const x of lineas) {
      l = x;
      if (d <= x.largo) break;
      d -= x.largo;
    }
    const p = l.en(Math.min(d, l.largo));
    const q = l.en(Math.min(d, l.largo) - 1);
    const n = Math.hypot(p.x - q.x, p.y - q.y) || 1;
    const lejos = filas > 1 ? (i % 2 ? 6 : -6) * u : 0;
    return {
      x: p.x - ((p.y - q.y) / n) * lejos - s / 2,
      y: p.y + ((p.x - q.x) / n) * lejos - s / 2,
      s,
      k: 'a',
    };
  });
}

const MODOS: Record<string, (arte: HTMLElement) => Lugar[]> = {
  suelta(arte) {
    const caja = mide(arte);
    const svg = uno<SVGSVGElement>('.hu', arte);
    const m = svg.getScreenCTM()!;
    const o = capa.getBoundingClientRect();
    const dx = m.e - o.left;
    const dy = m.f - o.top;
    const ancho = (caja.x + caja.ancho - dx) / m.a;
    const alto = (caja.y + caja.alto - dy) / m.a;
    // En una pantalla chica se hacen más pequeños, para que salgan todos.
    let s = 11;
    let r = suelta(casos.length, ancho, alto, s);
    while (r.length < casos.length && s > 3) r = suelta(casos.length, ancho, alto, --s);
    return r.map((p) => ({ x: dx + p.x * m.a, y: dy + p.y * m.a, s: s * m.a, k: 'a' }));
  },
  meses: (arte) =>
    enCajas(
      arte,
      (c) => c.mes,
      (c) => (c.mes === mes ? 'a' : 'tenue'),
      true,
    ),
  quien: (arte) =>
    enCajas(
      arte,
      (c) => c.quien,
      () => 'a',
    ),
  prueba: (arte) =>
    enCajas(
      arte,
      (c) => c.prueba,
      (c) => c.prueba,
    ),
  dato(arte) {
    // Los que lo mencionan pasan al frente, para que se vea cuántos son.
    const c = mide(uno('.caja', arte));
    const s = lado([{ ...c, n: casos.length }], 40);
    const lugar = acomoda({ ...c, n: casos.length }, s);
    const orden = casos
      .map((x, i) => ({ i, si: x.datos.includes(dato) }))
      .sort((a, b) => +b.si - +a.si || a.i - b.i);
    const r: Lugar[] = [];
    orden.forEach(({ i, si }, j) => {
      r[i] = { x: c.x + lugar[j]!.x, y: c.y + lugar[j]!.y, s, k: si ? 'a' : 'tenue' };
    });
    return r;
  },
  lugar(arte) {
    const r = enCajas(
      arte,
      (c) => c.lugar,
      () => 'a',
    );
    const centros = new Map(todos<SVGPathElement>('path', arte).map((p) => [p.dataset.e!, mide(p)]));
    casos.forEach((c, i) => {
      const e = centros.get(c.lugar);
      // Llega a su estado y ahí se vuelve parte del color.
      if (e) r[i] = { x: e.x + e.ancho / 2 - 4, y: e.y + e.alto / 2 - 4, s: 8, k: 'dentro' };
    });
    return r;
  },
  aviso: (arte) =>
    enCajas(
      arte,
      (c) => c.aviso,
      (c) => (c.aviso === 'si' ? 'a' : 'tenue'),
    ),
  sigue: (arte) =>
    enCajas(
      arte,
      (c) => c.sigue,
      (c) => (c.sigue === 'si' ? 'a' : 'tenue'),
    ),
  huella: enHuella,
};

function pon(lugares: Lugar[]) {
  nodos.forEach((n, i) => {
    const l = lugares[i];
    n.dataset.k = l?.k ?? 'nada';
    if (l) n.style.transform = `translate(${l.x.toFixed(1)}px,${l.y.toFixed(1)}px) scale(${l.s / BASE})`;
  });
}

const arteDe = (i: number) => uno<HTMLElement>('.arte', laminas[i]!);

/** Acomoda los cuadros de la página actual. Sin `anima`, de golpe: al cambiar el tamaño de la ventana. */
function dibuja(anima = true) {
  cual.hidden = true;
  capa.classList.toggle('de-golpe', !anima || quieto.matches);
  const arte = arteDe(va);
  pon(MODOS[arte.dataset.modo!]!(arte));
}

let reloj = 0;
const boton = uno<HTMLButtonElement>('#reproduce');

function para() {
  clearInterval(reloj);
  reloj = 0;
  boton.setAttribute('aria-pressed', 'false');
}

function ve(i: number, { enfoca = false, anima = true } = {}) {
  va = Math.max(0, Math.min(laminas.length - 1, i));
  const id = laminas[va]!.id;
  informe.dataset.lamina = id;
  laminas.forEach((l, k) => {
    l.classList.toggle('aqui', k === va);
    l.scrollTop = 0;
  });
  marcas.forEach((m, k) => {
    m.classList.toggle('vista', k <= va);
    if (k === va) m.setAttribute('aria-current', 'step');
    else m.removeAttribute('aria-current');
  });
  uno('#pagina-actual').textContent = String(va + 1);
  uno<HTMLButtonElement>('#antes').disabled = va === 0;
  const fin = va === laminas.length - 1;
  const luego = uno<HTMLButtonElement>('#luego');
  luego.setAttribute('aria-label', fin ? 'Volver a empezar' : 'Página siguiente');
  luego.classList.toggle('fin', fin);
  if (fin) para();
  history.replaceState(null, '', va ? `#${id}` : location.pathname + location.search);
  dibuja(anima);
  if (enfoca) uno<HTMLElement>('h1,h2', laminas[va]!).focus({ preventScroll: true });
}

const mueve = (i: number) => {
  para();
  ve(i, { enfoca: true });
};
const sigue = () => mueve(va === laminas.length - 1 ? 0 : va + 1);

uno('#luego').addEventListener('click', () => {
  para();
  ve(va === laminas.length - 1 ? 0 : va + 1);
});
uno('#antes').addEventListener('click', () => {
  para();
  ve(va - 1);
});
uno('[data-sigue]').addEventListener('click', sigue);
marcas.forEach((m, i) =>
  m.addEventListener('click', (e) => {
    e.preventDefault();
    mueve(i);
  }),
);

boton.addEventListener('click', () => {
  if (reloj) return para();
  if (va === laminas.length - 1) ve(0);
  boton.setAttribute('aria-pressed', 'true');
  reloj = window.setInterval(() => ve(va + 1), SEGUNDOS * 1000);
});

const deHash = () => laminas.findIndex((l) => l.id === location.hash.slice(1));
addEventListener('hashchange', () => {
  const i = deHash();
  if (i >= 0 && i !== va) mueve(i);
});

document.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return;
  if (e.key === 'ArrowRight' || e.key === 'PageDown') sigueSiHay(1, e);
  else if (e.key === 'ArrowLeft' || e.key === 'PageUp') sigueSiHay(-1, e);
  else if (e.key === 'Escape') cual.hidden = true;
});

function sigueSiHay(d: number, e: Event) {
  e.preventDefault();
  if (laminas[va + d]) mueve(va + d);
}

// Deslizar el dedo a los lados. Hacia arriba y abajo se deja para leer lo que no quepa.
let desde: { x: number; y: number } | null = null;
informe.addEventListener('touchstart', (e) => {
  const t = e.touches[0]!;
  desde = e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null;
});
informe.addEventListener('touchend', (e) => {
  if (!desde) return;
  const x = e.changedTouches[0]!.clientX - desde.x;
  const y = e.changedTouches[0]!.clientY - desde.y;
  desde = null;
  const a = va + (x < 0 ? 1 : -1);
  if (Math.abs(x) > 50 && Math.abs(x) > Math.abs(y) * 1.5 && laminas[a]) mueve(a);
});

for (const b of todos<HTMLButtonElement>('button[data-mes]')) {
  b.addEventListener('click', () => {
    para();
    mes = b.dataset.mes!;
    todos('button[data-mes]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    uno('#mes-n').textContent = b.dataset.n!;
    uno('#mes-t').textContent = `${b.dataset.n === '1' ? 'caso' : 'casos'} en ${b.dataset.nombre}`;
    dibuja();
  });
}

for (const b of todos<HTMLButtonElement>('button[data-dato]')) {
  b.addEventListener('click', () => {
    para();
    dato = b.dataset.dato!;
    todos('button[data-dato]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    uno('#dato-n').textContent = b.dataset.n!;
    uno('#dato-t').textContent = dato;
    uno<HTMLAnchorElement>('#dato-ir').href = b.dataset.ir!;
    dibuja();
  });
}

// Al tocar un cuadro sale de qué caso es. Con teclado, la misma lista está en "Casos y fuentes".
const inicio = uno<HTMLAnchorElement>('.arriba .marca').getAttribute('href')!;

function ensena(n: HTMLElement, fija: boolean) {
  const c = casos[+n.dataset.i!]!;
  cual.innerHTML = `<small>${esc(c.fecha)}</small><b>${esc(c.entidad)}</b><span>${esc(c.titulo)}</span>${fija ? `<a href="${inicio}caso/${c.id}/">Ver el caso</a>` : ''}`;
  cual.classList.toggle('fija', fija);
  cual.hidden = false;
  const q = n.getBoundingClientRect();
  const t = cual.getBoundingClientRect();
  const x = Math.max(12, Math.min(innerWidth - t.width - 12, q.left + q.width / 2 - t.width / 2));
  const arriba = q.top - t.height - 10;
  cual.style.transform = `translate(${x}px,${arriba < 12 ? q.bottom + 10 : arriba}px)`;
  nodos.forEach((x) => x.classList.toggle('este', x === n));
}

const esconde = () => {
  cual.hidden = true;
  nodos.forEach((x) => x.classList.remove('este'));
};

capa.addEventListener('pointerover', (e) => {
  const n = (e.target as HTMLElement).closest<HTMLElement>('i');
  if (n && e.pointerType === 'mouse' && !(cual.classList.contains('fija') && !cual.hidden)) ensena(n, false);
});
capa.addEventListener('pointerout', () => {
  if (!cual.classList.contains('fija')) esconde();
});
document.addEventListener('click', (e) => {
  const t = e.target as HTMLElement;
  const n = t.closest<HTMLElement>('#cuadros i');
  if (n) {
    para();
    // En la gráfica por mes, tocar un cuadro también elige su mes.
    const suMes = laminas[va]!.querySelector<HTMLElement>(`[data-mes="${casos[+n.dataset.i!]!.mes}"]`);
    if (suMes && suMes.dataset.mes !== mes) suMes.click();
    ensena(n, true);
  } else if (!t.closest('#cual')) esconde();
});

uno('#abre-indice').addEventListener('click', () => {
  para();
  indice.showModal();
  indice.scrollTop = 0;
});
indice.addEventListener('click', (e) => {
  if (e.target === indice || (e.target as Element).closest('[data-cierra]')) indice.close();
});

const comparte = uno<HTMLButtonElement>('#comparte');
comparte.addEventListener('click', async () => {
  const url = comparte.dataset.url!;
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    // Cancelar el menú de compartir también llega como error. No hay nada que avisar.
    await navigator.share({ title: document.title, url }).catch(() => {});
    return;
  }
  const dice = uno('span', comparte);
  const bien = await navigator.clipboard.writeText(url).then(
    () => true,
    () => false,
  );
  dice.textContent = bien ? 'Enlace copiado' : 'No se pudo copiar';
  setTimeout(() => (dice.textContent = 'Compartir'), 2500);
});

let espera = 0;
const reacomoda = () => {
  cancelAnimationFrame(espera);
  espera = requestAnimationFrame(() => dibuja(false));
};
addEventListener('resize', reacomoda);
laminas.forEach((l) => l.addEventListener('scroll', reacomoda));

// Primero se dibuja la huella y luego salen de ella los cuadros. Si se entra directo a otra página, no hay espera.
void document.fonts.ready.then(() => {
  const i = Math.max(0, deHash());
  if (i || quieto.matches) return ve(i, { anima: false });
  laminas[0]!.classList.add('aqui');
  capa.classList.add('de-golpe');
  pon(enHuella(arteDe(0)).map((l) => ({ ...l, x: l.x + l.s / 2, y: l.y + l.s / 2, s: 0.01, k: 'a' })));
  setTimeout(() => {
    if (va === 0 && capa.classList.contains('de-golpe')) ve(0);
  }, 1350);
});
