"use strict";
/* Cuaderno de Setas: diario de setas del grupo (PWA + Supabase + mapas del IGN) */

/* ---------- Datos de referencia ---------- */
const ESPECIES = ["Boletus edulis","Boletus pinophilus (pinícola)","Boletus aereus (negro)","Boletus reticulatus (de verano)","Butyriboletus regius (real)","Boletus (otro)","Trompeta amarilla","Seta de cardo","Rebozuelo","Marzuelo","Trompeta de la muerte","Robellón (níscalo)","Colmenilla","Senderuela","Lengua de vaca","Seta de chopo","Negrilla (llanega negra)","Parasol","Otra"];
const SP_COLOR={"Boletus":"#8b5a2b","Boletus edulis":"#9a6a3a","Boletus pinophilus (pinícola)":"#a0462e","Boletus aereus (negro)":"#3e2a1e","Boletus reticulatus (de verano)":"#b98b55","Butyriboletus regius (real)":"#c4405a","Boletus (otro)":"#8b5a2b","Trompeta amarilla":"#e3a21a","Seta de cardo":"#bfa98a","Rebozuelo":"#f0a020","Marzuelo":"#8f7e70","Trompeta de la muerte":"#2b2b2b","Robellón (níscalo)":"#e2672b","Colmenilla":"#a5844f","Senderuela":"#d8b58a","Lengua de vaca":"#e8b36a","Seta de chopo":"#9c6b3c","Negrilla (llanega negra)":"#4a4a52","Parasol":"#c9a27a","Otra":"#7a8a7e"};
const spDot=n=>`<i style="background:${SP_COLOR[n]||"#7a8a7e"}22;color:${SP_COLOR[n]||"#7a8a7e"}">●</i>`;
const initials=n=>esc((n||"?").trim().split(/\s+/).map(w=>w[0]).slice(0,2).join("").toUpperCase());
const ZONAS = ["Pirineo aragonés","Sierra de Albarracín","Soria (pinares)","Urdiain y alrededores"];
const TERRENOS=["Pinar","Hayedo","Robledal","Encinar","Abetal","Castañar","Sabinar","Pradera / pasto","Campo de cardos","Mixto"];
const ARBOLES=["Pino silvestre","Pino negro","Pino laricio","Pino rodeno","Pino carrasco","Pino piñonero","Haya","Roble","Rebollo","Quejigo","Encina","Alcornoque","Abeto","Castaño","Abedul","Avellano","Chopo","Fresno","Acebo","Sabina","Enebro","Boj","Jara","Brezo","Cardo corredor"];
const SANIDAD=["Sanas","Algo agusanadas","Muy agusanadas","Comidas por animales","Mordidas por babosas","Pisadas o rotas","Heladas"];
const GENTE=["Zona tranquila","Rastro de gente","Ha pasado mucha gente","Hemos visto a alguien","Setas cortadas o arrancadas","Coches aparcados cerca"];
const ORIENT=["Norte","Noreste","Este","Sureste","Sur","Suroeste","Oeste","Noroeste","Llano"];
const ESTADO=["Jóvenes","En su punto","Pasadas"];
const SUELO=["Muy seco","Seco","Algo húmedo","Húmedo","Muy húmedo","Encharcado"];
const DIRS=["N","NE","E","SE","S","SO","O","NO"];

/* ---------- Utilidades ---------- */
const $=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const pad=n=>String(n).padStart(2,"0");
const localISO=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
const dayStr=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const fmtFecha=iso=>{if(!iso)return"";const d=new Date(iso);if(isNaN(d))return iso;return d.toLocaleDateString("es-ES",{day:"numeric",month:"short",year:"numeric"})+" · "+d.toLocaleTimeString("es-ES",{hour:"2-digit",minute:"2-digit"});};
const num=v=>{if(v===""||v==null)return null;const n=parseFloat(String(v).replace(",","."));return isFinite(n)?n:null;};
const uuid=()=>(crypto.randomUUID?crypto.randomUUID():"10000000-1000-4000-8000-100000000000".replace(/[018]/g,c=>(c^crypto.getRandomValues(new Uint8Array(1))[0]&15>>c/4).toString(16)));
const LS={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}}};
function toast(msg,ms=2800){const t=$("#toast");t.textContent=msg;t.hidden=false;clearTimeout(toast._t);toast._t=setTimeout(()=>t.hidden=true,ms);}
const isNetErr=e=>!navigator.onLine||/fetch|network|Load failed|timeout/i.test(String(e&&(e.message||e)));
const gmaps=(lat,lon)=>`https://www.google.com/maps?q=${lat},${lon}`;
const coordTxt=(lat,lon)=>`${(+lat).toFixed(5)}, ${(+lon).toFixed(5)}`;
function parseCoords(s){const m=/(-?\d{1,2}[.,]\d+)\s*[,; ]\s*(-?\d{1,3}[.,]\d+)/.exec(s||"");if(!m)return null;const lat=num(m[1]),lon=num(m[2]);if(lat==null||lon==null||Math.abs(lat)>90||Math.abs(lon)>180)return null;return{lat:+lat.toFixed(6),lon:+lon.toFixed(6)};}
function withTimeout(p,ms){return Promise.race([p,new Promise((_,ko)=>setTimeout(()=>ko(new Error("timeout")),ms))]);}

/* Luna */
function luna(iso){
  const d=iso?new Date(iso):new Date();const syn=29.530588853;
  let age=((d.getTime()-Date.UTC(2000,0,6,18,14))/864e5)%syn;if(age<0)age+=syn;
  const ilum=Math.round((1-Math.cos(2*Math.PI*age/syn))/2*100);
  const names=["Luna nueva","Luna creciente","Cuarto creciente","Gibosa creciente","Luna llena","Gibosa menguante","Cuarto menguante","Luna menguante"];
  return {fase:names[Math.floor((age/syn)*8+0.5)%8],ilum,edad:Math.round(age*10)/10};
}
function moonSVG(m){
  const k=m.ilum/100,waxing=m.edad<14.77,rx=Math.abs(1-2*k)*10;
  const inner=k<0.5?(waxing?0:1):(waxing?1:0);
  return `<svg viewBox="-12 -12 24 24" aria-hidden="true"><circle r="10" fill="var(--surface2)" stroke="var(--line)"/>${k>0.02?`<path d="M0,-10 A10,10 0 0 ${waxing?1:0} 0,10 A${rx},10 0 0 ${inner} 0,-10Z" fill="var(--fg)"/>`:""}</svg>`;
}

/* EXIF: GPS y fecha de una foto JPEG */
function readExif(buf){
  try{const v=new DataView(buf);if(v.getUint16(0)!==0xFFD8)return null;let o=2;
    while(o<v.byteLength-4){const m=v.getUint16(o),len=v.getUint16(o+2);if(m===0xFFE1&&v.getUint32(o+4)===0x45786966)return parseTiff(v,o+10);o+=2+len;}
  }catch(e){}return null;
}
function parseTiff(v,s){
  const le=v.getUint16(s)===0x4949,u16=p=>v.getUint16(p,le),u32=p=>v.getUint32(p,le);
  const ifd=p=>{const n=u16(p),out={};for(let i=0;i<n;i++){const e=p+2+i*12;out[u16(e)]={type:u16(e+2),count:u32(e+4),off:e+8};}return out;};
  const rat=p=>u32(p)/u32(p+4),valOff=en=>s+u32(en.off);
  const ascii=en=>{const p=en.count>4?valOff(en):en.off;let t="";for(let i=0;i<en.count-1;i++)t+=String.fromCharCode(v.getUint8(p+i));return t;};
  const res={},i0=ifd(s+u32(s+4));
  if(i0[0x8769]){const ex=ifd(s+u32(i0[0x8769].off));if(ex[0x9003])res.fecha=ascii(ex[0x9003]);}
  if(!res.fecha&&i0[0x0132])res.fecha=ascii(i0[0x0132]);
  if(i0[0x8825]){const g=ifd(s+u32(i0[0x8825].off));
    if(g[2]&&g[4]){const la=valOff(g[2]),lo=valOff(g[4]);
      let lat=rat(la)+rat(la+8)/60+rat(la+16)/3600,lon=rat(lo)+rat(lo+8)/60+rat(lo+16)/3600;
      if(g[1]&&String.fromCharCode(v.getUint8(g[1].off))==="S")lat=-lat;
      if(g[3]&&String.fromCharCode(v.getUint8(g[3].off))==="W")lon=-lon;
      if(isFinite(lat)&&isFinite(lon)&&(lat||lon)){res.lat=+lat.toFixed(6);res.lon=+lon.toFixed(6);}}
    if(g[6])res.alt=Math.round(rat(valOff(g[6])));
  }
  return res;
}
const exifDate=s=>{const m=/^(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d)/.exec(s||"");return m?`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}`:null;};

/* Foto ligera (JPEG ~1200 px) */
async function compress(file){
  const url=URL.createObjectURL(file);
  try{
    const img=await new Promise((ok,ko)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=ko;i.src=url;});
    let max=1400,q=0.78,blob=null;
    for(let k=0;k<5;k++){
      const sc=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight));
      const c=document.createElement("canvas");c.width=Math.round(img.naturalWidth*sc);c.height=Math.round(img.naturalHeight*sc);
      c.getContext("2d").drawImage(img,0,0,c.width,c.height);
      blob=await new Promise(ok=>c.toBlob(ok,"image/jpeg",q));
      if(blob.size<450000)break;max=Math.round(max*0.82);q=Math.max(0.6,q-0.05);
    }
    return blob;
  }finally{URL.revokeObjectURL(url);}
}
const blobToDataURL=b=>new Promise(ok=>{const r=new FileReader();r.onload=()=>ok(r.result);r.readAsDataURL(b);});
const dataURLToBlob=async d=>(await fetch(d)).blob();

/* ---------- Altitud y orientación de la ladera (modelo de elevación de 90 m, Open-Meteo) ---------- */
async function fetchTerreno(lat,lon){
  const d=110,dLat=d/111320,dLon=d/(111320*Math.cos(lat*Math.PI/180));
  const P=[[lat,lon],[lat+dLat,lon],[lat-dLat,lon],[lat,lon+dLon],[lat,lon-dLon]];
  const q=`latitude=${P.map(p=>p[0].toFixed(6)).join(",")}&longitude=${P.map(p=>p[1].toFixed(6)).join(",")}`;
  const r=await withTimeout(fetch(`https://api.open-meteo.com/v1/elevation?${q}`),10000);if(!r.ok)throw new Error("elev "+r.status);
  const e=(await r.json()).elevation;if(!e||e.length<5||e.some(v=>v==null))throw new Error("elev");
  const dzN=(e[1]-e[2])/(2*d),dzE=(e[3]-e[4])/(2*d);const pend=Math.hypot(dzN,dzE);
  const ORI8=["Norte","Noreste","Este","Sureste","Sur","Suroeste","Oeste","Noroeste"];
  let orient="Llano";if(pend>0.05){const b=(Math.atan2(-dzE,-dzN)*180/Math.PI+360)%360;orient=ORI8[Math.round(b/45)%8];}
  return {altitud:Math.round(e[0]),orientacion:orient,pendiente:Math.round(pend*100)};
}

/* ---------- Bosque del punto (Mapa Forestal de España) ---------- */
const MFE_Q="pinar_pino_albar,pinar_pino_negro,pinar_pino_salgareno,pinar_pino_pinaster_reg_mediterranea,pinar_pino_pinaster_reg_atlantica,pinar_pino_carrasco,pinar_pino_pinonero,pinar_pino_radiata,hayedos,abetales,pinsapares,robledales_qrobur_qpetraea,robledales_roble_pubescente,melojares,quejigares,encinares,alcornocales,castanares,abedulares,fresnedas,sabinares_albares,sabinares_juniperus_phoenicea,enebrales,bosque_ribereno,bosques_mixtos_frondosas_autoc_regobio_alpina,bosques_mixtos_frondosas_mediterraneo,bosques_mixtos_frondosas_autoc_regobio_atlantica,mezcla_coniferas_autoc_regbio_alpina,mezcla_coniferas_autoc_regbio_mediterraneo,mezcla_coniferas_autoc_regbio_atlantica,mezcla_coniferas_frondosas_autoc_regbio_alpina,mezcla_coniferas_frondosas_autoc_regbio_mediterraneo,mezcla_coniferas_frondosas_autoc_regbio_atlantica,mezcla_coniferas_autoc_aloctonas,mezcla_coniferas_frondosas_autoc_aloctonas,coniferas_aloctonas_gestion,repoblaciones_especies_desconocidas,dehesas,arboles_dispersos_coniferas,arboles_dispersos_frondosas,arboles_dispersos_coniferas_frondosas";
const TREE_MAP=[[/^Pinus sylvestris/,"Pino silvestre"],[/^Pinus uncinata/,"Pino negro"],[/^Pinus nigra/,"Pino laricio"],[/^Pinus pinaster/,"Pino rodeno"],[/^Pinus halepensis/,"Pino carrasco"],[/^Fagus/,"Haya"],[/^Quercus (robur|petraea|humilis|pubescens)/,"Roble"],[/^Quercus pyrenaica/,"Rebollo"],[/^Quercus faginea/,"Quejigo"],[/^Quercus (ilex|rotundifolia)/,"Encina"],[/^Abies/,"Abeto"],[/^Castanea/,"Castaño"],[/^Betula/,"Abedul"],[/^Juniperus/,"Sabina"]];
async function fetchForestal(lat,lon){
  const x=lon*20037508.34/180,y=Math.log(Math.tan((90+lat)*Math.PI/360))*20037508.34/Math.PI,d=30;
  const u=`https://iepnb.gob.es/geoserver/foto_fija_mfe/wms?service=WMS&version=1.3.0&request=GetFeatureInfo&layers=${MFE_Q}&query_layers=${MFE_Q}&styles=&crs=EPSG:3857&bbox=${x-d},${y-d},${x+d},${y+d}&width=61&height=61&i=30&j=30&info_format=text/plain&feature_count=1`;
  const r=await withTimeout(fetch(u),12000);if(!r.ok)throw new Error("mfe "+r.status);
  const t=await r.text();const get=k=>{const m=new RegExp("^"+k+" = (.+)$","m").exec(t);return m?m[1].trim():"";};
  const form=get("descr_supraforarb")||get("descr_forarb");
  if(!form)return {formacion:"",terreno:"",arboles:[]};
  const f=form.toLowerCase();
  const terreno=/hayed/.test(f)?"Hayedo":/abetal|pinsap/.test(f)?"Abetal":/castañ|castan/.test(f)?"Castañar":/sabinar|enebral/.test(f)?"Sabinar":/mezcla|mixto/.test(f)?"Mixto":/pinar|pino|conífera|conifera/.test(f)?"Pinar":/robled|melojar|quejig/.test(f)?"Robledal":/encinar|alcornocal|dehesa/.test(f)?"Encinar":"Mixto";
  const arboles=[];for(const k of ["nom_sp1","nom_sp2","nom_sp3"]){const sp=get(k);const m=TREE_MAP.find(([re])=>re.test(sp));if(m&&!arboles.includes(m[1]))arboles.push(m[1]);}
  return {formacion:form,terreno,arboles};
}
const sueloPorLluvia=mm=>mm==null?"":mm<2?"Seco":mm<10?"Algo húmedo":mm<30?"Húmedo":"Muy húmedo";
function setChips(name,vals){const g=document.querySelector(`[data-chips="${name}"]`);if(!g)return;g.querySelectorAll("[data-v]").forEach(b=>b.setAttribute("aria-pressed",vals.includes(b.dataset.v)));}

