import threading

import pytest

from tests_contrato import rawg_falso


@pytest.fixture
def con_limites():
    from app.api.limites import limiter
    limiter.reset()
    limiter.enabled = True
    yield
    limiter.enabled = False
    limiter.reset()


def _visitar(api, ruta, veces, cabecera):
    return [api.get(ruta, cabeceras={"X-Forwarded-For": cabecera(i)})[0] for i in range(veces)]


def test_inventar_la_cabecera_no_salta_el_limite(api, con_limites):
    estados = _visitar(api, "/content/overview/101", 35, lambda i: f"10.0.{i}.1, 198.51.100.7")
    assert estados[:30] == [200] * 30
    assert set(estados[30:]) == {429}


def test_cada_ip_real_tiene_su_limite(api, con_limites):
    estados = _visitar(api, "/content/overview/101", 35, lambda i: f"198.51.100.{i}")
    assert set(estados) == {200}


def test_un_juego_que_rawg_no_tiene_no_se_guarda(api, monkeypatch):
    import app.client.clientRAWG as cliente
    token = api.usuario_con_token()
    monkeypatch.setattr(cliente, "juego_no_existe", lambda id_juego: id_juego == 555)

    assert api.post("/favorite/add", json={"id_game": 555}, token=token)[0] == 404
    reseña = {"id_game": 555, "description": "x", "rating": 3}
    assert api.post("/comment/create", json=reseña, token=token)[0] == 404


@pytest.mark.parametrize("malo", ["abc", -1, "1; DROP", 10_000_001, "²"])
def test_id_de_juego_no_valido(api, malo):
    token = api.usuario_con_token()
    assert api.post("/favorite/add", json={"id_game": malo}, token=token)[0] == 400


def test_la_galeria_tiene_tope(api, monkeypatch):
    import app.api.juegos as juegos
    monkeypatch.setattr(juegos, "MAX_JUEGOS", 2)
    token = api.usuario_con_token()
    estados = [api.post("/favorite/add", json={"id_game": i}, token=token)[0] for i in (101, 102, 103)]
    assert estados == [201, 201, 409]


def test_un_404_de_rawg_solo_se_pide_una_vez(monkeypatch):
    import app.client.clientRAWG as cliente
    llamadas = []

    class Respuesta:
        status_code = 404

    monkeypatch.undo()
    monkeypatch.setattr(cliente._sesion_http, "get", lambda *a, **k: llamadas.append(1) or Respuesta())
    assert cliente.juego_no_existe(987654) is True
    assert cliente.juego_no_existe(987654) is True
    assert len(llamadas) == 1


def test_un_fallo_de_rawg_no_rechaza_el_juego(monkeypatch):
    import app.client.clientRAWG as cliente

    def caido(*a, **k):
        raise TimeoutError

    monkeypatch.undo()
    monkeypatch.setattr(cliente._sesion_http, "get", caido)
    assert cliente.juego_no_existe(876543) is False


def test_la_galeria_no_repite_llamadas_a_rawg(api, monkeypatch):
    import app.client.clientRAWG as cliente
    token = api.usuario_con_token()
    api.post("/favorite/add", json={"id_game": 101, "status": "jugando"}, token=token)
    cliente.fichas_cortas.cache.clear()
    cliente.fichas_cortas.timestamps.clear()
    llamadas = []
    monkeypatch.setattr(cliente, "_peticion_con_cache",
                        lambda ruta, params=None: llamadas.append(ruta) or rawg_falso.peticion_falsa(ruta, params))

    for _ in range(3):
        assert api.get("/player/jugador_1")[0] == 200
    assert llamadas == ["/games/101"]


def test_sin_turno_para_la_contrasena_responde_503(api, monkeypatch):
    import app.claves as claves
    api.registrar()
    monkeypatch.setattr(claves, "_turnos", threading.BoundedSemaphore(1))
    monkeypatch.setattr(claves, "ESPERA_DE_TURNO", 0.05)
    claves._turnos.acquire()

    datos = {"email": "jugador1@gmail.com", "password": "Clave12345"}
    assert api.post("/user/login", json=datos)[0] == 503
    assert api.registrar(2)[0] == 503
    claves._turnos.release()
    assert api.post("/user/login", json=datos)[0] == 200
