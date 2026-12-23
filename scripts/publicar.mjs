// Le pide a Vercel que vuelva a armar la web con lo que hay en la base: npm run publicar
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const env = fileURLToPath(new URL('../.env', import.meta.url));
if (existsSync(env)) process.loadEnvFile(env);

const alto = (m) => {
  console.error(m);
  process.exit(1);
};

const url = process.env.VERCEL_HOOK;

if (!url?.startsWith('https://api.vercel.com/')) {
  alto('Falta VERCEL_HOOK en .env. Créalo en Vercel, en Settings, Git, Deploy Hooks.');
}

const r = await fetch(url, { method: 'POST' }).catch(() => undefined);
if (!r?.ok) alto(`Vercel no aceptó el pedido${r ? ` (${r.status})` : ''}. La web sigue como estaba.`);

console.log(
  'Vercel ya está armando la web. Tarda unos minutos. Si algo falla, se queda la versión anterior.',
);
