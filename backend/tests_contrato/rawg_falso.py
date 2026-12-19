# RAWG simulado para los tests de contrato: respuestas fijas, sin red.
# Sustituye a app.client.clientRAWG._peticion_con_cache, el unico punto
# por el que el backend habla con RAWG.
import re


def _juego(id_juego, nombre, lanzamiento, metacritic, rating, extra=None):
    juego = {
        "id": id_juego,
        "name": nombre,
        "released": lanzamiento,
        "background_image": f"https://media.example/{id_juego}.jpg",
        "rating": rating,
        "metacritic": metacritic,
        "esrb_rating": {"id": 4, "name": "Mature"},
        "tags": [{"slug": "singleplayer"}],
    }
    if extra:
        juego.update(extra)
    return juego


JUEGOS = [
    _juego(101, "Alpha Quest", "2020-05-01", 90, 4.5),
    _juego(102, "Beta Racer", "2019-11-12", 75, 3.9),
    _juego(103, "Gamma Tactics", "2021-02-20", None, 4.1),
    # contenido adulto: el adaptador lo debe filtrar de los listados
    _juego(104, "Delta Adult", "2018-01-01", 60, 3.0, {"esrb_rating": {"id": 5, "name": "Adults Only"}}),
]


def _detalle(id_juego):
    base = next((j for j in JUEGOS if j["id"] == id_juego), None)
    if base is None:
        base = _juego(id_juego, f"Juego {id_juego}", "2022-03-03", 80, 4.0)
    detalle = dict(base)
    detalle.update({
        "description": f"<p>Descripcion de {detalle['name']}</p>",
        "genres": [{"id": 4, "name": "Action"}, {"id": 5, "name": "RPG"}],
        "platforms": [
            {"platform": {"id": 4, "name": "PC"},
             "requirements": {"minimum": "Minimum:\nOS: Windows 10\nMemory: 8 GB RAM",
                              "recommended": "Recommended:\nOS: Windows 11\nMemory: 16 GB RAM"}},
            {"platform": {"id": 187, "name": "PlayStation 5"}},
        ],
        "developers": [{"id": 9, "name": "Estudio Falso", "image_background": "https://media.example/dev.jpg"}],
        # lo que lee la cartela
        "publishers": [{"id": 21, "name": "Editora Falsa"}],
        "alternative_names": ["Alfa Quest"],
        "playtime": 12,
        "website": "https://game.example",
        "reddit_url": "https://reddit.example/r/juego",
        "ratings_count": 40,
        "ratings": [{"id": 5, "title": "exceptional", "count": 20}, {"id": 4, "title": "recommended", "count": 10},
                    {"id": 3, "title": "meh", "count": 6}, {"id": 1, "title": "skip", "count": 4}],
        "added_by_status": {"beaten": 30, "dropped": 10, "playing": 5, "toplay": 3, "yet": 2, "owned": 50},
        # la de PlayStation 2 es de otro juego: la cartela la descarta
        "metacritic_platforms": [{"metascore": 91, "platform": {"platform": 4, "name": "PC"}},
                                 {"metascore": 70, "platform": {"platform": 15, "name": "PlayStation 2"}}],
    })
    return detalle


def _lista(resultados, siguiente=None):
    return {"count": len(resultados), "next": siguiente, "previous": None, "results": resultados}


def peticion_falsa(endpoint, params=None):
    if endpoint == "/games":
        if params and "." in str(params.get("dates", "")):
            # tal dia como hoy: juegos del 1 de mayo de varios años
            return _lista([
                _juego(201, "Mayo Clasico", "1996-05-01", 88, 4.4, {"added": 900}),
                _juego(202, "Mayo Moderno", "2016-05-01", 81, 4.0, {"added": 1200}),
                _juego(203, "Mayo Raro", "2016-05-02", None, 3.0, {"added": 5000}),
            ])
        return _lista(list(JUEGOS), "https://api.example/games?page=2")

    if endpoint == "/stores":
        return _lista([{"id": 1, "name": "Steam", "slug": "steam"}, {"id": 3, "name": "PlayStation Store", "slug": "playstation-store"}])

    autor = re.fullmatch(r"/(developers|publishers|creators)/(\d+)", endpoint)
    if autor:
        if autor.group(2) == "999":
            return None
        detalle = {"id": int(autor.group(2)), "name": "Estudio Norte", "slug": "estudio-norte", "games_count": 4,
                   "image_background": "https://media.example/fondo.jpg",
                   "description": "<p>Estudio Norte hace juegos de aventura desde 2018.</p>"}
        if autor.group(1) == "creators":
            detalle.update({"name": "Ana Directora", "image": "https://media.example/ana.jpg",
                            "positions": [{"id": 1, "name": "director", "slug": "director"}]})
        return detalle

    m = re.fullmatch(r"/games/(\d+)(/[a-z-]+)?", endpoint)
    if not m:
        return None
    id_juego = int(m.group(1))
    sub = m.group(2)

    if sub is None:
        return _detalle(id_juego)
    if sub == "/screenshots":
        return _lista([{"id": 1, "image": "https://media.example/s1.jpg"}, {"id": 2, "image": "https://media.example/s2.jpg"}])
    if sub == "/movies":
        return _lista([{"id": 7, "name": "Trailer", "preview": "https://media.example/p.jpg",
                        "data": {"max": "https://media.example/t.mp4", "480": "https://media.example/t480.mp4"}}])
    if sub == "/stores":
        return _lista([{"id": 55, "store_id": 1, "url": "https://store.example/55"}])
    if sub == "/development-team":
        return _lista([{"id": 3, "name": "Ana Directora", "image": None, "positions": [{"name": "director"}]}])
    if sub == "/additions":
        return _lista([JUEGOS[1]])
    if sub == "/game-series":
        return _lista([JUEGOS[0], JUEGOS[2]])
    if sub == "/achievements":
        return _lista([{"id": 11, "name": "Primer paso", "description": "Empieza", "image": None, "percent": "62.5"},
                       {"id": 12, "name": "Leyenda", "description": "Termina", "image": None, "percent": "3.1"}])
    return None
