// La geometria del simbolo (la misma que BrandMark) separada por piezas para
// animarlas: la pantalla de carga y la despedida al cerrar sesion
export const RAIL = 'M0 -18.48 L234.32 65.75 L0 -8.8Z';
export const MARCOS = [
  'M0 0 L92 26.99 L92 149.01 L0 176Z M12 160.96 L83.68 142.8 L83.68 33.2 L12 15.04Z',
  'M112 32.85 L167.2 49.05 L167.2 126.95 L112 143.15Z M119.52 133.72 L161.89 122.99 L161.89 53.01 L119.52 42.28Z',
  'M179.2 52.57 L212.32 62.28 L212.32 113.72 L179.2 123.43Z M184.03 117.38 L208.81 111.1 L208.81 64.9 L184.03 58.62Z'
];
export const OBRA = 'M29.2 39.81 L66.48 46.45 L66.48 129.55 L29.2 136.19Z';
// la obra es un trapecio en perspectiva: el lado cercano mide mas que el
// lejano, asi que el borde que baja se inclina igual que el marco y al
// llegar al final coincide con la obra sin salirse
const ALTO_IZQ = 96.38;
const ALTO_DER = 83.1;

// la obra colgada hasta una fraccion de su alto
export function trazarObra(fraccion) {
  if (fraccion < 0.002) return '';
  var izquierda = (39.81 + fraccion * ALTO_IZQ).toFixed(2);
  var derecha = (46.45 + fraccion * ALTO_DER).toFixed(2);
  return 'M29.2 39.81 L66.48 46.45 L66.48 ' + derecha + ' L29.2 ' + izquierda + 'Z';
}
