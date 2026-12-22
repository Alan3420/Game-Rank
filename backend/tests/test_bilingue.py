from app.services.bilingue import separar_versiones, elegir_version

# asi llega GTA V: el titulo "Español" es la primera linea de un parrafo
BILINGUE = ("<p>Rockstar Games went bigger.</p>\n<p>Everyone stays busy.</p>\n"
            "<p>Español<br />\nRockstar Games se hizo más grande.</p>\n<p>Todos siguen ocupados.</p>")


def test_separa_las_dos_versiones():
    ingles, español = separar_versiones(BILINGUE)
    assert ingles == "<p>Rockstar Games went bigger.</p>\n<p>Everyone stays busy.</p>"
    assert español == "<p>Rockstar Games se hizo más grande.</p>\n<p>Todos siguen ocupados.</p>"


def test_cada_idioma_ve_su_version_sin_traducir():
    assert elegir_version(BILINGUE, "es") == (separar_versiones(BILINGUE)[1], True)
    assert elegir_version(BILINGUE, "en") == (separar_versiones(BILINGUE)[0], True)


def test_titulos_en_su_propio_bloque():
    html = "<h3>English</h3>\n<p>Big city.</p>\n<h3><strong>Español:</strong></h3>\n<p>Ciudad grande.</p>"
    assert separar_versiones(html) == ("<p>Big city.</p>", "<p>Ciudad grande.</p>")


def test_solo_ingles_hay_que_traducirlo_al_español():
    html = "<p>A Spanish village holds a secret.<br />\nExplore it.</p>"
    assert separar_versiones(html) == (html, None)
    assert elegir_version(html, "es") == (html, False)
    assert elegir_version(html, "en") == (html, True)


def test_un_titulo_al_principio_no_parte_el_texto():
    html = "<p>Español<br />\nSolo hay este texto.</p>"
    assert separar_versiones(html) == (html, None)


def test_sin_descripcion():
    assert elegir_version(None, "es") == (None, False)
    assert elegir_version("", "en") == ("", True)
