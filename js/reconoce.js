/* Cuaderno de Setas · «¿Qué seta es?» dentro de la app, gratis y sin internet.
   Cómo funciona: una red pequeña entrenada con fotos de hongos (Danish Fungi 2020) convierte
   cada foto en una «huella» de 1280 números. La primera vez, la app descarga unas fotos de
   referencia de iNaturalist (de España si hay) de cada especie de la lista y guarda la huella
   media de cada una en el móvil. Después, sin internet, compara la foto con esas huellas.
   Es solo un primer intento: acierta menos que iNaturalist y solo conoce las especies de RECO_SP. */

const RECO_V = 1; // subir si cambia la lista o el modelo (rehace las huellas)
const RECO_SP = [
  // Las de la guía
  "Boletus edulis","Boletus pinophilus","Boletus aereus","Boletus reticulatus","Butyriboletus regius",
  "Lactarius deliciosus","Lactarius sanguifluus","Lactarius vinosus","Cantharellus cibarius","Craterellus lutescens",
  "Craterellus tubaeformis","Craterellus cornucopioides","Pleurotus eryngii","Hygrophorus marzuolus","Morchella esculenta",
  "Morchella elata","Hydnum repandum","Hydnum rufescens","Cyclocybe cylindracea","Hygrophorus latitabundus",
  "Tricholoma terreum","Macrolepiota procera","Marasmius oreades",
  // Otras comestibles comunes
  "Amanita caesarea","Amanita rubescens","Calocybe gambosa","Lepista nuda","Pleurotus ostreatus","Russula cyanoxantha",
  "Russula virescens","Agaricus campestris","Agaricus arvensis","Lycoperdon perlatum","Hygrophorus cossus",
  "Tricholoma portentosum","Suillus luteus","Suillus granulatus","Suillus bellinii","Imleria badia","Leccinum scabrum",
  "Fistulina hepatica","Sparassis crispa","Auricularia auricula-judae","Coprinus comatus","Sarcodon imbricatus",
  "Ramaria flava","Clitocybe geotropa","Russula delica","Lactarius piperatus",
  // Las peligrosas y las que se confunden
  "Amanita phalloides","Amanita verna","Amanita virosa","Amanita muscaria","Amanita pantherina","Amanita citrina",
  "Cortinarius orellanus","Cortinarius rubellus","Gyromitra esculenta","Omphalotus olearius","Hygrophoropsis aurantiaca",
  "Rubroboletus satanas","Neoboletus erythropus","Tylopilus felleus","Lactarius torminosus","Chlorophyllum brunneum",
  "Lepiota cristata","Entoloma sinuatum","Clitocybe rivulosa","Hypholoma fasciculare","Tricholoma pardinum",
  "Tricholoma equestre","Paxillus involutus","Agaricus xanthodermus","Russula emetica","Inocybe geophylla",
  "Galerina marginata","Leucoagaricus leucothites","Mycena pura",
];
const RECO_PELIGRO = new Set(["Amanita phalloides","Amanita verna","Amanita virosa","Amanita muscaria","Amanita pantherina",
  "Cortinarius orellanus","Cortinarius rubellus","Gyromitra esculenta","Omphalotus olearius","Rubroboletus satanas","Lactarius torminosus",
  "Chlorophyllum brunneum","Lepiota cristata","Entoloma sinuatum","Clitocybe rivulosa","Hypholoma fasciculare","Tricholoma pardinum",
  "Tricholoma equestre","Paxillus involutus","Agaricus xanthodermus","Russula emetica","Inocybe geophylla","Galerina marginata","Mycena pura"]);
const RECO_T = 0.03;            // «temperatura» para pasar parecidos a % (ajustada con fotos de prueba)
const RECO_MIN = 0.45;           // por debajo, no se parece a ninguna que conozca
const RECO_LIC = "cc0,cc-by,cc-by-nc,cc-by-sa,cc-by-nc-sa,cc-by-nd,cc-by-nc-nd";

let RECO_SES = null;
function recoCargarOrt(){
  if (window.ort) return Promise.resolve();
  return new Promise((ok, mal) => { const s = document.createElement("script"); s.src = "vendor/ort/ort.wasm.min.js"; s.onload = ok; s.onerror = () => mal(new Error("ort")); document.head.appendChild(s); });
}
async function recoSesion(){
  if (RECO_SES) return RECO_SES;
  await recoCargarOrt();
  ort.env.wasm.wasmPaths = new URL("vendor/ort/", location.href).href;
  ort.env.wasm.numThreads = 1;
  RECO_SES = await ort.InferenceSession.create("modelo/seta.onnx", {executionProviders: ["wasm"]});
  return RECO_SES;
}

