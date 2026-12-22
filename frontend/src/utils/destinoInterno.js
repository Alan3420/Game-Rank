// pagina que se pidio antes de iniciar sesion; solo rutas internas
export function destinoInterno(redirect) {
  if (typeof redirect !== 'string' || redirect.charAt(0) !== '/' || redirect.charAt(1) === '/') {
    return '/';
  }
  return redirect;
}
