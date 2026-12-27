import threading

from werkzeug.security import check_password_hash, generate_password_hash

from app.api.respuestas import ErrorApi

# scrypt reserva unos 32 MB por calculo y la instancia tiene 512: sin tope,
# una rafaga de logins la deja sin memoria
_turnos = threading.BoundedSemaphore(2)
ESPERA_DE_TURNO = 5


def _con_turno(funcion, *args):
    if not _turnos.acquire(timeout=ESPERA_DE_TURNO):
        raise ErrorApi(503, {"message": "El servidor está ocupado. Inténtalo en unos segundos."})
    try:
        return funcion(*args)
    finally:
        _turnos.release()


def cifrar(contrasena) -> str:
    return _con_turno(generate_password_hash, contrasena)


def comprobar(cifrada, contrasena) -> bool:
    return _con_turno(check_password_hash, cifrada, contrasena)
