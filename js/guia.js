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
function openGuia(){
  const sh=$("#sheet");
  sh.innerHTML=`<header><div class="wrap"><button class="btn ghost" data-close>← Volver</button><h2>Guía de setas</h2></div></header>
  <div class="wrap det">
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
