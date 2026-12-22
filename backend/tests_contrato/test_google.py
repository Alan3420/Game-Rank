# Acceso con Google: no existe en la version Flask, por eso no compara con
# referencias. La firma del token no se comprueba aqui: se simula Google
import pytest
from sqlalchemy import text

PERFILES = {
    "nuevo": {"sub": "g-1", "email": "nueva.persona@gmail.com", "email_verified": True,
              "given_name": "Zoé", "family_name": "Núñez"},
    "existente": {"sub": "g-2", "email": "jugador1@gmail.com", "email_verified": True, "given_name": "Uno"},
    "otra_cuenta": {"sub": "g-3", "email": "jugador1@gmail.com", "email_verified": True},
    "sin_apellido": {"sub": "g-4", "email": "solo@empresa.example", "email_verified": True},
    "sin_verificar": {"sub": "g-5", "email": "duda@gmail.com", "email_verified": False},
}


@pytest.fixture
def google(monkeypatch):
    import app.client.clientGoogle as cliente

    def verificar(credencial):
        if credencial == "caida":
            raise cliente.GoogleNoDisponible()
        if credencial not in PERFILES:
            raise cliente.CredencialInvalida()
        return dict(PERFILES[credencial])

    monkeypatch.setenv("GOOGLE_CLIENT_ID", "cliente-de-pruebas")
    monkeypatch.setattr(cliente, "verificar", verificar)


def pedir(api, credential, **extra):
    estado, cuerpo, _ = api.post("/user/google", json={"credential": credential, **extra})
    return estado, cuerpo


def contar(api):
    with api.motor.connect() as con:
        return con.execute(text("SELECT COUNT(*) FROM users")).scalar()


def test_cuenta_nueva_pide_apodo_antes_de_crearla(api, google):
    estado, cuerpo = pedir(api, "nuevo")

    assert estado == 200
    assert cuerpo == {"step": "nickname", "email": "nueva.persona@gmail.com", "suggested": "Zoe"}
    assert contar(api) == 0


def test_cuenta_nueva_se_crea_sin_contrasena_y_vuelve_a_entrar(api, google):
    estado, cuerpo = pedir(api, "nuevo", nickname="zoe")

    assert estado == 201
    assert cuerpo["user"]["name"] == "Zoé"
    assert cuerpo["user"]["last_name"] == "Núñez"
    assert cuerpo["user"]["has_password"] is False
    assert api.get("/user/me", token=cuerpo["token"])[0] == 200

    estado, otra = pedir(api, "nuevo")

    assert estado == 200
    assert otra["user"]["id_user"] == cuerpo["user"]["id_user"]
    assert contar(api) == 1


def test_la_cuenta_sin_contrasena_no_entra_por_el_formulario(api, google):
    pedir(api, "nuevo", nickname="zoe")

    for clave in ("", "cualquiera", None):
        estado, _, _ = api.post("/user/login", json={"email": "nueva.persona@gmail.com", "password": clave})
        assert estado == 401


def test_dos_cuentas_sin_contrasena_conviven(api, google):
    assert pedir(api, "nuevo", nickname="zoe")[0] == 201
    estado, cuerpo = pedir(api, "sin_apellido", nickname="solo")

    # sin apellido y con un dominio que el registro no admite
    assert estado == 201
    assert cuerpo["user"]["last_name"] == ""
    assert cuerpo["user"]["name"] == "solo"


def test_el_apodo_sugerido_no_repite_uno_usado(api, google):
    api.registrar(1, nickname="zoe")

    assert pedir(api, "nuevo")[1]["suggested"] == "Zoe2"


@pytest.mark.parametrize("apodo", ["ab", "con espacio", "JUGADOR_1"])
def test_apodo_invalido_o_en_uso(api, google, apodo):
    api.registrar(1)

    assert pedir(api, "nuevo", nickname=apodo)[0] == 409
    assert contar(api) == 1


def test_correo_ya_registrado_pide_la_contrasena(api, google):
    api.registrar(1)

    assert pedir(api, "existente") == (200, {"step": "password", "email": "jugador1@gmail.com"})

    estado, cuerpo = pedir(api, "existente", password="Equivocada1")
    assert estado == 403
    assert "token" not in cuerpo

    estado, cuerpo = pedir(api, "existente", password="Clave12345")
    assert estado == 200
    assert "has_password" not in cuerpo["user"]

    # a partir de aqui valen los dos accesos
    assert pedir(api, "existente")[1]["user"]["id_user"] == cuerpo["user"]["id_user"]
    api.entrar(1)


