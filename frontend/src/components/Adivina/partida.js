// "Name the work": la partida de cada dia y las estadisticas viven en el
// servidor (cada jugada se valida y se guarda alli). Aqui solo se traducen
// sus respuestas a la forma que usan las vistas.

const CLAVE_ANTIGUA = 'gr-name-the-work';

export function partidaVacia() {
  return { intentos: [], estado: 'jugando', respuesta: null, rendida: false };
}

export function estadisticasVacias() {
  return { jugadas: 0, ganadas: 0, racha: 0, mejorRacha: 0, reparto: [0, 0, 0, 0, 0, 0], hoy: null };
}

const ESTADOS = { playing: 'jugando', won: 'ganada', lost: 'perdida' };

export function partidaDesdeServidor(play) {
  if (!play) return partidaVacia();
  return {
    intentos: (play.guesses || []).map((g) => ({
      id: g.id,
      nombre: g.name,
      correcto: !!g.correct,
      pase: !!g.pass,
      pista: g.feedback || null,
    })),
    estado: ESTADOS[play.status] || 'jugando',
    respuesta: play.answer || null,
    rendida: !!play.gave_up,
  };
}

export function estadisticasDesdeServidor(stats) {
  if (!stats) return estadisticasVacias();
  return {
    jugadas: stats.played || 0,
    ganadas: stats.won || 0,
    racha: stats.streak || 0,
    mejorRacha: stats.best_streak || 0,
    reparto: stats.distribution || [0, 0, 0, 0, 0, 0],
    hoy: stats.today || null,
  };
}

// La version anterior guardaba partidas y estadisticas en localStorage:
// ahora sobran y se borran
export function olvidarPartidasLocales() {
  try {
    Object.keys(localStorage)
      .filter((clave) => clave.indexOf(CLAVE_ANTIGUA + ':') === 0)
      .forEach((clave) => localStorage.removeItem(clave));
  } catch (e) { /* sin almacenamiento no hay nada que borrar */ }
}
