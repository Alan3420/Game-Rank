from concurrent.futures import ThreadPoolExecutor
import math

from app.client.clientRAWG import get_game_by_id_api, buscar_por_rasgos, obtener_saga_del_juego
from app.repositories import favorite_repo, comment_repo
from app.services.adapter import es_contenido_adulto, formatear_resumen_juego


LIMITE_PARA_TI = 12
LIMITE_PARECIDOS = 8
# para el perfil bastan los juegos que mas pesan; asi no pedimos a RAWG la
# ficha de toda una galeria enorme en cada visita a la Home
MAX_JUEGOS_PERFIL = 24

PESO_ESTADO = {"completado": 3.0, "jugando": 2.0, "pausado": 1.0, "pendiente": 1.0}
PESO_SIN_ESTADO = 1.0
AJUSTE_BUENA_NOTA = 2.0    # reseña de 4 o 5
AJUSTE_MALA_NOTA = -3.0    # reseña de 1 o 2: lo que no gusto resta

# los generos de RAWG son muy amplios (Action, Adventure): cuentan menos
# que las etiquetas, que son las que de verdad describen un juego
PESO_GENERO = 0.6
PESO_ETIQUETA = 1.0

# la diversidad: cada vez que un mismo juego de la galeria ya explica una
# recomendacion, la siguiente que explicaria pierde un 20 %
PENALIZACION_MISMA_RAZON = 0.8
# cada uno de estos juegos de la galeria aporta su propia busqueda de
# candidatos; si no, los dos o tres que mas pesan acaparan todo
SEMILLAS = 4

# etiquetas que lleva casi cualquier juego (funciones de la tienda,
# elogios vagos): no dicen nada del gusto de nadie
ETIQUETAS_GENERICAS = {
    "singleplayer", "multiplayer", "steam-achievements", "full-controller-support",
    "partial-controller-support", "controller", "steam-cloud", "steam-trading-cards",
    "steam-leaderboards", "steam-workshop", "achievements", "cloud-saves", "stats",
    "captions-available", "commentary-available", "includes-level-editor",
    "steamvr-collectibles", "valve-anti-cheat-enabled", "family-sharing",
    "remote-play-together", "remote-play-on-tv", "remote-play-on-phone", "remote-play-on-tablet",
    "in-app-purchases", "early-access", "exclusive", "true-exclusive", "vr-support",
    "great-soundtrack", "atmospheric", "masterpiece", "classic", "fun", "funny",
    "difficult", "beautiful", "addictive", "replay-value", "steam-turn-notifications",
    "online-multiplayer", "local-multiplayer", "online-co-op", "local-co-op",
    "split-screen", "cross-platform-multiplayer", "mmo", "pvp", "online-pvp",
    "includes-source-sdk", "mature", "violent", "gore", "blood", "nudity",
    "sexual-content", "steam-trading-cards", "moddable", "controller-support",
}


# una etiqueta que llevan pocos juegos (souls-like) dice mas del gusto que
# una que llevan miles (story-rich): pesa segun su rareza en RAWG
REFERENCIA_RAREZA = 200000


def _rareza(juegos_con_etiqueta):
    if not juegos_con_etiqueta:
        return 1.0
    return min(max(math.log10(REFERENCIA_RAREZA / juegos_con_etiqueta), 0.5), 2.0)


# rasgos de un juego: {"g:4": ("Action", 4, 0.6), "t:metroidvania": ("Metroidvania", 4243, 1.8)},
# con nombre, id y peso. Se comparan por slug y se buscan en RAWG por id
def _rasgos(juego):
    rasgos = {}
    for genero in juego.get("genres") or []:
        if genero.get("id") is not None:
            rasgos["g:" + str(genero["id"])] = (genero.get("name") or "", genero["id"], PESO_GENERO)

    for etiqueta in juego.get("tags") or []:
        slug = (etiqueta.get("slug") or "").lower()
        if not slug or slug in ETIQUETAS_GENERICAS:
            continue
        if etiqueta.get("language") not in (None, "eng") or etiqueta.get("id") is None:
            continue
        peso = PESO_ETIQUETA * _rareza(etiqueta.get("games_count"))
        rasgos["t:" + slug] = (etiqueta.get("name") or slug, etiqueta["id"], peso)
    return rasgos


