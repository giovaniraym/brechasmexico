// Al terminar de armar la web, escribe dist/sw.js con la lista de lo que se guarda para abrir sin internet.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Cada quien baja esto una vez, así que solo va lo que sirve sin conexión.
    Los formularios y las páginas con datos de una persona no van: nada de eso debe quedar en su aparato. */
const PAGINAS = [
  '/',
  '/app/',
  '/casos/',
  '/cifras/',
  '/cifras-oficiales/',
  '/criterios/',
  '/cve/',
  '/empresas/',
  '/instituciones/',
  '/manifiesto/',
  '/palabras/',
  '/privacidad/',
  '/sin-conexion/',
  '/tus-datos/',
];

/** De los archivos de dist/, los que se guardan, como direcciones de la web. */
export const seGuardan = (archivos) =>
  archivos
    .map((f) => `/${f.replaceAll('\\', '/')}`.replace(/\/index\.html$/, '/'))
    .filter(
      (p) =>
        PAGINAS.includes(p) ||
        /^\/guias\/([\w-]+\/)?$/.test(p) ||
        /^\/_astro\/.+\.(css|js|woff2)$/.test(p) ||
        ['/lista.json', '/favicon.svg', '/icon-192.png'].includes(p),
    )
    .sort();

export default () => ({
  name: 'sin-conexion',
  hooks: {
    'astro:build:done': ({ dir, logger }) => {
      const dist = fileURLToPath(dir);
      const lista = seGuardan(readdirSync(dist, { recursive: true }));
      const faltan = PAGINAS.filter((p) => !lista.includes(p));
      if (faltan.length) throw new Error(`Faltan páginas para abrir sin internet: ${faltan.join(', ')}`);
      const huella = (p) =>
        createHash('sha256')
          .update(readFileSync(join(dist, p.endsWith('/') ? `${p}index.html` : p)))
          .digest('hex')
          .slice(0, 12);
      const base = lista.map((p) => [p, p.startsWith('/_astro/') ? '' : huella(p)]);
      const sw = readFileSync(new URL('./sw.js', import.meta.url), 'utf8');
      const lleno = sw.replace(/\{\s*\/\* BASE \*\/\s*\}/, () => JSON.stringify(Object.fromEntries(base)));
      if (lleno === sw) throw new Error('scripts/sw.js no tiene dónde poner la lista.');
      writeFileSync(join(dist, 'sw.js'), lleno);
      logger.info(`${lista.length} archivos para abrir sin internet.`);
    },
  },
});
