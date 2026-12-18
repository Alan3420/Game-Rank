// Peticiones que lanza la pantalla de carga para que la vista de destino
// las recoja ya resueltas en vez de repetirlas. Cada reserva se usa una sola
// vez y caduca al minuto; si fallo, quien la recoge pide de nuevo.
const reservas = new Map();
const VIDA_MS = 60 * 1000;

export function reservar(clave, peticion) {
    var promesa = Promise.resolve().then(peticion);
    // el fallo lo gestiona quien la recoja; aqui solo evitamos el aviso
    promesa.catch(function () { });
    reservas.set(clave, { promesa: promesa, hasta: Date.now() + VIDA_MS });
    return promesa;
}

export function recoger(clave, peticion) {
    var reserva = reservas.get(clave);
    reservas.delete(clave);
    if (reserva && reserva.hasta > Date.now()) {
        return reserva.promesa.catch(function () {
            return peticion();
        });
    }
    return peticion();
}
