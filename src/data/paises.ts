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
    pais: 'Uruguay',
    nombre: 'brechasuy.com',
    url: 'https://brechasuy.com/',
    bandera:
      '<path fill="#fff" d="M0 0h18v12H0z"/><path fill="#0038a8" d="M7 1.33h11v1.34H7zM7 4h11v1.33H7zM0 6.67h18V8H0zM0 9.33h18v1.34H0z"/><circle cx="3.5" cy="3.3" r="1.9" fill="#fcd116"/>',
  },
  {
    pais: 'Colombia',
    nombre: 'brechas.co',
    url: 'https://brechas.co/',
    bandera:
      '<path fill="#fcd116" d="M0 0h18V7H0z"/><path fill="#003893" d="M0 6h18V10H0z"/><path fill="#ce1126" d="M0 9h18V12H0z"/>',
  },
] as const;
