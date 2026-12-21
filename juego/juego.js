// Lucas's Monster School — juego para tablet, funciona sin internet.
"use strict";
const $ = id => document.getElementById(id);
const cv = $("c");
let ctx = cv.getContext("2d");
let W = 0, H = 0, DPR = 1, TS = 48;
function medir() {
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  W = innerWidth; H = innerHeight;
  cv.width = W * DPR; cv.height = H * DPR;
  cv.style.width = W + "px"; cv.style.height = H + "px";
  TS = Math.max(40, Math.floor(Math.min(H, W * .75) / 9.5));
}
addEventListener("resize", medir); medir();

// ---------- utilidades ----------
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const elegir = a => a[Math.floor(Math.random() * a.length)];
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const LS = {
  get: (k, d) => { try { const v = localStorage.getItem("lms_" + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set: (k, v) => { try { localStorage.setItem("lms_" + k, JSON.stringify(v)); } catch (e) {} },
};

// ---------- sonido (se genera, no hace falta internet) ----------
let AC = null, sonido = LS.get("sonido", true);
function bip(f, dur = .12, tipo = "sine", vol = .15, cuando = 0) {
  if (!sonido) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const t = AC.currentTime + cuando, o = AC.createOscillator(), g = AC.createGain();
    o.type = tipo; o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g).connect(AC.destination); o.start(t); o.stop(t + dur + .02);
  } catch (e) {}
}
const SON = {
  bien: () => [523, 659, 784, 1046].forEach((f, i) => bip(f, .18, "triangle", .18, i * .09)),
  mal: () => { bip(220, .25, "sawtooth", .08); bip(170, .35, "sawtooth", .08, .2); },
  golpe: () => { bip(140, .3, "square", .12); bip(90, .4, "square", .1, .12); },
  premio: () => [784, 988, 1175, 1568].forEach((f, i) => bip(f, .14, "sine", .15, i * .07)),
  ascensor: () => [392, 523, 659, 784, 1046].forEach((f, i) => bip(f, .22, "triangle", .15, i * .12)),
  paso: () => bip(rnd(300, 360), .03, "sine", .02),
  apagon: () => { bip(300, .15, "sawtooth", .08); bip(200, .2, "sawtooth", .08, .15); bip(110, .5, "sawtooth", .08, .3); },
  alarma: () => { bip(880, .1, "square", .05); bip(660, .1, "square", .05, .12); },
};

// ---------- mapa del piso ----------
const MW = 34, MH = 22;
let mapa, salas, pizarras, ascensor, premiosSuelo, cintas = [], tema;
const TEMAS = [
  { suelo: "#fef3c7", suelo2: "#fde68a", pared: "#7c2d12", frente: "#9a3412" },
  { suelo: "#dbeafe", suelo2: "#bfdbfe", pared: "#1e3a8a", frente: "#1d4ed8" },
  { suelo: "#dcfce7", suelo2: "#bbf7d0", pared: "#14532d", frente: "#15803d" },
  { suelo: "#fce7f3", suelo2: "#fbcfe8", pared: "#831843", frente: "#be185d" },
  { suelo: "#ede9fe", suelo2: "#ddd6fe", pared: "#3b0764", frente: "#6d28d9" },
  { suelo: "#e0f2fe", suelo2: "#bae6fd", pared: "#0c4a6e", frente: "#0369a1" },
  { suelo: "#ffedd5", suelo2: "#fed7aa", pared: "#431407", frente: "#c2410c" },
  { suelo: "#f1f5f9", suelo2: "#e2e8f0", pared: "#1e293b", frente: "#475569" },
  { suelo: "#ecfccb", suelo2: "#d9f99d", pared: "#1a2e05", frente: "#4d7c0f" },
  { suelo: "#fee2e2", suelo2: "#fecaca", pared: "#2a0a0a", frente: "#7f1d1d" },
];
const libreT = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH && mapa[y][x] === 1;

// 4 retos en los pisos 1-3, 5 en 4-6, 6 en 7-9, 7 en el 10
const numRetos = () => 4 + Math.floor((piso - 1) / 3);
function generarPiso() {
  for (let intento = 0; intento < 50; intento++) {
    mapa = Array.from({ length: MH }, () => new Array(MW).fill(0));
    salas = [];
    for (let t = 0; t < 400 && salas.length < 10; t++) {
      const w = rnd(5, 8), h = rnd(4, 6), x = rnd(1, MW - w - 1), y = rnd(1, MH - h - 1);
      if (salas.some(s => x < s.x + s.w + 2 && x + w + 2 > s.x && y < s.y + s.h + 2 && y + h + 2 > s.y)) continue;
      salas.push({ x, y, w, h, cx: x + (w >> 1), cy: y + (h >> 1) });
    }
    if (salas.length < 8) continue;
    salas.forEach(s => { for (let j = s.y; j < s.y + s.h; j++) for (let i = s.x; i < s.x + s.w; i++) mapa[j][i] = 1; });
    salas.sort((a, b) => a.cx - b.cx);
    const pasillo = (a, b) => {
      let x = a.cx, y = a.cy;
      const horiz = Math.random() < .5;
      const pinta = (x, y) => { for (let d = 0; d < 2; d++) { if (y + d < MH - 1) mapa[y + d][x] = 1; if (x + d < MW - 1) mapa[y][x + d] = 1; } };
      if (horiz) { while (x !== b.cx) { pinta(x, y); x += Math.sign(b.cx - x); } while (y !== b.cy) { pinta(x, y); y += Math.sign(b.cy - y); } }
      else { while (y !== b.cy) { pinta(x, y); y += Math.sign(b.cy - y); } while (x !== b.cx) { pinta(x, y); x += Math.sign(b.cx - x); } }
    };
    for (let i = 1; i < salas.length; i++) pasillo(salas[i - 1], salas[i]);
    // caminos extra para poder dar la vuelta y escapar
    for (let k = 0; k < 4; k++) { const a = elegir(salas), b = elegir(salas); if (a !== b) pasillo(a, b); }
    // bordes siempre pared
    for (let i = 0; i < MW; i++) { mapa[0][i] = 0; mapa[MH - 1][i] = 0; }
    for (let j = 0; j < MH; j++) { mapa[j][0] = 0; mapa[j][MW - 1] = 0; }
    // se sale del ascensor (sala de la izquierda) y hay que volver a él con los retos hechos
    const inicio = salas[0];
    ascensor = { x: inicio.cx + .5, y: inicio.y + .5, abierto: false, tx: inicio.cx, ty: inicio.y };
    const n = numRetos();
    const resto = salas.slice(1).sort(() => Math.random() - .5);
    const asigs = Object.keys(ASIGNATURAS).sort(() => Math.random() - .5).slice(0, n);
    pizarras = [];
    for (let i = 0; i < n; i++) {
      const s = resto[i % resto.length];
      let tx, ty, t = 0;
      do { tx = s.x + rnd(1, s.w - 2); ty = s.y + rnd(1, s.h - 2); } while (t++ < 30 && pizarras.some(p => Math.abs(p.x - tx - .5) < 2 && Math.abs(p.y - ty - .5) < 2));
      pizarras.push({ x: tx + .5, y: ty + .5, asig: asigs[i], hecha: false, espera: 0, encima: 0 });
    }
    premiosSuelo = [];
    const nPremios = 2 + (piso >= 5 ? 1 : 0);
    for (let k = 0; k < nPremios; k++) {
      const s = elegir(resto.slice(4).concat(resto.slice(0, 4)));
      premiosSuelo.push({ x: s.x + rnd(0, s.w - 1) + .5, y: s.y + rnd(0, s.h - 1) + .5, f: Math.random() * 6 });
    }
    // cintas de casete con dinero (valen 5 o 10 monedas)
    cintas = [];
    const nCintas = 3 + (piso >= 5 ? 1 : 0);
    for (let k = 0; k < nCintas; k++) {
      const s = elegir(resto);
      let cx = s.x + rnd(0, s.w - 1) + .5, cy = s.y + rnd(0, s.h - 1) + .5;
      cintas.push({ x: cx, y: cy, valor: Math.random() < .6 ? 5 : 10, f: Math.random() * 6 });
    }
    tema = TEMAS[(piso - 1) % TEMAS.length];
    return inicio;
  }
}

// distancias por pasillos desde una casilla
function bfs(sx, sy, max = 9999) {
  const d = Array.from({ length: MH }, () => new Array(MW).fill(Infinity));
  if (!libreT(sx, sy)) return d;
  const cola = [[sx, sy]]; d[sy][sx] = 0;
  for (let q = 0; q < cola.length; q++) {
    const [x, y] = cola[q], n = d[y][x] + 1;
    if (n > max) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const X = x + dx, Y = y + dy;
      if (libreT(X, Y) && d[Y][X] > n) { d[Y][X] = n; cola.push([X, Y]); }
    }
  }
  return d;
}
// siguiente casilla para ir de (x,y) hacia (gx,gy)
function siguientePaso(x, y, gx, gy) {
  const d = bfs(gx, gy);
  let mejor = null, md = d[y] ? d[y][x] : Infinity;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const X = x + dx, Y = y + dy;
    if (libreT(X, Y) && d[Y][X] < md) { md = d[Y][X]; mejor = [X, Y]; }
  }
  return mejor;
}
function casillaLibreAleatoria() {
  for (;;) { const x = rnd(1, MW - 2), y = rnd(1, MH - 2); if (libreT(x, y)) return [x, y]; }
}

// ---------- personajes ----------
const PERSONAJES = [
  { nombre: "Tele", tipo: "tele" },
  { nombre: "Lazo", tipo: "regalo" },
  { nombre: "Fresi", tipo: "fresa" },
  { nombre: "Marga", tipo: "margarita" },
  { nombre: "Rolli", tipo: "brazo" },
  { nombre: "Bola", tipo: "chicle" },
  { nombre: "Luna", tipo: "luna" },
  { nombre: "Estira", tipo: "cubo" },
];
// nombres que el niño les pone a cada personaje (se guardan en el aparato)
function nombres() {
  let n = LS.get("nombres", null);
  if (!n || typeof n !== "object") { n = {}; const viejo = LS.get("nombre", ""); if (viejo) n[LS.get("tipo", "tele")] = viejo; LS.set("nombres", n); }
  return n;
}
function nombreDe(tipo) { const n = nombres()[tipo]; return (n && String(n).trim()) || (PERSONAJES.find(p => p.tipo === tipo) || { nombre: "Muñeco" }).nombre; }
function ponerNombre(tipo, txt) { const n = nombres(); n[tipo] = txt.trim().slice(0, 14); LS.set("nombres", n); }
let compis = null;
let apagon = { nivel: 0, activo: false, fin: 0, siguiente: 0 };
// cuántas vidas quita un toque de un malo normal (Margarita Marchita las quita todas)
const QUITA = 1;
const MONSTRUOS = {
  borron: { nombre: "Regalo Trampa", cara: "regalo", vel: 2.2, vista: 5, tam: 1 },
  chicle: { nombre: "Chicle Pegajoso", cara: "chicle", vel: 1.9, vista: 7.5, tam: 1 },
  rayajo: { nombre: "Rollo Malo", cara: "brazo", vel: 2.9, vista: 4, tam: .95 },
  pelusa: { nombre: "Luna Negra", cara: "luna", vel: 2.5, vista: 5.5, tam: 1 },
  cubo:   { nombre: "Cubo Oscuro", cara: "cubo", vel: 2.4, vista: 6, tam: 1 },
  tele:   { nombre: "Tele Rota", cara: "tele", vel: 2.4, vista: 6.5, tam: 1.05, alto: .16 },
  fresa:  { nombre: "Fresa Podrida", cara: "fresa", vel: 2.5, vista: 6, tam: 1.05, alto: .16 },
  flor:   { nombre: "Margarita Marchita", cara: "margarita", vel: 2.3, vista: 6.5, tam: 1.1, alto: .18, garras: true, quitaTodo: true },
};
const PISOS = [
  null,
  { n: 2, tipos: ["borron"], jefes: [] },
  { n: 2, tipos: ["borron", "chicle"], jefes: [] },
  { n: 3, tipos: ["borron", "chicle", "rayajo"], jefes: [] },
  { n: 3, tipos: ["borron", "chicle", "rayajo"], jefes: ["tele"] },
  { n: 4, tipos: ["borron", "chicle", "rayajo", "pelusa"], jefes: ["fresa"] },
  { n: 4, tipos: ["borron", "chicle", "rayajo", "pelusa"], jefes: ["flor"] },
  { n: 4, tipos: ["chicle", "rayajo", "pelusa", "cubo"], jefes: ["tele", "fresa"] },
  { n: 5, tipos: ["chicle", "rayajo", "pelusa", "cubo"], jefes: ["flor"] },
  { n: 5, tipos: ["rayajo", "pelusa", "borron", "cubo"], jefes: ["fresa", "flor"] },
  { n: 6, tipos: ["rayajo", "pelusa", "chicle", "borron", "cubo"], jefes: ["tele", "fresa", "flor"] },
];

let piso = 1, heroe, amigos, monstruos, retosHechos, estado = "portada", reloj = 0, inicioPiso = 0, retoActual = null, ultimoAviso = 0;

function nuevoHeroe() {
  return { x: 0, y: 0, vidas: 3, energia: 100, energiaMax: 100, efectos: { vel: 0, sig: 0, inv: 0 }, invul: 0, dir: 1, andando: false, fase: 0, nombre: nombreDe(tiposValido()), tipo: tiposValido() };
}
function tiposValido() { const t = LS.get("tipo", "tele"); return PERSONAJES.some(p => p.tipo === t) ? t : "tele"; }
function elegirCompis() {
  // 3 compañeros al azar entre los que no eres tú (los mismos durante toda la partida)
  const otros = PERSONAJES.filter(a => a.tipo !== heroe.tipo).sort(() => Math.random() - .5);
  compis = otros.slice(0, 3).map(a => a.tipo);
}
function nuevoAmigo(tipo, x, y) { return { tipo, nombre: nombreDe(tipo), x, y, vidas: 3, invul: 0, fuera: false, meta: null, paso: null, pensar: 0, dir: 1, fase: Math.random() * 6 }; }
function ponerAmigos(x, y) {
  if (!compis || compis.includes(heroe.tipo)) elegirCompis();
  amigos = compis.map((tipo, i) => nuevoAmigo(tipo, x + [-1, 1, 0][i], y + [1, 1, 1.8][i]));
  amigos.forEach(a => { if (!libreT(Math.floor(a.x), Math.floor(a.y))) { a.x = heroe.x; a.y = heroe.y + .5; } });
}
function empezarPiso() {
  modo = "normal"; puertas = []; malo = null;
  const inicio = generarPiso();
  heroe.x = ascensor.x; heroe.y = ascensor.y + .15; heroe.invul = 0;
  ponerAmigos(ascensor.x, ascensor.y);
  const oscuroPiso = piso >= 4 && Math.random() < .45;
  apagon = { nivel: oscuroPiso ? 1 : 0, activo: oscuroPiso };
  monstruos = []; tartas = [];
  const cfg = PISOS[piso];
  const dIni = bfs(inicio.cx, inicio.cy);
  const lejos = () => { for (let t = 0; t < 500; t++) { const [x, y] = casillaLibreAleatoria(); if (dIni[y][x] > 14) return [x, y]; } return casillaLibreAleatoria(); };
  const extra = piso === 10 ? 1.15 : 1 + .03 * (piso - 1);
  const crea = (tipo) => { const [x, y] = lejos(); const m = MONSTRUOS[tipo]; monstruos.push({ tipo, ...m, nombre: "Sombra de " + nombreDe(m.cara), vel: m.vel * extra, vista: m.vista + (piso === 10 ? 1 : 0), x: x + .5, y: y + .5, paso: null, meta: null, presa: null, pensar: 0, para: 0, fase: Math.random() * 6, dir: 1 }); };
  for (let i = 0; i < cfg.n; i++) crea(cfg.tipos[i % cfg.tipos.length]);
  cfg.jefes.forEach(crea);
  retosHechos = 0; inicioPiso = reloj;
  LS.set("piso", piso); LS.set("vidas", heroe.vidas);
  let txt = `Piso ${piso}`;
  if (piso === 10) txt += " · ¡Último piso! ¡Están todos los malos grandes!";
  else if (cfg.jefes.includes("flor")) txt += ` · ¡Cuidado! 🥀 La Sombra de ${nombreDe("margarita")} te deja fuera de un toque`;
  else if (cfg.jefes.length) txt += ` · ¡Cuidado con la Sombra de ${cfg.jefes.map(j => nombreDe(MONSTRUOS[j].cara)).join(" y la de ")}!`;
  if (apagon.activo) { txt += "<br>💡 ¡APAGÓN! Este piso está a oscuras"; setTimeout(SON.apagon, 300); }
  avisar(txt, 3000);
}

// ---------- vestíbulo (al empezar) y modo malo (detrás de la puerta con llave) ----------
let modo = "normal", puertas = [], malo = null;
// puertas de premios: cada vez que se gana el piso 10 se abre una más (de una en una)
const NUM_PUERTAS = 5;
const PREMIOS_PUERTA = [
  { icono: "😈", nombre: "Ser la sombra", entrar: () => empezarMalo() },
  // los demás premios se irán añadiendo aquí
];
const puertasAbiertas = () => Math.min(NUM_PUERTAS, Math.max(LS.get("ganado", 0), LS.get("llave", false) ? 1 : 0));
const tieneLlave = () => puertasAbiertas() > 0;
const TEMA_VESTIBULO = { suelo: "#e9d5ff", suelo2: "#ddd6fe", pared: "#2e1065", frente: "#6d28d9" };
const TEMA_MALO = { suelo: "#52525b", suelo2: "#3f3f46", pared: "#0a0a0a", frente: "#7f1d1d" };
const MALO_BUENOS = 6, MALO_TIEMPO = 150;
function empezarVestibulo() {
  modo = "vestibulo"; piso = 0; malo = null; examen = null;
  mapa = Array.from({ length: MH }, () => new Array(MW).fill(0));
  const R = { x: 6, y: 7, w: 22, h: 6 };
  for (let j = R.y; j < R.y + R.h; j++) for (let i = R.x; i < R.x + R.w; i++) mapa[j][i] = 1;
  salas = [{ ...R, cx: R.x + 8, cy: R.y + 4 }];
  ascensor = { x: R.x + 2.5, y: R.y + .5, abierto: true, tx: R.x + 2, ty: R.y };
  const abiertas = puertasAbiertas(), vistas = LS.get("puertasVistas", 0);
  puertas = Array.from({ length: NUM_PUERTAS }, (_, i) => ({ x: R.x + 6.5 + i * 3.4, y: R.y + .5, n: i + 1, aviso: -99, anim: null }));
  // la puerta recién ganada se abre con animación al llegar al vestíbulo
  const nueva = abiertas > vistas ? puertas[abiertas - 1] : null;
  if (nueva) { nueva.anim = reloj + 1.2; LS.set("puertasVistas", abiertas); setTimeout(() => { if (modo === "vestibulo") { SON.premio(); avisar(`✨ ¡Se ha abierto la puerta del <b>PREMIO ${nueva.n}</b>! ✨`, 3000); } }, 1300); }
  pizarras = []; premiosSuelo = []; cintas = []; monstruos = []; tartas = []; tema = TEMA_VESTIBULO;
  apagon = { nivel: 0, activo: false };
  heroe.x = (nueva ? nueva.x : R.x + 6); heroe.y = R.y + 2.6; heroe.invul = 0;
  ponerAmigos(heroe.x, heroe.y);
  retosHechos = 0; inicioPiso = reloj;
  if (!nueva) avisar(abiertas
    ? "🏫 El vestíbulo<br>🛗 El ascensor te lleva a los pisos · 🚪 Las puertas abiertas tienen premios. ¡Cada vez que ganes el piso 10 se abre otra!"
    : "🏫 El vestíbulo<br>Entra en el 🛗 ascensor para empezar. Las 🚪 puertas de premios se abren ganando el piso 10…", 3800);
}
function empezarMalo() {
  modo = "malo"; puertas = []; examen = null;
  const pisoAntes = piso; piso = 6; generarPiso(); piso = pisoAntes;
  pizarras = []; premiosSuelo = []; cintas = []; monstruos = []; tartas = []; tema = TEMA_MALO; ascensor.oculto = true;
  apagon = { nivel: 0, activo: false };
  heroe.x = ascensor.x; heroe.y = ascensor.y + .15; heroe.invul = 0; heroe.energia = heroe.energiaMax; heroe.brazo = null;
  const d = bfs(Math.floor(heroe.x), Math.floor(heroe.y));
  const lejos = () => { for (let t = 0; t < 500; t++) { const [x, y] = casillaLibreAleatoria(); if (d[y][x] > 12 && d[y][x] < Infinity) return [x, y]; } return casillaLibreAleatoria(); };
  const tipos = PERSONAJES.filter(a => a.tipo !== heroe.tipo).sort(() => Math.random() - .5).slice(0, MALO_BUENOS).map(a => a.tipo);
  amigos = tipos.map(tipo => { const [x, y] = lejos(); return nuevoAmigo(tipo, x + .5, y + .5); });
  malo = { fin: reloj + MALO_TIEMPO, pillados: 0, total: amigos.length };
  retosHechos = 0; inicioPiso = reloj;
  SON.alarma();
  avisar(`😈 ¡Ahora TÚ eres el malo: la Sombra de ${heroe.nombre}!<br>Pilla a los ${malo.total} buenos antes de que se acabe el tiempo ⏱`, 3800);
}
function finMalo(gana) {
  estado = "fin"; estadoFin = "malo"; mostrarBotones(false);
  const usado = Math.round(MALO_TIEMPO - Math.max(0, malo.fin - reloj)), mm = Math.floor(usado / 60), ss = String(usado % 60).padStart(2, "0");
  if (gana) {
    SON.ascensor(); LS.set("maloGanado", LS.get("maloGanado", 0) + 1);
    $("finTexto").innerHTML = `<h1>😈 ¡LOS HAS PILLADO A TODOS! 😈</h1><div class="sub">La Sombra de ${heroe.nombre} ha pillado a los ${malo.total} buenos en <b>${mm}:${ss}</b>.<br>¡Qué malo más rápido! 🎉</div>`;
    confeti = Array.from({ length: 120 }, () => ({ x: Math.random() * W, y: -Math.random() * H, v: 60 + Math.random() * 120, c: elegir(["#ef4444", "#111827", "#a855f7", "#f97316"]), r: Math.random() * 6 }));
  } else {
    SON.mal();
    $("finTexto").innerHTML = `<h1>⏱ ¡Se acabó el tiempo!</h1><div class="sub">Has pillado a <b>${malo.pillados} de ${malo.total}</b> buenos.<br>¡Los demás se han escapado! ¿Lo intentas otra vez?</div>`;
  }
  $("finRecord").innerHTML = "";
  $("bOtra").textContent = "Otra vez de malo 😈"; $("bOtra").style.display = "inline-block";
  $("bInicio").textContent = "Volver al vestíbulo 🏫"; $("bInicio").style.display = "inline-block";
  $("fin").classList.add("ver");
}
function dibujarPuerta(p, x, y, s, t) {
  const abierta = p.n <= puertasAbiertas(), premio = PREMIOS_PUERTA[p.n - 1];
  // k: 0 = cerrada, 1 = abierta del todo (con animación si se acaba de abrir)
  let k = abierta ? 1 : 0;
  if (p.anim !== null && abierta) k = Math.max(0, Math.min(1, (reloj - p.anim) / 1.6));
  if (k > 0) { ctx.fillStyle = `rgba(168,85,247,${(.3 + Math.sin(t * 4) * .15) * k})`; ctx.beginPath(); ctx.arc(x, y, s * .9, 0, 7); ctx.fill(); }
  ctx.fillStyle = "#3b0764"; rrect(x - s * .5, y - s * .62, s, s * 1.07, s * .25); ctx.fill();
  // dentro: luz de colores
  const g = ctx.createRadialGradient(x, y, 0, x, y, s * .6); g.addColorStop(0, "#fde68a"); g.addColorStop(1, "#7c3aed");
  ctx.fillStyle = g; rrect(x - s * .4, y - s * .5, s * .8, s * .9, s * .2); ctx.fill();
  // la hoja de la puerta se va estrechando hacia la izquierda al abrirse
  const an = s * .8 * (1 - k * .78);
  ctx.fillStyle = abierta ? "#7f1d1d" : "#78350f"; rrect(x - s * .4, y - s * .5, an, s * .9, s * .2 * (an / (s * .8))); ctx.fill();
  if (k < .5) {
    ctx.strokeStyle = "rgba(0,0,0,.35)"; ctx.lineWidth = 2; for (let i = -1; i <= 1; i++) { const lx = x - s * .4 + an * (.5 + i * .25); ctx.beginPath(); ctx.moveTo(lx, y - s * .45); ctx.lineTo(lx, y + s * .4); ctx.stroke(); }
    ctx.fillStyle = "#facc15"; ctx.beginPath(); ctx.arc(x - s * .4 + an * .84, y, s * .05, 0, 7); ctx.fill();
  }
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  if (k < 1) { // el candado salta y desaparece
    ctx.globalAlpha = 1 - k; ctx.font = `${s * .38}px sans-serif`; ctx.fillText("🔒", x, y - s * .12 - k * s * .8); ctx.globalAlpha = 1;
  }
  if (k > 0) {
    ctx.globalAlpha = k; ctx.font = `${s * .4}px sans-serif`; ctx.fillText(premio ? premio.icono : "🎁", x + s * .12, y - s * .08 + Math.sin(t * 3) * s * .04); ctx.globalAlpha = 1;
    if (k < 1 || p.anim !== null && reloj - p.anim < 4) for (let i = 0; i < 6; i++) { const a = t * 2 + i * 1.05, r = s * (.6 + Math.sin(t * 5 + i) * .1); estrella(x + Math.cos(a) * r, y + Math.sin(a) * r * .8, s * .08, "#fde047", t * 3); }
  }
  ctx.font = `bold ${s * .2}px sans-serif`; ctx.fillStyle = "#fff";
  ctx.fillText(`PREMIO ${p.n}`, x, y + s * .66); ctx.textBaseline = "alphabetic";
}

