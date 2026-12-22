// Formato de fecha unico para toda la app, en el idioma de la interfaz
import { fecha } from '../i18n/index.js';

export function formatearFechaCorta(valor) {
    if (!valor) {
        return '—';
    }
    return fecha(valor, { day: 'numeric', month: 'short', year: 'numeric' }) || '—';
}
