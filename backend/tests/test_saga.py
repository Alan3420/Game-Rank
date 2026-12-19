from app.services.saga import ordenar_saga


def juego(id_juego, fecha, nombre=None):
    return {"id": id_juego, "name": nombre or f"Juego {id_juego}", "release_date": fecha}


class TestOrdenarSaga:

    def test_orden_de_salida_con_lo_que_no_tiene_fecha_al_final(self):
        resumen = [juego(3, "2018-10-23"), juego(1, None, "B"), juego(2, "2007-10-24"), juego(4, None, "a")]
        saga = ordenar_saga(resumen, [])
        assert [j["id"] for j in saga] == [2, 3, 4, 1]

    def test_marca_lo_anunciado(self):
        resumen = [juego(1, None), juego(2, "2011-05-17")]
        crudos = [{"id": 1, "tba": True}, {"id": 2, "tba": False}]
        saga = ordenar_saga(resumen, crudos)
        assert {j["id"]: j["tba"] for j in saga} == {1: True, 2: False}

    def test_no_modifica_la_lista_recibida(self):
        resumen = [juego(1, "2020-01-01")]
        ordenar_saga(resumen, [])
        assert "tba" not in resumen[0]
