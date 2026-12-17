/* Subgrupos de amigos
   - La administradora crea subgrupos con nombre (p. ej. «Los del Pirineo») y mete a cada persona en uno o varios.
   - Al compartir algo (hallazgo, sitio de furgo, «Me han dicho», dónde estoy) se elige: todo el grupo o solo uno o varios subgrupos.
   - Lo compartido sin elegir subgrupo lo sigue viendo todo el grupo.
   - Base de datos: supabase/subgrupos.sql (funciones mis_subgrupos, subgrupo_guardar, subgrupo_borrar, subgrupos_de).
     Hallazgos y furgo guardan los subgrupos en extra.grupos; «Me han dicho» y posiciones en la columna grupos.
     Si aún no se ha ejecutado el SQL, todo funciona como antes y no se ve nada de subgrupos. */
const SUBS={lista:LS.get("subgrupos",[]),falta:false,miembros:[]};
async function cargarSubgrupos(){
  if(!S.sb||!S.session||!navigator.onLine)return;
  try{const {data,error}=await withTimeout(S.sb.rpc("mis_subgrupos"),15000);
    if(error){if(/mis_subgrupos|function|schema/i.test(error.message||""))SUBS.falta=true;return;}
    SUBS.falta=false;const antes=JSON.stringify(SUBS.lista);SUBS.lista=Array.isArray(data)?data:[];LS.set("subgrupos",SUBS.lista);
    if(antes!==JSON.stringify(SUBS.lista)&&$("#sheet").hidden&&typeof render==="function")render();}catch(e){}
}
const subsPorId=id=>SUBS.lista.find(g=>g.id===id);
const subsIds=v=>Array.isArray(v)?v.filter(Boolean):[];
const subsNombresPersonas=g=>(g.miembros||[]).map(m=>m.nombre||m.email.split("@")[0]);
// «todo el grupo» o «Pirineo y Soria»
function subsTexto(ids){ids=subsIds(ids);if(!ids.length)return "todo el grupo";
  const n=ids.map(id=>(subsPorId(id)||{}).nombre||"un subgrupo");return n.length>1?n.slice(0,-1).join(", ")+" y "+n[n.length-1]:n[0];}
const subsDe=r=>subsIds(r&&(r.grupos||(r.extra&&r.extra.grupos)));
// Etiqueta corta para las tarjetas
function subsTag(r){const ids=subsDe(r);return ids.length?`<span class="tag on">👥 Solo ${esc(subsTexto(ids))}</span>`:'<span class="tag on">👥 Compartida</span>';}

/* Selector «¿Con quién?»: todo el grupo o uno o varios subgrupos. Se lee con subsLeer(id). */
function subsPicker(id,sel,titulo,persona){
  if(!SUBS.lista.length)return "";const sinElegir=sel===null;sel=subsIds(sel);
  return `<div class="subsp" data-sgp="${esc(id)}"><span class="fieldlabel">${esc(titulo||"¿Con quién lo compartes?")}</span>
    <div class="chips"><button type="button" class="chip" data-sg="" aria-pressed="${!sinElegir&&!sel.length}">${persona?"En ninguno":"👥 Todo el grupo"}</button>${SUBS.lista.map(g=>`<button type="button" class="chip" data-sg="${esc(g.id)}" aria-pressed="${sel.includes(g.id)}">${esc(g.nombre)}</button>`).join("")}</div>
    ${persona?"":`<p class="h subsq">${esc(sinElegir?"Toca a quién se lo enseñas.":subsQuien(sel))}</p>`}</div>`;
}
function subsQuien(ids){if(ids===null)return "Toca a quién se lo enseñas.";ids=subsIds(ids);if(!ids.length)return "Lo verán todos los del grupo.";
  const p=new Set();ids.forEach(id=>{const g=subsPorId(id);if(g)subsNombresPersonas(g).forEach(n=>p.add(n));});
  return p.size?"Lo verán: "+[...p].join(", ")+".":"Solo lo verá quien esté en ese subgrupo.";}
// undefined = no hay selector · null = aún no ha elegido · [] = todo el grupo · [ids] = esos subgrupos
function subsLeer(id){const box=document.querySelector(`[data-sgp="${id}"]`);if(!box)return undefined;
  if(!box.querySelector('[data-sg][aria-pressed="true"]'))return null;
  return [...box.querySelectorAll('[data-sg][aria-pressed="true"]')].map(b=>b.dataset.sg).filter(Boolean);}
