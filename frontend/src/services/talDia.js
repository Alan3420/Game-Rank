import api from './api';

// Juegos que salieron tal dia como hoy en otros años. La fecha es la del
// navegador (AAAA-MM-DD): "hoy" depende de la zona horaria del jugador
export async function obtenerTalDia(fecha) {
    const respuesta = await api.get('/content/tal-dia', { params: { fecha } });
    return respuesta.data;
}

// Reto diario "Name the work". El reto no trae la respuesta: cada jugada se
// comprueba y se guarda en el servidor, que devuelve la partida y las
// estadisticas al dia
export async function obtenerReto(fecha) {
    const respuesta = await api.get('/content/adivina', { params: { fecha } });
    return respuesta.data;
}

export async function enviarIntento(fecha, idJuego) {
    const respuesta = await api.get('/content/adivina/intento', { params: { fecha, id: idJuego } });
    return respuesta.data;
}

export async function enviarPase(fecha) {
    const respuesta = await api.get('/content/adivina/intento', { params: { fecha, pase: 1 } });
    return respuesta.data;
}

// abandono: el jugador pulso "Give up" (si no, solo pide ver la respuesta)
export async function rendirse(fecha, abandono) {
    const params = { fecha, rendirse: 1 };
    if (abandono) params.abandono = 1;
    const respuesta = await api.get('/content/adivina/intento', { params });
    return respuesta.data;
}
