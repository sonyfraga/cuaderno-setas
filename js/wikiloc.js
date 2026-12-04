/* Cuaderno de Setas · rutas de setas de Wikiloc
   Wikiloc no deja copiar sus rutas de forma automática, así que:
   - el botón abre Wikiloc buscando la palabra (setas, boletus, ceps…) justo en la zona que se ve en el mapa;
   - las rutas que te gusten se guardan aquí (nombre, enlace y dónde empiezan) y salen en el mapa con 🥾;
   - al tocarlas se ve la ficha oficial de Wikiloc (recorrido y fotos) dentro de la app. */
"use strict";

const WIKI_PAL=[["setas","Setas"],["boletus","Boletus"],["trompetas","Trompetas"],["edulis","Edulis"],["pinicola","Pinícola"],["aereus","Aereus"],["rebozuelo","Rebozuelo"],["robellones","Robellones"],["niscalos","Níscalos"],
  ["perretxikos","Perretxikos"],["seta de cardo","Seta de cardo"],["marzuelos","Marzuelos"],
  ["bolets","Bolets (cat.)"],["ceps","Ceps (cat.)"],["rovellons","Rovellons (cat.)"],["trompetes","Trompetes (cat.)"],["camagrocs","Camagrocs (cat.)"],["rossinyols","Rossinyols (cat.)"],["moixernons","Moixernons (cat.)"],["fredolics","Fredolics (cat.)"]];
