import type { APIRoute } from 'astro';
import { ruta } from '../lib/ruta';

export const GET: APIRoute = ({ site }) =>
  new Response(`User-agent: *\nAllow: /\nSitemap: ${new URL(ruta('/sitemap-index.xml'), site).href}\n`);
