import hashlib
from datetime import date


# "Name the work": el reto diario de adivinar un juego a partir de un
# detalle de una captura. El juego sale de los mas coleccionados de RAWG y
# se elige con la fecha como semilla, asi todos tienen el mismo reto ese
# dia. La respuesta no sale del servidor hasta que se acierta o se rinde.

PRIMER_RETO = date(2026, 12, 1)
PAGINAS = 5
POR_PAGINA = 40
INTENTOS = 6


def _semilla(fecha) -> int:
    resumen = hashlib.sha256(f"game-rank-adivina-{fecha.isoformat()}".encode()).hexdigest()
    return int(resumen[:12], 16)


def numero_del_reto(fecha) -> int:
    return (fecha - PRIMER_RETO).days + 1


def pagina_del_reto(fecha) -> int:
    return _semilla(fecha) % PAGINAS + 1


def orden_de_candidatos(fecha, cuantos) -> list:
    # el primero es el elegido; los siguientes, por si ese no tiene capturas
    if cuantos <= 0:
        return []
    inicio = (_semilla(fecha) // PAGINAS) % cuantos
    return [(inicio + i) % cuantos for i in range(cuantos)]


def foco_del_reto(fecha) -> dict:
    # punto de la captura sobre el que empieza el zoom, lejos de los bordes
    semilla = _semilla(fecha) // 1000
    return {"x": round(0.3 + (semilla % 41) / 100, 2), "y": round(0.3 + ((semilla // 41) % 41) / 100, 2)}


def _nombres(lista) -> list:
    return [x.get("name") for x in lista or [] if x.get("name")]


def _plataformas(detalle) -> list:
    nombres = []
    for p in detalle.get("platforms") or []:
        nombre = (p.get("platform") or {}).get("name")
        if nombre:
            nombres.append(nombre)
    return nombres


def pistas(detalle) -> dict:
    lanzamiento = detalle.get("released") or ""
    return {
        "year": int(lanzamiento[:4]) if lanzamiento[:4].isdigit() else None,
        "genres": _nombres(detalle.get("genres"))[:3],
        "platforms": len(_plataformas(detalle)),
        "developers": _nombres(detalle.get("developers"))[:2],
    }


def respuesta(detalle) -> dict:
    return {
        "id": detalle.get("id"),
        "name": detalle.get("name"),
        "release_date": detalle.get("released"),
        "imge_url": detalle.get("background_image"),
        "metacritic": detalle.get("metacritic"),
    }


def comparar(objetivo, intento) -> dict:
    # lo que el intento fallido cuenta del juego buscado
    año_objetivo = pistas(objetivo)["year"]
    año_intento = pistas(intento)["year"]
    if año_objetivo is None or año_intento is None:
        año = None
    elif año_objetivo == año_intento:
        año = "same"
    else:
        año = "earlier" if año_objetivo < año_intento else "later"

    generos = {g.lower() for g in _nombres(objetivo.get("genres"))}
    estudios = {d.lower() for d in _nombres(objetivo.get("developers"))}
    plataformas = {p.lower() for p in _plataformas(objetivo)}
    return {
        "name": intento.get("name"),
        "year": año_intento,
        "target_year": año,
        "shared_genres": [g for g in _nombres(intento.get("genres")) if g.lower() in generos],
        "same_studio": any(d.lower() in estudios for d in _nombres(intento.get("developers"))),
        "shared_platforms": sum(1 for p in _plataformas(intento) if p.lower() in plataformas),
    }


def formatear_reto(fecha, detalle, capturas) -> dict:
    return {
        "date": fecha.isoformat(),
        "number": numero_del_reto(fecha),
        "attempts": INTENTOS,
        "focus": foco_del_reto(fecha),
        "screenshots": [c.get("image") for c in capturas if c.get("image")][:2],
        "clues": pistas(detalle),
    }
