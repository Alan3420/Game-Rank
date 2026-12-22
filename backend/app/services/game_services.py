from app.client.clientRAWG import (
    get_game_by_id_api,
    get_all_games,
    get_game_screenshots,
    get_game_movies,
    get_future_releases,
    get_games_by_ordering,
    get_games_filtered,
    get_game_stores,
    get_stores_catalog,
    obtener_saga_del_juego,
    obtener_equipo_desarrollo,
    obtener_adicciones_juego,
    obtener_logros_juego,
    obtener_autor,
    obtener_juegos_de_autor,
    obtener_juegos_por_fechas,
    obtener_mas_coleccionados
)
from app.services.adapter import formatear_detalle_juego, formatear_resumen_juego, formatear_logros, es_contenido_adulto
from app.services.autor import TIPOS_DE_AUTOR, MAX_OBRAS, formatear_autor
from app.services.bilingue import elegir_version
from app.services.traductor import traducir_piezas
from app.services.tal_dia import rangos_del_dia, formatear_tal_dia
from app.services import adivina
from app.repositories import puzzle_repo
from app.services.saga import ordenar_saga
from datetime import datetime, timedelta
from concurrent.futures import ThreadPoolExecutor
import random


def obtener_detalle_del_videojuego(id_juego, idioma="en") -> dict:
    # Las seis llamadas a RAWG son independientes: van en paralelo y el
    # detalle tarda lo que la mas lenta, no la suma de todas
    with ThreadPoolExecutor(max_workers=6) as executor:
        f_detalle = executor.submit(get_game_by_id_api, game_id=id_juego)
        f_capturas = executor.submit(get_game_screenshots, game_id=id_juego)
        f_videos = executor.submit(get_game_movies, game_id=id_juego)
        f_tiendas = executor.submit(get_game_stores, game_id=id_juego)
        f_catalogo = executor.submit(get_stores_catalog)
        f_equipo = executor.submit(obtener_equipo_desarrollo, game_id=id_juego)

    detalle_juego = f_detalle.result()
    detalle_juego["short_screenshots"] = f_capturas.result()
    detalle_juego["movies"] = f_videos.result()[:2]

    # Pedimos el catalogo entero de tiendas de RAWG una vez y lo cruzamos
    # con las tiendas del juego, asi nos ahorramos llamadas extra
    tiendas = f_tiendas.result()
    catalogo_tiendas = f_catalogo.result()

    for item in tiendas:
        id_tienda = item.get("store_id")
        if id_tienda and id_tienda in catalogo_tiendas:
            item["store"] = catalogo_tiendas[id_tienda]

    detalle_juego["stores"] = tiendas
    detalle_juego["team"] = f_equipo.result()

    ficha = formatear_detalle_juego(detalle_juego)
    ficha["description"], en_su_idioma = elegir_version(ficha.get("description"), idioma)
    if not en_su_idioma:
        hechas = traducir_piezas("description", {id_juego: [ficha["description"]]}, idioma, "text/html")
        if id_juego in hechas:
            ficha["description"] = hechas[id_juego][0]
            ficha["translated"] = True
    return ficha


def obtener_proximos_lanzamientos(pagina, por_pagina):
    # los proximos doce meses: con el fin de año como limite, en diciembre
    # la lista se quedaba casi vacia
    ahora = datetime.now()
    fecha_inicio = ahora.strftime("%Y-%m-%d")
    fecha_fin = (ahora + timedelta(days=365)).strftime("%Y-%m-%d")

    resultado = get_future_releases(
        init_date=fecha_inicio,
        final_date=fecha_fin,
        page=pagina,
        per_page=por_pagina
    )

    return {
        "games": formatear_resumen_juego(resultado.get("results", [])),
        "next": resultado.get("next"),
        "previous": resultado.get("previous"),
        "count": resultado.get("count", 0)
    }


