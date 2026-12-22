// Google Identity Services: el script solo se pide al entrar en el acceso o el
// registro, y initialize se llama una vez por carga de pagina
var URL_SCRIPT = 'https://accounts.google.com/gsi/client';
var carga = null;
var manejador = null;

export const ID_CLIENTE_GOOGLE = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

// la vista abierta recibe la credencial; devuelve como darse de baja
export function alRecibirCredencial(funcion) {
  manejador = funcion;
  return function () {
    if (manejador === funcion) manejador = null;
  };
}

export function cargarGoogle() {
  if (!carga) {
    carga = new Promise(function (resolver, rechazar) {
      var script = document.createElement('script');
      function fallar() {
        carga = null;
        script.remove();
        rechazar(new Error('No se pudo cargar el script de Google'));
      }
      script.src = URL_SCRIPT;
      script.async = true;
      script.onerror = fallar;
      script.onload = function () {
        if (!window.google || !window.google.accounts) return fallar();
        window.google.accounts.id.initialize({
          client_id: ID_CLIENTE_GOOGLE,
          callback: function (respuesta) {
            if (manejador) manejador(respuesta.credential);
          }
        });
        resolver(window.google);
      };
      document.head.appendChild(script);
    });
  }
  return carga;
}
