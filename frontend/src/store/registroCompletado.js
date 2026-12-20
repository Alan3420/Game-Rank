import { reactive } from 'vue';

// Pantalla de cuenta creada: se monta en App (no en el registro) para que
// siga cubriendo la pantalla mientras el router pasa al login y solo se
// retire cuando el login ya esta debajo.
export const registroCompletado = reactive({
    activo: false,
    email: '',
    // query que viaja al login (el redirect pendiente, si lo hay)
    consulta: {}
});

export function mostrarRegistroCompletado(email, consulta) {
    registroCompletado.email = email || '';
    registroCompletado.consulta = consulta || {};
    registroCompletado.activo = true;
}
