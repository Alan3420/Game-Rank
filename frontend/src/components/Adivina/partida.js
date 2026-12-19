// Estado guardado de "Name the work": la partida de cada dia y las
// estadisticas, por usuario, en localStorage. No hay nada en el servidor:
// es un juego de un solo jugador.

const CLAVE = 'gr-name-the-work';

function leer(idUsuario) {
  try {
    return JSON.parse(localStorage.getItem(CLAVE + ':' + idUsuario)) || {};
  } catch (e) {
    return {};
  }
}

function guardar(idUsuario, datos) {
  try {
    localStorage.setItem(CLAVE + ':' + idUsuario, JSON.stringify(datos));
  } catch (e) { /* sin almacenamiento la partida dura lo que la pagina */ }
}

export function partidaDelDia(idUsuario, fecha) {
  const datos = leer(idUsuario);
  return (datos.partidas && datos.partidas[fecha]) || { intentos: [], estado: 'jugando', respuesta: null };
}

export function guardarPartida(idUsuario, fecha, partida) {
  const datos = leer(idUsuario);
  datos.partidas = datos.partidas || {};
  datos.partidas[fecha] = partida;
  // solo las ultimas 30 partidas
  const fechas = Object.keys(datos.partidas).sort();
  fechas.slice(0, Math.max(0, fechas.length - 30)).forEach((f) => { delete datos.partidas[f]; });
  guardar(idUsuario, datos);
}

export function estadisticas(idUsuario) {
  const datos = leer(idUsuario);
  return Object.assign({ jugadas: 0, ganadas: 0, racha: 0, mejorRacha: 0, reparto: [0, 0, 0, 0, 0, 0], ultima: null }, datos.estadisticas || {});
}

function diaAnterior(fecha) {
  const d = new Date(fecha + 'T12:00:00');
  d.setDate(d.getDate() - 1);
  return d.toISOString().slice(0, 10);
}

// se llama una vez al terminar la partida del dia
export function apuntarResultado(idUsuario, fecha, ganada, intentosUsados) {
  const datos = leer(idUsuario);
  const e = estadisticas(idUsuario);
  if (e.ultima === fecha) return e;
  e.jugadas += 1;
  if (ganada) {
    e.ganadas += 1;
    e.racha = e.ultima === diaAnterior(fecha) ? e.racha + 1 : 1;
    e.mejorRacha = Math.max(e.mejorRacha, e.racha);
    e.reparto[intentosUsados - 1] += 1;
  } else {
    e.racha = 0;
  }
  e.ultima = fecha;
  datos.estadisticas = e;
  guardar(idUsuario, datos);
  return e;
}
