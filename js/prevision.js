/* Cuaderno de Setas · previsión de setas (sin pantalla: la usan la app y el aviso en segundo plano)
   Idea parecida a sporas.io: lluvia que aprovecha el suelo en las semanas anteriores + temperatura + época del año.
   Son reglas aproximadas sacadas de la experiencia micológica, no una ciencia exacta. */
"use strict";
(function(G){
/* Perfil de cada especie: meses buenos, temperatura media ideal (°C), lluvia útil que necesita (mm)
   y cuántos días tarda en salir tras la lluvia [mínimo, máximo]. */
const PERFIL={
  "Boletus edulis":                  {m:[8,9,10,11],  t:[9,18],  ll:40, d:[8,21]},
  "Boletus pinophilus (pinícola)":   {m:[6,9,10,11],  t:[8,17],  ll:40, d:[8,21]},
  "Boletus aereus (negro)":          {m:[7,8,9,10],   t:[15,24], ll:35, d:[7,18]},
  "Boletus reticulatus (de verano)": {m:[6,7,8,9],    t:[16,25], ll:30, d:[6,16]},
  "Butyriboletus regius (real)":     {m:[6,7,8,9],    t:[16,25], ll:30, d:[6,16]},
  "Boletus (otro)":                  {m:[7,8,9,10,11],t:[11,22], ll:35, d:[7,20]},
  "Trompeta amarilla":               {m:[10,11,12,1], t:[3,13],  ll:40, d:[10,25]},
  "Seta de cardo":                   {m:[3,4,5,10,11,12],t:[7,17],ll:30,d:[7,20]},
  "Rebozuelo":                       {m:[6,7,8,9,10,11],t:[12,22],ll:35,d:[7,20]},
  "Marzuelo":                        {m:[2,3,4,5],    t:[2,11],  ll:30, d:[10,30]},
  "Trompeta de la muerte":           {m:[9,10,11,12], t:[7,16],  ll:40, d:[8,21]},
  "Robellón (níscalo)":              {m:[9,10,11,12], t:[8,18],  ll:40, d:[7,21]},
  "Colmenilla":                      {m:[3,4,5],      t:[8,16],  ll:25, d:[7,18]},
  "Senderuela":                      {m:[4,5,6,9,10,11],t:[10,20],ll:20,d:[3,10]},
  "Otra":                            {m:[9,10,11],    t:[8,20],  ll:35, d:[7,21]}
};
const ZONAS_BASE=[
  {nombre:"Pirineo aragonés",lat:42.64,lon:-0.33},
  {nombre:"Sierra de Albarracín",lat:40.41,lon:-1.44},
  {nombre:"Soria (pinares)",lat:41.92,lon:-2.86},
  {nombre:"Urdiain y alrededores",lat:42.88,lon:-2.13}
];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const kmEntre=(a,b)=>{const t=Math.PI/180,dLa=(b.lat-a.lat)*t,dLo=(b.lon-a.lon)*t;const h=Math.sin(dLa/2)**2+Math.cos(a.lat*t)*Math.cos(b.lat*t)*Math.sin(dLo/2)**2;return 12742*Math.asin(Math.sqrt(h));};

/* Agrupa los registros en "sitios" (puntos a menos de 4 km se juntan) */
function sitiosDe(recs,max){
  const s=[];
  recs.filter(r=>r.lat!=null&&r.lon!=null).forEach(r=>{
    let c=s.find(x=>kmEntre(x,r)<4);
    if(!c){c={lat:r.lat,lon:r.lon,n:0,recs:[],zonas:{},especies:{}};s.push(c);}
    c.recs.push(r);c.n++;c.lat+=(r.lat-c.lat)/c.n;c.lon+=(r.lon-c.lon)/c.n;
    if(r.zona)c.zonas[r.zona]=(c.zonas[r.zona]||0)+1;
    if(r.especie)c.especies[r.especie]=(c.especies[r.especie]||0)+1;
  });
  s.forEach(c=>{const z=Object.entries(c.zonas).sort((a,b)=>b[1]-a[1])[0];c.nombre=z?z[0]:"";c.especiesLista=Object.entries(c.especies).sort((a,b)=>b[1]-a[1]).map(x=>x[0]);});
  s.sort((a,b)=>b.n-a.n);
  // Nombres repetidos: se distinguen con un número
  const vistos={};s.forEach(c=>{if(!c.nombre)c.nombre="Sitio sin nombre";vistos[c.nombre]=(vistos[c.nombre]||0)+1;if(vistos[c.nombre]>1)c.nombre+=" ("+vistos[c.nombre]+")";});
  return s.slice(0,max||12);
}

/* Tiempo de varios puntos de golpe: 21 días atrás y 10 de previsión */
async function tiempoSitios(pts){
  if(!pts.length)return [];
  const r4=x=>Math.round(x*1000)/1000;
  const u="https://api.open-meteo.com/v1/forecast?latitude="+pts.map(p=>r4(p.lat)).join(",")+"&longitude="+pts.map(p=>r4(p.lon)).join(",")+
    "&daily=precipitation_sum,temperature_2m_mean,temperature_2m_min,temperature_2m_max&past_days=21&forecast_days=10&timezone=Europe%2FMadrid";
  const r=await fetch(u);if(!r.ok)throw new Error("tiempo "+r.status);
  let j=await r.json();if(!Array.isArray(j))j=[j];
  return j.map(x=>{const d=x.daily;return {dias:d.time,lluvia:d.precipitation_sum.map(v=>v||0),tmed:d.temperature_2m_mean,tmin:d.temperature_2m_min,tmax:d.temperature_2m_max,hoy:d.time.length-10};});
}

/* Lluvia que de verdad aprovecha el suelo: los chaparrones con calor se evaporan, los de menos de 3 mm casi no cuentan */
function lluviaUtil(w,i){const mm=w.lluvia[i]||0;let f=1;if(mm<3)f=.3;const tx=w.tmax[i];if(tx!=null&&tx>30)f*=.4;else if(tx!=null&&tx>26)f*=.7;return mm*f;}

/* Probabilidad (0-100) de una especie el día i de la serie */
function probDia(w,i,sp){
  const p=PERFIL[sp]||PERFIL.Otra;
  let ll=0;for(let k=i-p.d[1];k<=i-p.d[0];k++)if(k>=0)ll+=lluviaUtil(w,k);
  // Lluvia de los últimos días antes de la ventana: ayuda a mantener el suelo húmedo
  let fresca=0;for(let k=i-p.d[0]+1;k<=i;k++)if(k>=0)fresca+=w.lluvia[k]||0;
  const sLluvia=clamp((ll+fresca*.25)/p.ll,0,1.1);
  let tm=0,n=0,hel=0;for(let k=i-5;k<=i;k++)if(k>=0&&w.tmed[k]!=null){tm+=w.tmed[k];n++;if(w.tmin[k]!=null&&w.tmin[k]<-2)hel++;}
  tm=n?tm/n:null;
  let sTemp=1;if(tm!=null){if(tm<p.t[0])sTemp=clamp(1-(p.t[0]-tm)/6,0,1);else if(tm>p.t[1])sTemp=clamp(1-(tm-p.t[1])/6,0,1);}
  if(hel>=2)sTemp*=.35;else if(hel===1)sTemp*=.7;
  const mes=+String(w.dias[i]).slice(5,7);
  const sMes=p.m.includes(mes)?1:(p.m.includes(mes===1?12:mes-1)||p.m.includes(mes===12?1:mes+1))?.45:.08;
  return {prob:Math.round(95*Math.pow(clamp(sLluvia,0,1),.8)*sTemp*sMes),lluvia:Math.round(ll),tmed:tm==null?null:Math.round(tm*10)/10,sLluvia,sTemp,sMes};
}

/* Resumen para un sitio y una lista de especies: hoy y el mejor día de los próximos 9 */
function prevision(w,especies){
  const sp=(especies&&especies.length?especies:Object.keys(PERFIL).filter(k=>k!=="Otra"&&k!=="Boletus (otro)"));
  const out=sp.map(e=>{const hoy=probDia(w,w.hoy,e);let mejor={prob:hoy.prob,dia:w.dias[w.hoy],off:0};
    for(let k=1;k<=9;k++){const x=probDia(w,w.hoy+k,e);if(x.prob>mejor.prob+4)mejor={prob:x.prob,dia:w.dias[w.hoy+k],off:k};}
    return {especie:e,hoy,mejor};}).sort((a,b)=>Math.max(b.hoy.prob,b.mejor.prob*.9)-Math.max(a.hoy.prob,a.mejor.prob*.9));
  let l7=0,l15=0;for(let k=w.hoy-1;k>=w.hoy-15;k--){if(k<0)break;const mm=w.lluvia[k]||0;l15+=mm;if(k>=w.hoy-7)l7+=mm;}
  let prox=0;for(let k=w.hoy;k<w.hoy+7&&k<w.lluvia.length;k++)prox+=w.lluvia[k]||0;
  return {especies:out,max:out.length?out[0].hoy.prob:0,lluvia7:Math.round(l7),lluvia15:Math.round(l15),lluviaProx:Math.round(prox),tmed:out.length?out[0].hoy.tmed:null};
}
const semaforo=p=>p>=60?{c:"verde",t:"Buen momento"}:p>=35?{c:"ambar",t:"Puede haber"}:{c:"rojo",t:"Poco probable"};


/* Avisos: lo usan el móvil en segundo plano (sw.js) y la app al abrirse. La configuración vive en la caché "avisos". */
async function leerJSON(c,k,d){try{const r=await c.match(k);return r?await r.json():d;}catch(e){return d;}}
async function comprobarAvisos(notificar){
  const c=await caches.open("avisos");
  const cfg=await leerJSON(c,"avisos.json",null);if(!cfg||!cfg.activo||!cfg.sitios||!cfg.sitios.length)return 0;
  const est=await leerJSON(c,"estado.json",{lluvia:{},bueno:{},ultima:0});
  const ahora=Date.now();if(ahora-(est.ultima||0)<3*3600e3)return 0;
  const ws=await tiempoSitios(cfg.sitios);let n=0;
  for(let i=0;i<cfg.sitios.length;i++){
    const s=cfg.sitios[i],w=ws[i];if(!w)continue;
    let ll=0;for(let k=w.hoy-3;k<=w.hoy;k++)ll+=w.lluvia[k]||0;ll=Math.round(ll);
    if(ll>=(cfg.umbral||20)&&ahora-(est.lluvia[s.nombre]||0)>4*864e5){
      est.lluvia[s.nombre]=ahora;n++;
      await notificar("🌧️ Ha llovido "+ll+" mm en "+s.nombre,"Si no hace frío ni calor fuerte, las setas suelen salir de 1 a 3 semanas después. Mira la previsión en la app.","lluvia-"+s.nombre);
    }
    const p=prevision(w,s.especies);
    if(p.max>=60&&ahora-(est.bueno[s.nombre]||0)>7*864e5){
      est.bueno[s.nombre]=ahora;n++;const e=p.especies[0];
      await notificar("🍄 Buen momento en "+s.nombre,e.especie+": "+e.hoy.prob+" % de probabilidad hoy. Han caído "+p.lluvia15+" mm en 15 días.","bueno-"+s.nombre);
    }
  }
  est.ultima=ahora;await c.put("estado.json",new Response(JSON.stringify(est),{headers:{"content-type":"application/json"}}));
  return n;
}

G.PREV={comprobarAvisos,PERFIL,ZONAS_BASE,sitiosDe,tiempoSitios,probDia,prevision,semaforo,kmEntre};
})(typeof self!=="undefined"?self:window);
