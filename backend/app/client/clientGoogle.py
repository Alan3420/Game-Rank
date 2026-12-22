import os

from google.auth import exceptions as errores_google
from google.auth.transport import requests as transporte
from google.oauth2 import id_token

EMISORES = ("accounts.google.com", "https://accounts.google.com")


class CredencialInvalida(Exception):
    pass


class GoogleNoDisponible(Exception):
    pass


def id_cliente() -> str:
    return (os.getenv("GOOGLE_CLIENT_ID") or "").strip()


# Comprueba firma, caducidad, emisor y que el token sea para esta aplicacion
def verificar(credencial) -> dict:
    cliente = id_cliente()
    # sin audiencia google-auth no la comprobaria: aceptaria tokens de otra web
    if not cliente or not credencial:
        raise CredencialInvalida()

    try:
        datos = id_token.verify_oauth2_token(
            credencial, transporte.Request(), cliente, clock_skew_in_seconds=10)
    except errores_google.TransportError as error:
        raise GoogleNoDisponible() from error
    except (ValueError, errores_google.GoogleAuthError) as error:
        raise CredencialInvalida() from error

    if datos.get("iss") not in EMISORES:
        raise CredencialInvalida()

    return datos
