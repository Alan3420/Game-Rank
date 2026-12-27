from datetime import datetime, timezone

from fastapi import Request

from app import almacen
from app.api.limites import ip_del_cliente, limiter
from app.api.respuestas import ErrorApi


# El limite en memoria es por proceso: en el acceso, donde alguien prueba
# contraseñas, la cuenta se lleva ademas en la base
def freno(nombre, por_minuto, por_hora):
    def comprobar(request: Request):
        if not limiter.enabled:
            return
        ahora = datetime.now(timezone.utc)
        ip = ip_del_cliente(request)
        for marca, segundos, tope in ((f"{ahora:%Y%m%d%H%M}", 120, por_minuto), (f"{ahora:%Y%m%d%H}", 7200, por_hora)):
            if almacen.sumar(f"{nombre}:{marca}:{ip}"[:120], segundos) > tope:
                raise ErrorApi(429, {"message": "Demasiadas peticiones. Por favor, espera un momento."})

    return comprobar
