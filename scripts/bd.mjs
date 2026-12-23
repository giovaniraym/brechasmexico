// La base de datos del registro, desde la terminal. Cómo se usa: npm run bd
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { fileURLToPath } from 'node:url';
import { ARCHIVOS, canonico, enArchivos, enFilas } from './piezas.mjs';

const RAIZ = fileURLToPath(new URL('../', import.meta.url));
const COMPLETOS = join(RAIZ, 'datos');
const EDITAR = join(RAIZ, 'editar');
const RESPALDOS = join(RAIZ, 'respaldos');
const ESTADO = join(COMPLETOS, '.estado.json');
const LOCAL = process.env.BD === 'local';
const DONDE = LOCAL ? 'la base de prueba de tu computadora' : 'la base de Cloudflare';
/** Con más bajas que estas, casi seguro es un error y no una corrección. */
const BAJAS = 5;

const AYUDA = `
  npm run bd crear                 Crea la base y sus tablas. Solo la primera vez
  npm run bd bajar                 Trae la base a la carpeta datos/
  npm run bd caso telcel-2026      Abre un caso en editar/. Si no existe, prepara uno nuevo
  npm run bd guardar "el motivo"   Revisa lo que cambiaste, lo enseña y lo guarda
  npm run bd historial             Los últimos cambios. Con un id, los de ese caso
  npm run bd respaldo              Guarda una copia completa en respaldos/
  npm run bd restaurar ARCHIVO     Regresa datos/ a como estaba en un respaldo

  Con "npm run bd:local" hace lo mismo en una base de prueba, sin tocar Cloudflare.
  Ahí también puedes cargar la muestra: npm run bd:local muestra
`;

class Alto extends Error {}

const alto = (m) => {
  throw new Alto(m);
};

