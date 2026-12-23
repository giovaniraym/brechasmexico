// En Vercel, trae el registro de la base de Cloudflare a datos/ antes de armar la web. Solo lee.
// Si falta una variable o la lectura falla, se detiene: nunca se publica con la muestra.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { ARCHIVOS, enArchivos } from './piezas.mjs';

const alto = (m) => {
  console.error(`No se armó la web. ${m}`);
  process.exit(1);
};

const { D1_CUENTA, D1_BASE, D1_TOKEN } = Object.fromEntries(
  ['D1_CUENTA', 'D1_BASE', 'D1_TOKEN'].map((k) => [
    k,
    process.env[k]?.trim() || alto(`Falta la variable ${k} en Vercel.`),
  ]),
);

const sql = 'SELECT id, orden, ficha FROM casos; SELECT archivo, parte, clave, orden, valor FROM piezas';

async function lee() {
  const r = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${D1_CUENTA}/d1/database/${D1_BASE}/query`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${D1_TOKEN}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ sql }),
      signal: AbortSignal.timeout(60_000),
    },
  );
  const j = await r.json().catch(() => ({}));
  if (j.success && j.result?.length === 2) return j.result.map((x) => x.results);
  const e = new Error(
    `Cloudflare contestó ${r.status}: ${j.errors?.map((x) => x.message).join('. ') || 'sin explicación'}`,
  );
  e.fijo = r.status >= 400 && r.status < 500 && r.status !== 429;
  throw e;
}

let filas;

for (let i = 1; !filas; i++) {
  try {
    filas = await lee();
  } catch (e) {
    if (e.fijo || i === 3) alto(`${e.message}. Revisa D1_CUENTA, D1_BASE y D1_TOKEN.`);
    await new Promise((s) => setTimeout(s, i * 3000));
  }
}

const [casos, piezas] = filas;

const muestra = JSON.parse(readFileSync(new URL('../datos-muestra/casos.json', import.meta.url), 'utf8'))
  .casos.length;

if (casos.length <= muestra) alto(`La base solo trae ${casos.length} casos. Falta cargar el registro.`);

for (const [a, v] of Object.entries(enArchivos({ casos, piezas }))) {
  if (!ARCHIVOS.includes(a) && !/^anexos\/[\w-]+\.csv$/.test(a)) {
    alto(`La base trae un archivo con un nombre que no se esperaba: ${a}`);
  }
  const f = new URL(`../datos/${a}`, import.meta.url);
  mkdirSync(new URL('.', f), { recursive: true });
  writeFileSync(f, typeof v === 'string' ? v : `${JSON.stringify(v, null, 1)}\n`);
}

console.log(`${casos.length} casos de la base de Cloudflare.`);
