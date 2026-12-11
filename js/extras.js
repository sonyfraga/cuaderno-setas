/* Cuaderno de Setas · extras: ¿toca ir?, avisos, calendario, mapa de calor, permisos, salida segura, kilos, GPX y guía */
"use strict";

/* ====================== 1. ¿Toca ir? (previsión por sitio) ====================== */
const DIAS=["domingo","lunes","martes","miércoles","jueves","viernes","sábado"];
const diaNombre=(iso,off)=>off===0?"hoy":off===1?"mañana":off<7?DIAS[new Date(iso+"T12:00").getDay()]:new Date(iso+"T12:00").toLocaleDateString("es-ES",{weekday:"short",day:"numeric",month:"short"});
function misSitios(){
  const recs=[...pendingRecs(),...S.mine,...S.group];
  let s=PREV.sitiosDe(recs,8);
  // Solo si aún no hay ningún sitio, se miran unas zonas generales (las mejores zonas de todo el nordeste ya salen aparte)
  if(!s.length)PREV.ZONAS_BASE.forEach(z=>{if(!s.some(x=>PREV.kmEntre(x,z)<15))s.push({...z,n:0,recs:[],especiesLista:[],base:true});});
  // Sitios sin nombre: se nombran por la zona conocida más cercana o por su seta
  const usados={};s.forEach(x=>{if(/^Sitio sin nombre/.test(x.nombre)){x.auto=true;const z=PREV.ZONAS_BASE.map(z=>({z,d:PREV.kmEntre(x,z)})).sort((a,b)=>a.d-b.d)[0];
    x.nombre=z&&z.d<60?"Cerca de "+z.z.nombre.replace(/ \(.*\)/,""):(x.especiesLista&&x.especiesLista[0]?"Sitio de "+x.especiesLista[0].replace(/ \(.*\)/,"").toLowerCase():"Sitio sin nombre");}
    usados[x.nombre]=(usados[x.nombre]||0)+1;if(usados[x.nombre]>1&&!/\(\d+\)$/.test(x.nombre))x.nombre+=" ("+usados[x.nombre]+")";});
  return s.slice(0,8);
}
/* ---- Qué setas buscas (selector en "¿Toca ir?") ---- */
const BUSCAR=[["Trompeta amarilla","Trompeta amarilla"],["Trompeta de la muerte","Trompeta negra"],["Boletus (todos)","Boletus"],["Robellón (níscalo)","Robellón"],["Seta de cardo","Seta de cardo"],["Rebozuelo","Rebozuelo"],["Negrilla (llanega negra)","Negrilla"],["Lengua de vaca","Lengua de vaca"],["Marzuelo","Marzuelo"],["Parasol","Parasol"],["Seta de chopo","Seta de chopo"],["Colmenilla","Colmenilla"],["Senderuela","Senderuela"]];
const BOLETUS=Object.keys(PREV.PERFIL).filter(k=>/boletus/i.test(k));
const buscaSel=()=>{const v=LS.get("prev_buscar",[]);return Array.isArray(v)?v.filter(x=>BUSCAR.some(b=>b[0]===x)):[];};
const buscaNombre=k=>(BUSCAR.find(b=>b[0]===k)||[k,k])[1];
function especiesBusca(){const b=buscaSel();if(!b.length)return null;return [...new Set(b.flatMap(k=>k==="Boletus (todos)"?BOLETUS:[k]))];}
/* Agrupa el resultado por lo que has elegido (todos los boletus cuentan como uno) */
function porBusca(p){return buscaSel().map(k=>{const l=p.especies.filter(e=>k==="Boletus (todos)"?/boletus/i.test(e.especie):e.especie===k);
  if(!l.length)return null;const e=l.slice().sort((a,b)=>b.hoy.prob-a.hoy.prob)[0];const m=l.slice().sort((a,b)=>b.mejor.prob-a.mejor.prob)[0];return {k,nombre:buscaNombre(k),e,mejor:m.mejor};}).filter(Boolean);}
/* Explicación sencilla de por qué sale ese porcentaje */
function porQue(e,w,senal){
  const r=[];const h=e.hoy;
  if(e.senal&&e.senal.tipo==="cogido")r.push("✅ "+e.senal.txt);
  else if(e.senal&&e.senal.tipo==="dicen")r.push("👂 "+e.senal.txt);
  else if(e.senal&&e.senal.tipo==="sale")r.push("📋 El parte oficial dice que se está cogiendo");
  else if(e.senal&&e.senal.tipo==="poco")r.push("📋 El parte oficial dice que ya casi no sale");
  if(senal&&senal.general==="baja")r.push("📋 El parte dice que la temporada se está acabando");
  if(senal&&senal.general==="alta")r.push("📋 El parte dice que está saliendo bien");
  if(h.hel>=1||h.bajo0>=3)r.push(`🥶 ${h.bajo0>=3?h.bajo0+" noches bajo cero":"Ha helado fuerte"} estos días`);
  let fmin=null;for(let k=w.hoy;k<w.hoy+7&&k<w.dias.length;k++)if(w.tmin[k]!=null&&(fmin==null||w.tmin[k]<fmin))fmin=w.tmin[k];
  if(fmin!=null&&fmin<-1)r.push(`❄️ Heladas previstas esta semana (hasta ${String(Math.round(fmin)).replace("-","−")} °C)`);
  if(h.habF!=null&&h.habF<.7){const sb=senal&&senal.bosque;r.push(sb&&sb.formacion===""&&!PREV.SIN_BOSQUE.includes(e.especie)?"🌲 Aquí no hay bosque":sb&&sb.formacion&&PREV.AFIN[e.especie]&&!PREV.AFIN[e.especie].test(sb.formacion+" "+(sb.arboles||[]).join(" "))?"🌲 El bosque de aquí no es el suyo":w.elev!=null&&w.elev<700?`⛰️ Demasiado bajo para ella (${Math.round(w.elev)} m)`:"🌲 El bosque de aquí no es el suyo");}
  if(h.rodF!=null&&h.rodF<1)r.push(h.rodF<=.25?"👂 Te han dicho que aquí no sale":"📍 Nadie del grupo la ha cogido cerca de aquí. Es seta de rodales: aunque el tiempo acompañe, solo sale donde ya la hay");
  if(!(h.habF!=null&&h.habF<.7)&&h.tierraF!=null&&h.tierraF/(h.habF||1)/(h.rodF||1)<.7){const pr=(PREV.PERFIL[e.especie]||{}).s;r.push(`🪨 La tierra de aquí no es la suya (le gusta ${pr==="acida"?"ácida":"caliza"})`);}
  if(h.sMes<.2)r.push("📅 No es su época");else if(h.sMes<1)r.push("📅 Principio o final de su época");
  if(h.sLluvia<.5)r.push("🌧️ Falta lluvia");else if(h.sLluvia>=.9)r.push("🌧️ Ha llovido bastante");
  if(h.sTemp>=.9&&!(h.hel>=1||h.bajo0>=3))r.push("🌡️ Temperatura buena");else if(h.sTemp<.5&&!(h.hel>=1||h.bajo0>=3))r.push("🌡️ Temperatura poco favorable");
  if(h.sAire<.9)r.push("💨 Viento o aire seco");
  return r;
}
let PREVD=LS.get("prev_cache",null);
async function cargarPrevision(forzar){
  const sitios=misSitios();
  const clave="v5;"+sitios.map(s=>s.lat.toFixed(2)+","+s.lon.toFixed(2)).join(";");
  if(!forzar&&PREVD&&PREVD.clave===clave&&Date.now()-PREVD.at<3*3600e3)return PREVD;
  const ws=await withTimeout(PREV.tiempoSitios(sitios),30000);
  PREVD={at:Date.now(),clave,sitios:sitios.map((s,i)=>({nombre:s.nombre,auto:!!s.auto,lat:s.lat,lon:s.lon,n:s.n,base:!!s.base,especies:s.especiesLista.slice(0,6),w:ws[i]}))};
  LS.set("prev_cache",PREVD);guardarAvisosCfg();try{pintarPintan();}catch(e){}
  return PREVD;
}
/* ---- Nombres de los sitios: los que pones tú, o el pueblo más cercano (se busca una vez y se guarda) ---- */
const geoClave=s=>s.lat.toFixed(2)+","+s.lon.toFixed(2);
const esAuto=s=>s.auto||/^(Sitio sin nombre|Cerca de |Sitio de )/.test(s.nombre||"");
function nombreDe(s){const o=LS.get("sitio_nombres",[]).find(x=>PREV.kmEntre(x,s)<4);if(o)return o.nombre;
  if(esAuto(s)){const g=LS.get("geonom",{})[geoClave(s)];if(g)return "Cerca de "+g;}return s.nombre;}
