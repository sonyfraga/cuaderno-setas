/* ====================== 📢 Alarma: que el móvil suene lo más fuerte posible ======================
   - Sonido tipo silbato/sirena entre 2,6 y 3,8 kHz (donde el altavoz del móvil da más y se oye más lejos),
     onda casi cuadrada al máximo, en bucle, con una pausa cortita para oír si te contestan.
   - Se genera en el propio móvil (no necesita cobertura ni descargar nada).
   - Va por un <audio>: sigue sonando aunque se bloquee la pantalla (se para desde la notificación o la app).
   - Pantalla parpadeando roja y blanca, vibración y, si se puede, la linterna dando destellos.
   - Si hay cobertura: enciende «que el grupo vea dónde estoy» y avisa al grupo (columna posiciones.alarma).
   Una web no puede subir el volumen del móvil: se avisa en pantalla para que lo suba ella. */
const ALARMA={on:false,audio:null,url:null,tVib:null,tFlash:null,tLuz:null,luz:null,wake:null};

function alarmaWav(){
  if(ALARMA.url)return ALARMA.url;
  const sr=44100,tono=2.3,pausa=0.35,n=Math.round(sr*(tono+pausa));
  const buf=new ArrayBuffer(44+n*2),dv=new DataView(buf);
  const str=(o,s)=>{for(let i=0;i<s.length;i++)dv.setUint8(o+i,s.charCodeAt(i));};
  str(0,"RIFF");dv.setUint32(4,36+n*2,true);str(8,"WAVE");str(12,"fmt ");dv.setUint32(16,16,true);dv.setUint16(20,1,true);dv.setUint16(22,1,true);
  dv.setUint32(24,sr,true);dv.setUint32(28,sr*2,true);dv.setUint16(32,2,true);dv.setUint16(34,16,true);str(36,"data");dv.setUint32(40,n*2,true);
  let fase=0;const nt=Math.round(sr*tono),rampa=Math.round(sr*0.01);
  for(let i=0;i<n;i++){
    let v=0;
    if(i<nt){
      const t=i/sr;
      // Trino como un silbato de árbitro: sube y baja 7 veces por segundo entre 2,6 y 3,8 kHz
      const f=3200+600*Math.sin(2*Math.PI*7*t);
      fase+=2*Math.PI*f/sr;
      v=Math.tanh(5*Math.sin(fase))/Math.tanh(5);           // casi cuadrada: lo más fuerte sin romper el sonido
      const env=Math.min(1,i/rampa,(nt-i)/rampa);            // sin chasquidos al empezar/terminar
      v*=env*0.98;
    }
    dv.setInt16(44+i*2,Math.round(v*32767),true);
  }
  ALARMA.url=URL.createObjectURL(new Blob([buf],{type:"audio/wav"}));
  return ALARMA.url;
}

async function alarmaEmpezar(){
  if(ALARMA.on)return;
  ALARMA.on=true;LS.set("alarma_on",Date.now());
  // 1) Sonido
  try{
    const a=new Audio(alarmaWav());a.loop=true;a.volume=1;a.setAttribute("playsinline","");
    ALARMA.audio=a;await a.play();
  }catch(e){toast("No ha podido sonar. Toca otra vez el botón grande.",4000);}
  if("mediaSession" in navigator){try{
    navigator.mediaSession.metadata=new MediaMetadata({title:"📢 Alarma sonando",artist:"Cuaderno de Setas",artwork:[{src:"icons/icon-192.png",sizes:"192x192",type:"image/png"}]});
    navigator.mediaSession.setActionHandler("pause",()=>alarmaParar());
    navigator.mediaSession.setActionHandler("stop",()=>alarmaParar());
  }catch(e){}}
  // 2) Pantalla
  alarmaPantalla();
  // 3) Vibración (solo mientras la pantalla está encendida: lo decide el móvil)
  const vib=()=>{try{navigator.vibrate&&navigator.vibrate([700,200,700,200,700,400]);}catch(e){}};
  vib();ALARMA.tVib=setInterval(vib,3000);
  try{if("wakeLock" in navigator)ALARMA.wake=await navigator.wakeLock.request("screen");}catch(e){}
  // 4) Linterna con destellos (si el móvil deja)
  alarmaLinterna();
  // 5) Avisar al grupo con mi posición
  alarmaAvisarGrupo(true);
}

