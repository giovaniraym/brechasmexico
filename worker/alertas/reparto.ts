// Lo que corre cada 15 minutos: borra lo vencido, ve a quién le toca cada caso nuevo y envía lo que quepa hoy.
import { SITIO } from '../../src/config.ts';
import { agrupa, type Institucion } from '../../src/lib/agrupa.ts';
import { correoAviso, correoConfirmar, HORAS, type EnCorreo } from '../../src/lib/alertas.ts';
import { guiasDe } from '../../src/lib/guias.ts';
import { toca } from '../../src/lib/marcas.ts';
import { ahora, aparta, hace, prepara, regresa, todos, type EntornoAlertas, type Listo } from './base.ts';
import { envia, type Resultado } from './envio.ts';

/** Correos de cada tipo por vuelta. El plan gratis de Cloudflare limita cuánto puede hacer cada una. */
const POR_VUELTA = 8;
/** Después de tantos rechazos de la misma dirección, ese aviso se deja. */
const INTENTOS = 3;

type Ficha = Omit<EnCorreo, 'guias'>;
type Tipo = 'nuevo' | 'desmentido';

export async function reparte(env: EntornoAlertas): Promise<void> {
  const l = await prepara(env);
  if (!l) return;
  await todos(l.base, 'DELETE FROM pedidos WHERE enviado < ?', hace(HORAS));
  await forma(l);
  const faltan = await todos<{ huella: string }>(
    l.base,
    'SELECT huella FROM pedidos WHERE enviado IS NULL ORDER BY creado LIMIT ?',
    POR_VUELTA,
  );
  for (const { huella } of faltan) if (!(await sigue(mandaConfirmar(l, huella)))) break;
  await avisa(l);
}
/** Con el límite del día o con Resend caído, no tiene caso intentar el siguiente. */
const sigue = async (r: Promise<Resultado | undefined>) => !['tope', 'luego'].includes((await r) ?? '');

/** Envía el correo para confirmar, si falta. */
export async function mandaConfirmar(l: Listo, huella: string): Promise<Resultado | undefined> {
  const { base, llaves } = l;
  const [falta] = await todos(base, 'SELECT 1 FROM pedidos WHERE huella = ? AND enviado IS NULL', huella);
  if (!falta) return undefined;
  if (!(await aparta(base, 'confirmaciones'))) return 'tope';
  // Se marca antes de enviar para que no salga dos veces. Si falla, se quita la marca.
  const [p] = await todos<{ id: string; correo: string; nombres: string; enviado: string }>(
    base,
    'UPDATE pedidos SET enviado = ? WHERE huella = ? AND enviado IS NULL RETURNING id, correo, nombres, enviado',
    ahora(),
    huella,
  );
  let r: Resultado | undefined;
  if (p) {
    const ficha = await llaves.ficha('confirmar', p.id);
    r = await envia(l.env, {
      ...correoConfirmar(JSON.parse(p.nombres) as string[], `${SITIO.url}/alertas/#confirmar=${ficha}`),
      para: await llaves.descifra(p.correo, p.id),
      unica: `confirmar-${p.id}-${p.enviado.slice(0, 10)}`,
    });
    if (r === 'mal') await todos(base, 'DELETE FROM pedidos WHERE id = ?', p.id);
    else if (r !== 'enviado') await todos(base, 'UPDATE pedidos SET enviado = NULL WHERE id = ?', p.id);
  }
  if (r !== 'enviado') await regresa(base, 'confirmaciones');
  return r;
}

const casosDe = async (l: Listo, ids: string[]) =>
  new Map(
    (
      await todos<{ ficha: string }>(
        l.registro,
        'SELECT ficha FROM casos WHERE id IN (SELECT value FROM json_each(?))',
        JSON.stringify(ids),
      )
    ).map((f) => {
      const c = JSON.parse(f.ficha) as Ficha;
      return [c.id, c];
    }),
  );

/** El mismo criterio con el que la web junta los casos de una institución. */
async function suyas({ registro }: Listo) {
  const piezas = await todos<{ parte: string; clave: string; valor: string }>(
    registro,
    "SELECT parte, clave, valor FROM piezas WHERE archivo = 'instituciones.json' ORDER BY orden",
  );
  const de = <T>(parte: string) =>
    piezas
      .filter((p) => p.parte === parte && p.clave !== '')
      .map((p) => [p.clave, JSON.parse(p.valor) as T] as const);
  return agrupa({
    instituciones: de<Institucion>('instituciones').map(([, v]) => v),
    reparto: Object.fromEntries(de<string[]>('reparto')),
    aparte: de<string>('aparte').map(([, v]) => v),
  });
}

/** La página del caso ya está en la web y dice lo mismo que la base. Antes de eso, el correo llevaría a un error. */
async function publicado(c: Ficha): Promise<boolean> {
  try {
    const r = await fetch(`${SITIO.url}/caso/${c.id}/`);
    return r.ok && (await r.text()).includes(`data-estado="${c.estado}"`);
  } catch {
    return false;
  }
}

