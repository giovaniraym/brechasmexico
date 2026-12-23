// Fallas de seguridad publicadas en el mundo, con su número oficial (CVE).
// Conteo propio en la NVD del NIST, por fecha de publicación y sin las rechazadas.
// Para actualizarlo: npm run cve
import datos from './cve.json';
import { cita } from './leyes';

export const CORTE = datos.corte;

/** Por mes, de enero a diciembre. El último mes llega hasta CORTE. */
export const POR_MES: Record<string, number[]> = datos.porMes;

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
