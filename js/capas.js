/* Cuaderno de Setas · capas extra del mapa: relieve, orientación, pendiente, LiDAR, geología, pistas, ortofotos antiguas y lluvia */
"use strict";
const IDEE_WMTS=(base,layer,fmt)=>`${base}?service=WMTS&request=GetTile&version=1.0.0&Format=${fmt||"image/png"}&layer=${layer}&style=default&tilematrixset=GoogleMapsCompatible&TileMatrix={z}&TileRow={y}&TileCol={x}`;
const WMS_GEO="https://mapas.igme.es/gis/services/Cartografia_Geologica/IGME_Geode_50/MapServer/WMSServer";

/* ---- Orientación y pendiente calculadas en el móvil a partir del relieve (teselas de elevación abiertas) ---- */
const ASPECT_COL=[[47,111,214],[54,163,201],[107,191,89],[224,195,65],[224,96,47],[208,64,138],[142,90,214],[90,98,214]];
const TerrenoCalc=L.GridLayer.extend({
  options:{maxNativeZoom:14,minZoom:10,maxZoom:19,opacity:.8,modo:"orient"},
  createTile(c,done){
    const t=document.createElement("canvas");t.width=t.height=256;
    const img=new Image();img.crossOrigin="anonymous";
    img.onload=()=>{try{
      const x=t.getContext("2d",{willReadFrequently:true});x.drawImage(img,0,0);const d=x.getImageData(0,0,256,256),p=d.data;
      const h=new Float32Array(65536);for(let i=0;i<65536;i++)h[i]=p[i*4]*256+p[i*4+1]+p[i*4+2]/256-32768;
      const n=Math.PI*(1-2*(c.y+.5)/Math.pow(2,c.z)),lat=Math.atan(Math.sinh(n));
      const px=40075016.686*Math.cos(lat)/(256*Math.pow(2,c.z));
      for(let j=0;j<256;j++)for(let i=0;i<256;i++){
        const a=j*256+i,l=h[j*256+Math.max(0,i-1)],r=h[j*256+Math.min(255,i+1)],u=h[Math.max(0,j-1)*256+i],b=h[Math.min(255,j+1)*256+i];
        const dzdx=(r-l)/(2*px),dzdy=(b-u)/(2*px);const sl=Math.atan(Math.hypot(dzdx,dzdy))*57.2958;let col=null,al=0;
        if(this.options.modo==="orient"){if(sl>3){const az=(Math.atan2(-dzdx,dzdy)*57.2958+360)%360;col=ASPECT_COL[Math.round(az/45)%8];al=200;}}
        else{if(sl>=40){col=[139,26,90];al=225;}else if(sl>=30){col=[224,69,47];al=215;}else if(sl>=20){col=[243,156,51];al=200;}else if(sl>=10){col=[244,224,77];al=180;}}
        if(col){p[a*4]=col[0];p[a*4+1]=col[1];p[a*4+2]=col[2];p[a*4+3]=al;}else p[a*4+3]=0;
      }
      x.putImageData(d,0,0);done(null,t);}catch(e){done(e,t);}};
    img.onerror=()=>done(new Error("relieve"),t);
    img.src=`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${c.z}/${c.x}/${c.y}.png`;
    return t;
  }
});

