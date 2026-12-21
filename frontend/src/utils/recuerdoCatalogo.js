// La ultima pagina vista del catalogo. Al volver de una ficha se pinta al
// momento, con el scroll donde estaba, en vez de pedirla otra vez.
const CADUCA_MS = 10 * 60 * 1000;

let recuerdo = null;

function claveDe(consulta) {
  const partes = Object.keys(consulta || {}).sort().map((k) => k + '=' + consulta[k]);
  // los favoritos y estados son de quien ha iniciado sesion
  return (localStorage.getItem('token') || '') + '?' + partes.join('&');
}

export function guardarCatalogo(consulta, datos) {
  recuerdo = { clave: claveDe(consulta), hora: Date.now(), datos };
}

export function leerCatalogo(consulta) {
  if (!recuerdo || recuerdo.clave !== claveDe(consulta) || Date.now() - recuerdo.hora > CADUCA_MS) return null;
  return recuerdo.datos;
}
