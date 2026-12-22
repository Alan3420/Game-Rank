// La pagina no se mueve mientras se escribe. Con el campo dentro de algo
// pegado al borde (la cabecera sticky), Chrome y Safari desplazan la pagina en
// cada letra para "ensenar" el cursor aunque ya se vea. En cada pulsacion se
// anota la posicion y, si el navegador la cambia justo despues, se devuelve a
// su sitio dentro del mismo fotograma, antes de pintar. Si el usuario usa la
// rueda o toca la pantalla, se suelta: ese scroll es suyo.
//
//   <input @beforeinput="quietoAlEscribir" ...>
const MARGEN = 150;

let guardia = null;

export function quietoAlEscribir() {
  const x = window.scrollX;
  const y = window.scrollY;
  if (guardia) guardia.quitar();
  const alMover = () => {
    if (window.scrollY !== y || window.scrollX !== x) window.scrollTo(x, y);
  };
  const quitar = () => {
    clearTimeout(reloj);
    window.removeEventListener('scroll', alMover);
    window.removeEventListener('wheel', quitar);
    window.removeEventListener('touchstart', quitar);
    if (guardia && guardia.quitar === quitar) guardia = null;
  };
  const reloj = setTimeout(quitar, MARGEN);
  window.addEventListener('scroll', alMover, { passive: true });
  window.addEventListener('wheel', quitar, { passive: true });
  window.addEventListener('touchstart', quitar, { passive: true });
  guardia = { quitar };
}