function renombrarSitio(s,nombre){let l=LS.get("sitio_nombres",[]).filter(x=>PREV.kmEntre(x,s)>=4);if(nombre)l.push({lat:s.lat,lon:s.lon,nombre});LS.set("sitio_nombres",l);}
const ocultos=()=>LS.get("sitio_ocultos",[]);
const estaOculto=s=>ocultos().some(x=>PREV.kmEntre(x,s)<4);
/* De quién es cada sitio que vigila la app: tuyo (tienes hallazgos ahí), del grupo (solo de otros) o zona de siempre (puesta por la app) */
const tipoSitio=s=>s.base?"base":[...pendingRecs(),...(S.mine||[])].some(r=>r.lat!=null&&r.lon!=null&&PREV.kmEntre(r,s)<5)?"mio":"grupo";
const MARCA_SITIO={mio:["📍","Tuyo"],grupo:["👥","De alguien del grupo"],base:["🗺️","Zona general puesta por la app"]};
async function buscarPueblos(sitios,luego){
  const cache=LS.get("geonom",{});const faltan=sitios.filter(s=>esAuto(s)&&!cache[geoClave(s)]&&!LS.get("sitio_nombres",[]).some(x=>PREV.kmEntre(x,s)<4));
  if(!faltan.length||buscarPueblos._busy||!navigator.onLine)return;buscarPueblos._busy=1;let hay=0;
  for(const s of faltan){try{const r=await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=14&accept-language=es&lat=${s.lat.toFixed(4)}&lon=${s.lon.toFixed(4)}`);
    if(r.ok){const j=await r.json();const a=j.address||{};const n=a.village||a.town||a.hamlet||a.city||a.municipality||a.county;if(n){cache[geoClave(s)]=n;hay=1;}}}catch(e){}
    await new Promise(r=>setTimeout(r,1100));}
  LS.set("geonom",cache);buscarPueblos._busy=0;if(hay&&luego)luego();
}
/* ---- Lo mejor de todo el nordeste: no solo tus sitios. Rejilla de Soria a Girona y de Navarra a Vinaròs, cada 12 h ---- */
const NE={lat:41.75,lon:.1,radio:330,nombre:"el nordeste"};
/* Zonas donde soléis ir: se miran siempre, además de la rejilla */
const NE_FIJOS=[
  // Cataluña: Val d'Aran, Pallars, Alt Urgell, Cerdanya, Solsonès, Berguedà, Ripollès, Garrotxa, Montseny, Prades, Ports
  {lat:42.72,lon:.80},{lat:42.42,lon:1.13},{lat:42.30,lon:1.45},{lat:42.38,lon:1.90},{lat:42.03,lon:1.52},{lat:42.15,lon:1.85},{lat:42.25,lon:2.20},{lat:42.15,lon:2.50},{lat:41.77,lon:2.40},{lat:41.35,lon:1.02},{lat:40.80,lon:.30},
  // Aragón: Moncayo, Guara, Ordesa, Benasque, Javalambre · Navarra: Irati, Baztan, Aralar · País Vasco: Gorbea, Urkiola · La Rioja: Cebollera, Ezcaray · C. Valenciana: Penyagolosa, Ademuz
  {lat:41.78,lon:-1.83},{lat:42.28,lon:-.20},{lat:42.65,lon:.00},{lat:42.60,lon:.52},{lat:40.10,lon:-1.00},{lat:42.98,lon:-1.15},{lat:43.15,lon:-1.50},{lat:42.98,lon:-2.00},{lat:43.03,lon:-2.78},{lat:43.10,lon:-2.65},{lat:42.05,lon:-2.65},{lat:42.30,lon:-3.00},{lat:40.22,lon:-.35},{lat:40.06,lon:-1.25},
  {lat:41.95,lon:2.45},{lat:41.65,lon:2.55},{lat:41.98,lon:2.15},{lat:41.88,lon:2.98},{lat:42.43,lon:2.95},{lat:42.05,lon:.85},{lat:42.50,lon:.80},
  {lat:40.51,lon:-1.59},{lat:40.41,lon:-1.44},{lat:40.30,lon:-.30},{lat:40.53,lon:-.40},{lat:40.62,lon:-.62},{lat:40.40,lon:-.80},{lat:41.92,lon:-2.86},{lat:42.89,lon:-2.14},{lat:42.64,lon:-.33},{lat:42.55,lon:.55}];
const neSel=()=>{const b=buscaSel();return b.length?b:BUSCAR.map(x=>x[0]);};
const neClave=sel=>"r5|"+(sel||neSel()).join(",")+"|"+new Date().toISOString().slice(0,10);
function htmlNordeste(){
  const c=neCache();const ok=!!c;
  const tit=`<h3 class="netit">🧭 Dónde hay más probabilidad ahora</h3><small class="h">En todo el nordeste, no solo en vuestros sitios: Aragón, Cataluña, Navarra, País Vasco, La Rioja, Soria, Teruel y Castellón-Valencia</small>`;
  if(!ok)return tit+(cargarNordeste._err&&!cargarNordeste._busy?`<p class="h">El servicio del tiempo está ocupado ahora mismo.</p><button type="button" class="btn small" id="neRe">🔄 Probar otra vez</button>`:`<p class="h">${navigator.onLine?"Buscando los mejores sitios de toda la zona… (tarda un minuto)":"Se buscará cuando haya conexión."}</p>`);
  if(!c.lista.length)return tit+`<p class="h">Ahora mismo no hay buenas condiciones en ningún sitio de la zona para lo que buscas.</p>`;
  const col=p=>PREV.semaforo(p).c;
  return tit+`<p class="h">En el <b>mapa</b> salen las ${c.lista.length} zonas con estrella ⭐ (toca una para ver sus datos). Aquí, las ${Math.min(10,c.lista.length)} mejores:</p><div class="nelist">${c.lista.slice(0,10).map((x,k)=>`<button type="button" class="nerow" data-ne="${k}"><b class="semtx ${col(x.prob)}">${x.prob}%</b><span><span>${esc(x.especie.replace(/ \(.*\)/,""))} · <b>${esc(zonaDe(x))}</b></span><small>${(n=>n?"Cerca de "+esc(n)+" · ":"")(LS.get("geonom",{})[geoClave(x)])}${x.km} km de Fraga${x.elev!=null?" · "+Math.round(x.elev)+" m":""}${x.terreno?" · "+esc(x.terreno.toLowerCase()):""}</small></span></button>`).join("")}</div>
  <p class="h">Toca uno para verlo en el mapa. Cada punto resume una zona de unos 20 km: dentro, busca el bosque y la orientación buenos.</p>`;
}
function neCache(sel){const t=LS.get("nordeste2",{})[neClave(sel)];return t&&Date.now()-t.at<12*3600e3?t:null;}
/* Nombre de la zona conocida más cercana (Montseny, Urbión…) o de la región */
function zonaDe(x){let best=null;ZONAS_GRUPOS.forEach(([g,l])=>l.forEach(([n,lat,lon,r])=>{if(/^⭐|\(tod[oa]\)|provincia|País Vasco|La Rioja/.test(n))return;const d=PREV.kmEntre(x,{lat,lon});if(d<=r*1.3&&(!best||d/r<best.f))best={n,f:d/r};}));
  if(best)return best.n.replace(/ \(.*\)$/,"");const g=ZONAS_GRUPOS.map(([g,l])=>({g,z:l[0]})).filter(o=>/^⭐/.test(o.z[0])).map(o=>({g:o.g,d:PREV.kmEntre(x,{lat:o.z[1],lon:o.z[2]})/o.z[3]})).sort((a,b)=>a.d-b.d)[0];return g&&g.d<1.3?g.g:"Nordeste";}
function bindNordeste(el){const re=el.querySelector("#neRe");if(re)re.onclick=()=>{cargarNordeste._err=0;const n=el.querySelector("#nordeste");if(n)n.innerHTML=htmlNordeste();cargarNordeste(()=>{const n=el.querySelector("#nordeste");if(n){n.innerHTML=htmlNordeste();bindNordeste(el);}});};el.querySelectorAll("[data-ne]").forEach(b=>b.onclick=()=>{const c=neCache();if(!c)return;const x=c.lista[+b.dataset.ne];
  setTab("mapa");setTimeout(()=>{if(!BUS_L)return;BUS_L.clearLayers();pintarZona(NE,NE.radio,c.lista,document.createElement("div"));const m=c.lista[+b.dataset.ne]._m;MAP.setView([x.lat,x.lon],11);if(m)m.openPopup();},300);});}
async function cargarNordeste(luego,sel){
  const fr={lat:41.52,lon:.35};const nombres=l=>buscarPueblos(l.map(x=>({auto:true,lat:x.lat,lon:x.lon,nombre:"Sitio sin nombre"})),luego);
  const c=neCache(sel);if(c){nombres(c.lista);return;}
  // Espera a que dejes de tocar las setas elegidas antes de buscar (cada búsqueda mira ~150 puntos)
  clearTimeout(cargarNordeste._t);const clave=neClave(sel);
  cargarNordeste._t=setTimeout(async()=>{
    if(cargarNordeste._busy||!navigator.onLine||clave!==neClave(sel))return;cargarNordeste._busy=1;luego&&luego();
    try{const l=await calcularZona(NE,sel||neSel(),NE.radio,0,()=>{},12,NE_FIJOS.concat(PREV.ZONAS_BASE.map(z=>({lat:z.lat,lon:z.lon}))),true)||[];
      const lista=l.map(x=>({lat:x.lat,lon:x.lon,prob:x.prob,especie:x.especie,elev:x.elev,terreno:x.terreno||"",bosque:x.bosque,tierra:x.tierra,nota:x.nota,km:Math.round(PREV.kmEntre(x,fr))}));
      const t=LS.get("nordeste2",{});t[clave]={at:Date.now(),lista};
      Object.keys(t).sort((a,b)=>t[b].at-t[a].at).slice(6).forEach(k=>delete t[k]);LS.set("nordeste2",t);nombres(lista);cargarNordeste._err=0;}catch(e){cargarNordeste._err=1;}
    cargarNordeste._busy=0;luego&&luego();
  },3000);
}
/* ---- En el mapa: las mejores zonas del nordeste, con su %, siguiendo el filtro de setas del mapa ---- */
let RECO_L=null;
const recoSel=()=>!SPFIL?neSel():BUSCAR.some(b=>b[0]===SPFIL)?[SPFIL]:PREV.PERFIL[SPFIL]?[SPFIL]:neSel();
function pintarReco(){
  if(!MAP||!RECO_L||!MAP.hasLayer(RECO_L))return;
  const sel=recoSel();const c=neCache(sel);RECO_L.clearLayers();
  if(!c){cargarNordeste(()=>{if(neCache(sel))pintarReco();},sel);return;}
  const col=p=>p>=60?"#3f9a4e":p>=35?"#e3a21a":"#c9573f";
  c.lista.forEach(x=>{
    const ic=L.divIcon({className:"recopin",html:`<span style="background:${col(x.prob)}">⭐ ${x.prob}% ${esc(x.especie.split(" ")[0].toLowerCase())}</span>`,iconSize:[110,26],iconAnchor:[55,13]});
    const pue=LS.get("geonom",{})[geoClave(x)];
    const html=`<b>⭐ Zona recomendada · ${x.prob}% ${esc(x.especie.replace(/ \(.*\)/,""))}</b><br><span class="h">${pue?"Cerca de "+esc(pue)+" · ":""}${x.km} km de Fraga${x.elev!=null?" · "+Math.round(x.elev)+" m":""}${x.bosque?" · "+esc(String(x.bosque).toLowerCase()):""}</span>${x.nota?`<br><small>⚠️ ${esc(x.nota)}</small>`:""}
      <p class="h" style="margin:4px 0 0">Zona de unos 20 km: busca dentro el bosque y la orientación buenos.</p>
      <div class="btns" style="margin-top:6px;gap:6px"><a class="btn small primary" href="${llevame(x.lat.toFixed(5),x.lon.toFixed(5))}" target="_blank" rel="noopener">🧭 Llévame</a><button class="btn small" data-zoom>🔎 Ver de cerca</button>${botonTiempo(x.lat,x.lon,pue?"Cerca de "+pue:"")}</div>`;
    const m=L.marker([x.lat,x.lon],{icon:ic,zIndexOffset:-500});
    m.on("click",()=>infoMapa(html,d=>{const z=d.querySelector("[data-zoom]");if(z)z.onclick=()=>MAP.setView([x.lat,x.lon],12);}));RECO_L.addLayer(m);});
}
/* Bosque de cada sitio (Mapa Forestal), una vez y se guarda: si no hay bosque o no es el suyo, baja el % */
async function cargarBosques(sitios,luego){
  const c=LS.get("bosque",{});const faltan=sitios.filter(s=>!c[s.lat.toFixed(2)+","+s.lon.toFixed(2)]);
  if(!faltan.length||cargarBosques._busy||!navigator.onLine)return;cargarBosques._busy=1;let hay=0;
  for(const s of faltan){try{const b=await fetchForestal(s.lat,s.lon);c[s.lat.toFixed(2)+","+s.lon.toFixed(2)]={formacion:b.formacion||"",arboles:b.arboles||[]};hay=1;}catch(e){}}
  LS.set("bosque",c);cargarBosques._busy=0;if(hay&&luego)luego();
}
async function cargarTierras(sitios,luego){
  const c=LS.get("tierra",{});const faltan=sitios.filter(s=>!c[s.lat.toFixed(2)+","+s.lon.toFixed(2)]);
  if(!faltan.length||cargarTierras._busy||!navigator.onLine)return;cargarTierras._busy=1;let hay=0;
  for(const s of faltan){try{if(await tierraPunto(s.lat,s.lon))hay=1;}catch(e){}}
  cargarTierras._busy=0;if(hay&&luego)luego();
}
function prevDe(s){const b=especiesBusca();return PREV.prevision(s.w,b||(s.especies.length?s.especies:null),senalSitio(s),!!b);}
/* ---- Señales reales: lo que ha cogido el grupo estos días y los partes oficiales ---- */
let PARTES=LS.get("partes",null);
async function cargarPartes(){try{const r=await fetch("data/partes.json",{cache:"no-cache"});if(r.ok){PARTES=await r.json();LS.set("partes",PARTES);}}catch(e){}return PARTES;}
const PROV_BBOX={Soria:[41.05,-3.55,42.2,-1.75],Burgos:[41.55,-4.2,43.2,-2.85],"León":[42.0,-7.1,43.25,-4.7],Segovia:[40.7,-4.6,41.6,-3.2],"Ávila":[40.15,-5.75,41.2,-4.2]};
function provinciaDe(lat,lon){for(const [p,b] of Object.entries(PROV_BBOX))if(lat>=b[0]&&lat<=b[2]&&lon>=b[1]&&lon<=b[3])return p;return null;}
function parteDe(s){if(!PARTES||!PARTES.provincias)return null;const p=provinciaDe(s.lat,s.lon);if(!p||!PARTES.provincias[p])return null;
  const dias=(Date.now()-new Date(PARTES.fecha))/864e5;if(dias>16)return null;return {prov:p,...PARTES.provincias[p],fecha:PARTES.fecha,url:PARTES.url,fuente:PARTES.fuente};}
function senalSitio(s){
  const out={especies:{}};
  const ti=LS.get("tierra",{})[s.lat.toFixed(2)+","+s.lon.toFixed(2)];if(ti)out.tierra=ti;
  const bo=LS.get("bosque",{})[s.lat.toFixed(2)+","+s.lon.toFixed(2)];if(bo)out.bosque=bo;
  // Setas que ya habéis encontrado en este sitio: el bosque y la altura no las bajan
  out.encontradas=[...new Set((s.especiesLista||s.especies||[]).flatMap(e=>/^boletus$/i.test(e)?Object.keys(PREV.PERFIL).filter(k=>/boletus/i.test(k)):[e]))];
  const pa=parteDe(s);
  // Tono general del parte de la provincia: "la campaña se apaga" baja todo lo que no nombra
  if(pa&&pa.texto){const t=pa.texto.toLowerCase();
    if(/se apaga|apag[aá]ndose|a menos|final de (la )?(campaña|temporada)|fin de (la )?(campaña|temporada)|se acaba|acab[aá]ndose|escas|despid|coletazo|descen|heladas/.test(t))out.general="baja";
    else if(/abundan|muy buena|en plena|explosi|excelente|gran cantidad/.test(t))out.general="alta";}if(pa&&pa.especies)Object.entries(pa.especies).forEach(([e,t])=>{out.especies[e]={tipo:t,txt:`Parte oficial de ${pa.prov} (${new Date(pa.fecha).toLocaleDateString("es-ES",{day:"numeric",month:"short"})}): ${t==="sale"?"se está cogiendo":"ya casi no sale"}`};});
  const lim=Date.now()-10*864e5;
  [...pendingRecs(),...S.mine,...S.group].filter(r=>r.lat!=null&&r.especie&&new Date(r.fecha)>lim&&PREV.kmEntre(r,s)<20).sort((a,b)=>new Date(b.fecha)-new Date(a.fecha)).forEach(r=>{
    if(out.especies[r.especie]&&out.especies[r.especie].tipo==="cogido")return;
    const d=Math.round((Date.now()-new Date(r.fecha))/864e5);
    out.especies[r.especie]={tipo:"cogido",txt:`${r.user_id&&r.user_id!==S.me?(r.autor||"Alguien del grupo"):"Tú"} la cogi${r.user_id&&r.user_id!==S.me?"ó":"ste"} ${d<1?"hoy":d===1?"ayer":"hace "+d+" días"}`};});
  // "Me han dicho que sale": cuenta menos que un hallazgo y se va apagando en 7 días
  // Lo que el grupo ha cogido alguna vez cerca (15 km) y lo que «dicen que NO sale» aquí
  out.cerca=[...new Set([...pendingRecs(),...S.mine,...S.group].filter(r=>r.lat!=null&&r.especie&&PREV.kmEntre(r,s)<15).flatMap(r=>/^boletus$/i.test(r.especie)?Object.keys(PREV.PERFIL).filter(k=>/boletus/i.test(k)):[r.especie]))];
  out.nosale=[...new Set(RUMORES.filter(r=>r.no_sale&&PREV.kmEntre(r,s)<radioRumor(r)).map(r=>r.especie))];
  RUMORES.filter(r=>!r.no_sale&&Date.now()-new Date(r.fecha)<7*864e5&&PREV.kmEntre(r,s)<radioRumor(r)).sort((a,b)=>new Date(b.fecha)-new Date(a.fecha)).forEach(r=>{
    const prev=out.especies[r.especie];if(prev&&prev.tipo!=="poco")return;
    const d=Math.floor((Date.now()-new Date(r.fecha))/864e5);const quien=r.user_id&&r.user_id!==S.me?(r.autor||"Alguien del grupo"):"Te";
    out.especies[r.especie]={tipo:"dicen",dias:d,enlace:enlaceDe(r.nota),txt:`${quien==="Te"?"Te han dicho":quien+" dice"} que sale${notaTexto(r.nota)?" ("+notaTexto(r.nota)+")":enlaceDe(r.nota)?" (con vídeo)":""} · ${d<1?"hoy":d===1?"ayer":"hace "+d+" días"}`};});
  return out;
}
async function fillPrev(){
  const el=$("#prev");if(!el)return;
  if(!fillPrev._p){fillPrev._p=1;cargarPartes().then(()=>{if(PREVD&&S.tab==="diario")fillPrev();});}
  const pintar=(d,viejo)=>{
    if(!d){el.innerHTML="";return;}
    const hace=Math.round((Date.now()-d.at)/36e5);
    const orden=LS.get("prev_orden","prob");const dw=new Date().getDay();
    const nOcul=d.sitios.filter(estaOculto).length;
    const lista=d.sitios.map((s,i)=>({s,i,p:prevDe(s)})).filter(x=>!estaOculto(x.s));
    if(orden==="lluvia")lista.sort((a,b)=>b.p.lluvia15-a.p.lluvia15);else lista.sort((a,b)=>b.p.max-a.p.max);
    const bus=buscaSel();const fin=(dw>=4||dw===0)?d.sitios.filter(s=>!estaOculto(s)).map(s=>({s,f:PREV.finde(s.w,especiesBusca()||s.especies,senalSitio(s))})).filter(x=>x.f).sort((a,b)=>b.f.prob-a.f.prob).slice(0,3):[];
    el.innerHTML=`<div class="section-title"><h2>¿Toca ir?</h2><span class="btns" style="gap:6px"><button class="btn small ghost" id="dicenBtn">👂 Me han dicho</button><button class="btn small ghost" id="avisosBtn">🔔 Avisos</button></span></div>
      ${viejo?`<p class="h">${navigator.onLine?"Previsión":"Sin conexión: previsión"} de hace ${hace<1?"menos de 1":hace} h.</p>`:""}
      <div class="buscar"><b>¿Qué setas buscas?</b><div class="chips fchips"><button class="chip" data-bus="" aria-pressed="${!bus.length}">Todas</button>${BUSCAR.map(([k,n])=>`<button class="chip" data-bus="${esc(k)}" aria-pressed="${bus.includes(k)}">${spDot(k==="Boletus (todos)"?"Boletus":k)} ${esc(n)}</button>`).join("")}</div>
        ${bus.length?`<p class="h">Puedes marcar varias. El % de cada sitio es solo para: <b>${bus.map(buscaNombre).map(esc).join(", ")}</b>.</p>`:`<p class="h">Marca las setas que vas a buscar y verás dónde tienen más posibilidades.</p>`}</div>
      <div id="nordeste" class="nordeste">${htmlNordeste()}</div>
      ${fin.length?`<div class="finde"><b>🗓️ Este fin de semana en vuestros sitios</b>${fin.map((x,k)=>`<span>${k+1}. ${esc(nombreDe(x.s))} · <b>${x.f.prob}%</b> ${esc(/boletus/i.test(x.f.especie)&&bus.includes("Boletus (todos)")?"boletus":x.f.especie.replace(/ \(.*\)/,"").toLowerCase())} (${diaNombre(x.f.dia,x.f.off)})</span>`).join("")}</div>`:""}
      <div class="seg prevord"><button data-po="prob" aria-pressed="${orden!=="lluvia"}">🍄 Más probables</button><button data-po="lluvia" aria-pressed="${orden==="lluvia"}">🌧️ Más lluvia</button></div>
      ${lista.some(x=>!x.s.base)?`<h3 class="netit" style="margin-top:14px">📍 Vuestros sitios</h3><p class="h">📍 tuyos · 👥 de alguien del grupo</p>`:`<h3 class="netit" style="margin-top:14px">🗺️ Zonas generales</h3><p class="h">Todavía no tenéis hallazgos con sitio. En cuanto apuntes uno, aquí saldrán solo vuestros sitios.</p>`}
      <div class="prevlist">${lista.map(({s,i,p})=>{const sm=PREV.semaforo(p.max);const sen=senalSitio(s);
        const filas=bus.length?porBusca(p):p.especies.slice(0,1).map(e=>({nombre:e.especie.replace(/ \(.*\)/,""),e,mejor:e.mejor}));
        const top=filas.slice().sort((a,b)=>b.e.hoy.prob-a.e.hoy.prob)[0];
        const why=top?porQue(top.e,s.w,sen).slice(0,3):[];
        return `<button class="prevcard" data-sitio="${i}"><span class="sem ${sm.c}"><b>${orden==="lluvia"?p.lluvia15+"<small>mm</small>":p.max+"%"}</b></span>
          <span class="tx"><b>${MARCA_SITIO[tipoSitio(s)][0]} ${esc(nombreDe(s))}</b><small>${esc(sm.t)}${!bus.length&&top?" · la que más: "+esc(top.nombre):""}</small>
          ${bus.length?`<span class="spl">${filas.map(f=>`<small><i class="dotp ${PREV.semaforo(f.e.hoy.prob).c}"></i>${esc(f.nombre)} <b>${f.e.hoy.prob}%</b>${f.mejor.off>0&&f.mejor.prob>=f.e.hoy.prob+10?` <span class="up">↗ ${esc(diaNombre(f.mejor.dia,f.mejor.off))} ${f.mejor.prob}%</span>`:""}</small>`).join("")}</span>`:""}
          ${why.length?`<span class="why">${why.map(x=>`<small>${esc(x)}</small>`).join("")}</span>`:""}
          <small>🌧️ ${p.lluvia15} mm en 15 días${s.w.pluvio&&s.w.pluvio.dias>=10?" (medidos)":""}${p.tmed!=null?` · 🌡️ ${String(p.tmed).replace(".",",")} °C`:""}</small>
          ${!bus.length&&top&&top.mejor.off>0&&top.mejor.prob>=top.e.hoy.prob+10?`<small class="up">↗ Mejor el ${diaNombre(top.mejor.dia,top.mejor.off)}: ${top.mejor.prob}%</small>`:""}</span></button>`;}).join("")}</div>
      ${nOcul?`<button class="btn small ghost" id="verOcultos">👁️ Volver a mostrar ${nOcul} sitio${nOcul>1?"s":""} oculto${nOcul>1?"s":""}</button>`:""}
      <p class="h">Calculado con la lluvia y la temperatura de las últimas semanas y la época de cada seta (como sporas.io). Es una orientación, no una garantía.</p>`;
    el.querySelectorAll("[data-sitio]").forEach(b=>b.onclick=()=>openSitio(+b.dataset.sitio));
    el.querySelector("#avisosBtn").onclick=openAvisos;el.querySelector("#dicenBtn").onclick=openDicen;
    const vo=el.querySelector("#verOcultos");if(vo)vo.onclick=()=>{LS.set("sitio_ocultos",[]);pintar(d,viejo);guardarAvisosCfg();};
    buscarPueblos(d.sitios,()=>{pintar(d,viejo);guardarAvisosCfg();});
    cargarTierras(d.sitios,()=>{pintar(d,viejo);guardarAvisosCfg();});
    cargarBosques(d.sitios,()=>{pintar(d,viejo);guardarAvisosCfg();});
    bindNordeste(el);cargarNordeste(()=>{const n=el.querySelector("#nordeste");if(n){n.innerHTML=htmlNordeste();bindNordeste(el);}});
    el.querySelectorAll("[data-po]").forEach(b=>b.onclick=()=>{LS.set("prev_orden",b.dataset.po);pintar(d,viejo);});
    el.querySelectorAll("[data-bus]").forEach(b=>b.onclick=()=>{const k=b.dataset.bus;let v=buscaSel();v=!k?[]:v.includes(k)?v.filter(x=>x!==k):[...v,k];LS.set("prev_buscar",v);pintar(d,viejo);guardarAvisosCfg();});
  };
  if(PREVD)pintar(PREVD,true);else el.innerHTML=`<div class="section-title"><h2>¿Toca ir?</h2></div><p class="h">Calculando la previsión de tus sitios…</p>`;
  try{const d=await cargarPrevision();pintar(d,false);}catch(e){
    // «Sin conexión» solo si de verdad no hay internet; si no, es que el servicio del tiempo está ocupado un momento
    const sinRed=!navigator.onLine||/fetch|network|Load failed/i.test(e.message||"");
    if(PREVD)pintar(PREVD,true);else{el.innerHTML=`<div class="section-title"><h2>¿Toca ir?</h2></div><p class="h">${sinRed?"Sin conexión. La previsión aparecerá cuando haya cobertura.":"El servicio del tiempo está ocupado ahora mismo. Prueba otra vez en un minuto."}</p><button class="btn small" id="prevRe">🔄 Probar otra vez</button>`;const b=el.querySelector("#prevRe");if(b)b.onclick=()=>fillPrev();}}
}
const fechaCorta=iso=>new Date(iso+"T12:00").toLocaleDateString("es-ES",{day:"numeric",month:"short"}).replace(".","");
const fechaLarga=iso=>new Date(iso+"T12:00").toLocaleDateString("es-ES",{weekday:"long",day:"numeric",month:"long"});
function barrasLluvia(w){
  const from=Math.max(0,w.hoy-21),to=Math.min(w.lluvia.length,w.hoy+16);const max=Math.max(10,...w.lluvia.slice(from,to));
  let h="",ej="",antes=false;
  for(let k=from;k<to;k++){const v=w.lluvia[k]||0;const lab=v>=1&&!antes?Math.round(v):"";antes=!!lab;
    const fu=w.fuente&&w.fuente[k];
    h+=`<button type="button" class="rb${k>w.hoy||(k===w.hoy&&!fu)?" fut":""}${k===w.hoy?" hoy":""}${fu==="m"?" med":fu==="x"?" mix":k<w.hoy&&w.fuente?" mod":""}" data-rk="${k}" aria-label="${fechaLarga(w.dias[k])}: ${v} litros"><em>${lab}</em><i style="height:${Math.max(2,Math.round(v/max*70))}px"></i></button>`;
    const off=k-w.hoy;ej+=`<span>${off%7===0?(off===0?"<b>hoy</b>":fechaCorta(w.dias[k])):""}</span>`;}
  let p7=0,p15=0,f7=0,f15=0;for(let k=1;k<=15;k++){const a=w.lluvia[w.hoy-k]||0;p15+=a;if(k<=7)p7+=a;const f=w.lluvia[w.hoy+k-1]||0;if(w.hoy+k-1<w.lluvia.length){f15+=f;if(k<=7)f7+=f;}}
  const r=x=>Math.round(x);
  const pv=w.pluvio&&w.pluvio.est.length?w.pluvio:null;
  return `<p class="h">Litros por metro cuadrado (mm) que caen cada día. ${pv?"<b class=\"lgmed\">Azul fuerte</b>: medido por pluviómetros de verdad. <b class=\"lgmod\">Azul claro</b>: calculado por los modelos. ":""}Las barras rayadas son la previsión. Toca una barra para ver el día.</p>
  <div class="rainwrap"><div class="rainbars">${h}</div><div class="rainaxis">${ej}</div></div>
  <p class="raininfo" id="raininfo">Hoy (${fechaCorta(w.dias[w.hoy])}): <b>${w.lluvia[w.hoy]||0} l/m²</b> ${w.fuente&&w.fuente[w.hoy]?"medidos hasta ahora":"previstos"}</p>
  <div class="raintot"><div><span>Han caído (7 días)</span><b>${r(p7)} l/m²</b></div><div><span>Han caído (15 días)</span><b>${r(p15)} l/m²</b></div><div class="fu"><span>Van a caer (7 días)</span><b>${r(f7)} l/m²</b></div><div class="fu"><span>Van a caer (15 días)</span><b>${r(f15)} l/m²</b></div></div>
  ${pv?`<p class="h pluvtx">🌧️ Lluvia medida en ${pv.est.map(e=>`${esc(e.nombre.replace(/\s*\(.*\)\s*$/,""))} (${e.km<1?"aquí mismo":"a "+e.km+" km"}${e.aud===1?", estación revisada":""})`).join(", ")}. Se comparan con sus vecinas y con los modelos, y las que se desvían cuentan menos.</p>`:""}`;
}
function bindLluvia(root,w){root.querySelectorAll("[data-rk]").forEach(b=>b.onclick=()=>{const k=+b.dataset.rk;root.querySelectorAll(".rb.sel").forEach(x=>x.classList.remove("sel"));b.classList.add("sel");
  const off=k-w.hoy;const tx=w.tmin[k]!=null?` · 🌡️ ${Math.round(w.tmin[k])} a ${Math.round(w.tmax[k])} °C`:"";
  const fu=w.fuente&&w.fuente[k];const como=fu==="m"?" (pluviómetros)":fu==="x"?" (pluviómetros y modelos)":off<0&&w.fuente?" (modelos)":"";
  const el=root.querySelector("#raininfo");if(el)el.innerHTML=`${off<0?"🗓️":"🔮"} <b>${esc(fechaLarga(w.dias[k]))}</b>${off===0?" (hoy)":""}: <b>${w.lluvia[k]||0} l/m²</b> ${off<0||(off===0&&fu)?"caídos":"previstos"}${como}${tx}`;});}
function otrosAnos(recs,dia){
  const d0=new Date(dia+"T12:00");const yd=x=>{const d=new Date(x);return Math.floor((d-new Date(d.getFullYear(),0,0))/864e5);};
  const hoy=yd(d0);
  return recs.filter(r=>{const d=new Date(r.fecha);return !isNaN(d)&&d.getFullYear()<d0.getFullYear()&&Math.abs(yd(d)-hoy)<=12;});
}
async function openSitio(i){
  const s=PREVD&&PREVD.sitios[i];if(!s)return;const p=prevDe(s);const sm=PREV.semaforo(p.max);
  const recs=[...S.mine,...S.group].filter(r=>r.lat!=null&&PREV.kmEntre(r,s)<4);
  const oa=otrosAnos(recs,s.w.dias[s.w.hoy]);
  const sh=$("#sheet");
  sh.innerHTML=`<header><div class="wrap"><button class="btn ghost" data-close>← Volver</button><h2 id="sitioTit">${esc(nombreDe(s))}</h2></div></header>
  <div class="wrap det">
    <div class="sitioacc"><button class="btn small ghost" id="sRen">✏️ Cambiar nombre</button><button class="btn small ghost" id="sOcu">🙈 No mostrar este sitio</button></div>
    <div id="sRenBox" class="box" hidden><label class="f">Nombre del sitio<input id="sRenIn" type="text" maxlength="40" value="${esc(nombreDe(s))}"></label><div class="btns"><button class="btn small primary" id="sRenOk">Guardar</button><button class="btn small ghost" id="sRenNo">Cancelar</button></div></div>
    <div class="sitiohead"><span class="sem big ${sm.c}"><b>${p.max}%</b></span><div><b>${esc(sm.t)}</b><p class="h">${s.base?"🗺️ Zona general puesta por la app (aún no tienes registros aquí).":`${MARCA_SITIO[tipoSitio(s)][0]} ${MARCA_SITIO[tipoSitio(s)][1]} · ${s.n} registro(s) en este sitio.`}</p></div></div>
    <h3>Lluvia</h3>${barrasLluvia(s.w)}
    <h3>Tiempo</h3>${botonTiempo(s.lat,s.lon,nombreDe(s),"")}<div class="facts"><div><span>Temperatura media</span><b>${p.tmed!=null?String(p.tmed).replace(".",",")+" °C":"—"}</b></div>${p.especies[0]&&p.especies[0].hoy.viento!=null?`<div><span>Viento (3 días)</span><b>${p.especies[0].hoy.viento} km/h</b></div>`:""}${p.especies[0]&&p.especies[0].hoy.humedad!=null?`<div><span>Humedad (3 días)</span><b>${p.especies[0].hoy.humedad} %</b></div>`:""}</div>
    ${(()=>{const g=p.especies[0]?porQue({...p.especies[0],senal:null},s.w,senalSitio(s)).filter(x=>/^(📋|❄️)/.test(x)):[];return g.length?`<div class="why big">${g.map(x=>`<p>${esc(x)}</p>`).join("")}</div>`:"";})()}
    <h3>Por especie</h3>
    <div class="splist">${p.especies.slice(0,8).map(e=>{const c=PREV.semaforo(e.hoy.prob).c;return `<div class="sprow"><span>${spDot(e.especie)} ${esc(e.especie)}</span><span class="bar"><i class="${c}" style="width:${e.hoy.prob}%"></i></span><b>${e.hoy.prob}%</b>
      ${e.senal?`<small class="${e.senal.tipo==="poco"?"senno":"senok"}">${e.senal.tipo==="poco"?"📋":"✅"} ${esc(e.senal.txt)}${e.senal.enlace?` <a href="${esc(e.senal.enlace)}" target="_blank" rel="noopener">▶️ ver vídeo</a>`:""}</small>`:""}
      ${e.mejor.off>0?`<small>Mejor el ${diaNombre(e.mejor.dia,e.mejor.off)} (${e.mejor.prob}%)</small>`:""}
      ${porQue({...e,senal:null},s.w,senalSitio(s)).filter(x=>!/^(📋|❄️)/.test(x)).map(x=>`<small>${esc(x)}</small>`).join("")}</div>`;}).join("")}</div>
    ${(()=>{const pa=parteDe(s);return pa?`<h3>📋 Qué dice el parte oficial</h3><div class="parte"><b>${esc(pa.fuente||"Parte micológico")} · ${new Date(pa.fecha).toLocaleDateString("es-ES",{day:"numeric",month:"long"})}</b><p>${esc(pa.texto||"")}</p>${pa.url?`<a href="${esc(pa.url)}" target="_blank" rel="noopener">Leer el parte completo</a>`:""}</div>`:"";})()}
    <p class="h">El tiempo es la media de ${s.w.modelos||1} modelos meteorológicos (incluidos los de alta resolución AROME y HARMONIE).${s.w.pluvio&&s.w.pluvio.dias?` La lluvia ya caída sale de pluviómetros cercanos, que es más fiable que los modelos.`:""}</p>
    <h3>📚 Historial de este sitio</h3>${historialSitioHTML(recs)}
    <h3>Otros años por estas fechas</h3>
    ${oa.length?`<div class="list">${oa.slice(0,6).map(r=>card(r,r.user_id!==S.me)).join("")}</div>`:`<p class="h">No hay registros de otros años por estas fechas en este sitio.</p>`}
    <h3>🚐 Para dormir cerca</h3>${furgoCercaHTML(s.lat,s.lon)}
    <h3>¿Hace falta permiso?</h3><div id="permiso"><p class="h">Consultando los mapas oficiales…</p></div>
    <button class="btn" id="vermapa">🗺️ Ver en el mapa</button>
  </div>`;
  sh.hidden=false;sh.scrollTop=0;sh.querySelector("[data-close]").onclick=closeSheet;bindLluvia(sh,s.w);
  sh.querySelectorAll("[data-open]").forEach(b=>b.onclick=()=>openDetail(b.dataset.open,b.dataset.g==="1"));
  sh.querySelectorAll("[data-fcerca]").forEach(b=>b.onclick=()=>openFurgo(b.dataset.fcerca,b.dataset.g==="1"));
  $("#sRen").onclick=()=>{$("#sRenBox").hidden=false;$("#sRenIn").focus();$("#sRenIn").select();};
  $("#sRenNo").onclick=()=>{$("#sRenBox").hidden=true;};
  $("#sRenOk").onclick=()=>{const v=$("#sRenIn").value.trim();renombrarSitio(s,v);$("#sitioTit").textContent=nombreDe(s);$("#sRenBox").hidden=true;toast("Nombre guardado");fillPrev();guardarAvisosCfg();};
  $("#sOcu").onclick=()=>{LS.set("sitio_ocultos",[...ocultos(),{lat:s.lat,lon:s.lon}]);closeSheet();toast("Sitio oculto. Lo puedes volver a mostrar abajo del todo de «¿Toca ir?»",4000);fillPrev();guardarAvisosCfg();};
  $("#vermapa").onclick=()=>{closeSheet();setTab("mapa");setTimeout(()=>MAP&&MAP.setView([s.lat,s.lon],13),120);};
  permisoHTML(s.lat,s.lon).then(h=>{const el=$("#permiso");if(el)el.innerHTML=h;});
}

/* ====================== 2. Avisos al móvil ====================== */
async function guardarAvisosCfg(){
  try{const c=await caches.open("avisos");const old=await PREV_leer(c);
    const cfg={activo:!!(old&&old.activo),umbral:(old&&old.umbral)||20,nivel:(old&&old.nivel)||"normal",zonas:!(old&&old.zonas===false),especies:especiesBusca(),alarmas:LS.get("alarmas",[]),sitios:(PREVD?PREVD.sitios:[]).filter(s=>!estaOculto(s)).map(s=>({nombre:nombreDe(s),lat:s.lat,lon:s.lon,especies:especiesBusca()||s.especies,senal:senalSitio(s)}))};
    await c.put("avisos.json",new Response(JSON.stringify(cfg),{headers:{"content-type":"application/json"}}));return cfg;}catch(e){return null;}
}
async function PREV_leer(c){try{const r=await c.match("avisos.json");return r?await r.json():null;}catch(e){return null;}}
async function notificar(t,b,tag){
  try{const reg=await navigator.serviceWorker.ready;await reg.showNotification(t,{body:b,tag,icon:"icons/icon-192.png",badge:"icons/icon-192.png"});}
  catch(e){toast(t);}
}
async function comprobarAvisosApp(){
  if(!("caches" in window)||!("Notification" in window)||Notification.permission!=="granted")return;
  try{await PREV.comprobarAvisos(notificar);}catch(e){}
}
/* ---- Alarmas: sitio + setas + cuándo avisar. Se guardan en el móvil y las comprueba el mismo sistema de avisos ---- */
const AL_COND=[["p40","Cuando la probabilidad llegue al 40 %"],["p50","Cuando llegue al 50 %"],["p60","Cuando llegue al 60 % (buen momento)"],["p70","Cuando llegue al 70 %"],
  ["l15","Cuando caigan 15 litros en 3 días"],["l20","Cuando caigan 20 litros en 3 días"],["l30","Cuando caigan 30 litros en 3 días"],["l40","Cuando caigan 40 litros en 3 días"]];
const alTexto=a=>(a.tipo==="lluvia"?`🌧️ ${a.umbral} l en 3 días`:`🍄 ${a.umbral} %`)+" · "+(a.especies&&a.especies.length?a.especies.map(buscaNombre).join(", "):"cualquier seta");
async function activarFondo(){
  if(!("Notification" in window)||!("serviceWorker" in navigator))return "no";
  if(await Notification.requestPermission()!=="granted")return "sinpermiso";
  try{const reg=await navigator.serviceWorker.ready;if(reg.periodicSync){const st=await navigator.permissions.query({name:"periodic-background-sync"}).catch(()=>({state:"granted"}));
    if(st.state==="granted"){await reg.periodicSync.register("setas-avisos",{minInterval:12*3600e3});return "fondo";}}}catch(e){}
  return "abrir";
}
function pintarAlarmas(){
  const el=$("#alList");if(!el)return;const l=LS.get("alarmas",[]);
  el.innerHTML=l.length?`<div class="members">${l.map((a,i)=>`<div class="member"><div class="n">⏰ ${esc(a.nombre)}<small>${esc(alTexto(a))}</small></div>
    <span class="btns" style="gap:4px"><button class="btn small ${a.activa===false?"":"primary"}" data-alt="${i}">${a.activa===false?"Pausada":"Activa"}</button><button class="btn small ghost" data-ald="${i}" aria-label="Borrar">🗑️</button></span></div>`).join("")}</div>`:`<p class="h">Aún no tienes alarmas.</p>`;
  el.querySelectorAll("[data-alt]").forEach(b=>b.onclick=async()=>{const l=LS.get("alarmas",[]);const a=l[+b.dataset.alt];a.activa=a.activa===false;LS.set("alarmas",l);await guardarAvisosCfg();pintarAlarmas();});
  el.querySelectorAll("[data-ald]").forEach(b=>b.onclick=async()=>{if(b.dataset.sure!=="1"){b.dataset.sure="1";b.textContent="¿Seguro?";return;}const l=LS.get("alarmas",[]);l.splice(+b.dataset.ald,1);LS.set("alarmas",l);await guardarAvisosCfg();pintarAlarmas();toast("Alarma borrada");});
}
function formAlarma(){
  const f=$("#alForm");f.hidden=false;let lugar=null,sel=[];
  const sitios=(PREVD?PREVD.sitios:[]).filter(s=>!estaOculto(s));
  f.innerHTML=`<span class="fieldlabel">1. ¿Dónde?</span>
    ${sitios.length?`<div class="chips fchips" id="alSit">${sitios.map((s,i)=>`<button type="button" class="chip" data-s="${i}">${esc(nombreDe(s))}</button>`).join("")}</div>`:""}
    <div class="btns" style="gap:6px;margin:6px 0"><button type="button" class="btn small" id="alMapa">📍 Elegir en el mapa</button></div>
    <div id="alBus"></div><p class="h" id="alDonde">Elige uno de tus sitios, un punto del mapa o busca un pueblo.</p>
    <label class="f">Nombre de la alarma<input id="alNom" type="text" maxlength="40" placeholder="Ej.: Bronchales trompetas"></label>
    <span class="fieldlabel">2. ¿Qué setas? (si no marcas ninguna, cualquiera)</span>
    <div class="chips fchips" id="alSp">${BUSCAR.map(([k,n])=>`<button type="button" class="chip" data-k="${esc(k)}" aria-pressed="false">${esc(n)}</button>`).join("")}</div>
    <label class="f">3. ¿Cuándo te aviso?<select id="alCond">${AL_COND.map(([k,t])=>`<option value="${k}"${k==="p60"?" selected":""}>${t}</option>`).join("")}</select></label>
    <div class="btns"><button type="button" class="btn primary" id="alOk">Guardar alarma</button><button type="button" class="btn ghost" id="alNo">Cancelar</button></div><p class="h" id="alErr"></p>`;
  const pon=(x,nombre)=>{lugar={lat:x.lat,lon:x.lon};$("#alDonde").textContent="📍 "+nombre;if(!$("#alNom").value)$("#alNom").value=nombre;f.querySelectorAll("#alSit .chip").forEach(c=>c.setAttribute("aria-pressed","false"));};
  f.querySelectorAll("#alSit [data-s]").forEach(b=>b.onclick=()=>{const s=sitios[+b.dataset.s];pon(s,nombreDe(s));b.setAttribute("aria-pressed","true");});
  cajaLugar($("#alBus"),x=>pon(x,x.nombre.split(",")[0]),"…o escribe un pueblo (p. ej. Bronchales)");
  $("#alMapa").onclick=()=>openPicker((lat,lon)=>pon({lat,lon},"Punto del mapa"),{});
  $("#alSp").onclick=e=>{const b=e.target.closest("[data-k]");if(!b)return;const k=b.dataset.k;sel=sel.includes(k)?sel.filter(x=>x!==k):[...sel,k];b.setAttribute("aria-pressed",sel.includes(k));};
  $("#alNo").onclick=()=>{f.hidden=true;f.innerHTML="";};
  $("#alOk").onclick=async()=>{
    if(!lugar){$("#alErr").textContent="Elige primero dónde.";return;}
    const c=$("#alCond").value;const a={id:Date.now().toString(36),nombre:$("#alNom").value.trim()||"Mi alarma",lat:lugar.lat,lon:lugar.lon,especies:sel,tipo:c[0]==="l"?"lluvia":"prob",umbral:+c.slice(1),activa:true};
    // El bosque del sitio, para que la alarma no salte donde esa seta no puede salir
    try{const b=await fetchForestal(a.lat,a.lon);a.senal={bosque:{formacion:b.formacion||"",arboles:b.arboles||[]}};}catch(e){}
    const l=LS.get("alarmas",[]);l.push(a);LS.set("alarmas",l);await guardarAvisosCfg();
    const r=await activarFondo();f.hidden=true;f.innerHTML="";pintarAlarmas();
    toast(r==="fondo"?"Alarma guardada. Te avisará aunque no abras la app.":r==="sinpermiso"?"Alarma guardada, pero tienes que permitir las notificaciones":"Alarma guardada. Te avisará al abrir la app.",4000);};
  f.scrollIntoView({block:"start",behavior:"smooth"});
}
async function openAvisos(){
  const c=await caches.open("avisos").catch(()=>null);const cfg=(c&&await PREV_leer(c))||{activo:false,umbral:20};
  const soporte="Notification" in window&&"serviceWorker" in navigator;
  const sh=$("#sheet");
  sh.innerHTML=`<header><div class="wrap"><button class="btn ghost" data-close>← Volver</button><h2>Avisos</h2></div></header>
  <div class="wrap det">
    <p>Te aviso cuando <b>es temporada</b> de una seta (o está a punto) <b>y ha llovido bastante</b>. Si no llueve, no te molesto aunque sea temporada.</p>
    <p class="h">También te aviso cuando la previsión dice que es <b>buen momento</b> para ir.</p>
    <button class="switch" id="avsw" role="switch" aria-checked="${cfg.activo?"true":"false"}"><span class="k"></span><span class="tx"><b>Avisarme</b>Se mira una o dos veces al día</span></button>
    <label class="f">¿Cuánta lluvia hace falta para avisarte?
      <select id="avniv">${[["poca","Poca: avísame con lo justo"],["normal","Normal (lo que suele pedir cada seta)"],["mucha","Mucha: solo cuando haya llovido de verdad"]].map(([k,t])=>`<option value="${k}"${k===(cfg.nivel||"normal")?" selected":""}>${t}</option>`).join("")}</select></label>
    <button class="switch" id="avzon" role="switch" aria-checked="${cfg.zonas===false?"false":"true"}"><span class="k"></span><span class="tx"><b>Mirar también las zonas buenas del nordeste</b>Solsonès, Berguedà, Moncayo, Irati, Bronchales, Maestrazgo…</span></button>
    <p class="h">Setas que vigilo: <b>${esc(buscaSel().length?buscaSel().map(buscaNombre).join(", "):"todas las tuyas")}</b>. Se cambian en «¿Toca ir?» con el selector de setas.</p>
    <h3>⏰ Mis alarmas</h3>
    <p class="h">Como un despertador: eliges el sitio, las setas y cuándo quieres que te avise. Puedes poner todas las que quieras.</p>
    <div id="alList"></div>
    <button class="btn" id="alNew">➕ Nueva alarma</button>
    <div id="alForm" class="box" hidden></div>
    <h3>Avisos generales de los sitios que vigila la app</h3><p class="h">📍 tuyos · 👥 de alguien del grupo</p>
    <ul class="plain">${(PREVD?PREVD.sitios:[]).filter(s=>!estaOculto(s)).map(s=>`<li>${MARCA_SITIO[tipoSitio(s)][0]} ${esc(nombreDe(s))} <small class="h">${MARCA_SITIO[tipoSitio(s)][1].toLowerCase()}</small></li>`).join("")||"<li>Se usarán tus sitios en cuanto haya previsión.</li>"}</ul>
    <p class="h" id="avinfo">${!soporte?"Este navegador no permite avisos.":"Para que funcione con la app cerrada, la app debe estar instalada (icono en la pantalla de inicio). Android decide la hora exacta: normalmente una o dos veces al día cuando el móvil tiene internet. Si no, te avisará al abrir la app."}</p>
    <button class="btn small" id="avtest">Probar un aviso</button>
  </div>`;
  sh.hidden=false;sh.scrollTop=0;sh.querySelector("[data-close]").onclick=closeSheet;
  const guardar=async(activo)=>{const cc=await caches.open("avisos");const base=await guardarAvisosCfg()||{sitios:[]};base.activo=activo;base.nivel=$("#avniv").value;base.zonas=$("#avzon").getAttribute("aria-checked")==="true";
    await cc.put("avisos.json",new Response(JSON.stringify(base),{headers:{"content-type":"application/json"}}));};
  const activoAhora=()=>$("#avsw").getAttribute("aria-checked")==="true";
  $("#avniv").onchange=()=>guardar(activoAhora());
  $("#avzon").onclick=()=>{const b=$("#avzon");b.setAttribute("aria-checked",b.getAttribute("aria-checked")==="true"?"false":"true");guardar(activoAhora());};
  $("#avsw").onclick=async()=>{const sw=$("#avsw");const on=sw.getAttribute("aria-checked")!=="true";
    if(on){if(!soporte){toast("Este navegador no permite avisos");return;}
      const perm=await Notification.requestPermission();if(perm!=="granted"){toast("Tienes que permitir las notificaciones");return;}
      let periodico=false;try{const reg=await navigator.serviceWorker.ready;if(reg.periodicSync){const st=await navigator.permissions.query({name:"periodic-background-sync"}).catch(()=>({state:"granted"}));
        if(st.state==="granted"){await reg.periodicSync.register("setas-avisos",{minInterval:12*3600e3});periodico=true;}}}catch(e){}
      $("#avinfo").textContent=periodico?"Listo. El móvil mirará la lluvia de tus sitios una o dos veces al día, aunque no abras la app. Android decide la hora: puede tardar unas horas en avisarte.":"Listo. Este móvil solo avisa al abrir la app. Para avisos con la app cerrada, instálala en la pantalla de inicio y vuelve a activar esto.";}
    else{try{const reg=await navigator.serviceWorker.ready;if(reg.periodicSync)await reg.periodicSync.unregister("setas-avisos");}catch(e){}}
    sw.setAttribute("aria-checked",on?"true":"false");await guardar(on);toast(on?"Avisos activados":"Avisos desactivados");};
  pintarAlarmas();$("#alNew").onclick=()=>formAlarma();
  $("#avtest").onclick=async()=>{if(!soporte){toast("Este navegador no permite avisos");return;}if(await Notification.requestPermission()!=="granted"){toast("Tienes que permitir las notificaciones");return;}
    notificar("🌧️🍄 Ha llovido bien en Bronchales","Por ejemplo: Han caído 48 litros en 3 semanas. Ya pueden estar saliendo: trompeta negra, trompeta amarilla.","prueba");};
}

/* ====================== 3 y 7. Calendario de otros años y resumen de temporada ====================== */
let CAL_F={origen:"todo",vista:"cal"};
const semanaDe=d=>Math.min(51,Math.floor((d-new Date(d.getFullYear(),0,1))/(7*864e5)));
const MESES=["ene","feb","mar","abr","may","jun","jul","ago","sep","oct","nov","dic"];
function recsOrigen(o){const m=[...pendingRecs(),...S.mine],g=S.group;return o==="mias"?m:o==="grupo"?g:[...m,...g];}
const kgDe=r=>r.cantidad!=null&&r.unidad!=="unidades"?(+r.cantidad)*(r.unidad==="g"?.001:1):0;
function openCalendario(vista){
  if(vista)CAL_F.vista=vista;
  const sh=$("#sheet");
  sh.innerHTML=`<header><div class="wrap"><button class="btn ghost" data-close>← Volver</button><h2>Temporadas</h2></div></header>
  <div class="wrap det"><div class="seg" id="calv"><button data-v="sal">🥾 Salidas</button><button data-v="cal">📅 Calendario</button><button data-v="res">⚖️ Kilos y resumen</button></div>
  <div class="seg" id="calo"><button data-o="mias">Mías</button><button data-o="grupo">Grupo</button><button data-o="todo">Todo</button></div>
  <div id="calbody"></div></div>`;
  sh.hidden=false;sh.scrollTop=0;sh.querySelector("[data-close]").onclick=closeSheet;
  const pint=()=>{sh.querySelectorAll("#calv button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.v===CAL_F.vista));sh.querySelectorAll("#calo button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.o===CAL_F.origen));
    $("#calbody").innerHTML=CAL_F.vista==="cal"?calendarioHTML(recsOrigen(CAL_F.origen)):resumenHTML(recsOrigen(CAL_F.origen));
    $("#calbody").querySelectorAll("[data-open]").forEach(b=>b.onclick=()=>openDetail(b.dataset.open,b.dataset.g==="1"));};
  sh.querySelectorAll("#calv button").forEach(b=>b.onclick=()=>{if(b.dataset.v==="sal"){openSalidas();return;}CAL_F.vista=b.dataset.v;pint();});
  sh.querySelectorAll("#calo button").forEach(b=>b.onclick=()=>{CAL_F.origen=b.dataset.o;pint();});
  pint();
}
function calendarioHTML(recs){
  recs=recs.filter(r=>r.especie&&!isNaN(new Date(r.fecha)));
  if(!recs.length)return `<p class="h" style="margin-top:14px">Aún no hay registros. Cuando apuntéis setas, aquí verás en qué semanas salió cada una, año tras año.</p>`;
  const hoy=new Date(),sw=semanaDe(hoy);
  const por={};recs.forEach(r=>{const d=new Date(r.fecha);const e=r.especie;(por[e]=por[e]||{n:0,w:new Array(52).fill(0),anos:new Set()});por[e].n++;por[e].w[semanaDe(d)]++;por[e].anos.add(d.getFullYear());});
  const filas=Object.entries(por).sort((a,b)=>b[1].n-a[1].n).map(([e,x])=>{const mx=Math.max(...x.w);
    return `<div class="calrow"><div class="caln">${spDot(e)} ${esc(e)}<small>${x.n} veces · ${[...x.anos].sort().join(", ")}</small></div>
    <div class="calstrip">${x.w.map((v,i)=>`<i style="${v?`background:${SP_COLOR[e]||"#7a8a7e"};opacity:${.35+.65*v/mx}`:""}" class="${i===sw?"now":""}" title="semana ${i+1}: ${v}"></i>`).join("")}</div></div>`;}).join("");
  const cerca=otrosAnos(recs,dayStr(hoy));
  const sp={};cerca.forEach(r=>{(sp[r.especie]=sp[r.especie]||[]).push(r);});
  return `<div class="calmeses">${MESES.map(m=>`<span>${m}</span>`).join("")}</div>${filas}
    <p class="h">La línea naranja es esta semana. Cuanto más oscuro, más veces salió.</p>
    <h3>Por estas fechas otros años</h3>
    ${cerca.length?`<ul class="plain">${Object.entries(sp).sort((a,b)=>b[1].length-a[1].length).map(([e,l])=>`<li>${spDot(e)} <b>${esc(e)}</b>: ${l.length===1?"1 vez":l.length+" veces"}, en ${esc([...new Set(l.map(r=>r.zona||"sin zona"))].join(", "))}</li>`).join("")}</ul>
      <div class="list">${cerca.slice(0,6).map(r=>card(r,r.user_id&&r.user_id!==S.me)).join("")}</div>`:`<p class="h">Ningún registro de otros años entre 12 días antes y 12 después de hoy.</p>`}`;
}
function temporadaDe(d){const y=d.getFullYear(),m=d.getMonth()+1;return m>=8?`${y}-${String(y+1).slice(2)}`:`${y-1}-${String(y).slice(2)}`;}
function resumenHTML(recs){
  recs=recs.filter(r=>!isNaN(new Date(r.fecha)));
  if(!recs.length)return `<p class="h" style="margin-top:14px">Aún no hay registros.</p>`;
  const T={};recs.forEach(r=>{const d=new Date(r.fecha);const t=temporadaDe(d);const x=(T[t]=T[t]||{kg:0,ud:0,salidas:new Set(),sp:{},zonas:{},dias:{}});
    const kg=kgDe(r);x.kg+=kg;if(r.unidad==="unidades"&&r.cantidad)x.ud+=+r.cantidad;const dia=dayStr(d);x.salidas.add(dia);
    x.sp[r.especie||"Sin especie"]=(x.sp[r.especie||"Sin especie"]||0)+kg;x.zonas[r.zona||"Sin zona"]=(x.zonas[r.zona||"Sin zona"]||0)+kg;x.dias[dia]=(x.dias[dia]||0)+kg;});
  const f=n=>n.toFixed(1).replace(".",",");
  return `<p class="h" style="margin-top:12px">Cada temporada va de agosto a julio. Los kilos salen de la cantidad que apuntáis en cada registro.</p>`+
  Object.entries(T).sort((a,b)=>b[0].localeCompare(a[0])).map(([t,x])=>{const best=Object.entries(x.dias).sort((a,b)=>b[1]-a[1])[0];const mx=Math.max(.1,...Object.values(x.sp));
    return `<div class="box seasonbox"><h3 style="margin-top:0">Temporada ${t}</h3>
      <div class="facts"><div><span>Kilos</span><b>${f(x.kg)} kg</b></div><div><span>Días de salida</span><b>${x.salidas.size}</b></div><div><span>Media por salida</span><b>${f(x.kg/x.salidas.size)} kg</b></div><div><span>Mejor día</span><b>${best&&best[1]>0?new Date(best[0]+"T12:00").toLocaleDateString("es-ES",{day:"numeric",month:"short"})+" · "+f(best[1])+" kg":"—"}</b></div></div>
      ${x.ud?`<p class="h">Además, ${x.ud} unidades apuntadas sin peso.</p>`:""}
      <span class="fieldlabel">Por especie</span>${Object.entries(x.sp).sort((a,b)=>b[1]-a[1]).map(([e,k])=>`<div class="sprow"><span>${spDot(e)} ${esc(e)}</span><span class="bar"><i class="verde" style="width:${Math.round(k/mx*100)}%"></i></span><b>${f(k)} kg</b></div>`).join("")}
      <span class="fieldlabel">Por zona</span><ul class="plain">${Object.entries(x.zonas).sort((a,b)=>b[1]-a[1]).map(([z,k])=>`<li>📍 ${esc(z)}: <b>${f(k)} kg</b></li>`).join("")}</ul></div>`;}).join("");
}

/* ====================== 4. Mapa de calor con filtros ====================== */
let HEAT_L=null,HEAT_F={especie:"",ano:"",origen:"todo",alt:"",ori:""};
const ALTS={"":"Cualquier altitud","0-800":"Menos de 800 m","800-1200":"800 a 1.200 m","1200-1600":"1.200 a 1.600 m","1600-9999":"Más de 1.600 m"};
function heatPts(){
  return recsOrigen(HEAT_F.origen).filter(r=>{if(r.lat==null)return false;const d=new Date(r.fecha);
    if(HEAT_F.especie&&r.especie!==HEAT_F.especie)return false;if(HEAT_F.ano&&String(d.getFullYear())!==HEAT_F.ano)return false;
    if(HEAT_F.ori&&r.orientacion!==HEAT_F.ori)return false;
    if(HEAT_F.alt){const [a,b]=HEAT_F.alt.split("-").map(Number);if(r.altitud==null||r.altitud<a||r.altitud>=b)return false;}return true;})
    .map(r=>[r.lat,r.lon,Math.min(1,.4+(kgDe(r)||0.3)/2)]);
}
function refreshHeat(){if(!HEAT_L)return;const p=heatPts();HEAT_L.setLatLngs(p);const n=$("#heatn");if(n)n.textContent=p.length+" registros";}
function heatPanel(){
  const recs=recsOrigen("todo");const sp=[...new Set(recs.map(r=>r.especie).filter(Boolean))].sort();const an=[...new Set(recs.map(r=>new Date(r.fecha).getFullYear()).filter(x=>!isNaN(x)))].sort().reverse();
  const sel=(id,opts,v)=>`<select id="${id}">${opts.map(([k,t])=>`<option value="${esc(k)}"${String(k)===String(v)?" selected":""}>${esc(t)}</option>`).join("")}</select>`;
  return `<summary><span class="hico" title="Dónde habéis cogido más">🔥</span><span class="htx"><b>🔥 Dónde habéis cogido más</b> <span class="h" id="heatn"></span> <span class="hcl">✕</span></span></summary>
    <p class="h" style="margin:4px 0">Enseña <b>dónde habéis apuntado más setas</b> (tú y el grupo): 🟥 rojo = muchas, 🟨 amarillo = algunas, 🟩 verde = pocas. Sirve para ver vuestras zonas buenas de otros años. Solo cuenta lo apuntado, no es una previsión.</p>
    ${sel("hf-sp",[["","Todas las setas"],...[...new Set([...Object.keys(PREV.PERFIL).filter(x=>x!=="Otra"&&x!=="Boletus (otro)"),...sp])].sort((a,b)=>(sp.includes(b)?1:0)-(sp.includes(a)?1:0)||a.localeCompare(b,"es")).map(x=>[x,x+(sp.includes(x)?"":" · sin registros")])],HEAT_F.especie)}
    ${sel("hf-an",[["","Todos los años"],...an.map(x=>[x,String(x)])],HEAT_F.ano)}
    ${sel("hf-or",[["todo","Mías y del grupo"],["mias","Solo mías"],["grupo","Solo del grupo"]],HEAT_F.origen)}
    ${sel("hf-al",Object.entries(ALTS),HEAT_F.alt)}
    ${sel("hf-ori",[["","Cualquier orientación"],...ORIENT.map(x=>[x,x])],HEAT_F.ori)}`;
}
let HEAT_CTRL=null;
function showHeatPanel(on){
  if(!MAP)return;if(HEAT_CTRL){MAP.removeControl(HEAT_CTRL);HEAT_CTRL=null;}if(!on)return;
  const C=L.Control.extend({options:{position:"topright"},onAdd(){const d=L.DomUtil.create("details","heatpanel");d.open=false;d.innerHTML=heatPanel();L.DomEvent.disableClickPropagation(d);L.DomEvent.disableScrollPropagation(d);
    const map={"hf-sp":"especie","hf-an":"ano","hf-or":"origen","hf-al":"alt","hf-ori":"ori"};
    Object.entries(map).forEach(([id,k])=>{d.querySelector("#"+id).onchange=e=>{HEAT_F[k]=e.target.value;refreshHeat();};});return d;}});
  HEAT_CTRL=new C();MAP.addControl(HEAT_CTRL);refreshHeat();
}

/* ====================== 5. Cotos, zonas reguladas y espacios protegidos ====================== */
const WMS_CYL="https://idecyl.jcyl.es/geoserver/micologia/wms",WMS_NAV="https://idena.navarra.es/ogc/wms",WMS_ENP="https://iepnb.gob.es/geoserver/ENP/wms",WMS_MONTES="https://iepnb.gob.es/geoserver/propiedad_montes/wms";
function capasPermisos(ov){
  const w=(url,layers,o)=>L.tileLayer.wms(url,{layers,format:"image/png",transparent:true,version:"1.1.1",opacity:.55,maxZoom:19,...o});
  const t='<span class="lc-title">Permisos y zonas protegidas</span><br>';
  const add=(lab,l,key)=>{l._key=key;ov[lab]=l;};
  add(t+"🎫 Zonas reguladas de setas (Castilla y León)",w(WMS_CYL,"mico_cyl_zonas_reguladas_peri",{attribution:"Junta de Castilla y León"}),"cyl");
  add("🎫 Acotados micológicos (Navarra)",w(WMS_NAV,"FOREST_Pol_AMicologico",{attribution:"IDENA Navarra"}),"nav");
  add("🛡️ Espacios naturales protegidos",w(WMS_ENP,"enp_2024",{opacity:.4,attribution:"MITECO"}),"enp");
  add("🌲 Montes públicos",w(WMS_MONTES,"propiedad_montes_2025",{opacity:.45,minZoom:9,attribution:"MITECO"}),"montes");
}
async function gfi(url,layer,lat,lon){
  const d=.0004,u=`${url}?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetFeatureInfo&LAYERS=${layer}&QUERY_LAYERS=${layer}&STYLES=&SRS=EPSG:4326&BBOX=${lon-d},${lat-d},${lon+d},${lat+d}&WIDTH=3&HEIGHT=3&X=1&Y=1&INFO_FORMAT=application/json&FEATURE_COUNT=3`;
  const r=await withTimeout(fetch(u),9000);if(!r.ok)throw new Error(r.status);const j=await r.json();return (j.features||[]).map(f=>f.properties||{});
}
async function permisoHTML(lat,lon){
  if(!navigator.onLine)return `<p class="h">Sin conexión. Míralo cuando tengas cobertura.</p>`;
  const [cyl,nav,enp]=await Promise.all([gfi(WMS_CYL,"mico_cyl_zonas_reguladas_peri",lat,lon).catch(()=>null),gfi(WMS_NAV,"FOREST_Pol_AMicologico",lat,lon).catch(()=>null),gfi(WMS_ENP,"enp_2024",lat,lon).catch(()=>null)]);
  const out=[];
  if(cyl&&cyl.length)cyl.forEach(p=>out.push(`<div class="permiso rojo"><b>🎫 Zona regulada de Castilla y León</b>${p.n_tip_terreno?` (${esc(p.n_tip_terreno)})`:""}${p.c_clave_id?` · ${esc(p.c_clave_id)}`:""}<br>Hace falta permiso de recolección. Se saca en <a href="https://www.micocyl.es" target="_blank" rel="noopener">micocyl.es</a>, donde también están los kilos que se pueden coger.</div>`));
  if(nav&&nav.length)nav.forEach(p=>out.push(`<div class="permiso rojo"><b>🎫 Acotado micológico: ${esc(p.TEMATICO||"")}</b><br>Gestiona: ${esc(p.TITULAR||"")}. Hace falta permiso.${p.URL?` <a href="${esc(p.URL)}" target="_blank" rel="noopener">Web del acotado</a>.`:""}${p.NORMATIVA?` <a href="${esc(p.NORMATIVA)}" target="_blank" rel="noopener">Normas y cupos</a>.`:""}</div>`));
  if(enp&&enp.length)enp.forEach(p=>out.push(`<div class="permiso ${/nacional/i.test(p.figura||"")?"rojo":"ambar"}"><b>🛡️ ${esc(p.nombre||"Espacio protegido")}</b> (${esc(p.figura||"")})<br>${/nacional/i.test(p.figura||"")?"En los parques nacionales coger setas suele estar prohibido. Consúltalo antes de ir.":"En los espacios protegidos puede haber límites o prohibiciones. Mira sus normas antes de coger."}</div>`));
  const enAragon=lat>39.8&&lat<42.95&&lon>-2.2&&lon<0.8&&!(lat>41.8&&lon<-1.9);
  if(!out.length)out.push(`<div class="permiso verde"><b>✅ No sale ningún coto ni zona protegida</b> en los mapas oficiales de este punto.</div>`);
  if(enAragon)out.push(`<p class="h">En Aragón no hay un mapa oficial de cotos: muchos montes de ayuntamiento piden permiso o ponen límite de kilos. Pregunta en el ayuntamiento o mira los carteles.</p>`);
  if(cyl===null&&nav===null&&enp===null)return `<p class="h">No se pudieron consultar los mapas oficiales ahora. Prueba más tarde.</p>`;
  return out.join("");
}

/* ====================== 6. Salida segura ====================== */
function puestaSol(lat,lon,fecha){
  const rad=Math.PI/180,d=fecha||new Date();const n=Math.floor((Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())-Date.UTC(2000,0,1,12))/864e5)+.0008;
  const Js=n-lon/360,M=(357.5291+.98560028*Js)%360,C=1.9148*Math.sin(M*rad)+.02*Math.sin(2*M*rad)+.0003*Math.sin(3*M*rad);
  const lam=(M+C+180+102.9372)%360,Jt=2451545+Js+.0053*Math.sin(M*rad)-.0069*Math.sin(2*lam*rad);
  const dec=Math.asin(Math.sin(lam*rad)*Math.sin(23.4397*rad));
  const cosw=(Math.sin(-.833*rad)-Math.sin(lat*rad)*Math.sin(dec))/(Math.cos(lat*rad)*Math.cos(dec));if(cosw<-1||cosw>1)return null;
  const w=Math.acos(cosw)/rad;return new Date((Jt+w/360-2440587.5)*864e5);
}
let SEG=LS.get("salida",null),SEG_T=null,POS_T=null;
const hhmm=d=>d.toLocaleTimeString("es-ES",{hour:"2-digit",minute:"2-digit"});
function posActual(){return new Promise((ok,ko)=>{if(!navigator.geolocation)return ko(new Error("sin gps"));navigator.geolocation.getCurrentPosition(p=>ok([p.coords.latitude,p.coords.longitude,p.coords.accuracy]),ko,{enableHighAccuracy:true,timeout:20000,maximumAge:60000});});}
async function openSalida(){
  let pos=null;try{pos=await posActual();}catch(e){}
  const ll=pos||(MAP?[MAP.getCenter().lat,MAP.getCenter().lng]:[42.6,-0.3]);
  const ps=puestaSol(ll[0],ll[1]);let bat=null;try{if(navigator.getBattery){const b=await navigator.getBattery();bat=Math.round(b.level*100);}}catch(e){}
  const quedan=ps?Math.round((ps-Date.now())/6e4):null;
  const sh=$("#sheet");
  sh.innerHTML=`<header><div class="wrap"><button class="btn ghost" data-close>← Volver</button><h2>Salida segura</h2></div></header>
  <div class="wrap det">
    <div class="facts"><div><span>Puesta de sol</span><b>${ps?hhmm(ps):"—"}</b></div><div><span>Luz que queda</span><b>${quedan==null?"—":quedan<=0?"Ya es de noche":quedan<60?quedan+" min":Math.floor(quedan/60)+" h "+(quedan%60)+" min"}</b></div><div><span>Batería</span><b>${bat==null?"—":bat+" %"}</b></div><div><span>Tu posición</span><b>${pos?pos[0].toFixed(5)+", "+pos[1].toFixed(5):"Sin GPS"}</b></div></div>
    ${bat!=null&&bat<30?`<p class="notice">Batería baja. Pon el modo ahorro y guarda el móvil en un bolsillo interior: con frío se descarga antes.</p>`:""}
    <label class="f">¿A qué hora pensáis volver al coche?<input type="time" id="sghora" value="${SEG&&SEG.vuelta?hhmm(new Date(SEG.vuelta)):""}"></label>
    <button class="switch" id="sgpos" role="switch" aria-checked="${SEG&&SEG.compartir?"true":"false"}"><span class="k"></span><span class="tx"><b>Que el grupo vea dónde estoy</b>Se actualiza cada 5 minutos cuando hay cobertura, solo mientras dure la salida</span></button>
    <div class="btns"><button class="btn primary" id="sgok">${SEG?"Guardar cambios":"Empezar salida"}</button>${SEG?'<button class="btn" id="sgfin">He vuelto 👍</button>':""}</div>
    <button class="btn orange" id="sgsend">📤 Enviar mi ubicación (WhatsApp, SMS…)</button>
    <p class="h">Mientras la app esté abierta te avisa una hora antes de que se haga de noche, si la batería baja del 20 % y si pasa tu hora de vuelta. Con poca cobertura, un SMS con tu ubicación suele llegar aunque no haya internet.</p>
    <p class="h">En caso de emergencia llama al <b>112</b>. La app <b>My112</b> envía tu posición exacta.</p>
  </div>`;
  sh.hidden=false;sh.scrollTop=0;sh.querySelector("[data-close]").onclick=closeSheet;
  $("#sgpos").onclick=()=>{const s=$("#sgpos");s.setAttribute("aria-checked",s.getAttribute("aria-checked")==="true"?"false":"true");};
  $("#sgok").onclick=()=>{const h=$("#sghora").value;let vuelta=null;if(h){const [a,b]=h.split(":").map(Number);const d=new Date();d.setHours(a,b,0,0);if(d<Date.now()-36e5)d.setDate(d.getDate()+1);vuelta=d.getTime();}
    SEG={inicio:SEG?SEG.inicio:Date.now(),vuelta,compartir:$("#sgpos").getAttribute("aria-checked")==="true",avisos:{}};LS.set("salida",SEG);
    if("Notification" in window&&Notification.permission==="default")Notification.requestPermission();
    vigilarSalida();closeSheet();toast("Salida en marcha. ¡Buena recogida!");};
  const fin=$("#sgfin");if(fin)fin.onclick=()=>{SEG=null;LS.set("salida",null);vigilarSalida();borrarPosicion();closeSheet();toast("Salida terminada");};
  $("#sgsend").onclick=async()=>{let p=pos;try{p=await posActual();}catch(e){}if(!p){toast("No hay GPS ahora mismo");return;}
    const txt=`Estoy aquí: https://maps.google.com/?q=${p[0].toFixed(5)},${p[1].toFixed(5)} (precisión ${Math.round(p[2]||0)} m, ${hhmm(new Date())})`;
    if(navigator.share){try{await navigator.share({text:txt});}catch(e){}}else{location.href="sms:?body="+encodeURIComponent(txt);}};
}
async function subirPosicion(){
  if(!SEG||!SEG.compartir||!navigator.onLine||!S.sb||!S.me)return;
  try{const p=await posActual();await S.sb.from("posiciones").upsert({user_id:S.me,lat:p[0],lon:p[1],precision:Math.round(p[2]||0),vuelta:SEG.vuelta?new Date(SEG.vuelta).toISOString():null,actualizado:new Date().toISOString(),activo:true});}catch(e){}
}
async function borrarPosicion(){try{if(S.sb&&S.me)await S.sb.from("posiciones").update({activo:false}).eq("user_id",S.me);}catch(e){}}
async function vigilarSalida(){
  clearInterval(SEG_T);clearInterval(POS_T);if(!SEG)return;
  const tick=async()=>{if(!SEG)return;const av=SEG.avisos||(SEG.avisos={});
    let ll=null;try{ll=LASTPOS||(MAP?[MAP.getCenter().lat,MAP.getCenter().lng]:null);}catch(e){}
    if(ll){const ps=puestaSol(ll[0],ll[1]);if(ps){const m=(ps-Date.now())/6e4;if(m<60&&m>0&&!av.sol){av.sol=1;notificar("🌅 Queda menos de una hora de luz","Se pone el sol a las "+hhmm(ps)+". Id pensando en volver al coche.","sol");}}}
    try{if(navigator.getBattery){const b=await navigator.getBattery();if(b.level<.2&&!b.charging&&!av.bat){av.bat=1;notificar("🔋 Batería por debajo del 20 %","Activa el ahorro de batería para no quedarte sin GPS.","bat");}}}catch(e){}
    if(SEG.vuelta&&Date.now()>SEG.vuelta&&!av.vuelta){av.vuelta=1;notificar("⏰ Era vuestra hora de vuelta","¿Todo bien? Si os habéis desorientado, usa la ruta del mapa para volver al coche.","vuelta");}
    LS.set("salida",SEG);};
  tick();SEG_T=setInterval(tick,60000);
  if(SEG.compartir){subirPosicion();POS_T=setInterval(subirPosicion,5*60000);}
}
let GENTE_L=null;
async function cargarPosiciones(){
  if(!S.sb||!GENTE_L)return;
  try{const {data,error}=await S.sb.from("posiciones_grupo").select("*");if(error)return;GENTE_L.clearLayers();
    (data||[]).forEach(p=>{const min=Math.round((Date.now()-new Date(p.actualizado))/6e4);
      L.marker([p.lat,p.lon],{icon:L.divIcon({className:"",html:`<div class="personpin">${initials(p.autor)}</div>`,iconSize:[30,30],iconAnchor:[15,15]})})
       .bindPopup(`<b>${esc(p.autor||"")}</b><br>Hace ${min<1?"menos de 1":min} min${p.vuelta?`<br>Vuelta prevista: ${hhmm(new Date(p.vuelta))}`:""}`).addTo(GENTE_L);});}catch(e){}
}

/* ====================== 8. GPX y copia de seguridad ====================== */
const xesc=s=>String(s??"").replace(/[<>&"]/g,c=>({"<":"&lt;",">":"&gt;","&":"&amp;",'"':"&quot;"}[c]));
function descargar(nombre,texto,tipo){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([texto],{type:tipo}));a.download=nombre;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},2000);}
function exportarGPX(){
  const wpt=[...S.mine,...S.furgo].filter(r=>r.lat!=null).map(r=>`<wpt lat="${r.lat}" lon="${r.lon}">${r.altitud!=null?`<ele>${r.altitud}</ele>`:""}<time>${new Date(r.fecha||r.creado).toISOString()}</time><name>${xesc(r.especie||("🚐 "+(r.nombre||"")))}</name><desc>${xesc([r.zona,r.cantidad!=null?r.cantidad+" "+(r.unidad||"kg"):"",r.notas].filter(Boolean).join(" · "))}</desc></wpt>`).join("\n");
  const trk=RUTA&&RUTA.pts&&RUTA.pts.length>1?`<trk><name>Ruta ${new Date(RUTA.inicio||Date.now()).toLocaleDateString("es-ES")}</name><trkseg>${RUTA.pts.map(p=>`<trkpt lat="${p[0]}" lon="${p[1]}"/>`).join("")}</trkseg></trk>`:"";
  descargar(`cuaderno-setas-${dayStr(new Date())}.gpx`,`<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Cuaderno de Setas" xmlns="http://www.topografix.com/GPX/1/1">\n${wpt}\n${trk}\n</gpx>`,"application/gpx+xml");
}
function exportarCopia(){descargar(`copia-cuaderno-setas-${dayStr(new Date())}.json`,JSON.stringify({fecha:new Date().toISOString(),registros:S.mine,furgo:S.furgo,ruta:RUTA},null,1),"application/json");}
let GPX_L=null;
function pintarGPX(fit){
  if(!GPX_L)return;GPX_L.clearLayers();const g=LS.get("gpx_import",null);if(!g)return;
  g.trks.forEach(t=>L.polyline(t,{color:"#7b3fa0",weight:4,opacity:.85}).addTo(GPX_L));
  g.wpts.forEach(w=>L.circleMarker([w[0],w[1]],{radius:6,color:"#7b3fa0",fillColor:"#fff",fillOpacity:1,weight:3}).bindPopup(esc(w[2]||"Punto")).addTo(GPX_L));
  if(fit&&MAP){const b=L.featureGroup(GPX_L.getLayers()).getBounds();if(b.isValid())MAP.fitBounds(b.pad(.1));}
}
function importarGPX(){
  const inp=document.createElement("input");inp.type="file";inp.accept=".gpx,application/gpx+xml,application/xml,text/xml";
  inp.onchange=async()=>{const f=inp.files[0];if(!f)return;try{const doc=new DOMParser().parseFromString(await f.text(),"application/xml");
    const pt=e=>[+(+e.getAttribute("lat")).toFixed(6),+(+e.getAttribute("lon")).toFixed(6)];
    let trks=[...doc.getElementsByTagName("trkseg")].map(s=>[...s.getElementsByTagName("trkpt")].map(pt));
    trks=trks.concat([...doc.getElementsByTagName("rte")].map(r=>[...r.getElementsByTagName("rtept")].map(pt)));
    trks=trks.filter(t=>t.length>1).map(t=>{const paso=Math.ceil(t.length/4000);return t.filter((_,i)=>i%paso===0);});
    const wpts=[...doc.getElementsByTagName("wpt")].slice(0,500).map(w=>{const n=w.getElementsByTagName("name")[0];return [...pt(w),n?n.textContent:""];});
    if(!trks.length&&!wpts.length){toast("Ese archivo no tiene rutas ni puntos");return;}
    if(!LS.set("gpx_import",{nombre:f.name,trks,wpts})){toast("La ruta es demasiado grande");return;}
    closeSheet();setTab("mapa");setTimeout(()=>{if(GPX_L&&!MAP.hasLayer(GPX_L))GPX_L.addTo(MAP);pintarGPX(true);},150);toast("Ruta abierta en el mapa");
  }catch(e){toast("No se pudo leer el archivo");}};
  inp.click();
}

