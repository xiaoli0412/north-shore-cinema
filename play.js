// A path has real metre coordinates. Camera and weather share the same world.
const held=new Set(),round3=n=>+n.toFixed(3);
let x=-.63,z=0,eye=ground(x,z),pace=0,stride=0,walked=0,foot=0,stepNo=0,surface='snow',photo=false,forceMute=false,saveBusy=false,toastAt=0,prevPaused=false;
function message(s){if(photo&&window.newFinder?.notify){window.newFinder.notify(s);return}if(window.NorthField?.notify){window.NorthField.notify(s);return}$('status').textContent=s;$('status').style.opacity=1;toastAt=performance.now()}
function clearCue(){window.NorthField?.notify("",0);$("status").style.opacity=0;toastAt=0}
function finder(){clearCue();photo=!photo;document.body.classList.toggle('finder',photo);held.clear();
 document.body.classList.remove('clean');meterUI();
 if(photo){prevPaused=paused;if(!paused)pause();hidden=false;wake()}else{if(optic&&optic.release)optic.release();if(!prevPaused&&paused)pause();wake()}
 $('camera').textContent=photo?'结束取景 F':'取景 F';
 $('help').textContent=photo?'点选对焦　滚轮变焦　1–4 换色　H 净屏　Shift+C 高清':'WASD 行走　拖动转身　滚轮变焦　H 净屏';
 draw(sec)}
