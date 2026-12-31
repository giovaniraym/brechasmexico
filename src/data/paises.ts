// Los registros hermanos: la misma iniciativa en otros países. Salen en el pie de todas las páginas.
// Solo van brechas.es y los que enlaza midudev en su pie. Al agregar uno, dibuja su bandera en 18 × 12.

/** Cada registro: su país, su nombre, su dirección y el interior del SVG de su bandera. */
export const PAISES = [
  {
    pais: 'España',
    nombre: 'brechas.es',
    url: 'https://brechas.es/',
    bandera: '<path fill="#c60b1e" d="M0 0h18v12H0z"/><path fill="#ffc400" d="M0 3h18v6H0z"/>',
  },
  {
    pais: 'Argentina',
    nombre: 'brechasar.com',
    url: 'https://brechasar.com/',
    bandera:
      '<path fill="#74acdf" d="M0 0h18v12H0z"/><path fill="#fff" d="M0 4h18v4H0z"/><circle cx="9" cy="6" r="1.3" fill="#f6b40e"/>',
  },
  {
    pais: 'Uruguay',
    nombre: 'brechasuy.com',
    url: 'https://brechasuy.com/',
    bandera:
      '<path fill="#fff" d="M0 0h18v12H0z"/><path fill="#0038a8" d="M7 1.33h11v1.34H7zM7 4h11v1.33H7zM0 6.67h18V8H0zM0 9.33h18v1.34H0z"/><circle cx="3.5" cy="3.3" r="1.9" fill="#fcd116"/>',
  },
  {
    pais: 'Suiza',
    nombre: 'datenlecks.ch',
    url: 'https://datenlecks.ch/',
    bandera:
      '<path fill="#da291c" d="M0 0h18v12H0z"/><path fill="#fff" d="M7.9 2.5h2.2v2.4h2.4v2.2h-2.4v2.4H7.9V7.1H5.5V4.9h2.4z"/>',
  },
  {
    pais: 'Colombia',
    nombre: 'brechas.co',
    url: 'https://brechas.co/',
    bandera:
      '<path fill="#fcd116" d="M0 0h18v6H0z"/><path fill="#003893" d="M0 6h18v3H0z"/><path fill="#ce1126" d="M0 9h18v3H0z"/>',
  },
  {
    pais: 'Francia',
    nombre: 'donneesexposees.fr',
    url: 'https://donneesexposees.fr/',
    bandera:
      '<path fill="#002654" d="M0 0h6v12H0z"/><path fill="#fff" d="M6 0h6v12H6z"/><path fill="#ce1126" d="M12 0h6v12h-6z"/>',
  },
  {
    pais: 'Ecuador',
    nombre: 'filtraciones.ec',
    url: 'https://filtraciones.ec/',
    bandera:
      '<path fill="#ffdd00" d="M0 0h18v6H0z"/><path fill="#034ea2" d="M0 6h18v3H0z"/><path fill="#ed1c24" d="M0 9h18v3H0z"/><ellipse cx="9" cy="6" rx="1.5" ry="2" fill="#7b5b2e"/>',
  },
  {
    pais: 'Reino Unido',
    nombre: 'breaches.co.uk',
    url: 'https://breaches.co.uk/',
    bandera:
      '<path fill="#012169" d="M0 0h18v12H0z"/><path stroke="#fff" stroke-width="2.4" d="m0 0 18 12M18 0 0 12"/><path stroke="#c8102e" stroke-width=".9" d="m0 0 18 12M18 0 0 12"/><path stroke="#fff" stroke-width="4" d="M9 0v12M0 6h18"/><path stroke="#c8102e" stroke-width="2.4" d="M9 0v12M0 6h18"/>',
  },
  {
    pais: 'Guatemala',
    nombre: 'brechasgt.com',
    url: 'https://brechasgt.com/',
    bandera:
      '<path fill="#4997d0" d="M0 0h6v12H0z"/><path fill="#fff" d="M6 0h6v12H6z"/><path fill="#4997d0" d="M12 0h6v12h-6z"/><circle cx="9" cy="6" r="1.3" fill="none" stroke="#5b8c3e" stroke-width=".7"/>',
  },
  {
    pais: 'Panamá',
    nombre: 'esclusas.org',
    url: 'https://esclusas.org/',
    bandera:
      '<path fill="#fff" d="M0 0h18v12H0z"/><path fill="#da121a" d="M9 0h9v6H9z"/><path fill="#072357" d="M0 6h9v6H0z"/><path fill="#072357" d="m4.5 1.4.4 1.2h1.3l-1 .8.4 1.2-1.1-.7-1.1.7.4-1.2-1-.8h1.3z"/><path fill="#da121a" d="m13.5 7.4.4 1.2h1.3l-1 .8.4 1.2-1.1-.7-1.1.7.4-1.2-1-.8h1.3z"/>',
  },
  {
    pais: 'Portugal',
    nombre: 'fugadedados.pt',
    url: 'https://fugadedados.pt/',
    bandera:
      '<path fill="#da291c" d="M0 0h18v12H0z"/><path fill="#046a38" d="M0 0h7.2v12H0z"/><circle cx="7.2" cy="6" r="2.2" fill="#ffe900"/><path fill="#da291c" stroke="#fff" stroke-width=".5" d="M6 4.8h2.4v1.6a1.2 1.2 0 0 1-2.4 0z"/>',
  },
] as const;
