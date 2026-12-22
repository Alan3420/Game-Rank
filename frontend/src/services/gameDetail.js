import api from './api';

// RAWG solo escribe en ingles: en espanol el backend traduce. Sin idioma
// (comparador) no se pide traduccion, que gasta cuota
function enIdioma(idioma) {
    return idioma === 'es' ? { params: { lang: 'es' } } : undefined;
}

export async function obtenerDetalleDeJuego(idJuego, idioma) {
    try {
        const respuesta = await api.get(`/content/overview/${idJuego}`, enIdioma(idioma));
        return respuesta.data;
    } catch (error) {
        console.error('Error fetching game detail:', error);
        throw error;
    }
}

export async function obtenerAdiccionesJuego(idJuego) {
    try {
        const respuesta = await api.get(`/content/overview/${idJuego}/adicciones`);
        return respuesta.data;
    } catch (error) {
        console.error('Error al obtener adicciones:', error);
        return [];
    }
}

export async function obtenerSagaDelJuego(idJuego) {
    try {
        const respuesta = await api.get(`/content/overview/${idJuego}/saga`);
        return respuesta.data;
    } catch (error) {
        console.error('Error al obtener saga del juego:', error);
        return [];
    }
}

export async function obtenerLogrosJuego(idJuego, idioma) {
    try {
        const respuesta = await api.get(`/content/overview/${idJuego}/logros`, enIdioma(idioma));
        return respuesta.data;
    } catch (error) {
        console.error('Error al obtener logros del juego:', error);
        return [];
    }
}

// tipo: developer, publisher o creator. Lanza el error para que la vista
// distinga "no existe" (404) de un fallo
export async function obtenerRetrospectiva(tipo, idAutor, idioma) {
    const respuesta = await api.get(`/content/autor/${tipo}/${idAutor}`, enIdioma(idioma));
    return respuesta.data;
}
