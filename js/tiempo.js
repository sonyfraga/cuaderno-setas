/* ====================== 🌦️ El tiempo de los próximos 14 días en un sitio ======================
   Gratis (Open-Meteo). Se abre encima de lo que haya (ficha del sitio, mapa, furgo) y al volver sigues donde estabas.
   La última previsión de cada sitio se guarda en el móvil para verla sin cobertura. */
const TIEMPO_COD={0:["☀️","Despejado"],1:["🌤️","Casi despejado"],2:["⛅","Nubes y claros"],3:["☁️","Nublado"],45:["🌫️","Niebla"],48:["🌫️","Niebla con escarcha"],
  51:["🌦️","Llovizna débil"],53:["🌦️","Llovizna"],55:["🌧️","Llovizna fuerte"],56:["🌧️","Llovizna helada"],57:["🌧️","Llovizna helada"],
  61:["🌦️","Lluvia débil"],63:["🌧️","Lluvia"],65:["🌧️","Lluvia fuerte"],66:["🌧️","Lluvia helada"],67:["🌧️","Lluvia helada"],
  71:["🌨️","Nieve débil"],73:["🌨️","Nieve"],75:["❄️","Nieve fuerte"],77:["🌨️","Granizo fino"],80:["🌦️","Chubascos"],81:["🌧️","Chubascos"],82:["⛈️","Chubascos fuertes"],
  85:["🌨️","Chubascos de nieve"],86:["❄️","Chubascos de nieve fuertes"],95:["⛈️","Tormenta"],96:["⛈️","Tormenta con granizo"],99:["⛈️","Tormenta con granizo"]};
