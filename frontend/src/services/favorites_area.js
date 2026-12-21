import api from "./api";
import { alColgar, alDescolgar, alCambiarEstado } from "../utils/colgar.js";

// Sin sesion no hay a quien guardar el favorito: se avisa con un error en
// lugar de devolver undefined, que la vista confundia con un exito
function exigirSesion() {
    if (!localStorage.getItem("token")) {
        throw new Error("No hay sesion iniciada.");
    }
}

function registrarError(contexto, error) {
    var mensaje = error.message;
    if (error.response && error.response.data && error.response.data.message) {
        mensaje = error.response.data.message;
    }
    console.error(contexto, mensaje);
}

// Ambas relanzan el error: quien llama decide el aviso al usuario y no
// debe dar por hecho un cambio que el servidor no ha guardado
export const agregarAFavoritos = async (idJuego, estado = null) => {
    exigirSesion();
    const datos = { id_game: idJuego };
    if (estado) datos.status = estado;
    try {
        const respuesta = await alColgar(idJuego, estado, () => api.post('/favorite/add', datos));
        return respuesta.data;
    } catch (error) {
        registrarError("Error al añadir favorito:", error);
        throw error;
    }
}

export const quitarDeFavoritos = async (idJuego) => {
    exigirSesion();
    try {
        const respuesta = await api.delete('/favorite/remove', {
            data: { id_game: idJuego }
        });
        alDescolgar(idJuego);
        return respuesta.data;
    } catch (error) {
        registrarError("Error al eliminar favorito:", error);
        throw error;
    }
}

export const consultarSiEsFavorito = async (idJuego) => {
    try {
        const token = localStorage.getItem("token");
        if (!token) {
            console.error("No se encontró el token de autenticación.");
            return;
        }

        const respuesta = await api.get(`/favorite/check/${idJuego}`);
        return respuesta.data;
    } catch (error) {
        if (error.response && error.response.data && error.response.data.message) {
            console.error(error.response.data.message);
        } else {
            console.error(error);
        }
    }
}

export const obtenerListaDeFavoritos = async () => {
    try {
        const token = localStorage.getItem("token");
        if (!token) {
            console.error("No se encontró el token de autenticación.");
            return;
        }

        const respuesta = await api.get('/favorite/listFav');
        return respuesta.data;
    } catch (error) {
        if (error.response && error.response.data && error.response.data.message) {
            console.error(error.response.data.message);
        } else {
            console.error(error);
        }
    }
}

export const actualizarEstadoDeJuego = async (idJuego, estado) => {
    const respuesta = await api.put('/favorite/status', {
        id_game: idJuego,
        status: estado
    });
    alCambiarEstado(idJuego, estado);
    return respuesta.data;
}

export const obtenerEstadoDeJuego = async (idJuego) => {
    const respuesta = await api.get(`/favorite/status/${idJuego}`);
    return respuesta.data;
}

export const eliminarEstadoDeJuego = async (idJuego) => {
    const respuesta = await api.delete(`/favorite/status/${idJuego}`);
    return respuesta.data;
}

export const listarEstadosDeJuego = async () => {
    const respuesta = await api.get('/favorite/list');
    return respuesta.data;
}

export const listarEstadosDeJuegoCompletos = async () => {
    const respuesta = await api.get('/favorite/list/full');
    return respuesta.data;
}