/* ====================== 9. Guía: setas y parecidos peligrosos ====================== */
const GUIA=[
 {e:"Boletus edulis",pi:"Donde ves matamoscas (Amanita muscaria, la roja con puntos blancos) suele haber boletus: comparten árbol. También en claros y bordes de pista bajo árboles grandes y viejos.",t:"Agosto a noviembre",h:"Pinares, hayedos, robledales y castañares de montaña",c:"Sombrero marrón, poros blancos que pasan a amarillo verdoso y NO azulean. Pie gordo con redecilla blanca arriba.",p:[["Tylopilus felleus (boleto amargo)","ambar","Poros rosados y redecilla oscura en el pie. No es venenoso pero amarga y estropea el guiso. Prueba una miga con la lengua y escupe."],["Boletus de poros rojos (Rubroboletus satanas y parecidos)","rojo","Poros rojos o naranjas, pie con redecilla roja y carne que azulea. Tóxicos: dan fuertes vómitos."]]},
 {e:"Boletus pinophilus (pinícola)",t:"Mayo-junio y septiembre a diciembre si no hiela",h:"Pinares de pino silvestre, a veces bajo hayas",c:"Sombrero rojo granate, pie con tonos rojizos. Poros blancos a amarillos, sin azulear.",p:[["Boletus de poros rojos","rojo","Mira siempre los poros: si son rojos o naranjas, no."],["Tylopilus felleus","ambar","Poros rosados; amargo."]]},
 {e:"Boletus aereus (negro)",t:"Julio a octubre",h:"Encinares, robledales y castañares más cálidos",c:"Sombrero marrón muy oscuro, casi negro, aterciopelado. Carne blanca y firme que no azulea.",p:[["Boletus de poros rojos","rojo","Poros rojos o carne que azulea: descartar."]]},
 {e:"Boletus reticulatus (de verano)",t:"Junio a septiembre",h:"Robledales, hayedos y castañares tras tormentas",c:"Sombrero marrón claro, a menudo agrietado. Redecilla marcada en todo el pie.",p:[["Tylopilus felleus","ambar","Poros rosados y redecilla oscura. Amargo."]]},
 {e:"Butyriboletus regius (real)",t:"Junio a septiembre",h:"Hayedos, robledales y castañares",c:"Sombrero rosa o rojo, poros amarillo vivo. Pie amarillo con redecilla.",p:[["Rubroboletus rhodoxanthus y otros de poros rojos","rojo","Parecen pero tienen los poros rojos. Tóxicos."],["Caloboletus radicans","ambar","Sombrero blanquecino, muy amargo. No comestible."]]},
 {e:"Robellón (níscalo)",pi:"Solo bajo pinos. Busca en las zonas con musgo y en los bordes del pinar; las manchas verdes en el suelo delatan los que ya se han pasado.",t:"Septiembre a diciembre",h:"Pinares",c:"Al cortarlo suelta leche naranja o rojo vino, nunca blanca. Láminas naranjas que se manchan de verde.",p:[["Lactarius torminosus (falso níscalo)","rojo","Leche BLANCA y borde del sombrero peludo. Tóxico: vómitos y diarrea."],["Lactarius chrysorrheus","ambar","Leche blanca que se vuelve amarilla. No comestible."]]},
 {e:"Rebozuelo",pi:"Le gustan las laderas con musgo y brezo; donde sale uno suele haber muchos.",t:"Junio a noviembre",h:"Hayedos, robledales y pinares",c:"Amarillo huevo, con pliegues gruesos que bajan por el pie (no láminas finas). Olor afrutado.",p:[["Hygrophoropsis aurantiaca (falso rebozuelo)","ambar","Más naranja y con láminas finas de verdad. Mejor no comerlo."],["Omphalotus olearius (seta de olivo)","rojo","Naranja intenso, en grupos sobre tocones o raíces de olivo, encina o castaño. Láminas finas. Tóxica."]]},
 {e:"Trompeta amarilla",pi:"Sale en alfombras entre el musgo de pinares y hayedos húmedos: si ves una, mira alrededor con calma.",t:"Octubre a enero",h:"Pinares y hayedos húmedos, entre musgo",c:"Embudo pequeño marrón con pie hueco amarillo naranja y pliegues (no láminas).",p:[["Setas pequeñas marrones con láminas (Galerina, Cortinarius)","rojo","Algunas son mortales. Si tiene láminas finas y pie no hueco, no es trompeta."]]},
 {e:"Trompeta de la muerte",pi:"Busca en hondonadas con mucha hoja de haya o roble. Se camufla: agáchate y mira a contraluz.",t:"Septiembre a diciembre",h:"Hayedos y robledales",c:"Embudo negro grisáceo, hueco hasta abajo, sin láminas. A pesar del nombre, es un comestible excelente.",p:[["Pocos parecidos peligrosos","verde","Riesgo bajo si es un embudo negro hueco sin láminas."]]},
 {e:"Seta de cardo",pi:"Solo donde hay cardo corredor. Tras las lluvias de otoño, recorre los pastos mirando la base de los cardos secos.",t:"Marzo a mayo y octubre a diciembre",h:"Pastos y campos con cardo corredor",c:"Sale pegada a la raíz del cardo corredor. Láminas que bajan por el pie, olor agradable.",p:[["Clitocybe blancas (C. dealbata, C. rivulosa)","rojo","Pequeñas, blancas y en corros en los mismos prados. Muy tóxicas (sudores, vómitos). Comprueba que salga del cardo."],["Inocybe","rojo","Sombrero fibroso y agrietado. Tóxicas."]]},
 {e:"Marzuelo",pi:"Sale justo cuando se funde la nieve. Si ves en flor la hepática (flor pequeña morada o azul, hojas de tres lóbulos), es su momento. Busca bultitos en la hojarasca.",t:"Febrero a mayo, al fundirse la nieve",h:"Pinares y hayedos de montaña, a menudo medio enterrado",c:"Sombrero gris oscuro, láminas gruesas, separadas y cerosas, blancas o grisáceas.",p:[["Tricholoma grises (T. pardinum)","rojo","Salen en otoño, no en primavera, pero ojo con setas grises con láminas apretadas: T. pardinum es tóxico."]]},
 {e:"Colmenilla",pi:"Fresnos, olmos secos y zonas quemadas el año anterior. También con las primeras flores de los endrinos.",t:"Marzo a mayo",h:"Riberas, fresnos, olmos y zonas quemadas",c:"Sombrero en forma de panal con alveolos. Cortada a lo largo es hueca de arriba abajo. Siempre bien cocinada: cruda es tóxica.",p:[["Gyromitra esculenta (falsa colmenilla)","rojo","Sombrero como un cerebro, no como un panal, y por dentro con tabiques. Puede ser mortal."]]},
 {e:"Lengua de vaca",t:"Septiembre a diciembre",h:"Hayedos, robledales, pinares y castañares, entre musgo",c:"Color crema o anaranjado y, debajo del sombrero, pinchitos como púas (no láminas ni poros). Aguanta bien el frío.",pi:"Busca en zonas con musgo y hojarasca húmeda, a menudo en corros.",p:[["Pocos parecidos peligrosos","verde","Las púas bajo el sombrero la hacen muy fácil de reconocer. Las viejas amargan: cógelas jóvenes."]]},
 {e:"Seta de chopo",t:"Abril a noviembre",h:"Chopos, sauces y olmos, sobre tocones o troncos",c:"Sale en racimos sobre la madera. Sombrero marrón claro, láminas que pasan de blancas a marrón tabaco y anillo en el pie.",pi:"Revisa tocones y chopos cortados en riberas después de llover.",p:[["Hypholoma fasciculare (falsa seta de chopo)","rojo","También en racimos sobre madera, pero de color amarillo azufre y láminas verdosas. Muy amarga y tóxica."],["Galerina marginata","rojo","Pequeña, marrón, sobre madera, con anillo. Es MORTAL. Si son pequeñas y sobre madera de pino o abeto, no las cojas."]]},
 {e:"Negrilla (llanega negra)",t:"Octubre a enero",h:"Pinares sobre suelo calizo (pino carrasco y salgareño)",c:"Sombrero gris oscuro y viscoso, láminas blancas y separadas, pie blanco con escamas grises. Sale tarde, con frío.",pi:"Muy típica de pinares calizos como los de Albarracín y Teruel. Sale tras las primeras heladas suaves.",p:[["Tricholoma pardinum (tigrino)","rojo","Gris con escamas en el sombrero y láminas apretadas. Tóxico fuerte."],["Tricholoma terreum y parecidos","ambar","Grises con láminas apretadas y sombrero seco (no viscoso). Mejor no mezclarlos."]]},
 {e:"Parasol",t:"Agosto a noviembre",h:"Claros, bordes de bosque, prados y cunetas",c:"Muy grande (sombrero de 15 a 30 cm) con escamas marrones, pie alto atigrado y anillo doble que se mueve por el pie.",pi:"En claros y bordes de pinar o robledal con hierba. Suele repetir sitio cada año.",p:[["Lepiotas pequeñas","rojo","Parecen parasoles en miniatura (menos de 10 cm). Algunas son MORTALES. Nunca cojas parasoles pequeños."],["Chlorophyllum rhacodes y C. molybdites","ambar","Carne que se vuelve rojiza al cortar y pie liso, sin atigrado. Pueden sentar muy mal."]]},
 {e:"Senderuela",pi:"Los corros de hierba más verde o con un anillo seco en los prados delatan dónde sale.",t:"Abril a junio y septiembre a noviembre",h:"Prados, en corros",c:"Pequeña, color cuero, pie fino muy flexible (se retuerce sin romperse), láminas separadas.",p:[["Clitocybe blancas (C. dealbata, C. rivulosa)","rojo","Crecen en los mismos corros. Son blanquecinas y con láminas apretadas. Muy tóxicas."],["Inocybe","rojo","Sombrero fibroso con un pico. Tóxicas."]]},
];
/* openGuia está en js/guia.js (fotos y buscador) */

