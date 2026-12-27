import logging
import os
from datetime import datetime, timezone

from app import almacen
from app.hilos import peticion_anonima

# El plan gratuito de RAWG da 20.000 llamadas al mes. El tope diario impide que
# un dia de abusos se coma el mes, y el de anonimos deja sitio a quien tiene
# cuenta. Al llegar al tope se sirve lo que haya guardado
_UN_DIA = 2 * 24 * 3600
_UN_MES = 40 * 24 * 3600


def _tope(nombre, defecto):
    return int(os.getenv(nombre) or defecto)


def gastar() -> bool:
    ahora = datetime.now(timezone.utc)
    dia, mes = f"rawg:{ahora:%Y-%m-%d}", f"rawg:{ahora:%Y-%m}"
    topes = [(mes, _tope("RAWG_TOPE_MES", 19000), _UN_MES),
             (dia, _tope("RAWG_TOPE_DIA", 1500), _UN_DIA)]
    if peticion_anonima.get():
        topes.append((dia + ":anonimos", _tope("RAWG_TOPE_DIA_ANONIMOS", 500), _UN_DIA))

    # primero se mira y luego se suma: lo rechazado no cuenta
    if any(almacen.total(nombre) >= tope for nombre, tope, _ in topes):
        logging.getLogger(__name__).warning("Tope de llamadas a RAWG alcanzado")
        return False
    for nombre, _, segundos in topes:
        almacen.sumar(nombre, segundos)
    return True
