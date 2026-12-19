import html
import re


# Lo que la ficha de RAWG cuenta del juego mas alla de la ficha tecnica:
# como lo valoran sus jugadores, que hacen con el, cuanto dura y que pide
# en PC. Los datos de RAWG vienen de su comunidad y tienen huecos y
# errores, asi que aqui se limpian antes de llegar a la cartela.

# por debajo de esto un porcentaje no dice nada
MINIMO_VALORACIONES = 10
MINIMO_JUGADORES = 20
MAX_NOMBRES_ALTERNATIVOS = 3

# RAWG: 5 exceptional, 4 recommended, 3 meh, 1 skip
ORDEN_VEREDICTO = ["exceptional", "recommended", "meh", "skip"]

ID_PC = 4


def _entero(valor) -> int:
    try:
        return max(int(valor), 0)
    except (TypeError, ValueError):
        return 0


def formatear_veredicto(datos) -> dict | None:
    total = _entero(datos.get("ratings_count"))
    if total < MINIMO_VALORACIONES:
        return None

    por_clave = {}
    for valoracion in datos.get("ratings") or []:
        clave = valoracion.get("title")
        if clave in ORDEN_VEREDICTO:
            por_clave[clave] = valoracion

    suma = sum(_entero(v.get("count")) for v in por_clave.values())
    if suma == 0:
        return None

    # los porcentajes salen de los recuentos para que sumen 100
    desglose = []
    for clave in ORDEN_VEREDICTO:
        cuenta = _entero((por_clave.get(clave) or {}).get("count"))
        desglose.append({
            "key": clave,
            "count": cuenta,
            "percent": round(cuenta * 100 / suma, 1)
        })

    return {"count": total, "breakdown": desglose}


def formatear_jugadores(datos) -> dict | None:
    estados = datos.get("added_by_status") or {}
    jugadores = {
        "beaten": _entero(estados.get("beaten")),
        "playing": _entero(estados.get("playing")),
        # "yet" (lo tiene sin empezar) y "toplay" (lo quiere) son pendientes
        "pending": _entero(estados.get("toplay")) + _entero(estados.get("yet")),
        "dropped": _entero(estados.get("dropped"))
    }
    if sum(jugadores.values()) < MINIMO_JUGADORES:
        return None

    # de quienes lo han dejado de jugar, cuantos lo terminaron
    cerrados = jugadores["beaten"] + jugadores["dropped"]
    jugadores["finish_rate"] = round(jugadores["beaten"] * 100 / cerrados) if cerrados else None
    return jugadores


def formatear_metacritic_por_plataforma(datos) -> list[dict]:
    # RAWG mezcla a veces notas de otro juego con el mismo nombre (God of
    # War de 2018 trae una de PlayStation 2): solo valen las plataformas
    # en las que el juego esta
    propias = set()
    for plataforma in datos.get("platforms") or []:
        info = plataforma.get("platform") or {}
        if info.get("id") is not None:
            propias.add(info.get("id"))

    resultado = []
    for nota in datos.get("metacritic_platforms") or []:
        info = nota.get("platform") or {}
        id_plataforma = info.get("platform", info.get("id"))
        puntuacion = nota.get("metascore")
        if id_plataforma not in propias or not puntuacion:
            continue
        resultado.append({"platform": info.get("name"), "score": puntuacion})

    resultado.sort(key=lambda n: -n["score"])
    return resultado


def _limpiar_texto(texto) -> str:
    texto = html.unescape(texto or "")
    texto = re.sub(r"<br\s*/?>", "\n", texto, flags=re.IGNORECASE)
    texto = re.sub(r"</(li|p|div)>", "\n", texto, flags=re.IGNORECASE)
    texto = re.sub(r"<[^>]+>", "", texto)
    return texto.replace("\r", "")


