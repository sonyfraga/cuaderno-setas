/* Cuaderno de Setas · vídeos en los hallazgos.
   - Grabar dentro del cuaderno (ya sale pequeño) o elegir de la galería (se encoge antes de subirlo).
   - Máximo VID.MAX vídeos por hallazgo y VID.SEG segundos cada uno, para no llenar el espacio gratis (1 GB).
   - Sin cobertura se guardan en el móvil (IndexedDB) y se suben solos al volver la señal.
   - Van en extra.videos del registro y se ven en el grupo solo si el hallazgo se comparte. */
const VID={MAX:3,SEG:60,BPS:700000,LISTO:6*1048576,urls:{}};

/* --- Guardado en el móvil --- */
VID._db=null;
VID.db=function(){
  if(VID._db)return VID._db;
  VID._db=new Promise((ok,ko)=>{try{const q=indexedDB.open("setas-videos",1);
    q.onupgradeneeded=()=>q.result.createObjectStore("v");q.onsuccess=()=>ok(q.result);q.onerror=()=>ko(q.error);}catch(e){ko(e);}});
  return VID._db;
};
VID._tx=async function(modo,fn){const db=await VID.db();return new Promise((ok,ko)=>{const t=db.transaction("v",modo);const s=t.objectStore("v");const q=fn(s);
  t.oncomplete=()=>ok(q&&q.result);t.onerror=()=>ko(t.error);t.onabort=()=>ko(t.error);});};
VID.put=(k,blob)=>VID._tx("readwrite",s=>s.put(blob,k));
VID.get=k=>VID._tx("readonly",s=>s.get(k)).catch(()=>null);
VID.del=k=>VID._tx("readwrite",s=>s.delete(k)).catch(()=>{});
VID.claves=()=>VID._tx("readonly",s=>s.getAllKeys()).catch(()=>[]);
VID.nuevaClave=()=>"v-"+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
/* Borra los vídeos guardados que ya no se usan (hallazgos cancelados o ya subidos) */
VID.limpia=async function(outbox){
  const usadas=new Set((outbox||[]).flatMap(it=>it.videos||[]));
  for(const k of await VID.claves())if(!usadas.has(k))await VID.del(k);
};
/* Dirección para ver un vídeo guardado en el móvil */
VID.urlLocal=async function(k){
  if(VID.urls[k])return VID.urls[k];const b=await VID.get(k);if(!b)return "";
  return VID.urls[k]=URL.createObjectURL(b);
};

/* --- Formato --- */
VID.tipo=function(){
  if(!window.MediaRecorder||!MediaRecorder.isTypeSupported)return "";
  return ["video/mp4;codecs=avc1,mp4a.40.2","video/mp4","video/webm;codecs=vp9,opus","video/webm;codecs=vp8,opus","video/webm"].find(t=>MediaRecorder.isTypeSupported(t))||"";
};
VID.ext=b=>/mp4/.test(b&&b.type||"")?"mp4":/quicktime/.test(b&&b.type||"")?"mov":"webm";
VID.mb=b=>(b.size/1048576).toFixed(1).replace(".",",");

/* --- Duración de un vídeo --- */
VID.duracion=function(blob){
  return new Promise(ok=>{const v=document.createElement("video");v.preload="metadata";v.muted=true;const u=URL.createObjectURL(blob);
    const fin=d=>{URL.revokeObjectURL(u);ok(d);};
    v.onloadedmetadata=()=>{if(v.duration===Infinity){v.currentTime=1e9;v.ontimeupdate=()=>{v.ontimeupdate=null;fin(v.duration);};}else fin(v.duration);};
    v.onerror=()=>fin(NaN);setTimeout(()=>fin(NaN),8000);v.src=u;});
};

/* --- Pantalla de espera --- */
VID.capa=function(html){const w=document.createElement("div");w.className="camapp vidwait";w.innerHTML=html;document.body.appendChild(w);return w;};

