// Que se compara de dos fichas y como se cuenta. Solo datos que ya trae la
// ficha (/content/overview/{id}) mas la media de reseñas de Game Rank.

function porcentajeExcepcional(juego) {
  const desglose = (juego.verdict && juego.verdict.breakdown) || [];
  const fila = desglose.find((d) => d.key === 'exceptional');
  return fila ? fila.percent : null;
}

function jugadoresRawg(juego) {
  const p = juego.players;
  if (!p) return null;
  return (p.beaten || 0) + (p.playing || 0) + (p.pending || 0) + (p.dropped || 0);
}

function positivo(valor) {
  return typeof valor === 'number' && valor > 0 ? valor : null;
}

const entero = (v) => Math.round(v).toLocaleString('en-US');

// sentido: 'mayor' resalta al que tiene mas; 'neutro' no juzga (que un juego
// dure mas no lo hace mejor)
const METRICAS = [
  { clave: 'metacritic', etiqueta: 'Metacritic', max: 100, sentido: 'mayor', valor: (j) => positivo(j.metacritic), formato: entero },
  { clave: 'rawg', etiqueta: 'RAWG players', unidad: 'out of 5', max: 5, sentido: 'mayor', valor: (j) => positivo(j.rating), formato: (v) => v.toFixed(2) },
  { clave: 'gamerank', etiqueta: 'Game Rank reviews', unidad: 'out of 5', max: 5, sentido: 'mayor', valor: (j, extra) => positivo(extra.media), formato: (v) => v.toFixed(1) },
  { clave: 'exceptional', etiqueta: 'Call it exceptional', max: 100, sentido: 'mayor', valor: porcentajeExcepcional, formato: (v) => Math.round(v) + '%' },
  { clave: 'finish', etiqueta: 'Finish it', unidad: 'rather than drop it', max: 100, sentido: 'mayor', valor: (j) => (j.players ? j.players.finish_rate : null), formato: (v) => v + '%' },
  { clave: 'playtime', etiqueta: 'Average playtime', max: null, sentido: 'neutro', valor: (j) => positivo(j.playtime), formato: (v) => v + ' h' },
  { clave: 'tracked', etiqueta: 'Tracked on RAWG', unidad: 'players', max: null, sentido: 'neutro', valor: (j) => positivo(jugadoresRawg(j)), formato: entero },
];

export function filasNumericas(a, b, extraA, extraB) {
  const filas = [];
  METRICAS.forEach((m) => {
    const va = m.valor(a, extraA || {});
    const vb = m.valor(b, extraB || {});
    if (va == null && vb == null) return;
    const max = m.max || Math.max(va || 0, vb || 0) * 1.1 || 1;
    let gana = null;
    if (m.sentido === 'mayor' && va != null && vb != null && va !== vb) gana = va > vb ? 'a' : 'b';
    filas.push({
      clave: m.clave,
      etiqueta: m.etiqueta,
      unidad: m.unidad || '',
      a: va,
      b: vb,
      textoA: va == null ? null : m.formato(va),
      textoB: vb == null ? null : m.formato(vb),
      anchoA: va == null ? 0 : Math.min(1, va / max),
      anchoB: vb == null ? 0 : Math.min(1, vb / max),
      gana,
      neutro: m.sentido === 'neutro',
    });
  });
  return filas;
}

function nombres(lista) {
  return (lista || []).map((x) => x.name).filter(Boolean);
}

function comunes(listaA, listaB) {
  const deB = new Set(listaB.map((n) => n.toLowerCase()));
  return listaA.filter((n) => deB.has(n.toLowerCase()));
}

function año(fecha) {
  return fecha ? Number(String(fecha).slice(0, 4)) : null;
}

