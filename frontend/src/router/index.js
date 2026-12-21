import { createRouter, createWebHistory } from "vue-router";
import { estadoAutenticacion } from "../store/autenticacion";

// la home va en el bundle inicial; el resto de vistas se cargan bajo demanda
import Home from "../components/Home/home.vue";


// publica: se ve sin cuenta. conVuelta: si el visitante inicia sesion desde
// ahi, vuelve a la misma pagina
const routes = [
    {
        path: "/",
        component: Home,
        meta: { title: "Game Rank - Home", publica: true }
    },
    {
        path: "/login",
        component: () => import("../components/LoginRegister/login_user.vue"),
        meta: { title: "Game Rank - Login", publica: true }
    },
    {
        path: "/register",
        component: () => import("../components/LoginRegister/register_user.vue"),
        meta: { title: "Game Rank - Register", publica: true }
    },
    {
        path: "/terminos",
        component: () => import("../components/Legal/TerminosCondiciones.vue"),
        meta: { title: "Game Rank - Terms and conditions", publica: true }
    },
    {
        path: "/privacidad",
        component: () => import("../components/Legal/PoliticaPrivacidad.vue"),
        meta: { title: "Game Rank - Privacy policy", publica: true }
    },
    {
        path: "/content/overview",
        component: () => import("../components/Content/contenido.vue"),
        meta: { title: "Game Rank - Catalog" }
    },
    {
        path: "/game/:id",
        component: () => import("../components/GameDetail/GameDetail.vue"),
        meta: { title: "Game Rank - Game", publica: true, conVuelta: true }
    },
    // la galeria de un jugador vista por los demas
    {
        path: "/u/:nickname(\\w{3,30})",
        component: () => import("../components/Jugador/Jugador.vue"),
        meta: { title: "Game Rank - Gallery", publica: true, conVuelta: true }
    },
    // retrospectivas de autor: estudio, editora y creador comparten vista
    {
        path: "/studio/:id(\\d+)",
        component: () => import("../components/Autor/Retrospectiva.vue"),
        meta: { title: "Game Rank - Studio", autor: "developer" }
    },
    {
        path: "/publisher/:id(\\d+)",
        component: () => import("../components/Autor/Retrospectiva.vue"),
        meta: { title: "Game Rank - Publisher", autor: "publisher" }
    },
    {
        path: "/creator/:id(\\d+)",
        component: () => import("../components/Autor/Retrospectiva.vue"),
        meta: { title: "Game Rank - Creator", autor: "creator" }
    },
    {
        path: "/compare",
        component: () => import("../components/Comparador/Comparador.vue"),
        meta: { title: "Game Rank - Compare" }
    },
    {
        path: "/guess",
        component: () => import("../components/Adivina/Adivina.vue"),
        meta: { title: "Game Rank - Name the work" }
    },
    {
        path: "/user/profile",
        component: () => import("../components/User/perfil_user.vue"),
        meta: { title: "Game Rank - Your gallery" }
    },
    {
        path: "/profile",
        component: () => import("../components/User/perfil_user.vue"),
        meta: { title: "Game Rank - Your gallery" }
    },
    {
        path: "/admin/users",
        component: () => import("../components/Admin/AdminUsers.vue"),
        meta: { title: "Game Rank - Manage users", requiresAdmin: true }
    },
    {
        path: "/admin/comments",
        component: () => import("../components/Admin/AdminComments.vue"),
        meta: { title: "Game Rank - Moderate comments", requiresAdmin: true }
    },
    {
        path: "/tendencias",
        component: () => import("../components/Tendencias/Tendencias.vue"),
        meta: { title: "Game Rank - Trends" }
    },
    {
        path: "/:pathMatch(.*)*",
        name: "not-found",
        component: () => import("../components/NotFound/NotFound.vue"),
        meta: { title: "Game Rank - Page not found" }
    }
];

const router = createRouter({
    history: createWebHistory(),
    routes: routes,

    // al cambiar de vista se empieza arriba sin animar el salto (respeta
    // reducir movimiento); atras y adelante recuperan la posicion guardada
    scrollBehavior: function (to, from, guardada) {
        if (guardada) {
            return guardada;
        }
        return { top: 0 };
    }
});


router.beforeEach(function (to) {

    if (to.meta && to.meta.title) {
        document.title = to.meta.title;
    } else {
        document.title = 'GameRank';
    }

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
