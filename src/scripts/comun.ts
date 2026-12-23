import './anima';
// En todas las páginas: el modo oscuro, las palabras con explicación y los botones de copiar.
const raiz = document.documentElement;
const tema = document.querySelector<HTMLButtonElement>('#tema')!;
const pinta = () => tema.setAttribute('aria-checked', String(raiz.dataset.theme === 'dark'));
pinta();
tema.addEventListener('click', () => {
  raiz.dataset.theme = raiz.dataset.theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('tema', raiz.dataset.theme); } catch { /* sin almacenamiento */ }
  pinta();
});

// La tecla / lleva al buscador, si la página tiene uno.
document.addEventListener('keydown', (e) => {
  const q = document.querySelector<HTMLInputElement>('.busca input');
  if (e.key !== '/' || !q || e.ctrlKey || e.metaKey || (e.target as HTMLElement).closest('input,textarea,select')) return;
  e.preventDefault();
  q.focus();
});

const glosa = document.querySelector<HTMLDialogElement>('#glosa')!;
document.addEventListener('click', (e) => {
  const t = e.target as HTMLElement;
  if (t === glosa || t.closest('#glosa .cerrar')) return glosa.close();
  // Sin este código el enlace lleva a la página de palabras. Con él, la explicación se abre aquí.
  const a = t.closest<HTMLAnchorElement>('a.pal');
  const p = a && document.querySelector<HTMLTemplateElement>(`#p-${CSS.escape(a.hash.slice(1))}`);
  if (p && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
    e.preventDefault();
    const cerrar = Object.assign(document.createElement('button'), { className: 'cerrar', type: 'button', textContent: 'Cerrar' });
    glosa.replaceChildren(p.content.cloneNode(true), cerrar);
    if (!glosa.open) glosa.showModal();
    glosa.scrollTop = 0;
  }
  const b = t.closest<HTMLButtonElement>('[data-copiar]');
  if (b) {
    const c = document.querySelector<HTMLTextAreaElement>(b.dataset.copiar!)!;
    navigator.clipboard.writeText(c.value).then(() => { b.textContent = 'Copiado'; }, () => { c.select(); b.textContent = 'Selecciónalo y cópialo'; });
  }
});

// En el celular el menú se desliza: deja a la vista la sección en la que estás.
const menu = document.querySelector<HTMLElement>('header nav');
const actual = menu?.querySelector<HTMLElement>('.accion[aria-current]');
if (menu && actual && menu.scrollWidth > menu.clientWidth) menu.scrollLeft = actual.offsetLeft - (menu.clientWidth - actual.offsetWidth) / 2;