/* ====================== Enganches con la app ====================== */
function extrasAccesos(){
  return `<div class="quick">

    ${(S.mine||[]).length||pendingRecs().length?'<button data-q="mios">🧺<span>Mis hallazgos</span></button>':""}<button data-q="rutas">🗺️<span>Mis rutas</span></button><button data-q="guia">📖<span>Guía</span></button><button data-q="foto">📷<span>¿Qué seta es?</span></button><button data-q="comp">🛟<span>${SEG?"Salida en marcha":"Salida y compañeros"}</span></button></div><div id="prev"></div>`;
}
function extrasDiario(v){
  v.querySelectorAll("[data-q]").forEach(b=>b.onclick=()=>({cal:()=>openCalendario("cal"),res:()=>openCalendario("res"),sal:openSalidas,rutas:()=>openMisRutas(),mios:()=>$("#misHall")?.scrollIntoView({behavior:"smooth"}),guia:openGuia,foto:()=>openGuia({foto:true}),seg:openSalida,comp:()=>openCompaneros()})[b.dataset.q]());
  fillPrev();
}
function extrasOverlays(ov){
  GENTE_L=L.layerGroup();HEAT_L=L.heatLayer([],{radius:24,blur:18,maxZoom:14,minOpacity:.35,gradient:{.3:"#6bb36b",.6:"#e3a21a",1:"#c2412f"}});GPX_L=L.layerGroup();
  const t='<span class="lc-title">Más</span><br>';
  ov[t+"👥 Compañeros (dónde está cada uno)"]=GENTE_L;GENTE_L._key="gente";
  ov["🔥 Dónde habéis cogido más (mapa de calor)"]=HEAT_L;HEAT_L._key="heat";
  ov["📂 Ruta GPX abierta"]=GPX_L;GPX_L._key="gpx";
  RUTAS_G_L=L.layerGroup();ov["🥾 Mis rutas guardadas"]=RUTAS_G_L;RUTAS_G_L._key="rutasg";
  PINTAN_L=L.layerGroup();ov["🎯 Sitios vigilados (tuyos, del grupo y zonas): cómo pintan esta semana"]=PINTAN_L;PINTAN_L._key="pintan";
  RECO_L=L.layerGroup();ov["⭐ Zonas recomendadas (nordeste)"]=RECO_L;RECO_L._key="reco";
  capasPermisos(ov);osmOverlays(ov);
}
function extrasMapInit(){
  MAP.on("overlayadd",e=>{if(e.layer===HEAT_L)showHeatPanel(true);if(e.layer===GENTE_L)cargarPosiciones();if(e.layer===GPX_L)pintarGPX(true);});
  MAP.on("overlayremove",e=>{if(e.layer===HEAT_L)showHeatPanel(false);});
  MAP.on("overlayadd",e=>{if(e.layer===RECO_L)pintarReco();if(e.layer===PINTAN_L)pintarPintan();if(e.layer===RUTAS_G_L)pintarRutasG();});
  if(MAP.hasLayer(RUTAS_G_L))setTimeout(pintarRutasG,500);
  if(!LS.get("pintanVisto",false)){PINTAN_L.addTo(MAP);LS.set("pintanVisto",true);pintarPintan();}
  // Las zonas del nordeste se vuelven a enseñar una vez (ahora salen por todo el nordeste, también Cataluña)
  if(!LS.get("recoVisto2",false)){if(!MAP.hasLayer(RECO_L))RECO_L.addTo(MAP);LS.set("recoVisto2",true);pintarReco();}
  // Las zonas recomendadas salen de entrada (luego se pueden quitar en el botón de capas)
  if(!LS.get("recoVisto",false)){RECO_L.addTo(MAP);LS.set("recoVisto",true);}
  pintarReco();
  if(MAP.hasLayer(HEAT_L))showHeatPanel(true);pintarGPX(false);cargarPosiciones();osmInit();buscarInit();
  const Seg=L.Control.extend({options:{position:"topleft"},onAdd(){const b=L.DomUtil.create("button","mapbtn");b.title="Salida segura";b.setAttribute("aria-label","Salida segura");b.textContent="🛟";
    L.DomEvent.on(b,"click",e=>{L.DomEvent.stop(e);openSalida();});return b;}});
  mapaSpFiltro();
  // Tocar el mapa: ¿hay setas aquí? ¿hace falta permiso?
  MAP.on("click",e=>{const {lat,lng}=e.latlng;const div=document.createElement("div");div.className="pop";
    div.innerHTML=`<b>Este punto</b><br><span class="h">${lat.toFixed(5)}, ${lng.toFixed(5)}</span><div class="btns" style="margin-top:6px;flex-direction:column;gap:6px"><button class="btn small primary" data-a="p">🍄 ¿Toca ir aquí?</button><button class="btn small" data-a="c">🎫 ¿Hace falta permiso?</button><button class="btn small" data-a="g">🪨 ¿Qué suelo hay?</button>${botonTiempo(lat,lng,"")}</div><div class="popres"></div>`;
    const res=div.querySelector(".popres");
    div.querySelector('[data-a="c"]').onclick=async()=>{res.innerHTML='<p class="h">Consultando…</p>';res.innerHTML=await permisoHTML(lat,lng);pop.update();};
    div.querySelector('[data-a="g"]').onclick=async()=>{res.innerHTML='<p class="h">Consultando…</p>';try{res.innerHTML=await sueloGeologico(lat,lng);}catch(er){res.innerHTML='<p class="h">No se pudo consultar (¿sin conexión?).</p>';}pop.update();};
    div.querySelector('[data-a="p"]').onclick=async()=>{res.innerHTML='<p class="h">Calculando…</p>';try{const pt={lat,lon:lng,especies:[]};
      // Antes de dar el %, mira qué bosque hay en el punto (sin bosque, las setas de monte no salen)
      const [[w]]=await Promise.all([withTimeout(PREV.tiempoSitios([pt]),15000),fetchForestal(lat,lng).then(b=>{const c=LS.get("bosque",{});c[lat.toFixed(2)+","+lng.toFixed(2)]={formacion:b.formacion||"",arboles:b.arboles||[]};LS.set("bosque",c);}).catch(()=>{}),withTimeout(tierraPunto(lat,lng),13000).catch(()=>{})]);
      const sen=senalSitio(pt);sen.cerca=null;const p=PREV.prevision(w,null,sen);const bo=sen.bosque;
      const nota=bo&&bo.formacion===""?"🌾 Aquí no hay bosque: las setas de monte no salen":bo&&bo.formacion?"🌲 "+esc(String(bo.formacion).toLowerCase()):"";
      res.innerHTML=`<p style="margin:6px 0 2px">🌧️ ${p.lluvia15} mm en 15 días · 🌡️ ${p.tmed!=null?String(p.tmed).replace(".",","):"—"} °C${w.elev!=null?" · ⛰️ "+Math.round(w.elev)+" m":""}</p>${nota?`<p class="h" style="margin:0 0 4px">${nota}</p>`:""}`+p.especies.slice(0,4).map(x=>`<div class="sprow mini"><span>${esc(x.especie.replace(/ \(.*\)/,""))}</span><b class="semtx ${PREV.semaforo(x.hoy.prob).c}">${x.hoy.prob}%</b></div>`).join("");}catch(er){res.innerHTML='<p class="h">Sin conexión.</p>';}pop.update();};
    const pop=L.popup({maxWidth:260}).setLatLng(e.latlng).setContent(div).openOn(MAP);});
}
function extrasAjustes(sh){
  const lo=sh.querySelector("#lo");if(!lo)return;
  const box=document.createElement("div");
  box.innerHTML=`<h3>Avisos</h3><button class="btn" id="xav">🔔 Avisos de lluvia y buen momento</button>
    <h3>Copias y GPX</h3><div class="btns"><button class="btn small" id="xgpx">⬇️ Mis puntos en GPX</button><button class="btn small" id="xjson">💾 Copia de seguridad</button><button class="btn small" id="xin">📂 Abrir un GPX en el mapa</button></div>
    <p class="h">El GPX se abre en Wikiloc, OruxMaps, Google Earth y cualquier GPS. La copia guarda todos tus registros y sitios de furgo.</p>`;
  lo.before(box);
  box.querySelector("#xav").onclick=openAvisos;box.querySelector("#xgpx").onclick=exportarGPX;box.querySelector("#xjson").onclick=exportarCopia;box.querySelector("#xin").onclick=importarGPX;
}
/* ====================== "Me han dicho que sale" ====================== */
let RUMORES=LS.get("rumores",[]);
async function cargarRumores(){if(!S.sb||!S.miembro)return;try{
  const lim=new Date(Date.now()-15*864e5).toISOString();
  let [a,b]=await Promise.all([S.sb.from("rumores").select("*").or(`fecha.gte.${lim},no_sale.eq.true`),S.sb.from("rumores_grupo").select("*").neq("user_id",S.me)]);
  if(a.error)a=await S.sb.from("rumores").select("*").gte("fecha",lim); // por si aún no está la columna no_sale
  if(a.error&&b.error)return;RUMORES=[...(a.data||[]),...(b.data||[])];LS.set("rumores",RUMORES);if(S.tab==="diario"&&PREVD)fillPrev();}catch(e){}}
