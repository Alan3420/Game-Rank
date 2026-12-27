import logging
import requests
import os
import time
import threading
from collections import OrderedDict
from datetime import date

from app import almacen
from app.client import cuota_rawg


CLAVE_API_RAWG = os.getenv('RAWG_API_KEY')
URL_BASE = "https://api.rawg.io/api"

# segundos para conectar y para recibir la respuesta. RAWG tarda a veces mas
# de 5 en las listas grandes, y con la cache vacia eso acababa en un 500
ESPERA_RAWG = (5, 12)


# Conexiones reutilizadas con RAWG (keep-alive): sin esto cada llamada abre
# una conexion HTTPS nueva
_sesion_http = requests.Session()


class CacheConTTL:
    # Se usa desde varios hilos a la vez (peticiones en paralelo), por eso
    # cada operacion va con cerrojo
    def __init__(self, max_size=150, ttl=3600):
        self.cache = OrderedDict()
        self.max_size = max_size
        self.ttl = ttl
        self.timestamps = {}
        self._cerrojo = threading.Lock()

    def get(self, clave):
        with self._cerrojo:
            if clave not in self.cache:
                return None

            if time.time() - self.timestamps[clave] > self.ttl:
                del self.cache[clave]
                del self.timestamps[clave]
                return None

            return self.cache[clave]

    def set(self, clave, valor):
        with self._cerrojo:
            if clave in self.cache:
                del self.cache[clave]

            if len(self.cache) >= self.max_size:
                clave_mas_antigua = next(iter(self.cache))
                del self.cache[clave_mas_antigua]
                del self.timestamps[clave_mas_antigua]

            self.cache[clave] = valor
            self.timestamps[clave] = time.time()


cache = CacheConTTL(max_size=150, ttl=3600)
HORAS_GUARDADO = 24
HORAS_LISTADO = 6
# lo que RAWG ya dijo que no existe: repetirlo no gasta cuota
no_existen = CacheConTTL(max_size=5000, ttl=24 * 3600)
# lo justo de cada juego para pintar galerias: son pocos bytes y asi una
# galeria grande no vuelve a pedir sus juegos en cada visita
fichas_cortas = CacheConTTL(max_size=3000, ttl=24 * 3600)
_CAMPOS_CORTOS = ("id", "name", "released", "background_image", "rating", "metacritic", "added", "esrb_rating")


def _peticion_con_cache(endpoint, params=None):
    clave_cache = f"{endpoint}_{str(params)}"

    resultado_cacheado = cache.get(clave_cache)
    if resultado_cacheado is not None:
        return resultado_cacheado
    if no_existen.get(clave_cache):
        return None

    # la segunda cache, en la base: comun a los procesos y sobrevive a reinicios
    guardada = almacen.leer(clave_cache)
    reserva = None
    if guardada:
        contenido, fresca = guardada
        if contenido is not almacen.NO_EXISTE:
            reserva = contenido
        if fresca:
            return _recordar(clave_cache, contenido)

    if not cuota_rawg.gastar():
        return reserva

    parametros_finales = {}
    if params:
        for clave in params:
            parametros_finales[clave] = params[clave]
    parametros_finales["key"] = CLAVE_API_RAWG

    try:
        respuesta = _sesion_http.get(
            f"{URL_BASE}{endpoint}",
            params=parametros_finales,
            timeout=ESPERA_RAWG
        )
    except requests.RequestException:
        if reserva is not None:
            return reserva
        raise

    if respuesta.status_code != 200:
        logging.getLogger(__name__).warning("RAWG respondio %s en %s", respuesta.status_code, endpoint)
        if respuesta.status_code == 404:
            almacen.guardar(clave_cache, almacen.NO_EXISTE, HORAS_GUARDADO)
            return _recordar(clave_cache, almacen.NO_EXISTE)
        return reserva

    resultado = respuesta.json()
    # los listados cambian mas a menudo que la ficha de un juego
    almacen.guardar(clave_cache, resultado, HORAS_LISTADO if endpoint == "/games" else HORAS_GUARDADO)
    return _recordar(clave_cache, resultado)


