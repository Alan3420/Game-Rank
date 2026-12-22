import pytest
from sqlalchemy import text

import app.client.clientRAWG as cliente_rawg
import app.client.clientTraductor as cliente_traductor
import app.repositories.translation_repo as translation_repo
import app.services.traductor as traductor
from tests_contrato import rawg_falso

ES = {"lang": "es"}
BILINGUE = "<p>Big city.</p>\n<p>Español<br />\nCiudad grande.</p>"


@pytest.fixture
def google(monkeypatch):
    llamadas = []

    def falso(textos, idioma, formato):
        llamadas.append(list(textos))
        return [f"[{idioma}] {t}" for t in textos]

    monkeypatch.setattr(cliente_traductor, "traducir", falso)
    return llamadas


def _cambiar_rawg(monkeypatch, descripcion):
    def peticion(endpoint, params=None):
        respuesta = rawg_falso.peticion_falsa(endpoint, params)
        if endpoint == "/games/101":
            return {**respuesta, "description": descripcion}
        return respuesta

    monkeypatch.setattr(cliente_rawg, "_peticion_con_cache", peticion)


def _ficha(api, **kw):
    estado, cuerpo, _ = api.get("/content/overview/101", **kw)
    assert estado == 200, cuerpo
    return cuerpo


def _filas(api):
    with api.motor.connect() as con:
        return con.execute(text("SELECT kind, ref_id FROM translations ORDER BY kind, ref_id")).all()


def _gastado(api):
    with api.motor.connect() as con:
        return con.execute(text("SELECT COALESCE(SUM(chars), 0) FROM translation_usage")).scalar()


def test_en_ingles_no_se_traduce(api, google):
    for params in (None, {"lang": "en"}, {"lang": "fr"}):
        ficha = _ficha(api, params=params)
        assert ficha["description"].startswith("<p>Descripcion de")
        assert "translated" not in ficha
    assert google == []


def test_la_ficha_se_traduce_una_vez_y_queda_guardada(api, google):
    original = _ficha(api)["description"]
    primera = _ficha(api, params=ES)
    segunda = _ficha(api, params=ES)

    assert primera["description"] == segunda["description"] == f"[es] {original}"
    assert primera["translated"] and segunda["translated"]
    assert len(google) == 1
    assert _filas(api) == [("description", 101)]
    assert _gastado(api) == len(original)


def test_si_cambia_el_original_se_vuelve_a_traducir(api, google, monkeypatch):
    _ficha(api, params=ES)
    _cambiar_rawg(monkeypatch, "<p>Texto nuevo.</p>")

    assert _ficha(api, params=ES)["description"] == "[es] <p>Texto nuevo.</p>"
    assert len(google) == 2
    assert len(_filas(api)) == 1


def test_la_descripcion_bilingue_se_corta_sin_traducir(api, google, monkeypatch):
    _cambiar_rawg(monkeypatch, BILINGUE)

    assert _ficha(api)["description"] == "<p>Big city.</p>"
    en_español = _ficha(api, params=ES)
    assert en_español["description"] == "<p>Ciudad grande.</p>"
    assert "translated" not in en_español
    assert google == []


def test_logros(api, google):
    for _ in range(2):
        _, logros, _ = api.get("/content/overview/101/logros", params=ES)
        assert [(l["name"], l["description"], l["translated"]) for l in logros] == [
            ("[es] Primer paso", "[es] Empieza", True),
            ("[es] Leyenda", "[es] Termina", True),
        ]
    assert len(google) == 1
    assert _filas(api) == [("achievement", 11), ("achievement", 12)]
    assert _gastado(api) == len("Primer pasoEmpiezaLeyendaTermina")


def test_biografia_de_autor(api, google):
    token = api.usuario_con_token(1)
    for _ in range(2):
        _, autor, _ = api.get("/content/autor/developer/7", token=token, params=ES)
        assert autor["about"] == ["[es] Estudio Norte hace juegos de aventura desde 2018."]
        assert autor["about_translated"]
    assert len(google) == 1


def test_si_google_falla_se_sirve_el_original_y_no_se_insiste(api, monkeypatch):
    intentos = []

    def roto(textos, idioma, formato):
        intentos.append(1)
        raise RuntimeError("sin credenciales")

    monkeypatch.setattr(cliente_traductor, "traducir", roto)
    for _ in range(2):
        ficha = _ficha(api, params=ES)
        assert ficha["description"].startswith("<p>Descripcion de")
        assert "translated" not in ficha
    assert len(intentos) == 1
    assert _filas(api) == []


