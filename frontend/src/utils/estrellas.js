// Puntuar: las estrellas se encienden una tras otra hasta la elegida (o se
// apagan de la ultima hacia atras) y la quinta suelta un destello.
var SALE = 'cubic-bezier(0.16, 1, 0.3, 1)';
var PASO = 65;

function destello(estrella) {
  var ns = 'http://www.w3.org/2000/svg';
  var svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '-24 -24 48 48');
  svg.setAttribute('class', 'destello');
  svg.setAttribute('aria-hidden', 'true');
  var rayos = '';
  for (var i = 0; i < 10; i++) {
    var a = (i * 36 - 90) * Math.PI / 180;
    // los rayos salen entre las puntas de la estrella mas cortos
    var largo = i % 2 ? 4 : 7;
    rayos += '<line x1="' + 13 * Math.cos(a) + '" y1="' + 13 * Math.sin(a)
      + '" x2="' + (13 + largo) * Math.cos(a) + '" y2="' + (13 + largo) * Math.sin(a) + '"/>';
  }
  svg.innerHTML = rayos;
  estrella.appendChild(svg);
  svg.animate([
    { opacity: 0, transform: 'scale(0.45)' },
    { opacity: 1, transform: 'scale(0.95)', offset: 0.35 },
    { opacity: 0, transform: 'scale(1.25)' }
  ], { duration: 620, easing: SALE }).onfinish = function () { svg.remove(); };
}

// Se llama antes de cambiar la nota: el color de partida es el que se ve
export function encenderEstrellas(grupo, antes, despues) {
  if (!grupo || !grupo.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var estrellas = Array.from(grupo.children);
  var estilo = getComputedStyle(grupo);
  var laton = estilo.getPropertyValue('--gd-brass').trim();
  var luz = estilo.getPropertyValue('--gd-ink').trim();

  estrellas.forEach(function (estrella, i) {
    var icono = estrella.querySelector('.pi');
    icono.getAnimations().forEach(function (a) { a.cancel(); });
    var color = getComputedStyle(estrella).color;
    var n = i + 1;

    if (n <= despues) {
      icono.animate([
        { color: color, scale: 1 },
        { color: luz, scale: 1.32, offset: 0.3 },
        { color: laton, scale: 1 }
      ], { duration: 460, delay: i * PASO, easing: 'ease-out', fill: 'backwards' });
    } else if (n <= antes) {
      icono.animate([{ color: laton, scale: 1 }, { scale: 0.8, offset: 0.4 }, { color: estilo.getPropertyValue('--gd-rule-strong').trim(), scale: 1 }],
        { duration: 260, delay: (antes - n) * 40, easing: 'ease-out', fill: 'backwards' });
    }
  });

  if (despues === 5) {
    var ultima = estrellas[4];
    clearTimeout(grupo._destello);
    grupo._destello = setTimeout(function () { destello(ultima); }, 4 * PASO + 110);
  } else {
    clearTimeout(grupo._destello);
  }
}
