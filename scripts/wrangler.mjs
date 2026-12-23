// Lo que usan bd.mjs y alertas.mjs para hablar con las bases de Cloudflare, o con las de prueba de tu computadora.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { fileURLToPath } from 'node:url';

export const RAIZ = fileURLToPath(new URL('../', import.meta.url));
export const LOCAL = process.env.BD === 'local';
const CONFIG = join(RAIZ, 'wrangler.jsonc');

/** `pendiente` es lo que dice wrangler.jsonc mientras la base no existe. */
export const BASES = {
  BD: { orden: 'bd', nombre: 'brechas-mexico', pendiente: 'PON-AQUI-EL-ID' },
  ALERTAS: { orden: 'alertas', nombre: 'brechas-alertas', pendiente: 'FALTA-CREAR-ALERTAS' },
};

class Alto extends Error {}

export const alto = (m) => {
  throw new Alto(m);
};

/** Corre la orden que se escribió. Lo que se detiene a propósito sale como un mensaje, no como un error del programa. */
export async function corre(ordenes, ayuda) {
  const [orden, ...args] = process.argv.slice(2);
  try {
    if (!orden || !Object.hasOwn(ordenes, orden)) {
      console.log(ayuda);
      process.exitCode = orden ? 1 : 0;
    } else await ordenes[orden](...args);
  } catch (e) {
    if (!(e instanceof Alto)) throw e;
    console.error(`\n${e.message}`);
    process.exitCode = 1;
  }
}

export const falta = (base) => readFileSync(CONFIG, 'utf8').includes(BASES[base].pendiente);

const crear = (base) => `npm run ${BASES[base].orden}${LOCAL ? ':local' : ''} crear`;

function wrangler(args, { base, entrada } = {}) {
  if (base && !LOCAL && falta(base)) alto(`Todavía no hay base en Cloudflare. Corre: ${crear(base)}`);
  const r = spawnSync(process.execPath, [join(RAIZ, 'node_modules/wrangler/bin/wrangler.js'), ...args], {
    cwd: RAIZ,
    encoding: 'utf8',
    maxBuffer: 256e6,
    ...(entrada !== undefined && { input: entrada }),
    env: { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false' },
  });
  if (r.status !== 0) {
    const m = `${r.stdout}\n${r.stderr}`;
    if (base && /no such table/.test(m)) {
      alto(
        `La base ${LOCAL ? 'de prueba de tu computadora' : 'de Cloudflare'} todavía no tiene tablas. Corre: ${crear(base)}`,
      );
    }
    if (/La base cambió desde/.test(m)) {
      alto('Alguien guardó otra cosa mientras tanto. No se escribió nada. Corre: npm run bd bajar');
    }
    if (/not authenticated|CLOUDFLARE_API_TOKEN|Authentication error/i.test(m)) {
      alto('Falta entrar a tu cuenta. Corre: npx wrangler login');
    }
    if (base && /Couldn't find a D1 DB|database_id/i.test(m)) {
      alto(`La base no está en wrangler.jsonc. Corre: ${crear(base)}`);
    }
    alto(`wrangler no pudo terminar:\n${m.trim()}`);
  }
  return r.stdout;
}

const json = (s) => JSON.parse(s.slice(s.search(/^\[/m)));

const d1 = (base, ...args) =>
  wrangler(['d1', 'execute', base, LOCAL ? '--local' : '--remote', '--json', '--yes', ...args], { base });

export const consulta = (base, sql) => json(d1(base, '--command', sql)).map((r) => r.results);

export function ejecuta(base, sql) {
  const dir = mkdtempSync(join(tmpdir(), 'brechas-'));
  const f = join(dir, 'cambios.sql');
  try {
    writeFileSync(f, sql);
    d1(base, '--file', f);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** Crea la base si no existe, anota su identificador en wrangler.jsonc y le pone sus tablas. */
export function creaBase(base) {
  const { nombre, pendiente } = BASES[base];
  if (!LOCAL && falta(base)) {
    const busca = () => json(wrangler(['d1', 'list', '--json'])).find((b) => b.name === nombre)?.uuid;
    let id = busca();
    if (!id) {
      wrangler(['d1', 'create', nombre]);
      id = busca();
    }
    if (!/^[0-9a-f-]{36}$/.test(id ?? '')) {
      alto(
        `No se pudo leer el identificador de la base. Cópialo del panel de Cloudflare a wrangler.jsonc, donde dice ${pendiente}.`,
      );
    }
    writeFileSync(CONFIG, readFileSync(CONFIG, 'utf8').replace(pendiente, id));
    console.log('Base creada. Su identificador quedó en wrangler.jsonc');
  }
  wrangler(['d1', 'migrations', 'apply', base, LOCAL ? '--local' : '--remote'], { base });
}

/** Guarda un secreto del Worker sin que pase por la pantalla ni por un archivo. */
export const secreto = (nombre, valor) => wrangler(['secret', 'put', nombre], { entrada: valor });
export const secretos = () => json(wrangler(['secret', 'list', '--format', 'json'])).map((s) => s.name);

/** Sin una terminal delante contesta vacío, que siempre quiere decir que no. */
export async function pregunta(q) {
  if (!process.stdin.isTTY) return '';
  const r = createInterface({ input: process.stdin, output: process.stdout });
  try {
    return (await r.question(q)).trim();
  } finally {
    r.close();
  }
}

export const esSi = (r) => /^s[ií]?$/i.test(r);
export const q = (s) => `'${String(s).replaceAll("'", "''")}'`;
