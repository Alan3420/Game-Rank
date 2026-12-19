from datetime import date

from app.services.tal_dia import formatear_tal_dia, leer_fecha, rangos_del_dia


HOY = date(2026, 12, 19)


def _juego(id_juego, lanzamiento, added, metacritic=None):
    return {"id": id_juego, "name": f"Juego {id_juego}", "released": lanzamiento,
            "background_image": None, "rating": 4.0, "metacritic": metacritic, "added": added}


def test_un_rango_por_año_y_bisiestos():
    rangos = rangos_del_dia(date(2026, 12, 19)).split(".")
    assert rangos[0] == "1972-12-19,1972-12-19"
    assert rangos[-1] == "2026-12-19,2026-12-19"
    assert len(rangos) == 2026 - 1972 + 1

    bisiestos = rangos_del_dia(date(2024, 2, 29)).split(".")
    assert "2020-02-29,2020-02-29" in bisiestos
    assert all(r[:4] in {str(a) for a in range(1972, 2025, 4)} for r in bisiestos)


def test_el_mas_coleccionado_de_cada_año_en_orden():
    juegos = [
        _juego(1, "2014-12-19", 2666, 85),
        _juego(2, "2014-12-19", 1017),
        _juego(3, "1986-12-19", 117),
        _juego(4, "2011-12-19", 1429),
        _juego(5, "2019-12-19", 774, 64),
        _juego(6, "2019-12-20", 9000),
    ]
    dia = formatear_tal_dia(HOY, juegos, total=2499)
    assert [e["id"] for e in dia["years"]] == [3, 4, 1, 5]
    assert dia["years"][0]["years_ago"] == 40
    assert dia["total"] == 2499


def test_destaca_el_aniversario_redondo():
    juegos = [
        _juego(1, "2014-12-19", 2666),
        _juego(2, "2016-12-19", 2368),
        _juego(3, "2021-12-19", 900),
        _juego(4, "2011-12-19", 1429),
    ]
    # 2016 cumple 10 y 2021 cumple 5: gana la decada
    assert formatear_tal_dia(HOY, juegos)["featured"] == 2


def test_sin_aniversario_conocido_destaca_el_mas_coleccionado():
    juegos = [
        _juego(1, "2014-12-19", 2666),
        _juego(2, "2016-12-19", 100),
        _juego(3, "2013-12-19", 1402),
        _juego(4, "2018-12-19", 928),
    ]
    assert formatear_tal_dia(HOY, juegos)["featured"] == 1


def test_descarta_lo_desconocido_si_queda_bastante():
    juegos = [_juego(i, f"{2000 + i}-12-19", 500) for i in range(1, 5)]
    juegos.append(_juego(9, "1999-12-19", 3))
    assert 9 not in [e["id"] for e in formatear_tal_dia(HOY, juegos)["years"]]
    assert formatear_tal_dia(HOY, [])["featured"] is None


def test_leer_fecha():
    assert leer_fecha("2026-12-19") == HOY
    assert leer_fecha("19-12-2026") is None
    assert leer_fecha("1900-01-01") is None
    assert leer_fecha(None) is None
