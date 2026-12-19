// Lluvia de confeti de papel en un canvas a pantalla completa. Cada pieza
// cae desde arriba con vaiven y "da la vuelta" (escala en Y por el coseno),
// que es lo que la hace parecer papel y no puntos. Devuelve una funcion
// para pararla antes de tiempo.

const COLORES = ['#2F6B45', '#4E9A6A', '#8CCBA0', '#C9A466', '#E4CF9F', '#EDE7DD'];

export function lanzarConfeti(canvas, { cantidad = 160, duracion = 4200 } = {}) {
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const ancho = window.innerWidth;
  const alto = window.innerHeight;
  canvas.width = ancho * dpr;
  canvas.height = alto * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const piezas = Array.from({ length: cantidad }, (_, i) => ({
    x: Math.random() * ancho,
    y: -12 - Math.random() * alto * 0.7,
    w: 7 + Math.random() * 6,
    h: 4 + Math.random() * 4,
    vx: (Math.random() - 0.5) * 1.4,
    vy: 1.5 + Math.random() * 2.5,
    giro: Math.random() * Math.PI * 2,
    vgiro: (Math.random() - 0.5) * 0.16,
    vuelta: Math.random() * Math.PI * 2,
    vvuelta: 0.06 + Math.random() * 0.1,
    vaiven: Math.random() * Math.PI * 2,
    color: COLORES[i % COLORES.length],
  }));

  let inicio = null;
  let anterior = null;
  let id = 0;
  let parado = false;

  function cuadro(t) {
    if (parado) return;
    if (inicio === null) { inicio = t; anterior = t; }
    // velocidades pensadas para 60 fps; se escalan si la pantalla va a otro ritmo
    const k = Math.min((t - anterior) / 16.67, 3);
    anterior = t;
    const pasado = t - inicio;
    const alfa = pasado > duracion - 900 ? Math.max(0, (duracion - pasado) / 900) : 1;

    ctx.clearRect(0, 0, ancho, alto);
    let vivas = 0;
    for (const p of piezas) {
      p.vy = Math.min(p.vy + 0.045 * k, 4.6);
      p.vaiven += 0.035 * k;
      p.x += (p.vx + Math.sin(p.vaiven) * 0.7) * k;
      p.y += p.vy * k;
      p.giro += p.vgiro * k;
      p.vuelta += p.vvuelta * k;
      if (p.y > alto + 24) continue;
      vivas++;
      const cara = Math.cos(p.vuelta);
      ctx.save();
      // el reverso del papel, mas oscuro
      ctx.globalAlpha = alfa * (0.55 + 0.45 * Math.abs(cara));
      ctx.translate(p.x, p.y);
      ctx.rotate(p.giro);
      ctx.scale(1, cara);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }

    if (vivas && pasado < duracion) {
      id = requestAnimationFrame(cuadro);
    } else {
      ctx.clearRect(0, 0, ancho, alto);
    }
  }

  id = requestAnimationFrame(cuadro);

  return function detener() {
    parado = true;
    cancelAnimationFrame(id);
    ctx.clearRect(0, 0, ancho, alto);
  };
}
