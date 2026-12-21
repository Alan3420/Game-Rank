import io
import os
import re
import unicodedata
from concurrent.futures import ThreadPoolExecutor
from functools import lru_cache

from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageOps


# Las laminas de las vistas previas: la pared de la galeria de noche con la
# obra colgada en su marco, 1200x630 en JPEG. Colores y tipografias son los
# de la web (tokens --gd-* del tema oscuro).

ANCHO, ALTO = 1200, 630
MARGEN = 64

PARED = (21, 18, 15)
TINTA = (237, 231, 221)
TINTA_SUAVE = (174, 165, 151)
LATON = (201, 164, 102)
LUZ = (255, 222, 168)
HUECO = (34, 29, 24)
# el laton del filete ya mezclado con la pared (--gd-fillet, al 62%)
FILETE = (133, 109, 69)
SEPARACION = (13, 11, 9)

_FUENTES = os.path.join(os.path.dirname(os.path.dirname(__file__)), "assets", "fuentes")

_NUMERO_DE_ENTREGA = re.compile(r"^(\d{1,4}|[IVX]+)[:,.]?$")

# el simbolo de la marca (BrandMark.vue): marcos con su hueco, rail y obra
_MARCOS = [
    ([(0, 0), (92, 26.99), (92, 149.01), (0, 176)], [(12, 160.96), (83.68, 142.8), (83.68, 33.2), (12, 15.04)]),
    ([(112, 32.85), (167.2, 49.05), (167.2, 126.95), (112, 143.15)],
     [(119.52, 133.72), (161.89, 122.99), (161.89, 53.01), (119.52, 42.28)]),
    ([(179.2, 52.57), (212.32, 62.28), (212.32, 113.72), (179.2, 123.43)],
     [(184.03, 117.38), (208.81, 111.1), (208.81, 64.9), (184.03, 58.62)]),
]
_RAIL = [(0, -18.48), (234.32, 65.75), (0, -8.8)]
_OBRA = [(29.2, 39.81), (66.48, 46.45), (66.48, 129.55), (29.2, 136.19)]


def en_paralelo(funcion, valores) -> list:
    if not valores:
        return []
    with ThreadPoolExecutor(max_workers=len(valores)) as executor:
        return list(executor.map(funcion, valores))


@lru_cache(maxsize=64)
def _fuente(nombre, tamaño):
    return ImageFont.truetype(os.path.join(_FUENTES, nombre + ".ttf"), tamaño)


def _display(tamaño):
    return _fuente("Gloock", tamaño)


def _texto(tamaño):
    return _fuente("HankenGrotesk", tamaño)


@lru_cache(maxsize=4096)
def _tiene_glifo(nombre_fuente, caracter) -> bool:
    if caracter.isspace():
        return True
    fuente = _fuente(nombre_fuente, 40)
    # U+FFFF nunca existe: da el dibujo de "caracter que falta"
    falta = fuente.getmask("\uffff")
    glifo = fuente.getmask(caracter)
    return glifo.size != falta.size or bytes(glifo) != bytes(falta)


def limpiar(texto, nombre_fuente="Gloock") -> str:
    # lo que la tipografia no sabe dibujar (otros alfabetos, simbolos) se
    # quita en vez de salir como cuadros vacios
    resultado = []
    for caracter in unicodedata.normalize("NFC", texto or ""):
        if _tiene_glifo(nombre_fuente, caracter):
            resultado.append(caracter)
            continue
        base = unicodedata.normalize("NFD", caracter)[0]
        if base != caracter and _tiene_glifo(nombre_fuente, base):
            resultado.append(base)
    return " ".join("".join(resultado).split())


def _recortar(texto, fuente, ancho) -> str:
    if fuente.getlength(texto) <= ancho:
        return texto
    while texto and fuente.getlength(texto.rstrip(" ,:;-") + "…") > ancho:
        texto = texto[:-1]
    return texto.rstrip(" ,:;-") + "…"


def _palabras(texto) -> list:
    # el numero de una entrega ("3:", "V") no se separa de su nombre
    palabras = []
    for palabra in texto.split():
        if palabras and _NUMERO_DE_ENTREGA.match(palabra):
            palabras[-1] += " " + palabra
        else:
            palabras.append(palabra)
    return palabras


def _en_lineas(texto, fuente, ancho) -> list:
    lineas = []
    for palabra in _palabras(texto):
        candidata = f"{lineas[-1]} {palabra}" if lineas else palabra
        if lineas and fuente.getlength(candidata) <= ancho:
            lineas[-1] = candidata
        else:
            lineas.append(palabra)
    return lineas