function alarmaParar(){
  if(!ALARMA.on)return;
  ALARMA.on=false;LS.set("alarma_on",null);
  try{if(ALARMA.audio){ALARMA.audio.pause();ALARMA.audio.src="";}}catch(e){}ALARMA.audio=null;
  if("mediaSession" in navigator){try{navigator.mediaSession.metadata=null;navigator.mediaSession.setActionHandler("pause",null);navigator.mediaSession.setActionHandler("stop",null);}catch(e){}}
  clearInterval(ALARMA.tVib);clearInterval(ALARMA.tFlash);clearInterval(ALARMA.tLuz);ALARMA.tVib=ALARMA.tFlash=ALARMA.tLuz=null;
  try{navigator.vibrate&&navigator.vibrate(0);}catch(e){}
  if(ALARMA.luz){try{ALARMA.luz.getTracks().forEach(t=>t.stop());}catch(e){}ALARMA.luz=null;}
  if(ALARMA.wake){ALARMA.wake.release().catch(()=>{});ALARMA.wake=null;}
  const o=document.getElementById("alarmaOv");if(o)o.remove();
  alarmaAvisarGrupo(false);
  toast("Alarma parada",2500);
}

function alarmaPantalla(){
  let o=document.getElementById("alarmaOv");if(o)o.remove();
  o=document.createElement("div");o.id="alarmaOv";o.className="alarma-ov";o.setAttribute("role","alertdialog");o.setAttribute("aria-label","Alarma sonando");
  o.innerHTML=`<div class="al-t">📢 ALARMA</div>
    <div class="al-vol">🔊 <b>Sube el volumen a tope</b><br>con el botón de <b>subir volumen</b> del lateral del móvil, ahora que está sonando.</div>
    <div class="al-h">Sigue sonando aunque bloquees el móvil.<br>Levanta el móvil por encima de la cabeza, con el altavoz (abajo) hacia donde crees que están.</div>
    <div class="al-g" id="alarmaGrupo"></div>
    <button class="al-stop" type="button">■ PARAR</button>`;
  document.body.appendChild(o);
  o.querySelector(".al-stop").onclick=e=>{e.stopPropagation();alarmaParar();};
  let blanco=false;ALARMA.tFlash=setInterval(()=>{blanco=!blanco;o.classList.toggle("bl",blanco);},450);
  alarmaGrupoTxt();
}

async function alarmaLinterna(){
  try{
    if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)return;
    const st=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:"environment"}}});
    if(!ALARMA.on){st.getTracks().forEach(t=>t.stop());return;}
    const tr=st.getVideoTracks()[0];const cap=tr.getCapabilities?tr.getCapabilities():{};
    if(!cap.torch){st.getTracks().forEach(t=>t.stop());return;}
    ALARMA.luz=st;let on=false;
    ALARMA.tLuz=setInterval(()=>{on=!on;tr.applyConstraints({advanced:[{torch:on}]}).catch(()=>{});},500);
  }catch(e){}
}

/* ---------- Avisar al grupo ---------- */
function alarmaGrupoTxt(t){
  const g=document.getElementById("alarmaGrupo");if(!g)return;
  if(t){g.innerHTML=t;return;}
  if(!S.me){g.innerHTML="";return;}
  g.innerHTML=navigator.onLine?"📡 Avisando al grupo con tu posición…":"📵 Sin cobertura: el aviso al grupo se enviará solo en cuanto haya un poco de señal.";
}
async function alarmaAvisarGrupo(on){
  if(typeof COMP==="undefined"||!S.me)return;
  COMP.alarma=on?new Date().toISOString():null;LS.set("comp_alarma",COMP.alarma);
  if(on&&!COMP.on)compActivar(true);
  if(on&&!COMP.pos&&LASTPOS)COMP.pos=[LASTPOS.ll[0],LASTPOS.ll[1],Math.round(LASTPOS.acc||50),Date.now()];
  COMP.enviado=0;
  if(COMP.on){await compSubir();
    if(on)alarmaGrupoTxt(COMP.enviado&&!COMP.ultErr?(COMP.acol===false?"📡 El grupo ya ve dónde estás (en 🛟 Salida y compañeros).":"📡 Aviso enviado al grupo con tu posición. Ven dónde estás en 🛟 Salida y compañeros."):undefined);}
}
// Reintenta el aviso cuando vuelve la señal
window.addEventListener("online",()=>{if(ALARMA.on)alarmaAvisarGrupo(true);});

