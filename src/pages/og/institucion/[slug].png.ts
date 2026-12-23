import type { APIContext } from 'astro';
import { instituciones, noConsta, type Ficha } from '../../../lib/instituciones';
import { reparto } from '../../../lib/piezas';
import { png, tarjetaInstitucion } from '../../../lib/tarjeta';

export const getStaticPaths = () => instituciones.map((i) => ({ params: { slug: i.slug }, props: { i } }));

export async function GET({ props }: APIContext) {
  const { i } = props as { i: Ficha };
  return png(
    await tarjetaInstitucion({
      nombre: i.nombre,
      n: i.casos.length,
      partes: reparto(i.casos),
      nota: noConsta(i),
    }),
  );
}
