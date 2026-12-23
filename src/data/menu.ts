// El menú de la izquierda y los enlaces del pie, por grupos.

/** Cada enlace: su dirección, su nombre y su dibujo en iconos.ts. */
export const NAV = [
  [
    'El registro',
    [
      ['/casos/', 'Brechas', 'casos'],
      ['/empresas/', 'Empresas', 'emp'],
      ['/instituciones/', 'Instituciones', 'gob'],
      ['/cifras/', 'Cifras', 'cifras'],
      ['/cifras-oficiales/', 'Cifras oficiales', 'oficial'],
      ['/cve/', 'Fallas de seguridad', 'falla'],
    ],
  ],
  [
    'Para ti',
    [
      ['/tus-datos/', 'Tus datos', 'credencial'],
      ['/guias/', 'Qué hacer', 'guia'],
      ['/blog/', 'Blog', 'blog'],
      ['/conectar/', 'Conectar tu IA', 'conectar'],
      ['/app/', 'Descargar la app', 'app'],
    ],
  ],
  [
    'El proyecto',
    [
      ['/manifiesto/', 'Manifiesto', 'manifiesto'],
      ['/lo-que-viene/', 'Lo que viene', 'viene'],
    ],
  ],
  [
    'Participa',
    [
      ['/reportar/', 'Reportar un caso', 'reportar'],
      ['/contribuir/', 'Contribuir', 'git'],
    ],
  ],
] as const;

/** Cada enlace: su dirección y su nombre. */
export const PIE = [
  [
    'El registro',
    [
      ['/casos/', 'Brechas'],
      ['/empresas/', 'Empresas'],
      ['/instituciones/', 'Instituciones'],
      ['/cifras/', 'Cifras'],
      ['/cifras-oficiales/', 'Cifras oficiales'],
      ['/cve/', 'Fallas de seguridad'],
    ],
  ],
  [
    'Para ti',
    [
      ['/tus-datos/', '¿Quién tiene tus datos?'],
      ['/guias/', 'Qué hacer'],
      ['/blog/', 'Blog'],
      ['/conectar/', 'Conectar tu IA'],
      ['/app/', 'Descargar la app'],
      ['/rss.xml', 'Canal RSS'],
    ],
  ],
  [
    'El proyecto',
    [
      ['/manifiesto/', 'Manifiesto'],
      ['/lo-que-viene/', 'Lo que viene'],
      ['/criterios/', 'Cómo trabajamos'],
      ['/palabras/', 'Glosario'],
      ['/privacidad/', 'Aviso de privacidad'],
    ],
  ],
  [
    'Participa',
    [
      ['/reportar/', 'Reportar un caso'],
      ['/contribuir/', 'Contribuir'],
      ['/correccion/', 'Pedir una corrección'],
      ['/responder/', 'Responder como entidad'],
    ],
  ],
] as const;
