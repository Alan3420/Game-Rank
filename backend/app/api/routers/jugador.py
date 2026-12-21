from fastapi import APIRouter, Depends, Request

from app.api.limites import limiter
from app.api.respuestas import responder
from app.api.seguridad import id_usuario_opcional
from app.services.jugador import obtener_galeria_publica

router = APIRouter(prefix="/player", tags=["Galerías públicas"])


@router.get("/{nickname}")
@limiter.limit("30 per minute")
def galeria_de_jugador(request: Request, nickname: str, id_usuario: str | None = Depends(id_usuario_opcional)):
    try:
        galeria = obtener_galeria_publica(nickname=nickname, id_visitante=id_usuario)
    except Exception:
        return responder({"message": "Error al obtener la galería"}, 500)
    if galeria is None:
        # el mismo mensaje si no existe que si esta oculta
        return responder({"message": "Galería no encontrada"}, 404)
    return responder(galeria, 200)
