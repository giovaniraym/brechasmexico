// Lo que hace que la web abra sin internet. Se completa y se copia a dist/sw.js al armarla: ver scripts/sin-conexion.mjs.
// Con conexión, cada página se pide siempre a la red: un caso corregido o retirado no se lee de una copia vieja.

/** Lo que se guarda para todos, con la huella de su contenido. La huella va vacía si ya está en el nombre. */
const BASE = {/* BASE */};
/** Lo que se guarda solo al abrirlo. Lo que no está en ninguna de las dos listas nunca se guarda. */
const AL_ABRIR = ['/caso/', '/institucion/', '/dato/', '/blog/'];
const SIN_CONEXION = '/sin-conexion/';
const TOPE_PAGINAS = 60;
const TOPE_IMAGENES = 40;
/** Lo que se espera a la red antes de enseñar la copia, si hay una. */
const PACIENCIA = 5000;

// La carpeta donde está publicada la web, sin la diagonal del final.
const raiz = new URL(self.registration.scope).pathname.replace(/\/$/, '');
const clave = (p) => `${raiz}${p}${BASE[p] && `?v=${BASE[p]}`}`;
const busca = async (nombre, k) => (await caches.open(nombre)).match(k, { ignoreVary: true });

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(
    (async () => {
      const c = await caches.open('base');
      // Lo que no cambió desde la versión anterior no se vuelve a bajar.
      await Promise.all(
        Object.keys(BASE).map(async (p) => {
          if (await c.match(clave(p), { ignoreVary: true })) return;
          const r = await fetch(raiz + p, { cache: 'no-cache' });
          if (!r.ok || r.redirected) throw new Error(`No se pudo guardar ${p}`);
          await c.put(clave(p), r);
        }),
      );
    })(),
  );
});

/** Los archivos de estilo y código que todavía usan las páginas guardadas, aunque sean de una versión anterior. */
async function enUso(viejos) {
  const c = await caches.open('base');
  const vistas = await caches.open('vistas');
  const textos = await Promise.all((await vistas.keys()).map(async (k) => (await vistas.match(k)).text()));
  const usados = new Set();
  // Un archivo puede llamar a otro, así que lo que se encuentra también se revisa.
  for (const t of textos) {
    for (const k of viejos) {
      if (usados.has(k) || !t.includes(k.url.split('/').pop())) continue;
      usados.add(k);
      if (/\.(js|css)$/.test(k.url)) textos.push(await (await c.match(k)).text());
    }
  }
  return usados;
}

self.addEventListener('activate', (e) => {
  e.waitUntil(
    (async () => {
      const c = await caches.open('base');
      const van = new Set(Object.keys(BASE).map((p) => new URL(clave(p), self.location).href));
      const viejos = (await c.keys()).filter((k) => !van.has(k.url));
      const usados = await enUso(viejos.filter((k) => k.url.includes('/_astro/')));
      await Promise.all(viejos.filter((k) => !usados.has(k)).map((k) => c.delete(k)));
      // La página se pide mientras esto arranca, para no retrasarla.
      await self.registration.navigationPreload?.enable();
      await self.clients.claim();
    })(),
  );
});

/** Guarda al final lo más reciente y quita lo más viejo. */
async function guarda(nombre, k, r, tope) {
  const c = await caches.open(nombre);
  await c.delete(k);
  await c.put(k, r);
  const todas = await c.keys();
  await Promise.all(todas.slice(0, Math.max(0, todas.length - tope)).map((x) => c.delete(x)));
}

/** Le anota a la página de cuándo es la copia, para que lo diga. */
async function conFecha(r) {
  const headers = new Headers(r.headers);
  if (!/html/.test(headers.get('Content-Type'))) return r;
  const dia = new Date(headers.get('Date') ?? NaN);
  const anota = `<html data-guardada="${isNaN(dia) ? '' : dia.toISOString()}"`;
  for (const h of ['Content-Length', 'Content-Encoding']) headers.delete(h);
  return new Response((await r.text()).replace('<html', anota), { headers });
}

async function pagina(e, p) {
  const seGuarda = AL_ABRIR.some((x) => p.startsWith(x));
  const k = raiz + p;
  const copia = p in BASE ? await busca('base', clave(p)) : seGuarda && (await busca('vistas', k));
  const red = (async () => {
    const r = (await e.preloadResponse) || (await fetch(e.request));
    if (r.status >= 500) throw r;
    if (seGuarda) {
      if (r.ok && !r.redirected) e.waitUntil(guarda('vistas', k, r.clone(), TOPE_PAGINAS));
      // Si la página se retiró, su copia también.
      else if (r.status === 404 || r.status === 410) {
        e.waitUntil(caches.open('vistas').then((c) => c.delete(k)));
      }
    }
    return r;
  })();
  try {
    if (!copia) return await red;
    e.waitUntil(red.catch(() => {}));
    return await Promise.race([
      red,
      new Promise((_, no) => setTimeout(() => no(new Error('La red tarda')), PACIENCIA)),
    ]);
  } catch (error) {
    if (copia) return conFecha(copia);
    if (error instanceof Response) return error;
    const aviso = e.request.mode === 'navigate' && (await busca('base', clave(SIN_CONEXION)));
    if (aviso) return aviso;
    throw error;
  }
}

/** Los archivos de /_astro/ llevan su huella en el nombre: si ya hay copia, es la correcta. */
async function archivo(e, k) {
  const copia = (await busca('base', k)) ?? (await busca('imagenes', k));
  if (copia) return copia;
  const r = await fetch(e.request);
  if (r.ok && /^image\//.test(r.headers.get('Content-Type'))) {
    e.waitUntil(guarda('imagenes', k, r.clone(), TOPE_IMAGENES));
  }
  return r;
}

self.addEventListener('fetch', (e) => {
  const { method, mode, url } = e.request;
  const u = new URL(url);
  if (method !== 'GET' || u.origin !== self.location.origin || !u.pathname.startsWith(`${raiz}/`)) return;
  // Lo que va después del “?” no se guarda: puede ser lo que alguien buscó.
  const p = u.pathname.slice(raiz.length);
  if (p.startsWith('/_astro/')) e.respondWith(archivo(e, u.pathname));
  else if (mode === 'navigate' || p in BASE || AL_ABRIR.some((x) => p.startsWith(x))) {
    e.respondWith(pagina(e, p));
  }
});
