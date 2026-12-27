import logging
import re
import traceback

from fastapi import APIRouter, Depends, Request

from app.api.limites import limite_de_ficha, limiter
from app.api.respuestas import entero_de_query, responder, texto_de_query
from app.api.seguridad import id_usuario_actual, id_usuario_opcional
from app.services.game_services import (
    obtener_detalle_del_videojuego,
    obtener_juegos_del_catalogo,
    obtener_proximos_lanzamientos,
    obtener_video_aleatorio,
    obtener_juegos_filtrados,
    obtener_saga,
    obtener_adicciones_del_juego,
    obtener_logros_del_juego,
    obtener_retrospectiva,
    obtener_tal_dia,
    obtener_reto_diario,
    jugar_reto
)
from app.services.autor import TIPOS_DE_AUTOR
from app.services.tal_dia import leer_fecha
from app.services.adivina import PRIMER_RETO
from datetime import date, timedelta
from app.services.recomendaciones_service import obtener_para_ti, obtener_parecidos

router = APIRouter(prefix="/content", tags=["Juegos (RAWG)"])
registro = logging.getLogger(__name__)


def registrar_fallo(mensaje):
    # requests mete la URL entera en el error, con la clave de RAWG dentro
    traza = re.sub(r"(key=)[^&\s'\")]+", r"\1***", traceback.format_exc())
    registro.error("%s\n%s", mensaje, traza)


def idioma_pedido(request):
    # el unico idioma al que se traduce; lo demas se sirve como llega
    return "es" if texto_de_query(request, "lang") == "es" else "en"


# la ficha y sus salas se ven sin cuenta: es a donde llevan los enlaces
# compartidos. El catalogo y las busquedas siguen pidiendo sesion
@router.get("/overview/{game_id}")
@limiter.limit(limite_de_ficha)
def detalle_de_juego(request: Request, game_id: int, id_usuario: str | None = Depends(id_usuario_opcional)):
    try:
        return responder(obtener_detalle_del_videojuego(id_juego=game_id, idioma=idioma_pedido(request)), 200)
    except Exception:
        registrar_fallo(f"Fallo al obtener el juego {game_id}")
        return responder({"message": "Error al obtener los detalles del juego"}, 500)


@router.get("/release")
def proximos_lanzamientos(request: Request, id_usuario: str = Depends(id_usuario_actual)):
    try:
        pagina = entero_de_query(request, "page", 1)
        por_pagina = min(entero_de_query(request, "per_page", 10), 40)
        return responder(obtener_proximos_lanzamientos(pagina=pagina, por_pagina=por_pagina), 200)
    except Exception:
        return responder({"message": "Error al obtener los juegos"}, 500)


@router.get("/catalog")
@limiter.limit("60 per minute")
def juegos_del_catalogo(request: Request, id_usuario: str = Depends(id_usuario_actual)):
    try:
        pagina = entero_de_query(request, "page", 1)
        por_pagina = min(entero_de_query(request, "per_page", 20), 40)
        return responder(obtener_juegos_del_catalogo(pagina=pagina, por_pagina=por_pagina), 200)
    except Exception:
        return responder({"message": "Error al obtener el catálogo"}, 500)


@router.get("/filtered")
@limiter.limit("30 per minute")
def juegos_filtrados(request: Request, id_usuario: str = Depends(id_usuario_actual)):
    try:
        resultado = obtener_juegos_filtrados(
            pagina=entero_de_query(request, "page", 1),
            por_pagina=min(entero_de_query(request, "per_page", 20), 40),
            ordering=texto_de_query(request, "ordering"),
            genres=texto_de_query(request, "genres"),
            platforms=texto_de_query(request, "platforms"),
            dates=texto_de_query(request, "dates"),
            search=texto_de_query(request, "search")
        )
        return responder(resultado, 200)
    except Exception:
        registrar_fallo("Fallo al buscar o filtrar juegos")
        return responder({"message": "Error al obtener los juegos filtrados"}, 500)


@router.get("/overview/{game_id}/adicciones")
@limiter.limit(limite_de_ficha)
def adicciones_del_juego(request: Request, game_id: int, id_usuario: str | None = Depends(id_usuario_opcional)):
    try:
        return responder(obtener_adicciones_del_juego(id_juego=game_id), 200)
    except Exception:
        return responder({"message": "Error al obtener adicciones"}, 500)


@router.get("/overview/{game_id}/saga")
@limiter.limit(limite_de_ficha)
def saga_del_juego(request: Request, game_id: int, id_usuario: str | None = Depends(id_usuario_opcional)):
    try:
        return responder(obtener_saga(id_juego=game_id), 200)
    except Exception:
        return responder({"message": "Error al obtener saga del juego"}, 500)


