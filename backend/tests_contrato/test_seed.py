from collections import Counter
from datetime import date

from app.database.seed_datos import JUEGOS, JUGADORES
from app.services.favorite_services import ESTADOS_VALIDOS


def _entradas():
    for jugador in JUGADORES:
        for juego, estado, añadido, *reseña in jugador["galeria"]:
            yield jugador, juego, estado, añadido, reseña


def test_los_datos_son_coherentes():
    for jugador, juego, estado, añadido, reseña in _entradas():
        donde = f"{jugador['nickname']} / {juego}"
        assert juego in JUEGOS, donde
        assert estado in ESTADOS_VALIDOS, donde
        assert jugador["alta"] <= añadido, donde
        if reseña:
            nota, fecha, texto = reseña
            assert estado != "pendiente", donde
            assert añadido <= fecha, donde
            assert 1 <= nota <= 5 and len(texto) <= 255, f"{donde}: {len(texto)}"
            date.fromisoformat(fecha)


def test_sin_repetidos():
    nicks = Counter(j["nickname"].lower() for j in JUGADORES)
    pares = Counter((j["nickname"], juego) for j, juego, *_ in _entradas())
    textos = Counter(r[2] for *_, r in _entradas() if r)
    for cuenta in (nicks, pares, textos, Counter(JUEGOS.values())):
        assert [k for k, v in cuenta.items() if v > 1] == []


def test_la_seed_se_puede_repetir(api, monkeypatch):
    from app.database.db import db
    from app.database.seed import seed
    from app.models.AddFavorite import AddFavorite
    from app.models.Comment import Comment
    from app.models.Favorite import Favorite
    from app.models.PuzzlePlay import PuzzlePlay
    from app.models.User import User

    monkeypatch.setenv("SEED_CLAVE", "Clave12345")
    api.registrar(1)
    modelos = (User, Comment, Favorite, AddFavorite, PuzzlePlay)
    seed(db, *modelos)
    primera = [m.query.count() for m in modelos]
    seed(db, *modelos)
    assert [m.query.count() for m in modelos] == primera
    assert primera[0] == len(JUGADORES) + 1

    estado, cuerpo, _ = api.post("/user/login", json={"email": "martaigl@example.com", "password": "Clave12345"})
    assert estado == 200 and cuerpo["user"]["role"] == "user"
