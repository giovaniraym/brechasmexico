// El Worker y las pruebas no pasan por Astro, y ahí no hay `import.meta.env`.
const base = (import.meta.env?.BASE_URL ?? '/').replace(/\/$/, '');
/** Dirección interna que respeta la carpeta donde se publique el sitio. */
export const ruta = (r: string) => `${base}${r}`;
