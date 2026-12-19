import calendar
from datetime import date


# Tal dia como hoy: los juegos que salieron en este mismo dia de otros
# años. RAWG admite varios rangos de fechas separados por puntos, asi que
# basta una peticion con un rango de un dia por cada año.

PRIMER_AÑO = 1972
MINIMO_AÑADIDOS = 15
MINIMO_AÑOS = 4
# un aniversario redondo pesa si el juego es al menos la cuarta parte de
# conocido que el mas coleccionado del dia
PROPORCION_ANIVERSARIO = 0.25


def leer_fecha(texto) -> date | None:
    try:
        fecha = date.fromisoformat(texto or "")
    except ValueError:
        return None
    if fecha.year < PRIMER_AÑO or fecha.year > 2100:
        return None
    return fecha


def rangos_del_dia(fecha) -> str:
    rangos = []
    for año in range(PRIMER_AÑO, fecha.year + 1):
        # el 29 de febrero solo existe en los bisiestos
        if fecha.month == 2 and fecha.day == 29 and not calendar.isleap(año):
            continue
        dia = f"{año}-{fecha.month:02d}-{fecha.day:02d}"
        rangos.append(f"{dia},{dia}")
    return ".".join(rangos)


def _entero(valor) -> int:
    try:
        return max(int(valor), 0)
    except (TypeError, ValueError):
        return 0


def _entrada(juego, año_actual) -> dict:
    año = int(juego["released"][:4])
    return {
        "id": juego.get("id"),
        "name": juego.get("name"),
        "release_date": juego.get("released"),
        "imge_url": juego.get("background_image"),
        "rating": juego.get("rating"),
        "metacritic": juego.get("metacritic"),
        "added": _entero(juego.get("added")),
        "year": año,
        "years_ago": año_actual - año,
    }


def formatear_tal_dia(fecha, juegos, total=0) -> dict:
    sufijo = f"-{fecha.month:02d}-{fecha.day:02d}"

    # el mas coleccionado de cada año; RAWG ya los da ordenados por -added
    por_año = {}
    for juego in juegos or []:
        lanzamiento = juego.get("released") or ""
        if not lanzamiento.endswith(sufijo) or not lanzamiento[:4].isdigit():
            continue
        año = int(lanzamiento[:4])
        actual = por_año.get(año)
        if actual is None or _entero(juego.get("added")) > _entero(actual.get("added")):
            por_año[año] = juego

    entradas = [_entrada(j, fecha.year) for j in por_año.values()]
    conocidas = [e for e in entradas if e["added"] >= MINIMO_AÑADIDOS]
    if len(conocidas) >= MINIMO_AÑOS:
        entradas = conocidas
    entradas.sort(key=lambda e: e["year"])

    destacado = None
    if entradas:
        mas_tenido = max(entradas, key=lambda e: e["added"])
        aniversarios = [
            e for e in entradas
            if e["years_ago"] >= 5 and e["years_ago"] % 5 == 0
            and e["added"] >= mas_tenido["added"] * PROPORCION_ANIVERSARIO
        ]
        # entre aniversarios, el mas redondo (decadas antes que lustros)
        if aniversarios:
            destacado = max(aniversarios, key=lambda e: (e["years_ago"] % 10 == 0, e["added"]))
        else:
            destacado = mas_tenido

    return {
        "date": fecha.isoformat(),
        "total": _entero(total),
        "featured": destacado["id"] if destacado else None,
        "years": entradas,
    }
