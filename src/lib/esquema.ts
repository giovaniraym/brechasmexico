// La forma de los datos y sus reglas. Aquí no se lee ningún archivo, para que también sirva fuera del sitio.
import { z } from 'astro/zod';
import { CONTORNOS } from '../data/mapa.ts';

const dia = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const enlace = z.string().regex(/^https?:\/\//);
export const precision = z.enum(['dia', 'mes', 'anio']);
const aviso = z.enum(['consta', 'no-localizado', 'fuente-dice-que-no']);

export const Caso = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  fecha: dia,
  prec: precision,
  entidad: z.string().min(1),
  sector: z.string(),
  tipo: z.enum(['empresa', 'organismo', 'partido']),
  estado: z.enum(['confirmada', 'documentada', 'presunta', 'disputada', 'desmentida']),
  riesgo: z.enum(['muy-alto', 'alto', 'medio', 'bajo', 'sin-evaluar']),
  /** Si entra en las cifras y, si no, por qué. `en` es el caso que ya lo cuenta. */
  conteo: z.object({
    estado: z.enum(['cuenta', 'sin-datos', 'fuera-mexico', 'contenido']),
    en: z.string().nullable(),
    nota: z.string().nullable(),
  }),
  /** Casos que se traslapan con este. */
  relacionados: z.array(z.string()),
  personas: z.number().nullable(),
  /** Qué cuenta `personas`: gente o registros, que pueden repetir a la misma persona. */
  unidad: z.enum(['personas', 'registros']).nullable(),
  alcance: z.string(),
  titulo: z.string(),
  hechos: z.string(),
  datos: z.array(z.string()).min(1),
  respuesta: z.string(),
  fuentes: z.array(enlace).min(1),
  ambito: z.enum(['estatal', 'nacional', 'sin-precisar']),
  ambito_nota: z.string().optional(),
  estados: z.array(z.string().refine((e) => CONTORNOS.some(([n]) => n === e), 'No es un estado del mapa')),
  contraste: z.enum(['varias-fuentes', 'fuente-primaria', 'misma-origen', 'una-fuente']),
  confirmacion: z.object({
    estado: z.enum(['entidad', 'autoridad', 'negada', 'sin-respuesta-localizada']),
    nota: z.string(),
  }),
  investigacion: z.object({
    estado: z.enum(['abierta', 'concluida', 'denuncia', 'no-localizada']),
    autoridad: z.string().nullable(),
    nota: z.string(),
    fuente: enlace.nullable(),
  }),
  sancion_estado: z.object({
    estado: z.enum(['multa', 'infraccion', 'anulada', 'sin-sancion-segun-fuente', 'no-localizada']),
    nota: z.string(),
    fuente: enlace.nullable(),
  }),
  aviso: z.object({
    personas: z.object({ estado: aviso, parcial: z.boolean(), nota: z.string(), fuente: enlace.nullable() }),
    puntos: z
      .object({
        que_paso: aviso,
        que_datos: aviso,
        que_hacer: aviso,
        que_corrigio: aviso,
        donde_informarse: aviso,
      })
      .nullable(),
    autoridad: z.object({
      estado: aviso,
      clase: z.enum(['datos-personales', 'otra']).nullable(),
      autoridad: z.string().nullable(),
      nota: z.string(),
      fuente: enlace.nullable(),
    }),
    resolucion: z.object({ autoridad: z.string(), nota: z.string() }).nullable(),
    negativa: z
      .object({
        explica: aviso,
        nota: z.string(),
        verificacion_independiente: aviso,
        tercero: z.string().nullable(),
      })
      .nullable(),
  }),
  proveedor: z.string().optional(),
  plazo: z.object({ desde: dia, hasta: dia, que: z.string() }).optional(),
  legal: z.object({ estado: z.string(), detalle: z.string(), fuente: enlace.optional() }).optional(),
  sancion: z
    .object({
      autoridad: z.string(),
      tipo: z.string(),
      importe: z.number().nullable(),
      aprox: z.boolean().optional(),
      fecha: dia,
      precFecha: precision.optional(),
      nota: z.string(),
      verificada: z.boolean().optional(),
    })
    .optional(),
});

export const Registro = z.object({
  /** Solo lo trae la muestra del repositorio. Con ella el sitio avisa que no es el registro y no se puede publicar. */
  muestra: z.boolean().default(false),
  actualizado: dia,
  casos: z.array(Caso),
  /** Cuántos anuncios de atacantes se revisaron. */
  reclamos: z.number(),
  /** Los anuncios que nadie ha confirmado ni desmentido. No son casos y no entran en ninguna cifra. */
  supuestos: z.array(
    z.object({
      fecha: dia,
      entidad: z.string(),
      estado: z.literal('sin-confirmar'),
      grupo: z.string().nullable(),
      dice: z.string().nullable(),
      fuente: enlace,
    }),
  ),
});

export type Registro = z.infer<typeof Registro>;

/** Lo que maneja al año cada entidad. No es su ganancia ni su gasto en ciberseguridad, y las cifras no se suman. */
const Cifra = z.object({
  titular: z.string(),
  tipo: z.enum(['ingresos', 'presupuesto', 'subsidio público', 'financiamiento público']),
  monto: z.number().positive(),
  moneda: z.enum(['MXN', 'USD', 'TWD', 'JPY']),
  anio: z.string(),
  alcance: z.string(),
  calidad: z.enum(['publicada', 'auditada', 'aprobado', 'preliminar', 'estimada', 'proyecto']),
  fuente: z.string(),
  url: enlace,
  nota: z.string(),
  area_informatica: z
    .object({
      monto: z.number().positive(),
      moneda: z.literal('MXN'),
      anio: z.string(),
      url: enlace,
      nota: z.string(),
    })
    .optional(),
});

export type Cifra = z.infer<typeof Cifra>;

export const Ingresos = z.object({
  actualizado: dia,
  entidades: z.array(
    z.object({
      entidad: z.string(),
      tipo: z.string(),
      casos: z.array(z.string()).min(1),
      cifras: z.array(Cifra).min(1),
    }),
  ),
  sin_dato: z.array(
    z.object({ entidad: z.string(), tipo: z.string(), casos: z.array(z.string()).min(1), razon: z.string() }),
  ),
});

/** Respuestas que manda la propia entidad. Se publican completas después de comprobar quién escribe. */
export const Respuesta = z.object({
  caso: z.string(),
  fecha: dia,
  firma: z.string().min(1),
  texto: z.string().min(1),
  comprobada: z.string().min(1),
  enlace: enlace.optional(),
});

export type Caso = z.infer<typeof Caso>;
export type Estado = Caso['estado'];
export type Riesgo = Caso['riesgo'];

/** Cuántos registros tiene un caso cuando no trae `personas` pero su fuente sí da una cuenta en `alcance`. Quedan fuera archivos, gigabytes,
    mensajes, registros que no son de personas y cifras que no dicen qué parte es de México. */
export const Cantidades = z.record(
  z.string(),
  z.object({ n: z.number(), unidad: z.enum(['personas', 'registros']), nota: z.string().optional() }),
);

/** El caso con esa cifra puesta, si le faltaba. */
export function conCantidad<T extends Pick<Caso, 'id' | 'personas' | 'unidad'>>(
  c: T,
  cantidades: z.infer<typeof Cantidades>,
): T {
  const x = cantidades[c.id];
  return x && c.personas === null ? { ...c, personas: x.n, unidad: x.unidad } : c;
}