def _ids(claves, catalogo):
    return ",".join(str(catalogo[clave][1]) for clave in claves)


# 0..1: lo bien valorado y lo conocido que es en RAWG, para desempatar
def _calidad(juego):
    nota = min(max(juego.get("rating") or 0, 0), 5) / 5
    popularidad = min(juego.get("added") or 0, 20000) / 20000
    return nota * 0.5 + popularidad * 0.5


def _detalle_seguro(id_juego):
    try:
        return get_game_by_id_api(id_juego)
    except Exception:
        return None


def _en_paralelo(funcion, elementos):
    if not elementos:
        return []
    with ThreadPoolExecutor(max_workers=min(8, len(elementos))) as executor:
        return list(executor.map(funcion, elementos))


def _buscar_seguro(consulta):
    try:
        return buscar_por_rasgos(**consulta)
    except Exception:
        return []


def _candidatos(consultas, excluidos):
    vistos = {}
    for lista in _en_paralelo(_buscar_seguro, consultas):
        for juego in lista:
            id_juego = juego.get("id")
            if id_juego is None or id_juego in excluidos or id_juego in vistos:
                continue
            if not juego.get("background_image") or es_contenido_adulto(juego):
                continue
            vistos[id_juego] = juego
    return list(vistos.values())


def _mejores(perfil, tipo, cuantos):
    claves = [clave for clave, peso in perfil.items() if clave.startswith(tipo) and peso > 0]
    claves.sort(key=lambda clave: perfil[clave], reverse=True)
    return claves[:cuantos]


# dos busquedas: lo popular con esas etiquetas, y lo mejor valorado de esos
# generos con la etiqueta principal
def _consultas(etiquetas, generos, catalogo):
    consultas = []
    if etiquetas:
        consultas.append({"etiquetas": _ids(etiquetas, catalogo), "ordering": "-added"})
    if generos:
        consultas.append({
            "generos": _ids(generos, catalogo),
            "etiquetas": _ids(etiquetas[:1], catalogo) or None,
            "ordering": "-metacritic"
        })
    return consultas


# señales del jugador: cuanto pesa cada juego de su galeria y sus reseñas
def _senales(id_usuario):
    favoritos = favorite_repo.obtener_favoritos_por_usuario(id_usuario=id_usuario)
    comentarios = comment_repo.obtener_comentarios_por_usuario(id_usuario=id_usuario)

    senales = {}
    for favorito in favoritos:
        senales[favorito.id_game_api] = PESO_ESTADO.get(favorito.status, PESO_SIN_ESTADO)

    for comentario in comentarios:
        ajuste = 0.0
        if comentario.rating >= 4:
            ajuste = AJUSTE_BUENA_NOTA
        elif comentario.rating <= 2:
            ajuste = AJUSTE_MALA_NOTA
        senales[comentario.id_game_api] = senales.get(comentario.id_game_api, 0.0) + ajuste

    propios = set(senales)
    return senales, propios


