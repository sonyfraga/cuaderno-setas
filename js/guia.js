/* Cuaderno de Setas · guía con fotos y buscador de más setas.
   Fotos y fichas: iNaturalist (gratis, fotos con licencia libre y su autor).
   Si es comestible o tóxica: Wikidata, y si no lo sabe, el resumen de Wikipedia. */

/* Nombre científico y nombres en catalán de las setas de la guía */
const GUIA_SCI={
 "Boletus edulis":["Boletus edulis","cep, siureny"],
 "Boletus pinophilus (pinícola)":["Boletus pinophilus","cep de pi"],
 "Boletus aereus (negro)":["Boletus aereus","cep negre"],
 "Boletus reticulatus (de verano)":["Boletus reticulatus","cep d'estiu"],
 "Butyriboletus regius (real)":["Butyriboletus regius","cep reial"],
 "Robellón (níscalo)":["Lactarius deliciosus","rovelló, pinetell"],
 "Rebozuelo":["Cantharellus cibarius","rossinyol"],
 "Trompeta amarilla":["Craterellus lutescens","camagroc"],
 "Trompeta de la muerte":["Craterellus cornucopioides","trompeta dels morts"],
 "Seta de cardo":["Pleurotus eryngii","gírgola de panical, xampinyó de card"],
 "Marzuelo":["Hygrophorus marzuolus","marçot"],
 "Colmenilla":["Morchella esculenta","múrgola"],
 "Lengua de vaca":["Hydnum repandum","llengua de bou, picornell"],
 "Seta de chopo":["Cyclocybe cylindracea","pollancró, bolet d'àlber"],
 "Negrilla (llanega negra)":["Hygrophorus latitabundus","llenega negra"],
 "Parasol":["Macrolepiota procera","paloma, cogomella, apagallums"],
 "Senderuela":["Marasmius oreades","cama-sec"],
};
/* Nombres populares (castellano, catalán, aragonés) que la gente busca → nombre científico */
const GUIA_ALIAS={
 "ceps":"Boletus edulis","cep":"Boletus edulis","boletus":"Boletus edulis","boleto":"Boletus edulis","calabaza":"Boletus edulis","miguel":"Boletus edulis",
 "camagroc":"Craterellus lutescens","camagrocs":"Craterellus lutescens","trompeta":"Craterellus cornucopioides","trompetes":"Craterellus cornucopioides","trompeta negra":"Craterellus cornucopioides",
 "rovello":"Lactarius deliciosus","rovellons":"Lactarius deliciosus","niscalo":"Lactarius deliciosus","nescalo":"Lactarius deliciosus","robellon":"Lactarius deliciosus","pinetell":"Lactarius deliciosus","esclata-sang":"Lactarius sanguifluus","esclatasang":"Lactarius sanguifluus",
 "rossinyol":"Cantharellus cibarius","rebozuelo":"Cantharellus cibarius","angula de monte":"Craterellus lutescens",
 "fredolic":"Tricholoma terreum","fredolics":"Tricholoma terreum","negrilla":"Tricholoma terreum","llenega":"Hygrophorus latitabundus","llenega negra":"Hygrophorus latitabundus","llenega blanca":"Hygrophorus cossus",
 "cama-sec":"Marasmius oreades","camasec":"Marasmius oreades","senderuela":"Marasmius oreades",
 "murgola":"Morchella esculenta","murgoles":"Morchella esculenta","colmenilla":"Morchella esculenta","cagarria":"Morchella esculenta",
 "ou de reig":"Amanita caesarea","oronja":"Amanita caesarea","amanita de los cesares":"Amanita caesarea","reig":"Amanita caesarea",
 "farinera borda":"Amanita phalloides","oronja verde":"Amanita phalloides","cicuta verde":"Amanita phalloides",
 "reig bord":"Amanita muscaria","matamoscas":"Amanita muscaria","falsa oronja":"Amanita muscaria",
 "apagallums":"Macrolepiota procera","cogomella":"Macrolepiota procera","parasol":"Macrolepiota procera","galamperna":"Macrolepiota procera",
 "girgola":"Pleurotus ostreatus","seta de ostra":"Pleurotus ostreatus","seta de cardo":"Pleurotus eryngii","cardo":"Pleurotus eryngii","girgola de panical":"Pleurotus eryngii",
 "moixerno":"Calocybe gambosa","perrechico":"Calocybe gambosa","seta de san jorge":"Calocybe gambosa","seta de primavera":"Calocybe gambosa",
 "pie azul":"Lepista nuda","peu blau":"Lepista nuda","pimpinella morada":"Lepista nuda",
 "carlet":"Russula cyanoxantha","carbonera":"Russula cyanoxantha","llora":"Russula virescens","rusula verde":"Russula virescens",
 "peu de rata":"Ramaria","pata de gallina":"Ramaria","escarapat":"Lactarius sanguifluus",
 "marzuelo":"Hygrophorus marzuolus","marcot":"Hygrophorus marzuolus","lengua de vaca":"Hydnum repandum","llengua de bou":"Hydnum repandum","picornell":"Hydnum repandum",
 "seta de chopo":"Cyclocybe cylindracea","pollancro":"Cyclocybe cylindracea","champinon":"Agaricus campestris","xampinyo":"Agaricus campestris","bola de nieve":"Agaricus arvensis",
 "trufa":"Tuber melanosporum","tofona":"Tuber melanosporum","pedo de lobo":"Lycoperdon perlatum","pet de llop":"Lycoperdon perlatum","oreja de judas":"Auricularia auricula-judae",
 "pebras":"Lactarius piperatus","negrito":"Boletus aereus","cep negre":"Boletus aereus",
};
const sinAcentos=s=>String(s||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim();

/* ---------- iNaturalist ---------- */
const INAT="https://api.inaturalist.org/v1";
const HONGOS=47170;
const LIC_OK=/^(cc0|cc-by|cc-by-sa|cc-by-nc|cc-by-nc-sa|cc-by-nd|cc-by-nc-nd)$/;
async function inat(ruta){
  const r=await fetch(INAT+ruta,{headers:{Accept:"application/json"}});
  if(!r.ok)throw new Error("inat "+r.status);return r.json();
}
function fotoLibre(p){return p&&p.medium_url&&LIC_OK.test(p.license_code||"")?{url:p.medium_url,peq:p.square_url||p.medium_url,autor:limpiaAutor(p.attribution),lic:(p.license_code||"").toUpperCase()}:null;}
function limpiaAutor(a){return String(a||"").replace(/^\(c\)\s*/i,"").replace(/,?\s*(algunos derechos reservados|some rights reserved|no rights reserved|sin derechos reservados).*$/i,"").trim();}

/* Ficha completa de un taxón (con caché en el móvil 60 días) */
async function fichaTaxon(id){
  const k="guia_tx_"+id,c=LS.get(k,null);
  if(c&&Date.now()-c.t<60*864e5)return c.f;
  const d=await inat(`/taxa/${id}?locale=es&all_names=true`),t=(d.results||[])[0];if(!t)return null;
  const fotos=[fotoLibre(t.default_photo),...(t.taxon_photos||[]).map(x=>fotoLibre(x.photo))].filter(Boolean)
    .filter((f,i,a)=>a.findIndex(o=>o.url===f.url)===i).slice(0,4);
  const nom=lc=>[...new Set((t.names||[]).filter(n=>n.locale===lc&&n.is_valid!==false).map(n=>n.name))].slice(0,4);
  const f={id:t.id,sci:t.name,rango:t.rank,es:t.preferred_common_name||nom("es")[0]||"",esTodos:nom("es"),ca:nom("ca"),fotos,
    resumen:textoPlano(t.wikipedia_summary||""),wiki:t.wikipedia_url||"",obs:t.observations_count||0};
  LS.set(k,{t:Date.now(),f});return f;
}
function textoPlano(h){const d=document.createElement("div");d.innerHTML=h;return (d.textContent||"").replace(/\s+/g," ").trim();}

/* Busca el taxón por nombre científico (para las setas de la guía) */
async function taxonPorNombre(sci){
  const k="guia_id_"+sci,c=LS.get(k,null);if(c)return c;
  const d=await inat(`/taxa/autocomplete?q=${encodeURIComponent(sci)}&taxon_id=${HONGOS}&per_page=5&locale=es`);
  const rs=d.results||[];const t=rs.find(x=>sinAcentos(x.name)===sinAcentos(sci))||rs[0];
  if(t)LS.set(k,t.id);return t?t.id:null;
}

/* ---------- ¿Comestible o tóxica? (Wikidata, propiedad «comestibilidad») ---------- */
async function comestibilidad(sci,resumen){
  const k="guia_ce_"+sci,c=LS.get(k,null);if(c&&Date.now()-c.t<60*864e5)return c.v;
  let v=null;
  try{
    const q=`SELECT ?l WHERE{?s wdt:P225 "${sci.replace(/["\\]/g,"")}";wdt:P789 ?e. ?e rdfs:label ?l. FILTER(lang(?l)="en")}`;
    const r=await fetch("https://query.wikidata.org/sparql?format=json&query="+encodeURIComponent(q),{headers:{Accept:"application/sparql-results+json"}});
    if(r.ok){const ls=((await r.json()).results.bindings||[]).map(b=>b.l.value.toLowerCase()).join(" | ");
      if(/deadly|lethal/.test(ls))v="mortal";else if(/poison|toxic/.test(ls))v="toxica";else if(/psychoactive/.test(ls))v="toxica";
      else if(/inedible|not edible/.test(ls))v="no";else if(/edible/.test(ls))v="comestible";else if(/caution|unknown/.test(ls))v="duda";}
  }catch(e){}
  if(!v&&resumen){const t=sinAcentos(resumen);
    if(/mortal|letal/.test(t))v="mortal";else if(/venenos|toxic|alucinogen/.test(t))v="toxica";else if(/no comestible|sin valor culinario/.test(t))v="no";else if(/comestible/.test(t))v="comestible";}
  LS.set(k,{t:Date.now(),v});return v;
}
const CE_TXT={
  mortal:["rojo","☠️ MORTAL","Según las fuentes consultadas es mortal. No la cojas ni la mezcles con otras."],
  toxica:["rojo","⚠️ Tóxica","Según las fuentes consultadas es tóxica. No se come."],
  no:["ambar","✋ No comestible","No es venenosa según las fuentes, pero no se come."],
  duda:["ambar","✋ Con precaución","Las fuentes no se ponen de acuerdo. Mejor no comerla."],
  comestible:["verde","✅ Comestible","Según las fuentes es comestible. Asegúrate bien: hay parecidas que no lo son."],
};

/* ---------- Pantalla de la guía ---------- */
function openGuia(op){
  const sh=$("#sheet");
  sh.innerHTML=`<header><div class="wrap"><button class="btn ghost" data-close>← Volver</button><h2>Guía de setas</h2></div></header>
  <div class="wrap det">
    <div class="gfotoid"><button class="btn gcam">📷 ¿Qué seta es? Hazle una foto</button><input id="gcamin" type="file" accept="image/*" capture="environment" hidden><div id="gcamres"></div></div>
    <div class="guiabusca"><input id="gq" type="search" placeholder="🔎 Buscar más setas: ceps, camagroc, oronja…" autocomplete="off" enterkeyhint="search"><div id="gres"></div></div>
    <div class="permiso rojo"><b>☠️ Las mortales que hay que conocer</b><br><b>Amanita phalloides</b> y parientes: láminas blancas, anillo en el pie y bolsa (volva) en la base. Saca siempre la seta entera para verle la base.<br><b>Cortinarius orellanus y rubellus</b>: color naranja rojizo, bajo pinos o robles. Dañan el riñón y los síntomas tardan días.<br>Ante la duda, no se come. Si alguien se encuentra mal tras comer setas: <b>112</b> o Información Toxicológica <b>91 562 04 20</b>.</div>
    ${GUIA.map((g,i)=>{const [sci,ca]=GUIA_SCI[g.e]||[];return `<details class="guia" data-i="${i}"><summary><span class="gmini" data-sci="${esc(sci||"")}"></span><span class="gtit">${spDot(g.e)} <b>${esc(g.e)}</b>${ca?`<small class="gca">${esc(ca)}</small>`:""}<small>${esc(g.t)}</small></span></summary>
      <div class="gfoto" data-sci="${esc(sci||"")}"></div>
      <p><b>Dónde:</b> ${esc(g.h)}</p><p><b>Cómo reconocerla:</b> ${esc(g.c)}</p>${(()=>{const t=(PREV.PERFIL[g.e]||{}).s;return `<p><b>Tierra:</b> ${t==="acida"?"prefiere suelo ácido (granito, arenisca, pizarra; pH bajo, 4,5 a 6)":t==="caliza"?"prefiere suelo calizo (calizas, margas; pH alto, 7 a 8)":"le vale casi cualquier tierra"}. La app ya lo tiene en cuenta en el %.</p>`;})()}${g.pi?`<p class="pista">🌿 <b>Pistas en el monte:</b> ${esc(g.pi)}</p>`:""}<span class="fieldlabel">Ojo, se puede confundir con</span>
      ${g.p.map(([n,c,t])=>`<div class="permiso ${c}"><b>${c==="rojo"?"⚠️ ":c==="ambar"?"✋ ":"✅ "}${esc(n)}</b><br>${esc(t)}</div>`).join("")}</details>`;}).join("")}
    <div id="gextra"></div>
    <p class="h">Es una ayuda, no sustituye a una persona experta. Si dudas, llévala a una asociación micológica.<br>Fotos de <a href="https://www.inaturalist.org" target="_blank" rel="noopener">iNaturalist</a> con licencia libre; el autor sale debajo de cada foto.</p>
  </div>`;
  sh.hidden=false;sh.scrollTop=0;sh.querySelector("[data-close]").onclick=closeSheet;
  pintarExtra();
  const cin=sh.querySelector("#gcamin");
  sh.querySelector(".gcam").onclick=()=>{cin.value="";cin.click();};
  cin.onchange=()=>{const f=cin.files&&cin.files[0];if(f)fotoSeta(f);};
  if(FOTO_ID)pintarFotoId();
  if(op&&op.foto)setTimeout(()=>{cin.value="";cin.click();},50);
  // Miniaturas de la lista (de una en una para no saturar)
  (async()=>{for(const el of sh.querySelectorAll(".gmini[data-sci]")){if(!el.isConnected)return;await ponerFoto(el,el.dataset.sci,true);}})();
  sh.querySelectorAll("details.guia").forEach(d=>d.addEventListener("toggle",()=>{if(d.open){const f=d.querySelector(".gfoto");if(f&&!f.dataset.ok){f.dataset.ok=1;ponerFoto(f,f.dataset.sci,false);}}}));
  const q=sh.querySelector("#gq");let tm=null;
  q.oninput=()=>{clearTimeout(tm);tm=setTimeout(()=>buscarSetas(q.value),450);};
  q.onkeydown=e=>{if(e.key==="Enter"){clearTimeout(tm);buscarSetas(q.value);q.blur();}};
}

async function ponerFoto(el,sci,mini){
  if(!sci)return;
  try{const id=await taxonPorNombre(sci);if(!id)return;const f=await fichaTaxon(id);const ft=f&&f.fotos[0];if(!ft||!el.isConnected)return;
    if(mini){el.innerHTML=`<img src="${esc(ft.peq)}" alt="" loading="lazy">`;}
    else el.innerHTML=galeria(f);
  }catch(e){if(!mini)el.innerHTML=`<p class="h">Sin cobertura: la foto saldrá cuando haya internet.</p>`;}
}
function galeria(f){
  if(!f.fotos.length)return `<p class="h">No hay fotos libres de esta seta.</p>`;
  return `<div class="ggal">${f.fotos.map(ft=>`<figure><img src="${esc(ft.url)}" alt="${esc(f.es||f.sci)}" loading="lazy"><figcaption>📷 ${esc(ft.autor||"iNaturalist")} · ${esc(ft.lic)}</figcaption></figure>`).join("")}</div>${f.fotos.length>1?`<p class="h gdesliza">Desliza para ver más fotos →</p>`:""}`;
}

/* ---------- ¿Qué seta es? (foto) ----------
   No hay ningún reconocedor gratis que deje a otras apps preguntarle directamente,
   así que la foto se pasa (botón de compartir del móvil) a iNaturalist o Google Lens,
   que son gratis. Luego se escribe el nombre y la guía enseña la ficha para comparar. */
let FOTO_ID=null; // {file,url}
function fotoSeta(file){
  if(FOTO_ID)URL.revokeObjectURL(FOTO_ID.url);
  FOTO_ID={file,url:URL.createObjectURL(file)};
  pintarFotoId();
  $("#gcamres")?.scrollIntoView({behavior:"smooth",block:"start"});
}
function pintarFotoId(){
  const box=$("#gcamres");if(!box||!FOTO_ID)return;
  const puede=!!(navigator.canShare&&navigator.canShare({files:[FOTO_ID.file]}));
  box.innerHTML=`<div class="gficha gcamficha">
    <img class="gcamimg" src="${FOTO_ID.url}" alt="Tu foto">
    <div class="permiso rojo"><b>⚠️ Nunca te comas una seta solo por lo que diga una app.</b> Las apps se equivocan. Si hay la mínima duda, no se come.</div>
    <span class="fieldlabel">🤖 Primer intento de la app</span>
    <div id="grecores"></div>
    <span class="fieldlabel">🔍 ¿No te convence? Pregunta a iNaturalist</span>
    ${puede?`<p>Toca el botón y en la lista elige <b>iNaturalist</b> o <b>Google Lens</b>. Aciertan más que la app.</p>
    <button class="btn gcomp">🔍 Preguntar a iNaturalist o Lens</button>`:`<p>Guarda la foto y ábrela con la app <b>iNaturalist</b> o con <b>Google Lens</b>. Aciertan más que la app.</p>
    <a class="btn" href="${FOTO_ID.url}" download="seta.jpg">💾 Guardar la foto</a>`}
    <p class="h">¿No tienes iNaturalist? Es gratis: <a href="https://play.google.com/store/apps/details?id=org.inaturalist.android" target="_blank" rel="noopener">instalar iNaturalist</a>.</p>
    <p>Cuando sepas el nombre, escríbelo aquí y te enseño la ficha con fotos para comparar:</p>
    <div class="gcamq"><input id="gcamnom" type="search" placeholder="Nombre (p. ej. Boletus edulis)" autocomplete="off" enterkeyhint="search"><button class="btn gcamir">Ver</button></div>
    <button class="btn ghost gcamotra">📷 Hacer otra foto</button> <button class="btn ghost gcamquita">Quitar foto</button>
  </div>`;
  const comp=box.querySelector(".gcomp");
  if(comp)comp.onclick=async()=>{try{await navigator.share({files:[FOTO_ID.file],title:"¿Qué seta es?"});}catch(e){if(e&&e.name!=="AbortError")toast("No se ha podido abrir. Guarda la foto y ábrela en iNaturalist.");}};
  const nom=box.querySelector("#gcamnom"),ir=()=>{const t=nom.value.trim();if(t.length<3){toast("Escribe el nombre de la seta");return;}const q=$("#gq");q.value=t;buscarSetas(t);nom.blur();$(".guiabusca")?.scrollIntoView({behavior:"smooth",block:"start"});};
  box.querySelector(".gcamir").onclick=ir;
  nom.onkeydown=e=>{if(e.key==="Enter")ir();};
  box.querySelector(".gcamotra").onclick=()=>{const c=$("#gcamin");c.value="";c.click();};
  box.querySelector(".gcamquita").onclick=()=>{URL.revokeObjectURL(FOTO_ID.url);FOTO_ID=null;box.innerHTML="";};
  recoPintar();
}

/* Primer intento dentro de la app (js/reconoce.js) */
const GUIA_POR_SCI=()=>{const m={};GUIA.forEach((g,i)=>{const s=(GUIA_SCI[g.e]||[])[0];if(s)m[s]={i,e:g.e};});return m;};
let RECO_OCUPADO=false;
async function recoPintar(){
  const out=$("#grecores");if(!out||!FOTO_ID)return;
  const faltan=recoFaltan().length,total=RECO_SP.length;
  if(faltan===total||(faltan>total/3&&!RECO_OCUPADO)){
    out.innerHTML=`<p>${faltan===total?"La primera vez la app tiene que aprender cómo son las setas.":"Falta terminar de preparar el reconocedor."} Descarga unos 25 MB y tarda 1 o 2 minutos. Mejor con wifi. Después funciona <b>sin internet</b>.</p>
      <button class="btn grecoprep">⬇️ Preparar el reconocedor</button>`;
    out.querySelector(".grecoprep").onclick=recoPrepararUI;return;
  }
  out.innerHTML=`<p class="h">Mirando tu foto…</p>`;
  try{
    const l=await recoComparar(FOTO_ID.file);if(!$("#grecores"))return;
    const G=GUIA_POR_SCI(),top=l.filter((x,i)=>i<5&&(i===0||x.p>=0.03));
    let html="";
    if(!l.length||l[0].cos<RECO_MIN)html+=`<div class="permiso ambar"><b>No se parece mucho a ninguna de las ${Object.keys(recoDatos().sp).length} setas que conozco.</b><br>Puede ser otra especie, o que la foto no se vea bien. Prueba con la seta entera, de lado y con buena luz, o pregunta a iNaturalist.</div>`;
    else html+=`<p class="h">Lo más parecido entre las setas que conozco${l[0].p<0.5?". <b>No está nada segura</b>":""}:</p>`;
    if(l.length&&l[0].cos>=RECO_MIN-0.08)html+=top.map(x=>{const g=G[x.sci];const nom=g?g.e:(x.es?x.es.charAt(0).toUpperCase()+x.es.slice(1):x.sci);const pel=RECO_PELIGRO.has(x.sci);
      return `<button class="gitem greco" data-sci="${esc(x.sci)}"><span class="gmini" data-sci="${esc(x.sci)}"></span><span class="grecotx"><b>${esc(nom)}</b>${pel?` <span class="greco-pel">☠️ Venenosa</span>`:""}<small><i>${esc(x.sci)}</i></small><span class="grecobar"><i style="width:${Math.max(3,Math.round(x.p*100))}%"></i></span></span><span class="grecop">${Math.round(x.p*100)}%</span></button>`;}).join("");
    html+=`<p class="h">Toca una para ver su ficha y compararla. El % es lo segura que está la app, y se equivoca a menudo.</p>`;
    out.innerHTML=html;
    out.querySelectorAll(".gmini[data-sci]").forEach(el=>ponerFoto(el,el.dataset.sci,true));
    out.querySelectorAll(".greco").forEach(b=>b.onclick=()=>{const sci=b.dataset.sci,g=G[sci];
      if(g){const d=$(`details.guia[data-i="${g.i}"]`);if(d){d.open=true;d.scrollIntoView({behavior:"smooth",block:"start"});}}
      else{const x=recoDatos().sp[sci];$(".guiabusca")?.scrollIntoView({behavior:"smooth",block:"start"});if(x&&x.id)abrirFicha(x.id);else{$("#gq").value=sci;buscarSetas(sci);}}});
  }catch(e){out.innerHTML=`<p class="h">No he podido mirar la foto${navigator.onLine?"":" (la primera vez hace falta internet)"}. Pregunta a iNaturalist con el botón de abajo.</p>`;}
}
async function recoPrepararUI(){
  const out=$("#grecores");if(!out||RECO_OCUPADO)return;
  if(!navigator.onLine){toast("Hace falta internet para prepararlo la primera vez");return;}
  RECO_OCUPADO=true;
  out.innerHTML=`<p>Preparando… no cierres la app.</p><div class="grecobar grande"><i style="width:0%"></i></div><p class="h grecoav"></p>`;
  try{
    const quedan=await recoPreparar((h,t,sci)=>{const b=$("#grecores .grecobar i"),a=$("#grecores .grecoav");if(b)b.style.width=Math.round(h/t*100)+"%";if(a)a.textContent=sci?`${h} de ${t} · aprendiendo ${sci}`:"";});
    RECO_OCUPADO=false;
    if(quedan>RECO_SP.length/3){out.innerHTML=`<p class="h">No he podido terminar (¿sin cobertura?). Vuelve a probar luego: sigue donde lo dejó.</p><button class="btn grecoprep">Seguir preparando</button>`;out.querySelector(".grecoprep").onclick=recoPrepararUI;return;}
    toast("Reconocedor listo. Ya funciona sin internet");
    recoPintar();
  }catch(e){RECO_OCUPADO=false;out.innerHTML=`<p class="h">Se ha cortado (¿sin cobertura?). Vuelve a probar luego: sigue donde lo dejó.</p><button class="btn grecoprep">Seguir preparando</button>`;out.querySelector(".grecoprep").onclick=recoPrepararUI;}
}

/* ---------- Buscador ---------- */
let BUSQ=0;
async function buscarSetas(txt){
  const out=$("#gres");if(!out)return;const t=txt.trim(),n=++BUSQ;
  if(t.length<3){out.innerHTML="";return;}
  // 1) Setas de la guía que coinciden (por nombre en castellano, catalán o científico)
  const k=sinAcentos(t);
  const propias=GUIA.map((g,i)=>[g,i]).filter(([g])=>{const [sci,ca]=GUIA_SCI[g.e]||[];return [g.e,sci,ca].some(x=>sinAcentos(x).includes(k));});
  let html=propias.map(([g,i])=>`<button class="gitem" data-guia="${i}"><span class="gmini" data-sci="${esc((GUIA_SCI[g.e]||[])[0]||"")}"></span><span><b>${esc(g.e)}</b><small>Ya está en tu guía</small></span></button>`).join("");
  out.innerHTML=html+`<p class="h">Buscando…</p>`;
  try{
    const alias=GUIA_ALIAS[k];
    const qs=[...new Set([alias,t].filter(Boolean))];
    let rs=[];
    for(const q of qs){const d=await inat(`/taxa/autocomplete?q=${encodeURIComponent(q)}&taxon_id=${HONGOS}&per_page=12&locale=es`);rs=rs.concat(d.results||[]);}
    if(n!==BUSQ)return;
    const ya=new Set(propias.map(([g])=>sinAcentos((GUIA_SCI[g.e]||[])[0])));
    rs=rs.filter((r,i,a)=>a.findIndex(o=>o.id===r.id)===i&&!ya.has(sinAcentos(r.name))&&r.is_active!==false);
    html+=rs.slice(0,12).map(r=>{const ft=fotoLibre(r.default_photo);return `<button class="gitem" data-tx="${r.id}"><span class="gmini">${ft?`<img src="${esc(ft.peq)}" alt="" loading="lazy">`:"🍄"}</span><span><b>${esc(r.preferred_common_name||r.name)}</b><small><i>${esc(r.name)}</i>${r.matched_term&&sinAcentos(r.matched_term)!==sinAcentos(r.preferred_common_name||r.name)&&sinAcentos(r.matched_term)!==sinAcentos(r.name)?" · "+esc(r.matched_term):""}</small></span></button>`;}).join("");
    out.innerHTML=html||`<p class="h">No he encontrado ninguna seta con ese nombre. Prueba con otro nombre o con el científico.</p>`;
  }catch(e){if(n!==BUSQ)return;out.innerHTML=html+`<p class="h">No se puede buscar ahora (¿sin cobertura?). Las setas de tu guía sí se ven.</p>`;}
  out.querySelectorAll(".gmini[data-sci]").forEach(el=>ponerFoto(el,el.dataset.sci,true));
  out.querySelectorAll("[data-guia]").forEach(b=>b.onclick=()=>{const d=$(`details.guia[data-i="${b.dataset.guia}"]`);if(d){d.open=true;d.scrollIntoView({behavior:"smooth",block:"start"});}});
  out.querySelectorAll("[data-tx]").forEach(b=>b.onclick=()=>abrirFicha(+b.dataset.tx));
}

/* ---------- Ficha de una seta buscada ---------- */
async function abrirFicha(id){
  const out=$("#gres");if(!out)return;
  out.innerHTML=`<div class="gficha"><p class="h">Cargando…</p></div>`;
  try{
    const f=await fichaTaxon(id);if(!f)throw 0;
    const ce=await comestibilidad(f.sci,f.resumen);
    const guardada=(LS.get("guia_extra",[])).some(x=>x.id===f.id);
    const otrosEs=f.esTodos.filter(x=>sinAcentos(x)!==sinAcentos(f.es));
    const wikiEs=`https://es.wikipedia.org/w/index.php?search=${encodeURIComponent(f.sci)}`;
    out.innerHTML=`<div class="gficha">
      <button class="btn ghost gvolver">← Volver a los resultados</button>
      ${FOTO_ID?`<div class="gcompara"><figure><img src="${FOTO_ID.url}" alt="Tu foto"><figcaption>Tu foto</figcaption></figure><figure>${f.fotos[0]?`<img src="${esc(f.fotos[0].url)}" alt=""><figcaption>${esc(f.es||f.sci)}</figcaption>`:""}</figure></div>`:""}
      ${galeria(f)}
      <h3>${esc(f.es||f.sci)}</h3>
      <p class="gnombres"><i>${esc(f.sci)}</i>${otrosEs.length?`<br>También: ${esc(otrosEs.join(", "))}`:""}${f.ca.length?`<br>En catalán: ${esc(f.ca.join(", "))}`:""}</p>
      ${ce?`<div class="permiso ${CE_TXT[ce][0]}"><b>${CE_TXT[ce][1]}</b><br>${CE_TXT[ce][2]}</div>`:`<div class="permiso ambar"><b>✋ No sé si es comestible</b><br>Las fuentes no lo dicen. Trátala como no comestible.</div>`}
      ${f.resumen?`<p>${esc(f.resumen)}</p>`:`<p class="h">No hay descripción en castellano para esta seta.</p>`}
      <p class="h">Descripción: Wikipedia (CC BY-SA) · <a href="${esc(wikiEs)}" target="_blank" rel="noopener">Leer más en Wikipedia</a> · <a href="https://www.inaturalist.org/taxa/${f.id}" target="_blank" rel="noopener">Ver en iNaturalist</a></p>
      <button class="btn ${guardada?"ghost":""} gguardar">${guardada?"Quitar de mi guía":"⭐ Añadir a mi guía"}</button>
    </div>`;
    out.querySelector(".gvolver").onclick=()=>buscarSetas($("#gq").value);
    out.querySelector(".gguardar").onclick=()=>{let l=LS.get("guia_extra",[]);
      if(l.some(x=>x.id===f.id)){l=l.filter(x=>x.id!==f.id);toast("Quitada de tu guía");}
      else{l.push({id:f.id,sci:f.sci,es:f.es});toast("Añadida a tu guía, al final de la lista");}
      LS.set("guia_extra",l);pintarExtra();abrirFicha(id);};
    out.scrollIntoView({behavior:"smooth",block:"start"});
  }catch(e){out.innerHTML=`<p class="h">No se ha podido abrir la ficha (¿sin cobertura?).</p>`;}
}

/* Setas que la persona ha añadido a su guía desde el buscador */
function pintarExtra(){
  const box=$("#gextra");if(!box)return;const l=LS.get("guia_extra",[]);
  if(!l.length){box.innerHTML="";return;}
  box.innerHTML=`<span class="fieldlabel">⭐ Añadidas por ti</span>`+l.map(x=>`<button class="gitem" data-tx="${x.id}"><span class="gmini" data-sci="${esc(x.sci)}"></span><span><b>${esc(x.es||x.sci)}</b><small><i>${esc(x.sci)}</i></small></span></button>`).join("");
  box.querySelectorAll(".gmini[data-sci]").forEach(el=>ponerFoto(el,el.dataset.sci,true));
  box.querySelectorAll("[data-tx]").forEach(b=>b.onclick=()=>{$("#gq").scrollIntoView({behavior:"smooth"});abrirFicha(+b.dataset.tx);});
}
