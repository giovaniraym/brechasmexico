// Lo que la página de un caso resalta: la cifra y los pasos que siguieron.
import { fecha, type Caso } from './datos';

const CIFRA =
  /^((?:Más de|Al menos|Cerca de|Unos|Unas|Hasta|Casi) )?(\d[\d,.]*\d|\d)( (?:millones|millón|mil|TB|GB|MB)\b)?(?: de(?= ))?[,; ]*(.*)$/;

/** Separa "Más de 28,000 policías, según el medio" en la cifra y lo demás. */
export function cifra(alcance: string) {
  const m = alcance.match(CIFRA);
  return m && { antes: m[1]?.trim(), n: `${m[2]}${m[3] ?? ''}`, que: m[4]! };
}

export interface Paso {
  t: string;
  que: string;
  nota?: string;
  como: 'si' | 'no' | 'vacio' | 'inicio';
}

/** Qué ha pasado desde que se conoció. Lo que no localizamos queda vacío. */
export function pasos(c: Caso): Paso[] {
  const { personas } = c.aviso;
  const INV = { abierta: 'Abierta', concluida: 'Concluida', denuncia: 'Hay una denuncia' };
  const SAN = {
    multa: 'Hubo multa',
    infraccion: 'Infracción, sin multa',
    anulada: 'Quedó sin efectos',
    'sin-sancion-segun-fuente': 'No hubo, según la fuente',
  };
  const vacio = (t: string, que: string): Paso => ({ t, que, como: 'vacio' });
  const i = c.investigacion,
    s = c.sancion_estado;
  return [
    { t: 'Se conoció', que: fecha(c.fecha, c.prec), como: 'inicio' },
    personas.estado === 'no-localizado'
      ? vacio('Aviso a las personas', 'No lo localizamos')
      : {
          t: 'Aviso a las personas',
          que:
            personas.estado !== 'consta'
              ? 'No hubo, según la fuente'
              : personas.parcial
                ? 'Sí, a una parte'
                : 'Sí les avisaron',
          nota: personas.nota,
          como: personas.estado === 'consta' ? 'si' : 'no',
        },
    i.estado === 'no-localizada'
      ? vacio('Investigación', 'No la localizamos')
      : { t: 'Investigación', que: INV[i.estado], nota: i.nota, como: 'si' },
    s.estado === 'no-localizada'
      ? {
          ...vacio('Sanción', 'No la localizamos'),
          ...(!s.nota.startsWith('Ninguna de las fuentes') && { nota: s.nota }),
        }
      : {
          t: 'Sanción',
          que: SAN[s.estado],
          nota: s.nota,
          como: s.estado === 'multa' || s.estado === 'infraccion' ? 'si' : 'no',
        },
  ];
}