/* ---------- Tiempo automático (Open-Meteo) ---------- */
const cardinal=deg=>deg==null?"":DIRS[Math.round(((deg%360)+360)%360/45)%8];
async function fetchTiempo(lat,lon,fechaLocal){
  const d=new Date(fechaLocal);if(isNaN(d))throw new Error("fecha");
  const daysAgo=(Date.now()-d.getTime())/864e5;if(daysAgo<-1)throw new Error("futuro");
  const start=new Date(d.getTime()-15*864e5);
  const base=daysAgo>80?"https://archive-api.open-meteo.com/v1/archive":"https://api.open-meteo.com/v1/forecast";
  const q=new URLSearchParams({latitude:lat.toFixed(4),longitude:lon.toFixed(4),start_date:dayStr(start),end_date:dayStr(d),
    hourly:"temperature_2m,relative_humidity_2m,pressure_msl,wind_speed_10m,wind_direction_10m,cloud_cover,precipitation",
    daily:"precipitation_sum,temperature_2m_max,temperature_2m_min",timezone:"Europe/Madrid"});
  const r=await withTimeout(fetch(`${base}?${q}`),12000);if(!r.ok)throw new Error("tiempo "+r.status);
  const j=await r.json();const H=j.hourly,D=j.daily;
  const key=`${dayStr(d)}T${pad(d.getHours())}:00`;let i=H.time.indexOf(key);if(i<0)i=H.time.length-1;
  const at=a=>{for(let k=i;k>=0;k--)if(a[k]!=null)return a[k];return null;};
  const p0=at(H.pressure_msl),p3=i>=3?H.pressure_msl[i-3]:null;
  const diff=p0!=null&&p3!=null?p0-p3:null;
  const di=D.time.indexOf(dayStr(d));const sumPrev=n=>{let s=0;for(let k=Math.max(0,di-n);k<di;k++)s+=D.precipitation_sum[k]||0;return Math.round(s*10)/10;};
  let lluvia24=0;for(let k=Math.max(0,i-23);k<=i;k++)lluvia24+=H.precipitation[k]||0;
  const temp=at(H.temperature_2m),nubes=at(H.cloud_cover),pr=H.precipitation[i]||0;
  const cielo=pr>0.2?(temp!=null&&temp<1?"Nieve":"Lluvia"):nubes==null?"":nubes<25?"Sol":nubes<70?"Nubes y claros":"Cubierto";
  return {auto:true,fuente:"Open-Meteo",
    temp:temp!=null?Math.round(temp*10)/10:null,humedad:at(H.relative_humidity_2m),
    presion:p0!=null?Math.round(p0):null,presionTend:diff==null?"":diff>1?"Subiendo":diff<-1?"Bajando":"Estable",
    viento:at(H.wind_speed_10m)!=null?Math.round(at(H.wind_speed_10m)):null,vientoDir:cardinal(at(H.wind_direction_10m)),
    nubes,cielo,lluvia24:Math.round(lluvia24*10)/10,
    lluvia7:di>=0?sumPrev(7):null,lluvia15:di>=0?sumPrev(15):null,
    tmax:di>=0?D.temperature_2m_max[di]:null,tmin:di>=0?D.temperature_2m_min[di]:null,
    elev:j.elevation!=null?Math.round(j.elevation):null};
}
function tiempoHTML(t){
  if(!t)return "";
  if(t.pendiente)return `<p class="h">El tiempo se apuntará solo cuando haya cobertura.</p>`;
  const c=(v,u,l)=>v==null||v===""?"":`<div><b>${esc(v)}${u}</b><span>${l}</span></div>`;
  return `<div class="wx">${c(t.temp,"°C","Temperatura")}${c(t.cielo,"","Cielo")}${c(t.presion,` hPa`,`Presión ${esc((t.presionTend||"").toLowerCase())}`)}${c(t.viento,` km/h ${esc(t.vientoDir||"")}`,"Viento")}${c(t.humedad,"%","Humedad")}${c(t.lluvia7," mm","Lluvia 7 días antes")}${c(t.lluvia15," mm","Lluvia 15 días antes")}${c(t.lluvia24," mm","Lluvia últimas 24 h")}</div>`;
}

/* ---------- Estado ---------- */
const CFG=window.CONFIG||{};
const S={furgo:LS.get("cache_furgo",[]),furgoGroup:LS.get("cache_furgoG",[]),furgoErr:null,sb:null,session:null,me:null,miembro:null,tab:"diario",mine:LS.get("cache_mine",[]),group:LS.get("cache_group",[]),urls:{},loading:false,err:null,outbox:LS.get("outbox",[]),members:[],installEvt:null,filtro:"todo"};