/* ---------- Si otro del grupo pulsa la alarma ---------- */
function alarmaDeOtros(){
  if(typeof COMP==="undefined")return;
  const vistos=LS.get("alarma_vistas",{});const ahora=Date.now();
  const p=compOtros().find(p=>p.alarma&&ahora-new Date(p.alarma).getTime()<60*6e4&&vistos[p.user_id]!==p.alarma);
  if(!p||document.getElementById("alarmaOtro"))return;
  vistos[p.user_id]=p.alarma;LS.set("alarma_vistas",vistos);
  const mio=compMiPos(),ll=[p.lat,p.lon],nom=compNombre(p);
  const donde=mio?`Está a <b>${fmtDist(dist(mio,ll))}</b>, hacia el <b>${compDirTxt(mio,ll)}</b> (posición de ${compHace(p.t)}).`:`Posición de ${compHace(p.t)}.`;
  const o=document.createElement("div");o.id="alarmaOtro";o.className="alarma-otro";o.setAttribute("role","alertdialog");
  o.innerHTML=`<div class="ao-c"><div class="ao-t">🆘 ${esc(nom)} ha pulsado la alarma</div><p>${donde}</p>
    <button class="btn primary" data-ir>🧭 Ir hacia ${esc(nom.split(/\s+/)[0])}</button><button class="btn" data-x>Cerrar</button></div>`;
  document.body.appendChild(o);
  try{navigator.vibrate&&navigator.vibrate([500,200,500,200,500]);}catch(e){}
  o.querySelector("[data-ir]").onclick=()=>{o.remove();compIrHacia(p.user_id);};
  o.querySelector("[data-x]").onclick=()=>o.remove();
  if(document.visibilityState!=="visible"&&"Notification" in window&&Notification.permission==="granted")
    navigator.serviceWorker.ready.then(r=>r.showNotification(`🆘 ${nom} ha pulsado la alarma`,{body:"Abre la app para ver dónde está",tag:"alarma-"+p.user_id,icon:"icons/icon-192.png",vibrate:[500,200,500]})).catch(()=>{});
}
// Cada vez que llegan las posiciones del grupo, mira si alguien ha pulsado la alarma
if(typeof compBajar==="function"){const _alCB=compBajar;compBajar=async function(){const r=await _alCB.apply(this,arguments);if(r)alarmaDeOtros();return r;};}

/* ---------- Botones para encenderla ---------- */
function alarmaBoton(){return `<button class="btn alarma-btn" type="button" data-alarma>📢 ALARMA · que suene muy fuerte</button>`;}
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-alarma]");if(!b)return;e.preventDefault();e.stopPropagation();alarmaEmpezar();},true);
// Botón rojo en el mapa (debajo del de compañeros)
function alarmaMapInit(){
  if(typeof MAP==="undefined"||!MAP||alarmaMapInit._ok)return;alarmaMapInit._ok=1;
  const C=L.Control.extend({options:{position:"topleft"},onAdd(){const b=L.DomUtil.create("button","mapbtn alarmabtn");b.title="Alarma: que el móvil suene muy fuerte";b.setAttribute("aria-label","Alarma");b.textContent="📢";
    L.DomEvent.on(b,"click",e=>{L.DomEvent.stop(e);alarmaEmpezar();});return b;}});
  MAP.addControl(new C());
}
if(typeof extrasMapInit==="function"){const _alEMI=extrasMapInit;extrasMapInit=function(){_alEMI.apply(this,arguments);alarmaMapInit();};}
alarmaMapInit();
// En «Salida y compañeros», arriba del todo
if(typeof compPintaPanel==="function"){const _alPP=compPintaPanel;compPintaPanel=function(){_alPP.apply(this,arguments);
  const el=document.getElementById("compPanel");if(el&&!el.querySelector("[data-alarma]"))el.insertAdjacentHTML("afterbegin",alarmaBoton()+`<p class="h" style="margin:-4px 0 12px">Si te pierdes: el móvil pita como un silbato, la pantalla parpadea y el grupo ve dónde estás.</p>`);};}
// En «Lo mío», junto a los iconos grandes
if(typeof extrasAccesos==="function"){const _alEA=extrasAccesos;extrasAccesos=function(){return _alEA.apply(this,arguments).replace('<div id="prev"></div>',alarmaBoton()+'<div id="prev"></div>');};}
// Si se cerró la app con la alarma puesta, no vuelve a sonar sola
LS.set("alarma_on",null);
