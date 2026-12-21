from datetime import date

from app.client.clientRAWG import CacheConTTL, descargar_imagen, get_game_by_id_api
from app.repositories import comment_repo
from app.services import lamina
from app.services.adapter import es_contenido_adulto
from app.services.game_services import obtener_retrospectiva
from app.services.jugador import obtener_galeria_publica


# Lo que enseña un enlace de Game Rank pegado en un chat o en una red social:
# titulo, descripcion y una lamina de 1200x630. Es publico (los bots no
# inician sesion), asi que solo cuenta datos de RAWG y la nota media de la
# comunidad, nunca nada de un usuario.

OBRAS_EN_LAMINA = 3

NOMBRE_DE_TIPO = {
    "developer": "Studio",
    "publisher": "Publisher",
    "creator": "Creator",
}

# las laminas ya dibujadas (unos 100 KB cada una)
_laminas = CacheConTTL(max_size=60, ttl=24 * 3600)


def _año(fecha) -> str | None:
    return fecha[:4] if fecha and fecha[:4].isdigit() else None


def _nombres(datos, limite=2) -> str:
    return ", ".join([d["name"] for d in datos or [] if d.get("name")][:limite])


def _juego(id_juego) -> dict | None:
    datos = get_game_by_id_api(game_id=id_juego)
    if not datos.get("id") or not datos.get("name") or es_contenido_adulto(datos):
        return None
    media, reseñas = comment_repo.obtener_nota_de_comunidad(id_juego)
    return {
        "name": datos["name"],
        "year": _año(datos.get("released")),
        "studio": _nombres(datos.get("developers")),
        "genres": _nombres(datos.get("genres")),
        "metacritic": datos.get("metacritic"),
        "average": media,
        "reviews": reseñas,
        "image": datos.get("background_image"),
    }


def previa_de_juego(id_juego) -> dict | None:
    juego = _juego(id_juego)
    if juego is None:
        return None

    frases = []
    origen = " by ".join(p for p in (juego["genres"] or "Video game", juego["studio"]) if p)
    frases.append(f"{origen}, {juego['year']}." if juego["year"] else f"{origen}.")
    if juego["metacritic"]:
        frases.append(f"Metacritic {juego['metacritic']}.")
    if juego["reviews"]:
        reseñas = "1 player review" if juego["reviews"] == 1 else f"{juego['reviews']} player reviews"
        frases.append(f"{juego['average']} out of 5 from {reseñas}.")

    return {
        "title": juego["name"],
        "description": " ".join(frases),
        "alt": f"Key art of {juego['name']} in a gallery frame, with its scores beside it.",
        "juegos": [juego],
    }


def previa_de_comparacion(id_a, id_b) -> dict | None:
    if id_a == id_b:
        return None
    a, b = _juego(id_a), _juego(id_b)
    if a is None or b is None:
        return None

    titulo = f"{a['name']} vs {b['name']}"
    descripcion = "Scores, length, platforms and player reviews, side by side."
    if a["metacritic"] and b["metacritic"]:
        descripcion = f"Metacritic {a['metacritic']} against {b['metacritic']}. " + descripcion
    return {
        "title": titulo,
        "description": descripcion,
        "alt": f"Key art of {a['name']} and {b['name']} hanging side by side.",
        "juegos": [a, b],
    }


def previa_de_autor(tipo, id_autor) -> dict | None:
    autor = obtener_retrospectiva(tipo=tipo, id_autor=id_autor)
    if autor is None or not autor.get("name"):
        return None

    obras = autor["works"]
    destacadas = sorted((o for o in obras if o.get("imge_url")), key=lambda o: -o["added"])[:OBRAS_EN_LAMINA]
    datos = [NOMBRE_DE_TIPO[tipo]]
    if autor["games_count"]:
        datos.append("1 game" if autor["games_count"] == 1 else f"{autor['games_count']} games")
    if autor["since"]:
        rango = str(autor["since"]) if autor["since"] == autor["latest"] else f"{autor['since']} to {autor['latest']}"
        datos.append(rango)

    descripcion = ", ".join(datos) + "."
    if destacadas:
        descripcion += " Known for " + _enumerar([o["name"] for o in destacadas]) + "."
    return {
        "title": autor["name"],
        "description": descripcion,
        "alt": f"Best known works of {autor['name']}, framed on a gallery wall.",
        "datos": ", ".join(datos),
        "obras": [{"name": o["name"], "image": o["imge_url"]} for o in destacadas],
    }


def previa_de_jugador(nickname) -> dict | None:
    galeria = obtener_galeria_publica(nickname)
    if galeria is None:
        return None

    juegos, reseñas = len(galeria["games"]), len(galeria["reviews"])
    datos = ["1 game" if juegos == 1 else f"{juegos} games"]
    if reseñas:
        datos.append("1 review" if reseñas == 1 else f"{reseñas} reviews")

    # primero lo que mejor ha puntuado; si falta, lo que tiene colgado
    destacadas = _mejores_de(galeria)
    descripcion = f"The Game Rank gallery of @{galeria['nickname']}: {' and '.join(datos)}."
    if destacadas:
        descripcion += " On the wall: " + _enumerar([j["name"] for j in destacadas]) + "."
    return {
        "title": f"@{galeria['nickname']}'s gallery",
        "description": descripcion,
        "alt": f"Games from the gallery of @{galeria['nickname']}, framed on a wall.",
        "nombre": "@" + galeria["nickname"],
        "datos": ", ".join(datos),
        "obras": [{"name": j["name"], "image": j["imge_url"]} for j in destacadas],
    }


def _mejores_de(galeria) -> list:
    notas = {r["id_game_api"]: r["rating"] for r in galeria["reviews"]}
    colgados = [j for j in galeria["games"] if j.get("imge_url")]
    return sorted(colgados, key=lambda j: -notas.get(j["id"], 0))[:OBRAS_EN_LAMINA]


def _enumerar(nombres) -> str:
    if len(nombres) < 2:
        return "".join(nombres)
    return ", ".join(nombres[:-1]) + " and " + nombres[-1]


def texto_de(previa) -> dict:
    return {clave: previa[clave] for clave in ("title", "description", "alt")}


def dibujar(clave, obtener_previa) -> tuple[bytes, bool] | None:
    # devuelve la lamina y si salio completa. Una con el arte sin descargar
    # vale para esta vez, pero no se guarda: la siguiente lo vuelve a intentar
    clave = f"{date.today().isoformat()}_{clave}"
    guardada = _laminas.get(clave)
    if guardada is not None:
        return guardada, True

    previa = obtener_previa()
    if previa is None:
        return None

    piezas = previa["juegos"] if "juegos" in previa else previa["obras"]
    artes = lamina.en_paralelo(descargar_imagen, [p["image"] for p in piezas])

    if "obras" in previa:
        imagen = lamina.lamina_de_autor(previa.get("nombre", previa["title"]), previa["datos"], artes)
    elif len(piezas) == 2:
        imagen = lamina.lamina_de_comparacion(piezas, artes)
    else:
        imagen = lamina.lamina_de_juego(piezas[0], artes[0])

    completa = all(arte is not None for arte, pieza in zip(artes, piezas) if pieza["image"])
    if completa:
        _laminas.set(clave, imagen)
    return imagen, completa
