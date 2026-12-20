from datetime import date
from types import SimpleNamespace
from unittest.mock import patch

import pytest

from app.services import adivina
from app.services import game_services as servicio


HOY = date(2026, 12, 20)


def _detalle(id_juego, nombre, lanzamiento="2019-05-02"):
    return {
        "id": id_juego,
        "name": nombre,
        "released": lanzamiento,
        "background_image": None,
        "metacritic": 80,
        "genres": [{"name": "Adventure"}],
        "developers": [{"name": "Tide Works"}],
        "platforms": [{"platform": {"name": "PC"}}],
    }


OBJETIVO = _detalle(99, "Quiet Harbour")


# ── estadisticas (funcion pura) ──

def test_estadisticas_cuentan_rachas_en_dias_seguidos():
    resultados = [
        (date(2026, 12, 14), True, 2),
        (date(2026, 12, 15), True, 1),
        (date(2026, 12, 16), False, 6),
        (date(2026, 12, 18), True, 4),
        (date(2026, 12, 19), True, 3),
        (date(2026, 12, 20), True, 3),
    ]
    e = adivina.estadisticas(resultados, HOY)
    assert e["played"] == 6
    assert e["won"] == 5
    assert e["streak"] == 3
    assert e["best_streak"] == 3
    assert e["distribution"] == [1, 1, 2, 1, 0, 0]


def test_la_racha_se_pierde_si_pasa_un_dia_sin_jugar():
    resultados = [(date(2026, 12, 17), True, 1), (date(2026, 12, 18), True, 2)]
    assert adivina.estadisticas(resultados, date(2026, 12, 19))["streak"] == 2
    assert adivina.estadisticas(resultados, date(2026, 12, 20))["streak"] == 0
    assert adivina.estadisticas(resultados, date(2026, 12, 20))["best_streak"] == 2


def test_estadisticas_sin_partidas():
    e = adivina.estadisticas([], HOY)
    assert e == {"played": 0, "won": 0, "streak": 0, "best_streak": 0, "distribution": [0] * 6}


# ── la partida en el servidor ──

@pytest.fixture
def partida():
    p = SimpleNamespace(guesses=[], status="playing", gave_up=False, finished_at=None, puzzle_date=HOY)
    juegos = {1: _detalle(1, "Lantern Coast", "2015-03-01"), 2: _detalle(2, "Iron Orchard", "2017-08-11")}
    with patch.object(servicio, "_juego_del_reto", return_value=(OBJETIVO, [])), \
         patch.object(servicio, "get_game_by_id_api", side_effect=lambda game_id: juegos.get(game_id, {})), \
         patch.object(servicio.puzzle_repo, "obtener_partida", return_value=p), \
         patch.object(servicio.puzzle_repo, "guardar_partida") as guardar, \
         patch.object(servicio.puzzle_repo, "obtener_partidas_terminadas", return_value=[]), \
         patch.object(servicio.puzzle_repo, "resumen_del_dia", return_value={"players": 0, "solved": 0}):
        p.guardar = guardar
        yield p


def test_un_fallo_se_guarda_con_su_pista_y_sin_respuesta(partida):
    r = servicio.jugar_reto(HOY, 7, id_juego=1)
    assert r["correct"] is False
    assert r["answer"] is None
    assert r["feedback"]["target_year"] == "later"
    assert partida.guesses[0]["name"] == "Lantern Coast"
    assert r["play"]["status"] == "playing"
    assert r["play"]["answer"] is None
    partida.guardar.assert_called_once()


def test_acertar_termina_la_partida_ganada(partida):
    r = servicio.jugar_reto(HOY, 7, id_juego=99)
    assert r["correct"] is True
    assert r["answer"]["name"] == "Quiet Harbour"
    assert partida.status == "won"
    assert partida.finished_at is not None
    assert r["play"]["answer"]["id"] == 99


def test_repetir_un_juego_no_gasta_intento(partida):
    servicio.jugar_reto(HOY, 7, id_juego=1)
    r = servicio.jugar_reto(HOY, 7, id_juego=1)
    assert "error" in r
    assert len(partida.guesses) == 1


def test_el_sexto_fallo_acaba_la_partida_y_trae_la_respuesta(partida):
    servicio.jugar_reto(HOY, 7, id_juego=1)
    servicio.jugar_reto(HOY, 7, id_juego=2)
    for _ in range(3):
        servicio.jugar_reto(HOY, 7, pase=True)
    r = servicio.jugar_reto(HOY, 7, pase=True)
    assert partida.status == "lost"
    assert partida.gave_up is False
    assert r["answer"]["name"] == "Quiet Harbour"
    assert len(partida.guesses) == 6


def test_no_se_juega_en_una_partida_terminada(partida):
    servicio.jugar_reto(HOY, 7, id_juego=99)
    assert "error" in servicio.jugar_reto(HOY, 7, id_juego=1)
    assert "error" in servicio.jugar_reto(HOY, 7, pase=True)


def test_rendirse_marca_el_abandono_y_se_puede_repetir(partida):
    servicio.jugar_reto(HOY, 7, id_juego=1)
    r = servicio.jugar_reto(HOY, 7, rendirse=True, abandono=True)
    assert partida.status == "lost"
    assert partida.gave_up is True
    assert r["answer"]["name"] == "Quiet Harbour"
    # si la red fallo, volver a pedirla devuelve lo mismo sin tocar la partida
    otra = servicio.jugar_reto(HOY, 7, rendirse=True)
    assert otra["answer"]["name"] == "Quiet Harbour"
    assert partida.guardar.call_count == 2


def test_revelar_tras_ganar_no_cambia_el_resultado(partida):
    servicio.jugar_reto(HOY, 7, id_juego=99)
    r = servicio.jugar_reto(HOY, 7, rendirse=True, abandono=True)
    assert partida.status == "won"
    assert r["correct"] is True