document.addEventListener("click",e=>{
  const b=e.target.closest("[data-sgp] [data-sg]");if(!b)return;const box=b.closest("[data-sgp]");
  if(!b.dataset.sg){box.querySelectorAll("[data-sg]").forEach(x=>x.setAttribute("aria-pressed",x===b));}
  else{b.setAttribute("aria-pressed",b.getAttribute("aria-pressed")!=="true");
    const algun=box.querySelector('[data-sg]:not([data-sg=""])[aria-pressed="true"]');box.querySelector('[data-sg=""]').setAttribute("aria-pressed",!algun);}
  const q=box.querySelector(".subsq");if(q)q.textContent=subsQuien(subsLeer(box.dataset.sgp));
  box.dispatchEvent(new CustomEvent("subs",{bubbles:true}));
});

/* En la ficha de algo mío ya compartido: «Lo ve: …» y botón para cambiarlo */
function subsFicha(r,onSave){
  if(!SUBS.lista.length||!r||!r.compartir)return null;
  const d=document.createElement("div");d.className="subsficha";
  const pinta=()=>{d.innerHTML=`<p class="h" style="margin:6px 0">👀 Lo ve: <b>${esc(subsTexto(subsDe(r)))}</b> <button type="button" class="btn small ghost" data-sgcam>Cambiar</button></p>`;
    d.querySelector("[data-sgcam]").onclick=()=>{d.innerHTML=subsPicker("ficha",subsDe(r))+`<div class="btns"><button type="button" class="btn small primary" data-sgok>Guardar</button><button type="button" class="btn small ghost" data-sgno>Cancelar</button></div>`;
      d.querySelector("[data-sgno]").onclick=pinta;
      d.querySelector("[data-sgok]").onclick=async()=>{const ids=subsLeer("ficha");if(await onSave(ids))pinta();};};};
  pinta();return d;
}
// Guarda los subgrupos de un hallazgo o sitio de furgo (en extra.grupos)
async function subsGuardaExtra(tabla,r,ids){
  try{if(!navigator.onLine)throw new Error("network");const ex={...(r.extra||{})};if(ids.length)ex.grupos=ids;else delete ex.grupos;
    const {error}=await S.sb.from(tabla).update({extra:ex}).eq("id",r.id);if(error)throw error;r.extra=ex;
    LS.set(tabla==="registros"?"cache_mine":"cache_furgo",tabla==="registros"?S.mine:S.furgo);toast("Ahora lo ve "+subsTexto(ids));if(typeof render==="function")render();return true;}
  catch(e){toast(isNetErr(e)?"Sin conexión: prueba cuando tengas cobertura.":"No se pudo cambiar.");return false;}
}

