// Comprueba que cada artículo citado siga en la página del PDF que enlazamos.
// Necesita curl y pdftotext. Uso: npm run leyes
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const { LEYES } = await import('../src/data/leyes.ts');
const dir = mkdtempSync(join(tmpdir(), 'leyes-'));
let mal = 0;

for (const [id, l] of Object.entries(LEYES)) {
  const arts = Object.entries(l.paginas);
  if (!arts.length) continue;
  const pdf = join(dir, `${id}.pdf`);
  execFileSync('curl', ['-sSLf', '-m', '60', '-o', pdf, l.url]);
  execFileSync('pdftotext', ['-layout', pdf, `${pdf}.txt`]);
  const paginas = readFileSync(`${pdf}.txt`, 'utf8').split('\f');
  for (const [art, p] of arts) {
    const hay = paginas.findIndex((t) => new RegExp(`^\\s*Artículo ${art}\\.`, 'm').test(t)) + 1;
    if (hay !== p) {
      mal++;
      console.error(`${l.corto}, artículo ${art}: dice ${p}, está en ${hay || 'ninguna'}`);
    }
  }
  console.log(`${l.corto}: ${arts.length} artículos revisados`);
}

process.exit(mal ? 1 : 0);
