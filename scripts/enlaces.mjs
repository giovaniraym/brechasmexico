// Después de compilar, comprueba que cada enlace interno lleve a algo que existe.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = fileURLToPath(new URL('../dist/', import.meta.url));

const paginas = readdirSync(raiz, { recursive: true })
  .filter((f) => f.endsWith('.html'))
  .map((f) => f.replaceAll('\\', '/')); /* Windows usa barras invertidas. */

const html = new Map(paginas.map((f) => [f, readFileSync(join(raiz, f), 'utf8')]));
const rotos = new Set();

for (const [f, h] of html) {
  for (const [, u] of h.matchAll(/(?:href|src)="([^"]+)"/g)) {
    if (u.startsWith('mailto:')) rotos.add(`${f}: ${u} (usa el componente Correo)`);
    if (!/^[/#]/.test(u) || u.startsWith('//')) continue;
    const [sinHash, ancla] = u.replace(/&#38;|&amp;/g, '&').split('#');
    const ruta = decodeURI(sinHash.split('?')[0]);
    const destino = ruta === '' ? f : ruta.endsWith('/') ? `${ruta.slice(1)}index.html` : ruta.slice(1);
    if (!existsSync(join(raiz, destino))) rotos.add(`${f}: ${u}`);
    else if (ancla && html.has(destino) && !html.get(destino).includes(`id="${ancla}"`)) {
      rotos.add(`${f}: ${u} (no existe esa parte)`);
    }
  }
}

if (rotos.size) {
  console.error(`${rotos.size} enlaces internos no llevan a nada:\n${[...rotos].slice(0, 30).join('\n')}`);
  process.exit(1);
}

console.log(`${paginas.length} páginas, enlaces internos completos.`);
