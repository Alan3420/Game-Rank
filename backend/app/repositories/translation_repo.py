from app.models.Translation import Translation, TranslationUsage
from app.database.db import db
from sqlalchemy import update
from sqlalchemy.exc import IntegrityError


def obtener_traducciones(tipo, ids, idioma) -> dict:
    filas = (Translation.query
             .filter(Translation.kind == tipo, Translation.lang == idioma, Translation.ref_id.in_(ids))
             .all())
    return {fila.ref_id: fila for fila in filas}


def _abrir_mes(mes):
    if db.session.get(TranslationUsage, mes) is not None:
        return
    try:
        db.session.add(TranslationUsage(month=mes, chars=0))
        db.session.commit()
    except IntegrityError:
        # otra peticion lo ha abierto a la vez
        db.session.rollback()


# suma y comprueba el tope en una sola sentencia: dos peticiones a la vez no
# pueden pasarse entre las dos
def reservar_caracteres(mes, cuantos, limite) -> bool:
    _abrir_mes(mes)
    suma = (update(TranslationUsage)
            .where(TranslationUsage.month == mes, TranslationUsage.chars + cuantos <= limite)
            .values(chars=TranslationUsage.chars + cuantos))
    reservado = db.session.execute(suma).rowcount == 1
    db.session.commit()
    return reservado


def devolver_caracteres(mes, cuantos):
    db.session.execute(update(TranslationUsage)
                       .where(TranslationUsage.month == mes)
                       .values(chars=TranslationUsage.chars - cuantos))
    db.session.commit()


def guardar_traducciones(filas):
    db.session.add_all(filas)
    db.session.commit()


def deshacer():
    db.session.rollback()