def test_los_caracteres_se_apuntan_antes_de_llamar(api, monkeypatch):
    original = _ficha(api)["description"]
    apuntados = []

    def falso(textos, idioma, formato):
        # desde otra conexion: ya esta confirmado en la base
        apuntados.append(_gastado(api))
        return textos

    monkeypatch.setattr(cliente_traductor, "traducir", falso)
    _ficha(api, params=ES)

    assert apuntados == [len(original)]


def test_lo_que_google_no_cobra_se_devuelve(api, monkeypatch):
    def rechazado(textos, idioma, formato):
        raise cliente_traductor.NoCobrado("403", sum(len(t) for t in textos))

    monkeypatch.setattr(cliente_traductor, "traducir", rechazado)

    assert "translated" not in _ficha(api, params=ES)
    assert _gastado(api) == 0


def test_si_no_se_sabe_si_se_ha_cobrado_se_queda_apuntado(api, monkeypatch):
    original = _ficha(api)["description"]

    def sin_respuesta(textos, idioma, formato):
        raise TimeoutError("sin respuesta")

    monkeypatch.setattr(cliente_traductor, "traducir", sin_respuesta)
    _ficha(api, params=ES)

    assert _gastado(api) == len(original)


def test_si_no_se_guarda_cuenta_igual(api, google, monkeypatch):
    def roto(filas):
        raise RuntimeError("base caida")

    original = _ficha(api)["description"]
    monkeypatch.setattr(translation_repo, "guardar_traducciones", roto)

    assert _ficha(api, params=ES)["translated"]
    assert _gastado(api) == len(original)


def test_tope_mensual(api, google, monkeypatch):
    original = _ficha(api)["description"]
    monkeypatch.setenv("TRADUCTOR_LIMITE_MENSUAL", str(len(original) + 5))

    assert _ficha(api, params=ES)["translated"]
    _, logros, _ = api.get("/content/overview/101/logros", params=ES)

    assert not any(l.get("translated") for l in logros)
    assert len(google) == 1
    assert _gastado(api) == len(original)


def test_sin_la_tabla_no_se_gasta_cuota(api, google):
    with api.motor.begin() as con:
        con.execute(text("DROP TABLE translations"))

    assert "translated" not in _ficha(api, params=ES)
    assert google == []


def test_el_cliente_trocea_las_peticiones(monkeypatch, traductor_real):
    enviados = []

    class Respuesta:
        status_code = 200

        def __init__(self, textos):
            self.textos = textos

        def raise_for_status(self):
            pass

        def json(self):
            return {"translations": [{"translatedText": t.upper()} for t in self.textos]}

    class Sesion:
        def post(self, url, json, timeout):
            enviados.append((url, json))
            return Respuesta(json["contents"])

    monkeypatch.setattr(cliente_traductor, "_conectar", lambda: (Sesion(), "proyecto"))
    textos = ["a" * 3000, "b" * 3000, "c"]

    assert traductor_real(textos, "es", "text/plain") == [t.upper() for t in textos]
    assert [len(j["contents"]) for _, j in enviados] == [1, 2]
    assert enviados[0][0] == "https://translate.googleapis.com/v3/projects/proyecto:translateText"
    assert enviados[0][1]["targetLanguageCode"] == "es"


@pytest.mark.parametrize("estados, sin_cobrar", [([403], 6001), ([200, 429], 3001)])
def test_el_cliente_dice_cuanto_no_se_cobra(monkeypatch, traductor_real, estados, sin_cobrar):
    pendientes = list(estados)

    class Respuesta:
        def __init__(self, textos):
            self.status_code = pendientes.pop(0)
            self.text = "rechazado"
            self.textos = textos

        def raise_for_status(self):
            pass

        def json(self):
            return {"translations": [{"translatedText": t} for t in self.textos]}

    class Sesion:
        def post(self, url, json, timeout):
            return Respuesta(json["contents"])

    monkeypatch.setattr(cliente_traductor, "_conectar", lambda: (Sesion(), "proyecto"))

    with pytest.raises(cliente_traductor.NoCobrado) as fallo:
        traductor_real(["a" * 3000, "b" * 3000, "c"], "es", "text/plain")
    assert fallo.value.caracteres == sin_cobrar


def test_sin_credenciales_no_se_cobra_nada(monkeypatch, traductor_real):
    def sin_credenciales():
        raise RuntimeError("sin credenciales")

    monkeypatch.setattr(cliente_traductor, "_conectar", sin_credenciales)

    with pytest.raises(cliente_traductor.NoCobrado) as fallo:
        traductor_real(["hola"], "es", "text/plain")
    assert fallo.value.caracteres == 4
