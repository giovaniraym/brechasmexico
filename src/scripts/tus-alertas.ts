// Confirmar, cambiar la lista o darse de baja, según el enlace del correo.
import { TOPE } from '../lib/alertas';
import { muro } from '../lib/quienes';
import { une } from '../lib/vistas';

const caja = document.querySelector<HTMLElement>('#tus-alertas')!;
const uno = <T extends HTMLElement>(s: string) => caja.querySelector<T>(s)!;
const paso = (p: string) => {
  for (const d of caja.querySelectorAll<HTMLElement>('[data-paso]')) d.hidden = d.dataset.paso !== p;
};
const [, accion, enlace] = location.hash.match(/^#(confirmar|cambiar|baja)=([\w-]+)$/) ?? [];
/** La del enlace. Al confirmar, el servidor da otra que sirve para cambiar la lista. */
let ficha = enlace;
const marcados = new Set<string>();

async function pide(
  que: string,
  mas: object = {},
): Promise<{ nombres: string[]; ficha?: string } | undefined> {
  const r = await fetch(`${caja.dataset.a}/${que}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ficha, ...mas }),
  }).catch(() => undefined);
  if (r?.ok) return r.json();
  paso(r && r.status < 500 ? 'vencido' : 'falla');
}
function lista(nombres: string[]) {
  marcados.clear();
  for (const n of nombres) marcados.add(n);
  uno('[data-lista]').replaceChildren(
    ...nombres.map((n) => Object.assign(document.createElement('span'), { textContent: n })),
  );
  uno('[data-une]').textContent = une(nombres);
  uno('#muro').innerHTML = muro(nombres);
}
const HACE: Record<string, () => Promise<void>> = {
  async ver() {
    const r = await pide('ver');
    if (r) {
      lista(r.nombres);
      paso('cambiar');
    }
  },
  async confirmar() {
    const r = await pide('confirmar');
    if (r) {
      ficha = r.ficha ?? ficha;
      lista(r.nombres);
      paso('activas');
    }
  },
  async cambiar() {
    const e = uno('.guardar .estado');
    if (!marcados.size) {
      e.textContent = 'Marca al menos uno, o date de baja aquí abajo.';
      return;
    }
    if (marcados.size > TOPE) {
      e.textContent = `Son ${TOPE} como máximo.`;
      return;
    }
    if (await pide('cambiar', { nombres: [...marcados] })) e.textContent = 'Guardado.';
  },
  async baja() {
    if (await pide('baja')) paso('baja');
  },
};
caja.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button');
  if (b?.dataset.k) {
    const si = !marcados.has(b.dataset.k);
    if (si) marcados.add(b.dataset.k);
    else marcados.delete(b.dataset.k);
    b.setAttribute('aria-pressed', String(si));
    uno('.guardar .estado').textContent = '';
  } else if (b?.dataset.hace) {
    b.disabled = true;
    HACE[b.dataset.hace]!().finally(() => {
      b.disabled = false;
    });
  }
});
if (!ficha) paso('vencido');
// La baja no pide otro clic. Confirmar sí: hay filtros de correo que abren los enlaces solos.
else if (accion === 'baja') HACE.baja!();
else {
  pide('ver').then((r) => {
    if (r) {
      lista(r.nombres);
      paso(accion!);
    }
  });
}
