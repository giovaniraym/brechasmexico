// Los nombres que se pueden marcar en “¿Quién tiene tus datos?” y a qué casos les tocan. También lo usan las alertas.
/** Nombres de uso diario, por tipo. Cada uno junta los casos donde aparece. */
export const GRUPOS_DE_MARCAS: [string, [string, RegExp][]][] = [
  [
    'Gobierno',
    [
      ['SAT', /\bSAT\b/],
      ['IMSS', /\bIMSS\b/],
      ['INE', /\bINE\b/],
      ['ISSSTE', /ISSSTE/],
      ['Infonavit', /Infonavit/],
      ['SEP', /\bSEP\b/],
      ['CURP (RENAPO)', /RENAPO|^IMSS y otras/],
      ['CFE', /^CFE/],
      ['Pemex', /Pemex/],
      ['Llave CDMX', /Llave CDMX/],
    ],
  ],
  [
    'Bancos y seguros',
    [
      ['BBVA', /BBVA/],
      ['Banorte', /Banorte/],
      ['Santander', /Santander/],
      ['Banco Azteca', /Banco Azteca/],
      ['American Express', /American Express/],
      ['Buró de Crédito', /^Buró de Crédito/],
      ['Quálitas', /Quálitas/],
      ['Clip', /^Clip$/],
      ['Bitso', /Bitso/],
    ],
  ],
  [
    'Teléfono e internet',
    [
      ['Telcel', /Telcel/],
      ['Telmex', /Telmex/],
      ['Izzi', /Izzi/],
      ['Virgin Mobile', /Virgin/],
      ['Facebook', /Facebook/],
    ],
  ],
  [
    'Compras y viajes',
    [
      ['Mercado Libre', /Mercado Libre/],
      ['Coppel', /Coppel/],
      ['Ticketmaster', /Ticketmaster/],
      ['Volaris', /Volaris/],
      ['Aeroméxico', /Aeroméxico/],
    ],
  ],
  [
    'Escuela y salud',
    [
      ['UNAM', /UNAM/],
      ['Tec de Monterrey', /^Tecnológico de Monterrey/],
      ['Hospital Español', /Hospital Español/],
    ],
  ],
];

export const MARCAS = GRUPOS_DE_MARCAS.flatMap(([, l]) => l);
export const MARCADOS = ['SAT', 'IMSS', 'INE'];

type Suyas = (c: { entidad: string }) => string[];

/** Si a quien marcó `nombre` le toca un caso de `entidad`. Lo que no está en la lista de arriba se compara por institución. */
export function toca(nombre: string, entidad: string, suyas: Suyas): boolean {
  const marca = MARCAS.find(([k]) => k === nombre);
  if (marca) return marca[1].test(entidad);
  if (nombre === entidad) return true;
  const de = suyas({ entidad });
  return suyas({ entidad: nombre }).some((i) => de.includes(i));
}
