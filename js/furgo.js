"use strict";
/* Furgo: sitios para dormir con la furgoneta (estilo Park4night, solo para el grupo) */
const FURGO_TIPOS=["Naturaleza","Parking","Área de autocaravanas","Pueblo","Camping"];// «Camping» también tiene su botón propio arriba
const FURGO_DETALLES=["Tranquilo","Llano","Sombra","Vistas","Junto a río o lago","Cobertura móvil","Sin cobertura"];
const FURGO_SERV=["Agua potable","Fuente cerca","Vaciado de aguas","Vaciado WC químico","Baños","Duchas","Contenedores","Admite perros","Electricidad"];
const FURGO_AVISOS=["Nos echaron","Prohibido pernoctar","Se encharca con lluvia","Pasa la policía","Robos en la zona","Ganado suelto","Barrera de noche","Mucha gente","Ruido"];
const FURGO_ACCESO=["Asfalto","Pista buena","Pista mala","Solo 4x4"];
const FURGO_SUELO=["Firme","Grava","Hierba","Blando o arena","Barro si llueve"];
const FURGO_TAM=["Furgo pequeña","Camper grande","Autocaravana","Cualquiera"];
const FURGO_VIS=["Escondido","Algo visible","Se ve desde la carretera"];
const FURGO_RUIDO=["Silencioso","Algo de ruido","Ruidoso"];
const FURGO_REPE=["Sí","Quizás","No"];
let G=null;
const llevame=(lat,lon)=>`https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}`;

/* Los datos nuevos van en "extra"; los registros antiguos tenían servicios y avisos mezclados en "detalles" */
function fx(r){
  const e={...(r.extra||{})};const det=r.detalles||[];
  e.servicios=e.servicios||det.filter(d=>FURGO_SERV.includes(d));
  e.avisos=e.avisos||det.filter(d=>FURGO_AVISOS.includes(d));
  e.visitas=e.visitas||[];
  return e;
}
const ambiente=r=>(r.detalles||[]).filter(d=>!FURGO_SERV.includes(d)&&!FURGO_AVISOS.includes(d));
const fotosDe=r=>(r.fotos&&r.fotos.length?r.fotos:(r.foto?[r.foto]:[]));
const fotoUrl=p=>S.urls[p]||"";

async function loadFurgo(){
  try{
    const [a,b]=await Promise.all([
      S.sb.from("pernoctas").select("*").order("fecha",{ascending:false}),
      S.sb.from("pernoctas_grupo").select("*").neq("user_id",S.me).order("fecha",{ascending:false}).limit(500)]);
    if(a.error||b.error){const m=(a.error||b.error).message||"";S.furgoErr=/pernoctas|relation|schema cache|does not exist/i.test(m)?"sintabla":"error";return;}
    S.furgo=a.data;S.furgoGroup=b.data;S.furgoErr=null;LS.set("cache_furgo",S.furgo);LS.set("cache_furgoG",S.furgoGroup);
    const extra=[...S.furgo,...S.furgoGroup].flatMap(r=>r.fotos||[]);if(extra.length)await signPhotos(extra);
  }catch(e){S.furgoErr=isNetErr(e)?"offline":"error";}
}
function pendingFurgo(){return S.outbox.filter(it=>it.table==="pernocta"||it.table==="pernoctas").map(it=>({...it.rec,_pend:true,_local:it.foto||(it.fotos&&it.fotos[0])||"",_g:false}));}
const stars=n=>n?`<span class="stars" aria-label="${n} de 5">${"★".repeat(n)}<span>${"★".repeat(5-n)}</span></span>`:"";

