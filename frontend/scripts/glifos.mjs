// Genera src/assets/fonts/glifos.woff: la fuente de "jeroglificos" que se ve
// un instante al cambiar de idioma. Sin dependencias: escribe un TrueType a
// mano (trazos rectos y arcos cuadraticos) y lo envuelve en WOFF.
//
//   node scripts/glifos.mjs
//
// Los glifos ocupan U+E000 en adelante (uso privado) y todos avanzan lo mismo
// que una letra media, para que el texto apenas cambie de ancho al cifrarse.
import { writeFileSync, mkdirSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SALIDA = resolve(RAIZ, 'src/assets/fonts/glifos.woff');

const UPM = 1000;
const AVANCE = 540;
const G = 64; // grosor del trazo
// metricas verticales contenidas: un glifo dentro de una linea no debe agrandarla
const ASC = 760;
const DESC = 160;
export const PRIMERO = 0xe000;

// ── primitivas: cada una devuelve contornos [[x, y, enCurva], ...] en sentido horario ──

function horario(c) {
  var area = 0;
  for (var i = 0; i < c.length; i++) {
    var a = c[i], b = c[(i + 1) % c.length];
    area += (b[0] - a[0]) * (b[1] + a[1]);
  }
  return area > 0 ? c : c.slice().reverse();
}

function antihorario(c) {
  return horario(c).slice().reverse();
}

// trazo recto con remates cuadrados (cubre las juntas de las polilineas)
function trazo(x1, y1, x2, y2, g = G) {
  var dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy) || 1;
  var ux = dx / l, uy = dy / l, h = g / 2;
  var ax = x1 - ux * h, ay = y1 - uy * h, bx = x2 + ux * h, by = y2 + uy * h;
  var nx = -uy * h, ny = ux * h;
  return [horario([[ax + nx, ay + ny, 1], [bx + nx, by + ny, 1], [bx - nx, by - ny, 1], [ax - nx, ay - ny, 1]])];
}

function linea(puntos, g = G) {
  var out = [];
  for (var i = 0; i < puntos.length - 1; i++) out.push(...trazo(puntos[i][0], puntos[i][1], puntos[i + 1][0], puntos[i + 1][1], g));
  return out;
}

// circulo con 8 tramos cuadraticos
function circuloPts(cx, cy, rx, ry = rx) {
  var pts = [], k = 1 / Math.cos(Math.PI / 8);
  for (var i = 0; i < 8; i++) {
    var a = (i * Math.PI) / 4, b = a + Math.PI / 8;
    pts.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a), 1]);
    pts.push([cx + rx * k * Math.cos(b), cy + ry * k * Math.sin(b), 0]);
  }
  return pts;
}

function disco(cx, cy, rx, ry = rx) {
  return [horario(circuloPts(cx, cy, rx, ry))];
}

function anillo(cx, cy, rx, ry = rx, g = G) {
  return [horario(circuloPts(cx, cy, rx + g / 2, ry + g / 2)), antihorario(circuloPts(cx, cy, rx - g / 2, ry - g / 2))];
}

function caja(x1, y1, x2, y2) {
  return [horario([[x1, y1, 1], [x1, y2, 1], [x2, y2, 1], [x2, y1, 1]])];
}

function poligono(puntos) {
  return [horario(puntos.map((p) => [p[0], p[1], 1]))];
}

// arco abierto como polilinea gruesa
function arco(cx, cy, rx, ry, desde, hasta, g = G, pasos = 10) {
  var pts = [];
  for (var i = 0; i <= pasos; i++) {
    var a = desde + ((hasta - desde) * i) / pasos;
    pts.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]);
  }
  return linea(pts, g);
}

const PI = Math.PI;