def _equilibrar(texto, fuente, ancho, total) -> list:
    # el ancho minimo que conserva el numero de lineas: reparte las palabras
    # y evita dejar la ultima suelta
    menor, mayor = 1, int(ancho)
    while menor < mayor:
        medio = (menor + mayor) // 2
        lineas = _en_lineas(texto, fuente, medio)
        if len(lineas) <= total and all(fuente.getlength(l) <= medio for l in lineas):
            mayor = medio
        else:
            menor = medio + 1
    return _en_lineas(texto, fuente, mayor)


def ajustar(texto, ancho, opciones):
    # opciones: (cuerpo, lineas que admite), de mayor a menor. Gana el
    # primero con el que el nombre cabe entero; si no cabe ni con el ultimo,
    # se corta con puntos suspensivos
    for tamaño, max_lineas in opciones:
        fuente = _display(tamaño)
        lineas = _en_lineas(texto, fuente, ancho)
        if len(lineas) <= max_lineas and all(fuente.getlength(l) <= ancho for l in lineas):
            return fuente, _equilibrar(texto, fuente, ancho, len(lineas))

    visibles = lineas[:max_lineas]
    if len(lineas) > max_lineas:
        visibles[-1] = " ".join(lineas[max_lineas - 1:])
    return fuente, [_recortar(l, fuente, ancho) for l in visibles]


