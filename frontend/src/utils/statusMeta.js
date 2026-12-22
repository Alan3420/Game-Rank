// Las claves estan en espanol porque asi se guardan en BD. label y desc se
// leen en el idioma de la interfaz en cada uso (son getters). El icono de cada
// estado lo dibuja components/CardWorld/StatusIcon.vue
import { t } from '../i18n/index.js';

function estado(clave) {
    return {
        get label() { return t('comun.estado.' + clave + '.nombre'); },
        get desc() { return t('comun.estado.' + clave + '.desc'); }
    };
}

export const STATUS_META = {
    pendiente: estado('pendiente'),
    jugando: estado('jugando'),
    pausado: estado('pausado'),
    completado: estado('completado')
};

export const STATUS_LIST = ['pendiente', 'jugando', 'pausado', 'completado'];