def _partir_por_comas(linea) -> list[str]:
    # "1.7 GHz Processor, 512MB RAM, Graphics Card (Requires SSE), ..." sin
    # partir lo que va entre parentesis
    piezas = []
    actual = ""
    nivel = 0
    for caracter in linea:
        if caracter == "(":
            nivel += 1
        elif caracter == ")":
            nivel = max(nivel - 1, 0)
        if caracter == "," and nivel == 0:
            piezas.append(actual.strip())
            actual = ""
        else:
            actual += caracter
    piezas.append(actual.strip())
    return [pieza for pieza in piezas if pieza]


def _separar_minimo_y_recomendado(minimo, recomendado):
    # algunos juegos traen los dos bloques dentro de "minimum"
    texto = _limpiar_texto(minimo)
    if recomendado or not re.search(r"^\s*recommended\s*:", texto, flags=re.IGNORECASE | re.MULTILINE):
        return minimo, recomendado
    partes = re.split(r"^\s*(?=recommended\s*:)", texto, maxsplit=1, flags=re.IGNORECASE | re.MULTILINE)
    return partes[0], partes[1] if len(partes) > 1 else ""


def _lineas_de_requisitos(texto) -> list[dict]:
    texto = _limpiar_texto(texto).strip()
    # quita la cabecera "Minimum:" / "Recommended:" que repite el titulo
    texto = re.sub(r"^(minimum|recommended)\s*:?\s*", "", texto, flags=re.IGNORECASE)

    renglones = [r for r in texto.split("\n") if r.strip()]
    # un unico renglon que enumera piezas separadas por comas
    if len(renglones) == 1 and ":" not in renglones[0] and renglones[0].count(",") >= 2:
        renglones = _partir_por_comas(renglones[0])

    lineas = []
    for linea in renglones:
        linea = linea.strip(" \t-•*")
        if not linea or linea.lower().startswith("requires a 64-bit"):
            continue
        etiqueta, separador, valor = linea.partition(":")
        # "OS: Windows 10" es un par; una frase con dos puntos al final no
        if separador and valor.strip() and len(etiqueta) <= 24:
            lineas.append({"label": etiqueta.strip(), "value": valor.strip()})
        else:
            lineas.append({"label": None, "value": linea})
    return lineas


def formatear_requisitos_pc(datos) -> dict | None:
    for plataforma in datos.get("platforms") or []:
        info = plataforma.get("platform") or {}
        if info.get("id") != ID_PC:
            continue
        requisitos = plataforma.get("requirements") or {}
        texto_minimo, texto_recomendado = _separar_minimo_y_recomendado(
            requisitos.get("minimum"), requisitos.get("recommended"))
        minimo = _lineas_de_requisitos(texto_minimo)
        recomendado = _lineas_de_requisitos(texto_recomendado)
        if not minimo and not recomendado:
            return None
        return {"minimum": minimo, "recommended": recomendado}
    return None


def formatear_cartela(datos) -> dict:
    horas = _entero(datos.get("playtime"))
    esrb = datos.get("esrb_rating") or {}
    publicadoras = []
    for publicadora in datos.get("publishers") or []:
        if publicadora.get("name"):
            publicadoras.append({"id": publicadora.get("id"), "name": publicadora.get("name")})

    nombre = (datos.get("name") or "").strip().lower()
    alternativos = []
    for alternativo in datos.get("alternative_names") or []:
        alternativo = (alternativo or "").strip()
        if alternativo and alternativo.lower() != nombre and alternativo not in alternativos:
            alternativos.append(alternativo)

    return {
        "publishers": publicadoras,
        "alternative_names": alternativos[:MAX_NOMBRES_ALTERNATIVOS],
        "age_rating": esrb.get("name"),
        "playtime": horas or None,
        "website": datos.get("website") or None,
        "reddit_url": datos.get("reddit_url") or None,
        "metacritic_platforms": formatear_metacritic_por_plataforma(datos),
        "verdict": formatear_veredicto(datos),
        "players": formatear_jugadores(datos),
        "pc_requirements": formatear_requisitos_pc(datos)
    }
