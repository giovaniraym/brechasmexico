import { getCollection, type CollectionEntry } from 'astro:content';
import type { ImageMetadata } from 'astro';
import { GUIAS } from '../data/textos';
import { tiposDeDato } from './datos';
import { ruta } from './ruta';

export type Entrada = CollectionEntry<'blog'>;

export const GRUPOS_BLOG: Record<Entrada['data']['grupo'], string> = {
  dato: 'Qué hacen con cada dato',
  engano: 'Los engaños',
  defensa: 'Cómo protegerte',
};

/** Cuánto se tarda en leer, a 200 palabras por minuto. */
export const minutos = (e: Entrada) => Math.max(1, Math.round((e.body ?? '').split(/\s+/).length / 200));

const fotos = import.meta.glob<{ default: ImageMetadata }>('../assets/blog/*.{jpg,jpeg,png,webp}', {
  eager: true,
});

export function foto(e: Entrada): ImageMetadata {
  const n = e.data.imagen.split('/').at(-1)!;
  const f = fotos[`../assets/blog/${n}`];
  if (!f) throw new Error(`Falta la imagen ${n} del blog ${e.id}`);
  return f.default;
}

/** Los que van primero y con foto en el índice. El primero es la página central. */
const DESTACADOS = [
  'que-pueden-hacer-con-mis-datos-personales',
  'que-pueden-hacer-con-mi-curp',
  'que-pueden-hacer-con-mi-numero-de-telefono',
  'me-llamaron-y-saben-mi-nombre',
  'extorsion-telefonica-que-hacer',
  'enganar-a-tu-familia-con-tus-datos',
  'como-saber-si-mis-datos-fueron-filtrados',
  'robo-de-identidad-que-hacer',
  'denunciar-robo-de-identidad',
];

const lugar = (e: Entrada) => DESTACADOS.indexOf(e.id) + 1 || DESTACADOS.length + 1;

/** Todos los textos: los destacados y luego del más reciente al más antiguo. Se detiene si uno apunta a algo que no existe. */
export async function entradas() {
  const l = await getCollection('blog');
  const datos = new Set(tiposDeDato.map(([d]) => d));
  for (const e of l) {
    for (const r of e.data.relacionados) {
      if (!l.some((x) => x.id === r)) {
        throw new Error(`El blog ${e.id} se relaciona con uno que no existe: ${r}`);
      }
    }
    for (const d of e.data.datos) {
      if (!datos.has(d)) throw new Error(`El blog ${e.id} menciona un dato que no está en los casos: ${d}`);
    }
    if (e.data.guia && !GUIAS[e.data.guia]) {
      throw new Error(`El blog ${e.id} pide una guía que no existe: ${e.data.guia}`);
    }
  }
  return l.sort((a, b) => lugar(a) - lugar(b) || +b.data.fecha - +a.data.fecha || a.id.localeCompare(b.id));
}

/** Los enlaces internos de los textos se escriben desde la raíz. */
export const conBase = (html: string) =>
  html.replace(/(href|src)="\/(?!\/)/g, (_, k: string) => `${k}="${ruta('/')}`);