/* Foto → huella (1280 números, longitud 1). Recorta el centro en cuadrado y lo pone a 224×224. */
function recoTensor(img, modo){
  const w = img.width, h = img.height, c = document.createElement("canvas"); c.width = c.height = 224;
  const x = c.getContext("2d", {willReadFrequently: true});
  if (modo === "entera") x.drawImage(img, 0, 0, w, h, 0, 0, 224, 224);
  else { const l = Math.min(w, h) * (modo === "cerca" ? 0.7 : 1); x.drawImage(img, (w - l) / 2, (h - l) / 2, l, l, 0, 0, 224, 224); }
  const d = x.getImageData(0, 0, 224, 224).data, a = new Float32Array(3 * 224 * 224), n = 224 * 224;
  for (let i = 0; i < n; i++) { a[i] = d[i*4] / 127.5 - 1; a[n + i] = d[i*4+1] / 127.5 - 1; a[2*n + i] = d[i*4+2] / 127.5 - 1; }
  return new ort.Tensor("float32", a, [1, 3, 224, 224]);
}
function recoNorm(v){ let s = 0; for (const x of v) s += x * x; s = Math.sqrt(s) || 1; return Float32Array.from(v, x => x / s); }
async function recoHuella(img, modos){
  const ses = await recoSesion(), suma = new Float32Array(1280);
  for (const m of modos) { const r = await ses.run({img: recoTensor(img, m)}); const e = recoNorm(r.emb.data); for (let i = 0; i < 1280; i++) suma[i] += e[i]; }
  return recoNorm(suma);
}

/* Huellas guardadas en el móvil: {v, sp:{sci:{h:"base64", n, id, es}}} */
const b64 = f => { const u = new Uint8Array(f.buffer); let s = ""; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); };
const deb64 = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new Float32Array(u.buffer); };
function recoDatos(){ const d = LS.get("reco_huellas", null); return d && d.v === RECO_V ? d : {v: RECO_V, sp: {}}; }
function recoFaltan(){ const d = recoDatos(); return RECO_SP.filter(s => !d.sp[s]); }

async function recoImagen(url){
  const r = await fetch(url + (url.includes("?") ? "&" : "?") + "reco=1", {mode: "cors"});
  if (!r.ok) throw new Error("foto " + r.status);
  return createImageBitmap(await r.blob());
}
/* Prepara las huellas que falten (necesita internet). Se puede cortar y seguir otro día. */
async function recoPreparar(avance){
  const d = recoDatos(), faltan = recoFaltan(); let hechas = RECO_SP.length - faltan.length;
  await recoSesion();
  for (const sci of faltan) {
    avance && avance(hechas, RECO_SP.length, sci);
    try {
      const base = `/observations?taxon_name=${encodeURIComponent(sci)}&photos=true&quality_grade=research&photo_license=${RECO_LIC}&order_by=votes&per_page=12&locale=es`;
      let obs = (await inat(base + "&place_id=6774")).results || [];
      if (obs.length < 6) obs = obs.concat((await inat(base)).results || []);
      obs = obs.filter((o, i, a) => a.findIndex(x => x.id === o.id) === i && o.taxon && sinAcentos(o.taxon.name) === sinAcentos(sci));
      const urls = obs.map(o => o.photos && o.photos[0] && o.photos[0].url).filter(Boolean).map(u => u.replace("/square.", "/small.")).slice(0, 10);
      const suma = new Float32Array(1280); let n = 0;
      for (const u of urls) { try { const img = await recoImagen(u); const e = await recoHuella(img, ["centro"]); for (let i = 0; i < 1280; i++) suma[i] += e[i]; n++; } catch (e) {} }
      if (n >= 3) { const t = obs[0].taxon; d.sp[sci] = {h: b64(recoNorm(suma)), n, id: t.id, es: t.preferred_common_name || ""}; LS.set("reco_huellas", d); }
    } catch (e) { if (!navigator.onLine) throw e; }
    hechas++;
    await new Promise(r => setTimeout(r, 400)); // no saturar iNaturalist
  }
  avance && avance(hechas, RECO_SP.length, "");
  return recoFaltan().length;
}

/* Compara la foto con las huellas guardadas → lista ordenada [{sci, p, cos, id, es}] */
async function recoComparar(file){
  const img = await createImageBitmap(file);
  const e = await recoHuella(img, ["centro", "cerca", "entera"]);
  const d = recoDatos(), l = [];
  for (const [sci, o] of Object.entries(d.sp)) { const h = deb64(o.h); let c = 0; for (let i = 0; i < 1280; i++) c += h[i] * e[i]; l.push({sci, cos: c, id: o.id, es: o.es}); }
  if (!l.length) return [];
  const mx = Math.max(...l.map(x => x.cos)); let s = 0;
  l.forEach(x => { x.p = Math.exp((x.cos - mx) / RECO_T); s += x.p; });
  l.forEach(x => x.p /= s);
  return l.sort((a, b) => b.cos - a.cos);
}
