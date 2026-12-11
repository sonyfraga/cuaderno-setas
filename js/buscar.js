/* Cuaderno de Setas · buscar sitios nuevos con probabilidad en el mapa, y buscador de pueblos */
"use strict";

/* ---------- Buscar un pueblo, una calle o un paraje (gratis) ----------
   · CartoCiudad (IGN, España): calles con número, pueblos, parajes. Sugiere mientras escribes.
   · OpenStreetMap (Nominatim): solo al pulsar Buscar (sus normas no dejan sugerir letra a letra). Sirve fuera de España. */
const CC="https://www.cartociudad.es/geocoder/api/geocoder/";
let CC_N=0;
function ccJsonp(ruta,params,ms){
  return new Promise((ok,ko)=>{
    const cb="__cc"+(++CC_N)+Date.now().toString(36),s=document.createElement("script");
    const fin=()=>{clearTimeout(t);try{delete window[cb];}catch(e){window[cb]=undefined;}s.remove();};
    const t=setTimeout(()=>{fin();ko(new Error("timeout"));},ms||8000);
    window[cb]=d=>{fin();ok(d);};
    s.onerror=()=>{fin();ko(new Error("cartociudad"));};
    s.src=CC+ruta+"Jsonp?"+new URLSearchParams({...params,callback:cb});
    document.head.appendChild(s);
  });
}
let CC_CORS=true;   // si el navegador no deja leerlo directo, se usa la otra forma (JSONP)
async function ccPedir(ruta,params,ms){
  if(CC_CORS){
    try{const r=await withTimeout(fetch(CC+ruta+"?"+new URLSearchParams(params)),ms||8000);if(r.ok)return await r.json();}
    catch(e){if(e instanceof TypeError)CC_CORS=false;else throw e;}
  }
  return ccJsonp(ruta,params,ms);
}
const CC_TIPO={portal:"🏠",callejero:"🛣️",carreteras:"🛣️",municipio:"🏘️",poblacion:"🏘️",toponimo:"⛰️",ngbe:"⛰️",Codpost:"✉️",provincia:"🗺️",expendedor:"⛽",punto_recarga_electrica:"⛽"};
const CC_ZOOM={portal:18,callejero:17,carreteras:15,poblacion:15,municipio:14,toponimo:15,ngbe:15,Codpost:14,provincia:9};
const ccBonito=s=>s&&s===s.toUpperCase()?s.toLowerCase().replace(/(^|[\s(\-'/])(\p{L})/gu,(m,a,b)=>a+b.toUpperCase()).replace(/\b(De|Del|La|Las|Los|El|Y|I|D'|L')\b/g,w=>w.toLowerCase()):s;
function ccLugar(x){
  const via=x.tip_via&&(x.type==="portal"||x.type==="callejero")?ccBonito(x.tip_via)+" ":"";
  const partes=[via+ccBonito(x.address)+(x.portalNumber&&x.type==="portal"?" "+x.portalNumber:"")];
  const pob=x.poblacion||x.muni;if(pob&&pob!==x.address)partes.push(pob);
  if(x.province&&x.province!==x.address&&x.province!==pob)partes.push(x.province);
  const t=x.type||"";
  return {nombre:partes.join(", "),icono:CC_TIPO[t]||"📍",zoom:CC_ZOOM[t]||15,lat:x.lat!=null?+x.lat:null,lon:x.lng!=null?+x.lng:null,radio:t==="municipio"?5:t==="provincia"?50:0,_cc:x};
}
/* Las calles y los pueblos no traen el punto en la lista: se pide al elegirlos */
async function ccResolver(l){
  if(l.lat!=null&&isFinite(l.lat))return l;
  const x=l._cc,p={id:x.id,type:x.type};if(x.portalNumber)p.portal=x.portalNumber;
  const d=await ccPedir("find",p,10000);
  if(d&&d.lat!=null&&d.lng!=null&&+d.lat){l.lat=+d.lat;l.lon=+d.lng;return l;}
  // si solo trae la forma (una calle es una línea), se coge su punto del medio
  const n=String(d&&d.geom||"").match(/-?\d+\.\d+/g);
  if(n&&n.length>=2){const k=Math.floor(n.length/4)*2;l.lon=+n[k];l.lat=+n[k+1];return l;}
  throw new Error("sin punto");
}
async function buscarCC(q,lim){
  const d=await ccPedir("candidates",{q,limit:lim||8,no_process:"refcatastral,expendedor,punto_recarga_electrica"},8000);
  return (Array.isArray(d)?d:[]).filter(x=>x&&x.address).map(ccLugar);
}
async function buscarOSM(q){
  const r=await withTimeout(fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&countrycodes=es,fr,ad&accept-language=es&q=${encodeURIComponent(q)}`),10000);
  if(!r.ok)throw new Error("buscar "+r.status);
  // radio: lo grande que es el sitio (una provincia o comarca es mucho más que un pueblo), sacado de su recuadro
  return (await r.json()).map(x=>{let radio=0;const bb=(x.boundingbox||[]).map(Number);if(bb.length===4){const km=PREV.kmEntre({lat:bb[0],lon:bb[2]},{lat:bb[1],lon:bb[3]})/2;radio=Math.round(km);}
    const zoom=radio>40?9:radio>8?12:radio>2?14:16;
    return {nombre:x.display_name.split(",").slice(0,3).join(","),icono:"📍",zoom,lat:+x.lat,lon:+x.lon,radio};});
}
/* Los dos a la vez; primero los de CartoCiudad (mejores con calles de España), sin repetir */
async function buscarLugar(q){
  const [a,b]=await Promise.allSettled([buscarCC(q,8),buscarOSM(q)]);
  const cc=a.status==="fulfilled"?a.value:[],osm=b.status==="fulfilled"?b.value:[];
  if(!cc.length&&!osm.length&&a.status==="rejected"&&b.status==="rejected")throw new Error("sin conexión");
  const norm=s=>s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"").split(",")[0].trim();
  const vistos=new Set(cc.map(x=>norm(x.nombre)));
  return [...cc,...osm.filter(x=>!vistos.has(norm(x.nombre)))].slice(0,10);
}
/* Cuadro de búsqueda reutilizable: escribe → sugerencias (como en Google) → cb(lugar) */
function cajaLugar(cont,cb,ph){
  cont.innerHTML=`<div class="lugarbox"><input type="search" placeholder="${esc(ph||"Buscar pueblo, calle o paraje…")}" enterkeyhint="search" autocomplete="off"><button type="button" class="btn small">Buscar</button></div><div class="lugares"></div>`;
  const inp=cont.querySelector("input"),res=cont.querySelector(".lugares");
  let vez=0,tSug=null;
  const pintar=(l,v)=>{if(v!==vez)return;
    res.innerHTML=l.map((x,i)=>`<button type="button" data-i="${i}">${x.icono||"📍"} ${esc(x.nombre)}</button>`).join("");
    res.querySelectorAll("[data-i]").forEach(b=>b.onclick=async()=>{const x=l[+b.dataset.i];vez++;clearTimeout(tSug);
      try{if(x._cc){res.innerHTML='<p class="h">Un momento…</p>';await ccResolver(x);}
        res.innerHTML="";inp.value=x.nombre.split(",")[0];inp.blur();cb(x);}
      catch(e){res.innerHTML='<p class="h">No se pudo situar ese sitio. Prueba con otro de la lista.</p>';}});};
  const ir=async()=>{const q=inp.value.trim();if(q.length<2)return;clearTimeout(tSug);const v=++vez;res.innerHTML='<p class="h">Buscando…</p>';
    try{const l=await buscarLugar(q);if(v!==vez)return;
      if(!l.length){res.innerHTML='<p class="h">No lo encuentro. Prueba con otro nombre, o pon el pueblo detrás (p. ej. «calle Mayor 5, Fraga»).</p>';return;}
      pintar(l,v);}
    catch(e){if(v===vez)res.innerHTML='<p class="h">Sin conexión.</p>';}};
  // sugerencias mientras escribe (solo CartoCiudad)
  inp.oninput=()=>{clearTimeout(tSug);const q=inp.value.trim();if(q.length<3){vez++;res.innerHTML="";return;}
    tSug=setTimeout(async()=>{const v=++vez;try{const l=await buscarCC(q,6);if(l.length)pintar(l,v);}catch(e){}},450);};
  cont.querySelector("button").onclick=ir;inp.onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();ir();}};
  L.DomEvent&&L.DomEvent.disableClickPropagation(cont);
  return inp;
}

const AFIN=PREV.AFIN,SIN_BOSQUE=PREV.SIN_BOSQUE;

let BUS_L=null;
const BUS_F=Object.assign({r:15,off:0},LS.get("busF",{}));
function buscarInit(){
  BUS_L=L.layerGroup().addTo(MAP);
  const C=L.Control.extend({options:{position:"topleft"},onAdd(){const b=L.DomUtil.create("button","mapbtn");b.innerHTML="🔍";b.title="Buscar sitios con setas";b.setAttribute("aria-label","Buscar sitios con setas");
    L.DomEvent.on(b,"click",e=>{L.DomEvent.stop(e);panelBuscar();});return b;}});
  MAP.addControl(new C());
}
function diasBuscar(){const out=[[0,"Hoy"],[1,"Mañana"]];const hoy=new Date();for(let k=2;k<=7;k++){const d=new Date(hoy.getTime()+k*864e5);const w=d.getDay();if(w===6||w===0)out.push([k,w===6?"Sábado":"Domingo"]);}return out;}
function panelBuscar(){
  let p=document.getElementById("buspanel");if(p){p.remove();return;}
  p=document.createElement("div");p.id="buspanel";p.className="buspanel";
  let sel=buscaSel();if(!sel.length)sel=["Trompeta amarilla"];let centro=null;
  p.innerHTML=`<div class="bushead"><b id="btog">🔍 Buscar sitios con setas</b><button type="button" class="btn small ghost" id="bmin" hidden>Ver opciones</button><button type="button" class="btn small ghost" id="bcl">✕</button></div>
    <div class="busbody">
    <span class="fieldlabel">¿Qué setas buscas?</span>
    <div class="chips fchips" id="bsp">${BUSCAR.map(([k,n])=>`<button type="button" class="chip" data-k="${esc(k)}" aria-pressed="${sel.includes(k)}">${esc(n)}</button>`).join("")}</div>
    <span class="fieldlabel">¿Dónde?</span>
    <div class="btns" style="gap:6px"><button type="button" class="btn small" id="baq">🎯 Cerca de mí</button><button type="button" class="btn small" id="bvi">🗺️ Donde miro en el mapa</button></div>
    <div id="blug"></div><p class="h" id="bdonde"></p>
    <div class="frow2"><label>Distancia<select id="brad">${[10,15,25,40,80,150,250,400].map(v=>`<option value="${v}"${v===BUS_F.r?" selected":""}>hasta ${v} km</option>`).join("")}</select></label>
    <label>Día<select id="boff">${diasBuscar().map(([k,t])=>`<option value="${k}"${k===BUS_F.off?" selected":""}>${t}</option>`).join("")}</select></label></div>
    <button type="button" class="btn primary" id="bgo">Buscar</button>
    <p class="h" id="bmsg"></p><div id="bres"></div></div>`;
  document.getElementById("mapWrap").appendChild(p);L.DomEvent.disableClickPropagation(p);L.DomEvent.disableScrollPropagation(p);
  const donde=t=>{p.querySelector("#bdonde").textContent=t;};
  p.querySelector("#bcl").onclick=()=>p.remove();
  const mini=on=>{p.classList.toggle("min",on);p.querySelector("#bmin").hidden=!on;};
  p.querySelector("#bmin").onclick=()=>mini(false);p.querySelector("#btog").onclick=()=>{if(p.classList.contains("min"))mini(false);};
  p._mini=mini;
  p.querySelector("#bsp").onclick=e=>{const b=e.target.closest("[data-k]");if(!b)return;const k=b.dataset.k;sel=sel.includes(k)?sel.filter(x=>x!==k):[...sel,k];b.setAttribute("aria-pressed",sel.includes(k));};
  p.querySelector("#baq").onclick=()=>{donde("Buscando tu posición…");navigator.geolocation.getCurrentPosition(q=>{centro={lat:q.coords.latitude,lon:q.coords.longitude,nombre:"tu posición"};donde("📍 Alrededor de tu posición");},()=>donde("No se pudo saber dónde estás."),{enableHighAccuracy:false,timeout:15000,maximumAge:300000});};
  p.querySelector("#bvi").onclick=()=>{const c=MAP.getCenter();centro={lat:c.lat,lon:c.lng,nombre:"el centro del mapa"};donde("📍 Alrededor del centro del mapa");};
  cajaLugar(p.querySelector("#blug"),x=>{centro={...x,nombre:x.nombre.split(",")[0]};donde("📍 Alrededor de "+centro.nombre);MAP.setView([x.lat,x.lon],11);},"…o escribe un pueblo (p. ej. Urdiain)");
  p.querySelector("#bgo").onclick=async()=>{
    const msg=p.querySelector("#bmsg");
    if(!sel.length){msg.textContent="Elige al menos una seta.";return;}
    if(!centro){const c=MAP.getCenter();centro={lat:c.lat,lon:c.lng,nombre:"el centro del mapa"};}
    BUS_F.r=+p.querySelector("#brad").value;BUS_F.off=+p.querySelector("#boff").value;LS.set("busF",BUS_F);
    p.querySelector("#bgo").disabled=true;
    try{await buscarSitios(centro,sel,BUS_F.r,BUS_F.off,t=>msg.textContent=t,p.querySelector("#bres"));}
    catch(e){msg.textContent=isNetErr(e.message||"")?"Sin conexión: hace falta internet para buscar.":"No se pudo buscar ahora. Prueba otra vez.";}
    p.querySelector("#bgo").disabled=false;};
}
async function buscarSitios(c,sel,radio,off,progreso,resEl){
  resEl.innerHTML="";BUS_L.clearLayers();
  const r=await calcularZona(c,sel,radio,off,progreso);
  if(!r){progreso("");resEl.innerHTML=`<p class="h">Ahora mismo no hay buenas condiciones para ${sel.map(buscaNombre).join(", ").toLowerCase()} por aquí (falta lluvia, hace frío o no es su época). Prueba otro día u otra zona.</p>`;return;}
  progreso("");pintarZona(c,radio,r,resEl);
}
/* Calcula los mejores puntos de una zona (sin dibujar nada): lo usan «Buscar sitios» y «Lo mejor del nordeste» */
/* Zona aproximada del nordeste, solo para repartir los puntos por todas partes */
function regionNE(la,lo){
  if(la>=42.8&&lo<=-2.2)return "País Vasco";if(la>=41.9&&la<42.65&&lo<-1.9)return "La Rioja";if(la>=42.3&&lo<-.75)return "Navarra";
  if(la<42&&lo<-1.8&&la>=41.05)return "Soria";if(la<39.7)return "Valencia";if(la<40.85&&lo>-.55)return "Castellón";
  if(lo>=.45)return la>=41.9?"Pirineo catalán":"Cataluña";if(la>=41.9)return "Pirineo aragonés";if(la>=41.6&&lo>-.75)return "Huesca";
  if(la>=41)return "Zaragoza";return "Teruel";}
// Frontera con Francia (aprox.): los puntos al norte no cuentan en «todo el nordeste»
const FRONTERA=[[-1.8,43.38],[-1.3,43.12],[-.7,42.88],[0,42.74],[.7,42.86],[1.4,42.62],[2,42.47],[3.2,42.45]];
function enEspana(la,lo){if(lo<FRONTERA[0][0])return la<43.45;for(let i=1;i<FRONTERA.length;i++){const [x0,y0]=FRONTERA[i-1],[x1,y1]=FRONTERA[i];if(lo<=x1){return la<=y0+(y1-y0)*(lo-x0)/(x1-x0)+.03;}}return la<42.45&&lo<3.35;}
async function calcularZona(c,sel,radio,off,progreso,Ngrueso,fijos,regional){
  const especies=[...new Set(sel.flatMap(k=>k==="Boletus (todos)"?BOLETUS:[k]))];
  progreso("Mirando la lluvia y la temperatura de la zona…");
  // Rejilla de puntos dentro del círculo. Para distancias grandes se hace en dos pasadas:
  // una rejilla gruesa de toda la zona y luego otra fina alrededor de las 5 mejores (rápido y sin gastar de más).
  const rejilla=(cen,r,N,circ)=>{const dLat=r/111,dLon=r/(111*Math.cos(cen.lat*Math.PI/180)),o=[];
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){const p={lat:cen.lat-dLat+2*dLat*(j+.5)/N,lon:cen.lon-dLon+2*dLon*(i+.5)/N};if(!circ||PREV.kmEntre(p,c)<=radio*1.05)o.push(p);}return o;};
  const tiempo=async pts=>{const out=[];for(let i=0;i<pts.length;i+=50){if(i)await new Promise(z=>setTimeout(z,2500));out.push(...await withTimeout(PREV.tiempoSitios(pts.slice(i,i+50),true),45000));}return out;};
  const evalua=(pts,ws)=>pts.map((pt,k)=>{const w=ws[k];if(!w||w.elev===0)return null;const s=senalSitio(pt);let best=null;
    especies.forEach(e=>{const i=Math.min(w.hoy+off,w.dias.length-1);const d=PREV.probDia(w,i,e);const sg=s.especies[e]||(/boletus/i.test(e)?s.especies.Boletus:null);
      let pr=d.prob;if(sg&&sg.tipo==="cogido")pr=Math.min(92,Math.max(pr+20,65));else if(sg&&sg.tipo==="sale")pr=Math.min(90,pr+10);else if(sg&&sg.tipo==="dicen")pr=Math.min(85,pr+10);else if(sg&&sg.tipo==="poco")pr=Math.round(pr*.4);else if(s.general==="baja")pr=Math.round(pr*.55);
      // Zonas generales: no se castiga que el grupo no tenga apuntada la seta cerca (solo «me han dicho que NO sale»)
      const ha=PREV.factorHabitat(e,null,w.elev);pr=Math.round(pr*PREV.factorRodal(e,{...s,cerca:null}));
      if(!best||pr*ha>best.prob)best={prob:Math.round(pr*ha),base:pr,especie:e,d};});
    return best&&{...pt,w,elev:w.elev,...best,km:Math.round(PREV.kmEntre(pt,c))};}).filter(Boolean);
  let cand;
  if(radio<=40){const pts=rejilla(c,radio,8,true);cand=evalua(pts,await tiempo(pts));}
  else{const N=Ngrueso||10,pts=rejilla(c,radio,N,true).concat(fijos||[]);const gruesa=evalua(pts,await tiempo(pts)).sort((a,b)=>b.prob-a.prob);
    progreso("Afinando en las mejores zonas…");
    const celda=radio/N;const finos=gruesa.slice(0,5).flatMap(g=>rejilla(g,celda,3,false).filter(p=>PREV.kmEntre(p,g)>1));
    cand=gruesa.concat(evalua(finos,await tiempo(finos)));
    // Que no salgan todos los puntos pegados: como mucho uno por cada ~15 km
    cand.sort((a,b)=>b.prob-a.prob);const sep=[];cand.forEach(x=>{if(!sep.some(y=>PREV.kmEntre(x,y)<Math.max(8,celda/3)))sep.push(x);});cand=sep;}
  cand.sort((a,b)=>b.prob-a.prob);
  // Modo «todo el nordeste»: el mejor punto de cada comarca (~45 km), para que salgan Cataluña, Soria, Teruel… y no solo lo mejor de una zona
  let top;if(regional){const vistas={};const celdas=cand.filter(x=>{if(!enEspana(x.lat,x.lon))return false;const k=Math.floor(x.lat/.4)+","+Math.floor(x.lon/.55);if(vistas[k]||x.prob<12)return false;vistas[k]=1;return true;});
    // Primero lo mejor de cada provincia (que salgan todas las comunidades), luego el resto por porcentaje
    const prov={};const prim=celdas.filter(x=>{const p=regionNE(x.lat,x.lon);prov[p]=(prov[p]||0)+1;return prov[p]<=2;});
    top=[...prim,...celdas.filter(x=>!prim.includes(x))].slice(0,40);}
  else top=cand.slice(0,14).filter(x=>x.prob>=12);
  if(!top.length)return null;
  progreso("Mirando el bosque y la tierra de los mejores puntos…");
  let n=0;
  for(const x of top){n++;progreso(`Mirando el bosque y la tierra… (${n} de ${top.length})`);
    try{const b=await fetchForestal(x.lat,x.lon);x.bosque=b.formacion||"";x.terreno=b.terreno;x.arb=b.arboles||[];}catch(e){x.bosque=null;}
    try{x.tierra=await tierraPunto(x.lat,x.lon);}catch(e){x.tierra=null;}
    // Ahora que se sabe el bosque, se recalcula bosque y altura juntos: con un bosque de los suyos (hayedo, pino silvestre, roble…)
    // la altura casi no importa, así que no se castiga dos veces
    const sinB=SIN_BOSQUE.includes(x.especie);
    const fa=PREV.factorHabitat(x.especie,x.bosque!=null?{bosque:{formacion:x.bosque,arboles:x.arb}}:null,x.elev);let f=fa;
    if(x.bosque===""&&!sinB)x.nota="Sin bosque";
    else if(x.bosque&&AFIN[x.especie]&&!AFIN[x.especie].test(x.bosque+" "+x.arb.join(" ")))x.nota="Bosque que no es el suyo";
    else if(fa<.7)x.nota="Demasiado bajo para ella";
    if(x.tierra){const ft=PREV.factorTierra(x.especie,x.tierra);f*=ft;if(ft<.7)x.nota=(x.nota?x.nota+" · ":"")+"Tierra que no es la suya";}
    x.prob=Math.round((x.base!=null?x.base:x.prob)*f);}
  top.sort((a,b)=>b.prob-a.prob);
  // Variedad: como mucho 3 puntos de la misma seta
  const cuenta={};return top.filter(x=>x.prob>=10&&(cuenta[x.especie]=(cuenta[x.especie]||0)+1)<=(regional?40:3)).slice(0,regional?40:8).map(x=>{const {w,d,...resto}=x;return resto;});
}
/* Dibuja en el mapa los puntos de calcularZona y su lista */
function pintarZona(c,radio,buenos,resEl){
  const col=p=>p>=60?"#3f9a4e":p>=35?"#e3a21a":"#c9573f";
  BUS_L.addLayer(L.circle([c.lat,c.lon],{radius:radio*1000,color:"#a8571f",weight:1,dashArray:"4 6",fill:false,interactive:false}));
  buenos.forEach((x,k)=>{
    const ic=L.divIcon({className:"buspin",html:`<span style="background:${col(x.prob)}">${x.prob}%</span>`,iconSize:[46,26],iconAnchor:[23,13]});
    const tierraTxt=x.tierra?(x.tierra.tipo==="acida"?"ácida":x.tierra.tipo==="caliza"?"caliza":"mezcla"):"—";
    const html=`<b>${x.prob}% · ${esc(x.especie.replace(/ \(.*\)/,""))}</b><br><span class="h">${x.km} km · ${x.elev!=null?Math.round(x.elev)+" m · ":""}${x.bosque?esc(x.bosque.toLowerCase()):x.bosque===""?"sin bosque":"bosque desconocido"} · tierra ${tierraTxt}</span>${x.nota?`<br><small>⚠️ ${esc(x.nota)}</small>`:""}
      <div class="btns" style="margin-top:6px;gap:6px"><a class="btn small primary" href="${llevame(x.lat.toFixed(5),x.lon.toFixed(5))}" target="_blank" rel="noopener">🧭 Llévame</a><button class="btn small" data-zoom>🔎 Ver de cerca</button>${botonTiempo(x.lat,x.lon,"")}</div>`;
    const m=L.marker([x.lat,x.lon],{icon:ic}).bindPopup(html);m.on("popupopen",e=>{const z=e.popup.getElement().querySelector("[data-zoom]");if(z)z.onclick=()=>MAP.setView([x.lat,x.lon],14);});BUS_L.addLayer(m);x._m=m;});
  MAP.fitBounds(L.latLng(c.lat,c.lon).toBounds(radio*2000),{padding:[20,20]});
  resEl.innerHTML=buenos.length?`<span class="fieldlabel">Mejores puntos (toca para verlo)</span><div class="busres">${buenos.map((x,k)=>`<button type="button" data-k="${k}"><b style="color:${col(x.prob)}">${x.prob}%</b> ${esc(x.especie.replace(/ \(.*\)/,""))} · ${x.km} km${x.terreno?" · "+esc(x.terreno.toLowerCase()):""}</button>`).join("")}</div>
    <p class="h">Cada punto resume una zona de ${radio<=40?"2-4":"unos "+Math.round(radio/15)} km: busca dentro el bosque y la orientación buenos. Mira también si hace falta permiso.</p>`:`<p class="h">Hay algo de lluvia, pero por aquí no hay bosque adecuado. Prueba otra zona.</p>`;
  resEl.querySelectorAll("[data-k]").forEach(b=>b.onclick=()=>{const x=buenos[+b.dataset.k];const p=document.getElementById("buspanel");if(p&&p._mini)p._mini(true);MAP.setView([x.lat,x.lon],13);x._m.openPopup();});
  resEl.scrollIntoView({block:"start",behavior:"smooth"});
}
