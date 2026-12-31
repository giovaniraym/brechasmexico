// A quién le toca un caso y cómo se anota para avisarle. Los correos los envía el Worker: aquí nunca se leen.
import { agrupa } from '../src/lib/agrupa.ts';
import { toca } from '../src/lib/marcas.ts';
import { consulta, ejecuta, esSi, falta, LOCAL, pregunta, q } from './wrangler.mjs';

/** Qué aviso falta de un caso: el de caso nuevo, el de que se desmintió o ninguno. */
export function porAvisar(c) {
  const [l] = consulta('ALERTAS', `SELECT tipo FROM avisos WHERE caso = ${q(c.id)}`);
  const hecho = (t) => l.some((a) => a.tipo === t);
  if (c.estado === 'desmentida') {
    return hecho('nuevo') && !hecho('desmentido') ? 'desmentido' : undefined;
  }
  return hecho('nuevo') ? undefined : 'nuevo';
}

/** Cuántas personas marcaron la institución de ese caso. */
export function alcance(c, grupos = losGrupos()) {
  const [nombres] = consulta('ALERTAS', 'SELECT DISTINCT nombre FROM marcas');
  const suyos = nombres.map((m) => m.nombre).filter((n) => toca(n, c.entidad, agrupa(grupos)));
  if (!suyos.length) return 0;
  const [[r]] = consulta(
    'ALERTAS',
    `SELECT count(DISTINCT persona) AS n FROM marcas WHERE nombre IN (${suyos.map(q).join(', ')})`,
  );
  return r.n;
}

function losGrupos() {
  const [l] = consulta(
    'BD',
    "SELECT parte, clave, valor FROM piezas WHERE archivo = 'instituciones.json' AND clave <> '' ORDER BY orden",
  );
  const de = (parte) => l.filter((p) => p.parte === parte).map((p) => [p.clave, JSON.parse(p.valor)]);
  return {
    instituciones: de('instituciones').map(([, v]) => v),
    reparto: Object.fromEntries(de('reparto')),
    aparte: de('aparte').map(([, v]) => v),
  };
}

export function avisa(id, tipo) {
  ejecuta('ALERTAS', `INSERT OR IGNORE INTO avisos (caso, tipo) VALUES (${q(id)}, ${q(tipo)});`);
  console.log('Anotado. Los correos salen solos cuando el caso ya se vea en la web.');
}

const personas = (n) => `${n} ${n === 1 ? 'persona' : 'personas'}`;

/** Después de guardar: pregunta por cada caso nuevo y por los que se desmintieron. Las correcciones no se avisan. */
export async function preguntaAvisos(nuevos, desmentidos) {
  if ((!nuevos.length && !desmentidos.length) || (!LOCAL && falta('ALERTAS'))) return;
  const grupos = losGrupos();
  for (const c of [...nuevos, ...desmentidos]) {
    const tipo = porAvisar(c);
    const n = tipo ? alcance(c, grupos) : 0;
    if (!n) continue;
    // Sin una terminal delante no se puede preguntar. Se dice bien claro, para que el aviso no se quede sin mandar.
    if (!process.stdin.isTTY) {
      console.log(
        `\nFALTA AVISAR a ${personas(n)} que marcaron a ${c.entidad}. Todavía no se mandó nada. Para avisar: npm run alertas${LOCAL ? ':local' : ''} avisar ${c.id}`,
      );
      continue;
    }
    const que =
      tipo === 'desmentido'
        ? `Ya habías avisado de ${c.id}. ¿Avisar que se desmintió, a quienes lo recibieron?`
        : `¿Avisar por correo a ${personas(n)} que marcaron a ${c.entidad}?`;
    if (c.conteo.estado === 'sin-datos') console.log('\nOjo: no consta que salieran datos personales.');
    if (esSi(await pregunta(`\n${que} (s/n): `))) avisa(c.id, tipo);
  }
}
