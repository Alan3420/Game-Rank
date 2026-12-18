from unittest.mock import patch, MagicMock

import pytest

from app.services import recomendaciones_service as servicio


def id_de(slug):
    return sum(ord(c) for c in slug)


def etiqueta(slug, nombre=None, idioma="eng"):
    return {"id": id_de(slug), "slug": slug, "name": nombre or slug.title(), "language": idioma}


def juego(id_juego, nombre, generos=(), etiquetas=(), imagen=True, rating=4.0, added=5000):
    return {
        "id": id_juego,
        "name": nombre,
        "background_image": f"https://img/{id_juego}.jpg" if imagen else None,
        "rating": rating,
        "added": added,
        "genres": [{"id": g, "name": f"Genero {g}"} for g in generos],
        "tags": [etiqueta(e) if isinstance(e, str) else e for e in etiquetas],
    }


def favorito(id_juego, status=None):
    f = MagicMock()
    f.id_game_api = id_juego
    f.status = status
    return f


def comentario(id_juego, rating):
    c = MagicMock()
    c.id_game_api = id_juego
    c.rating = rating
    return c


@pytest.fixture
def entorno():
    # RAWG, repositorios y adaptador falsos; cada test rellena lo suyo
    estado = {"detalles": {}, "busquedas": [], "consultas": [], "favoritos": [], "comentarios": [], "saga": []}

    def buscar(generos=None, etiquetas=None, ordering="-added", per_page=40):
        estado["consultas"].append({"generos": generos, "etiquetas": etiquetas, "ordering": ordering})
        return list(estado["busquedas"])

    with patch.object(servicio, "get_game_by_id_api", side_effect=lambda i: estado["detalles"].get(i, {})), \
         patch.object(servicio, "buscar_por_rasgos", side_effect=buscar), \
         patch.object(servicio, "obtener_saga_del_juego", side_effect=lambda game_id: estado["saga"]), \
         patch.object(servicio, "es_contenido_adulto", side_effect=lambda j: j.get("adulto", False)), \
         patch.object(servicio, "formatear_resumen_juego", side_effect=lambda j: {"id": j["id"], "name": j["name"]}), \
         patch.object(servicio, "favorite_repo") as repo_fav, \
         patch.object(servicio, "comment_repo") as repo_com:
        repo_fav.obtener_favoritos_por_usuario.side_effect = lambda id_usuario: estado["favoritos"]
        repo_com.obtener_comentarios_por_usuario.side_effect = lambda id_usuario: estado["comentarios"]
        yield estado


def ids(resultado):
    return [j["id"] for j in resultado]


class TestParaTi:
    def test_galeria_vacia_no_recomienda(self, entorno):
        resultado = servicio.obtener_para_ti(1)
        assert resultado == {"games": [], "based_on": 0}
        assert entorno["consultas"] == []

    def test_recomienda_por_etiquetas_y_explica_el_motivo(self, entorno):
        entorno["favoritos"] = [favorito(1, "completado")]
        entorno["detalles"][1] = juego(1, "Hollow Knight", generos=[4], etiquetas=["metroidvania", "souls-like"])
        entorno["busquedas"] = [
            juego(1, "Hollow Knight", etiquetas=["metroidvania"]),       # ya es suyo
            juego(10, "Ender Lilies", generos=[4], etiquetas=["metroidvania", "souls-like"]),
            juego(11, "Kart Racer", generos=[1], etiquetas=["racing"]),  # nada en comun
        ]

        resultado = servicio.obtener_para_ti(1)

        assert ids(resultado["games"]) == [10]
        assert resultado["games"][0]["reason"] == {"id": 1, "name": "Hollow Knight"}
        assert resultado["based_on"] == 1
        # las etiquetas de la galeria van en la busqueda de candidatos
        assert str(id_de("metroidvania")) in entorno["consultas"][0]["etiquetas"].split(",")

    def test_las_etiquetas_genericas_no_cuentan(self, entorno):
        entorno["favoritos"] = [favorito(1, "jugando")]
        entorno["detalles"][1] = juego(1, "Portal", etiquetas=["singleplayer", "puzzle", "steam-achievements"])
        entorno["busquedas"] = [
            juego(20, "Cualquiera", etiquetas=["singleplayer", "steam-achievements"]),
            juego(21, "The Talos Principle", etiquetas=["puzzle"]),
        ]

        resultado = servicio.obtener_para_ti(1)

        assert ids(resultado["games"]) == [21]
        assert entorno["consultas"][0]["etiquetas"] == str(id_de("puzzle"))
        # y la busqueda propia del juego tampoco las usa
        assert all(str(id_de("singleplayer")) not in (c["etiquetas"] or "") for c in entorno["consultas"])

    def test_una_mala_resena_resta(self, entorno):
        entorno["favoritos"] = [favorito(1, "completado")]
        entorno["comentarios"] = [comentario(2, 1)]
        entorno["detalles"][1] = juego(1, "Celeste", etiquetas=["platformer"])
        entorno["detalles"][2] = juego(2, "Odiado", etiquetas=["survival-horror"])
        entorno["busquedas"] = [
            juego(30, "Otro horror", etiquetas=["survival-horror"]),
            juego(31, "Otro plataformas", etiquetas=["platformer"]),
        ]

        resultado = servicio.obtener_para_ti(1)

        assert ids(resultado["games"]) == [31]
        # el juego reseñado tampoco se recomienda aunque no este en la galeria
        assert 2 not in ids(resultado["games"])

    def test_descarta_adultos_y_juegos_sin_imagen(self, entorno):
        entorno["favoritos"] = [favorito(1, "completado")]
        entorno["detalles"][1] = juego(1, "Base", etiquetas=["roguelike"])
        adulto = juego(40, "Adulto", etiquetas=["roguelike"])
        adulto["adulto"] = True
        entorno["busquedas"] = [adulto, juego(41, "Sin imagen", etiquetas=["roguelike"], imagen=False),
                                juego(42, "Hades", etiquetas=["roguelike"])]

        assert ids(servicio.obtener_para_ti(1)["games"]) == [42]

    def test_reparte_los_motivos_entre_la_galeria(self, entorno):
        entorno["favoritos"] = [favorito(1, "completado"), favorito(2, "completado")]
        entorno["detalles"][1] = juego(1, "Hades", etiquetas=["roguelike"])
        entorno["detalles"][2] = juego(2, "Stardew Valley", etiquetas=["farming"])
        # el roguelike puntua un poco mas, pero no debe copar las primeras plazas
        entorno["busquedas"] = [juego(50 + i, f"Rogue {i}", etiquetas=["roguelike"], added=9000) for i in range(3)] + \
                               [juego(60 + i, f"Granja {i}", etiquetas=["farming"], added=8000) for i in range(3)]

        motivos = [j["reason"]["id"] for j in servicio.obtener_para_ti(1)["games"][:2]]
        assert sorted(motivos) == [1, 2]

    def test_ignora_etiquetas_en_otros_idiomas(self, entorno):
        entorno["favoritos"] = [favorito(1, "completado")]
        entorno["detalles"][1] = juego(1, "Base", etiquetas=[etiqueta("rpg-ru", idioma="rus"), "rpg"])
        entorno["busquedas"] = [juego(70, "Solo ruso", etiquetas=[etiqueta("rpg-ru", idioma="rus")]),
                                juego(71, "RPG", etiquetas=["rpg"])]

        assert ids(servicio.obtener_para_ti(1)["games"]) == [71]


    def test_cada_juego_destacado_busca_con_sus_etiquetas(self, entorno):
        entorno["favoritos"] = [favorito(1, "completado"), favorito(2, "completado"), favorito(3, "jugando")]
        entorno["detalles"][1] = juego(1, "Skyrim", etiquetas=["open-world", "rpg", "fantasy"])
        entorno["detalles"][2] = juego(2, "Witcher 3", etiquetas=["open-world", "rpg", "fantasy"])
        entorno["detalles"][3] = juego(3, "Portal", etiquetas=["puzzle", "physics"])

        servicio.obtener_para_ti(1)

        buscadas = [c["etiquetas"] or "" for c in entorno["consultas"]]
        assert any(str(id_de("puzzle")) in b.split(",") for b in buscadas)