// ── los glifos: abstracciones de signos egipcios, dentro de x 40..500, y -10..700 ──
const GLIFOS = [
  // ojo
  () => [...linea([[50, 380], [170, 470], [370, 470], [490, 380], [370, 300], [170, 300], [50, 380]]), ...disco(270, 385, 62), ...linea([[200, 290], [170, 110]]), ...arco(250, 110, 80, 60, PI, 2 * PI)],
  // anj
  () => [...anillo(270, 540, 95, 120), ...trazo(270, 420, 270, 0), ...trazo(90, 390, 450, 390)],
  // agua
  () => [...linea([[50, 330], [120, 400], [190, 330], [260, 400], [330, 330], [400, 400], [480, 330]], 58)],
  // junco
  () => [...trazo(270, 0, 270, 520), ...linea([[270, 520], [360, 640], [300, 700], [210, 600], [270, 520]], 54)],
  // sol
  () => [...anillo(270, 350, 190), ...disco(270, 350, 52)],
  // pajaro
  () => [...disco(390, 600, 58), ...linea([[360, 560], [300, 420], [120, 300], [400, 250], [300, 420]]), ...linea([[230, 270], [200, 0]]), ...linea([[330, 260], [350, 0]]), ...trazo(440, 620, 500, 600, 50)],
  // figura sentada
  () => [...disco(310, 610, 72), ...linea([[300, 520], [260, 260], [460, 220]]), ...linea([[250, 260], [120, 260], [120, 0]]), ...trazo(300, 420, 450, 470)],
  // serpiente
  () => [...linea([[60, 80], [420, 80], [460, 160], [380, 260], [170, 300], [110, 400], [220, 480], [400, 480]], 58), ...linea([[400, 480], [440, 560]], 50)],
  // brazo
  () => [...linea([[60, 300], [380, 300], [480, 360]]), ...linea([[480, 360], [430, 430]]), ...trazo(60, 300, 60, 380)],
  // pan
  () => [...poligono([[60, 160], [480, 160], [470, 250], [430, 320], [360, 370], [270, 390], [180, 370], [110, 320], [70, 250]])],
  // pilar djed
  () => [...trazo(270, 0, 270, 650), ...trazo(110, 600, 430, 600), ...trazo(110, 480, 430, 480), ...trazo(110, 360, 430, 360), ...trazo(170, 0, 370, 0)],
  // boca
  () => [...disco(270, 330, 220, 90)],
  // casa
  () => [...linea([[90, 80], [90, 560], [450, 560], [450, 80]]), ...trazo(200, 80, 90, 80), ...trazo(450, 80, 340, 80)],
  // cesta
  () => [...arco(270, 300, 210, 190, PI, 2 * PI), ...trazo(60, 300, 480, 300)],
  // cetro was
  () => [...trazo(270, 60, 270, 600), ...linea([[270, 600], [360, 680], [420, 620]]), ...linea([[200, 0], [270, 60], [340, 0]])],
  // loto
  () => [...trazo(270, 0, 270, 300), ...linea([[270, 300], [140, 560]]), ...linea([[270, 300], [270, 660]]), ...linea([[270, 300], [400, 560]]), ...trazo(150, 300, 390, 300)],
  // anillo shen
  () => [...anillo(270, 430, 170), ...trazo(70, 230, 470, 230), ...trazo(270, 260, 270, 230)],
  // cartucho
  () => [...anillo(270, 350, 160, 320), ...trazo(110, 20, 430, 20)],
  // flecha
  () => [...poligono([[270, 680], [460, 380], [330, 380], [330, 0], [210, 0], [210, 380], [80, 380]])],
  // escalera
  () => [...linea([[60, 60], [60, 220], [200, 220], [200, 380], [340, 380], [340, 540], [480, 540]])],
  // piernas
  () => [...linea([[120, 30], [270, 600], [420, 30]]), ...trazo(60, 30, 140, 30), ...trazo(400, 30, 490, 30)],
  // estrella
  () => [...trazo(270, 350, 270, 660), ...trazo(270, 350, 100, 80), ...trazo(270, 350, 440, 80), ...trazo(270, 350, 70, 460), ...trazo(270, 350, 470, 460)],
  // plural
  () => [...trazo(120, 100, 120, 500), ...trazo(270, 100, 270, 500), ...trazo(420, 100, 420, 500)],
  // peine
  () => [...trazo(70, 500, 470, 500), ...trazo(110, 500, 110, 200), ...trazo(203, 500, 203, 200), ...trazo(296, 500, 296, 200), ...trazo(390, 500, 390, 200)],
  // escarabajo
  () => [...disco(270, 300, 120, 170), ...disco(270, 520, 70), ...linea([[150, 380], [60, 470]]), ...linea([[390, 380], [480, 470]]), ...linea([[150, 220], [60, 120]]), ...linea([[390, 220], [480, 120]])],
  // zigzag
  () => [...linea([[200, 0], [340, 170], [200, 340], [340, 510], [200, 680]], 58)],
  // montana
  () => [...arco(160, 100, 110, 260, 0, PI), ...arco(380, 100, 110, 260, 0, PI), ...trazo(50, 100, 490, 100)],
  // cuerda
  () => [...anillo(270, 520, 110, 100), ...linea([[200, 440], [140, 0]]), ...linea([[340, 440], [400, 0]])],
];

