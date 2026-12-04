// Graba la lluvia MEDIDA por los pluviómetros de Meteoclimatic (red de aficionados) y prepara pluvio.json para la app.
// Lo ejecuta GitHub Actions cada 30 minutos (.github/workflows/pluviometros.yml). Los datos viven en la rama "datos".
// Uso: node scripts/pluviometros.mjs <carpeta-de-datos> [--sin-red]
//
// Qué hace:
//  1. Lee el feed de cada región (ISO-8859-15, sin CORS: por eso se hace aquí y no en el móvil).
//  2. Guarda el máximo del acumulado diario de cada estación (lluvia/AAAA-MM.json), con la fecha de la propia estación.
//     Corrige la "trampa de la madrugada" (estaciones que a las 00:30 aún traen el total de ayer).
//  3. Filtra averías (>200 mm/día) y pluviómetros rotos (llueve con el aire seco).
//  4. Control de calidad: compara cada estación con sus vecinas (25 km) y le da una nota de fiabilidad;
//     marca días dudosos (ceros con todas las vecinas mojadas, picos que nadie más ve).
//  5. Escribe pluvio.json (últimos 45 días, compacto) que lee la app.
// Solo contiene datos de estaciones, nunca sitios del cuaderno.
import {readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync} from "node:fs";
import {join} from "node:path";

const DIR = process.argv[2] || "datos";
const SIN_RED = process.argv.includes("--sin-red");
const REGIONES = ["ESARA","ESNAF","ESCYL","ESLRI","ESEUS","ESCLM","ESPVA","ESCAT","ESMAD","ESCTB","ESAST","ESGAL","ESEXT","ESMUR","ESIBA","ESAND"];
const SEMILLA_HASTA = "2026-12-03";
const DIAS_APP = 45, DIAS_NOTA = 75, RADIO = 25;

const leer = (f, d) => { try { return JSON.parse(readFileSync(join(DIR, f), "utf8")); } catch { return d; } };
const escribir = (f, o) => writeFileSync(join(DIR, f), JSON.stringify(o));
mkdirSync(join(DIR, "lluvia"), {recursive: true});

/* ---------- Hora de Madrid ---------- */
const fmt = new Intl.DateTimeFormat("en-CA", {timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23"});
function madrid(t = new Date()) { const p = Object.fromEntries(fmt.formatToParts(t).map(x => [x.type, x.value]));
  return {dia: `${p.year}-${p.month}-${p.day}`, h: +p.hour, mi: +p.minute, min: Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute) / 6e4}; }
const AHORA = madrid(process.env.PLUVIO_AHORA ? new Date(process.env.PLUVIO_AHORA) : new Date()); // PLUVIO_AHORA: solo pruebas
const sumaDias = (iso, n) => new Date(Date.parse(iso + "T12:00Z") + n * 864e5).toISOString().slice(0, 10);

/* ---------- Lectura del feed (parser de Victor, probado) ---------- */
const num = s => { if (s === undefined) return null; const v = parseFloat(String(s).replace(",", "."));
  return (!isFinite(v) || v <= -99) ? null : v; };
const limpia = s => String(s || "").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).replace(/&amp;/g, "&").replace(/<!\[CDATA\[|\]\]>/g, "").trim();
export function parsea(xml) {
  const out = [];
  for (const item of xml.split("<item>").slice(1)) {
    const m = item.match(/\[\[<([A-Z0-9]+);\(([^)]*)\);\(([^)]*)\);\(([^)]*)\);\(([^)]*)\);\(([^)]*)\);([^>]*)>\]\]/);
    if (!m) continue;
    const punto = item.match(/<georss:point>\s*([-\d.]+)\s+([-\d.]+)/);
    const h = m[3].split(";");
    out.push({id: m[1], nombre: limpia(m[7]), lat: punto ? +punto[1] : null, lon: punto ? +punto[2] : null,
      hum: num(h[0]), hmax: num(h[1]), lluvia: num(m[6].split(";")[0]),
      actualizado: limpia((item.match(/Actualizado:\s*([^<\n]*)/) || [])[1])});
  }
  return out;
}
/* Fecha y hora de la última lectura de la estación ("Actualizado"), en hora de Madrid. null si no se entiende. */
export function fechaEstacion(txt) {
  const m = String(txt || "").match(/(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})\D{1,6}(\d{1,2}):(\d{2})/) ||
            String(txt || "").match(/(\d{4})-(\d{2})-(\d{2})[T ](\d{1,2}):(\d{2})/);
  if (!m) return null;
  let d, mo, y; if (m[1].length === 4) { y = +m[1]; mo = +m[2]; d = +m[3]; } else { d = +m[1]; mo = +m[2]; y = +m[3]; if (y < 100) y += 2000; }
  let min = Date.UTC(y, mo - 1, d, +m[4], +m[5]) / 6e4;
  if (/UTC|GMT/i.test(txt)) { const t = madrid(new Date(min * 6e4)); min = t.min; }
  const t = new Date(min * 6e4); if (isNaN(t)) return null;
  return {dia: t.toISOString().slice(0, 10), h: t.getUTCHours(), min};
}

