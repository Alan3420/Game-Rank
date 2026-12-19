# La saga de un juego como coleccion: RAWG la devuelve de la mas nueva a la
# mas antigua, sin el propio juego y mezclando lo publicado con lo anunciado
# (tba) y con entradas sin fecha. La ficha la cuelga en orden de salida.


def ordenar_saga(resumen, crudos) -> list:
    anunciados = set()
    for juego in crudos or []:
        if juego.get("tba"):
            anunciados.add(juego.get("id"))

    saga = []
    for juego in resumen or []:
        entrada = dict(juego)
        entrada["tba"] = entrada.get("id") in anunciados
        saga.append(entrada)

    # lo publicado por fecha; despues lo anunciado y lo que no tiene fecha
    saga.sort(key=lambda j: (
        j.get("release_date") is None,
        j.get("release_date") or "",
        (j.get("name") or "").lower()
    ))
    return saga