function wrangler(...args) {
  if (args.includes('--remote') && readFileSync(CONFIG, 'utf8').includes(PENDIENTE)) {
    alto('Todavía no hay base en Cloudflare. Corre: npm run bd crear');
  }
  const r = spawnSync(process.execPath, [join(RAIZ, 'node_modules/wrangler/bin/wrangler.js'), ...args], {
    cwd: RAIZ,
    encoding: 'utf8',
    maxBuffer: 256e6,
    env: { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false' },
  });
  if (r.status !== 0) {
    const m = `${r.stdout}\n${r.stderr}`;
    if (/no such table/.test(m)) {
      alto(`${DONDE} todavía no tiene tablas. Corre: npm run bd${LOCAL ? ':local' : ''} crear`);
    }
    if (/La base cambió desde/.test(m)) {
      alto('Alguien guardó otra cosa mientras tanto. No se escribió nada. Corre: npm run bd bajar');
    }
    if (/not authenticated|CLOUDFLARE_API_TOKEN|Authentication error/i.test(m)) {
      alto('Falta entrar a tu cuenta. Corre: npx wrangler login');
    }
    if (/Couldn't find a D1 DB|database_id/i.test(m)) {
      alto('La base no está en wrangler.jsonc. Corre: npm run bd crear');
    }
    alto(`wrangler no pudo terminar:\n${m.trim()}`);
  }
  return r.stdout;
}

const D1 = ['d1', 'execute', 'BD', LOCAL ? '--local' : '--remote', '--json', '--yes'];

function consulta(sql) {
  const s = wrangler(...D1, '--command', sql);
  return JSON.parse(s.slice(s.search(/^\[/m))).map((r) => r.results);
}

function ejecuta(sql) {
  const dir = mkdtempSync(join(tmpdir(), 'brechas-'));
  const f = join(dir, 'cambios.sql');
  try {
    writeFileSync(f, sql);
    wrangler(...D1, '--file', f);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const enBase = () => {
  const [casos, piezas, [{ v }]] = consulta(
    'SELECT id, orden, ficha FROM casos; SELECT archivo, parte, clave, orden, valor FROM piezas; SELECT coalesce(max(id), 0) AS v FROM cambios',
  );
  return { casos, piezas, version: v };
};

const lee = (f) => {
  try {
    return JSON.parse(readFileSync(f, 'utf8'));
  } catch (e) {
    return alto(`No se pudo leer ${f}: ${e.message}`);
  }
};

function enDisco(DATOS = COMPLETOS) {
  if (!existsSync(join(DATOS, 'casos.json'))) {
    alto('No hay datos/casos.json. Corre primero: npm run bd bajar');
  }
  const datos = {};
  for (const a of ARCHIVOS) if (existsSync(join(DATOS, a))) datos[a] = lee(join(DATOS, a));
  const anexos = join(DATOS, 'anexos');
  if (existsSync(anexos)) {
    for (const a of readdirSync(anexos).sort()) {
      if (a.endsWith('.csv')) datos[`anexos/${a}`] = readFileSync(join(anexos, a), 'utf8');
    }
  }
  return datos;
}

const huella = (datos) => createHash('sha256').update(canonico(datos)).digest('hex');
const estado = () => (existsSync(ESTADO) ? lee(ESTADO) : undefined);

function escribe(datos, version) {
  for (const [a, v] of Object.entries(datos)) {
    // Los nombres vienen de la base: que ninguno escriba fuera de datos/.
    if (!ARCHIVOS.includes(a) && !/^anexos\/[\w-]+\.csv$/.test(a)) {
      alto(`La base trae un archivo con un nombre que no se esperaba: ${a}`);
    }
    const f = join(COMPLETOS, a);
    mkdirSync(dirname(f), { recursive: true });
    writeFileSync(`${f}.nuevo`, typeof v === 'string' ? v : `${JSON.stringify(v, null, 1)}\n`);
    renameSync(`${f}.nuevo`, f);
  }
  writeFileSync(ESTADO, `${JSON.stringify({ version, huella: huella(enDisco()), local: LOCAL })}\n`);
}

const sinGuardar = () => existsSync(join(COMPLETOS, 'casos.json')) && huella(enDisco()) !== estado()?.huella;

async function pregunta(q) {
  if (!process.stdin.isTTY) return '';
  const r = createInterface({ input: process.stdin, output: process.stdout });
  try {
    return (await r.question(q)).trim();
  } finally {
    r.close();
  }
}

const corto = (v) => {
  const s = typeof v === 'string' ? v : (JSON.stringify(v) ?? '(nada)');
  return s.length > 160 ? `${s.slice(0, 157)}...` : s;
};

/** Los campos que cambiaron entre dos versiones, con su ruta. */
function campos(a, b, ruta = '') {
  const esObj = (x) => typeof x === 'object' && x !== null && !Array.isArray(x);
  if (esObj(a) && esObj(b)) {
    return [...new Set([...Object.keys(a), ...Object.keys(b)])].flatMap((k) =>
      campos(a[k], b[k], ruta ? `${ruta}.${k}` : k),
    );
  }
  return canonico(a ?? null) === canonico(b ?? null)
    ? []
    : [`      ${ruta || 'valor'}: ${corto(a)}\n        ahora: ${corto(b)}`];
}

function compara(antes, ahora) {
  const de = (l, clave, valor) => new Map(l.map((x) => [clave(x), { fila: x, valor: valor(x) }]));
  const hace = (tabla, clave, valor) => {
    const a = de(antes[tabla], clave, valor);
    const b = de(ahora[tabla], clave, valor);
    return {
      altas: [...b].filter(([k]) => !a.has(k)).map(([k, x]) => [k, null, x]),
      cambios: [...b]
        .filter(
          ([k, x]) => a.has(k) && canonico(JSON.parse(a.get(k).valor)) !== canonico(JSON.parse(x.valor)),
        )
        .map(([k, x]) => [k, a.get(k), x]),
      bajas: [...a].filter(([k]) => !b.has(k)).map(([k, x]) => [k, x, null]),
      movidas: [...b]
        .filter(([k, x]) => a.has(k) && a.get(k).fila.orden !== x.fila.orden)
        .map(([, x]) => x.fila),
    };
  };
  return {
    casos: hace(
      'casos',
      (c) => c.id,
      (c) => c.ficha,
    ),
    piezas: hace(
      'piezas',
      (p) => [p.archivo, p.parte, p.clave].filter(Boolean).join(' › '),
      (p) => p.valor,
    ),
  };
}

async function revisa(datos) {
  // Las mismas reglas con las que compila la web.
  const e = await import('../src/lib/esquema.ts');
  const mal = [];
  for (const [archivo, esquema] of [
    ['casos.json', e.Registro],
    ['ingresos.json', e.Ingresos],
    ['respuestas.json', e.Respuesta.array()],
    ['cantidades.json', e.Cantidades],
  ]) {
    if (!datos[archivo]) continue;
    const r = esquema.safeParse(datos[archivo]);
    if (!r.success) {
      for (const i of r.error.issues.slice(0, 15)) {
        const [lista, n, ...resto] = i.path;
        const cual = datos[archivo]?.[lista]?.[n];
        mal.push(
          `${cual?.id ?? cual?.entidad ?? archivo}${cual ? `, ${resto.join('.')}` : ` ${i.path.join('.')}`}: ${i.message}`,
        );
      }
    }
  }
  const casos = datos['casos.json'].casos;
  const ids = new Set(casos.map((c) => c.id));
  for (const c of casos) {
    for (const id of [...(c.relacionados ?? []), ...(c.conteo?.en ? [c.conteo.en] : [])]) {
      if (!ids.has(id)) mal.push(`${c.id} apunta a un caso que no existe: ${id}`);
    }
    for (const k of ['entidad', 'titulo', 'hechos', 'alcance', 'respuesta']) {
      if (typeof c[k] !== 'string' || !c[k].trim()) mal.push(`${c.id}, ${k}: está vacío`);
    }
  }
  if (mal.length) alto(`Hay algo que corregir. No se guardó nada.\n  - ${mal.join('\n  - ')}`);
}

const hoy = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Mexico_City' });
const q = (s) => `'${String(s).replaceAll("'", "''")}'`;

const altaCaso = (f) =>
  `INSERT INTO casos (id, orden, ficha) VALUES (${q(f.id)}, ${f.orden}, ${q(f.ficha)});`;

const altaPieza = (f) =>
  `INSERT INTO piezas (archivo, parte, clave, orden, valor) VALUES (${q(f.archivo)}, ${q(f.parte)}, ${q(f.clave)}, ${f.orden}, ${q(f.valor)});`;

function respaldo(base, porque) {
  const [cambios] = consulta(
    'SELECT id, cuando, motivo, archivo, clave, antes, despues FROM cambios ORDER BY id',
  );
  mkdirSync(RESPALDOS, { recursive: true });
  const f = join(
    RESPALDOS,
    `${new Date().toISOString().slice(0, 19).replace('T', '-').replaceAll(':', '')}${LOCAL ? '-prueba' : ''}.json`,
  );
  writeFileSync(
    f,
    JSON.stringify({
      hecho: new Date().toISOString(),
      porque,
      version: base.version,
      casos: base.casos,
      piezas: base.piezas,
      cambios,
    }),
  );
  console.log(
    `Respaldo: respaldos/${f.split(/[\\/]/).at(-1)} (${base.casos.length} casos y ${cambios.length} cambios en el historial)`,
  );
}

const CONFIG = join(RAIZ, 'wrangler.jsonc');
const PENDIENTE = 'PON-AQUI-EL-ID';

const ORDENES = {
  crear() {
    if (LOCAL) {
      wrangler('d1', 'migrations', 'apply', 'BD', '--local');
      console.log('Listo: la base de prueba tiene sus tablas.');
      return;
    }
    const texto = readFileSync(CONFIG, 'utf8');
    if (texto.includes(PENDIENTE)) {
      const busca = () => {
        const s = wrangler('d1', 'list', '--json');
        return JSON.parse(s.slice(s.search(/^\[/m))).find((b) => b.name === 'brechas-mexico')?.uuid;
      };
      let id = busca();
      if (!id) {
        wrangler('d1', 'create', 'brechas-mexico');
        id = busca();
      }
      if (!/^[0-9a-f-]{36}$/.test(id ?? '')) {
        alto(
          'No se pudo leer el identificador de la base. Cópialo del panel de Cloudflare a wrangler.jsonc, en database_id.',
        );
      }
      writeFileSync(CONFIG, texto.replace(PENDIENTE, id));
      console.log('Base creada. Su identificador quedó en wrangler.jsonc');
    }
    wrangler('d1', 'migrations', 'apply', 'BD', '--remote');
    console.log(
      'Listo: la base tiene sus tablas. Para llenarla la primera vez: npm run bd guardar "Primera carga"',
    );
  },

  muestra() {
    if (!LOCAL) alto('La muestra solo se carga en la base de prueba: npm run bd:local muestra');
    if (enBase().casos.length) alto('La base de prueba ya tiene casos.');
    const { casos, piezas } = enFilas(enDisco(join(RAIZ, 'datos-muestra')));
    ejecuta(
      [
        `INSERT INTO sesion (id, motivo, version) VALUES (1, 'Muestra', 0);`,
        ...casos.map(altaCaso),
        ...piezas.map(altaPieza),
        'DELETE FROM sesion;',
      ].join('\n'),
    );
    console.log(`Listo: ${casos.length} casos de muestra en la base de prueba. Ahora corre: npm run probar`);
  },

  bajar() {
    if (sinGuardar()) {
      alto(
        'En datos/ hay cambios que no has guardado y se perderían.\nGuárdalos con "npm run bd guardar", o borra la carpeta datos/ si no los quieres.',
      );
    }
    const base = enBase();
    if (!base.casos.length) alto(`${DONDE} está vacía.`);
    escribe(enArchivos(base), base.version);
    console.log(`Listo: ${base.casos.length} casos de ${DONDE} en datos/`);
  },

  async caso(id) {
    if (!/^[a-z0-9-]+$/.test(id ?? '')) {
      alto('Escribe el id del caso, en minúsculas y con guiones: npm run bd caso telcel-2026');
    }
    const casos = enDisco()['casos.json'].casos;
    const c = casos.find((x) => x.id === id);
    const f = join(EDITAR, `${id}.json`);
    if (existsSync(f)) alto(`Ya lo tienes abierto en editar/${id}.json`);
    const no = 'Ninguna de las fuentes consultadas menciona una ';
    const nuevo = {
      id,
      fecha: hoy(),
      prec: 'dia',
      entidad: '',
      sector: '',
      tipo: 'empresa',
      estado: 'presunta',
      riesgo: 'sin-evaluar',
      personas: null,
      alcance: 'Alcance desconocido',
      titulo: '',
      hechos: '',
      datos: ['No precisado'],
      respuesta: 'No localizamos una respuesta pública de la entidad.',
      fuentes: [],
      ambito: 'sin-precisar',
      estados: [],
      contraste: 'una-fuente',
      confirmacion: {
        estado: 'sin-respuesta-localizada',
        nota: 'No localizamos una respuesta pública de la entidad.',
      },
      investigacion: {
        estado: 'no-localizada',
        autoridad: null,
        nota: `${no}investigación oficial.`,
        fuente: null,
      },
      sancion_estado: { estado: 'no-localizada', nota: `${no}sanción.`, fuente: null },
      aviso: {
        personas: {
          estado: 'no-localizado',
          parcial: false,
          nota: 'No localizamos un aviso directo a las personas afectadas.',
          fuente: null,
        },
        puntos: null,
        autoridad: {
          estado: 'no-localizado',
          clase: null,
          autoridad: null,
          nota: 'No localizamos un aviso a la autoridad.',
          fuente: null,
        },
        resolucion: null,
        negativa: null,
      },
      conteo: { estado: 'cuenta', en: null, nota: null },
      relacionados: [],
      unidad: null,
    };
    mkdirSync(EDITAR, { recursive: true });
    writeFileSync(f, `${JSON.stringify(c ?? nuevo, null, 2)}\n`);
    console.log(
      `${c ? 'Abierto' : 'Caso nuevo'}: editar/${id}.json\nCámbialo y luego corre: npm run bd guardar "por qué lo cambias"`,
    );
  },

  async guardar(...resto) {
    const datos = enDisco();
    const abiertos = existsSync(EDITAR) ? readdirSync(EDITAR).filter((f) => f.endsWith('.json')) : [];
    const r = datos['casos.json'];
    if (r.muestra) alto('datos/ trae la muestra, no el registro. No se guardó nada.');
    for (const f of abiertos) {
      const c = lee(join(EDITAR, f));
      if (c?.id !== f.slice(0, -5)) {
        alto(`editar/${f}: el id de adentro no coincide con el nombre del archivo.`);
      }
      const i = r.casos.findIndex((x) => x.id === c.id);
      if (i < 0) r.casos.unshift(c);
      else r.casos[i] = c;
    }
    const base = enBase();
    const e = estado();
    if (base.casos.length && (e?.version !== base.version || e.local !== LOCAL)) {
      alto(
        `${DONDE} cambió desde que la bajaste, o datos/ viene de otro lado. No se guardó nada.\nCopia aparte lo que cambiaste en datos/, borra esa carpeta, corre "npm run bd bajar" y vuelve a hacer el cambio. Lo que tengas en editar/ no se pierde.`,
      );
    }
    let d = compara(base, enFilas(datos));
    if (base.casos.length && ['altas', 'cambios', 'bajas'].some((k) => d.casos[k].length)) {
      r.actualizado = hoy();
      d = compara(base, enFilas(datos));
    }
    const grupos = [d.casos, d.piezas];
    const n = (k) => d.casos[k].length + d.piezas[k].length;
    if (!n('altas') && !n('cambios') && !n('bajas') && !n('movidas')) {
      console.log('No hay nada que guardar: datos/ y la base dicen lo mismo.');
      return;
    }
    await revisa(datos);

    const primera = !base.casos.length && !base.piezas.length;
    console.log(
      `\nVas a cambiar ${DONDE}: ${n('altas')} altas, ${n('cambios')} cambios y ${n('bajas')} bajas.`,
    );
    if (!primera) {
      for (const g of grupos) {
        for (const [k] of g.altas) console.log(`  + ${k}`);
        for (const [k, a, b] of g.cambios) {
          console.log(`  ~ ${k}\n${campos(JSON.parse(a.valor), JSON.parse(b.valor)).join('\n')}`);
        }
        for (const [k] of g.bajas) console.log(`  - ${k}`);
      }
    }
    const si = process.env.BD_SI === '1';
    if (
      n('bajas') > BAJAS &&
      process.env.BD_BORRAR !== '1' &&
      (await pregunta(
        `\nSe van a BORRAR ${n('bajas')} elementos. Si es lo que quieres, escribe BORRAR: `,
      )) !== 'BORRAR'
    ) {
      alto('No se guardó nada.');
    }
    const motivo =
      resto.join(' ').trim() || (await pregunta('\n¿Por qué lo cambias? Queda en el historial: '));
    if (!motivo) alto('Falta el motivo: npm run bd guardar "por qué lo cambias"');
    if (!si && !/^s[ií]?$/i.test(await pregunta(`\nMotivo: ${motivo}\n¿Guardar? (s/n): `))) {
      alto('No se guardó nada.');
    }

    if (!primera) respaldo(base, `Antes de: ${motivo}`);
    const sql = [`INSERT INTO sesion (id, motivo, version) VALUES (1, ${q(motivo)}, ${base.version});`];
    const donde = (f) => `archivo = ${q(f.archivo)} AND parte = ${q(f.parte)} AND clave = ${q(f.clave)}`;
    for (const [k] of d.casos.bajas) sql.push(`DELETE FROM casos WHERE id = ${q(k)};`);
    for (const [, x] of d.piezas.bajas) sql.push(`DELETE FROM piezas WHERE ${donde(x.fila)};`);
    for (const [, , { fila: f }] of d.casos.altas) sql.push(altaCaso(f));
    for (const [, , { fila: f }] of d.piezas.altas) sql.push(altaPieza(f));
    for (const [, , { fila: f }] of d.casos.cambios) {
      sql.push(`UPDATE casos SET ficha = ${q(f.ficha)} WHERE id = ${q(f.id)};`);
    }
    for (const [, , { fila: f }] of d.piezas.cambios) {
      sql.push(`UPDATE piezas SET valor = ${q(f.valor)} WHERE ${donde(f)};`);
    }
    for (const f of d.casos.movidas) sql.push(`UPDATE casos SET orden = ${f.orden} WHERE id = ${q(f.id)};`);
    for (const f of d.piezas.movidas) sql.push(`UPDATE piezas SET orden = ${f.orden} WHERE ${donde(f)};`);
    sql.push('DELETE FROM sesion;');
    ejecuta(sql.join('\n'));

    // Se vuelve a leer la base para no dar por bueno algo que no quedó.
    const queda = enBase();
    if (canonico(enArchivos(queda)) !== canonico(datos)) {
      alto('Se guardó, pero la base no quedó igual que datos/. Revisa con: npm run bd historial');
    }
    escribe(datos, queda.version);
    for (const f of abiertos) rmSync(join(EDITAR, f));
    console.log(
      `\nGuardado. La base tiene ${queda.casos.length} casos.${LOCAL ? '' : ' Para que se vea en la web, corre: npm run publicar'}`,
    );
  },

  historial(id) {
    const [l] = consulta(
      `SELECT id, cuando, motivo, archivo, clave, antes, despues FROM cambios ${id ? `WHERE clave = ${q(id)}` : ''} ORDER BY id DESC LIMIT 20`,
    );
    if (!l.length) console.log('No hay cambios.');
    for (const c of l) {
      console.log(
        `\n${new Date(c.cuando).toLocaleString('es-MX', { timeZone: 'America/Mexico_City', dateStyle: 'medium', timeStyle: 'short' })}  ${c.antes === null ? '+' : c.despues === null ? '-' : '~'} ${c.archivo} ${c.clave}\n    ${c.motivo}`,
      );
      if (c.antes !== null && c.despues !== null) {
        console.log(campos(JSON.parse(c.antes), JSON.parse(c.despues)).join('\n'));
      }
    }
  },

  respaldo() {
    respaldo(enBase(), 'A mano');
  },

  restaurar(archivo) {
    if (!archivo) {
      alto(
        `Di cuál: npm run bd restaurar respaldos/ARCHIVO.json\n${
          existsSync(RESPALDOS)
            ? readdirSync(RESPALDOS)
                .slice(-10)
                .map((f) => `  respaldos/${f}`)
                .join('\n')
            : ''
        }`,
      );
    }
    const r = lee(join(RAIZ, archivo));
    if (!r.casos?.length || !Array.isArray(r.piezas)) alto('Ese archivo no es un respaldo.');
    if (sinGuardar()) {
      alto('En datos/ hay cambios que no has guardado y se perderían. Guárdalos o borra la carpeta datos/.');
    }
    let base = enBase();
    // En una base nueva también regresa el historial.
    if (!base.version && !base.casos.length && r.cambios?.length) {
      const s = (v) => (v === null ? 'NULL' : q(v));
      ejecuta(
        r.cambios
          .map(
            (c) =>
              `INSERT INTO cambios (id, cuando, motivo, archivo, clave, antes, despues) VALUES (${Number(c.id)}, ${[c.cuando, c.motivo, c.archivo, c.clave, c.antes, c.despues].map(s).join(', ')});`,
          )
          .join('\n'),
      );
      base = enBase();
    }
    escribe(enArchivos(r), base.version);
    console.log(
      `datos/ quedó como en el respaldo del ${r.hecho.slice(0, 10)}, con ${r.casos.length} casos.\nLa base todavía no cambia. Para guardarlo: npm run bd guardar "Regresar al respaldo"`,
    );
  },
};

const [orden, ...args] = process.argv.slice(2);

try {
  if (!orden || !Object.hasOwn(ORDENES, orden)) {
    console.log(AYUDA);
    process.exitCode = orden ? 1 : 0;
  } else await ORDENES[orden](...args);
} catch (e) {
  if (!(e instanceof Alto)) throw e;
  console.error(`\n${e.message}`);
  process.exitCode = 1;
}
