from fastapi import APIRouter, Depends, Request

from app.api.esquemas import DatosGoogle, DatosLogin, DatosRegistro
from app.api.freno import freno
from app.api.limites import limiter
from app.api.respuestas import ErrorApi, responder
from app.api.seguridad import crear_token, id_usuario_actual
from app.client import clientGoogle
from app.repositories.user_repo import obtener_usuario_por_id
from app.services import acceso_google, user_service

router = APIRouter(prefix="/user", tags=["Acceso"])


@router.post("/login", dependencies=[Depends(freno("login", 10, 60))])
@limiter.limit("10 per minute")
def iniciar_sesion(request: Request, datos: DatosLogin):
    usuario = user_service.autenticar_usuario(datos.email, datos.password)

    if usuario:
        return responder({
            "message": "Login exitoso",
            "user": usuario.to_dict(),
            "token": crear_token(usuario)
        }, 200)

    return responder({"message": "Correo electronico o contraseña incorrectos"}, 401)


# Los pasos intermedios responden 200 y los fallos nunca 401: el frontend
# trata un 401 como sesion caducada
@router.post("/google", dependencies=[Depends(freno("google", 10, 60))])
@limiter.limit("10 per minute")
def entrar_con_google(request: Request, datos: DatosGoogle):
    if not clientGoogle.id_cliente():
        return responder({"message": "El acceso con Google no está configurado"}, 503)

    try:
        perfil = clientGoogle.verificar(datos.credential)
    except clientGoogle.GoogleNoDisponible:
        return responder({"message": "No se pudo contactar con Google"}, 503)
    except clientGoogle.CredencialInvalida:
        return responder({"message": "La credencial de Google no es válida"}, 400)

    estado, contenido = acceso_google.entrar(perfil, datos.nickname, datos.password)

    if "usuario" in contenido:
        usuario = contenido["usuario"]
        return responder({
            "message": "Login exitoso",
            "user": usuario.to_dict(),
            "token": crear_token(usuario)
        }, estado)

    return responder(contenido, estado)


@router.post("/register", dependencies=[Depends(freno("registro", 5, 20))])
@limiter.limit("5 per minute;30 per day")
def registrar(request: Request, datos: DatosRegistro):
    try:
        resultado = user_service.registrar_usuario(
            nombre=datos.name,
            apellido=datos.last_name,
            nickname=datos.nickname,
            email=datos.email,
            contrasena=datos.password
        )

        if type(resultado) != str:
            return responder({
                "message": "Usuario registrado exitosamente",
                "user": resultado.to_dict()
            }, 201)

        return responder({"message": resultado}, 409)

    except ErrorApi:
        raise
    except Exception:
        return responder({"message": "Error al registrar el usuario"}, 500)


@router.get("/me")
def obtener_mi_usuario(id_usuario: str = Depends(id_usuario_actual)):
    usuario = obtener_usuario_por_id(id_usuario)

    if not usuario:
        return responder({"message": "Usuario no encontrado"}, 404)

    return responder({"user": usuario.to_dict()}, 200)
