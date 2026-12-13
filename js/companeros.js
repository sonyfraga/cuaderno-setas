/* ====================== Compañeros: dónde está cada uno del grupo ======================
   - Cada uno decide si comparte (interruptor). Se apaga solo a las 12 horas.
   - Con cobertura: envía su posición cada 30 s y trae la de los demás.
   - Sin cobertura: el GPS sigue funcionando. Guarda sus pasos en el móvil y los envía en cuanto haya
     un poco de señal. De los demás se queda con el último punto conocido (con la hora).
   - «Ir hacia»: flecha con brújula, distancia y dirección. Funciona sin cobertura (solo usa el GPS).
   - Tabla posiciones (+ columnas bateria y rastro de supabase/subgrupos.sql; si aún no existen, funciona sin ellas). */
const COMP={on:LS.get("comp_on",null),cola:LS.get("comp_cola",[]),pos:null,lista:LS.get("comp_lista",[]),listaHora:LS.get("comp_listaHora",0),
  enviado:LS.get("comp_enviado",0),alarma:LS.get("comp_alarma",null),watch:null,tSub:null,tBaj:null,cols:true,bat:null,ultErr:""};
const COMP_HORAS=12,COMP_RASTRO_H=4;
const compAhora=()=>Date.now();
function compHace(t){const m=Math.round((compAhora()-t)/6e4);if(m<1)return "ahora mismo";if(m<60)return `hace ${m} min`;const h=Math.floor(m/60);return `hace ${h} h${m%60?" "+(m%60)+" min":""}`;}
function compMiPos(){if(COMP.pos)return [COMP.pos[0],COMP.pos[1]];if(LASTPOS)return LASTPOS.ll;return null;}
function compDirTxt(a,b){return RUMBOS[Math.round(rumbo(a,b)/45)%8];}
function compNombre(p){return (p&&p.autor)||"Compañero";}
function compOtros(){return (COMP.lista||[]).filter(p=>p.user_id!==S.me);}

/* ---------- Encender / apagar ---------- */
function compActivar(silencio){
  if(!navigator.geolocation){toast("Este móvil no da la ubicación");return;}
  if(!COMP.on){COMP.on={desde:compAhora()};LS.set("comp_on",COMP.on);}
  compArrancar();
  if(MAP&&GENTE_L&&!MAP.hasLayer(GENTE_L))GENTE_L.addTo(MAP);
  if(!silencio)toast("Compartiendo tu ubicación con el grupo",3000);
}
async function compDesactivar(silencio){
  COMP.on=null;LS.set("comp_on",null);
  if(COMP.watch!=null){navigator.geolocation.clearWatch(COMP.watch);COMP.watch=null;}
  clearInterval(COMP.tSub);COMP.tSub=null;COMP.cola=[];LS.set("comp_cola",[]);
  try{if(S.sb&&S.me&&navigator.onLine)await S.sb.from("posiciones").update({activo:false}).eq("user_id",S.me);}catch(e){}
  if(!silencio)toast("Ya no compartes tu ubicación");
  compPintaPanel();
}
function compArrancar(){
  if(!COMP.on)return;
  if(compAhora()-COMP.on.desde>COMP_HORAS*36e5){compDesactivar(true);return;}
  if(COMP.watch==null)COMP.watch=navigator.geolocation.watchPosition(compFix,()=>{},{enableHighAccuracy:true,maximumAge:10000,timeout:60000});
  if(!COMP.tSub){COMP.tSub=setInterval(()=>{if(COMP.on&&compAhora()-COMP.on.desde>COMP_HORAS*36e5){compDesactivar(true);return;}compSubir();},30000);}
  compBajarCada();
}
function compFix(p){
  const c=p.coords;if(c.accuracy>150)return;
  const pt=[+c.latitude.toFixed(6),+c.longitude.toFixed(6),Math.round(c.accuracy),compAhora()];COMP.pos=pt;
  if(typeof LASTPOS!=="undefined"&&!(RUTA&&RUTA.activa))LASTPOS={ll:[pt[0],pt[1]],acc:c.accuracy};
  // Rastro: un punto cada 25 m o cada 2 min
  const u=COMP.cola[COMP.cola.length-1];
  if(!u||dist([u[0],u[1]],pt)>=25||pt[3]-u[2]*6e4>=12e4){
    COMP.cola.push([pt[0],pt[1],Math.round(pt[3]/6e4)]);
    const lim=Math.round((compAhora()-COMP_RASTRO_H*36e5)/6e4);COMP.cola=COMP.cola.filter(q=>q[2]>=lim).slice(-300);LS.set("comp_cola",COMP.cola);
  }
  if(!COMP.enviado||compAhora()-COMP.enviado>25000)compSubir();
}
async function compBateria(){try{if(navigator.getBattery){const b=await navigator.getBattery();COMP.bat=Math.round(b.level*100);}}catch(e){}}

