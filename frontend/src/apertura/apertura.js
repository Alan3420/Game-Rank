// Apertura de la galeria: la primera vez que se entra en la sesion, la sala
// se monta delante (rail, marcos, nombre; ver index.html) mientras la
// primera vista carga detras. La obra baja a su marco segun llega lo que
// esa vista necesita: las peticiones a la API, las fuentes y lo que cada
// vista pida esperar (los trailers de la Home). Al terminar, la obra se
// aparta, la web se ve a traves del marco y la camara entra en el.
import { nextTick } from 'vue';
import { t } from '../i18n';
import { esTelefono } from '../utils/esTelefono.js';

const MINIMO_MS = 3000;          // lo que dura como poco, aunque la red vaya sobrada
const MINIMO_QUIETO_MS = 1200;   // con movimiento reducido no hay nada que mirar
const MAXIMO_MS = 12000;         // con red muy lenta se entra igual
const MAXIMO_TELEFONO_MS = 6000; // en el telefono la paciencia es menor
const DESCENSO_DESDE_MS = 1500;  // la obra empieza a bajar cuando los marcos ya estan
const CALMA_MS = 250;            // sin peticiones nuevas durante este rato, la vista ha cargado
const CLAVE_VISTA = 'gr-apertura';

var raiz = null;
var activa = false;
var inicio = 0;
var hechas = 0;
var total = 0;
var ultimaActividad = 0;
var completa = false;
var saltar = false;
var fotograma = 0;
var mostrado = 0;
var anterior = 0;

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

function sinMovimiento() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function aperturaActiva() {
    return activa;
}

// Una tarea que la apertura espera. Devuelve con que darla por hecha; fuera
// de la apertura no hace nada.
export function tareaApertura() {
    if (!activa) return function () { };
    total++;
    ultimaActividad = performance.now();
    var hecha = false;
    return function () {
        if (hecha) return;
        hecha = true;
        hechas++;
        ultimaActividad = performance.now();
    };
}

export function esperarEnApertura(promesa) {
    var fin = tareaApertura();
    Promise.resolve(promesa).catch(function () { }).finally(fin);
    return promesa;
}

// ── la obra baja a su marco ──
var obra = null;

function trazarObra(fraccion) {
    if (fraccion < 0.002) return '';
    // el mismo trapecio en perspectiva que la pantalla de carga del login
    var izquierda = (39.81 + fraccion * 96.38).toFixed(2);
    var derecha = (46.45 + fraccion * 83.1).toFixed(2);
    return 'M29.2 39.81 L66.48 46.45 L66.48 ' + derecha + ' L29.2 ' + izquierda + 'Z';
}

function objetivo(ahora) {
    if (completa) return 1;
    var datos = total ? hechas / total : 0;
    var minimo = sinMovimiento() ? MINIMO_QUIETO_MS : MINIMO_MS;
    var desde = sinMovimiento() ? 0 : DESCENSO_DESDE_MS;
    var tiempo = Math.max(0, (ahora - inicio - desde) / (minimo - desde));
    return Math.min(datos, tiempo, 0.98);
}

function pintar(ahora) {
    var dt = anterior ? ahora - anterior : 16;
    anterior = ahora;
    var meta = objetivo(ahora);
    // se acerca con suavidad y nunca retrocede; al final, mas deprisa
    if (meta > mostrado) mostrado += (meta - mostrado) * (1 - Math.exp(-dt / (completa ? 90 : 160)));
    if (obra) obra.setAttribute('d', trazarObra(mostrado));
    fotograma = requestAnimationFrame(pintar);
}

// ── salida: la camara entra en el marco ──
function puntosDeLaObra(svg) {
    var matriz = svg.getScreenCTM();
    if (!matriz) return null;
    return [[29.2, 39.81], [66.48, 46.45], [66.48, 129.55], [29.2, 136.19]].map(function (p) {
        var punto = new DOMPoint(p[0], p[1]).matrixTransform(matriz);
        return [punto.x, punto.y];
    });
}

function dentro(quad, x, y) {
    for (var i = 0; i < 4; i++) {
        var a = quad[i];
        var b = quad[(i + 1) % 4];
        if ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]) < 0) return false;
    }
    return true;
}

function escalar(quad, centro, escala) {
    return quad.map(function (p) {
        return [centro[0] + (p[0] - centro[0]) * escala, centro[1] + (p[1] - centro[1]) * escala];
    });
}

// la escala a la que el marco ya contiene toda la pantalla
function escalaFinal(quad, centro, ancho, alto) {
    var escala = 1;
    var esquinas = [[0, 0], [ancho, 0], [ancho, alto], [0, alto]];
    while (escala < 2000) {
        var crecido = escalar(quad, centro, escala);
        if (esquinas.every(function (e) { return dentro(crecido, e[0], e[1]); })) break;
        escala *= 1.08;
    }
    return escala * 1.1;
}

function recorte(quad, ancho, alto) {
    var hueco = quad.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); });
    return 'M0 0H' + ancho + 'V' + alto + 'H0Z M' + hueco.join(' L') + 'Z';
}

function suavizar(t) {
    // entra despacio y acelera: la camara se mete en el cuadro
    return t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2;
}