/* ---- Lista y filtros ---- */
let FFIL=LS.get("furgo_filtros",{tipo:"",gratis:false,agua:false,perros:false,sinAvisos:false,estrellas:0,quien:"todo",orden:"reciente"});
const FFIL_CHIPS=[["gratis","💶 Gratis"],["agua","💧 Con agua"],["perros","🐕 Perros"],["sinAvisos","✅ Sin avisos"],["estrellas","⭐ 4 o más"]];
function pasaFiltro(r){
  const e=fx(r);
  if(FFIL.tipo&&r.tipo!==FFIL.tipo)return false;
  if(FFIL.gratis&&e.precio!=="Gratis")return false;
  if(FFIL.agua&&!e.servicios.some(s=>/Agua|Fuente/.test(s)))return false;
  if(FFIL.perros&&!e.servicios.includes("Admite perros"))return false;
  if(FFIL.sinAvisos&&e.avisos.length)return false;
  if(FFIL.estrellas&&(r.valoracion||0)<4)return false;
  return true;
}
const ordenar=l=>FFIL.orden==="estrellas"?[...l].sort((a,b)=>(b.valoracion||0)-(a.valoracion||0)):l;
function furgoCard(r,g){
  const fs=fotosDe(r);const ph=r._local||(fs[0]&&fotoUrl(fs[0]))||"";const e=fx(r);
  const ico=[e.servicios.some(s=>/Agua|Fuente/.test(s))?"💧 Agua":"",e.servicios.includes("Admite perros")?"🐕 Perros":"",e.precio==="Gratis"?"💶 Gratis":e.precio==="De pago"?`💶 ${e.precioEur?esc(e.precioEur)+" €":"De pago"}`:"",e.acceso?`🛣️ ${esc(e.acceso)}`:""].filter(Boolean);
  return `<div class="card fcard"><button class="cardbtn" data-fopen="${esc(r.id)}" data-g="${g?1:0}">
    <div class="ph${ph?"":" noimg"} van" ${ph?`style="background-image:url('${esc(ph)}')"`:""}>${ph?"":"🚐"}${fs.length>1?`<span class="nfotos">📷 ${fs.length}</span>`:""}
      <div class="sp"><b>${esc(r.nombre)}</b>${r.valoracion?`<span class="qty">${"★".repeat(r.valoracion)}</span>`:""}</div></div>
    <div class="bd">
      <div class="meta">${r.tipo?`<span>🏕️ ${esc(r.tipo)}</span>`:""}<span>📅 ${esc(new Date(r.fecha).toLocaleDateString("es-ES",{day:"numeric",month:"short",year:"numeric"}))}</span>${e.visitas.length?`<span>🔁 ${e.visitas.length+1} visitas</span>`:""}</div>
      ${ico.length?`<div class="meta">${ico.map(x=>`<span>${x}</span>`).join("")}</div>`:""}
      ${e.avisos.length?`<div class="meta warnline">⚠️ ${esc(e.avisos.join(" · "))}</div>`:""}
      <div class="btns" style="gap:6px">${g?`<span class="who"><span class="avatar">${initials(r.autor)}</span>${esc(r.autor||"Alguien del grupo")}</span>`:r._pend?'<span class="tag warn">⏳ Pendiente de subir</span>':r.compartir?(typeof subsDe==="function"&&subsDe(r).length?`<span class="tag on">👥 Solo ${esc(subsTexto(subsDe(r)))}</span>`:'<span class="tag on">👥 Compartido</span>'):'<span class="tag">🔒 Privado</span>'}</div>
    </div></button>
    ${r.lat!=null?`<a class="llevame" href="${llevame(r.lat,r.lon)}" target="_blank" rel="noopener">🧭 Llévame</a>`:""}</div>`;
}
function renderFurgo(v){
  const mineAll=[...pendingFurgo(),...S.furgo.filter(r=>!S.outbox.some(o=>o.rec.id===r.id))];
  const mine=ordenar(mineAll.filter(pasaFiltro)),grp=ordenar(S.furgoGroup.filter(pasaFiltro));
  const nf=FFIL_CHIPS.filter(([k])=>FFIL[k]).length+(FFIL.tipo?1:0);
  const aviso=S.furgoErr==="sintabla"?`<p class="notice">Falta un pasito en la base de datos para guardar sitios de furgo. Sonia: mira el último mensaje de Claude.</p>`:S.furgoErr==="offline"?`<p class="notice">Sin conexión: ves lo último que se cargó.</p>`:"";
  v.innerHTML=`${aviso}<section class="hero van-hero"><h2>Sitios para dormir 🚐</h2><p>Guarda dónde habéis pasado la noche con la furgo (sitios libres, áreas y campings), con fotos, servicios y avisos.</p>
    <div class="btns" style="position:relative;z-index:1;gap:8px"><button class="btn orange" data-fnew>＋ Añadir sitio</button><button class="btn" data-fcamp>🏕️ Añadir camping</button></div></section>
    <div class="filtros">
      <div class="chips fchips">${FFIL_CHIPS.map(([k,t])=>`<button type="button" class="chip" data-ff="${k}" aria-pressed="${!!FFIL[k]}">${t}</button>`).join("")}</div>
      <div class="frow"><select id="fftipo" aria-label="Tipo de sitio"><option value="">Tipo: todos</option>${FURGO_TIPOS.map(t=>`<option${FFIL.tipo===t?" selected":""}>${t}</option>`).join("")}</select>
      <select id="fforden" aria-label="Orden"><option value="reciente"${FFIL.orden==="reciente"?" selected":""}>Recientes</option><option value="estrellas"${FFIL.orden==="estrellas"?" selected":""}>Mejor valorados</option></select>
      <select id="ffquien" aria-label="De quién"><option value="todo">De todos</option><option value="mios"${FFIL.quien==="mios"?" selected":""}>Míos</option><option value="grupo"${FFIL.quien==="grupo"?" selected":""}>Del grupo</option></select></div>
      ${nf?`<button class="btn small ghost" id="ffreset">Quitar filtros (${nf})</button>`:""}
    </div>
    ${FFIL.quien!=="grupo"?`<div class="section-title"><h2>Mis sitios</h2><span>${mine.length}${mine.length!==mineAll.length?" de "+mineAll.length:""}</span></div>
    ${mine.length?`<div class="list">${mine.map(r=>furgoCard(r,false)).join("")}</div>`:mineAll.length?`<p class="h">Ninguno de tus sitios cumple los filtros.</p>`:`<div class="empty"><div class="ill">🌙</div><h2>Aún no has guardado ningún sitio</h2><p>La próxima vez que paréis a dormir, pulsa "Añadir sitio": la ubicación se coge sola.</p></div>`}`:""}
    ${FFIL.quien!=="mios"&&S.furgoGroup.length?`<div class="section-title"><h2>Del grupo</h2><span>${grp.length}</span></div>${grp.length?`<div class="list">${grp.map(r=>furgoCard(r,true)).join("")}</div>`:`<p class="h">Ninguno cumple los filtros.</p>`}`:""}`;
  v.querySelectorAll("[data-fnew]").forEach(b=>b.onclick=()=>openFurgoForm());
  v.querySelectorAll("[data-fcamp]").forEach(b=>b.onclick=()=>openFurgoForm({id:uuid(),nombre:"",tipo:"Camping",fecha:new Date().toISOString(),lat:null,lon:null,valoracion:0,detalles:[],notas:"",compartir:false,foto:null,fotos:[],extra:{},_nuevo:true}));
  v.querySelectorAll("[data-fopen]").forEach(b=>b.onclick=()=>openFurgo(b.dataset.fopen,b.dataset.g==="1"));
  const guarda=()=>{LS.set("furgo_filtros",FFIL);renderFurgo(v);};
  v.querySelectorAll("[data-ff]").forEach(b=>b.onclick=()=>{const k=b.dataset.ff;FFIL[k]=k==="estrellas"?(FFIL[k]?0:4):!FFIL[k];guarda();});
  $("#fftipo").onchange=e=>{FFIL.tipo=e.target.value;guarda();};$("#fforden").onchange=e=>{FFIL.orden=e.target.value;guarda();};$("#ffquien").onchange=e=>{FFIL.quien=e.target.value;guarda();};
  const rs=$("#ffreset");if(rs)rs.onclick=()=>{FFIL={...FFIL,tipo:"",gratis:false,agua:false,perros:false,sinAvisos:false,estrellas:0};guarda();};
}