// ── TrueType ──

function glifoBinario(contornos) {
  if (!contornos.length) return Buffer.alloc(0);
  var pts = [], fines = [];
  contornos.forEach((c) => { c.forEach((p) => pts.push([Math.round(p[0]), Math.round(p[1]), p[2]])); fines.push(pts.length - 1); });
  var xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  var caja4 = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  var b = Buffer.alloc(10 + 2 * fines.length + 2 + pts.length * 5);
  var o = 0;
  b.writeInt16BE(fines.length, o); o += 2;
  caja4.forEach((v) => { b.writeInt16BE(v, o); o += 2; });
  fines.forEach((v) => { b.writeUInt16BE(v, o); o += 2; });
  b.writeUInt16BE(0, o); o += 2; // sin instrucciones
  pts.forEach((p) => { b.writeUInt8(p[2] ? 1 : 0, o); o += 1; });
  var px = 0, py = 0;
  pts.forEach((p) => { b.writeInt16BE(p[0] - px, o); px = p[0]; o += 2; });
  pts.forEach((p) => { b.writeInt16BE(p[1] - py, o); py = p[1]; o += 2; });
  return { datos: b.subarray(0, o), caja: caja4, puntos: pts.length, contornos: fines.length };
}

function suma(buf) {
  var s = 0, p = Buffer.concat([buf, Buffer.alloc((4 - (buf.length % 4)) % 4)]);
  for (var i = 0; i < p.length; i += 4) s = (s + p.readUInt32BE(i)) >>> 0;
  return s;
}

function relleno4(buf) {
  return Buffer.concat([buf, Buffer.alloc((4 - (buf.length % 4)) % 4)]);
}

