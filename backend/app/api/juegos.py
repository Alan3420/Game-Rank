from app.api.respuestas import ErrorApi
from app.client import clientRAWG
from app.repositories.comment_repo import contar_comentarios_por_usuario
from app.repositories.favorite_repo import contar_favoritos_por_usuario

# cada juego de una galeria puede costar una llamada a RAWG, y la cuota es de
# todos: ni juegos inventados ni galerias sin fin
MAX_JUEGOS = 500
MAX_RESENAS = 500
_ID_MAXIMO = 10_000_000


def juego_valido(id_juego) -> int:
    texto = str(id_juego)
    if not (texto.isascii() and texto.isdigit() and 0 < int(texto) <= _ID_MAXIMO):
        raise ErrorApi(400, {"message": "id_game no es válido"})
    if clientRAWG.juego_no_existe(int(texto)):
        raise ErrorApi(404, {"message": "El juego no existe"})
    return int(texto)


def hueco_en_galeria(id_usuario) -> None:
    if contar_favoritos_por_usuario(id_usuario) >= MAX_JUEGOS:
        raise ErrorApi(409, {"message": f"La galería admite {MAX_JUEGOS} juegos como máximo"})


def hueco_para_resena(id_usuario) -> None:
    if contar_comentarios_por_usuario(id_usuario) >= MAX_RESENAS:
        raise ErrorApi(409, {"message": f"Se admiten {MAX_RESENAS} reseñas como máximo"})
