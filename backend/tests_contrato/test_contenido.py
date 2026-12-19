from tests_contrato.conftest import verificar


def test_contenido_de_juegos(api):
    t = api.usuario_con_token(1)
    verificar("cont_detalle", *api.get("/content/overview/101", token=t)[:2])
    verificar("cont_adicciones", *api.get("/content/overview/101/adicciones", token=t)[:2])
    verificar("cont_saga", *api.get("/content/overview/101/saga", token=t)[:2])
    verificar("cont_logros", *api.get("/content/overview/101/logros", token=t)[:2])


def test_retrospectiva_de_autor(api):
    t = api.usuario_con_token(1)
    verificar("cont_autor_estudio", *api.get("/content/autor/developer/7", token=t)[:2])
    verificar("cont_autor_creador", *api.get("/content/autor/creator/3", token=t)[:2])
    verificar("cont_autor_no_encontrado", *api.get("/content/autor/publisher/999", token=t)[:2])
    verificar("cont_autor_tipo_no_valido", *api.get("/content/autor/studio/7", token=t)[:2])
    verificar("cont_autor_sin_token", *api.get("/content/autor/developer/7")[:2])


def test_tal_dia_como_hoy(api):
    t = api.usuario_con_token(1)
    verificar("cont_tal_dia", *api.get("/content/tal-dia", token=t, params={"fecha": "2026-05-01"})[:2])
    verificar("cont_tal_dia_fecha_no_valida", *api.get("/content/tal-dia", token=t, params={"fecha": "mayo"})[:2])
    verificar("cont_tal_dia_sin_token", *api.get("/content/tal-dia", params={"fecha": "2026-05-01"})[:2])


def test_reto_diario(api):
    t = api.usuario_con_token(1)
    verificar("cont_adivina", *api.get("/content/adivina", token=t, params={"fecha": "2026-12-05"})[:2])
    verificar("cont_adivina_fecha_no_valida", *api.get("/content/adivina", token=t, params={"fecha": "2020-01-01"})[:2])
    verificar("cont_adivina_fallo", *api.get("/content/adivina/intento", token=t, params={"fecha": "2026-12-05", "id": 999})[:2])
    verificar("cont_adivina_rendirse", *api.get("/content/adivina/intento", token=t, params={"fecha": "2026-12-05", "rendirse": "1"})[:2])
    verificar("cont_adivina_intento_no_valido", *api.get("/content/adivina/intento", token=t, params={"fecha": "2026-12-05"})[:2])
    verificar("cont_adivina_sin_token", *api.get("/content/adivina", params={"fecha": "2026-12-05"})[:2])


def test_listados(api):
    t = api.usuario_con_token(1)
    verificar("cont_catalogo", *api.get("/content/catalog", token=t, params={"page": 2, "per_page": 5})[:2])
    verificar("cont_catalogo_pagina_no_numerica", *api.get("/content/catalog", token=t, params={"page": "abc"})[:2])
    verificar("cont_lanzamientos", *api.get("/content/release", token=t, params={"page": 1, "per_page": 5})[:2])
    verificar("cont_filtrados", *api.get("/content/filtered", token=t, params={"page": 1, "per_page": 20, "ordering": "-added", "genres": "4,5", "search": "alpha"})[:2])


def test_video_publico(api):
    verificar("cont_hero_video", *api.get("/content/hero-video")[:2])


def test_contenido_sin_token(api):
    verificar("cont_catalogo_sin_token", *api.get("/content/catalog")[:2])


def test_tendencias(api):
    t1 = api.usuario_con_token(1)
    t2 = api.usuario_con_token(2)
    t3 = api.usuario_con_token(3)
    for t in (t1, t2, t3):
        api.post("/favorite/add", json={"id_game": 101, "status": "completado"}, token=t)
        api.post("/comment/create", json={"id_game": 101, "description": "Top", "rating": 5}, token=t)
    api.post("/favorite/add", json={"id_game": 102, "status": "jugando"}, token=t1)
    api.post("/comment/create", json={"id_game": 102, "description": "Bien", "rating": 3}, token=t1)
    verificar("tendencias", *api.get("/tendencias/", token=t1)[:2])


def test_recomendaciones(api):
    t = api.usuario_con_token(1)
    verificar("cont_para_ti_sin_galeria", *api.get("/content/para-ti", token=t)[:2])
    api.post("/favorite/add", json={"id_game": 101, "status": "completado"}, token=t)
    verificar("cont_para_ti", *api.get("/content/para-ti", token=t)[:2])
    verificar("cont_parecidos", *api.get("/content/overview/102/parecidos", token=t)[:2])
    verificar("cont_para_ti_sin_token", *api.get("/content/para-ti")[:2])