/* ---- Lluvia de los últimos 7 días en la zona que se ve (se pide al servicio Open-Meteo, una malla de 9 x 9 puntos) ---- */
const LLUVIA_COL=[[0,0,0,0],[3,173,216,255,90],[10,56,140,214,150],[25,40,110,200,180],[50,90,60,190,200],[100,150,40,150,220]];
function colLluvia(mm){let a=LLUVIA_COL[0];for(const c of LLUVIA_COL)if(mm>=c[0])a=c;return a;}
const LluviaCapa=L.Layer.extend({
  onAdd(map){this._map=map;this._ov=L.layerGroup().addTo(map);map.on("moveend",this._pedir,this);this._pedir();},
  onRemove(map){map.off("moveend",this._pedir,this);map.removeLayer(this._ov);clearTimeout(this._t);},
  _pedir(){clearTimeout(this._t);this._t=setTimeout(()=>this._cargar(),500);},
  async _cargar(){
    const m=this._map;if(!m)return;const b=m.getBounds(),N=9;
    const s=b.getSouth(),n=b.getNorth(),w=b.getWest(),e=b.getEast();const pts=[];
    for(let j=0;j<N;j++)for(let i=0;i<N;i++)pts.push({lat:n-(n-s)*(j+.5)/N,lon:w+(e-w)*(i+.5)/N});
    const r4=x=>Math.round(x*100)/100;
    try{const u="https://api.open-meteo.com/v1/forecast?latitude="+pts.map(p=>r4(p.lat)).join(",")+"&longitude="+pts.map(p=>r4(p.lon)).join(",")+"&daily=precipitation_sum&past_days=7&forecast_days=1&timezone=Europe%2FMadrid";
      const r=await withTimeout(fetch(u),15000);if(!r.ok)throw new Error(r.status);let j=await r.json();if(!Array.isArray(j))j=[j];
      const v=j.map(x=>x.daily.precipitation_sum.reduce((a,b)=>a+(b||0),0));
      const cv=document.createElement("canvas");cv.width=cv.height=N;const cx=cv.getContext("2d");const im=cx.createImageData(N,N);
      v.forEach((mm,k)=>{const c=colLluvia(mm);im.data[k*4]=c[1]||0;im.data[k*4+1]=c[2]||0;im.data[k*4+2]=c[3]||0;im.data[k*4+3]=c[4]||0;});cx.putImageData(im,0,0);
      this._ov.clearLayers();L.imageOverlay(cv.toDataURL(),b,{opacity:.75,className:"rainov"}).addTo(this._ov);
      const mx=Math.round(Math.max(...v));const lg=document.getElementById("lluviaMax");if(lg)lg.textContent=`Máximo en pantalla: ${mx} mm`;
    }catch(er){toast("No se pudo cargar la lluvia (¿sin conexión?)");}
  }
});


/* ---- Mapa de probabilidad por especie en la zona que se ve (malla de 10 x 10 puntos con Open-Meteo) ---- */
const PROB_F=LS.get("probF",{sp:"Boletus edulis",off:0});if(PROB_F.off>7)PROB_F.off=0;
const ProbCapa=L.Layer.extend({
  onAdd(map){this._map=map;this._ov=L.layerGroup().addTo(map);map.on("moveend",this._pedir,this);this._panel();this._pedir();},
  onRemove(map){map.off("moveend",this._pedir,this);map.removeLayer(this._ov);if(this._ctrl)map.removeControl(this._ctrl);clearTimeout(this._t);},
  _pedir(){clearTimeout(this._t);this._t=setTimeout(()=>this._cargar(),600);},
  _panel(){
    const self=this,hoy=new Date();const dias=[[0,"Hoy"],[1,"Mañana"],[2,"Pasado mañana"]];
    for(let k=3;k<=7;k++){const d=new Date(hoy.getTime()+k*864e5);dias.push([k,d.toLocaleDateString("es-ES",{weekday:"long",day:"numeric",month:"short"})]);}
    const sps=Object.keys(PREV.PERFIL).filter(e=>e!=="Otra");
    const C=L.Control.extend({options:{position:"bottomright"},onAdd(){const d=L.DomUtil.create("details","heatpanel probpanel");d.open=true;L.DomEvent.disableClickPropagation(d);L.DomEvent.disableScrollPropagation(d);
      d.innerHTML=`<summary><b>🍄 Probabilidad</b> <span class="h" id="probmax"></span></summary>
        <select id="prsp">${sps.map(e=>`<option${e===PROB_F.sp?" selected":""}>${esc(e)}</option>`).join("")}</select>
        <select id="proff">${dias.map(([k,t])=>`<option value="${k}"${k===PROB_F.off?" selected":""}>${esc(t)}</option>`).join("")}</select>
        <div class="lg"><span><i style="background:#c9573f"></i>Baja</span><span><i style="background:#e3a21a"></i>Media</span><span><i style="background:#3f9a4e"></i>Alta</span></div>
        <small>No mira el tipo de bosque: enciende también la capa de bosques de esa seta.</small>`;
      d.querySelector("#prsp").onchange=e=>{PROB_F.sp=e.target.value;LS.set("probF",PROB_F);self._pintar();};
      d.querySelector("#proff").onchange=e=>{PROB_F.off=+e.target.value;LS.set("probF",PROB_F);self._pintar();};return d;}});
    this._ctrl=new C();this._map.addControl(this._ctrl);
  },
  async _cargar(){
    const m=this._map;if(!m)return;
    if(m.getZoom()<7){const el=document.getElementById("probmax");if(el)el.textContent="(acércate)";this._ov.clearLayers();return;}
    const b=m.getBounds(),N=10;const s=b.getSouth(),n=b.getNorth(),w=b.getWest(),e=b.getEast();const pts=[];
    for(let j=0;j<N;j++)for(let i=0;i<N;i++)pts.push({lat:n-(n-s)*(j+.5)/N,lon:w+(e-w)*(i+.5)/N});
    // Si el mapa apenas se ha movido, no se vuelve a preguntar (el servicio del tiempo tiene un límite por minuto)
    if(this._b&&this._ws&&this._b.contains(b)&&Date.now()-this._at<30*60e3&&m.getZoom()>=this._z){this._pintar();return;}
    try{const el=document.getElementById("probmax");if(el)el.textContent="calculando…";
      const pad=b.pad(.25),s2=pad.getSouth(),n2=pad.getNorth(),w2=pad.getWest(),e2=pad.getEast();pts.length=0;
      for(let j=0;j<N;j++)for(let i=0;i<N;i++)pts.push({lat:n2-(n2-s2)*(j+.5)/N,lon:w2+(e2-w2)*(i+.5)/N});
      this._ws=await withTimeout(PREV.tiempoSitios(pts,true),40000);this._b=pad;this._N=N;this._at=Date.now();this._z=m.getZoom();this._pintar();}
    catch(er){const el=document.getElementById("probmax");if(el)el.textContent="";
      toast(!navigator.onLine?"Sin conexión: la probabilidad se verá cuando haya cobertura.":"El servicio del tiempo está ocupado. Mueve un poco el mapa en un minuto y saldrá.",4000);}
  },
  _pintar(){
    if(!this._ws)return;const N=this._N;const cv=document.createElement("canvas");cv.width=cv.height=N;const cx=cv.getContext("2d");const im=cx.createImageData(N,N);let mx=0;
    this._ws.forEach((w,k)=>{const i=Math.min(w.hoy+PROB_F.off,w.dias.length-1);const p=PREV.probDia(w,i,PROB_F.sp).prob;mx=Math.max(mx,p);
      const c=p>=60?[63,154,78]:p>=35?[227,162,26]:[201,87,63];const a=p<15?0:Math.round(60+p*1.6);
      im.data[k*4]=c[0];im.data[k*4+1]=c[1];im.data[k*4+2]=c[2];im.data[k*4+3]=Math.min(220,a);});
    cx.putImageData(im,0,0);this._ov.clearLayers();L.imageOverlay(cv.toDataURL(),this._b,{opacity:.55,className:"rainov"}).addTo(this._ov);
    const el=document.getElementById("probmax");if(el)el.textContent=`máx. ${mx}%`;
  }
});
/* ---- Radar de lluvia de ahora mismo (RainViewer) ---- */
function radarCapa(){
  const l=L.tileLayer("",{maxNativeZoom:7,maxZoom:19,opacity:.6,attribution:"RainViewer"});
  l.on("add",async()=>{try{const j=await fetch("https://api.rainviewer.com/public/weather-maps.json").then(r=>r.json());const f=j.radar.past[j.radar.past.length-1];
    l.setUrl(`${j.host}${f.path}/256/{z}/{x}/{y}/2/1_1.png`);}catch(e){toast("No se pudo cargar el radar");}});
  return l;
}

