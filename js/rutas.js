/* Mis rutas: se guardan todas las rutas de «🚗 Coche» (en el móvil, funciona sin cobertura),
   cada una con su nombre y los hallazgos que se apuntaron durante la ruta (o los que se le unan a mano). */
const rutasG=()=>LS.get("rutas_guardadas",[]);
const fhRuta=m=>m<60?m+" min":Math.floor(m/60)+" h"+(m%60?" "+(m%60)+" min":"");
const nombreRuta=r=>r.nombre||("Ruta del "+fechaLarga(localISO(new Date(r.inicio)).slice(0,10)));
const misRecsRuta=()=>[...pendingRecs(),...(S.mine||[])];
// Hallazgos apuntados mientras se grababa la ruta (con 15 min de margen antes y después)
function hallazgosEnRuta(r){
  const a=new Date(r.inicio).getTime()-9e5,b=(r.fin?new Date(r.fin).getTime():r.min!=null?new Date(r.inicio).getTime()+r.min*6e4:Date.now())+9e5;
  return misRecsRuta().filter(x=>{const t=new Date(x.fecha).getTime();return t>=a&&t<=b;});
}
function hallDeRutaG(r){
  if(!Array.isArray(r.hall))return hallazgosEnRuta(r); // rutas antiguas: los del rato de la ruta
  const m=new Map(misRecsRuta().map(x=>[x.id,x]));return r.hall.map(id=>m.get(id)).filter(Boolean);
}
function cambiaRutaG(inicio,cambio){
  const g=rutasG();const r=g.find(x=>x.inicio===inicio);if(!r)return false;cambio(r);
  if(!LS.set("rutas_guardadas",g)){toast("No se pudo guardar: el móvil no tiene sitio.");return false;}
  pintarRutasG(false);return true;
}
// Botón «🥾 Mis rutas» junto a «🚗 Coche» en el mapa
function misRutasBoton(bar){
  const n=rutasG().length;if(!n)return;
  const b=document.createElement("button");b.className="btn small";b.textContent=`🥾 Mis rutas (${n})`;b.setAttribute("aria-label","Ver mis rutas guardadas");
  b.onclick=()=>openMisRutas();bar.appendChild(b);
}
function verRutaEnMapa(r){
  closeSheet();setTab("mapa");
  setTimeout(()=>{if(!MAP||!RUTAS_G_L)return;if(!MAP.hasLayer(RUTAS_G_L))RUTAS_G_L.addTo(MAP);pintarRutasG(false);
    MAP.invalidateSize();MAP.closePopup();MAP.fitBounds(L.latLngBounds(r.pts).pad(.2));},250);
}
function openMisRutas(abierta){
  const sh=$("#sheet");let eligiendo=null;
  const pinta=()=>{
    const g=rutasG().slice().sort((a,b)=>b.inicio.localeCompare(a.inicio));
    sh.innerHTML=`<header><div class="wrap"><button class="btn ghost" data-close>← Volver</button><h2>🥾 Mis rutas</h2></div></header>
    <div class="wrap det">
      ${g.length?`<p class="h">Se guardan todas en tu móvil, también sin cobertura. Ponles nombre y únelas a tus hallazgos.</p>`:`<p class="h">Aún no tienes rutas guardadas. En el mapa, pulsa «🚗 Coche» al llegar al monte; al terminar, pulsa «Terminar» y «💾 Guardar».</p>`}
      ${g.map(r=>{const hs=hallDeRutaG(r);const dia=fechaLarga(localISO(new Date(r.inicio)).slice(0,10));
        return `<div class="panel ruta-g" data-r="${esc(r.inicio)}"${r.inicio===abierta?' id="rutaAbierta"':""}>
          <label class="fieldlabel" for="rn-${esc(r.inicio)}">Nombre</label>
          <input type="text" id="rn-${esc(r.inicio)}" data-nombre maxlength="60" value="${esc(r.nombre||"")}" placeholder="${esc(nombreRuta(r))}">
          <p class="h" style="margin:6px 0">📅 ${esc(dia)} · 🥾 ${String(r.km).replace(".",",")} km · ⏱️ ${fhRuta(r.min)}</p>
          <div class="chips">${hs.length?hs.map(x=>`<button class="chip" data-rec="${esc(x.id)}">🍄 ${esc((x.especie||"Hallazgo").replace(/ \(.*\)/,""))}${x.cantidad!=null?` · ${String(x.cantidad).replace(".",",")} ${esc(x.unidad||"kg")}`:""}</button>`).join(""):'<span class="h">Sin hallazgos unidos</span>'}</div>
          ${eligiendo===r.inicio?elegirHTML(r,hs):""}
          <div class="btns" style="margin-top:8px;flex-wrap:wrap;gap:6px">
            <button class="btn small" data-ver>🗺️ Ver en el mapa</button>
            <button class="btn small" data-elegir>${eligiendo===r.inicio?"✔️ Listo":"🍄 Unir hallazgos"}</button>
            <button class="btn small danger" data-borra>🗑️ Borrar</button></div></div>`;}).join("")}
    </div>`;
    sh.hidden=false;sh.querySelector("[data-close]").onclick=closeSheet;
    sh.querySelectorAll(".ruta-g").forEach(p=>{const id=p.dataset.r;const r=rutasG().find(x=>x.inicio===id);if(!r)return;
      const inp=p.querySelector("[data-nombre]");inp.onchange=()=>{if(cambiaRutaG(id,x=>{x.nombre=inp.value.trim();}))toast("Nombre guardado");};
      inp.onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();inp.blur();}};
      p.querySelectorAll("[data-rec]").forEach(b=>b.onclick=()=>openDetail(b.dataset.rec,false));
      p.querySelector("[data-ver]").onclick=()=>verRutaEnMapa(r);
      p.querySelector("[data-elegir]").onclick=()=>{eligiendo=eligiendo===id?null:id;pinta();document.getElementById("rutaAbierta")?.scrollIntoView({block:"start"});};
      p.querySelectorAll("[data-pon]").forEach(b=>b.onclick=()=>{const rid=b.dataset.pon;
        cambiaRutaG(id,x=>{const ya=hallDeRutaG(x).map(h=>h.id);x.hall=ya.includes(rid)?ya.filter(h=>h!==rid):[...ya,rid];});pinta();});
      const bo=p.querySelector("[data-borra]");bo.onclick=()=>{if(bo.dataset.sure!=="1"){bo.dataset.sure="1";bo.textContent="¿Seguro? Toca otra vez";return;}
        LS.set("rutas_guardadas",rutasG().filter(x=>x.inicio!==id));pintarRutasG(false);toast("Ruta borrada");pinta();};
      if(id===eligiendo)p.id="rutaAbierta";});
  };
  // Lista para elegir: primero los del mismo día, luego los más recientes
  const elegirHTML=(r,hs)=>{const dia=localISO(new Date(r.inicio)).slice(0,10);const ya=new Set(hs.map(h=>h.id));
    const l=misRecsRuta().slice().sort((a,b)=>{const da=String(a.fecha).slice(0,10)===dia,db=String(b.fecha).slice(0,10)===dia;return da!==db?(da?-1:1):String(b.fecha).localeCompare(String(a.fecha));}).slice(0,80);
    if(!l.length)return '<p class="h">Aún no tienes hallazgos apuntados.</p>';
    return `<p class="h" style="margin:10px 0 4px"><b>Toca los hallazgos que quieras unir a esta ruta</b> (o quitar):</p><div class="chips">${l.map(x=>{const d=new Date(x.fecha);
      return `<button class="chip" data-pon="${esc(x.id)}" aria-pressed="${ya.has(x.id)}">${ya.has(x.id)?"✔️ ":""}${esc((x.especie||"Hallazgo").replace(/ \(.*\)/,""))} · ${isNaN(d)?"":d.toLocaleDateString("es-ES",{day:"numeric",month:"short"})}${x.zona?" · "+esc(x.zona):""}</button>`;}).join("")}</div>`;};
  pinta();sh.scrollTop=0;
  if(abierta)setTimeout(()=>document.getElementById("rutaAbierta")?.scrollIntoView({block:"start"}),50);
}
// En la ficha de un hallazgo tuyo: a qué rutas está unido
{const od=openDetail;openDetail=function(id,g){od.apply(this,arguments);if(g)return;
  try{const rs=rutasG().filter(r=>hallDeRutaG(r).some(h=>h.id===id));const det=$("#sheet .det");if(!rs.length||!det)return;
    const p=document.createElement("div");p.className="panel";
    p.innerHTML=`<h3>🥾 Ruta de ese día</h3><div class="btns" style="flex-wrap:wrap;gap:6px">${rs.map(r=>`<button class="btn small" data-ir="${esc(r.inicio)}">🗺️ ${esc(nombreRuta(r))}</button>`).join("")}</div>`;
    p.querySelectorAll("[data-ir]").forEach(b=>b.onclick=()=>{const r=rutasG().find(x=>x.inicio===b.dataset.ir);if(r)verRutaEnMapa(r);});
    det.appendChild(p);}catch(e){}};}