def obtener_para_ti(id_usuario):
    senales, propios = _senales(id_usuario)
    if not any(peso > 0 for peso in senales.values()):
        return {"games": [], "based_on": 0}

    ids_perfil = sorted(senales, key=lambda id_juego: abs(senales[id_juego]), reverse=True)[:MAX_JUEGOS_PERFIL]
    detalles = {}
    for id_juego, datos in zip(ids_perfil, _en_paralelo(_detalle_seguro, ids_perfil)):
        if datos:
            detalles[id_juego] = datos

    # perfil: peso de cada rasgo, y que juegos de la galeria lo aportan
    perfil = {}
    aportes = {}
    catalogo = {}
    for id_juego, datos in detalles.items():
        peso = senales[id_juego]
        rasgos_juego = _rasgos(datos)
        catalogo.update(rasgos_juego)
        for clave, rasgo in rasgos_juego.items():
            perfil[clave] = perfil.get(clave, 0.0) + peso * rasgo[2]
            aportes.setdefault(clave, {})[id_juego] = peso

    etiquetas = _mejores(perfil, "t:", 3)
    generos = _mejores(perfil, "g:", 2)
    if not etiquetas and not generos:
        return {"games": [], "based_on": len(detalles)}

    consultas = _consultas(etiquetas, generos, catalogo)
    semillas = [i for i in sorted(detalles, key=lambda i: senales[i], reverse=True) if senales[i] > 0][:SEMILLAS]
    for id_semilla in semillas:
        propias = [clave for clave in _rasgos(detalles[id_semilla]) if clave.startswith("t:")]
        propias.sort(key=lambda clave: catalogo[clave][2], reverse=True)
        if propias:
            consultas.append({"etiquetas": _ids(propias[:2], catalogo), "ordering": "-added"})

    puntuados = []
    for juego in _candidatos(consultas, propios):
        rasgos = _rasgos(juego)
        afinidad = sum(perfil.get(clave, 0.0) for clave in rasgos)
        if afinidad <= 0:
            continue
        # sin la raiz, un juego con cuarenta etiquetas ganaria siempre
        afinidad = afinidad / math.sqrt(len(rasgos))

        # el motivo: el juego de la galeria con el que mas rasgos comparte
        cercania = {}
        for clave in rasgos:
            for id_propio, peso in aportes.get(clave, {}).items():
                if peso > 0:
                    cercania[id_propio] = cercania.get(id_propio, 0.0) + peso * catalogo[clave][2]
        if not cercania:
            continue
        id_razon = max(cercania, key=cercania.get)

        puntuados.append({
            "juego": juego,
            "puntos": afinidad * (0.75 + 0.5 * _calidad(juego)),
            "razon": id_razon
        })

    # eleccion voraz con diversidad: que no lo explique todo el mismo juego
    elegidos = []
    usos = {}
    while puntuados and len(elegidos) < LIMITE_PARA_TI:
        mejor = max(puntuados, key=lambda c: c["puntos"] * PENALIZACION_MISMA_RAZON ** usos.get(c["razon"], 0))
        puntuados.remove(mejor)
        usos[mejor["razon"]] = usos.get(mejor["razon"], 0) + 1
        elegidos.append(mejor)

    juegos = []
    for elegido in elegidos:
        resumen = formatear_resumen_juego(elegido["juego"])
        razon = detalles.get(elegido["razon"]) or {}
        resumen["reason"] = {"id": elegido["razon"], "name": razon.get("name")}
        juegos.append(resumen)

    return {"games": juegos, "based_on": len(detalles)}


def obtener_parecidos(id_juego, id_usuario=None):
    datos = get_game_by_id_api(id_juego)
    if not datos:
        return []

    rasgos_base = _rasgos(datos)
    # RAWG ordena las etiquetas de un juego por relevancia
    etiquetas = [clave for clave in rasgos_base if clave.startswith("t:")][:3]
    generos = [clave for clave in rasgos_base if clave.startswith("g:")]
    if not etiquetas and not generos:
        return []

    # sin cuenta no hay galeria propia que descontar
    propios = _senales(id_usuario)[1] if id_usuario else set()
    # la saga ya tiene su propia sala en la ficha
    try:
        saga = {juego.get("id") for juego in obtener_saga_del_juego(game_id=id_juego)}
    except Exception:
        saga = set()
    excluidos = propios | saga | {id_juego}
    consultas = _consultas(etiquetas, generos, rasgos_base)

    puntuados = []
    for juego in _candidatos(consultas, excluidos):
        rasgos = _rasgos(juego)
        compartidos = [clave for clave in rasgos if clave in rasgos_base]
        # compartir solo el genero no basta para ser parecido
        if not any(clave.startswith("t:") for clave in compartidos):
            continue
        afinidad = sum(rasgos_base[clave][2] for clave in compartidos) / math.sqrt(len(rasgos))
        puntuados.append((afinidad * (0.75 + 0.5 * _calidad(juego)), juego, compartidos))

    puntuados.sort(key=lambda tupla: tupla[0], reverse=True)

    resultado = []
    for _, juego, compartidos in puntuados[:LIMITE_PARECIDOS]:
        resumen = formatear_resumen_juego(juego)
        # las dos etiquetas compartidas mas especificas (las mas raras)
        etiquetas_juego = [clave for clave in compartidos if clave.startswith("t:")]
        etiquetas_juego.sort(key=lambda clave: rasgos_base[clave][2], reverse=True)
        resumen["shared"] = [rasgos_base[clave][0] for clave in etiquetas_juego[:2]]
        resultado.append(resumen)
    return resultado
