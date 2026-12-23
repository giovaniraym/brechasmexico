# El servidor MCP

[MCP](https://modelcontextprotocol.io/) deja que un asistente de IA, como Claude o ChatGPT, consulte el registro. El servidor es público, gratis, sin cuenta y de solo lectura. Está en [`worker/mcp.ts`](../worker/mcp.ts).

Su dirección es `https://api.brechasmexico.com/mcp`. También puedes probarlo en tu computadora, con la muestra.

## Conectarlo

- **Claude:** en [tus conectores](https://claude.ai/customize/connectors) agrega un conector propio, pega la dirección y elige que no pide inicio de sesión.
- **ChatGPT:** en [plugins](https://chatgpt.com/plugins) agrega un servidor MCP propio, sin autenticación.
- **Claude Code:**

  ```sh
  claude mcp add --transport http brechas-mexico https://api.brechasmexico.com/mcp
  ```

- **Cursor,** en `~/.cursor/mcp.json`:

  ```json
  { "mcpServers": { "brechas-mexico": { "url": "https://api.brechasmexico.com/mcp" } } }
  ```

- **Otro programa:** es un servidor remoto de tipo HTTP (*Streamable HTTP*), sin contraseña.

## Qué puede hacer

| Herramienta | Para qué | Qué recibe |
| --- | --- | --- |
| `buscar_casos` | Buscar casos, del más reciente al más antiguo | `institucion`, `desde`, `hasta`, `certeza`, `dato`, `riesgo`, `entidad_federativa`, `limite`, `saltar`. Todos son opcionales |
| `abrir_caso` | Leer todo lo que se sabe de un caso | `id`, como `telcel-2026` |
| `ver_institucion` | Juntar los casos de una institución o empresa | `nombre`, y opcionales `limite` y `saltar` |

Preguntas que contesta:

- ¿En qué filtraciones aparece el IMSS y cuáles están confirmadas?
- ¿Qué casos con CURP hubo en Jalisco en 2026?
- Abre el caso de Telcel y dime qué respondió la empresa.

## Sus límites

- Cada búsqueda enseña hasta 50 casos, de diez en diez.
- Cada dirección IP puede hacer unas 100 consultas por minuto. La IP solo sirve para contar. No se guarda, ni tampoco lo que se pregunta.
- Un cambio en la base tarda hasta 10 minutos en verse.
- Nunca lee los anuncios que nadie ha confirmado.
- El asistente puede equivocarse. Abre el enlace del caso antes de citarlo.

## Probarlo en tu computadora

```sh
npm run bd:local crear
npm run bd:local muestra
npm run probar
```

Deja eso corriendo y, en otra terminal, conecta Claude Code:

```sh
claude mcp add --transport http brechas-prueba http://localhost:8787/mcp
```

O usa el [inspector oficial](https://github.com/modelcontextprotocol/inspector): `npx @modelcontextprotocol/inspector`, con el transporte Streamable HTTP y la misma dirección.

## Para cambiarlo

Habla la versión [2026-07-28](https://modelcontextprotocol.io/specification/2026-07-28/changelog) del protocolo y las cuatro anteriores. Cada herramienta está en la lista `HERRAMIENTAS`, con su descripción, lo que recibe y lo que hace. Las herramientas están en [`worker/mcp/herramientas.ts`](../worker/mcp/herramientas.ts) y lo que leen de la base, en [`worker/mcp/registro.ts`](../worker/mcp/registro.ts). Las pruebas están en `pruebas/mcp.test.ts` y corren con `npm test`.

El protocolo está adaptado de [brechas.es](https://github.com/midudev/brechas.es), de midudev, con licencia MIT.
