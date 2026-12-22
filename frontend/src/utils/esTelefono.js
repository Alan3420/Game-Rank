// Pantalla de telefono, en vertical o tumbado: se toca con el dedo y es
// estrecha o baja
export const esTelefono = () =>
  window.matchMedia('(pointer: coarse) and (max-width: 760px), (pointer: coarse) and (max-height: 520px)').matches;
