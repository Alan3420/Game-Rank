// Sugerencias de juegos mientras se escribe: espera a que el usuario pare un
// momento, recuerda lo ya buscado (borrar letras no vuelve a preguntar) y
// descarta las respuestas que llegan tarde, para que la lista nunca retroceda
import { ref, computed, onBeforeUnmount } from 'vue';
import { obtenerJuegosFiltrados } from '../../services/catalog_filters.js';

const MINIMO = 2;
const ESPERA = 240;
const recuerdo = new Map();

// RAWG ordena por parecido del texto y cuela primero juegos de aficionados:
// aqui mandan los conocidos (added: cuanta gente los tiene) y, de cerca, que el
// nombre lleve lo escrito. Sin ese dato se tira de nota y Metacritic. En empate
// queda el orden de RAWG
function plano(texto) {
  return String(texto || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

export function ordenarPorRelevancia(juegos, consulta) {
  const q = plano(consulta);
  const palabras = q.split(/\s+/).filter(Boolean);
  const puntos = (j) => {
    const nombre = plano(j.name);
    const fama = j.added != null ? Math.log10(j.added + 1) : (j.rating || 0) / 2 + (j.metacritic ? 1 : 0);
    const coincide = palabras.every((p) => nombre.includes(p)) ? 2 : 0;
    return fama + coincide + (nombre === q ? 1 : 0);
  };
  return juegos.map((j) => [puntos(j), j]).sort((a, b) => b[0] - a[0]).map((par) => par[1]);
}

function recordar(clave, juegos) {
  recuerdo.set(clave, juegos);
  if (recuerdo.size > 40) recuerdo.delete(recuerdo.keys().next().value);
}

export function useSugerencias(opciones = {}) {
  const maximo = opciones.maximo || 20;
  const excluir = opciones.excluir || (() => []);
  // el primero ya elegido (el comparador) o ninguno (la cabecera: Intro busca todo)
  const primeroActivo = Boolean(opciones.primeroActivo);

  const resultados = ref([]);
  const consulta = ref(''); // la consulta cuyos resultados se ven
  const buscando = ref(false);
  const fallo = ref(false);
  const activo = ref(-1);
  let temporizador = null;
  let turno = 0;

  const vacio = computed(() => Boolean(consulta.value) && !buscando.value && !fallo.value && resultados.value.length === 0);

  function mostrar(clave, juegos) {
    const fuera = [].concat(excluir() || []);
    resultados.value = juegos.filter((j) => !fuera.includes(j.id)).slice(0, maximo);
    consulta.value = clave;
    fallo.value = false;
    activo.value = primeroActivo && resultados.value.length ? 0 : -1;
  }

  async function buscar(clave) {
    const mio = ++turno;
    buscando.value = true;
    try {
      // se piden 40 (el tope del backend) para ordenarlos y quedarse con los mejores
      const datos = await obtenerJuegosFiltrados(1, 40, { search: clave });
      const juegos = ordenarPorRelevancia((datos && datos.games) || [], clave);
      recordar(clave.toLowerCase(), juegos);
      if (mio === turno) mostrar(clave, juegos);
    } catch (e) {
      if (mio === turno) { fallo.value = true; resultados.value = []; consulta.value = clave; activo.value = -1; }
    } finally {
      if (mio === turno) buscando.value = false;
    }
  }

  function pedir(valor) {
    clearTimeout(temporizador);
    const clave = String(valor || '').trim();
    if (clave.length < MINIMO) {
      turno++;
      limpiar();
      return;
    }
    const guardado = recuerdo.get(clave.toLowerCase());
    if (guardado) {
      turno++;
      buscando.value = false;
      mostrar(clave, guardado);
      return;
    }
    temporizador = setTimeout(() => buscar(clave), ESPERA);
  }

  function limpiar() {
    clearTimeout(temporizador);
    resultados.value = [];
    consulta.value = '';
    buscando.value = false;
    fallo.value = false;
    activo.value = -1;
  }

  // total: opciones navegables (los juegos y, si hay, la fila "ver todos")
  function mover(paso, total) {
    const n = total === undefined ? resultados.value.length : total;
    if (!n) return;
    if (activo.value < 0) activo.value = paso > 0 ? 0 : n - 1;
    else activo.value = (activo.value + paso + n) % n;
  }

  onBeforeUnmount(() => clearTimeout(temporizador));

  return { resultados, consulta, buscando, fallo, vacio, activo, pedir, limpiar, mover };
}