/* ---------- Arranque ---------- */
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();S.installEvt=e;});
/* La app se actualiza sola: busca versión nueva al abrirla y al volver a ella, y recarga si no estás rellenando nada */
if("serviceWorker" in navigator){
  const habia=!!navigator.serviceWorker.controller;let recargado=false;
  navigator.serviceWorker.addEventListener("controllerchange",()=>{if(!habia||recargado)return;const sh=document.getElementById("sheet");if(sh&&!sh.hidden)return;recargado=true;location.reload();});
  window.addEventListener("load",()=>navigator.serviceWorker.register("sw.js",{updateViaCache:"none"}).then(reg=>{
    reg.update().catch(()=>{});document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")reg.update().catch(()=>{});});}).catch(()=>{}));
}
window.addEventListener("online",()=>{flushOutbox().then(loadData);});
if(typeof VID!=="undefined")VID.limpia(S.outbox).catch(()=>{});

(async function boot(){
  if(!CFG.supabaseUrl||!CFG.supabaseKey||!window.supabase){renderSetup();return;}
  const recupera=/type=recovery/.test(location.hash+location.search);
  S.sb=window.supabase.createClient(CFG.supabaseUrl,CFG.supabaseKey,{auth:{persistSession:true,autoRefreshToken:true}});
  const {data}=await S.sb.auth.getSession();
  S.session=data.session;
  S.sb.auth.onAuthStateChange((ev,session)=>{const was=!!S.session;S.session=session;if(ev==="PASSWORD_RECOVERY"){if(!recupera)setTimeout(renderNuevaClave,50);return;}if(!session&&was){S.miembro=null;renderLogin();}});
  if(recupera&&S.session){renderNuevaClave();return;}
  if(recupera&&!S.session){renderLogin("entrar","El enlace del correo ha caducado o ya se usó. Pide otro con «¿Has olvidado la contraseña?».");return;}
  if(S.session)await afterLogin();else renderLogin();
})();

function renderSetup(){
  $("#view").innerHTML=`<div class="empty"><h2>Falta conectar la base de datos</h2><p>Esta copia de la app aún no tiene los datos de Supabase en <code>js/config.js</code>.</p></div>`;
}

/* ---------- Entrar ---------- */
function renderLogin(mode="entrar",msg=""){
  $("#tabs").hidden=true;$("#menuBtn").hidden=true;$("#mapWrap").hidden=true;
  $("#sub").textContent="Setas del grupo";
  const reg=mode==="registro";
  $("#view").innerHTML=`<form class="login" id="lf" novalidate>
    <h2>${reg?"Crear mi cuenta":"Entrar"}</h2>
    <div class="seg"><button type="button" data-m="entrar" aria-pressed="${!reg}">Ya tengo cuenta</button><button type="button" data-m="registro" aria-pressed="${reg}">Soy nuevo</button></div>
    ${reg?`<p class="h" style="margin:0">Usa el mismo email con el que te invitaron al grupo.</p><label class="f">Tu nombre<input id="lnombre" type="text" autocomplete="name" placeholder="Cómo te verá el grupo"></label>`:""}
    <label class="f">Email<input id="lemail" type="email" autocomplete="email" inputmode="email" required></label>
    <label class="f">Contraseña${reg?' <span class="h">mínimo 6 letras o números</span>':""}<input id="lpass" type="password" autocomplete="${reg?"new-password":"current-password"}" required></label>
    <p class="err" id="lerr" aria-live="polite">${esc(msg)}</p>
    <button class="btn primary" id="lgo">${reg?"Crear cuenta y entrar":"Entrar"}</button>
    ${reg?"":`<button type="button" class="btn ghost small" id="lolv">¿Has olvidado la contraseña?</button>`}
  </form>`;
  const ol=$("#lolv");if(ol)ol.onclick=async()=>{const email=$("#lemail").value.trim().toLowerCase();const err=$("#lerr");
    if(!/^\S+@\S+\.\S+$/.test(email)){err.textContent="Escribe arriba tu email y vuelve a pulsar aquí.";$("#lemail").focus();return;}
    ol.disabled=true;ol.textContent="Enviando…";
    const {error}=await S.sb.auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname});
    ol.disabled=false;ol.textContent="¿Has olvidado la contraseña?";
    err.textContent=error?(isNetErr(error.message||"")?"Sin conexión. Prueba cuando tengas cobertura.":/rate|seconds/i.test(error.message||"")?"Espera un minuto y vuelve a pulsar.":"No se pudo: "+error.message):"";
    if(!error){err.innerHTML=`<span style="color:var(--moss)">Te hemos enviado un correo a <b>${esc(email)}</b>. Ábrelo en este móvil y pulsa el enlace: te pedirá una contraseña nueva. Si no lo ves, mira en Spam o Promociones.</span>`;}};
  document.querySelectorAll("[data-m]").forEach(b=>b.onclick=()=>renderLogin(b.dataset.m));
  $("#lf").onsubmit=async e=>{
    e.preventDefault();const email=$("#lemail").value.trim().toLowerCase(),pass=$("#lpass").value;const err=$("#lerr");err.textContent="";
    if(!/^\S+@\S+\.\S+$/.test(email)){err.textContent="Escribe un email válido.";return;}
    if(pass.length<6){err.textContent="La contraseña debe tener al menos 6 caracteres.";return;}
    const btn=$("#lgo");btn.disabled=true;btn.textContent="Un momento…";
    let r;
    if(reg){const nombre=$("#lnombre").value.trim();LS.set("pendingName",nombre);r=await S.sb.auth.signUp({email,password:pass,options:{data:{nombre}}});}
    else{r=await S.sb.auth.signInWithPassword({email,password:pass});
      // Gmail no distingue los puntos: si falla, se prueba también con y sin punto
      if(r.error&&/Invalid login/i.test(r.error.message||"")&&/@(gmail|googlemail)\.com$/.test(email)){const [u,d]=email.split("@");
        if(u.includes(".")){const r2=await S.sb.auth.signInWithPassword({email:u.replace(/\./g,"")+"@"+d,password:pass});if(!r2.error)r=r2;}}}
    btn.disabled=false;btn.textContent=reg?"Crear cuenta y entrar":"Entrar";
    if(r.error){const m=r.error.message||"";
      err.textContent=/Invalid login/i.test(m)?"Email o contraseña incorrectos.":/already registered/i.test(m)?"Ese email ya tiene cuenta. Pulsa \"Ya tengo cuenta\".":/Email not confirmed/i.test(m)?"Falta confirmar el email: mira tu correo.":isNetErr(m)?"Sin conexión. Prueba cuando tengas cobertura.":"No se pudo: "+m;return;}
    if(!r.data.session){err.textContent="Te hemos enviado un correo para confirmar la cuenta. Ábrelo y luego entra aquí.";return;}
    S.session=r.data.session;await afterLogin();
  };
}

/* Al venir del correo "he olvidado la contraseña": se pone una nueva */
function renderNuevaClave(){
  $("#tabs").hidden=true;$("#menuBtn").hidden=true;$("#mapWrap").hidden=true;
  $("#view").innerHTML=`<form class="login" id="nf" novalidate><h2>Contraseña nueva</h2><p class="h" style="margin:0">Escribe la contraseña que quieras usar a partir de ahora (mínimo 6 letras o números).</p>
    <label class="f">Contraseña nueva<input id="np1" type="password" autocomplete="new-password"></label>
    <label class="f">Repítela<input id="np2" type="password" autocomplete="new-password"></label>
    <p class="err" id="nerr" aria-live="polite"></p><button class="btn primary" id="ngo">Guardar y entrar</button></form>`;
  $("#nf").onsubmit=async e=>{e.preventDefault();const a=$("#np1").value,b=$("#np2").value,err=$("#nerr");
    if(a.length<6){err.textContent="Tiene que tener al menos 6 caracteres.";return;}if(a!==b){err.textContent="Las dos no coinciden.";return;}
    $("#ngo").disabled=true;const {data,error}=await S.sb.auth.updateUser({password:a});$("#ngo").disabled=false;
    if(error){err.textContent="No se pudo: "+error.message;return;}
    history.replaceState(null,"",location.pathname);toast("Contraseña cambiada");const {data:sd}=await S.sb.auth.getSession();S.session=sd.session;if(S.session)await afterLogin();else renderLogin();};
}
async function afterLogin(){
  S.me=S.session.user.id;
  $("#view").innerHTML=`<p class="notice">Cargando…</p>`;
  const nombre=LS.get("pendingName","")||S.session.user.user_metadata?.nombre||null;
  try{
    const {data,error}=await withTimeout(S.sb.rpc("entrar",{p_nombre:nombre}),12000);
    if(error)throw error;
    LS.set("pendingName","");
    if(!data||!data.email){renderNoInvite();return;}
    S.miembro=data;LS.set("miembro",data);
  }catch(e){
    const cached=LS.get("miembro",null);
    if(cached&&isNetErr(e)){S.miembro=cached;S.err="offline";}
    else{$("#view").innerHTML=`<div class="empty"><h2>No se pudo entrar</h2><p>${esc(isNetErr(e)?"Sin conexión. Vuelve a abrir la app cuando tengas cobertura.":(e.message||e))}</p><button class="btn" id="out">Salir</button></div>`;$("#out").onclick=logout;return;}
  }
  $("#tabs").hidden=false;$("#menuBtn").hidden=false;
  setTab("diario");
  await flushOutbox();await loadData();
}
function renderNoInvite(){
  $("#view").innerHTML=`<div class="empty"><h2>Todavía no estás en el grupo</h2><p>Tu cuenta (${esc(S.session.user.email)}) se ha creado y a Sonia le ha llegado tu petición para entrar. En cuanto te acepte, pulsa el botón de abajo (o vuelve a abrir la app). No hace falta registrarte otra vez.</p><div class="btns"><button class="btn primary" id="retry">Ya me ha aceptado</button><button class="btn ghost" id="out">Salir</button></div></div>`;
  $("#retry").onclick=afterLogin;$("#out").onclick=logout;
}
async function logout(){await S.sb.auth.signOut();LS.set("cache_mine",[]);LS.set("cache_group",[]);LS.set("miembro",null);S.mine=[];S.group=[];S.session=null;renderLogin();}

/* ---------- Datos ---------- */
async function loadData(){
  if(!S.sb||!S.session||!S.miembro)return;
  S.loading=true;
  try{
    const [a,b]=await withTimeout(Promise.all([
      S.sb.from("registros").select("*").order("fecha",{ascending:false}),
      S.sb.from("registros_grupo").select("*").neq("user_id",S.me).order("fecha",{ascending:false}).limit(1000)
    ]),20000);
    if(a.error)throw a.error;if(b.error)throw b.error;
    S.mine=a.data;S.group=b.data;S.err=null;try{novedadesGrupo();}catch(e){}
    LS.set("cache_mine",S.mine);LS.set("cache_group",S.group);
    await loadFurgo();
    await signPhotos([...[...S.mine,...S.group].flatMap(r=>[...fotosReg(r),...videosReg(r)]),...[...S.furgo,...S.furgoGroup].map(r=>r.foto).filter(Boolean)]);
  }catch(e){S.err=isNetErr(e)?"offline":"error";}
  S.loading=false;render();refreshMapLayers();extrasDatos();avisoSolicitudes();if(typeof cargarSubgrupos==="function")cargarSubgrupos();
}
async function signPhotos(paths){
  const need=paths.filter(p=>!S.urls[p]);if(!need.length)return;
  for(let i=0;i<need.length;i+=100){
    const {data}=await S.sb.storage.from("fotos").createSignedUrls(need.slice(i,i+100),60*60*24);
    (data||[]).forEach(d=>{if(d.signedUrl)S.urls[d.path]=d.signedUrl;});
  }
}
const photoOf=r=>r._local||(r.foto&&S.urls[r.foto])||"";
// Varias fotos por hallazgo: van en extra.fotos (la primera también en «foto», que es la portada)
const fotosReg=r=>(r&&r.extra&&Array.isArray(r.extra.fotos)&&r.extra.fotos.length?r.extra.fotos:(r&&r.foto?[r.foto]:[]));
const MAXF=8;
// Vídeos del hallazgo: van en extra.videos (ver js/videos.js)
const videosReg=r=>(r&&r.extra&&Array.isArray(r.extra.videos)?r.extra.videos:[]);
// Fotos y vídeos mezclados por la fecha en que se hicieron (extra.orden = [{p,d}]; los antiguos: fotos y luego vídeos)
function mediaReg(r){
  const dm={};((r&&r.extra&&Array.isArray(r.extra.orden))?r.extra.orden:[]).forEach(x=>{if(x&&x.p)dm[x.p]=x.d;});
  const base=r&&r.fecha?Date.parse(r.fecha)||0:0;
  return [...fotosReg(r).map((p,i)=>({t:"f",p,d:dm[p]??base+i})),...videosReg(r).map((p,i)=>({t:"v",p,d:dm[p]??base+500+i}))].sort((a,b)=>a.d-b.d);
}
const porFecha=(a,b)=>(a.d||0)-(b.d||0);

/* Cola de registros sin cobertura */
async function flushOutbox(){
  if(!S.sb||!S.session||!navigator.onLine||!S.outbox.length)return;
  const left=[];
  for(const it of S.outbox){
    try{
      const rec=it.rec;const table=it.table||"registros";
      if(table==="registros"&&rec.tiempo&&rec.tiempo.pendiente&&rec.lat!=null){try{rec.tiempo=await fetchTiempo(rec.lat,rec.lon,it.fechaLocal);}catch(e){}}
      if(table==="registros"&&rec.lat!=null&&(rec.altitud==null||!rec.orientacion)){try{const t=await fetchTerreno(rec.lat,rec.lon);if(rec.altitud==null)rec.altitud=t.altitud;if(!rec.orientacion)rec.orientacion=t.orientacion;}catch(e){}}
      if(table==="registros"&&rec.lat!=null&&!rec.terreno){try{const b=await fetchForestal(rec.lat,rec.lon);if(b.terreno){rec.terreno=b.terreno;if(!rec.arboles||!rec.arboles.length)rec.arboles=b.arboles;}}catch(e){}}
      if(it.fotos&&it.fotos.length){const reg=table==="registros";const ps=[...(reg?fotosReg(rec):(rec.fotos||[]))];for(let k=0;k<it.fotos.length;k++){const path=`${S.me}/${reg?"":"furgo-"}${rec.id}-${Date.now().toString(36)}${k}.jpg`;
        const up=await S.sb.storage.from("fotos").upload(path,await dataURLToBlob(it.fotos[k]),{upsert:true,contentType:"image/jpeg"});if(up.error)throw up.error;ps.push(path);
          if(reg){const d=(it.fotosD||[])[k]||Date.now();rec.extra={...(rec.extra||{}),orden:[...((rec.extra&&rec.extra.orden)||[]),{p:path,d}]};}}
        if(reg){const dm={};(rec.extra.orden||[]).forEach(x=>dm[x.p]=x.d);ps.sort((a,b)=>(dm[a]||0)-(dm[b]||0));}
        if(reg)rec.extra={...(rec.extra||{}),fotos:ps};else rec.fotos=ps;rec.foto=ps[0];it.fotos=[];}
      if(table==="registros"&&it.videos&&it.videos.length&&typeof VID!=="undefined"){const vs=[...videosReg(rec)];
        for(const k of [...it.videos]){const b=await VID.get(k);if(b){const path=`${S.me}/${rec.id}-v${Date.now().toString(36)}.${VID.ext(b)}`;
          const up=await S.sb.storage.from("fotos").upload(path,b,{upsert:true,contentType:b.type||"video/webm"});if(up.error)throw up.error;vs.push(path);
            rec.extra={...(rec.extra||{}),orden:[...((rec.extra&&rec.extra.orden)||[]),{p:path,d:(it.vfechas||{})[k]||Date.now()}]};}
          rec.extra={...(rec.extra||{}),videos:vs};it.videos=it.videos.filter(x=>x!==k);LS.set("outbox",S.outbox);VID.del(k);}}
      if(it.foto){const blob=await dataURLToBlob(it.foto);const path=`${S.me}/${table==="pernoctas"?"furgo-":""}${rec.id}.jpg`;
        const up=await S.sb.storage.from("fotos").upload(path,blob,{upsert:true,contentType:"image/jpeg"});if(up.error)throw up.error;rec.foto=path;}
      let {error}=await S.sb.from(table).upsert(rec);
      if(error&&table==="registros"&&/titulo|sanidad|gente|extra/.test(error.message||"")){const r2={...rec};if(r2.titulo)r2.notas=r2.notas?r2.titulo+"\n\n"+r2.notas:r2.titulo;["titulo","sanidad","gente","extra"].forEach(k=>delete r2[k]);({error}=await S.sb.from(table).upsert(r2));}
      if(error)throw error;
    }catch(e){left.push(it);}
  }
  const sent=S.outbox.length-left.length;S.outbox=left;LS.set("outbox",left);
  if(sent)toast(`${sent} registro(s) pendientes subidos`);
}

/* ---------- Pestañas ---------- */
document.querySelectorAll("nav.tabs button").forEach(b=>b.addEventListener("click",()=>{
  if(b.dataset.tab==="nuevo"){openForm();return;}setTab(b.dataset.tab);window.scrollTo(0,0);
}));
$("#menuBtn").onclick=openGroupSheet;
function setTab(t){
  if(t==="grupo"&&S.tab!=="grupo"&&typeof grupoAbierto==="function")grupoAbierto();
  S.tab=t;document.querySelectorAll("nav.tabs button").forEach(x=>x.dataset.tab===t?x.setAttribute("aria-current","page"):x.removeAttribute("aria-current"));
  const isMap=t==="mapa";$("#mapWrap").hidden=!isMap;$("#view").hidden=isMap;
  if(t==="furgo")$("#sub").textContent="Furgo · sitios para dormir";
  if(isMap){$("#sub").textContent="Mapa · capas del IGN y bosques";initMap();setTimeout(()=>MAP&&MAP.invalidateSize(),50);}
  render();
}

/* ---------- Vistas ---------- */
function card(r,showAutor){
  const big=r.cantidad!=null?`${String(r.cantidad).replace(".",",")} ${r.unidad||"kg"}`:"";
  const ph=photoOf(r);const d=new Date(r.fecha);
  const fecha=isNaN(d)?"":d.toLocaleDateString("es-ES",{day:"numeric",month:"short",year:"numeric"});
  return `<button class="card" data-open="${esc(r.id)}" data-g="${showAutor?1:0}">
    <div class="ph${ph?"":" noimg"}" ${ph?`style="background-image:url('${esc(ph)}')"`:""}>${ph?"":"🍄"}${fotosReg(r).length+((r._locals||[]).length)>1?`<span class="nfotos">📷 ${fotosReg(r).length+(r._locals||[]).length}</span>`:""}${videosReg(r).length+(r._vkeys||[]).length?`<span class="nfotos nvid">🎬 ${videosReg(r).length+(r._vkeys||[]).length}</span>`:""}
      <div class="sp"><span class="spt"><b>${esc(r.especie||"Sin especie")}</b>${r.titulo?`<em>${esc(r.titulo)}</em>`:""}</span>${big?`<span class="qty">${esc(big)}</span>`:""}</div></div>
    <div class="bd">
      <div class="meta"><span>📅 ${esc(fecha)}</span>${r.zona?`<span>📍 ${esc(r.zona)}</span>`:""}${r.terreno?`<span>🌲 ${esc(r.terreno)}</span>`:""}${r.altitud!=null?`<span>⛰️ ${esc(r.altitud)} m</span>`:""}</div>
      <div class="btns" style="gap:6px">${showAutor?`<span class="who"><span class="avatar">${initials(r.autor)}</span>${esc(r.autor||"Alguien del grupo")}</span>`:""}${r._pend?'<span class="tag warn">⏳ Pendiente de subir</span>':""}${showAutor&&typeof esNuevoGrupo==="function"&&esNuevoGrupo(r)?'<span class="tag on">🆕 Nuevo</span>':""}${!showAutor&&r.compartir?(typeof subsTag==="function"?subsTag(r):'<span class="tag on">👥 Compartida</span>'):""}${!showAutor&&!r.compartir&&!r._pend?'<span class="tag">🔒 Privada</span>':""}</div>
    </div></button>`;
}
function temporada(){
  const m=new Date().getMonth()+1;
  if(m>=9&&m<=11)return "Plena temporada de otoño: boletus, robellones, rebozuelos y trompetas.";
  if(m===12||m<=2)return "Final de temporada: trompetas de la muerte y algún robellón en zonas bajas.";
  if(m>=3&&m<=5)return "Primavera: atentos a los marzuelos al derretir la nieve y a la seta de cardo.";
  return "Verano: si llueve con calor, pueden salir boletus aereus y los primeros rebozuelos.";
}
function statusNotice(){
  if(S.err==="offline")return `<p class="notice">Sin conexión. Ves lo último que se cargó, y lo que apuntes se subirá solo cuando haya cobertura.</p>`;
  if(S.err==="error")return `<p class="notice">No se pudieron cargar los datos. Cierra y vuelve a abrir la app.</p>`;
  return "";
}
function pendingRecs(){return S.outbox.filter(it=>(it.table||"registros")==="registros").map(it=>{const ls=it.fotos&&it.fotos.length?it.fotos:(it.foto?[it.foto]:[]);return {...it.rec,_pend:true,_local:ls[0]||"",_locals:ls,_localsD:it.fotosD||[],_vkeys:it.videos||[],_vfechas:it.vfechas||{}};});}
function render(){
  const v=$("#view");if(!S.miembro||!v)return;
  if(S.tab==="diario"){
    const all=[...pendingRecs(),...S.mine.filter(r=>!S.outbox.some(o=>o.rec.id===r.id))];
    $("#sub").textContent="Lo mío · solo tú ves lo que no compartes";
    const kg=all.reduce((a,r)=>a+(r.unidad!=="unidades"&&r.cantidad?+r.cantidad:0),0);
    const nom=(S.miembro.nombre||"").split(" ")[0];
    v.innerHTML=statusNotice()+(all.length?`<section class="hero"><h2>Hola${nom?", "+esc(nom):""} 🍂</h2><p>${esc(temporada())}</p>
      <div class="stats"><span class="stat"><b>${all.length}</b>salidas</span><span class="stat"><b>${kg.toFixed(1).replace(".",",")}</b>kg cogidos</span><span class="stat"><b>${new Set(all.map(r=>r.especie)).size}</b>especies</span></div><button class="hero-link" data-q="sal">📅 Salidas y kilos ›</button></section>${extrasAccesos()}
      <div class="section-title" id="misHall"><h2>Mis hallazgos</h2><span>${all.filter(r=>r.compartir).length} compartidos</span></div><p class="h" style="margin:0 0 8px">Toca uno para verlo entero, <b>editarlo</b> o <b>borrarlo</b>. <button class="btn small ghost" id="expXls">💾 Guardar copia en Excel</button></p>${spFiltroHTML(all)}
      <div class="list">${filtraSp(all).map(r=>card(r,false)).join("")||'<p class="h">No tienes registros de esa seta.</p>'}</div>`:
      `<section class="hero"><h2>Hola${nom?", "+esc(nom):""} 🍂</h2><p>${esc(temporada())}</p><button class="hero-link" data-q="sal">📅 Salidas y kilos ›</button></section>${extrasAccesos()}<div class="empty"><div class="ill">🧺</div><h2>Tu cesta está vacía</h2><p>Pulsa <b>Apuntar</b> cada vez que encuentres setas. La ubicación y el tiempo se apuntan solos. Todo es privado salvo lo que tú decidas compartir con el grupo.</p>
      <div class="guide"><h3>Qué conviene apuntar</h3><ul><li>Especie y cantidad, con una foto</li><li>Terreno y árboles cercanos</li><li>Orientación de la ladera y cómo estaba el suelo</li><li>Si estaban jóvenes o pasadas</li><li>La lluvia de los días antes, la temperatura y la luna se apuntan solas</li></ul></div>
      <button class="btn orange" data-new>🍄 Apuntar la primera</button></div>`);
  extrasDiario(v);
  const xb=$("#expXls");if(xb)xb.onclick=exportarExcel;
  const im=$("#irMios");if(im)im.onclick=()=>$("#misHall")?.scrollIntoView({behavior:"smooth"});
  }else if(S.tab==="grupo"){
    $("#sub").textContent="Grupo · lo que compartís todos";
    // También salen los tuyos compartidos, para que veas lo mismo que los demás
    const all=[...S.group,...[...pendingRecs(),...S.mine].filter(r=>r.compartir).map(r=>({...r,_mio:true}))].sort((x,y)=>new Date(y.fecha)-new Date(x.fecha));
    v.innerHTML=statusNotice()+(all.length?`<div class="section-title"><h2>Lo que comparte el grupo</h2><span>${all.length}</span></div>${spFiltroHTML(all)}<div class="list">${filtraSp(all).map(r=>r._mio?card({...r,autor:"Tú"},true).replace('data-g="1"','data-g="0"'):card(r,true)).join("")||'<p class="h">Nadie ha compartido esa seta.</p>'}</div>`:
      `<div class="empty"><div class="ill">👥</div><h2>Aún no habéis compartido nada</h2><p>Cuando alguien marque <b>Compartir con el grupo</b> en un registro, aparecerá aquí con su nombre. Cada uno decide si enseña el punto exacto o solo la zona.</p><button class="btn ghost" id="gm">Ver quién está en el grupo</button></div>`);
    const gm=$("#gm");if(gm)gm.onclick=openGroupSheet;
  }else if(S.tab==="furgo"){renderFurgo(v);return;
  }else{v.innerHTML="";}
  v.querySelectorAll("[data-open]").forEach(b=>b.onclick=()=>openDetail(b.dataset.open,b.dataset.g==="1"));
  v.querySelectorAll("[data-new]").forEach(b=>b.onclick=()=>openForm());
  bindSpFiltro(v);
}

/* ---------- Mapa ---------- */
const ign=(svc,layer,fmt)=>`https://www.ign.es/wmts/${svc}?service=WMTS&request=GetTile&version=1.0.0&Format=${fmt}&layer=${layer}&style=default&tilematrixset=GoogleMapsCompatible&TileMatrix={z}&TileRow={y}&TileCol={x}`;
const IGN_ATT='<a href="https://www.ign.es" target="_blank" rel="noopener">IGN</a>';
function baseLayers(){
  const o={maxZoom:19,maxNativeZoom:18,attribution:IGN_ATT,className:"fondo"};
  return {
    "Mapa topográfico (IGN)":L.tileLayer(ign("mapa-raster","MTN","image/jpeg"),{...o,maxNativeZoom:17}),
    "🛰️ Satélite (IGN, el más detallado de España)":L.tileLayer(ign("pnoa-ma","OI.OrthoimageCoverage","image/jpeg"),{...o,maxNativeZoom:19}),
    // Alternativa gratuita a Google (Google no permite usar su satélite gratis en apps como esta)
    "🛰️ Satélite mundial (Esri, sirve también en Francia)":L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",{maxZoom:19,maxNativeZoom:18,className:"fondo",attribution:"Imágenes © Esri, Maxar, Earthstar Geographics"}),
    "Mapa base (IGN)":L.tileLayer(ign("ign-base","IGNBaseTodo","image/png"),o),
    "OpenStreetMap":L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,className:"fondo",attribution:'© OpenStreetMap'})
  };
}
const BOSQUES=[["Pino albar (silvestre)","pinar_pino_albar","#2e7d32"],["Pino negro","pinar_pino_negro","#1b5e20"],["Pino laricio (salgareño)","pinar_pino_salgareno","#558b2f"],["Pino rodeno (pinaster)","pinar_pino_pinaster_reg_mediterranea","#689f38"],["Pino carrasco","pinar_pino_carrasco","#9e9d24"],["Hayedos","hayedos","#ef6c00"],["Abetales","abetales","#00695c"],["Robledales","robledales_qrobur_qpetraea","#8d6e63"],["Roble pubescente","robledales_roble_pubescente","#a1887f"],["Melojares (rebollo)","melojares","#795548"],["Quejigares","quejigares","#bcaaa4"],["Encinares","encinares","#5d4037"],["Castañares","castanares","#bf360c"],["Abedulares","abedulares","#c0ca33"],["Bosque mixto de montaña","mezcla_coniferas_frondosas_autoc_regbio_alpina","#4e342e"]];
let MAP=null,MINE_L=null,GROUP_L=null,ME_L=null,FURGO_L=null;
function overlayLayers(){
  const ov={};
  ov['<span class="lc-title">Registros</span><br>Mis setas']=MINE_L;
  ov["Setas del grupo"]=GROUP_L;
  ov["🚐 Sitios para dormir"]=FURGO_L;
  const NOM_K='<span class="lc-title">Sobre la ortofoto</span><br>Nombres y carreteras (IGN)';
  ov[NOM_K]=L.tileLayer(ign("ign-base","IGNBaseOrto","image/png"),{maxZoom:19,maxNativeZoom:18});ov[NOM_K]._key="nombres";
  BOSQUES.forEach(([n,layer,c],i)=>{
    const lab=`${i===0?'<span class="lc-title">Mapa Forestal (bosques)</span><br>':""}<i style="display:inline-block;width:10px;height:10px;border-radius:2px;background:${c};margin-right:4px"></i>${n}`;
    ov[lab]=L.tileLayer.wms("https://iepnb.gob.es/geoserver/foto_fija_mfe/wms",{layers:layer,format:"image/png",transparent:true,version:"1.3.0",opacity:.85,minZoom:8,maxZoom:19,attribution:'Mapa Forestal de España (MITECO)'});
    ov[lab]._key=layer;ov[lab]._ley="bosque:"+layer;
  });
  capasExtraOverlays(ov);extrasOverlays(ov);
  return ov;
}
/* Leaflet bloquea las casillas de las capas que solo se ven de cerca: así se pueden marcar siempre y salen al acercar */
L.Control.Layers.prototype._checkDisabledLayers=function(){};
function initMap(){
  if(MAP)return;
  MAP=L.map("map",{zoomControl:true,attributionControl:true}).setView([41.6,-1.5],7);
  const bases=baseLayers();capasExtraBase(bases);MINE_L=L.layerGroup();GROUP_L=L.layerGroup();FURGO_L=L.layerGroup();
  const ovs=overlayLayers();
  const pref=LS.get("mapPrefs",{base:"Mapa topográfico (IGN)",on:["mine","group"]});
  if(pref.base==="Ortofoto PNOA (IGN)")pref.base="🛰️ Satélite (IGN, el más detallado de España)";
  // Sonia quiere el satélite de fondo SIEMPRE al abrir la app (si cambias a otro, vale solo hasta cerrarla)
  pref.base="🛰️ Satélite (IGN, el más detallado de España)";
  // …y con los nombres de los pueblos encima
  if(!pref.on.includes("nombres"))pref.on.push("nombres");
  (bases[pref.base]||bases["Mapa topográfico (IGN)"]).addTo(MAP);
  if(pref.on.includes("mine"))MINE_L.addTo(MAP);if(pref.on.includes("group"))GROUP_L.addTo(MAP);if(pref.on.includes("furgo")||!pref.furgoSeen)FURGO_L.addTo(MAP);
  Object.values(ovs).forEach(l=>{if(l._key&&pref.on.includes(l._key))l.addTo(MAP);});
  // Las capas que casi no se usan quedan escondidas tras «Más capas» (si estaban encendidas, se quedan)
  const POCO=["radar","senderos","lidar","geo","pend","gpx","osm_lavan","osm_banos","osm_camp","curvas"];let CTL=null;
  const montarCapas=abrir=>{if(CTL)MAP.removeControl(CTL);const mas=LS.get("masCapas",false);const o={},b={};let n=0;
    Object.entries(ovs).forEach(([k,l])=>{if(mas||!POCO.includes(l._key)||MAP.hasLayer(l))o[k]=l;else n++;});
    Object.entries(bases).forEach(([k,l])=>{if(mas||!/OpenTopoMap/.test(k)||MAP.hasLayer(l))b[k]=l;else n++;});
    CTL=L.control.layers(b,o,{collapsed:true,position:"topright"}).addTo(MAP);
    const list=CTL.getContainer().querySelector(".leaflet-control-layers-list");
    // Botón ✕ arriba para cerrar la lista de capas y volver al mapa
    const cx=L.DomUtil.create("button","capasx",list);cx.type="button";cx.textContent="✕ Cerrar";list.prepend(cx);L.DomEvent.on(cx,"click",e=>{L.DomEvent.stop(e);CTL.collapse();});const bt=L.DomUtil.create("button","btn small ghost mascapas",list);bt.type="button";
    bt.textContent=mas?"➖ Esconder las capas poco usadas":`➕ Más capas (${n})`;L.DomEvent.on(bt,"click",e=>{L.DomEvent.stop(e);LS.set("masCapas",!mas);montarCapas(true);});
    if(abrir)CTL.expand();};
  montarCapas();
  const save=()=>{const on=[];if(MAP.hasLayer(MINE_L))on.push("mine");if(MAP.hasLayer(GROUP_L))on.push("group");if(MAP.hasLayer(FURGO_L))on.push("furgo");Object.values(ovs).forEach(l=>{if(l._key&&MAP.hasLayer(l))on.push(l._key);});
    const base=Object.keys(bases).find(k=>MAP.hasLayer(bases[k]));LS.set("mapPrefs",{base,on,furgoSeen:true,satDef:true});};
  MAP.on("baselayerchange overlayadd overlayremove",save);
  const Loc=L.Control.extend({options:{position:"topleft"},onAdd(){const b=L.DomUtil.create("button","mapbtn");b.title="Dónde estoy";b.setAttribute("aria-label","Dónde estoy");
    b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>';
    L.DomEvent.on(b,"click",e=>{L.DomEvent.stop(e);locateMe();});return b;}});
  MAP.addControl(new Loc());
  const Off=L.Control.extend({options:{position:"topleft"},onAdd(){const b=L.DomUtil.create("button","mapbtn");b.title="Mapas sin conexión";b.setAttribute("aria-label","Mapas sin conexión");
    b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>';
    L.DomEvent.on(b,"click",e=>{L.DomEvent.stop(e);openOffline();});return b;}});
  MAP.addControl(new Off());
  ME_L=L.layerGroup().addTo(MAP);
  RUTA_L=L.layerGroup().addTo(MAP);
  const Ruta=L.Control.extend({options:{position:"bottomright"},onAdd(){const d=L.DomUtil.create("div","routebar");d.id="routebar";L.DomEvent.disableClickPropagation(d);return d;}});
  MAP.addControl(new Ruta());drawRuta(true);
  refreshMapLayers(true);
  // Al abrir el mapa, se centra donde estás (si el móvil da la ubicación); si no, en tus sitios
  // …pero solo si nada más ha movido el mapa antes (p. ej. «ver en el mapa» de una zona o un sitio, o si tú lo arrastras)
  const svOrig=MAP.setView.bind(MAP);let mapaFijo=false;MAP.setView=function(){mapaFijo=true;return svOrig.apply(null,arguments);};
  MAP.once("dragstart",()=>{mapaFijo=true;});
  if(navigator.geolocation)navigator.geolocation.getCurrentPosition(p=>{if(mapaFijo||SIGUE!=null||(RUTA&&RUTA.activa))return;const ll=[p.coords.latitude,p.coords.longitude];
    svOrig(ll,Math.max(11,Math.min(MAP.getZoom(),13)));ME_L.clearLayers();
    L.marker(ll,{icon:L.divIcon({className:"",html:'<div class="pin me"></div>',iconSize:[18,18]})}).addTo(ME_L);},()=>{},{enableHighAccuracy:false,timeout:10000,maximumAge:600000});
  capasExtraInit();extrasMapInit();
  MAP.on("overlayadd",e=>{const mz=e.layer.options&&e.layer.options.minZoom;if(mz&&MAP.getZoom()<mz)toast("Capa encendida: se verá cuando te acerques un poco más en el mapa",3500);});
}
/* ---------- Ruta andando y vuelta al coche ---------- */
let RUTA=LS.get("ruta",null),RUTA_L=null,WATCH=null,WAKE=null,LASTPOS=null;
// Una ruta ya guardada no se queda ocupando el botón: así se puede grabar otra sin perder la anterior
if(RUTA&&!RUTA.activa&&RUTA.decidido){RUTA=null;LS.set("ruta",null);}
const dist=(a,b)=>{const R=6371000,t=Math.PI/180,dLa=(b[0]-a[0])*t,dLo=(b[1]-a[1])*t;const h=Math.sin(dLa/2)**2+Math.cos(a[0]*t)*Math.cos(b[0]*t)*Math.sin(dLo/2)**2;return 2*R*Math.asin(Math.sqrt(h));};
const rumbo=(a,b)=>{const t=Math.PI/180,y=Math.sin((b[1]-a[1])*t)*Math.cos(b[0]*t),x=Math.cos(a[0]*t)*Math.sin(b[0]*t)-Math.sin(a[0]*t)*Math.cos(b[0]*t)*Math.cos((b[1]-a[1])*t);return (Math.atan2(y,x)/t+360)%360;};
const RUMBOS=["norte","noreste","este","sureste","sur","suroeste","oeste","noroeste"];
const fmtDist=m=>m<1000?`${Math.round(m/10)*10} m`:`${(m/1000).toFixed(1).replace(".",",")} km`;
function rutaLen(){let s=0;const p=RUTA?RUTA.pts:[];for(let i=1;i<p.length;i++)s+=dist(p[i-1],p[i]);return s;}
function saveRuta(){LS.set("ruta",RUTA);}
async function keepAwake(){try{if(((RUTA&&RUTA.activa)||document.querySelector(".bolsillo"))&&"wakeLock" in navigator&&document.visibilityState==="visible"&&!WAKE){WAKE=await navigator.wakeLock.request("screen");WAKE.addEventListener("release",()=>{WAKE=null;});}}catch(e){}}
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible"){keepAwake();if(RUTA&&RUTA.activa)startWatch();}});
function startWatch(){
  if(WATCH!=null||!navigator.geolocation)return;
  WATCH=navigator.geolocation.watchPosition(p=>{
    const ll=[+p.coords.latitude.toFixed(6),+p.coords.longitude.toFixed(6)];LASTPOS={ll,acc:p.coords.accuracy};
    if(RUTA&&RUTA.activa&&p.coords.accuracy<=60){const last=RUTA.pts[RUTA.pts.length-1];if(!last||dist(last,ll)>=12){RUTA.pts.push(ll);if(RUTA.pts.length>5000)RUTA.pts.splice(1,1);saveRuta();}}
    drawRuta(false);
  },()=>{},{enableHighAccuracy:true,maximumAge:5000,timeout:30000});
}
function stopWatch(){if(WATCH!=null){navigator.geolocation.clearWatch(WATCH);WATCH=null;}if(WAKE){WAKE.release().catch(()=>{});WAKE=null;}}
function startRuta(){
  if(!navigator.geolocation){toast("Este móvil no da la ubicación");return;}
  toast("Buscando tu posición para marcar el coche…");
  navigator.geolocation.getCurrentPosition(p=>{const car=[+p.coords.latitude.toFixed(6),+p.coords.longitude.toFixed(6)];
    RUTA={car,pts:[car],inicio:new Date().toISOString(),activa:true};saveRuta();startWatch();keepAwake();drawRuta(true);toast("Coche marcado. Grabando tu ruta.");},
    ()=>toast("No se pudo obtener la ubicación. Activa el GPS y vuelve a probar."),{enableHighAccuracy:true,timeout:20000,maximumAge:0});
}
function drawRuta(center){
  if(!MAP||!RUTA_L)return;RUTA_L.clearLayers();const bar=document.getElementById("routebar");
  if(RUTA){
    if(RUTA.pts.length>1)L.polyline(RUTA.pts,{color:"#1a73e8",weight:5,opacity:.85}).addTo(RUTA_L);
    L.marker(RUTA.car,{icon:L.divIcon({className:"",html:'<div class="carpin">🚗</div>',iconSize:[34,34],iconAnchor:[17,17]}),title:"Coche"}).addTo(RUTA_L);
    const here=LASTPOS?LASTPOS.ll:RUTA.pts[RUTA.pts.length-1];
    if(here){L.circleMarker(here,{radius:8,color:"#fff",weight:3,fillColor:"#1a73e8",fillOpacity:1}).addTo(RUTA_L);
      if(dist(here,RUTA.car)>30)L.polyline([here,RUTA.car],{color:"#a8571f",weight:3,dashArray:"6 8"}).addTo(RUTA_L);}
    if(center)MAP.fitBounds(L.latLngBounds([...RUTA.pts,RUTA.car]).pad(0.3),{maxZoom:16});
  }
  if(!bar)return;
  // Botón pequeño en la esquina; hay que tocarlo dos veces para que no se active sin querer
  if(!RUTA){bar.classList.add("mini");bar.innerHTML='<button class="btn small" id="rStart" aria-label="Marcar el coche y grabar la ruta">🚗 Coche</button>';const rs=$("#rStart");
    if(typeof misRutasBoton==="function")misRutasBoton(bar);
    rs.onclick=()=>{if(rs.dataset.sure!=="1"){rs.dataset.sure="1";rs.classList.add("primary");rs.textContent="¿Marcar el coche aquí? Toca otra vez";setTimeout(()=>{if(document.body.contains(rs)){rs.dataset.sure="";rs.classList.remove("primary");rs.textContent="🚗 Coche";}},4000);return;}startRuta();};return;}
  bar.classList.remove("mini");
  const here=LASTPOS?LASTPOS.ll:RUTA.pts[RUTA.pts.length-1];const dCar=here?dist(here,RUTA.car):0;
  const mins=Math.round(((RUTA.fin?new Date(RUTA.fin):Date.now())-new Date(RUTA.inicio))/60000);const nomAntes=($("#rNombre")||{}).value||"";
  const toCar=dCar>30?`El coche está a <b>${fmtDist(dCar)}</b> hacia el <b>${RUTA_DIR(here)}</b>`:"Estás junto al coche";
  bar.innerHTML=`<div class="rinfo">${RUTA.activa?"Grabando":"Ruta terminada"} · ${fmtDist(rutaLen())} · ${mins<60?mins+" min":Math.floor(mins/60)+" h "+(mins%60)+" min"}<br>${toCar}</div>
    ${!RUTA.activa&&!RUTA.decidido?'<div class="rinfo"><b>¿Guardar esta ruta?</b> Ponle un nombre si quieres</div><input type="text" id="rNombre" maxlength="60" placeholder="Ej.: Pinar de Bronchales">'+(typeof hallazgosEnRuta==="function"&&hallazgosEnRuta(RUTA).length?`<div class="h">🍄 Se le unirán ${hallazgosEnRuta(RUTA).length} hallazgo(s) que apuntaste durante la ruta</div>`:"")+'<div class="btns"><button class="btn small primary" id="rSave">💾 Guardar</button><button class="btn small" id="rNo">🗑️ No guardar</button></div>':""}
    ${RUTA.activa?'<button class="btn small primary" id="rBolsillo">🌙 Modo bolsillo</button>':""}
    <div class="btns"><button class="btn small" id="rCar">Ver el coche</button>${RUTA.activa?'<button class="btn small" id="rStop">Terminar</button>':RUTA.decidido?'<button class="btn small" id="rDel">Borrar ruta</button>':""}</div>`;
  $("#rCar").onclick=()=>{const h=LASTPOS?LASTPOS.ll:null;MAP.fitBounds(L.latLngBounds(h?[h,RUTA.car]:[RUTA.car]).pad(0.3),{maxZoom:17});};
  const bo=$("#rBolsillo");if(bo)bo.onclick=modoBolsillo;
  const st=$("#rStop");if(st)st.onclick=()=>{if(st.dataset.sure!=="1"){st.dataset.sure="1";st.textContent="¿Terminar?";return;}RUTA.activa=false;RUTA.decidido=false;RUTA.fin=new Date().toISOString();saveRuta();stopWatch();drawRuta(false);};
  // Al terminar pregunta si guardarla (se ve luego en «Mis rutas guardadas» y cuenta en Salidas) o no
  const sv=$("#rSave");if(sv)sv.onclick=()=>{const nm=($("#rNombre")||{}).value;if(nm&&nm.trim())RUTA.nombre=nm.trim();let ok=true;try{ok=guardarSalidaRuta(RUTA)!==false;}catch(e){ok=false;}
    if(!ok){toast("No se pudo guardar: el móvil no tiene sitio. Borra alguna ruta vieja en «🥾 Mis rutas».",5000);return;}
    RUTA=null;saveRuta();drawRuta(false);toast("Ruta guardada en «🥾 Mis rutas». Ya puedes grabar otra.",4000);};
  const no=$("#rNo");if(no)no.onclick=()=>{if(no.dataset.sure!=="1"){no.dataset.sure="1";no.textContent="¿Seguro? Toca otra vez";return;}RUTA=null;saveRuta();drawRuta(false);toast("Ruta borrada sin guardar");};
  const dl=$("#rDel");if(dl)dl.onclick=()=>{if(dl.dataset.sure!=="1"){dl.dataset.sure="1";dl.textContent="¿Borrar?";return;}RUTA=null;saveRuta();drawRuta(false);};
  const sl=$("#rNombre");if(sl&&nomAntes)sl.value=nomAntes;if(sl)sl.onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();sv&&sv.click();}};
}
const RUTA_DIR=here=>RUMBOS[Math.round(rumbo(here,RUTA.car)/45)%8];
/* ---------- Modo bolsillo ----------
   Pantalla negra (en pantallas OLED casi no gasta), la pantalla no se apaga y el GPS sigue apuntando la ruta.
   Bloquea todos los toques: solo se sale arrastrando el botón de la barra hasta el final, con UN solo dedo. */
