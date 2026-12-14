/* Snow Finder · Optical overlay. Original, offline. Never reads or writes the game framebuffer. */
;(function(root){
 'use strict';
 const presets=['原色','冷调','柔彩','旧 CCD'];
 const codes=['natural','nikon','fuji','ccd'];
 const icons={
   film:'M3 5h18v14H3z M7 5v14 M17 5v14 M3 10h4 M3 14h4 M17 10h4 M17 14h4',
   exit:'M20 12H4 M11 5l-7 7 7 7',
   reset:'M5 9a8 8 0 1 1 .5 7M5 3v6h6',
   lower:'M3 18h18M7 5h10v7H7z M11 12v3h2v-3',
   eye:'M5 12h14M12 5v14 M4 5v3 M20 5v3 M4 16v3 M20 16v3',
   snap:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M19 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0',
   prev:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',minus:'M5 12h14',plus:'M5 12h14M12 5v14'
 };
 const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[k]+'"/></svg>';
 const key=(keyboard,controller,ps=controller)=>'<kbd data-key="'+keyboard+'" data-pad="'+controller+'" data-ps="'+ps+'">'+keyboard+'</kbd>';
 function btn(action,title,inner,arg){
   return '<button type="button" data-act="'+action+'"'+(arg===undefined?'':' data-step="'+arg+'"')+' title="'+title+'" aria-label="'+title+'">'+inner+'</button>'
 }
 const val=k=>'<span data-meter="'+k+'"></span>';
 function pair(cls,dec,inc,label,inner){
   return '<div class="sf-pair sf-'+cls+'" role="group" aria-label="'+label+'">'+
     btn(dec,label+' −',icon('minus'),-1)+inner+btn(inc,label+' +',icon('plus'),1)+'</div>'
 }
 const output=(el,v)=>{if(el.textContent!==v)el.textContent=v};
 const num=(x,def=0)=>Number.isFinite(Number(x))?Number(x):def;
 const visible=s=>!!s?.photo&&!s.hidden&&!s.paused&&!s.busy;
 function mount(api){
   if(!api||typeof api.read!=='function'||typeof api.action!=='function')throw TypeError('SnowFinder requires read() and action().');
   const doc=(api.host||root.document.body).ownerDocument;
   const host=doc.createElement('section');host.className='snow-finder';host.hidden=true;
   host.lang='zh-CN';host.setAttribute('aria-label','取景器');
   const marks=Array.from({length:13},(_,i)=>'<i style="--stop:'+i+'" class="'+(i%3?'':'sf-stop')+'"></i>').join('');
   const scale='<div class="sf-range" aria-hidden="true">'+marks+'<em></em><small>−2</small><small>0</small><small>+2</small></div>';
   host.innerHTML=
    '<div class="sf-top">'+
      '<div class="sf-film" role="group" aria-label="色彩预设">'+
        btn('prev','上一种色彩 · 1–4 / 方向键左右',icon('prev'))+
        '<div>'+icon('film')+val('look')+'</div>'+
        btn('next','下一种色彩 · 1–4 / 方向键左右',icon('next'))+
      '</div>'+
      btn('shutterSpeed','快门时间 · 点击切换',val('time'),1)+
      '<div class="sf-tools">'+btn('low','切换常规或低机位 · V / R3',icon('lower')+val('level'))+
      (api.reset===true?btn('opticsReset','重置镜头和色彩 · 0',icon('reset')):'')+
      btn('back','退出取景 · F / Esc',icon('exit')+key('Esc','B','○'))+'</div>'+
    '</div>'+
    '<div class="sf-base">'+
      '<div class="sf-lens">'+
        pair('focal','zoomOut','zoomIn','焦距',val('mm'))+
        pair('stopdown','aperture','aperture','光圈',val('aperture'))+
        btn('focus','中心自动对焦 · T / LT','<small>AF</small>'+val('focus'))+
      '</div>'+
      pair('ev','ev','ev','曝光补偿',scale+val('ev'))+
      '<div class="sf-release">'+
        btn('shutter','拍照并生成 PNG · C / RT',icon('snap')+'拍照'+key('C','RT','R2'))+
        btn('high','高清 PNG · Shift+C / Y','高清 PNG'+key('⇧C','Y','△'))+
      '</div>'+
    '</div>'+
    '<div class="sf-toast" role="status" aria-live="polite" hidden></div>';
   (api.host||doc.body).appendChild(host);
   const get=s=>host.querySelector(s);
   const meters=Object.fromEntries([...host.querySelectorAll('[data-meter]')].map(z=>[z.dataset.meter,z]));
   const hints=[...host.querySelectorAll('kbd')],note=get('.sf-toast'),meter=get('.sf-range'),low=get('[data-act=low]');
   let expired=0,device='',last='',dead=false;
   const now=()=>root.performance.now();
   function notify(text,ms=1900){if(dead||!visible(api.read()))return;output(note,String(text));expired=now()+Math.max(0,ms);note.hidden=false}
   function tick(){
     if(dead)return;
     const state=api.read(),on=visible(state);
     if(!on){if(!host.hidden){host.hidden=true;expired=0;note.hidden=true;last=''}return}
     const ctl=typeof api.input==='function'?api.input():state.pad;
     const pad=ctl?.connected&&ctl?.armed!==false;
     const mode=pad?(ctl.ps?'ps':'pad'):'key';
     if(device!==mode){for(const k of hints)output(k,k.dataset[mode]);device=mode}
     if(expired&&now()>expired){note.hidden=true;expired=0}
     const k=[state.look,state.mm,state.aperture,state.ev,state.focusM,state.low,state.shutter,state.saving].join('|');
     if(k===last&&!host.hidden)return;last=k;
     const idx=typeof state.look==='string'&&codes.includes(state.look)?codes.indexOf(state.look):num(state.look);
     const dist=num(state.focusM),ev=num(state.ev),step=Math.max(-6,Math.min(6,Math.round(ev*3)));
     output(meters.look,presets[idx]||presets[0]);
     output(meters.level,state.low?'低机位':'平视');
     const seconds=state.shutter, showTime=Number.isFinite(seconds)&&seconds>0;
     meters.time.parentNode.hidden=!showTime;
     if(showTime)output(meters.time,(seconds<1?'1/'+Math.round(1/seconds):String(seconds))+' s');
     low.setAttribute('aria-pressed',String(!!state.low));
     output(meters.mm,Math.round(num(state.mm))+' mm');
     output(meters.aperture,'ƒ '+num(state.aperture));
     output(meters.focus,dist>=440||state.focusM===Infinity?'∞':dist<1&&dist>0?Math.round(dist*100)+' cm':(dist>=100?Math.round(dist):dist.toFixed(1))+' m');
     output(meters.ev,(ev>0?'+':'')+Number(ev.toFixed(1))+' EV');
     meter.style.setProperty('--value',String(step+6));
     for(const b of host.querySelectorAll('.sf-release button'))b.disabled=!!state.saving;
     host.hidden=false
   }
   function click(event){
     const button=event.target.closest?.('button[data-act]');
     if(dead||!button||button.disabled||button.hidden||!visible(api.read()))return;
     event.stopPropagation();
     const {act,step}=button.dataset;api.action(act,step===undefined?undefined:+step);
     if(event.detail>0)button.blur();tick()
   }
   function dispose(){if(dead)return;dead=true;host.removeEventListener('click',click);host.remove()}
   host.addEventListener('click',click);tick();
   return {tick,dispose,destroy:dispose,notify,element:host}
 }
 root.SnowFinder={mount};
})(typeof window==='undefined'?globalThis:window);

