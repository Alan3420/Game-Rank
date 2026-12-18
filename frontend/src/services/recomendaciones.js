import api from './api';

// Recomendaciones calculadas en el backend con la galeria y las reseñas del
// jugador. Un fallo no rompe la vista: sin respuesta, no hay sala.
export async function obtenerParaTi() {
    try {
        const respuesta = await api.get('/content/para-ti');
        return respuesta.data || { games: [], based_on: 0 };
    } catch (error) {
        console.error('Error al obtener recomendaciones:', error);
        return { games: [], based_on: 0 };
    }
}

export async function obtenerParecidos(idJuego) {
    try {
        const respuesta = await api.get(`/content/overview/${idJuego}/parecidos`);
        return Array.isArray(respuesta.data) ? respuesta.data : [];
    } catch (error) {
        console.error('Error al obtener juegos parecidos:', error);
        return [];
    }
}
