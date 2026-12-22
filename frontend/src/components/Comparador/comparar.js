import { t, numero, fecha, datoRawg, idioma } from '../../i18n';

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

const entero = (v) => numero(Math.round(v));
const decimales = (n) => (v) => numero(v, { minimumFractionDigits: n, maximumFractionDigits: n });

// sentido: 'mayor' resalta al que tiene mas; 'neutro' no juzga (que un juego
// dure mas no lo hace mejor)
const METRICAS = [
// etiqueta y unidad son claves de comparar.metrica (o texto tal cual)
  { clave: 'metacritic', etiqueta: 'Metacritic', max: 100, sentido: 'mayor', valor: (j) => positivo(j.metacritic), formato: entero },
  { clave: 'rawg', etiqueta: 'rawg', unidad: 'sobre5', max: 5, sentido: 'mayor', valor: (j) => positivo(j.rating), formato: decimales(2) },
  { clave: 'gamerank', etiqueta: 'gamerank', unidad: 'sobre5', max: 5, sentido: 'mayor', valor: (j, extra) => positivo(extra.media), formato: decimales(1) },
  { clave: 'exceptional', etiqueta: 'excepcional', max: 100, sentido: 'mayor', valor: porcentajeExcepcional, formato: (v) => t('comparar.metrica.pct', { n: entero(v) }) },
  { clave: 'finish', etiqueta: 'terminan', unidad: 'terminanUnidad', max: 100, sentido: 'mayor', valor: (j) => (j.players ? j.players.finish_rate : null), formato: (v) => t('comparar.metrica.pct', { n: numero(v) }) },
  { clave: 'playtime', etiqueta: 'horas', max: null, sentido: 'neutro', valor: (j) => positivo(j.playtime), formato: (v) => t('comparar.metrica.h', { n: numero(v) }) },
  { clave: 'tracked', etiqueta: 'seguido', unidad: 'jugadores', max: null, sentido: 'neutro', valor: (j) => positivo(jugadoresRawg(j)), formato: entero },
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
      etiqueta: m.etiqueta === 'Metacritic' ? m.etiqueta : t('comparar.metrica.' + m.etiqueta),
      unidad: m.unidad ? t('comparar.metrica.' + m.unidad) : '',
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

function generosDe(juego) {
  return nombres(juego.genres).map((n) => datoRawg('generos', n));
}

// en una frase en espanol los generos van en minuscula: juegos de accion
function enFrase(n) {
  return idioma.actual === 'es' ? n.toLowerCase() : n;
}

function comunes(listaA, listaB) {
  const deB = new Set(listaB.map((n) => n.toLowerCase()));
  return listaA.filter((n) => deB.has(n.toLowerCase()));
}

function año(fecha) {
  return fecha ? Number(String(fecha).slice(0, 4)) : null;
}

function formatoFecha(valor) {
  if (!valor) return null;
  const d = new Date(valor + 'T00:00:00');
  return isNaN(d) ? valor : fecha(d, { year: 'numeric', month: 'short', day: 'numeric' });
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
    filas.push({ clave: 'released', etiqueta: t('comparar.fila.salida'), a: fa ? [{ texto: fa }] : [], b: fb ? [{ texto: fb }] : [], compartidos: 0 });
  }
  lista('studio', t('comparar.fila.estudio'), nombres(a.developers), nombres(b.developers));
  lista('publisher', t('comparar.fila.editora'), nombres(a.publishers), nombres(b.publishers));
  lista('genres', t('comparar.fila.generos'), generosDe(a), generosDe(b));
  lista('platforms', t('comparar.fila.plataformas'), nombres(a.platforms), nombres(b.platforms));
  const ea = a.age_rating ? ['ESRB ' + datoRawg('esrb', a.age_rating)] : [];
  const eb = b.age_rating ? ['ESRB ' + datoRawg('esrb', b.age_rating)] : [];
  lista('age', t('comparar.fila.edad'), ea, eb);
  return filas;
}

function listaEnFrase(items) {
  if (items.length <= 1) return items.join('');
  return items.slice(0, -1).join(', ') + t('comparar.y') + items[items.length - 1];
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
    if (Math.abs(d) >= 3) frases.push(t('comparar.frase.criticaPrefiere', { nombre: d > 0 ? na : nb, max: Math.max(ma, mb), min: Math.min(ma, mb) }));
    else if (d === 0) frases.push(t('comparar.frase.criticaIgual', { n: ma }));
    else frases.push(t('comparar.frase.criticaDistancia', { n: Math.abs(d) }));
  } else {
    const ra = positivo(a.rating);
    const rb = positivo(b.rating);
    if (ra && rb && Math.abs(ra - rb) >= 0.2) {
      frases.push(t('comparar.frase.rawgPrefiere', { nombre: ra > rb ? na : nb, max: decimales(2)(Math.max(ra, rb)), min: decimales(2)(Math.min(ra, rb)) }));
    }
  }

  const ga = positivo((extraA || {}).media);
  const gb = positivo((extraB || {}).media);
  if (ga && gb && Math.abs(ga - gb) >= 0.5) {
    frases.push(t('comparar.frase.gameRank', { nombre: ga > gb ? na : nb }));
  }

  const fa = a.players ? a.players.finish_rate : null;
  const fb = b.players ? b.players.finish_rate : null;
  if (fa != null && fb != null && Math.abs(fa - fb) >= 8) {
    frases.push(t('comparar.frase.terminan', { nombre: fa > fb ? na : nb, max: numero(Math.max(fa, fb)), min: numero(Math.min(fa, fb)) }));
  }

  const ha = positivo(a.playtime);
  const hb = positivo(b.playtime);
  if (ha && hb && Math.max(ha, hb) / Math.min(ha, hb) >= 1.5) {
    frases.push(t('comparar.frase.largo', { nombre: ha > hb ? na : nb, max: numero(Math.max(ha, hb)), min: numero(Math.min(ha, hb)) }));
  }

  const estudios = comunes(nombres(a.developers), nombres(b.developers));
  const generos = comunes(generosDe(a), generosDe(b)).map(enFrase);
  const plataformas = comunes(nombres(a.platforms), nombres(b.platforms));
  if (estudios.length) {
    frases.push(t('comparar.frase.estudio', { lista: listaEnFrase(estudios) }));
  } else if (generos.length) {
    const lista = listaEnFrase(generos.slice(0, 3));
    frases.push(plataformas.length
      ? t('comparar.frase.generosPlataformas', { lista, n: plataformas.length })
      : t('comparar.frase.generos', { lista }));
  } else if (nombres(a.genres).length && nombres(b.genres).length) {
    frases.push(t('comparar.frase.sinGenero'));
  }

  const ya = año(a.release_date);
  const yb = año(b.release_date);
  if (frases.length < 4 && ya && yb && Math.abs(ya - yb) >= 2) {
    frases.push(t('comparar.frase.antes', { nombre: ya < yb ? na : nb, n: Math.abs(ya - yb) }));
  }

  return frases.slice(0, 4);
}
