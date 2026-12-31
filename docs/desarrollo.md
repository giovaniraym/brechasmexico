# Desarrollo

La web está hecha con [Astro](https://astro.build/) y TypeScript. Para correrla necesitas [Node](https://nodejs.org/) 22.18 o superior, y ninguna cuenta.

## Cómo funciona

```mermaid
flowchart LR
  BD[("Registro completo<br/>Cloudflare D1")] -->|al armar la web| V["Web estática<br/>Astro, en Vercel"]
  BD --> W["Worker de Cloudflare"]
  P["Quien visita la web"] --> V
  P -->|formularios y alertas| W
  IA["Claude, ChatGPT<br/>y otros asistentes"] -->|MCP, solo lectura| W
  W -->|correo| B["Buzón del proyecto"]
  W <--> A[("Quién pidió alertas<br/>otra base, cifrada")]
  W -->|avisos, con Resend| P
```

La web es estática: lee la base una vez, al armarse, y no en cada visita. Sin la base usa la muestra, y cada página lo avisa.

## Comandos

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Abre el sitio mientras lo editas |
| `npm run formato` | Acomoda el código con Prettier |
| `npm run lint` | Busca errores comunes con ESLint |
| `npm test` | Prueba los formularios, las alertas, el MCP y la muestra |
| `npm run build` | Revisa tipos y enlaces, y deja el sitio en `dist/` |
| `npm run revisar` | Todo lo anterior, sin cambiar nada. Es lo mismo que corre GitHub |
| `npm run probar` | La web, los formularios y el MCP juntos. Lee antes [Los datos y la base](datos.md#probar-sin-cuenta) |
| `npm run cve` | Vuelve a contar las fallas de seguridad de `/cve/`. Baja unos 250 MB de la NVD y tarda un par de minutos |
| `npm run leyes` | Avisa si algún artículo de ley cambió de página |

Los de la base (`npm run bd`) están en [Los datos y la base](datos.md). Los de las alertas (`npm run alertas`), en [Las alertas por correo](alertas.md). Los de publicar, en [Publicarla](publicar.md).

## Dónde está cada cosa

```
src/
  config.ts       El dominio, los correos y quién responde por la web
  pages/          Una página por archivo. Su ruta es su dirección en la web
  layouts/        Lo que envuelve a todas las páginas
  components/     Las partes que usan las páginas
  content/blog/   Los textos del blog
  data/           Los textos que se repiten: guías, leyes, glosario, menú y mapa
  lib/            Las reglas: qué es un caso, cómo se cuenta y cómo se dibuja
  scripts/        Lo que corre en el navegador
  styles/         Los estilos. index.css dice en qué orden van
worker/
  index.ts        Recibe los formularios
  alertas/        Las alertas por correo: pedirlas, la cola y el envío
  mcp.ts          El protocolo del servidor MCP
  mcp/            Lo que ese servidor lee y las herramientas que ofrece
migraciones/      La forma de las tablas, sin datos
migraciones-alertas/  Lo mismo para la base de las alertas
datos-muestra/    31 casos para que todo funcione sin la base
scripts/          La base, las revisiones y la publicación
pruebas/          Las pruebas
```

Los archivos que más se cambian:

- `src/lib/esquema.ts`: qué campos tiene un caso y sus reglas.
- `src/lib/agrupa.ts`: a qué institución se le anota cada caso.
- `src/lib/marcas.ts`: los nombres que se pueden marcar en Mis empresas y a qué casos les tocan.
- `src/lib/alertas.ts`: cómo se ve cada correo de las alertas.
- `src/lib/formularios.ts`: los campos de los tres formularios.
- `src/lib/tarjeta.ts`: la imagen que sale al compartir un enlace. Se dibuja al armar la web, una por caso y por institución.
- `src/lib/vistas.ts`: lo que se dibuja igual al compilar y en el navegador. Al empezar un año, agrégalo a `ANIOS`.
- `src/lib/informe.ts`: las cifras de `/2026/`, el informe del año. Los cuadros los mueve `src/scripts/informe.ts` y dónde va cada uno se calcula en `src/lib/cuadros.ts`.
- `src/data/menu.ts`: los enlaces del menú y del pie.
- `src/data/frases.ts`: lo que se exige. Sus cifras se calculan solas.
- `src/data/palabras.ts`: las palabras con explicación y quién es la autoridad.
- `src/data/textos.ts`: las guías y los nombres de los medios.
- `src/data/leyes.ts`: los enlaces a cada artículo.
- `src/data/oficiales.json`: los incidentes que publica Banxico y las resoluciones del INAI de `/cifras/`. Banxico agrega incidentes durante el año: al copiarlos, cambia también `corte` y la prueba.
- `src/data/tecnologias.ts`: las tecnologías que se cuentan en `/cve/`. Los números están en `src/data/cve.json`, que escribe `npm run cve`. Al empezar un año, revisa también los textos de esa página, que hablan de 2026.

## Sin internet

La web se puede instalar y abre sin conexión. Al armarla, `scripts/sin-conexion.mjs` escribe `dist/sw.js` a partir de `scripts/sw.js`, con la lista de lo que se guarda.

- Con conexión, las páginas siempre vienen de la red. La copia sale solo si la red falla o tarda más de 5 segundos, y la página dice de cuándo es.
- Las listas y las guías se guardan para todos. Las de casos, instituciones, datos y blog, solo al abrirlas, hasta 60.
- Una página nueva no se guarda hasta que la agregas. No agregues formularios ni páginas con datos de una persona. Si cambias qué se guarda, cambia también `/privacidad/` y `/app/`.
- En `npm run dev` no funciona. Pruébalo con `npm run build` y `npm run preview`.
- Para quitarlo no basta con borrar `sw.js`: los navegadores se quedarían con el anterior. Publica en su lugar uno que solo haga `self.registration.unregister()` y borre `caches`.

## Cómo escribimos el código

- Los nombres van en español, sin acentos ni eñes.
- El formato lo pone Prettier. No lo discutas ni lo acomodes a mano: corre `npm run formato`.
- Un comentario dice por qué, no qué. Si algo se entiende leyéndolo, no lo comentes.
- Los colores salen de las variables de `src/styles/global.css`. Mira cada cambio en claro, en oscuro y en celular.
- Un arreglo lleva una prueba con lo que fallaba. Van en `pruebas/`, con el nombre del caso en español.
- Las direcciones de la web no cambian. Si una tiene que cambiar, agrega la anterior a `redirects` en `astro.config.mjs`.
- Los scripts también corren en Windows y en carpetas con espacios. Arma las rutas con `node:path` y no uses comandos de una sola terminal.

## Qué se revisa solo

Con cada pull request y cada cambio en `main`, GitHub corre `npm run revisar` en Linux y las pruebas en Windows. No publica nada: eso lo hace Vercel, y solo con lo que entra a `main`.
