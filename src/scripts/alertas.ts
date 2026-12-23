// Pedir las alertas. Nada sale del navegador hasta que alguien escribe su correo y toca “Avisarme”.
import { esCorreo, TOPE } from '../lib/alertas';
import { TRAMPA } from '../lib/formularios';
import { esc, une } from '../lib/vistas';

interface Turnstile {
  render(e: HTMLElement, o: Record<string, unknown>): string;
  getResponse(id: string): string | undefined;
  reset(id: string): void;
}
const caja = document.querySelector<HTMLElement>('#alertas');
let nombres: string[] = [];
/** Los que están marcados ahora. */
export function avisaDe(l: string[]) {
  nombres = l;
  if (!caja) return;
  caja.querySelector('#avisar-de')!.innerHTML = !l.length
    ? 'Marca arriba al menos un nombre.'
    : l.length > TOPE
      ? `Marcaste ${l.length}. Podemos avisarte de ${TOPE} como máximo.`
      : `Te escribimos solo cuando registremos uno de <b>${esc(une(l))}</b>.`;
  caja.querySelector<HTMLButtonElement>('.pide button')!.disabled = !l.length || l.length > TOPE;
}
if (caja) {
  const f = caja.querySelector('form')!;
  const ya = caja.querySelector<HTMLElement>('.ya')!;
  const correo = f.querySelector<HTMLInputElement>('input[type=email]')!;
  const boton = f.querySelector<HTMLButtonElement>('.pide button')!;
  const estado = (t: string) => {
    f.querySelector('.estado')!.textContent = t;
  };
  const turnstile = () => (window as unknown as { turnstile?: Turnstile }).turnstile;
  let widget: string | undefined;
  let pedida = false;
  function carga() {
    if (pedida) return;
    pedida = true;
    const s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    s.onload = () => {
      widget = turnstile()!.render(f.querySelector<HTMLElement>('.humano')!, {
        sitekey: f.dataset.clave,
        action: 'alertas',
        language: 'es',
        size: 'flexible',
        appearance: 'interaction-only',
        theme: document.documentElement.dataset.theme,
      });
    };
    s.onerror = () => {
      pedida = false;
      s.remove();
    };
    document.head.append(s);
  }
  correo.addEventListener('focus', carga);
  correo.addEventListener('input', () => estado(''));
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const x = correo.value.trim();
    if (!esCorreo(x)) {
      estado('Revisa el correo.');
      correo.focus();
      return;
    }
    boton.disabled = true;
    estado('Enviando…');
    carga();
    // La comprobación contra el spam puede tardar un poco, sobre todo si el navegador llenó el correo solo.
    let prueba: string | undefined;
    for (let i = 0; i < 50 && !(prueba = widget && turnstile()?.getResponse(widget)); i++) {
      await new Promise((r) => {
        setTimeout(r, 200);
      });
    }
    if (!prueba) {
      boton.disabled = false;
      return estado('Falta la comprobación contra el spam. Inténtalo otra vez.');
    }
    let error = 'No hubo conexión. Inténtalo otra vez.';
    try {
      const trampa = (f.elements.namedItem(TRAMPA) as HTMLInputElement).value;
      const r = await fetch(f.dataset.a!, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ correo: x, nombres, [TRAMPA]: trampa, prueba_humana: prueba }),
      });
      if (r.ok) {
        estado('');
        const { tarde } = (await r.json().catch(() => ({}))) as { tarde?: boolean };
        ya.querySelector('[data-a-quien]')!.textContent = x;
        ya.querySelector<HTMLElement>('[data-tarde]')!.hidden = !tarde;
        f.reset();
        f.hidden = true;
        ya.hidden = false;
        ya.focus({ preventScroll: true });
        return;
      }
      error = ((await r.json().catch(() => ({}))) as { error?: string }).error ?? 'No se pudo enviar.';
    } catch {
      /* se queda el aviso de conexión */
    } finally {
      boton.disabled = false;
      if (widget) turnstile()?.reset(widget);
    }
    estado(error);
  });
  ya.querySelector('button')!.addEventListener('click', () => {
    ya.hidden = true;
    f.hidden = false;
    correo.focus();
  });
}
