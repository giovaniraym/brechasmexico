import type { APIContext } from 'astro';
import { casos, CONTEO, ESTADO, fecha, grupo, mayuscula, type Caso } from '../../../lib/datos';
import { png, tarjetaCaso } from '../../../lib/tarjeta';

export const getStaticPaths = () => casos.map((c) => ({ params: { id: c.id }, props: { c } }));

export async function GET({ props }: APIContext) {
  const { c } = props as { c: Caso };
  return png(
    await tarjetaCaso({
      entidad: grupo(c),
      titulo: c.titulo,
      estado: c.estado,
      sello: ESTADO[c.estado].nombre,
      fecha: mayuscula(fecha(c.fecha, c.prec, true)),
      nota: c.conteo.estado === 'cuenta' ? undefined : CONTEO[c.conteo.estado].nombre,
    }),
  );
}