/* ---------- Enviar mi posición (si hay cobertura) ---------- */
async function compSubir(){
  if(!COMP.on||!COMP.pos||COMP.subiendo)return;
  if(!navigator.onLine||!S.sb||!S.me){compPintaEstado();return;}
  COMP.subiendo=true;await compBateria();
  const p=COMP.pos;
  const fila={user_id:S.me,lat:p[0],lon:p[1],precision:p[2],actualizado:new Date(p[3]).toISOString(),activo:true,
    vuelta:(typeof SEG!=="undefined"&&SEG&&SEG.vuelta)?new Date(SEG.vuelta).toISOString():null};
  if(COMP.cols){fila.bateria=COMP.bat;fila.rastro=COMP.cola.slice(-150);}
  if(COMP.acol!==false)fila.alarma=COMP.alarma||null;
  if(COMP.gcol!==false)fila.grupos=(LS.get("comp_grupos",[])||[]).length?LS.get("comp_grupos",[]):null;
  try{
    let {error}=await withTimeout(S.sb.from("posiciones").upsert(fila),15000);
    if(error&&"alarma" in fila&&/alarma/i.test(error.message||"")){COMP.acol=false;delete fila.alarma;({error}=await withTimeout(S.sb.from("posiciones").upsert(fila),15000));}
    if(error&&"grupos" in fila&&/grupos/i.test(error.message||"")){COMP.gcol=false;delete fila.grupos;({error}=await withTimeout(S.sb.from("posiciones").upsert(fila),15000));}
    if(error&&COMP.cols&&/bateria|rastro|column/i.test(error.message||"")){COMP.cols=false;delete fila.bateria;delete fila.rastro;({error}=await withTimeout(S.sb.from("posiciones").upsert(fila),15000));}
    if(error)throw error;
    COMP.enviado=compAhora();LS.set("comp_enviado",COMP.enviado);COMP.ultErr="";
  }catch(e){COMP.ultErr="sin señal";}
  COMP.subiendo=false;compPintaEstado();
}

/* ---------- Traer a los demás ---------- */
async function compBajar(){
  if(!S.sb||!navigator.onLine)return false;
  try{const {data,error}=await withTimeout(S.sb.from("posiciones_grupo").select("*"),15000);if(error)throw error;
    COMP.lista=(data||[]).map(p=>({...p,t:new Date(p.actualizado).getTime()}));COMP.listaHora=compAhora();
    LS.set("comp_lista",COMP.lista);LS.set("comp_listaHora",COMP.listaHora);
    compPintaMapa();compPintaPanel();compIrActualiza();return true;}catch(e){return false;}
}
function compBajarCada(){
  if(COMP.tBaj)return;
  COMP.tBaj=setInterval(()=>{const panel=document.getElementById("compPanel"),ir=document.getElementById("irhacia");
    const mapaOn=typeof MAP!=="undefined"&&MAP&&GENTE_L&&MAP.hasLayer(GENTE_L);
    if(COMP.on||panel||ir||mapaOn)compBajar();else{clearInterval(COMP.tBaj);COMP.tBaj=null;}},30000);
}
// Reemplaza la versión de extras.js (capa «Compañeros» del mapa)
cargarPosiciones=async function(){compPintaMapa();if(await compBajar())return;compBajarCada();};
function compPintaMapa(){
  if(typeof MAP==="undefined"||!MAP||!GENTE_L)return;GENTE_L.clearLayers();
  const mio=compMiPos();
  compOtros().forEach(p=>{
    const viejo=compAhora()-p.t>15*6e4;
    if(Array.isArray(p.rastro)&&p.rastro.length>1)L.polyline(p.rastro.map(q=>[q[0],q[1]]),{color:"#7b3fa0",weight:3,opacity:.55,dashArray:"4 6"}).addTo(GENTE_L);
    const div=document.createElement("div");div.className="pop";
    div.innerHTML=`<b>${esc(compNombre(p))}</b><br>Estaba aquí ${compHace(p.t)}${p.bateria!=null?`<br>🔋 ${p.bateria} %`:""}${mio?`<br>A ${fmtDist(dist(mio,[p.lat,p.lon]))} de ti, hacia el ${compDirTxt(mio,[p.lat,p.lon])}`:""}${p.vuelta?`<br>Vuelta prevista: ${hhmm(new Date(p.vuelta))}`:""}<br><button class="btn small primary" style="margin-top:6px">🧭 Ir hacia ${esc(compNombre(p))}</button>`;
    div.querySelector("button").onclick=()=>{MAP.closePopup();compIrHacia(p.user_id);};
    L.marker([p.lat,p.lon],{icon:L.divIcon({className:"",html:`<div class="personpin${viejo?" viejo":""}">${initials(p.autor)}</div><div class="personlbl">${esc(compNombre(p).split(/\s+/)[0])} · ${compHace(p.t).replace("hace ","")}</div>`,iconSize:[30,30],iconAnchor:[15,15]})})
      .bindPopup(div).addTo(GENTE_L);
  });
}