// ---------- controles ----------
const joy = { activo: false, id: null, ox: 0, oy: 0, dx: 0, dy: 0 };
const teclas = {};
let correr = false;
cv.addEventListener("pointerdown", e => {
  if (estado !== "jugando") return;
  if (!joy.activo) { joy.activo = true; joy.id = e.pointerId; joy.ox = e.clientX; joy.oy = e.clientY; joy.dx = joy.dy = 0; }
});
addEventListener("pointermove", e => {
  if (joy.activo && e.pointerId === joy.id) {
    let dx = e.clientX - joy.ox, dy = e.clientY - joy.oy; const l = Math.hypot(dx, dy), R = 60;
    if (l > R) { joy.ox += dx * (1 - R / l); joy.oy += dy * (1 - R / l); dx = e.clientX - joy.ox; dy = e.clientY - joy.oy; }
    joy.dx = dx / R; joy.dy = dy / R;
  }
});
const soltar = e => { if (e.pointerId === joy.id) { joy.activo = false; joy.dx = joy.dy = 0; joy.id = null; } };
addEventListener("pointerup", soltar); addEventListener("pointercancel", soltar);
const bC = $("bCorrer");
bC.addEventListener("pointerdown", e => { e.stopPropagation(); e.preventDefault(); ponerCorrer(!correr); });
function ponerCorrer(si) { correr = si; bC.classList.toggle("on", si); }
$("bReto").addEventListener("pointerdown", e => { e.stopPropagation(); abrirReto(); });
$("bInv").addEventListener("pointerdown", e => { e.stopPropagation(); e.preventDefault(); abrirInventario(); });
$("tSeguir").onclick = cerrarTienda;
$("iCerrar").onclick = cerrarInventario;
$("bTarta").addEventListener("pointerdown", e => { e.stopPropagation(); e.preventDefault(); lanzarTarta(); });
$("bBrazo").addEventListener("pointerdown", e => { e.stopPropagation(); e.preventDefault(); lanzarBrazo(); });
addEventListener("keydown", e => {
  teclas[e.key.toLowerCase()] = true;
  const k = e.key.toLowerCase();
  if (estado === "jugando" && (k === " " || k === "e" || k === "enter")) {
    e.preventDefault();
    const cerca = pizarras.some(p => !p.hecha && p.espera <= 0 && dist(p, heroe) < 1.3);
    if (cerca && !e.repeat) { teclas[" "] = false; abrirReto(); }
  }
  if (estado === "jugando" && (k === "c" || k === "control")) ponerCorrer(!correr);
  if (estado === "jugando" && (k === "x" || k === "b") && !e.repeat) lanzarBrazo();
  if (estado === "jugando" && (k === "t" || k === "v") && !e.repeat) lanzarTarta();
  if (estado === "jugando" && k === "i" && !e.repeat) { abrirInventario(); return; }
  if (estado === "inventario") { if (/^[1-3]$/.test(e.key)) usarCosa(+e.key - 1); else if (k === "escape" || k === "i") cerrarInventario(); return; }
  if (estado === "tienda" && $("tPreg").style.display === "block" && tiendaTeclas && /^[1-4]$/.test(e.key)) { const b = tiendaTeclas.children[+e.key - 1]; if (b) b.click(); return; }
  if (estado === "tienda" && k === "enter" && $("tPreg").style.display !== "block") { cerrarTienda(); return; }
  if ((estado === "reto" || estado === "examen") && teclaEntendido && (k === "enter" || k === " ")) { e.preventDefault(); teclaEntendido(); return; }
  if ((estado === "reto" || estado === "examen") && retoActual && !retoActual.resuelto && /^[1-4]$/.test(e.key)) { const b = $("rOps").children[+e.key - 1]; if (b) b.click(); }
  if (estado === "reto" && k === "escape") cerrarReto();
  if (e.key === "Escape" && estado === "jugando") pausar();
});
addEventListener("keyup", e => { teclas[e.key.toLowerCase()] = false; });

// ---------- movimiento ----------
const R_CUERPO = .3;
function hueco(x, y, r = R_CUERPO) {
  for (const [px, py] of [[x - r, y - r], [x + r, y - r], [x - r, y + r], [x + r, y + r]])
    if (!libreT(Math.floor(px), Math.floor(py))) return false;
  return true;
}
function mover(o, vx, vy, dt) {
  const nx = o.x + vx * dt; if (hueco(nx, o.y)) o.x = nx;
  const ny = o.y + vy * dt; if (hueco(o.x, ny)) o.y = ny;
}
// avanza hacia el centro de una casilla; devuelve true al llegar
function irA(o, tx, ty, v, dt) {
  const gx = tx + .5, gy = ty + .5, dx = gx - o.x, dy = gy - o.y, l = Math.hypot(dx, dy);
  if (l < .05) { o.x = gx; o.y = gy; return true; }
  const s = Math.min(l, v * dt); o.x += dx / l * s; o.y += dy / l * s;
  if (Math.abs(dx) > .01) o.dir = Math.sign(dx);
  return l <= v * dt;
}
function seguirCamino(o, v, dt) {
  const cx = Math.floor(o.x), cy = Math.floor(o.y);
  if (!o.meta) return false;
  if (!o.paso || (o.paso[0] === cx && o.paso[1] === cy && Math.hypot(o.x - cx - .5, o.y - cy - .5) < .06)) {
    if (cx === o.meta[0] && cy === o.meta[1]) { o.meta = null; o.paso = null; return false; }
    o.paso = siguientePaso(cx, cy, o.meta[0], o.meta[1]);
    if (!o.paso) { o.meta = null; return false; }
  }
  // primero centrarse en la casilla actual si va a girar
  irA(o, o.paso[0], o.paso[1], v, dt);
  if (Math.floor(o.x) === o.paso[0] && Math.floor(o.y) === o.paso[1] && Math.hypot(o.x - o.paso[0] - .5, o.y - o.paso[1] - .5) < .06) o.paso = null;
  o.fase += dt * v * 4;
  return true;
}