function construir() {
  var glifos = [{ datos: Buffer.alloc(0), caja: [0, 0, 0, 0], puntos: 0, contornos: 0 }];
  GLIFOS.forEach((f) => glifos.push(glifoBinario(f())));
  var n = glifos.length;

  var glyf = [], loca = Buffer.alloc((n + 1) * 4), off = 0;
  glifos.forEach((g, i) => { loca.writeUInt32BE(off, i * 4); var d = relleno4(g.datos); glyf.push(d); off += d.length; });
  loca.writeUInt32BE(off, n * 4);
  glyf = Buffer.concat(glyf);

  var dibujados = glifos.slice(1);
  var xMin = Math.min(...dibujados.map((g) => g.caja[0])), yMin = Math.min(...dibujados.map((g) => g.caja[1]));
  var xMax = Math.max(...dibujados.map((g) => g.caja[2])), yMax = Math.max(...dibujados.map((g) => g.caja[3]));

  var head = Buffer.alloc(54);
  head.writeUInt32BE(0x00010000, 0); head.writeUInt32BE(0x00010000, 4);
  head.writeUInt32BE(0, 8); head.writeUInt32BE(0x5f0f3cf5, 12);
  head.writeUInt16BE(0x000b, 16); head.writeUInt16BE(UPM, 18);
  // fechas a cero (1904): no importan
  head.writeInt16BE(xMin, 36); head.writeInt16BE(yMin, 38); head.writeInt16BE(xMax, 40); head.writeInt16BE(yMax, 42);
  head.writeUInt16BE(0, 44); head.writeUInt16BE(8, 46); head.writeInt16BE(2, 48);
  head.writeInt16BE(1, 50); head.writeInt16BE(0, 52);

  var hhea = Buffer.alloc(36);
  hhea.writeUInt32BE(0x00010000, 0); hhea.writeInt16BE(ASC, 4); hhea.writeInt16BE(-DESC, 6); hhea.writeInt16BE(0, 8);
  hhea.writeUInt16BE(AVANCE, 10); hhea.writeInt16BE(xMin, 12); hhea.writeInt16BE(AVANCE - xMax, 14); hhea.writeInt16BE(xMax, 16);
  hhea.writeInt16BE(1, 18); hhea.writeUInt16BE(n, 34);

  var maxp = Buffer.alloc(32);
  maxp.writeUInt32BE(0x00010000, 0); maxp.writeUInt16BE(n, 4);
  maxp.writeUInt16BE(Math.max(...glifos.map((g) => g.puntos)), 6);
  maxp.writeUInt16BE(Math.max(...glifos.map((g) => g.contornos)), 8);
  maxp.writeUInt16BE(2, 14);

  var hmtx = Buffer.alloc(n * 4);
  glifos.forEach((g, i) => { hmtx.writeUInt16BE(AVANCE, i * 4); hmtx.writeInt16BE(g.caja[0], i * 4 + 2); });

  // cmap formato 4: un tramo E000.. y el final FFFF
  var ultimo = PRIMERO + n - 2;
  var segs = 2, cmap4 = Buffer.alloc(16 + segs * 8);
  cmap4.writeUInt16BE(4, 0); cmap4.writeUInt16BE(cmap4.length, 2); cmap4.writeUInt16BE(0, 4);
  cmap4.writeUInt16BE(segs * 2, 6); cmap4.writeUInt16BE(4, 8); cmap4.writeUInt16BE(1, 10); cmap4.writeUInt16BE(0, 12);
  var o = 14;
  cmap4.writeUInt16BE(ultimo, o); cmap4.writeUInt16BE(0xffff, o + 2); o += 4;
  o += 2; // reservado
  cmap4.writeUInt16BE(PRIMERO, o); cmap4.writeUInt16BE(0xffff, o + 2); o += 4;
  cmap4.writeUInt16BE((1 - PRIMERO) & 0xffff, o); cmap4.writeUInt16BE(1, o + 2); o += 4;
  cmap4.writeUInt16BE(0, o); cmap4.writeUInt16BE(0, o + 2);
  var cmap = Buffer.concat([Buffer.from([0, 0, 0, 1, 0, 3, 0, 1, 0, 0, 0, 12]), cmap4]);

  var nombres = { 1: 'GR Glifos', 2: 'Regular', 3: 'GR Glifos Regular', 4: 'GR Glifos', 5: 'Version 1.0', 6: 'GRGlifos-Regular' };
  var ids = Object.keys(nombres).map(Number);
  var cadenas = ids.map((id) => Buffer.from(nombres[id], 'utf16le').swap16());
  var name = Buffer.alloc(6 + ids.length * 12);
  name.writeUInt16BE(0, 0); name.writeUInt16BE(ids.length, 2); name.writeUInt16BE(name.length, 4);
  var desp = 0;
  ids.forEach((id, i) => {
    var r = 6 + i * 12;
    name.writeUInt16BE(3, r); name.writeUInt16BE(1, r + 2); name.writeUInt16BE(0x0409, r + 4);
    name.writeUInt16BE(id, r + 6); name.writeUInt16BE(cadenas[i].length, r + 8); name.writeUInt16BE(desp, r + 10);
    desp += cadenas[i].length;
  });
  name = Buffer.concat([name, ...cadenas]);

  var os2 = Buffer.alloc(96);
  os2.writeUInt16BE(4, 0); os2.writeInt16BE(AVANCE, 2); os2.writeUInt16BE(400, 4); os2.writeUInt16BE(5, 6);
  os2.writeUInt16BE(0, 8);
  [650, 600, 0, 75, 650, 600, 0, 350, 50, 250].forEach((v, i) => os2.writeInt16BE(v, 10 + i * 2));
  // ulUnicodeRange: bit 60 (uso privado)
  os2.writeUInt32BE(1 << (60 - 32), 46);
  os2.write('NONE', 58, 'latin1');
  os2.writeUInt16BE(0x0040, 62); os2.writeUInt16BE(PRIMERO, 64); os2.writeUInt16BE(ultimo, 66);
  os2.writeInt16BE(ASC, 68); os2.writeInt16BE(-DESC, 70); os2.writeInt16BE(0, 72);
  os2.writeUInt16BE(ASC, 74); os2.writeUInt16BE(DESC, 76);
  os2.writeUInt32BE(1, 78);
  os2.writeInt16BE(480, 86); os2.writeInt16BE(650, 88); os2.writeUInt16BE(0, 90); os2.writeUInt16BE(0x20, 92); os2.writeUInt16BE(0, 94);

  var post = Buffer.alloc(32);
  post.writeUInt32BE(0x00030000, 0); post.writeInt16BE(-100, 8); post.writeInt16BE(50, 10);

  var tablas = { 'OS/2': os2, cmap, glyf, head, hhea, hmtx, loca, maxp, name, post };
  return { tablas, n };
}