let BOLSI=null;
function modoBolsillo(){
  if(BOLSI)return;
  const o=document.createElement("div");o.className="bolsillo";o.setAttribute("role","dialog");o.setAttribute("aria-label","Modo bolsillo");
  o.innerHTML=`<div class="bz-info"><div class="bz-t">🌙 Modo bolsillo</div><div class="bz-d"></div><div class="bz-h">Los botones están bloqueados.<br>Para salir, desliza el candado hasta la derecha.</div></div>
    <div class="bz-track"><div class="bz-fill"></div><span class="bz-lbl">desliza para desbloquear →</span><div class="bz-knob">🔒</div></div>`;
  document.body.appendChild(o);keepAwake();
  const tr=o.querySelector(".bz-track"),kn=o.querySelector(".bz-knob"),fi=o.querySelector(".bz-fill"),info=o.querySelector(".bz-info"),dd=o.querySelector(".bz-d");
  // Para todo toque fuera del deslizador (y los de varios dedos, como al rozar con la tela)
  const para=e=>{if(!(e.target.closest&&e.target.closest(".bz-knob"))||(e.touches&&e.touches.length>1)){e.preventDefault();e.stopPropagation();}};
  ["touchstart","touchmove","touchend","click","dblclick","contextmenu","wheel","pointerdown","mousedown"].forEach(t=>o.addEventListener(t,para,{passive:false,capture:true}));
  let x0=null,dx=0,id=null;const maxX=()=>tr.clientWidth-kn.offsetWidth-8;
  const pon=v=>{dx=Math.max(0,Math.min(v,maxX()));kn.style.transform=`translateX(${dx}px)`;fi.style.width=(dx+kn.offsetWidth/2+4)+"px";};
  const suelta=()=>{if(x0==null)return;x0=null;id=null;if(dx>=maxX()*0.92){salir();return;}kn.style.transition="transform .25s";fi.style.transition="width .25s";pon(0);setTimeout(()=>{kn.style.transition="";fi.style.transition="";},260);};
  kn.addEventListener("pointerdown",e=>{if(!e.isPrimary)return;x0=e.clientX;id=e.pointerId;try{kn.setPointerCapture(id);}catch(_){}e.preventDefault();});
  kn.addEventListener("pointermove",e=>{if(x0==null||e.pointerId!==id)return;pon(e.clientX-x0);e.preventDefault();});
  kn.addEventListener("pointerup",suelta);kn.addEventListener("pointercancel",()=>{dx=0;suelta();});
  // Si entra un segundo dedo (o la tela) mientras arrastras, se cancela
  o.addEventListener("touchstart",e=>{if(e.touches.length>1&&x0!=null){dx=0;suelta();}},{capture:true});
  // Botón «atrás» del móvil: no sale del modo (lo gestiona js/atras.js mirando BOLSI)
  // Texto que se mueve un poco cada minuto (para no marcar la pantalla) y muestra lo andado
  const pinta=()=>{const comp=typeof COMP!=="undefined"&&COMP.on;if(!RUTA&&!comp){salir();return;}let t="";
    if(RUTA){const here=LASTPOS?LASTPOS.ll:RUTA.pts[RUTA.pts.length-1];const d=here?dist(here,RUTA.car):0;
      t=`Grabando · ${fmtDist(rutaLen())}<br>${d>30?`Coche a ${fmtDist(d)} hacia el ${RUTA_DIR(here)}`:"Junto al coche"}`;}
    if(comp)t+=(t?"<br>":"")+compBolsilloTxt();
    dd.innerHTML=t;
    info.style.transform=`translate(${Math.round(Math.random()*40-20)}px,${Math.round(Math.random()*80-40)}px)`;};
  pinta();const tm=setInterval(pinta,60000);
  try{const fs=document.documentElement.requestFullscreen;if(fs)fs.call(document.documentElement,{navigationUI:"hide"}).catch(()=>{});}catch(e){}
  function salir(){clearInterval(tm);o.remove();BOLSI=null;if(WAKE&&!(RUTA&&RUTA.activa)){WAKE.release().catch(()=>{});WAKE=null;}
    try{if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});}catch(e){}
    drawRuta(false);toast("Desbloqueado");}
  BOLSI={salir};
}
if(RUTA&&RUTA.activa){startWatch();keepAwake();}

