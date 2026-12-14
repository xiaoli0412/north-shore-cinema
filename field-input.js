/* North Shore / Field input. Standard browser gamepads only, no device settings. */
;(function (root) {
  'use strict';
  const finite=n=>Number.isFinite(n)?n:0;
  const bound=(x,m=1)=>Math.min(m,Math.max(-m,finite(x)));
  function stick(x,y,dead,exp) {
    x=bound(x); y=bound(y);
    const h=Math.hypot(x,y);
    if(h<=dead)return [0,0];
    const k=Math.pow((Math.min(1,h)-dead)/(1-dead),exp)/h;
    return [x*k,y*k];
  }
  const value=b=>typeof b==='number'?b:b&&Number.isFinite(b.value)?b.value:b&&b.pressed?1:0;
  const list=g=>{
    const a=g.axes||[], b=g.buttons||[];
    const [x,z]=stick(a[0],-a[1],.18,1.26),[yaw,pitch]=stick(a[2],-a[3],.16,1.72);
    const buttons=Array.from({length:16},(_,i)=>value(b[i]));
    return {g,x,z,yaw,pitch,buttons,active:!!(x||z||yaw||pitch||buttons.some((v,i)=>v>=((i===6||i===7) ? .30 : .50)))};
  };
  function create(options={}) {
    const nav=options.navigator||root.navigator;
    const read=options.readPads||(()=>nav?.getGamepads?.()||[]);
    const sink=options.onAction||(()=>{}), gesture=options.onGesture||(()=>{});
    const listen=options.events||root, doc=options.document||root.document;
    let identity='',focused=doc?.hasFocus?.()!==false, armed=false, dead=false;
    let prev=[], repeat=[], clock=0;
    function reset(){identity=''; armed=false; prev=[]; repeat=[]}
    function blur(){focused=false;reset()}
    function focus(){focused=true;reset()}
    function visibility(){if(doc.hidden)blur();else if(doc.hasFocus?.()!==false)focus()}
    function disconnect(e){if(!e?.gamepad||identity.startsWith(e.gamepad.index+':'))reset()}
    const handlers=[[listen,'blur',blur],[listen,'focus',focus],[listen,'gamepaddisconnected',disconnect],[doc,'visibilitychange',visibility]];
    handlers.forEach(([r,n,h])=>r?.addEventListener?.(n,h));
    function stop(){dead=true; reset();handlers.forEach(([r,n,h])=>r?.removeEventListener?.(n,h))}
    function poll(dt,state={}) {
      const idle={x:0,z:0,yaw:0,pitch:0,sprint:false,connected:false,active:false,armed:false,unsupported:false,ps:false};
      if(!focused||dead||doc?.hidden)return idle;
      let pads;
      try{pads=Array.from(read()||[]).filter(g=>g&&g.connected!==false)}
      catch(_){reset();return {...idle,blocked:true}}
      const supported=pads.filter(g=>g.mapping==='standard').map(list);
      if(!supported.length){reset();idle.unsupported=pads.length>0;return idle}
      const id=k=>k.g.index+':'+String(k.g.id);
      const current=supported.find(k=>id(k)===identity);
      const p=current?.active?current:(supported.find(k=>k.active)||current||supported[0]);
      idle.connected=true;idle.ps=/dualshock|dualsense|playstation|054c|sony/i.test(p.g.id||'');
      if(id(p)!==identity){reset();identity=id(p)}
      if(!armed){armed=!p.active;idle.armed=armed;return idle}
      clock+=Math.max(0,Math.min(.125,finite(dt)));
      const down=p.buttons.map((v,i)=>v>=((i===6||i===7)?(prev[i] ? .30 : .60):.5));
      const just=i=>down[i]&&!prev[i];
      function step(i){
        if(just(i)){repeat[i]=clock+.40;return true}
        if(down[i]&&clock>=repeat[i]){repeat[i]=clock+.125;return true}
        return false;
      }
      const photo=!!state.photo, pause=!!state.paused&&!photo;
      const edge=down.some((h,i)=>h&&!prev[i]);
      if(edge||(p.x||p.z||p.yaw||p.pitch)&&!prev.moving)gesture();
      if(just(1))sink('back');
      else if(just(9))sink(photo?'back':'start');
      else if(pause){ if(just(0))sink('start');else if(just(2))sink('comfort');else if(just(3))sink('return');else if(just(11))sink('help') }
      else if(just(0))sink('camera');
      else {
        if(just(2))sink('hide');
        if(just(3))sink(photo?'high':'map');
        else if(just(8)&&!photo)sink('map');
        if(just(6))sink(photo?'focus':'embark');
        if(just(7)&&!(just(3)&&photo))sink('shutter');
        if(just(11))sink(photo?'low':'help');
        if(photo){
          if(step(4)&&!down[5])sink('ev',-1);
          if(step(5)&&!down[4])sink('ev',1);
          if(just(14))sink(down[6]?'aperture':'prev',-1);
          if(just(15))sink(down[6]?'aperture':'next',1);
        }else{
          if(state.chartVisible){if(just(14))sink('waypoint',-1);else if(just(15))sink('waypoint',1)}
          if(just(4))sink('mute');
          if(just(5))sink('wind');
        }
        if(step(12)&&!down[13])sink('zoomIn');
        if(step(13)&&!down[12])sink('zoomOut');
      }
      const moving=!!(p.x||p.z||p.yaw||p.pitch);
      prev=down;prev.moving=moving;
      idle.active=moving||down.some(Boolean);idle.armed=true;
      if(!pause&&!justMode()){
        if(!photo){idle.x=p.x;idle.z=p.z;idle.sprint=down[10]}
        idle.yaw=p.yaw;idle.pitch=p.pitch;
      }
      return idle;
      function justMode(){return down[0]||down[1]||down[9]}
    }
    return {poll,reset,destroy:stop};
  }
  root.NorthPad={create,stick};
})(typeof window!=='undefined'?window:globalThis);