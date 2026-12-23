// Los casos, para las páginas que buscan y cuentan en el navegador.
import { ruta } from '../lib/ruta';
import { llano, type Breve } from '../lib/vistas';

export type Buscable = Breve & { texto: string };
export const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

// Se piden al llegar y no estorban el primer dibujo.
const carga: Promise<Buscable[]> = fetch(ruta('/lista.json'))
  .then((r) => {
    if (!r.ok) throw new Error(String(r.status));
    return r.json();
  })
  .then((l: Breve[]) =>
    l.map((c) => ({
      ...c,
      texto: llano([c.entidad, c.titulo, c.sector, ...c.datos, ...c.estados].join(' ')),
    })),
  );

export const conCasos = (f: (casos: Buscable[]) => void, aviso: string) =>
  carga.then(f, () => {
    $(aviso).textContent = 'No se pudieron cargar los casos. Recarga la página.';
  });
