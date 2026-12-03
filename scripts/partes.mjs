// Lee el último "parte micológico" oficial de Castilla y León (micocyl.es) y lo resume en data/partes.json
// para que la app sepa si en Soria (y otras provincias) ya se está cogiendo cada seta. Lo ejecuta GitHub Actions.
import {writeFileSync, readFileSync, existsSync, mkdirSync} from "node:fs";

const BASE = "https://www.micocyl.es";
const PROVS = ["Ávila","Burgos","León","Palencia","Salamanca","Segovia","Soria","Valladolid","Zamora"];
const ESPECIES = [
  ["Robellón (níscalo)", /n[ií]scalo|rovell[oó]n|robell[oó]n|lactarius/i],
  ["Boletus", /boletus|boleto|hongo(s)? (negro|de pino|de verano|blanco)/i],
  ["Seta de cardo", /seta(s)? de cardo|pleurotus eryngii/i],
  ["Trompeta amarilla", /trompeta(s)? amarilla|angula(s)? de monte|craterellus lutescens|cantharellus lutescens/i],
  ["Trompeta de la muerte", /trompeta(s)? de (los|la) muert|trompeta(s)? negra|cornucopioides/i],
  ["Rebozuelo", /rebozuelo|cantharellus cibarius|chantarela/i],
  ["Lengua de vaca", /lengua(s)? de vaca|hydnum/i],
  ["Negrilla (llanega negra)", /negrilla|llanega|hygrophorus latitabundus/i],
  ["Marzuelo", /marzuelo|hygrophorus marzuolus/i],
  ["Colmenilla", /colmenilla|morchella|cagarria/i],
  ["Senderuela", /senderuela|marasmius/i],
  ["Parasol", /parasol|macrolepiota/i],
  ["Seta de chopo", /seta(s)? de chopo|agrocybe|cyclocybe/i],
];
const NEG = /desaparec|ya no|se acab|se ha acabado|apenas|testimonial|residual|escas|sin producci|no hay|terminad|se apaga|en retirada|ausente|nula|muy baj|final de/i;
const POS = /todav[ií]a (hay|sale|quedan?)|sigue|siguen|contin[uú]a|persiste|\bhay\b|abundan|buena|bien|se mantiene|mantienen|quedan|resiste|aparec|salen|sale |alta|toman el relevo|protagonista|destaca|recolectando|se recogen|en su punto|empieza|comienza/i;

const txt = h => h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, "")
  .replace(/<\/(p|div|h\d|li|br)>|<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "")
  .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#0?39;|&rsquo;/g, "'").replace(/&aacute;/g,"á").replace(/&eacute;/g,"é").replace(/&iacute;/g,"í").replace(/&oacute;/g,"ó").replace(/&uacute;/g,"ú").replace(/&ntilde;/g,"ñ")
  .replace(/[ \t]+/g, " ").split("\n").map(l => l.trim()).filter(Boolean);
const get = async u => { const r = await fetch(u, {headers: {"User-Agent": "Mozilla/5.0 (cuaderno de setas)"}}); if (!r.ok) throw new Error(u + " " + r.status); return r.text(); };

function clasifica(parrafo) {
  const out = {};
  // Se trocea por frases y por "pero / aunque / mientras" para no mezclar "hay níscalo, pero ya no queda boletus"
  for (const frase of parrafo.split(/[.;,]\s+|\s(?:pero|aunque|mientras|sin embargo)\s/i)) {
    for (const [sp, re] of ESPECIES) {
      if (!re.test(frase)) continue;
      const neg = NEG.test(frase), pos = POS.test(frase);
      if (neg && !pos) out[sp] = "poco"; else if (pos && !neg) out[sp] = out[sp] || "sale"; else if (pos && neg && !out[sp]) out[sp] = "poco";
    }
  }
  return out;
}

const lista = await get(BASE + "/noticias");
const enlaces = [...new Set([...lista.matchAll(/href="(\/noticias\/[a-z0-9\-]+)"/gi)].map(m => m[1]))].slice(0, 12);
let parte = null;
for (const e of enlaces) {
  const html = await get(BASE + e);
  if (!/parte micol[oó]gico/i.test(html)) continue;
  const lineas = txt(html);
  const fechaM = html.match(/datetime="(\d{4}-\d{2}-\d{2})/) || html.match(/(\d{2})\.(\d{2})\.(\d{4})/);
  const fecha = fechaM ? (fechaM[1].length === 4 ? fechaM[1] : `${fechaM[3]}-${fechaM[2]}-${fechaM[1]}`) : new Date().toISOString().slice(0, 10);
  const titulo = (html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || [, ""])[1].replace(/<[^>]+>/g, "").trim();
  const provincias = {};
  for (const l of lineas) {
    const m = l.match(new RegExp("^(" + PROVS.join("|") + ")[.:]\\s*(.+)"));
    if (m && m[2].length > 40) provincias[m[1]] = {texto: m[2].slice(0, 900), especies: clasifica(m[2])};
  }
  if (Object.keys(provincias).length) { parte = {fuente: "Micocyl (Junta de Castilla y León)", titulo, url: BASE + e, fecha, provincias}; break; }
}
if (!parte) { console.log("No se encontró ningún parte reciente"); process.exit(0); }
parte.actualizado = new Date().toISOString();
const prev = existsSync("data/partes.json") ? readFileSync("data/partes.json", "utf8") : "";
const sinFecha = o => JSON.stringify({...o, actualizado: undefined});
if (prev && sinFecha(JSON.parse(prev)) === sinFecha(parte)) { console.log("Sin cambios"); process.exit(0); }
mkdirSync("data", {recursive: true});
writeFileSync("data/partes.json", JSON.stringify(parte, null, 1));
console.log("Parte del", parte.fecha, "provincias:", Object.keys(parte.provincias).join(", "));
console.log(JSON.stringify(parte.provincias.Soria || {}, null, 1));
