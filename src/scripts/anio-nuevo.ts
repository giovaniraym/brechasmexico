// Los fuegos de Año Nuevo: los cuadros que suelta la huella suben y se abren en más cuadros.
// Duran menos de cinco segundos y no se repiten solos. Con movimiento reducido no hay.
export {};

/** Cuándo sale, en segundos, y hasta dónde llega, en partes del ancho y del alto. */
const FUEGOS = [
  { sale: 0, x: 0.8, y: 0.24, radio: 78, tono: 0 },
  { sale: 0.35, x: 0.17, y: 0.3, radio: 92, tono: 1 },
  { sale: 0.8, x: 0.88, y: 0.56, radio: 62, tono: 2 },
  { sale: 1.15, x: 0.31, y: 0.13, radio: 54, tono: 0 },
  { sale: 1.5, x: 0.1, y: 0.64, radio: 58, tono: 2 },
];
const SUBE = 0.75;
const ABRE = 1.7;
/** Cuántos cuadros lleva cada anillo, qué tan lejos llega y cuánto mide el cuadro. */
const ANILLOS = [
  [8, 0.4, 5],
  [12, 0.72, 5],
  [16, 1, 4],
] as const;

const lienzo = document.querySelector<HTMLCanvasElement>('#fuegos')!;
const saludo = document.querySelector<HTMLButtonElement>('#anio')!;
const pincel = lienzo.getContext('2d')!;
const quieto = matchMedia('(prefers-reduced-motion: reduce)');
const frena = (t: number) => 1 - (1 - t) ** 3;
let cuadro = 0;

function lanza() {
  cancelAnimationFrame(cuadro);
  if (quieto.matches) return;
  const { width: ancho, height: alto, left, top } = lienzo.getBoundingClientRect();
  const huella = document.querySelector('.intro .hu-2')!.getBoundingClientRect();
  const deX = huella.left - left + huella.width / 2;
  const deY = huella.top - top + huella.height / 2;
  const escala = Math.min(devicePixelRatio, 2);
  lienzo.width = ancho * escala;
  lienzo.height = alto * escala;
  pincel.scale(escala, escala);
  const estilo = getComputedStyle(lienzo);
  const tonos = ['--mapa', '--m', '--tinta'].map((v) => estilo.getPropertyValue(v));
  const chico = ancho < 600 ? 0.62 : 1;
  const inicio = performance.now();

  const pon = (x: number, y: number, lado: number) => pincel.fillRect(x - lado / 2, y - lado / 2, lado, lado);

  const paso = (ahora: number) => {
    const seg = Math.max(0, ahora - inicio) / 1000;
    let sigue = false;
    pincel.clearRect(0, 0, ancho, alto);
    for (const f of FUEGOS) {
      const t = seg - f.sale;
      if (t < SUBE + ABRE) sigue = true;
      if (t < 0 || t >= SUBE + ABRE) continue;
      const x = f.x * ancho;
      const y = f.y * alto;
      pincel.fillStyle = tonos[f.tono]!;
      if (t < SUBE) {
        // La estela: el mismo cuadro, un poco antes y más tenue.
        for (let i = 0; i < 5; i++) {
          const p = frena(Math.max(0, t - i * 0.035) / SUBE);
          pincel.globalAlpha = 1 - i * 0.2;
          pon(deX + (x - deX) * p, deY + (y - deY) * p, 7 - i);
        }
        continue;
      }
      const p = (t - SUBE) / ABRE;
      pincel.globalAlpha = Math.min(1, (1 - p) * 1.8);
      ANILLOS.forEach(([cuantos, lejos, lado], k) => {
        for (let i = 0; i < cuantos; i++) {
          const a = ((i + k / 2) / cuantos) * Math.PI * 2;
          const r = f.radio * chico * lejos * frena(p);
          pon(x + Math.cos(a) * r, y + Math.sin(a) * r + 16 * p * p, lado * (1 - p * 0.5));
        }
      });
    }
    if (sigue) cuadro = requestAnimationFrame(paso);
  };
  cuadro = requestAnimationFrame(paso);
}

if (!saludo.hidden) {
  saludo.addEventListener('click', lanza);
  // La huella tarda esto en dibujarse y soltar sus cuadros.
  setTimeout(lanza, 1900);
}
