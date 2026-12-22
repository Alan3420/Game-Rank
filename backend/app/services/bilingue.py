import re

# Algunas descripciones de RAWG traen dos versiones seguidas: la inglesa y,
# bajo un titulo "Español", la misma en castellano (GTA V). El titulo va en su
# propio bloque o en la primera linea de un parrafo
_TITULO = (r"<(?P<bloque>p|h[1-6])[^>]*>\s*(?:<(?:strong|b|em)>\s*)?(?:{nombres})\s*:?\s*"
           r"(?:</(?:strong|b|em)>\s*)?(?P<fin><br\s*/?>|</(?P=bloque)>)")

_TITULO_ESPAÑOL = re.compile(_TITULO.format(nombres="Español|Espanol|Spanish|Castellano"), re.IGNORECASE)
_TITULO_INGLES = re.compile(r"^\s*" + _TITULO.format(nombres="English|Ingl[eé]s"), re.IGNORECASE)


def _sin_titulo(html, titulo):
    resto = html[titulo.end():]
    # el titulo compartia parrafo con el texto: el parrafo sigue abierto
    if titulo.group("fin").lower().startswith("<br"):
        return f"<{titulo.group('bloque')}>{resto.lstrip()}"
    return resto.strip()


def separar_versiones(html) -> tuple[str, str | None]:
    if not html:
        return html, None

    ingles, español = html, None
    titulo = _TITULO_ESPAÑOL.search(html)
    # con el titulo al principio no hay dos versiones: es un texto en español
    if titulo and html[:titulo.start()].strip():
        ingles = html[:titulo.start()].strip()
        español = _sin_titulo(html[titulo.start():], _TITULO_ESPAÑOL.match(html[titulo.start():]))

    titulo_ingles = _TITULO_INGLES.match(ingles)
    if titulo_ingles:
        ingles = _sin_titulo(ingles, titulo_ingles)
    return ingles, español


def elegir_version(html, idioma) -> tuple[str, bool]:
    # el segundo valor dice si el texto ya esta en el idioma pedido y no hay
    # que mandarlo a traducir
    ingles, español = separar_versiones(html)
    if idioma == "es" and español:
        return español, True
    return ingles, idioma != "es"
