// Qué guía le sirve a quien salió en un caso, según los datos que salieron. También lo usan las alertas.
export const MAPA: Record<string, RegExp> = {
  identidad: /CURP|Identificación|Pasaporte|RFC|NSS|Licencia|Actas|Visa|Biométricos|Fotografía|Facturas/,
  tarjeta: /Tarjeta/,
  cuenta: /Cuenta bancaria|financieros|Saldo/,
  contrasena: /Contraseña|Claves|Usuario/,
  salud: /Salud|sangre|Póliza|médicos|menores/,
  contacto: /Correo|Teléfono|Contacto|Domicilio/,
};

export const guiasDe = (c: { datos: string[] }) =>
  Object.keys(MAPA).filter((k) => c.datos.some((d) => MAPA[k]!.test(d)));
