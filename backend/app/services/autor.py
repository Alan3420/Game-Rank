import html
import re
from datetime import date


# La retrospectiva de un autor (estudio, editora o creador): su obra en
# orden de salida. RAWG mezcla con los juegos packs, bandas sonoras,
# versiones de prueba y entradas que casi nadie tiene; esas se apartan en
# una lista corta en vez de colgarse como obras. El contenido adulto llega
# ya filtrado desde game_services.

TIPOS_DE_AUTOR = {
    "developer": "developers",
    "publisher": "publishers",
    "creator": "creators",
}

MAX_OBRAS = 40
MINIMO_AÑADIDOS = 25
# una entrada con menos del 0.5% de lo que tiene su obra mas coleccionada
# es un extra, no una obra
PROPORCION_MENOR = 0.005
# lo recien salido aun no ha tenido tiempo de coleccionarse
AÑOS_RECIENTE = 2

_PALABRAS_DE_EXTRA = re.compile(
    r"\b(goodies?|goodie pack|bundle|soundtrack|ost|artbook|demo|ptr|playtest|beta test)\b",
    re.IGNORECASE
)


def _entero(valor) -> int:
    try:
        return max(int(valor), 0)
    except (TypeError, ValueError):
        return 0


def _año(fecha) -> int | None:
    if not fecha or len(fecha) < 4 or not fecha[:4].isdigit():
        return None
    return int(fecha[:4])


def parrafos_de_descripcion(texto) -> list:
    if not texto:
        return []

    # cada bloque (<p>, <h3>, <br>) es un parrafo; los titulos sueltos de
    # una o dos palabras ("History") se quedan fuera
    texto = re.sub(r"<\s*br\s*/?>", "\n", texto, flags=re.IGNORECASE)
    bloques = re.split(r"</\s*(?:p|h\d|li|div)\s*>|\n{2,}", texto, flags=re.IGNORECASE)

    parrafos = []
    for bloque in bloques:
        limpio = html.unescape(re.sub(r"<[^>]+>", " ", bloque))
        limpio = re.sub(r"\s+", " ", limpio).strip()
        if len(limpio.split()) < 4:
            continue
        parrafos.append(limpio)
    return parrafos


def _es_extra(juego, umbral, hoy) -> bool:
    if _PALABRAS_DE_EXTRA.search(juego.get("name") or ""):
        return True
    if juego.get("metacritic"):
        return False
    lanzamiento = juego.get("released")
    if not lanzamiento:
        return True
    año_hoy = _año(hoy)
    if año_hoy and (_año(lanzamiento) or 0) >= año_hoy - AÑOS_RECIENTE:
        return False
    return _entero(juego.get("added")) < umbral


def _obra(juego, hoy) -> dict:
    lanzamiento = juego.get("released")
    return {
        "id": juego.get("id"),
        "name": juego.get("name"),
        "release_date": lanzamiento,
        "imge_url": juego.get("background_image"),
        "rating": juego.get("rating"),
        "metacritic": juego.get("metacritic"),
        "added": _entero(juego.get("added")),
        "genres": [g.get("name") for g in juego.get("genres") or [] if g.get("name")][:2],
        "upcoming": bool(juego.get("tba")) or (lanzamiento or "") > hoy,
    }


def _orden_de_salida(obra):
    return (obra.get("release_date") is None, obra.get("release_date") or "", (obra.get("name") or "").lower())


def formatear_autor(tipo, detalle, juegos, total=None, hoy=None) -> dict:
    hoy = hoy or date.today().isoformat()
    juegos = juegos or []

    mas_coleccionado = max((_entero(j.get("added")) for j in juegos), default=0)
    umbral = max(MINIMO_AÑADIDOS, mas_coleccionado * PROPORCION_MENOR)

    obras, proximas, extras = [], [], []
    for juego in juegos:
        obra = _obra(juego, hoy)
        if obra["upcoming"]:
            proximas.append(obra)
        elif _es_extra(juego, umbral, hoy):
            extras.append({"id": obra["id"], "name": obra["name"], "release_date": obra["release_date"]})
        else:
            obras.append(obra)

    obras.sort(key=_orden_de_salida)
    proximas.sort(key=_orden_de_salida)
    extras.sort(key=_orden_de_salida)

    años = [a for a in (_año(o["release_date"]) for o in obras) if a]
    puntuadas = [o["metacritic"] for o in obras if o.get("metacritic")]

    mejor_valorada = None
    if puntuadas:
        mejor_valorada = max(obras, key=lambda o: (o.get("metacritic") or 0, o["added"]))["id"]
    mas_tenida = max(obras, key=lambda o: o["added"])["id"] if obras else None

    puestos = [(p.get("name") or "").capitalize() for p in detalle.get("positions") or [] if p.get("name")]

    return {
        "kind": tipo,
        "id": detalle.get("id"),
        "name": detalle.get("name"),
        "image": detalle.get("image") if tipo == "creator" else None,
        "background": detalle.get("image_background"),
        "positions": puestos,
        "about": parrafos_de_descripcion(detalle.get("description")),
        "games_count": _entero(total if total is not None else detalle.get("games_count")),
        "since": min(años) if años else None,
        "latest": max(años) if años else None,
        "metacritic_average": round(sum(puntuadas) / len(puntuadas)) if puntuadas else None,
        "metacritic_count": len(puntuadas),
        "best_rated": mejor_valorada,
        "most_collected": mas_tenida,
        "works": obras,
        "upcoming": proximas,
        "extras": extras,
    }
