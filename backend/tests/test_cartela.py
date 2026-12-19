from app.services.cartela import (
    formatear_cartela,
    formatear_jugadores,
    formatear_metacritic_por_plataforma,
    formatear_requisitos_pc,
    formatear_veredicto,
)


def plataforma(id_plataforma, nombre, requisitos=None):
    return {"platform": {"id": id_plataforma, "name": nombre}, "requirements": requisitos or {}}


def nota(id_plataforma, nombre, puntuacion):
    return {"metascore": puntuacion, "platform": {"platform": id_plataforma, "name": nombre}}


class TestVeredicto:

    def test_porcentajes_desde_los_recuentos_y_en_orden(self):
        datos = {"ratings_count": 100, "ratings": [
            {"title": "skip", "count": 5, "percent": 99},
            {"title": "exceptional", "count": 60, "percent": 1},
            {"title": "meh", "count": 10},
            {"title": "recommended", "count": 25},
        ]}
        veredicto = formatear_veredicto(datos)
        assert [v["key"] for v in veredicto["breakdown"]] == ["exceptional", "recommended", "meh", "skip"]
        assert [v["percent"] for v in veredicto["breakdown"]] == [60.0, 25.0, 10.0, 5.0]
        assert veredicto["count"] == 100

    def test_con_pocas_valoraciones_no_hay_veredicto(self):
        datos = {"ratings_count": 4, "ratings": [{"title": "exceptional", "count": 4}]}
        assert formatear_veredicto(datos) is None

    def test_una_categoria_que_falta_cuenta_cero(self):
        datos = {"ratings_count": 50, "ratings": [{"title": "exceptional", "count": 50}]}
        veredicto = formatear_veredicto(datos)
        assert veredicto["breakdown"][3] == {"key": "skip", "count": 0, "percent": 0.0}


class TestJugadores:

    def test_pendientes_suman_toplay_y_yet_y_tasa_de_terminar(self):
        jugadores = formatear_jugadores({"added_by_status": {
            "beaten": 80, "dropped": 20, "playing": 5, "toplay": 7, "yet": 3, "owned": 900
        }})
        assert jugadores == {"beaten": 80, "playing": 5, "pending": 10, "dropped": 20, "finish_rate": 80}

    def test_con_pocos_jugadores_no_se_muestra(self):
        assert formatear_jugadores({"added_by_status": {"beaten": 3, "dropped": 1, "owned": 500}}) is None

    def test_sin_nadie_que_lo_haya_dejado_no_hay_tasa(self):
        jugadores = formatear_jugadores({"added_by_status": {"playing": 30, "toplay": 10}})
        assert jugadores["finish_rate"] is None


class TestMetacriticPorPlataforma:

    def test_descarta_plataformas_en_las_que_el_juego_no_esta(self):
        datos = {
            "platforms": [plataforma(4, "PC"), plataforma(18, "PlayStation 4")],
            "metacritic_platforms": [nota(15, "PlayStation 2", 94), nota(4, "PC", 93), nota(18, "PlayStation 4", 94)],
        }
        assert formatear_metacritic_por_plataforma(datos) == [
            {"platform": "PlayStation 4", "score": 94},
            {"platform": "PC", "score": 93},
        ]


class TestRequisitosPC:

    def test_pares_etiqueta_valor_sin_cabecera_ni_avisos(self):
        texto = "Minimum:\nRequires a 64-bit processor and operating system\nOS: Windows 10 64-bit\nMemory: 8 GB RAM"
        requisitos = formatear_requisitos_pc({"platforms": [plataforma(4, "PC", {"minimum": texto})]})
        assert requisitos["minimum"] == [
            {"label": "OS", "value": "Windows 10 64-bit"},
            {"label": "Memory", "value": "8 GB RAM"},
        ]
        assert requisitos["recommended"] == []

    def test_separa_el_recomendado_metido_en_minimo_y_parte_las_comas(self):
        texto = ("Minimum: 1.7 GHz Processor, 512MB RAM, DirectX&reg; 8.1 Card (Requires SSE, or better)\r\n"
                 "Recommended: Pentium 4 processor, 1GB RAM, Mouse")
        requisitos = formatear_requisitos_pc({"platforms": [plataforma(4, "PC", {"minimum": texto})]})
        assert [l["value"] for l in requisitos["minimum"]] == [
            "1.7 GHz Processor", "512MB RAM", "DirectX® 8.1 Card (Requires SSE, or better)"
        ]
        assert [l["value"] for l in requisitos["recommended"]] == ["Pentium 4 processor", "1GB RAM", "Mouse"]

    def test_quita_etiquetas_html(self):
        texto = "<strong>Minimum:</strong><br><ul><li><strong>OS:</strong> Windows 7</li></ul>"
        requisitos = formatear_requisitos_pc({"platforms": [plataforma(4, "PC", {"minimum": texto})]})
        assert requisitos["minimum"] == [{"label": "OS", "value": "Windows 7"}]

    def test_sin_pc_o_sin_requisitos_no_hay_bloque(self):
        assert formatear_requisitos_pc({"platforms": [plataforma(18, "PlayStation 4")]}) is None
        assert formatear_requisitos_pc({"platforms": [plataforma(4, "PC")]}) is None


class TestCartela:

    def test_huecos_de_rawg_quedan_vacios(self):
        cartela = formatear_cartela({"name": "Portal", "playtime": 0, "alternative_names": ["Portal", "ポータル", ""]})
        assert cartela["playtime"] is None
        assert cartela["alternative_names"] == ["ポータル"]
        assert cartela["age_rating"] is None
        assert cartela["verdict"] is None and cartela["players"] is None and cartela["pc_requirements"] is None
        assert cartela["website"] is None and cartela["publishers"] == []
