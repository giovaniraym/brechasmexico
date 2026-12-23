// La portada del blog: elegir tema, buscar y ver más. Sin este código salen todos los textos.
const PRIMEROS = 9;

const llano = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

const seccion = document.querySelector<HTMLElement>('#textos')!;

const fichas = [...seccion.querySelectorAll<HTMLLIElement>('.tarjetas li')].map((li) => ({
  li,
  grupo: li.dataset.grupo,
  texto: llano(li.dataset.busca!),
}));

const botones = seccion.querySelectorAll<HTMLButtonElement>('[data-g]');
const busca = seccion.querySelector<HTMLInputElement>('#busca-blog')!;
const mas = seccion.querySelector<HTMLButtonElement>('#mas-blog')!;
const pedido = seccion.querySelector<HTMLInputElement>('[name=grupo]')!;
let grupo = '';
let todos = false;

function dibuja() {
  const palabras = llano(busca.value).split(/\s+/).filter(Boolean);
  const van = fichas.filter(
    (f) => (!grupo || f.grupo === grupo) && palabras.every((p) => f.texto.includes(p)),
  );
  const vistas = new Set(todos || palabras.length ? van : van.slice(0, PRIMEROS));
  for (const f of fichas) f.li.hidden = !vistas.has(f);
  mas.hidden = vistas.size === van.length;
  mas.textContent = `Ver los ${van.length}`;
  seccion.querySelector<HTMLElement>('.nada')!.hidden = van.length > 0;
  for (const b of botones) b.setAttribute('aria-pressed', String(b.dataset.g === grupo));
}

const elige = (g: string) => {
  grupo = [...botones].some((b) => b.dataset.g === g) ? g : '';
  todos = false;
  dibuja();
};

for (const b of botones) b.addEventListener('click', () => elige(b.dataset.g!));
busca.addEventListener('input', dibuja);

mas.addEventListener('click', () => {
  const sigue = fichas.find((f) => f.li.hidden && (!grupo || f.grupo === grupo));
  todos = true;
  dibuja();
  sigue?.li.querySelector('a')!.focus({ preventScroll: true });
});

// Un texto puede mandar a su tema: /blog/?grupo=engano
pedido.addEventListener('input', () => elige(pedido.value));
elige(new URLSearchParams(location.search).get('grupo') ?? '');
