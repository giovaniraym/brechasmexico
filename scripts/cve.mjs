// Cuenta las fallas de seguridad (CVE) publicadas cada mes y las de cada tecnología, y las guarda en src/data/cve.json.
// Lee los archivos anuales de la NVD (unos 250 MB) y el catálogo de fallas explotadas de CISA. Adaptado de brechas.es.
// Uso: npm run cve [carpeta con los archivos ya descargados]
import {
  createReadStream,
  createWriteStream,
  existsSync,
  mkdirSync,
  renameSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import { createGunzip } from 'node:zlib';
import * as prettier from 'prettier';
import { TECNOLOGIAS } from '../src/data/tecnologias.ts';

const DESTINO = fileURLToPath(new URL('../src/data/cve.json', import.meta.url));
const NVD = 'https://nvd.nist.gov/feeds/json/cve/2.0/nvdcve-2.0-';
const CISA = 'https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json';
/** Desde este año se cuenta por mes. El primer archivo de la NVD, el de 2002, trae también lo anterior. */
const DESDE = 2000;

const hoy = new Date().toISOString().slice(0, 10);
const carpeta = process.argv[2] ?? join(tmpdir(), `brechas-nvd-${hoy}`);
mkdirSync(carpeta, { recursive: true });

async function pide(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url} responde ${r.status}`);
  return r;
}

/** Lo afectado, como “marca producto”, según quien avisó de la falla y según la clasificación de la NVD. */
function afectados(cve) {
  const pares = new Set();
  const agrega = (marca, producto) => pares.add(`${marca} ${producto}`.toLowerCase().replaceAll('_', ' '));
  for (const { affectedData } of cve.affected ?? []) {
    for (const { vendor, product } of affectedData ?? []) agrega(vendor, product);
  }
  for (const { nodes } of cve.configurations ?? []) {
    for (const { cpeMatch } of nodes) {
      for (const { vulnerable, criteria } of cpeMatch) {
        // Si no es “vulnerable”, solo es donde corre el que tiene la falla.
        if (!vulnerable) continue;
        const partes = criteria.split(/(?<!\\):/);
        agrega(partes[3], partes[4]);
        if (partes[10] === 'wordpress') agrega('wordpress', 'plugin');
      }
    }
  }
  return [...pares];
}

// node:readline no sirve: también corta en U+2028, que aparece dentro de algunos textos.
async function* lineasDe(archivo) {
  let resto = '';
  for await (const trozo of createReadStream(archivo).pipe(createGunzip()).setEncoding('utf8')) {
    const lineas = (resto + trozo).split(/\r?\n/);
    resto = lineas.pop();
    yield* lineas;
  }
  yield resto;
}

/** Cada archivo llega a 700 MB: se lee por líneas y en memoria solo queda una falla a la vez. */
async function lee(archivo, cuenta) {
  let registro;
  let dia = '';
  let leidas = 0;
  let total = 0;
  for await (const linea of lineasDe(archivo)) {
    if (!registro) {
      if (linea.startsWith('  "totalResults"')) total = Number(linea.match(/\d+/)[0]);
      if (linea.startsWith('  "timestamp"')) dia = linea.match(/\d{4}-\d\d-\d\d/)[0];
      if (linea.startsWith('  "vulnerabilities"')) registro = ['{'];
    } else if (linea === '  }, {' || linea.startsWith('  } ]')) {
      cuenta(JSON.parse(`${registro.join('\n')}}`).cve, dia);
      leidas++;
      registro = ['{'];
    } else registro.push(linea);
  }
  if (!dia || !leidas || leidas !== total) {
    throw new Error(`${archivo}: se leyeron ${leidas} fallas de ${total}. ¿Cambió el formato?`);
  }
  return dia;
}

const ultimo = Number(hoy.slice(0, 4));
const archivos = Array.from({ length: ultimo - 2001 }, (_, i) => 2002 + i);
const ruta = (a) => join(carpeta, `${a}.gz`);
const pendientes = archivos.filter((a) => !existsSync(ruta(a)));
await Promise.all(
  Array.from({ length: 4 }, async () => {
    for (let a; (a = pendientes.shift());) {
      // Con otro nombre hasta terminar, para no tomar por buena una descarga a medias.
      await pipeline(
        Readable.fromWeb((await pide(`${NVD}${a}.json.gz`)).body),
        createWriteStream(`${ruta(a)}.parte`),
      );
      renameSync(`${ruta(a)}.parte`, ruta(a));
    }
  }),
);

const porDia = new Map();
const porTecnologia = TECNOLOGIAS.map(() => []);
const vistas = new Set();
let armado = '';

for (const a of archivos) {
  const dia = await lee(ruta(a), (cve) => {
    if (cve.vulnStatus === 'Rejected' || vistas.has(cve.id)) return;
    vistas.add(cve.id);
    const publicada = cve.published.slice(0, 10);
    porDia.set(publicada, (porDia.get(publicada) ?? 0) + 1);
    const lista = afectados(cve);
    TECNOLOGIAS.forEach((t, i) => {
      if (t.origen?.includes(cve.sourceIdentifier) || lista.some((p) => t.patron.test(p))) {
        porTecnologia[i].push(publicada);
      }
    });
  });
  // La NVD no vuelve a armar los años sin cambios, así que vale la fecha más reciente.
  if (dia > armado) armado = dia;
}

// Los archivos se arman de madrugada, así que ese día está a medias: se cuenta hasta el anterior.
const corte = new Date(Date.parse(armado) - 864e5).toISOString().slice(0, 10);
const anio = corte.slice(0, 4);
const deEsteAnio = (dia) => dia.startsWith(anio) && dia <= corte;

const porMes = {};
for (let a = DESDE; a <= Number(anio); a++) {
  porMes[a] = Array(a === Number(anio) ? Number(corte.slice(5, 7)) : 12).fill(0);
}
for (const [dia, n] of porDia) {
  if (dia <= corte && dia >= String(DESDE)) porMes[dia.slice(0, 4)][Number(dia.slice(5, 7)) - 1] += n;
}

const catalogo = await (await pide(CISA)).json();
const esDe = (t, v) => t.patron.test(`${v.vendorProject} ${v.product}`.toLowerCase());
const explotadas = catalogo.vulnerabilities.filter((v) => v.dateAdded.startsWith(anio));

const datos = {
  corte,
  corteCisa: catalogo.dateReleased.slice(0, 10),
  porMes,
  explotadas: explotadas.length,
  tecnologias: Object.fromEntries(
    TECNOLOGIAS.map((t, i) => [
      t.id,
      {
        fallas: porTecnologia[i].filter(deEsteAnio).length,
        explotadas: explotadas.filter((v) => esDe(t, v)).length,
      },
    ]),
  ),
  recientes: catalogo.vulnerabilities
    .toSorted((a, b) => b.dateAdded.localeCompare(a.dateAdded))
    .flatMap((v) => {
      const t = TECNOLOGIAS.find((x) => esDe(x, v));
      return t ? [{ id: v.cveID, tecnologia: t.id, producto: v.product, fecha: v.dateAdded }] : [];
    })
    .slice(0, 8),
};

const estilo = await prettier.resolveConfig(DESTINO);
writeFileSync(DESTINO, await prettier.format(JSON.stringify(datos), { ...estilo, filepath: DESTINO }));
const suma = porMes[anio].reduce((s, n) => s + n, 0);
console.log(`${suma} fallas publicadas en ${anio}, al ${corte}. CISA agregó ${datos.explotadas} explotadas.`);
console.table(datos.tecnologias);
