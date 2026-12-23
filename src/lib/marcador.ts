// Lo que la portada y las páginas toman del registro al compilar.
import { conEnlaces, CONTEO, datosDe, guiasDe, porAclarar, recientes, type Caso } from './datos';
import { llano, pal, vago, type Breve } from './vistas';

export const breve = (c: Caso): Breve => ({
  id: c.id,
  fecha: c.fecha,
  prec: c.prec,
  entidad: c.entidad,
  titulo: c.titulo,
  sector: c.sector,
  tipo: c.tipo,
  estado: c.estado,
  estados: c.estados,
  datos: datosDe(c),
  guias: guiasDe(c),
  riesgo: c.riesgo,
  ...(c.conteo.estado !== 'cuenta' && { fuera: CONTEO[c.conteo.estado].nombre }),
});

export const breves = recientes.map(breve);

/** Los casos y los ataques por aclarar, del más reciente al más antiguo. */
export const enLista = [...recientes, ...porAclarar]
  .sort((a, b) => b.fecha.localeCompare(a.fecha))
  .map(breve);

/** Los datos que no se cambian como una contraseña. */
const FIJOS = ['CURP', 'NSS', 'Identificación oficial', 'Biométricos'];
const fijos = recientes.filter((c) => c.datos.some((d) => FIJOS.includes(d)));

export const barra = {
  total: recientes.length,
  si: fijos.filter((c) => !vago(c)).length,
  sin: fijos.filter((c) => c.estado === 'presunta').length,
  disputa: fijos.filter((c) => c.estado === 'disputada').length,
  todos: fijos.length,
};

export const infracciones = recientes.filter((c) => c.sancion_estado.estado === 'infraccion').length;
export const multas = recientes.filter((c) => c.sancion_estado.estado === 'multa').length;
export const porEstado = new Map<string, number>();
for (const c of recientes) for (const e of c.estados) porEstado.set(e, (porEstado.get(e) ?? 0) + 1);

const TERMINOS: [RegExp, string][] = [
  [/autoridad que le toca|autoridad de datos|la autoridad,/i, 'autoridades'],
  [/de forma significativa/i, 'significativa'],
  [/sin dilación|de forma inmediata/i, 'dilacion'],
  [/\bno localizamos/i, 'localizamos'],
  [/\bINAI\b/, 'inai'],
  [/\bReglamento\b/, 'reglamento'],
  [/\binfracción\b/i, 'infraccion'],
];

/** Escapa el texto, pone sus enlaces y liga la primera vez de cada término a su explicación, nunca dentro de otro enlace. */
export const explica = (t: string, sin = '') =>
  TERMINOS.filter(([, id]) => id !== sin).reduce((h, [r, id]) => {
    let ya = false;
    let dentro = 0;
    return h
      .split(/(<[^>]+>)/)
      .map((x) => {
        if (x.startsWith('<')) {
          if (/^<a\b/.test(x)) dentro++;
          else if (x === '</a>') dentro--;
          return x;
        }
        return ya || dentro
          ? x
          : x.replace(r, (m) => {
              ya = true;
              return m.endsWith(',') ? `${pal(m.slice(0, -1), id)},` : pal(m, id);
            });
      })
      .join('');
  }, conEnlaces(t));

/** Las palabras de todo lo que cuenta un caso, sin repetir, para buscar en él. */
export const buscable = (c: Caso) =>
  [
    ...new Set(
      llano(
        [
          c.entidad,
          c.titulo,
          c.hechos,
          c.alcance,
          c.respuesta,
          c.proveedor ?? '',
          c.sector,
          c.fecha.slice(0, 4),
          ...c.datos,
          ...c.estados,
        ].join(' '),
      ).split(/[^\p{L}\p{N}.]+/u),
    ),
  ].join(' ');