def _recordar(clave_cache, contenido):
    if contenido is almacen.NO_EXISTE:
        no_existen.set(clave_cache, True)
        return None
    cache.set(clave_cache, contenido)
    return contenido


def get_all_games(page=1, per_page=20):
    # exclude_additions para que no salgan DLC sueltos mezclados con juegos
    resultado = _peticion_con_cache("/games", {
        "page": page,
        "page_size": per_page,
        "exclude_additions": "true"
    })
    return resultado or {}


def get_game_by_id_api(game_id) -> dict:
    resultado = _peticion_con_cache(f"/games/{game_id}")
    return resultado or {}


def get_game_card(game_id) -> dict:
    corta = fichas_cortas.get(game_id)
    if corta is None:
        datos = get_game_by_id_api(game_id=game_id)
        if not datos:
            return {}
        corta = {campo: datos.get(campo) for campo in _CAMPOS_CORTOS}
        corta["tags"] = [{"slug": t.get("slug")} for t in datos.get("tags") or []]
        fichas_cortas.set(game_id, corta)
    return corta


def juego_no_existe(game_id) -> bool:
    # solo es True con un 404 de RAWG: si RAWG falla no se rechaza a nadie
    try:
        get_game_by_id_api(game_id=game_id)
    except Exception:
        return False
    return bool(no_existen.get(f"/games/{game_id}_None"))


def get_game_screenshots(game_id):
    resultado = _peticion_con_cache(f"/games/{game_id}/screenshots")
    if resultado:
        return resultado.get("results", [])
    return []


def get_game_movies(game_id):
    resultado = _peticion_con_cache(f"/games/{game_id}/movies")
    if resultado:
        return resultado.get("results", [])
    return []


def get_future_releases(init_date, final_date, page=1, per_page=10):
    resultado = _peticion_con_cache("/games", {
        "dates": f"{init_date},{final_date}",
        "ordering": "released",
        "page": page,
        "page_size": per_page,
        "exclude_additions": "true"
    })
    return resultado or {}


def get_games_by_ordering(ordering="-added", per_page=40):
    # Acotamos las fechas porque los juegos muy antiguos no suelen tener trailer
    # y este metodo se usa para el video del hero. El final del rango sigue al
    # ano en curso para no dejar fuera los lanzamientos de anos siguientes
    resultado = _peticion_con_cache("/games", {
        "ordering": ordering,
        "page_size": per_page,
        "dates": f"2018-01-01,{date.today().year}-12-31",
        "exclude_additions": "true"
    })
    if resultado:
        return resultado.get("results", [])
    return []


def obtener_equipo_desarrollo(game_id, page_size=8):
    resultado = _peticion_con_cache(f"/games/{game_id}/development-team", {"page_size": page_size})
    if resultado:
        return resultado.get("results", [])
    return []


def obtener_adicciones_juego(game_id, page_size=6):
    resultado = _peticion_con_cache(f"/games/{game_id}/additions", {"page_size": page_size})
    if resultado:
        return resultado.get("results", [])
    return []


def obtener_saga_del_juego(game_id, page_size=40):
    resultado = _peticion_con_cache(f"/games/{game_id}/game-series", {"page_size": page_size})
    if resultado:
        return resultado.get("results", [])
    return []


def obtener_autor(coleccion, autor_id) -> dict:
    # coleccion: developers, publishers o creators
    resultado = _peticion_con_cache(f"/{coleccion}/{autor_id}")
    return resultado or {}