/* --- Encoger un vídeo de la galería (se reproduce por dentro y se vuelve a grabar pequeño) --- */
VID.encoger=function(file){
  return new Promise(async(ok,ko)=>{
    const tipo=VID.tipo();
    const dur0=await VID.duracion(file);
    if(file.size<=VID.LISTO&&(!(dur0>0)||dur0<=VID.SEG+1)){ok({blob:file,cortado:false});return;}
    if(!tipo||!HTMLCanvasElement.prototype.captureStream){
      if(file.size<=15*1048576){ok({blob:file,cortado:false});return;}
      ko(new Error("Este móvil no puede hacer el vídeo más pequeño. Graba uno más corto o usa «Grabar vídeo»."));return;}
    const url=URL.createObjectURL(file);
    const v=document.createElement("video");v.playsInline=true;v.preload="auto";v.src=url;
    const w=VID.capa(`<div class="vidbox"><p class="camtx2">🎬 Preparando el vídeo para que ocupe poco…</p><div class="vidbar"><i style="width:0%"></i></div><p class="h2" data-p>0 %</p>
      <button type="button" class="btn primary" data-go hidden>▶️ Seguir</button><button type="button" class="btn ghost" data-x>Cancelar</button></div>`);
    let ac=null,rec=null,parado=false,raf=0;
    const limpiar=()=>{parado=true;cancelAnimationFrame(raf);try{v.pause();}catch(e){}URL.revokeObjectURL(url);try{ac&&ac.close();}catch(e){}w.remove();};
    w.querySelector("[data-x]").onclick=()=>{try{rec&&rec.state!=="inactive"&&rec.stop();}catch(e){}limpiar();ko(new Error("cancelado"));};
    try{
      await new Promise((r,e)=>{v.onloadedmetadata=r;v.onerror=()=>e(new Error("No se puede leer ese vídeo."));});
      const dur=Math.min(isFinite(v.duration)&&v.duration>0?v.duration:VID.SEG,VID.SEG);
      const lado=640,esc=Math.min(1,lado/Math.max(v.videoWidth||lado,v.videoHeight||lado));
      const c=document.createElement("canvas");c.width=Math.round((v.videoWidth||640)*esc/2)*2;c.height=Math.round((v.videoHeight||360)*esc/2)*2;
      const g=c.getContext("2d");const st=c.captureStream(25);
      try{ac=new (window.AudioContext||window.webkitAudioContext)();const src=ac.createMediaElementSource(v);const dst=ac.createMediaStreamDestination();src.connect(dst);
        dst.stream.getAudioTracks().forEach(t=>st.addTrack(t));}catch(e){ac=null;}
      const trozos=[];rec=new MediaRecorder(st,{mimeType:tipo,videoBitsPerSecond:VID.BPS,audioBitsPerSecond:48000});
      rec.ondataavailable=e=>{if(e.data&&e.data.size)trozos.push(e.data);};
      rec.onstop=()=>{if(parado&&!trozos.length)return;const b=new Blob(trozos,{type:tipo.split(";")[0]});limpiar();ok({blob:b,cortado:(v.duration||0)>VID.SEG+1});};
      const bar=w.querySelector(".vidbar i"),pt=w.querySelector("[data-p]");
      const pinta=()=>{if(parado)return;g.drawImage(v,0,0,c.width,c.height);const p=Math.min(100,Math.round(v.currentTime/dur*100));bar.style.width=p+"%";pt.textContent=p+" %";
        if(v.currentTime>=dur||v.ended){if(rec.state==="recording")rec.stop();return;}raf=requestAnimationFrame(pinta);};
      const empezar=async()=>{if(ac&&ac.state==="suspended")await ac.resume().catch(()=>{});await v.play();g.drawImage(v,0,0,c.width,c.height);rec.start(1000);pinta();};
      v.onended=()=>{if(rec.state==="recording")rec.stop();};
      try{await empezar();}
      catch(e){ // Chrome pide un toque para reproducir con sonido
        const go=w.querySelector("[data-go]");go.hidden=false;w.querySelector(".camtx2").textContent="🎬 Toca «Seguir» para preparar el vídeo";
        go.onclick=async()=>{go.hidden=true;w.querySelector(".camtx2").textContent="🎬 Preparando el vídeo para que ocupe poco…";
          try{await empezar();}catch(e2){try{v.muted=true;await empezar();}catch(e3){limpiar();ko(new Error("No se puede leer ese vídeo."));}}};
      }
    }catch(e){limpiar();ko(e);}
  });
};

