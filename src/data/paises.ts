// Los registros hermanos: la misma iniciativa en otros países. Salen en el pie de todas las páginas.
// Solo van los que ya publican casos. Al agregar uno, dibuja su bandera en 18 × 12.

/** Cada registro: su país, su nombre, su dirección y el interior del SVG de su bandera. */
export const PAISES = [
  {
    pais: 'España',
    nombre: 'brechas.es',
    url: 'https://brechas.es/',
    bandera: '<path fill="#c60b1e" d="M0 0h18v12H0z"/><path fill="#ffc400" d="M0 3h18v6H0z"/>',
  },
  {
    pais: 'Chile',
    nombre: 'datosfiltrados.cl',
    url: 'https://datosfiltrados.cl/',
    bandera:
      '<path fill="#fff" d="M0 0h18v6H0z"/><path fill="#d52b1e" d="M0 6h18v6H0z"/><path fill="#0039a6" d="M0 0h6v6H0z"/><path fill="#fff" d="m3 1.2.42 1.28h1.35l-1.09.8.42 1.28L3 3.77l-1.1.79.42-1.28-1.09-.8h1.35z"/>',
  },
  {
    pais: 'Panamá',
    nombre: 'esclusas.org',
    url: 'https://esclusas.org/',
    bandera:
      '<path fill="#fff" d="M0 0h18v12H0z"/><path fill="#da121a" d="M9 0h9v6H9z"/><path fill="#072357" d="M0 6h9v6H0zM4.5 1.2l.42 1.28h1.35l-1.09.8.42 1.28-1.1-.79-1.1.79.42-1.28-1.09-.8h1.35z"/><path fill="#da121a" d="m13.5 7.2.42 1.28h1.35l-1.09.8.42 1.28-1.1-.79-1.1.79.42-1.28-1.09-.8h1.35z"/>',
  },
  {
    pais: 'Uruguay',
    nombre: 'brechasuy.com',
    url: 'https://brechasuy.com/',
    bandera:
      '<path fill="#fff" d="M0 0h18v12H0z"/><path fill="#0038a8" d="M7 1.33h11v1.34H7zM7 4h11v1.33H7zM0 6.67h18V8H0zM0 9.33h18v1.34H0z"/><circle cx="3.5" cy="3.3" r="1.9" fill="#fcd116"/>',
  },
] as const;