/* Zonas amplias para «Me han dicho» (casi nunca te dicen el sitio exacto). El radio va guardado en el nombre: «Navarra · 70 km» */
/* Agrupadas por región. [nombre, lat, lon, radio km]. Nombres en castellano y catalán. */
const ZONAS_GRUPOS=[
 ["Cataluña",[["⭐ Cataluña (toda, no sé dónde)",41.85,1.75,120],["Montseny",41.77,2.4,20],["Guilleries y Collsacabra",41.95,2.45,20],["Montnegre i Corredor",41.65,2.55,20],["Osona y Lluçanès",41.98,2.15,25],["Garrotxa",42.17,2.5,20],["Ripollès (Camprodon, Ribes)",42.27,2.2,25],["Berguedà (Pedraforca, Queralt)",42.12,1.8,25],["Solsonès (Port del Comte)",42.02,1.5,25],["Cerdanya",42.4,1.85,22],["Alt Urgell",42.25,1.4,25],["Pallars Sobirà i Jussà",42.35,1.05,35],["Alta Ribagorça (Vall de Boí)",42.5,.8,20],["Vall d'Aran (Val d'Aran)",42.74,.8,20],["Montsec y Prepirineo de Lleida (Prepirineu)",42.05,.85,30],["Montserrat y Sant Llorenç del Munt",41.65,1.95,20],["Gavarres y Ardenya (Girona)",41.88,2.98,22],["Albera (Alt Empordà)",42.43,2.95,20],["Prades y Montsant (Priorat)",41.3,.95,22],["Ports de Tortosa-Beseit (Els Ports)",40.8,.3,25],["Pirineo catalán (todo)",42.3,1.5,60]]],
 ["Aragón",[["⭐ Aragón (todo, no sé dónde)",41.45,-.75,160],["Pirineo aragonés (todo)",42.62,-.2,45],["Ansó y Hecho (Jacetania)",42.75,-.75,25],["Valle de Tena",42.75,-.32,20],["Sobrarbe (Ordesa, Bielsa)",42.55,.1,25],["Ribagorza (Benasque, Castejón de Sos)",42.45,.5,25],["Sierra de Guara",42.25,-.15,20],["Prepirineo (Santo Domingo, Loarre)",42.35,-.85,25],["Moncayo",41.78,-1.83,20],["Albarracín y Montes Universales (Bronchales)",40.42,-1.6,30],["Gúdar (Valdelinares, Mosqueruela)",40.35,-.7,25],["Javalambre",40.1,-1,20],["Maestrazgo",40.5,-.4,35],["Matarraña (Beceite)",40.85,.15,20],["Huesca (provincia)",42.2,-.2,70],["Teruel (provincia)",40.65,-1,70]]],
 ["Navarra y País Vasco",[["⭐ Navarra (toda, no sé dónde)",42.7,-1.65,70],["Urbasa y Andía (Urdiain, Alsasua)",42.83,-2.1,20],["Aralar",42.97,-2,20],["Irati y Aezkoa",42.98,-1.15,20],["Valle de Roncal",42.85,-.95,20],["Baztán y Bértiz",43.15,-1.5,20],["Pirineo navarro (todo)",42.95,-1.2,35],["País Vasco",43,-2.5,50]]],
 ["Soria, La Rioja y Burgos",[["⭐ Soria (toda, no sé dónde)",41.75,-2.6,55],["Pinares de Urbión (Covaleda, Duruelo, Navaleno)",41.88,-2.85,25],["Sierra Cebollera y Tierras Altas",42.02,-2.6,22],["Pinares de Almazán y Quintana Redonda",41.55,-2.6,25],["Sierra de la Demanda",42.15,-3.05,25],["La Rioja",42.3,-2.5,55]]],
 ["Castellón",[["⭐ Castellón interior (todo, no sé dónde)",40.25,-.35,40],["Penyagolosa y Vistabella",40.23,-.3,20],["Els Ports de Morella",40.62,-.1,20],["Tinença de Benifassà (interior de Vinaròs)",40.65,.18,20]]]
];
const ZONAS_AMPLIAS=ZONAS_GRUPOS.flatMap(g=>g[1]);
const radioRumor=r=>{const m=/ · (\d+) km$/.exec(r.zona||"");return m?Math.max(20,+m[1]):20;};
function openDicen(compartido){
  const sitios=(PREVD?PREVD.sitios:[]).filter(s=>!estaOculto(s));let sel=null,punto=null;
  const sh=$("#sheet");const enl=compartido?enlaceDe(compartido):null;
  const mios=RUMORES.filter(r=>r.user_id===S.me&&(r.no_sale||Date.now()-new Date(r.fecha)<7*864e5));let noSale=false;
  sh.innerHTML=`<header><div class="wrap"><button class="btn ghost" data-close>← Volver</button><h2>👂 Me han dicho</h2></div></header>
  <div class="wrap det">
    <p>Si alguien de confianza (un amigo, una cuenta setera…) dice que ya está saliendo una seta en una zona, apúntalo aquí. <b>No es un hallazgo tuyo</b>: solo sube un poco la probabilidad de esa seta en esa zona durante unos días.<br>Si alguien que conoce la zona te dice que ahí <b>no sale nunca</b> esa seta, apúntalo también: la app la bajará mucho en esa zona.</p>
    ${compartido?`<div class="finde"><b>📲 Te lo han pasado por ${/instagram/i.test(compartido)?"Instagram":"el móvil"}</b><span>Mira el vídeo y elige abajo qué seta y dónde. El enlace se guarda para que tú y el grupo podáis verlo.</span>${enl?`<a class="btn small" href="${esc(enl)}" target="_blank" rel="noopener">▶️ Ver el vídeo</a>`:""}</div>`:""}
    <span class="fieldlabel">¿Qué te han dicho?</span><div class="chips" id="dtipo"><button type="button" class="chip" data-t="si" aria-pressed="true">✅ Que está saliendo</button><button type="button" class="chip" data-t="no" aria-pressed="false">❌ Que ahí no sale</button></div>
    <span class="fieldlabel">¿Qué seta?</span><div class="chips" id="dsp">${BUSCAR.map(([k,n])=>`<button type="button" class="chip" data-k="${esc(k)}" aria-pressed="false">${spDot(k==="Boletus (todos)"?"Boletus":k)} ${esc(n)}</button>`).join("")}</div>
    <span class="fieldlabel">¿Dónde? <small class="h">(vale una zona amplia)</small></span>
    <div id="dza">${(()=>{let i=0;return ZONAS_GRUPOS.map(([g,l])=>`<details class="zgrupo"><summary>🗺️ ${esc(g)} <small>(${l.length})</small></summary><div class="chips">${l.map(([n])=>`<button type="button" class="chip" data-z="${i++}" aria-pressed="false">${esc(n)}</button>`).join("")}</div></details>`).join("");})()}</div>
    <div id="dzo">${sitios.some(s=>tipoSitio(s)==="mio")?`<span class="fieldlabel">…o uno de tus sitios</span><div class="chips">${sitios.map((s,i)=>tipoSitio(s)==="mio"?`<button type="button" class="chip" data-i="${i}" aria-pressed="false">📍 ${esc(nombreDe(s))}</button>`:"").join("")}</div>`:""}
    ${sitios.some(s=>tipoSitio(s)==="grupo")?`<span class="fieldlabel">…o un sitio de alguien del grupo</span><div class="chips">${sitios.map((s,i)=>tipoSitio(s)==="grupo"?`<button type="button" class="chip" data-i="${i}" aria-pressed="false">👥 ${esc(nombreDe(s))}</button>`:"").join("")}</div>`:""}
    <span class="fieldlabel">…o un punto</span><div class="chips"><button type="button" class="chip" data-gps="1" aria-pressed="false">🎯 Donde estoy ahora</button><button type="button" class="chip" data-mapa="1" aria-pressed="false">🗺️ Marcar en el mapa</button></div>
    <div id="dbus" style="margin-top:6px"></div>
    <p class="h" id="dgps"></p>
    <label class="f">🔗 Enlace del vídeo o la publicación <span class="h">(opcional: Instagram, Facebook, TikTok…)</span>
      <span style="display:flex;gap:6px"><input id="denl" type="url" inputmode="url" placeholder="Mantén pulsado aquí y elige «Pegar»" value="${esc(enl||"")}" style="flex:1"><button type="button" class="btn small" id="dpeg">📋 Pegar</button></span></label>
    <p class="h" style="margin-top:-4px">En Instagram: toca el avioncito ➜ «Copiar enlace». Luego vuelve aquí y dale a «Pegar».</p>
    <label class="f">¿Quién lo dice? <span class="h">(opcional)</span><input id="dnota" type="text" maxlength="60" placeholder="p. ej. historia de Instagram de @setero" value="${compartido&&/instagram/i.test(compartido)?"Instagram":""}"></label>
    <div class="switch" role="switch" tabindex="0" id="dsw" aria-checked="true"><span class="k"></span><span class="tx"><b>Avisar también al grupo</b><span>Les subirá la probabilidad a ellos también</span></span></div>
    ${typeof subsPicker==="function"?subsPicker("dsg",[]):""}
    <p class="err" id="derr"></p><button class="btn primary" id="dok">Guardar</button>
    ${mios.length?`<h3>Lo que has apuntado estos días</h3><div class="members">${mios.map(r=>`<div class="member"><div class="n">${r.no_sale?"❌ No sale: ":""}${esc(r.especie.replace(/ \(.*\)/,""))}<small>${esc((r.zona||"").replace(/ · (\d+) km$/," (zona amplia)"))}${notaTexto(r.nota)?" · "+esc(notaTexto(r.nota)):""}${enlaceDe(r.nota)?` · <a href="${esc(enlaceDe(r.nota))}" target="_blank" rel="noopener">▶️ vídeo</a>`:""} · ${new Date(r.fecha).toLocaleDateString("es-ES",{day:"numeric",month:"short"})}</small></div><button class="btn small ghost" data-del="${esc(r.id)}">Quitar</button></div>`).join("")}</div>`:""}
  </div>`;
  sh.hidden=false;sh.scrollTop=0;sh.querySelector("[data-close]").onclick=closeSheet;
  const uno=(box,b)=>{box.querySelectorAll(".chip").forEach(x=>x.setAttribute("aria-pressed",x===b));};
  $("#dtipo").onclick=e=>{const b=e.target.closest("[data-t]");if(!b)return;uno($("#dtipo"),b);noSale=b.dataset.t==="no";$("#dsw").querySelector(".tx span").textContent=noSale?"Les bajará la probabilidad a ellos también":"Les subirá la probabilidad a ellos también";};
  $("#dsp").onclick=e=>{const b=e.target.closest("[data-k]");if(!b)return;uno($("#dsp"),b);sel=b.dataset.k;};
  $("#dzo").onclick=e=>{const b=e.target.closest(".chip");if(!b)return;uno($("#dza"),null);uno($("#dzo"),b);
    if(b.dataset.gps){punto=null;$("#dgps").textContent="Buscando tu posición…";navigator.geolocation.getCurrentPosition(p=>{punto={lat:p.coords.latitude,lon:p.coords.longitude,zona:"Mi posición"};$("#dgps").textContent="📍 Posición apuntada.";},()=>{$("#dgps").textContent="No se pudo saber dónde estás. Elige una de tus zonas.";},{enableHighAccuracy:true,timeout:15000});}
    else if(b.dataset.mapa){openPicker((lat,lon)=>{punto={lat,lon,zona:"Punto del mapa"};$("#dgps").textContent="📍 Punto del mapa apuntado.";},{});}
    else{const s=sitios[+b.dataset.i];punto={lat:s.lat,lon:s.lon,zona:nombreDe(s)};$("#dgps").textContent="";}};
  const limpia=()=>{uno($("#dzo"),null);uno($("#dza"),null);};
  $("#dza").onclick=e=>{const b=e.target.closest("[data-z]");if(!b)return;limpia();b.setAttribute("aria-pressed","true");const [n0,lat,lon,r]=ZONAS_AMPLIAS[+b.dataset.z];const n=n0.replace(/^⭐ /,"").replace(/, no sé dónde/,"");punto={lat,lon,zona:`${n} · ${r} km`};$("#dgps").textContent=`🗺️ ${n}: contará para todos los sitios de esa zona.`;};
  cajaLugar($("#dbus"),x=>{limpia();const n=x.nombre.split(",")[0];const r=Math.min(90,x.radio||0);punto={lat:x.lat,lon:x.lon,zona:r>20?`${n} · ${r} km`:n};$("#dgps").textContent=r>20?`🗺️ ${n}: contará para toda esa zona (unos ${r} km alrededor).`:"📍 "+n;},"…o escribe un pueblo, comarca o provincia");
  $("#dpeg").onclick=async()=>{try{const x=await navigator.clipboard.readText();const u=enlaceDe(x)||x.trim();if(!u){toast("No hay nada copiado");return;}$("#denl").value=u;if(/instagram/i.test(u)&&!$("#dnota").value)$("#dnota").value="Instagram";toast("Enlace pegado");}catch(e){$("#denl").focus();toast("Mantén pulsado en la casilla y elige «Pegar»");}};
  $("#dsw").onclick=()=>{const on=$("#dsw").getAttribute("aria-checked")!=="true";$("#dsw").setAttribute("aria-checked",on);const p=sh.querySelector('[data-sgp="dsg"]');if(p)p.hidden=!on;};
  sh.querySelectorAll("[data-del]").forEach(b=>b.onclick=async()=>{const {error}=await S.sb.from("rumores").delete().eq("id",b.dataset.del);if(error){toast("No se pudo quitar");return;}RUMORES=RUMORES.filter(r=>r.id!==b.dataset.del);LS.set("rumores",RUMORES);toast("Quitado");openDicen();fillPrev();});
  $("#dok").onclick=async()=>{const err=$("#derr");err.textContent="";
    if(!sel){err.textContent="Elige qué seta.";return;}if(!punto){err.textContent="Elige dónde.";return;}
    const en=enlaceDe($("#denl").value.trim())||($("#denl").value.trim()?"https://"+$("#denl").value.trim().replace(/^\/+/,""):null);const nt=[$("#dnota").value.trim(),en].filter(Boolean).join(" ");const rec={especie:sel==="Boletus (todos)"?"Boletus":sel,lat:punto.lat,lon:punto.lon,zona:punto.zona,nota:nt||null,compartir:$("#dsw").getAttribute("aria-checked")==="true"};if(noSale)rec.no_sale=true;
    const dsg=typeof subsLeer==="function"?subsLeer("dsg"):null;if(dsg&&dsg.length&&rec.compartir)rec.grupos=dsg;
    $("#dok").disabled=true;let {data,error}=await S.sb.from("rumores").insert(rec).select().single();
    if(error&&rec.grupos&&/grupos/.test(error.message||"")){delete rec.grupos;({data,error}=await S.sb.from("rumores").insert(rec).select().single());}
    $("#dok").disabled=false;
    if(error){err.textContent=/rumores|no_sale/.test(error.message||"")?"Falta un paso en la base de datos (ejecutar solicitudes.sql). Detalle: "+error.message:isNetErr(error.message||"")?"Sin conexión. Prueba cuando tengas cobertura.":"No se pudo: "+error.message;return;}
    RUMORES.push(data);LS.set("rumores",RUMORES);closeSheet();toast(noSale?"Apuntado. Esa seta bajará en esa zona":"Apuntado. Ya cuenta en «¿Toca ir?»");fillPrev();guardarAvisosCfg();};
}
/* Compartir desde Instagram (u otra app) → «Me han dicho» con el enlace ya puesto */
(()=>{const q=new URLSearchParams(location.search);if(!q.has("compartir"))return;
  const tx=[q.get("title"),q.get("text"),q.get("url")].filter(Boolean).join(" ");LS.set("compartido",{tx,at:Date.now()});
  history.replaceState(null,"",location.pathname);})();