let exportLongEdge=0; function shutter(high=false){
 if(saveBusy)return;if(!finishReady||mapsReady<Object.keys(terrainPaths).length){message('表面细节还在载入，请稍后再拍');return}
 saveBusy=true;
 let w=canvas.width,h=canvas.height; const limit=renderer.capabilities.maxTextureSize; exportLongEdge=high===3840?Math.min(3840,limit):high?Math.min(2560,limit):0; const up=exportLongEdge>Math.max(w,h);
 if(up){let s=exportLongEdge/Math.max(w,h);w=Math.round(s*w);h=Math.round(s*h);renderer.setPixelRatio(1);renderer.setSize(w,h,false);focal.value=h/(2*Math.tan(cam.fov*PI/360))}
 draw(sec);
 let savedLook=photo?profile:'natural',millimetre=Math.round(cam.getFocalLength());let stamp=new Date().toISOString().replace(/[:.]/g,'-');
 canvas.toBlob(blob=>{saveBusy=false;if(!blob){message('照片未生成，请再试一次');return}
 let url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='North-Shore-'+(savedLook+'-'+millimetre+'mm-')+stamp+'.png';
 document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),25000);
 message('PNG 已生成　'+w+' × '+h+'　请查看浏览器下载记录');window.__lastPhoto={w,h,size:blob.size,profile:savedLook}
 },'image/png');
 if(up){exportLongEdge=0;resize();draw(sec)}else exportLongEdge=0
}
function zoom(v){cam.fov=clamp(cam.fov+v,12.8,59);resize();meterUI();draw(sec)}
$('camera').onclick=finder;$('take').onclick=()=>shutter(false);$('large').onclick=()=>shutter(true);
canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(2.75*Math.sign(e.deltaY))},{passive:false});
window.addEventListener('blur',()=>held.clear());
function steps(dt){
 steer(dt);if(sailing)return;berthHint();
 let forward=+held.has('w')-held.has('s')+movement.z,right=+held.has('d')-held.has('a')+movement.x,len=Math.max(1,Math.hypot(forward,right));
 let speed=(held.has('shift')||movement.sprint)?3.29:1.64,ds=speed*dt/len;
 let dx=(Math.cos(yaw)*right+Math.sin(yaw)*forward)*ds,dz=(Math.cos(yaw)*forward-Math.sin(yaw)*right)*ds;
 let tx=x+dx,tz=clamp(z+dz,...routeEnds);
 for(let [xb,zb,r] of barriers){let ax=tx-xb,az=tz-zb,dist=Math.hypot(ax,az);if(dist<r&&dist>.00001){tx=xb+ax*r/dist;tz=zb+az*r/dist}}
 if(x<oldCorridor(z)[0]&&onPier(x,z)&&Math.abs(tz-wharfZ)>.892)tz=wharfZ+Math.sign(tz-wharfZ)*.888;
 tz=clamp(tz,...routeEnds);tx=clamp(tx,...corridor(tz));
 if(Math.abs(tz-houseAt.z)<11.895&&tx>houseAt.face-.259)tx=houseAt.face-.259;
 let dist=Math.hypot(tx-x,tz-z);x=tx;z=tz;walked+=dist;let advance=dist/(speed>2?.921:.735);
 pace=mix(pace,clamp(dist/(1.64*dt),0,1),1-Math.exp(-13*dt));
 eye=mix(eye,onPier(x,z)||onStep(x,z)?floorAt(x,z):.52*ground(x,z)+.24*ground(x,z-.145)+.24*ground(x,z+.145),1-Math.exp(-(comfort?8.4:11.6)*dt));stride+=advance;
 if(stride>=foot+.39){foot++;stepNo++;let q=x+(foot%2?-.12:.12)*Math.cos(yaw),lane=Math.abs(q-axis(z));
 surface=splitAt(z)>.34&&Math.abs(q-outerPath(z))<.54||Math.abs(lane-.821)<.18+fb(x*4,z*5,3)*.15?'gravel':'snow';strike(surface,speed,foot%2?-.16:.16)}
}
const recorded=/*STEPS*/[],banks={snow:[],gravel:[]},recent={snow:-1,gravel:-1};let stepRecord={samples:0,grain:0,played:0,via:'none',snow:0,gravel:0};
async function decodeSteps(ctx){
 let q=recorded.map(async (data,i)=>{let raw=Uint8Array.from(atob(data),ch=>ch.charCodeAt(0));let decoded=await ctx.decodeAudioData(raw.buffer);banks[i<4?'snow':'gravel'].push(decoded);stepRecord.samples++});
 await Promise.allSettled(q)
}
function strike(surface,speed,pan){
 if(!onPier(x,z)&&!onStep(x,z))stampTrail(x,z,yaw,pan);if(!audio||mute)return;
 let bank=banks[surface],a=audio.a;if(bank.length===0){fallbackStrike(surface,speed,pan);stepRecord.grain++;stepRecord.via='generated';return}
 let n=Math.floor(hash(stepNo,274)*bank.length);if(n===recent[surface])n=(n+1)%bank.length;recent[surface]=n;
 let src=a.createBufferSource(),g=a.createGain(),lr=a.createStereoPanner(),filter=a.createBiquadFilter();
 src.buffer=bank[n];src.playbackRate.value=.965+.07*hash(stepNo,91);filter.type='highshelf';filter.frequency.value=5100;filter.gain.value=-2;
 g.gain.value=(surface==='snow'?.556:.707)*(speed>2?1.13:1)*(.926+.128*hash(stepNo,3701));lr.pan.value=pan;
 src.connect(g).connect(filter).connect(lr).connect(a.destination);src.start();stepRecord.played++;stepRecord[surface]++;stepRecord.via=surface+'-'+n
}
function fallbackStrike(surface,speed,pan){if(!audio||mute)return;let {a}=audio;let src=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain(),lr=a.createStereoPanner();lr.pan.value=pan;src.buffer=audio.b;let gravel=surface==='gravel',now=a.currentTime;
 f.type='bandpass';f.frequency.value=gravel?2020:790;f.Q.value=.39;
 g.gain.value=.0001;g.gain.exponentialRampToValueAtTime(gravel?.11:.091,now+.025);g.gain.exponentialRampToValueAtTime(.0001,now+(gravel?.196:.307));src.connect(f).connect(g).connect(lr).connect(a.destination);src.start(now,(stepNo*1.624)%4,.35)}