/* ---------- Panel «Compañeros» ---------- */
function compEstadoTxt(){
  if(!COMP.on)return "";
  if(!COMP.pos)return `<p class="compest">🛰️ Buscando tu posición… (sal a un claro si tarda)</p>`;
  if(!navigator.onLine||COMP.ultErr)return `<p class="compest off">📵 <b>Sin cobertura.</b> Sigo guardando por dónde vas (${COMP.cola.length} puntos). Se enviará solo en cuanto haya un poco de señal.${COMP.enviado?` Lo último que vio el grupo es de ${compHace(COMP.enviado)}.`:""}</p>`;
  return `<p class="compest ok">📡 El grupo te ve. Enviado ${compHace(COMP.enviado||compAhora())}.</p>`;
}
function compPintaEstado(){const e=document.getElementById("compEst");if(e)e.innerHTML=compEstadoTxt();}
function openCompaneros(){
  const sh=$("#sheet");
  sh.innerHTML=`<header><div class="wrap"><button class="btn ghost" data-close>← Volver</button><h2>🛟 Salida y compañeros</h2></div></header>
  <div class="wrap det"><div id="compPanel"></div><div id="compSal"></div></div>`;
  sh.hidden=false;sh.scrollTop=0;sh.querySelector("[data-close]").onclick=closeSheet;
  compPintaPanel();compPintaSalida();compBajar();compBajarCada();
}
function compPintaPanel(){
  const el=document.getElementById("compPanel");if(!el)return;
  const mio=compMiPos(),otros=compOtros().sort((a,b)=>b.t-a.t),off=!navigator.onLine;
  el.innerHTML=`
    <button class="switch" id="compSw" role="switch" aria-checked="${COMP.on?"true":"false"}"><span class="k"></span><span class="tx"><b>Que el grupo vea dónde estoy</b>Solo lo ve vuestro grupo. Se apaga solo a las ${COMP_HORAS} horas o cuando tú quieras.</span></button>
    ${typeof subsPicker==="function"?subsPicker("compsg",LS.get("comp_grupos",[]),"¿Quién puede ver dónde estoy?"):""}
    <div id="compEst">${compEstadoTxt()}</div>
    ${COMP.on?`<button class="btn" id="compBol" style="width:100%;margin:4px 0 12px">🌙 Modo bolsillo (para guardar el móvil y que siga enviando)</button>`:""}
    <h3 class="comph">Dónde están los demás</h3>
    ${off&&COMP.listaHora?`<p class="h">Sin cobertura ahora. Esto es lo último que se supo (a las ${hhmm(new Date(COMP.listaHora))}).</p>`:""}
    ${otros.length?otros.map(p=>{const ll=[p.lat,p.lon];return `<div class="compcard">
      <div class="personpin${compAhora()-p.t>15*6e4?" viejo":""}">${initials(p.autor)}</div>
      <div class="cc-tx"><b>${esc(compNombre(p))}</b><span>${compHace(p.t)}${p.bateria!=null?` · 🔋 ${p.bateria} %`:""}</span>${mio?`<span class="cc-d">A ${fmtDist(dist(mio,ll))}, hacia el ${compDirTxt(mio,ll)}</span>`:""}</div>
      <div class="cc-b"><button class="btn small primary" data-ir="${esc(p.user_id)}">🧭 Ir</button><button class="btn small" data-ver="${esc(p.user_id)}">🗺️ Mapa</button></div></div>`;}).join("")
      :`<p class="h">${COMP.listaHora?"Ahora mismo nadie más del grupo está compartiendo su ubicación. Pídeles que entren aquí y enciendan el interruptor.":(off?"Sin cobertura y todavía no se había descargado nada.":"Cargando…")}</p>`}
`;
  const csg=el.querySelector('[data-sgp="compsg"]');if(csg)csg.addEventListener("subs",()=>{LS.set("comp_grupos",subsLeer("compsg")||[]);if(COMP.on){COMP.enviado=0;compSubir();}});
  el.querySelector("#compSw").onclick=()=>{if(COMP.on)compDesactivar();else{compActivar();compPintaPanel();}};
  const bol=el.querySelector("#compBol");if(bol)bol.onclick=()=>{closeSheet();modoBolsillo();};
  el.querySelectorAll("[data-ir]").forEach(b=>b.onclick=()=>compIrHacia(b.dataset.ir));
  el.querySelectorAll("[data-ver]").forEach(b=>b.onclick=()=>{const p=COMP.lista.find(x=>x.user_id===b.dataset.ver);if(!p)return;closeSheet();setTab("mapa");
    setTimeout(()=>{if(!MAP)return;if(GENTE_L&&!MAP.hasLayer(GENTE_L))GENTE_L.addTo(MAP);compPintaMapa();MAP.setView([p.lat,p.lon],Math.max(MAP.getZoom(),15));},200);});
}