/* ---- Ficha del sitio ---- */
function findFurgo(id,g){return g?S.furgoGroup.find(r=>r.id===id):[...pendingFurgo(),...S.furgo].find(r=>r.id===id);}
function setasCerca(r){
  if(r.lat==null||!window.PREV)return [];
  const recs=[...S.mine,...S.group].filter(x=>x.lat!=null&&PREV.kmEntre(x,r)<15);
  const sp={};recs.forEach(x=>{const k=x.especie||"Otra";sp[k]=(sp[k]||0)+1;});
  return Object.entries(sp).sort((a,b)=>b[1]-a[1]);
}
function openFurgo(id,g){
  const r=findFurgo(id,g);if(!r)return;const e=fx(r);const sh=$("#sheet");
  const fotos=r._pend?(r._local?[r._local]:[]):fotosDe(r).map(fotoUrl).filter(Boolean);
  const amb=ambiente(r);const sc=setasCerca(r);
  sh.innerHTML=`<header><div class="wrap"><button class="btn ghost" data-close>← Volver</button><h2>${esc(r.nombre)}</h2></div></header>
  <div class="wrap det">
    ${fotos.length?`<div class="gallery">${fotos.map((u,i)=>`<img src="${esc(u)}" alt="Foto ${i+1} de ${esc(r.nombre)}" loading="lazy">`).join("")}</div>`:""}
    ${g?`<div><span class="who"><span class="avatar">${initials(r.autor)}</span>Compartido por ${esc(r.autor||"alguien del grupo")}${typeof subsDe==="function"&&subsDe(r).length?" · solo con "+esc(subsTexto(subsDe(r))):""}</span></div>`:r._pend?'<div><span class="tag warn">Pendiente de subir</span></div>':`<div class="switch" role="switch" tabindex="0" id="fsw" aria-checked="${!!r.compartir}"><span class="k"></span><span class="tx"><b>Compartir con el grupo</b><span>${r.compartir?"Lo ven los del grupo":"Solo lo ves tú"}</span></span></div>`}
    ${r.lat!=null?`<a class="btn orange" href="${llevame(r.lat,r.lon)}" target="_blank" rel="noopener">🧭 Llévame (Google Maps)</a>`:""}
    ${r.lat!=null?botonTiempo(r.lat,r.lon,r.nombre,""):""}
    ${e.avisos.length?`<div class="permiso rojo"><b>⚠️ Avisos</b><br>${esc(e.avisos.join(" · "))}</div>`:""}
    <div class="panel">
      ${r.valoracion?`<div class="bigstars">${stars(r.valoracion)}</div>`:""}
      ${facts([["Tipo",r.tipo],["Precio",e.precio==="De pago"?(e.precioEur?e.precioEur+" € la noche":"De pago"):e.precio],["Acceso",e.acceso],["Suelo",e.suelo],["Tamaño máximo",e.tamano],["Visibilidad",e.visible],["Ruido",e.ruido],["Primera vez",new Date(r.fecha).toLocaleDateString("es-ES",{day:"numeric",month:"long",year:"numeric"})]])}
      ${amb.length?`<span class="fieldlabel">Cómo es</span><div class="chips">${amb.map(d=>`<span class="tag on">${esc(d)}</span>`).join("")}</div>`:""}
      ${e.servicios.length?`<span class="fieldlabel">Servicios</span><div class="chips">${e.servicios.map(d=>`<span class="tag on">${esc(d)}</span>`).join("")}</div>`:""}
      ${r.lat!=null?`<div class="btns"><button class="btn ghost" data-fmap>🗺️ Ver en el mapa</button></div><p class="h">📍 ${coordTxt(r.lat,r.lon)}</p>`:""}
    </div>
    ${r.notas?`<div class="panel"><h3>📝 Comentario</h3><p style="white-space:pre-wrap;margin:0">${esc(r.notas)}</p></div>`:""}
    <div class="panel"><h3>🔁 Visitas</h3>
      <ul class="plain visitas"><li><b>${new Date(r.fecha).toLocaleDateString("es-ES",{day:"numeric",month:"short",year:"numeric"})}</b> · primera vez</li>
      ${e.visitas.map(x=>`<li><b>${esc(new Date(x.fecha+"T12:00").toLocaleDateString("es-ES",{day:"numeric",month:"short",year:"numeric"}))}</b>${x.noches?` · ${x.noches} noche${x.noches>1?"s":""}`:""}${x.tiempo?` · ${esc(x.tiempo)}`:""}${x.repe?` · Repetiríamos: <b>${esc(x.repe)}</b>`:""}${x.nota?`<br><span class="h">${esc(x.nota)}</span>`:""}</li>`).join("")}</ul>
      ${!g&&!r._pend?`<div id="visform"></div><button class="btn small" id="visadd">＋ Hemos vuelto: añadir visita</button>`:""}</div>
    ${sc.length?`<div class="panel"><h3>🍄 Setas cerca (a menos de 15 km)</h3><ul class="plain">${sc.slice(0,6).map(([s,n])=>`<li>${spDot(s)} ${esc(s)}: <b>${n}</b> registro${n>1?"s":""}</li>`).join("")}</ul></div>`:""}
  </div>
  ${!g?`<div class="foot"><div class="wrap"><button class="btn danger" data-fdel>Borrar</button><button class="btn primary" data-fedit>Editar</button></div></div>`:""}`;
  sh.hidden=false;sh.scrollTop=0;
  sh.querySelector("[data-close]").onclick=closeSheet;
  const fm=sh.querySelector("[data-fmap]");if(fm)fm.onclick=()=>{closeSheet();setTab("mapa");if(!MAP.hasLayer(FURGO_L))FURGO_L.addTo(MAP);MAP.setView([r.lat,r.lon],15);};
  if(g||r._pend){if(!g&&r._pend){const ed=sh.querySelector("[data-fedit]");if(ed)ed.onclick=()=>openFurgoForm(r);bindFurgoDel(sh,r);}return;}
  const sw=sh.querySelector("#fsw");const tg=async()=>{try{if(!navigator.onLine)throw new Error("network");const {error}=await S.sb.from("pernoctas").update({compartir:!r.compartir}).eq("id",r.id);if(error)throw error;r.compartir=!r.compartir;LS.set("cache_furgo",S.furgo);toast(r.compartir?"Compartido con el grupo":"Ya no se comparte");openFurgo(id,g);}catch(er){toast(isNetErr(er)?"Sin conexión: prueba cuando tengas cobertura.":"No se pudo cambiar.");}};
  sw.onclick=tg;sw.onkeydown=ev=>{if(ev.key===" "||ev.key==="Enter"){ev.preventDefault();tg();}};
  if(typeof subsFicha==="function"){const sf=subsFicha(r,ids=>subsGuardaExtra("pernoctas",r,ids));if(sf)sw.after(sf);}
  sh.querySelector("[data-fedit]").onclick=()=>openFurgoForm(r);
  sh.querySelector("#visadd").onclick=()=>visitaForm(r);
  bindFurgoDel(sh,r);
}
function visitaForm(r){
  const box=$("#visform");$("#visadd").hidden=true;
  box.innerHTML=`<div class="box"><div class="row2"><label class="f">Fecha<input type="date" id="vfecha" value="${dayStr(new Date())}"></label><label class="f">Noches<input type="number" id="vnoches" min="1" value="1" inputmode="numeric"></label></div>
    <span class="fieldlabel">¿Repetiríamos?</span>${chipGroup("vrepe",FURGO_REPE,"Sí")}
    <label class="f">Nota (opcional)<input type="text" id="vnota" placeholder="p. ej. En agosto estaba lleno"></label>
    <div class="btns"><button class="btn small ghost" id="vcancel">Cancelar</button><button class="btn small primary" id="vsave">Guardar visita</button></div><p class="err" id="verr"></p></div>`;
  box.querySelectorAll("[data-chips]").forEach(g=>g.addEventListener("click",e=>{const b=e.target.closest("[data-v]");if(!b)return;g.querySelectorAll("[data-v]").forEach(x=>x.setAttribute("aria-pressed","false"));b.setAttribute("aria-pressed","true");}));
  $("#vcancel").onclick=()=>{box.innerHTML="";$("#visadd").hidden=false;};
  $("#vsave").onclick=async()=>{const btn=$("#vsave");btn.disabled=true;btn.textContent="Guardando…";
    const v={fecha:$("#vfecha").value||dayStr(new Date()),noches:+$("#vnoches").value||1,repe:chipVal("vrepe")||"",nota:$("#vnota").value.trim()};
    try{if(!navigator.onLine)throw new Error("network");
      try{const t=await fetchTiempo(r.lat,r.lon,v.fecha+"T22:00");v.tiempo=[t.cielo,t.tmin!=null?`${Math.round(t.tmin)} a ${Math.round(t.tmax)} °C`:"",t.lluvia24>0?t.lluvia24+" mm":""].filter(Boolean).join(", ");}catch(e){}
      const ex={...(r.extra||{}),visitas:[...fx(r).visitas,v].sort((a,b)=>a.fecha.localeCompare(b.fecha))};
      const {error}=await S.sb.from("pernoctas").update({extra:ex}).eq("id",r.id);if(error)throw error;
      r.extra=ex;LS.set("cache_furgo",S.furgo);toast("Visita guardada");openFurgo(r.id,false);
    }catch(e){btn.disabled=false;btn.textContent="Guardar visita";$("#verr").textContent=isNetErr(e)?"Sin conexión: guárdala cuando tengas cobertura.":"No se pudo guardar: "+(e.message||e);}};
}
function bindFurgoDel(sh,r){
  const del=sh.querySelector("[data-fdel]");if(!del)return;
  del.onclick=async()=>{
    if(del.dataset.sure!=="1"){del.dataset.sure="1";del.textContent="¿Seguro? Pulsa otra vez";return;}
    del.disabled=true;
    try{
      if(r._pend){S.outbox=S.outbox.filter(o=>o.rec.id!==r.id);LS.set("outbox",S.outbox);}
      else{const {error}=await S.sb.from("pernoctas").delete().eq("id",r.id);if(error)throw error;const fs=fotosDe(r);if(fs.length)await S.sb.storage.from("fotos").remove(fs);}
      S.furgo=S.furgo.filter(x=>x.id!==r.id);LS.set("cache_furgo",S.furgo);closeSheet();render();refreshMapLayers();toast("Sitio borrado");
    }catch(e){del.disabled=false;del.textContent="Borrar";toast(isNetErr(e)?"Sin conexión: bórralo cuando tengas cobertura.":"No se pudo borrar.");}
  };
}

