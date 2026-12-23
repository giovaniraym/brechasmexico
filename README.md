# Brechas México

Registro ciudadano de filtraciones de datos personales en México, caso por caso y con sus fuentes. Cada caso dice qué se filtró, qué tan probado está, qué respondió la entidad y si avisó a las personas.

Este repositorio es el código de la web, del servidor MCP y de los formularios. Es abierto y cualquiera puede aportar. Un proyecto de Giovani Ramirez.

La iniciativa la empezó [midudev](https://github.com/midudev) en España con [brechas.es](https://brechas.es), que es de [código abierto](https://github.com/midudev/brechas.es). Brechas México la expande a nuestro país por su cuenta, también con código abierto. midudev no administra esta web ni participa en ella.

La web está en [brechasmexico.com](https://brechasmexico.com). Los formularios ya reciben avisos y el servidor MCP contesta en `https://api.brechasmexico.com/mcp`. También puedes correr todo en tu computadora.

## Los datos no están aquí

`datos-muestra/` trae **31 casos** reales, ya públicos y con sus fuentes, para que la web funcione. **El registro completo no está en este repositorio.** Con la muestra, cada página lo avisa. Sus cifras no son las del registro, así que no las cites.

- Aparecer en el registro no implica culpa. Cada caso dice qué está probado y quién lo dice.
- “No localizamos” quiere decir que no se encontró en las fuentes, no que no exista.

## Verlo en tu computadora

Necesitas [Node](https://nodejs.org/) 22.18 o superior. No hace falta cuenta de nada.

```sh
git clone https://github.com/giovaniraym/brechasmexico.git
cd brechasmexico
npm install
npm run dev      # abre el sitio mientras lo editas
npm run build    # revisa tipos y enlaces, y deja el sitio en dist/
npm test         # prueba los formularios, el MCP y la muestra
```

## Cómo ayudar

| Quieres | Haz esto |
| --- | --- |
| Avisar de un caso que falta | [Abre un issue](https://github.com/giovaniraym/brechasmexico/issues/new/choose) con su fuente, o escribe a `reportes@brechasmexico.com` |
| Corregir un dato | [Abre un issue](https://github.com/giovaniraym/brechasmexico/issues/new/choose), o escribe a `correcciones@brechasmexico.com` |
| Mejorar la web, un texto o el código | Manda un pull request |
| Avisar de una falla de seguridad | No abras un issue. Lee [SECURITY.md](SECURITY.md) |

Todo está explicado en [CONTRIBUTING.md](CONTRIBUTING.md). Lo más importante: **nunca subas datos filtrados,** ni muestras, ni enlaces a donde se descargan.

## Cómo funciona

```mermaid
flowchart LR
  BD[("Registro completo<br/>Cloudflare D1")] -->|al armar la web| V["Web estática<br/>Astro, en Vercel"]
  BD --> W["Worker de Cloudflare"]
  P["Quien visita la web"] --> V
  P -->|formularios| W
  IA["Claude, ChatGPT<br/>y otros asistentes"] -->|MCP, solo lectura| W
  W -->|correo| B["Buzón del proyecto"]
```

La web es estática: lee la base una vez, al armarse, y no en cada visita. Sin la base, usa la muestra.

- [Los datos y la base](docs/datos.md): qué campos tiene un caso y cómo se guarda un cambio.
- [El servidor MCP](docs/mcp.md): cómo conectar un asistente de IA y qué puede preguntar.
- [Los formularios](docs/formularios.md): qué mandan, a dónde llega y cómo probarlos.
- [Publicarla](docs/publicar.md): Vercel, Cloudflare y las variables, por si quieres hacer algo parecido.

## Dónde está cada cosa

- `src/config.ts`: el dominio, los correos y quién responde por la web.
- `src/pages/` y `src/components/`: las páginas y sus partes.
- `src/content/blog/`: los textos del blog.
- `src/lib/tarjeta.ts`: la imagen que sale al compartir un enlace. Se dibuja al armar la web, una por caso y por institución.
- `worker/`: los formularios y el servidor MCP.
- `scripts/`: la base, las revisiones y la publicación.
- `src/lib/esquema.ts`: qué campos tiene un caso y sus reglas.
- `src/lib/agrupa.ts`: a qué institución se le anota cada caso.
- `src/lib/formularios.ts`: los campos de los tres formularios.
- `src/data/frases.ts`: lo que se exige. Sus cifras se calculan solas.
- `src/data/palabras.ts`: las palabras con explicación y quién es la autoridad.
- `src/data/textos.ts`: las guías y los nombres de los medios.
- `src/data/leyes.ts`: los enlaces a cada artículo. `npm run leyes` avisa si alguno cambió de página.
- `src/lib/vistas.ts`: lo que se dibuja igual al compilar y en el navegador. Al empezar un año, agrégalo a `ANIOS`.
- `src/styles/`: colores y letra en `global.css`, el acomodo en `acomodo.css` y el menú lateral en `indice.css`.

## Licencias

- **El código** tiene licencia [MIT](LICENSE).
- **Los textos y la muestra** tienen licencia [CC BY 4.0](LICENSE-DATOS). Son los archivos de `datos-muestra/`, `src/data/` y `src/content/blog/`, y los textos de las páginas. Puedes usarlos y adaptarlos si citas a “Brechas México, de Giovani Ramirez”, enlazas la licencia y dices qué cambiaste. Al citar un caso, conserva su etiqueta: no es lo mismo “confirmado” que “reportado”.
- **El logo** no entra en ninguna de las dos.

Lo de otros conserva la suya:

- Las fotos de `src/assets/blog/`: el autor y la licencia de cada una están en su texto. No se pueden redistribuir como colección de fotos.
- El acomodo de las páginas (`src/styles/acomodo.css`) está adaptado de [brechas.es](https://github.com/midudev/brechas.es), de Miguel Ángel Durán (midudev), con licencia MIT. Su aviso está en `LICENSES/brechas.es.txt`.
- El protocolo de `worker/mcp.ts` también está adaptado de brechas.es, con la misma licencia.
- El mapa viene de [svg-maps](https://github.com/VictorCazanave/svg-maps/tree/master/packages/mexico), de Victor Cazanave, CC BY 4.0.
- La letra [Instrument Sans](https://github.com/Instrument/instrument-sans), con licencia OFL.
