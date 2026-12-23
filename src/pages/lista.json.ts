import type { APIRoute } from 'astro';
import { enLista } from '../lib/marcador';

/** Lo mínimo de cada caso, para que la portada busque y cuente sin cargar el registro completo. */
export const GET: APIRoute = () =>
  new Response(`[\n${enLista.map((c) => JSON.stringify(c)).join(',\n')}\n]\n`, {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
