// Idiomas de la interfaz. Sin libreria: un estado reactivo con el idioma y
// t() que busca la frase en el diccionario. Como t() lee el estado, cualquier
// plantilla que la use se repinta sola al cambiar de idioma.
//
//   t('cabecera.catalogo')                     -> "Catalog" / "Catálogo"
//   t('catalogo.juegos', { n: 3 })             -> plural segun n
//   t('ficha.resenas.galeriaDe', { apodo: 'ada' }) -> "{apodo}" se sustituye
//
// Una frase con plural es un objeto { one, other } (Intl.PluralRules).
// Lo que falte en espanol cae al ingles, que es el diccionario completo.
//
// Los textos viven en textos/<zona>.js con los dos idiomas juntos:
//   export default { en: { ... }, es: { ... } }
// y el nombre del archivo es el primer tramo de la clave (cabecera.js -> 'cabecera.x')
import { reactive } from 'vue';
import { transicionarIdioma } from './transicion.js';

export const IDIOMAS = ['en', 'es'];
const DICCIONARIOS = { en: {}, es: {} };
const zonas = import.meta.glob('./textos/*.js', { eager: true });
Object.keys(zonas).forEach(function (ruta) {
  var zona = ruta.replace('./textos/', '').replace('.js', '');
  IDIOMAS.forEach(function (i) { DICCIONARIOS[i][zona] = zonas[ruta].default[i]; });
});
const en = DICCIONARIOS.en;
const CLAVE = 'gr-idioma';
const LOCALES = { en: 'en-US', es: 'es-ES' };

function guardado() {
  try {
    var valor = localStorage.getItem(CLAVE);
    return IDIOMAS.includes(valor) ? valor : null;
  } catch (e) {
    return null;
  }
}

// sin eleccion previa manda el idioma principal del navegador
function delNavegador() {
  var principal = (navigator.languages && navigator.languages[0]) || navigator.language || 'en';
  return /^es\b/i.test(principal) ? 'es' : 'en';
}

export const idioma = reactive({ actual: guardado() || delNavegador() });

document.documentElement.lang = idioma.actual;

export function locale() {
  return LOCALES[idioma.actual];
}

function buscar(dic, clave) {
  var partes = clave.split('.');
  var nodo = dic;
  for (var i = 0; i < partes.length; i++) {
    if (nodo == null) return undefined;
    nodo = nodo[partes[i]];
  }
  return nodo;
}

function rellenar(texto, params) {
  if (!params) return texto;
  return texto.replace(/\{(\w+)\}/g, function (todo, nombre) {
    return params[nombre] !== undefined ? params[nombre] : todo;
  });
}

export function t(clave, params) {
  var valor = buscar(DICCIONARIOS[idioma.actual], clave);
  if (valor === undefined) valor = buscar(en, clave);
  if (valor === undefined) {
    if (import.meta.env.DEV) console.warn('[i18n] falta la frase: ' + clave);
    return clave;
  }
  if (typeof valor === 'object') {
    var n = params && params.n !== undefined ? Number(params.n) : 0;
    var forma = new Intl.PluralRules(locale()).select(n);
    valor = valor[forma] !== undefined ? valor[forma] : valor.other;
    params = Object.assign({}, params, { n: numero(n) });
  }
  return rellenar(valor, params);
}

// nombres que llegan de RAWG en ingles (generos, clasificacion ESRB): si el
// diccionario rawg los conoce se traducen; si no, se quedan como vienen
export function datoRawg(tipo, valor) {
  if (!valor) return valor;
  var tabla = DICCIONARIOS[idioma.actual].rawg;
  var hallado = tabla && tabla[tipo] && tabla[tipo][String(valor).toLowerCase().replace(/:\s*$/, '').trim()];
  return hallado || valor;
}

export function numero(n, opciones) {
  return Number(n || 0).toLocaleString(locale(), opciones);
}

export function fecha(valor, opciones) {
  var d = valor instanceof Date ? valor : new Date(valor);
  if (isNaN(d.getTime())) return null;
  return d.toLocaleDateString(locale(), opciones);
}

// en la vista abierta el texto se descifra al idioma nuevo (transicion.js)
export function cambiarIdioma(nuevo) {
  if (!IDIOMAS.includes(nuevo) || nuevo === idioma.actual) return;
  return transicionarIdioma(function () { aplicarIdioma(nuevo); });
}

function aplicarIdioma(nuevo) {
  idioma.actual = nuevo;
  document.documentElement.lang = nuevo;
  try { localStorage.setItem(CLAVE, nuevo); } catch (e) { /* sin almacenamiento: solo esta visita */ }
  window.dispatchEvent(new CustomEvent('gr-idioma', { detail: nuevo }));
}

// $t, $n y $fecha en las plantillas de los componentes de opciones
export const pluginIdioma = {
  install(app) {
    app.config.globalProperties.$t = t;
    app.config.globalProperties.$n = numero;
    app.config.globalProperties.$fecha = fecha;
    app.config.globalProperties.$idioma = idioma;
  },
};