function actualizar(dt) {
  reloj += dt;
  const enReto = estado === "reto";
  const congelados = reloj - inicioPiso < 2.5;
  // --- protagonista
  const h = heroe;
  for (const k in h.efectos) h.efectos[k] = Math.max(0, h.efectos[k] - dt);
  h.invul = Math.max(0, h.invul - dt);
  let vx = joy.dx, vy = joy.dy;
  if (teclas.arrowleft || teclas.a) vx = -1; if (teclas.arrowright || teclas.d) vx = 1;
  if (teclas.arrowup || teclas.w) vy = -1; if (teclas.arrowdown || teclas.s) vy = 1;
  const l = Math.hypot(vx, vy);
  if (l > 1) { vx /= l; vy /= l; }
  if (correr && h.energia <= 1) ponerCorrer(false);
  const corriendo = (correr || teclas.shift || teclas[" "]) && h.energia > 1 && l > .2 && !enReto;
  let v = 3.2 * (modo === "malo" ? 1.1 : 1) * (h.efectos.vel > 0 ? 1.4 : 1) * (h.efectos.turbo > 0 ? 1.6 : 1) * (corriendo ? 1.6 : 1);
  if (corriendo) h.energia = Math.max(0, h.energia - 28 * dt);
  else h.energia = Math.min(h.energiaMax, h.energia + 14 * dt);
  h.andando = l > .15 && !enReto;
  if (h.andando) { mover(h, vx * v, vy * v, dt); if (Math.abs(vx) > .1) h.dir = Math.sign(vx); h.fase += dt * v * 4; }
  // premios del suelo
  premiosSuelo = premiosSuelo.filter(p => { if (dist(p, h) < .7) { sumar(25); darPremio("¡Has encontrado un regalo!"); return false; } return true; });
  cintas = cintas.filter(c => { if (dist(c, h) < .7) { const antes = dinero; dinero += c.valor; bip(1047, .08, "square", .06); bip(1319, .1, "square", .06, .08); avisar(`📼 ¡Una cinta! ${antes} + ${c.valor} = <b>${dinero}</b> 🪙`, 1600); return false; } return true; });
  // ascensor
  if (ascensor.abierto && !ascensor.oculto && !enReto && dist(h, ascensor) < .8) { subirAscensor(); return; }
  const pt = !enReto && puertas.find(p => dist(h, p) < .9);
  if (pt) {
    const abiertas = puertasAbiertas(), premio = PREMIOS_PUERTA[pt.n - 1];
    if (pt.n <= abiertas && premio && (pt.anim === null || reloj - pt.anim > 1.6)) { SON.ascensor(); return premio.entrar(); }
    if (reloj - pt.aviso > 3) {
      pt.aviso = reloj;
      if (pt.n <= abiertas) { SON.premio(); avisar(`🎁 PREMIO ${pt.n}<br>¡Aquí habrá una sorpresa muy pronto!`, 2600); }
      else { SON.mal(); const faltan = pt.n - abiertas; avisar(`🔒 La puerta del PREMIO ${pt.n} está cerrada.<br>${faltan === 1 ? "Se abre la próxima vez que ganes el piso 10. 🏆" : `Tienes que ganar el piso 10 ${faltan} veces más. 🏆`}`, 2800); }
    }
  }
  if (modo === "malo") {
    amigos.forEach(a => {
      if (a.fuera || dist(a, h) > .7) return;
      a.fuera = true; malo.pillados++; SON.golpe(); vibrar(120);
      avisar(`😈 ¡Has pillado a ${a.nombre}! (${malo.pillados}/${malo.total})`, 1600);
    });
    if (malo.pillados >= malo.total) return finMalo(true);
    if (reloj >= malo.fin) return finMalo(false);
  }
  // botón de reto
  const cerca = pizarras.find(p => !p.hecha && p.espera <= 0 && dist(p, h) < 1.3);
  $("bReto").style.display = cerca && !enReto ? "flex" : "none";
  pizarras.forEach(p => {
    p.espera = Math.max(0, p.espera - dt);
    // si te quedas encima de la pizarra, el reto se abre solo
    p.encima = !p.hecha && p.espera <= 0 && dist(p, h) < .75 ? p.encima + dt : 0;
    if (p.encima > .45 && estado === "jugando") abrirReto();
  });
  apagon.nivel = apagon.activo ? 1 : 0;

  // --- amigos (se mueven solos): huyen de verdad y, si un malo va a por ti, lo distraen
  amigos.forEach(a => {
    a.invul = Math.max(0, a.invul - dt);
    a.provoca = Math.max(0, (a.provoca || 0) - dt);
    if (a.fuera) return;
    a.pensar -= dt;
    const cerca = modo === "malo" ? (dist(h, a) < 6.5 ? [h] : []) : monstruos.filter(m => dist(m, a) < 5.5);
    const amenaza = cerca.sort((p, q) => dist(p, a) - dist(q, a))[0];
    if (a.pensar <= 0) {
      a.pensar = amenaza ? .25 : .6 + Math.random() * .6;
      const cx = Math.floor(a.x), cy = Math.floor(a.y);
      if (amenaza) {
        // escapar: casilla a la que llego yo antes que cualquier malo y que quede lo más lejos de ellos
        const dYo = bfs(cx, cy, 9);
        const dMal = cerca.map(m => bfs(Math.floor(m.x), Math.floor(m.y), 16));
        let mejor = null, md = -Infinity;
        for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
          const dy = dYo[y][x]; if (dy > 9) continue;
          const dm = Math.min(...dMal.map(d => d[y][x]));
          const salidas = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([ex, ey]) => libreT(x + ex, y + ey)).length;
          const nota = Math.min(dm, 17) - dy * .35 + (dm > dy ? 4 : 0) + (salidas >= 3 ? 1 : salidas <= 1 ? -3 : 0);
          if (nota > md) { md = nota; mejor = [x, y]; }
        }
        if (mejor) { a.meta = mejor; a.paso = null; }
      } else {
        // ¿algún malo persigue a mi amigo? voy a ponerme a la vista para que me siga a mí
        const cazador = !enReto ? monstruos.find(m => m.presa === h && dist(m, a) < 9) : null;
        if (cazador && !amigos.some(o => o !== a && o.provoca > 0)) {
          a.provoca = 2.5;
          const dm = bfs(Math.floor(cazador.x), Math.floor(cazador.y), 6); let mejor = null, md = Infinity;
          for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) if (dm[y][x] >= 3 && dm[y][x] <= 4) { const dd = Math.hypot(x + .5 - a.x, y + .5 - a.y); if (dd < md) { md = dd; mejor = [x, y]; } }
          if (mejor) { a.meta = mejor; a.paso = null; if (!a.grito || reloj - a.grito > 6) { a.grito = reloj; a.bocadillo = { txt: "¡Eh, aquí!", hasta: reloj + 1.5 }; } }
        } else if (!a.meta) {
          const objetivo = Math.random() < .6 && modo !== "malo" ? [Math.floor(h.x) + rnd(-4, 4), Math.floor(h.y) + rnd(-3, 3)] : casillaLibreAleatoria();
          if (libreT(objetivo[0], objetivo[1])) { a.meta = objetivo; a.paso = null; }
        }
      }
    }
    seguirCamino(a, modo === "malo" ? (amenaza ? 3.75 : 2.2) : amenaza ? 3.7 : a.provoca > 0 ? 3.2 : 2.4, dt);
  });
  estirarBrazos(dt, enReto);
  repartirTartas(dt, enReto);

  // --- monstruos
  if (!congelados) monstruos.forEach(m => {
    m.para = Math.max(0, m.para - dt);
    m.fase += dt * 3;
    if (m.para > 0) { m.mano = null; return; }
    if (manoLarga(m, dt, enReto)) return;
    m.pensar -= dt;
    if (m.pensar <= 0) {
      m.pensar = .3;
      // ¿a quién ve?
      const victimas = [];
      if (!enReto && h.efectos.inv <= 0) victimas.push({ o: h, vista: m.vista * (h.efectos.sig > 0 ? .45 : 1) });
      amigos.forEach(a => { if (!a.fuera) victimas.push({ o: a, vista: m.vista * (a.provoca > 0 ? 1.4 : 1), cebo: a.provoca > 0 }); });
      let presa = null, pd = Infinity;
      victimas.forEach(({ o, vista, cebo }) => {
        const d = dist(o, m), lim = m.presa === o ? vista * 1.6 : vista, peso = cebo ? d * .45 : d;
        if (d < lim && peso < pd) { pd = peso; presa = o; }
      });
      if (presa && presa !== m.presa && presa === h && reloj - ultimoAviso > 4) { ultimoAviso = reloj; SON.alarma(); }
      m.presa = presa;
      if (presa) { m.meta = [Math.floor(presa.x), Math.floor(presa.y)]; m.paso = null; }
      else if (!m.meta) m.meta = casillaLibreAleatoria();
    }
    const v = m.presa ? m.vel : m.vel * .6;
    if (!seguirCamino(m, v, dt) && m.presa) {
      // ya está en la casilla de la presa: ir directo
      const dx = m.presa.x - m.x, dy = m.presa.y - m.y, l = Math.hypot(dx, dy);
      if (l > .01) { m.x += dx / l * Math.min(l, v * dt); m.y += dy / l * Math.min(l, v * dt); }
    }
    // ¿pilla a alguien?
    const quita = m.quitaTodo ? 99 : QUITA;
    if (!enReto && h.invul <= 0 && h.efectos.inv <= 0 && dist(m, h) < .55 + .15 * m.tam) {
      if (h.escudo) { h.escudo = false; h.invul = 2.5; m.para = 1.5; m.presa = null; m.meta = casillaLibreAleatoria(); SON.golpe(); avisar("🛡️ ¡El escudo te ha protegido!", 1600); return; }
      h.vidas = Math.max(0, h.vidas - quita); h.invul = 2.5; m.para = 1.5; m.presa = null; m.meta = casillaLibreAleatoria();
      SON.golpe(); vibrar(250);
      LS.set("vidas", h.vidas);
      if (h.vidas <= 0) return perder(m);
      avisar(m.quitaTodo ? `¡${m.nombre} te ha pillado! 💔` : `¡Ay! Te ha pillado ${m.nombre}. Te quedan ${h.vidas} ❤️`, 2200);
    }
    amigos.forEach(a => {
      if (!a.fuera && a.invul <= 0 && dist(m, a) < .55 + .15 * m.tam) {
        a.vidas = Math.max(0, a.vidas - quita); a.invul = 4; m.para = 1.5; m.presa = null; m.meta = casillaLibreAleatoria();
        if (a.vidas <= 0) { a.fuera = true; avisar(`😵 ${a.nombre} se ha quedado dormido. ¡Volverá en el siguiente piso!`, 2500); }
      }
    });
  });
}
// Estira (el del cubo) alarga los brazos y se trae hacia él a un compañero que esté a punto de ser pillado
function lineaLibre(a, b) {
  const n = Math.ceil(dist(a, b) * 3);
  for (let i = 1; i < n; i++) { const x = a.x + (b.x - a.x) * i / n, y = a.y + (b.y - a.y) * i / n; if (!libreT(Math.floor(x), Math.floor(y))) return false; }
  return true;
}
function esCubo(o) { return o && !o.fuera && aspecto(o.tipo).cabeza === "cubo"; }
function empezarBrazo(c, o, cd) {
  c.brazo = { obj: o, t: 0, lado: Math.sign(o.x - c.x) || c.dir || 1 }; c.brazoCd = cd; o.invul = Math.max(o.invul, 1.5);
  if (Math.abs(o.x - c.x) > .1) c.dir = Math.sign(o.x - c.x);
  SON.premio && SON.premio();
}
// el jugador con cabeza de cubo estira el brazo cuando quiere (botón 💪 o tecla X)
function lanzarBrazo() {
  const c = heroe;
  if (estado !== "jugando" || !esCubo(c) || c.brazo || (c.brazoCd || 0) > 0) return;
  const opciones = amigos.filter(o => !o.fuera && dist(c, o) > 1.2 && dist(c, o) < 7.5 && lineaLibre(c, o))
    .sort((p, q) => (monstruos.some(m => m.presa === q) - monstruos.some(m => m.presa === p)) || dist(c, p) - dist(c, q));
  if (!opciones.length) { avisar("💪 No hay ningún compañero a tu alcance. ¡Acércate un poco más!", 1600); c.brazoCd = .6; return; }
  empezarBrazo(c, opciones[0], 5);
  avisar(`💪 ¡Has estirado el brazo y te traes a ${opciones[0].nombre}!`, 1600);
}
function estirarBrazos(dt, enReto) {
  const todos = [heroe, ...amigos];
  todos.forEach(c => {
    if (!esCubo(c)) { c.brazo = null; return; }
    c.brazoCd = Math.max(0, (c.brazoCd || 0) - dt);
    const b = c.brazo;
    if (b) {
      b.t += dt;
      const o = b.obj, dx = c.x - o.x, dy = c.y - o.y, l = Math.hypot(dx, dy);
      if (b.t > .2 && l > .8) { const v = Math.min(l - .8, 9 * dt); o.x += dx / l * v; o.y += dy / l * v; o.meta = null; o.paso = null; }
      if (b.t > 1.2 || (b.t > .2 && l <= .8)) c.brazo = null;
      return;
    }
    if (c === heroe || c.brazoCd > 0) return; // el jugador lo hace con el botón
    for (const o of todos) {
      if (o === c || o.fuera || (o === heroe && enReto)) continue;
      const d = dist(c, o);
      if (d < 1.6 || d > 6.5) continue;
      if (!monstruos.some(m => m.presa === o && dist(m, o) < 2.2 && dist(m, c) > 1.5)) continue;
      if (!lineaLibre(c, o)) continue;
      empezarBrazo(c, o, 9);
      avisar(`💪 ¡${c.nombre} ha estirado el brazo y ha salvado a ${o.nombre}!`, 2000);
      return;
    }
  });
  // el botón solo sale si juegas con cabeza de cubo
  const bb = $("bBrazo");
  if (bb) {
    const si = esCubo(heroe); bb.style.display = si ? "flex" : "none";
    if (si) { const cd = heroe.brazoCd || 0; bb.classList.toggle("espera", cd > .7); bb.querySelector("span").textContent = cd > .7 ? Math.ceil(cd) + " s" : "Brazo"; }
  }
}
// el brazo largo sale del hombro del muñeco
function dibujarBrazoLargo(c, t, sx, sy, s) {
  if (!c.brazo) return;
  const o = c.brazo.obj, ext = Math.min(1, c.brazo.t / .2), l = c.brazo.lado;
  const x1 = sx(c.x) + l * s * .08, y1 = sy(c.y) + s * .08;
  const xo = sx(o.x) - l * s * .15, yo = sy(o.y) + s * .05;
  const x2 = x1 + (xo - x1) * ext, y2 = y1 + (yo - y1) * ext;
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2 - s * .3;
  fideo(x1, y1, mx, my, x2, y2, s * 1.1, aspecto(c.tipo).cPat);
  ctx.fillStyle = "#fff"; ctx.strokeStyle = "#1f2937"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x2, y2, s * .06, 0, 7); ctx.fill(); ctx.stroke();
}
// ---- tartas que curan: la cabeza de fresa lanza tarta de fresa y la de brazo de gitano, de chocolate ----
let tartas = [];
function saborDe(o) { const c = o && !o.fuera ? aspecto(o.tipo).cabeza : ""; return c === "fresa" ? "fresa" : c === "brazo" ? "chocolate" : null; }
function necesitaVida(o) { return o.fuera || o.vidas < 3; }
function tirarTarta(c, o, cd) {
  c.tartaCd = cd;
  tartas.push({ de: { x: c.x, y: c.y }, a: o, t: 0, dur: .3 + dist(c, o) * .08, sabor: saborDe(c), quien: c });
  if (Math.abs(o.x - c.x) > .1) c.dir = Math.sign(o.x - c.x);
  bip(660, .08, "sine", .1);
}
function lanzarTarta() {
  const c = heroe;
  if (estado !== "jugando" || modo === "malo" || !saborDe(c) || (c.tartaCd || 0) > 0) return;
  const op = amigos.filter(o => necesitaVida(o) && dist(c, o) < 8.5 && lineaLibre(c, o)).sort((p, q) => (q.fuera - p.fuera) || p.vidas - q.vidas || dist(c, p) - dist(c, q));
  if (!op.length) {
    const hay = amigos.some(necesitaVida);
    avisar(hay ? "🍰 Acércate más a quien le falten vidas" : "🍰 Tus compañeros tienen todas las vidas. ¡Guárdala para luego!", 1700);
    c.tartaCd = .6; return;
  }
  tirarTarta(c, op[0], 15);
}
function repartirTartas(dt, enReto) {
  const todos = [heroe, ...amigos];
  todos.forEach(c => {
    c.tartaCd = Math.max(0, (c.tartaCd || 0) - dt);
    if (c === heroe || !saborDe(c) || c.tartaCd > 0 || modo === "malo") return;
    const op = todos.filter(o => o !== c && necesitaVida(o) && !(o === heroe && enReto && false) && dist(c, o) < 7.5 && lineaLibre(c, o)).sort((p, q) => (q === heroe) - (p === heroe) || (q.fuera - p.fuera) || dist(c, p) - dist(c, q));
    if (op.length) tirarTarta(c, op[0], 20);
  });
  tartas.forEach(tt => {
    tt.t += dt;
    if (tt.t >= tt.dur && !tt.hecha) {
      tt.hecha = true; const o = tt.a;
      if (o.fuera) { o.fuera = false; o.vidas = 1; o.invul = 2; }
      else o.vidas = Math.min(Math.max(o.vidas, 3), o.vidas + 1);
      if (o === heroe) LS.set("vidas", heroe.vidas);
      SON.premio();
      avisar(`🍰 ¡${tt.quien.nombre} le ha dado una tarta de ${tt.sabor} a ${o === heroe && tt.quien !== heroe ? "ti" : o.nombre}! +1 ❤️`, 1800);
    }
  });
  tartas = tartas.filter(tt => !tt.hecha);
  $("bInv").style.display = inventario.length ? "flex" : "none";
  $("bInv").querySelector("span").textContent = `Mochila ${inventario.length}/${MAX_INV}`;
  const bt = $("bTarta");
  if (bt) {
    const si = !!saborDe(heroe) && modo !== "malo"; bt.style.display = si ? "flex" : "none";
    if (si) { const cd = heroe.tartaCd || 0; bt.classList.toggle("espera", cd > .7); bt.querySelector("span").textContent = cd > .7 ? Math.ceil(cd) + " s" : "Tarta"; }
  }
}
function dibujarTarta(x, y, s, sabor, giro) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(giro) * .25);
  const bizcocho = sabor === "fresa" ? "#fde68a" : "#8b5a2b", crema = sabor === "fresa" ? "#f472b6" : "#3b1d0a", cobertura = sabor === "fresa" ? "#fbcfe8" : "#5b3415";
  ctx.strokeStyle = "#1f2937"; ctx.lineWidth = s * .05; ctx.lineJoin = "round";
  // porción de tarta: la punta a la izquierda y la parte gorda a la derecha
  const forma = () => { ctx.beginPath(); ctx.moveTo(-s * .5, s * .05); ctx.lineTo(s * .45, -s * .25); ctx.lineTo(s * .45, s * .3); ctx.lineTo(-s * .5, s * .3); ctx.closePath(); };
  forma(); ctx.fillStyle = bizcocho; ctx.fill();
  ctx.save(); forma(); ctx.clip();
  ctx.fillStyle = crema; ctx.fillRect(-s * .6, s * .08, s * 1.2, s * .08);
  ctx.fillStyle = cobertura; ctx.beginPath(); ctx.moveTo(-s * .55, s * .02); ctx.lineTo(s * .5, -s * .3); ctx.lineTo(s * .5, -s * .17); ctx.lineTo(-s * .55, s * .12); ctx.closePath(); ctx.fill();
  ctx.restore(); forma(); ctx.stroke();
  // nata y la fruta de arriba
  ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(s * .25, -s * .26, s * .09, 0, 7); ctx.fill(); ctx.stroke();
  if (sabor === "fresa") { ctx.fillStyle = "#ef4444"; ctx.beginPath(); ctx.moveTo(s * .14, -s * .34); ctx.quadraticCurveTo(s * .25, -s * .62, s * .36, -s * .34); ctx.quadraticCurveTo(s * .25, -s * .3, s * .14, -s * .34); ctx.fill(); ctx.stroke(); ctx.fillStyle = "#16a34a"; ctx.fillRect(s * .21, -s * .4, s * .08, s * .05); }
  else { ctx.fillStyle = "#3b1d0a"; ctx.beginPath(); ctx.arc(s * .25, -s * .38, s * .07, 0, 7); ctx.fill(); ctx.stroke(); }
  ctx.restore();
}
// ---- la sombra con cabeza de cubo también estira el brazo para pillar desde lejos (avisa antes y a veces falla) ----
function manoLarga(m, dt, enReto) {
  if (aspecto(m.cara).cabeza !== "cubo") return false;
  m.manoCd = Math.max(0, (m.manoCd || 0) - dt);
  const mn = m.mano;
  if (mn) {
    mn.t += dt;
    if (mn.fase === "carga") {          // se prepara: tiembla y sale un «!» (casi 1 segundo para escapar)
      if (mn.t > .9) { mn.fase = "sale"; mn.t = 0; mn.lado = Math.sign(mn.px - m.x) || m.dir || 1; }
    } else if (mn.fase === "sale") {    // el brazo vuela hasta donde estaba la víctima
      if (mn.t > .25) {
        const o = mn.obj, cerca = dist(o, { x: mn.px, y: mn.py }) < .9;
        const libre = o === heroe ? !(enReto || o.invul > 0 || o.efectos.inv > 0) : !(o.fuera || o.invul > 0);
        if (cerca && libre && Math.random() < .65) { mn.fase = "tira"; mn.t = 0; if (o === heroe) { SON.golpe(); avisar(`🫳 ¡${m.nombre} te ha cogido con su brazo largo!`, 1500); } }
        else { mn.fase = "vuelve"; mn.t = 0; if (o === heroe) avisar(`😅 ¡${m.nombre} ha fallado!`, 1200); }
      }
    } else if (mn.fase === "tira") {    // te arrastra hacia él
      const o = mn.obj, dx = m.x - o.x, dy = m.y - o.y, l = Math.hypot(dx, dy);
      if (l > .6) { const v = Math.min(l - .6, 7 * dt); o.x += dx / l * v; o.y += dy / l * v; o.meta = null; o.paso = null; mn.px = o.x; mn.py = o.y; }
      if (l <= .6 || mn.t > 1.5) { m.mano = null; return false; }
    } else if (mn.t > .3) { m.mano = null; }
    return true;
  }
  if (m.manoCd > 0 || !m.presa) return false;
  const o = m.presa, d = dist(m, o);
  if (d < 2.2 || d > 6 || !lineaLibre(m, o)) return false;
  m.mano = { fase: "carga", t: 0, obj: o, px: o.x, py: o.y, lado: Math.sign(o.x - m.x) || 1 };
  m.manoCd = 7 + Math.random() * 3;
  if (o === heroe) { SON.alarma(); avisar(`⚠️ ¡Cuidado! ${m.nombre} va a estirar el brazo. ¡Apártate!`, 1300); }
  return true;
}
function dibujarManoMala(x, y, s, m, t) {
  const mn = m.mano;
  if (mn.fase === "carga") {
    ctx.fillStyle = "#facc15"; ctx.strokeStyle = "#7f1d1d"; ctx.lineWidth = 3; ctx.font = `bold ${s * .45}px sans-serif`; ctx.textAlign = "center";
    const yy = y - s * 1.05 + Math.sin(t * 20) * 2; ctx.strokeText("!", x, yy); ctx.fillText("!", x, yy);
    return;
  }
  // brazo largo desde el hombro hasta la víctima (o hasta donde estaba)
  const l = mn.lado, k = mn.fase === "sale" ? Math.min(1, mn.t / .25) : mn.fase === "vuelve" ? Math.max(0, 1 - mn.t / .3) : 1;
  const x1 = x + l * s * .08, y1 = y + s * .08;
  const xo = x + (mn.px - m.x) * TS, yo = y + (mn.py - m.y) * TS + s * .05;
  const x2 = x1 + (xo - x1) * k, y2 = y1 + (yo - y1) * k;
  fideo(x1, y1, (x1 + x2) / 2, (y1 + y2) / 2 - s * .25, x2, y2, s * 1.1, aspecto(m.cara).cPat);
  ctx.strokeStyle = "#111114"; ctx.lineWidth = s * .03; ctx.lineCap = "round";
  ctx.beginPath(); for (let i = -1; i <= 1; i++) { ctx.moveTo(x2, y2); ctx.lineTo(x2 + l * s * .07, y2 + i * s * .06); } ctx.stroke();
  ctx.fillStyle = "#111114"; ctx.beginPath(); ctx.arc(x2, y2, s * .05, 0, 7); ctx.fill();
}
// ---------- dinero, tienda del ascensor e inventario ----------
let dinero = 0, inventario = [], tiendaPiso = 0;
const TIENDA = [
  { id: "cable", ic: "🔌", nombre: "Cable", art: "el cable", precio: 10, txt: "En el próximo reto quita una respuesta mala" },
  { id: "caramelos", ic: "🍬", nombre: "Caramelos", art: "los caramelos", precio: 15, txt: "¡Súper rápido durante 12 segundos!" },
  { id: "vendaje", ic: "🩹", nombre: "Vendaje", art: "el vendaje", precio: 10, txt: "Te cura 1 vida" },
  { id: "maletin", ic: "🧰", nombre: "Maletín", art: "el maletín", precio: 25, txt: "Te cura todas las vidas hasta tener 3" },
  { id: "escudo", ic: "🛡️", nombre: "Escudo", art: "el escudo", precio: 20, txt: "El próximo malo que te pille no te quita vida" },
  { id: "linterna", ic: "🔦", nombre: "Linterna", art: "la linterna", precio: 10, txt: "Si hay apagón, ves mucho más en ese piso" },
];
const MAX_INV = 3;
function dibujarCinta(x, y, s, c, t) {
  const b = Math.sin(t * 3 + c.f) * s * .05;
  ctx.fillStyle = "rgba(250,204,21,.28)"; ctx.beginPath(); ctx.arc(x, y, s * .38, 0, 7); ctx.fill();
  ctx.save(); ctx.translate(x, y + b);
  ctx.fillStyle = c.valor === 10 ? "#f97316" : "#334155"; ctx.strokeStyle = "#111827"; ctx.lineWidth = s * .03;
  rrect(-s * .3, -s * .19, s * .6, s * .38, s * .05); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#fef3c7"; rrect(-s * .24, -s * .14, s * .48, s * .14, s * .03); ctx.fill();
  ctx.fillStyle = "#111827"; ctx.font = `bold ${s * .11}px sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(c.valor + " 🪙", 0, -s * .07);
  ctx.fillStyle = "#111827"; rrect(-s * .17, s * .03, s * .34, s * .1, s * .05); ctx.fill();
  ctx.fillStyle = "#e5e7eb"; [-1, 1].forEach(l => { ctx.beginPath(); ctx.arc(l * s * .1, s * .08, s * .035, 0, 7); ctx.fill(); });
  ctx.textBaseline = "alphabetic"; ctx.restore();
}
function abrirTienda() {
  estado = "tienda"; mostrarBotones(false);
  pintarTienda("¡Bienvenido a la tienda del ascensor! Compra con las monedas 🪙 de las cintas 📼.");
  $("tienda").classList.add("ver");
}
function pintarTienda(msg) {
  $("tDinero").innerHTML = `Tienes <b>${dinero} 🪙</b> · Mochila: ${inventario.length}/${MAX_INV} ${inventario.map(id => TIENDA.find(x => x.id === id).ic).join(" ")}`;
  $("tMsg").innerHTML = msg || "";
  const L = $("tLista"); L.innerHTML = "";
  TIENDA.forEach(it => {
    const d = document.createElement("div"); d.className = "articulo";
    const lleno = inventario.length >= MAX_INV, pobre = dinero < it.precio;
    d.innerHTML = `<div class="aIc">${it.ic}</div><div class="aTxt"><b>${it.nombre}</b><br><small>${it.txt}</small></div>`;
    const b = document.createElement("button"); b.className = "aBoton"; b.innerHTML = `${it.precio} 🪙`;
    if (lleno || pobre) b.classList.add("no");
    b.onclick = () => {
      if (lleno) return pintarTienda("🎒 La mochila está llena (máximo 3 cosas). Usa alguna antes de comprar más.");
      if (pobre) { SON.mal(); return pintarTienda(`Te faltan ${it.precio - dinero} 🪙 para comprar ${it.art}: tienes ${dinero} y cuesta${it.art.startsWith("los") ? "n" : ""} ${it.precio}.`); }
      preguntarCompra(it);
    };
    d.appendChild(b); L.appendChild(d);
  });
}
// para comprar hay que acertar una pregunta corta de cualquier asignatura
function preguntarCompra(it) {
  const asigs = Object.keys(ASIGNATURAS), asig = asigs[Math.floor(Math.random() * asigs.length)];
  let preg, n = 0;
  do { preg = sacarPregunta(asig); } while (n++ < 20 && (preg.reloj || preg.texto.length > 90));
  const a = ASIGNATURAS[asig];
  $("tLista").style.display = "none"; $("tSeguir").style.display = "none";
  const P = $("tPreg"); P.style.display = "block";
  P.innerHTML = `<div style="font-size:18px;color:${a.color};font-weight:bold">${a.icono} Para comprar ${it.art} ${it.ic}, contesta bien:</div><div class="texto" style="margin:8px 0">${preg.texto}</div>`;
  if (preg.reloj) P.insertAdjacentHTML("beforeend", relojSVG(preg.reloj.h, preg.reloj.m));
  const ops = document.createElement("div"); ops.className = "ops"; P.appendChild(ops);
  preg.opciones.forEach((o, i) => {
    const b = document.createElement("button"); b.textContent = o; b.dataset.n = i + 1;
    b.onclick = () => {
      if (ops.dataset.hecho) return; ops.dataset.hecho = "1";
      const bien = o === preg.bien;
      [...ops.children].forEach(x => { if (x.textContent === preg.bien) x.classList.add("bien"); });
      if (!bien) b.classList.add("mal");
      setTimeout(() => {
        P.style.display = "none"; $("tLista").style.display = ""; $("tSeguir").style.display = "";
        if (bien) {
          const antes = dinero; dinero -= it.precio; inventario.push(it.id); SON.premio();
          pintarTienda(`✅ ¡Bien! ${it.ic} Has comprado ${it.art}: ${antes} − ${it.precio} = <b>${dinero}</b> 🪙`);
        } else { SON.mal(); apuntarFallo(preg); pintarTienda(`❌ ¡Casi! La buena era «${preg.bien}». No has gastado nada: puedes volver a intentarlo.`); }
      }, bien ? 700 : 1600);
    };
    ops.appendChild(b);
  });
  tiendaTeclas = ops;
}
let tiendaTeclas = null;
function cerrarTienda() { $("tienda").classList.remove("ver"); estado = "jugando"; mostrarBotones(true); antes = performance.now(); subirAscensor(); }
function usarCosa(i) {
  const id = inventario[i], h = heroe; if (!id) return;
  let ok = true, txt = "";
  if (id === "cable") { h.cable = (h.cable || 0) + 1; txt = "🔌 ¡Cable puesto! En el próximo reto se quitará una respuesta mala."; }
  if (id === "caramelos") { h.efectos.turbo = 12; txt = "🍬 ¡Súper rápido durante 12 segundos!"; }
  if (id === "vendaje") { if (h.vidas >= 3) { ok = false; txt = "🩹 Ya tienes todas las vidas. ¡Guárdalo para luego!"; } else { h.vidas++; txt = "🩹 ¡Te has curado 1 vida! ❤️"; } }
  if (id === "maletin") { if (h.vidas >= 3) { ok = false; txt = "🧰 Ya tienes todas las vidas. ¡Guárdalo para luego!"; } else { h.vidas = 3; txt = "🧰 ¡Vidas curadas! ❤️❤️❤️"; } }
  if (id === "escudo") { if (h.escudo) { ok = false; txt = "🛡️ Ya llevas un escudo puesto."; } else { h.escudo = true; txt = "🛡️ ¡Escudo puesto! El próximo malo no te quitará vida."; } }
  if (id === "linterna") { if (!apagon.activo) { ok = false; txt = "🔦 Aquí hay luz. ¡Guárdala para un piso con apagón!"; } else { h.linterna = piso; txt = "🔦 ¡Linterna encendida en este piso!"; } }
  if (ok) { inventario.splice(i, 1); LS.set("vidas", h.vidas); SON.premio(); }
  cerrarInventario(); avisar(txt, 2200);
}
function abrirInventario() {
  if (estado !== "jugando" || !inventario.length) return;
  estado = "inventario";
  const L = $("iLista"); L.innerHTML = "";
  inventario.forEach((id, i) => {
    const it = TIENDA.find(x => x.id === id), d = document.createElement("div"); d.className = "articulo";
    d.innerHTML = `<div class="aIc">${it.ic}</div><div class="aTxt"><b>${it.nombre}</b><br><small>${it.txt}</small></div>`;
    const b = document.createElement("button"); b.className = "aBoton"; b.textContent = `Usar (${i + 1})`; b.onclick = () => usarCosa(i);
    d.appendChild(b); L.appendChild(d);
  });
  $("inventario").classList.add("ver");
}
function cerrarInventario() { $("inventario").classList.remove("ver"); if (estado === "inventario") { estado = "jugando"; antes = performance.now(); } }
function vibrar(ms) { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} }

// ---------- premios ----------
const PREMIOS = [
  { id: "vel", txt: "⚡ ¡Más velocidad!", seg: 20 },
  { id: "energia", txt: "🔋 ¡Más energía para correr!" },
  { id: "sig", txt: "🤫 ¡Sigilo! Te ven menos", seg: 25 },
  { id: "vida", txt: "❤️ ¡Una vida más!" },
  { id: "inv", txt: "👻 ¡Invisible un rato!", seg: 8 },
];
function darPremio(antes) {
  const h = heroe;
  let lista = PREMIOS.filter(p => !(p.id === "vida" && h.vidas >= 5));
  if (h.vidas < 3) lista = lista.concat(PREMIOS.filter(p => p.id === "vida")); // más fácil que salga vida si le faltan
  const p = elegir(lista);
  if (p.seg) h.efectos[p.id] = p.seg;
  if (p.id === "energia") { h.energiaMax = Math.min(200, h.energiaMax + 25); h.energia = h.energiaMax; }
  if (p.id === "vida") { h.vidas++; LS.set("vidas", h.vidas); }
  SON.premio();
  avisar((antes ? antes + "<br>" : "") + p.txt + (p.seg ? ` (${p.seg} s)` : ""), 2600);
}

// ---------- retos ----------
function abrirReto() {
  if (estado !== "jugando") return;
  const p = pizarras.filter(p => !p.hecha && p.espera <= 0 && dist(p, heroe) < 1.3).sort((a, b) => dist(a, heroe) - dist(b, heroe))[0];
  if (!p) return;
  // tipo de reto: pregunta, ejercicio de varias seguidas, o unir parejas
  const tirada = Math.random();
  estado = "reto";
  if (tirada < .3 && UNIR[p.asig]) {
    retoActual = { piz: p, unir: sacarUnir(p.asig), resuelto: false, sel: null, errores: 0, hechas: 0 };
    retoActual.preg = { asig: p.asig, texto: retoActual.unir.titulo, opciones: retoActual.unir.pares.map(x => x[0] + ", " + x[1]), bien: "" };
    pintarUnir();
  } else if (tirada < .6) {
    const total = p.asig === "mates" ? 5 : 3;
    retoActual = { piz: p, serie: { n: 0, total, bien: 0, necesita: total - 1 }, resuelto: false };
    siguienteSerie();
  } else {
    retoActual = { piz: p, preg: sacarPregunta(p.asig), resuelto: false };
    pintarReto();
  }
  $("reto").classList.add("ver");
  $("bReto").style.display = "none";
}
function pintarReto() {
  const { preg } = retoActual, a = ASIGNATURAS[preg.asig];
  $("tarjeta").style.setProperty("--c", a.color);
  $("rIc").textContent = a.icono; $("rAsig").textContent = a.nombre;
  $("rTexto").textContent = preg.texto; $("rMsg").textContent = "";
  document.querySelectorAll(".explica").forEach(x => x.remove());
  if (preg.reloj) $("rTexto").insertAdjacentHTML("beforeend", "<br>" + relojSVG(preg.reloj.h, preg.reloj.m));
  const ops = $("rOps"); ops.innerHTML = "";
  ops.style.gridTemplateColumns = preg.opciones.length <= 2 ? "1fr 1fr" : "1fr 1fr";
  preg.opciones.forEach(o => {
    const b = document.createElement("button"); b.textContent = o; b.dataset.n = ops.children.length + 1;
    b.onclick = () => responder(b, o);
    ops.appendChild(b);
  });
  // 🔌 cable: quita una respuesta mala (nunca en los exámenes)
  if (!retoActual.examen && heroe.cable > 0 && preg.opciones.length > 2) {
    const malas = [...ops.children].filter(b => b.textContent !== preg.bien);
    const q = elegir(malas); q.disabled = true; q.classList.add("quitada");
    heroe.cable--; $("rMsg").textContent = "🔌 El cable ha quitado una respuesta mala"; $("rMsg").style.color = "#0369a1";
  }
}
function relojSVG(h, m) {
  let marcas = "";
  for (let i = 1; i <= 12; i++) { const a = i / 12 * Math.PI * 2; marcas += `<text x="${50 + Math.sin(a) * 37}" y="${50 - Math.cos(a) * 37 + 4}" font-size="11" text-anchor="middle" font-weight="bold" fill="#1e1b4b">${i}</text>`; }
  for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2, l = i % 5 ? 2 : 4; marcas += `<line x1="${50 + Math.sin(a) * 46}" y1="${50 - Math.cos(a) * 46}" x2="${50 + Math.sin(a) * (46 - l)}" y2="${50 - Math.cos(a) * (46 - l)}" stroke="#1e1b4b" stroke-width="${i % 5 ? .6 : 1.4}"/>`; }
  const am = m / 60 * Math.PI * 2, ah = ((h % 12) + m / 60) / 12 * Math.PI * 2;
  return `<svg viewBox="0 0 100 100" style="width:min(170px,26vh);height:min(170px,26vh);margin-top:6px"><circle cx="50" cy="50" r="48" fill="#fff" stroke="#1e1b4b" stroke-width="3"/>${marcas}
  <line x1="50" y1="50" x2="${50 + Math.sin(ah) * 22}" y2="${50 - Math.cos(ah) * 22}" stroke="#dc2626" stroke-width="5" stroke-linecap="round"/>
  <line x1="50" y1="50" x2="${50 + Math.sin(am) * 36}" y2="${50 - Math.cos(am) * 36}" stroke="#2563eb" stroke-width="3" stroke-linecap="round"/><circle cx="50" cy="50" r="3.5" fill="#1e1b4b"/></svg>`;
}
function responder(b, o) {
  if (retoActual.resuelto) return;
  retoActual.resuelto = true;
  if (retoActual.examen) return responderExamen(b, o);
  const { preg } = retoActual;
  const botones = [...$("rOps").children];
  const bien = o === preg.bien;
  if (bien) { b.classList.add("bien"); $("rMsg").textContent = "¡Muy bien! 🎉"; $("rMsg").style.color = "#16a34a"; SON.bien(); }
  else { b.classList.add("mal"); botones.find(x => x.textContent === preg.bien).classList.add("bien"); $("rMsg").textContent = "¡Casi! La buena está en verde"; $("rMsg").style.color = "#dc2626"; SON.mal(); apuntarFallo(preg); }
  if (retoActual.serie) {
    const se = retoActual.serie; se.n++; if (bien) se.bien++;
    const seguir = () => {
      if (se.n < se.total) return siguienteSerie();
      if (se.bien >= se.necesita) retoSuperado(`¡Ejercicio superado! ${se.bien} de ${se.total} ✅`);
      else retoFallado(`Has acertado ${se.bien} de ${se.total}. Necesitas ${se.necesita}.`, true);
    };
    return bien ? setTimeout(seguir, 800) : explicarFallo(preg, seguir);
  }
  if (bien) retoSuperado(); else explicarFallo(preg, () => retoFallado(null, true));
}
function retoSuperado(txt) {
  const { piz } = retoActual;
  piz.hecha = true; retosHechos++;
  sumar(retoActual.serie || retoActual.unir ? 200 : 100);
  if (txt) { $("rMsg").textContent = txt; $("rMsg").style.color = "#16a34a"; SON.bien(); }
  setTimeout(() => {
    cerrarReto();
    if (retosHechos >= pizarras.length) { ascensor.abierto = true; SON.ascensor(); avisar("🛗 ¡El ascensor está abierto! Vuelve corriendo a él", 3000); }
    else darPremio(`⭐ Reto ${retosHechos} de ${pizarras.length}`);
  }, txt ? 1600 : 1100);
}
function retoFallado(txt, rapido) {
  retoActual.piz.espera = 4;
  if (txt) { $("rMsg").textContent = txt; $("rMsg").style.color = "#dc2626"; SON.mal(); }
  setTimeout(() => { cerrarReto(); avisar("Prueba otra vez dentro de un momento ⏳", 1800); }, txt ? 2300 : rapido ? 50 : 2300);
}
// cuando falla: explica por qué y espera a que pulse «Entendido»
function explicarFallo(preg, seguir) {
  const caja = document.createElement("div");
  caja.className = "explica";
  caja.innerHTML = `<b>💡 ¿Por qué?</b> ${explicar(preg)}`;
  const bt = document.createElement("button"); bt.className = "boton verde"; bt.textContent = "Entendido ▶"; bt.style.cssText = "font-size:22px;padding:10px 26px;margin:10px auto 0;display:block";
  let hecho = false;
  const ir = () => { if (hecho) return; hecho = true; teclaEntendido = null; caja.remove(); seguir(); };
  bt.onclick = ir; teclaEntendido = ir;
  caja.appendChild(bt);
  $("rOps").after(caja);
  setTimeout(() => caja.scrollIntoView({ block: "nearest" }), 50);
}
let teclaEntendido = null;
// ejercicio: varias preguntas seguidas
function siguienteSerie() {
  const se = retoActual.serie, asig = retoActual.piz.asig;
  retoActual.preg = asig === "mates" ? sacarCuenta() : sacarPregunta(asig);
  retoActual.resuelto = false;
  pintarReto();
  $("rAsig").textContent = `${ASIGNATURAS[asig].nombre} · Ejercicio ${se.n + 1} de ${se.total} · ✅ ${se.bien}`;
}
// unir con flechas: tocar una palabra de la izquierda y luego su pareja de la derecha
function pintarUnir() {
  const u = retoActual.unir, a = ASIGNATURAS[retoActual.piz.asig];
  $("tarjeta").style.setProperty("--c", a.color);
  $("rIc").textContent = a.icono; $("rAsig").textContent = a.nombre + " · Une las parejas";
  $("rTexto").textContent = u.titulo; $("rMsg").textContent = "Toca una de la izquierda y luego su pareja"; $("rMsg").style.color = "#6b7280";
  const ops = $("rOps"); ops.innerHTML = "";
  const izq = u.pares.map(x => x[0]).sort(() => Math.random() - .5), der = u.pares.map(x => x[1]).sort(() => Math.random() - .5);
  for (let i = 0; i < izq.length; i++) {
    [[izq[i], "i"], [der[i], "d"]].forEach(([txt, lado]) => {
      const b = document.createElement("button"); b.textContent = txt; b.dataset.lado = lado; b.style.minHeight = "54px"; b.style.padding = "8px";
      b.onclick = () => tocarUnir(b);
      ops.appendChild(b);
    });
  }
}
function tocarUnir(b) {
  const r = retoActual;
  if (r.resuelto || b.disabled) return;
  if (b.dataset.lado === "i") { [...$("rOps").children].forEach(x => x.style.outline = ""); r.sel = b; b.style.outline = "4px solid #6366f1"; return; }
  if (!r.sel) { $("rMsg").textContent = "Primero toca una palabra de la izquierda 👈"; return; }
  const par = r.unir.pares.find(x => x[0] === r.sel.textContent);
  if (par[1] === b.textContent) {
    [r.sel, b].forEach(x => { x.classList.add("bien"); x.disabled = true; x.style.outline = ""; });
    const color = ["#fde68a", "#bfdbfe", "#fbcfe8", "#ddd6fe", "#bbf7d0"][r.hechas % 5];
    r.sel.style.background = b.style.background = color;
    r.hechas++; r.sel = null; bip(660 + r.hechas * 80, .12, "triangle", .15);
    if (r.hechas === r.unir.pares.length) { r.resuelto = true; if (r.errores <= 2) retoSuperado(`¡Todas unidas! ${r.errores ? "Fallos: " + r.errores : "¡Sin fallos!"} 🎉`); else retoFallado(`Las has unido, pero con ${r.errores} fallos. Puedes tener 2 como mucho.`); }
  } else {
    r.errores++; b.classList.add("mal"); SON.mal();
    $("rMsg").textContent = `¡Esa no es! Fallos: ${r.errores}`; $("rMsg").style.color = "#dc2626";
    setTimeout(() => b.classList.remove("mal"), 600);
  }
}
// ---------- examen de conocimientos cada 3 pisos (punto de control) y examen final en el piso 10 ----------
let examen = null, estadoFin = "";
// preguntas falladas en la partida: salen en el examen final
let fallos = LS.get("fallos", []);
function apuntarFallo(preg) {
  if (!preg || !preg.texto || preg.reloj) { if (preg && preg.reloj) fallos.push({ ...preg, opciones: preg.opciones.slice() }); else return; }
  else if (!fallos.some(f => f.texto === preg.texto)) fallos.push({ asig: preg.asig, texto: preg.texto, opciones: preg.opciones.slice(), bien: preg.bien });
  if (fallos.length > 30) fallos = fallos.slice(-30);
  LS.set("fallos", fallos);
}
function empezarExamen(final) {
  estado = "examen"; mostrarBotones(false); $("bReto").style.display = "none";
  const asigs = Object.keys(ASIGNATURAS).sort(() => Math.random() - .5);
  let lista = null, total = 8, necesita = 6;
  if (final) {
    // las falladas + otras hasta llegar a 12; hay que acertar 10
    lista = fallos.slice().sort(() => Math.random() - .5).slice(0, 15).map(f => ({ ...f, opciones: f.opciones.slice().sort(() => Math.random() - .5) }));
    while (lista.length < 12) lista.push(lista.length % 3 === 0 ? sacarCuenta() : sacarPregunta(asigs[lista.length % asigs.length]));
    total = lista.length; necesita = Math.ceil(total * .8);
  }
  examen = { n: 0, bien: 0, asigs, lista, total, necesita, final: !!final, nuevosFallos: [] };
  $("rSalir").style.visibility = "hidden";
  $("reto").classList.add("ver");
  avisar(final ? `🎓 ¡EXAMEN FINAL! Con las preguntas que has fallado. Acierta ${necesita} de ${total} para ganar` : `📝 ¡EXAMEN! Acierta ${necesita} de ${total} y consigues un punto de control 🚩`, 4500);
  siguienteExamen();
}
function siguienteExamen() {
  if (examen.n >= examen.total) return finExamen();
  const preg = examen.lista ? examen.lista[examen.n] : sacarPregunta(examen.asigs[examen.n % examen.asigs.length]);
  retoActual = { preg, resuelto: false, examen: true };
  pintarReto();
  $("rAsig").textContent = `${examen.final ? "Examen final" : "Examen"} · ${examen.n + 1} de ${examen.total} · ✅ ${examen.bien}`;
}
function responderExamen(b, o) {
  const { preg } = retoActual;
  examen.n++;
  if (o === preg.bien) { examen.bien++; b.classList.add("bien"); $("rMsg").textContent = "¡Bien! ✅"; $("rMsg").style.color = "#16a34a"; SON.bien(); }
  else { b.classList.add("mal"); [...$("rOps").children].find(x => x.textContent === preg.bien).classList.add("bien"); $("rMsg").textContent = "¡Casi! La buena está en verde"; $("rMsg").style.color = "#dc2626"; SON.mal(); if (!examen.final) apuntarFallo(preg); return explicarFallo(preg, siguienteExamen); }
  setTimeout(siguienteExamen, 900);
}
function finExamen() {
  const aprobado = examen.bien >= examen.necesita, siguiente = piso + 1;
  $("tarjeta").style.setProperty("--c", aprobado ? "#22c55e" : "#f59e0b");
  $("rIc").textContent = aprobado ? "🏅" : "📝"; $("rAsig").textContent = examen.final ? "Examen final" : "Examen de conocimientos";
  $("rMsg").textContent = "";
  const ops = $("rOps"); ops.innerHTML = "";
  const bt = document.createElement("button"); bt.style.gridColumn = "1 / 3";
  if (examen.final) {
    if (aprobado) {
      SON.ascensor(); sumar(1000); fallos = []; LS.set("fallos", []);
      $("rTexto").innerHTML = `🎓 ¡EXAMEN FINAL APROBADO! 🎉<br>Has acertado <b>${examen.bien} de ${examen.total}</b>.`;
      bt.textContent = "¡Ver el final! 🏆";
      bt.onclick = () => { $("reto").classList.remove("ver"); $("rSalir").style.visibility = "visible"; ganar(); };
    } else {
      $("rTexto").innerHTML = `Has acertado <b>${examen.bien} de ${examen.total}</b>. Necesitas ${examen.necesita}.<br>¡Ya has visto las respuestas buenas, seguro que ahora te salen! 💪`;
      bt.textContent = "Repetir el examen final 🔁";
      const lista = examen.lista;
      bt.onclick = () => { examen = { ...examen, n: 0, bien: 0, lista: lista.map(p => ({ ...p, opciones: p.opciones.slice().sort(() => Math.random() - .5) })) }; siguienteExamen(); };
    }
  } else {
    if (aprobado) { LS.set("control", siguiente); SON.ascensor(); sumar(500); }
    $("rTexto").innerHTML = aprobado
      ? `¡APROBADO! 🎉<br>Has acertado <b>${examen.bien} de ${examen.total}</b>.<br>🚩 Punto de control en el piso ${siguiente}.`
      : `Has acertado <b>${examen.bien} de ${examen.total}</b>. Necesitabas ${examen.necesita}.<br>Esta vez no hay punto de control, ¡pero sigues jugando!`;
    bt.textContent = "Seguir ▶";
    bt.onclick = () => { $("reto").classList.remove("ver"); $("rSalir").style.visibility = "visible"; estado = "jugando"; mostrarBotones(true); subirAscensor(); };
  }
  ops.appendChild(bt);
  retoActual = { resuelto: true, preg: { asig: "mates", texto: "", opciones: [], bien: "" } };
}
function cerrarReto() {
  if (estado !== "reto") return;
  document.querySelectorAll(".explica").forEach(x => x.remove()); teclaEntendido = null;
  $("reto").classList.remove("ver");
  estado = "jugando"; heroe.invul = Math.max(heroe.invul, 1.5);
  try { speechSynthesis.cancel(); } catch (e) {}
}
$("rSalir").onclick = () => { if (retoActual && !retoActual.resuelto) retoActual.piz.espera = 3; cerrarReto(); };
$("rLeer").onclick = () => {
  // lee SOLO la pregunta: nunca las respuestas ni las palabras para unir
  try {
    const { preg } = retoActual, a = ASIGNATURAS[preg.asig];
    let texto = retoActual.unir ? $("rTexto").textContent : (preg.texto || $("rTexto").textContent);
    // los números romanos se deletrean (si no, la voz diría el número y chivaría la respuesta)
    if (/romano/i.test(texto)) texto = texto.replace(/\b([IVXL]+)\b/g, m => m.split("").join(", "));
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(texto); u.lang = a.voz; u.rate = .9;
    speechSynthesis.speak(u);
  } catch (e) {}
};

// ---------- pisos, ganar y perder ----------
function subirAscensor() {
  SON.ascensor();
  if (modo === "vestibulo") { piso = 1; return empezarPiso(); }
  if (piso >= 10) return empezarExamen(true);
  if (piso % 3 === 0 && !examen) return empezarExamen();
  if (piso % 2 === 0 && tiendaPiso !== piso) { tiendaPiso = piso; return abrirTienda(); }
  examen = null;
  piso++; sumar(300);
  heroe.invul = 0;
  empezarPiso();
}
function perder(m) {
  estado = "fin"; estadoFin = "perder";
  const control = LS.get("control", 1);
  LS.set("piso", control); LS.set("vidas", 3);
  $("finTexto").innerHTML = `<h1 style="font-size:48px">¡Oh, no! 😱</h1><div class="sub">${m.nombre} te ha pillado y te has quedado sin vidas.<br>Has llegado al <b>piso ${piso}</b>. ${control > 1 ? `¡Tienes un punto de control 🚩 en el <b>piso ${control}</b>! ¿Adónde quieres ir?` : "¡Vuelves al piso 1!"}</div>`;
  $("bOtra").textContent = control > 1 ? `Ir al punto de control: piso ${control} 🚩` : "Volver a empezar";
  $("bInicio").style.display = control > 1 ? "inline-block" : "none";
  const mejor = Math.max(LS.get("mejor", 0), piso); LS.set("mejor", mejor);
  $("fin").classList.add("ver"); mostrarBotones(false);
  pedirRecord();
}
function ganar() {
  estado = "fin"; estadoFin = "ganar"; LS.set("control", 1); $("bOtra").textContent = "Ir al vestíbulo 🔑"; $("bInicio").style.display = "none";
  LS.set("piso", 1); LS.set("vidas", 3); LS.set("mejor", 10); LS.set("ganado", Math.max(LS.get("ganado", 0), LS.get("llave", false) ? 1 : 0) + 1); LS.set("llave", true);
  const nPuerta = puertasAbiertas();
  sumar(2000);
  $("finTexto").innerHTML = `<h1>🏆 ¡HAS GANADO! 🏆</h1><div class="sub">¡${heroe.nombre} ha superado los 10 pisos y ha escapado de los Garabatos!<br>¡Eres un campeón de los retos! 🎉<br><br>🚪 <b>${LS.get("ganado", 0) <= NUM_PUERTAS ? `¡Se ha abierto la puerta del PREMIO ${nPuerta}!` : "¡Ya tienes todas las puertas abiertas!"}</b> Ve al vestíbulo a verla. ✨</div>`;
  $("fin").classList.add("ver"); mostrarBotones(false);
  pedirRecord();
  confeti = Array.from({ length: 160 }, () => ({ x: Math.random() * W, y: -Math.random() * H, v: 60 + Math.random() * 120, c: elegir(["#fde047", "#f472b6", "#60a5fa", "#4ade80", "#fb923c"]), r: Math.random() * 6 }));
}
let confeti = [], oscuro = null;

// ---------- récords (se guardan en este aparato) ----------
let puntos = 0;
function sumar(n) { puntos += n; }
const records = () => LS.get("records", []);
function tablaRecords(resaltar) {
  const r = records();
  if (!r.length) return `<div class="tabla" style="text-align:center">Todavía no hay récords. ¡Sé el primero! 🚀</div>`;
  return `<div class="tabla">` + r.map((x, i) => `<div class="f${i === resaltar ? " yo" : ""}"><span>${["🥇", "🥈", "🥉"][i] || (i + 1) + "."}</span><b>${x.ini}</b><span>Piso ${x.piso}${x.gano ? " 🏆" : ""}</span><span style="text-align:right"><b>${x.pts}</b></span></div>`).join("") + `</div>`;
}
function pedirRecord() {
  $("aviso").style.display = "none"; clearTimeout(avisoT);
  const r = records(), cabe = puntos > 0 && (r.length < 10 || puntos > r[r.length - 1].pts);
  const zona = $("finRecord");
  if (!cabe) { zona.innerHTML = `<div class="sub">Puntos: <b>${puntos}</b></div>` + tablaRecords(-1); return; }
  zona.innerHTML = `<div class="sub" style="margin-top:6px">🌟 ¡NUEVO RÉCORD! <b>${puntos}</b> puntos<br>Escribe tus iniciales:</div>
    <input id="ini" class="iniciales" maxlength="3" autocomplete="off"> <button id="bGuardarRec" class="boton verde" style="font-size:22px;padding:10px 22px">Guardar</button>`;
  $("bOtra").style.display = "none"; $("bInicio").dataset.ver = $("bInicio").style.display; $("bInicio").style.display = "none";
  const ini = $("ini"); ini.value = (LS.get("ultIni", "") || "").slice(0, 3);
  setTimeout(() => ini.focus(), 100);
  const guardar = () => {
    const txt = (ini.value || "???").toUpperCase().replace(/[^A-ZÑÇ0-9]/g, "").padEnd(3, "·").slice(0, 3);
    LS.set("ultIni", txt);
    const lista = records().concat([{ ini: txt, pts: puntos, piso, gano: estadoFin === "ganar", fecha: Date.now() }]).sort((a, b) => b.pts - a.pts).slice(0, 10);
    LS.set("records", lista);
    const yo = lista.findIndex(x => x.ini === txt && x.pts === puntos);
    zona.innerHTML = tablaRecords(yo);
    $("bOtra").style.display = "inline-block"; $("bInicio").style.display = $("bInicio").dataset.ver || "none";
    SON.premio();
  };
  $("bGuardarRec").onclick = guardar;
  ini.addEventListener("keydown", e => { e.stopPropagation(); if (e.key === "Enter") guardar(); });
}

// ---------- avisos ----------
let avisoT = null;
function avisar(html, ms = 2000) {
  const a = $("aviso"); a.innerHTML = html; a.style.display = "block";
  clearTimeout(avisoT); avisoT = setTimeout(() => a.style.display = "none", ms);
}

// ---------- dibujo ----------
function rrect(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); }
function sombra(x, y, s) { ctx.fillStyle = "rgba(0,0,0,.18)"; ctx.beginPath(); ctx.ellipse(x, y + s * .48, s * .38, s * .12, 0, 0, 7); ctx.fill(); }
function piernas(x, y, s, fase, andando, zapato = "#f97316") {
  const b = andando ? Math.sin(fase) * s * .08 : 0;
  ctx.strokeStyle = "#1f2937"; ctx.lineWidth = s * .07; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(x - s * .12, y + s * .2); ctx.lineTo(x - s * .12 + b, y + s * .42); ctx.moveTo(x + s * .12, y + s * .2); ctx.lineTo(x + s * .12 - b, y + s * .42); ctx.stroke();
  ctx.fillStyle = zapato;
  ctx.beginPath(); ctx.ellipse(x - s * .14 + b, y + s * .44, s * .09, s * .05, 0, 0, 7); ctx.ellipse(x + s * .14 - b, y + s * .44, s * .09, s * .05, 0, 0, 7); ctx.fill();
}
function ojosFeliz(x, y, s, t) {
  const parpadeo = (t % 4) < .12;
  ctx.fillStyle = "#1f2937";
  if (parpadeo) { ctx.fillRect(x - s * .13, y, s * .08, s * .02); ctx.fillRect(x + s * .05, y, s * .08, s * .02); }
  else { ctx.beginPath(); ctx.arc(x - s * .09, y, s * .045, 0, 7); ctx.arc(x + s * .09, y, s * .045, 0, 7); ctx.fill(); }
  ctx.strokeStyle = "#1f2937"; ctx.lineWidth = s * .03; ctx.beginPath(); ctx.arc(x, y + s * .06, s * .07, .2, Math.PI - .2); ctx.stroke();
}
function estrella(x, y, r, c, giro = 0) {
  ctx.fillStyle = c; ctx.beginPath();
  for (let i = 0; i < 10; i++) { const a = giro + i * Math.PI / 5 - Math.PI / 2, rr = i % 2 ? r * .45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  ctx.closePath(); ctx.fill();
}
// ---- muñecos de goma: cabeza grande con forma de objeto, cuerpo pequeño y brazos y piernas de fideo ----
const ESTILO = {
  tele:      { cuerpo: "#16a34a", zapato: "#f97316", mano: "#fff" },
  regalo:    { cuerpo: "#14b8a6", zapato: "#f43f5e", mano: "#fff" },
  fresa:     { cuerpo: "#22c55e", zapato: "#ef4444", mano: "#fff" },
  margarita: { cuerpo: "#84cc16", zapato: "#facc15", mano: "#fff" },
  brazo:     { cuerpo: "#f59e0b", zapato: "#ec4899", mano: "#fff" },
  chicle:    { cuerpo: "#ef4444", zapato: "#3b82f6", mano: "#fff" },
  luna:      { cuerpo: "#6366f1", zapato: "#fde047", mano: "#fff" },
  cubo:      { cuerpo: "#38bdf8", zapato: "#f97316", mano: "#fff" },
};
// ---- cómo es cada muñeco (se puede cambiar en el taller y se guarda en el aparato) ----
const COLOR_CABEZA = { tele: "#4ade80", regalo: "#2dd4bf", fresa: "#ef4444", margarita: "#facc15", brazo: "#d97706", chicle: "#ef4444", luna: "#fde047", cubo: "#ffffff" };
function tono(hex, k) {
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const f = c => Math.round(k > 0 ? c + (255 - c) * k : c * (1 + k));
  return "#" + [f(r), f(g), f(b)].map(c => Math.max(0, Math.min(255, c)).toString(16).padStart(2, "0")).join("");
}
// muñecos nuevos que crea el niño: "mio1", "mio2"... (hasta tener 43 en total)
const MAX_MUNECOS = 43;
const CUERPOS_MIOS = [["#14b8a6", "#f43f5e"], ["#6366f1", "#facc15"], ["#ec4899", "#38bdf8"], ["#f59e0b", "#22c55e"], ["#22c55e", "#a855f7"], ["#3b82f6", "#f97316"], ["#a855f7", "#fde047"]];
function numMio(tipo) { const m = /^mio(\d+)$/.exec(tipo); return m ? +m[1] : 0; }
function cabezaDeMio(tipo) { const k = Object.keys(CABEZAS_EXTRA); return k[(numMio(tipo) - 1) % k.length]; }
function propios() { const p = LS.get("propios", []); return Array.isArray(p) ? p.filter(t => numMio(t) > 0) : []; }
function cargarPropios() { PERSONAJES.splice(8); propios().forEach(t => PERSONAJES.push({ nombre: CABEZAS_EXTRA[cabezaDeMio(t)][0], tipo: t, propio: true })); }
function crearMio() {
  const p = propios(); if (PERSONAJES.length >= MAX_MUNECOS) return null;
  const t = "mio" + (Math.max(0, ...p.map(numMio)) + 1); p.push(t); LS.set("propios", p); cargarPropios(); return t;
}
function quitarMio(tipo) {
  LS.set("propios", propios().filter(t => t !== tipo));
  aspecto(tipo); delete munecos[tipo]; LS.set("munecos", munecos);
  const n = nombres(); delete n[tipo]; LS.set("nombres", n);
  if (LS.get("tipo", "tele") === tipo) LS.set("tipo", "tele");
  cargarPropios();
}
function aspectoBase(tipo) {
  if (numMio(tipo)) {
    const cab = cabezaDeMio(tipo), [cu, za] = CUERPOS_MIOS[numMio(tipo) % CUERPOS_MIOS.length];
    return { cabeza: cab, cCab: COLOR_CABEZA[cab], cCue: cu, cPat: cu, cZap: za, extra: "", cExtra: "#ef4444", petalos: Array(12).fill("#ffffff") };
  }
  const e = ESTILO[tipo] || ESTILO.regalo;
  return { cabeza: tipo, cCab: COLOR_CABEZA[tipo] || "#ffffff", cCue: e.cuerpo, cPat: e.cuerpo, cZap: e.zapato, extra: "", cExtra: "#ef4444", petalos: Array(12).fill("#ffffff") };
}
let munecos = null;
function aspecto(tipo) {
  if (!munecos) { munecos = LS.get("munecos", {}); if (!munecos || typeof munecos !== "object") munecos = {}; }
  const base = aspectoBase(tipo), m = munecos[tipo];
  if (!m) return base;
  const r = { ...base, ...m };
  if (!COLOR_CABEZA[r.cabeza]) r.cabeza = base.cabeza;
  if (!Array.isArray(r.petalos) || r.petalos.length !== 12) r.petalos = base.petalos;
  return r;
}
function guardarAspecto(tipo, asp) { aspecto(tipo); munecos[tipo] = asp; LS.set("munecos", munecos); }
// complementos sencillos que se pueden poner a cualquier muñeco
function complemento(k, x, hy, cy, s, col, dir, oy, sep, forma) {
  ctx.strokeStyle = "#1f2937"; ctx.lineWidth = s * .022; ctx.lineCap = "round"; ctx.lineJoin = "round";
  const arriba = hy - s * (forma === "margarita" ? .36 : forma === "tele" ? .27 : forma === "fresa" ? .3 : .3);
  if (k === "gorro") {
    ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, arriba + s * .02, s * .2, s * .15, 0, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = tono(col, .4); rrect(x - s * .22, arriba - s * .01, s * .44, s * .07, s * .03); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(x, arriba - s * .15, s * .05, 0, 7); ctx.fill(); ctx.stroke();
  } else if (k === "gorra") {
    const d = dir < 0 ? -1 : 1;
    ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, arriba + s * .03, s * .2, s * .14, 0, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = tono(col, -.25); ctx.beginPath(); ctx.ellipse(x + d * s * .2, arriba + s * .03, s * .14, s * .035, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(x, arriba - s * .1, s * .025, 0, 7); ctx.fill();
  } else if (k === "gafas") {
    ctx.strokeStyle = col; ctx.lineWidth = s * .025;
    [-1, 1].forEach(l => { ctx.beginPath(); ctx.arc(x + l * s * sep, oy, s * .1, 0, 7); ctx.stroke(); });
    ctx.beginPath(); ctx.moveTo(x - s * (sep - .1), oy); ctx.lineTo(x + s * (sep - .1), oy); ctx.stroke();
  } else if (k === "lazo") {
    const bx = x - s * .2, by = arriba + s * .04;
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx - s * .13, by - s * .08); ctx.lineTo(bx - s * .13, by + s * .08); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + s * .13, by - s * .08); ctx.lineTo(bx + s * .13, by + s * .08); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(bx, by, s * .035, 0, 7); ctx.fill(); ctx.stroke();
  } else if (k === "auriculares") {
    ctx.strokeStyle = "#1f2937"; ctx.lineWidth = s * .045; ctx.beginPath(); ctx.arc(x, hy, s * .34, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    ctx.fillStyle = col; [-1, 1].forEach(l => { rrect(x + l * s * .34 - s * .06, hy - s * .1, s * .12, s * .18, s * .05); ctx.fill(); ctx.lineWidth = s * .02; ctx.stroke(); });
  } else if (k === "bufanda") {
    ctx.fillStyle = col; rrect(x - s * .14, cy - s * .13, s * .28, s * .08, s * .04); ctx.fill(); ctx.stroke();
    const d = dir < 0 ? -1 : 1;
    ctx.save(); ctx.translate(x - d * s * .08, cy - s * .08); ctx.rotate(-d * .25); rrect(-s * .035, 0, s * .07, s * .17, s * .02); ctx.fill(); ctx.stroke(); ctx.restore();
    ctx.strokeStyle = tono(col, .45); ctx.lineWidth = s * .015; ctx.beginPath(); ctx.moveTo(x - s * .1, cy - s * .09); ctx.lineTo(x + s * .1, cy - s * .09); ctx.stroke();
  } else if (k === "mochila") {
    const d = dir < 0 ? -1 : 1;
    ctx.fillStyle = col; rrect(x - d * s * .13 - s * .1, cy - s * .1, s * .2, s * .24, s * .06); ctx.fill(); ctx.stroke();
    ctx.fillStyle = tono(col, -.2); rrect(x - d * s * .13 - s * .07, cy + s * .02, s * .14, s * .08, s * .03); ctx.fill();
  }
}
function fideo(x1, y1, cx, cy, x2, y2, s, color) {
  ctx.strokeStyle = "#1f2937"; ctx.lineWidth = s * .055; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo(cx, cy, x2, y2); ctx.stroke();
  ctx.strokeStyle = color; ctx.lineWidth = s * .032;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo(cx, cy, x2, y2); ctx.stroke();
}
function ojazos(x, y, s, t, dir, sep = .1, r = .085) {
  const parp = (t % 4) < .12, mira = (dir || 1) * s * .02;
  [-1, 1].forEach(l => {
    const ox = x + l * s * sep;
    ctx.fillStyle = "#fff"; ctx.strokeStyle = "#1f2937"; ctx.lineWidth = s * .018;
    if (parp) { ctx.beginPath(); ctx.moveTo(ox - s * r, y); ctx.lineTo(ox + s * r, y); ctx.stroke(); return; }
    ctx.beginPath(); ctx.ellipse(ox, y, s * r, s * r * 1.12, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#111827"; ctx.beginPath(); ctx.arc(ox + mira, y + s * .012, s * r * .55, 0, 7); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(ox + mira - s * r * .2, y - s * r * .2, s * r * .2, 0, 7); ctx.fill();
  });
}
function sonrisa(x, y, s, abierta, claro) {
  ctx.strokeStyle = claro ? "#e5e7eb" : "#1f2937"; ctx.lineWidth = s * .022; ctx.lineCap = "round";
  if (abierta) {
    ctx.fillStyle = "#7f1d1d"; ctx.beginPath(); ctx.arc(x, y, s * .06, 0, Math.PI); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#fb7185"; ctx.beginPath(); ctx.arc(x, y + s * .035, s * .03, Math.PI, 0); ctx.fill();
  } else { ctx.beginPath(); ctx.arc(x, y - s * .01, s * .05, .25, Math.PI - .25); ctx.stroke(); }
}
function mofletes(x, y, s, sep) {
  ctx.fillStyle = "rgba(244,114,182,.55)";
  ctx.beginPath(); ctx.ellipse(x - s * sep, y, s * .04, s * .025, 0, 0, 7); ctx.ellipse(x + s * sep, y, s * .04, s * .025, 0, 0, 7); ctx.fill();
}
// ---- cabezas extra para el taller (dibujos propios). Cada una devuelve [altura ojos, altura boca, separación ojos, x de la cara] ----
const _c = (x, y, r, f) => { ctx.fillStyle = f; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.stroke(); };
const _e = (x, y, rx, ry, g, f) => { ctx.fillStyle = f; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, g, 0, 7); ctx.fill(); ctx.stroke(); };
const _p = (x, y, s, pts, f) => { ctx.fillStyle = f; ctx.beginPath(); pts.forEach(([px, py], i) => i ? ctx.lineTo(x + px * s, y + py * s) : ctx.moveTo(x + px * s, y + py * s)); ctx.closePath(); ctx.fill(); ctx.stroke(); };
const _brillo = (x, y, s) => { ctx.fillStyle = "rgba(255,255,255,.6)"; ctx.beginPath(); ctx.ellipse(x, y, s * .06, s * .035, -.7, 0, 7); ctx.fill(); };
const CABEZAS_EXTRA = {
  burbuja: ["Burbuja", "#a5f3fc", (C, x, y, s, t) => {
    const r = s * (.31 + Math.sin(t * 2) * .008);
    ctx.globalAlpha = .45; ctx.fillStyle = C; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
    ctx.strokeStyle = tono(C, -.35); ctx.stroke();
    ["#f472b6", "#facc15", "#60a5fa"].forEach((cc, i) => { ctx.strokeStyle = cc; ctx.lineWidth = s * .015; ctx.beginPath(); ctx.arc(x, y, r - s * (.03 + i * .018), Math.PI * 1.05, Math.PI * 1.4); ctx.stroke(); });
    ctx.fillStyle = "rgba(255,255,255,.85)"; ctx.beginPath(); ctx.ellipse(x + s * .14, y - s * .16, s * .07, s * .035, .7, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(x + s * .21, y - s * .07, s * .02, 0, 7); ctx.fill();
    ctx.strokeStyle = "#1f2937"; ctx.lineWidth = s * .03; return [y - s * .03, y + s * .1, .1];
  }],
  jeringuilla: ["Jeringuilla", "#38bdf8", (C, x, y, s) => {
    // de pie, con el pincho hacia arriba y sin la parte de apretar
    ctx.strokeStyle = "#64748b"; ctx.lineWidth = s * .018; ctx.beginPath(); ctx.moveTo(x, y - s * .36); ctx.lineTo(x, y - s * .56); ctx.stroke();
    ctx.strokeStyle = "#1f2937"; ctx.lineWidth = s * .03;
    ctx.fillStyle = "#cbd5e1"; ctx.beginPath(); ctx.moveTo(x - s * .08, y - s * .27); ctx.lineTo(x - s * .04, y - s * .37); ctx.lineTo(x + s * .04, y - s * .37); ctx.lineTo(x + s * .08, y - s * .27); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#f1f5f9"; rrect(x - s * .23, y - s * .29, s * .46, s * .6, s * .09); ctx.fill(); ctx.stroke();
    ctx.save(); rrect(x - s * .23, y - s * .29, s * .46, s * .6, s * .09); ctx.clip();
    ctx.fillStyle = C; ctx.globalAlpha = .55; ctx.fillRect(x - s * .25, y - s * .02, s * .5, s * .35); ctx.globalAlpha = 1; ctx.restore();
    ctx.lineWidth = s * .015; for (let i = 0; i < 6; i++) { const ly = y - s * .2 + i * s * .08; ctx.beginPath(); ctx.moveTo(x + s * .23, ly); ctx.lineTo(x + s * (i % 2 ? .17 : .13), ly); ctx.stroke(); }
    ctx.lineWidth = s * .03;
    return [y - s * .1, y + s * .05, .09, x - s * .03];
  }],
  reloj: ["Reloj de bolsillo", "#eab308", (C, x, y, s, t) => {
    // reloj antiguo de bolsillo: corona y anilla arriba y una cadena colgando
    ctx.strokeStyle = "#a16207"; ctx.lineWidth = s * .02;
    for (let k = 0; k <= 16; k++) { const u = k / 16, v = 1 - u, cx = x + s * (v * v * .06 + 2 * u * v * .5 + u * u * .36), cy = y + s * (v * v * -.43 + 2 * u * v * -.35 + u * u * .3); ctx.beginPath(); ctx.ellipse(cx, cy, s * .026, s * .016, k % 2 ? .9 : -.6, 0, 7); ctx.stroke(); }
    ctx.strokeStyle = "#1f2937"; ctx.lineWidth = s * .03;
    ctx.strokeStyle = C; ctx.lineWidth = s * .035; ctx.beginPath(); ctx.arc(x, y - s * .41, s * .06, 0, 7); ctx.stroke();
    ctx.strokeStyle = "#1f2937"; ctx.lineWidth = s * .03;
    ctx.fillStyle = tono(C, -.15); rrect(x - s * .05, y - s * .38, s * .1, s * .08, s * .02); ctx.fill(); ctx.stroke();
    _c(x, y, s * .31, C); _c(x, y, s * .25, "#fffbeb");
    ctx.fillStyle = "#1f2937"; for (let i = 0; i < 12; i++) { const g = i * Math.PI / 6, r1 = s * (i % 3 ? .22 : .2); ctx.fillRect(x + Math.cos(g) * r1 - s * .01, y + Math.sin(g) * r1 - s * .01, s * .02, s * .02); }
    const ah = t * .2 - Math.PI / 2, am = t * 2.4 - Math.PI / 2; ctx.lineCap = "round";
    ctx.lineWidth = s * .025; ctx.beginPath(); ctx.moveTo(x, y + s * .03); ctx.lineTo(x + Math.cos(ah) * s * .09, y + s * .03 + Math.sin(ah) * s * .09); ctx.stroke();
    ctx.strokeStyle = "#dc2626"; ctx.lineWidth = s * .014; ctx.beginPath(); ctx.moveTo(x, y + s * .03); ctx.lineTo(x + Math.cos(am) * s * .14, y + s * .03 + Math.sin(am) * s * .14); ctx.stroke();
    ctx.strokeStyle = "#1f2937"; ctx.lineWidth = s * .03; return [y - s * .08, y + s * .13, .1];
  }],
  pila: ["Caja con pila", "#fb923c", (C, x, y, s, t) => {
    ctx.fillStyle = C; rrect(x - s * .3, y - s * .27, s * .6, s * .54, s * .08); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,.25)"; rrect(x - s * .26, y - s * .24, s * .2, s * .07, s * .03); ctx.fill();
    // trampilla de la frente: de vez en cuando se abre y se ve la pila cargando
    const ab = (t % 5) < 1.6, hx = x - s * .13, hy = y - s * .25, hw = s * .26, hh = s * .13;
    ctx.fillStyle = "#1f2937"; rrect(hx, hy, hw, hh, s * .02); ctx.fill();
    if (ab) {
      ctx.fillStyle = "#e5e7eb"; ctx.fillRect(hx + hw * .1, hy + hh * .2, hw * .72, hh * .6); ctx.fillRect(hx + hw * .82, hy + hh * .38, hw * .08, hh * .24);
      const n = 1 + Math.floor((t % 5) * 2.5) % 4; ctx.fillStyle = "#22c55e"; for (let i = 0; i < n; i++) ctx.fillRect(hx + hw * (.14 + i * .17), hy + hh * .3, hw * .14, hh * .4);
      ctx.fillStyle = tono(C, -.15); ctx.save(); ctx.translate(hx, hy); ctx.rotate(-1.2); rrect(0, -hh, hw, hh, s * .02); ctx.fill(); ctx.stroke(); ctx.restore();
    } else { ctx.fillStyle = tono(C, -.15); rrect(hx, hy, hw, hh, s * .02); ctx.fill(); ctx.stroke(); ctx.fillStyle = "#1f2937"; ctx.beginPath(); ctx.arc(hx + hw - s * .03, hy + hh / 2, s * .015, 0, 7); ctx.fill(); }
    return [y + s * .0, y + s * .14, .12];
  }],
  sol: ["Sol", "#facc15", (C, x, y, s, t) => {
    ctx.lineWidth = s * .02; for (let i = 0; i < 10; i++) { const g = i * Math.PI / 5 + t * .4; _p(x, y, 1, [[Math.cos(g - .18) * s * .26, Math.sin(g - .18) * s * .26], [Math.cos(g) * s * .42, Math.sin(g) * s * .42], [Math.cos(g + .18) * s * .26, Math.sin(g + .18) * s * .26]], "#fb923c"); }
    ctx.lineWidth = s * .03; _c(x, y, s * .27, C); return [y - s * .04, y + s * .1, .1];
  }],
  estrella: ["Estrella", "#fde047", (C, x, y, s) => {
    const pts = []; for (let i = 0; i < 10; i++) { const g = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .17 : .38; pts.push([Math.cos(g) * r, Math.sin(g) * r + .04]); }
    ctx.lineJoin = "round"; _p(x, y, s, pts, C); return [y + s * .0, y + s * .12, .08];
  }],
  corazon: ["Corazón", "#f43f5e", (C, x, y, s) => {
    ctx.fillStyle = C; ctx.beginPath(); ctx.moveTo(x, y + s * .32); ctx.bezierCurveTo(x - s * .5, y - s * .02, x - s * .3, y - s * .42, x, y - s * .18); ctx.bezierCurveTo(x + s * .3, y - s * .42, x + s * .5, y - s * .02, x, y + s * .32); ctx.fill(); ctx.stroke();
    _brillo(x - s * .18, y - s * .14, s); return [y - s * .04, y + s * .1, .1];
  }],
  manzana: ["Manzana", "#dc2626", (C, x, y, s) => {
    ctx.fillStyle = C; ctx.beginPath(); ctx.moveTo(x, y - s * .2); ctx.bezierCurveTo(x - s * .2, y - s * .34, x - s * .4, y - s * .14, x - s * .3, y + s * .12); ctx.bezierCurveTo(x - s * .22, y + s * .34, x - s * .05, y + s * .32, x, y + s * .28); ctx.bezierCurveTo(x + s * .05, y + s * .32, x + s * .22, y + s * .34, x + s * .3, y + s * .12); ctx.bezierCurveTo(x + s * .4, y - s * .14, x + s * .2, y - s * .34, x, y - s * .2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "#78350f"; ctx.beginPath(); ctx.moveTo(x, y - s * .2); ctx.lineTo(x + s * .03, y - s * .34); ctx.stroke(); ctx.strokeStyle = "#1f2937"; ctx.lineWidth = s * .02;
    _e(x + s * .11, y - s * .31, s * .08, s * .035, -.4, "#22c55e"); ctx.lineWidth = s * .03; _brillo(x - s * .17, y - s * .1, s); return [y - s * .02, y + s * .12, .1];
  }],
  naranja: ["Naranja", "#f97316", (C, x, y, s) => {
    _c(x, y, s * .3, C); ctx.fillStyle = "rgba(0,0,0,.1)"; [[-.15, .1], [.18, .12], [-.05, -.18], [.12, -.1], [-.2, -.05], [.05, .22]].forEach(([a, b]) => { ctx.beginPath(); ctx.arc(x + s * a, y + s * b, s * .012, 0, 7); ctx.fill(); });
    ctx.lineWidth = s * .02; _e(x + s * .08, y - s * .31, s * .08, s * .035, -.3, "#16a34a"); ctx.lineWidth = s * .03; _brillo(x - s * .15, y - s * .15, s); return [y - s * .03, y + s * .11, .1];
  }],
  limon: ["Limón", "#fde047", (C, x, y, s) => {
    ctx.fillStyle = C; ctx.beginPath(); ctx.moveTo(x - s * .42, y); ctx.quadraticCurveTo(x - s * .36, y - s * .3, x, y - s * .28); ctx.quadraticCurveTo(x + s * .36, y - s * .3, x + s * .42, y); ctx.quadraticCurveTo(x + s * .36, y + s * .3, x, y + s * .28); ctx.quadraticCurveTo(x - s * .36, y + s * .3, x - s * .42, y); ctx.fill(); ctx.stroke();
    _brillo(x - s * .15, y - s * .14, s); return [y - s * .03, y + s * .1, .1];
  }],
  sandia: ["Sandía", "#f43f5e", (C, x, y, s) => {
    ctx.fillStyle = "#16a34a"; ctx.beginPath(); ctx.moveTo(x - s * .4, y - s * .16); ctx.arc(x, y - s * .16, s * .4, 0, Math.PI); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#f0fdf4"; ctx.beginPath(); ctx.moveTo(x - s * .34, y - s * .16); ctx.arc(x, y - s * .16, s * .34, 0, Math.PI); ctx.closePath(); ctx.fill();
    ctx.fillStyle = C; ctx.beginPath(); ctx.moveTo(x - s * .3, y - s * .16); ctx.arc(x, y - s * .16, s * .3, 0, Math.PI); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#1f2937"; [[-.2, .0], [.2, .0], [-.12, .1], [.12, .1], [0, .05]].forEach(([a, b]) => { ctx.beginPath(); ctx.ellipse(x + s * a, y + s * b - s * .2 + s * .2, s * .015, s * .025, 0, 0, 7); ctx.fill(); });
    return [y - s * .09, y + s * .02, .1];
  }],
  pina: ["Piña", "#facc15", (C, x, y, s) => {
    ctx.fillStyle = "#16a34a"; ctx.lineWidth = s * .02; [[-.12, -.5, -.3], [0, -.56, 0], [.12, -.5, .3], [-.2, -.4, -.6], [.2, -.4, .6]].forEach(([a, b]) => { _p(x, y, s, [[a - .06, -.2], [a, b], [a + .06, -.2]], "#16a34a"); });
    ctx.lineWidth = s * .03; _e(x, y + s * .03, s * .26, s * .3, 0, C);
    ctx.save(); ctx.beginPath(); ctx.ellipse(x, y + s * .03, s * .26, s * .3, 0, 0, 7); ctx.clip(); ctx.strokeStyle = "rgba(161,98,7,.45)"; ctx.lineWidth = s * .015;
    for (let i = -4; i <= 4; i++) { ctx.beginPath(); ctx.moveTo(x + i * s * .1 - s * .3, y - s * .3); ctx.lineTo(x + i * s * .1 + s * .3, y + s * .36); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x + i * s * .1 + s * .3, y - s * .3); ctx.lineTo(x + i * s * .1 - s * .3, y + s * .36); ctx.stroke(); }
    ctx.restore(); ctx.strokeStyle = "#1f2937"; ctx.lineWidth = s * .03; return [y + s * .0, y + s * .13, .09];
  }],
  magdalena: ["Magdalena", "#f9a8d4", (C, x, y, s) => {
    _p(x, y, s, [[-.28, .02], [.28, .02], [.2, .32], [-.2, .32]], "#38bdf8");
    ctx.strokeStyle = "rgba(255,255,255,.6)"; ctx.lineWidth = s * .02; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(x + i * s * .1, y + s * .04); ctx.lineTo(x + i * s * .075, y + s * .3); ctx.stroke(); }
    ctx.strokeStyle = "#1f2937"; ctx.lineWidth = s * .03;
    ctx.fillStyle = C; ctx.beginPath(); ctx.moveTo(x - s * .33, y + s * .04); ctx.bezierCurveTo(x - s * .38, y - s * .2, x - s * .15, y - s * .32, x, y - s * .3); ctx.bezierCurveTo(x + s * .15, y - s * .32, x + s * .38, y - s * .2, x + s * .33, y + s * .04); ctx.closePath(); ctx.fill(); ctx.stroke();
    _c(x + s * .02, y - s * .34, s * .06, "#dc2626"); ["#facc15", "#22c55e", "#60a5fa"].forEach((cc, i) => { ctx.fillStyle = cc; ctx.fillRect(x + s * (-.2 + i * .15), y - s * (.18 - (i % 2) * .05), s * .05, s * .02); });
    return [y - s * .08, y + s * .17, .1];
  }],
  donut: ["Dónut", "#f472b6", (C, x, y, s) => {
    _c(x, y, s * .32, "#d6a15b");
    ctx.fillStyle = C; ctx.beginPath(); for (let i = 0; i <= 24; i++) { const g = i / 24 * Math.PI * 2, r = s * (.28 + (i % 2) * .02); i ? ctx.lineTo(x + Math.cos(g) * r, y + Math.sin(g) * r) : ctx.moveTo(x + Math.cos(g) * r, y + Math.sin(g) * r); } ctx.closePath(); ctx.fill();
    ["#fde047", "#60a5fa", "#fff", "#22c55e"].forEach((cc, i) => [0, 1, 2].forEach(k => { const g = i * 1.6 + k * 2.1; ctx.save(); ctx.translate(x + Math.cos(g) * s * .2, y + Math.sin(g) * s * .2); ctx.rotate(g * 3); ctx.fillStyle = cc; ctx.fillRect(-s * .025, -s * .008, s * .05, s * .016); ctx.restore(); }));
    _e(x, y - s * .15, s * .07, s * .04, 0, "#4338ca"); return [y + s * .0, y + s * .13, .1];
  }],
  helado: ["Helado", "#a7f3d0", (C, x, y, s) => {
    _p(x, y, s, [[-.2, .06], [.2, .06], [0, .45]], "#d97706");
    ctx.strokeStyle = "rgba(120,53,15,.5)"; ctx.lineWidth = s * .015; [[-.1, .3], [.1, .3]].forEach(([a]) => { ctx.beginPath(); ctx.moveTo(x + s * a * 1.6, y + s * .08); ctx.lineTo(x - s * a * .4, y + s * .38); ctx.stroke(); });
    ctx.strokeStyle = "#1f2937"; ctx.lineWidth = s * .03;
    ctx.fillStyle = C; ctx.beginPath(); ctx.arc(x, y - s * .06, s * .27, Math.PI * .9, Math.PI * 2.1); for (let i = 0; i <= 6; i++) ctx.lineTo(x + s * .26 - i * s * .087, y + s * .1 + (i % 2) * s * .05); ctx.closePath(); ctx.fill(); ctx.stroke();
    _c(x + s * .05, y - s * .34, s * .05, "#dc2626"); return [y - s * .08, y + s * .05, .1];
  }],
  piruleta: ["Piruleta", "#ec4899", (C, x, y, s, t) => {
    ctx.fillStyle = "#fff"; ctx.fillRect(x - s * .02, y - s * .58, s * .04, s * .3); ctx.strokeRect(x - s * .02, y - s * .58, s * .04, s * .3);
    _c(x, y, s * .31, "#fff"); ctx.save(); ctx.beginPath(); ctx.arc(x, y, s * .29, 0, 7); ctx.clip();
    ctx.strokeStyle = C; ctx.lineWidth = s * .07; ctx.beginPath(); for (let k = 0; k <= 80; k++) { const g = k / 80 * Math.PI * 6 + t * .5, r = k / 80 * s * .3; ctx.lineTo(x + Math.cos(g) * r, y + Math.sin(g) * r); } ctx.stroke(); ctx.restore();
    ctx.fillStyle = "rgba(255,255,255,.85)"; ctx.beginPath(); ctx.arc(x, y + s * .03, s * .17, 0, 7); ctx.fill();
    ctx.strokeStyle = "#1f2937"; ctx.lineWidth = s * .03; return [y - s * .01, y + s * .1, .08];
  }],
  galleta: ["Galleta", "#d4a373", (C, x, y, s) => {
    ctx.fillStyle = C; ctx.beginPath(); for (let i = 0; i <= 18; i++) { const g = i / 18 * Math.PI * 2, r = s * (.3 + Math.sin(i * 2.7) * .015); i ? ctx.lineTo(x + Math.cos(g) * r, y + Math.sin(g) * r) : ctx.moveTo(x + Math.cos(g) * r, y + Math.sin(g) * r); } ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#5b3a1a"; [[-.18, -.15], [.15, -.18], [-.22, .12], [.22, .1], [0, .24], [.02, -.24]].forEach(([a, b]) => { ctx.beginPath(); ctx.ellipse(x + s * a, y + s * b, s * .035, s * .028, a * 3, 0, 7); ctx.fill(); });
    return [y - s * .03, y + s * .1, .1];
  }],
  pizza: ["Pizza", "#fcd34d", (C, x, y, s) => {
    _p(x, y, s, [[-.36, -.2], [.36, -.2], [0, .36]], C);
    ctx.fillStyle = "#b45309"; rrect(x - s * .4, y - s * .3, s * .8, s * .13, s * .06); ctx.fill(); ctx.stroke();
    ctx.lineWidth = s * .015; [[-.16, -.08], [.16, -.06], [.02, .2]].forEach(([a, b]) => _c(x + s * a, y + s * b, s * .05, "#dc2626")); ctx.lineWidth = s * .03;
    return [y - s * .07, y + s * .08, .08];
  }],
  huevo: ["Huevo", "#fff7ed", (C, x, y, s) => {
    ctx.fillStyle = C; ctx.beginPath(); ctx.moveTo(x, y - s * .38); ctx.bezierCurveTo(x + s * .26, y - s * .38, x + s * .32, y + s * .1, x + s * .26, y + s * .2); ctx.bezierCurveTo(x + s * .18, y + s * .34, x - s * .18, y + s * .34, x - s * .26, y + s * .2); ctx.bezierCurveTo(x - s * .32, y + s * .1, x - s * .26, y - s * .38, x, y - s * .38); ctx.fill(); ctx.stroke();
    _brillo(x - s * .12, y - s * .2, s); return [y - s * .02, y + s * .12, .09];
  }],
  seta: ["Seta", "#dc2626", (C, x, y, s) => {
    ctx.fillStyle = "#fef3c7"; rrect(x - s * .18, y - s * .14, s * .36, s * .46, s * .12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = C; ctx.beginPath(); ctx.moveTo(x - s * .4, y - s * .08); ctx.bezierCurveTo(x - s * .42, y - s * .5, x + s * .42, y - s * .5, x + s * .4, y - s * .08); ctx.quadraticCurveTo(x, y + s * .0, x - s * .4, y - s * .08); ctx.fill(); ctx.stroke();
    ctx.lineWidth = s * .015; [[-.22, -.2, .05], [.05, -.3, .06], [.25, -.17, .04], [-.06, -.14, .035]].forEach(([a, b, r]) => _c(x + s * a, y + s * b, s * r, "#fff")); ctx.lineWidth = s * .03;
    return [y + s * .08, y + s * .19, .07];
  }],
  bellota: ["Bellota", "#c2803e", (C, x, y, s) => {
    _e(x, y + s * .06, s * .24, s * .27, 0, C);
    ctx.fillStyle = "#7c4a1e"; ctx.beginPath(); ctx.moveTo(x - s * .3, y - s * .1); ctx.bezierCurveTo(x - s * .3, y - s * .38, x + s * .3, y - s * .38, x + s * .3, y - s * .1); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "rgba(0,0,0,.3)"; ctx.lineWidth = s * .012; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(x + i * s * .1 - s * .05, y - s * .3); ctx.lineTo(x + i * s * .1 + s * .05, y - s * .11); ctx.stroke(); }
    ctx.strokeStyle = "#1f2937"; ctx.lineWidth = s * .03; ctx.beginPath(); ctx.moveTo(x, y - s * .31); ctx.lineTo(x + s * .02, y - s * .4); ctx.stroke();
    return [y + s * .04, y + s * .16, .09];
  }],
  calabaza: ["Calabaza", "#f97316", (C, x, y, s) => {
    ctx.strokeStyle = "#15803d"; ctx.lineWidth = s * .06; ctx.beginPath(); ctx.moveTo(x, y - s * .22); ctx.quadraticCurveTo(x + s * .02, y - s * .34, x + s * .08, y - s * .38); ctx.stroke(); ctx.strokeStyle = "#1f2937"; ctx.lineWidth = s * .03;
    [[-.2, .17], [.2, .17], [-.08, .2], [.08, .2]].forEach(([a, r]) => _e(x + s * a, y + s * .02, s * r, s * .26, 0, C));
    return [y - s * .02, y + s * .12, .1];
  }],
  cactus: ["Cactus", "#22c55e", (C, x, y, s) => {
    ctx.fillStyle = C; rrect(x - s * .42, y - s * .15, s * .14, s * .25, s * .07); ctx.fill(); ctx.stroke(); rrect(x + s * .28, y - s * .22, s * .14, s * .25, s * .07); ctx.fill(); ctx.stroke();
    rrect(x - s * .38, y + s * .02, s * .2, s * .1, s * .05); ctx.fill(); rrect(x + s * .18, y - s * .04, s * .2, s * .1, s * .05); ctx.fill();
    rrect(x - s * .22, y - s * .34, s * .44, s * .66, s * .2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "rgba(20,83,45,.6)"; ctx.lineWidth = s * .012; [[-.17, -.18], [.17, -.12], [-.17, .2], [.17, .22], [-.36, -.05], [.36, -.12]].forEach(([a, b]) => { ctx.beginPath(); ctx.moveTo(x + s * a - s * .03, y + s * b); ctx.lineTo(x + s * a + s * .03, y + s * b - s * .02); ctx.stroke(); });
    ctx.strokeStyle = "#1f2937"; ctx.lineWidth = s * .02; for (let i = 0; i < 5; i++) { const g = i * Math.PI * 2 / 5; _e(x + Math.cos(g) * s * .05, y - s * .37 + Math.sin(g) * s * .04, s * .04, s * .025, g, "#f472b6"); } _c(x, y - s * .37, s * .025, "#facc15");
    ctx.lineWidth = s * .03; return [y - s * .06, y + s * .08, .08];
  }],
  pez: ["Pez", "#38bdf8", (C, x, y, s, t, a) => {
    const d = a.dir < 0 ? -1 : 1, tx = x - d * s * .26;
    _p(tx, y, s, [[0, 0], [-d * .2, -.18 + Math.sin(t * 6) * .02], [-d * .2, .18 + Math.sin(t * 6) * .02]], tono(C, -.2));
    _p(x, y, s, [[-d * .02, -.22], [-d * .14, -.36], [d * .12, -.24]], tono(C, -.2));
    _e(x, y, s * .32, s * .24, 0, C);
    ctx.fillStyle = "rgba(255,255,255,.35)"; [[-.1, .08], [0, .12], [-.05, -.02]].forEach(([a2, b]) => { ctx.beginPath(); ctx.arc(x + d * s * a2, y + s * b, s * .04, 0, Math.PI); ctx.fill(); });
    return [y - s * .06, y + s * .08, .07, x + d * s * .1];
  }],
  rana: ["Rana", "#4ade80", (C, x, y, s) => {
    _c(x - s * .15, y - s * .17, s * .11, C); _c(x + s * .15, y - s * .17, s * .11, C);
    _e(x, y + s * .04, s * .36, s * .24, 0, C);
    ctx.fillStyle = "rgba(244,114,182,.5)"; ctx.beginPath(); ctx.ellipse(x - s * .24, y + s * .08, s * .045, s * .03, 0, 0, 7); ctx.ellipse(x + s * .24, y + s * .08, s * .045, s * .03, 0, 0, 7); ctx.fill();
    return [y - s * .17, y + s * .1, .15];
  }],
  balon: ["Balón", "#ffffff", (C, x, y, s, t) => {
    _c(x, y, s * .3, C); ctx.save(); ctx.beginPath(); ctx.arc(x, y, s * .29, 0, 7); ctx.clip(); ctx.fillStyle = "#111827";
    const pent = (cx, cy, r, g) => { ctx.beginPath(); for (let i = 0; i < 5; i++) ctx.lineTo(cx + Math.cos(g + i * 1.2566) * r, cy + Math.sin(g + i * 1.2566) * r); ctx.closePath(); ctx.fill(); };
    pent(x, y - s * .2, s * .08, -Math.PI / 2); pent(x - s * .3, y + s * .05, s * .09, 0); pent(x + s * .3, y + s * .05, s * .09, Math.PI); pent(x - s * .17, y + s * .32, s * .08, 0); pent(x + s * .17, y + s * .32, s * .08, 0);
    ctx.restore(); return [y - s * .01, y + s * .12, .1];
  }],
  bombilla: ["Bombilla", "#fef08a", (C, x, y, s, t) => {
    ctx.shadowColor = C; ctx.shadowBlur = s * (.15 + Math.sin(t * 3) * .05); _c(x, y - s * .06, s * .3, C); ctx.shadowBlur = 0;
    ctx.fillStyle = "#9ca3af"; for (let i = 0; i < 3; i++) { rrect(x - s * .14 + i * s * .01, y + s * .2 + i * s * .06, s * .28 - i * s * .02, s * .06, s * .02); ctx.fill(); ctx.stroke(); }
    _brillo(x - s * .14, y - s * .2, s); return [y - s * .09, y + s * .06, .1];
  }],
  cohete: ["Cohete", "#e5e7eb", (C, x, y, s, t) => {
    _p(x, y, s, [[-.16, .1], [-.3, .3], [-.14, .26]], "#dc2626"); _p(x, y, s, [[.16, .1], [.3, .3], [.14, .26]], "#dc2626");
    ctx.fillStyle = C; ctx.beginPath(); ctx.moveTo(x, y - s * .44); ctx.bezierCurveTo(x + s * .24, y - s * .3, x + s * .22, y + s * .1, x + s * .16, y + s * .28); ctx.lineTo(x - s * .16, y + s * .28); ctx.bezierCurveTo(x - s * .22, y + s * .1, x - s * .24, y - s * .3, x, y - s * .44); ctx.fill(); ctx.stroke();
    ctx.save(); ctx.clip(); ctx.fillStyle = "#dc2626"; ctx.fillRect(x - s * .3, y - s * .5, s * .6, s * .16); ctx.restore(); ctx.beginPath(); ctx.moveTo(x - s * .19, y - s * .34); ctx.lineTo(x + s * .19, y - s * .34); ctx.stroke();
    _c(x, y - s * .2, s * .06, "#7dd3fc");
    return [y - s * .02, y + s * .13, .08];
  }],
  planeta: ["Planeta", "#a855f7", (C, x, y, s) => {
    ctx.strokeStyle = "#fbbf24"; ctx.lineWidth = s * .05; ctx.beginPath(); ctx.ellipse(x, y, s * .46, s * .12, -.25, Math.PI, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = "#1f2937"; ctx.lineWidth = s * .03; _c(x, y, s * .27, C);
    ctx.fillStyle = "rgba(255,255,255,.18)"; ctx.fillRect(x - s * .25, y - s * .12, s * .5, s * .05);
    ctx.strokeStyle = "#fbbf24"; ctx.lineWidth = s * .05; ctx.beginPath(); ctx.ellipse(x, y, s * .46, s * .12, -.25, 0, Math.PI); ctx.stroke();
    ctx.strokeStyle = "#1f2937"; ctx.lineWidth = s * .03; return [y - s * .1, y + s * .0, .1];
  }],
  copo: ["Copo de nieve", "#bae6fd", (C, x, y, s, t) => {
    ctx.strokeStyle = "#e0f2fe"; ctx.lineCap = "round"; ctx.lineWidth = s * .05;
    for (let i = 0; i < 6; i++) { const g = i * Math.PI / 3 + t * .2, cx = Math.cos(g), cy = Math.sin(g); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + cx * s * .42, y + cy * s * .42); ctx.stroke();
      [.28, .36].forEach(r => [-1, 1].forEach(l => { ctx.beginPath(); ctx.moveTo(x + cx * s * r, y + cy * s * r); ctx.lineTo(x + Math.cos(g + l * .5) * s * (r + .07), y + Math.sin(g + l * .5) * s * (r + .07)); ctx.stroke(); })); }
    ctx.strokeStyle = "#1f2937"; ctx.lineWidth = s * .03; _c(x, y, s * .21, C); return [y - s * .04, y + s * .08, .08];
  }],
  diamante: ["Diamante", "#67e8f9", (C, x, y, s) => {
    _p(x, y, s, [[-.36, -.1], [-.2, -.3], [.2, -.3], [.36, -.1], [0, .36]], C);
    ctx.fillStyle = "rgba(255,255,255,.4)"; ctx.beginPath(); ctx.moveTo(x - s * .2, y - s * .3); ctx.lineTo(x - s * .08, y - s * .1); ctx.lineTo(x - s * .36, y - s * .1); ctx.closePath(); ctx.fill();
    ctx.lineWidth = s * .015; ctx.beginPath(); ctx.moveTo(x - s * .36, y - s * .1); ctx.lineTo(x + s * .36, y - s * .1); ctx.moveTo(x - s * .2, y - s * .3); ctx.lineTo(x - s * .08, y - s * .1); ctx.lineTo(x, y - s * .3); ctx.lineTo(x + s * .08, y - s * .1); ctx.lineTo(x + s * .2, y - s * .3); ctx.stroke();
    ctx.lineWidth = s * .03; return [y + s * .0, y + s * .11, .08];
  }],
  miel: ["Tarro de miel", "#f59e0b", (C, x, y, s) => {
    ctx.fillStyle = C; rrect(x - s * .28, y - s * .2, s * .56, s * .5, s * .14); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#fef3c7"; rrect(x - s * .25, y - s * .34, s * .5, s * .14, s * .05); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "#dc2626"; ctx.lineWidth = s * .025; ctx.beginPath(); ctx.moveTo(x - s * .24, y - s * .22); ctx.lineTo(x + s * .24, y - s * .22); ctx.stroke();
    ctx.strokeStyle = "#1f2937"; ctx.lineWidth = s * .03; ctx.fillStyle = tono(C, .25); ctx.beginPath(); ctx.moveTo(x - s * .22, y - s * .2); ctx.quadraticCurveTo(x - s * .15, y - s * .08, x - s * .1, y - s * .2); ctx.quadraticCurveTo(x + s * .05, y - s * .05, x + s * .12, y - s * .2); ctx.fill();
    _brillo(x + s * .17, y - s * .05, s); return [y + s * .02, y + s * .15, .09];
  }],
  bola8: ["Bola de billar", "#111827", (C, x, y, s) => {
    _c(x, y, s * .3, C); ctx.lineWidth = s * .015; _c(x + s * .13, y - s * .17, s * .075, "#fff"); ctx.lineWidth = s * .03;
    ctx.fillStyle = "#111827"; ctx.font = `bold ${s * .1}px sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("8", x + s * .13, y - s * .165); ctx.textBaseline = "alphabetic";
    _brillo(x - s * .16, y - s * .17, s); return [y + s * .0, y + s * .13, .1, x - s * .02, true];
  }],
  pinata: ["Piñata de gato", "#f472b6", (C, x, y, s, t) => {
    const ore = (l) => { _p(x, y, s, [[l * .1, -.22], [l * .3, -.44], [l * .32, -.16]], C); ctx.strokeStyle = "#facc15"; ctx.lineWidth = s * .018; for (let i = 0; i < 5; i++) { const g = -Math.PI / 2 + (i - 2) * .35 + Math.sin(t * 3 + i) * .1; ctx.beginPath(); ctx.moveTo(x + l * s * .3, y - s * .44); ctx.lineTo(x + l * s * .3 + Math.cos(g) * s * .1, y - s * .44 + Math.sin(g) * s * .1); ctx.stroke(); } ctx.strokeStyle = "#1f2937"; ctx.lineWidth = s * .03; };
    ore(-1); ore(1);
    ctx.fillStyle = C; rrect(x - s * .32, y - s * .26, s * .64, s * .54, s * .16); ctx.fill(); ctx.stroke();
    ctx.save(); rrect(x - s * .32, y - s * .26, s * .64, s * .54, s * .16); ctx.clip();
    ["#facc15", "#38bdf8", "#a855f7", "#22c55e", "#fb923c"].forEach((cc, i) => { ctx.fillStyle = cc; for (let k = 0; k < 8; k++) { ctx.beginPath(); ctx.moveTo(x - s * .34 + k * s * .09, y - s * .2 + i * s * .11); ctx.lineTo(x - s * .3 + k * s * .09, y - s * .14 + i * s * .11); ctx.lineTo(x - s * .26 + k * s * .09, y - s * .2 + i * s * .11); ctx.fill(); } });
    ctx.restore(); ctx.strokeStyle = "#1f2937";
    ctx.lineWidth = s * .012; [-1, 1].forEach(l => [0, 1].forEach(k => { ctx.beginPath(); ctx.moveTo(x + l * s * .14, y + s * (.1 + k * .04)); ctx.lineTo(x + l * s * .3, y + s * (.08 + k * .07)); ctx.stroke(); })); ctx.lineWidth = s * .03;
    return [y - s * .04, y + s * .1, .11];
  }],
  dardo: ["Dardo", "#ef4444", (C, x, y, s) => {
    // dardo de pie con la punta hacia arriba: punta, cuerpo con la cara y aletas abajo
    _p(x, y, s, [[-.04, .18], [-.22, .3], [-.22, .37], [-.04, .31]], tono(C, .25)); _p(x, y, s, [[.04, .18], [.22, .3], [.22, .37], [.04, .31]], tono(C, .25));
    ctx.fillStyle = "#9ca3af"; ctx.fillRect(x - s * .03, y + s * .14, s * .06, s * .2); ctx.strokeRect(x - s * .03, y + s * .14, s * .06, s * .2);
    _p(x, y, s, [[-.035, -.34], [0, -.56], [.035, -.34]], "#cbd5e1");
    const cuerpo = () => { ctx.beginPath(); ctx.moveTo(x - s * .05, y - s * .34); ctx.quadraticCurveTo(x - s * .24, y - s * .26, x - s * .22, y - s * .02); ctx.quadraticCurveTo(x - s * .2, y + s * .14, x, y + s * .18); ctx.quadraticCurveTo(x + s * .2, y + s * .14, x + s * .22, y - s * .02); ctx.quadraticCurveTo(x + s * .24, y - s * .26, x + s * .05, y - s * .34); ctx.closePath(); };
    ctx.fillStyle = C; cuerpo(); ctx.fill(); ctx.save(); ctx.clip();
    ctx.strokeStyle = "rgba(255,255,255,.5)"; ctx.lineWidth = s * .02; [-.22, .1].forEach(b => { ctx.beginPath(); ctx.moveTo(x - s * .3, y + s * b); ctx.lineTo(x + s * .3, y + s * b); ctx.stroke(); });
    ctx.restore(); ctx.strokeStyle = "#1f2937"; ctx.lineWidth = s * .03; cuerpo(); ctx.stroke();
    return [y - s * .1, y + s * .03, .085];
  }],
  gatopapel: ["Gato de papel", "#fde68a", (C, x, y, s) => {
    _p(x, y, s, [[-.3, -.14], [-.3, -.42], [-.1, -.24]], tono(C, -.15)); _p(x, y, s, [[.3, -.14], [.3, -.42], [.1, -.24]], tono(C, -.15));
    const hx = []; for (let i = 0; i < 6; i++) { const g = i * Math.PI / 3; hx.push([Math.cos(g) * .34, Math.sin(g) * .3]); } _p(x, y, s, hx, C);
    ctx.lineWidth = s * .012; ctx.strokeStyle = "rgba(120,53,15,.5)"; ctx.beginPath(); hx.forEach(([a, b]) => { ctx.moveTo(x, y); ctx.lineTo(x + a * s, y + b * s); }); ctx.stroke();
    ctx.strokeStyle = "#1f2937"; [-1, 1].forEach(l => { ctx.beginPath(); ctx.moveTo(x + l * s * .16, y + s * .1); ctx.lineTo(x + l * s * .32, y + s * .07); ctx.stroke(); }); ctx.lineWidth = s * .03;
    return [y - s * .06, y + s * .1, .12];
  }],
};
Object.entries(CABEZAS_EXTRA).forEach(([k, v]) => { COLOR_CABEZA[k] = v[1]; });
function cabezaJuguete(a, x, y, s, t) {
  // y = centro de la cabeza. Devuelve [altura ojos, altura boca, separación ojos, x de la cara]
  ctx.lineWidth = s * .03; ctx.strokeStyle = "#1f2937"; ctx.lineJoin = "round";
  const C = a.col; switch (a.forma || a.tipo) {
    case "tele": { // la tele verde de siempre, ahora como cabeza
      ctx.strokeStyle = "#374151"; ctx.lineWidth = s * .04;
      ctx.beginPath(); ctx.moveTo(x + s * .05, y - s * .26); ctx.quadraticCurveTo(x + s * .15, y - s * .43, x + s * .22, y - s * .48); ctx.stroke();
      estrella(x + s * .22, y - s * .5, s * .08, a.malo ? "#ef4444" : "#facc15", t * 2);
      ctx.fillStyle = C || "#4ade80"; ctx.strokeStyle = !C || C === "#4ade80" ? "#166534" : "#1f2937"; ctx.lineWidth = s * .04;
      rrect(x - s * .38, y - s * .27, s * .76, s * .5, s * .12); ctx.fill(); ctx.stroke();
      const px = a.dir < 0 ? x - s * .1 : x - s * .31;
      ctx.fillStyle = "#0f172a"; rrect(px, y - s * .2, s * .41, s * .36, s * .09); ctx.fill();
      const bx = a.dir < 0 ? x - s * .25 : x + s * .22;
      ctx.fillStyle = "#facc15"; ctx.beginPath(); ctx.arc(bx, y - s * .09, s * .05, 0, 7); ctx.fill();
      ctx.fillStyle = "#f87171"; ctx.beginPath(); ctx.arc(bx, y + s * .06, s * .05, 0, 7); ctx.fill();
      const fx = px + s * .205, fy = y - s * .03, parp = !a.malo && (t % 3.5) < .12, q = s * .045;
      ctx.fillStyle = a.malo ? "#ef4444" : "#67e8f9";
      if (a.malo) { ctx.shadowColor = "#ff0000"; ctx.shadowBlur = s * .15; }
      if (parp) { ctx.fillRect(fx - s * .12, fy - q / 2, q * 2, q / 2); ctx.fillRect(fx + s * .03, fy - q / 2, q * 2, q / 2); }
      else { ctx.fillRect(fx - s * .12, fy - q * 1.5, q * 2, q * 2); ctx.fillRect(fx + s * .03, fy - q * 1.5, q * 2, q * 2); }
      if (a.malo) {
        // cejas enfadadas y boca de dientes, en cuadraditos
        ctx.fillRect(fx - s * .14, fy - q * 2.6, q, q * .7); ctx.fillRect(fx - s * .14 + q, fy - q * 2.2, q, q * .7);
        ctx.fillRect(fx + s * .1, fy - q * 2.6, q, q * .7); ctx.fillRect(fx + s * .1 - q, fy - q * 2.2, q, q * .7);
        for (let i = 0; i < 5; i++) ctx.fillRect(fx - s * .1 + i * q * 1, fy + q * (1.2 + (i % 2) * .6), q * .8, q * .8);
      } else { ctx.fillRect(fx - s * .08, fy + q * 1.3, q, q); ctx.fillRect(fx - s * .08 + q, fy + q * 2, q * 2, q); ctx.fillRect(fx - s * .08 + q * 3, fy + q * 1.3, q, q); }
      ctx.shadowBlur = 0;
      return [null];
    }
    case "regalo": { // caja de regalo con lazo
      ctx.fillStyle = C || "#2dd4bf"; rrect(x - s * .3, y - s * .24, s * .6, s * .5, s * .05); ctx.fill(); ctx.stroke();
      ctx.fillStyle = C ? tono(C, .35) : "#5eead4"; rrect(x - s * .33, y - s * .3, s * .66, s * .12, s * .04); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#fbbf24"; ctx.fillRect(x - s * .05, y - s * .3, s * .1, s * .56); ctx.strokeRect(x - s * .05, y - s * .3, s * .1, s * .56);
      ctx.beginPath(); ctx.ellipse(x - s * .1, y - s * .36, s * .1, s * .06, -.5, 0, 7); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(x + s * .1, y - s * .36, s * .1, s * .06, .5, 0, 7); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y - s * .33, s * .04, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,.5)"; [[-.2, .15], [.2, .17], [-.22, -.05]].forEach(([px, py]) => { ctx.beginPath(); ctx.arc(x + s * px, y + s * py, s * .025, 0, 7); ctx.fill(); });
      return [y - s * .04, y + s * .12, .14];
    }
    case "fresa": {
      ctx.fillStyle = C || "#ef4444";
      ctx.beginPath(); ctx.moveTo(x, y + s * .32); ctx.bezierCurveTo(x - s * .2, y + s * .25, x - s * .36, y + s * .02, x - s * .32, y - s * .14);
      ctx.bezierCurveTo(x - s * .28, y - s * .3, x - s * .08, y - s * .26, x, y - s * .22); ctx.bezierCurveTo(x + s * .08, y - s * .26, x + s * .28, y - s * .3, x + s * .32, y - s * .14);
      ctx.bezierCurveTo(x + s * .36, y + s * .02, x + s * .2, y + s * .25, x, y + s * .32); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#fde68a"; [[-.2, -.12], [.22, -.1], [-.24, .06], [.25, .05], [-.12, .2], [.12, .2], [0, .26], [-.02, -.17]].forEach(([px, py]) => { ctx.beginPath(); ctx.ellipse(x + s * px, y + s * py, s * .014, s * .024, 0, 0, 7); ctx.fill(); });
      ctx.fillStyle = "#16a34a"; ctx.lineWidth = s * .02;
      for (let i = 0; i < 5; i++) { const ang = Math.PI + i * Math.PI / 4; ctx.beginPath(); ctx.ellipse(x + Math.cos(ang) * s * .1, y - s * .25 + Math.sin(ang) * s * .05, s * .09, s * .035, ang, 0, 7); ctx.fill(); ctx.stroke(); }
      ctx.strokeStyle = "#15803d"; ctx.lineWidth = s * .03; ctx.beginPath(); ctx.moveTo(x, y - s * .28); ctx.lineTo(x + s * .03, y - s * .38); ctx.stroke();
      return [y - s * .04, y + s * .1, .1];
    }
    case "margarita": {
      ctx.lineWidth = s * .018;
      for (let i = 0; i < 12; i++) { const ang = i * Math.PI / 6 + Math.sin(t) * .05; ctx.fillStyle = (a.petalos && a.petalos[i]) || "#fff"; ctx.beginPath(); ctx.ellipse(x + Math.cos(ang) * s * .27, y + Math.sin(ang) * s * .27, s * .12, s * .055, ang, 0, 7); ctx.fill(); ctx.stroke(); }
      ctx.lineWidth = s * .03;
      ctx.fillStyle = C || "#facc15"; ctx.beginPath(); ctx.arc(x, y, s * .21, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "rgba(202,138,4,.35)"; for (let i = 0; i < 9; i++) { const ang = i * 2.4, r = s * .17 * Math.sqrt(i / 9); ctx.beginPath(); ctx.arc(x + Math.cos(ang) * r, y + s * .1 + Math.sin(ang) * r * .4, s * .012, 0, 7); ctx.fill(); }
      return [y - s * .04, y + s * .09, .085];
    }
    case "brazo": { // brazo de gitano tumbado, con la espiral de crema en un lado
      ctx.fillStyle = C || "#d97706"; rrect(x - s * .3, y - s * .2, s * .62, s * .4, s * .2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,.85)"; [[-.15, -.17], [.05, -.19], [.2, -.16], [.12, -.12], [-.05, -.13]].forEach(([px, py]) => { ctx.beginPath(); ctx.arc(x + s * px, y + s * py, s * .018, 0, 7); ctx.fill(); });
      // punta cortada con la espiral
      const ex = x - s * .3;
      ctx.fillStyle = "#fde68a"; ctx.beginPath(); ctx.ellipse(ex, y, s * .12, s * .2, 0, 0, 7); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "#ec4899"; ctx.lineWidth = s * .028; ctx.beginPath();
      for (let k = 0; k <= 60; k++) { const ang = k / 60 * Math.PI * 5, r = k / 60; ctx.lineTo(ex + Math.cos(ang) * s * .1 * r, y + Math.sin(ang) * s * .17 * r); } ctx.stroke();
      ctx.strokeStyle = "#1f2937"; ctx.lineWidth = s * .03;
      return [y - s * .03, y + s * .1, .085, x + s * .1];
    }
    case "chicle": { // bola de chicle roja y brillante
      ctx.fillStyle = C || "#ef4444"; ctx.beginPath(); ctx.arc(x, y, s * .3, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,.75)"; ctx.beginPath(); ctx.ellipse(x - s * .15, y - s * .16, s * .07, s * .04, -.7, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(x - s * .05, y - s * .22, s * .02, 0, 7); ctx.fill();
      // globito de chicle que se hincha y se deshincha
      const g = (Math.sin(t * 1.5) + 1) / 2;
      if (g > .3) { ctx.fillStyle = "rgba(249,168,212,.9)"; ctx.lineWidth = s * .015; ctx.beginPath(); ctx.arc(x + s * .24, y + s * .17, s * .03 + g * s * .07, 0, 7); ctx.fill(); ctx.stroke(); }
      return [y - s * .05, y + s * .1, .1];
    }
    case "luna": { // media luna
      ctx.fillStyle = C || "#fde047";
      ctx.beginPath(); ctx.arc(x, y, s * .32, Math.PI * .28, Math.PI * 1.72); ctx.arc(x + s * .2, y, s * .27, Math.PI * 1.5 + .25, Math.PI * .5 - .25, true); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "rgba(202,138,4,.3)"; [[-.2, -.12, .04], [-.24, .14, .03]].forEach(([px, py, r]) => { ctx.beginPath(); ctx.arc(x + s * px, y + s * py, s * r, 0, 7); ctx.fill(); });
      estrella(x + s * .26, y - s * .22, s * .05, "#fef9c3", t); estrella(x + s * .3, y + s * .2, s * .035, "#fef9c3", -t);
      return [y - s * .04, y + s * .09, .058, x - s * .19];
    }
    case "cubo": { // cubo blanco en 3D
      const l = s * .27, d = s * .1;
      ctx.fillStyle = C ? tono(C, -.12) : "#e2e8f0"; ctx.beginPath(); ctx.moveTo(x + l, y - l + d); ctx.lineTo(x + l + d, y - l); ctx.lineTo(x + l + d, y + l - d); ctx.lineTo(x + l, y + l); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = C ? tono(C, .2) : "#f1f5f9"; ctx.beginPath(); ctx.moveTo(x - l, y - l + d); ctx.lineTo(x - l + d, y - l); ctx.lineTo(x + l + d, y - l); ctx.lineTo(x + l, y - l + d); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = C || "#fff"; ctx.fillRect(x - l, y - l + d, l * 2, l * 2 - d); ctx.strokeRect(x - l, y - l + d, l * 2, l * 2 - d);
      ctx.fillStyle = "#38bdf8"; ctx.fillRect(x - l, y + l - s * .07, l * 2, s * .04);
      return [y - s * .02, y + s * .12, .1];
    }
  }
  const ex = CABEZAS_EXTRA[a.forma || a.tipo];
  if (ex) { const r = ex[2](C || ex[1], x, y, s, t, a); ctx.strokeStyle = "#1f2937"; ctx.lineWidth = s * .03; ctx.globalAlpha = 1; ctx.shadowBlur = 0; ctx.lineCap = "butt"; return r; }
  return [y, y + s * .1, .1];
}
function ojosMalos(x, y, s, sep, enfado, mira) {
  [-1, 1].forEach(l => {
    const ox = x + l * s * sep;
    ctx.fillStyle = "#0b0b12"; ctx.beginPath(); ctx.ellipse(ox, y, s * .08, s * .085, 0, 0, 7); ctx.fill();
    ctx.fillStyle = enfado ? "#ff2d2d" : "#dc2626"; ctx.shadowColor = "#ff0000"; ctx.shadowBlur = enfado ? s * .22 : s * .08;
    ctx.beginPath(); ctx.arc(ox + Math.cos(mira) * s * .018, y + Math.sin(mira) * s * .018, s * .045, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(ox + Math.cos(mira) * s * .025 - s * .012, y + Math.sin(mira) * s * .02 - s * .012, s * .014, 0, 7); ctx.fill();
    // ceja enfadada
    ctx.strokeStyle = "#0b0b12"; ctx.lineWidth = s * .03; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(ox - l * s * .08, y - s * .11); ctx.lineTo(ox + l * s * .06, y - s * .065); ctx.stroke();
  });
}
function dientes(x, y, s, enfado) {
  const an = enfado ? s * .12 : s * .1, al = enfado ? s * .07 : s * .045;
  ctx.fillStyle = "#0b0b12"; ctx.beginPath(); ctx.moveTo(x - an, y - al * .3); ctx.quadraticCurveTo(x, y + al * 2, x + an, y - al * .3); ctx.quadraticCurveTo(x, y + al * .4, x - an, y - al * .3); ctx.fill();
  ctx.fillStyle = "#fff";
  for (let i = 0; i < 5; i++) { const tx = x - an * .75 + i * an * 1.5 / 5, ty = y - al * .05 + Math.sin(i / 4 * Math.PI) * al * .35; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx + an * .15, ty + al * .55); ctx.lineTo(tx + an * .3, ty); ctx.fill(); }
}
// mal = { alto, negro, garras, enfado, mira } para los malos
function dibujarJuguete(x, y, s, a, t, andando, mal) {
  const asp = a.asp || aspecto(a.tipo), f = a.fase || 0;
  const pas = andando ? Math.sin(f) : 0, bote = andando ? Math.abs(Math.sin(f)) * s * .05 : Math.sin(t * 2 + x) * s * .012;
  const alto = mal ? mal.alto || 0 : 0;
  const cy = y + s * .12 - bote - alto * s; // centro del cuerpecito
  const colPat = mal && mal.negro ? "#111114" : asp.cPat;
  if (asp.extra === "mochila") complemento("mochila", x, cy - s * .34, cy, s, asp.cExtra, a.dir);
  // piernas de fideo
  [-1, 1].forEach(l => {
    const px = x + l * s * .06, pie = x + l * s * .13 + l * pas * s * .07 * (l < 0 ? 1 : -1);
    fideo(px, cy + s * .08, px + l * s * .09, (cy + y) / 2 + s * .14, pie, y + s * .41, s, colPat);
    ctx.fillStyle = mal && mal.negro ? "#111114" : asp.cZap; ctx.strokeStyle = "#1f2937"; ctx.lineWidth = s * .018;
    ctx.beginPath(); ctx.ellipse(pie + l * s * .02, y + s * .44, s * .075, s * .045, 0, 0, 7); ctx.fill(); ctx.stroke();
  });
  // brazos de fideo que se mueven
  [-1, 1].forEach(l => {
    if (a.brazo && a.brazo.lado === l) return;
    const sw = (andando ? pas * l : Math.sin(t * 2.2 + l)) * s * .09;
    const largo = mal && mal.negro ? .08 : 0;
    const hx = x + l * s * (.3 + largo), hy = cy + s * (.06 + largo) + sw;
    fideo(x + l * s * .08, cy - s * .04, x + l * s * (.28 + largo), cy - s * .12, hx, hy, s, colPat);
    if (mal && mal.garras) {
      ctx.strokeStyle = "#111114"; ctx.lineWidth = s * .025; ctx.lineCap = "round";
      ctx.beginPath(); for (let k = -1; k <= 1; k++) { ctx.moveTo(hx, hy); ctx.quadraticCurveTo(hx + l * s * .05 + k * s * .03, hy + s * .03, hx + l * s * .03 + k * s * .05, hy + s * .11); } ctx.stroke();
      ctx.fillStyle = "#111114"; ctx.beginPath(); ctx.arc(hx, hy, s * .04, 0, 7); ctx.fill();
    } else {
      ctx.fillStyle = mal && mal.negro ? "#111114" : "#fff"; ctx.strokeStyle = "#1f2937"; ctx.lineWidth = s * .016;
      ctx.beginPath(); ctx.arc(hx, hy, s * .045, 0, 7); ctx.fill(); ctx.stroke();
    }
  });
  // cuerpecito
  ctx.fillStyle = asp.cCue; ctx.strokeStyle = "#1f2937"; ctx.lineWidth = s * .025;
  rrect(x - s * .1, cy - s * .08, s * .2, s * .2, s * .07); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,.35)"; ctx.beginPath(); ctx.arc(x, cy + s * .02, s * .035, 0, 7); ctx.fill();
  // cabezón
  const hy = cy - s * .34;
  if (asp.extra === "bufanda") complemento("bufanda", x, hy, cy, s, asp.cExtra, a.dir);
  const [oy, by, sep, ox, claro] = cabezaJuguete({ ...a, malo: !!mal, forma: asp.cabeza, col: asp.cCab, petalos: asp.petalos }, x, hy, s, t);
  const fx = ox !== undefined ? ox : x;
  if (oy !== null) {
    if (mal) { ojosMalos(fx, oy, s, sep, mal.enfado, mal.mira); dientes(fx, by + s * .01, s, mal.enfado); }
    else { ojazos(fx, oy, s, t + a.tipo.length, a.dir, sep); mofletes(fx, by - s * .015, s, sep + .07); sonrisa(fx, by, s, andando, claro); }
  }
  if (asp.extra && asp.extra !== "mochila" && asp.extra !== "bufanda") complemento(asp.extra, oy === null ? x - s * .1 : fx, hy, cy, s, asp.cExtra, a.dir, oy === null ? hy - s * .06 : oy, oy === null ? .1 : sep, asp.cabeza);
  return hy;
}
function dibujarAmigo(x, y, s, a, t) {
  if (a.fuera) {
    ctx.globalAlpha = .55; sombra(x, y, s);
    ctx.fillStyle = "#9ca3af"; ctx.beginPath(); ctx.ellipse(x, y + s * .25, s * .3, s * .15, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.font = `bold ${s * .25}px sans-serif`; ctx.textAlign = "center"; ctx.fillText("z z", x + s * .2, y - s * .1 - Math.sin(t * 2) * 4);
    ctx.globalAlpha = 1; return;
  }
  sombra(x, y, s);
  const andando = a.andando !== undefined ? a.andando : !!a.paso;
  const hy = dibujarJuguete(x, y, s, a, t, andando);
  if (a.invul > 0 && Math.floor(t * 10) % 2) { ctx.fillStyle = "rgba(255,255,255,.5)"; ctx.beginPath(); ctx.arc(x, hy + s * .2, s * .45, 0, 7); ctx.fill(); }
}
// Los malos: cosas del cole "estropeadas" por tinta negra que gotea, con ojos rojos y dientes
function dibujarMonstruo(x, y, s0, m, t) {
  const s = s0 * m.tam, enfado = !!m.presa;
  sombra(x, y, s);
  const mira = m.presa ? Math.atan2(m.presa.y - m.y, m.presa.x - m.x) : Math.sin(t) * .5;
  if (m.alto) { ctx.fillStyle = "rgba(20,0,0,.25)"; ctx.beginPath(); ctx.ellipse(x, y - s * .2, s * .45, s * .6, 0, 0, 7); ctx.fill(); }
  if (m.mano) dibujarManoMala(x, y, s, m, t);
  dibujarJuguete(x, y, s, { tipo: m.cara, fase: m.fase * 2, dir: m.dir, brazo: m.mano && m.mano.fase !== "carga" ? m.mano : null }, t, true, { alto: m.alto || 0, negro: !!m.alto, garras: !!m.garras, enfado, mira });
  if (m.para > 0) { ctx.font = `bold ${s * .3}px sans-serif`; ctx.textAlign = "center"; ctx.fillText("😵", x, y - s * (.9 + (m.alto || 0))); }
}
function ojosEnLaOscuridad(x, y, s0, m) {
  const s = s0 * m.tam, hy = y + s * .12 - (m.alto || 0) * s - s * .34, ey = hy - s * .03;
  ctx.fillStyle = "#ff2d2d"; ctx.shadowColor = "#ff0000"; ctx.shadowBlur = s * .3;
  ctx.beginPath(); ctx.arc(x - s * .1, ey, s * .05, 0, 7); ctx.arc(x + s * .1, ey, s * .05, 0, 7); ctx.fill();
  ctx.shadowBlur = 0;
}
function dibujarPizarra(x, y, s, p, t) {
  const a = ASIGNATURAS[p.asig];
  // brillo si está pendiente
  if (!p.hecha) { ctx.fillStyle = a.color + "40"; ctx.beginPath(); ctx.arc(x, y, s * (.75 + Math.sin(t * 3) * .07), 0, 7); ctx.fill(); }
  ctx.fillStyle = "#78350f"; ctx.fillRect(x - s * .04, y + s * .1, s * .08, s * .35); ctx.fillRect(x - s * .3, y + s * .4, s * .6, s * .06);
  ctx.fillStyle = "#a16207"; rrect(x - s * .45, y - s * .4, s * .9, s * .58, s * .06); ctx.fill();
  ctx.fillStyle = p.hecha ? "#166534" : "#1f2937"; rrect(x - s * .39, y - s * .34, s * .78, s * .46, s * .04); ctx.fill();
  ctx.font = `${s * .3}px sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillStyle = "#fff"; ctx.fillText(p.hecha ? "✅" : a.icono, x, y - s * .1);
  if (!p.hecha && p.espera > 0) { ctx.font = `bold ${s * .22}px sans-serif`; ctx.fillStyle = "#fde047"; ctx.fillText(Math.ceil(p.espera), x + s * .32, y - s * .38); }
  ctx.textBaseline = "alphabetic";
}
function dibujarAscensor(x, y, s, t) {
  const ab = ascensor.abierto;
  if (ab) { ctx.fillStyle = `rgba(74,222,128,${.3 + Math.sin(t * 4) * .15})`; ctx.beginPath(); ctx.arc(x, y, s * .9, 0, 7); ctx.fill(); }
  ctx.fillStyle = "#475569"; rrect(x - s * .5, y - s * .6, s, s * 1.05, s * .06); ctx.fill();
  if (ab) { ctx.fillStyle = "#fef9c3"; ctx.fillRect(x - s * .4, y - s * .45, s * .8, s * .85); ctx.fillStyle = "#94a3b8"; ctx.fillRect(x - s * .48, y - s * .45, s * .1, s * .85); ctx.fillRect(x + s * .38, y - s * .45, s * .1, s * .85); }
  else { ctx.fillStyle = "#cbd5e1"; ctx.fillRect(x - s * .4, y - s * .45, s * .39, s * .85); ctx.fillRect(x + s * .01, y - s * .45, s * .39, s * .85); }
  ctx.fillStyle = ab ? "#22c55e" : "#ef4444"; ctx.beginPath(); ctx.arc(x, y - s * .53, s * .05, 0, 7); ctx.fill();
  ctx.font = `bold ${s * .2}px sans-serif`; ctx.textAlign = "center"; ctx.fillStyle = "#fff";
  ctx.fillText(ab ? "▲ SUBIR" : `${retosHechos}/${pizarras.length} ⭐`, x, y + s * .62);
}
function dibujarRegalo(x, y, s, p, t) {
  const b = Math.sin(t * 3 + p.f) * s * .06;
  ctx.fillStyle = "rgba(250,204,21,.3)"; ctx.beginPath(); ctx.arc(x, y, s * .4, 0, 7); ctx.fill();
  ctx.fillStyle = "#a855f7"; ctx.fillRect(x - s * .2, y - s * .15 + b, s * .4, s * .32);
  ctx.fillStyle = "#fde047"; ctx.fillRect(x - s * .04, y - s * .15 + b, s * .08, s * .32); ctx.fillRect(x - s * .2, y - s * .02 + b, s * .4, s * .07);
  ctx.beginPath(); ctx.ellipse(x - s * .08, y - s * .2 + b, s * .08, s * .05, -.5, 0, 7); ctx.ellipse(x + s * .08, y - s * .2 + b, s * .08, s * .05, .5, 0, 7); ctx.fill();
}

function dibujar(t) {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.fillStyle = tema ? tema.pared : "#1e1b4b"; ctx.fillRect(0, 0, W, H);
  if (!mapa) return;
  const h = heroe;
  let camX = h.x * TS - W / 2, camY = h.y * TS - H / 2;
  camX = Math.max(-TS, Math.min(MW * TS - W + TS, camX)); camY = Math.max(-TS, Math.min(MH * TS - H + TS, camY));
  if (MW * TS < W) camX = (MW * TS - W) / 2;
  if (MH * TS < H) camY = (MH * TS - H) / 2;
  const sx = x => x * TS - camX, sy = y => y * TS - camY;
  const x0 = Math.max(0, Math.floor(camX / TS)), x1 = Math.min(MW - 1, Math.ceil((camX + W) / TS));
  const y0 = Math.max(0, Math.floor(camY / TS)), y1 = Math.min(MH - 1, Math.ceil((camY + H) / TS));
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const X = sx(x), Y = sy(y);
    if (mapa[y][x]) { ctx.fillStyle = (x + y) % 2 ? tema.suelo : tema.suelo2; ctx.fillRect(X, Y, TS + 1, TS + 1); }
    else if (y + 1 < MH && mapa[y + 1][x]) { ctx.fillStyle = tema.frente; ctx.fillRect(X, Y + TS * .45, TS + 1, TS * .55 + 1); ctx.fillStyle = "rgba(255,255,255,.08)"; ctx.fillRect(X, Y + TS * .45, TS + 1, 3); }
  }
  // cosas y personajes, ordenados por altura para que se tapen bien
  const cosas = [];
  pizarras.forEach(p => cosas.push([p.y, () => dibujarPizarra(sx(p.x), sy(p.y), TS, p, t)]));
  if (!ascensor.oculto) cosas.push([ascensor.y, () => dibujarAscensor(sx(ascensor.x), sy(ascensor.y), TS * 1.1, t)]);
  puertas.forEach(p => cosas.push([p.y, () => dibujarPuerta(p, sx(p.x), sy(p.y), TS * 1.1, t)]));
  premiosSuelo.forEach(p => cosas.push([p.y, () => dibujarRegalo(sx(p.x), sy(p.y), TS, p, t)]));
  cintas.forEach(c => cosas.push([c.y, () => dibujarCinta(sx(c.x), sy(c.y), TS, c, t)]));
  amigos.forEach(a => cosas.push([a.y, () => { dibujarAmigo(sx(a.x), sy(a.y), TS * .95, a, t); etiqueta(a.nombre, sx(a.x), sy(a.y) - TS * .82, "#e0e7ff"); }]));
  monstruos.forEach(m => cosas.push([m.y, () => dibujarMonstruo(sx(m.x), sy(m.y), TS * 1.05, m, t)]));
  cosas.push([h.y, () => {
    const parp = h.invul > 0 && Math.floor(t * 10) % 2;
    ctx.globalAlpha = h.efectos.inv > 0 ? .35 : parp ? .4 : 1;
    if (h.efectos.vel > 0 && h.andando) { ctx.fillStyle = "rgba(250,204,21,.35)"; ctx.beginPath(); ctx.ellipse(sx(h.x) - h.dir * TS * .35, sy(h.y), TS * .3, TS * .2, 0, 0, 7); ctx.fill(); }
    if (modo === "malo") {
      const presa = amigos.filter(a => !a.fuera).sort((p, q) => dist(p, h) - dist(q, h))[0];
      sombra(sx(h.x), sy(h.y), TS * 1.1);
      dibujarJuguete(sx(h.x), sy(h.y), TS * 1.1, h, t, h.andando, { alto: .1, negro: true, enfado: !!presa && dist(presa, h) < 4, mira: presa ? Math.atan2(presa.y - h.y, presa.x - h.x) : 0 });
      ctx.globalAlpha = 1;
      etiqueta("Sombra de " + h.nombre, sx(h.x), sy(h.y) - TS * 1.05, "#f87171");
    } else {
      dibujarAmigo(sx(h.x), sy(h.y), TS * 1.05, h, t);
      ctx.globalAlpha = 1;
      etiqueta(h.nombre, sx(h.x), sy(h.y) - TS * .9, "#fde047");
    }
  }]);
  cosas.sort((a, b) => a[0] - b[0]).forEach(c => c[1]());
  amigos.forEach(c => dibujarBrazoLargo(c, t, sx, sy, TS * .95)); dibujarBrazoLargo(h, t, sx, sy, TS * 1.05);
  tartas.forEach(tt => { const k = Math.min(1, tt.t / tt.dur), x = tt.de.x + (tt.a.x - tt.de.x) * k, y = tt.de.y + (tt.a.y - tt.de.y) * k; dibujarTarta(sx(x), sy(y) - TS * .3 - Math.sin(k * Math.PI) * TS * 1.2, TS * .8, tt.sabor, tt.t * 8); });
  amigos.forEach(a => { if (a.bocadillo && reloj < a.bocadillo.hasta && !a.fuera) etiqueta(a.bocadillo.txt, sx(a.x), sy(a.y) - TS * 1.15, "#fef08a"); });
  // apagón: todo a oscuras salvo una lucecita alrededor de cada personaje
  if (apagon.nivel > 0) {
    if (!oscuro) oscuro = document.createElement("canvas");
    if (oscuro.width !== cv.width || oscuro.height !== cv.height) { oscuro.width = cv.width; oscuro.height = cv.height; }
    const o = oscuro.getContext("2d");
    o.setTransform(DPR, 0, 0, DPR, 0, 0);
    o.globalCompositeOperation = "source-over"; o.clearRect(0, 0, W, H);
    o.fillStyle = `rgba(3,3,12,${.95 * apagon.nivel})`; o.fillRect(0, 0, W, H);
    o.globalCompositeOperation = "destination-out";
    const luz = (x, y, r, fuerza = 1) => {
      const parp = 1 + Math.sin(t * 9 + x) * .03;
      const g = o.createRadialGradient(x, y, 0, x, y, r * parp);
      g.addColorStop(0, `rgba(0,0,0,${fuerza})`); g.addColorStop(.55, `rgba(0,0,0,${fuerza * .75})`); g.addColorStop(1, "rgba(0,0,0,0)");
      o.fillStyle = g; o.beginPath(); o.arc(x, y, r * parp, 0, 7); o.fill();
    };
    luz(sx(h.x), sy(h.y) - TS * .2, TS * (h.linterna === piso ? 5 : 2.6));
    amigos.forEach(a => { if (!a.fuera) luz(sx(a.x), sy(a.y) - TS * .2, TS * 1.7, .9); });
    pizarras.forEach(p => { if (!p.hecha) luz(sx(p.x), sy(p.y), TS * .7, .6); });
    luz(sx(ascensor.x), sy(ascensor.y), TS * (ascensor.abierto ? 1.4 : .7), .6);
    ctx.drawImage(oscuro, 0, 0, W, H);
    // tono anaranjado de antorcha
    ctx.globalCompositeOperation = "lighter";
    const ga = ctx.createRadialGradient(sx(h.x), sy(h.y), 0, sx(h.x), sy(h.y), TS * 2.4);
    ga.addColorStop(0, `rgba(255,150,40,${.18 * apagon.nivel})`); ga.addColorStop(1, "rgba(255,150,40,0)");
    ctx.fillStyle = ga; ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = apagon.nivel;
    monstruos.forEach(m => ojosEnLaOscuridad(sx(m.x), sy(m.y), TS * 1.05, m));
    ctx.globalAlpha = 1;
  }
  // la vista de los monstruos se nota oscureciendo los bordes (más tensión)
  const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .35, W / 2, H / 2, Math.max(W, H) * .75);
  g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, piso === 10 || modo === "malo" ? "rgba(60,0,0,.55)" : "rgba(0,0,0,.4)");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // flechas hacia retos y ascensor fuera de pantalla
  const objetivos = modo === "malo" ? amigos.filter(a => !a.fuera).map(a => [a, "#ef4444", "🏃"])
    : modo === "vestibulo" ? [[ascensor, "#22c55e", "🛗"]].concat(puertas.filter(p => p.n <= puertasAbiertas()).map(p => [p, "#a855f7", "🚪"]))
    : ascensor.abierto ? [[ascensor, "#22c55e", "🛗"]] : pizarras.filter(p => !p.hecha).map(p => [p, ASIGNATURAS[p.asig].color, ASIGNATURAS[p.asig].icono]);
  objetivos.forEach(([o, c, ic]) => flecha(sx(o.x), sy(o.y), c, ic));
  // monstruo cerca fuera de pantalla: aviso rojo
  monstruos.forEach(m => { if (m.presa === h) flecha(sx(m.x), sy(m.y), "#dc2626", "❗", true); });
  hud(t);
  // joystick
  if (joy.activo) {
    ctx.fillStyle = "rgba(255,255,255,.15)"; ctx.beginPath(); ctx.arc(joy.ox, joy.oy, 60, 0, 7); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.5)"; ctx.beginPath(); ctx.arc(joy.ox + joy.dx * 60, joy.oy + joy.dy * 60, 28, 0, 7); ctx.fill();
  }
}
function etiqueta(txt, x, y, c) {
  ctx.font = `bold ${Math.max(12, TS * .2)}px sans-serif`; ctx.textAlign = "center";
  ctx.lineWidth = 3; ctx.strokeStyle = "rgba(0,0,0,.6)"; ctx.strokeText(txt, x, y); ctx.fillStyle = c; ctx.fillText(txt, x, y);
}
function flecha(x, y, color, icono, peligro) {
  const m = 46;
  if (x > m && x < W - m && y > m + 60 && y < H - m) return;
  const cx = W / 2, cy = H / 2, ang = Math.atan2(y - cy, x - cx);
  const k = Math.min((W / 2 - m) / Math.abs(Math.cos(ang) || 1e-6), (H / 2 - m) / Math.abs(Math.sin(ang) || 1e-6));
  const px = cx + Math.cos(ang) * k, py = Math.max(m + 70, cy + Math.sin(ang) * k);
  ctx.save(); ctx.translate(px, py); ctx.rotate(ang);
  ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(24, 0); ctx.lineTo(-10, -16); ctx.lineTo(-10, 16); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.font = `${peligro ? 18 : 20}px sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(icono, px - Math.cos(ang) * 22, py - Math.sin(ang) * 22); ctx.textBaseline = "alphabetic";
}
function hud(t) {
  const h = heroe;
  if (modo === "malo" || modo === "vestibulo") {
    ctx.fillStyle = "rgba(15,12,51,.6)"; rrect(10, 10, 330, 72, 16); ctx.fill();
    ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.fillStyle = "#fff";
    if (modo === "malo") {
      const queda = Math.max(0, Math.ceil(malo.fin - reloj)), mm = Math.floor(queda / 60), ss = String(queda % 60).padStart(2, "0");
      ctx.font = "bold 20px sans-serif"; ctx.fillText(`😈 Pillados ${malo.pillados}/${malo.total}`, 20, 32);
      ctx.fillStyle = queda <= 20 && Math.floor(t * 2) % 2 ? "#f87171" : "#fde047"; ctx.fillText(`⏱ ${mm}:${ss}`, 236, 32);
    } else {
      ctx.font = "bold 20px sans-serif"; ctx.fillText("🏫 Vestíbulo", 20, 32);
      if (tieneLlave()) ctx.fillText("🔑", 200, 32);
      ctx.font = "bold 18px sans-serif"; ctx.fillStyle = "#fde047"; ctx.fillText(`🪙 ${dinero}`, 250, 32);
    }
    ctx.fillStyle = "#334155"; rrect(20, 52, 180, 14, 7); ctx.fill();
    ctx.fillStyle = h.energia < 25 ? "#f87171" : "#facc15"; rrect(20, 52, 180 * h.energia / 200, 14, 7); ctx.fill();
    ctx.font = "14px sans-serif"; ctx.fillStyle = "#fff"; ctx.fillText("🔋", 206, 59);
    ctx.textBaseline = "alphabetic";
    if (confeti.length) confeti.forEach(c => { ctx.fillStyle = c.c; ctx.fillRect(c.x, c.y, 8, 12); });
    return;
  }
  ctx.fillStyle = "rgba(15,12,51,.6)"; rrect(10, 10, 330, 92, 16); ctx.fill();
  ctx.font = "24px sans-serif"; ctx.textAlign = "left"; ctx.textBaseline = "middle";
  let corazones = ""; for (let i = 0; i < Math.max(3, h.vidas); i++) corazones += i < h.vidas ? "❤️" : "🤍";
  ctx.fillText(corazones, 20, 32);
  ctx.font = "bold 20px sans-serif"; ctx.fillStyle = "#fff"; ctx.fillText(`Piso ${piso}/10`, 200, 32);
  ctx.font = "bold 16px sans-serif"; ctx.fillStyle = "#fde047"; ctx.fillText(`${puntos} pts`, 232, 59);
  // energía
  ctx.fillStyle = "#334155"; rrect(20, 52, 180, 14, 7); ctx.fill();
  ctx.fillStyle = h.energia < 25 ? "#f87171" : "#facc15"; rrect(20, 52, 180 * h.energia / 200, 14, 7); ctx.fill();
  ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(20 + 180 * h.energiaMax / 200, 49); ctx.lineTo(20 + 180 * h.energiaMax / 200, 69); ctx.stroke();
  ctx.font = "14px sans-serif"; ctx.fillStyle = "#fff"; ctx.fillText("🔋", 206, 59);
  ctx.font = "20px sans-serif"; let estrellas = ""; for (let i = 0; i < pizarras.length; i++) estrellas += i < retosHechos ? "⭐" : "☆";
  ctx.fillText(estrellas, 20, 86);
  // efectos activos
  let ex = 40 + pizarras.length * 22;
  ctx.font = "bold 18px sans-serif"; ctx.fillStyle = "#fde047"; ctx.fillText(`🪙 ${dinero}`, 262, 86); ctx.fillStyle = "#fff";
  if (h.escudo) { ctx.font = "18px sans-serif"; ctx.fillText("🛡️", 304, 59); }
  [["vel", "⚡"], ["turbo", "🍬"], ["sig", "🤫"], ["inv", "👻"]].forEach(([k, ic]) => { if (h.efectos[k] > 0) { ctx.font = "18px sans-serif"; ctx.fillText(`${ic}${Math.ceil(h.efectos[k])}`, ex, 86); ex += 52; } });
  ctx.textBaseline = "alphabetic";
  if (confeti.length) confeti.forEach(c => { ctx.fillStyle = c.c; ctx.fillRect(c.x, c.y, 8, 12); });
}

// ---------- bucle ----------
let antes = performance.now();
function bucle(ahora) {
  const dt = Math.min(.05, (ahora - antes) / 1000); antes = ahora;
  if (estado === "jugando" || estado === "reto") actualizar(dt);
  if (confeti.length) confeti.forEach(c => { c.y += c.v * dt; c.x += Math.sin(c.y / 30 + c.r) * 1.5; if (c.y > H) c.y = -10; });
  if (estado !== "portada") dibujar(ahora / 1000);
  requestAnimationFrame(bucle);
}
requestAnimationFrame(bucle);

// ---------- menús ----------
function mostrarBotones(si) {
  $("botones").style.display = si ? "flex" : "none";
  $("bPausa").style.display = si ? "block" : "none";
}
function pantallaCompleta() {
  try { const d = document.documentElement; (d.requestFullscreen || d.webkitRequestFullscreen).call(d).then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock("landscape").catch(() => {})).catch(() => {}); } catch (e) {}
}
function jugar(desde) {
  ponerNombre(tiposValido(), $("nombre").value);
  examen = null; $("rSalir").style.visibility = "visible";
  heroe = nuevoHeroe(); elegirCompis(); dinero = 0; inventario = []; tiendaPiso = 0;
  piso = desde || 1; puntos = 0; $("finRecord").innerHTML = ""; $("bOtra").style.display = "inline-block";
  if (desde) heroe.vidas = Math.max(1, LS.get("vidas", 3));
  confeti = [];
  $("portada").classList.remove("ver"); $("fin").classList.remove("ver");
  estado = "jugando"; mostrarBotones(true); pantallaCompleta();
  bip(1, .01, "sine", .001); // despierta el sonido
  if (desde) empezarPiso(); else empezarVestibulo();
}
function jugarMalo() {
  heroe = nuevoHeroe(); elegirCompis(); confeti = [];
  $("portada").classList.remove("ver"); $("fin").classList.remove("ver");
  estado = "jugando"; mostrarBotones(true);
  empezarMalo();
}
function pausar() { if (estado !== "jugando") return; estado = "pausa"; $("pausa").classList.add("ver"); }
$("bJugar").onclick = () => { LS.set("control", 1); fallos = []; LS.set("fallos", []); jugar(0); };
$("bSeguir").onclick = () => jugar(LS.get("piso", 1));
$("bRecords").onclick = () => { $("tablaRecords").innerHTML = tablaRecords(-1); $("records").classList.add("ver"); };
$("bVolverRec").onclick = () => $("records").classList.remove("ver");
$("bInicio").onclick = () => { if (estadoFin !== "malo") { LS.set("control", 1); fallos = []; LS.set("fallos", []); } jugar(0); };
$("bOtra").onclick = () => estadoFin === "malo" ? jugarMalo() : jugar(LS.get("control", 1) > 1 && estadoFin === "perder" ? LS.get("control", 1) : 0);
$("bPausa").onclick = pausar;
$("bContinuar").onclick = () => { $("pausa").classList.remove("ver"); estado = "jugando"; antes = performance.now(); };
$("bSonido").onclick = () => { sonido = !sonido; LS.set("sonido", sonido); $("bSonido").textContent = "🔊 Sonido: " + (sonido ? "sí" : "no"); };
$("bMenu").onclick = () => { $("pausa").classList.remove("ver"); irPortada(); };
$("bSonido").textContent = "🔊 Sonido: " + (sonido ? "sí" : "no");
document.addEventListener("visibilitychange", () => { if (document.hidden) pausar(); });

