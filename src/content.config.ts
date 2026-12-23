import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const enlace = z.string().regex(/^https?:\/\//);

export const collections = {
  blog: defineCollection({
    loader: glob({ pattern: '*.md', base: './src/content/blog' }),
    schema: z.object({
      titulo: z.string(),
      descripcion: z.string(),
      busqueda: z.string().optional(),
      grupo: z.enum(['dato', 'engano', 'defensa']),
      fecha: z.coerce.date(),
      imagen: z.string(),
      imagenAlt: z.string(),
      imagenAutor: z.string(),
      imagenFuente: enlace,
      imagenLicencia: z.string(),
      imagenLicenciaUrl: enlace.optional(),
      datos: z.array(z.string()).default([]),
      guia: z.string().optional(),
      relacionados: z.array(z.string()).default([]),
      fuentes: z.array(z.object({ t: z.string(), u: enlace })).default([]),
    }),
  }),
};