function abrirCompartido(){const c=LS.get("compartido",null);if(!c||!S.sb||!S.miembro)return;LS.set("compartido",null);if(Date.now()-c.at>36e5)return;
  try{setTab("diario");}catch(e){}setTimeout(()=>openDicen(c.tx),400);}
const enlaceDe=s=>{const m=/https?:\/\/\S+/.exec(s||"");return m?m[0]:null;};
const notaTexto=n=>(n||"").replace(/https?:\/\/\S+/g,"").trim();
function extrasDatos(){abrirCompartido();cargarRumores();refreshHeat();if(MAPSP_PINT)MAPSP_PINT();if(MAP&&GENTE_L&&MAP.hasLayer(GENTE_L))cargarPosiciones();}
setTimeout(()=>{comprobarAvisosApp();vigilarSalida();},4000);

/* ====================== Filtro por tipo de seta (diario, grupo y mapa) ====================== */
let SPFIL=LS.get("spFil","");
function filtraSp(l){return SPFIL?l.filter(r=>SPFIL==="Boletus (todos)"?/boletus/i.test(r.especie||""):r.especie===SPFIL):l;}
/* Todas las setas que conoce la app (no solo las que ya tienes apuntadas), con cuántos registros hay de cada una */
function spOpciones(l){const n={};l.forEach(r=>{if(r.especie)n[r.especie]=(n[r.especie]||0)+1;});
  const sp=[...new Set([...Object.keys(PREV.PERFIL).filter(x=>x!=="Otra"&&x!=="Boletus (otro)"),...Object.keys(n)])].sort((a,b)=>(n[b]?1:0)-(n[a]?1:0)||a.localeCompare(b,"es"));
  const nb=Object.entries(n).filter(([k])=>/boletus/i.test(k)).reduce((s,[,v])=>s+v,0);
  const et=(x,c)=>x+(c?` (${c})`:" · sin registros");
  return [["","🍄 Todas las setas"],["Boletus (todos)",et("Boletus (todos)",nb)],...sp.map(x=>[x,et(x,n[x]||0)])];}
