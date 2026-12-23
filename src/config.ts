export const SITIO = {
  nombre: 'Brechas México',
  // Si usas otro dominio, cámbialo aquí: se usa en el sitemap, el RSS y las tarjetas para redes.
  url: 'https://brechasmexico.com',
  // El Worker de Cloudflare: recibe los formularios y contesta en /mcp. La web va aparte, en Vercel.
  api: 'https://api.brechasmexico.com',
  descripcion:
    'Registro ciudadano de brechas de datos personales en México, caso por caso y con sus fuentes.',
  // Los correos que se muestran al público. Solo reenvían: el buzón al que llegan no va en ningún archivo.
  correos: {
    contacto: 'contacto@brechasmexico.com',
    reportes: 'reportes@brechasmexico.com',
    correcciones: 'correcciones@brechasmexico.com',
    privacidad: 'privacidad@brechasmexico.com',
    // Desde aquí salen las alertas. Se envían con Resend: ver docs/alertas.md.
    alertas: 'alertas@brechasmexico.com',
  },
  // Quién responde por los datos que manda la gente. Su domicilio va en el archivo .env.
  responsable: { nombre: 'Giovani Ramirez' },
  // Clave pública de Turnstile, el filtro contra spam. Solo sirve en tu dominio. Los formularios se abren desde .env: ver docs/formularios.md y docs/publicar.md.
  turnstile: '0x4AAAAAAG-RGstkxu0u8yOZ',
  // El repositorio. Mientras `publico` sea false, la página Contribuir no lo enlaza.
  repositorio: { url: 'https://github.com/giovaniraym/brechasmexico', publico: true },
  // Día en que se publicó el sitio, como '2027-01-15'. Va en los datos para buscadores.
  publicado: '2026-12-23',
};
