# Los formularios

Son tres: **reportar** un caso, pedir una **corrección** y **responder** como entidad. Sus campos están en [`src/lib/formularios.ts`](../src/lib/formularios.ts) y los recibe [`worker/index.ts`](../worker/index.ts).

Están abiertos en [brechasmexico.com](https://brechasmexico.com/reportar/). Si `FORMULARIOS_ABIERTOS` no está en `true`, cada página prepara el texto y da el correo a donde mandarlo.

## Qué pasa con lo que se escribe

1. El navegador lo manda directo al Worker de Cloudflare. Vercel, que aloja la web, no lo ve.
2. [Turnstile](https://developers.cloudflare.com/turnstile/) revisa que no sea un programa. Se carga hasta que alguien empieza a escribir.
3. El Worker revisa los campos y lo manda por correo al buzón del proyecto.

El Worker no guarda copia, no escribe registros y no manda la dirección IP. Reportar es un solo campo y no pide nombre ni correo. Al corregir, el correo es opcional. Si vas a cambiar algo aquí, conserva eso: quien reporta un caso puede estar en riesgo.

## Probarlos en tu computadora

1. Copia `.dev.vars.example` como `.dev.vars`.
2. Copia `.env.example` como `.env` y pon ahí:

   ```sh
   FORMULARIOS_ABIERTOS=true
   TURNSTILE_PRUEBA=1x00000000000000000000AA
   ```

3. Corre `npm run probar` y abre `http://localhost:8787/reportar/`.

El correo no sale: queda en un archivo y la terminal dice cuál. La clave de prueba es pública y la da Cloudflare. Con ella no se puede publicar.