def obtener_juegos_de_autor(coleccion, autor_id, page_size=40) -> dict:
    # los mas coleccionados primero: si el autor tiene mas de page_size
    # juegos, la retrospectiva cuelga los que mas gente tiene
    resultado = _peticion_con_cache("/games", {
        coleccion: autor_id,
        "ordering": "-added",
        "page_size": page_size,
        "exclude_additions": "true"
    })
    return resultado or {}


def obtener_juegos_por_fechas(rangos, page_size=40) -> dict:
    # rangos: "AAAA-MM-DD,AAAA-MM-DD.AAAA-MM-DD,AAAA-MM-DD..." (RAWG los
    # trata como "cualquiera de")
    resultado = _peticion_con_cache("/games", {
        "dates": rangos,
        "ordering": "-added",
        "page_size": page_size,
        "exclude_additions": "true"
    })
    return resultado or {}


def obtener_mas_coleccionados(pagina, page_size=40) -> dict:
    resultado = _peticion_con_cache("/games", {
        "ordering": "-added",
        "page": pagina,
        "page_size": page_size,
        "exclude_additions": "true"
    })
    return resultado or {}


def obtener_logros_juego(game_id, page_size=12):
    resultado = _peticion_con_cache(f"/games/{game_id}/achievements", {"page_size": page_size})
    if resultado:
        return resultado.get("results", [])
    return []


def get_stores_catalog():
    # Lo guardamos como dict {id: tienda} asi luego cruzamos rapido con
    # las tiendas de un juego concreto
    resultado = _peticion_con_cache("/stores", {"page_size": 50})
    if not resultado:
        return {}

    diccionario_tiendas = {}
    for tienda in resultado.get("results", []):
        diccionario_tiendas[tienda["id"]] = tienda
    return diccionario_tiendas


def get_game_stores(game_id):
    resultado = _peticion_con_cache(f"/games/{game_id}/stores")
    if resultado:
        return resultado.get("results", [])
    return []


def get_games_filtered(page=1, per_page=20, ordering=None, genres=None,
                        platforms=None, dates=None, search=None):
    params = {
        "page": page,
        "page_size": per_page,
        "exclude_additions": "true"
    }

    if ordering:
        params["ordering"] = ordering
    if genres:
        params["genres"] = genres
    if platforms:
        params["platforms"] = platforms
    if dates:
        params["dates"] = dates
    if search:
        params["search"] = search

    resultado = _peticion_con_cache("/games", params)
    # una busqueda que RAWG rechaza no es lo mismo que no encontrar nada
    if resultado is None and search:
        raise RuntimeError("RAWG no ha respondido a la busqueda")
    return resultado or {}


def buscar_por_rasgos(generos=None, etiquetas=None, ordering="-added", per_page=40):
    # candidatos para las recomendaciones: generos y etiquetas van separados
    # por comas (RAWG los trata como "cualquiera de")
    params = {
        "page": 1,
        "page_size": per_page,
        "ordering": ordering,
        "exclude_additions": "true"
    }
    if generos:
        params["genres"] = generos
    if etiquetas:
        params["tags"] = etiquetas

    resultado = _peticion_con_cache("/games", params)
    if resultado:
        return resultado.get("results", [])
    return []


# las laminas solo cuelgan arte de RAWG: ninguna otra direccion se descarga
_PREFIJO_IMAGEN = "https://media.rawg.io/media/"
MAX_BYTES_IMAGEN = 8 * 1024 * 1024


def descargar_imagen(url) -> bytes | None:
    if not url or not url.startswith(_PREFIJO_IMAGEN):
        return None
    if "/media/resize/" not in url and "/media/crop/" not in url:
        url = url.replace(_PREFIJO_IMAGEN, _PREFIJO_IMAGEN + "resize/1280/-/")
    try:
        respuesta = _sesion_http.get(url, timeout=(3, 6), allow_redirects=False)
    except requests.RequestException:
        return None
    if respuesta.status_code != 200 or len(respuesta.content) > MAX_BYTES_IMAGEN:
        return None
    return respuesta.content