/* ---------- Salida segura (en la misma pantalla) ---------- */
async function compPintaSalida(){
  const el=document.getElementById("compSal");if(!el)return;
  const mio=compMiPos()||(MAP?[MAP.getCenter().lat,MAP.getCenter().lng]:[42.6,-0.3]);
  const ps=puestaSol(mio[0],mio[1]);let bat=null;try{if(navigator.getBattery){const b=await navigator.getBattery();bat=Math.round(b.level*100);}}catch(e){}
  const quedan=ps?Math.round((ps-Date.now())/6e4):null;
  el.innerHTML=`<h3 class="comph">🛟 Salida segura</h3>
    <div class="facts"><div><span>Puesta de sol</span><b>${ps?hhmm(ps):"—"}</b></div><div><span>Luz que queda</span><b>${quedan==null?"—":quedan<=0?"Ya es de noche":quedan<60?quedan+" min":Math.floor(quedan/60)+" h "+(quedan%60)+" min"}</b></div><div><span>Batería</span><b>${bat==null?"—":bat+" %"}</b></div></div>
    ${bat!=null&&bat<30?`<p class="notice">Batería baja. Pon el modo ahorro y guarda el móvil en un bolsillo interior: con frío se descarga antes.</p>`:""}
    <label class="f">¿A qué hora pensáis volver al coche?<input type="time" id="sghora" value="${SEG&&SEG.vuelta?hhmm(new Date(SEG.vuelta)):""}"></label>
    <div class="btns"><button class="btn primary" id="sgok">${SEG?"Guardar la hora":"▶ Empezar salida"}</button>${SEG?'<button class="btn" id="sgfin">He vuelto 👍</button>':""}</div>
    <p class="h">${SEG?"Salida en marcha.":"Al empezar la salida, el grupo te ve en el mapa."} Mientras la app esté abierta te avisa una hora antes de que anochezca, si la batería baja del 20 % y si pasa vuestra hora de vuelta.</p>
    <button class="btn orange" id="sgsend" style="width:100%">📤 Enviar mi ubicación (WhatsApp, SMS…)</button>
    <p class="h">En caso de emergencia llama al <b>112</b>. La app <b>My112</b> envía tu posición exacta.</p>
    <details class="compinfo"><summary>❓ ¿Y si no hay cobertura?</summary>
      <p>Sin señal ningún móvil puede enviar su ubicación por internet. Lo que hace la app:</p>
      <ul><li>Tu GPS <b>sí</b> funciona sin cobertura: sigue apuntando por dónde vas.</li>
      <li>En cuanto pilles <b>un poco de señal</b> (aunque sea un momento, al subir a un alto), envía tu posición y el camino que has hecho.</li>
      <li>De los demás ves <b>su último punto y a qué hora</b>. La flecha «Ir» te lleva hasta ese punto sin cobertura.</li>
      <li>Para que siga enviando, deja la app abierta (con el <b>modo bolsillo</b> la pantalla se queda negra y gasta poco). Si bloqueas el móvil o abres otra app, el envío se para hasta que vuelvas.</li></ul>
      <p>Consejo: quedad antes en un punto de reunión (por ejemplo, el coche) y una hora para volver.</p>
    </details>`;
  el.querySelector("#sgok").onclick=()=>{const h=el.querySelector("#sghora").value;let vuelta=null;if(h){const [a,b]=h.split(":").map(Number);const d=new Date();d.setHours(a,b,0,0);if(d<Date.now()-36e5)d.setDate(d.getDate()+1);vuelta=d.getTime();}
    SEG={inicio:SEG?SEG.inicio:Date.now(),vuelta,compartir:true,avisos:SEG&&SEG.avisos||{}};LS.set("salida",SEG);
    if("Notification" in window&&Notification.permission==="default")Notification.requestPermission();
    if(!COMP.on)compActivar(true);vigilarSalida();toast("Salida en marcha. El grupo te ve. ¡Buena recogida!",3500);compPintaPanel();compPintaSalida();};
  const fin=el.querySelector("#sgfin");if(fin)fin.onclick=async()=>{SEG=null;LS.set("salida",null);vigilarSalida();await compDesactivar(true);toast("Salida terminada. Ya no compartes tu ubicación");compPintaPanel();compPintaSalida();};
  el.querySelector("#sgsend").onclick=async()=>{let p=null;try{p=await posActual();}catch(e){}if(!p&&COMP.pos)p=COMP.pos;if(!p){toast("No hay GPS ahora mismo");return;}
    const txt=`Estoy aquí: https://maps.google.com/?q=${p[0].toFixed(5)},${p[1].toFixed(5)} (precisión ${Math.round(p[2]||0)} m, ${hhmm(new Date())})`;
    if(navigator.share){try{await navigator.share({text:txt});}catch(e){}}else{location.href="sms:?body="+encodeURIComponent(txt);}};
}
// La antigua pantalla de «Salida segura» abre esta
openSalida=openCompaneros;

