import hashlib
import logging
import os
import time
from datetime import datetime, timedelta, timezone

from app.client import clientTraductor
from app.models.Translation import Translation
from app.repositories import translation_repo

# Traduccion automatica con cache. Cada texto se paga una sola vez. La ficha
# se ve sin cuenta, asi que un tope mensual propio evita que un rastreador
# pase del tramo gratuito de Google (500.000 caracteres al mes). Ante
# cualquier fallo se sirve el original

LIMITE_MENSUAL = 450_000
PAUSA_TRAS_FALLO = 300

registro = logging.getLogger(__name__)
_pausado_hasta = 0.0


def _limite_mensual():
    return int(os.getenv("TRADUCTOR_LIMITE_MENSUAL") or LIMITE_MENSUAL)


def _mes_actual():
    # Google cierra los meses con la hora del Pacifico
    return datetime.now(timezone(timedelta(hours=-8))).strftime("%Y-%m")


def _huella(textos, formato):
    return hashlib.sha256("\x00".join([formato, *textos]).encode("utf-8")).hexdigest()


def _traducir(textos, idioma, formato):
    # los huecos vacios no se mandan, pero conservan su sitio
    llenos = [t for t in textos if t]
    traducidos = iter(clientTraductor.traducir(llenos, idioma, formato))
    return [next(traducidos) if t else t for t in textos]


# piezas: {id de RAWG: [textos]}. Devuelve solo las que se han podido traducir
def traducir_piezas(tipo, piezas, idioma, formato="text/plain") -> dict:
    piezas = {ref: textos for ref, textos in piezas.items() if any(textos)}
    if not piezas:
        return {}
    hechas = {}
    try:
        guardadas = translation_repo.obtener_traducciones(tipo, list(piezas), idioma)
        pendientes = []
        for ref, textos in piezas.items():
            huella = _huella(textos, formato)
            fila = guardadas.get(ref)
            if fila and fila.source_hash == huella:
                hechas[ref] = fila.content
            else:
                pendientes.append((ref, textos, huella, fila))

        global _pausado_hasta
        if not pendientes or time.monotonic() < _pausado_hasta:
            return hechas

        mes = _mes_actual()
        nuevos = sum(len(t) for _, textos, _, _ in pendientes for t in textos)
        if not translation_repo.reservar_caracteres(mes, nuevos, _limite_mensual()):
            registro.warning("Tope mensual de traduccion alcanzado: se sirve el original")
            return hechas

        try:
            sueltos = [t for _, textos, _, _ in pendientes for t in textos]
            traducidos = iter(_traducir(sueltos, idioma, formato))
        except Exception as error:
            if isinstance(error, clientTraductor.NoCobrado):
                translation_repo.devolver_caracteres(mes, error.caracteres)
            _pausado_hasta = time.monotonic() + PAUSA_TRAS_FALLO
            registro.exception("Fallo al traducir; se pausa %s segundos", PAUSA_TRAS_FALLO)
            return hechas

        filas = []
        for ref, textos, huella, fila in pendientes:
            hechas[ref] = [next(traducidos) for _ in textos]
            fila = fila or Translation(kind=tipo, ref_id=ref, lang=idioma)
            fila.source_hash = huella
            fila.content = hechas[ref]
            filas.append(fila)
        translation_repo.guardar_traducciones(filas)
    except Exception:
        # sin la tabla o con la base caida: lo ya traducido sirve igual
        translation_repo.deshacer()
        registro.exception("Fallo en la cache de traducciones")
    return hechas
