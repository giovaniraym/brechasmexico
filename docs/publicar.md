# Publicarla

Esto es para quien mantiene la web, o para quien quiere hacer algo parecido con sus propios datos. Para aportar no hace falta.

Si haces la tuya, cambia el nombre, el logo, el dominio, los correos y el responsable. Están en `src/config.ts`, `wrangler.jsonc` y `public/`. No uses los de Brechas México.

La web va en Vercel. Los formularios y el servidor MCP van en Cloudflare, en `api.brechasmexico.com`, porque ahí están la base y el correo. Vercel lee la base al armar la web. Si no puede, se detiene y se queda en línea la versión anterior.

## La web, en Vercel

1. Importa el repositorio. No cambies los comandos: están en `vercel.json`.
2. En Settings, Environment Variables, agrega estas para Production. Los valores van sin comillas.

   | Nombre | De dónde sale |
   | --- | --- |
   | `D1_CUENTA` | El Account ID de tu cuenta de Cloudflare |
   | `D1_BASE` | El `database_id` de tu `wrangler.jsonc` |
   | `D1_TOKEN` | Un [token de Cloudflare](https://dash.cloudflare.com/profile/api-tokens) que solo tenga el permiso Account, D1, Read. Márcalo como Sensitive |
   | `DOMICILIO` | El que sale en el aviso de privacidad, a la vista de todos |
   | `FORMULARIOS_ABIERTOS` | `true`, cuando el Worker ya tenga sus tres secretos |
   | `MCP_ABIERTO` | `true`, cuando el Worker ya conteste |
   | `ALERTAS_ABIERTAS` | `true`, cuando termines los pasos de [Las alertas por correo](alertas.md) |

3. En Settings, Domains, agrega tu dominio. Copia los registros que te dé Vercel al DNS de Cloudflare, en modo DNS only. No cambies los servidores de nombres ni los registros de correo.
4. En Settings, Git, crea un Deploy Hook para `main` y ponlo en tu `.env`, en `VERCEL_HOOK`. Lo usa `npm run publicar` después de guardar un cambio en la base.

Cambiar una variable no cambia la web hasta que se vuelve a armar.

Las visitas se cuentan con [Web Analytics](https://vercel.com/docs/analytics), que se activa en tu proyecto de Vercel. Solo cuenta en producción y con el registro completo. De cada dirección se manda la página, sin lo que va después del `?`. `/reportar/` y `/alertas/` no se cuentan. Si cambias esto, cambia también `/privacidad/`.

## Los formularios y el MCP, en Cloudflare

1. En `src/config.ts` pon tu dominio en `url`, la dirección del Worker en `api`, tus correos públicos en `correos` y quién responde por los datos en `responsable`. La dirección del Worker también va en `wrangler.jsonc`.
2. En Email Service, activa Email Routing y [verifica el correo](https://developers.cloudflare.com/email-service/configuration/destination-addresses/) donde quieres recibir los mensajes. Mandar a un correo verificado [es gratis](https://developers.cloudflare.com/email-service/platform/pricing/).
3. Crea un [widget de Turnstile](https://developers.cloudflare.com/turnstile/get-started/) para tu dominio. Te da una clave pública, que va en `turnstile`, y una secreta.
4. Sube el Worker y guarda los tres secretos. No van en ningún archivo.

   ```sh
   npx wrangler login
   npm run worker
   npx wrangler secret put DESTINO            # el correo que verificaste
   npx wrangler secret put REMITENTE          # por ejemplo, formularios@tudominio.mx
   npx wrangler secret put TURNSTILE_SECRETO
   ```

5. En Vercel pon `FORMULARIOS_ABIERTOS` y `MCP_ABIERTO` en `true` y vuelve a armar la web. Manda una prueba de cada formulario.

Para probar los formularios sin publicar, lee [Los formularios](formularios.md).

## Con el repositorio público

- Ninguna clave va en un archivo. Las de Cloudflare van como secretos del Worker, y las de Vercel en sus variables. Lo que ves en `src/config.ts` es público a propósito.
- Vercel solo arma la rama `main`, porque así lo dice `vercel.json`. Los pull requests no se publican solos.
- Si Vercel pide permiso para desplegar un pull request de otra persona, no lo des sin leerlo. Ese código podría leer tus variables.
- `database_id` no es un secreto, pero en el repositorio se queda como `PON-AQUI-EL-ID`, y el de las alertas como `FALTA-CREAR-ALERTAS`. No subas tu copia de `wrangler.jsonc`.
