from app.services.autor import formatear_autor, parrafos_de_descripcion


HOY = "2026-12-19"


def _juego(id_juego, nombre, lanzamiento, added, metacritic=None, tba=False, generos=None):
    return {
        "id": id_juego,
        "name": nombre,
        "released": lanzamiento,
        "background_image": f"https://media.example/{id_juego}.jpg",
        "rating": 4.0,
        "metacritic": metacritic,
        "added": added,
        "tba": tba,
        "genres": [{"name": g} for g in generos or []],
    }


ESTUDIO = {"id": 9, "name": "Estudio Rojo", "games_count": 30, "image_background": "https://media.example/fondo.jpg",
           "description": "<p>Estudio Rojo es un estudio polaco con sede en Varsovia.</p>\n<h3>History</h3>\n<p>Fundado en 1994 por dos amigos.</p>"}


def test_obras_en_orden_de_salida_y_extras_aparte():
    juegos = [
        _juego(3, "Tercera parte", "2015-05-18", 20000, 92, generos=["RPG", "Action", "Adventure"]),
        _juego(1, "Primera parte", "2007-10-24", 900, 81),
        _juego(2, "Segunda parte", "2011-05-17", 12000, 88),
        _juego(4, "Goodies Collection", "2022-07-25", 5000),
        _juego(5, "Aventura menor", "2008-09-16", 13),
        _juego(6, "Sin fecha", None, 400),
        _juego(7, "Remaster reciente", "2025-09-29", 30),
    ]
    autor = formatear_autor("developer", ESTUDIO, juegos, total=27, hoy=HOY)

    assert [o["id"] for o in autor["works"]] == [1, 2, 3, 7]
    assert autor["works"][2]["genres"] == ["RPG", "Action"]
    assert [e["id"] for e in autor["extras"]] == [5, 4, 6]
    assert autor["since"] == 2007 and autor["latest"] == 2025
    assert autor["games_count"] == 27
    assert autor["metacritic_average"] == 87 and autor["metacritic_count"] == 3
    assert autor["best_rated"] == 3 and autor["most_collected"] == 3
    assert autor["image"] is None


def test_lo_anunciado_y_lo_futuro_va_a_proximas():
    juegos = [
        _juego(1, "Publicado", "2020-01-01", 500, 80),
        _juego(2, "Anunciado", None, 70, tba=True),
        _juego(3, "Con fecha futura", "2027-03-01", 40),
    ]
    autor = formatear_autor("publisher", ESTUDIO, juegos, hoy=HOY)
    assert [o["id"] for o in autor["works"]] == [1]
    assert [o["id"] for o in autor["upcoming"]] == [3, 2]
    assert autor["games_count"] == 30


def test_creador_con_retrato_y_puestos():
    creador = {"id": 80, "name": "Ana Compositora", "image": "https://media.example/ana.jpg",
               "positions": [{"name": "composer"}, {"name": "writer"}], "games_count": 2}
    autor = formatear_autor("creator", creador, [_juego(1, "Obra", "2012-02-29", 300)], hoy=HOY)
    assert autor["image"] == "https://media.example/ana.jpg"
    assert autor["positions"] == ["Composer", "Writer"]
    assert autor["metacritic_average"] is None and autor["best_rated"] is None
    assert autor["most_collected"] == 1


def test_sin_juegos():
    autor = formatear_autor("developer", ESTUDIO, [], hoy=HOY)
    assert autor["works"] == [] and autor["since"] is None and autor["most_collected"] is None


def test_descripcion_en_parrafos_sin_titulos_sueltos():
    parrafos = parrafos_de_descripcion(ESTUDIO["description"] + "<p>Hace juegos &amp; mas<br/>de rol desde siempre.</p>")
    assert parrafos == [
        "Estudio Rojo es un estudio polaco con sede en Varsovia.",
        "Fundado en 1994 por dos amigos.",
        "Hace juegos & mas de rol desde siempre.",
    ]
    assert parrafos_de_descripcion("") == []