/* ---------- 1-2. Grabar ---------- */
const estaciones = leer("estaciones.json", {});
const estado = leer("estado.json", {});           // { id: { dia, max, pre, soloPre, hmax } } solo días recientes
const diag = {act: new Date().toISOString(), regiones: {}, lecturas: 0, conFecha: 0, viejas: 0, reinicios: 0, ejemplosActualizado: []};

async function bajar(url) {
  if (process.env.PLUVIO_FEEDS) { try { return readFileSync(join(process.env.PLUVIO_FEEDS, url.split("/").pop()), "latin1"); } catch { return ""; } } // pruebas
  const r = await fetch(url, {headers: {"User-Agent": "Mozilla/5.0 (cuaderno de setas; lectura cada 30 min)"}});
  if (!r.ok) throw new Error(r.status);
  return new TextDecoder("latin1").decode(await r.arrayBuffer());
}
function apunta(e) {
  if (e.lluvia == null || e.lluvia < 0) return;
  let f = fechaEstacion(e.actualizado);
  if (f) { diag.conFecha++;
    const atraso = AHORA.min - f.min;
    if (atraso > 6 * 60 || atraso < -90) { diag.viejas++; return; }   // estación parada o reloj loco: no se fía
  } else f = {dia: AHORA.dia, h: AHORA.h};
  let s = estado[e.id];
  if (!s || s.dia !== f.dia) {
    if (s && s.dia > f.dia) return;                                     // lectura atrasada de un día ya cerrado
    if (s) (estado._cerrados ||= {})[e.id + "|" + s.dia] = s;
    s = estado[e.id] = {dia: f.dia, max: 0, pre: 0, soloPre: true, hmax: null};
  }
  const v = e.lluvia;
  // Trampa de la madrugada: si el acumulado cae a menos de la mitad, lo de antes era el total de ayer
  if (s.soloPre && s.max >= .5 && v < s.max / 2) { s.max = v; s.pre = 0; diag.reinicios++; }
  else s.max = Math.max(s.max, v);
  if (f.h < 3) s.pre = Math.max(s.pre, v); else s.soloPre = false;
  const hm = e.hmax ?? e.hum; if (hm != null) s.hmax = Math.max(s.hmax ?? 0, hm);
  diag.lecturas++;
}
if (!SIN_RED) {
  for (const reg of REGIONES) {
    try {
      const lista = parsea(await bajar("https://www.meteoclimatic.net/feed/rss/" + reg));
      diag.regiones[reg] = lista.length;
      for (const e of lista) {
        if (e.lat == null) continue;
        const prev = estaciones[e.id];
        estaciones[e.id] = {...(prev || {auditada: null}), nombre: e.nombre || prev?.nombre || e.id, lat: e.lat, lon: e.lon, region: reg};
        if (prev && (Math.abs(prev.lat - e.lat) > .005 || Math.abs(prev.lon - e.lon) > .005)) delete estaciones[e.id].alt;
        if (prev && prev.alt != null && !(Math.abs(prev.lat - e.lat) > .005 || Math.abs(prev.lon - e.lon) > .005)) estaciones[e.id].alt = prev.alt;
        if (diag.ejemplosActualizado.length < 4) diag.ejemplosActualizado.push(e.actualizado);
        apunta(e);
      }
    } catch (er) { diag.regiones[reg] = "error " + er.message; }
    await new Promise(r => setTimeout(r, 1200));   // servicio de aficionados: sin prisas
  }
  // Altitud de las estaciones nuevas (Open-Meteo, 100 por petición). Si falla, se intenta la próxima vez.
  const sinAlt = Object.keys(estaciones).filter(id => estaciones[id].alt === undefined).slice(0, 600);
  for (let i = 0; i < sinAlt.length; i += 100) {
    const ids = sinAlt.slice(i, i + 100);
    try {
      const r = await fetch("https://api.open-meteo.com/v1/elevation?latitude=" + ids.map(id => estaciones[id].lat).join(",") + "&longitude=" + ids.map(id => estaciones[id].lon).join(","));
      const j = await r.json(); if (Array.isArray(j.elevation)) ids.forEach((id, k) => { const a = j.elevation[k]; estaciones[id].alt = a == null || isNaN(a) ? null : Math.round(a); });
    } catch {}
  }
}

/* Escribe en los ficheros mensuales los días que lleva el estado (filtrados). */
const meses = {};
const mes = dia => { const k = dia.slice(0, 7); return meses[k] ||= leer(`lluvia/${k}.json`, {}); };
function vuelca(id, s) {
  const m = mes(s.dia); const d = m[s.dia] ||= {};
  let v = Math.round(s.max * 10) / 10;
  const malo = v > 200 || (v >= 1 && s.hmax != null && s.hmax < 55);     // avería / pluviómetro roto
  if (malo) { delete d[id]; return; }
  // Hasta el 3-dic ya hay datos de Victor (el mismo acumulado leído por otro grabador): nos quedamos con el mayor.
  // Desde ahí manda lo que graba este script, que ya corrige la madrugada.
  d[id] = s.dia <= SEMILLA_HASTA && d[id] != null ? Math.max(d[id], v) : v;
}
for (const [k, s] of Object.entries(estado._cerrados || {})) vuelca(k.split("|")[0], s);
delete estado._cerrados;
for (const [id, s] of Object.entries(estado)) { if (!s || !s.dia) continue;
  vuelca(id, s);
  if (s.dia < sumaDias(AHORA.dia, -2)) delete estado[id]; }
