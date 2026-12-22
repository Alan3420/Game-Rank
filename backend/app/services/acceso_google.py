import re
import unicodedata

from app.repositories import user_repo

_PATRON_NICKNAME = re.compile(r'^[a-zA-Z0-9_]{3,30}$')


def sugerir_nickname(nombre, email) -> str:
    base = nombre or email.split("@")[0]
    base = unicodedata.normalize("NFKD", base).encode("ascii", "ignore").decode()
    base = re.sub(r'[^a-zA-Z0-9_]', '', base)[:24]
    if len(base) < 3:
        base = "jugador"

    candidato = base
    numero = 2
    while user_repo.obtener_usuario_por_nickname(candidato) is not None:
        candidato = f"{base}{numero}"
        numero += 1
    return candidato


def _vincular(cuentas, perfil, contrasena):
    libres = [c for c in cuentas if not c.google_sub and c.password]
    if not libres:
        return 409, {"message": "Ese correo ya está vinculado a otra cuenta de Google"}

    if not contrasena:
        return 200, {"step": "password", "email": perfil["email"]}

    for cuenta in libres:
        if cuenta.check_password(contrasena):
            user_repo.vincular_google(cuenta, perfil["sub"])
            return 200, {"usuario": cuenta}

    return 403, {"message": "Contraseña incorrecta"}


def _crear(perfil, nickname):
    email = perfil["email"]
    if not nickname:
        return 200, {
            "step": "nickname",
            "email": email,
            "suggested": sugerir_nickname(perfil.get("given_name"), email),
        }

    if not _PATRON_NICKNAME.match(nickname):
        return 409, {"message": "El nickname debe tener entre 3 y 30 caracteres y solo puede contener letras, números y guiones bajos"}

    if user_repo.obtener_usuario_por_nickname(nickname) is not None:
        return 409, {"message": "Ese nickname ya está en uso"}

    nombre = (perfil.get("given_name") or perfil.get("name") or nickname).strip()
    apellido = (perfil.get("family_name") or "").strip()
    usuario = user_repo.crear_usuario_google(
        nombre=nombre[:50],
        apellido=apellido[:50],
        nickname=nickname,
        email=email,
        google_sub=perfil["sub"],
    )
    return 201, {"usuario": usuario}


# Devuelve (estado, contenido). El contenido trae "usuario" cuando ya se puede
# abrir sesion, "step" cuando falta un dato o "message" si no se puede seguir
def entrar(perfil, nickname=None, contrasena=None):
    sub = perfil.get("sub")
    email = perfil.get("email")
    if not sub or not email or perfil.get("email_verified") is not True or len(email) > 100:
        return 400, {"message": "La cuenta de Google no tiene un correo verificado válido"}

    usuario = user_repo.obtener_usuario_por_google_sub(sub)
    if usuario:
        return 200, {"usuario": usuario}

    # quien registro ese correo con contraseña debe demostrarlo una vez: la
    # app no verifica correos, asi que coincidir no basta
    cuentas = user_repo.obtener_usuarios_por_email_sin_mayusculas(email)
    if cuentas:
        return _vincular(cuentas, perfil, contrasena)

    return _crear(perfil, nickname)