@router.get("/overview/{game_id}/logros")
@limiter.limit(limite_de_ficha)
def logros_del_juego(request: Request, game_id: int, id_usuario: str | None = Depends(id_usuario_opcional)):
    try:
        return responder(obtener_logros_del_juego(id_juego=game_id, idioma=idioma_pedido(request)), 200)
    except Exception:
        return responder({"message": "Error al obtener logros"}, 500)


# retrospectiva de un estudio, una editora o un creador
@router.get("/autor/{tipo}/{autor_id}")
@limiter.limit("30 per minute")
def retrospectiva_de_autor(request: Request, tipo: str, autor_id: int, id_usuario: str = Depends(id_usuario_actual)):
    if tipo not in TIPOS_DE_AUTOR:
        return responder({"message": "Tipo de autor no valido"}, 404)
    try:
        resultado = obtener_retrospectiva(tipo=tipo, id_autor=autor_id, idioma=idioma_pedido(request))
    except Exception:
        return responder({"message": "Error al obtener el autor"}, 500)
    if resultado is None:
        return responder({"message": "Autor no encontrado"}, 404)
    return responder(resultado, 200)


# juegos que salieron tal dia como hoy en otros años; la fecha la manda el
# navegador porque "hoy" depende de la zona horaria del jugador
@router.get("/tal-dia")
@limiter.limit("30 per minute")
def tal_dia_como_hoy(request: Request, id_usuario: str = Depends(id_usuario_actual)):
    fecha = leer_fecha(texto_de_query(request, "fecha"))
    if fecha is None:
        return responder({"message": "Fecha no valida, se espera AAAA-MM-DD"}, 400)
    try:
        return responder(obtener_tal_dia(fecha=fecha), 200)
    except Exception:
        return responder({"message": "Error al obtener los juegos de este dia"}, 500)


def _fecha_de_reto(request):
    # hasta mañana por las zonas horarias; nunca retos futuros
    fecha = leer_fecha(texto_de_query(request, "fecha"))
    if fecha is None or fecha < PRIMER_RETO or fecha > date.today() + timedelta(days=1):
        return None
    return fecha


# reto diario "Name the work": la respuesta no viaja con el reto
@router.get("/adivina")
@limiter.limit("30 per minute")
def reto_diario(request: Request, id_usuario: str = Depends(id_usuario_actual)):
    fecha = _fecha_de_reto(request)
    if fecha is None:
        return responder({"message": "Fecha de reto no valida"}, 400)
    try:
        reto = obtener_reto_diario(fecha=fecha, id_usuario=int(id_usuario))
    except Exception:
        return responder({"message": "Error al preparar el reto"}, 500)
    if reto is None:
        return responder({"message": "No hay reto para este dia"}, 404)
    return responder(reto, 200)


@router.get("/adivina/intento")
@limiter.limit("60 per minute")
def intento_del_reto(request: Request, id_usuario: str = Depends(id_usuario_actual)):
    fecha = _fecha_de_reto(request)
    rendirse = texto_de_query(request, "rendirse") == "1"
    abandono = texto_de_query(request, "abandono") == "1"
    pase = texto_de_query(request, "pase") == "1"
    id_juego = entero_de_query(request, "id", None)
    if fecha is None or (id_juego is None and not rendirse and not pase):
        return responder({"message": "Intento no valido"}, 400)
    try:
        resultado = jugar_reto(fecha=fecha, id_usuario=int(id_usuario), id_juego=id_juego,
                               pase=pase, rendirse=rendirse, abandono=abandono)
    except Exception:
        return responder({"message": "Error al comprobar el intento"}, 500)
    if resultado is None:
        return responder({"message": "No hay reto para este dia"}, 404)
    if "error" in resultado:
        return responder({"message": resultado["error"]}, 409)
    return responder(resultado, 200)


# recomendaciones a partir de la galeria y las reseñas del jugador
@router.get("/para-ti")
@limiter.limit("20 per minute")
def recomendaciones_para_ti(request: Request, id_usuario: str = Depends(id_usuario_actual)):
    try:
        return responder(obtener_para_ti(id_usuario=int(id_usuario)), 200)
    except Exception:
        return responder({"message": "Error al obtener las recomendaciones"}, 500)


@router.get("/overview/{game_id}/parecidos")
@limiter.limit(limite_de_ficha)
def juegos_parecidos(request: Request, game_id: int, id_usuario: str | None = Depends(id_usuario_opcional)):
    try:
        return responder(obtener_parecidos(id_juego=game_id, id_usuario=int(id_usuario) if id_usuario else None), 200)
    except Exception:
        return responder({"message": "Error al obtener juegos parecidos"}, 500)


@router.get("/hero-video")
@limiter.limit("30 per minute")
def video_destacado(request: Request):
    # sin token: el video se muestra en la Home antes de iniciar sesion
    try:
        video = obtener_video_aleatorio()

        if not video:
            return responder({"message": "No hay videos disponibles"}, 404)

        return responder(video, 200)

    except Exception:
        return responder({"message": "Error al obtener video"}, 500)
