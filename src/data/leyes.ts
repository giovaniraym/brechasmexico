// Textos oficiales y cómo citarlos. Solo Cámara de Diputados, Diario Oficial y sitios de gobierno.
// `paginas` es la página del PDF donde empieza cada artículo. Si cambia el PDF, corre `node scripts/leyes.mjs`.
// Cotejado con los textos vigentes el 21 de diciembre de 2026.
const D = 'https://www.diputados.gob.mx/LeyesBiblio';

export const LEYES = {
  general: {
    corto: 'Ley general',
    nombre: 'Ley General de Protección de Datos Personales en Posesión de Sujetos Obligados',
    quien: 'Gobierno, partidos y otras instituciones públicas.',
    texto: 'Última reforma, 14 de noviembre de 2025. Cámara de Diputados.',
    url: `${D}/pdf/LGPDPPSO.pdf`,
    paginas: {
      3: 2,
      17: 6,
      27: 8,
      53: 13,
      122: 30,
      31: 9,
      32: 9,
      33: 10,
      34: 10,
      35: 10,
      38: 10,
      45: 11,
      95: 24,
      116: 28,
      118: 29,
      132: 31,
      133: 32,
      134: 32,
      135: 32,
    },
  },
  federal: {
    corto: 'Ley federal',
    nombre: 'Ley Federal de Protección de Datos Personales en Posesión de los Particulares',
    quien: 'Empresas y otros particulares.',
    texto: 'Última reforma, 14 de noviembre de 2025. Cámara de Diputados.',
    url: `${D}/pdf/LFPDPPP.pdf`,
    paginas: {
      1: 1,
      2: 2,
      10: 5,
      18: 6,
      19: 6,
      22: 7,
      31: 8,
      40: 11,
      52: 14,
      53: 14,
      54: 14,
      55: 15,
      57: 15,
      58: 15,
      59: 16,
    },
  },
  reglamento: {
    corto: 'Reglamento',
    nombre: 'Reglamento de la Ley Federal de Protección de Datos Personales en Posesión de los Particulares',
    quien: 'Empresas. Es de 2011, y la Cámara de Diputados lo mantiene como vigente.',
    texto: 'Publicado el 21 de diciembre de 2011. Cámara de Diputados.',
    url: `${D}/regley/Reg_LFPDPPP.pdf`,
    paginas: { 61: 16, 63: 17, 64: 18, 65: 18, 66: 18, 129: 32, 131: 32, 132: 33 },
  },
  lineamientos: {
    corto: 'Lineamientos',
    nombre: 'Lineamientos Generales de Protección de Datos Personales para el Sector Público',
    quien:
      'Gobierno federal y partidos. Los emitió el INAI, que ya no existe. No localizamos una norma que los derogue, pero tampoco pruebas de que la autoridad los aplique.',
    texto: 'Última reforma, 14 de junio de 2024. Copia de la Auditoría Superior de la Federación.',
    url: 'https://www.asf.gob.mx/uploads/2301_Proteccion_de_Datos/LGPDPSP_2024.pdf',
    paginas: { 3: 1, 66: 17, 67: 17, 68: 18 },
  },
  transparencia: {
    corto: 'Ley de Transparencia',
    nombre: 'Ley General de Transparencia y Acceso a la Información Pública',
    quien: 'Gobierno, partidos y otras instituciones públicas.',
    texto: 'Cámara de Diputados.',
    url: `${D}/pdf/LGTAIP.pdf`,
    paginas: { 65: 17 },
  },
  bancos: {
    corto: 'Reglas para bancos',
    nombre: 'Disposiciones de carácter general aplicables a las instituciones de crédito',
    quien: 'Bancos.',
    texto:
      'Resolución de noviembre de 2018 que añadió el artículo 168 Bis 16. Diario Oficial de la Federación.',
    url: 'https://sidof.segob.gob.mx/notas/docFuente/5544804',
    paginas: {},
  },
  buros: {
    corto: 'Ley de burós de crédito',
    nombre: 'Ley para Regular las Sociedades de Información Crediticia',
    quien: 'Burós de crédito.',
    texto: 'Cámara de Diputados.',
    url: `${D}/pdf/LRSIC.pdf`,
    paginas: { 41: 22 },
  },
  industrial: {
    corto: 'Ley de propiedad industrial',
    nombre: 'Ley Federal de Protección a la Propiedad Industrial',
    quien: 'La reforma conocida como “Ley Antimemes”.',
    texto: 'Última reforma, 13 de noviembre de 2026. Cámara de Diputados.',
    url: `${D}/pdf/LFPPI.pdf`,
    paginas: { '403 Bis': 105, '406 Ter': 106 },
  },
} as const;

export type Ley = keyof typeof LEYES;

/** Enlace al texto oficial, en la página del artículo. */
export function enlaceLey(ley: Ley, art: string | number) {
  const l = LEYES[ley];
  if (ley === 'bancos') return l.url;
  const p = (l.paginas as Record<string, number>)[art];
  if (!p) throw new Error(`Falta la página del artículo ${art} (${l.corto}) en src/data/leyes.ts`);
  return `${l.url}#page=${p}`;
}

/** "[artículo 34](…)" para los textos que pasan por conEnlaces. */
export const art = (ley: Ley, n: string | number, texto = `artículo ${n}`) =>
  `[${texto}](${enlaceLey(ley, n)})`;

/** "[Ley general, artículo 34](…)" */
export const cita = (ley: Ley, n: string | number) => art(ley, n, `${LEYES[ley].corto}, artículo ${n}`);