const WIKI_L=L.layerGroup();WIKI_L._key="wiki";
const wikiRutas=()=>LS.get("wikirutas",[]);
const wikiGuardar=a=>{LS.set("wikirutas",a);wikiPintar();if(MAP&&!MAP.hasLayer(WIKI_L))WIKI_L.addTo(MAP);};
const wikiId=u=>{const m=String(u).match(/-(\d{5,})(?:[/?#]|$)/)||String(u).match(/[?&]id=(\d{5,})/);return m?m[1]:null;};
function wikiNombre(u){
  try{const p=new URL(u).pathname.split("/").filter(Boolean).pop()||"";
    const s=decodeURIComponent(p).replace(/-\d{5,}$/,"").replace(/-/g," ").trim();
    return s?s[0].toUpperCase()+s.slice(1):"Ruta de Wikiloc";}catch(e){return "Ruta de Wikiloc";}
}
const wikiBuscarUrl=q=>{const b=MAP.getBounds();const f=n=>n.toFixed(4);
  return `https://es.wikiloc.com/wikiloc/map.do?sw=${f(b.getSouth())},${f(b.getWest())}&ne=${f(b.getNorth())},${f(b.getEast())}&q=${encodeURIComponent(q)}&page=1`;};
const wikiFicha=id=>`https://es.wikiloc.com/wikiloc/spatialArtifacts.do?event=view&id=${id}&measures=on&title=on&near=off&images=on&maptype=M`;

function wikiInit(){
  if(!LS.get("wikiSeen",false)){LS.set("wikiSeen",true);WIKI_L.addTo(MAP);}
  const C=L.Control.extend({options:{position:"topleft"},onAdd(){const b=L.DomUtil.create("button","mapbtn mapbtn-wide");b.innerHTML="🥾 Rutas de setas";b.setAttribute("aria-label","Rutas de setas de Wikiloc");
    L.DomEvent.on(b,"click",e=>{L.DomEvent.stop(e);panelWiki();});return b;}});
  MAP.addControl(new C());
  wikiPintar();
}
function wikiPintar(){
  WIKI_L.clearLayers();
  wikiRutas().forEach(r=>{
    const m=L.marker([r.lat,r.lon],{icon:L.divIcon({className:"",html:`<div class="osmpin" style="border-color:#7a4b1f">🥾</div>`,iconSize:[28,28],iconAnchor:[14,14]})});
    m.on("click",()=>fichaWiki(r));m.addTo(WIKI_L);
  });
}
/* Ruta compartida desde la app de Wikiloc (Compartir → Setas) */
function wikiCompartido(){
  const q=new URLSearchParams(location.search);const t=[q.get("url"),q.get("text"),q.get("title")].filter(Boolean).join(" ");
  const m=t.match(/https?:\/\/\S*wikiloc\.com\/\S+/i);if(!m)return null;
  history.replaceState(null,"",location.pathname);
  let nombre=(q.get("title")||"").replace(/https?:\/\/\S+/g,"").trim();if(nombre.length>90)nombre="";
  return {url:m[0],nombre};
}
function panelWiki(pre){
  let p=document.getElementById("wikipanel");if(p){p.remove();if(!pre)return;}
  document.getElementById("buspanel")?.remove();
  p=document.createElement("div");p.id="wikipanel";p.className="buspanel";
  const lista=()=>{const a=wikiRutas();return a.length?a.map(r=>`<div class="wikirow"><button type="button" class="wikiname" data-ver="${esc(r.id)}">🥾 ${esc(r.nombre)}</button><button type="button" class="btn small ghost" data-del="${esc(r.id)}" aria-label="Quitar">✕</button></div>`).join(""):'<p class="h">Todavía no has guardado ninguna.</p>';};
  p.innerHTML=`<div class="bushead"><b>🥾 Rutas de setas (Wikiloc)</b><button type="button" class="btn small ghost" id="wcl">✕</button></div>
    <div class="busbody">
    <p class="h" style="margin:0">Coloca el mapa en la zona que te interesa y toca una palabra. Se abre Wikiloc con las rutas de esa zona que la llevan en el nombre. Mira las fotos allí: las que tengan setas, guárdalas aquí abajo.</p>
    <div class="chips fchips" id="wpal">${WIKI_PAL.map(([q,n])=>`<a class="chip" href="#" data-q="${esc(q)}">${esc(n)}</a>`).join("")}</div>
    <span class="fieldlabel">Guardar una ruta en mi mapa</span>
    <p class="h" style="margin:0">En Wikiloc pulsa «Compartir» → «Copiar enlace» y pégalo aquí.</p>
    <div class="lugarbox"><input type="url" id="wurl" placeholder="Pega aquí el enlace de la ruta" inputmode="url"><button type="button" class="btn small" id="wpeg">Pegar</button></div>
    <input type="text" id="wnom" class="wikinom" placeholder="Nombre (sale solo)" hidden>
    <button type="button" class="btn primary" id="wgo" hidden>📍 Guardar: toca en el mapa dónde empieza</button>
    <p class="h" id="wmsg"></p>
    <span class="fieldlabel">Mis rutas guardadas</span>
    <div id="wlis">${lista()}</div></div>`;
  document.getElementById("mapWrap").appendChild(p);L.DomEvent.disableClickPropagation(p);L.DomEvent.disableScrollPropagation(p);
  p.querySelector("#wcl").onclick=()=>p.remove();
  p.querySelector("#wpal").onclick=e=>{const b=e.target.closest("[data-q]");if(!b)return;e.preventDefault();window.open(wikiBuscarUrl(b.dataset.q),"_blank","noopener");};
  const url=p.querySelector("#wurl"),nom=p.querySelector("#wnom"),go=p.querySelector("#wgo"),msg=p.querySelector("#wmsg");
  const leer=()=>{const t=url.value.trim();const m=t.match(/https?:\/\/\S*wikiloc\.com\/\S+/i);const u=m?m[0]:t;
    if(!u){nom.hidden=go.hidden=true;msg.textContent="";return;}
    if(!/wikiloc\.com/i.test(u)||!wikiId(u)){nom.hidden=go.hidden=true;msg.textContent="Ese enlace no parece de una ruta de Wikiloc.";return;}
    url.value=u;if(!nom.value)nom.value=wikiNombre(u);nom.hidden=go.hidden=false;msg.textContent="";};
  url.oninput=leer;
  if(pre&&pre.url){url.value=pre.url;if(pre.nombre)nom.value=pre.nombre;leer();msg.textContent="Ruta recibida de Wikiloc. Revisa el nombre y pulsa «Guardar».";}
  p.querySelector("#wpeg").onclick=async()=>{try{url.value=await navigator.clipboard.readText();leer();}catch(e){msg.textContent="Mantén el dedo en la casilla y elige «Pegar».";url.focus();}};
  go.onclick=()=>{
    const u=url.value.trim(),id=wikiId(u),n=nom.value.trim()||wikiNombre(u);if(!id)return;
    p.classList.add("min");toast("Toca en el mapa dónde empieza la ruta",6000);
    MAP.getContainer().style.cursor="crosshair";
    MAP.once("click",e=>{MAP.getContainer().style.cursor="";
      const a=wikiRutas().filter(x=>x.id!==id);a.push({id,url:u,nombre:n,lat:+e.latlng.lat.toFixed(5),lon:+e.latlng.lng.toFixed(5),fecha:Date.now()});wikiGuardar(a);
      p.remove();setTimeout(()=>MAP.closePopup(),0);toast("Ruta guardada 🥾");});
  };
  p.querySelector("#wlis").onclick=e=>{
    const v=e.target.closest("[data-ver]");if(v){const r=wikiRutas().find(x=>x.id===v.dataset.ver);if(r){MAP.setView([r.lat,r.lon],Math.max(MAP.getZoom(),13));fichaWiki(r);}return;}
    const d=e.target.closest("[data-del]");if(d){if(d.dataset.sure!=="1"){d.dataset.sure="1";d.textContent="¿Quitar?";return;}
      wikiGuardar(wikiRutas().filter(x=>x.id!==d.dataset.del));p.querySelector("#wlis").innerHTML=lista();}
  };
}
function fichaWiki(r){
  const sh=$("#sheet");
  sh.innerHTML=`<header><div class="wrap"><button class="btn ghost" data-close>← Volver</button><h2>${esc(r.nombre)}</h2></div></header>
  <div class="wrap det">
    ${navigator.onLine?`<iframe class="wikiframe" src="${esc(wikiFicha(r.id))}" title="Ruta en Wikiloc" loading="lazy"></iframe>`:'<p class="notice">Sin cobertura no se puede ver la ficha de Wikiloc. El punto de inicio sí sigue en tu mapa.</p>'}
    <div class="btns" style="gap:6px">
      <a class="btn primary" href="${esc(r.url)}" target="_blank" rel="noopener">Abrir en Wikiloc</a>
      <a class="btn" href="${llevame(r.lat,r.lon)}" target="_blank" rel="noopener">🧭 Llévame al inicio</a>
    </div>
    <p class="h">Para seguirla sin cobertura, descárgala en la app de Wikiloc o guarda la zona en «Mapas sin conexión».</p>
    <button class="btn small" id="wmover">📍 Cambiar dónde empieza</button>
    <button class="btn danger" id="wdel">Quitar de mi mapa</button>
  </div>`;
  sh.hidden=false;sh.scrollTop=0;sh.querySelector("[data-close]").onclick=closeSheet;
  const del=$("#wdel");del.onclick=()=>{if(del.dataset.sure!=="1"){del.dataset.sure="1";del.textContent="¿Seguro? Pulsa otra vez";return;}
    wikiGuardar(wikiRutas().filter(x=>x.id!==r.id));closeSheet();toast("Ruta quitada");};
  $("#wmover").onclick=()=>{closeSheet();toast("Toca en el mapa dónde empieza la ruta",6000);
    MAP.once("click",e=>{const a=wikiRutas();const x=a.find(y=>y.id===r.id);if(x){x.lat=+e.latlng.lat.toFixed(5);x.lon=+e.latlng.lng.toFixed(5);wikiGuardar(a);toast("Hecho");}setTimeout(()=>MAP.closePopup(),0);});};
}
