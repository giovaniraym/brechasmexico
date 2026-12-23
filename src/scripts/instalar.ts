// "Descargar la app", en el menú: donde el navegador lo permite la instala ahí mismo. Donde no, lleva a /app/.
interface Instalar extends Event {
  prompt(): Promise<unknown>;
}

const liga = document.querySelector<HTMLAnchorElement>('#descarga');
let ofrece: Instalar | undefined;

// En /app/ el botón de instalar es el de la página.
if (liga && location.pathname !== liga.pathname) {
  addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    ofrece = e as Instalar;
  });

  liga.addEventListener('click', (e) => {
    if (!ofrece || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    // Cada aviso sirve una vez. Si alguien cancela, el navegador manda otro.
    void ofrece.prompt();
    ofrece = undefined;
  });
}

export {};
