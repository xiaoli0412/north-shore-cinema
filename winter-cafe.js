// Sculta geometry only, embedded as an architectural prop on our fictional coast.
const cabin=window.createVideyHouse(T);cabin.name='Snow Station / scanned light study';cabin.rotation.y=-Math.PI*.5;cabin.position.set(houseAt.x,houseAt.y,-houseAt.z);scene.add(cabin);cabin.updateMatrixWorld(true);
const skyLight=new T.HemisphereLight(0xddeaf3,0xc1ccda,1.41),rake=new T.DirectionalLight(0xffecd2,1.69);
rake.position.set(-6,9,20);rake.target.position.set(10,.3,-26);scene.add(skyLight,rake,rake.target);
let stuccoFaces=0;
cabin.traverse(o=>{if(!o.isMesh)return;
 let m=o.material,sub=m.name||'',isLime=sub.startsWith('lime'),roof=sub==='roof';
 if(sub==='limeband')m.color.multiplyScalar(.43);
 if(sub==='ivory')m.color.multiplyScalar(.38);
 if(isLime&&terrainImages.wallC){
  m.map=terrainImages.wallC.value;m.map.encoding=T.sRGBEncoding;m.normalMap=terrainImages.wallN.value;m.normalScale.set(.62,.62);m.roughnessMap=terrainImages.wallR.value;m.roughness=.94;
  const p=o.geometry.attributes.position,n=o.geometry.attributes.normal,uv=[];
  for(let i=0;i<p.count;i++){let a=p.getX(i),b=p.getY(i),c=p.getZ(i),u=Math.abs(n.getZ(i))>.6?[a,b]:Math.abs(n.getX(i))>.6?[c,b]:[a,c];uv.push(u[0]*.47,u[1]*.47)}
  o.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));stuccoFaces++;
 }
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{nsFog:fogE,nsPressure:frontU,nsCrust:terrainImages.snowC,nsRough:terrainImages.snowN});
  s.vertexShader='varying vec3 gSnow,gUp;\n'+s.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\ngSnow=(modelMatrix*vec4(transformed,1.)).xyz;gUp=mat3(modelMatrix)*objectNormal;');
  s.fragmentShader='varying vec3 gSnow,gUp;uniform float nsFog,nsPressure;uniform sampler2D nsCrust,nsRough;\n'+s.fragmentShader.replace('#include <encodings_fragment>',`
    float e=distance(cameraPosition,gSnow);
    vec3 rgb=pow(max(gl_FragColor.rgb,vec3(.0001)),vec3(.476));
    vec2 sur=gSnow.xz+vec2(.19*gSnow.y,-.41*gSnow.y);
    float raw=texture2D(nsRough,sur*.377).x;
    float frost=smoothstep(.48,.72,gUp.y+.23*(raw-.532)+.055*sin(gSnow.z*2.7-gSnow.x*.82));
    vec3 snow=texture2D(nsCrust,sur*.416).rgb;
    rgb=mix(rgb,vec3(.56,.619,.677)+.193*(snow-.51)+.112*(raw-.47),.841*frost);
    rgb*=1.-.28*(1.-smoothstep(.137,.85,gSnow.y));
    vec3 haze=mix(vec3(.569,.610,.641),vec3(.64,.671,.692),nsPressure);
    rgb=min(rgb,vec3(.766,.801,.832));gl_FragColor.rgb=mix(haze,rgb,exp(-e*nsFog));`)
 };m.customProgramCacheKey=()=>('snow-house-17');m.needsUpdate=true;
});
let finishReady=false;
const frostStudy=window.WinterWall?.install(T,cabin,{fogE,keepGlass:true})||null;
if(frostStudy)frostStudy.ready.then(()=>{finishReady=true;if(window.rime)window.rime.draw(sec)});else finishReady=true;
occlude(6.8,26.5,1.67,14.6);occlude(5.54,26.5,2.2,1.66);aoMap.needsUpdate=true;
function resolveBrace(){
 if(sailing){message('先靠岸，再去窗边');return}
 if(photo)finder();if(paused)pause();held.clear();zeroPad();chart.toggle(false);drag=null;
 let a=new T.Vector3(1.139,1.286,6.085),b=new T.Vector3(1.336,1.149,5.743);
 a.applyMatrix4(cabin.matrixWorld);b.applyMatrix4(cabin.matrixWorld);
 x=a.x;z=-a.z;eye=a.y-1.64;pace=0;lowCam=false;apIndex=4;
 yaw=Math.atan2(b.x-a.x,a.z-b.z);pitch=.088+Math.atan2(b.y-eye-1.64,Math.hypot(a.x-b.x,a.z-b.z));cam.fov=23;
 resize();draw(sec);finder();pickFocus(innerWidth*.404,innerHeight*.419,false);
}
function wallView(){
 if(sailing){message('先在栈桥系泊');return}
 if(photo)finder();if(paused)pause();held.clear();zeroPad();chart.toggle(false);drag=null;
 x=-1.32;z=15.95;eye=floorAt(x,z);pace=0;yaw=.745;pitch=.214;cam.fov=49;resize();draw(sec)
}