def test_el_correo_se_compara_sin_mayusculas(api, google):
    api.registrar(1, email="Jugador1@gmail.com")

    assert pedir(api, "existente")[1]["step"] == "password"
    assert contar(api) == 1


def test_no_cambia_una_vinculacion_ya_hecha(api, google):
    api.registrar(1)
    pedir(api, "existente", password="Clave12345")

    estado, cuerpo = pedir(api, "otra_cuenta", password="Clave12345")

    assert estado == 409
    assert "token" not in cuerpo


def test_borrar_la_cuenta_de_google(api, google):
    token = pedir(api, "nuevo", nickname="zoe")[1]["token"]

    assert api.delete("/settings/account", token=token)[0] == 200
    assert contar(api) == 0


def test_no_cambia_una_contrasena_que_no_existe(api, google):
    token = pedir(api, "nuevo", nickname="zoe")[1]["token"]

    estado, cuerpo, _ = api.put("/settings/change-password", token=token,
                           json={"current_password": "x", "new_password": "Clave12345"})

    assert estado == 400
    assert "incorrecta" in cuerpo["message"]


@pytest.mark.parametrize("credencial, estado", [
    ("sin_verificar", 400), ("basura", 400), ("caida", 503),
])
def test_credenciales_que_no_sirven(api, google, credencial, estado):
    assert pedir(api, credencial, nickname="alguien")[0] == estado
    assert contar(api) == 0


def test_sin_configurar_no_acepta_nada(api, google, monkeypatch):
    monkeypatch.delenv("GOOGLE_CLIENT_ID")

    assert pedir(api, "nuevo", nickname="zoe")[0] == 503
    assert contar(api) == 0


# la comprobacion real del token, sin red
def test_la_verificacion_exige_audiencia_y_emisor(monkeypatch):
    import app.client.clientGoogle as cliente

    pedidos = []

    def falso(credencial, peticion, audiencia, **kw):
        pedidos.append(audiencia)
        return {"iss": credencial, "sub": "1"}

    monkeypatch.setattr(cliente.id_token, "verify_oauth2_token", falso)

    monkeypatch.delenv("GOOGLE_CLIENT_ID", raising=False)
    with pytest.raises(cliente.CredencialInvalida):
        cliente.verificar("https://accounts.google.com")
    assert pedidos == []

    monkeypatch.setenv("GOOGLE_CLIENT_ID", "mio")
    assert cliente.verificar("accounts.google.com")["sub"] == "1"
    with pytest.raises(cliente.CredencialInvalida):
        cliente.verificar("https://otro.example")
    assert pedidos == ["mio", "mio"]


def test_un_token_mal_formado_se_rechaza(monkeypatch):
    import app.client.clientGoogle as cliente

    def sin_red(*args, **kw):
        from google.auth import exceptions
        raise exceptions.TransportError("sin red")

    monkeypatch.setenv("GOOGLE_CLIENT_ID", "mio")
    monkeypatch.setattr(cliente.transporte.Request, "__call__", sin_red)

    with pytest.raises(cliente.GoogleNoDisponible):
        cliente.verificar("no-es-un-token")


# ── la edicion del perfil no toca las credenciales ──
@pytest.mark.parametrize("campo", [{"password": "Robada12345"}, {"email": "intruso@gmail.com"}, {"password": ""}])
@pytest.mark.parametrize("admin", [False, True])
def test_editar_el_perfil_no_cambia_correo_ni_contrasena(api, campo, admin):
    token = api.usuario_con_token(1)
    objetivo = 1
    if admin:
        api.hacer_admin(1)
        api.registrar(2)
        objetivo = 2

    estado, _, _ = api.put("/settings/options", token=token,
                           json={"id_user": api.id_de(objetivo), "name": "Otro", **campo})

    assert estado == 400
    # ni el resto de la peticion se aplica
    with api.motor.connect() as con:
        nombre = con.execute(text("SELECT name FROM users WHERE id_user=:i"), {"i": api.id_de(objetivo)}).scalar()
    assert nombre == f"Nombre{objetivo}"
    api.entrar(objetivo)


def test_una_cuenta_de_google_no_recibe_contrasena_al_editar(api, google):
    cuerpo = pedir(api, "nuevo", nickname="zoe")[1]

    estado, _, _ = api.put("/settings/options", token=cuerpo["token"],
                           json={"id_user": cuerpo["user"]["id_user"], "password": "Nueva12345"})

    assert estado == 400
    assert pedir(api, "nuevo")[1]["user"]["has_password"] is False
