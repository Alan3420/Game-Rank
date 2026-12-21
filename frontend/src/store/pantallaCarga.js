import { reactive, nextTick } from 'vue';
import { reservar } from './precarga.js';
import { recogerTrailers } from '../services/trailers.js';
import { imagenRawg } from '../utils/rawgImagen.js';
import { peticionesHome, claveHome, TRAILERS_PARED } from '../components/Home/peticionesHome.js';

// Pantalla de carga al iniciar sesion: el simbolo de la galeria con la obra
// colgandose del rail segun llegan los datos de la vista de destino. Se abre
// al enviar el formulario; si el servidor rechaza las credenciales, la sala
// hace el recorrido inverso y devuelve al usuario al formulario.
const MINIMO_MS = 3000;   // tiempo minimo en pantalla aunque la red vaya sobrada
const MAXIMO_MS = 15000;  // con red muy lenta se entra igual: la vista tiene sus esqueletos
const CUELGUE_MS = 420;   // la obra ya colgada se ve un instante antes de salir
const RECHAZO_MS = 1250;  // lo que dura la animacion de rechazo antes de salir
// la sala tarda 520ms en irse (ease-out): a la mitad ya casi no tapa el
// formulario, y el aviso de error se abre entonces, a la vista
const DESTAPA_MS = 260;
const TOPE_AUTENTICANDO = 0.7; // hasta donde baja la obra mientras el servidor responde
// el cuelgue cuenta dentro del minimo: en red rapida todo dura unos 3 s
const ESPERA_MS = MINIMO_MS - CUELGUE_MS;

// la pestaña inicial de "Discover" en la Home
const ORDEN_DESCUBRIR = '-added';

export const pantallaCarga = reactive({
    activa: false,
    completa: false,
    rechazada: false,
    autenticando: false,
    // id del elemento que recibe el foco al cerrarse (por defecto, el contenido)
    focoAlSalir: null,
    inicio: 0,
    hechas: 0,
    total: 0,
    minimoMs: ESPERA_MS,

    // fraccion real de datos llegados, sin adelantarse al tiempo minimo;
    // mientras se comprueban las credenciales la obra baja con el tiempo
    // hasta un tope, y si se rechazan vuelve a cero
    objetivo(ahora) {
        if (this.rechazada) return 0;
        if (this.completa) return 1;
        var datos = this.autenticando ? TOPE_AUTENTICANDO : (this.total ? this.hechas / this.total : 1);
        var tiempo = (ahora - this.inicio) / this.minimoMs;
        return Math.min(datos, tiempo, 0.98);
    }
});

function espera(ms) {
    return new Promise(function (resolve) {
        setTimeout(resolve, ms);
    });
}

function dosFotogramas() {
    return new Promise(function (resolve) {
        requestAnimationFrame(function () {
            requestAnimationFrame(resolve);
        });
    });
}

function precargarImagen(url) {
    if (!url) return null;
    return new Promise(function (resolve) {
        var imagen = new Image();
        imagen.onload = resolve;
        imagen.onerror = resolve;
        imagen.src = url;
    });
}

function tareasHome() {
    return [
        // la caché de trailers queda en sessionStorage y la Home la lee
        recogerTrailers(TRAILERS_PARED, function () { }).then(function (lista) {
            var primero = lista && lista[0];
            return precargarImagen(primero && primero.imge_url ? imagenRawg(primero.imge_url, 'wide') : null);
        }),
        // "Discover" va detras de favoritos: abre en "For you" si hay
        // recomendaciones y, si no, en la pestaña popular
        reservar(claveHome('favoritos'), peticionesHome.favoritos).then(function () {
            return reservar(claveHome('paraTi'), peticionesHome.paraTi);
        }).then(function (recomendadas) {
            if (recomendadas && recomendadas.games && recomendadas.games.length) return null;
            return reservar(claveHome('descubrir', 1, ORDEN_DESCUBRIR), function () {
                return peticionesHome.descubrir(1, ORDEN_DESCUBRIR);
            });
        }),
        reservar(claveHome('mejoresDelAnio'), peticionesHome.mejoresDelAnio),
        reservar(claveHome('novedades'), peticionesHome.novedades),
        reservar(claveHome('tendencias'), peticionesHome.tendencias),
        reservar(claveHome('proximos', 1), function () {
            return peticionesHome.proximos(1);
        }),
        // la sala de proyeccion (GSAP) se importa bajo demanda
        import('../components/Home/proyeccion.js')
    ];
}

// otra ruta: basta con traer el codigo de su vista
function tareasRuta(router, destino) {
    var tareas = [];
    router.resolve(destino).matched.forEach(function (ruta) {
        var vista = ruta.components && ruta.components.default;
        if (typeof vista === 'function') tareas.push(vista());
    });
    return tareas;
}

// Al enviar el login: la obra empieza a bajar mientras se comprueban las
// credenciales, sin pasar del tope hasta que el servidor acepta
export function abrirCarga() {
    pantallaCarga.inicio = performance.now();
    pantallaCarga.hechas = 0;
    pantallaCarga.total = 1;
    pantallaCarga.completa = false;
    pantallaCarga.rechazada = false;
    pantallaCarga.autenticando = true;
    pantallaCarga.focoAlSalir = null;
    pantallaCarga.activa = true;
}

// credenciales rechazadas: recorrido inverso y vuelta al formulario
export async function rechazarCarga(focoAlSalir) {
    if (!pantallaCarga.activa) return;
    pantallaCarga.rechazada = true;
    await espera(RECHAZO_MS);
    pantallaCarga.focoAlSalir = focoAlSalir || null;
    pantallaCarga.activa = false;
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) await espera(DESTAPA_MS);
}

// cualquier otro fallo (sin conexion): se cierra sin mas
export function cerrarCarga(focoAlSalir) {
    pantallaCarga.focoAlSalir = focoAlSalir || null;
    pantallaCarga.activa = false;
}

export async function entrarConCarga(router, destino) {
    if (!pantallaCarga.activa) abrirCarga();

    var tareas = destino === '/' ? tareasHome() : tareasRuta(router, destino);
    if (document.fonts) tareas.push(document.fonts.ready);

    // la autenticacion ya cuenta como hecha
    pantallaCarga.autenticando = false;
    pantallaCarga.hechas = 1;
    pantallaCarga.total = 1 + tareas.length;
    var seguidas = tareas.map(function (tarea) {
        return Promise.resolve(tarea).catch(function () { }).finally(function () {
            pantallaCarga.hechas++;
        });
    });

    await Promise.race([Promise.allSettled(seguidas), espera(MAXIMO_MS)]);
    var resto = ESPERA_MS - (performance.now() - pantallaCarga.inicio);
    if (resto > 0) await espera(resto);

    try {
        await router.push(destino);
    } catch (error) {
        // una navegacion cancelada no debe dejar la pantalla puesta
    }
    await nextTick();
    await dosFotogramas();

    pantallaCarga.completa = true;
    await espera(CUELGUE_MS);
    pantallaCarga.activa = false;
}