const tCod=c=>TIEMPO_COD[c]||["🌡️","—"];
const tNum=v=>v==null?"—":String(Math.round(v*10)/10).replace(".",",");
async function tiempoDatos(lat,lon){
  const k="t14|"+lat.toFixed(2)+","+lon.toFixed(2);
  const u="https://api.open-meteo.com/v1/forecast?latitude="+lat.toFixed(4)+"&longitude="+lon.toFixed(4)+
    "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,snowfall_sum,wind_speed_10m_max,wind_gusts_10m_max,sunrise,sunset"+
    "&hourly=weather_code,temperature_2m,precipitation,precipitation_probability,wind_speed_10m&forecast_days=14&timezone=Europe%2FMadrid";
  try{const r=await withTimeout(fetch(u),15000);if(!r.ok)throw new Error("http "+r.status);const d=await r.json();
    const c=LS.get("tiempo14",{});c[k]={t:Date.now(),d};
    // Solo se guardan los 12 sitios más recientes para no llenar el móvil
    Object.keys(c).sort((a,b)=>c[b].t-c[a].t).slice(12).forEach(x=>delete c[x]);LS.set("tiempo14",c);
    return {d,guardado:null};
  }catch(e){const c=LS.get("tiempo14",{})[k];if(c)return {d:c.d,guardado:c.t};throw e;}
}
function tiempoDiaNombre(iso,i){
  if(i===0)return "Hoy";if(i===1)return "Mañana";
  const d=new Date(iso+"T12:00");const t=d.toLocaleDateString("es-ES",{weekday:"short",day:"numeric",month:"short"}).replace(".","").replace(",","");
  return t.charAt(0).toUpperCase()+t.slice(1);
}
function tiempoResumen(dd){
  const n=dd.time.length;const ll=dd.precipitation_sum||[];
  const tot=ll.reduce((a,b)=>a+(b||0),0);const diasLl=ll.filter(x=>x>=1).length;
  const hel=(dd.temperature_2m_min||[]).map((t,i)=>t!=null&&t<=0?i:-1).filter(i=>i>=0);
  const sem1=ll.slice(0,7).reduce((a,b)=>a+(b||0),0),sem2=ll.slice(7).reduce((a,b)=>a+(b||0),0);
  const p=[];
  p.push(`🌧️ <b>${tNum(tot)} litros</b> en ${n} días (${tNum(sem1)} esta semana y ${tNum(sem2)} la que viene)`+(diasLl?` · llueve ${diasLl} día${diasLl>1?"s":""}`:" · no se espera lluvia"));
  if(hel.length)p.push(`❄️ Helada${hel.length>1?"s":""}: ${hel.slice(0,5).map(i=>tiempoDiaNombre(dd.time[i],i).toLowerCase()).join(", ")}${hel.length>5?"…":""}`);
  const g=(dd.wind_gusts_10m_max||[]).map((v,i)=>v>=60?i:-1).filter(i=>i>=0);
  if(g.length)p.push(`💨 Mucho viento (rachas de más de 60 km/h): ${g.slice(0,4).map(i=>tiempoDiaNombre(dd.time[i],i).toLowerCase()).join(", ")}`);
  return p.map(x=>`<p>${x}</p>`).join("");
}
function tiempoHoras(d,dia){
  const h=d.hourly;if(!h||!h.time)return "";
  const idx=h.time.map((t,i)=>t.slice(0,10)===dia&&+t.slice(11,13)%3===0&&+t.slice(11,13)>=6?i:-1).filter(i=>i>=0);
  if(!idx.length)return "";
  return `<div class="t14horas">${idx.map(i=>{const [ic]=tCod(h.weather_code[i]);const ll=h.precipitation[i];const pp=h.precipitation_probability?h.precipitation_probability[i]:null;
    return `<div><span>${h.time[i].slice(11,16)}</span><span class="ic">${ic}</span><b>${tNum(h.temperature_2m[i])}°</b><small>${ll>=.1?"💧"+tNum(ll):pp!=null&&pp>=20?pp+"%":"&nbsp;"}</small><small>💨${Math.round(h.wind_speed_10m[i])}</small></div>`;}).join("")}</div>`;
}
async function abrirTiempo(lat,lon,nombre){
  lat=+lat;lon=+lon;if(isNaN(lat)||isNaN(lon))return;
  let ov=document.getElementById("tiempo14");if(ov)ov.remove();
  ov=document.createElement("div");ov.id="tiempo14";ov.className="sheet t14";
  ov.innerHTML=`<header><div class="wrap"><button class="btn ghost" data-tclose>← Volver</button><h2>🌦️ ${esc(nombre||"El tiempo")}</h2></div></header>
    <div class="wrap det"><p class="h">Previsión para los próximos 14 días${nombre?"":" en este punto"}.</p><div id="t14c"><p class="h">Cargando el tiempo…</p></div></div>`;
  document.body.appendChild(ov);ov.scrollTop=0;
  const cerrar=()=>{ov.remove();if(history.state&&history.state.t14)history.back();};
  ov.querySelector("[data-tclose]").onclick=cerrar;
  // El botón «atrás» del móvil cierra el tiempo en vez de salir de la app
  try{history.pushState({t14:1},"");}catch(e){}
  const onPop=()=>{window.removeEventListener("popstate",onPop);const o=document.getElementById("tiempo14");if(o)o.remove();};
  window.addEventListener("popstate",onPop);
  const box=ov.querySelector("#t14c");
  let r;try{r=await tiempoDatos(lat,lon);}catch(e){box.innerHTML=`<p class="h">No se ha podido cargar el tiempo. ¿Hay cobertura? Prueba otra vez en un rato.</p>`;return;}
  const d=r.d,dd=d.daily;if(!dd||!dd.time){box.innerHTML='<p class="h">No hay previsión para este punto.</p>';return;}
  box.innerHTML=`${r.guardado?`<div class="permiso ambar">📵 Sin cobertura: es la previsión guardada el ${new Date(r.guardado).toLocaleString("es-ES",{weekday:"long",day:"numeric",hour:"2-digit",minute:"2-digit"})}.</div>`:""}
    <div class="why big">${tiempoResumen(dd)}</div>
    ${d.elevation!=null?`<p class="h">⛰️ Altura del punto: ${Math.round(d.elevation)} m · Toca un día para verlo por horas.</p>`:""}
    <div class="t14lista">${dd.time.map((t,i)=>{const [ic,tx]=tCod(dd.weather_code[i]);const ll=dd.precipitation_sum[i]||0;const pp=dd.precipitation_probability_max?dd.precipitation_probability_max[i]:null;
      const tmin=dd.temperature_2m_min[i],tmax=dd.temperature_2m_max[i];const nieve=dd.snowfall_sum&&dd.snowfall_sum[i]>0;
      return `<div class="t14dia${i===7?" sem2":""}" data-t14="${t}">
        <div class="t14f"><b>${tiempoDiaNombre(t,i)}</b><small>${esc(tx)}</small></div>
        <span class="t14ic" aria-hidden="true">${ic}</span>
        <div class="t14t"><b>${tNum(tmax)}°</b><span class="${tmin!=null&&tmin<=0?"hel":""}">${tNum(tmin)}°${tmin!=null&&tmin<=0?" ❄️":""}</span></div>
        <div class="t14ll${ll>=1?" si":""}"><b>${ll>=.1?"💧 "+tNum(ll)+" l":"—"}</b><small>${pp!=null?pp+" %":""}${nieve?" · nieve":""}</small></div>
        <div class="t14v"><b>💨 ${Math.round(dd.wind_speed_10m_max[i])}</b><small>${dd.wind_gusts_10m_max?"rachas "+Math.round(dd.wind_gusts_10m_max[i]):""}</small></div>
        <div class="t14h" hidden></div></div>`;}).join("")}</div>
    <p class="h">💧 = litros por metro cuadrado · el % es la probabilidad de que llueva · 💨 viento en km/h · ❄️ = helada (bajo cero).<br>Los primeros días son bastante fiables; a partir de unos 7 días es solo una idea de lo que viene y puede cambiar.</p>`;
  box.querySelectorAll("[data-t14]").forEach(el=>el.onclick=()=>{const h=el.querySelector(".t14h");if(!h.hidden){h.hidden=true;el.classList.remove("abierto");return;}
    h.innerHTML=tiempoHoras(d,el.dataset.t14)||'<p class="h">Sin datos por horas.</p>';h.hidden=false;el.classList.add("abierto");});
}
function botonTiempo(lat,lon,nombre,cls){return `<button type="button" class="btn ${cls||"small"}" data-tiempo="${(+lat).toFixed(5)},${(+lon).toFixed(5)}" data-tnom="${esc(nombre||"")}">🌦️ Tiempo 14 días</button>`;}
// Cualquier botón con data-tiempo abre la previsión (sirve en fichas, mapa y furgo sin tocar cada sitio)
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-tiempo]");if(!b)return;e.preventDefault();e.stopPropagation();
  const [la,lo]=b.dataset.tiempo.split(",");abrirTiempo(la,lo,b.dataset.tnom||"");},true);