/* ---- Leyenda de las capas que lo necesitan ---- */
let LEY=null;const LEY_ON=new Set();
/* Con una capa de colores encendida (bosques, orientación, pendiente, roca, lluvia) el fondo se pone gris y más claro para que se distinga; la barrita de la leyenda dice cuánto */
function aplicarFondo(){
  if(!MAP)return;const c=MAP.getContainer(),on=LEY_ON.size>0,v=LS.get("fondoVer",30)/100;
  c.classList.toggle("atenuado",on);c.style.setProperty("--fondo-gris",(1-v).toFixed(2));c.style.setProperty("--fondo-op",(.35+.65*v).toFixed(2));
}
function pintarLeyenda(){
  if(!MAP)return;aplicarFondo();if(LEY){MAP.removeControl(LEY);LEY=null;}if(!LEY_ON.size)return;
  const D={
    orient:`<b>Orientación</b><div class="lg">${["N","NE","E","SE","S","SO","O","NO"].map((t,i)=>`<span><i style="background:rgb(${ASPECT_COL[i]})"></i>${t}</span>`).join("")}</div>`,
    pend:`<b>Pendiente</b><div class="lg"><span><i style="background:#f4e04d"></i>10-20°</span><span><i style="background:#f39c33"></i>20-30°</span><span><i style="background:#e0452f"></i>30-40°</span><span><i style="background:#8b1a5a"></i>+40°</span></div>`,
    lluvia:`<b>Lluvia 7 días</b><div class="lg"><span><i style="background:rgb(173,216,255)"></i>3+</span><span><i style="background:rgb(56,140,214)"></i>10+</span><span><i style="background:rgb(40,110,200)"></i>25+</span><span><i style="background:rgb(90,60,190)"></i>50+</span><span><i style="background:rgb(150,40,150)"></i>100+ mm</span></div><small id="lluviaMax"></small>`
  };
  const C=L.Control.extend({options:{position:"bottomleft"},onAdd(){const d=L.DomUtil.create("div","leyenda");const bos=BOSQUES.filter(b=>LEY_ON.has("bosque:"+b[1]));d.innerHTML=[...LEY_ON].filter(k=>D[k]).map(k=>D[k]).join("")+(bos.length?`<b>Bosques</b><div class="lg" style="display:grid;grid-template-columns:1fr 1fr;gap:2px 6px">${bos.map(([n,,c])=>`<span><i style="background:${c}"></i>${n}</span>`).join("")}</div>`+(MAP.getZoom()<8?"<small>Acerca el mapa para verlos</small>":""):"");L.DomEvent.disableClickPropagation(d);
    // Se puede esconder y volver a enseñar (se recuerda)
    const oc=LS.get("leyOculta",false);const t=document.createElement("button");t.type="button";t.className="leytog";t.textContent=oc?"🎨 Ver leyenda":"✕ Esconder";
    d.insertAdjacentHTML("beforeend",`<label class="fondoreg"><b>Fondo del mapa</b><span>más claro<input type="range" min="0" max="100" step="5" value="${LS.get("fondoVer",30)}" aria-label="Cuánto se ve el fondo">normal</span></label>`);
    const rg=d.querySelector(".fondoreg input");rg.oninput=()=>{LS.set("fondoVer",+rg.value);aplicarFondo();};L.DomEvent.disableScrollPropagation(d);
    if(oc){d.classList.add("oculta");[...d.children].forEach(x=>x.hidden=true);}d.prepend(t);
    t.onclick=()=>{LS.set("leyOculta",!oc);pintarLeyenda();};return d;}});
  LEY=new C();MAP.addControl(LEY);
}

