// Antes de publicar, comprueba que dist/ se armó con el registro completo y no con la muestra.
// Es lo último que corre Vercel. Si falla, se queda en línea la versión anterior.
import { existsSync, readFileSync } from 'node:fs';

const portada = new URL('../dist/index.html', import.meta.url);
const reporte = new URL('../dist/reportar/index.html', import.meta.url);

const falla = (t) => {
  console.error(`No se publicó nada. ${t}`);
  process.exit(1);
};

if (!existsSync(portada)) falla('Falta dist/. Corre antes npm run build.');

if (readFileSync(portada, 'utf8').includes('class="es-muestra"')) {
  falla('El sitio está armado con la muestra. Faltan los datos completos en datos/.');
}

if (/data-prueba(="true"|[ >])/.test(readFileSync(reporte, 'utf8'))) {
  falla('Los formularios usan la clave de prueba. Quita TURNSTILE_PRUEBA.');
}

if (
  !readFileSync(new URL('../dist/privacidad/index.html', import.meta.url), 'utf8').includes(
    'con domicilio en',
  )
) {
  console.warn('Aviso: falta DOMICILIO. El aviso de privacidad sale sin domicilio.');
}
