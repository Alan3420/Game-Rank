// Peticiones de la Home del jugador. Viven aparte para que la pantalla de
// carga del login pueda adelantarlas con las mismas claves y parametros.
import { obtenerJuegosFiltrados } from '../../services/catalog_filters.js';
import { obtenerTendencias } from '../../services/tendencias.js';
import { obtenerListaDeFavoritos } from '../../services/favorites_area.js';
import { obtenerParaTi } from '../../services/recomendaciones.js';

// la pared tiene tres pantallas: el trailer principal y dos laterales
export const TRAILERS_PARED = 3;
export const POR_PAGINA_PROXIMOS = 5;
export const ORDEN_DESCUBRIR_INICIAL = '-added';

// Fecha local AAAA-MM-DD (RAWG filtra por dias, no por horas)
export function fechaISO(fecha) {
  var mes = String(fecha.getMonth() + 1).padStart(2, '0');
  var dia = String(fecha.getDate()).padStart(2, '0');
  return fecha.getFullYear() + '-' + mes + '-' + dia;
}

export const peticionesHome = {

  favoritos: function () {
    return obtenerListaDeFavoritos();
  },

  paraTi: function () {
    return obtenerParaTi();
  },

  descubrir: function (pagina, ordering) {
    return obtenerJuegosFiltrados(pagina, 20, { ordering: ordering });
  },

  // RAWG casi no tiene Metacritic de lo reciente: el ranking del año usa la
  // valoracion de sus jugadores (0-5)
  mejoresDelAnio: function () {
    var hoy = new Date();
    return obtenerJuegosFiltrados(1, 10, {
      ordering: '-rating',
      dates: hoy.getFullYear() + '-01-01,' + fechaISO(hoy)
    });
  },

  novedades: function () {
    var hoy = new Date();
    var inicioMes = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
    return obtenerJuegosFiltrados(1, 5, {
      ordering: '-added',
      dates: fechaISO(inicioMes) + ',' + fechaISO(hoy)
    });
  },

  tendencias: function () {
    return obtenerTendencias();
  },

  // /content/release solo mira hasta el 31 de diciembre del año en curso (a
  // final de año se queda vacio): pedimos los mas esperados de los proximos
  // doce meses al catalogo
  proximos: function (pagina) {
    var manana = new Date();
    manana.setDate(manana.getDate() + 1);
    var dentroDeUnAnio = new Date(manana.getFullYear() + 1, manana.getMonth(), manana.getDate());
    return obtenerJuegosFiltrados(pagina, POR_PAGINA_PROXIMOS, {
      ordering: '-added',
      dates: fechaISO(manana) + ',' + fechaISO(dentroDeUnAnio)
    });
  }
};

// claves con las que se reservan y se recogen
export function claveHome(nombre, ...partes) {
  return ['home', nombre].concat(partes).join(':');
}
