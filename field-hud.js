/* North Shore / Field Atlas. Display in the document, never on the exported scene. */
;(function (root) {
  'use strict';
  const icons={
    map:'M2 5l7-2 6 3 7-2v15l-7 2-6-3-7 2z M9 3v15m6-12v15',
    photo:'M3 6h4l2-3h6l2 3h4v14H3z M17 13a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
    pad:'M7 6h10c3 0 4 3 5 11 0 2-2 3-4 1l-3-3H9l-3 3c-2 2-4 1-4-1 1-8 2-11 5-11z M6 11h5m-2.5-2.5v5M16 12h.2m2-2h.2',
    help:'M4 6h16M4 12h10M4 18h16',
    cross:'M5 5l14 14M5 19L19 5',
    shot:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M18 12a6 6 0 1 1-12 0 6 6 0 1 1 12 0'
  };
  const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[k]+'"/></svg>';
  function mount(b) {
    const d=root.document,host=d.createElement('section'),map=d.getElementById('chart'),before=map?.nextSibling,parent=map?.parentNode;
    host.id='north-atlas';host.setAttribute('aria-label','北岸 · 冬岸线');
    const key=(k,p)=>'<kbd data-k="'+k+'" data-p="'+p+'">'+k+'</kbd>';
    function button(a,label,inside,arg=''){
      return '<button type="button" data-do="'+a+'" data-arg="'+arg+'" aria-label="'+label+'" title="'+label+'">'+inside+'</button>'
    }
    const presets=['自然','Nikon · 中性','Fuji · 经典','复古 CCD'];
    host.innerHTML=
      '<div class="nf-trail"><div class="nf-fit"><div class="nf-name">北岸 · 冬岸线</div><div class="nf-hint"></div></div>'+
        '<div class="nf-dock">'+button('map','沿岸地图',icon('map')+'地图'+key('G','Y'))+
        button('camera','取景',icon('photo')+'取景'+key('F','A'))+
        button('help','操作说明与手柄状态',icon('help')+key('J','R3'))+'</div></div>'+
      '<div class="nf-chart"></div><div hidden class="nf-way"><div class="nf-dest"></div><div class="nf-direction"></div><button data-do="waypoint" data-arg="1" class="nf-switch" title="切换路标"></button></div>'+
      '<button class="nf-bearing" data-do="map" title="沿岸地图 · G" aria-label="沿岸地图"><i class="nf-ticks"></i><i class="nf-index"></i><output></output></button>'+
      '<button class="nf-connected" data-do="help" title="手柄状态 · J" aria-label="手柄状态">'+icon('pad')+'</button>'+
      '<div class="nf-finder"><div class="nf-mask"><i></i><i></i><i></i><i></i></div>'+
      '<div class="nf-look"><div>'+presets.map((v,i)=>button('preset',v,'<small>'+(i+1)+'</small>'+v,i)).join('')+'</div>'+
        '<div>'+button('help','操作说明',icon('help')+key('J','J'))+button('camera','退出取景',icon('cross')+key('F','B'))+'</div></div>'+
      '<div class="nf-meter"><div class="nf-params">'+button('low','机位高度','视平')+
        button('focus','中心对焦','AF')+button('aperture','光圈 · [ ]','ƒ 5.6',1)+
        '<div class="nf-pair">'+button('ev','减少曝光','−',-1)+'<output class="nf-ev"></output>'+button('ev','增加曝光','+',1)+'</div>'+
        '<div class="nf-pair">'+button('zoomOut','广角','−')+'<output class="nf-mm"></output>'+button('zoomIn','长焦','+')+'</div></div>'+
        '<div class="nf-capture">'+button('opticsReset','复位镜头','复位'+key('0','0'))+
        button('shutter','拍摄并导出 PNG',icon('shot')+'拍照'+key('C','RT'))+
        button('high','高清导出 PNG','高清 PNG'+key('⇧C','Y'))+'</div></div></div>'+
      '<div class="nf-rest"><div class="nf-name">已暂停</div>'+button('start','继续','继续'+key('P','A'))+button('comfort','稳镜，关闭行走起伏','<output>稳镜</output>'+key('Z','X'))+button('return','确认后回到起点','<output>回到起点</output>'+key('R','Y'))+button('help','操作说明','操作'+key('J','R3'))+'</div>'+
      '<aside class="nf-info" role="region" aria-label="操作与手柄"><div class="nf-row"><div class="nf-name">北岸 · 冬岸线</div>'+button('help','关闭说明',icon('cross'))+'</div>'+
      '<div class="nf-state" role="status"></div><div class="nf-trip"></div><div class="nf-image"></div><dl></dl><div class="nf-row">'+button('mute','环境声','开启声音')+
      button('wind','阵风','阵风')+button('start','暂停或继续','暂停')+button('hide','隐藏界面','净屏')+'</div><div class="nf-tools">'+button('comfort','稳镜，关闭行走起伏','<output>稳镜</output>'+key('Z','暂停＋X'))+'<div>R 回起点 · L 望海</div></div></aside>'+
      '<div class="nf-note" role="status" aria-live="polite"></div>';
    const $=s=>host.querySelector(s), all=s=>[...host.querySelectorAll(s)],by=a=>$('[data-do="'+a+'"]');
    const txt=(el,s)=>{if(el.textContent!==String(s))el.textContent=s};
    const flag=(name,v)=>host.classList.toggle('nf-'+name,!!v);
    const q={note:$('.nf-note'),hint:$('.nf-hint'),info:$('.nf-info'),rows:$('dl'),status:$('.nf-state'),low:by('low'),focus:by('focus'),ap:by('aperture'),ev:$('.nf-ev'),mm:$('.nf-mm'),mute:by('mute'),pause:$('.nf-info [data-do="start"]'),bearing:$('.nf-bearing output'),ticks:$('.nf-ticks'),presets:all('[data-do="preset"]'),keys:all('kbd'),map:by('map')};
    d.body.appendChild(host);d.body.classList.add('north-field');
    if(map){$('.nf-chart').appendChild(map);map.setAttribute('aria-label','沿岸地图，按 G 收起');map.title='沿岸地图 · G 收起'}
    q.ticks.innerHTML=Array.from({length:13},(_,i)=>'<i style="left:'+(i*12)+'px"></i>').join('');
    const marks=[...q.ticks.children],names=['N','NE','E','SE','S','SW','W','NW'];
    const now=()=>performance.now();
    let open=false,peek=now()+4800,expired=0,mode='',lastStatus='',lastDevice='',latest={},appointed='',destroyed=false,mouse=false;
    function notify(s,ms=2400){if(!s){txt(q.note,'');expired=0;flag('notify',false);return}txt(q.note,String(s));expired=now()+ms;flag('notify',true)}
    function info(show=!open){open=!!show;flag('open',open);q.info.hidden=!open;peek=now()+1600}
    info(false);peek=now()+4900;
    const clean=[];function on(target,ev,fn,opts){target.addEventListener(ev,fn,opts);clean.push(()=>target.removeEventListener(ev,fn,opts))}

    // The signpost reads the game's metre coordinates. It never guesses a route length.
    const guide=$('.nf-way'),dest=$('.nf-dest'),bearing=$('.nf-direction'),follow=$('.nf-switch');
    const trip=$('.nf-trip'),lastImage=$('.nf-image'),comfort=all('[data-do="comfort"]'),returnKey=by('return');
    let selected=-1,wasOpen=false,previousNear=null,returnUntil=0,previousStep=-1,walkSense=1,lastTripZ;
    const bearingNames=['北','东北','东','东南','南','西南','西','西北'];
    const distance=(s,w)=>Math.hypot(w.x-s.x,w.z-s.z);
    function closest(s,ws){
      let i=0;for(let k=1;k<ws.length;k++)if(distance(s,ws[k])<distance(s,ws[i]))i=k;
      return i;
    }
    function select(s,ws){
      if(!ws.length)return -1;
      const reverse=walkSense<0;
      if(reverse){for(let i=ws.length-1;i>=0;i--)if(ws[i].z<s.z-2.5)return i}
      else{ for(let i=0;i<ws.length;i++)if(ws[i].z>s.z+2.5)return i }
      return reverse?0:ws.length-1
    }
    function changeTarget(dir){
      const s=b.read(),ws=s.waypoints||[];
      if(!s.chartVisible||s.photo||s.hidden||!ws.length)return;
      selected=((selected<0?select(s,ws):selected)+dir+ws.length)%ws.length;
      b.action('map',true)
    }
    function wayfinding(s,time,photo,paused,hidden,chart){
      const ws=s.waypoints||[],supported=typeof s.comfort==='boolean';
      if((open||paused)&&!photo){
        for(const n of comfort){
          n.hidden=!supported;
          if(supported){txt(n.querySelector('output'),s.comfort?'稳镜开':'稳镜关');
            const attr=String(s.comfort);if(n.getAttribute('aria-pressed')!==attr)n.setAttribute('aria-pressed',attr)}
        }
      }
      if(paused)txt(returnKey.querySelector('output'),time<returnUntil?'再按确认':'回到起点');
      else returnUntil=0;
      if(open){
        const p=root.__lastPhoto;
        lastImage.hidden=!p?.w||!p?.h;
        if(!lastImage.hidden)txt(lastImage,'上次生成 PNG  ·  '+p.w+' × '+p.h+' px');
        txt(trip,[ws.length?ws[closest(s,ws)].label+'附近':'',Number.isFinite(s.walked)?'已走 '+Math.round(s.walked)+' m':'',s.surface==='gravel'?'碎石地':s.surface==='snow'?'雪地':''].filter(Boolean).join('  ·  '));
      }
      guide.hidden=!ws.length||!chart||paused||hidden||photo||open;
      if(!ws.length)return;
      if(!photo&&!paused){
        if(lastTripZ===undefined||s.walked<previousStep||Math.abs(s.z-lastTripZ)>8){walkSense=1;lastTripZ=s.z;previousNear=null}
        if(Math.abs(s.z-lastTripZ)>.7){walkSense=s.z>lastTripZ?1:-1;lastTripZ=s.z}
        previousStep=s.walked;
        const i=closest(s,ws),near=distance(s,ws[i]),name=ws[i].label;
        if(near<3.75&&previousNear!==name){
          if(!hidden&&!open&&!chart&&previousNear!==null&&time>=expired)
            notify(name+(ws[i].detail?' · '+ws[i].detail:''),2900);
          previousNear=name
        }else if(near>6.5)previousNear='';
      }
      if(!guide.hidden){
        if(!wasOpen||!ws[selected])selected=select(s,ws);
        const w=ws[selected],angle=Math.atan2(w.x-s.x,w.z-s.z);
        const dist=distance(s,w),facing=(angle-s.yaw+Math.PI*4)%(2*Math.PI);
        const rel=['前方','右前','右侧','右后','身后','左后','左侧','左前'][((Math.round(facing*4/Math.PI)%8)+8)%8];
        txt(dest,w.label);
        const dir=bearingNames[(Math.round(angle*4/Math.PI)+8)%8];
        txt(bearing,dist<2.5?'已到达':dir+' · '+rel+' · 直线 '+Math.round(dist)+' m');
        txt(follow,lastDevice==='keys'?'[   ]  切换路标':'←  →  切换路标')
      }
      wasOpen=!guide.hidden;
    }

    function source(pad,ps=false){
      const device=pad?(ps?'ps':'pad'):'keys';if(lastDevice===device)return;lastDevice=device;
      const pretty={Y:'△',B:'○',A:'×',X:'□',RT:'R2'};
      q.keys.forEach(k=>txt(k,!pad?k.dataset.k:ps?pretty[k.dataset.p]||k.dataset.p:k.dataset.p));
      txt(q.hint,pad?'左杆行走　右杆观察　R3 帮助':'WASD 走动　F 摄影　B 登艇　U 雪屋　K 窗边　J 帮助');
    }
    function dispatch(action,arg){
      if(action==='help'){info();return}
      if(action==='waypoint'){changeTarget(arg);return}
      if(action==='comfort'){
        if(b.read().photo)return;b.action('comfort');
        notify(b.read().comfort?'稳镜开启 · 行走起伏已关闭':'稳镜关闭 · 恢复行走起伏');return
      }
      if(action==='return'){
        if(!b.read().paused||b.read().photo)return;
        if(now()>=returnUntil){returnUntil=now()+3400;notify('再次确认回到起点 · 行走足迹将重置',2400);return}
        returnUntil=0;info(false);b.action('reset');notify('已回到起点');return
      }
      if(open&&(action==='back'||action==='camera')){info(false);return}
      if(open&&['hide','start','reset','wind'].includes(action))info(false);
      b.action(action,arg);
    }
    const pad=root.NorthPad.create({onAction:dispatch,onGesture:()=>b.playerGesture?.()});
    on(host,'click',e=>{const n=e.target.closest('button[data-do]');if(!n)return;
      b.playerGesture?.();dispatch(n.dataset.do,n.dataset.arg?Number(n.dataset.arg):undefined);
      if(e.detail>0)n.blur();
    });
    on(root,'keydown',e=>{
      if(e.altKey||e.ctrlKey||e.metaKey)return;
      const k=e.key?.toLowerCase();source(false);
      if(k==='z'&&!b.read().photo){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)dispatch('comfort');return}
      if((k==='['||k===']')&&!b.read().photo&&b.read().chartVisible){
        e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)changeTarget(k==='['?-1:1);return
      }
      if(k==='r'&&b.read().paused&&!b.read().photo){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)dispatch('return');return}
      if((k==='j'||k==='?'||k==='escape'&&open)&&!e.repeat){
        e.preventDefault();e.stopImmediatePropagation();info();return
      }
      if((k===' '||k==='enter')&&e.target.closest?.('#north-atlas button'))e.stopPropagation();
      if(k==='h')info(false);
    },true);
    on(root,'pointermove',e=>{
      if(e.buttons)return;
      if(Math.abs(e.movementX)+Math.abs(e.movementY)>1)source(false);
      mouse=e.clientY>root.innerHeight-95||!!e.target.closest?.('.nf-dock');
      if(mouse)peek=now()+1900;
    },{passive:true});
    on(root,'pointerdown',e=>{source(false);if(!host.contains(e.target)){info(false);peek=0}},true);
    on(root,'pointerout',e=>{if(!e.relatedTarget)mouse=false});
    function helpText(c){
      const status=c.blocked?'浏览器限制了手柄读取':c.unsupported?'手柄未采用标准映射，请切换至标准模式':c.connected?(c.armed?'已连接 · 标准映射':'已检测手柄 · 松开按键并让摇杆回中'):'未检测到标准手柄 · 聚焦游戏后按任意手柄键';
      if(lastStatus!==status){
        if(lastStatus&&latest.connected&&!c.connected)notify('手柄已断开 · 可继续使用键鼠');
        else if(c.connected&&c.armed)notify('手柄已连接 · 行走时按 R3 查看操作');
        else if(c.connected)notify('手柄已识别 · 松开按键并回中');
        else if(c.unsupported)notify('手柄映射不受支持 · J 查看状态');
        lastStatus=status;txt(q.status,status);
      }
      const ps=c.ps;
      const rows=[['登艇 / 系泊','栈桥 E','LT'],['直达 / 窗边','B / U / K',''],['行走 / 观察','WASD / 拖动','左 / 右摇杆'],['加快 / 帮助','Shift / J','L3 / R3'],['地图 / 净屏','G / H',ps?'△ / □':'Y / X'],['图中路标','[  ]','← →'],['取景 / 返回','F / Esc',ps?'× / ○':'A / B'],['快门 / 高清','C / ⇧C',ps?'R2 / △':'RT / Y'],['变焦 / 色彩','滚轮 / 1–4','↑↓ / ←→'],['对焦 / 机位','T / V',ps?'L2 / R3':'LT / R3'],['光圈 / 曝光','[ ] / , .',ps?'L2＋←→ / L1 R1':'LT＋←→ / LB RB'],['声音 / 阵风','M / 空格',ps?'L1 / R1':'LB / RB'],['暂停 / 继续','P',ps?'OPTIONS':'MENU']];
      q.rows.innerHTML=rows.map(r=>'<dt>'+r[0]+'</dt><dd>'+r[1]+'</dd><dd>'+r[2]+'</dd>').join('');
    }
    function tick(dt){
      if(destroyed)return;
      const pre=b.read(), c=pad.poll(dt,pre);
      if(c.active||c.connected&&!latest.connected)source(true,c.ps);
      else if(!lastDevice||(!c.connected&&latest.connected))source(false);
      if(c.connected!==latest.connected||c.armed!==latest.armed||c.ps!==latest.ps||c.unsupported!==latest.unsupported||c.blocked!==latest.blocked){
        helpText(c);flag('pad',c.connected);flag('armed',c.armed)
      }
      latest=c;
      b.analog?.(c.x,c.z,c.yaw,c.pitch,c.sprint,dt);
      const s=b.read(),time=now(),photo=!!s.photo,paused=!!s.paused&&!photo;
      const hidden=s.hidden||d.body.classList.contains('clean'),chart=!!s.chartVisible&&!hidden&&!photo;
      const kind=photo?'lens':paused?'pause':'walk';
      if(mode!==kind){if(mode){info(false);peek=0}mode=kind;flag('photo',photo);flag('paused',paused)}
      flag('bare',hidden&&!open);flag('mapped',chart);
      flag('peek',!open&&!chart&&!photo&&!paused&&(time<peek||mouse));
      flag('notify',time<expired);
      wayfinding(s,time,photo,paused,hidden,chart);
      if(open){
        txt(q.mute,s.muted?'开声音':'静音');txt(q.pause,paused?'继续':'暂停');
        q.pause.hidden=photo;by('wind').hidden=photo||paused;
      }
      if(photo){
        const ev=Number(s.ev??s.EV??0),m=Number(s.focusM??8);
        txt(q.low,s.low?'低机位':'视平');txt(q.focus,'AF  '+(m>=440?'∞':m.toFixed(m>100?0:1)+' m'));
        txt(q.ap,'ƒ '+s.aperture);txt(q.ev,(ev>0?'+':'')+Number(ev.toFixed(1))+' EV');
        txt(q.mm,Math.round(s.mm)+' mm');
        q.presets.forEach((n,i)=>{const y=String(['natural','nikon','fuji','ccd'][i]===s.look);if(n.getAttribute('aria-pressed')!==y)n.setAttribute('aria-pressed',y)});
      }else{
        const a=((Number(s.yaw)||0)*180/Math.PI%360+360)%360, deg=Math.round(a)%360,delta=a/5;
        txt(q.bearing,names[Math.round(a/45)%8]+'  '+String(deg).padStart(3,'0')+'°');
        q.ticks.style.transform='translateX('+(-12*(delta-Math.floor(delta))).toFixed(2)+'px)';
        const unit=Math.floor(delta);
        if(appointed!==unit){appointed=unit;marks.forEach((m,i)=>m.className=(unit+i-6)%9===0?'nf-major':(unit+i-6)%3===0?'nf-mid':'')}
        
      }
      return c;
    }
    function destroy(){
      destroyed=true;pad.destroy();clean.forEach(fn=>fn());
      if(map&&parent)parent.insertBefore(map,before?.parentNode===parent?before:null);
      host.remove();d.body.classList.remove('north-field')
    }
    source(false);
    return {tick,notify,destroy,help:info,get input(){return latest}};
  }
  root.NorthHUD={mount};
})(window);