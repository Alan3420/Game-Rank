import hashlib
import json
import logging
import random
import zlib
from datetime import datetime, timedelta, timezone

from sqlalchemy import delete, insert, select, update
from sqlalchemy.exc import IntegrityError, SQLAlchemyError

from app.database.db import engine
from app.models.Proteccion import Counter, RawgCache

# Se usa desde varios hilos, asi que no toca la sesion de la peticion: abre su
# propia conexion. Si la base falla (o falta la migracion) la web sigue: se
# comporta como si no hubiera cache ni topes
registro = logging.getLogger(__name__)
# lo caducado se conserva un tiempo para servirlo cuando no se puede pedir
DIAS_DE_RESERVA = 30
NO_EXISTE = object()


def _ahora():
    return datetime.now(timezone.utc).replace(tzinfo=None)


def _clave(texto):
    return hashlib.sha256(texto.encode()).hexdigest()


def leer(texto):
    # (contenido, sigue_fresco) o None
    try:
        with engine.connect() as con:
            fila = con.execute(select(RawgCache.content, RawgCache.expires_at)
                               .where(RawgCache.cache_key == _clave(texto))).first()
        if fila is None:
            return None
        contenido = NO_EXISTE if fila[0] is None else json.loads(zlib.decompress(fila[0]))
        return contenido, fila[1] > _ahora()
    except (SQLAlchemyError, zlib.error, ValueError):
        registro.warning("No se pudo leer la cache de RAWG")
        return None


def guardar(texto, contenido, horas):
    datos = None if contenido is NO_EXISTE else zlib.compress(json.dumps(contenido).encode())
    fila = {"content": datos, "expires_at": _ahora() + timedelta(hours=horas)}
    try:
        with engine.begin() as con:
            cambiadas = con.execute(update(RawgCache).where(RawgCache.cache_key == _clave(texto)).values(**fila))
            if not cambiadas.rowcount:
                con.execute(insert(RawgCache).values(cache_key=_clave(texto), **fila))
        _limpiar()
    except IntegrityError:
        pass  # otro proceso la guardo a la vez
    except SQLAlchemyError:
        registro.warning("No se pudo guardar en la cache de RAWG")


def sumar(nombre, segundos) -> int:
    # suma uno al contador y devuelve el total; 0 si la base no responde
    for _ in range(2):
        try:
            with engine.begin() as con:
                cambiadas = con.execute(update(Counter).where(Counter.name == nombre)
                                        .values(total=Counter.total + 1))
                if not cambiadas.rowcount:
                    con.execute(insert(Counter).values(
                        name=nombre, total=1, expires_at=_ahora() + timedelta(seconds=segundos)))
                return con.execute(select(Counter.total).where(Counter.name == nombre)).scalar()
        except IntegrityError:
            continue  # otro proceso creo la fila: ahora si se puede sumar
        except SQLAlchemyError:
            registro.warning("No se pudo llevar la cuenta %s", nombre.split(":")[0])
            break
    return 0


def total(nombre) -> int:
    try:
        with engine.connect() as con:
            return con.execute(select(Counter.total).where(Counter.name == nombre)).scalar() or 0
    except SQLAlchemyError:
        return 0


def _limpiar():
    # de vez en cuando, para que las tablas no crezcan sin fin
    if random.random() > 0.01:
        return
    with engine.begin() as con:
        con.execute(delete(Counter).where(Counter.expires_at < _ahora()))
        con.execute(delete(RawgCache).where(RawgCache.expires_at < _ahora() - timedelta(days=DIAS_DE_RESERVA)))
