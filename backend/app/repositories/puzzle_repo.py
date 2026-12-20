from app.models.PuzzlePlay import PuzzlePlay
from app.database.db import db
from sqlalchemy import func


def obtener_partida(id_usuario, fecha) -> PuzzlePlay | None:
    return PuzzlePlay.query.filter_by(id_user=id_usuario, puzzle_date=fecha).first()


def nueva_partida(id_usuario, fecha) -> PuzzlePlay:
    # se crea sin guardar: solo llega a la base con la primera jugada
    return PuzzlePlay(id_user=id_usuario, puzzle_date=fecha, guesses=[], status='playing', gave_up=False)


def guardar_partida(partida):
    db.session.add(partida)
    db.session.commit()


def obtener_partidas_terminadas(id_usuario) -> list[PuzzlePlay]:
    return (PuzzlePlay.query
            .filter(PuzzlePlay.id_user == id_usuario, PuzzlePlay.status != 'playing')
            .order_by(PuzzlePlay.puzzle_date)
            .all())


def resumen_del_dia(fecha) -> dict:
    # cuantos terminaron el reto ese dia y cuantos lo acertaron, sin nombres
    filas = (db.session.query(PuzzlePlay.status, func.count(PuzzlePlay.id_play))
             .filter(PuzzlePlay.puzzle_date == fecha, PuzzlePlay.status != 'playing')
             .group_by(PuzzlePlay.status)
             .all())
    cuentas = {estado: total for estado, total in filas}
    return {"players": sum(cuentas.values()), "solved": cuentas.get('won', 0)}