/* ---------- «Ir hacia»: flecha, distancia y dirección (sin cobertura también) ---------- */
let IR=null;
function compIrHacia(uid){
  const p=COMP.lista.find(x=>x.user_id===uid);if(!p){toast("No se sabe dónde está");return;}
  if(IR)IR.cerrar();
  const o=document.createElement("div");o.id="irhacia";o.className="irhacia";
  o.innerHTML=`<button class="btn ghost ir-x" aria-label="Cerrar">✕ Cerrar</button>
    <div class="ir-n">Hacia <b></b></div>
    <div class="ir-rosa"><svg class="ir-flecha" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 6 L84 88 L50 70 L16 88 Z" fill="#ffd166" stroke="#fff" stroke-width="3" stroke-linejoin="round"/></svg></div>
    <div class="ir-d">—</div><div class="ir-r"></div><div class="ir-h"></div><div class="ir-c"></div>`;
  document.body.appendChild(o);
  const $o=s=>o.querySelector(s);
  IR={uid,p,yo:compMiPos(),acc:null,rumboMovil:null,watch:null,
    cerrar(){if(IR.watch!=null)navigator.geolocation.clearWatch(IR.watch);window.removeEventListener("deviceorientationabsolute",ori,true);window.removeEventListener("deviceorientation",ori,true);o.remove();IR=null;}};
  o._cerrar=()=>IR&&IR.cerrar();
  $o(".ir-x").onclick=()=>IR.cerrar();
  const pinta=()=>{if(!IR)return;const t=[IR.p.lat,IR.p.lon];$o(".ir-n b").textContent=compNombre(IR.p);
    $o(".ir-h").textContent=`Su último punto es de ${compHace(IR.p.t)}${navigator.onLine?"":" (sin cobertura: no se puede actualizar)"}`;
    if(!IR.yo){$o(".ir-d").textContent="Buscando tu GPS…";$o(".ir-r").textContent="";return;}
    const d=dist(IR.yo,t),r=rumbo(IR.yo,t);
    $o(".ir-d").textContent=d<25?"¡Estás al lado!":fmtDist(d);
    $o(".ir-r").textContent=d<25?"Mira a tu alrededor o llama en voz alta":`Hacia el ${RUMBOS[Math.round(r/45)%8]}`;
    const gira=IR.rumboMovil==null?r:r-IR.rumboMovil;$o(".ir-flecha").style.transform=`rotate(${gira}deg)`;
    $o(".ir-c").textContent=IR.rumboMovil==null?"Sin brújula: la flecha marca como en un mapa (el norte arriba). Mueve el móvil haciendo un 8 si no gira.":"Pon el móvil plano y sigue la flecha.";};
  IR.pinta=pinta;
  // Brújula del móvil
  function ori(e){let h=null;if(e.webkitCompassHeading!=null)h=e.webkitCompassHeading;else if((e.absolute||e.type==="deviceorientationabsolute")&&e.alpha!=null)h=360-e.alpha;
    if(h==null)return;const so=(screen.orientation&&screen.orientation.angle)||0;h=(h+so)%360;
    if(IR){IR.rumboMovil=IR.rumboMovil==null?h:IR.rumboMovil+((((h-IR.rumboMovil)%360)+540)%360-180)*.3;pinta();}}
  if("ondeviceorientationabsolute" in window)window.addEventListener("deviceorientationabsolute",ori,true);else window.addEventListener("deviceorientation",ori,true);
  IR.watch=navigator.geolocation.watchPosition(x=>{if(!IR)return;IR.yo=[x.coords.latitude,x.coords.longitude];IR.acc=x.coords.accuracy;pinta();},()=>{},{enableHighAccuracy:true,maximumAge:5000,timeout:60000});
  pinta();compBajar();compBajarCada();
}
function compIrActualiza(){if(!IR)return;const p=COMP.lista.find(x=>x.user_id===IR.uid);if(p)IR.p=p;IR.pinta();}

