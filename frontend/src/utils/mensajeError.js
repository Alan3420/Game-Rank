// El texto del backend nunca se enseña tal cual: se reconocen los casos
// conocidos y se dicen en el idioma de la interfaz; si no encaja ninguno,
// se usa el mensaje que pasa cada pantalla.
import { t } from '../i18n/index.js';

export function mensajeDeError(error, porDefecto) {
    var texto = '';
    if (error && error.response && error.response.data && error.response.data.message) {
        texto = String(error.response.data.message).toLowerCase();
    }

    if (texto.indexOf('incorrectos') !== -1) {
        return t('comun.error.credenciales');
    }
    if (texto.indexOf('contraseña actual es incorrecta') !== -1) {
        return t('comun.error.claveActual');
    }
    if (texto.indexOf('nickname') !== -1 && texto.indexOf('en uso') !== -1) {
        return t('comun.error.apodoUsado');
    }
    if ((texto.indexOf('email') !== -1 || texto.indexOf('correo') !== -1) &&
        (texto.indexOf('en uso') !== -1 || texto.indexOf('registrado') !== -1)) {
        return t('comun.error.correoUsado');
    }
    if (texto.indexOf('255') !== -1) {
        return t('comun.error.largo255');
    }
    if (texto.indexOf('demasiadas peticiones') !== -1) {
        return t('comun.error.demasiadas');
    }
    if (texto.indexOf('permisos') !== -1) {
        return t('comun.error.permiso');
    }
    return porDefecto;
}
