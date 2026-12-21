# Vistas previas de los enlaces compartidos: publicas, sin datos de usuarios
import io

import pytest
from PIL import Image

from app.services import compartir, lamina
from tests_contrato.conftest import verificar


@pytest.fixture(autouse=True)
def sin_laminas_guardadas(monkeypatch):
    monkeypatch.setattr(compartir, "_laminas", compartir.CacheConTTL())


def _arte(color=(180, 40, 40)):
    salida = io.BytesIO()
    Image.new("RGB", (1280, 720), color).save(salida, "JPEG")
    return salida.getvalue()


def _imagen(api, ruta):
    respuesta = api.backend.cliente.get(ruta)
    assert respuesta.status_code == 200, respuesta.text
    assert respuesta.headers["content-type"] == "image/jpeg"
    imagen = Image.open(io.BytesIO(respuesta.content))
    imagen.load()
    assert imagen.size == (1200, 630)
    return respuesta


def test_textos_sin_token(api):
    t = api.usuario_con_token(1)
    api.post("/comment/create", json={"id_game": 101, "description": "Top", "rating": 4}, token=t)
    verificar("share_juego", *api.get("/share/game/101")[:2])
    verificar("share_juego_sin_notas", *api.get("/share/game/103")[:2])
    verificar("share_comparacion", *api.get("/share/compare/101/102")[:2])
    verificar("share_autor", *api.get("/share/autor/developer/7")[:2])


def test_lo_que_no_tiene_vista_previa(api):
    # contenido adulto, autor inexistente, un juego contra si mismo
    for ruta in ("/share/game/104", "/share/compare/101/104", "/share/compare/101/101",
                 "/share/autor/publisher/999", "/share/autor/studio/7"):
        assert api.get(ruta)[0] == 404, ruta
        assert api.get(ruta + "/card.jpg")[0] == 404, ruta


def test_laminas(api, monkeypatch):
    monkeypatch.setattr(compartir, "descargar_imagen", lambda url: _arte())
    for ruta in ("/share/game/101", "/share/game/103", "/share/compare/101/102", "/share/autor/creator/3"):
        respuesta = _imagen(api, ruta + "/card.jpg")
        assert respuesta.headers["cache-control"] == "public, max-age=86400"


def test_una_lamina_sin_arte_no_se_guarda(api, monkeypatch):
    # RAWG no responde: sale con el marco vacio, solo por un rato
    monkeypatch.setattr(compartir, "descargar_imagen", lambda url: None)
    assert _imagen(api, "/share/game/101/card.jpg").headers["cache-control"] == "public, max-age=60"
    monkeypatch.setattr(compartir, "descargar_imagen", lambda url: _arte())
    assert _imagen(api, "/share/game/101/card.jpg").headers["cache-control"] == "public, max-age=86400"


def test_un_arte_estropeado_no_rompe_la_lamina(api, monkeypatch):
    monkeypatch.setattr(compartir, "descargar_imagen", lambda url: b"esto no es una imagen")
    _imagen(api, "/share/game/101/card.jpg")


def test_solo_se_descargan_imagenes_de_rawg(monkeypatch):
    import app.client.clientRAWG as cliente

    def sin_red(*_, **__):
        raise AssertionError("No deberia salir a la red")
    monkeypatch.setattr(cliente._sesion_http, "get", sin_red)
    for url in (None, "", "http://169.254.169.254/", "https://media.rawg.io.malo.example/media/a.jpg"):
        assert cliente.descargar_imagen(url) is None


def test_nombres_dificiles():
    assert lamina.limpiar("Pokémon™ 東方 Ōkami") == "Pokémon™ Ōkami"
    assert lamina.limpiar("東方") == ""

    opciones = ((64, 3), (34, 3))
    _, lineas = lamina.ajustar("Grand Theft Auto V", 353, opciones)
    assert lineas[-1] == "Auto V"
    fuente, lineas = lamina.ajustar("Una palabra " * 40, 353, opciones)
    assert len(lineas) == 3 and lineas[-1].endswith("…")
    assert all(fuente.getlength(l) <= 353 for l in lineas)
    _, lineas = lamina.ajustar("X" * 90, 353, opciones)
    assert len(lineas) == 1 and lineas[0].endswith("…")
