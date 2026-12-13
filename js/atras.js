/* Botón «atrás» del móvil: va hacia atrás DENTRO del cuaderno en vez de cerrarlo.
   Siempre dejamos una entrada de más en el historial; cuando el móvil la gasta, cerramos lo que esté
   abierto (cámara, punto en el mapa, ficha, buscador, pestaña…) y la volvemos a poner.
   En la pantalla principal pide un segundo «atrás» para salir. En modo bolsillo no hace nada. */
(function(){
  let salirYa=false,tSalir=null;
  const pon=()=>{if(!(history.state&&history.state.atras))history.pushState({atras:1},"");};
  const visible=el=>el&&!el.hidden&&el.isConnected;
  // Pestañas visitadas, para volver a la anterior
  const PILA=[];const setTab0=setTab;
  setTab=function(t){if(S.tab&&S.tab!==t&&!setTab._atras){PILA.push(S.tab);if(PILA.length>20)PILA.shift();}return setTab0.apply(this,arguments);};
  // Si has escrito algo en una ficha, el primer «atrás» avisa antes de perderlo
  const sh=document.getElementById("sheet");let sucio=false,avisado=0;
  sh.addEventListener("input",()=>{sucio=true;});
  new MutationObserver(()=>{if(sh.hidden){sucio=false;avisado=0;}}).observe(sh,{attributes:true,attributeFilter:["hidden"]});
  function cerrarAlgo(){
    if(typeof BOLSI!=="undefined"&&BOLSI)return true;                       // modo bolsillo: atrás no hace nada
    if(document.getElementById("alarmaOv"))return true;                       // alarma sonando: atrás no la para (se para con PARAR)
    const ao=document.getElementById("alarmaOtro");if(ao){ao.remove();return true;}
    const ir=document.getElementById("irhacia");if(ir){if(ir._cerrar)ir._cerrar();else ir.remove();return true;}      // flecha «Ir hacia»
    const t14=document.getElementById("tiempo14");if(t14){t14.remove();return true;}      // tiempo 14 días: vuelve a la ficha
    const cam=document.querySelector(".camapp");if(cam){const x=cam.querySelector("[data-x]");if(x)x.click();else cam.remove();return true;}
    const pk=document.getElementById("pickWrap");if(pk){const x=document.getElementById("pkc");if(x)x.click();else pk.remove();return true;}
    if(!sh.hidden){
      if(sucio&&Date.now()-avisado>4000){avisado=Date.now();toast("Pulsa «atrás» otra vez para salir sin guardar",3500);return true;}
      const c=sh.querySelector("[data-close]");if(c&&visible(c))c.click();else closeSheet();
      if(!sh.hidden)closeSheet();return true;}
    if(S.tab==="mapa"&&typeof MAP!=="undefined"&&MAP){
      const ctl=document.querySelector(".leaflet-control-layers-expanded");if(ctl){ctl.classList.remove("leaflet-control-layers-expanded");return true;}
      if(document.querySelector("#mapWrap .leaflet-popup")){MAP.closePopup();return true;}
      const inf=document.getElementById("infomapa");if(visible(inf)){inf.hidden=true;return true;}
      const bp=document.getElementById("buspanel");if(bp){bp.remove();return true;}
    }
    const tabs=document.getElementById("tabs");
    if(tabs&&!tabs.hidden&&S.tab&&S.tab!=="diario"){
      let t=PILA.pop();while(t&&t===S.tab)t=PILA.pop();
      setTab._atras=1;try{setTab(t||"diario");}finally{setTab._atras=0;}window.scrollTo(0,0);return true;}
    return false;
  }
  window.addEventListener("popstate",()=>{
    if(cerrarAlgo()){salirYa=false;pon();return;}
    if(salirYa)return;                                                       // segundo «atrás» seguido: se sale
    // Primer «atrás» en la pantalla principal: avisa y espera un segundo toque
    salirYa=true;toast("Pulsa «atrás» otra vez para salir",2500);
    clearTimeout(tSalir);tSalir=setTimeout(()=>{salirYa=false;pon();},2500);
  });
  // Si tocas algo mientras sale el aviso de salir, se anula el aviso
  document.addEventListener("pointerdown",()=>{if(salirYa){salirYa=false;clearTimeout(tSalir);pon();}},true);
  pon();
})();
