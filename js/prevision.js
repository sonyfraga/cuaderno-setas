/* Cuaderno de Setas · previsión de setas (sin pantalla: la usan la app y el aviso en segundo plano)
   Idea parecida a sporas.io: lluvia que aprovecha el suelo en las semanas anteriores + temperatura + época del año.
   Son reglas aproximadas sacadas de la experiencia micológica, no una ciencia exacta. */
"use strict";
(function(G){
/* Perfil de cada especie: meses buenos, temperatura ideal del suelo (°C, se calcula como media de unas 3 semanas, que es lo que
   tarda el suelo en seguir al aire), lluvia útil que necesita (mm) y cuántos días tarda en salir tras la lluvia [mínimo, máximo].
   Ajustado (dic-2026) a lo que usan los estudios de producción micológica (CTFC/Micocyl, Karavani 2018, Morera 2022, seguimiento de
   B. edulis 2025): en el Mediterráneo las micorrícicas responden a la lluvia de las 3-4 semanas anteriores (no de días sueltos),
   el boletus sale sobre todo con 10-15 °C de media (óptimo ~13 °C) y el frío y las heladas cierran la temporada. */
const PERFIL={
  "Boletus edulis":                  {m:[8,9,10,11],  t:[9,16],  ll:45, d:[8,26], s:"acida"},
  "Boletus pinophilus (pinícola)":   {m:[5,6,9,10,11,12],t:[6,15],  ll:45, d:[8,26], s:"acida"},
  "Boletus aereus (negro)":          {m:[7,8,9,10],   t:[14,22], ll:40, d:[7,21], s:"acida"},
  "Boletus reticulatus (de verano)": {m:[6,7,8,9],    t:[15,23], ll:35, d:[6,18]},
  "Butyriboletus regius (real)":     {m:[6,7,8,9],    t:[15,23], ll:35, d:[6,18], s:"acida"},
  "Boletus (otro)":                  {m:[7,8,9,10,11],t:[10,20], ll:40, d:[7,24]},
  "Trompeta amarilla":               {m:[10,11,12,1], t:[3,12],  ll:40, d:[10,28], s:"caliza", sb:1},
  "Seta de cardo":                   {m:[3,4,5,10,11,12],t:[8,16],ll:30,d:[7,20], s:"caliza"},
  "Rebozuelo":                       {m:[6,7,8,9,10,11],t:[11,20],ll:40,d:[7,24], s:"acida"},
  "Marzuelo":                        {m:[2,3,4,5],    t:[2,10],  ll:30, d:[10,30], s:"acida"},
  "Trompeta de la muerte":           {m:[9,10,11,12,1],t:[5,14], ll:40, d:[10,28]},
  "Robellón (níscalo)":              {m:[9,10,11,12], t:[8,16],  ll:45, d:[8,28]},
  "Colmenilla":                      {m:[3,4,5],      t:[8,16],  ll:25, d:[7,18], s:"caliza"},
  "Senderuela":                      {m:[4,5,6,9,10,11],t:[10,20],ll:20,d:[3,10]},
  "Lengua de vaca":                  {m:[9,10,11,12], t:[6,15],  ll:40, d:[8,26]},
  "Seta de chopo":                   {m:[4,5,6,7,8,9,10,11],t:[12,22],ll:20,d:[4,12]},
  "Negrilla (llanega negra)":        {m:[10,11,12,1], t:[3,11],  ll:40, d:[10,28], s:"caliza"},
  "Parasol":                         {m:[8,9,10,11],  t:[10,20], ll:30, d:[6,15]},
  "Otra":                            {m:[9,10,11],    t:[8,20],  ll:35, d:[7,21]}
};
const ZONAS_BASE=[
  {nombre:"Pirineo aragonés",lat:42.64,lon:-0.33},
  {nombre:"Sierra de Albarracín",lat:40.41,lon:-1.44},
  {nombre:"Soria (pinares)",lat:41.92,lon:-2.86},
  {nombre:"Urdiain y alrededores",lat:42.88,lon:-2.13}
];
/* Tierra (s): "acida" = le gusta el suelo ácido (granito, arenisca, pH bajo); "caliza" = suelo calizo (pH alto). Sin s = le da igual.
   Si la tierra del sitio es la contraria, baja bastante; si es neutra o mezcla, un poco. */
/* sb: la prefiere pero no es exigente (las trompetas salen también en la otra tierra si hay musgo y humedad): baja poco */
function factorTierra(sp,tierra){const p=PERFIL[sp];if(!p||!p.s||!tierra||!tierra.tipo)return 1;if(tierra.tipo===p.s)return 1;if(p.sb)return tierra.tipo==="neutra"?.95:.85;return tierra.tipo==="neutra"?.9:.65;}
/* Bosque: árboles que prefiere cada seta y setas que no necesitan bosque (lo usan «¿Toca ir?» y «Buscar sitios») */
const AFIN={"Robellón (níscalo)":/pin/i,"Negrilla (llanega negra)":/pin/i,"Boletus pinophilus (pinícola)":/pin|hay/i,"Boletus aereus (negro)":/encin|robl|castañ|castan|quejig|alcorn/i,
  "Boletus (otro)":/pin|hay|robl|castañ|castan|encin|quejig|abet/i,"Butyriboletus regius (real)":/robl|castañ|castan|hay|quejig/i,"Boletus reticulatus (de verano)":/robl|castañ|castan|hay|quejig|encin/i,"Marzuelo":/pin|abet|hay/i,"Boletus edulis":/pin|hay|robl|castañ|castan|abet/i,"Rebozuelo":/pin|hay|robl|castañ|castan|abet/i,
  "Trompeta amarilla":/pin|hay|abet|robl|quejig|encin|boj/i,"Trompeta de la muerte":/hay|robl|castañ|castan|quejig|encin|alzin|abet|avellan/i,"Lengua de vaca":/pin|hay|robl|castañ|castan|abet|quejig/i};
const SIN_BOSQUE=["Seta de cardo","Parasol","Colmenilla","Seta de chopo","Senderuela"];
/* Setas de monte: en tierra baja y seca casi no salen (robellón, cardo, parasol, chopo y colmenilla sí pueden). [por debajo de esto, muy poco; hasta esto, algo menos] metros */
const ALTURA={"Boletus edulis":[450,700],"Boletus pinophilus (pinícola)":[450,700],"Rebozuelo":[350,550],"Marzuelo":[600,900],"Trompeta amarilla":[400,650],"Trompeta de la muerte":[300,550],"Lengua de vaca":[450,750],"Negrilla (llanega negra)":[650,950],"Boletus aereus (negro)":[300,500],"Butyriboletus regius (real)":[300,500],"Boletus reticulatus (de verano)":[300,500],"Boletus (otro)":[350,600]};
/* Pinares secos de tierra baja (pino carrasco, piñonero): ahí no salen las setas de monte (boletus, trompetas, rebozuelo…) */
const PINAR_SECO=/carrasco|halepensis|piñonero|pinonero|pinea/i,MONTE=["Boletus edulis","Boletus (otro)","Boletus pinophilus (pinícola)","Rebozuelo","Trompeta amarilla","Trompeta de la muerte","Lengua de vaca","Negrilla (llanega negra)","Marzuelo"];
/* Cuánto encaja el sitio con la seta (bosque y altura). Si ya la habéis encontrado allí, no se toca. */
function factorHabitat(sp,senal,elev){
  if(senal&&senal.encontradas&&senal.encontradas.includes(sp))return 1;
  let f=1,bueno=false;const b=senal&&senal.bosque;
  if(b&&b.formacion!=null){bueno=true;const txt=(b.formacion+" "+(b.arboles||[]).join(" "));
    if(b.formacion===""){bueno=false;if(!SIN_BOSQUE.includes(sp))f*=.3;}
    else if(AFIN[sp]&&!AFIN[sp].test(txt)){bueno=false;f*=.6;}
    else if(MONTE.includes(sp)&&PINAR_SECO.test(txt)&&!/silvestre|albar|negro|laricio|salgare|rodeno|pinaster|hay|robl|abet|castañ/i.test(txt)){bueno=false;f*=.5;}}
  // Con un bosque de los suyos (hayedo, pino silvestre…) la altura importa poco: el clima ya es de monte
  const a=ALTURA[sp];if(a&&elev!=null&&!bueno){if(elev<a[0])f*=.35;else if(elev<a[1])f*=.75;}
  return f;
}
/* Setas «de rodal»: el tiempo puede ser perfecto y aun así no salir, porque solo salen donde ya las hay.
   Si nadie del grupo la ha cogido cerca, baja; si te han dicho que ahí NO sale, baja mucho. */
const RODAL=["Trompeta amarilla","Trompeta de la muerte","Rebozuelo","Marzuelo","Negrilla (llanega negra)"];
function factorRodal(sp,senal){
  if(!senal)return 1;if(senal.encontradas&&senal.encontradas.includes(sp))return 1;
  const s=senalDe(senal,sp);if(s&&s.tipo==="cogido")return 1;
  if(senal.nosale&&senal.nosale.some(x=>x===sp||(x==="Boletus"&&/boletus/i.test(sp))))return .25;
  // Solo en vuestros sitios (las zonas generales no traen «cerca») y suave: que el grupo no tenga apuntada una seta no quiere decir que no salga
  if(RODAL.includes(sp)&&Array.isArray(senal.cerca)&&!senal.cerca.includes(sp)&&!(s&&s.tipo==="dicen"))return .85;
  return 1;
}
const factorSitio=(sp,senal,elev)=>factorTierra(sp,senal&&senal.tierra)*factorHabitat(sp,senal,elev)*factorRodal(sp,senal);
/* Setas que aguantan bien el frío */
const FRIO=["Boletus pinophilus (pinícola)","Trompeta amarilla","Trompeta de la muerte","Negrilla (llanega negra)","Marzuelo","Lengua de vaca","Robellón (níscalo)"];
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

/* Modelos del tiempo que se combinan: [nombre en Open-Meteo, peso]. AROME (Météo-France) y HARMONIE son de alta resolución. */
const MODELOS=[["ecmwf_ifs025",1],["icon_seamless",1],["meteofrance_seamless",2],["ukmo_seamless",1],["knmi_harmonie_arome_europe",2]];
/* Tiempo de varios puntos de golpe: 21 días atrás y 10 de previsión */
/* ligero: para las búsquedas grandes (muchos puntos) se usa un solo modelo de alta resolución y 8 días de previsión,
   para no pasar del límite gratuito del servicio del tiempo (si se pasa, devuelve error 429 durante un rato) */
async function tiempoModelos(pts,ligero){
  if(!pts.length)return [];
  const mods=ligero?[["meteofrance_seamless",1]]:MODELOS;
  const r4=x=>Math.round(x*1000)/1000;
  const u="https://api.open-meteo.com/v1/forecast?latitude="+pts.map(p=>r4(p.lat)).join(",")+"&longitude="+pts.map(p=>r4(p.lon)).join(",")+
    "&daily=precipitation_sum,temperature_2m_mean,temperature_2m_min,temperature_2m_max,wind_speed_10m_max,relative_humidity_2m_mean,et0_fao_evapotranspiration&past_days="+(ligero?32:40)+"&forecast_days="+(ligero?8:16)+"&timezone=Europe%2FMadrid";
  let r;for(let k=0;k<3;k++){r=await fetch(u+"&models="+mods.map(m=>m[0]).join(","));if(r.status!==429)break;await new Promise(z=>setTimeout(z,4000*(k+1)));}
  if(!r.ok){const e=new Error("tiempo "+r.status);e.ocupado=r.status===429||r.status>=500;throw e;}
  let j=await r.json();if(!Array.isArray(j))j=[j];
  return j.map(x=>{const d=x.daily;const usados=new Set();
    // Media de varios modelos (los de alta resolución cuentan doble): más fiable que uno solo
    const media=v=>d.time.map((_,i)=>{let s=0,n=0;mods.forEach(([m,peso])=>{const a=d[v+"_"+m]||(mods.length===1?d[v]:null);if(a&&a[i]!=null){s+=a[i]*peso;n+=peso;usados.add(m);}});return n?s/n:null;});
    const lluvia=media("precipitation_sum").map(v=>v==null?0:Math.round(v*10)/10);
    return {dias:d.time,lluvia,tmed:media("temperature_2m_mean"),tmin:media("temperature_2m_min"),tmax:media("temperature_2m_max"),viento:media("wind_speed_10m_max"),humedad:media("relative_humidity_2m_mean"),et0:media("et0_fao_evapotranspiration"),hoy:d.time.length-(ligero?8:16),elev:x.elevation,modelos:usados.size};});
}
async function tiempoSitios(pts,ligero){
  if(!pts.length)return [];
  // Los pluviómetros son un extra: si tardan, se sigue sin ellos
  const [ws,pl]=await Promise.all([tiempoModelos(pts,ligero),Promise.race([pluvio(),new Promise(z=>setTimeout(()=>z(_pl),6000))])]);
  if(pl)ws.forEach((w,j)=>{try{aplicaMedida(w,pl,pts[j]);}catch(e){}});
  return ws;
}

/* ---- Lluvia MEDIDA por pluviómetros de Meteoclimatic ----
   La graba cada 30 min la tarea .github/workflows/pluviometros.yml (rama "datos"), que ya quita averías
   y da a cada estación una nota de fiabilidad comparándola con sus vecinas. Aquí, para cada sitio:
   - se cogen las estaciones a menos de 25 km; la diferencia de altitud cuenta como distancia (1000 m ≈ 15 km);
   - cada una pesa según cercanía × nota (las auditadas por Meteoclimatic pesan más);
   - con 3 o más se usa la mediana ponderada (una estación que se desvía no arrastra a las demás);
   - un pico que ninguna vecina vio y que tampoco ven los modelos casi no cuenta;
   - cuanto más lejos o menos fiables, más se mezcla con los modelos (y al revés: cerca y buena, manda lo medido). */
const PLUVIO_URL="https://raw.githubusercontent.com/sonyfraga/cuaderno-setas/datos/pluvio.json";
let _pl=null,_plAt=0;
async function pluvio(){
  if(_pl&&Date.now()-_plAt<20*60e3)return _pl;
  try{const r=await fetch(PLUVIO_URL,{cache:"no-cache"});if(!r.ok)throw 0;const j=await r.json();
    j.idx={};j.dias.forEach((d,i)=>j.idx[d]=i);j.dud={};Object.entries(j.dudosos||{}).forEach(([k,l])=>j.dud[k]=new Set(l));
    _pl=j;_plAt=Date.now();}catch(e){}
  return _pl;
}
function cercanas(pl,lat,lon,elev){
  const r=[];
  pl.est.forEach((e,i)=>{if(Math.abs(e[2]-lat)>.25||Math.abs(e[3]-lon)>.35)return;const km=kmEntre({lat,lon},{lat:e[2],lon:e[3]});if(km>25)return;
    const dh=elev!=null&&e[4]!=null?Math.abs(elev-e[4]):0;const de=Math.sqrt(km*km+(dh*.015)**2);
    r.push({i,km,dh,de,g:1/(1+(de/6)**2),q:e[5],aud:e[6],nombre:e[1]});});
  return r.sort((a,b)=>a.de-b.de).slice(0,12);
}
function lluviaMedida(pl,cs,dia,modelo){
  const k=pl.idx[dia];if(k==null)return null;
  const vs=[];
  cs.forEach(c=>{const v=pl.val[c.i][k];if(v==null)return;let q=Math.min(1.4,c.q);
    if(pl.dud[c.i]&&pl.dud[c.i].has(k)&&!(modelo!=null&&modelo>=v*.4))q*=.3;
    vs.push({v,w:q*c.g});});
  if(!vs.length)return null;
  let est;
  if(vs.length<=2){let s=0,n=0;vs.forEach(x=>{s+=x.v*x.w;n+=x.w;});est=s/n;}
  else{vs.sort((a,b)=>a.v-b.v);const tot=vs.reduce((s,x)=>s+x.w,0);let acc=0;est=vs[vs.length-1].v;
    for(const x of vs){acc+=x.w;if(acc>=tot/2){est=x.v;break;}}}
  let p=1;vs.forEach(x=>p*=1-Math.min(.95,x.w));const conf=1-p;
  const v=modelo==null?est:conf*est+(1-conf)*modelo;
  return {v:Math.round(v*10)/10,conf,n:vs.length};
}
function aplicaMedida(w,pl,p){
  const cs=cercanas(pl,p.lat,p.lon,w.elev);if(!cs.length)return;
  w.modelo=w.lluvia.slice();w.fuente=w.dias.map(()=>null);let n=0;const usadas=new Set();
  for(let k=0;k<=w.hoy;k++){
    const dia=w.dias[k];if(k===w.hoy&&!(pl.hoyParcial&&pl.dias[pl.dias.length-1]===dia))continue;
    const m=lluviaMedida(pl,cs,dia,w.modelo[k]);if(!m)continue;
    // Hoy aún no ha terminado: si ya ha caído más de lo previsto, manda lo medido
    if(k===w.hoy&&m.v<w.modelo[k])continue;
    w.lluvia[k]=m.v;w.fuente[k]=m.conf>=.6?"m":"x";if(k<w.hoy)n++;
    cs.forEach(c=>{const j=pl.idx[dia];if(j!=null&&pl.val[c.i][j]!=null)usadas.add(c);});
  }
  w.pluvio={dias:n,act:pl.act,est:[...usadas].sort((a,b)=>a.de-b.de).slice(0,3).map(c=>({nombre:c.nombre,km:Math.round(c.km),aud:c.aud,fiable:c.q>=.6}))};
}

/* Lluvia que de verdad aprovecha el suelo: los chaparrones con calor se evaporan, los de menos de 3 mm casi no cuentan
   y de una tromba (más de 40 mm en un día) buena parte se va por escorrentía */
function lluviaUtil(w,i){let mm=w.lluvia[i]||0;if(mm>40)mm=40+(mm-40)*.5;let f=1;if(mm<3)f=.3;const tx=w.tmax[i];if(tx!=null&&tx>30)f*=.4;else if(tx!=null&&tx>26)f*=.7;return mm*f;}
/* Evaporación del día (mm, ET0 de la FAO). Si el servicio del tiempo no la da, se estima con la temperatura (Hargreaves) */
function evapo(w,i){
  if(w.et0&&w.et0[i]!=null)return w.et0[i];
  const tm=w.tmed&&w.tmed[i];if(tm==null)return 1.5;const tx=w.tmax&&w.tmax[i],tn=w.tmin&&w.tmin[i];
  const f=new Date(w.dias[i]+"T12:00"),doy=(f-new Date(f.getFullYear(),0,0))/864e5,ra=11+6*Math.cos(2*Math.PI*(doy-172)/365);
  return clamp(.0023*ra*(tm+17.8)*Math.sqrt(tx!=null&&tn!=null?Math.max(1,tx-tn):8),.2,7);
}
/* Agua guardada en el suelo (mm): cada día entra la lluvia y sale la evaporación (bajo el bosque, la mitad) y algo que se escurre.
   Es lo que miran los estudios: la humedad del suelo explica la cosecha mejor que la lluvia suelta.
   La misma lluvia dura semanas en invierno y se pierde en pocos días con el calor de septiembre. */
function aguaSuelo(w,i){let h=0;for(let k=Math.max(0,i-45);k<=i;k++){let mm=w.lluvia[k]||0;if(mm>40)mm=40+(mm-40)*.5;h=Math.min(120,Math.max(0,h*.96+mm-.5*evapo(w,k)));}return h;}

/* Probabilidad (0-100) de una especie el día i de la serie */
function probDia(w,i,sp){
  const p=PERFIL[sp]||PERFIL.Otra;
  let ll=0;for(let k=i-p.d[1];k<=i-p.d[0];k++)if(k>=0)ll+=lluviaUtil(w,k);
  // Lluvia de los últimos días antes de la ventana: ayuda a mantener el suelo húmedo
  let fresca=0;for(let k=i-p.d[0]+1;k<=i;k++)if(k>=0)fresca+=w.lluvia[k]||0;
  // Varios días de lluvia mansa calan mejor que un solo chaparrón (lo que dicen los micólogos: «2 o 3 días de lluvia fina»)
  let diasLl=0,maxDia=0;for(let k=i-p.d[1];k<=i-p.d[0];k++)if(k>=0){const u=lluviaUtil(w,k);if((w.lluvia[k]||0)>=2)diasLl++;maxDia=Math.max(maxDia,u);}
  const sVent=clamp((ll+fresca*.25)/p.ll,0,1.1)*(diasLl<=1&&ll>0&&maxDia>ll*.8?.85:1);
  // Agua que queda en el suelo: si se ha secado (calor, viento, semanas sin llover) baja aunque lloviera bien en la ventana
  const agua=aguaSuelo(w,i),sSuelo=clamp(agua/(p.ll*.6),0,1.1);
  const sLluvia=clamp(.55*sVent+.45*sSuelo,0,1.1);
  let t5=0,n5=0,t20=0,n20=0,hel=0;for(let k=i-19;k<=i;k++)if(k>=0&&w.tmed[k]!=null){t20+=w.tmed[k];n20++;if(k>i-6){t5+=w.tmed[k];n5++;if(w.tmin[k]!=null&&w.tmin[k]<-2)hel++;}}
  const tAire=n5?t5/n5:null;
  // Temperatura del suelo aproximada: el suelo sigue al aire con retraso, por eso pesa más la media de 20 días (como en los estudios de boletus)
  const tm=n20&&tAire!=null?.4*tAire+.6*t20/n20:tAire;
  let sTemp=1;if(tm!=null){if(tm<p.t[0])sTemp=clamp(1-(p.t[0]-tm)/5,0,1);else if(tm>p.t[1])sTemp=clamp(1-(tm-p.t[1])/5,0,1);}
  // Heladas: las fuertes (menos de -2 °C) paran casi todo; muchas noches bajo cero enfrían el suelo y acaban la temporada
  const aguanta=FRIO.includes(sp);
  if(hel>=2)sTemp*=aguanta?.75:.3;else if(hel===1)sTemp*=aguanta?.9:.65;
  let bajo0=0;for(let k=i-10;k<=i;k++)if(k>=0&&w.tmin[k]!=null&&w.tmin[k]<0)bajo0++;
  if(bajo0>=6)sTemp*=aguanta?.85:.45;else if(bajo0>=3)sTemp*=aguanta?.95:.7;
  // Viento y aire seco de los últimos 3 días: secan el suelo y frenan la salida
  let vm=0,hm=0,nv=0,nh=0;for(let k=i-2;k<=i;k++){if(k<0)continue;if(w.viento&&w.viento[k]!=null){vm+=w.viento[k];nv++;}if(w.humedad&&w.humedad[k]!=null){hm+=w.humedad[k];nh++;}}
  vm=nv?vm/nv:null;hm=nh?hm/nh:null;
  let sAire=1;if(vm!=null){if(vm>40)sAire*=.75;else if(vm>30)sAire*=.87;}if(hm!=null){if(hm<55)sAire*=.85;else if(hm>85)sAire*=1.05;}
  const mes=+String(w.dias[i]).slice(5,7);
  // Época: los meses del principio y del final de su temporada cuentan menos que los centrales
  const ant=mes===1?12:mes-1,sig=mes===12?1:mes+1;
  let sMes=p.m.includes(mes)?((p.m.includes(ant)&&p.m.includes(sig))?1:.65):(p.m.includes(ant)||p.m.includes(sig))?.3:.05;
  // La temporada la marca el tiempo, no el calendario: en años raros (otoño templado, invierno suave) se alarga si el suelo
  // está a su temperatura y húmedo, un mes por cada lado y, si todo acompaña de verdad, algo hasta dos meses
  const buena=sTemp>=.85&&hel===0&&sLluvia>=.6;
  if(sMes===.3&&sTemp>=.8&&hel===0)sMes=buena?.7:.55;
  else if(sMes===.05&&sTemp>=.95&&hel===0&&sLluvia>=.8&&bajo0<3)sMes=.25;
  return {prob:Math.min(90,Math.round(90*clamp(sLluvia,0,1)*sTemp*sMes*Math.min(1,sAire))),bajo0,hel,lluvia:Math.round(ll),tmed:tAire==null?null:Math.round(tAire*10)/10,tsuelo:tm==null?null:Math.round(tm*10)/10,agua:Math.round(agua),sVent,sSuelo,viento:vm==null?null:Math.round(vm),humedad:hm==null?null:Math.round(hm),sLluvia,sTemp,sMes,sAire};
}

/* Resumen para un sitio y una lista de especies: hoy y el mejor día de los próximos 9 */
/* Señales reales: alguien del grupo la ha cogido hace poco, o el parte oficial dice que sale o que se ha acabado */
function ajustar(prob,s,general){
  if(s&&s.tipo==="cogido")return Math.min(92,Math.max(prob+20,65));
  if(s&&s.tipo==="sale")return Math.min(90,Math.max(Math.round(prob*(general==="baja"?.8:1))+10,40));
  // Alguien de confianza dice que sale: sube menos que un hallazgo y se apaga en 7 días
  if(s&&s.tipo==="dicen"){const f=Math.max(0,1-(s.dias||0)/7);return Math.min(85,Math.max(prob+Math.round(15*f),Math.round(35*f)));}
  if(s&&s.tipo==="poco")return Math.round(prob*.4);
  // El parte dice que la temporada va a menos en la provincia: baja todo lo que no nombra
  if(general==="baja")return Math.round(prob*.55);
  if(general==="alta")return Math.min(90,Math.round(prob*1.1));
  return prob;}
function senalDe(senal,e){if(!senal||!senal.especies)return null;return senal.especies[e]||(/boletus/i.test(e)?senal.especies["Boletus"]:null)||null;}
function prevision(w,especies,senal,soloEstas){
  let sp=(especies&&especies.length?[...especies]:Object.keys(PERFIL).filter(k=>k!=="Otra"&&k!=="Boletus (otro)"));
  if(!soloEstas&&senal&&senal.especies)Object.keys(senal.especies).forEach(e=>{if(PERFIL[e]&&!sp.includes(e)&&senal.especies[e].tipo!=="poco")sp.push(e);});
  const gen=senal&&senal.general;const ti=senal&&senal.tierra;
  const out=sp.map(e=>{const s=senalDe(senal,e);const hoy={...probDia(w,w.hoy,e)};hoy.base=hoy.prob;hoy.tierraF=factorTierra(e,ti);hoy.habF=factorHabitat(e,senal,w.elev);hoy.rodF=factorRodal(e,senal);hoy.tierraF*=hoy.habF*hoy.rodF;hoy.prob=Math.round(ajustar(hoy.prob,s,gen)*hoy.tierraF);let mejor={prob:hoy.prob,dia:w.dias[w.hoy],off:0};
    for(let k=1;k<=15&&w.hoy+k<w.dias.length;k++){const x=Math.round(ajustar(probDia(w,w.hoy+k,e).prob,s&&s.tipo==="cogido"&&k>4?null:s,gen)*hoy.tierraF);if(x>mejor.prob+4)mejor={prob:x,dia:w.dias[w.hoy+k],off:k};}
    return {especie:e,hoy,mejor,senal:s};}).sort((a,b)=>Math.max(b.hoy.prob,b.mejor.prob*.9)-Math.max(a.hoy.prob,a.mejor.prob*.9));
  let l7=0,l15=0;for(let k=w.hoy-1;k>=w.hoy-15;k--){if(k<0)break;const mm=w.lluvia[k]||0;l15+=mm;if(k>=w.hoy-7)l7+=mm;}
  let prox=0;for(let k=w.hoy;k<w.hoy+7&&k<w.lluvia.length;k++)prox+=w.lluvia[k]||0;
  return {especies:out,max:out.reduce((m,x)=>Math.max(m,x.hoy.prob),0),lluvia7:Math.round(l7),lluvia15:Math.round(l15),lluviaProx:Math.round(prox),tmed:out.length?out[0].hoy.tmed:null};
}
/* Mejor probabilidad para el sábado y el domingo que vienen */
function finde(w,especies,senal){
  let best=null;
  for(let k=w.hoy;k<w.hoy+7&&k<w.dias.length;k++){const d=new Date(w.dias[k]+"T12:00").getDay();if(d!==6&&d!==0)continue;
    (especies&&especies.length?especies:Object.keys(PERFIL).filter(e=>e!=="Otra")).forEach(e=>{const s=senalDe(senal,e);const p=Math.round(ajustar(probDia(w,k,e).prob,s,senal&&senal.general)*factorSitio(e,senal,w.elev));if(!best||p>best.prob)best={prob:p,especie:e,dia:w.dias[k],off:k-w.hoy,senal:s};});}
  return best;
}
const semaforo=p=>p>=60?{c:"verde",t:"Buen momento"}:p>=35?{c:"ambar",t:"Puede haber"}:{c:"rojo",t:"Poco probable"};


/* ---- Aviso de «temporada + lluvia»: solo avisa si es (o casi es) temporada de la seta Y ha llovido bastante.
   Sin lluvia no avisa nunca, por mucho que sea temporada. La temporada es flexible: un mes antes y un mes después también cuentan
   (las setas no miran el calendario: el 10-dic-2026 se cogió trompeta negra cuando parecía que ya no tocaba). */
const MIAS=["Trompeta amarilla","Trompeta de la muerte","Boletus edulis","Boletus pinophilus (pinícola)","Boletus aereus (negro)","Boletus reticulatus (de verano)","Butyriboletus regius (real)","Robellón (níscalo)","Seta de cardo","Rebozuelo","Negrilla (llanega negra)","Lengua de vaca","Marzuelo","Parasol","Seta de chopo"];
const corto=e=>/boletus/i.test(e)?"boletus":e==="Trompeta de la muerte"?"trompeta negra":e.replace(/ \(.*\)/,"").toLowerCase();
/* Zonas buenas del nordeste que se vigilan además de vuestros sitios */
const ZONAS_TEMP=[["Solsonès",42.03,1.52],["Berguedà",42.15,1.85],["Ripollès",42.25,2.20],["Montseny",41.77,2.40],["Val d'Aran",42.72,.80],["Pallars",42.42,1.13],["Cerdanya",42.38,1.90],["Montsec",42.05,.85],
  ["Ports de Beseit",40.80,.30],["Prades",41.35,1.02],["Moncayo",41.78,-1.83],["Guara",42.28,-.20],["Benasque",42.60,.52],["Pirineo de Jaca",42.64,-.33],["Irati",42.98,-1.15],["Urdiain",42.89,-2.14],
  ["Pinares de Soria",41.92,-2.86],["Bronchales",40.51,-1.59],["Albarracín",40.41,-1.44],["Vistabella",40.30,-.30],["Maestrazgo",40.53,-.40],["Javalambre",40.10,-1.00],["Sierra Cebollera",42.05,-2.65]].map(([nombre,lat,lon])=>({nombre,lat,lon}));
const NIVEL={poca:.7,normal:1,mucha:1.4};
function temporadaDe(sp,fecha){
  const p=PERFIL[sp];if(!p)return null;const mes=d=>new Date(d).getMonth()+1;const t=+new Date(fecha+"T12:00");
  if(p.m.includes(mes(t)))return "en";if(p.m.includes(mes(t+30*864e5)))return "empieza";if(p.m.includes(mes(t-30*864e5)))return "acaba";return null;}
/* Para un sitio: qué setas están en temporada y con lluvia suficiente. Devuelve [] si no ha llovido bastante. */
function temporadaLluvia(w,especies,senal,nivel){
  const i=w.hoy,f=NIVEL[nivel]||1,out=[];
  (especies&&especies.length?especies:MIAS).forEach(sp=>{
    const p=PERFIL[sp];if(!p)return;const tem=temporadaDe(sp,w.dias[i]);if(!tem)return;
    // Lluvia que aprovecha el suelo desde hace tantos días como tarda en salir como mucho (incluye la que la hará salir pronto)
    let ll=0,cen=0;for(let k=i-p.d[1];k<=i;k++)if(k>=0){const u=lluviaUtil(w,k);ll+=u;cen+=u*(i-k);}
    if(ll<p.ll*f)return;
    // Si el bosque o la altura del sitio no le van nada, no se avisa
    if(factorSitio(sp,senal,w.elev)<.45)return;
    // Heladas fuertes o calor muy fuerte: ahora mismo no saldrían
    const d=probDia(w,i,sp);if(d.sTemp<.2)return;
    const hace=Math.round(cen/ll);out.push({especie:sp,tem,ll:Math.round(ll),hace,ya:hace>=p.d[0],faltan:Math.max(0,p.d[0]-hace)});});
  return out;
}
function textoTemporada(l){
  const g={};l.forEach(x=>{const k=corto(x.especie);if(!g[k]||(x.tem==="en"&&g[k].tem!=="en")||(x.ya&&!g[k].ya))g[k]={...x,k};});const v=Object.values(g);
  const ya=v.filter(x=>x.ya),pronto=v.filter(x=>!x.ya);
  const tt=x=>x.k+(x.tem==="empieza"?" (empieza su temporada)":x.tem==="acaba"?" (final de temporada)":"");
  const r=[];if(ya.length)r.push("Ya pueden estar saliendo: "+ya.map(tt).join(", ")+".");
  if(pronto.length){const n=Math.min(...pronto.map(x=>x.faltan));r.push((ya.length?"Y en ":"En ")+(n<=2?"pocos días":n>7?"1 o 2 semanas":"unos "+n+" días")+": "+pronto.map(tt).join(", ")+".");}
  return r.join(" ");
}
/* ¿Toca avisar otra vez? Sí la primera vez, si ha vuelto a llover bien (15 l más) o si han pasado 3 semanas */
function tocaAvisar(prev,ll,ahora){if(!prev)return true;const d=ahora-prev.t;return (d>5*864e5&&ll>=prev.ll+15)||d>21*864e5;}

/* Avisos: lo usan el móvil en segundo plano (sw.js) y la app al abrirse. La configuración vive en la caché "avisos". */
async function leerJSON(c,k,d){try{const r=await c.match(k);return r?await r.json():d;}catch(e){return d;}}
async function comprobarAvisos(notificar){
  const c=await caches.open("avisos");
  const cfg=await leerJSON(c,"avisos.json",null);if(!cfg)return 0;
  const sitios=cfg.activo&&cfg.sitios?cfg.sitios:[];const alarmas=(cfg.alarmas||[]).filter(a=>a.activa!==false);
  if(!cfg.activo&&!alarmas.length)return 0;
  const est=await leerJSON(c,"estado.json",{lluvia:{},bueno:{},ultima:0});est.al=est.al||{};
  const ahora=Date.now();if(ahora-(est.ultima||0)<3*3600e3)return 0;
  const ws=await tiempoSitios([...sitios,...alarmas]);let n=0;
  // Alarmas que pone cada uno: un sitio, unas setas y cuándo avisar
  for(let j=0;j<alarmas.length;j++){
    const a=alarmas[j],w=ws[sitios.length+j];if(!w)continue;if(ahora-(est.al[a.id]||0)<4*864e5)continue;
    if(a.tipo==="lluvia"){let ll=0;for(let k=w.hoy-3;k<=w.hoy;k++)ll+=w.lluvia[k]||0;ll=Math.round(ll);
      if(ll>=a.umbral){est.al[a.id]=ahora;n++;await notificar("⏰ Han caído "+ll+" l en "+a.nombre,"Tu alarma de lluvia. Las setas suelen salir de 1 a 3 semanas después.","al-"+a.id);}
      continue;}
    const esp=(a.especies&&a.especies.length?a.especies:Object.keys(PERFIL).filter(e=>e!=="Otra")).flatMap(e=>e==="Boletus (todos)"?Object.keys(PERFIL).filter(k=>/boletus/i.test(k)):[e]);
    const p=prevision(w,esp,a.senal||null,true);let best=null;
    p.especies.forEach(e=>{if(!best||e.hoy.prob>best.prob)best={prob:e.hoy.prob,off:0,especie:e.especie};if(e.mejor.off>0&&e.mejor.off<=3&&(!best||e.mejor.prob>best.prob))best={prob:e.mejor.prob,off:e.mejor.off,dia:e.mejor.dia,especie:e.especie};});
    if(best&&best.prob>=a.umbral){est.al[a.id]=ahora;n++;
      const cuando=best.off===0?"hoy":best.off===1?"mañana":["el domingo","el lunes","el martes","el miércoles","el jueves","el viernes","el sábado"][new Date(best.dia+"T12:00").getDay()];
      await notificar("⏰ Toca ir a "+a.nombre,best.especie.replace(/ \(.*\)/,"")+": "+best.prob+" % "+cuando+". Han caído "+p.lluvia15+" l en 15 días.","al-"+a.id);}
  }
  // Temporada + lluvia en vuestros sitios: si no ha llovido bastante, no hay aviso
  est.tl=est.tl||{};const nivel=cfg.nivel||"normal";const l21=w=>{let t=0;for(let k=w.hoy;k>w.hoy-21&&k>=0;k--)t+=w.lluvia[k]||0;return Math.round(t);};
  for(let i=0;i<sitios.length;i++){
    const s=cfg.sitios[i],w=ws[i];if(!w)continue;
    const esp=cfg.especies&&cfg.especies.length?cfg.especies:MIAS;
    const tl=temporadaLluvia(w,esp.flatMap(e=>/^boletus$/i.test(e)?MIAS.filter(k=>/boletus/i.test(k)):[e]),s.senal,nivel);
    if(tl.length){const ll=Math.max(...tl.map(x=>x.ll));if(tocaAvisar(est.tl[s.nombre],ll,ahora)){est.tl[s.nombre]={t:ahora,ll};est.bueno[s.nombre]=ahora;n++;
      await notificar("🌧️🍄 Ha llovido bien en "+s.nombre,"Han caído "+l21(w)+" litros en 3 semanas. "+textoTemporada(tl),"temp-"+s.nombre);}}
    const p=prevision(w,s.especies,s.senal);
    if(p.max>=60&&ahora-(est.bueno[s.nombre]||0)>7*864e5){
      est.bueno[s.nombre]=ahora;n++;const e=p.especies[0];
      await notificar("🍄 Buen momento en "+s.nombre,e.especie+": "+e.hoy.prob+" % de probabilidad hoy. Han caído "+p.lluvia15+" mm en 15 días.","bueno-"+s.nombre);
    }
  }
  // Temporada + lluvia en las zonas buenas del nordeste (lejos de vuestros sitios): un solo aviso con las 3 mejores
  if(cfg.activo&&cfg.zonas!==false){try{
    const zs=ZONAS_TEMP.filter(z=>!sitios.some(s=>kmEntre(s,z)<15));const wz=await tiempoSitios(zs,true);
    const esp=cfg.especies&&cfg.especies.length?cfg.especies.flatMap(e=>/^boletus$/i.test(e)?MIAS.filter(k=>/boletus/i.test(k)):[e]):MIAS;
    const top=zs.map((z,j)=>{const w=wz[j];if(!w)return null;const tl=temporadaLluvia(w,esp,null,nivel);return tl.length?{z,tl,ll:Math.max(...tl.map(x=>x.ll)),l:l21(w)}:null;}).filter(Boolean)
      .sort((a,b)=>b.ll-a.ll);
    // Solo si hay alguna zona nueva (o ha vuelto a llover); después se apuntan todas para no ir avisando de una en una
    const nuevas=top.filter(x=>tocaAvisar(est.tl["z:"+x.z.nombre],x.ll,ahora)).slice(0,3);
    if(nuevas.length){top.forEach(x=>est.tl["z:"+x.z.nombre]={t:ahora,ll:x.ll});n++;const top3=nuevas;
      await notificar("🌧️🍄 Ha llovido bien en "+top3.map(x=>x.z.nombre).join(", "),top3.map(x=>x.z.nombre+" ("+x.l+" l): "+[...new Set(x.tl.map(t=>corto(t.especie)))].join(", ")).join(" · ")+". Mira «¿Toca ir?» en la app.","temp-zonas");}
  }catch(e){}}
  // Parte del fin de semana: jueves o viernes, una vez por semana
  const hoyD=new Date(),dw=hoyD.getDay(),semana=hoyD.getFullYear()+"-"+Math.floor((hoyD-new Date(hoyD.getFullYear(),0,1))/6048e5);
  if(sitios.length&&(dw===4||dw===5)&&est.finde!==semana){
    const top=cfg.sitios.map((s,i)=>{const w=ws[i];if(!w)return null;const f=finde(w,s.especies,s.senal);return f&&{n:s.nombre,...f};}).filter(Boolean).sort((a,b)=>b.prob-a.prob).slice(0,3);
    if(top.length){est.finde=semana;n++;await notificar("🍄 Dónde ir este fin de semana",top.map(t=>t.n+": "+t.prob+" % "+t.especie.replace(/ \(.*\)/,"")+(t.senal&&t.senal.tipo==="cogido"?" (ya se coge)":"")).join(" · "),"finde");}
  }
  est.ultima=ahora;await c.put("estado.json",new Response(JSON.stringify(est),{headers:{"content-type":"application/json"}}));
  return n;
}

G.PREV={aguaSuelo,evapo,factorTierra,factorHabitat,factorRodal,RODAL,AFIN,SIN_BOSQUE,finde,comprobarAvisos,temporadaLluvia,textoTemporada,MIAS,ZONAS_TEMP,PERFIL,ZONAS_BASE,sitiosDe,tiempoSitios,probDia,prevision,semaforo,kmEntre,pluvio};
})(typeof self!=="undefined"?self:window);
