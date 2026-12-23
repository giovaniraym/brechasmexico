// Palabras que piden explicación y a quién le toca cada caso. Los enlaces se escriben [texto](url).
export const PALABRAS: { id: string; t: string; p: string }[] = [
  {
    id: 'significativa',
    t: 'Afectar “de forma significativa”',
    p: 'La ley obliga a avisar cuando la filtración afecta así tus derechos patrimoniales o morales, pero no dice cómo se mide. Los Lineamientos para el gobierno federal y los partidos dan ejemplos: tus cuentas bancarias, tu historial crediticio, tus ingresos, tu vida privada, tu reputación o tu integridad. Los emitió el INAI y no localizamos pruebas de que la autoridad los aplique. [Ley general, artículo 34](https://www.diputados.gob.mx/LeyesBiblio/pdf/LGPDPPSO.pdf#page=10). [Ley federal, artículo 19](https://www.diputados.gob.mx/LeyesBiblio/pdf/LFPDPPP.pdf#page=6). [Lineamientos, artículo 66](https://www.asf.gob.mx/uploads/2301_Proteccion_de_Datos/LGPDPSP_2024.pdf#page=17).',
  },
  {
    id: 'dilacion',
    t: '“Sin dilación” y “de forma inmediata”',
    p: 'Quiere decir sin demora. Las dos leyes lo piden, pero ninguna fija horas. Los Lineamientos para el gobierno federal y los partidos dan 72 horas desde que se confirma, y no localizamos pruebas de que la autoridad los aplique. Por eso proponemos 48 horas para todos. [Ley general, artículo 34](https://www.diputados.gob.mx/LeyesBiblio/pdf/LGPDPPSO.pdf#page=10). [Ley federal, artículo 19](https://www.diputados.gob.mx/LeyesBiblio/pdf/LFPDPPP.pdf#page=6). [Lineamientos, artículo 66](https://www.asf.gob.mx/uploads/2301_Proteccion_de_Datos/LGPDPSP_2024.pdf#page=17).',
  },
  {
    id: 'localizamos',
    t: '“No localizamos”',
    p: 'Lo buscamos en las fuentes de cada caso y no lo encontramos. No prueba que no exista ni que alguien haya incumplido.',
  },
  {
    id: 'confirmado',
    t: 'Confirmado, reportado o en disputa',
    p: '**Confirmado:** la entidad o una autoridad lo reconoce. **Con pruebas revisadas:** prensa o investigadores revisaron evidencia. **Reportado:** solo consta la denuncia o lo que dice el atacante. **En disputa:** la entidad lo niega o lo contradice, y no localizamos una prueba que lo resuelva.',
  },
  {
    id: 'infraccion',
    t: 'Infracción y multa',
    p: 'Infracción es cuando la autoridad resuelve que se incumplió la ley. No siempre trae una multa. Las infracciones que contamos desde 2020 son de organismos públicos, y en ninguna localizamos una multa.',
  },
  {
    id: 'reglamento',
    t: 'El Reglamento',
    p: 'Es de 2011, anterior a la ley de datos para empresas de 2025. Se usa en lo que no la contradiga. Detalla, por ejemplo, qué debe decir un aviso. Sigue en la [lista de reglamentos vigentes](https://www.diputados.gob.mx/LeyesBiblio/regla.htm) de la Cámara de Diputados. [Reglamento, artículo 65](https://www.diputados.gob.mx/LeyesBiblio/regley/Reg_LFPDPPP.pdf#page=18).',
  },
  {
    id: 'inai',
    t: 'INAI',
    p: 'Era el instituto que vigilaba la protección de datos. Desapareció en 2025 y sus funciones pasaron a [las autoridades de arriba](#autoridades).',
  },
];

export const AUTORIDADES: { de: string; es: string; n: string; u: string; ut: string }[] = [
  {
    de: 'Empresas y gobierno federal',
    es: 'Secretaría Anticorrupción y Buen Gobierno',
    n: 'Tomó ese papel en 2025, cuando desapareció el INAI.',
    u: 'https://www.gob.mx/buengobierno',
    ut: 'Ir a su sitio oficial',
  },
  {
    de: 'Partidos políticos',
    es: 'INE',
    n: 'Lo hace su Autoridad Garante de los Partidos Políticos.',
    u: 'https://www.ine.mx/autoridad-garante-partidos/',
    ut: 'Ir a su sitio oficial',
  },
  {
    de: 'Gobierno de tu estado',
    es: 'La contraloría estatal o el órgano equivalente',
    n: 'Cada estado tiene la suya.',
    u: 'https://www.diputados.gob.mx/LeyesBiblio/pdf/LGPDPPSO.pdf#page=2',
    ut: 'Ver el artículo 3 de la ley general',
  },
  {
    de: 'Poder Judicial, Congreso y órganos autónomos',
    es: 'Su propio órgano de control interno',
    n: 'Cada uno tiene el suyo.',
    u: 'https://www.diputados.gob.mx/LeyesBiblio/pdf/LGPDPPSO.pdf#page=2',
    ut: 'Ver el artículo 3 de la ley general',
  },
];
