const winterField=window.WinterField?.create(T,{scene,renderer,quality:1.28,seed:707,ground:(x,z)=>Math.max(-2.23,floorAt(x,-z))})||null;
if(winterField){
 for(let o of field)o.visible=false;
 // A damp day: larger aggregates in the 4–14m band, restrained opacity
 // against sky. Keep the original world travel and integration periods.
 for(let o of winterField.group.children){
 let m=o.material;
 m.vertexShader=m.vertexShader
 .replace('(1.+layer*.34)','(1.22+layer*.34+.63*(1.-abs(layer-1.)))')
 .replace('float energy=vis*fade','float energy=(1.17+.11*layer)*vis*fade')
 .replace('.834,.866,.884','.87,.896,.92')
 .replace('.548,.590,.631','.456,.502,.535');
 m.needsUpdate=true
 }
}
const exposureSteps=[1/60,1/125,1/250];let exposureIndex=1,lastWeather=-10;
function lensSeconds(){return winterField?exposureSteps[exposureIndex]:null}
function nextShutter(sign=1){if(!photo||!winterField)return;exposureIndex=(exposureIndex+(sign<0?2:1))%3;frame()}
function finishSnow(t){
 frostStudy?.update?.(t,.46,.81);
 if(skiff?.userData.uniforms?.frontU)skiff.userData.uniforms.frontU.value=squall.front;
 if(skiff?.userData.uniforms?.fogK)skiff.userData.uniforms.fogK.value=squall.extinction;
 let dt=clamp(t-lastWeather,0,.08);lastWeather=t;cam.updateMatrixWorld(true);
 if(winterField)winterField.update(dt,cam,{time:t,intensity:squall.density*1.39,windZ:windVelocity.value.y,wind:Math.max(.15,squall.windX-2.23),gust:squall.front,exposure:1,shutter:photo?lensSeconds():1/125,travel:drift.value,travelZ:travelZ.value,height:canvas.height,focus:photo?focusDistance:8,fStop:photo?stops[apIndex]:5.6,focalMM:cam.getFocalLength()});
}
function setupFinder(){
 if(!window.SnowFinder)return;
 window.newFinder=SnowFinder.mount({read:()=>{let s=NorthBridge.read();return {...s,paused:s.paused&&!s.photo,busy:!!document.querySelector('#north-atlas.nf-open')}},action:northAction,reset:true,input:()=>NorthField?.input});
 document.body.classList.add('new-finder')
}