def obtener_video_aleatorio() -> dict | None:
    # Vamos probando varias listas ordenadas hasta encontrar un juego con
    # trailer, asi siempre tenemos algo que mostrar en el hero
    ordenes = ["-added", "-rating", "-metacritic", "-relevance"]

    for orden in ordenes:
        juegos = get_games_by_ordering(ordering=orden, per_page=40)

        if not juegos:
            continue

        random.shuffle(juegos)

        for juego in juegos:
            try:
                id_juego = juego.get("id")
                if not id_juego:
                    continue

                videos = get_game_movies(game_id=id_juego)
                if not videos:
                    continue

                for v in videos:
                    datos_video = v.get("data") or {}
                    url_video = datos_video.get("max") or datos_video.get("480")
                    if url_video:
                        # Ademas del video devolvemos que juego es, para que
                        # el Home pueda nombrarlo y enlazar su ficha
                        return {
                            "video_url": url_video,
                            "id": id_juego,
                            "name": juego.get("name"),
                            "metacritic": juego.get("metacritic"),
                            "imge_url": juego.get("background_image"),
                            "release_date": juego.get("released")
                        }

            except Exception:
                continue

    return None


def obtener_juegos_del_catalogo(pagina: int, por_pagina: int):
    resultado = get_all_games(page=pagina, per_page=por_pagina)
    return {
        "games": formatear_resumen_juego(resultado.get("results", [])),
        "next": resultado.get("next"),
        "previous": resultado.get("previous"),
        "count": resultado.get("count", 0)
    }


def obtener_juegos_filtrados(pagina, por_pagina, ordering=None, genres=None,
                              platforms=None, dates=None, search=None):
    resultado = get_games_filtered(
        page=pagina,
        per_page=por_pagina,
        ordering=ordering,
        genres=genres,
        platforms=platforms,
        dates=dates,
        search=search
    )
    return {
        "games": formatear_resumen_juego(resultado.get("results", [])),
        "next": resultado.get("next"),
        "previous": resultado.get("previous"),
        "count": resultado.get("count", 0)
    }


def obtener_adicciones_del_juego(id_juego) -> list:
    adicciones = obtener_adicciones_juego(game_id=id_juego)
    return formatear_resumen_juego(adicciones)


def obtener_saga(id_juego) -> list:
    juegos = obtener_saga_del_juego(game_id=id_juego)
    return ordenar_saga(formatear_resumen_juego(juegos), juegos)


def obtener_logros_del_juego(id_juego, idioma="en") -> list:
    logros = formatear_logros(obtener_logros_juego(game_id=id_juego))
    if idioma == "es":
        piezas = {l["id"]: [l["name"] or "", l["description"] or ""] for l in logros if l["id"]}
        hechas = traducir_piezas("achievement", piezas, idioma)
        for logro in logros:
            if logro["id"] in hechas:
                logro["name"], logro["description"] = hechas[logro["id"]]
                logro["translated"] = True
    return logros


def obtener_retrospectiva(tipo, id_autor, idioma="en") -> dict | None:
    coleccion = TIPOS_DE_AUTOR[tipo]
    with ThreadPoolExecutor(max_workers=2) as executor:
        f_autor = executor.submit(obtener_autor, coleccion, id_autor)
        f_juegos = executor.submit(obtener_juegos_de_autor, coleccion, id_autor, MAX_OBRAS)

    detalle = f_autor.result()
    if not detalle.get("id"):
        return None

    respuesta = f_juegos.result()
    juegos = [j for j in respuesta.get("results", []) if not es_contenido_adulto(j)]
    biografia, en_su_idioma = elegir_version(detalle.get("description"), idioma)
    autor = formatear_autor(tipo, {**detalle, "description": biografia}, juegos, total=respuesta.get("count"))
    if not en_su_idioma:
        hechas = traducir_piezas(f"about_{tipo}", {id_autor: autor["about"]}, idioma)
        if id_autor in hechas:
            autor["about"] = hechas[id_autor]
            autor["about_translated"] = True
    return autor


def obtener_tal_dia(fecha) -> dict:
    respuesta = obtener_juegos_por_fechas(rangos_del_dia(fecha))
    juegos = [j for j in respuesta.get("results", []) if not es_contenido_adulto(j)]
    return formatear_tal_dia(fecha, juegos, total=respuesta.get("count"))


