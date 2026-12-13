/* Mejoras de diciembre 2026:
   1. Copia de seguridad de tus hallazgos en un archivo que abre Excel
   2. Diario de salidas con resumen de la temporada
   3. Aviso cuando alguien del grupo comparte algo nuevo (al abrir la app)
   4. En el mapa, tus sitios con colores según cómo pintan esta semana
   5. Historial de cada sitio, año a año (en la ficha del sitio) */

/* ---------- 1. Copia en Excel ---------- */
function exportarExcel(){
  const recs=[...pendingRecs(),...S.mine].sort((a,b)=>new Date(a.fecha)-new Date(b.fecha));
  if(!recs.length){toast("Aún no tienes hallazgos que guardar");return;}
  const col=[["Fecha",r=>new Date(r.fecha).toLocaleString("es-ES")],["Seta",r=>r.especie],["Título",r=>r.titulo],["Cantidad",r=>r.cantidad!=null?String(r.cantidad).replace(".",","):""],["Unidad",r=>r.unidad],
    ["Zona",r=>r.zona],["Latitud",r=>r.lat!=null?String(r.lat.toFixed(6)).replace(".",","):""],["Longitud",r=>r.lon!=null?String(r.lon.toFixed(6)).replace(".",","):""],["Google Maps",r=>r.lat!=null?`https://www.google.com/maps?q=${r.lat},${r.lon}`:""],
    ["Altitud (m)",r=>r.altitud],["Orientación",r=>r.orientacion],["Terreno",r=>r.terreno],["Árboles",r=>(r.arboles||[]).join(", ")],["Suelo",r=>r.suelo],["Estado",r=>r.estado],
    ["Lluvia 7 días (mm)",r=>r.tiempo&&r.tiempo.lluvia7!=null?r.tiempo.lluvia7:""],["Lluvia 15 días (mm)",r=>r.tiempo&&r.tiempo.lluvia15!=null?r.tiempo.lluvia15:""],["Luna",r=>r.luna?r.luna.fase:""],
    ["Compartida",r=>r.compartir?"Sí":"No"],["Fotos",r=>fotosReg(r).length],["Notas",r=>r.notas]];
  const cel=v=>{v=v==null?"":String(v);return /[";\n\r]/.test(v)?`"${v.replace(/"/g,'""')}"`:v;};
  const txt="﻿"+[col.map(c=>c[0]).join(";"),...recs.map(r=>col.map(c=>cel(c[1](r))).join(";"))].join("\r\n");
  const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([txt],{type:"text/csv;charset=utf-8"}));
  a.download=`mis-setas-${new Date().toISOString().slice(0,10)}.csv`;document.body.appendChild(a);a.click();
  setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},2000);
  toast(`Copia guardada en Descargas (${recs.length} hallazgos). Se abre con Excel o Google Sheets.`,4500);
}

/* ---------- 2. Diario de salidas ---------- */
// Las rutas terminadas se guardan resumidas (día, km, minutos) para el diario
function guardarSalidaRuta(r){
  if(!r||!r.inicio||!r.pts||r.pts.length<2)return false;let km=0;for(let i=1;i<r.pts.length;i++)km+=dist(r.pts[i-1],r.pts[i])/1000;
  const min=Math.round(((r.fin?new Date(r.fin):Date.now())-new Date(r.inicio))/6e4);const l=LS.get("salidas_rutas",[]).filter(x=>x.inicio!==r.inicio);
  l.push({inicio:r.inicio,dia:localISO(new Date(r.inicio)).slice(0,10),km:Math.round(km*10)/10,min,lat:r.car&&r.car[0],lon:r.car&&r.car[1]});LS.set("salidas_rutas",l.slice(-400));
  // El dibujo del camino se guarda aparte (en el móvil), aligerado para que ocupe poco. No se borra ninguna ruta vieja sin avisar.
  let pts=r.pts;const paso=Math.ceil(pts.length/800);if(paso>1)pts=pts.filter((_,i)=>i%paso===0||i===pts.length-1);
  const g=rutasG().filter(x=>x.inicio!==r.inicio);
  g.push({inicio:r.inicio,fin:r.fin||new Date().toISOString(),nombre:r.nombre||"",hall:hallazgosEnRuta(r).map(x=>x.id),km:Math.round(km*10)/10,min,car:r.car,pts:pts.map(p=>[Math.round(p[0]*1e5)/1e5,Math.round(p[1]*1e5)/1e5])});
  if(!LS.set("rutas_guardadas",g))return false;
  pintarRutasG();return true;
}
/* Capa «Mis rutas guardadas»: solo se ve si la enciendes en las capas (o al pulsar «Ver en el mapa» en Mis rutas) */
let RUTAS_G_L=null;const RUTA_COL=["#1a73e8","#8e24aa","#e53935","#00897b","#f4511e","#3949ab","#6d4c41"];
function pintarRutasG(aviso){
  if(!MAP||!RUTAS_G_L||!MAP.hasLayer(RUTAS_G_L))return;RUTAS_G_L.clearLayers();
  const g=rutasG();if(!g.length){if(aviso!==false)toast("Aún no tienes rutas guardadas. Se guardan al pulsar «Terminar» en 🚗 Coche.",4000);return;}
  g.forEach((r,i)=>{const c=RUTA_COL[i%RUTA_COL.length];const nh=hallDeRutaG(r).length;
    const html=`<b>🥾 ${esc(nombreRuta(r))}</b><br><span class="h">${r.nombre?esc(fechaLarga(localISO(new Date(r.inicio)).slice(0,10)))+" · ":""}${String(r.km).replace(".",",")} km · ${fhRuta(r.min)}${nh?` · 🍄 ${nh} hallazgo${nh>1?"s":""}`:""}</span><div class="btns" style="margin-top:6px;gap:6px"><button class="btn small" data-ver>🔎 Ver entera</button><button class="btn small" data-lista>📋 Nombre y hallazgos</button></div>`;
    const abre=()=>infoMapa(html,d=>{d.querySelector("[data-ver]").onclick=()=>MAP.fitBounds(L.latLngBounds(r.pts).pad(.2));
      d.querySelector("[data-lista]").onclick=()=>{d.hidden=true;openMisRutas(r.inicio);};});
    L.polyline(r.pts,{color:c,weight:4,opacity:.85,interactive:false}).addTo(RUTAS_G_L);
    L.polyline(r.pts,{color:c,weight:22,opacity:0,bubblingMouseEvents:false}).on("click",abre).addTo(RUTAS_G_L); // franja invisible ancha para tocarla con el dedo
    if(r.car)L.marker(r.car,{icon:L.divIcon({className:"",html:`<div class="carpin" style="font-size:16px">🚗</div>`,iconSize:[24,24],iconAnchor:[12,12]})}).on("click",abre).addTo(RUTAS_G_L);});
}
const tempDe=d=>{const y=d.getFullYear();return d.getMonth()>=7?y:y-1;}; // la temporada empieza en agosto
function salidasPorDia(){
  const dias={};const add=k=>dias[k]=dias[k]||{dia:k,recs:[],km:0,min:0};
  [...pendingRecs(),...S.mine].forEach(r=>{const d=new Date(r.fecha);if(isNaN(d))return;add(localISO(d).slice(0,10)).recs.push(r);});
  LS.get("salidas_rutas",[]).forEach(x=>{const o=add(x.dia);o.km+=x.km||0;o.min+=x.min||0;});
  return Object.values(dias).sort((a,b)=>b.dia.localeCompare(a.dia));
}
function openSalidas(){
  const todas=salidasPorDia();const temps=[...new Set(todas.map(s=>tempDe(new Date(s.dia+"T12:00"))))].sort((a,b)=>b-a);
  let sel=temps[0]??tempDe(new Date());const sh=$("#sheet");
  const kg=rs=>rs.reduce((a,r)=>a+(r.unidad!=="unidades"&&r.cantidad?+r.cantidad:0),0);
  const fk=x=>x.toFixed(1).replace(".",",");const fh=m=>m<60?m+" min":Math.floor(m/60)+" h"+(m%60?" "+(m%60)+" min":"");
  const pinta=()=>{
    const l=todas.filter(s=>tempDe(new Date(s.dia+"T12:00"))===sel);
    const tk=l.reduce((a,s)=>a+kg(s.recs),0),km=l.reduce((a,s)=>a+s.km,0),mn=l.reduce((a,s)=>a+s.min,0);
    const sp={};l.forEach(s=>s.recs.forEach(r=>{sp[r.especie]=(sp[r.especie]||0)+(r.unidad!=="unidades"&&r.cantidad?+r.cantidad:0)+.0001;}));
    const top=Object.entries(sp).sort((a,b)=>b[1]-a[1]).slice(0,3);const mejor=l.slice().sort((a,b)=>kg(b.recs)-kg(a.recs))[0];
    sh.innerHTML=`<header><div class="wrap"><button class="btn ghost" data-close>← Volver</button><h2>🥾 Mis salidas</h2></div></header>
    <div class="wrap det">
      <div class="seg" id="salv"><button aria-pressed="true">🥾 Salidas</button><button data-v="cal">📅 Calendario</button><button data-v="res">⚖️ Kilos y resumen</button></div>
      ${temps.length>1?`<div class="chips">${temps.map(t=>`<button class="chip" data-t="${t}" aria-pressed="${t===sel}">Temporada ${t}-${String(t+1).slice(2)}</button>`).join("")}</div>`:""}
      <section class="hero"><h2>Temporada ${sel}-${String(sel+1).slice(2)}</h2>
        <div class="stats"><span class="stat"><b>${l.length}</b>${l.length===1?"día":"días"}</span><span class="stat"><b>${fk(tk)}</b>kg</span>${km?`<span class="stat"><b>${fk(km)}</b>km andados</span>`:""}${mn?`<span class="stat"><b>${String(Math.round(mn/6)/10).replace(".",",")}</b>horas en el monte</span>`:""}</div>
        ${top.length?`<p>🏆 Lo que más: ${top.map(([e,v])=>esc(e.replace(/ \(.*\)/,""))+(v>=.01?` (${fk(v)} kg)`:"")).join(", ")}</p>`:""}
        ${mejor&&kg(mejor.recs)>0?`<p>⭐ Mejor día: ${esc(fechaLarga(mejor.dia))}, ${fk(kg(mejor.recs))} kg</p>`:""}</section>
      ${l.length?`<div class="members">${l.map(s=>{const zonas=[...new Set(s.recs.map(r=>r.zona).filter(Boolean))];const esp=[...new Set(s.recs.map(r=>r.especie.replace(/ \(.*\)/,"")))];
        return `<div class="member"><div class="n">${esc(fechaLarga(s.dia))}<small>${zonas.length?"📍 "+esc(zonas.join(", "))+" · ":""}${esp.length?"🍄 "+esc(esp.join(", ")):"Sin setas apuntadas"}</small>
        <small>${kg(s.recs)?"🧺 "+fk(kg(s.recs))+" kg":""}${s.km?" · 🥾 "+fk(s.km)+" km":""}${s.min?" · ⏱️ "+fh(s.min):""}</small></div></div>`;}).join("")}</div>`:`<p class="h">No hay salidas en esta temporada.</p>`}
      <p class="h">Cada día con setas apuntadas cuenta como una salida. Los km y las horas salen de la ruta que grabas con «🚗 Coche» en el mapa (abajo a la derecha) (al pulsar «Terminar»).</p>
    </div>`;
    sh.hidden=false;sh.querySelector("[data-close]").onclick=closeSheet;
    sh.querySelectorAll("[data-t]").forEach(b=>b.onclick=()=>{sel=+b.dataset.t;pinta();});
    sh.querySelectorAll("#salv [data-v]").forEach(b=>b.onclick=()=>openCalendario(b.dataset.v));
  };
  pinta();sh.scrollTop=0;
}

/* ---------- 3. Novedades del grupo ---------- */
const momentoDe=r=>new Date(r.creado||r.fecha).getTime()||0;
let GRUPO_VISTO_ANTES=0;
function novedadesGrupo(){
  const visto=LS.get("grupo_visto",0);
  if(!visto){LS.set("grupo_visto",Date.now());return;} // la primera vez no avisa de todo lo antiguo
  const nuevos=S.group.filter(r=>momentoDe(r)>visto);marcaGrupo(nuevos.length);
  const avisado=LS.get("grupo_avisado",0);const sinAvisar=nuevos.filter(r=>momentoDe(r)>avisado);
  if(!sinAvisar.length)return;LS.set("grupo_avisado",Math.max(...sinAvisar.map(momentoDe)));
  const quien=[...new Set(sinAvisar.map(r=>r.autor||"Alguien"))].join(", ");
  const que=[...new Set(sinAvisar.map(r=>(r.especie||"setas").replace(/ \(.*\)/,"")))].slice(0,3).join(", ");
  const t=sinAvisar.length===1?`👥 ${quien} ha compartido ${que}`:`👥 ${sinAvisar.length} hallazgos nuevos del grupo`;
  toast(t+(sinAvisar.length>1?` (${que})`:"")+". Míralos en «Grupo».",4500);
  if("Notification" in window&&Notification.permission==="granted"&&document.visibilityState!=="visible")notificar(t,que,"grupo");
}
function marcaGrupo(n){const b=document.querySelector('nav.tabs [data-tab="grupo"]');if(!b)return;let s=b.querySelector(".nbadge");
  if(!n){if(s)s.remove();return;}if(!s){s=document.createElement("span");s.className="nbadge";b.appendChild(s);}s.textContent=n>9?"9+":n;}
function grupoAbierto(){GRUPO_VISTO_ANTES=LS.get("grupo_visto",0);LS.set("grupo_visto",Date.now());marcaGrupo(0);}
const esNuevoGrupo=r=>GRUPO_VISTO_ANTES&&momentoDe(r)>GRUPO_VISTO_ANTES;

/* ---------- 4. Mis sitios en el mapa, según cómo pintan ---------- */
let PINTAN_L=null;
function pintarPintan(){
  if(!MAP||!PINTAN_L||!MAP.hasLayer(PINTAN_L))return;PINTAN_L.clearLayers();
  if(!PREVD||!PREVD.sitios){cargarPrevision().then(()=>pintarPintan()).catch(()=>{});return;}
  const col=p=>p>=60?"#3f9a4e":p>=35?"#e3a21a":"#c9573f";
  PREVD.sitios.forEach((s,i)=>{if(estaOculto(s)||!s.w)return;let p;try{p=prevDe(s);}catch(e){return;}
    const top=p.especies[0];const sp=top?top.especie.replace(/ \(.*\)/,"").replace(/^Boletus .*/,"boletus").toLowerCase():"";
    const ic=L.divIcon({className:"recopin pintan",html:`<span style="background:${col(p.max)}">${MARCA_SITIO[tipoSitio(s)][0]} ${p.max}% ${esc(sp)}</span>`,iconSize:[140,26],iconAnchor:[70,13]});
    const m=L.marker([s.lat,s.lon],{icon:ic,zIndexOffset:500});
    const html=`<b>${MARCA_SITIO[tipoSitio(s)][0]} ${esc(nombreDe(s))} · ${p.max}%</b><br><span class="h">${MARCA_SITIO[tipoSitio(s)][1]} · ${esc(PREV.semaforo(p.max).t)}${top?" · la que más: "+esc(top.especie.replace(/ \(.*\)/,"")):""}${top&&top.hoy.viento!=null?" · 💨 viento "+top.hoy.viento+" km/h":""}</span><div class="btns" style="margin-top:6px;gap:6px"><a class="btn small primary" href="${llevame(s.lat.toFixed(5),s.lon.toFixed(5))}" target="_blank" rel="noopener">🧭 Llévame</a><button class="btn small" data-ficha>Ver todo del sitio</button>${botonTiempo(s.lat,s.lon,nombreDe(s))}</div>`;
    m.on("click",()=>infoMapa(html,d=>{d.querySelector("[data-ficha]").onclick=()=>openSitio(i);}));PINTAN_L.addLayer(m);});
}

/* ---------- 5. Historial del sitio, año a año ---------- */
function historialSitioHTML(recs){
  if(!recs.length)return `<p class="h">Todavía no hay hallazgos en este sitio.</p>`;
  const por={};recs.forEach(r=>{const d=new Date(r.fecha);if(isNaN(d))return;const t=tempDe(d);(por[t]=por[t]||[]).push(r);});
  const fk=x=>x.toFixed(1).replace(".",",");
  return `<div class="members">${Object.keys(por).sort((a,b)=>b-a).map(t=>{const l=por[t];
    const kg=l.reduce((a,r)=>a+(r.unidad!=="unidades"&&r.cantidad?+r.cantidad:0),0);const dias=new Set(l.map(r=>localISO(new Date(r.fecha)).slice(0,10))).size;
    const esp={};l.forEach(r=>{const k=r.especie.replace(/ \(.*\)/,"");esp[k]=(esp[k]||0)+1;});
    const meses=[...new Set(l.map(r=>new Date(r.fecha).toLocaleDateString("es-ES",{month:"long"})))];
    return `<div class="member"><div class="n">Temporada ${t}-${String(+t+1).slice(2)}<small>${dias} día${dias>1?"s":""}${kg?" · 🧺 "+fk(kg)+" kg":""} · ${esc(meses.join(", "))}</small><small>🍄 ${Object.entries(esp).sort((a,b)=>b[1]-a[1]).map(([e,n])=>esc(e)+(n>1?` (${n})`:"")).join(", ")}</small></div></div>`;}).join("")}</div>`;
}

/* ---------- Ficha pequeña abajo del mapa (en vez de la ventana flotante) ---------- */
function infoMapa(html,bind){
  let d=document.getElementById("infomapa");
  if(!d){d=document.createElement("div");d.id="infomapa";d.className="infomapa";document.getElementById("mapWrap").appendChild(d);
    L.DomEvent.disableClickPropagation(d);MAP.on("click",()=>{d.hidden=true;});}
  d.innerHTML=`<button type="button" class="x" aria-label="Cerrar">✕</button>${html}`;d.hidden=false;
  d.querySelector(".x").onclick=()=>{d.hidden=true;};if(bind)bind(d);
}
