import os

# Google Cloud Translation (v3) por REST. Se autentica con las credenciales
# de la maquina: la cuenta de servicio en Cloud Run y, en local, las de
# "gcloud auth application-default login". No hay ninguna clave en el .env

ALCANCE = "https://www.googleapis.com/auth/cloud-translation"
MAXIMO_TEXTOS = 128
MAXIMO_CARACTERES = 5000
ESPERA_SEGUNDOS = 6

_sesion = None
_proyecto = None


# el fallo ha sido antes de que Google aceptara el texto, asi que no se
# cobra. caracteres: cuantos se han quedado sin traducir
class NoCobrado(Exception):
    def __init__(self, causa, caracteres):
        super().__init__(causa)
        self.caracteres = caracteres


def _conectar():
    global _sesion, _proyecto
    if _sesion is None:
        # se importa aqui: sin la libreria o sin credenciales la web sigue
        # funcionando con los textos en ingles
        import google.auth
        from google.auth.transport.requests import AuthorizedSession

        credenciales, proyecto = google.auth.default(scopes=[ALCANCE])
        _proyecto = os.getenv("TRADUCTOR_PROYECTO") or proyecto
        if not _proyecto:
            raise RuntimeError("No se sabe el proyecto de Google Cloud (TRADUCTOR_PROYECTO)")
        _sesion = AuthorizedSession(credenciales)
    return _sesion, _proyecto


def _lotes(textos):
    lote, caracteres = [], 0
    for texto in textos:
        if lote and (len(lote) >= MAXIMO_TEXTOS or caracteres + len(texto) > MAXIMO_CARACTERES):
            yield lote
            lote, caracteres = [], 0
        lote.append(texto)
        caracteres += len(texto)
    if lote:
        yield lote


def traducir(textos, idioma, formato) -> list[str]:
    sin_mandar = sum(len(t) for t in textos)
    try:
        sesion, proyecto = _conectar()
        from google.auth.exceptions import GoogleAuthError
    except Exception as error:
        raise NoCobrado(f"Sin conexion con el traductor: {error}", sin_mandar) from error

    resultado = []
    for lote in _lotes(textos):
        try:
            respuesta = sesion.post(
                f"https://translate.googleapis.com/v3/projects/{proyecto}:translateText",
                json={"contents": lote, "targetLanguageCode": idioma, "mimeType": formato},
                timeout=ESPERA_SEGUNDOS
            )
        except GoogleAuthError as error:
            raise NoCobrado(f"Credenciales no validas: {error}", sin_mandar) from error
        # 4xx: Google rechaza la peticion entera (permisos, cuota...). En
        # otros fallos no se sabe si se ha cobrado y se deja apuntado
        if 400 <= respuesta.status_code < 500:
            raise NoCobrado(f"Google responde {respuesta.status_code}: {respuesta.text[:300]}", sin_mandar)
        respuesta.raise_for_status()
        sin_mandar -= sum(len(t) for t in lote)
        resultado += [t["translatedText"] for t in respuesta.json()["translations"]]
    if len(resultado) != len(textos):
        raise RuntimeError("La respuesta del traductor no trae todos los textos")
    return resultado