/* ---------- Mapa: botón 👥 ---------- */
function compMapInit(){
  if(!MAP||compMapInit._ok)return;compMapInit._ok=1;
  const C=L.Control.extend({options:{position:"topleft"},onAdd(){const b=L.DomUtil.create("button","mapbtn compbtn");b.title="Salida y compañeros";b.setAttribute("aria-label","Salida y compañeros");b.textContent="👥";
    L.DomEvent.on(b,"click",e=>{L.DomEvent.stop(e);openCompaneros();});return b;}});
  MAP.addControl(new C());
  if(COMP.on&&GENTE_L&&!MAP.hasLayer(GENTE_L))GENTE_L.addTo(MAP);
  compPintaMapa();
}
const _compEMI=extrasMapInit;extrasMapInit=function(){_compEMI.apply(this,arguments);compMapInit();};
if(typeof MAP!=="undefined"&&MAP&&GENTE_L)compMapInit();

/* ---------- La «Salida segura» usa lo mismo ---------- */
subirPosicion=async function(){if(typeof SEG!=="undefined"&&SEG&&SEG.compartir&&!COMP.on)compActivar(true);else compSubir();};
borrarPosicion=async function(){if(COMP.on)await compDesactivar(true);};

/* ---------- Al volver la cobertura o volver a la app ---------- */
window.addEventListener("online",()=>{compSubir();compBajar();compPintaEstado();});
window.addEventListener("offline",()=>{compPintaEstado();compPintaPanel();});
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible"&&COMP.on){compArrancar();setTimeout(compSubir,1500);}});
setInterval(()=>{compPintaEstado();},20000);
if(COMP.on)setTimeout(compArrancar,3000);
// Texto del modo bolsillo
function compBolsilloTxt(){
  let t=!navigator.onLine||COMP.ultErr?"📵 Sin cobertura · guardando tus pasos":`📡 El grupo te ve (${compHace(COMP.enviado||compAhora())})`;
  const mio=compMiPos();const o=compOtros();
  if(mio&&o.length){const p=o.map(p=>({p,d:dist(mio,[p.lat,p.lon])})).sort((a,b)=>a.d-b.d)[0];
    t+=`<br>${esc(compNombre(p.p).split(/\s+/)[0])} a ${fmtDist(p.d)} hacia el ${compDirTxt(mio,[p.p.lat,p.p.lon])} (${compHace(p.p.t)})`;}
  return t;
}
