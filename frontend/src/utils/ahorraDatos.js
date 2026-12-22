// El telefono pide gastar poco (ahorro de datos) o la red es lenta. Safari no
// da este dato: alli se comporta como siempre
export function ahorraDatos() {
  const red = navigator.connection;
  return Boolean(red && (red.saveData || /(^|-)(2g|3g)$/.test(red.effectiveType || '')));
}
