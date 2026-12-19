import api from './api';

// Juegos que salieron tal dia como hoy en otros años. La fecha es la del
// navegador (AAAA-MM-DD): "hoy" depende de la zona horaria del jugador
export async function obtenerTalDia(fecha) {
    const respuesta = await api.get('/content/tal-dia', { params: { fecha } });
    return respuesta.data;
}

// Reto diario "Name the work". El reto no trae la respuesta: cada intento
// se comprueba en el servidor
export async function obtenerReto(fecha) {
    const respuesta = await api.get('/content/adivina', { params: { fecha } });
    return respuesta.data;
}

export async function enviarIntento(fecha, idJuego) {
    const respuesta = await api.get('/content/adivina/intento', { params: { fecha, id: idJuego } });
    return respuesta.data;
}

export async function rendirse(fecha) {
    const respuesta = await api.get('/content/adivina/intento', { params: { fecha, rendirse: 1 } });
    return respuesta.data;
}