/* --- Grabar dentro del cuaderno (ya sale pequeño: 640 px, ~0,7 Mb/s, máximo 1 minuto) --- */
VID.grabar=function(){
  return new Promise(async ok=>{
    let st=null,rec=null,cara="environment",t0=0,tm=0,trozos=[];
    const tipo=VID.tipo();
    const w=VID.capa(`<video playsinline autoplay muted></video><p class="camtx">Abriendo la cámara…</p><p class="vidt" hidden>● 0:00 / 1:00</p>
      <div class="cambar"><button type="button" class="btn ghost" data-x>Cancelar</button><button type="button" class="shot rec" aria-label="Empezar a grabar" data-s></button><button type="button" class="btn ghost" data-f aria-label="Cambiar de cámara">🔄</button></div>`);
    w.classList.remove("vidwait");
    const v=w.querySelector("video"),tx=w.querySelector(".camtx"),cr=w.querySelector(".vidt"),bt=w.querySelector("[data-s]");
    const parar=()=>{clearInterval(tm);if(st)st.getTracks().forEach(t=>t.stop());st=null;};
    const cerrar=b=>{parar();w.remove();ok(b);};
    const abrir=async()=>{parar();tx.hidden=false;tx.textContent="Abriendo la cámara…";
      try{st=await navigator.mediaDevices.getUserMedia({audio:true,video:{facingMode:{ideal:cara},width:{ideal:854},height:{ideal:480},frameRate:{ideal:24,max:30}}});}
      catch(e){try{st=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:cara},width:{ideal:854},height:{ideal:480}}});}
        catch(e2){tx.textContent=e2&&e2.name==="NotAllowedError"?"El móvil no deja usar la cámara al cuaderno.":"No se ha podido abrir la cámara.";return;}}
      v.srcObject=st;await v.play().catch(()=>{});tx.hidden=true;};
    const fmt=s=>Math.floor(s/60)+":"+String(Math.floor(s%60)).padStart(2,"0");
    w.querySelector("[data-x]").onclick=()=>{if(rec&&rec.state==="recording"){rec.onstop=null;rec.stop();}cerrar(null);};
    w.querySelector("[data-f]").onclick=()=>{if(rec&&rec.state==="recording")return;cara=cara==="environment"?"user":"environment";abrir();};
    bt.onclick=()=>{
      if(!st)return;
      if(rec&&rec.state==="recording"){rec.stop();return;}
      trozos=[];
      try{rec=new MediaRecorder(st,{...(tipo?{mimeType:tipo}:{}),videoBitsPerSecond:VID.BPS,audioBitsPerSecond:48000});}catch(e){tx.hidden=false;tx.textContent="Este móvil no deja grabar vídeo aquí. Usa «Vídeo de la galería».";return;}
      rec.ondataavailable=e=>{if(e.data&&e.data.size)trozos.push(e.data);};
      rec.onstop=()=>{const b=new Blob(trozos,{type:(rec.mimeType||tipo||"video/webm").split(";")[0]});cerrar(b.size?b:null);};
      rec.start(1000);t0=Date.now();if(navigator.vibrate)navigator.vibrate(15);
      bt.classList.add("on");bt.setAttribute("aria-label","Parar");cr.hidden=false;w.querySelector("[data-f]").disabled=true;
      tm=setInterval(()=>{const s=(Date.now()-t0)/1000;cr.textContent=`● ${fmt(s)} / ${fmt(VID.SEG)}`;if(s>=VID.SEG&&rec.state==="recording")rec.stop();},250);
    };
    abrir();
  });
};
