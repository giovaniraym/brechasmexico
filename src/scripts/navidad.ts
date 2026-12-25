// La nieve de la portada. Son cuadros, como los que suelta la huella, y los más grandes forman un copo.
// Cae detrás del texto. Con movimiento reducido se dibuja una vez y se queda quieta.
interface Copo {
  x: number;
  y: number;
  /** Lo que mide cada cuadro. */
  lado: number;
  cae: number;
  fase: number;
  dibujo: readonly (readonly [number, number])[];
}

const CUADRO = [[0, 0]] as const;
const ESTRELLA = [
  [0, 0],
  [0, -1],
  [0, -2],
  [0, -3],
  [0, 1],
  [0, 2],
  [0, 3],
  [-1, 0],
  [-2, 0],
  [-3, 0],
  [1, 0],
  [2, 0],
  [3, 0],
  [-2, -2],
  [2, -2],
  [-2, 2],
  [2, 2],
] as const;

const raiz = document.documentElement;
const lienzo = document.querySelector<HTMLCanvasElement>('#nieve')!;
const boton = document.querySelector<HTMLButtonElement>('#quita-navidad')!;
const pincel = lienzo.getContext('2d')!;
const quieto = matchMedia('(prefers-reduced-motion: reduce)');

let ancho = 0;
let alto = 0;
let color = '';
let copos: Copo[] = [];
let cuadro = 0;
let antes = 0;

const nuevo = (): Copo => {
  const grande = Math.random() < 0.3;
  return {
    x: Math.random() * ancho,
    y: Math.random() * alto,
    lado: grande ? 1.6 + Math.random() * 1.2 : 2.5 + Math.random() * 3,
    cae: 22 + Math.random() * 38,
    fase: Math.random() * 6.3,
    dibujo: grande ? ESTRELLA : CUADRO,
  };
};

function mide() {
  const { innerWidth: w, innerHeight: h } = window;
  // En el celular, la barra del navegador cambia el alto al bajar: los copos que ya hay se quedan.
  if (w !== ancho) copos = [];
  ancho = w;
  alto = h;
  const escala = Math.min(devicePixelRatio, 2);
  lienzo.width = ancho * escala;
  lienzo.height = alto * escala;
  pincel.scale(escala, escala);
  const cuantos = Math.min(110, Math.round((ancho * alto) / 11000));
  copos = Array.from({ length: cuantos }, (_, i) => copos[i] ?? nuevo());
}

function dibuja(seg: number) {
  pincel.clearRect(0, 0, ancho, alto);
  pincel.fillStyle = color;
  for (const c of copos) {
    c.y += c.cae * seg;
    c.fase += seg * 0.8;
    if (c.y > alto + 12) {
      c.y = -12;
      c.x = Math.random() * ancho;
    }
    const x = c.x + Math.sin(c.fase) * 14;
    // Los que caen más despacio se ven más lejos.
    pincel.globalAlpha = c.cae / 75;
    for (const [i, j] of c.dibujo) pincel.fillRect(x + i * c.lado, c.y + j * c.lado, c.lado, c.lado);
  }
}

function paso(ahora: number) {
  // Al volver a la pestaña pasó mucho tiempo: sin el tope, la nieve daría un salto.
  dibuja(Math.min((ahora - antes) / 1000, 0.05));
  antes = ahora;
  cuadro = requestAnimationFrame(paso);
}

function acomoda() {
  cancelAnimationFrame(cuadro);
  const puesta = raiz.dataset.navidad === 'si';
  boton.querySelector('span')!.textContent = puesta ? 'Quitar los adornos' : 'Poner los adornos';
  if (!puesta) return;
  color = getComputedStyle(raiz).getPropertyValue('--nieve');
  mide();
  if (quieto.matches) dibuja(0);
  else cuadro = requestAnimationFrame(paso);
}

if (raiz.dataset.navidad) {
  boton.addEventListener('click', () => {
    raiz.dataset.navidad = raiz.dataset.navidad === 'si' ? 'no' : 'si';
    try {
      localStorage.setItem('navidad', raiz.dataset.navidad);
    } catch {
      /* sin almacenamiento */
    }
  });
  new MutationObserver(acomoda).observe(raiz, { attributeFilter: ['data-navidad', 'data-theme'] });
  quieto.addEventListener('change', acomoda);
  addEventListener('resize', acomoda);
  acomoda();
}

export {};
