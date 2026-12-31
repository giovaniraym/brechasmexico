// Los dibujos de la web, en trazos de 24 × 24. Se usan con <use href="#i-nombre" />.
import { ICONOS } from '../lib/vistas';

/** Los del menú. Los que tienen equivalente en brechas.es están adaptados de ahí, con su licencia MIT. */
const MENU = {
  brechas:
    'M6.5 11h11a2 2 0 0 1 2 2v5.5a2 2 0 0 1-2 2h-11a2 2 0 0 1-2-2V13a2 2 0 0 1 2-2ZM8 11V7.5a4 4 0 0 1 7.6-1.7M12 14.5V17',
  empresas:
    'M5 20.5v-15a2 2 0 0 1 2-2h5a2 2 0 0 1 2 2v15M14 10h3a2 2 0 0 1 2 2v8.5M3 20.5h18M8.2 8h2.6m-2.6 4h2.6m-2.6 4h2.6',
  instituciones:
    'M3.5 20.5h17M5.5 20.5v-6h13v6M7.5 14.5a4.5 4.5 0 0 1 9 0M12 10V3.5M12 20.5V18M12 3.5h4.8l-1.4 1.8 1.4 1.8H12',
  datos: 'M19.8 14.5A8.5 8.5 0 1 1 9.5 4.2M13.5 3.5a7.5 7.5 0 0 1 7 7h-7Z',
  informe: 'M3.5 4.5h17v11h-17ZM12 15.5v5M8 20.5h8M8 12v-2M12 12V8M16 12v-3',
  bicho:
    'M8 9.5h8v5.5a4 4 0 0 1-8 0ZM9.2 9.5a2.8 2.8 0 0 1 5.6 0M8 12H4m16 0h-4M8.2 16 5 18.5m10.8-2.5 3.2 2.5M8.5 9 5.5 6.5m10 2.5 3-2.5M12 12v4.5',
  guia: 'M12 3.5a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17ZM12 8.5a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7ZM6 6l3.5 3.5m5 5L18 18m0-12-3.5 3.5m-5 5L6 18',
  manifiesto:
    'M16 4.5v15l-8-4H5.5A1.5 1.5 0 0 1 4 14v-4a1.5 1.5 0 0 1 1.5-1.5H8ZM8 15.5l1 5h2.5M19 9.3a4 4 0 0 1 0 5.4',
  criterios: 'M12 3 3.5 6v5c0 5 4 9 8.5 10 4.5-1 8.5-5 8.5-10V6L12 3ZM8.4 11.8l2.6 2.6 4.6-5',
  reportar: 'M5 5.5h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2ZM3.8 7.2 12 13l8.2-5.8',
  codigo: 'M8 7l-5 5 5 5M16 7l5 5-5 5M13.8 5l-3.6 14',
  menu: 'M4 8h16M4 16h16',
  cerrar: 'M6 6l12 12M18 6 6 18',
  sol: 'M12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8ZM12 2.5v2m0 15v2M2.5 12h2m15 0h2M5.3 5.3l1.4 1.4m10.6 10.6 1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4',
  luna: 'M20 14.2A8.5 8.5 0 1 1 9.8 4a6.8 6.8 0 0 0 10.2 10.2Z',
  marcador: 'M7.5 3.5h9a1.5 1.5 0 0 1 1.5 1.5v15.5l-6-4-6 4V5a1.5 1.5 0 0 1 1.5-1.5ZM9.5 8h5',
  conectar: 'M9 3v5M15 3v5M6 8h12v3.5a6 6 0 0 1-12 0ZM12 17.5V21',
  app: 'M12 3.5v11M7.5 10.5 12 15l4.5-4.5M4.5 19.5h15',
  blog: 'M4 5h12.5v14H6a2 2 0 0 1-2-2ZM16.5 9H20v8a2 2 0 0 1-2 2h-1.5M7 8.8h6.5M7 12.2h6.5M7 15.6h4',
  falla: 'M12 3l7.5 3v5.5c0 4.6-3.1 7.9-7.5 9.5-4.4-1.6-7.5-4.9-7.5-9.5V6ZM12 8v4.5M12 15.8v.2',
};

export const TRAZOS = {
  ...ICONOS,
  ...MENU,
  pausa: 'M9 6v12M15 6v12',
  sigue: 'M8 5.5v13l10.5-6.5Z',
  indice: 'M4 4h6v6H4ZM14 4h6v6h-6ZM4 14h6v6H4ZM14 14h6v6h-6Z',
  comparte: 'M12 15V3.5M8 7l4-3.5L16 7M5 12v8.5h14V12',
  lupa: 'M10.5 4a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13ZM15.5 15.5 20.5 20.5',
  filtros:
    'M3 7h3m5 0h10M3 17h10m5 0h3M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0ZM18 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z',
};
