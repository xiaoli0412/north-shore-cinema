'use strict';
// 1 world unit = 1 metre. Survey coordinates use positive distance ahead, camera looks down -Z.
const T=THREE, $=id=>document.getElementById(id), canvas=$('world'), scene=new T.Scene(),cam=new T.PerspectiveCamera(45,16/9,.06,1150);
const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false});
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),rgb=h=>new T.Color(h),clamp=(x,l=0,h=1)=>Math.min(h,Math.max(l,x)),mix=(a,b,v)=>a+(b-a)*v,sm=(x,a=0,b=1)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)},TAU=2*Math.PI;
let seed=0x7ada15,rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
function hash(i,j){let k=(Math.imul(i,374761393)+Math.imul(j,668265263))|0;k=Math.imul(k^(k>>>13),1274126177);return ((k^(k>>>16))>>>0)/4294967295}
function n(x,y){let i=Math.floor(x),j=Math.floor(y),a=sm(x-i),b=sm(y-j);return mix(mix(hash(i,j),hash(i+1,j),a),mix(hash(i,j+1),hash(i+1,j+1),a),b)}
function fb(x,y,oct=4){let v=0,m=.55;for(let i=0;i<oct;i++){v+=m*(n(x,y)-.5);let xx=x;x=x*1.735-y*1.12+7.64;y=xx*1.12+y*1.735+3.16;m*=.5}return v}
function mesh(g,m,x=0,y=0,z=0){const o=new T.Mesh(g,m);o.position.set(x,y,-z);scene.add(o);return o}
const PI=Math.PI;
function grid(nx,nz,point){
 let row=nx+1,geo=new T.BufferGeometry(),vertices=new Float32Array(3*row*(nz+1)),tri=new Uint32Array(6*nx*nz),k=0;
 for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
 let a=i+j*row;vertices.set(point(i/nx,j/nz),3*a);
 if(i<nx&&j<nz){tri[k++]=a;tri[k++]=a+1;tri[k++]=a+row;tri[k++]=a+row;tri[k++]=a+1;tri[k++]=a+row+1}}
 geo.setAttribute('position',new T.BufferAttribute(vertices,3));geo.setIndex(new T.BufferAttribute(tri,1));geo.computeVertexNormals();return geo
}
// Original licensed JPEG bytes are embedded by build.cjs. No network calls at runtime.
const terrainImages={},terrainPaths=/*EMBED_MAPS*/{},ridgeLoader=new T.TextureLoader();
let mapsReady=0;for(const [id,data] of Object.entries(terrainPaths)){
 let texture=ridgeLoader.load(data,()=>{mapsReady++;if(mapsReady===Object.keys(terrainPaths).length){document.body.dataset.maps='ready';if(window.rime)window.rime.draw(window.__rimeState.t)}});
 texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());terrainImages[id]={value:texture}}
const gl=renderer.getContext(),debugGPU=gl.getExtension('WEBGL_debug_renderer_info');document.body.dataset.adapter=debugGPU?gl.getParameter(debugGPU.UNMASKED_RENDERER_WEBGL):'WebGL';

