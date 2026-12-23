// Guarda la web para abrirla sin internet y avisa cuando lo que se ve es una copia.
import { ruta } from '../lib/ruta';

const raiz = document.documentElement;
const ahorra = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
const instalada = matchMedia('(display-mode: standalone)').matches;

// A quien pidió ahorrar datos no se le baja nada, a menos que quiera la app.
if (
  import.meta.env.PROD &&
  'serviceWorker' in navigator &&
  (!ahorra || instalada || location.pathname === ruta('/app/'))
) {
  // En la primera visita esta página llegó antes que el service worker: se pide otra vez para que la guarde.
  if (!navigator.serviceWorker.controller) {
    navigator.serviceWorker.addEventListener(
      'controllerchange',
      () => {
        if (/^\/(caso|institucion|dato|blog)\//.test(location.pathname.slice(ruta('').length))) {
          fetch(location.pathname).catch(() => {});
        }
      },
      { once: true },
    );
  }
  const registra = () => navigator.serviceWorker.register(ruta('/sw.js')).catch(() => {});
  if (document.readyState === 'complete') registra();
  else addEventListener('load', registra);
}

const { guardada } = raiz.dataset;

if (guardada !== undefined) {
  const p = Object.assign(document.createElement('p'), { className: 'sin-red' });
  p.setAttribute('role', 'status');
  const dia =
    guardada &&
    new Date(guardada).toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' });
  const a = Object.assign(document.createElement('a'), { href: location.href, textContent: 'Actualizar' });
  a.addEventListener('click', (e) => {
    e.preventDefault();
    location.reload();
  });
  const porque = navigator.onLine ? 'No pudimos conectar.' : 'Sin conexión.';
  p.append(
    `${porque} Ves la copia guardada en tu dispositivo${dia ? ` el ${dia}` : ''}. Puede haber cambios. `,
    a,
  );
  document.querySelector('main')!.prepend(p);
  addEventListener('online', () => p.replaceChildren('Ya hay conexión. ', a));
}
