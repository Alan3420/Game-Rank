# Tareas de base de datos sin Flask (antes: flask db-create / flask db-seed)
#   python -m app.cli crear-tablas
#   python -m app.cli seed
#   python -m app.cli hacer-admin correo@gmail.com
# Las migraciones van con Alembic: alembic -c migrations/alembic.ini upgrade head
import sys

from app.database.db import db
from app.database.seed import seed
from app.models.User import User
from app.models.Comment import Comment
from app.models.Favorite import Favorite
from app.models.AddFavorite import AddFavorite
from app.models.PuzzlePlay import PuzzlePlay  # noqa: F401  (crear-tablas)
from app.repositories import user_repo


def hacer_admin(email) -> bool:
    # la cuenta se registra antes en la web: la contraseña no pasa por aqui
    usuario = user_repo.obtener_usuario_por_email(email)
    if usuario is None:
        return False
    user_repo.actualizar_rol_de_usuario(usuario.id_user, "admin")
    return True


def main():
    orden = sys.argv[1] if len(sys.argv) > 1 else ""

    if orden == "crear-tablas":
        db.create_all()
        print("Base de datos creada con éxito")
    elif orden == "seed":
        seed(db, User, Comment, Favorite, AddFavorite)
        print("Los datos de prueba han sido implementados")
    elif orden == "hacer-admin" and len(sys.argv) == 3:
        if not hacer_admin(sys.argv[2]):
            print("No hay ninguna cuenta con ese correo: regístrala antes en la web")
            sys.exit(1)
        print("La cuenta ya es administradora")
    else:
        print("Uso: python -m app.cli crear-tablas | seed | hacer-admin CORREO")
        sys.exit(1)

    db.session.remove()


if __name__ == "__main__":
    main()
