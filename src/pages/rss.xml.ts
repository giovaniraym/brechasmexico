import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { SITIO } from '../config';
import { casos, ESTADO, fecha, grupo } from '../lib/datos';
import { ruta } from '../lib/ruta';

export const GET = (ctx: APIContext) =>
  rss({
    title: SITIO.nombre,
    description: SITIO.descripcion,
    site: ctx.site!,
    customData: '<language>es-mx</language>',
    items: casos.slice(0, 50).map((c) => ({
      title: `${grupo(c)}: ${c.titulo}`,
      link: ruta(`/caso/${c.id}/`),
      description: `${fecha(c.fecha, c.prec, true)}. ${ESTADO[c.estado].nombre}. ${c.hechos}`,
    })),
  });