def _juego_del_reto(fecha):
    # el elegido por la semilla; si no tiene dos capturas distintas de su
    # portada, el siguiente de la lista
    respuesta = obtener_mas_coleccionados(adivina.pagina_del_reto(fecha), adivina.POR_PAGINA)
    juegos = [j for j in respuesta.get("results", []) if not es_contenido_adulto(j)]
    for indice in adivina.orden_de_candidatos(fecha, len(juegos))[:8]:
        juego = juegos[indice]
        portada = juego.get("background_image")
        capturas = [c for c in get_game_screenshots(game_id=juego["id"]) if c.get("image") and c.get("image") != portada]
        if len(capturas) >= 2:
            detalle = get_game_by_id_api(game_id=juego["id"])
            if detalle.get("id"):
                return detalle, capturas
    return None, []


def _partida_del_reto(id_usuario, fecha):
    return puzzle_repo.obtener_partida(id_usuario, fecha) or puzzle_repo.nueva_partida(id_usuario, fecha)


def _estado(partida, objetivo):
    return adivina.estado_de_partida(partida.guesses, partida.status, partida.gave_up, objetivo)


def estadisticas_del_reto(id_usuario, fecha) -> dict:
    resultados = [(p.puzzle_date, p.status == "won", len(p.guesses or []))
                  for p in puzzle_repo.obtener_partidas_terminadas(id_usuario)]
    estadisticas = adivina.estadisticas(resultados, fecha)
    estadisticas["today"] = puzzle_repo.resumen_del_dia(fecha)
    return estadisticas


def obtener_reto_diario(fecha, id_usuario) -> dict | None:
    detalle, capturas = _juego_del_reto(fecha)
    if detalle is None:
        return None
    reto = adivina.formatear_reto(fecha, detalle, capturas)
    reto["play"] = _estado(_partida_del_reto(id_usuario, fecha), detalle)
    reto["stats"] = estadisticas_del_reto(id_usuario, fecha)
    return reto


def _terminar(partida, estado, rendida=False):
    partida.status = estado
    partida.gave_up = rendida
    partida.finished_at = datetime.now()


# La partida vive en el servidor: cada jugada se guarda y se valida aqui, asi
# las estadisticas valen en cualquier dispositivo y no se pueden inventar.
# Devuelve None si no hay reto ese dia y {"error": ...} si la jugada no vale
def jugar_reto(fecha, id_usuario, id_juego=None, pase=False, rendirse=False, abandono=False) -> dict | None:
    objetivo, _ = _juego_del_reto(fecha)
    if objetivo is None:
        return None
    partida = _partida_del_reto(id_usuario, fecha)
    intentos = list(partida.guesses or [])
    resultado = {"correct": False, "answer": None, "feedback": None}

    if rendirse:
        # tambien sirve para volver a pedir la respuesta de una partida ya
        # terminada (si la red fallo al acabarla)
        if partida.status == "playing":
            _terminar(partida, "lost", rendida=abandono and len(intentos) < adivina.INTENTOS)
            puzzle_repo.guardar_partida(partida)
        resultado["correct"] = partida.status == "won"
        resultado["answer"] = adivina.respuesta(objetivo)
    elif partida.status != "playing":
        return {"error": "La partida de hoy ya ha terminado"}
    elif len(intentos) >= adivina.INTENTOS:
        return {"error": "No quedan intentos"}
    elif pase:
        intentos.append(adivina.entrada_de_intento(pase=True))
    elif any(i.get("id") == id_juego for i in intentos):
        return {"error": "Ese juego ya se ha probado"}
    elif id_juego == objetivo.get("id"):
        intentos.append(adivina.entrada_de_intento(id_juego, objetivo.get("name"), correcto=True))
        resultado["correct"] = True
        resultado["answer"] = adivina.respuesta(objetivo)
    else:
        intento = get_game_by_id_api(game_id=id_juego)
        pista = adivina.comparar(objetivo, intento) if intento.get("id") else None
        resultado["feedback"] = pista
        intentos.append(adivina.entrada_de_intento(id_juego, intento.get("name"), pista=pista))

    if not rendirse:
        partida.guesses = intentos
        if resultado["correct"]:
            _terminar(partida, "won")
        elif len(intentos) >= adivina.INTENTOS:
            # sexto fallo: la partida acaba y la respuesta va en esta misma
            # respuesta, sin otra peticion
            _terminar(partida, "lost")
            resultado["answer"] = adivina.respuesta(objetivo)
        puzzle_repo.guardar_partida(partida)

    resultado["play"] = _estado(partida, objetivo)
    resultado["stats"] = estadisticas_del_reto(id_usuario, fecha)
    return resultado
