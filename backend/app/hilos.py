from concurrent.futures import ThreadPoolExecutor
from contextvars import ContextVar

# si la peticion en curso no lleva sesion: la cuota de RAWG se reparte segun esto
peticion_anonima = ContextVar("peticion_anonima", default=False)


class Hilos(ThreadPoolExecutor):
    # los hilos nuevos no heredan el contexto. Solo se les pasa la marca de
    # anonimo: copiarlo entero compartiria la sesion de base de datos
    def submit(self, fn, /, *args, **kwargs):
        anonima = peticion_anonima.get()

        def con_marca():
            peticion_anonima.set(anonima)
            return fn(*args, **kwargs)

        return super().submit(con_marca)