for (const [k, m] of Object.entries(meses)) {
  const orden = Object.fromEntries(Object.keys(m).sort().map(d => [d, m[d]]));
  escribir(`lluvia/${k}.json`, orden);
}
escribir("estaciones.json", estaciones);
escribir("estado.json", estado);

/* ---------- 3-4. Control de calidad y pluvio.json ---------- */
const hoy = AHORA.dia;
const dias = []; for (let i = DIAS_NOTA - 1; i >= 0; i--) dias.push(sumaDias(hoy, -i));
const datos = {}; // dia -> {id: mm}
for (const f of readdirSync(join(DIR, "lluvia")).filter(f => /^\d{4}-\d{2}\.json$/.test(f))) {
  const m = leer("lluvia/" + f, {}); for (const d of Object.keys(m)) if (d >= dias[0] && d <= hoy) datos[d] = m[d];
}
const ids = Object.keys(estaciones).filter(id => dias.some(d => datos[d]?.[id] != null));
const km = (a, b) => { const R = 6371, r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLon = (b.lon - a.lon) * r;
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(s)); };
const vecinas = {};
for (const a of ids) vecinas[a] = ids.filter(b => b !== a && Math.abs(estaciones[a].lat - estaciones[b].lat) < .3 && km(estaciones[a], estaciones[b]) <= RADIO);
const mediana = l => { const s = [...l].sort((x, y) => x - y), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };

const nota = {}, fallo = {}, pico = {};
for (const id of ids) {
  let S = 0, N = 0, mojados = 0, secos = 0;
  for (const d of dias) {
    const v = datos[d]?.[id]; if (v == null) continue;
    const vs = vecinas[id].map(b => datos[d]?.[b]).filter(x => x != null);
    if (vs.length < 2) continue;
    const nm = mediana(vs);
    if (nm >= 1 || v >= 1) { S += v; N += nm; }
    if (nm >= 5) { mojados++; if (v < .5) secos++; }
    if (vs.length >= 3 && v < .5 && nm >= 8) (fallo[id] ||= new Set()).add(d);                         // vecinas empapadas y esta a cero
    if (vs.length >= 3 && v >= 10 && v > 2.5 * Math.max(nm, 2) + 6 && v > Math.max(...vs) * 1.3) (pico[id] ||= new Set()).add(d); // nadie más lo ve
  }
  let q = 1; const aud = estaciones[id].auditada;
  if (aud === true) q *= 1.4; else if (aud === false) q *= .75;
  if (N >= 30) { const R = S / N; if (R < .35 || R > 2.8) q *= .2; else if (R < .55 || R > 1.8) q *= .55; }
  if (mojados >= 3) { const z = secos / mojados; if (z > .5) q *= .2; else if (z > .25) q *= .6; }
  if ((pico[id]?.size || 0) >= 4) q *= .3;                                                          // ve tormentas que nadie más ve, a menudo
  nota[id] = Math.round(q * 100) / 100;
}
const diasApp = dias.slice(-DIAS_APP);
const est = [], val = [], dud = {};
for (const id of ids) {
  const fila = diasApp.map(d => { const v = datos[d]?.[id]; return v == null || fallo[id]?.has(d) ? null : Math.round(v * 10) / 10; });
  if (fila.every(v => v == null) || nota[id] < .05) continue;
  const e = estaciones[id];
  const i = est.push([id, e.nombre, Math.round(e.lat * 1e4) / 1e4, Math.round(e.lon * 1e4) / 1e4, e.alt ?? null, nota[id], e.auditada === true ? 1 : e.auditada === false ? 0 : null]) - 1;
  val.push(fila);
  const p = diasApp.map((d, k) => pico[id]?.has(d) ? k : -1).filter(k => k >= 0); if (p.length) dud[i] = p;
}
escribir("pluvio.json", {act: new Date().toISOString(), hoyParcial: diasApp[diasApp.length - 1] === hoy, dias: diasApp,
  campos: ["id", "nombre", "lat", "lon", "alt", "nota", "auditada"], est, val, dudosos: dud});
diag.estacionesApp = est.length; diag.fallos = Object.values(fallo).reduce((n, s) => n + s.size, 0); diag.picos = Object.values(pico).reduce((n, s) => n + s.size, 0);
diag.notaBaja = Object.values(nota).filter(q => q < .5).length;
if (process.env.PLUVIO_DEBUG) diag.debug = Object.fromEntries(process.env.PLUVIO_DEBUG.split(",").map(id => [id, {nota: nota[id], picos: [...(pico[id] || [])], fallos: [...(fallo[id] || [])], vecinas: vecinas[id]?.length}]));
escribir("diag.json", diag);
console.log(JSON.stringify(diag, null, 1));
