// Las curvas de la galeria para las animaciones hechas en JS (WAAPI no lee
// variables CSS). SALE, VIAJE y RECORRE son --gd-ease, --gd-ease-viaje y
// --gd-ease-recorre de styles/card-world.css;
// e2e/movimiento.spec.js comprueba que no se separen. CAJON solo vive aqui.
//
//   SALE     llega deprisa y se posa: entradas, luces, cartelas
//   VIAJE    una obra cambia de sitio: arranca con peso y frena larga
//   RECORRE  una luz o un trazo que cruza la pieza de punta a punta
//   CAJON    un panel que vuelve a su sitio tras soltarlo
export const SALE = 'cubic-bezier(0.16, 1, 0.3, 1)';
export const VIAJE = 'cubic-bezier(0.5, 0.05, 0.1, 1)';
export const RECORRE = 'cubic-bezier(0.45, 0.05, 0.2, 1)';
export const CAJON = 'cubic-bezier(0.32, 0.72, 0, 1)';
