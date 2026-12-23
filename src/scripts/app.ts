// El botón de instalar, donde el navegador lo permite, y el de borrar lo guardado.
interface Instalar extends Event {
  prompt(): Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
let aviso: Instalar | undefined;

const ya = () => {
  $('instalar').hidden = true;
  $('a-mano').hidden = true;
  $('ya').hidden = false;
};

if (matchMedia('(display-mode: standalone)').matches) ya();

addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  aviso = e as Instalar;
  $('instalar').hidden = false;
  $('a-mano').hidden = true;
});

addEventListener('appinstalled', ya);

$('instalar').addEventListener('click', async () => {
  // El navegador solo deja usar cada aviso una vez. Si alguien cancela, manda otro.
  const a = aviso;
  aviso = undefined;
  $('instalar').hidden = true;
  if ((await a?.prompt())?.outcome !== 'accepted') $('a-mano').hidden = false;
});

if ('caches' in window) $('borrar').hidden = false;

$('borrar').addEventListener('click', async () => {
  await Promise.all(['vistas', 'imagenes'].map((n) => caches.delete(n)));
  $('borrado').textContent = 'Listo, ya no están en tu dispositivo.';
});
