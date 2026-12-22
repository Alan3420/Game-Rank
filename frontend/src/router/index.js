import { prepararAtras } from "../utils/atras.js";
import { falloNavegacion, retirarAviso } from "../utils/falloNavegacion.js";
import { sostenerPosicion, soltarPosicion } from "../utils/sostenerPosicion.js";
import { createRouter, createWebHistory } from "vue-router";
import { estadoAutenticacion } from "../store/autenticacion";
import { t } from "../i18n/index.js";

// la home va en el bundle inicial; el resto de vistas se cargan bajo demanda
import Home from "../components/Home/home.vue";


// publica: se ve sin cuenta. conVuelta: si el visitante inicia sesion desde
// ahi, vuelve a la misma pagina
const routes = [
    {
        path: "/",
        component: Home,
        meta: { title: "inicio", publica: true }
    },
    {
        path: "/login",
        component: () => import("../components/LoginRegister/login_user.vue"),
        meta: { title: "entrar", publica: true }
    },
    {
        path: "/register",
        component: () => import("../components/LoginRegister/register_user.vue"),
        meta: { title: "registro", publica: true }
    },
    {
        path: "/terminos",
        component: () => import("../components/Legal/TerminosCondiciones.vue"),
        meta: { title: "terminos", publica: true }
    },
    {
        path: "/privacidad",
        component: () => import("../components/Legal/PoliticaPrivacidad.vue"),
        meta: { title: "privacidad", publica: true }
    },
    {
        path: "/content/overview",
        component: () => import("../components/Content/contenido.vue"),
        meta: { title: "catalogo" }
    },
    {
        path: "/game/:id",
        component: () => import("../components/GameDetail/GameDetail.vue"),
        meta: { title: "juego", publica: true, conVuelta: true }
    },
    // la galeria de un jugador vista por los demas
    {
        path: "/u/:nickname(\\w{3,30})",
        component: () => import("../components/Jugador/Jugador.vue"),
        meta: { title: "galeria", publica: true, conVuelta: true }
    },
    // retrospectivas de autor: estudio, editora y creador comparten vista
    {
        path: "/studio/:id(\\d+)",
        component: () => import("../components/Autor/Retrospectiva.vue"),
        meta: { title: "estudio", autor: "developer" }
    },
    {
        path: "/publisher/:id(\\d+)",
        component: () => import("../components/Autor/Retrospectiva.vue"),
        meta: { title: "editora", autor: "publisher" }
    },
    {
        path: "/creator/:id(\\d+)",
        component: () => import("../components/Autor/Retrospectiva.vue"),
        meta: { title: "creador", autor: "creator" }
    },
    {
        path: "/compare",
        component: () => import("../components/Comparador/Comparador.vue"),
        meta: { title: "comparar" }
    },
    {
        path: "/guess",
        component: () => import("../components/Adivina/Adivina.vue"),
        meta: { title: "reto" }
    },
    {
        path: "/user/profile",
        component: () => import("../components/User/perfil_user.vue"),
        meta: { title: "tuGaleria" }
    },
    {
        path: "/profile",
        component: () => import("../components/User/perfil_user.vue"),
        meta: { title: "tuGaleria" }
    },
    {
        path: "/admin/users",
        component: () => import("../components/Admin/AdminUsers.vue"),
        meta: { title: "usuarios", requiresAdmin: true }
    },
    {
        path: "/admin/comments",
        component: () => import("../components/Admin/AdminComments.vue"),
        meta: { title: "moderar", requiresAdmin: true }
    },
    {
        path: "/tendencias",
        component: () => import("../components/Tendencias/Tendencias.vue"),
        meta: { title: "tendencias" }
    },
    {
        path: "/:pathMatch(.*)*",
        name: "not-found",
        component: () => import("../components/NotFound/NotFound.vue"),
        meta: { title: "noEncontrada" }
    }
];

const router = createRouter({
    history: createWebHistory(),
    routes: routes,

    // al cambiar de vista se empieza arriba sin animar el salto (respeta
    // reducir movimiento); atras y adelante recuperan la posicion guardada
    scrollBehavior: function (to, from, guardada) {
        if (guardada) {
            sostenerPosicion(guardada.top);
            return guardada;
        }
        return { top: 0 };
    }
});

prepararAtras(router);
// cualquier otra navegacion deja de insistir en la posicion anterior
router.beforeEach(function () { soltarPosicion(); });

// una vista que no se descarga no puede dejar el enlace sin respuesta
router.onError(function (error, to) { falloNavegacion(error, to.fullPath); });
router.afterEach(function (to, from, fallo) { if (!fallo) retirarAviso(); });

// meta.title es la clave de titulos.*; las paginas con nombre propio (un
// juego, un autor, una galeria) lo cambian despues por su cuenta
function ponerTitulo(ruta) {
    document.title = ruta.meta && ruta.meta.title ? t('titulos.base', { pagina: t('titulos.' + ruta.meta.title) }) : 'Game Rank';
}

// al cambiar de idioma se rehace el de la ruta, salvo si la pagina puso el suyo
var tituloAnterior = '';
window.addEventListener('gr-idioma', function () {
    var ruta = router.currentRoute.value;
    if (document.title !== tituloAnterior) return;
    ponerTitulo(ruta);
    tituloAnterior = document.title;
});
router.afterEach(function () { tituloAnterior = document.title; });

router.beforeEach(function (to) {

    ponerTitulo(to);

    var token = localStorage.getItem("token");

    // una direccion que no existe es un 404 tambien para el invitado,
    // no una invitacion a iniciar sesion
    var esDesconocida = to.name === 'not-found';

    if (!token && !esDesconocida && !to.meta.publica) {
        // guardamos a donde iba para devolverle alli tras iniciar sesion
        return { path: "/login", query: { redirect: to.fullPath } };
    }

    if (to.meta && to.meta.requiresAdmin) {
        // Si no es admin sacamos un 404 en vez de un 403 para no
        // delatar que la ruta de admin existe
        if (estadoAutenticacion.usuario && estadoAutenticacion.usuario.role !== 'admin') {
            var partesRuta = to.path.substring(1).split('/');
            return {
                name: "not-found",
                params: { pathMatch: partesRuta }
            };
        }
    }
});


export default router;