let pintaId = 0;
function irPortada() {
  estado = "portada"; mostrarBotones(false); ponerCorrer(false);
  $("portada").classList.add("ver");
  const p = LS.get("piso", 1);
  $("bSeguir").style.display = "none";
  // botones para elegir personaje
  cargarPropios();
  const cont = $("elegir"); cont.innerHTML = "";
  const minis = [];
  const etiquetas = {};
  const ponCaja = () => { const tp = tiposValido(); $("bTaller").textContent = "✏️ Cambiar a " + nombreDe(tp); $("nombre").value = nombres()[tp] || ""; $("nombre").placeholder = "Nombre de " + (PERSONAJES.find(p => p.tipo === tp) || { nombre: "" }).nombre; };
  PERSONAJES.forEach(pj => {
    const b = document.createElement("button"); b.title = pj.nombre;
    const c = document.createElement("canvas"); c.width = c.height = 168; b.appendChild(c);
    const e = document.createElement("span"); e.className = "nom"; e.textContent = nombreDe(pj.tipo); b.appendChild(e); etiquetas[pj.tipo] = e;
    if (tiposValido() === pj.tipo) b.classList.add("sel");
    b.onclick = () => { if (tiposValido() === pj.tipo) return abrirTaller(); LS.set("tipo", pj.tipo); [...cont.children].forEach(x => x.classList.remove("sel")); b.classList.add("sel"); ponCaja(); };
    cont.appendChild(b); minis.push([c, pj]);
  });
  if (PERSONAJES.length < MAX_MUNECOS) {
    const b = document.createElement("button"); b.className = "nuevo"; b.title = "Crear un muñeco nuevo";
    b.innerHTML = '<span class="mas">➕</span><span class="nom">Nuevo (' + PERSONAJES.length + "/" + MAX_MUNECOS + ")</span>";
    b.onclick = () => { const t = crearMio(); if (!t) return; LS.set("tipo", t); abrirTaller(); };
    cont.appendChild(b);
  }
  const selB = cont.querySelector(".sel"); if (selB && selB.scrollIntoView) setTimeout(() => selB.scrollIntoView({ block: "nearest" }), 0);
  // los muñequitos pequeños se pintan una vez (son muchos y la tablet va justa)
  const pintaMinis = () => { const viejo = ctx; minis.forEach(([c, pj]) => { ctx = c.getContext("2d"); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, 168, 168); dibujarAmigo(84, 92, 120, { tipo: pj.tipo, andando: false, fase: 0, dir: 1 }, 1 + pj.nombre.length); }); ctx = viejo; };
  pintaMinis();
  ponCaja();
  $("nombre").oninput = () => { const tp = tiposValido(); ponerNombre(tp, $("nombre").value); etiquetas[tp].textContent = nombreDe(tp); $("bTaller").textContent = "✏️ Cambiar a " + nombreDe(tp); };
  const hc = $("heroe"), hx = hc.getContext("2d");
  const miPinta = ++pintaId;
  const pinta = () => {
    if (estado !== "portada" || miPinta !== pintaId) return;
    const t = performance.now() / 1000, viejo = ctx;
    const tipo = tiposValido();
    ctx = hx; hx.setTransform(1, 0, 0, 1, 0, 0); hx.clearRect(0, 0, 360, 360);
    dibujarAmigo(180, 200, 300, { tipo, andando: true, fase: t * 6, dir: 1 }, t);
    ctx = viejo;
    requestAnimationFrame(pinta);
  };
  pinta();
}
// ---------- taller: crear tu muñeco ----------
const PALETA = ["#ef4444", "#f97316", "#facc15", "#fde047", "#84cc16", "#22c55e", "#14b8a6", "#38bdf8", "#3b82f6", "#6366f1", "#a855f7", "#ec4899", "#f9a8d4", "#ffffff", "#e7d5b5", "#a16207", "#6b7280", "#111827"];
const FORMAS = [["tele", "Tele"], ["regalo", "Caja"], ["fresa", "Fresa"], ["margarita", "Flor"], ["brazo", "Pastel"], ["chicle", "Bola"], ["luna", "Luna"], ["cubo", "Cubo"], ...Object.entries(CABEZAS_EXTRA).map(([k, v]) => [k, v[0]])];
const COSAS = [["", "Nada"], ["gorro", "🧢 Gorro"], ["gorra", "Gorra"], ["gafas", "👓 Gafas"], ["lazo", "🎀 Lazo"], ["bufanda", "🧣 Bufanda"], ["mochila", "🎒 Mochila"], ["auriculares", "🎧 Cascos"]];
let taller = null;
function abrirTaller() {
  const tipo = tiposValido();
  taller = { tipo, asp: JSON.parse(JSON.stringify(aspecto(tipo))), petalo: -1 };
  $("tNombre").value = nombres()[tipo] || "";
  $("tNombre").placeholder = (PERSONAJES.find(p => p.tipo === tipo) || { nombre: "Nombre" }).nombre;
  $("tQuitar").style.display = numMio(tipo) ? "" : "none"; $("tQuitar").dataset.seguro = ""; $("tQuitar").textContent = "🗑️ Quitar este muñeco";
  pintarPanel();
  $("taller").classList.add("ver");
  const cv = $("tLienzo"), cx = cv.getContext("2d");
  const anima = () => {
    if (!taller) return;
    const t = performance.now() / 1000, viejo = ctx; ctx = cx;
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, 600, 600);
    dibujarJuguete(300, 380, 400, { tipo: taller.tipo, asp: taller.asp, fase: 0, dir: 1 }, t, false);
    ctx = viejo; requestAnimationFrame(anima);
  };
  anima();
}
function pintarPanel() {
  const a = taller.asp, P = $("tPanel"); P.innerHTML = "";
  const titulo = txt => { const h = document.createElement("h3"); h.textContent = txt; P.appendChild(h); };
  const fila = () => { const d = document.createElement("div"); d.className = "fila2"; P.appendChild(d); return d; };
  const colores = (clave, txt) => {
    titulo(txt); const f = fila();
    PALETA.forEach(c => { const b = document.createElement("button"); b.className = "color" + (a[clave] === c ? " sel" : ""); b.style.background = c; b.onclick = () => { a[clave] = c; pintarPanel(); }; f.appendChild(b); });
  };
  titulo("Cabeza");
  const ff = fila();
  FORMAS.forEach(([forma, txt]) => {
    const b = document.createElement("button"); b.className = "forma" + (a.cabeza === forma ? " sel" : ""); b.title = txt;
    const c = document.createElement("canvas"); c.width = c.height = 124; b.appendChild(c); ff.appendChild(b);
    const viejo = ctx; ctx = c.getContext("2d");
    cabezaJuguete({ tipo: forma, forma, col: forma === a.cabeza ? a.cCab : COLOR_CABEZA[forma], petalos: a.petalos, dir: 1 }, 62, 68, 150, 1);
    ctx = viejo;
    b.onclick = () => { if (a.cabeza !== forma) { a.cabeza = forma; a.cCab = COLOR_CABEZA[forma]; } pintarPanel(); };
  });
  colores("cCab", a.cabeza === "margarita" ? "Color del centro de la flor" : "Color de la cabeza");
  if (a.cabeza === "margarita") {
    titulo("Pétalos: toca un pétalo y luego un color (o «Todos»)");
    const fp = fila();
    a.petalos.forEach((c, i) => { const b = document.createElement("button"); b.className = "petalo" + (taller.petalo === i ? " sel" : ""); b.style.background = c; b.onclick = () => { taller.petalo = i; pintarPanel(); }; fp.appendChild(b); });
    const bt = document.createElement("button"); bt.className = "cosa" + (taller.petalo === -1 ? " sel" : ""); bt.textContent = "Todos"; bt.onclick = () => { taller.petalo = -1; pintarPanel(); }; fp.appendChild(bt);
    const fc = fila();
    PALETA.forEach(c => { const b = document.createElement("button"); b.className = "color"; b.style.background = c; b.onclick = () => { if (taller.petalo < 0) a.petalos = a.petalos.map(() => c); else { a.petalos[taller.petalo] = c; taller.petalo = (taller.petalo + 1) % 12; } pintarPanel(); }; fc.appendChild(b); });
  }
  colores("cCue", "Color del cuerpo");
  colores("cPat", "Color de brazos y piernas");
  colores("cZap", "Color de los zapatos");
  titulo("Complemento");
  const fx = fila();
  COSAS.forEach(([k, txt]) => { const b = document.createElement("button"); b.className = "cosa" + (a.extra === k ? " sel" : ""); b.textContent = txt; b.onclick = () => { a.extra = k; pintarPanel(); }; fx.appendChild(b); });
  if (a.extra) colores("cExtra", "Color del complemento");
}
$("bTaller").onclick = abrirTaller;
$("tListo").onclick = () => {
  guardarAspecto(taller.tipo, taller.asp);
  ponerNombre(taller.tipo, $("tNombre").value);
  taller = null; $("taller").classList.remove("ver"); irPortada();
};
$("tQuitar").onclick = () => {
  if ($("tQuitar").dataset.seguro !== "1") { $("tQuitar").dataset.seguro = "1"; $("tQuitar").textContent = "¿Seguro? Toca otra vez"; return; }
  quitarMio(taller.tipo); taller = null; $("taller").classList.remove("ver"); irPortada();
};
$("tBorrar").onclick = () => { taller.asp = aspectoBase(taller.tipo); taller.petalo = -1; pintarPanel(); };

irPortada();
