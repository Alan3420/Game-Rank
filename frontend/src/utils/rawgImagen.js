// RAWG sirve sus imagenes originales (a menudo 1920px o mas) pero acepta
// pedirlas recortadas o reducidas cambiando la ruta. Asi una miniatura de
// 300px no descarga una imagen de 1 MB.
// - 'crop':  recorte 600x400 (3:2), para las piezas de catalogo y galeria
// - 'thumb': recorte 200x?, para filas de lista
// - 'wide':  ancho 1280, para fondos y escenarios grandes
var RUTAS = {
  crop: '/media/crop/600/400/',
  thumb: '/media/resize/420/-/',
  wide: '/media/resize/1280/-/'
};

export function imagenRawg(url, variante) {
  if (!url || !variante || !RUTAS[variante]) {
    return url;
  }
  // solo URLs de medios de RAWG sin transformar ya
  if (url.indexOf('media.rawg.io/media/') === -1 || /\/media\/(crop|resize)\//.test(url)) {
    return url;
  }
  return url.replace('/media/', RUTAS[variante]);
}
