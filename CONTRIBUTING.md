# Cómo contribuir

Gracias por ayudar. Este registro se mantiene al día con lo que aporta la gente, y para casi todo no hace falta programar.

## Tres reglas

1. **Solo casos que ya son públicos.** Los tiene que haber contado un medio, una autoridad, un investigador o la propia entidad.
2. **Siempre con fuente.** Un enlace que cualquiera pueda abrir y leer.
3. **Nunca subas datos filtrados.** Ni archivos, ni muestras, ni capturas con nombres, ni enlaces a donde se descargan. Tampoco en un issue o en un comentario. Lo que los tenga se borra.

Todo lo que se escribe en GitHub es público y queda en el historial. Si contar un caso te pone en riesgo, no lo hagas aquí ni desde tu correo de siempre. Usa el formulario de [brechasmexico.com/reportar](https://brechasmexico.com/reportar/): no pide nombre ni correo.

## Sin programar

### Proponer o corregir un caso

El registro completo no está en este repositorio, así que los casos no se mandan en un pull request. Hay tres caminos:

- **Un issue,** con la plantilla [“Falta un caso” o “Un dato está mal”](https://github.com/giovaniraym/brechasmexico/issues/new/choose).
- **Un correo** a `reportes@brechasmexico.com` o a `correcciones@brechasmexico.com`.
- **El [formulario de la web](https://brechasmexico.com/reportar/).**

Hace falta al menos un enlace público que lo respalde. Lo revisamos contra sus fuentes y, si procede, lo agregamos nosotros.

### Responder como entidad

Si trabajas en una institución o empresa del registro, escribe a `correcciones@brechasmexico.com` desde un correo oficial. Tu respuesta se publica completa.

### Avisar de algo que no se entiende

Un texto confuso o una página que se ve mal en tu teléfono también cuentan. Usa la plantilla “Mejorar la web”.

## Programando

La web está hecha con [Astro](https://astro.build/) y TypeScript. Para correrla, sigue [el README](README.md#verlo-en-tu-computadora). No necesitas cuenta de Vercel ni de Cloudflare. Cómo está armada y dónde va cada cosa está en [Desarrollo](docs/desarrollo.md).

### Por dónde empezar

- **Un texto de la web:** está en su página, en `src/pages/`.
- **El blog:** cada texto es un archivo en `src/content/blog/`. La imagen va en `src/assets/blog/`, con su autor y su licencia. Lo que afirmes lleva su fuente.
- **Lo que se exige y las leyes:** `src/data/frases.ts` y `src/data/leyes.ts`. Cada artículo se enlaza a su texto oficial.
- **El diseño:** `src/styles/`. Pruébalo en claro, en oscuro y en celular.
- **Un correo en la web:** usa `src/components/Correo.astro`, que lo copia al tocarlo. No uses `mailto:`.
- **El MCP:** [docs/mcp.md](docs/mcp.md).
- **Los formularios:** [docs/formularios.md](docs/formularios.md).
- **Los campos de un caso:** `src/lib/esquema.ts` y [docs/datos.md](docs/datos.md).

`datos-muestra/` no es el registro. No la edites para corregir un caso.

### Mandar tu cambio

1. Haz un fork y una rama.
2. Haz un solo cambio a la vez. Si es grande, abre antes un issue para platicarlo.
3. Corre `npm run formato` y luego `npm run revisar`. Si algo falla, la terminal dice qué.
4. Abre un pull request y cuenta qué cambiaste y por qué. Si se ve, agrega una captura.

GitHub repite esas revisiones y una persona lee el cambio antes de que entre.

### Cómo escribimos

- Frases cortas y palabras de todos los días.
- Di quién lo dice: “la empresa confirmó”, “el atacante asegura”.
- “No localizamos” en lugar de “no existe”.
- No digas que alguien mintió, ni que un delito concreto salió de una filtración.

## Licencia

Lo que aportes se publica con la misma licencia que lo demás: [MIT](LICENSE) para el código y [CC BY 4.0](LICENSE-DATOS) para los textos.
