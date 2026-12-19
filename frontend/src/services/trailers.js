// Trailers de la Home. El unico endpoint publico (/content/hero-video)
// devuelve un juego al azar con su trailer, asi que pedimos varios en
// paralelo, descartamos repetidos y guardamos el resultado un rato en
// sessionStorage para no volver a pedirlos en cada visita a la Home.
import api from './api';

const CLAVE = 'home-trailers-v1';
const VIDA_MS = 30 * 60 * 1000;

// Steam sirve el mismo trailer en 480p (unos 11 MB frente a ~57 MB)
export function trailerLigero(url) {
    if (!url) return url;
    return url.replace('movie_max.mp4', 'movie480.mp4');
}

function leerGuardados() {
    try {
        var guardado = JSON.parse(sessionStorage.getItem(CLAVE));
        if (guardado && guardado.hasta > Date.now() && guardado.trailers.length) {
            return guardado.trailers;
        }
    } catch (error) {
        // un valor roto en sessionStorage se ignora
    }
    return null;
}

function aTrailer(datos) {
    return {
        id: datos.id,
        name: datos.name,
        metacritic: datos.metacritic,
        imge_url: datos.imge_url,
        release_date: datos.release_date || null,
        video_url: datos.video_url
    };
}

// alLlegar(trailer) se llama con cada trailer nuevo segun llega, para que
// el primero se vea sin esperar a los demas. Devuelve la lista final.
export async function recogerTrailers(cuantos, alLlegar) {
    var guardados = leerGuardados();
    if (guardados) {
        guardados.forEach(alLlegar);
        return guardados;
    }

    var vistos = new Map();
    var peticiones = [];
    // con los que hacen falta, las de reserva que sigan en camino sobran
    var sobrantes = new AbortController();
    // un par de peticiones de mas por si el azar repite juego
    for (var i = 0; i < cuantos + 2; i++) {
        peticiones.push(api.get('/content/hero-video', { signal: sobrantes.signal }).then(function (respuesta) {
            var datos = respuesta.data;
            if (!datos || !datos.id || !datos.video_url || vistos.has(datos.id) || vistos.size >= cuantos) return;
            var trailer = aTrailer(datos);
            vistos.set(datos.id, trailer);
            alLlegar(trailer);
            if (vistos.size >= cuantos) sobrantes.abort();
        }));
    }
    // un fallo suelto (limite de peticiones, 404) no tumba a los demas
    await Promise.allSettled(peticiones);

    var lista = Array.from(vistos.values());
    if (lista.length) {
        sessionStorage.setItem(CLAVE, JSON.stringify({ hasta: Date.now() + VIDA_MS, trailers: lista }));
    }
    return lista;
}

// Una sola obra para las paginas de acceso (sin video): la primera de la
// Home si ya estan guardadas; si no, una peticion suelta que no se guarda
// para no dejarle a la Home una lista de un solo trailer.
export async function obtenerUnaObra() {
    var guardados = leerGuardados();
    if (guardados) return guardados[0];
    try {
        var respuesta = await api.get('/content/hero-video');
        return respuesta.data && respuesta.data.id ? aTrailer(respuesta.data) : null;
    } catch (error) {
        return null;
    }
}
