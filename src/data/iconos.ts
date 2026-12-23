// Los dibujos de la web, en trazos de 24 × 24. Se usan con <use href="#i-nombre" />.
import { ICONOS } from '../lib/vistas';

/** Los del menú. */
const MENU = {
  casos: 'M3 6.5h6l2 2.5h10v10.5H3Z',
  guia: 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18ZM8 12.3l2.8 2.8L16 9.5',
  manifiesto: 'M6 3.5h9l3.5 3.5v13.5H6ZM9.5 10h5.5M9.5 13.5h5.5M9.5 17h3',
  credencial:
    'M3 5.5h18v13H3ZM8.5 9a1.8 1.8 0 1 1 0 3.6 1.8 1.8 0 0 1 0-3.6ZM5.8 15.8c.6-2 4.8-2 5.4 0M14.5 10h3.5M14.5 13.5h3.5',
  cifras: 'M3.5 20h17M6.5 16.5v-5M12 16.5v-11M17.5 16.5v-8',
  oficial: 'M6 3.5h12v17H6ZM9.5 8h5M9.5 11.5h5M9.5 16.5h2.5',
  falla: 'M12 3l7.5 3v5.5c0 4.6-3.1 7.9-7.5 9.5-4.4-1.6-7.5-4.9-7.5-9.5V6ZM12 8v4.5M12 15.8v.2',
  viene: 'M3.5 17 9.5 11l4 4 7-8M15 7h5.5v5.5',
  conectar: 'M9 3v5M15 3v5M6 8h12v3.5a6 6 0 0 1-12 0ZM12 17.5V21',
  app: 'M12 3.5v11M7.5 10.5 12 15l4.5-4.5M4.5 19.5h15',
  blog: 'M4 5h12.5v14H6a2 2 0 0 1-2-2ZM16.5 9H20v8a2 2 0 0 1-2 2h-1.5M7 8.8h6.5M7 12.2h6.5M7 15.6h4',
  git: 'M7 8.5v7M7 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM7 15.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM17 4.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM17 9.5c0 3.8-3.5 4.5-10 4.5',
  reportar: 'M4 5h16v11.5h-8.5L7.5 20v-3.5H4ZM12 8v5M9.5 10.5h5',
};

export const TRAZOS = {
  ...ICONOS,
  ...MENU,
  lupa: 'M10.5 4a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13ZM15.5 15.5 20.5 20.5',
  filtros:
    'M3 7h3m5 0h10M3 17h10m5 0h3M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0ZM18 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z',
};
