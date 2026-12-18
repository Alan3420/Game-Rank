import { estadoAutenticacion } from '../../store/autenticacion.js';

export default {
  name: 'NotFound',

  computed: {
    conSesion() {
      return Boolean(estadoAutenticacion.usuario);
    }
  },

  methods: {
    // Si la pestana se abrio directamente en la direccion rota no hay
    // historial dentro del sitio al que volver: se va al inicio
    volver() {
      if (window.history.state && window.history.state.back) {
        this.$router.back();
      } else {
        this.$router.push('/');
      }
    }
  }
};