class TestParecidos:
    def test_excluye_el_juego_su_saga_y_la_galeria(self, entorno):
        entorno["detalles"][1] = juego(1, "Dark Souls", generos=[4], etiquetas=["souls-like", "dark-fantasy"])
        entorno["saga"] = [{"id": 2}]
        entorno["favoritos"] = [favorito(3, "completado")]
        entorno["busquedas"] = [
            juego(1, "Dark Souls", etiquetas=["souls-like"]),
            juego(2, "Dark Souls II", etiquetas=["souls-like"]),
            juego(3, "Ya lo tengo", etiquetas=["souls-like"]),
            juego(4, "Lies of P", generos=[4], etiquetas=["souls-like", "dark-fantasy"]),
        ]

        resultado = servicio.obtener_parecidos(1, 7)

        assert ids(resultado) == [4]
        assert resultado[0]["shared"] == ["Souls-Like", "Dark-Fantasy"]

    def test_compartir_solo_genero_no_basta(self, entorno):
        entorno["detalles"][1] = juego(1, "Base", generos=[4], etiquetas=["metroidvania"])
        entorno["busquedas"] = [juego(5, "Solo genero", generos=[4], etiquetas=["racing"])]

        assert servicio.obtener_parecidos(1, 7) == []

    def test_ordena_por_afinidad(self, entorno):
        entorno["detalles"][1] = juego(1, "Base", etiquetas=["roguelike", "deckbuilding", "pixel-graphics"])
        entorno["busquedas"] = [
            juego(6, "Una en comun", etiquetas=["roguelike", "racing", "sports"]),
            juego(7, "Tres en comun", etiquetas=["roguelike", "deckbuilding", "pixel-graphics"]),
        ]

        assert ids(servicio.obtener_parecidos(1, 7)) == [7, 6]

    def test_juego_inexistente(self, entorno):
        assert servicio.obtener_parecidos(999, 7) == []

    def test_las_etiquetas_raras_pesan_mas(self, entorno):
        comun = dict(etiqueta("story-rich", "Story Rich"), games_count=60000)
        rara = dict(etiqueta("souls-like", "Souls-like"), games_count=900)
        entorno["detalles"][1] = juego(1, "Base", etiquetas=[comun, rara])
        entorno["busquedas"] = [
            juego(8, "Solo la comun", etiquetas=[comun, "racing"]),
            juego(9, "Solo la rara", etiquetas=[rara, "racing"]),
            juego(10, "Las dos", etiquetas=[comun, rara]),
        ]

        resultado = servicio.obtener_parecidos(1, 7)

        assert ids(resultado) == [10, 9, 8]
        # la etiqueta mas especifica va delante en el motivo
        assert resultado[0]["shared"] == ["Souls-like", "Story Rich"]
