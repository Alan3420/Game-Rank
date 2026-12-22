import { reactive } from 'vue';
import { t } from '../i18n/index.js';

const estado = reactive({
    items: [],
    // ultimo texto de cada tipo para las regiones vivas del lector de
    // pantalla (existen siempre; los errores van por la de alerta)
    anuncio: '',
    alerta: ''
});

var siguienteId = 1;
// id -> { restante, desde, timer }: los avisos se pausan mientras el
// usuario los mira o tiene el foco dentro (WCAG 2.2.1)
var temporizadores = {};
var pausado = false;


function eliminarNotificacion(id) {
    var indice = estado.items.findIndex(function (item) { return item.id === id; });
    if (indice !== -1) {
        estado.items.splice(indice, 1);
    }
    if (temporizadores[id]) {
        clearTimeout(temporizadores[id].timer);
        delete temporizadores[id];
    }
}


function arrancar(id) {
    var t = temporizadores[id];
    if (!t) return;
    t.desde = Date.now();
    t.timer = setTimeout(function () {
        eliminarNotificacion(id);
    }, t.restante);
}


function pausar() {
    pausado = true;
    Object.keys(temporizadores).forEach(function (id) {
        var t = temporizadores[id];
        clearTimeout(t.timer);
        t.restante = Math.max(1200, t.restante - (Date.now() - t.desde));
    });
}


function reanudar() {
    pausado = false;
    Object.keys(temporizadores).forEach(arrancar);
}


function iconoPorTipo(tipo) {
    if (tipo === 'success') return 'pi-check';
    if (tipo === 'error') return 'pi-exclamation-circle';
    if (tipo === 'warning') return 'pi-exclamation-triangle';
    return 'pi-info-circle';
}


function tituloPorDefecto(tipo) {
    if (tipo === 'success') return t('comun.aviso.hecho');
    if (tipo === 'error') return t('comun.aviso.error');
    if (tipo === 'warning') return t('comun.aviso.atencion');
    return t('comun.aviso.info');
}


function agregarNotificacion(tipo, mensaje, opciones) {
    opciones = opciones || {};

    // los errores y avisos se leen mas despacio: duran mas
    var duracion = (tipo === 'error' || tipo === 'warning') ? 8000 : 5000;
    if (opciones.duration !== undefined && opciones.duration !== null) {
        duracion = opciones.duration;
    }

    var titulo = opciones.title || tituloPorDefecto(tipo);
    var id = siguienteId;
    siguienteId = siguienteId + 1;

    estado.items.push({
        id: id,
        type: tipo,
        message: mensaje,
        title: titulo,
        icon: iconoPorTipo(tipo),
        // { texto, hacer }: un boton dentro del aviso
        accion: opciones.accion || null
    });

    // como mucho cuatro a la vista: el mas antiguo deja sitio
    if (estado.items.length > 4) {
        eliminarNotificacion(estado.items[0].id);
    }

    var texto = titulo + '. ' + mensaje;
    if (tipo === 'error') {
        estado.alerta = '';
        setTimeout(function () { estado.alerta = texto; }, 50);
    } else {
        estado.anuncio = '';
        setTimeout(function () { estado.anuncio = texto; }, 50);
    }

    // Duracion 0 o menos: fijo hasta que el usuario lo cierre
    if (duracion > 0) {
        temporizadores[id] = { restante: duracion, desde: Date.now(), timer: null };
        if (!pausado) arrancar(id);
    }

    return id;
}


export const notificaciones = {
    state: estado,
    success: function (mensaje, opciones) {
        return agregarNotificacion('success', mensaje, opciones);
    },
    error: function (mensaje, opciones) {
        return agregarNotificacion('error', mensaje, opciones);
    },
    warning: function (mensaje, opciones) {
        return agregarNotificacion('warning', mensaje, opciones);
    },
    info: function (mensaje, opciones) {
        return agregarNotificacion('info', mensaje, opciones);
    },
    remove: eliminarNotificacion,
    pausar: pausar,
    reanudar: reanudar
};
