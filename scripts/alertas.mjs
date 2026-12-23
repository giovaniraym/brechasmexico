// Las alertas por correo, desde la terminal. Cómo se usa: npm run alertas
import { randomBytes } from 'node:crypto';
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { avisa, alcance, porAvisar } from './avisos.mjs';
import {
  alto,
  consulta,
  corre,
  creaBase,
  esSi,
  LOCAL,
  pregunta,
  RAIZ,
  secreto,
  secretos,
} from './wrangler.mjs';

const AYUDA = `
  npm run alertas crear               Crea la base de las alertas y sus tablas. Solo la primera vez
  npm run alertas llave               Crea la clave que cifra los correos y la guarda en Cloudflare. Solo una vez
  npm run alertas estado              Cuántas personas hay, qué falta enviar y cuántos correos salieron
  npm run alertas avisar telcel-2026  Avisa de un caso que ya está guardado

  Con "npm run alertas:local" hace lo mismo en una base de prueba, sin tocar Cloudflare.
`;

const n = (x, uno, varios) => `${x} ${x === 1 ? uno : varios}`;

await corre(
  {
    crear() {
      creaBase('ALERTAS');
      console.log(
        `Listo: la base de las alertas tiene sus tablas. Ahora: npm run alertas${LOCAL ? ':local' : ''} llave`,
      );
    },

    llave() {
      const valor = randomBytes(32).toString('base64');
      if (LOCAL) {
        const f = join(RAIZ, '.dev.vars');
        if (!existsSync(f)) alto('Primero copia .dev.vars.example como .dev.vars');
        if (/^ALERTAS_LLAVE=./m.test(readFileSync(f, 'utf8'))) alto('.dev.vars ya tiene una clave.');
        appendFileSync(f, `\nALERTAS_LLAVE=${valor}\n`);
        console.log('Listo: la clave de prueba quedó en .dev.vars');
        return;
      }
      if (secretos().includes('ALERTAS_LLAVE')) {
        alto('Ya hay una clave y no se cambió. Con otra, los correos guardados no se podrían leer.');
      }
      secreto('ALERTAS_LLAVE', valor);
      console.log(
        'Listo: la clave quedó como secreto del Worker. No está en ningún archivo ni se puede volver a ver.',
      );
    },

    estado() {
      const [[p], marcas, [c], avisos, dias] = consulta(
        'ALERTAS',
        `SELECT (SELECT count(*) FROM personas) AS personas, (SELECT count(*) FROM pedidos) AS pedidos, (SELECT count(*) FROM pedidos WHERE enviado IS NULL) AS espera;
         SELECT nombre, count(*) AS n FROM marcas GROUP BY nombre ORDER BY n DESC, nombre LIMIT 10;
         SELECT count(DISTINCT persona) AS personas FROM envios;
         SELECT caso FROM avisos WHERE repartido IS NULL ORDER BY creado;
         SELECT dia, confirmaciones, avisos FROM dias ORDER BY dia DESC LIMIT 7`,
      );
      console.log(`\n${n(p.personas, 'persona con alertas', 'personas con alertas')}`);
      console.log(`${n(p.pedidos, 'correo sin confirmar', 'correos sin confirmar')}, ${p.espera} en espera`);
      console.log(`${n(c.personas, 'persona espera', 'personas esperan')} un aviso`);
      if (avisos.length) console.log(`Esperan a verse en la web: ${avisos.map((a) => a.caso).join(', ')}`);
      if (marcas.length) {
        console.log(`\nLo más marcado\n${marcas.map((m) => `  ${m.n}  ${m.nombre}`).join('\n')}`);
      }
      if (dias.length) {
        console.log(
          `\nCorreos por día\n${dias.map((d) => `  ${d.dia}  ${d.confirmaciones} para confirmar y ${d.avisos} avisos`).join('\n')}`,
        );
      }
    },

    async avisar(id) {
      if (!/^[a-z0-9-]+$/.test(id ?? '')) alto('Escribe el id del caso: npm run alertas avisar telcel-2026');
      const [[c]] = consulta('BD', `SELECT ficha FROM casos WHERE id = '${id}'`);
      if (!c) alto(`No hay un caso ${id} en la base.`);
      const caso = JSON.parse(c.ficha);
      const tipo = porAvisar(caso);
      if (!tipo) alto('De este caso ya se avisó.');
      const cuantas = alcance(caso);
      if (!cuantas) {
        console.log('Nadie ha marcado esa institución. No hay a quién avisar.');
        return;
      }
      const texto = tipo === 'desmentido' ? 'que se desmintió' : 'este caso';
      const si = await pregunta(
        `\n${caso.titulo}\n¿Avisar ${texto} a ${n(cuantas, 'persona', 'personas')}? (s/n): `,
      );
      if (!esSi(si)) alto('No se avisó a nadie.');
      avisa(caso.id, tipo);
    },
  },
  AYUDA,
);
