import { MCP_ABIERTO } from 'astro:env/server';

/** Mientras no hay dirección que dar, la página de conectar no se enlaza. */
export const oculta = (direccion: string) => direccion === '/conectar/' && !MCP_ABIERTO;
