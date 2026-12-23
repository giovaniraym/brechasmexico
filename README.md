<a href="https://brechasmexico.com">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/portada-oscura.png">
    <img src=".github/portada-clara.png" alt="La portada de Brechas México: “Tus datos son tuyos. Hasta que se les filtran”, con los casos más graves del último año.">
  </picture>
</a>

# Brechas México

Registro ciudadano de filtraciones de datos personales en México, caso por caso y con sus fuentes. Cada caso dice qué se filtró, qué tan probado está, qué respondió la entidad y si avisó a las personas.

[Web](https://brechasmexico.com) · [Manifiesto](https://brechasmexico.com/manifiesto/) · [Reportar un caso](https://brechasmexico.com/reportar/) · [Cómo contribuir](CONTRIBUTING.md)

[![Revisiones](https://github.com/giovaniraym/brechasmexico/actions/workflows/revisar.yml/badge.svg)](https://github.com/giovaniraym/brechasmexico/actions/workflows/revisar.yml)

## Qué hay aquí

- **El registro:** casos e instituciones, con buscador y filtros. Los [criterios](https://brechasmexico.com/criterios/) explican cómo se revisa cada uno.
- **Ayuda:** [Mis empresas](https://brechasmexico.com/tus-datos/), para ver en qué casos salen las que tienen tus datos, [qué hacer](https://brechasmexico.com/guias/) si se filtró uno tuyo y un [blog](https://brechasmexico.com/blog/) sobre los engaños que se arman con ellos.
- **Alertas por correo:** marca tus instituciones y recibe un aviso cuando se registre un caso nuevo de alguna.
- **Formularios:** para reportar, corregir o responder como entidad. Reportar no pide nombre ni correo.
- **Un servidor MCP:** para preguntarle al registro desde Claude, ChatGPT u otro asistente.

Aparecer en el registro no implica culpa. Cada caso dice qué está probado y quién lo dice. “No localizamos” quiere decir que no se encontró en las fuentes, no que no exista.

## Pregúntale desde tu asistente

El servidor MCP es público, gratis y de solo lectura. En Claude Code:

```sh
claude mcp add --transport http brechas-mexico https://api.brechasmexico.com/mcp
```

En Codex:

```sh
codex mcp add brechas-mexico --url https://api.brechasmexico.com/mcp
```

Los pasos para Claude, ChatGPT y Cursor están en [El servidor MCP](docs/mcp.md).

## Verlo en tu computadora

Necesitas [Node](https://nodejs.org/) 22.18 o superior. No hace falta cuenta de nada.

```sh
git clone https://github.com/giovaniraym/brechasmexico.git
cd brechasmexico
npm install
npm run dev
```

La web se arma con `datos-muestra/`: **31 casos** reales, ya públicos y con sus fuentes. **El registro completo no está en este repositorio.** Las cifras de la muestra no son las del registro, así que no las cites.

## Ayudar

| Quieres | Haz esto |
| --- | --- |
| Avisar de un caso que falta | [Abre un issue](https://github.com/giovaniraym/brechasmexico/issues/new/choose) con su fuente, o escribe a `reportes@brechasmexico.com` |
| Corregir un dato | [Abre un issue](https://github.com/giovaniraym/brechasmexico/issues/new/choose), o escribe a `correcciones@brechasmexico.com` |
| Mejorar la web, un texto o el código | Lee [cómo contribuir](CONTRIBUTING.md) y manda un pull request |
| Avisar de una falla de seguridad | No abras un issue. Lee [SECURITY.md](SECURITY.md) |

Lo más importante: **nunca subas datos filtrados,** ni muestras, ni enlaces a donde se descargan.

## Documentación

- [Desarrollo](docs/desarrollo.md): cómo funciona, dónde está cada cosa y cómo se revisa un cambio.
- [Los datos y la base](docs/datos.md): qué campos tiene un caso y cómo se guarda un cambio.
- [El servidor MCP](docs/mcp.md): cómo conectar un asistente y qué puede preguntar.
- [Los formularios](docs/formularios.md): qué mandan, a dónde llega y cómo probarlos.
- [Las alertas por correo](docs/alertas.md): qué guardan, cómo se envían y cómo ponerlas en marcha.
- [Publicarla](docs/publicar.md): Vercel, Cloudflare y las variables, por si quieres hacer algo parecido.

## Crédito

La iniciativa la empezó [midudev](https://github.com/midudev) en España con [brechas.es](https://brechas.es), que es de [código abierto](https://github.com/midudev/brechas.es). Brechas México la expande a nuestro país por su cuenta, también con código abierto. midudev no administra esta web ni participa en ella. Un proyecto de Giovani Ramirez.

## Licencias

- **El código:** [MIT](LICENSE).
- **Los textos y la muestra:** [CC BY 4.0](LICENSE-DATOS). Cita a “Brechas México, de Giovani Ramirez”, enlaza la licencia y di qué cambiaste. Al citar un caso, conserva su etiqueta: no es lo mismo “confirmado” que “reportado”.
- **El logo:** no entra en ninguna de las dos.

Qué archivos cubre cada una, y la licencia de lo que hicieron otros, está en [LICENSES](LICENSES/README.md).