let sec=0,drag=null,yaw=0,pitch=0,paused=false,hidden=false,last=performance.now(),seen=last,audio=null,mute=true;
function resize(){let w=innerWidth,h=innerHeight;renderer.setPixelRatio(Math.min(2,devicePixelRatio||1,Math.sqrt(5190000/(w*h))));renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();focal.value=canvas.height/(2*Math.tan(cam.fov*PI/360))}
function wake(){seen=performance.now();if(!hidden)$('ui').classList.remove('hidden')}
function toggleAudio(){if(!audio){let A=window.AudioContext||window.webkitAudioContext;if(!A)return;let a=new A(),b=a.createBuffer(2,6*a.sampleRate,a.sampleRate);
 for(let j=0;j<2;j++){let data=b.getChannelData(j);for(let i=0;i<data.length;i++)data[i]=hash(i,j)*2-1}
 let src=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain();g.gain.value=.001;src.loop=true;src.buffer=b;f.type='lowpass';f.frequency.value=730;src.connect(f).connect(g).connect(a.destination);src.start();audio={a,f,g,b,...sidebands(a,src)};decodeSteps(a)}
 mute=!mute;$('sound').textContent=mute?'开声音':'静音';if(!paused)audio.a.resume();if(mute)audio.g.gain.setTargetAtTime(0,audio.a.currentTime,.03)}
function wind(){if(!paused){if(!audio&&!forceMute)toggleAudio();if(!storm.trigger(sec)&&squall.active)message("风雪正在经过")}}
function pause(){held.clear();paused=!paused;$('pause').textContent=paused?'继续':'暂停';if(audio)paused?audio.a.suspend():audio.a.resume();wake()}
function reset(){clearCue();if(photo)finder();moorReset();resetOptics();if(paused)pause();held.clear();zeroPad();chart.toggle(false);wipeTrail();x=-.63;z=0;surface="snow";eye=ground(x,z);cam.fov=45;resize();sec=yaw=pitch=pace=stride=foot=stepNo=walked=0;storm.reset();drag=null;draw(0)}
// Stay at the same spot. A framing aid to turn toward the headland or back up the track.
function faceInlet(){
 let sea=Math.abs(Math.atan2(Math.sin(yaw+.79),Math.cos(yaw+.79)))<.18;
 yaw=sea?0:-.79;pitch=sea?0:.012;cam.fov=sea?45:37;drag=null;resize();meterUI();draw(sec)
}
function clean(){hidden=!hidden;chart.draw();$('ui').classList.toggle('hidden',hidden);if(!hidden)wake()}
$('gust').onclick=wind;$('pause').onclick=pause;$('sound').onclick=()=>{toggleAudio();forceMute=mute};$('reset').onclick=reset;
addEventListener('keydown',e=>{if(e.ctrlKey||e.altKey||e.metaKey)return;
 let k=e.key.toLowerCase();
 if(!e.repeat&&['e','k','b','u'].includes(k)&&!photo&&!paused){e.preventDefault();if(k==='u')wallView();else if(k==='k')resolveBrace();else launchUse(k==='b');return}
 if(photoKeys(k)){e.preventDefault();return}
 if(['w','a','s','d','shift'].includes(k)){if(!paused&&!photo){held.add(k);if(!forceMute&&!audio&&'wasd'.includes(k))toggleAudio()}return}
 let fn=({' ':wind,g:chart.toggle,p:()=>{if(!photo)pause()},m:()=>{toggleAudio();forceMute=mute},r:reset,l:faceInlet,h:()=>{if(photo)document.body.classList.toggle('clean');else clean()},c:()=>shutter(e.shiftKey),x:()=>shutter(3840),f:finder,'+':()=>zoom(-2.75),'-':()=>zoom(2.75),'=':()=>zoom(-2.75),escape:()=>{if(photo)finder();else if(chart.state().visible)chart.toggle(false);else if(paused)pause();else if(hidden)clean();else wake()},arrowleft:()=>yaw-=.032,arrowright:()=>yaw+=.032,arrowup:()=>pitch=clamp(pitch+.029,-1.24,1.17),arrowdown:()=>pitch=clamp(pitch-.029,-1.24,1.17)})[k];
 if(fn){e.preventDefault();if(!e.repeat||k.startsWith('arrow')){fn();if(paused)draw(sec)}}});