/* ---- Formulario ---- */
function openFurgoForm(rec){
  if(!S.miembro){toast("Entra primero en tu cuenta");return;}
  const ed=!!rec;
  G=rec?JSON.parse(JSON.stringify(rec)):{id:uuid(),nombre:"",tipo:"",fecha:new Date().toISOString(),lat:null,lon:null,valoracion:0,detalles:[],notas:"",compartir:false,foto:null,fotos:[],extra:{}};
  G._edit=ed&&!rec._nuevo;delete G._nuevo;G._x=fx(G);G.detalles=ambiente(G);
  // Fotos: las ya subidas (rutas) y las nuevas (imágenes en el móvil)
  G._fotos=rec&&rec._pend?(rec._local?[{data:rec._local}]:[]):fotosDe(G).map(p=>({path:p}));G._borrar=[];
  drawFurgoForm();
  if(!G._edit)furgoGPS();
}
function drawFurgoForm(){
  const sh=$("#sheet");const x=G._x;
  const thumbs=G._fotos.map((f,i)=>{const u=f.data||fotoUrl(f.path);return `<div class="thumb">${u?`<img src="${esc(u)}" alt="Foto ${i+1}">`:"📷"}<button type="button" data-rmf="${i}" aria-label="Quitar foto">✕</button>${i===0?'<span>Portada</span>':""}</div>`;}).join("");
  sh.innerHTML=`<header><div class="wrap"><button class="btn ghost" data-close>Cancelar</button><h2>${G._edit?"Editar sitio":G.tipo==="Camping"?"Nuevo camping":"Nuevo sitio para dormir"}</h2></div></header>
  <form class="wrap" id="ffrm" novalidate>
    <fieldset><legend data-i="📷">Fotos</legend>
      ${thumbs?`<div class="thumbs">${thumbs}</div>`:'<div class="photo"><div class="prev">Sin fotos todavía</div></div>'}
      <div class="btns"><label class="btn orange pick"><input id="fcam" type="file" accept="image/*" capture="environment">📷 Hacer foto</label>
      <label class="btn ghost pick"><input id="fgal" type="file" accept="image/*" multiple>🖼️ De la galería</label></div>
      <p class="h">Puedes poner hasta 6. La primera es la portada.</p>
    </fieldset>
    <fieldset><legend data-i="🚐">El sitio</legend>
      <label class="f">Nombre<input id="fnombre" type="text" placeholder="p. ej. Pinar junto al embalse" value="${esc(G.nombre||"")}"></label>
      <span class="fieldlabel">Tipo de sitio</span>${chipGroup("ftipo",FURGO_TIPOS,G.tipo)}
      <span class="fieldlabel">Valoración</span>
      <div class="starpick" id="fstars">${[1,2,3,4,5].map(n=>`<button type="button" data-n="${n}" aria-label="${n} estrellas" aria-pressed="${n<=(G.valoracion||0)}">★</button>`).join("")}</div>
      <span class="fieldlabel">Cómo es (marca varios)</span>${chipGroup("fdet",FURGO_DETALLES,G.detalles||[],true)}
      <span class="fieldlabel">Precio</span>${chipGroup("fprecio",["Gratis","De pago"],x.precio||"")}
      <label class="f" id="feurw" ${x.precio==="De pago"?"":"hidden"}>Euros por noche<input id="feur" type="text" inputmode="decimal" value="${esc(x.precioEur||"")}"></label>
    </fieldset>
    <fieldset><legend data-i="🛣️">Llegar y aparcar</legend>
      <span class="fieldlabel">Acceso <small class="h">(puedes marcar varios)</small></span>${chipGroup("facc",FURGO_ACCESO,x.acceso||"",true)}
      <span class="fieldlabel">Suelo <small class="h">(puedes marcar varios)</small></span>${chipGroup("fsue",FURGO_SUELO,x.suelo||"",true)}
      <span class="fieldlabel">Tamaño máximo que cabe</span>${chipGroup("ftam",FURGO_TAM,x.tamano||"")}
      <span class="fieldlabel">¿Se ve desde la carretera?</span>${chipGroup("fvis",FURGO_VIS,x.visible||"")}
      <span class="fieldlabel">Ruido</span>${chipGroup("fruido",FURGO_RUIDO,x.ruido||"")}
    </fieldset>
    <fieldset><legend data-i="🚿">Servicios</legend>${chipGroup("fserv",FURGO_SERV,x.servicios||[],true)}</fieldset>
    <fieldset><legend data-i="⚠️">Avisos para el grupo</legend>${chipGroup("favis",FURGO_AVISOS,x.avisos||[],true)}</fieldset>
    <fieldset><legend data-i="📍">Dónde</legend>
      <div class="box"><div id="flocTxt" class="loc">${G.lat!=null?coordTxt(G.lat,G.lon):"Sin punto todavía"}</div>
      <div class="btns"><button type="button" class="btn small ghost" id="fgps">🎯 Mi ubicación</button><button type="button" class="btn small ghost" id="fpick">🗺️ Elegir en el mapa</button></div></div>
    </fieldset>
    <fieldset><legend data-i="📝">Comentario</legend>
      <textarea id="fnotas" placeholder="Cómo se llega, si hubo problemas, a qué hora se llena, si se oye la carretera…">${esc(G.notas||"")}</textarea>
    </fieldset>
    <fieldset><legend data-i="👥">Grupo</legend>
      <div class="switch" role="switch" tabindex="0" id="fsw2" aria-checked="${!!G.compartir}"><span class="k"></span><span class="tx"><b>Compartir con el grupo</b><span>${G.compartir?"Lo verán los del grupo con tu nombre":"Solo lo ves tú"}</span></span></div>
      ${G.compartir&&typeof subsPicker==="function"?subsPicker("ffsg",(G._x||{}).grupos):""}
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
    if(g.dataset.chips==="fprecio")$("#feurw").hidden=chipVal("fprecio")!=="De pago";
  }));
  $("#fstars").onclick=e=>{const b=e.target.closest("[data-n]");if(!b)return;const n=+b.dataset.n;G.valoracion=G.valoracion===n?0:n;$("#fstars").querySelectorAll("[data-n]").forEach(x=>x.setAttribute("aria-pressed",+x.dataset.n<=G.valoracion));};
  const sw=$("#fsw2");const tg=()=>{collectFurgo();G.compartir=!G.compartir;drawFurgoForm();};sw.onclick=tg;sw.onkeydown=e=>{if(e.key===" "||e.key==="Enter"){e.preventDefault();tg();}};
  $("#fgps").onclick=()=>furgoGPS();
  $("#fpick").onclick=()=>{collectFurgo();openPicker((la,lo)=>{G.lat=+la.toFixed(6);G.lon=+lo.toFixed(6);const t=$("#flocTxt");if(t)t.textContent=coordTxt(G.lat,G.lon);},G);};
  const onFile=async e=>{const files=[...(e.target.files||[])];if(!files.length)return;collectFurgo();
    for(const file of files){if(G._fotos.length>=6){toast("Máximo 6 fotos");break;}
      try{const ex=readExif(await file.arrayBuffer());G._fotos.push({data:await blobToDataURL(await compress(file))});
        if(ex&&ex.lat!=null&&G.lat==null){G.lat=ex.lat;G.lon=ex.lon;}}catch(err){toast("No se pudo leer una foto");}}
    drawFurgoForm();};
  $("#fcam").onchange=onFile;$("#fgal").onchange=onFile;if(typeof vigilaFoto==="function")vigilaFoto(["#fcam","#fgal"],null,onFile);
  sh.querySelectorAll("[data-rmf]").forEach(b=>b.onclick=()=>{collectFurgo();const f=G._fotos.splice(+b.dataset.rmf,1)[0];if(f&&f.path)G._borrar.push(f.path);drawFurgoForm();});
  $("#fsave").onclick=saveFurgo;
}
function furgoGPS(){
  if(!navigator.geolocation)return;const t=$("#flocTxt");if(t&&G.lat==null)t.textContent="Buscando tu posición…";
  navigator.geolocation.getCurrentPosition(p=>{if(!G||!$("#ffrm"))return;G.lat=+p.coords.latitude.toFixed(6);G.lon=+p.coords.longitude.toFixed(6);const x=$("#flocTxt");if(x)x.textContent=coordTxt(G.lat,G.lon);},
    ()=>{const x=$("#flocTxt");if(x&&G.lat==null)x.textContent="No se pudo obtener la ubicación. Elige el punto en el mapa.";},{enableHighAccuracy:true,timeout:20000,maximumAge:60000});
}
function collectFurgo(){
  if(!$("#ffrm"))return;G.nombre=$("#fnombre").value.trim();G.tipo=chipVal("ftipo")||"";G.detalles=chipVal("fdet")||[];G.notas=$("#fnotas").value.trim();
  const x=G._x;x.precio=chipVal("fprecio")||"";x.precioEur=x.precio==="De pago"?$("#feur").value.trim():"";
  x.acceso=(chipVal("facc")||[]).join(", ");x.suelo=(chipVal("fsue")||[]).join(", ");x.tamano=chipVal("ftam")||"";x.visible=chipVal("fvis")||"";x.ruido=chipVal("fruido")||"";
  x.servicios=chipVal("fserv")||[];x.avisos=chipVal("favis")||[];
  const sg=typeof subsLeer==="function"?subsLeer("ffsg"):undefined;if(sg!==undefined)x.grupos=sg;
}
let savingF=false;
async function saveFurgo(){
  if(savingF)return;collectFurgo();const err=$("#fferr");err.textContent="";
  if(!G.nombre){err.textContent="Ponle un nombre al sitio.";$("#fnombre").focus();return;}
  if(G.lat==null){err.textContent="Falta el punto: usa tu ubicación o elígelo en el mapa.";return;}
  savingF=true;const btn=$("#fsave");btn.disabled=true;btn.textContent="Guardando…";
  const x={...G._x};Object.keys(x).forEach(k=>{if(x[k]===""||(Array.isArray(x[k])&&!x[k].length&&k!=="visitas"))delete x[k];});
  const rec={id:G.id,user_id:S.me,nombre:G.nombre,tipo:G.tipo||null,fecha:G.fecha,lat:G.lat,lon:G.lon,valoracion:G.valoracion||null,detalles:G.detalles.length?G.detalles:null,notas:G.notas||null,
    compartir:!!G.compartir,extra:x};
  const nuevas=G._fotos.filter(f=>f.data);const viejas=G._fotos.filter(f=>f.path).map(f=>f.path);
  try{
    if(!navigator.onLine)throw new Error("network offline");
    const paths=[];
    for(const f of G._fotos){if(f.path){paths.push(f.path);continue;}
      const path=`${S.me}/furgo-${G.id}-${Date.now().toString(36)}${paths.length}.jpg`;
      const up=await withTimeout(S.sb.storage.from("fotos").upload(path,await dataURLToBlob(f.data),{upsert:true,contentType:"image/jpeg"}),40000);if(up.error)throw up.error;
      paths.push(path);f.path=path;delete f.data;}
    rec.fotos=paths.length?paths:null;rec.foto=paths[0]||null;
    const {error}=await withTimeout(S.sb.from("pernoctas").upsert(rec),20000);if(error)throw error;
    if(G._borrar.length)S.sb.storage.from("fotos").remove(G._borrar);
    S.outbox=S.outbox.filter(o=>o.rec.id!==rec.id);LS.set("outbox",S.outbox);
    closeSheet();toast(rec.compartir?"Sitio guardado y compartido":"Sitio guardado");setTab("furgo");loadData();
  }catch(e){
    if(isNetErr(e)){
      rec.fotos=viejas.length?viejas:null;rec.foto=viejas[0]||null;
      const it={table:"pernoctas",rec,fotos:nuevas.map(f=>f.data),fechaLocal:""};
      S.outbox=S.outbox.filter(o=>o.rec.id!==rec.id).concat(it);
      if(!LS.set("outbox",S.outbox)){it.fotos=it.fotos.slice(0,1);if(!LS.set("outbox",S.outbox)){it.fotos=[];LS.set("outbox",S.outbox);}}
      toast("Sin cobertura: guardado en el móvil, se subirá solo",3500);closeSheet();setTab("furgo");
    }else{err.textContent=/pernoctas|relation|schema cache|column/i.test(e.message||"")?"Falta actualizar la base de datos (mira el mensaje de Claude).":"No se pudo guardar: "+(e.message||e);}
  }finally{savingF=false;btn.disabled=false;btn.textContent="Guardar";}
}

/* ---- Capas de OpenStreetMap útiles para la furgo (gratis, servicio Overpass) ---- */
const OSM_CATS=[
  ["agua","💧 Fuentes de agua potable",'node["amenity"="drinking_water"];node["man_made"="water_tap"]["drinking_water"!="no"];',"#2f7fb8"],
  ["gasol","⛽ Gasolineras",'node["amenity"="fuel"];way["amenity"="fuel"];',"#c2412f"],
  ["camp","🏕️ Campings",'node["tourism"="camp_site"];way["tourism"="camp_site"];',"#2e7d32"],
  ["areas","🚐 Áreas de autocaravanas y vaciado",'node["tourism"="caravan_site"];way["tourism"="caravan_site"];node["amenity"="sanitary_dump_station"];',"#d9772b"],
  ["lavan","🧺 Lavanderías",'node["shop"="laundry"];way["shop"="laundry"];',"#7b3fa0"],
  ["banos","🚻 Baños públicos",'node["amenity"="toilets"];',"#2f5d3a"]];
const OSM_L={};let OSM_T=null;const OSM_CACHE={};
function osmOverlays(ov){
  OSM_CATS.forEach(([k,lab],i)=>{const l=L.layerGroup();l._key="osm_"+k;l._osm=k;OSM_L[k]=l;ov[(i===0?'<span class="lc-title">Para la furgo (OpenStreetMap)</span><br>':"")+lab]=l;});
}
function osmInit(){
  const upd=()=>{clearTimeout(OSM_T);OSM_T=setTimeout(osmCargar,700);};
  MAP.on("moveend",upd);MAP.on("overlayadd",e=>{if(e.layer._osm)osmCargar();});upd();
}
async function osmCargar(){
  if(!MAP)return;const act=OSM_CATS.filter(([k])=>MAP.hasLayer(OSM_L[k]));if(!act.length)return;
  if(MAP.getZoom()<10){if(!osmCargar._t||Date.now()-osmCargar._t>20000){osmCargar._t=Date.now();toast("Acércate más en el mapa para ver fuentes, gasolineras…");}return;}
  const b=MAP.getBounds().pad(.15),r=v=>v.toFixed(2);const bb=`${r(b.getSouth())},${r(b.getWest())},${r(b.getNorth())},${r(b.getEast())}`;
  for(const [k,lab,q,col] of act){
    const key=k+bb;let data=OSM_CACHE[key];
    if(!data){try{const qq=`[out:json][timeout:20];(${q.split(";").filter(Boolean).map(s=>s+"("+bb+");").join("")});out center 400;`;
      const res=await withTimeout(fetch("https://overpass-api.de/api/interpreter",{method:"POST",body:"data="+encodeURIComponent(qq),headers:{"Content-Type":"application/x-www-form-urlencoded"}}),25000);
      if(!res.ok)throw new Error(res.status);data=(await res.json()).elements||[];OSM_CACHE[key]=data;}catch(e){toast("No se pudieron cargar los puntos de OpenStreetMap");continue;}}
    const l=OSM_L[k];l.clearLayers();const emo=lab.split(" ")[0];
    data.forEach(el=>{const la=el.lat!=null?el.lat:(el.center&&el.center.lat),lo=el.lon!=null?el.lon:(el.center&&el.center.lon);if(la==null)return;const t=el.tags||{};
      const nombre=t.name||t.brand||lab.replace(/^\S+ /,"");
      const extra=[t.opening_hours?"🕒 "+t.opening_hours:"",t.fee==="no"?"Gratis":t.fee==="yes"?"De pago":""].filter(Boolean).join(" · ");
      const web=t.website||t["contact:website"]||"",tel=t.phone||t["contact:phone"]||"";const guardable=k==="camp"||k==="areas";
      const m=L.marker([la,lo],{icon:L.divIcon({className:"",html:`<div class="osmpin" style="border-color:${col}">${emo}</div>`,iconSize:[28,28],iconAnchor:[14,14]})})
        .bindPopup(`<b>${esc(nombre)}</b>${extra?`<br>${esc(extra)}`:""}${tel?`<br>📞 <a href="tel:${esc(tel)}">${esc(tel)}</a>`:""}${/^https?:/.test(web)?`<br><a href="${esc(web)}" target="_blank" rel="noopener">🌐 Web</a>`:""}<div class="btns" style="margin-top:6px;gap:6px"><a class="btn small primary" style="color:#fff" href="${llevame(la,lo)}" target="_blank" rel="noopener">🧭 Llévame</a>${guardable?'<button class="btn small" data-fguarda>💾 Guardar en Furgo</button>':""}</div>`).addTo(l);
      // Guardar un camping o área en tus sitios de furgo, con el nombre y el punto ya puestos
      if(guardable)m.on("popupopen",e=>{const bt=e.popup.getElement().querySelector("[data-fguarda]");if(bt)bt.onclick=()=>{MAP.closePopup();
        openFurgoForm({id:uuid(),nombre,tipo:k==="camp"?"Camping":"Área de autocaravanas",fecha:new Date().toISOString(),lat:la,lon:lo,valoracion:0,detalles:[],notas:[web,tel].filter(Boolean).join("\n"),compartir:false,foto:null,fotos:[],extra:{},_nuevo:true});};});});
  }
}

/* ---- Sitios para dormir cerca de un sitio de setas ---- */
function furgoCercaHTML(lat,lon){
  if(!window.PREV)return "";
  const l=[...S.furgo.map(r=>({...r,_g:false})),...S.furgoGroup.map(r=>({...r,_g:true}))].filter(r=>r.lat!=null).map(r=>({r,km:PREV.kmEntre(r,{lat,lon})})).filter(x=>x.km<30).sort((a,b)=>a.km-b.km).slice(0,5);
  if(!l.length)return `<p class="h">No tenéis ningún sitio de furgo guardado a menos de 30 km.</p>`;
  return `<ul class="plain">${l.map(x=>`<li><button class="linkbtn" data-fcerca="${esc(x.r.id)}" data-g="${x.r._g?1:0}">🚐 <b>${esc(x.r.nombre)}</b></button> · a ${x.km<1?"menos de 1":Math.round(x.km)} km${x.r.valoracion?" · "+"★".repeat(x.r.valoracion):""}</li>`).join("")}</ul>`;
}
