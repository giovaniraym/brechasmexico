// Revisa y envía los formularios. Si algo falla, deja el texto listo para copiar y no se pierde nada.
import { limpia, redacta, revisa, TRAMPA, type Tipo } from '../lib/formularios';

interface Turnstile {
  render(e: HTMLElement, o: Record<string, unknown>): string;
  getResponse(id: string): string | undefined;
  reset(id: string): void;
}

const f = document.querySelector<HTMLFormElement>('form.formulario')!;
const { tipo, clave, a } = f.dataset as { tipo: Tipo; clave?: string; a: string };
const enviado = document.querySelector<HTMLElement>('.enviado')!;
const uno = <T extends HTMLElement>(s: string) => f.querySelector<T>(s)!;

const estado = (t: string) => {
  uno('.estado').textContent = t;
};

const boton = uno<HTMLButtonElement>('button.boton');

const caso = f.elements.namedItem('caso') as HTMLSelectElement | null;
const pedido = new URLSearchParams(location.search).get('caso');
if (caso && pedido && [...caso.options].some((o) => o.value === pedido)) caso.value = pedido;

const turnstile = () => (window as unknown as { turnstile?: Turnstile }).turnstile;
let widget: string | undefined;
let pedida = false;

// La comprobación contra el spam es de Cloudflare. Se carga hasta que alguien empieza a escribir.
function carga() {
  if (!clave || pedida) return;
  pedida = true;
  const s = document.createElement('script');
  s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
  s.onload = () => {
    widget = turnstile()!.render(uno('.humano'), {
      sitekey: clave,
      action: tipo,
      language: 'es',
      size: 'flexible',
      theme: document.documentElement.dataset.theme,
    });
  };
  s.onerror = () => {
    pedida = false;
    s.remove();
  };
  document.head.append(s);
}

f.addEventListener('focusin', carga);
f.addEventListener('input', () => estado(''));

const cuenta = f.querySelector('[data-cuenta]');
const aviso = f.querySelector<HTMLTextAreaElement>('.papel textarea');

if (cuenta && aviso) {
  const n = new Intl.NumberFormat('es-MX');
  const di = () => {
    cuenta.textContent = n.format(aviso.value.length);
  };
  aviso.addEventListener('input', di);
  di();
}

/** El mensaje ocupa el lugar del formulario, que se queda vacío y escondido por si se manda otro. */
function listo() {
  f.reset();
  uno('.copia').hidden = true;
  estado('');
  if (cuenta) cuenta.textContent = '0';
  boton.disabled = false;
  if (widget) turnstile()?.reset(widget);
  f.hidden = true;
  enviado.replaceChildren(
    document.querySelector<HTMLTemplateElement>('#ya-enviado')!.content.cloneNode(true),
  );
  enviado.querySelector('button')!.addEventListener('click', () => {
    enviado.replaceChildren();
    f.hidden = false;
    f.scrollIntoView({ block: 'start' });
    f.querySelector<HTMLElement>('select, textarea')!.focus({ preventScroll: true });
  });
  enviado.focus({ preventScroll: true });
  // El formulario es más alto que el mensaje, así que al esconderse la página se recorre.
  enviado.scrollIntoView({ block: 'center', behavior: 'instant' });
}

function copia(texto: string) {
  uno<HTMLTextAreaElement>('.copia textarea').value = texto;
  uno('.copia').hidden = false;
}

f.addEventListener('submit', async (e) => {
  e.preventDefault();
  const crudo = Object.fromEntries(new FormData(f));
  const v = limpia(tipo, crudo);
  const mal = revisa(tipo, v);
  if (mal) return estado(mal);
  if (!clave) {
    copia(redacta(tipo, v));
    return estado('Aquí está tu texto. No se envió.');
  }
  carga();
  const prueba = widget && turnstile()?.getResponse(widget);
  if (!prueba) {
    return estado('Falta la comprobación contra el spam. Espera unos segundos e inténtalo otra vez.');
  }
  boton.disabled = true;
  estado('Enviando…');
  let error = 'No hubo conexión.';
  try {
    const r = await fetch(a, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...v, tipo, [TRAMPA]: crudo[TRAMPA], prueba_humana: prueba }),
    });
    if (r.ok) {
      listo();
      return;
    }
    error = ((await r.json().catch(() => ({}))) as { error?: string }).error ?? 'No se pudo enviar.';
  } catch {
    /* se queda el aviso de conexión */
  }
  boton.disabled = false;
  if (widget) turnstile()?.reset(widget);
  copia(redacta(tipo, v));
  estado(`${error} Tu texto sigue aquí para que lo copies.`);
});