function animar(duracion, alAvanzar) {
    return new Promise(function (resolve) {
        var desde = performance.now();
        function paso(ahora) {
            var t = Math.min((ahora - desde) / duracion, 1);
            alAvanzar(t);
            if (t < 1) requestAnimationFrame(paso);
            else resolve();
        }
        requestAnimationFrame(paso);
    });
}

async function entrarEnElMarco() {
    var svg = raiz.querySelector('.ap__mark');
    var fondo = raiz.querySelector('.ap__fondo');
    var hueco = fondo && fondo.querySelector('path');
    var quad = svg && hueco ? puntosDeLaObra(svg) : null;
    if (!quad) return fundir();

    // el suelo de la sala pasa a ser un trazado con el hueco del marco
    var ancho = window.innerWidth;
    var alto = window.innerHeight;
    var caja = svg.getBoundingClientRect();
    var centro = [
        (quad[0][0] + quad[1][0] + quad[2][0] + quad[3][0]) / 4,
        (quad[0][1] + quad[1][1] + quad[2][1] + quad[3][1]) / 4
    ];
    var cerrado = escalar(quad, centro, 0.001);
    fondo.style.fill = getComputedStyle(raiz).backgroundColor;
    hueco.setAttribute('d', recorte(cerrado, ancho, alto));
    raiz.style.background = 'transparent';

    // la obra se aparta y la web aparece dentro del marco
    raiz.classList.add('is-ventana');
    await animar(380, function (t) {
        hueco.setAttribute('d', recorte(escalar(quad, centro, Math.max(t, 0.001)), ancho, alto));
    });
    hueco.setAttribute('d', recorte(quad, ancho, alto));
    await espera(360);

    raiz.classList.add('is-saliendo');
    var final = escalaFinal(quad, centro, ancho, alto);
    var registro = Math.log(final);
    var ox = centro[0] - caja.left;
    var oy = centro[1] - caja.top;
    svg.style.transformOrigin = '0 0';
    await animar(1050, function (t) {
        var escala = Math.exp(registro * suavizar(t));
        svg.style.transform = 'translate(' + (ox * (1 - escala)) + 'px, ' + (oy * (1 - escala)) + 'px) scale(' + escala + ')';
        hueco.setAttribute('d', recorte(escalar(quad, centro, escala), ancho, alto));
    });
}

async function fundir() {
    raiz.classList.add('is-fundido');
    await espera(340);
}

// la primera vista esta lista cuando no queda nada pendiente y lleva un rato
// sin pedir nada nuevo
async function esperarPrimeraVista(router) {
    var finRuta = tareaApertura();
    router.isReady().catch(function () { }).finally(finRuta);
    if (document.fonts) esperarEnApertura(document.fonts.ready);

    await router.isReady().catch(function () { });
    await nextTick();
    await dosFotogramas();

    var minimo = sinMovimiento() ? MINIMO_QUIETO_MS : MINIMO_MS;
    var maximo = esTelefono() ? MAXIMO_TELEFONO_MS : MAXIMO_MS;
    while (!saltar) {
        var ahora = performance.now();
        if (ahora - inicio >= maximo) break;
        var calma = hechas >= total && ahora - ultimaActividad >= CALMA_MS;
        if (calma && ahora - inicio >= minimo) break;
        await espera(60);
    }
}

function alPulsar(evento) {
    if (evento.key === 'Escape') saltar = true;
}

export async function iniciarApertura(router) {
    raiz = document.getElementById('apertura');
    if (!raiz) return;
    if (document.documentElement.classList.contains('sin-apertura')) {
        raiz.remove();
        raiz = null;
        return;
    }

    activa = true;
    inicio = typeof window.__aperturaInicio === 'number' ? window.__aperturaInicio : performance.now();
    raiz.classList.add('is-viva');
    // el HTML trae el aviso en ingles: aqui ya se sabe el idioma
    var aviso = raiz.querySelector('.ap__sr');
    if (aviso) aviso.textContent = t('varios.apertura.abriendo');
    obra = raiz.querySelector('.ap__obra');
    var app = document.getElementById('app');
    if (app) app.inert = true;
    document.addEventListener('keydown', alPulsar);
    fotograma = requestAnimationFrame(pintar);

    try {
        await esperarPrimeraVista(router);

        completa = true;
        raiz.setAttribute('aria-busy', 'false');
        var mensaje = raiz.querySelector('.ap__sr');
        if (mensaje) mensaje.textContent = t('varios.apertura.abierta');

        if (saltar || sinMovimiento()) {
            await fundir();
        } else {
            // la obra termina de colgarse y la sala se queda encendida
            await espera(320);
            raiz.classList.add('is-lista');
            await espera(220);
            await entrarEnElMarco();
        }
    } catch (error) {
        // cualquier fallo de la animacion no puede dejar la web tapada
    }

    cancelAnimationFrame(fotograma);
    document.removeEventListener('keydown', alPulsar);
    if (app) app.inert = false;
    try {
        sessionStorage.setItem(CLAVE_VISTA, '1');
    } catch (error) {
        // sin sessionStorage la apertura se vera en cada recarga
    }
    raiz.remove();
    raiz = null;
    activa = false;
}