/* ---- Registro de capas ---- */
function capasExtraBase(bases){
  bases["OpenTopoMap (pistas y senderos)"]=L.tileLayer("https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png",{maxZoom:19,maxNativeZoom:17,subdomains:"abc",className:"fondo",attribution:"© OpenTopoMap, © OpenStreetMap"});
}
function capasExtraOverlays(ov){
  const t='<span class="lc-title">Relieve y suelo</span><br>';
  const add=(lab,l,key,ley)=>{l._key=key;l._ley=ley;ov[lab]=l;};
  add(t+"⛰️ Relieve sombreado",L.tileLayer(IDEE_WMTS("https://servicios.idee.es/wmts/mdt","Relieve"),{maxZoom:19,maxNativeZoom:17,opacity:.45,className:"blend",attribution:IGN_ATT}),"relieve");
  add("〰️ Curvas de nivel (al acercar)",L.tileLayer.wms("https://servicios.idee.es/wms-inspire/mdt",{layers:"EL.ContourLine",format:"image/png",transparent:true,version:"1.1.1",minZoom:13,maxZoom:19,attribution:IGN_ATT}),"curvas");
  add("🧭 Orientación de las laderas",new TerrenoCalc({modo:"orient",attribution:"Mapzen Terrain Tiles"}),"orient","orient");
  add("📐 Pendiente",new TerrenoCalc({modo:"pend",attribution:"Mapzen Terrain Tiles"}),"pend","pend");
  add("🌳 Relieve LiDAR (se ven los árboles)",L.tileLayer(IDEE_WMTS("https://wmts-mapa-lidar.idee.es/lidar","EL.GridCoverageDSM"),{maxZoom:19,maxNativeZoom:18,minZoom:11,opacity:.8,attribution:IGN_ATT}),"lidar");
  add("🪨 Mapa geológico (tipo de roca)",L.tileLayer.wms(WMS_GEO,{layers:"1,2,3",format:"image/png",transparent:true,version:"1.1.1",opacity:.75,minZoom:9,maxZoom:19,attribution:"IGME"}),"geo","geo");
  add("🥾 Senderos marcados",L.tileLayer("https://tile.waymarkedtrails.org/hiking/{z}/{x}/{y}.png",{maxZoom:19,maxNativeZoom:17,attribution:"waymarkedtrails.org"}),"senderos");
  const t2='<span class="lc-title">Lluvia</span><br>';
  add(t2+"🌧️ Lluvia de los últimos 7 días",new LluviaCapa(),"lluvia7","lluvia");
  add("📡 Radar: lluvia ahora mismo",radarCapa(),"radar");
}
function capasExtraInit(){
  MAP.on("overlayadd",e=>{if(e.layer._ley){LEY_ON.add(e.layer._ley);pintarLeyenda();}});
  MAP.on("overlayremove",e=>{if(e.layer._ley){LEY_ON.delete(e.layer._ley);pintarLeyenda();}});
  MAP.eachLayer(l=>{if(l._ley)LEY_ON.add(l._ley);});pintarLeyenda();
  let zAnt=MAP.getZoom();MAP.on("zoomend",()=>{const z=MAP.getZoom();if((z<8)!==(zAnt<8)&&[...LEY_ON].some(k=>k.startsWith("bosque:")))pintarLeyenda();zAnt=z;});
}

