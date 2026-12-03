"use strict";
/* Furgo: sitios para dormir con la furgoneta (estilo Park4night, solo para el grupo) */
const FURGO_TIPOS=["Naturaleza","Parking","Área de autocaravanas","Pueblo","Camping"];
const FURGO_DETALLES=["Tranquilo","Llano","Sombra","Vistas","Agua potable","Vaciado de aguas","Baños","Fuente cerca","Cobertura móvil","Sin cobertura","Ruido","Mucha gente","Prohibido pernoctar"];
let G=null;

async function loadFurgo(){
  try{
    const [a,b]=await Promise.all([
      S.sb.from("pernoctas").select("*").order("fecha",{ascending:false}),
      S.sb.from("pernoctas_grupo").select("*").neq("user_id",S.me).order("fecha",{ascending:false}).limit(500)]);
    if(a.error||b.error){const m=(a.error||b.error).message||"";S.furgoErr=/pernoctas|relation|schema cache|does not exist/i.test(m)?"sintabla":"error";return;}
    S.furgo=a.data;S.furgoGroup=b.data;S.furgoErr=null;LS.set("cache_furgo",S.furgo);LS.set("cache_furgoG",S.furgoGroup);
  }catch(e){S.furgoErr=isNetErr(e)?"offline":"error";}
}
function pendingFurgo(){return S.outbox.filter(it=>it.table==="pernocta"||it.table==="pernoctas").map(it=>({...it.rec,_pend:true,_local:it.foto||"",_g:false}));}
const stars=n=>n?`<span class="stars" aria-label="${n} de 5">${"★".repeat(n)}<span>${"★".repeat(5-n)}</span></span>`:"";