/* ---------- En «Grupo y ajustes» ---------- */
async function subsPintar(){
  const el=document.getElementById("subgr");if(!el)return;const admin=S.miembro&&S.miembro.es_admin;
  await cargarSubgrupos();
  if(SUBS.falta){el.innerHTML=admin?`<h3>Subgrupos</h3><p class="h">Para hacer subgrupos falta un paso en la base de datos (el archivo subgrupos.sql).</p>`:"";return;}
  if(!admin){el.innerHTML=SUBS.lista.length?`<h3>Tus subgrupos</h3><div class="members">${SUBS.lista.map(g=>`<div class="member"><div class="n">${esc(g.nombre)}<small>${esc(subsNombresPersonas(g).join(", "))}</small></div></div>`).join("")}</div>`:"";return;}
  el.innerHTML=`<h3>Subgrupos</h3>
    <p class="h" style="margin-top:0">Grupos más pequeños dentro del vuestro (por ejemplo «Los del Pirineo»). Al compartir algo se puede elegir si lo ve todo el grupo o solo un subgrupo. Una persona puede estar en varios.</p>
    <div class="members" id="sglist">${SUBS.lista.map(g=>`<div class="member"><div class="n">${esc(g.nombre)}<small>${(g.miembros||[]).length===1?"1 persona":(g.miembros||[]).length+" personas"}: ${esc(subsNombresPersonas(g).join(", ")||"nadie todavía")}</small></div><button class="btn small" data-sged="${esc(g.id)}">✏️ Cambiar</button></div>`).join("")}</div>
    <div id="sgedit"></div>
    <button class="btn" id="sgnew" style="margin-top:8px">➕ Crear un subgrupo</button>`;
  el.querySelectorAll("[data-sged]").forEach(b=>b.onclick=()=>subsEditor(subsPorId(b.dataset.sged)));
  el.querySelector("#sgnew").onclick=()=>subsEditor(null);
}
async function subsCargaMiembros(){try{const {data}=await S.sb.from("miembros").select("email,nombre,es_admin").order("creado");if(data)SUBS.miembros=data;}catch(e){}return SUBS.miembros;}
async function subsEditor(g){
  const box=document.getElementById("sgedit");if(!box)return;const nuevo=!g;
  const ms=await subsCargaMiembros();const mi=(S.session?.user?.email||"").toLowerCase();
  const dentro=new Set(g?(g.miembros||[]).map(m=>m.email):[mi]);
  box.innerHTML=`<form class="box" id="sgform" novalidate style="margin-top:8px">
    <b>${nuevo?"Nuevo subgrupo":"Cambiar «"+esc(g.nombre)+"»"}</b>
    <label class="f">Nombre<input id="sgnom" type="text" maxlength="40" value="${esc(g?g.nombre:"")}" placeholder="p. ej. Los del Pirineo"></label>
    <span class="fieldlabel">¿Quién está? <small class="h">(toca para meter o sacar)</small></span>
    <div class="chips" id="sgpers">${ms.map(m=>`<button type="button" class="chip" data-em="${esc(m.email)}"${m.es_admin?' data-fijo="1"':""} aria-pressed="${m.es_admin||dentro.has(m.email)}">${esc(m.nombre||m.email.split("@")[0])}${m.email===mi?" (tú)":""}</button>`).join("")}</div>
    <p class="err" id="sgerr"></p>
    <div class="btns"><button class="btn primary" id="sgok">Guardar</button><button type="button" class="btn ghost" id="sgcan">Cancelar</button>${nuevo?"":`<button type="button" class="btn small danger" id="sgdel">Borrar subgrupo</button>`}</div>
    ${nuevo?"":`<p class="h">Si lo borras, lo que se compartió solo con este subgrupo dejará de verlo el resto (lo seguís viendo su dueño y tú).</p>`}
  </form>`;
  box.scrollIntoView({behavior:"smooth",block:"center"});
  box.querySelector("#sgpers").onclick=e=>{const b=e.target.closest("[data-em]");if(b&&b.dataset.fijo){toast("La administradora está siempre en todos los subgrupos");return;}if(b)b.setAttribute("aria-pressed",b.getAttribute("aria-pressed")!=="true");};
  box.querySelector("#sgcan").onclick=()=>{box.innerHTML="";};
  box.querySelector("#sgform").onsubmit=async e=>{e.preventDefault();const err=box.querySelector("#sgerr");err.textContent="";
    const nom=box.querySelector("#sgnom").value.trim();if(!nom){err.textContent="Ponle un nombre para saber cuál es cuál.";return;}
    const ems=[...box.querySelectorAll('#sgpers [aria-pressed="true"]')].map(b=>b.dataset.em);
    const ok=box.querySelector("#sgok");ok.disabled=true;
    const {error}=await S.sb.rpc("subgrupo_guardar",{p_id:g?g.id:null,p_nombre:nom,p_emails:ems});ok.disabled=false;
    if(error){err.textContent=isNetErr(error.message||"")?"Sin conexión. Prueba cuando tengas cobertura.":"No se pudo guardar: "+error.message;return;}
    toast(nuevo?"Subgrupo creado":"Subgrupo guardado");box.innerHTML="";subsPintar();if(typeof loadMembers==="function")loadMembers();};
  const del=box.querySelector("#sgdel");if(del)del.onclick=async()=>{
    if(del.dataset.sure!=="1"){del.dataset.sure="1";del.textContent="¿Seguro? Pulsa otra vez";return;}
    const {error}=await S.sb.rpc("subgrupo_borrar",{p_id:g.id});if(error){toast("No se pudo borrar");return;}
    toast("Subgrupo borrado");box.innerHTML="";subsPintar();if(typeof loadMembers==="function")loadMembers();};
}
// Al aceptar o invitar a alguien: meterle en los subgrupos elegidos
async function subsPonerA(email,ids){
  if(!ids||!ids.length)return;
  const {error}=await S.sb.rpc("subgrupos_de",{p_email:email,p_ids:ids});
  if(error)toast("Entró en el grupo, pero no se pudo poner en los subgrupos. Hazlo desde «Subgrupos».",4500);else cargarSubgrupos();
}
// Quién hay en cada subgrupo (para decidir dónde meter a alguien nuevo)
function subsGente(){return `<div class="h" style="margin-top:4px">${SUBS.lista.map(g=>`<div>👥 <b>${esc(g.nombre)}</b>: ${esc(subsNombresPersonas(g).join(", ")||"nadie todavía")}</div>`).join("")}</div>`;}
// Subgrupos de una persona (para la lista de miembros)
const subsDePersona=email=>SUBS.lista.filter(g=>(g.miembros||[]).some(m=>m.email===email)).map(g=>g.nombre);