function spFiltroHTML(l){if(!l.length)return "";const o=spOpciones(l);if(SPFIL&&!o.some(x=>x[0]===SPFIL))o.push([SPFIL,SPFIL]);
  return `<div class="spfil"><select data-spfil aria-label="Filtrar por seta">${o.map(([k,t])=>`<option value="${esc(k)}"${k===SPFIL?" selected":""}>${esc(t)}</option>`).join("")}</select></div>`;}
function setSpFil(v){SPFIL=v;LS.set("spFil",v);render();refreshMapLayers();pintarReco();const m=document.querySelector(".mapspfil select");if(m)m.value=v;}
function bindSpFiltro(root){root.querySelectorAll("[data-spfil]").forEach(sel=>sel.onchange=()=>setSpFil(sel.value));}
let MAPSP_PINT=null;
function mapaSpFiltro(){
  const C=L.Control.extend({options:{position:"topright"},onAdd(){const d=L.DomUtil.create("div","mapspfil");L.DomEvent.disableClickPropagation(d);
    // Icono pequeño 🍄; al tocarlo se despliega la lista de setas (con punto naranja si hay una elegida)
    const pint=()=>{d.innerHTML=`<button type="button" class="mapbtn spbtn${SPFIL?" on":""}" aria-label="Elegir qué setas ver" title="Qué setas ver">🍄</button><select aria-label="Ver solo una seta" hidden>${spOpciones([...S.mine,...S.group]).map(([k,t])=>`<option value="${esc(k)}"${k===SPFIL?" selected":""}>${esc(t)}</option>`).join("")}</select>`;
      const sel=d.querySelector("select"),bt=d.querySelector("button");bt.onclick=()=>{sel.hidden=!sel.hidden;if(!sel.hidden){try{sel.showPicker();}catch(e){sel.focus();}}};
      sel.onchange=e=>{setSpFil(e.target.value);pint();};};
    pint();MAPSP_PINT=pint;return d;}});
  MAP.addControl(new C());
}