/* ---- ¿Qué roca hay debajo? (mapa geológico del IGME) ---- */
/* Tierra de un punto (ácida / neutra / caliza), sola: pH de SoilGrids (ISRIC, gratis) + tipo de roca del IGME. Se guarda para no repetir. */
async function tierraPunto(lat,lon){
  const k=lat.toFixed(2)+","+lon.toFixed(2);const cache=LS.get("tierra",{});if(cache[k])return cache[k];
  const ph=withTimeout(fetch(`https://rest.isric.org/soilgrids/v2.0/properties/query?lon=${lon.toFixed(4)}&lat=${lat.toFixed(4)}&property=phh2o&depth=0-5cm&depth=5-15cm&value=mean`).then(r=>r.json()),12000)
    .then(j=>{const v=j.properties.layers[0].depths.map(d=>d.values.mean).filter(x=>x!=null);return v.length?v.reduce((a,b)=>a+b,0)/v.length/10:null;}).catch(()=>null);
  const d=.0004,u=`${WMS_GEO}?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetFeatureInfo&LAYERS=1&QUERY_LAYERS=1&STYLES=&SRS=EPSG:4326&BBOX=${lon-d},${lat-d},${lon+d},${lat+d}&WIDTH=3&HEIGHT=3&X=1&Y=1&INFO_FORMAT=text/xml`;
  const roca=withTimeout(fetch(u).then(r=>r.text()),10000).then(x=>{const m=x.match(/DescripciónUnidadGeológica="([^"]*)"/)||x.match(/Descripci[^=]*Geol[^=]*="([^"]*)"/);return m?m[1]:null;}).catch(()=>null);
  const [p,r]=await Promise.all([ph,roca]);if(p==null&&!r)return null;
  const cal=r&&/caliz|calcár|marga|dolom|yeso|creta|tob|carbonat/i.test(r),sil=r&&/granit|pizarr|cuarc|arenisc|esquist|gneis|rodeno|silíc|arcós/i.test(r);
  const tr=cal&&!sil?"caliza":sil&&!cal?"acida":null;const tp=p==null?null:p<6?"acida":p>7.2?"caliza":"neutra";
  let tipo=tr&&tp?(tr===tp?tr:(tp==="neutra"?tr:"neutra")):(tr||tp||"neutra");
  const out={tipo,ph:p==null?null:Math.round(p*10)/10,roca:r};cache[k]=out;LS.set("tierra",cache);return out;
}
async function sueloGeologico(lat,lon){
  const d=.0004,u=`${WMS_GEO}?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetFeatureInfo&LAYERS=1&QUERY_LAYERS=1&STYLES=&SRS=EPSG:4326&BBOX=${lon-d},${lat-d},${lon+d},${lat+d}&WIDTH=3&HEIGHT=3&X=1&Y=1&INFO_FORMAT=text/xml`;
  const x=await withTimeout(fetch(u).then(r=>r.text()),9000);
  const m=x.match(/DescripciónUnidadGeológica="([^"]*)"/)||x.match(/Descripci[^=]*Geol[^=]*="([^"]*)"/);
  if(!m)return `<p class="h">No hay datos geológicos de este punto.</p>`;
  const desc=m[1];let tipo="";
  if(/caliz|calcár|marga|dolom|yeso|creta|tob/i.test(desc))tipo="Suelo calizo (básico). Les gusta, por ejemplo, al níscalo de pino carrasco (L. sanguifluus) y a muchas setas de cardo.";
  else if(/granit|pizarr|cuarc|arenisc|esquist|gneis|rodeno|conglomerado silíc|areniscas/i.test(desc))tipo="Suelo silíceo (ácido). Es el preferido del Boletus edulis, de los rebozuelos y de las trompetas.";
  else tipo="Suelo mixto o de sedimentos: puede ser algo ácido o algo básico.";
  return `<p style="margin:6px 0 2px"><b>🪨 ${esc(desc)}</b></p><p class="h" style="margin:0">${esc(tipo)}</p>`;
}
