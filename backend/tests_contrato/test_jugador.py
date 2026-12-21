# La galeria publica (/player/<nickname>) y la ficha vista sin cuenta
import json

from tests_contrato.conftest import token_caducado, verificar


def _colgar(api):
    t = api.usuario_con_token(1)
    api.post("/favorite/add", json={"id_game": 101, "status": "completado"}, token=t)
    api.post("/favorite/add", json={"id_game": 102}, token=t)
    # contenido adulto: esta en su galeria pero no sale en la publica
    api.post("/favorite/add", json={"id_game": 104, "status": "jugando"}, token=t)
    api.post("/comment/create", json={"id_game": 101, "description": "Top", "rating": 5}, token=t)
    return t


def _sin_datos_personales(cuerpo):
    texto = json.dumps(cuerpo)
    for dato in ("Nombre1", "Apellido1", "gmail.com"):
        assert dato not in texto
    return "id_user" not in cuerpo


def test_galeria_publica(api):
    _colgar(api)
    estado, cuerpo, _ = api.get("/player/jugador_1")
    cuerpo["since"] = "<año>"
    verificar("jugador_publico", estado, cuerpo)
    assert _sin_datos_personales(cuerpo)
    # sin distinguir mayusculas
    assert api.get("/player/JUGADOR_1")[0] == 200
    verificar("jugador_no_encontrado", *api.get("/player/nadie")[:2])


def test_el_guion_bajo_no_es_un_comodin(api):
    api.registrar(1, nickname="jugadorX1")
    assert api.get("/player/jugador_1")[0] == 404
    # y tampoco impide registrarse con un apodo parecido
    assert api.registrar(2, nickname="jugador_1")[0] == 201
    assert api.get("/player/jugador_1")[1]["nickname"] == "jugador_1"


def test_ocultar_la_galeria(api):
    t = _colgar(api)
    otro = api.usuario_con_token(2)
    estado, cuerpo, _ = api.put("/settings/gallery", json={"public": False}, token=t)
    assert estado == 200 and cuerpo["user"]["gallery_public"] is False

    # desaparece para todos, tambien su vista previa, menos para su dueño
    for token in (None, otro):
        verificar("jugador_no_encontrado", *api.get("/player/jugador_1", token=token)[:2])
    assert api.get("/share/player/jugador_1")[0] == 404
    assert api.get("/share/player/jugador_1/card.jpg")[0] == 404
    propia = api.get("/player/jugador_1", token=t)[1]
    assert propia["is_owner"] is True and propia["public"] is False

    # la reseña sigue en la ficha, pero sin enlace a la galeria
    assert api.get("/comment/game/101")[1]["comments"][0]["has_gallery"] is False

    api.put("/settings/gallery", json={"public": True}, token=t)
    assert api.get("/player/jugador_1")[0] == 200


def test_la_visibilidad_pide_sesion_y_valor(api):
    assert api.put("/settings/gallery", json={"public": False})[0] == 401
    t = api.usuario_con_token(1)
    assert api.put("/settings/gallery", json={}, token=t)[0] == 400


def test_ficha_sin_cuenta(api):
    t = _colgar(api)
    for ruta in ("", "/adicciones", "/saga", "/logros"):
        assert api.get("/content/overview/101" + ruta)[:2] == api.get("/content/overview/101" + ruta, token=t)[:2]
    assert api.get("/content/overview/101/parecidos")[0] == 200
    assert api.get("/comment/avg/101")[1]["avg_rating"] == 5.0

    # las reseñas salen con el apodo, sin el nombre
    estado, cuerpo, _ = api.get("/comment/game/101")
    reseña = cuerpo["comments"][0]
    assert estado == 200 and reseña["nickname"] == "jugador_1" and reseña["description"] == "Top"
    assert reseña["username"] is None and reseña["id_user"] is None
    assert _sin_datos_personales(cuerpo)
    assert api.get("/comment/game/101", token=t)[1]["comments"][0]["username"] == "Nombre1"


def test_un_token_caducado_no_pasa_por_visitante(api):
    api.registrar(1)
    for ruta in ("/content/overview/101", "/comment/game/101", "/player/jugador_1"):
        assert api.get(ruta, token=token_caducado())[0] == 401


def test_vista_previa_del_jugador(api):
    _colgar(api)
    verificar("share_jugador", *api.get("/share/player/jugador_1")[:2])
    respuesta = api.backend.cliente.get("/share/player/jugador_1/card.jpg")
    assert respuesta.status_code == 200 and respuesta.headers["content-type"] == "image/jpeg"