function ttf({ tablas }) {
  var tags = Object.keys(tablas).sort();
  var num = tags.length, pot = 1, sel = 0;
  while (pot * 2 <= num) { pot *= 2; sel++; }
  var cab = Buffer.alloc(12 + num * 16);
  cab.writeUInt32BE(0x00010000, 0); cab.writeUInt16BE(num, 4); cab.writeUInt16BE(pot * 16, 6); cab.writeUInt16BE(sel, 8); cab.writeUInt16BE(num * 16 - pot * 16, 10);
  var off = cab.length, cuerpos = [];
  tags.forEach((tag, i) => {
    var t = tablas[tag], r = 12 + i * 16;
    cab.write(tag, r, 'latin1'); cab.writeUInt32BE(suma(t), r + 4); cab.writeUInt32BE(off, r + 8); cab.writeUInt32BE(t.length, r + 12);
    cuerpos.push(relleno4(t)); off += relleno4(t).length;
  });
  var fuente = Buffer.concat([cab, ...cuerpos]);
  var ajuste = (0xb1b0afba - suma(fuente)) >>> 0;
  tablas.head.writeUInt32BE(ajuste, 8);
  return ajuste;
}

function woff({ tablas }) {
  var tags = Object.keys(tablas).sort();
  var num = tags.length, dir = Buffer.alloc(num * 20), cuerpos = [], off = 44 + num * 20, totalSfnt = 12 + num * 16;
  tags.forEach((tag, i) => {
    var t = tablas[tag], z = deflateSync(t, { level: 9 }), d = z.length < t.length ? z : t, r = i * 20;
    // la suma de head se calcula con checkSumAdjustment a cero, como en el TrueType
    var paraSuma = tag === 'head' ? Buffer.concat([t.subarray(0, 8), Buffer.alloc(4), t.subarray(12)]) : t;
    dir.write(tag, r, 'latin1'); dir.writeUInt32BE(off, r + 4); dir.writeUInt32BE(d.length, r + 8); dir.writeUInt32BE(t.length, r + 12); dir.writeUInt32BE(suma(paraSuma), r + 16);
    cuerpos.push(relleno4(d)); off += relleno4(d).length; totalSfnt += relleno4(t).length;
  });
  var cab = Buffer.alloc(44);
  cab.write('wOFF', 0, 'latin1'); cab.writeUInt32BE(0x00010000, 4); cab.writeUInt32BE(off, 8); cab.writeUInt16BE(num, 12);
  cab.writeUInt32BE(totalSfnt, 16); cab.writeUInt16BE(1, 20);
  return Buffer.concat([cab, dir, ...cuerpos]);
}

const fuente = construir();
ttf(fuente);
const datos = woff(fuente);
mkdirSync(dirname(SALIDA), { recursive: true });
writeFileSync(SALIDA, datos);
console.log('glifos: ' + (fuente.n - 1) + ' signos, U+' + PRIMERO.toString(16).toUpperCase() + '-U+' + (PRIMERO + fuente.n - 2).toString(16).toUpperCase() + ', ' + datos.length + ' bytes -> ' + SALIDA);
