import './anima';

// En todas las páginas: el modo oscuro, las palabras con explicación y los botones de copiar.
const raiz = document.documentElement;
const temas = document.querySelectorAll<HTMLButtonElement>('.cambia-tema');

const pinta = () =>
  temas.forEach((b) => b.setAttribute('aria-checked', String(raiz.dataset.theme === 'dark')));

pinta();

for (const b of temas) {
  b.addEventListener('click', () => {
    raiz.dataset.theme = raiz.dataset.theme === 'dark' ? 'light' : 'dark';
    try {
      localStorage.setItem('tema', raiz.dataset.theme);
    } catch {
      /* sin almacenamiento */
    }
    pinta();
  });
}

// La tecla / lleva al buscador, si la página tiene uno.
document.addEventListener('keydown', (e) => {
  const q = document.querySelector<HTMLInputElement>('.busca input');
  if (
    e.key !== '/' ||
    !q ||
    e.ctrlKey ||
    e.metaKey ||
    (e.target as HTMLElement).closest('input,textarea,select')
  ) {
    return;
  }
  e.preventDefault();
  q.focus();
});

/** Copia un texto. Si el navegador no deja, lo selecciona para copiarlo a mano. */
async function copia(texto: string, donde: HTMLElement | null) {
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch {
    /* sigue con la forma anterior */
  }
  if (!donde) return false;
  if (donde instanceof HTMLTextAreaElement) donde.select();
  else getSelection()?.selectAllChildren(donde);
  return document.execCommand('copy');
}

const glosa = document.querySelector<HTMLDialogElement>('#glosa')!;

document.addEventListener('click', (e) => {
  const t = e.target as HTMLElement;
  if (t === glosa || t.closest('#glosa .cerrar')) return glosa.close();
  // Sin este código el enlace lleva a la página de palabras. Con él, la explicación se abre aquí.
  const a = t.closest<HTMLAnchorElement>('a.pal');
  const p = a && document.querySelector<HTMLTemplateElement>(`#p-${CSS.escape(a.hash.slice(1))}`);
  if (p && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
    e.preventDefault();
    const cerrar = Object.assign(document.createElement('button'), {
      className: 'cerrar',
      type: 'button',
      textContent: 'Cerrar',
    });
    glosa.replaceChildren(p.content.cloneNode(true), cerrar);
    if (!glosa.open) glosa.showModal();
    glosa.scrollTop = 0;
  }
  const b = t.closest<HTMLButtonElement>('[data-copiar],[data-texto]');
  if (b) {
    const c = b.dataset.copiar ? document.querySelector<HTMLTextAreaElement>(b.dataset.copiar) : null;
    const dice = (b.dataset.dice ??= b.textContent!);
    copia(c?.value ?? b.dataset.texto!, c).then((bien) => {
      b.textContent = bien ? 'Copiado' : 'Selecciónalo y cópialo';
      setTimeout(() => {
        b.textContent = dice;
      }, 2500);
    });
  }
  // Un correo se copia al tocarlo, a menos que alguien lo esté seleccionando.
  const correo = t.closest<HTMLElement>('.correo');
  if (correo && (t.closest('button') || getSelection()?.isCollapsed)) {
    const dir = correo.querySelector<HTMLElement>('.dir')!;
    copia(dir.textContent!, dir).then((bien) => {
      correo.classList.toggle('copiado', bien);
      const aviso = correo.querySelector('.aviso')!;
      aviso.textContent = bien ? 'Copiado' : 'Cópialo de aquí';
      setTimeout(() => {
        correo.classList.remove('copiado');
        aviso.textContent = '';
      }, 2000);
    });
  }
});

// En el celular el menú se desliza: deja a la vista la sección en la que estás.
const menu = document.querySelector<HTMLElement>('header nav');
const actual = menu?.querySelector<HTMLElement>('.accion[aria-current]');

if (menu && actual && menu.scrollWidth > menu.clientWidth) {
  menu.scrollLeft = actual.offsetLeft - (menu.clientWidth - actual.offsetWidth) / 2;
}
