from datetime import date

from app.services import adivina


def _detalle(id_juego, nombre, lanzamiento, generos, estudios, plataformas):
    return {
        "id": id_juego,
        "name": nombre,
        "released": lanzamiento,
        "background_image": f"https://media.example/{id_juego}.jpg",
        "metacritic": 90,
        "genres": [{"name": g} for g in generos],
        "developers": [{"name": d} for d in estudios],
        "platforms": [{"platform": {"name": p}} for p in plataformas],
    }


BRUJO = _detalle(1, "El Brujo 3", "2015-05-18", ["Action", "RPG"], ["Estudio Rojo"], ["PC", "PlayStation 4", "Xbox One"])


def test_el_reto_es_el_mismo_para_la_misma_fecha_y_cambia_con_el_dia():
    hoy = date(2026, 12, 19)
    assert adivina.orden_de_candidatos(hoy, 40) == adivina.orden_de_candidatos(hoy, 40)
    assert adivina.pagina_del_reto(hoy) in range(1, adivina.PAGINAS + 1)
    elegidos = {adivina.orden_de_candidatos(date(2026, 12, d), 40)[0] for d in range(1, 29)}
    assert len(elegidos) > 10
    assert adivina.numero_del_reto(hoy) == 19


def test_candidatos_recorren_toda_la_lista_y_el_foco_evita_los_bordes():
    orden = adivina.orden_de_candidatos(date(2026, 12, 19), 7)
    assert sorted(orden) == list(range(7))
    assert adivina.orden_de_candidatos(date(2026, 12, 19), 0) == []
    foco = adivina.foco_del_reto(date(2026, 12, 19))
    assert 0.3 <= foco["x"] <= 0.7 and 0.3 <= foco["y"] <= 0.7


def test_el_reto_no_lleva_la_respuesta():
    capturas = [{"image": "https://media.example/a.jpg"}, {"image": "https://media.example/b.jpg"}, {"image": None}]
    reto = adivina.formatear_reto(date(2026, 12, 19), BRUJO, capturas)
    assert reto["screenshots"] == ["https://media.example/a.jpg", "https://media.example/b.jpg"]
    assert reto["clues"] == {"year": 2015, "genres": ["Action", "RPG"], "platforms": 3, "developers": ["Estudio Rojo"]}
    assert "El Brujo" not in str(reto) and "id" not in reto


def test_comparar_un_intento_fallido():
    intento = _detalle(2, "Otro Rol", "2011-05-17", ["RPG"], ["Estudio Rojo"], ["PC"])
    pista = adivina.comparar(BRUJO, intento)
    assert pista["target_year"] == "later"
    assert pista["shared_genres"] == ["RPG"]
    assert pista["same_studio"] is True
    assert pista["shared_platforms"] == 1

    posterior = _detalle(3, "Carreras", "2020-01-01", ["Racing"], ["Otro"], ["Switch"])
    pista = adivina.comparar(BRUJO, posterior)
    assert pista["target_year"] == "earlier"
    assert pista["shared_genres"] == [] and pista["same_studio"] is False

    sin_fecha = _detalle(4, "Sin fecha", None, [], [], [])
    assert adivina.comparar(BRUJO, sin_fecha)["target_year"] is None