function formatoFecha(fecha) {
  if (!fecha) return null;
  const d = new Date(fecha + 'T00:00:00');
  return isNaN(d) ? fecha : d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

// filas de texto: cada valor sabe si lo comparten los dos para resaltarlo
export function filasDeTexto(a, b) {
  const filas = [];
  const lista = (clave, etiqueta, la, lb) => {
    if (!la.length && !lb.length) return;
    const compartidos = new Set(comunes(la, lb).map((n) => n.toLowerCase()));
    const marcar = (l) => l.map((n) => ({ texto: n, compartido: compartidos.has(n.toLowerCase()) }));
    filas.push({ clave, etiqueta, a: marcar(la), b: marcar(lb), compartidos: compartidos.size });
  };

  const fa = formatoFecha(a.release_date);
  const fb = formatoFecha(b.release_date);
  if (fa || fb) {
    filas.push({ clave: 'released', etiqueta: 'Released', a: fa ? [{ texto: fa }] : [], b: fb ? [{ texto: fb }] : [], compartidos: 0 });
  }
  lista('studio', 'Studio', nombres(a.developers), nombres(b.developers));
  lista('publisher', 'Publisher', nombres(a.publishers), nombres(b.publishers));
  lista('genres', 'Genres', nombres(a.genres), nombres(b.genres));
  lista('platforms', 'Platforms', nombres(a.platforms), nombres(b.platforms));
  const ea = a.age_rating ? ['ESRB ' + a.age_rating] : [];
  const eb = b.age_rating ? ['ESRB ' + b.age_rating] : [];
  lista('age', 'Age rating', ea, eb);
  return filas;
}

function listaEnFrase(items) {
  if (items.length <= 1) return items.join('');
  return items.slice(0, -1).join(', ') + ' and ' + items[items.length - 1];
}

// la version corta: como mucho cuatro frases, de la diferencia mas
// importante (la critica) a lo que comparten
export function frasesResumen(a, b, extraA, extraB) {
  const frases = [];
  const na = a.name;
  const nb = b.name;

  const ma = positivo(a.metacritic);
  const mb = positivo(b.metacritic);
  if (ma && mb) {
    const d = ma - mb;
    if (Math.abs(d) >= 3) frases.push(`Critics prefer ${d > 0 ? na : nb}, ${Math.max(ma, mb)} to ${Math.min(ma, mb)}.`);
    else if (d === 0) frases.push(`Critics score them the same: ${ma}.`);
    else frases.push(`Critics put them ${Math.abs(d)} point${Math.abs(d) === 1 ? '' : 's'} apart.`);
  } else {
    const ra = positivo(a.rating);
    const rb = positivo(b.rating);
    if (ra && rb && Math.abs(ra - rb) >= 0.2) {
      frases.push(`RAWG players prefer ${ra > rb ? na : nb}, ${Math.max(ra, rb).toFixed(2)} to ${Math.min(ra, rb).toFixed(2)}.`);
    }
  }

  const ga = positivo((extraA || {}).media);
  const gb = positivo((extraB || {}).media);
  if (ga && gb && Math.abs(ga - gb) >= 0.5) {
    frases.push(`On Game Rank, reviewers lean towards ${ga > gb ? na : nb}.`);
  }

  const fa = a.players ? a.players.finish_rate : null;
  const fb = b.players ? b.players.finish_rate : null;
  if (fa != null && fb != null && Math.abs(fa - fb) >= 8) {
    frases.push(`${fa > fb ? na : nb} is finished more often: ${Math.max(fa, fb)}% against ${Math.min(fa, fb)}%.`);
  }

  const ha = positivo(a.playtime);
  const hb = positivo(b.playtime);
  if (ha && hb && Math.max(ha, hb) / Math.min(ha, hb) >= 1.5) {
    frases.push(`${ha > hb ? na : nb} is the longer game, about ${Math.max(ha, hb)} hours to ${Math.min(ha, hb)}.`);
  }

  const estudios = comunes(nombres(a.developers), nombres(b.developers));
  const generos = comunes(nombres(a.genres), nombres(b.genres));
  const plataformas = comunes(nombres(a.platforms), nombres(b.platforms));
  if (estudios.length) {
    frases.push(`Both come from ${listaEnFrase(estudios)}.`);
  } else if (generos.length) {
    const resto = plataformas.length ? ` on ${plataformas.length} shared platform${plataformas.length === 1 ? '' : 's'}` : '';
    frases.push(`Both are ${listaEnFrase(generos.slice(0, 3))} games${resto}.`);
  } else if (nombres(a.genres).length && nombres(b.genres).length) {
    frases.push('They share no genre.');
  }

  const ya = año(a.release_date);
  const yb = año(b.release_date);
  if (frases.length < 4 && ya && yb && Math.abs(ya - yb) >= 2) {
    frases.push(`${ya < yb ? na : nb} came out ${Math.abs(ya - yb)} years earlier.`);
  }

  return frases.slice(0, 4);
}
