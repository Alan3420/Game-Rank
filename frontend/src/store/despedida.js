import { reactive } from 'vue';
import { estadoAutenticacion } from './autenticacion.js';
import { notificaciones } from './notificaciones.js';
import { t } from '../i18n/index.js';

// Cerrar sesion apaga la galeria: la obra vuelve al rail, los marcos se
// apagan del lejano al cercano y la luz se va por la puerta. La sesion se
// cierra y se cambia de pagina por detras, a oscuras
export const despedida = reactive({ activa: false });

// la pagina cambia cuando la sala ya esta apagada y quieta: montar el acceso
// cuesta un fotograma largo que asi no frena nada que se mueva
const APAGADA_MS = 1300;

function espera(ms) {
  return new Promise(function (resolve) { setTimeout(resolve, ms); });
}

function dosFotogramas() {
  return new Promise(function (resolve) {
    requestAnimationFrame(function () { requestAnimationFrame(resolve); });
  });
}

export async function despedirse(router, destino) {
  if (despedida.activa) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    // sin la sala que se apaga, el aviso de siempre
    estadoAutenticacion.cerrarSesion();
    await router.push(destino);
    notificaciones.success(t('varios.carga.despedida'), { title: t('varios.carga.adios') });
    return;
  }
  despedida.activa = true;
  await espera(APAGADA_MS);
  estadoAutenticacion.cerrarSesion();
  try {
    await router.push(destino);
  } catch (error) {
    // aunque se cancele la navegacion, la pantalla no se queda puesta
  }
  await dosFotogramas();
  despedida.activa = false;
}
