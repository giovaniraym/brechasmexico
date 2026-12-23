# Para asistentes de programación

Lee [docs/desarrollo.md](docs/desarrollo.md) antes de cambiar algo, y [CONTRIBUTING.md](CONTRIBUTING.md) antes de escribir un texto.

- Nunca agregues datos filtrados, muestras ni enlaces a donde se descargan.
- Nunca subas `datos/`, `editar/`, `respaldos/`, `.env`, `.dev.vars` ni un `database_id` real. En `wrangler.jsonc` se queda `PON-AQUI-EL-ID`.
- No edites `datos-muestra/` para corregir un caso: no es el registro.
- Lo que entra a `main` se publica solo. Trabaja en una rama.
- No cambies las direcciones de la web.
- No uses `mailto:`. Para un correo está `src/components/Correo.astro`.
- Las alertas guardan correos: solo cifrados, en su propia base y sin escribirlos en la terminal, en un registro ni en un archivo. Lee [docs/alertas.md](docs/alertas.md) antes de cambiarlas.
- `/reportar/` no carga ningún contador de visitas, y los formularios no guardan nada. Quien reporta puede estar en riesgo.
- Antes de terminar, corre `npm run formato` y `npm run revisar`.