/* ---------- Mapas sin conexión ---------- */
function tilesForView(){
  const b=MAP.getBounds(),z0=Math.max(10,Math.floor(MAP.getZoom()));const out=[];const seen=new Set();
  MAP.eachLayer(l=>{
    if(!(l instanceof L.TileLayer))return;const isWms=!!l.wmsParams;
    const zmax=isWms?16:Math.min(l.options.maxNativeZoom||17,17);
    for(let z=z0;z<=zmax;z++){
      if(l.options.minZoom&&z<l.options.minZoom)continue;
      const a=MAP.project(b.getNorthWest(),z).divideBy(256).floor(),c=MAP.project(b.getSouthEast(),z).divideBy(256).floor();
      if(out.length+(c.x-a.x+1)*(c.y-a.y+1)>6000){out.length=6001;return;} // zona demasiado grande: no seguir contando
      for(let x=a.x;x<=c.x;x++)for(let y=a.y;y<=c.y;y++){
        let url;if(isWms){const co=L.point(x,y);co.z=z;url=l.getTileUrl(co);}else url=L.Util.template(l._url,L.extend({x,y,z,s:"a",r:""},l.options));
        if(!seen.has(url)){seen.add(url);out.push(url);if(out.length>6000)return;}
      }}
  });
  return out;
}
async function openOffline(){
  const sh=$("#sheet");const zonas=LS.get("mapasOffline",[]);let usado="";
  try{const e=await navigator.storage.estimate();usado=`Ocupan unos ${Math.round((e.usage||0)/1048576)} MB en el móvil.`;}catch(e){}
  const urls=tilesForView();const mb=Math.max(1,Math.round(urls.length*18/1024));
  sh.innerHTML=`<header><div class="wrap"><button class="btn ghost" data-close>← Volver</button><h2>Mapas sin conexión</h2></div></header>
  <div class="wrap det">
    <p style="margin:0">Antes de salir (con wifi o con datos), coloca el mapa en la zona a la que vais, con las capas que quieras ver (por ejemplo el topográfico o la ortofoto y los pinares). Pulsa descargar y luego podrás verla en el monte sin cobertura.</p>
    ${urls.length>6000?`<p class="notice">La zona que se ve es demasiado grande (más de 6.000 trozos de mapa). Acerca el mapa un poco y vuelve a pulsar el botón.</p>`:
      `<p class="notice">📶 Esta descarga gasta unos <b>${mb} MB</b>. Con datos ilimitados o con wifi, sin problema; si tu tarifa tiene pocos datos, mejor hazlo con wifi.</p><button class="btn primary" id="dl">Descargar lo que se ve ahora (unos ${mb} MB)</button>`}
    <p class="h" id="dlp" aria-live="polite"></p>
    <h3>Zonas descargadas</h3>
    ${zonas.length?`<div class="members">${zonas.map(z=>`<div class="member"><div class="n">${esc(z.nombre)}<small>${esc(new Date(z.fecha).toLocaleDateString("es-ES"))} · ${z.n} trozos</small></div></div>`).join("")}</div><p class="h">${usado}</p><button class="btn danger" id="dlDel">Borrar todos los mapas descargados</button>`:'<p class="h">Todavía no has descargado ninguna zona.</p>'}
  </div>`;
  sh.hidden=false;sh.querySelector("[data-close]").onclick=closeSheet;
  const dd=$("#dlDel");if(dd)dd.onclick=async()=>{if(dd.dataset.sure!=="1"){dd.dataset.sure="1";dd.textContent="¿Seguro? Pulsa otra vez";return;}await caches.delete("tiles");LS.set("mapasOffline",[]);toast("Mapas borrados");openOffline();};
  const dl=$("#dl");if(!dl)return;
  dl.onclick=async()=>{
    if(!navigator.onLine){toast("Necesitas conexión para descargar");return;}
    dl.disabled=true;try{await navigator.storage.persist();}catch(e){}
    const cache=await caches.open("tiles");let done=0,fail=0,i=0;const prog=$("#dlp");
    const worker=async()=>{while(i<urls.length){const u=urls[i++];try{if(!(await cache.match(u))){const r=await fetch(u,{mode:"cors"});if(!r.ok)throw 0;await cache.put(u,r);}done++;}catch(e){fail++;}
      if(prog&&(done+fail)%20===0)prog.textContent=`Descargando… ${Math.round((done+fail)/urls.length*100)}%`;}};
    await Promise.all([1,2,3,4,5,6].map(worker));
    const c=MAP.getCenter();const z=LS.get("mapasOffline",[]);
    z.unshift({nombre:`Zona en ${c.lat.toFixed(3)}, ${c.lng.toFixed(3)}`,fecha:new Date().toISOString(),n:done});LS.set("mapasOffline",z.slice(0,50));
    toast(fail?`Descargado, aunque faltaron ${fail} trozos`:"Zona descargada: ya la puedes ver sin cobertura",4000);openOffline();
  };
}

/* «Dónde estoy»: va siguiendo tu posición mientras caminas (el GPS funciona sin cobertura). Otro toque lo para. */
let SIGUE=null,SIGUE_CENTRO=true;
function locateMe(){
  if(!navigator.geolocation){toast("Este móvil no da la ubicación");return;}
  const btn=document.querySelector(".mapbtn[aria-label='Dónde estoy']");
  if(SIGUE!=null){navigator.geolocation.clearWatch(SIGUE);SIGUE=null;if(btn)btn.classList.remove("on");toast("Ya no te sigo en el mapa");return;}
  toast("Buscando tu posición…");SIGUE_CENTRO=true;let primera=true;if(btn)btn.classList.add("on");
  // Si mueves el mapa con el dedo, deja de centrarte (pero sigue moviendo tu punto)
  MAP.once("dragstart",()=>{SIGUE_CENTRO=false;});
  SIGUE=navigator.geolocation.watchPosition(p=>{const ll=[p.coords.latitude,p.coords.longitude];ME_L.clearLayers();
    L.circle(ll,{radius:p.coords.accuracy,color:"#1a73e8",weight:1,fillOpacity:.1}).addTo(ME_L);
    L.marker(ll,{icon:L.divIcon({className:"",html:'<div class="pin me"></div>',iconSize:[18,18]})}).addTo(ME_L);
    if(primera){MAP.setView(ll,Math.max(MAP.getZoom(),14));toast("Estás aquí. Te sigo mientras caminas (toca otra vez para parar)",3500);primera=false;}
    else if(SIGUE_CENTRO)MAP.panTo(ll,{animate:true});},
    ()=>{if(primera)toast("No se pudo obtener la ubicación. Revisa que el GPS esté activado.");},{enableHighAccuracy:true,timeout:30000,maximumAge:5000});
}
function refreshMapLayers(fit){
  if(!MAP)return;MINE_L.clearLayers();GROUP_L.clearLayers();const pts=[];
  const add=(r,layer,g)=>{if(r.lat==null||r.lon==null)return;const ll=[r.lat,r.lon];pts.push(ll);
    const m=L.marker(ll,{icon:L.divIcon({className:"",html:`<div class="pin${g?" g":""}"></div>`,iconSize:[22,22]})});
    const div=document.createElement("div");div.className="pop";
    div.innerHTML=`<b>${esc(r.especie)}</b><br>${esc(fmtFecha(r.fecha))}${g?`<br><span class="who">${esc(r.autor||"")}${r.sitio==="zona"?" · zona aproximada":""}</span>`:""}<br><button class="btn small primary" style="margin-top:6px">Ver registro</button>`;
    div.querySelector("button").onclick=()=>openDetail(r.id,g);m.bindPopup(div);m.addTo(layer);};
  filtraSp([...pendingRecs(),...S.mine]).forEach(r=>add(r,MINE_L,false));filtraSp(S.group).forEach(r=>add(r,GROUP_L,true));
  FURGO_L.clearLayers();[...pendingFurgo(),...S.furgo.map(x=>({...x,_g:false})),...S.furgoGroup.map(x=>({...x,_g:true}))].forEach(r=>{if(r.lat==null)return;
    const m=L.marker([r.lat,r.lon],{icon:L.divIcon({className:"",html:'<div class="vanpin">🚐</div>',iconSize:[34,34],iconAnchor:[17,17]})});
    const div=document.createElement("div");div.className="pop";div.innerHTML=`<b>${esc(r.nombre)}</b><br>${"★".repeat(r.valoracion||0)}${r._g?`<br><span class="who">${esc(r.autor||"")}</span>`:""}<br><button class="btn small primary" style="margin-top:6px">Ver sitio</button>`;
    div.querySelector("button").onclick=()=>openFurgo(r.id,r._g);m.bindPopup(div);m.addTo(FURGO_L);});
  if(fit&&pts.length)MAP.fitBounds(L.latLngBounds(pts).pad(0.2),{maxZoom:13});
}