addEventListener('keyup',e=>held.delete(e.key.toLowerCase()));
canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY,yaw,pitch];canvas.setPointerCapture(e.pointerId)};
canvas.onpointermove=e=>{if(!drag){wake();return}yaw=drag[2]-(e.clientX-drag[0])/innerWidth*2.43*cam.fov/45;pitch=clamp(drag[3]+(e.clientY-drag[1])/innerHeight*1.24*cam.fov/45,-1.24,1.17);if(paused)draw(sec)};
canvas.onpointerup=e=>{if(photo&&drag&&Math.hypot(drag[0]-e.clientX,drag[1]-e.clientY)<4)pickFocus(e.clientX,e.clientY);drag=null};
canvas.onpointercancel=canvas.onlostpointercapture=()=>drag=null;
function draw(t){sec=t;let gust=weatherAt(t);let sway=(comfort?0:.006)*pace*Math.sin(stride*PI);
 cam.position.set(x+sway*Math.cos(yaw),(photo&&lowCam?.68:1.64)+eye+(comfort?0:.009)*pace*Math.sin(stride*TAU),-z+sway*Math.sin(yaw));
 cam.rotation.order='YXZ';cam.rotation.x=-.088+pitch;cam.rotation.y=-yaw;cam.rotation.z=0;if(sailing)boatPose();sky.position.copy(cam.position);
 finishSnow(t);
 paint(t);chart.draw();window.__rimeState={sailing,seatHeight:cam.position.y,hull:launch.state.speed,wall:!!frostStudy,shutter:lensSeconds(),look:photo?profile:'natural',focusM:round3(focusDistance),aperture:stops[apIndex],EV:round3(evIndex/3),mm:round3(cam.getFocalLength()),t:+t.toFixed(2),gust:+gust.toFixed(3),visibility:round3(squall.visibility),drifting:bankGrit.visible,x:round3(x),z:round3(z),height:round3(cam.position.y),walked:round3(walked),steps:stepNo,surface,photo,low:photo&&lowCam,fov:cam.fov,paused,hidden,yaw:+yaw.toFixed(3),sound:mute?'off':audio.a.state,flakes:winterField?winterField.group.children.reduce((s,o)=>s+(o.geometry?.instanceCount||0),0):field.reduce((s,o)=>s+o.geometry.attributes.position.count,0)}
}
function loop(now){let dt=Math.max(.00001,Math.min((now-last)/1000,.095));if(!document.hidden&&now-last>=15.2){last=now;if(now-toastAt>2400)$('status').style.opacity=0;if(focusAt&&now-focusAt>890){$('point').style.opacity='0';focusAt=0}fieldFrame(dt);if(!paused){steps(dt);if(trails.length&&sec-lastTrail>.86)refreshTrail();draw(sec+dt)}if(!paused&&now-seen>3950&&!$('ui').matches(':hover')&&!$('ui').querySelector(':focus-visible'))$('ui').classList.add('hidden')}requestAnimationFrame(loop)}
addEventListener('resize',()=>{resize();draw(sec)});document.addEventListener('visibilitychange',()=>{last=performance.now();if(audio)document.hidden||paused?audio.a.suspend():audio.a.resume()});
resize();window.rime={draw,wind,reset};draw(0);if(window.NorthHUD){window.NorthField=NorthHUD.mount(window.NorthBridge);setupFinder();fieldFrame(.016)}requestAnimationFrame(loop)