function furgoCard(r,g){
  const ph=photoOf(r);
  return `<button class="card" data-fopen="${esc(r.id)}" data-g="${g?1:0}">
    <div class="ph${ph?"":" noimg"} van" ${ph?`style="background-image:url('${esc(ph)}')"`:""}>${ph?"":"🚐"}
      <div class="sp"><b>${esc(r.nombre)}</b>${r.valoracion?`<span class="qty">${"★".repeat(r.valoracion)}</span>`:""}</div></div>
    <div class="bd">
      <div class="meta">${r.tipo?`<span>🏕️ ${esc(r.tipo)}</span>`:""}<span>📅 ${esc(new Date(r.fecha).toLocaleDateString("es-ES",{day:"numeric",month:"short",year:"numeric"}))}</span></div>
      ${r.detalles&&r.detalles.length?`<div class="meta">${r.detalles.slice(0,4).map(d=>`<span>· ${esc(d)}</span>`).join("")}</div>`:""}
      <div class="btns" style="gap:6px">${g?`<span class="who"><span class="avatar">${initials(r.autor)}</span>${esc(r.autor||"Alguien del grupo")}</span>`:r._pend?'<span class="tag warn">⏳ Pendiente de subir</span>':r.compartir?'<span class="tag on">👥 Compartido</span>':'<span class="tag">🔒 Privado</span>'}</div>
    </div></button>`;
}
function renderFurgo(v){
  const mine=[...pendingFurgo(),...S.furgo.filter(r=>!S.outbox.some(o=>o.rec.id===r.id))];
  const aviso=S.furgoErr==="sintabla"?`<p class="notice">Falta un pasito en la base de datos para guardar sitios de furgo. Sonia: mira el último mensaje de Claude.</p>`:S.furgoErr==="offline"?`<p class="notice">Sin conexión: ves lo último que se cargó.</p>`:"";
  v.innerHTML=`${aviso}<section class="hero van-hero"><h2>Sitios para dormir 🚐</h2><p>Guarda dónde habéis pasado la noche con la furgo, con foto, nota y lo que tiene el sitio.</p>
    <button class="btn orange" data-fnew style="position:relative;z-index:1">＋ Añadir sitio</button></section>
    <div class="section-title"><h2>Mis sitios</h2><span>${mine.length}</span></div>
    ${mine.length?`<div class="list">${mine.map(r=>furgoCard(r,false)).join("")}</div>`:`<div class="empty"><div class="ill">🌙</div><h2>Aún no has guardado ningún sitio</h2><p>La próxima vez que paréis a dormir, pulsa "Añadir sitio": la ubicación se coge sola.</p></div>`}
    ${S.furgoGroup.length?`<div class="section-title"><h2>Del grupo</h2><span>${S.furgoGroup.length}</span></div><div class="list">${S.furgoGroup.map(r=>furgoCard(r,true)).join("")}</div>`:""}`;
  v.querySelectorAll("[data-fnew]").forEach(b=>b.onclick=()=>openFurgoForm());
  v.querySelectorAll("[data-fopen]").forEach(b=>b.onclick=()=>openFurgo(b.dataset.fopen,b.dataset.g==="1"));
}
function findFurgo(id,g){return g?S.furgoGroup.find(r=>r.id===id):[...pendingFurgo(),...S.furgo].find(r=>r.id===id);}
function openFurgo(id,g){
  const r=findFurgo(id,g);if(!r)return;const ph=photoOf(r);const sh=$("#sheet");
  sh.innerHTML=`<header><div class="wrap"><button class="btn ghost" data-close>← Volver</button><h2>${esc(r.nombre)}</h2></div></header>
  <div class="wrap det">
    ${ph?`<img class="det-photo" src="${esc(ph)}" alt="Foto de ${esc(r.nombre)}">`:""}
    ${g?`<div><span class="who"><span class="avatar">${initials(r.autor)}</span>Compartido por ${esc(r.autor||"alguien del grupo")}</span></div>`:r._pend?'<div><span class="tag warn">Pendiente de subir</span></div>':`<div class="switch" role="switch" tabindex="0" id="fsw" aria-checked="${!!r.compartir}"><span class="k"></span><span class="tx"><b>Compartir con el grupo</b><span>${r.compartir?"Lo ven los del grupo":"Solo lo ves tú"}</span></span></div>`}
    <div class="panel">
      ${r.valoracion?`<div class="bigstars">${stars(r.valoracion)}</div>`:""}
      ${facts([["Tipo",r.tipo],["Fecha",new Date(r.fecha).toLocaleDateString("es-ES",{day:"numeric",month:"long",year:"numeric"})],["Punto",r.lat!=null?coordTxt(r.lat,r.lon):""]])}
      ${r.detalles&&r.detalles.length?`<div class="chips">${r.detalles.map(d=>`<span class="tag on">${esc(d)}</span>`).join("")}</div>`:""}
      ${r.lat!=null?`<div class="btns"><button class="btn ghost" data-fmap>🗺️ Ver en el mapa</button><a class="btn ghost" href="${gmaps(r.lat,r.lon)}" target="_blank" rel="noopener">🧭 Cómo llegar</a></div>`:""}
    </div>
    ${r.notas?`<div class="panel"><h3>📝 Comentario</h3><p style="white-space:pre-wrap;margin:0">${esc(r.notas)}</p></div>`:""}
  </div>
  ${!g?`<div class="foot"><div class="wrap"><button class="btn danger" data-fdel>Borrar</button><button class="btn primary" data-fedit>Editar</button></div></div>`:""}`;
  sh.hidden=false;sh.scrollTop=0;
  sh.querySelector("[data-close]").onclick=closeSheet;
  const fm=sh.querySelector("[data-fmap]");if(fm)fm.onclick=()=>{closeSheet();setTab("mapa");if(!MAP.hasLayer(FURGO_L))FURGO_L.addTo(MAP);MAP.setView([r.lat,r.lon],15);};
  if(g||r._pend){if(!g&&r._pend){const e=sh.querySelector("[data-fedit]");if(e)e.onclick=()=>openFurgoForm(r);bindFurgoDel(sh,r);}return;}
  const sw=sh.querySelector("#fsw");const tg=async()=>{try{if(!navigator.onLine)throw new Error("network");const {error}=await S.sb.from("pernoctas").update({compartir:!r.compartir}).eq("id",r.id);if(error)throw error;r.compartir=!r.compartir;LS.set("cache_furgo",S.furgo);toast(r.compartir?"Compartido con el grupo":"Ya no se comparte");openFurgo(id,g);}catch(e){toast(isNetErr(e)?"Sin conexión: prueba cuando tengas cobertura.":"No se pudo cambiar.");}};
  sw.onclick=tg;sw.onkeydown=e=>{if(e.key===" "||e.key==="Enter"){e.preventDefault();tg();}};
  sh.querySelector("[data-fedit]").onclick=()=>openFurgoForm(r);
  bindFurgoDel(sh,r);
}
function bindFurgoDel(sh,r){
  const del=sh.querySelector("[data-fdel]");if(!del)return;
  del.onclick=async()=>{
    if(del.dataset.sure!=="1"){del.dataset.sure="1";del.textContent="¿Seguro? Pulsa otra vez";return;}
    del.disabled=true;
    try{
      if(r._pend){S.outbox=S.outbox.filter(o=>o.rec.id!==r.id);LS.set("outbox",S.outbox);}
      else{const {error}=await S.sb.from("pernoctas").delete().eq("id",r.id);if(error)throw error;if(r.foto)await S.sb.storage.from("fotos").remove([r.foto]);}
      S.furgo=S.furgo.filter(x=>x.id!==r.id);LS.set("cache_furgo",S.furgo);closeSheet();render();refreshMapLayers();toast("Sitio borrado");
    }catch(e){del.disabled=false;del.textContent="Borrar";toast(isNetErr(e)?"Sin conexión: bórralo cuando tengas cobertura.":"No se pudo borrar.");}
  };
}

