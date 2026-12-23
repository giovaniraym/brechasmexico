// El menú de la izquierda y los enlaces del pie, con los grupos y el orden de brechas.es.

/** Cada enlace: su dirección, su nombre y su dibujo en iconos.ts. */
export const NAV = [
  [
    'Registro',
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
      ['/guias/', 'Qué hacer', 'guia'],
      ['/tus-datos/', 'Tus datos', 'credencial'],
      ['/blog/', 'Blog', 'blog'],
      ['/conectar/', 'Conectar tu IA', 'conectar'],
    ],
  ],
  [
    'Proyecto',
    [
      ['/manifiesto/', 'Manifiesto', 'manifiesto'],
      ['/criterios/', 'Cómo trabajamos', 'criterios'],
      ['/lo-que-viene/', 'Lo que viene', 'viene'],
    ],
  ],
  [
    'Colabora',
    [
      ['/reportar/', 'Reportar un caso', 'reportar'],
      ['/contribuir/', 'Contribuir', 'git'],
    ],
  ],
] as const;

/** Va suelta, debajo de los grupos. */
export const APP = ['/app/', 'Descargar la app', 'app'] as const;

/** Cada enlace: su dirección y su nombre. */
export const PIE = [
  [
    'Registro',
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
      ['/guias/', 'Qué hacer'],
      ['/tus-datos/', '¿Quién tiene tus datos?'],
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
      ['/lo-que-viene/', 'Lo que viene'],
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
