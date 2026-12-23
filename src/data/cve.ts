// Fallas de seguridad publicadas en el mundo, con su número oficial (CVE).
// Conteo propio en la NVD del NIST, por fecha de publicación y sin las rechazadas.
// Para actualizarlo: https://services.nvd.nist.gov/rest/json/cves/2.0?noRejected&pubStartDate=…&pubEndDate=…
import { cita } from './leyes';

export const CORTE = '2026-12-22';

/** Por mes, de enero a diciembre. El último mes llega hasta CORTE. */
export const POR_MES: Record<string, number[]> = {
  '2000': [68, 86, 57, 79, 110, 119, 74, 3, 3, 135, 73, 212],
  '2001': [130, 117, 105, 17, 105, 211, 190, 205, 135, 142, 61, 258],
  '2002': [25, 15, 104, 45, 148, 102, 137, 255, 68, 314, 74, 869],
  '2003': [36, 48, 119, 135, 80, 129, 48, 205, 35, 92, 93, 507],
  '2004': [65, 91, 141, 107, 68, 52, 101, 240, 90, 101, 172, 1223],
  '2005': [320, 105, 164, 125, 1254, 242, 288, 322, 309, 283, 504, 1016],
  '2006': [381, 448, 543, 575, 583, 629, 529, 538, 550, 546, 507, 779],
  '2007': [594, 534, 704, 627, 565, 563, 571, 522, 434, 546, 421, 435],
  '2008': [497, 524, 506, 454, 383, 435, 517, 367, 449, 524, 448, 528],
  '2009': [466, 685, 553, 567, 364, 450, 446, 527, 574, 352, 308, 440],
  '2010': [319, 308, 513, 500, 418, 490, 343, 380, 297, 434, 278, 359],
  '2011': [396, 377, 355, 312, 295, 294, 307, 294, 387, 484, 309, 340],
  '2012': [314, 343, 403, 228, 425, 405, 536, 735, 655, 553, 436, 255],
  '2013': [439, 405, 430, 438, 356, 360, 470, 374, 454, 583, 394, 484],
  '2014': [558, 431, 544, 672, 550, 445, 653, 401, 1146, 1413, 501, 614],
  '2015': [713, 486, 453, 538, 410, 495, 635, 619, 493, 726, 361, 565],
  '2016': [669, 380, 330, 653, 612, 510, 709, 409, 595, 679, 386, 517],
  '2017': [1083, 1041, 1300, 1570, 1010, 1033, 1268, 1540, 1227, 1399, 1066, 1105],
  '2018': [1273, 1325, 1337, 1667, 1162, 1783, 2167, 1013, 1169, 1468, 983, 1163],
  '2019': [1212, 838, 1182, 1533, 1316, 1254, 1618, 2001, 1531, 1566, 1677, 1577],
  '2020': [1656, 1394, 1754, 2187, 1017, 1786, 1417, 1155, 1593, 1563, 1271, 1529],
  '2021': [1524, 1456, 1446, 1818, 1473, 1712, 1582, 2085, 1902, 1701, 1508, 1942],
  '2022': [2016, 1942, 2058, 2046, 2021, 2279, 1969, 2317, 2197, 1849, 1958, 2421],
  '2023': [2337, 2122, 2516, 2330, 2418, 2384, 2305, 2477, 2148, 2680, 2449, 2650],
  '2024': [2594, 2778, 3309, 3621, 4999, 3078, 3113, 2896, 2514, 3564, 4056, 3431],
  '2025': [4275, 3673, 3998, 4034, 3980, 3681, 3776, 3628, 4321, 4273, 3020, 5490],
  '2026': [4302, 4616, 6233, 5809, 6936, 7941, 9769, 12254, 14923, 17042, 17228, 17254],
};

export const TOTALES = Object.entries(POR_MES).map(([a, l]) => [a, l.reduce((s, n) => s + n, 0)] as const);
export const MESES = Object.values(POR_MES).flat();
const [anioCorte, mesCorte, diaCorte] = CORTE.split('-').map(Number) as [number, number, number];

/** Una cuenta nuestra: el último mes completo, si sigue al ritmo de sus primeros días. */
export const MES_ESTIMADO = Math.round(
  (MESES.at(-1)! / diaCorte) * new Date(Date.UTC(anioCorte, mesCorte, 0)).getUTCDate(),
);

/** También nuestra: el ritmo del 1 de octubre a CORTE durante todo 2027. */
export const A_ESTE_RITMO = Math.round((MESES.slice(-3).reduce((s, n) => s + n, 0) / (61 + diaCorte)) * 365);

const POLITICA =
  'https://biblioteca.semarnat.gob.mx/janium/Documentos/Ciga/agenda/DOFsr/Politica_de_Ciberseguridad_APF.pdf';

const politica = (p: number) => `[Política de Ciberseguridad, página ${p}](${POLITICA}#page=${p})`;

export interface Practica {
  t: string;
  por: string;
  sello: 'Ya es ley' | 'Ya obliga al gobierno federal' | 'Propuesta';
  dice: string;
}

export const PRACTICAS: Practica[] = [
  {
    t: 'Guarda solo los datos que necesitas',
    por: 'Lo que ya borraste no se puede filtrar.',
    sello: 'Ya es ley',
    dice: `Empresas y gobierno deben suprimirlos cuando dejan de ser necesarios. ${cita('federal', 10)}, y ${cita('general', 17)}.`,
  },
  {
    t: 'Ten una lista de tus datos y tus sistemas',
    por: 'Sin ella no sabes qué te falta proteger.',
    sello: 'Ya es ley',
    dice: `${cita('general', 27)}, para instituciones públicas. ${cita('reglamento', 61)}, para empresas.`,
  },
  {
    t: 'Haz auditorías y deja que alguien de fuera intente entrar',
    por: 'Mejor que la falla la encuentre quien trabaja para ti.',
    sello: 'Ya es ley',
    dice: `El ${cita('reglamento', 61)}, les pide a las empresas considerar revisiones o auditorías. Al gobierno federal se las prevé la ${politica(39)}. Que sean externas y cada año lo proponemos nosotros.`,
  },
  {
    t: 'Corrige primero lo que ya se está atacando',
    por: 'No todas las fallas urgen igual.',
    sello: 'Ya obliga al gobierno federal',
    dice: `La política pone como ejemplo 15 días para las críticas. ${politica(27)}.`,
  },
  {
    t: 'Pide un segundo código para entrar',
    por: 'Así una contraseña robada no basta.',
    sello: 'Ya obliga al gobierno federal',
    dice: `En trámites y sistemas críticos. ${politica(31)}.`,
  },
  {
    t: 'Ten respaldos desconectados y practica recuperarlos',
    por: 'Un respaldo que nunca probaste puede fallar el día que lo necesitas.',
    sello: 'Ya obliga al gobierno federal',
    dice: `${politica(25)}.`,
  },
  {
    t: 'Publica cuántas fallas encontraste y cuántas corregiste',
    por: 'Sin detalles que le sirvan a un atacante.',
    sello: 'Propuesta',
    dice: 'No localizamos un registro público en México que lo diga.',
  },
  {
    t: 'Di dónde reportarte una falla',
    por: 'Y no persigas a quien avisa de buena fe.',
    sello: 'Propuesta',
    dice: `La política federal solo pide promover la divulgación responsable. ${politica(41)}.`,
  },
];