function openFurgoForm(rec){
  if(!S.miembro){toast("Entra primero en tu cuenta");return;}
  const ed=!!rec;
  G=rec?JSON.parse(JSON.stringify(rec)):{id:uuid(),nombre:"",tipo:"",fecha:new Date().toISOString(),lat:null,lon:null,valoracion:0,detalles:[],notas:"",compartir:false,foto:null};
  G._edit=ed;G._fotoData=rec&&rec._pend?rec._local:"";G._fotoChanged=false;
  drawFurgoForm();
  if(!ed)furgoGPS();
}
function drawFurgoForm(){
  const sh=$("#sheet");const ph=G._fotoData||(!G._fotoChanged&&photoOf(G))||"";
  sh.innerHTML=`<header><div class="wrap"><button class="btn ghost" data-close>Cancelar</button><h2>${G._edit?"Editar sitio":"Nuevo sitio para dormir"}</h2></div></header>
  <form class="wrap" id="ffrm" novalidate>
    <fieldset><legend data-i="📷">Foto</legend>
      <div class="photo"><div class="prev${ph?" has":""}">${ph?`<img src="${esc(ph)}" alt="Foto">`:"Sin foto todavía"}</div>
      <div class="btns"><label class="btn orange"><input id="fcam" type="file" accept="image/*" capture="environment" hidden>📷 Hacer foto</label>
      <label class="btn ghost"><input id="fgal" type="file" accept="image/*" hidden>🖼️ De la galería</label>${ph?'<button type="button" class="btn ghost" id="fnofoto">Quitar</button>':""}</div></div>
    </fieldset>
    <fieldset><legend data-i="🚐">El sitio</legend>
      <label class="f">Nombre<input id="fnombre" type="text" placeholder="p. ej. Pinar junto al embalse" value="${esc(G.nombre||"")}"></label>
      <span class="fieldlabel">Tipo de sitio</span>${chipGroup("ftipo",FURGO_TIPOS,G.tipo)}
      <span class="fieldlabel">Valoración</span>
      <div class="starpick" id="fstars">${[1,2,3,4,5].map(n=>`<button type="button" data-n="${n}" aria-label="${n} estrellas" aria-pressed="${n<=(G.valoracion||0)}">★</button>`).join("")}</div>
      <span class="fieldlabel">Qué tiene (marca varios)</span>${chipGroup("fdet",FURGO_DETALLES,G.detalles||[],true)}
    </fieldset>
    <fieldset><legend data-i="📍">Dónde</legend>
      <div class="box"><div id="flocTxt" class="loc">${G.lat!=null?coordTxt(G.lat,G.lon):"Sin punto todavía"}</div>
      <div class="btns"><button type="button" class="btn small ghost" id="fgps">🎯 Mi ubicación</button><button type="button" class="btn small ghost" id="fpick">🗺️ Elegir en el mapa</button></div></div>
    </fieldset>
    <fieldset><legend data-i="📝">Comentario</legend>
      <textarea id="fnotas" placeholder="Cómo se llega, si hubo problemas, a qué hora se llena, si se oye la carretera…">${esc(G.notas||"")}</textarea>
    </fieldset>
    <fieldset><legend data-i="👥">Grupo</legend>
      <div class="switch" role="switch" tabindex="0" id="fsw2" aria-checked="${!!G.compartir}"><span class="k"></span><span class="tx"><b>Compartir con el grupo</b><span>${G.compartir?"Lo verán los del grupo con tu nombre":"Solo lo ves tú"}</span></span></div>
    </fieldset>
    <p id="fferr" class="err" aria-live="polite"></p>
  </form>
  <div class="foot"><div class="wrap"><button class="btn ghost" data-close>Cancelar</button><button class="btn orange" id="fsave">Guardar</button></div></div>`;
  sh.hidden=false;
  sh.querySelectorAll("[data-close]").forEach(b=>b.onclick=closeSheet);
  sh.querySelectorAll("[data-chips]").forEach(g=>g.addEventListener("click",e=>{
    const b=e.target.closest("[data-v]");if(!b)return;
    if(g.dataset.multi==="1")b.setAttribute("aria-pressed",b.getAttribute("aria-pressed")!=="true");
    else{const on=b.getAttribute("aria-pressed")==="true";g.querySelectorAll("[data-v]").forEach(x=>x.setAttribute("aria-pressed","false"));if(!on)b.setAttribute("aria-pressed","true");}
  }));
  $("#fstars").onclick=e=>{const b=e.target.closest("[data-n]");if(!b)return;const n=+b.dataset.n;G.valoracion=G.valoracion===n?0:n;$("#fstars").querySelectorAll("[data-n]").forEach(x=>x.setAttribute("aria-pressed",+x.dataset.n<=G.valoracion));};
  const sw=$("#fsw2");const tg=()=>{collectFurgo();G.compartir=!G.compartir;drawFurgoForm();};sw.onclick=tg;sw.onkeydown=e=>{if(e.key===" "||e.key==="Enter"){e.preventDefault();tg();}};
  $("#fgps").onclick=()=>furgoGPS();
  $("#fpick").onclick=()=>{collectFurgo();openPicker((la,lo)=>{G.lat=+la.toFixed(6);G.lon=+lo.toFixed(6);const t=$("#flocTxt");if(t)t.textContent=coordTxt(G.lat,G.lon);},G);};
  const onFile=async e=>{const file=e.target.files&&e.target.files[0];if(!file)return;collectFurgo();
    try{const ex=readExif(await file.arrayBuffer());G._fotoData=await blobToDataURL(await compress(file));G._fotoChanged=true;
      if(ex&&ex.lat!=null&&(e.target.id==="fgal"||G.lat==null)){G.lat=ex.lat;G.lon=ex.lon;}drawFurgoForm();}catch(err){toast("No se pudo leer esa foto");}};
  $("#fcam").onchange=onFile;$("#fgal").onchange=onFile;
  const nf=$("#fnofoto");if(nf)nf.onclick=()=>{collectFurgo();G._fotoData="";G._fotoChanged=true;drawFurgoForm();};
  $("#fsave").onclick=saveFurgo;
}
function furgoGPS(){
  if(!navigator.geolocation)return;const t=$("#flocTxt");if(t&&G.lat==null)t.textContent="Buscando tu posición…";
  navigator.geolocation.getCurrentPosition(p=>{if(!G||!$("#ffrm"))return;G.lat=+p.coords.latitude.toFixed(6);G.lon=+p.coords.longitude.toFixed(6);const x=$("#flocTxt");if(x)x.textContent=coordTxt(G.lat,G.lon);},
    ()=>{const x=$("#flocTxt");if(x&&G.lat==null)x.textContent="No se pudo obtener la ubicación. Elige el punto en el mapa.";},{enableHighAccuracy:true,timeout:20000,maximumAge:60000});
}
function collectFurgo(){
  if(!$("#ffrm"))return;G.nombre=$("#fnombre").value.trim();G.tipo=chipVal("ftipo")||"";G.detalles=chipVal("fdet")||[];G.notas=$("#fnotas").value.trim();
}
let savingF=false;
async function saveFurgo(){
  if(savingF)return;collectFurgo();const err=$("#fferr");err.textContent="";
  if(!G.nombre){err.textContent="Ponle un nombre al sitio.";$("#fnombre").focus();return;}
  if(G.lat==null){err.textContent="Falta el punto: usa tu ubicación o elígelo en el mapa.";return;}
  savingF=true;const btn=$("#fsave");btn.disabled=true;btn.textContent="Guardando…";
  const path=`${S.me}/furgo-${G.id}.jpg`;
  const rec={id:G.id,user_id:S.me,nombre:G.nombre,tipo:G.tipo||null,fecha:G.fecha,lat:G.lat,lon:G.lon,valoracion:G.valoracion||null,detalles:G.detalles.length?G.detalles:null,notas:G.notas||null,
    foto:G._fotoChanged?(G._fotoData?path:null):(G.foto||null),compartir:!!G.compartir};
  try{
    if(!navigator.onLine)throw new Error("network offline");
    if(G._fotoChanged&&G._fotoData){const up=await withTimeout(S.sb.storage.from("fotos").upload(path,await dataURLToBlob(G._fotoData),{upsert:true,contentType:"image/jpeg"}),40000);if(up.error)throw up.error;delete S.urls[path];}
    const {error}=await withTimeout(S.sb.from("pernoctas").upsert(rec),20000);if(error)throw error;
    if(G._fotoChanged&&!G._fotoData&&G.foto)S.sb.storage.from("fotos").remove([G.foto]);
    S.outbox=S.outbox.filter(o=>o.rec.id!==rec.id);LS.set("outbox",S.outbox);
    closeSheet();toast(rec.compartir?"Sitio guardado y compartido":"Sitio guardado");setTab("furgo");loadData();
  }catch(e){
    if(isNetErr(e)){
      const it={table:"pernoctas",rec:{...rec,foto:G._fotoChanged?null:rec.foto},foto:G._fotoChanged?G._fotoData:"",fechaLocal:""};
      S.outbox=S.outbox.filter(o=>o.rec.id!==rec.id).concat(it);
      if(!LS.set("outbox",S.outbox)){it.foto="";LS.set("outbox",S.outbox);}
      toast("Sin cobertura: guardado en el móvil, se subirá solo",3500);closeSheet();setTab("furgo");
    }else{err.textContent=/pernoctas|relation|schema cache/i.test(e.message||"")?"Falta actualizar la base de datos (mira el mensaje de Claude).":"No se pudo guardar: "+(e.message||e);}
  }finally{savingF=false;btn.disabled=false;btn.textContent="Guardar";}
}
