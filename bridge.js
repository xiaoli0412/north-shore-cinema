let comfort=false;
// The interface owns presentation and pad sampling. It never renders into the PNG.
const movement={x:0,z:0,sprint:false};
function zeroPad(){movement.x=0;movement.z=0;movement.sprint=false}
window.addEventListener('blur',zeroPad);
function ensureAudio(){if(!forceMute&&!audio&&!paused)toggleAudio();else if(audio&&!mute&&!paused&&audio.a.state==='suspended')audio.a.resume()}
function northAction(name,arg){
 switch(name){
 case 'embark':launchUse();break;
 case 'shutterSpeed':nextShutter(arg);break;
 case 'comfort':comfort=!comfort;break;
 case 'camera':finder();break;
 case 'shutter':shutter(false);break;
 case 'high':shutter(true);break;
 case 'back':if(photo)finder();else if(chart.state().visible)chart.toggle(false);else if(hidden)clean();else pause();break;
 case 'map':chart.toggle(typeof arg==='boolean'?arg:undefined);break;
 case 'hide':photo?document.body.classList.toggle('clean'):clean();break;
 case 'prev':case 'next':if(photo)setLook((looks.indexOf(profile)+(name==='prev'?3:1))%4);break;
 case 'zoomIn':zoom(-2.75);break;
 case 'zoomOut':zoom(2.75);break;
 case 'focus':if(photo)pickFocus();break;
 case 'mute':toggleAudio();forceMute=mute;break;
 case 'wind':wind();break;
 case 'low':if(photo)lowTripod();break;
 case 'start':if(photo)finder();else pause();break;
 case 'reset':reset();break;
 case 'ev':if(photo)adjustEV(Math.sign(arg));break;
 case 'aperture':if(photo)stopAperture(Math.sign(arg));break;
 case 'preset':if(photo)setLook(clamp(Math.floor(arg),0,3));break;
 case 'opticsReset':if(photo)resetOptics();break;
 }
 if(paused)draw(sec)
}
window.NorthBridge={
 read(){return {sailing,shutter:lensSeconds(),comfort,waypoints,photo,paused,hidden:photo?document.body.classList.contains('clean'):hidden,chartVisible:chart.state().visible,look:profile,yaw,fov:cam.fov,mm:Math.round(cam.getFocalLength()),aperture:stops[apIndex],ev:evIndex/3,focusM:focusDistance,low:lowCam,muted:mute,active:squall.active,wind:squall.wind,visibility:squall.visibility,x,z,sec,walked,surface,steps:stepNo}},
 action:northAction,playerGesture:ensureAudio,
 analog(mx,mz,r,t,sprint,dt){
 if(document.hidden||!Number.isFinite(dt))return;
 let motion=Math.abs(mx)+Math.abs(mz)>.003;
 if(!photo&&!paused&&motion){movement.x=mx;movement.z=mz;movement.sprint=!!sprint;if(!audio&&!forceMute)ensureAudio()}
 if((photo||!paused)&&(Math.abs(r)+Math.abs(t)>.002)){
 let rate=(photo?1.13:1.84)*Math.min(.067,dt)*cam.fov/45;
 yaw+=rate*r;pitch=clamp(pitch+.697*rate*t,-1.24,1.17);
 if(paused)draw(sec)
 }
 }
};
function fieldFrame(dt){zeroPad();if(window.NorthField)window.NorthField.tick(Math.min(.096,dt));window.newFinder?.tick(dt)}
