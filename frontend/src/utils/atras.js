// "Atras" cierra lo que hay abierto encima antes de salir de la pagina.
// Cada cosa abierta se apunta aqui; al volver atras se cierra la ultima y se
// cancela la navegacion (vue-router deja el historial como estaba). Si la
// pagina es la primera de la visita no hay a donde volver y se sale
import { watch, onScopeDispose } from 'vue';

const abiertos = [];
let haciaAtras = false;

// antes que ningun otro guard, y antes de que el router escuche el historial
export function prepararAtras(router) {
  router.options.history.listen((a, desde, info) => { haciaAtras = info.direction === 'back'; });
  router.beforeEach(() => {
    const atras = haciaAtras;
    haciaAtras = false;
    if (!atras || !abiertos.length) return true;
    abiertos[abiertos.length - 1].cerrar();
    return false;
  });
}

// desde setup() o created(): se apunta mientras abierto() sea verdad
export function cerrarConAtras(abierto, cerrar) {
  let entrada = null;
  const soltar = () => {
    if (!entrada) return;
    abiertos.splice(abiertos.indexOf(entrada), 1);
    entrada = null;
  };
  watch(() => Boolean(abierto()), (si) => {
    if (!si) return soltar();
    entrada = { cerrar };
    abiertos.push(entrada);
  }, { immediate: true });
  onScopeDispose(soltar);
}