/* ---------- Detalle ---------- */
function findRec(id,g){return g?S.group.find(r=>r.id===id):[...pendingRecs(),...S.mine].find(r=>r.id===id);}
function facts(rows){const h=rows.filter(([,v])=>v!==""&&v!=null).map(([k,v])=>`<div><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join("");return h?`<div class="facts">${h}</div>`:"";}
function kv(rows){const h=rows.filter(([,v])=>v!==""&&v!=null&&!(Array.isArray(v)&&!v.length)).map(([k,v])=>`<dt>${esc(k)}</dt><dd>${esc(Array.isArray(v)?v.join(", "):v)}</dd>`).join("");return h?`<dl class="kv">${h}</dl>`:"";}
function openDetail(id,g){
  const r=findRec(id,g);if(!r)return;const t=r.tiempo||{};const ph=photoOf(r);
  const sh=$("#sheet");
  sh.innerHTML=`<header><div class="wrap"><button class="btn ghost" data-close>← Volver</button><h2>${esc(r.especie||"Registro")}</h2></div></header>${r.titulo?`<div class="wrap"><p class="dettit">“${esc(r.titulo)}”</p></div>`:""}
  <div class="wrap det">
    ${(()=>{const ms=[...mediaReg(r).map(m=>({t:m.t,u:S.urls[m.p]||"",d:m.d})),...(r._locals||[]).map((u,i)=>({t:"f",u,d:(r._localsD||[])[i]||9e15+i})),...(r._vkeys||[]).map((k,i)=>({t:"v",k,d:(r._vfechas||{})[k]||9e15+50+i}))].filter(m=>m.t==="v"||m.u).sort(porFecha);
      const el=(m,i,cls)=>m.t==="f"?`<img${cls} src="${esc(m.u)}" alt="Foto ${i+1} de ${esc(r.especie)}" loading="lazy">`:m.u?`<video${cls} controls playsinline preload="metadata" src="${esc(m.u)}#t=0.1" aria-label="Vídeo ${i+1} de ${esc(r.especie)}"></video>`:m.k?`<video${cls} controls playsinline preload="metadata" data-vk="${esc(m.k)}"></video>`:`<div class="vidno">🎬 Este vídeo no se puede ver ahora</div>`;
      if(!ms.length)return "";if(ms.length===1)return ms[0].t==="f"?el(ms[0],0,' class="det-photo"'):`<div class="vids">${el(ms[0],0,"")}</div>`;
      const nf=ms.filter(m=>m.t==="f").length,nv=ms.length-nf;
      return `<div class="gallery">${ms.map((m,i)=>el(m,i,"")).join("")}</div><p class="h" style="margin:-6px 0 10px">${[nf?`📷 ${nf} foto${nf>1?"s":""}`:"",nv?`🎬 ${nv} vídeo${nv>1?"s":""}`:""].filter(Boolean).join(" · ")} · desliza para verlos</p>`;})()}
    ${g?`<div><span class="who">Compartido por ${esc(r.autor||"alguien del grupo")}${r.sitio==="zona"?" · enseña solo la zona":""}${typeof subsDe==="function"&&subsDe(r).length?" · solo con "+esc(subsTexto(subsDe(r))):""}</span></div>`:r._pend?'<div><span class="tag warn">Pendiente de subir</span></div>':`<div class="switch" role="switch" tabindex="0" id="dsw" aria-checked="${!!r.compartir}"><span class="k"></span><span class="tx"><b>Compartir con el grupo</b><span>${r.compartir?(r.sitio==="zona"?"Lo ven, pero solo la zona (unos 10 km)":"Lo ven con el punto exacto"):"Solo lo ves tú"}</span></span></div>${r.compartir?`<div class="btns"><button class="btn small ghost" id="dsitio">${r.sitio==="zona"?"Enseñar el punto exacto":"Enseñar solo la zona"}</button></div>`:""}`}
    <div class="panel">${kv([["Fecha",fmtFecha(r.fecha)],["Zona",r.zona],["Punto",r.lat!=null?coordTxt(r.lat,r.lon)+(g&&r.sitio==="zona"?" (zona aproximada)":r.precision_m?` (±${r.precision_m} m)`:""):""]])}
    ${r.lat!=null?`<div class="btns"><button class="btn ghost" data-onmap>🗺️ Ver en el mapa</button><a class="btn ghost" href="${gmaps(r.lat,r.lon)}" target="_blank" rel="noopener">🧭 Cómo llegar</a></div>`:""}</div>
    <div class="panel"><h3>🍄 Hallazgo</h3>
    ${facts([["Cantidad",r.cantidad!=null?`${String(r.cantidad).replace(".",",")} ${r.unidad||"kg"}`:""],["Terreno",r.terreno],["Altitud",r.altitud!=null?r.altitud+" m":""],["Orientación",r.orientacion],["Suelo",r.suelo],["Estado",r.estado]])}
    ${r.arboles&&r.arboles.length?`<div class="h">🌲 ${esc(r.arboles.join(", "))}</div>`:""}
    ${r.sanidad&&r.sanidad.length?`<div class="chips">${r.sanidad.map(x=>`<span class="tag warn">🐛 ${esc(x)}</span>`).join("")}</div>`:""}
    ${r.gente&&r.gente.length?`<div class="chips">${r.gente.map(x=>`<span class="tag">👣 ${esc(x)}</span>`).join("")}</div>`:""}</div>
    <div class="panel"><h3>🌦️ Tiempo</h3>
    ${tiempoHTML(t)}
    ${r.luna?`<div class="moon">${moonSVG(r.luna)}<span><b>${esc(r.luna.fase)}</b> · ${esc(r.luna.ilum)}% iluminada</span></div>`:""}</div>
    ${r.notas?`<div class="panel"><h3>📝 Notas</h3><p style="white-space:pre-wrap;margin:0">${esc(r.notas)}</p></div>`:""}
  </div>
  ${!g?`<div class="foot"><div class="wrap"><button class="btn danger" data-del>Borrar</button><button class="btn primary" data-edit>Editar</button></div></div>`:""}`;
  sh.hidden=false;sh.scrollTop=0;
  sh.querySelector("[data-close]").onclick=closeSheet;
  sh.querySelectorAll("video[data-vk]").forEach(async v=>{const u=await VID.urlLocal(v.dataset.vk);if(u)v.src=u;else v.outerHTML='<div class="vidno">🎬 Este vídeo ya no está en el móvil</div>';});
  const om=sh.querySelector("[data-onmap]");if(om)om.onclick=()=>{closeSheet();setTab("mapa");MAP.setView([r.lat,r.lon],15);};
  const quick=async patch=>{try{if(!navigator.onLine)throw new Error("network");const {error}=await S.sb.from("registros").update({...patch,editado:new Date().toISOString()}).eq("id",r.id);if(error)throw error;
      Object.assign(r,patch);LS.set("cache_mine",S.mine);toast(r.compartir?(r.sitio==="zona"?"Compartido, solo la zona":"Compartido con el grupo"):"Ya no se comparte");openDetail(id,g);render();}
    catch(e){toast(isNetErr(e)?"Sin conexión: prueba cuando tengas cobertura.":"No se pudo cambiar.");}};
  const dsw=sh.querySelector("#dsw");if(dsw){const tg=()=>quick({compartir:!r.compartir});dsw.onclick=tg;dsw.onkeydown=e=>{if(e.key===" "||e.key==="Enter"){e.preventDefault();tg();}};}
  const dsi=sh.querySelector("#dsitio");if(dsi)dsi.onclick=()=>quick({sitio:r.sitio==="zona"?"exacto":"zona"});
  if(!g&&!r._pend&&typeof subsFicha==="function"){const sf=subsFicha(r,ids=>subsGuardaExtra("registros",r,ids));if(sf)(dsi?dsi.parentNode:dsw).after(sf);}
  if(!g){sh.querySelector("[data-edit]").onclick=()=>openForm(r);
    const del=sh.querySelector("[data-del]");del.onclick=async()=>{
      if(del.dataset.sure!=="1"){del.dataset.sure="1";del.textContent="¿Seguro? Pulsa otra vez";return;}
      del.disabled=true;
      try{
        if(r._pend){S.outbox=S.outbox.filter(o=>o.rec.id!==r.id);LS.set("outbox",S.outbox);(r._vkeys||[]).forEach(k=>VID.del(k));}
        else{const {error}=await S.sb.from("registros").delete().eq("id",r.id);if(error)throw error;const fs=[...fotosReg(r),...videosReg(r)];if(fs.length)await S.sb.storage.from("fotos").remove(fs);}
        S.mine=S.mine.filter(x=>x.id!==r.id);LS.set("cache_mine",S.mine);closeSheet();render();refreshMapLayers();toast("Registro borrado");
      }catch(e){del.disabled=false;del.textContent="Borrar";toast(isNetErr(e)?"Sin conexión: bórralo cuando tengas cobertura.":"No se pudo borrar.");}
    };}
}
function closeSheet(){const sh=$("#sheet");if(PICK){PICK.remove();PICK=null;}sh.hidden=true;sh.innerHTML="";}

/* Fotos. «Hacer foto» usa la cámara dentro del propio cuaderno (no depende del selector de Android, que en algunos móviles no se abre).
   Galería y archivos usan el selector del móvil; si no llega a abrirse, se explica en vez de no hacer nada. */
const OTRO_NAV=/MiuiBrowser|XiaoMi\/|HeyTapBrowser|SamsungBrowser/i.test(navigator.userAgent);
const EN_OTRA_APP=/; wv\)|FBAN|FBAV|Instagram|WhatsApp|Telegram|Line\//i.test(navigator.userAgent);
function camaraApp(onFile,id){
  // Un toque = foto. Mantener pulsado = vídeo (pequeño: 640 px, para solo al soltar o al minuto).
  return new Promise(async resolve=>{
    let st=null,aud=null;let cara="environment";
    const puedeVideo=typeof VID!=="undefined"&&!!window.MediaRecorder&&!!HTMLCanvasElement.prototype.captureStream;
    const w=document.createElement("div");w.className="camapp";
    w.innerHTML=`<video playsinline autoplay muted></video><p class="camtx">Abriendo la cámara…</p><p class="vidt" hidden></p>
      ${puedeVideo?'<p class="camhint">Toca: foto · Mantén pulsado: vídeo</p>':""}
      <div class="cambar"><button type="button" class="btn ghost" data-x>Cancelar</button><button type="button" class="shot" aria-label="Hacer la foto (mantén pulsado para vídeo)" data-s></button><button type="button" class="btn ghost" data-f aria-label="Cambiar de cámara">🔄</button></div>`;
    document.body.appendChild(w);const v=w.querySelector("video"),tx=w.querySelector(".camtx"),cr=w.querySelector(".vidt"),sb=w.querySelector("[data-s]");
    const parar=()=>{if(st)st.getTracks().forEach(t=>t.stop());st=null;};
    const cerrar=ok=>{parar();if(aud)aud.getTracks().forEach(t=>t.stop());aud=null;w.remove();resolve(ok);};
    const abrir=async()=>{parar();tx.hidden=false;tx.textContent="Abriendo la cámara…";
      try{st=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:cara},width:{ideal:2560},height:{ideal:1920}}});v.srcObject=st;await v.play().catch(()=>{});tx.hidden=true;
        // el micrófono, para que los vídeos tengan sonido (si no se deja, salen sin sonido)
        if(puedeVideo&&!aud)navigator.mediaDevices.getUserMedia({audio:true}).then(a=>{if(document.body.contains(w))aud=a;else a.getTracks().forEach(t=>t.stop());}).catch(()=>{});}
      catch(e){const nav=(navigator.userAgentData&&navigator.userAgentData.brands||[]).map(b=>b.brand).filter(b=>!/Not|Chromium/i.test(b)).join(", ")||(navigator.userAgent.match(/(MiuiBrowser|XiaoMi|SamsungBrowser|OPR|EdgA|Firefox|Chrome)\/[\d.]+/)||[""])[0];
        const modo=matchMedia("(display-mode: standalone)").matches?"app instalada":"pestaña";
        tx.innerHTML=(e&&e.name==="NotAllowedError"?"El móvil no deja usar la cámara al cuaderno.":"No se ha podido abrir la cámara.")+`<br><small style="opacity:.7">(${esc(nav||"navegador desconocido")} · ${modo} · ${esc(e&&e.name||"error")})</small>`;}};
    let grab=null;
    w.querySelector("[data-x]").onclick=()=>{if(grab){grab.cancelado=true;grab.parar();}cerrar(false);};
    w.querySelector("[data-f]").onclick=()=>{if(grab)return;cara=cara==="environment"?"user":"environment";abrir();};
    const foto=async()=>{if(!st||!v.videoWidth)return;
      let blob=null;const tr=st.getVideoTracks()[0];
      try{if(window.ImageCapture&&cara==="environment")blob=await new ImageCapture(tr).takePhoto();}catch(e){blob=null;}
      if(!blob){const c=document.createElement("canvas");c.width=v.videoWidth;c.height=v.videoHeight;c.getContext("2d").drawImage(v,0,0);blob=await new Promise(r=>c.toBlob(r,"image/jpeg",0.92));}
      if(!blob)return;if(navigator.vibrate)navigator.vibrate(15);
      const file=new File([blob],"foto-"+Date.now()+".jpg",{type:blob.type||"image/jpeg"});
      cerrar(true);onFile({target:{files:[file],id}});};
    const video=()=>{if(!st||!v.videoWidth||grab)return;
      const tipo=VID.tipo();const lado=640,k=Math.min(1,lado/Math.max(v.videoWidth,v.videoHeight));
      const c=document.createElement("canvas");c.width=Math.round(v.videoWidth*k/2)*2;c.height=Math.round(v.videoHeight*k/2)*2;const g=c.getContext("2d");
      const cs=c.captureStream(24);if(aud)aud.getAudioTracks().forEach(t=>cs.addTrack(t));
      let rec;try{rec=new MediaRecorder(cs,{...(tipo?{mimeType:tipo}:{}),videoBitsPerSecond:VID.BPS,audioBitsPerSecond:48000});}catch(e){foto();return;}
      const trozos=[];let raf=0,tm=0;const t0=Date.now();
      const pinta=()=>{g.drawImage(v,0,0,c.width,c.height);raf=requestAnimationFrame(pinta);};
      const fmt=x=>Math.floor(x/60)+":"+String(Math.floor(x%60)).padStart(2,"0");
      grab={parar:()=>{clearInterval(tm);cancelAnimationFrame(raf);if(rec.state==="recording")rec.stop();},cancelado:false};
      rec.ondataavailable=e=>{if(e.data&&e.data.size)trozos.push(e.data);};
      rec.onstop=()=>{if(grab&&grab.cancelado)return;const b=new Blob(trozos,{type:(rec.mimeType||tipo||"video/webm").split(";")[0]});grab=null;
        if((Date.now()-t0)<700||!b.size){sb.classList.remove("on");cr.hidden=true;return;}
        const file=new File([b],"video-"+Date.now()+"."+VID.ext(b),{type:b.type});cerrar(true);onFile({target:{files:[file],id}});};
      pinta();rec.start(1000);if(navigator.vibrate)navigator.vibrate([20,40,20]);
      sb.classList.add("rec","on");cr.hidden=false;{const h=w.querySelector(".camhint");if(h)h.textContent="Suelta para terminar el vídeo";}cr.textContent=`● 0:00 / ${fmt(VID.SEG)}`;
      tm=setInterval(()=>{const x=(Date.now()-t0)/1000;cr.textContent=`● ${fmt(x)} / ${fmt(VID.SEG)}`;if(x>=VID.SEG&&grab)grab.parar();},250);};
    // pulsación corta o larga
    let pulsa=0;
    sb.oncontextmenu=e=>e.preventDefault();
    sb.onpointerdown=e=>{e.preventDefault();if(grab)return;try{sb.setPointerCapture(e.pointerId);}catch(x){}
      pulsa=puedeVideo?setTimeout(()=>{pulsa=0;video();},450):0;if(!puedeVideo)pulsa=-1;};
    const suelta=e=>{if(grab){grab.parar();return;}if(pulsa){if(pulsa>0)clearTimeout(pulsa);pulsa=0;if(e.type==="pointerup")foto();}};
    sb.onpointerup=suelta;sb.onpointercancel=suelta;
    sb.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();foto();}};
    abrir();
  });
}
function vigilaFoto(sels,msg,onFile){
  if(!EN_OTRA_APP&&OTRO_NAV&&msg)msg.innerHTML='<span class="err">El cuaderno se ha abierto con el navegador del Xiaomi y ahí no deja poner fotos. Ábrelo con Chrome (o pon el icono 🍄 desde Chrome).</span>';
  if(EN_OTRA_APP&&msg)msg.innerHTML='<span class="err">Has abierto el cuaderno dentro de otra aplicación (por ejemplo desde un enlace de WhatsApp) y ahí no deja poner fotos. Ábrelo desde su icono 🍄 en la pantalla del móvil, o en Chrome.</span>';
  sels.forEach(sel=>{const inp=document.querySelector(sel);if(!inp)return;
    if(inp.hasAttribute("capture")&&onFile&&navigator.mediaDevices&&navigator.mediaDevices.getUserMedia){
      inp.addEventListener("click",e=>{e.preventDefault();camaraApp(onFile,inp.id);});return;}
    inp.addEventListener("click",()=>{let fuera=false;const salio=()=>{fuera=true;};
      window.addEventListener("blur",salio,{once:true});document.addEventListener("visibilitychange",salio,{once:true});
      setTimeout(()=>{window.removeEventListener("blur",salio);document.removeEventListener("visibilitychange",salio);
        if(!fuera&&!inp.files.length&&msg&&document.body.contains(inp))msg.innerHTML='<span class="err">El móvil no ha abierto las fotos. Abre el cuaderno desde Chrome (o desde el icono 🍄 puesto con Chrome) y vuelve a probar.</span>';
      },2500);});
  });
}
/* ---------- Formulario ---------- */
let F=null,PICK=null;
function chipGroup(name,opts,sel,multi){
  // Campos de texto que admiten varias opciones: se guardan como «Pinar, Hayedo»
  if(multi&&typeof sel==="string")sel=sel?sel.split(", "):[];
  return `<div class="chips" data-chips="${name}" data-multi="${multi?1:0}">${opts.map(o=>`<button type="button" class="chip" data-v="${esc(o)}" aria-pressed="${multi?(sel||[]).includes(o):sel===o}">${esc(o)}</button>`).join("")}</div>`;
}
function openForm(rec){
  if(!S.miembro){toast("Entra primero en tu cuenta");return;}
  const editing=!!rec;
  F=rec?JSON.parse(JSON.stringify(rec)):{id:uuid(),fecha:localISO(new Date()),especie:"",cantidad:null,unidad:"kg",terreno:"",arboles:[],altitud:null,orientacion:"",suelo:"",estado:"",notas:"",zona:"",lat:null,lon:null,precision_m:null,tiempo:null,compartir:false,sitio:"exacto",foto:null};
  F._sgElegido=!!(rec&&rec.compartir); // al compartir algo nuevo hay que elegir con quién
  F._fechaLocal=rec?localISO(new Date(rec.fecha)):F.fecha;F._altManual=!!(rec&&rec.altitud!=null);if(rec){F._man_terreno=!!rec.terreno;F._man_arboles=!!(rec.arboles&&rec.arboles.length);F._man_suelo=!!rec.suelo;}F._oriManual=!!(rec&&rec.orientacion);F._edit=editing;{const ms=mediaReg(rec),pd=rec&&rec._pend?rec:{};const pf=(pd._localsD||[]),pv=(pd._vfechas||{});
    F._fotos=[...ms.filter(m=>m.t==="f").map(m=>({path:m.p,d:m.d})),...(pd._locals||[]).map((x,i)=>({data:x,d:pf[i]||Date.now()+i}))].sort(porFecha);
    F._videos=[...ms.filter(m=>m.t==="v").map(m=>({path:m.p,d:m.d})),...(pd._vkeys||[]).map((k,i)=>({key:k,d:pv[k]||Date.now()+50+i}))].sort(porFecha);}F._borrar=[];F._wxKey="";
  drawForm();
  if(!editing)useGPS(true);
}
function zonasSugeridas(){return [...new Set([...ZONAS,...S.mine.map(r=>r.zona).filter(Boolean)])];}
function drawForm(){
  const sh=$("#sheet");const m=luna(F._fechaLocal);
  // Fotos y vídeos juntos, por la fecha en que se hicieron; la primera foto es la portada
  const todo=[...F._fotos.map((x,i)=>({...x,t:"f",i})),...F._videos.map((x,i)=>({...x,t:"v",i}))].sort(porFecha);
  const thumbs=todo.map(m=>{if(m.t==="f"){const u=m.data||S.urls[m.path]||"";return `<div class="thumb">${u?`<img src="${esc(u)}" alt="Foto">`:"📷"}<button type="button" data-rmf="${m.i}" aria-label="Quitar foto">✕</button>${m.i===0&&todo.length>1?'<span>Portada</span>':""}</div>`;}
    return `<div class="thumb vthumb">${m.path&&S.urls[m.path]?`<video muted playsinline preload="metadata" src="${esc(S.urls[m.path])}#t=0.1"></video>`:m.key?`<video muted playsinline preload="metadata" data-vk="${esc(m.key)}"></video>`:""}<i>▶</i><button type="button" data-rmv="${m.i}" aria-label="Quitar vídeo">✕</button></div>`;}).join("");
  sh.innerHTML=`<header><div class="wrap"><button class="btn ghost" data-close>Cancelar</button><h2>${F._edit?"Editar registro":"Apuntar setas"}</h2></div></header>
  <form class="wrap" id="frm" novalidate>
    <fieldset><legend data-i="📷">Fotos y vídeos <span class="h">(hasta ${MAXF} fotos y ${VID.MAX} vídeos de 1 minuto)</span></legend>
      <div class="photo">${thumbs?`<div class="thumbs">${thumbs}</div>`:'<div class="prev">Sin fotos ni vídeos todavía</div>'}
      <div class="btns"><label class="btn orange pick"><input id="cam" type="file" accept="image/*" capture="environment">📷 Cámara</label>
      <label class="btn ghost pick"><input id="gal" type="file" accept="image/*,video/*" multiple>🖼️ De la galería</label></div>
      <p class="h" style="margin:2px 0 0">En la cámara: <b>un toque = foto</b>, <b>mantén pulsado = vídeo</b>. En la galería puedes elegir fotos y vídeos a la vez: se ordenan solos por la hora en que los hiciste.</p>
      <span id="exifmsg" class="ok" aria-live="polite"></span></div>
    </fieldset>
    <fieldset><legend data-i="🍄">El hallazgo</legend>
      <span class="fieldlabel">¿Qué has encontrado?</span><input type="hidden" id="especie" value="${esc(F.especie||"")}">
      <div class="species" id="spg">${[...ESPECIES,...(F.especie&&!ESPECIES.includes(F.especie)?[F.especie]:[])].map(e=>`<button type="button" data-sp="${esc(e)}" aria-pressed="${F.especie===e}">${spDot(e)}${esc(e)}</button>`).join("")}</div>
      <label class="f">Título <span class="h">(opcional, corto: se ve en la tarjeta)</span><input id="titulo" type="text" maxlength="70" value="${esc(F.titulo||"")}" placeholder="p. ej. Trompetas al lado mismo del camino"></label>
      <label class="f">Fecha y hora <span class="h">(si es de otro día, cámbiala: el tiempo de ese día se busca solo)</span><input id="fecha" type="datetime-local" value="${esc(F._fechaLocal)}"></label>
      <div class="row2"><label class="f">Cantidad<input id="cantidad" type="number" inputmode="decimal" step="0.1" min="0" value="${F.cantidad??""}"></label>
      <label class="f">Unidad<select id="unidad"><option ${F.unidad!=="unidades"?"selected":""}>kg</option><option ${F.unidad==="unidades"?"selected":""}>unidades</option></select></label></div>
      <span class="h" id="mfeTxt"></span>
      <span class="fieldlabel">Terreno <small class="h">(en todo esto puedes marcar varias)</small></span>${chipGroup("terreno",TERRENOS,F.terreno,true)}
      <span class="fieldlabel">Árboles y plantas cercanos</span>${chipGroup("arboles",[...ARBOLES,...(F.arboles||[]).filter(a=>!ARBOLES.includes(a))],F.arboles,true)}
      <div class="lugarbox" style="margin-top:4px"><input id="arbOtro" type="text" maxlength="30" placeholder="¿Otro? Escríbelo (p. ej. tejo)"><button type="button" class="btn small" id="arbAdd">➕ Añadir</button></div>
      <span class="h" id="terrTxt">${F.lat!=null&&F.orientacion?"":"La altitud y la orientación se calculan solas con el punto."}</span>
      <div class="row2"><label class="f">Altitud (m)<input id="altitud" type="number" inputmode="numeric" step="10" value="${F.altitud??""}"></label>
      <label class="f">Orientación<select id="orientacion"><option value="">—</option>${ORIENT.map(o=>`<option ${F.orientacion===o?"selected":""}>${o}</option>`).join("")}</select></label></div>
      <span class="fieldlabel">Suelo</span>${chipGroup("suelo",SUELO,F.suelo,true)}<span class="h" id="sueloTxt"></span>
      <span class="fieldlabel">Estado</span>${chipGroup("estado",ESTADO,F.estado,true)}
      <span class="fieldlabel">Cómo estaban (puedes marcar varios)</span>${chipGroup("sanidad",SANIDAD,F.sanidad||[],true)}
      <span class="fieldlabel">Gente en la zona</span>${chipGroup("gente",GENTE,F.gente||[],true)}
    </fieldset>
    <fieldset><legend data-i="📍">Dónde</legend>
      <div class="box"><div id="locTxt" class="loc">${F.lat!=null?`${coordTxt(F.lat,F.lon)}${F.precision_m?` (±${F.precision_m} m)`:""}`:"Sin punto todavía"}</div>
      <div class="btns"><button type="button" class="btn small ghost" id="gps">🎯 Mi ubicación</button><button type="button" class="btn small ghost" id="pick">🗺️ Elegir en el mapa</button></div>
      <div id="locBus" class="locbus"></div>
      <details><summary class="h">Pegar coordenadas</summary><input id="coords" type="text" inputmode="decimal" placeholder="42.6201, -0.3303" style="margin-top:6px"></details></div>
      <label class="f">Zona <span class="h">para agrupar y para compartir sin dar el punto</span><input id="zona" type="text" list="zl" value="${esc(F.zona||"")}" placeholder="p. ej. Pirineo aragonés"></label>
      <datalist id="zl">${zonasSugeridas().map(z=>`<option value="${esc(z)}">`).join("")}</datalist>
    </fieldset>
    <fieldset><legend data-i="🌦️">Tiempo</legend>
      <div class="box"><div id="wx">${F.tiempo?tiempoHTML(F.tiempo):'<span class="h">Se apunta solo cuando hay punto y fecha.</span>'}</div>
      <div class="moon" id="moon">${moonSVG(m)}<span><b>${m.fase}</b> · ${m.ilum}% iluminada</span></div></div>
    </fieldset>
    <fieldset><legend data-i="📝">Notas</legend>
      <textarea id="notas" placeholder="Cómo estaba el monte, dónde salían, con quién fuiste…">${esc(F.notas||"")}</textarea>
    </fieldset>
    <fieldset><legend data-i="👥">Grupo</legend>
      <div class="switch" role="switch" tabindex="0" id="sw" aria-checked="${!!F.compartir}"><span class="k"></span><span class="tx"><b>Compartir con el grupo</b><span>${F.compartir?"Lo verán los del grupo con tu nombre":"Solo lo ves tú"}</span></span></div>
      <div ${F.compartir?"":"hidden"}><span class="fieldlabel">Qué ubicación enseñar</span>
      ${chipGroup("sitio",["Punto exacto","Solo la zona (unos 10 km)"],F.sitio==="zona"?"Solo la zona (unos 10 km)":"Punto exacto")}
      ${typeof subsPicker==="function"?subsPicker("fsg",((F.extra||{}).grupos||[]).length?F.extra.grupos:(F._sgElegido?[]:null)):""}</div>
    </fieldset>
    <p id="ferr" class="err" aria-live="polite"></p>
  </form>
  <div class="foot"><div class="wrap"><button class="btn ghost" data-close>Cancelar</button><button class="btn orange" id="save">Guardar</button></div></div>`;
  sh.hidden=false;
  sh.querySelectorAll("[data-close]").forEach(b=>b.onclick=closeSheet);
  sh.querySelectorAll("[data-chips]").forEach(g=>g.addEventListener("click",e=>{
    const b=e.target.closest("[data-v]");if(!b)return;F["_man_"+g.dataset.chips]=true;
    if(g.dataset.multi==="1")b.setAttribute("aria-pressed",b.getAttribute("aria-pressed")!=="true");
    else{const on=b.getAttribute("aria-pressed")==="true";g.querySelectorAll("[data-v]").forEach(x=>x.setAttribute("aria-pressed","false"));if(!on)b.setAttribute("aria-pressed","true");}
  }));
  const arbAdd=()=>{const v=($("#arbOtro").value||"").trim();if(!v)return;collect();const n=v[0].toUpperCase()+v.slice(1);if(!F.arboles.includes(n))F.arboles=[...F.arboles,n];F._man_arboles=true;drawForm();};
  const ab=$("#arbAdd");if(ab){ab.onclick=arbAdd;$("#arbOtro").onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();arbAdd();}};}
  const sw=$("#sw");const toggle=()=>{collect();F.compartir=!F.compartir;drawForm();$("#sw").focus();};
  sw.onclick=toggle;sw.onkeydown=e=>{if(e.key===" "||e.key==="Enter"){e.preventDefault();toggle();}};
  $("#fecha").onchange=()=>{collect();const mm=luna(F._fechaLocal);$("#moon").innerHTML=`${moonSVG(mm)}<span><b>${mm.fase}</b> · ${mm.ilum}% iluminada</span>`;autoWeather();};
  $("#coords").onchange=()=>{const c=parseCoords($("#coords").value);if(!c){toast("No reconozco esas coordenadas. Ejemplo: 42.6201, -0.3303");return;}collect();setPoint(c.lat,c.lon,null);};
  $("#gps").onclick=()=>useGPS(false);
  $("#pick").onclick=()=>{collect();openPicker(setPoint,F);};
  // ¿Ya no estás allí? Busca el pueblo o la calle y luego afina el punto en el mapa
  cajaLugar($("#locBus"),x=>{collect();openPicker(setPoint,F,x);},"¿Ya no estás allí? Busca pueblo o calle…");
  const esVideo=f=>/^video\//.test(f.type||"")||/\.(mp4|webm|mov|3gp|mkv)$/i.test(f.name||"");
  const onFile=async e=>{const files=[...(e.target.files||[])];if(!files.length)return;collect();const msg=$("#exifmsg");msg.textContent="Preparando…";
    try{const eraPrimera=!F._fotos.length;let ex=null;const avisos=[],fallos=[];let cortado=false;
      // fecha de cada cosa: la de dentro de la foto si la tiene; si no, la del archivo
      const items=[];for(const file of files){if(esVideo(file)){items.push({file,vid:true,d:file.lastModified||Date.now()});continue;}
        const e1=readExif(await file.arrayBuffer());const fd=e1&&exifDate(e1.fecha);items.push({file,vid:false,ex:e1,d:(fd&&Date.parse(fd))||file.lastModified||Date.now()});}
      items.sort(porFecha);
      for(const it of items){
        if(it.vid){if(F._videos.length>=VID.MAX){avisos.push(`Máximo ${VID.MAX} vídeos.`);continue;}
          msg.textContent="Preparando el vídeo…";
          try{const r=await VID.encoger(it.file);const k=VID.nuevaClave();await VID.put(k,r.blob);F._videos.push({key:k,d:it.d});cortado=cortado||r.cortado;}
          catch(err){if(err.message!=="cancelado")fallos.push(err.name==="QuotaExceededError"?"El móvil no tiene sitio para guardar el vídeo.":(err.message||"No se pudo usar un vídeo."));}
          continue;}
        if(F._fotos.length>=MAXF){avisos.push(`Máximo ${MAXF} fotos.`);continue;}
        if(!ex&&it.ex)ex=it.ex;F._fotos.push({data:await blobToDataURL(await compress(it.file)),d:it.d});}
      F._fotos.sort(porFecha);F._videos.sort(porFecha);
      if(!eraPrimera)ex=null; // solo la primera foto rellena ubicación y fecha
      const parts=[];const fromGallery=e.target.id!=="cam";
      if(ex&&ex.lat!=null&&(fromGallery||F.lat==null)){F.lat=ex.lat;F.lon=ex.lon;F.precision_m=null;parts.push("ubicación");if(ex.alt!=null&&F.altitud==null){F.altitud=ex.alt;parts.push("altitud");}}
      const fd=ex&&exifDate(ex.fecha);if(fd&&fromGallery&&!F._edit){F._fechaLocal=fd;parts.push("fecha");}
      drawForm();const m2=$("#exifmsg");
      const txt=[...new Set(avisos)].join(" ")+(cortado?" Un vídeo era largo: se ha guardado solo el primer minuto.":"")+(parts.length?` De la foto se ha cogido: ${parts.join(", ")}.`:" Listo.");
      m2.innerHTML=esc(txt.trim())+(fallos.length?`<br><span class="err">${esc([...new Set(fallos)].join(" "))}</span>`:"");if(parts.length){autoWeather(true);autoTerreno();}
    }catch(err){$("#exifmsg").textContent="No se pudo leer ese archivo. Prueba con otro.";}};
  $("#cam").onchange=onFile;$("#gal").onchange=onFile;vigilaFoto(["#cam","#gal"],$("#exifmsg"),onFile);
  sh.querySelectorAll("video[data-vk]").forEach(async v=>{const u=await VID.urlLocal(v.dataset.vk);if(u)v.src=u+"#t=0.1";});
  sh.querySelectorAll("[data-rmv]").forEach(b=>b.onclick=()=>{collect();const v=F._videos.splice(+b.dataset.rmv,1)[0];if(v&&v.path)F._borrar.push(v.path);drawForm();});
  sh.querySelectorAll("[data-rmf]").forEach(b=>b.onclick=()=>{collect();const f=F._fotos.splice(+b.dataset.rmf,1)[0];if(f&&f.path)F._borrar.push(f.path);drawForm();});
  $("#spg").onclick=e=>{const b=e.target.closest("[data-sp]");if(!b)return;$("#spg").querySelectorAll("[data-sp]").forEach(x=>x.setAttribute("aria-pressed",x===b));$("#especie").value=b.dataset.sp;if(navigator.vibrate)navigator.vibrate(10);};
  $("#altitud").oninput=()=>{F._altManual=true;};$("#orientacion").onchange=()=>{F._oriManual=true;};
  $("#save").onclick=save;
}
async function autoBosque(){
  if(!F||F.lat==null)return;const key=`${F.lat.toFixed(4)},${F.lon.toFixed(4)}`;if(F._mfeKey===key)return;F._mfeKey=key;
  try{const b=await fetchForestal(F.lat,F.lon);if(F._mfeKey!==key||!$("#frm"))return;collect();
    const msg=$("#mfeTxt");
    if(!b.formacion){if(msg)msg.textContent="El Mapa Forestal no marca bosque en este punto.";return;}
    if(!F._man_terreno&&b.terreno){F.terreno=b.terreno;setChips("terreno",[b.terreno]);}
    if(!F._man_arboles&&b.arboles.length){F.arboles=[...new Set([...(F.arboles||[]),...b.arboles])];setChips("arboles",F.arboles);}
    if(msg)msg.textContent=`🌲 Según el Mapa Forestal: ${b.formacion.toLowerCase()}. Puedes cambiarlo.`;
  }catch(e){F._mfeKey="";}
}
async function autoTerreno(){autoBosque();
  if(!F||F.lat==null)return;const key=`${F.lat.toFixed(4)},${F.lon.toFixed(4)}`;if(F._terrKey===key)return;F._terrKey=key;
  const tt=$("#terrTxt");if(tt)tt.textContent="Calculando altitud y orientación…";
  try{const t=await fetchTerreno(F.lat,F.lon);if(F._terrKey!==key)return;F.pendiente=t.pendiente;
    if(!F._altManual){F.altitud=t.altitud;const a=$("#altitud");if(a)a.value=t.altitud;}
    if(!F._oriManual){F.orientacion=t.orientacion;const o=$("#orientacion");if(o)o.value=t.orientacion;}
    const t2=$("#terrTxt");if(t2)t2.textContent=`Calculado con el mapa de relieve: ladera ${t.orientacion==="Llano"?"llana":"orientada al "+t.orientacion.toLowerCase()}, pendiente ${t.pendiente}%.`;
  }catch(e){F._terrKey="";const t2=$("#terrTxt");if(t2)t2.textContent=isNetErr(e)?"Sin cobertura: la altitud y la orientación se calcularán al subirlo.":"";}
}
function setPoint(lat,lon,acc){
  F.lat=+lat.toFixed(6);F.lon=+lon.toFixed(6);F.precision_m=acc!=null?Math.round(acc):null;
  const lt=$("#locTxt");if(lt)lt.textContent=`${coordTxt(F.lat,F.lon)}${F.precision_m?` (±${F.precision_m} m)`:""}`;
  autoWeather(true);autoTerreno();
}
function useGPS(silent){
  if(!navigator.geolocation){if(!silent)toast("Este móvil no da la ubicación");return;}
  const lt=$("#locTxt");if(lt&&F.lat==null)lt.textContent="Buscando tu posición…";
  navigator.geolocation.getCurrentPosition(p=>{if(!F||!$("#frm"))return;collect();setPoint(p.coords.latitude,p.coords.longitude,p.coords.accuracy);
      if(!navigator.onLine&&p.coords.altitude!=null&&!F._altManual&&F.altitud==null){F.altitud=Math.round(p.coords.altitude);const a=$("#altitud");if(a)a.value=F.altitud;}},
    ()=>{const l=$("#locTxt");if(l&&F.lat==null)l.textContent="No se pudo obtener la ubicación. Actívala o elige el punto en el mapa.";},
    {enableHighAccuracy:true,timeout:20000,maximumAge:60000});
}
async function autoWeather(force){
  if(!F||F.lat==null)return;const key=`${F.lat.toFixed(3)},${F.lon.toFixed(3)},${F._fechaLocal.slice(0,13)}`;
  if(!force&&F._wxKey===key)return;if(F._wxKey===key&&F.tiempo&&!F.tiempo.pendiente)return;
  F._wxKey=key;const w=$("#wx");if(w)w.innerHTML='<span class="h">Buscando el tiempo de ese día…</span>';
  try{const t=await fetchTiempo(F.lat,F.lon,F._fechaLocal);if(F._wxKey!==key)return;F.tiempo=t;

    const w2=$("#wx");if(w2)w2.innerHTML=tiempoHTML(t);
    if(!F._man_suelo&&!F._edit&&t.lluvia7!=null&&$("#frm")){collect();F.suelo=sueloPorLluvia(t.lluvia7);setChips("suelo",[F.suelo]);const sm=$("#sueloTxt");if(sm)sm.textContent=`Propuesto por la lluvia de la semana (${t.lluvia7} mm). Cámbialo si no es así.`;}}
  catch(e){F.tiempo={pendiente:true};const w2=$("#wx");if(w2)w2.innerHTML=isNetErr(e)?tiempoHTML(F.tiempo):'<span class="h">No hay datos del tiempo para esa fecha.</span>';}
}
function openPicker(cb,obj,ir){cb=cb||setPoint;obj=obj||F;
  const sh=$("#sheet");const wrap=document.createElement("div");wrap.id="pickWrap";wrap.style.cssText="position:fixed;inset:0;z-index:1500;background:var(--bg)";
  wrap.innerHTML=`<header style="position:absolute;left:0;right:0;top:0;background:var(--surface);border-bottom:1px solid var(--line);padding-top:env(safe-area-inset-top,0px)"><div class="wrap" style="display:flex;gap:10px;align-items:center;padding-block:10px"><button class="btn ghost" id="pkc">Cancelar</button><h2 style="flex:1;font-size:1.2rem">${ir?"Afina el punto exacto":"Mueve el mapa hasta el punto"}</h2></div><div class="wrap" id="pkbus" style="padding-bottom:8px;display:block"></div></header>
   <div id="pickMap"><svg class="crosshair" viewBox="0 0 34 34"><circle cx="17" cy="17" r="6" fill="none" stroke="#a8571f" stroke-width="3"/><path d="M17 0v10M17 24v10M0 17h10M24 17h10" stroke="#a8571f" stroke-width="3"/></svg></div>
   <div class="foot" style="position:absolute"><div class="wrap"><button class="btn primary" id="pko">Usar este punto</button></div></div>`;
  sh.appendChild(wrap);
  const start=ir?[ir.lat,ir.lon]:obj.lat!=null?[obj.lat,obj.lon]:MAP?MAP.getCenter():[41.6,-1.5];
  PICK=L.map("pickMap",{zoomControl:true}).setView(start,ir?Math.min(17,ir.zoom||15):obj.lat!=null?15:(MAP?MAP.getZoom():7));
  const b=baseLayers();b["🛰️ Satélite (IGN, el más detallado de España)"].addTo(PICK);L.control.layers(b,{},{position:"topright"}).addTo(PICK);
  const close=()=>{PICK.remove();PICK=null;wrap.remove();};
  cajaLugar($("#pkbus"),x=>PICK&&PICK.setView([x.lat,x.lon],Math.min(17,x.zoom||14)),"Buscar pueblo o calle…");
  $("#pkc").onclick=close;$("#pko").onclick=()=>{const c=PICK.getCenter();close();cb(c.lat,c.lng,null);};
}
function chipVal(name){const g=document.querySelector(`[data-chips="${name}"]`);if(!g)return undefined;const on=[...g.querySelectorAll('[aria-pressed="true"]')].map(b=>b.dataset.v);return g.dataset.multi==="1"?on:(on[0]||"");}
function collect(){
  if(!$("#frm"))return;
  F.especie=$("#especie").value;F._fechaLocal=$("#fecha").value||F._fechaLocal;F.notas=$("#notas").value.trim();F.titulo=$("#titulo").value.trim();
  F.cantidad=num($("#cantidad").value);F.unidad=$("#unidad").value;F.altitud=num($("#altitud").value);F.orientacion=$("#orientacion").value;
  const txt=v=>(v||[]).join(", ");F.terreno=txt(chipVal("terreno"));F.arboles=chipVal("arboles");F.suelo=txt(chipVal("suelo"));F.estado=txt(chipVal("estado"));F.sanidad=chipVal("sanidad");F.gente=chipVal("gente");F.zona=$("#zona").value.trim();
  const s=chipVal("sitio");if(s!==undefined)F.sitio=s.startsWith("Solo")?"zona":"exacto";
  const sg=typeof subsLeer==="function"?subsLeer("fsg"):undefined;if(sg!==undefined){F._sgElegido=sg!==null;F.extra={...(F.extra||{})};if(sg&&sg.length)F.extra.grupos=sg;else delete F.extra.grupos;}
}
function buildRec(){
  return {id:F.id,user_id:S.me,fecha:new Date(F._fechaLocal).toISOString(),especie:F.especie,cantidad:F.cantidad,unidad:F.unidad,terreno:F.terreno||null,
    arboles:F.arboles&&F.arboles.length?F.arboles:null,altitud:F.altitud!=null?Math.round(F.altitud):null,orientacion:F.orientacion||null,suelo:F.suelo||null,estado:F.estado||null,sanidad:F.sanidad&&F.sanidad.length?F.sanidad:null,gente:F.gente&&F.gente.length?F.gente:null,
    titulo:F.titulo||null,notas:F.notas||null,zona:F.zona||null,lat:F.lat,lon:F.lon,precision_m:F.precision_m,tiempo:F.tiempo||(F.lat!=null?{pendiente:true}:null),luna:luna(F._fechaLocal),
    foto:(F._fotos.find(f=>f.path)||{}).path||null,extra:{...(F.extra||{}),fotos:F._fotos.filter(f=>f.path).map(f=>f.path),videos:F._videos.filter(v=>v.path).map(v=>v.path),orden:[...F._fotos,...F._videos].filter(x=>x.path).sort(porFecha).map(x=>({p:x.path,d:x.d||0}))},compartir:!!F.compartir,sitio:F.sitio||"exacto",editado:new Date().toISOString()};
}
let saving=false;
async function save(){
  if(saving)return;collect();const err=$("#ferr");err.textContent="";
  if(!F.especie){err.textContent="Elige la especie para poder guardar.";$("#spg").scrollIntoView({behavior:"smooth",block:"center"});return;}
  if(F.compartir&&!F._sgElegido&&document.querySelector('[data-sgp="fsg"]')){err.textContent="Elige con quién lo compartes: todo el grupo o un subgrupo.";$('[data-sgp="fsg"]').scrollIntoView({behavior:"smooth",block:"center"});return;}
  if(F.compartir&&F.sitio==="zona"&&!F.zona){err.textContent="Escribe la zona para compartir solo la zona.";$("#zona").focus();return;}
  saving=true;const btn=$("#save");btn.disabled=true;btn.textContent="Guardando…";
  if(F.lat!=null&&(!F.tiempo||F.tiempo.pendiente)&&navigator.onLine){try{F.tiempo=await fetchTiempo(F.lat,F.lon,F._fechaLocal);}catch(e){}}
  if(F.lat!=null&&(F.altitud==null||!F.orientacion)&&navigator.onLine){try{const t=await fetchTerreno(F.lat,F.lon);if(F.altitud==null)F.altitud=t.altitud;if(!F.orientacion)F.orientacion=t.orientacion;}catch(e){}}
  const rec=buildRec();
  try{
    if(!navigator.onLine)throw new Error("network offline");
    const paths=[];for(let k=0;k<F._fotos.length;k++){const f=F._fotos[k];if(f.path){paths.push(f.path);continue;}
      const path=`${S.me}/${F.id}-${Date.now().toString(36)}${k}.jpg`;
      const up=await withTimeout(S.sb.storage.from("fotos").upload(path,await dataURLToBlob(f.data),{upsert:true,contentType:"image/jpeg"}),40000);if(up.error)throw up.error;
      f.path=path;delete f.data;paths.push(path);}
    rec.foto=paths[0]||null;rec.extra={...(rec.extra||{}),fotos:paths};
    for(const v of F._videos){if(v.path||!v.key)continue;const b=await VID.get(v.key);if(!b)continue;
      btn.textContent=`Subiendo vídeo (${VID.mb(b)} MB)…`;const path=`${S.me}/${F.id}-v${Date.now().toString(36)}.${VID.ext(b)}`;
      const up=await withTimeout(S.sb.storage.from("fotos").upload(path,b,{upsert:true,contentType:b.type||"video/webm"}),Math.max(60000,b.size/20));if(up.error)throw up.error;
      VID.del(v.key);v.path=path;delete v.key;}
    rec.extra.videos=F._videos.filter(v=>v.path).map(v=>v.path);rec.extra.orden=[...F._fotos,...F._videos].filter(x=>x.path).sort(porFecha).map(x=>({p:x.path,d:x.d||0}));
    let {error}=await withTimeout(S.sb.from("registros").upsert(rec),20000);
    if(error&&/titulo/.test(error.message||"")){const r2={...rec};if(r2.titulo)r2.notas=r2.notas?r2.titulo+"\n\n"+r2.notas:r2.titulo;delete r2.titulo;({error}=await S.sb.from("registros").upsert(r2));if(!error)toast("Guardado. El título se ha puesto en las notas hasta que actualices la base de datos",4500);}
    if(error&&/sanidad|gente|extra/.test(error.message||"")){const r2={...rec};delete r2.sanidad;delete r2.gente;delete r2.titulo;({error}=await S.sb.from("registros").upsert(r2));if(!error)toast("Guardado, pero falta actualizar la base de datos para guardar el estado y la gente",4500);}
    if(error)throw error;
    if(F._borrar.length)S.sb.storage.from("fotos").remove(F._borrar);
    S.outbox=S.outbox.filter(o=>o.rec.id!==rec.id);LS.set("outbox",S.outbox);
    closeSheet();toast(rec.compartir?"Guardado y compartido con el grupo":"Guardado en tu diario");
    setTab("diario");loadData();
  }catch(e){
    if(isNetErr(e)){
      rec.extra={...(rec.extra||{}),fotos:F._fotos.filter(f=>f.path).map(f=>f.path),videos:F._videos.filter(v=>v.path).map(v=>v.path),orden:[...F._fotos,...F._videos].filter(x=>x.path).sort(porFecha).map(x=>({p:x.path,d:x.d||0}))};rec.foto=(F._fotos.find(f=>f.path)||{}).path||null;
      const vf={};F._videos.filter(v=>v.key).forEach(v=>vf[v.key]=v.d);
      const it={rec,fotos:F._fotos.filter(f=>f.data).map(f=>f.data),fotosD:F._fotos.filter(f=>f.data).map(f=>f.d),videos:F._videos.filter(v=>v.key).map(v=>v.key),vfechas:vf,fechaLocal:F._fechaLocal};
      S.outbox=S.outbox.filter(o=>o.rec.id!==rec.id).concat(it);
      if(!LS.set("outbox",S.outbox)){it.fotos=it.fotos.slice(0,1);if(!LS.set("outbox",S.outbox)){it.fotos=[];LS.set("outbox",S.outbox);toast("Guardado sin las fotos: el móvil no tiene sitio para guardarlas sin conexión.",4500);}else toast("Guardado solo con la primera foto: el móvil no tiene sitio para más sin conexión.",4500);}
      else toast("Sin cobertura: guardado en el móvil, se subirá solo",3500);
      closeSheet();setTab("diario");
    }else{err.textContent="No se pudo guardar: "+(e.message||e);}
  }finally{saving=false;btn.disabled=false;btn.textContent="Guardar";}
}

/* ---------- Grupo y ajustes ---------- */
async function openGroupSheet(){
  const sh=$("#sheet");const admin=S.miembro&&S.miembro.es_admin;const appUrl=location.origin+location.pathname;
  sh.innerHTML=`<header><div class="wrap"><button class="btn ghost" data-close>← Volver</button><h2>Grupo y ajustes</h2></div></header>
  <div class="wrap det">
    ${admin?`<div id="solis"></div>`:""}
    <h3>Quién está en el grupo</h3><div class="members" id="mlist"><p class="h">Cargando…</p></div>
    ${admin?`<h3>Invitar a alguien</h3>
      <form id="inv" class="box" novalidate><label class="f">Su email<input id="iemail" type="email" inputmode="email" placeholder="nombre@correo.com"></label>${typeof subsPicker==="function"?subsPicker("inv",[],"¿En qué subgrupos le metes?",true):""}<button class="btn primary" id="ibtn">Añadir al grupo</button><p class="err" id="ierr"></p></form>
      <div class="box"><span class="fieldlabel">Mensaje para enviarle</span><p style="margin:0" id="imsg">Te he añadido a nuestro Cuaderno de Setas. Abre ${esc(appUrl)} en Chrome, pulsa "Soy nuevo" y crea tu cuenta con este mismo email. Luego en el menú ⋮ elige "Añadir a pantalla de inicio".</p><button class="btn small" id="icopy">Copiar mensaje</button></div>`:""}
    <div id="subgr"></div>
    <h3>Mi cuenta</h3>
    <div class="box"><label class="f">Mi nombre en el grupo<input id="mname" type="text" value="${esc(S.miembro?.nombre||"")}"></label><button class="btn small" id="msave">Guardar nombre</button><span class="h">${esc(S.session?.user?.email||"")}</span></div>
    ${S.installEvt?'<button class="btn primary" id="inst">Instalar la app en este móvil</button>':'<p class="h">Para instalarla: en Chrome, menú ⋮ → "Añadir a pantalla de inicio" o "Instalar aplicación".</p>'}
    <button class="btn ghost" id="lo">Cerrar sesión</button>
  </div>`;
  sh.hidden=false;extrasAjustes(sh);
  sh.querySelector("[data-close]").onclick=closeSheet;
  $("#lo").onclick=async()=>{closeSheet();await logout();};
  $("#msave").onclick=async()=>{const n=$("#mname").value.trim();if(!n)return;const {data,error}=await S.sb.rpc("entrar",{p_nombre:n});if(error){toast("No se pudo guardar");return;}S.miembro=data;LS.set("miembro",data);toast("Nombre guardado");loadMembers();};
  const ins=$("#inst");if(ins)ins.onclick=async()=>{S.installEvt.prompt();await S.installEvt.userChoice;S.installEvt=null;ins.remove();};
  if(admin){
    $("#inv").onsubmit=async e=>{e.preventDefault();const em=$("#iemail").value.trim().toLowerCase();const er=$("#ierr");er.textContent="";
      if(!/^\S+@\S+\.\S+$/.test(em)){er.textContent="Escribe un email válido.";return;}
      const {error}=await S.sb.from("miembros").insert({email:em});
      if(error){er.textContent=/duplicate|unique/i.test(error.message)?"Ese email ya está en el grupo.":"No se pudo añadir: "+error.message;return;}
      const sgi=typeof subsLeer==="function"?subsLeer("inv"):null;if(sgi&&sgi.length)await subsPonerA(em,sgi);
      $("#iemail").value="";toast("Añadido. Ahora envíale el mensaje de abajo.");loadMembers();if(typeof subsPintar==="function")subsPintar();};
    $("#icopy").onclick=async()=>{const t=$("#imsg").textContent;try{await navigator.clipboard.writeText(t);toast("Mensaje copiado");}catch(e){const r=document.createRange();r.selectNodeContents($("#imsg"));getSelection().removeAllRanges();getSelection().addRange(r);}};
  }
  loadMembers();if(admin)loadSolicitudes();if(typeof subsPintar==="function")subsPintar().then(()=>{loadMembers();if(admin)loadSolicitudes();});
}
/* Gente que se ha registrado sin estar invitada: la administradora la acepta o la rechaza */
async function loadSolicitudes(){
  const el=$("#solis");if(!el)return;
  const {data,error}=await S.sb.from("solicitudes").select("*").order("creado");
  if(error||!data||!data.length){el.innerHTML="";return;}
  el.innerHTML=`<h3>🙋 Quieren entrar</h3><div class="members">${data.map(m=>`<div class="member"><div class="n">${esc(m.nombre||m.email.split("@")[0])}<small>${esc(m.email)}</small></div><div class="btns" style="gap:6px"><button class="btn small primary" data-ok="${esc(m.email)}">Aceptar</button><button class="btn small ghost" data-no="${esc(m.email)}">Rechazar</button></div></div>${typeof subsPicker==="function"&&SUBS.lista.length?`<div class="box" style="margin:-4px 0 8px">${subsPicker("sol-"+m.email,[],"Al aceptar, ¿en qué subgrupos le metes?",true)}${subsGente()}</div>`:""}`).join("")}</div>`;
  el.querySelectorAll("[data-ok]").forEach(b=>b.onclick=async()=>{b.disabled=true;const sgs=typeof subsLeer==="function"?subsLeer("sol-"+b.dataset.ok):null;const {error}=await S.sb.rpc("aceptar",{p_email:b.dataset.ok});if(error){toast("No se pudo aceptar");b.disabled=false;return;}if(sgs&&sgs.length){await subsPonerA(b.dataset.ok,sgs);if(typeof subsPintar==="function")subsPintar();}toast("Aceptado. Dile que pulse «Ya me ha aceptado» o que vuelva a abrir la app.",4500);loadSolicitudes();loadMembers();});
  el.querySelectorAll("[data-no]").forEach(b=>b.onclick=async()=>{if(b.dataset.sure!=="1"){b.dataset.sure="1";b.textContent="¿Seguro?";return;}const {error}=await S.sb.from("solicitudes").delete().eq("email",b.dataset.no);if(error){toast("No se pudo");return;}toast("Rechazado");loadSolicitudes();});
}
/* Aviso a la administradora al abrir la app si alguien quiere entrar */
async function avisoSolicitudes(){
  if(!S.miembro||!S.miembro.es_admin||avisoSolicitudes._v)return;avisoSolicitudes._v=1;
  try{const {data}=await S.sb.from("solicitudes").select("email,nombre");if(data&&data.length)toast(`🙋 ${data.length===1?(data[0].nombre||data[0].email)+" quiere":data.length+" personas quieren"} entrar al grupo. Míralo en el botón de Grupo (arriba a la derecha).`,6000);}catch(e){}
}
async function loadMembers(){
  const el=$("#mlist");if(!el)return;
  const {data,error}=await S.sb.from("miembros").select("*").order("creado");
  if(error){el.innerHTML='<p class="h">No se pudo cargar la lista (¿sin conexión?).</p>';return;}
  const admin=S.miembro&&S.miembro.es_admin;
  el.innerHTML=data.map(m=>`<div class="member"><div class="n">${esc(m.nombre||m.email.split("@")[0])}${m.es_admin?' <span class="tag">Admin</span>':""}<small>${esc(m.email)}${m.user_id?"":" · aún no ha entrado"}${typeof subsDePersona==="function"&&subsDePersona(m.email).length?" · 👥 "+esc(subsDePersona(m.email).join(", ")):""}</small></div>${admin&&!m.es_admin?`<button class="btn small danger" data-rm="${esc(m.email)}">Quitar</button>`:""}</div>`).join("");
  el.querySelectorAll("[data-rm]").forEach(b=>b.onclick=async()=>{
    if(b.dataset.sure!=="1"){b.dataset.sure="1";b.textContent="¿Seguro?";return;}
    const {error}=await S.sb.from("miembros").delete().eq("email",b.dataset.rm);if(error){toast("No se pudo quitar");return;}toast("Quitado del grupo");loadMembers();});
}

/* Ojo para ver u ocultar la contraseña (en todos los campos de contraseña) */
function ponOjos(root){(root||document).querySelectorAll('input[type="password"]:not([data-ojo])').forEach(inp=>{
  inp.dataset.ojo="1";const w=document.createElement("span");w.className="pw";inp.parentNode.insertBefore(w,inp);w.appendChild(inp);
  const b=document.createElement("button");b.type="button";b.className="ojo";b.setAttribute("aria-label","Ver la contraseña");b.textContent="👁️";
  b.addEventListener("pointerdown",e=>e.preventDefault());
  b.onclick=e=>{e.preventDefault();const ver=inp.type==="password";inp.type=ver?"text":"password";b.textContent=ver?"🙈":"👁️";b.setAttribute("aria-label",ver?"Ocultar la contraseña":"Ver la contraseña");};
  w.appendChild(b);});}
new MutationObserver(()=>ponOjos()).observe(document.documentElement,{childList:true,subtree:true});
document.addEventListener("DOMContentLoaded",()=>ponOjos());
