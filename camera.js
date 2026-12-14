// The viewfinder changes only the photographic exposure; ordinary walking stays ungraded.
const metering=new T.Raycaster(),looks=['natural','nikon','fuji','ccd'],stops=[1.8,2.8,4,5.6,8,11];
const optic=typeof window.createShoreOptics==='function'?window.createShoreOptics({THREE:T,renderer,scene,camera:cam}):null;
let lowCam=false,profile='natural',focusDistance=8,apIndex=3,evIndex=0,focusAt=0;
cam.filmGauge=36;
function meterUI(){
 $('low').textContent=lowCam?'低机位 V':'眼平 V';$('low').setAttribute('aria-pressed',String(lowCam));
 $('glass').textContent=Math.round(cam.getFocalLength())+' mm';$('range').textContent='AF · '+(focusDistance<100?focusDistance.toFixed(1)+' m':focusDistance>=440?'∞':Math.round(focusDistance)+' m');
 $('fstop').textContent='f/'+stops[apIndex];$('ev').textContent=(evIndex>0?'+':'')+(evIndex?Number((evIndex/3).toFixed(1)):0)+' EV';
 for(let el of $('looks').querySelectorAll('[data-look]'))el.setAttribute('aria-pressed',String(el.dataset.look===profile))
}
function frame(){if(!photo)return;meterUI();draw(sec)}
function pickFocus(cx=innerWidth/2,cy=innerHeight/2,mark=true){
 if(!photo)return;cam.updateMatrixWorld();metering.near=.26;metering.far=480;
 metering.setFromCamera(new T.Vector2(2*cx/innerWidth-1,1-2*cy/innerHeight),cam);
 let solids=[];scene.traverseVisible(o=>{if(o.isMesh&&o!==sky&&!o.material?.transparent)solids.push(o)});let hit=metering.intersectObjects(solids,false)[0];
 focusDistance=hit?clamp(-hit.point.clone().applyMatrix4(cam.matrixWorldInverse).z,.33,500):500;
 if(mark){let p=$('point');p.style.left=cx+'px';p.style.top=cy+'px';p.style.opacity=1;focusAt=performance.now()}
 frame()
}
function resetOptics(){exposureIndex=1;lowCam=false;profile='natural';apIndex=3;evIndex=0;focusDistance=8;frame()}
function setLook(n){profile=looks[n];frame()}
function adjustEV(n){evIndex=clamp(evIndex+n,-6,6);frame()}
function stopAperture(n){apIndex=(apIndex+stops.length+n)%stops.length;frame()}
for(let el of $('looks').querySelectorAll('[data-look]'))el.onclick=()=>setLook(looks.indexOf(el.dataset.look));
function lowTripod(){lowCam=!lowCam;frame()}
$('low').onclick=lowTripod;$('range').onclick=()=>pickFocus();$('zero').onclick=resetOptics;$('fstop').onclick=()=>stopAperture(1);
$('evMinus').onclick=()=>adjustEV(-1);$('evPlus').onclick=()=>adjustEV(1);
function photoKeys(k){
 if(!photo)return false;
 if(k==='y'&&winterField){nextShutter(1);return true}
 if('1234'.includes(k)&&k.length===1){setLook(+k-1);return true}
 let fn=({'v':lowTripod,'0':resetOptics,',':()=>adjustEV(-1),'.':()=>adjustEV(1),'[':()=>stopAperture(-1),']':()=>stopAperture(1),'t':()=>pickFocus()})[k];
 if(fn){fn();return true}return false
}
function paint(t){
 if(window.shoreGeology)window.shoreGeology.update(cam);
 updateMooring();glassRig.draw();updateShoreReflection(t);
 if(photo&&optic)optic.render({width:canvas.width,height:canvas.height,time:t,focalLength:cam.getFocalLength(),profile,focusDistance,aperture:stops[apIndex],photo,exposure:evIndex/3});
 else renderer.render(scene,cam)
}