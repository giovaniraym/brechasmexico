import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig, envField } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import sinConexion from './scripts/sin-conexion.mjs';
import { SITIO } from './src/config.ts';

// Los datos completos no están en el repositorio. Sin ellos, el sitio se arma con la muestra.
const completos = existsSync(new URL('datos/casos.json', import.meta.url));
const datos = fileURLToPath(new URL(completos ? 'datos' : 'datos-muestra', import.meta.url));

export default defineConfig({
  site: SITIO.url,
  trailingSlash: 'always',
  // Casos que cambiaron de dirección: la anterior y la nueva.
  redirects: {
    '/caso/hcg-pacientes-2026/': '/caso/hcg-pacientes-2025/',
    '/caso/leon-2026/': '/caso/leon-sac-2026/',
  },
  integrations: [
    sitemap({
      filter: (p) => !/\/(supuestos|sin-conexion|alertas|cifras-oficiales|lo-que-viene)\/$/.test(p),
    }),
    sinConexion(),
  ],
  // Lo que cambia en cada computadora va en .env, que git ignora. El ejemplo está en .env.example.
  env: {
    schema: {
      DOMICILIO: envField.string({ context: 'server', access: 'public', default: '' }),
      FORMULARIOS_ABIERTOS: envField.boolean({ context: 'server', access: 'public', default: false }),
      ALERTAS_ABIERTAS: envField.boolean({ context: 'server', access: 'public', default: false }),
      MCP_ABIERTO: envField.boolean({ context: 'server', access: 'public', default: false }),
      TURNSTILE_PRUEBA: envField.string({ context: 'server', access: 'public', default: '' }),
    },
  },
  vite: { resolve: { alias: { '@datos': datos } }, build: { assetsInlineLimit: 0 } },
});
