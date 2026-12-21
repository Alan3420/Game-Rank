import api from './api';

// Galeria publica de un jugador. Funciona sin cuenta
export async function obtenerGaleriaPublica(nickname) {
    const respuesta = await api.get('/player/' + encodeURIComponent(nickname));
    return respuesta.data;
}

export async function cambiarVisibilidad(publica) {
    const respuesta = await api.put('/settings/gallery', { public: publica });
    return respuesta.data;
}