/** Pasa cada aviso pendiente a la cola de quienes marcaron esa institución. */
async function forma(l: Listo): Promise<void> {
  const { base } = l;
  // Al azar, para que unos casos que nunca lleguen a la web no dejen esperando a los demás.
  const avisos = await todos<{ caso: string; tipo: Tipo }>(
    base,
    'SELECT caso, tipo FROM avisos WHERE repartido IS NULL ORDER BY random() LIMIT ?',
    POR_VUELTA,
  );
  if (!avisos.length) return;
  const casos = await casosDe(
    l,
    avisos.map((a) => a.caso),
  );
  const nombres = (await todos<{ nombre: string }>(base, 'SELECT DISTINCT nombre FROM marcas')).map(
    (m) => m.nombre,
  );
  const de = await suyas(l);
  for (const { caso, tipo } of avisos) {
    const c = casos.get(caso);
    if (!c || (!l.env.ALERTAS_PRUEBA && !(await publicado(c)))) continue;
    const suyos = JSON.stringify(nombres.filter((n) => toca(n, c.entidad, de)));
    const cuando = ahora();
    const alaCola = `INSERT OR IGNORE INTO envios (persona, caso, tipo, desde)
      SELECT DISTINCT persona, ?, ?, ? FROM marcas WHERE nombre IN (SELECT value FROM json_each(?))`;
    const marca = base
      .prepare('UPDATE avisos SET repartido = ? WHERE caso = ? AND tipo = ?')
      .bind(cuando, caso, tipo);
    if (tipo === 'nuevo') {
      await base.batch([base.prepare(alaCola).bind(caso, tipo, cuando, suyos), marca]);
      continue;
    }
    // La aclaración es solo para quien recibió el primer aviso. A quien no le ha llegado, ya no se le manda ninguno.
    await base.batch([
      base
        .prepare(
          `${alaCola} AND persona IN (SELECT id FROM personas WHERE confirmada <= (SELECT repartido FROM avisos WHERE caso = ? AND tipo = 'nuevo'))
           AND persona NOT IN (SELECT persona FROM envios WHERE caso = ? AND tipo = 'nuevo')`,
        )
        .bind(caso, tipo, cuando, suyos, caso, caso),
      base.prepare("DELETE FROM envios WHERE caso = ? AND tipo = 'nuevo'").bind(caso),
      marca,
    ]);
  }
}

const breve = (c: Ficha): EnCorreo => {
  const datos = c.datos.filter((d) => d !== 'No precisado');
  return { ...c, datos, guias: guiasDe({ datos }) };
};

/** Envía la cola, de lo más viejo a lo más nuevo. Cada persona recibe un solo correo con todos sus casos. */
async function avisa(l: Listo): Promise<void> {
  const { base, llaves } = l;
  const cola = await todos<{ id: string; correo: string; nombres: string; casos: string; intentos: number }>(
    base,
    `SELECT p.id, p.correo, (SELECT json_group_array(nombre) FROM marcas WHERE persona = p.id) AS nombres,
       json_group_array(e.caso) AS casos, max(e.intentos) AS intentos
     FROM envios e JOIN personas p ON p.id = e.persona GROUP BY p.id ORDER BY min(e.desde), p.id LIMIT ?`,
    POR_VUELTA,
  );
  if (!cola.length) return;
  const ids = (p: { casos: string }) => [...new Set(JSON.parse(p.casos) as string[])].sort();
  const casos = await casosDe(l, [...new Set(cola.flatMap(ids))]);
  const de = await suyas(l);
  for (const p of cola) {
    const fuera = () =>
      todos(
        base,
        'DELETE FROM envios WHERE persona = ? AND caso IN (SELECT value FROM json_each(?))',
        p.id,
        JSON.stringify(ids(p)),
      );
    const marcados = JSON.parse(p.nombres) as string[];
    const leToca = (c: Ficha) => marcados.filter((n) => toca(n, c.entidad, de));
    // Entre que entró a la cola y ahora, pudo quitar ese nombre o borrarse el caso.
    const suyos = ids(p)
      .flatMap((id) => casos.get(id) ?? [])
      .filter((c) => leToca(c).length);
    if (!suyos.length) {
      await fuera();
      continue;
    }
    if (!(await aparta(base, 'avisos'))) return;
    const ficha = await llaves.ficha('persona', p.id);
    const r = await envia(l.env, {
      ...correoAviso(suyos.map(breve), [...new Set(suyos.flatMap(leToca))], {
        cambiar: `${SITIO.url}/alertas/#cambiar=${ficha}`,
        baja: `${SITIO.url}/alertas/#baja=${ficha}`,
      }),
      para: await llaves.descifra(p.correo, p.id),
      unica: `aviso-${await llaves.huella(`${p.id} ${suyos.map((c) => `${c.id}:${c.estado}`).join(' ')}`)}`,
      baja: `${SITIO.api}/api/alertas/baja/${ficha}`,
    });
    if (r !== 'enviado') await regresa(base, 'avisos');
    if (r === 'enviado' || (r === 'mal' && p.intentos + 1 >= INTENTOS)) await fuera();
    else if (r === 'mal') {
      await todos(base, 'UPDATE envios SET intentos = intentos + 1 WHERE persona = ?', p.id);
    } else return;
  }
}