const storm=window.createNorthStorm({mode:'cycle',seed:707,delay:7.4,period:48});
let squall=storm.sample(0);
const timeU={value:0},windU={value:0},densityU={value:1};
const fogE={value:.0074},frontU={value:0},nearU={value:0},travelZ={value:0},windVelocity={value:new T.Vector2(.32,.14)},flowU={value:0},fall={value:0};
const meteor={fogE,frontU,nearU,flowU,travelZ,windVelocity,fall};
const shared=`${storm.glsl}
 uniform float t,wind,dense,fogE,frontU,nearU,flowU,travelZ;
 uniform sampler2D snowC,snowN,basaltC,basaltN,basaltARM;
 float h(vec2 p){vec3 u=fract(p.xyx*.1031);u+=dot(u,u.yzx+33.33);return fract((u.x+u.y)*u.z);}
 float no(vec2 p){vec2 i=floor(p),q=fract(p);q=q*q*(3.-2.*q);return mix(mix(h(i),h(i+vec2(1,0)),q.x),mix(h(i+vec2(0,1)),h(i+1.),q.x),q.y);}
 float fb(vec2 p){float v=0.,a=.55;for(int i=0;i<4;i++){v+=a*no(p);p=mat2(1.75,1.04,-1.04,1.75)*p+7.62;a*=.51;}return v;}
 vec3 weatherAir(vec3 c,float d,float y,vec3 pos){
 vec3 ray=normalize(pos-cameraPosition);
 vec2 uv=vec2(ray.x*2.15+pos.x*.016+pos.z*.0038-flowU*.026,ray.y*3.67+pos.y*.074-t*.033);
 float layer=fb(uv);
 float layer2=no(vec2(pos.x*.066-flowU*.117+layer,(pos.z-travelZ)*.19+pos.y*.3));
 float groundDrift=smoothstep(-1.92,-.46,y)*nearU*(1.-smoothstep(.018,.93,max(y,0.)))*smoothstep(.71,5.,d)*smoothstep(.381,.87,layer2);
 float pressure=frontU*(.417+.583*smoothstep(.04,.74,layer));
 float e=fogE*(.843+.322*layer)+.048*groundDrift;
 vec3 fog=mix(vec3(.569,.610,.641),vec3(.64,.671,.692),frontU)+.053*(layer-.51)*(1.-.67*frontU);
 float a=1.-nsTransmission(d,e);
 c=mix(c,vec3(.736,.759,.779),.261*groundDrift);
 return nsAerial(c,fog,d,e);
 }
 #define air(C,D,Y) weatherAir(C,D,Y,P)
`;
function material(fragment,extra={}){return new T.ShaderMaterial({uniforms:{t:timeU,wind:windU,dense:densityU,...meteor,...terrainImages,...extra},vertexShader:`varying vec3 P,N;void main(){P=(modelMatrix*vec4(position,1.)).xyz;N=normalize((normalMatrix*normal)*mat3(viewMatrix));gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
 fragmentShader:'varying vec3 P,N;\n'+shared+fragment})}
const skyline=material(`
 void main(){
 vec3 ray=normalize(P-cameraPosition);vec2 v=ray.xz/(.19+max(.024,ray.y));
 float high=fb(v*1.11+vec2(-t*.008,2.8)),lower=fb(v*2.45-vec2(t*.014,high));
 vec3 c=mix(vec3(.679,.691,.699),vec3(.197,.255,.292),smoothstep(-.035,.69,ray.y));
 c+=((high-.47)*.238+(lower-.51)*.132)*smoothstep(.008,.248,ray.y);
 c+=vec3(.094,.083,.071)*pow(max(0.,dot(ray,normalize(vec3(-.69,.165,-1.)))),18.);
 c=mix(c,vec3(.652,.682,.703),wind*.115);
 float sweep=frontU*mix(.91,1.,smoothstep(.13,.4,ray.y));
 c=mix(c,vec3(.638,.67,.692)+.025*(lower-.49),sweep);
 gl_FragColor=vec4(c,1.);
 }`);skyline.side=T.BackSide;skyline.depthWrite=false;
const sky=mesh(new T.SphereGeometry(840,56,31),skyline);sky.renderOrder=-50;

/*ROUTE*/
function hypsoBase(x,z){
 // windpack-relief-v2. The same moving tyre centre & refill pressure drive the mesh and material.
 let signedLane=x-axis(z),lane=Math.abs(signedLane),crest=.063*fb(x*.23,z*.32,3);
 let h=.045+crest+.033*fb(x*.77,z*.46,3)+.017*fb(x*3.93,z*4.23,3);
 if(Math.abs(lane-.82)<.53){
   const s=signedLane<0?-1:1;
   const drift=.053*Math.sin(.647*z+.21)+.024*Math.sin(1.294*z+.8)+s*.012*Math.sin(2.97*z-.1);
   const cut=Math.abs(signedLane-s*.82-drift);
   const width=.174+.017*Math.sin(z*1.74+s*.78)+.013*Math.sin(z*.64+s);
   const trace=.48+.27*Math.sin(z*.902+s*.42)+.22*Math.sin(z*1.72+s*2.1)+.13*Math.sin(z*3.04-.57);
   const load=.145+.855*sm(trace,.052,.815);
   const core=1-sm(cut,.41*width,1.42*width);
   const shoulder=1-sm(Math.abs(cut-width*1.16),.005,.11);
   const chips=n(x*7.35,z*6.94)-.5,slump=n(x*2.17,z*2.62)-.5;
   h+=load*(shoulder*(.012+.013*chips+.007*slump)-core*(.033+.012*slump-.007*chips));
   h+=core*(.005*n(x*18.71,z*16.41)-.002)*load;
   h+=.003*shoulder*(n(35*x,z*24.5)-.5);
 }
 let piles=.179+.93*fb(x*.156,z*.122,5)+.17*fb(x*.82,z*.44,3)+.63*sm(lane,2.7,16)*fb(x*.045,z*.051);
 let ledge=sm(-x-.084*z,2.35,14);
 return mix(h,piles+.068*fb(x*2.11,z*2.13,3),sm(lane,1.72,2.74))+.025*Math.sin(x*1.3+z*.27)
}

const aoCanvas=document.createElement("canvas");aoCanvas.width=1024;aoCanvas.height=3072;const aoCtx=aoCanvas.getContext("2d");aoCtx.fillStyle="#fff";aoCtx.fillRect(0,0,1024,3072);const aoMap=new T.CanvasTexture(aoCanvas);aoMap.flipY=false;
function occlude(x,z,w,h){aoCtx.save();aoCtx.translate((x+16)*32,(z+8)*26);aoCtx.scale(w*32,h*26);let g=aoCtx.createRadialGradient(0,0,.13,0,0,1);g.addColorStop(0,"rgba(0,0,0,.48)");g.addColorStop(.42,"rgba(0,0,0,.25)");g.addColorStop(1,"rgba(0,0,0,0)");aoCtx.fillStyle=g;aoCtx.fillRect(-1,-1,2,2);aoCtx.restore()}
const trailCanvas=document.createElement('canvas');trailCanvas.width=1024;trailCanvas.height=4096;const trailC=trailCanvas.getContext('2d'),trailMap=new T.CanvasTexture(trailCanvas);trailMap.flipY=false;trailMap.generateMipmaps=false;trailMap.minFilter=T.LinearFilter;
const landmat=material(`${routeGLSL}\n uniform sampler2D ao,track;
 void main(){
 vec3 Nw=normalize(N);vec2 u=P.xz;float z=-u.y;
 float d=distance(P,cameraPosition),axis=nsAxis(z);
 float noiseA=fb(u*vec2(.833,.48)),noiseB=fb(u*vec2(7.93,6.98)),windrow=fb(u*vec2(.82,3.38));
 float road=abs(u.x-axis)+.122*(noiseB-.5)+.21*(noiseA-.47);
 float edge=smoothstep(1.81,2.41,road);
 float aggregate=no(29.*u)*.47+no(68.*u)*.32+.21*no(158.*u);
 float g=windrow*.32+noiseA*.42+noiseB*.22+.18*aggregate;
 float signedLane=u.x-axis;
 float rgSide=signedLane<0.?-1.:1.;
 float rgWander=.053*sin(.647*z+.21)+.024*sin(1.294*z+.8)+rgSide*.012*sin(2.97*z-.1);
 float rgX=signedLane-rgSide*.82-rgWander;
 float rgWidth=.174+.017*sin(z*1.74+rgSide*.78)+.013*sin(z*.64+rgSide);
 float rgTrace=.48+.27*sin(z*.902+rgSide*.42)+.22*sin(z*1.72+rgSide*2.1)+.13*sin(z*3.04-.57);
 float rgLoad=.145+.855*smoothstep(.052,.815,rgTrace);
 float rgCut=abs(rgX)+.060*(noiseB-.51)+.031*(aggregate-.51);
 float rgCore=(1.-smoothstep(.41*rgWidth,1.42*rgWidth,rgCut))*rgLoad;
 float rgLip=(1.-smoothstep(.008,.11,abs(rgCut-rgWidth*1.16)))*rgLoad;
 float rgRoad=1.-smoothstep(1.37,2.42,abs(signedLane)); 
 float cover=smoothstep(.416,.614,g+.086*edge-.026*rgRoad-.126*(1.-Nw.y));
 float byway=smoothstep(.19,.61,nsFork(z))*(1.-smoothstep(.29,.61,abs(u.x-nsLowPath(z))+.19*(noiseB-.5)));cover*=1.-byway*(.39+.53*noiseA);
 vec3 rock=vec3(.185,.193,.191)+.18*(aggregate-.4)+.112*(noiseB-.36)+.122*smoothstep(.62,.84,aggregate);
 float spec=pow(1.-abs(dot(Nw,normalize(P-cameraPosition))),4.)*smoothstep(.42,.76,noiseA);
 rock+=vec3(.198,.197,.201)*spec;
 vec2 tex=u*.483+vec2(noiseA*.062,windrow*.065),other=mat2(.663,.748,-.748,.663)*tex*1.758;
 vec2 micro=mix(texture2D(snowN,tex).xy,texture2D(snowN,other).xy,.24+.37*noiseA)*2.-1.;
 float closeGrain=(1.-smoothstep(.012,.023,length(fwidth(u))))*(1.-smoothstep(3.,11.,d));
 vec2 dustUV=mat2(.722,-.69,.69,.722)*u*2.19+noiseB*.034;
 vec2 crystal=texture2D(snowN,dustUV).xy*2.-1.;
 micro+=closeGrain*.274*crystal;
 float albedo=texture2D(snowC,tex).g-.648+.292*closeGrain*(texture2D(snowC,dustUV).g-.649);
 vec3 arm=texture2D(basaltARM,other*1.74).rgb;
 vec3 grains=texture2D(basaltC,other*1.74).rgb-.104;
 vec2 gravelN=texture2D(basaltN,other*1.74).xy*2.-1.;
 float wet=.34+.66*smoothstep(.394,.67,noiseA);
 rock=rock*(.774+.208*arm.r)+grains*.57+.135*gravelN.x-.036*wet;
 rock+=spec*(1.-arm.g*.61)*wet*.218;
 float swale=sin(u.x*4.24+u.y*31.+noiseA*33.+windrow*4.);
 float closer=1.-smoothstep(7.,38.,d); 
 vec3 ns=normalize(Nw+vec3(micro.x,0.,micro.y)*.665*closer);
 float ndl=dot(ns,normalize(vec3(-.638,.69,.39)));
 vec3 snow=vec3(.663,.705,.743)*(.671+.374*ndl)+.071*(windrow-.5)+.047*(aggregate-.54)+albedo*.495+.013*swale*windrow*closer;
 ${roadDetail}
 float pressed=texture2D(track,(vec2(u.x,z)+vec2(12.,8.))/vec2(26.,112.)).r;
 snow*=1.-pressed*vec3(.294,.247,.213);vec2 dd=vec2(.00086,.00058);
 vec2 bootUV=(vec2(u.x,z)+vec2(12.,8.))/vec2(26.,112.);
 float rim=texture2D(track,bootUV+dd).r-texture2D(track,bootUV-dd).r;
 snow+=.104*clamp(rim,-.745,.712);
 float shoreH=P.y+2.23+.117*(noiseA-.46)+.091*(windrow-.45);
 float cobble=1.-smoothstep(.15,1.27,shoreH);
 cover*=1.-cobble;
 rock=mix(rock,vec3(.114,.134,.142)+grains*.82+.173*(aggregate-.488)+.09*gravelN.x,cobble*.96);
 rock+=.096*smoothstep(.615,.841,noiseB)*(1.-smoothstep(.03,.57,shoreH));
 vec3 c=mix(rock,snow,cover);float scud=nsDrift(P.xz,.064,vec2(flowU,travelZ),nearU,d);c=mix(c,vec3(.72,.756,.779),scud*.744);c*=mix(.95,1.05,noiseA);c*=mix(1.,texture2D(ao,(vec2(u.x,z)+vec2(16.,8.))/vec2(32.,118.15)).r,1.-smoothstep(26.,35.,d));
 gl_FragColor=vec4(air(c,d,P.y),1.);}`,{ao:{value:aoMap},track:{value:trailMap}});
const nearLandscape=new T.Group();scene.add(nearLandscape);
for(let tile=-1;tile<=14;tile++){
 let after=tile===14,before=tile===-1;
 let panel=grid(316,after||before?38:96,(i,j)=>{
 let q=2*i-1,z=before?-8-84*(1-j)**2:after?104+80*j*j:-8+8*(tile+j);
 let x=axis(z)+q*8.59+Math.sign(q)*Math.abs(q)**11.83*112;
 return [x,ground(x,z),-z]});
 nearLandscape.add(new T.Mesh(panel,landmat))
}
const pebble=material(`
 // windpack-relief-v2: each axis has its own texture plane and its own tangent frame.
 vec3 rgTri(sampler2D tex,vec3 p,vec3 w){
  return texture2D(tex,p.zy).rgb*w.x+texture2D(tex,p.xz).rgb*w.y+texture2D(tex,p.xy).rgb*w.z;
 }
 vec3 rgRelief(sampler2D tex,vec3 p,vec3 w,vec3 n){
  vec2 a=2.*texture2D(tex,p.zy).xy-1.,b=2.*texture2D(tex,p.xz).xy-1.,c=2.*texture2D(tex,p.xy).xy-1.;
  vec3 m=vec3(0.,a.y,a.x)*w.x+vec3(b.x,0.,b.y)*w.y+vec3(c,0.)*w.z;
  return m-n*dot(n,m);
 }

 void main(){
  vec3 norm=normalize(N),w=pow(abs(norm),vec3(3.25));w/=max(.001,dot(w,vec3(1.)));
  vec3 p=P*1.52+vec3(.32,.71,.05);
  float value=no(P.xz*7.42+vec2(.73,-.86)*P.y*5.4),d=length(P-cameraPosition);
  float lumps=no(P.xz*2.51-vec2(.43,.84)*P.y*2.26);
  vec3 tex=rgTri(basaltC,p,w);
  vec3 nm=normalize(norm+.454*rgRelief(basaltN,p,w,norm));
  float scale=1.-smoothstep(4.,23.,d);
  float variation=no(p.xy*14.75+vec2(.66,.25)*p.z*12.53)-.5;
  float lit=dot(nm,normalize(vec3(-.657,.724,.324)));
  vec3 dark=(vec3(.083,.088,.094)+tex*.89+.065*(value-.5)+.074*variation*scale)*(.74+.27*lit+.087*norm.y);
  vec3 cap=vec3(.657,.692,.723)*(.773+.189*lit+.045*norm.y)+.086*(value-.49)+.032*variation*scale;
  float ice=smoothstep(.613,.929,norm.y+.12*norm.x+.39*(value-.51)+.46*(lumps-.56)+.17*variation*scale);
  gl_FragColor=vec4(air(mix(dark,cap,ice),d,P.y),1.);
 }`);
// Smooth only shared vertices, so eroded edges retain a broken basalt silhouette.
function lava(index,detail){
 const g=new T.IcosahedronGeometry(1,detail),v=g.attributes.position;
 for(let k=0;k<v.count;k++){let x=v.getX(k),y=v.getY(k),z=v.getZ(k),s=1+.56*fb(x*1.5+z*.52+index,y*1.42+z*1.25,4); v.setXYZ(k,s*x+.105*y,s*y+fb(x+index,z*2.32)*.166,s*z)}
 g.computeVertexNormals();let normals=new Map(),nn=g.attributes.normal,keys=[];
 for(let k=0;k<v.count;k++){let id=keys[k]=[v.getX(k),v.getY(k),v.getZ(k)].map(a=>Math.round(a*1000)).join(':');if(!normals.has(id))normals.set(id,V());normals.get(id).add(V().fromBufferAttribute(nn,k))}
 for(let k=0;k<v.count;k++){let r=V().fromBufferAttribute(nn,k).lerp(normals.get(keys[k]).normalize(),.789).normalize();nn.setXYZ(k,r.x,r.y,r.z)}
 return g
}
// x, forward distance, diameter, height, depth, centimetres of snow in metres, seed.
const heroDefs=[
 [-2.67,4.69,1.19,.617,.905,.097,144],[-2.08,4.98,.46,.278,.48,.039,99],[-3.13,4.15,.389,.222,.412,.024,3],
 [3.58,5.46,.965,.542,.701,.058,182],[3.06,5.33,.429,.276,.51,.047,247],[3.96,5.19,.476,.211,.362,.035,871],
 [2.78,8.92,.784,.49,.641,.069,17],[-2.27,10.85,.934,.385,.75,.088,731],[-2.92,10.84,.59,.45,.67,.054,196],
 [3.13,13.98,.624,.304,.598,.044,739],[-2.13,16.27,.998,.467,.671,.084,935],[-2.28,17.12,.481,.193,.377,.024,582],
 [2.5,21.73,1.67,.923,1.148,.097,516],[2.19,20.76,.641,.336,.55,.051,31],
 [-3.54,25.41,1.321,.721,1.235,.117,233],[-3.27,26.38,.533,.246,.624,.039,158],[-2.19,-1.9,.819,.419,.78,.061,44],
 [2.86,-1.26,.596,.282,.491,.041,531],[3.25,-1.94,.844,.521,.705,.078,723],
 [1.89,-5.18,1.581,.784,1.27,.124,7],[-3.32,-3.11,1.291,.731,.976,.046,217]];
function withinHero(x,z,pad=0){return heroDefs.some(([a,b,w,H,D])=>Math.hypot(x-a,z-b)<(w+D)*.264+pad)}

const barriers=[];
const stones=Array.from({length:11},(_,i)=>lava(i,i<5?2:6));
for(let i=0;i<242;i++){
 let z=1.94+rand()**1.58*102,s=(i<92?.117:.47)*(.27+rand())*(.56+.44*sm(z,3,8)),x=axis(z)+(rand()<.39?-1:1)*(2.37+rand()**2*(2.1+z*.57));let y=ground(x,z);if(y<-1.95||houseCourt(x,z)||onPier(x,z))continue;
 let o=mesh(stones[s<.139||z>26?i%5:5+i%6],pebble,x,y-.142*s,z);o.scale.set(1.21*s,.641*s,.91*s);o.rotation.set(.24*rand(),rand()*6,.177*rand());if(withinHero(x,z,s*.89)){scene.remove(o);continue}occlude(x,z,s*2.36,s*2.18);if(s>.174)barriers.push([x,z,s+.095])}
const postMat=material(`void main(){vec3 c=colour*(.714+.29*dot(N,vec3(-.51,.71,.46))+.143*fb(vec2(P.y*38.,P.x*24.)));gl_FragColor=vec4(air(c,distance(P,cameraPosition),P.y),1.);}`.replace('void main','uniform vec3 colour;void main'),{colour:{value:V(.876,.576,.106)}});
function post(z,side){let x=axis(z)+side*2.36,y=ground(x,z);occlude(x,z,.285,.24);barriers.push([x,z,.245]);
 for(let [dy,w,h,d,color] of [[.373,.086,.965,.069,[.782,.523,.115]],[.756,.09,.128,.073,[.137,.135,.114]],[.772,.059,.036,.077,[.899,.833,.605]],[.861,.096,.029,.079,[.704,.764,.776]]]){
 let m=postMat.clone();m.uniforms.colour.value.set(...color);Object.assign(m.uniforms,meteor,{t:timeU,wind:windU,dense:densityU});mesh(new T.BoxGeometry(w,h,d),m,x,y+dy,z)}
}
post(-18.4,1);post(-9.93,-1);post(13.37,1);post(34.8,-1);post(56.29,1);post(72.73,-1);post(90.85,1);