@lru_cache(maxsize=1)
def _pared():
    # un foco cenital: mascara pequeña y ampliada para que la luz no haga bandas
    luz = Image.new("L", (ANCHO // 4, ALTO // 4), 0)
    ImageDraw.Draw(luz).ellipse((ANCHO // 4 * 0.05, -ALTO // 4 * 0.75, ANCHO // 4 * 0.95, ALTO // 4 * 0.62), fill=40)
    luz = luz.filter(ImageFilter.GaussianBlur(26)).resize((ANCHO, ALTO), Image.BICUBIC)
    # el grano rompe el escalon entre un tono y el siguiente
    grano = Image.effect_noise((ANCHO, ALTO), 7).convert("L")
    pared = Image.composite(Image.new("RGB", (ANCHO, ALTO), LUZ), Image.new("RGB", (ANCHO, ALTO), PARED), luz)
    return Image.blend(pared, Image.merge("RGB", (grano, grano, grano)), 0.025)


def _nueva():
    return _pared().copy()


def _colgar(lienzo, arte, caja):
    # la obra con su sombra, el filete exterior y el interior (gx-hang__frame)
    x, y, ancho, alto = caja
    sombra = Image.new("L", (ANCHO, ALTO), 0)
    ImageDraw.Draw(sombra).rectangle((x + 6, y + 22, x + ancho - 6, y + alto + 26), fill=190)
    lienzo.paste((6, 5, 4), (0, 0), sombra.filter(ImageFilter.GaussianBlur(20)))

    obra = None
    if arte:
        try:
            obra = ImageOps.fit(Image.open(io.BytesIO(arte)).convert("RGB"), (ancho, alto), Image.LANCZOS,
                                centering=(0.5, 0.35))
        except (OSError, ValueError, Image.DecompressionBombError):
            obra = None
    if obra is None:
        obra = Image.new("RGB", (ancho, alto), HUECO)
        _marca(obra, ancho / 2 - 60, alto / 2 - 50, 100)
    lienzo.paste(obra, (x, y))

    # paspartu oscuro entre los dos filetes
    dibujo = ImageDraw.Draw(lienzo)
    dibujo.rectangle((x - 9, y - 9, x + ancho + 8, y + alto + 8), outline=FILETE, width=2)
    dibujo.rectangle((x - 7, y - 7, x + ancho + 6, y + alto + 6), outline=SEPARACION, width=7)


def _marca(lienzo, x, y, alto):
    # a cuatro veces su tamaño y reducida: los bordes inclinados quedan limpios
    escala = alto / 194.48 * 4
    ancho_px, alto_px = round(234.32 * escala), round(194.48 * escala)

    def puntos(lista):
        return [(px * escala, (py + 18.48) * escala) for px, py in lista]

    tinta = Image.new("L", (ancho_px, alto_px), 0)
    dibujo = ImageDraw.Draw(tinta)
    for fuera, dentro in _MARCOS:
        dibujo.polygon(puntos(fuera), fill=255)
        dibujo.polygon(puntos(dentro), fill=0)
    dibujo.polygon(puntos(_RAIL), fill=255)
    obra = Image.new("L", (ancho_px, alto_px), 0)
    ImageDraw.Draw(obra).polygon(puntos(_OBRA), fill=255)

    final = (ancho_px // 4, alto_px // 4)
    for mascara, color in ((tinta, TINTA), (obra, LATON)):
        lienzo.paste(color, (round(x), round(y)), mascara.resize(final, Image.LANCZOS))


def _pie(lienzo):
    base = ALTO - 50
    dibujo = ImageDraw.Draw(lienzo)
    _marca(lienzo, MARGEN - 9, base - 27, 36)
    dibujo.text((MARGEN + 46, base), "Game Rank", font=_display(28), fill=TINTA, anchor="ls")
    dibujo.text((ANCHO - MARGEN + 9, base), "Game data by RAWG", font=_texto(18), fill=TINTA_SUAVE, anchor="rs")


def _a_jpeg(lienzo) -> bytes:
    salida = io.BytesIO()
    lienzo.save(salida, "JPEG", quality=86, optimize=True, progressive=True)
    return salida.getvalue()


def _lineas(dibujo, x, y, lineas, fuente, color, interlinea) -> float:
    for linea in lineas:
        dibujo.text((x, y), linea, font=fuente, fill=color, anchor="ls")
        y += interlinea
    return y


def lamina_de_juego(juego, arte) -> bytes:
    lienzo = _nueva()
    _colgar(lienzo, arte, (MARGEN, 64, 672, 440))

    dibujo = ImageDraw.Draw(lienzo)
    x, ancho = 792, ANCHO - 792 - MARGEN + 9
    nombre = limpiar(juego["name"]) or "Game Rank"
    fuente, lineas = ajustar(nombre, ancho, 
                             ((64, 3), (60, 3), (56, 3), (50, 4), (46, 4), (42, 5), (38, 5), (34, 5)))
    interlinea = round(fuente.size * 1.08)
    y = _lineas(dibujo, x, 55 + round(fuente.size * 0.76), lineas, fuente, TINTA, interlinea)

    y += 40 - interlinea
    for dato in (juego["year"], juego["studio"]):
        dato = limpiar(dato, "HankenGrotesk")
        if dato:
            dibujo.text((x, y), _recortar(dato, _texto(24), ancho), font=_texto(24), fill=TINTA_SUAVE, anchor="ls")
            y += 34

    # las notas apoyan en la linea inferior del marco
    notas = []
    if juego["metacritic"]:
        notas.append((str(juego["metacritic"]), "Metacritic"))
    if juego["reviews"]:
        notas.append((f"{juego['average']:.1f}", "Players, out of 5"))
    columna = x
    for numero, etiqueta in notas:
        dibujo.text((columna, 474), numero, font=_display(76), fill=TINTA, anchor="ls")
        dibujo.text((columna + 2, 512), etiqueta, font=_texto(20), fill=TINTA_SUAVE, anchor="ls")
        columna += 160

    _pie(lienzo)
    return _a_jpeg(lienzo)


def lamina_de_comparacion(juegos, artes) -> bytes:
    lienzo = _nueva()
    dibujo = ImageDraw.Draw(lienzo)
    ancho, alto, hueco = 508, 330, 56
    for i, (juego, arte) in enumerate(zip(juegos, artes)):
        x = MARGEN + i * (ancho + hueco)
        _colgar(lienzo, arte, (x, 64, ancho, alto))
        nota = str(juego["metacritic"] or "")
        hueco_nota = _display(52).getlength(nota) + 28 if nota else 0
        nombre = limpiar(juego["name"]) or "Game Rank"
        fuente, lineas = ajustar(nombre, ancho + 9 - hueco_nota, ((40, 2), (36, 2), (32, 2), (28, 2)))
        _lineas(dibujo, x - 9, 456, lineas, fuente, TINTA, round(fuente.size * 1.12))
        if nota:
            dibujo.text((x + ancho + 9, 462), nota, font=_display(52), fill=LATON, anchor="rs")
            dibujo.text((x + ancho + 9, 490), "Metacritic", font=_texto(18), fill=TINTA_SUAVE, anchor="rs")
    _pie(lienzo)
    return _a_jpeg(lienzo)


def lamina_de_autor(nombre, datos, artes) -> bytes:
    lienzo = _nueva()
    dibujo = ImageDraw.Draw(lienzo)
    fuente, lineas = ajustar(limpiar(nombre) or "Game Rank", ANCHO - 2 * MARGEN, ((84, 1), (72, 1), (62, 1), (54, 1), (46, 1)))
    _lineas(dibujo, MARGEN - 9, 126, lineas, fuente, TINTA, 0)
    dibujo.text((MARGEN - 9, 172), datos, font=_texto(26), fill=TINTA_SUAVE, anchor="ls")

    artes = artes or [None]
    hueco = 44
    # una sola obra no se estira a lo ancho de la pared: perderia el encuadre
    ancho = (ANCHO - 2 * MARGEN - hueco * (max(len(artes), 2) - 1)) // max(len(artes), 2)
    for i, arte in enumerate(artes):
        _colgar(lienzo, arte, (MARGEN + i * (ancho + hueco), 222, ancho, 282))
    _pie(lienzo)
    return _a_jpeg(lienzo)
