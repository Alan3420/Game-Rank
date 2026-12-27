# Tareas de base de datos sin Flask (antes: flask db-create / flask db-seed)
#   python -m app.cli crear-tablas
#   python -m app.cli seed
#   python -m app.cli hacer-admin correo@gmail.com
#   python -m app.cli nueva-clave correo@gmail.com   (la pide oculta, dos veces)
# Las migraciones van con Alembic: alembic -c migrations/alembic.ini upgrade head
import getpass
import sys

from app.database.db import db, engine
from app.database.seed import seed
from app.models.User import User
from app.models.Comment import Comment
from app.models.Favorite import Favorite
from app.models.AddFavorite import AddFavorite
from app.models.PuzzlePlay import PuzzlePlay
import app.models.Translation  # noqa: F401
import app.models.Proteccion  # noqa: F401
from app.repositories import user_repo


def hacer_admin(email) -> bool:
    # la cuenta se registra antes en la web: la contraseña no pasa por aqui
    usuario = user_repo.obtener_usuario_por_email(email)
    if usuario is None:
        return False
    user_repo.actualizar_rol_de_usuario(usuario.id_user, "admin")
    return True


def nueva_clave(email, leer=getpass.getpass) -> str:
    # la contraseña se escribe en la terminal sin verse y solo se guarda su hash:
    # no pasa por argumentos, historial ni registros
    id_usuario = user_repo.obtener_id_por_email(email.strip())
    if id_usuario is None:
        return "No hay ninguna cuenta con ese correo en esta base de datos"
    clave = leer("Contraseña nueva (8 a 50 caracteres): ")
    if not 8 <= len(clave) <= 50:
        return "La contraseña debe tener entre 8 y 50 caracteres"
    if leer("Repítela: ") != clave:
        return "Las dos contraseñas no coinciden"
    user_repo.guardar_contrasena(id_usuario, clave)
    return ""


def main():
    orden = sys.argv[1] if len(sys.argv) > 1 else ""

    if orden == "crear-tablas":
        db.create_all()
        print("Base de datos creada con éxito")
    elif orden == "seed":
        seed(db, User, Comment, Favorite, AddFavorite, PuzzlePlay)
        print("Los datos de prueba han sido implementados")
    elif orden == "hacer-admin" and len(sys.argv) == 3:
        if not hacer_admin(sys.argv[2]):
            print("No hay ninguna cuenta con ese correo: regístrala antes en la web")
            sys.exit(1)
        print("La cuenta ya es administradora")
    elif orden == "nueva-clave" and len(sys.argv) == 3:
        # se dice a que base va antes de pedir nada, sin usuario ni contraseña
        print("Base de datos:", engine.url.host or engine.url.database)
        error = nueva_clave(sys.argv[2])
        if error:
            print(error)
            sys.exit(1)
        print("Contraseña cambiada: ya puedes entrar con ella")
    else:
        print("Uso: python -m app.cli crear-tablas | seed | hacer-admin CORREO | nueva-clave CORREO")
        sys.exit(1)

    db.session.remove()


if __name__ == "__main__":
    main()
