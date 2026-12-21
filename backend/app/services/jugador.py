from concurrent.futures import ThreadPoolExecutor

from app.client.clientRAWG import get_game_by_id_api
from app.repositories import comment_repo, favorite_repo, user_repo
from app.services.adapter import es_contenido_adulto, formatear_resumen_juego


# La galeria de un jugador vista por los demas (/u/<nickname>): sus juegos,
# en que sala esta cada uno y sus reseñas. Sale con el apodo; el nombre real,
# el correo y el id de la cuenta no se envian nunca.


def _juego_seguro(id_juego):
    # un juego que RAWG no devuelve no deja sin galeria al resto
    try:
        juego = get_game_by_id_api(game_id=id_juego)
    except Exception:
        return None
    if not juego or not juego.get("id") or es_contenido_adulto(juego):
        return None
    return formatear_resumen_juego(juego)


def obtener_galeria_publica(nickname, id_visitante=None) -> dict | None:
    usuario = user_repo.obtener_usuario_por_nickname(nickname)
    if not usuario or not usuario.nickname:
        return None

    # oculta es como si no existiera, salvo para su dueño
    es_propia = id_visitante is not None and str(usuario.id_user) == str(id_visitante)
    if not usuario.gallery_public and not es_propia:
        return None

    colgados = [(f.id_game_api, f.status) for f in favorite_repo.obtener_favoritos_por_usuario(usuario.id_user)]
    reseñas = [c.to_dict() for c in comment_repo.obtener_comentarios_por_usuario(usuario.id_user)]
    reseñas.sort(key=lambda r: (r["date_of_update"] or r["date_of_comment"], r["id_comment"]), reverse=True)

    ids = list(dict.fromkeys([i for i, _ in colgados] + [r["id_game_api"] for r in reseñas]))
    with ThreadPoolExecutor(max_workers=8) as executor:
        juegos = dict(zip(ids, executor.map(_juego_seguro, ids)))

    return {
        "nickname": usuario.nickname,
        "since": usuario.date_of_registration.year if usuario.date_of_registration else None,
        "public": bool(usuario.gallery_public),
        "is_owner": es_propia,
        "games": [{**juegos[i], "status": estado} for i, estado in colgados if juegos[i]],
        "reviews": [{
            "id_comment": r["id_comment"],
            "id_game_api": r["id_game_api"],
            "game": juegos[r["id_game_api"]],
            "rating": r["rating"],
            "description": r["description"],
            "date_of_comment": r["date_of_comment"],
            "date_of_update": r["date_of_update"],
        } for r in reseñas if juegos[r["id_game_api"]]],
    }
