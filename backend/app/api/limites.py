from fastapi import Request
from slowapi import Limiter

from app.api.seguridad import leer_identidad


def clave_limite(request: Request):
    # Por usuario si lleva token valido; si no, por IP (como en Flask)
    identidad = leer_identidad(request, obligatorio=False)
    if identidad:
        return f"user:{identidad}"
    return f"ip:{ip_del_cliente(request)}"


def ip_del_cliente(request: Request) -> str:
    # el proxy (Cloud Run) añade la IP real al FINAL de X-Forwarded-For; lo de
    # delante lo escribe quien hace la peticion y se puede inventar
    reenviadas = ",".join(request.headers.getlist("x-forwarded-for"))
    ultima = reenviadas.split(",")[-1].strip()
    if ultima:
        return ultima
    return request.client.host if request.client else "desconocida"


# para lo que llama a RAWG y se ve sin cuenta: la cuota es mensual y de todos
def limite_de_ficha(key: str) -> str:
    return "60 per minute;600 per day" if key.startswith("user:") else "30 per minute;100 per day"


# En memoria: con varios workers cada uno lleva su propia cuenta
limiter = Limiter(key_func=clave_limite, storage_uri="memory://", key_style="endpoint")
