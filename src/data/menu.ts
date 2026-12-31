// El menú de la izquierda y los enlaces del pie, con los grupos y el orden de brechas.es.

/** Cada enlace: su dirección, su nombre y su dibujo en iconos.ts. */
export const NAV = [
  [
    'Registro',
    [
      ['/casos/', 'Brechas', 'brechas'],
      ['/empresas/', 'Empresas', 'empresas'],
      ['/instituciones/', 'Instituciones', 'instituciones'],
      ['/cifras/', 'Datos', 'datos'],
      ['/2026/', 'Informe de 2026', 'informe'],
      ['/cve/', 'Fallas de seguridad', 'bicho'],
    ],
  ],
  [
    'Para ti',
    [
      ['/guias/', 'Qué hacer', 'guia'],
      ['/tus-datos/', 'Mis empresas', 'marcador'],
      ['/blog/', 'Blog', 'blog'],
      ['/conectar/', 'Conectar tu IA', 'conectar'],
    ],
  ],
  [
    'Proyecto',
    [
      ['/manifiesto/', 'Manifiesto', 'manifiesto'],
      ['/criterios/', 'Cómo trabajamos', 'criterios'],
    ],
  ],
  [
    'Colabora',
    [
      ['/reportar/', 'Reportar un caso', 'reportar'],
      ['/contribuir/', 'Contribuir', 'codigo'],
    ],
  ],
] as const;

/** Cada enlace: su dirección y su nombre. */
export const PIE = [
  [
    'Registro',
    [
      ['/casos/', 'Brechas'],
      ['/empresas/', 'Empresas'],
      ['/instituciones/', 'Instituciones'],
      ['/cifras/', 'Datos'],
      ['/2026/', 'Informe de 2026'],
      ['/cve/', 'Fallas de seguridad'],
    ],
  ],
  [
    'Para ti',
    [
      ['/guias/', 'Qué hacer'],
      ['/tus-datos/', 'Mis empresas'],
      ['/blog/', 'Blog'],
      ['/conectar/', 'Conectar tu IA'],
      ['/app/', 'Descargar la app'],
      ['/rss.xml', 'Canal RSS'],
    ],
  ],
  [
    'Proyecto',
    [
      ['/manifiesto/', 'Manifiesto'],
      ['/criterios/', 'Cómo trabajamos'],
      ['/palabras/', 'Glosario'],
      ['/privacidad/', 'Aviso de privacidad'],
    ],
  ],
  [
    'Colabora',
    [
      ['/reportar/', 'Reportar un caso'],
      ['/contribuir/', 'Contribuir'],
      ['/correccion/', 'Pedir una corrección'],
      ['/responder/', 'Responder como entidad'],
    ],
  ],
] as const;
