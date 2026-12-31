# Las alertas por correo

En Mis empresas (`/tus-datos/`), quien marca sus instituciones puede dejar su correo. Cuando se registra un caso nuevo de alguna, le llega un aviso.

## Cómo funciona

1. La persona escribe su correo. El Worker comprueba que no sea spam y le envía un enlace para confirmar. Sin ese clic no hay alertas.
2. Al guardar un caso nuevo con `npm run bd guardar`, la terminal dice a cuántas personas le toca y pregunta si avisar. Las correcciones nunca avisan.
3. Cada 15 minutos, el Worker revisa si el caso ya se ve en la web. Cuando se ve, envía los correos. Si a alguien le tocan varios casos, van en uno solo.
4. Cada correo trae un enlace para cambiar la lista y otro para darse de baja.

Un caso se avisa una sola vez. Si después se desmiente, la terminal pregunta si avisar también eso, y solo le llega a quien recibió el primero.

## Qué se guarda

La lista de una persona puede decir en qué banco u hospital está. Por eso:

- Va en su propia base, `brechas-alertas`. No se mezcla con el registro ni entra en sus respaldos.
- El correo se guarda cifrado. La clave, `ALERTAS_LLAVE`, es un secreto del Worker y no está en la base.
- No se guarda el nombre de la persona ni su dirección IP.
- Lo que no se confirma se borra a las 48 horas. La baja borra todo en ese momento.
- Si un correo rebota de forma definitiva o alguien lo marca como spam, Resend avisa y el Worker lo da de baja.
- Ninguna orden de la terminal enseña correos.

Si pierdes `ALERTAS_LLAVE`, los correos guardados ya no se pueden leer y todos tendrían que volver a pedir sus alertas. No la cambies.

## Cuántos correos salen

El plan gratis de [Resend](https://resend.com/pricing) permite 100 al día y 3,000 al mes. Usamos 90 al día, y el día empieza a las 6 de la tarde del centro de México. Mientras haya avisos en la cola, 30 de esos 90 se apartan para quienes están confirmando. Lo que no cabe sale al día siguiente.

Si contratas un plan mayor, cambia `POR_DIA` y `PARA_CONFIRMAR` en `worker/alertas/envio.ts` y `POR_VUELTA` en `worker/alertas/reparto.ts`.

## Ponerlas en marcha

Los formularios ya tienen que funcionar: ver [Publicarla](publicar.md).

1. En Resend, agrega tu dominio y espera a que diga Verified. Deja apagado Enable receiving, porque los correos que llegan los recibe Cloudflare.
2. En Resend, API Keys, crea una con permiso Sending access y solo para tu dominio.
3. Abre una vez Workers y Pages en el panel de Cloudflare. Ahí se crea la dirección `workers.dev` de tu cuenta, y sin ella no se puede programar el envío cada 15 minutos (error 10063). Después crea la base, sube el Worker y guarda los secretos. La orden te pide el valor: pégalo ahí y no en un archivo.

   ```sh
   npm run alertas crear
   npm run worker
   npm run alertas llave                   # la crea y la guarda sin enseñarla
   npx wrangler secret put RESEND_CLAVE    # la del paso 2
   ```

4. En Resend, Webhooks, agrega `https://api.brechasmexico.com/api/alertas/resend` con los eventos `email.bounced` y `email.complained`. Guarda su Signing Secret:

   ```sh
   npx wrangler secret put RESEND_WEBHOOK
   ```

5. En Vercel pon `ALERTAS_ABIERTAS` en `true` y vuelve a armar la web. Pide una alerta con tu correo y confírmala.

Para cerrarlas, pon `ALERTAS_ABIERTAS` en `false` y vuelve a armar la web. Quien ya las tenía las sigue recibiendo.

## Las órdenes

```sh
npm run alertas estado              # cuántas personas hay y qué falta enviar
npm run alertas avisar telcel-2026  # avisa de un caso que ya guardaste
```

## Probar sin cuenta

No se envía ningún correo: aparecen en la terminal, con sus enlaces.

1. Copia `.dev.vars.example` como `.dev.vars` y quita el `#` de `ALERTAS_PRUEBA=1`.
2. En `.env` pon `ALERTAS_ABIERTAS=true` y `TURNSTILE_PRUEBA=1x00000000000000000000AA`.
3. Prepara las bases y abre `http://localhost:8787/tus-datos/`:

   ```sh
   npm run bd:local crear
   npm run bd:local muestra
   npm run alertas:local crear
   npm run alertas:local llave
   npm run probar
   ```

4. Para no esperar los 15 minutos, abre `http://localhost:8787/cdn-cgi/handler/scheduled`.
