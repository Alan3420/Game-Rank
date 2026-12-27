from fastapi import APIRouter, Request
from fastapi.responses import Response

from app.api.limites import limiter
from app.api.respuestas import responder
from app.services import compartir
from app.services.autor import TIPOS_DE_AUTOR

# Vistas previas de los enlaces compartidos. Sin token: las piden las
# funciones de Cloudflare Pages (frontend/functions) en nombre de los bots
# de WhatsApp, X, LinkedIn, Discord...
router = APIRouter(prefix="/share", tags=["Vistas previas al compartir"])

UN_DIA = {"Cache-Control": "public, max-age=86400"}
UN_RATO = {"Cache-Control": "public, max-age=60"}
# una galeria que se oculta tiene que dejar de verse pronto
DIEZ_MINUTOS = {"Cache-Control": "public, max-age=600"}


def _texto(obtener_previa, cache=UN_DIA):
    try:
        previa = obtener_previa()
    except Exception:
        return responder({"message": "Error al preparar la vista previa"}, 500)
    if previa is None:
        return responder({"message": "No hay vista previa"}, 404)
    respuesta = responder(compartir.texto_de(previa), 200)
    respuesta.headers.update(cache)
    return respuesta


def _lamina(clave, obtener_previa, cache=UN_DIA):
    try:
        resultado = compartir.dibujar(clave, obtener_previa)
    except Exception:
        return responder({"message": "Error al dibujar la vista previa"}, 500)
    if resultado is None:
        return responder({"message": "No hay vista previa"}, 404)
    imagen, completa = resultado
    return Response(imagen, media_type="image/jpeg", headers=cache if completa else UN_RATO)


@router.get("/game/{game_id}")
@limiter.limit("60 per minute;1000 per day")
def previa_de_juego(request: Request, game_id: int):
    return _texto(lambda: compartir.previa_de_juego(game_id))


@router.get("/game/{game_id}/card.jpg")
@limiter.limit("30 per minute;1000 per day")
def lamina_de_juego(request: Request, game_id: int):
    return _lamina(f"game_{game_id}", lambda: compartir.previa_de_juego(game_id))


@router.get("/compare/{id_a}/{id_b}")
@limiter.limit("60 per minute;1000 per day")
def previa_de_comparacion(request: Request, id_a: int, id_b: int):
    return _texto(lambda: compartir.previa_de_comparacion(id_a, id_b))


@router.get("/compare/{id_a}/{id_b}/card.jpg")
@limiter.limit("30 per minute;1000 per day")
def lamina_de_comparacion(request: Request, id_a: int, id_b: int):
    return _lamina(f"compare_{id_a}_{id_b}", lambda: compartir.previa_de_comparacion(id_a, id_b))


@router.get("/autor/{tipo}/{autor_id}")
@limiter.limit("60 per minute;1000 per day")
def previa_de_autor(request: Request, tipo: str, autor_id: int):
    if tipo not in TIPOS_DE_AUTOR:
        return responder({"message": "Tipo de autor no valido"}, 404)
    return _texto(lambda: compartir.previa_de_autor(tipo, autor_id))


@router.get("/autor/{tipo}/{autor_id}/card.jpg")
@limiter.limit("30 per minute;1000 per day")
def lamina_de_autor(request: Request, tipo: str, autor_id: int):
    if tipo not in TIPOS_DE_AUTOR:
        return responder({"message": "Tipo de autor no valido"}, 404)
    return _lamina(f"{tipo}_{autor_id}", lambda: compartir.previa_de_autor(tipo, autor_id))


@router.get("/player/{nickname}")
@limiter.limit("60 per minute;1000 per day")
def previa_de_jugador(request: Request, nickname: str):
    return _texto(lambda: compartir.previa_de_jugador(nickname), DIEZ_MINUTOS)


@router.get("/player/{nickname}/card.jpg")
@limiter.limit("30 per minute;1000 per day")
def lamina_de_jugador(request: Request, nickname: str):
    # la galeria se consulta siempre, aunque la lamina ya este dibujada:
    # puede haberse ocultado o haber cambiado
    try:
        previa = compartir.previa_de_jugador(nickname)
    except Exception:
        return responder({"message": "Error al dibujar la vista previa"}, 500)
    clave = previa and f"player_{previa['nombre']}_{previa['datos']}_{[o['image'] for o in previa['obras']]}"
    return _lamina(clave, lambda: previa, DIEZ_MINUTOS)
