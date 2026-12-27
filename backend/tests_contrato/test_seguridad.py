import threading

import pytest
from sqlalchemy import text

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


@pytest.fixture
def rawg_por_red(api, monkeypatch):
    # el cliente de verdad, con la red sustituida y las cuentas de cero
    import app.client.clientRAWG as cliente
    pedidas = []
    estado = {"codigo": 200}

    class Respuesta:
        def __init__(self):
            self.status_code = estado["codigo"]

        def json(self):
            return {"id": 1, "name": "Juego"}

    monkeypatch.undo()
    monkeypatch.setattr(cliente._sesion_http, "get", lambda url, **k: pedidas.append(url) or Respuesta())
    _olvidar(cliente)
    yield cliente, pedidas, estado
    _olvidar(cliente)


def _olvidar(cliente):
    # lo que se pierde al reiniciar el proceso
    for memoria in (cliente.cache, cliente.no_existen, cliente.fichas_cortas):
        memoria.cache.clear()
        memoria.timestamps.clear()


def _caducar(api):
    with api.motor.begin() as con:
        con.execute(text("UPDATE rawg_cache SET expires_at = '2000-01-01 00:00:00'"))


def test_un_404_de_rawg_solo_se_pide_una_vez(rawg_por_red):
    cliente, pedidas, estado = rawg_por_red
    estado["codigo"] = 404
    assert cliente.juego_no_existe(987654) is True
    _olvidar(cliente)
    assert cliente.juego_no_existe(987654) is True
    assert len(pedidas) == 1


def test_lo_guardado_sobrevive_a_un_reinicio(rawg_por_red):
    cliente, pedidas, _ = rawg_por_red
    assert cliente.get_game_by_id_api(1)["name"] == "Juego"
    _olvidar(cliente)
    assert cliente.get_game_by_id_api(1)["name"] == "Juego"
    assert len(pedidas) == 1


def test_al_llegar_al_tope_se_sirve_lo_caducado(rawg_por_red, api, monkeypatch):
    cliente, pedidas, _ = rawg_por_red
    monkeypatch.setenv("RAWG_TOPE_DIA", "1")
    cliente.get_game_by_id_api(1)
    _olvidar(cliente)
    _caducar(api)

    assert cliente.get_game_by_id_api(1)["name"] == "Juego"
    assert cliente.get_game_by_id_api(2) == {}
    assert len(pedidas) == 1


def test_si_rawg_falla_se_sirve_lo_caducado(rawg_por_red, api):
    cliente, pedidas, estado = rawg_por_red
    cliente.get_game_by_id_api(1)
    _olvidar(cliente)
    _caducar(api)
    estado["codigo"] = 429

    assert cliente.get_game_by_id_api(1)["name"] == "Juego"
    assert len(pedidas) == 2


def test_los_anonimos_no_agotan_la_cuota_de_quien_tiene_cuenta(rawg_por_red, monkeypatch):
    from app.hilos import Hilos, peticion_anonima
    cliente, pedidas, _ = rawg_por_red
    monkeypatch.setenv("RAWG_TOPE_DIA_ANONIMOS", "2")

    marca = peticion_anonima.set(True)
    try:
        # tambien desde los hilos en paralelo, que es como pide la ficha
        with Hilos(max_workers=1) as hilos:
            list(hilos.map(cliente.get_game_by_id_api, [1, 2, 3, 4]))
    finally:
        peticion_anonima.reset(marca)
    assert len(pedidas) == 2
    assert cliente.get_game_by_id_api(5)["name"] == "Juego"


def test_un_fallo_de_rawg_no_rechaza_el_juego(rawg_por_red, monkeypatch):
    import requests
    cliente, _, _ = rawg_por_red

    def caido(*a, **k):
        raise requests.Timeout

    monkeypatch.setattr(cliente._sesion_http, "get", caido)
    assert cliente.juego_no_existe(876543) is False


def test_cambiar_la_contrasena_cierra_las_demas_sesiones(api):
    viejo = api.usuario_con_token()
    cambio = {"current_password": "Clave12345", "new_password": "Otra123456"}
    estado, cuerpo, _ = api.put("/settings/change-password", json=cambio, token=viejo)

    assert estado == 200
    assert api.get("/user/me", token=viejo)[0] == 401
    assert api.get("/user/me", token=cuerpo["token"])[0] == 200


def test_el_acceso_se_cuenta_tambien_en_la_base(api, con_limites):
    from app.api.limites import limiter
    datos = {"email": "nadie@gmail.com", "password": "Clave12345"}
    cabeceras = {"X-Forwarded-For": "198.51.100.50"}
    estados = []
    for _ in range(12):
        limiter.reset()  # como si cada intento cayera en otro proceso
        estados.append(api.post("/user/login", json=datos, cabeceras=cabeceras)[0])
    assert estados.count(429) >= 1
    assert estados[0] == 401


def test_la_pasarela_solo_se_cree_con_el_secreto(monkeypatch):
    from starlette.requests import Request
    from app.api.limites import ip_del_cliente

    def ip(secreto):
        cabeceras = [(b"x-forwarded-for", b"203.0.113.1"), (b"x-visitante", b"198.51.100.9"),
                     (b"x-pasarela", secreto.encode())]
        return ip_del_cliente(Request({"type": "http", "headers": cabeceras}))

    assert ip("cualquiera") == "203.0.113.1"
    monkeypatch.setenv("PASARELA_SECRETO", "abc")
    assert ip("cualquiera") == "203.0.113.1"
    assert ip("abc") == "198.51.100.9"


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
