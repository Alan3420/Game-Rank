import os
import random
import secrets
from datetime import date, datetime, timedelta

from app.database.seed_datos import JUEGOS, JUGADORES
from app.services.adivina import INTENTOS, PRIMER_RETO, entrada_de_intento


def correo_de(jugador) -> str:
    return f"{jugador['nickname']}@example.com"


def _partidas(jugador, hoy, azar) -> list:
    # partidas del reto diario desde el primero hasta hoy. Los fallos van como
    # pases: no hace falta saber que juego tocaba cada dia
    partidas = []
    alta = date.fromisoformat(jugador["alta"])
    fecha = max(PRIMER_RETO, alta)
    while fecha <= hoy:
        if azar.random() < jugador["constancia"]:
            ganada = azar.random() < jugador["acierto"]
            usados = azar.choices(range(1, INTENTOS + 1), weights=[1, 3, 5, 5, 4, 2])[0] if ganada else INTENTOS
            fallos = usados - 1 if ganada else INTENTOS
            intentos = [entrada_de_intento(pase=True) for _ in range(fallos)]
            if ganada:
                intentos.append(entrada_de_intento(correcto=True))
            fin = datetime(fecha.year, fecha.month, fecha.day, azar.randint(8, 23), azar.randint(0, 59))
            partidas.append((fecha, intentos, "won" if ganada else "lost", min(fin, datetime.now())))
        fecha += timedelta(days=1)
    return partidas


def seed(db, User, Comment, Favorite, AddFavorite, PuzzlePlay):
    from app.repositories.user_repo import eliminar_usuario

    # SEED_CLAVE pone la misma contraseña a todos para entrar con ellos en
    # local. Sin ella cada uno tiene una aleatoria que no se guarda
    clave = os.getenv("SEED_CLAVE")

    correos = [correo_de(j) for j in JUGADORES]
    for anterior in User.query.filter(User.email.in_(correos)).all():
        eliminar_usuario(anterior.id_user)

    reseñas = []
    galeria = 0
    partidas = 0
    for jugador in JUGADORES:
        usuario = User(jugador["nombre"], jugador["apellido"], jugador["nickname"],
                       correo_de(jugador), clave or secrets.token_urlsafe(24))
        usuario.date_of_registration = date.fromisoformat(jugador["alta"])
        db.session.add(usuario)
        db.session.flush()

        for juego, estado, añadido, *reseña in jugador["galeria"]:
            favorito = Favorite(id_game_api=JUEGOS[juego], status=estado)
            db.session.add(favorito)
            db.session.flush()
            db.session.add(AddFavorite(fav_id=favorito.fav_id, id_user=usuario.id_user,
                                       date_added=date.fromisoformat(añadido)))
            galeria += 1
            if reseña:
                nota, fecha, texto = reseña
                reseñas.append(Comment(id_user=usuario.id_user, id_game_api=JUEGOS[juego], rating=nota,
                                       date_of_comment=date.fromisoformat(fecha), description=texto))

        azar = random.Random(jugador["nickname"])
        for fecha, intentos, estado, fin in _partidas(jugador, date.today(), azar):
            db.session.add(PuzzlePlay(id_user=usuario.id_user, puzzle_date=fecha, guesses=intentos,
                                      status=estado, gave_up=False, finished_at=fin))
            partidas += 1

    # en orden de fecha, como si se hubieran ido escribiendo
    db.session.add_all(sorted(reseñas, key=lambda c: c.date_of_comment))
    db.session.commit()

    print(f"Seed completada: {len(JUGADORES)} usuarios, {galeria} juegos en galerías, "
          f"{len(reseñas)} reseñas y {partidas} partidas del reto diario.")
