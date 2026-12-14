// Small west-facing launch slip. Keep the original route; walkable planks are bounded.
// Board positions are real instance transforms in world metres; custom shader must apply them.
const marinaInstancedVertex = /* glsl */ `
varying vec3 P,N,L,I,ASize;
void main(){
 L=position;
 vec4 p=vec4(position,1.);
 vec3 n=normal;
 #ifdef USE_INSTANCING
  mat3 a=mat3(instanceMatrix);
  n=a*(n/vec3(dot(a[0],a[0]),dot(a[1],a[1]),dot(a[2],a[2])));
  I=instanceMatrix[3].xyz; ASize=vec3(length(a[0]),length(a[1]),length(a[2]));
  p=instanceMatrix*p;
 #else
  I=vec3(0.); ASize=vec3(1.);
 #endif
 P=(modelMatrix*p).xyz;
 N=normalize((normalMatrix*n)*mat3(viewMatrix));
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`;
const WOOD=new T.ShaderMaterial({
 uniforms:{t:timeU,wind:windU,dense:densityU,...meteor,...terrainImages},
 vertexShader:marinaInstancedVertex,fragmentShader:'varying vec3 P,N,L,I,ASize;\n'+shared+`
uniform sampler2D woodC,woodN,woodR;
void main(){
 vec3 n=normalize(N),v=normalize(cameraPosition-P);
 float top=max(0.,n.y),bottom=max(0.,-n.y);
 float plank=h(floor(I.xz*100.0+.5));
 // Crop inside a single timber run in the source: no photographed joints or nails.
 float col=(118.+114.4*floor(plank*7.99))/1024.;
 bool upright=ASize.y>1.,plankTop=ASize.z>1.8&&ASize.x<.4;
 float across=upright?(abs(n.x)>.6?L.z:L.x):(plankTop?L.x:L.z);
 float along=upright?L.y:(plankTop?L.z:L.x);
 vec2 q=vec2(col+across*.081,.502+along*.297+.018*sin(plank*19.));
 vec3 texel=texture2D(woodC,q).rgb;
 vec3 bump=texture2D(woodN,q).xyz*2.-1.;
 float matRough=texture2D(woodR,q).r;
 vec3 altered=normalize(n+vec3(bump.y*.31,bump.z*.02,bump.x*.33)*top);
 float rim=max(abs(L.x),abs(L.z));
 float damp=clamp(.13+.62*fb(P.xz*2.67)+.2*smoothstep(.30,.49,rim)
   +.22*(1.-smoothstep(-2.12,-1.1,P.y)),0.,.90);
 float light=.50+.27*max(0.,dot(altered,normalize(vec3(-.54,.61,.50))))+.17*top-.28*bottom;
 float skyF=.027+.39*pow(1.-max(dot(altered,v),0.),5.);
 float grain=.85+.24*matRough;
 vec3 board=(texel*vec3(.81,.76,.69)*light*grain+vec3(.038,.047,.050))
  *mix(.88,1.11,plank)*(1.-.41*damp);
 board+=vec3(.25,.33,.38)*skyF*damp*(.44+.56*top);
 float raised=fb(P.xz*3.72+vec2(plank*.38,-.37));
 float backing=smoothstep(.46,.92,abs(P.z+7.42));
 float cover=smoothstep(.49,.72,raised+backing*.32+top*.05+.12*bump.x)*top;
 float grainSnow=texture2D(snowC,P.xz*1.52).r;
 vec3 snowM=vec3(.44,.50,.55)+grainSnow*vec3(.20,.216,.228);
 vec3 base=mix(board,snowM,cover*.94);
 gl_FragColor=vec4(air(base,distance(cameraPosition,P),P.y),1.);
}`});
const marinaMetal=new T.ShaderMaterial({uniforms:{t:timeU,wind:windU,dense:densityU,...meteor},
 vertexShader:marinaInstancedVertex,fragmentShader:'varying vec3 P,N,L,I,ASize;\n'+shared+`
void main(){
 vec3 n=normalize(N),v=normalize(cameraPosition-P);
 float f=pow(1.-max(dot(v,n),0.),4.);
 float oxy=no(P.xz*51.2+P.y);
 vec3 c=mix(vec3(.090,.100,.103),vec3(.25,.30,.31),max(0.,n.y)*(.6+.4*oxy));
 c+=vec3(.14,.16,.18)*f;
 gl_FragColor=vec4(air(c,distance(cameraPosition,P),P.y),1.);
}`});
const apronG=new T.BoxGeometry(1,1,1),quayInstances=new T.InstancedMesh(apronG,WOOD,90);
const boltG=new T.CylinderGeometry(.0104,.011,.0042,12),quayBolts=new T.InstancedMesh(boltG,marinaMetal,230);
let quayCount=0,boltCount=0;
function beam(x,y,z,w,h,d,tilt=0){
 let m=new T.Matrix4().makeRotationZ(tilt).scale(V(w,h,d));m.setPosition(x,y,-z);quayInstances.setMatrixAt(quayCount++,m)
}
function marinaBolt(x,y,z,theta=0){
 let m=new T.Matrix4().makeRotationZ(theta);m.setPosition(x,y,-z);quayBolts.setMatrixAt(boltCount++,m)
}
for(let i=0;i<54;i++){
 let a=-1.91-i*.235,b=a-.235,h=deckHeight(a),k=deckHeight(b),x=(a+b)*.5,y=(h+k)*.5,ang=Math.atan2(h-k,a-b);
 beam(x,y-.057,wharfZ,Math.hypot(a-b,h-k)-.005,.114,1.988,ang);
 for(const zz of [-.776,.776])for(const rx of [-.056,.056]) marinaBolt(x+rx,y+Math.tan(ang)*rx+.001,wharfZ+zz,ang)
}
for(let j=0;j<6;j++)for(let side of [-1,1]){
 let a=-3.10-j*2.19,y=deckHeight(a);
 beam(a,(y-3.45)/2,wharfZ+side*.906,.168,y+3.86,.166);
 occlude(a,wharfZ+side*.906,.36,.34)
}
for(const side of [-1,1])for(let k=0;k<3;k++){
 let a=-1.99-4.20*k,b=a-4.18,h=deckHeight(a)-.211,j=deckHeight(b)-.211;
 beam(.5*(a+b),.5*(h+j),wharfZ+side*.795,Math.hypot(a-b,h-j),.167,.151,Math.atan2(h-j,a-b))
}
quayInstances.count=quayCount;quayInstances.frustumCulled=false;quayInstances.instanceMatrix.needsUpdate=true;scene.add(quayInstances);
quayBolts.count=boltCount;quayBolts.frustumCulled=false;quayBolts.instanceMatrix.needsUpdate=true;scene.add(quayBolts);


 // Fender hardware hangs clear of the walking envelope.
 const rubberFinish=material(`
 void main(){
  vec3 n=normalize(N),v=normalize(cameraPosition-P);
  float f=pow(1.-max(dot(n,v),0.),4.),grain=fb(P.xz*44.0+P.y*37.);
  vec3 c=vec3(.055,.064,.065)+grain*.045+vec3(.024,.034,.038)*max(n.y,0.);
  c+=vec3(.055,.075,.087)*f;
  gl_FragColor=vec4(air(c,distance(cameraPosition,P),P.y),1.);
 }`);
 const fiberFinish=material(`
 void main(){
  vec3 n=normalize(N);float k=.54+.46*max(dot(n,normalize(vec3(-.48,.82,.30))),0.);
  vec3 c=mix(vec3(.116,.089,.061),vec3(.312,.260,.167),fb(P.xz*97.+P.y*71.))*k;
  gl_FragColor=vec4(air(c,distance(cameraPosition,P),P.y),1.);
 }`);
 function hardwareRod(a,b,r,finish){
  let delta=b.clone().sub(a),mid=a.clone().lerp(b,.5);
  let o=new T.Mesh(new T.CylinderGeometry(r,r,delta.length(),12),finish);
  o.position.copy(mid);o.quaternion.setFromUnitVectors(V(0,1,0),delta.normalize());scene.add(o);
 }
 function berthHardware(x){
  let y=deckHeight(x),p=wharfZ-.852;
  const anchor=mesh(new T.CylinderGeometry(.066,.071,.014,28),marinaMetal,x,y+.008,p);
  const wire=new T.CatmullRomCurve3([V(x-.13,y+.012,-p),V(x-.071,y+.093,-p),V(x,y+.12,-p),V(x+.071,y+.093,-p),V(x+.13,y+.012,-p)]);
  mesh(new T.TubeGeometry(wire,26,.017,10,false),marinaMetal);
  const z=wharfZ-1.079,cy=y-.425;
  const fender=mesh(new T.CapsuleGeometry(.075,.315,10,22),rubberFinish,x,cy,z);fender.rotation.z=.045;
  const ribs=new T.TorusGeometry(.074,.004,6,22);
  for(const u of [-.117,-.058,0,.058,.117]){let rib=mesh(ribs,rubberFinish,x-u*.045,cy+u,z);rib.rotation.x=Math.PI/2;rib.rotation.z=.045;}
  const chord=new T.CatmullRomCurve3([V(x-.021,y+.089,-p),V(x+.064,y+.028,-(p-.086)),V(x+.03,y-.133,-(z+.002)),V(x+.008,cy+.21,-z)]);
  mesh(new T.TubeGeometry(chord,24,.0085,8,false),fiberFinish);
 }
 berthHardware(-12.39);berthHardware(-14.12);
 // Windward edge crust drawn in three dimensions. Per-plank breaks stay open.
 const crustFinish=material(`
 void main(){
  vec3 n=normalize(N);float gran=texture2D(snowC,P.xz*2.43).r;
  float s=.72+.24*max(0.,dot(n,normalize(vec3(-.66,.66,.33))));
  vec3 c=(vec3(.50,.545,.58)+gran*vec3(.23,.225,.218))*s;
  c=weatherAir(c,distance(cameraPosition,P),P.y,P);
  gl_FragColor=vec4(c,1.);
 }`);
 const crustP=[],crustI=[];
 for(let i=0;i<54;i++)for(const side of [-1,1]){
  const a=-1.91-i*.235-.004,b=a-.226;
  if(fb((a+b)*.54,18.3+side,3)<-.035)continue;
  const nx=10,nz=5,start=crustP.length/3;
  for(let j=0;j<=nz;j++)for(let k=0;k<=nx;k++){
   let x=a+(b-a)*k/nx,u=j/nz;
   let w=.096+.126*(.5+fb(x*1.63,23.8+side,3));
   let z=wharfZ+side*(.986-w*u);
   let h=.003+Math.sin(Math.PI*(.13+u*.85))*.017*(.70+.34*n(x*14.7,z*15.6))
    +.011*(1.-sm(u,.36,.98))*n(x*5.18,z*6.96);
   crustP.push(x,deckHeight(x)+h,-z);
   let q=start+j*(nx+1)+k;
   if(j<nz&&k<nx){if(side<0)crustI.push(q,q+nx+1,q+1,q+1,q+nx+1,q+nx+2);else crustI.push(q,q+1,q+nx+1,q+1,q+nx+2,q+nx+1);}
  }
 }
 const cg=new T.BufferGeometry();cg.setAttribute('position',new T.Float32BufferAttribute(crustP,3));cg.setIndex(crustI);cg.computeVertexNormals();crustFinish.side=T.DoubleSide;mesh(cg,crustFinish);

const seatSpawn={x:-13.74,z:5.18,yaw:-1.363};
function safeWater(a,b){return a>-54&&a< -5.4&&b> -14&&b<70&&ground(a,b)<-2.62&&!(a> -14.80&&Math.abs(b-wharfZ)<1.198)}
const launch=window.IslandBoat.create(T,{scene,seaLevel:-2.23,spawn:seatSpawn,isWater:safeWater});
const berth=launch.state;let sailing=false,nearBoat=false,lastBoatHint=-1,dryClock=0;
if(!launch.reset(seatSpawn))throw Error('Unsafe launch position');
const skiff=window.createRimeSkiff?.(T,{fogK:.0074,haze:[.569,.610,.641],frontU:0,frost:.7})||null;
if(skiff){for(let child of launch.group.children)child.visible=false;launch.group.add(skiff);launch.group.updateMatrixWorld(true)}

 // Explicit dock-to-skiff mooring. Ship endpoint follows the real local stern
 // anchor and boat roll; casting off hides the line instead of stretching it.
 const tieCount=28,tieSides=10,pa=new Float32Array((tieCount+1)*tieSides*3),tieIndices=[];
 for(let i=0;i<tieCount;i++)for(let j=0;j<tieSides;j++){
  let a=i*tieSides+j,b=i*tieSides+(j+1)%tieSides;
  tieIndices.push(a,b,a+tieSides,b,b+tieSides,a+tieSides)
 }
 const tieG=new T.BufferGeometry();tieG.setAttribute('position',new T.BufferAttribute(pa,3).setUsage(T.DynamicDrawUsage));tieG.setIndex(tieIndices);
 const tieMaterial=material(`
 void main(){
  vec3 n=normalize(N);float tinge=fb(P.xz*362.+P.y*177.);
  float grain=.80+.20*tinge,k=.42+.58*max(dot(n,normalize(vec3(-.44,.78,.42))),0.);
  vec3 c=mix(vec3(.136,.117,.087),vec3(.335,.289,.213),grain)*k;
  gl_FragColor=vec4(air(c,distance(cameraPosition,P),P.y),1.);
 }`);
 tieMaterial.side=T.DoubleSide;
 const mooringLine=mesh(tieG,tieMaterial);mooringLine.frustumCulled=false;
 const tieDock=V(-12.39,deckHeight(-12.39)+.102,-(wharfZ-.852)),
  tieP=V(),tieS=V(),tieMid=V(),tieDir=V(),tieAcross=V(),tieUp=V(),tieTarget=V(),tieY=V(0,1,0);
 function updateMooring(){
  mooringLine.visible=!sailing&&!!skiff;
  if(!mooringLine.visible)return;
  const anchors=skiff.userData.anchors||{};
  launch.group.updateMatrixWorld(true);
  tieP.fromArray(anchors.portAft||[-.73,.51,1.80]).applyMatrix4(launch.group.matrixWorld);
  tieS.fromArray(anchors.starboardAft||[.73,.51,1.80]).applyMatrix4(launch.group.matrixWorld);
  tieTarget.copy(tieP.distanceToSquared(tieDock)<tieS.distanceToSquared(tieDock)?tieP:tieS);tieTarget.y+=.045;
  const sag=Math.min(.21,.106*tieDock.distanceTo(tieTarget));
  for(let i=0;i<=tieCount;i++){
   const u=i/tieCount;tieMid.lerpVectors(tieDock,tieTarget,u);tieMid.y-=4*sag*u*(1-u);
   tieDir.copy(tieTarget).sub(tieDock);tieDir.y-=4*sag*(1-2*u);tieDir.normalize();
   tieAcross.crossVectors(tieDir,tieY).normalize();tieUp.crossVectors(tieAcross,tieDir).normalize();
   for(let j=0;j<tieSides;j++){
    let a=j*2*Math.PI/tieSides,k=3*(i*tieSides+j),r=.0084+.0005*Math.cos(3*a+i*.65);
    let c=r*Math.cos(a),d=r*Math.sin(a);
    pa[k]=tieMid.x+c*tieAcross.x+d*tieUp.x;pa[k+1]=tieMid.y+c*tieAcross.y+d*tieUp.y;pa[k+2]=tieMid.z+c*tieAcross.z+d*tieUp.z
   }
  }
  tieG.attributes.position.needsUpdate=true;tieG.computeVertexNormals()
 }

const photoAnchor=new T.Vector3();function atWheel(){return skiff?photoAnchor.set(.35,1.16,1.34).applyMatrix4(launch.group.matrixWorld):launch.eye(photoAnchor)}
function steer(dt){
 let old=berth.yaw,throttle=+held.has('w')-held.has('s')+movement.z,steer=+held.has('d')-held.has('a')+movement.x;
 launch.update(dt,{moored:!sailing,throttle,steer},sec);
 skiff?.userData.drive?.({dt,steer:berth.rudder,throttle:sailing?throttle:0,speed:berth.speed,moored:!sailing});
 if(!sailing)return;
 yaw+=Math.atan2(Math.sin(berth.yaw-old),Math.cos(berth.yaw-old));x=berth.x;z=berth.z;
 if(berth.blocked&&lastBoatHint+3<sec){message('已收油　转向深水处');lastBoatHint=sec}
}
function boatPose(){
 let p=atWheel();cam.position.copy(p);
 if(photo&&lowCam)cam.position.y-=.181;
 if(comfort){cam.position.y=-2.23+(skiff?1.16:1.332)+(photo&&lowCam?-.18:0)}
 cam.rotation.z=comfort?0:berth.roll*.42;cam.rotation.x+=comfort?0:berth.pitch*.46
}
function launchUse(shortcut=false){
 if(paused||photo)return;clearCue();
 if(sailing){
 if(Math.hypot(x-seatSpawn.x,z-seatSpawn.z)>2.59||Math.abs(berth.speed)>.65){message('请驶回栈桥南侧，减速后按 E 系泊');return}
 launch.reset(seatSpawn);sailing=false;x=-13.39;z=wharfZ;surface='snow';eye=deckHeight(x);yaw=1.52;pitch=.064;
 }else{
 if(!shortcut&&(!onPier(x,z)||x> -11.5)){message('走到左侧栈桥尽头按 E，或按 B 直达艇上');return}
 sailing=true;launch.reset(seatSpawn);x=berth.x;z=berth.z;yaw=berth.yaw+.15;pitch=-.081;surface='boat';message('W/S 油门与制动　A/D 转向　F 摄影　靠岸 E 下艇');
 }
 pace=0;cam.fov=sailing?53:45;held.clear();zeroPad();resize();draw(sec)
}
function berthHint(){if(!sailing&&!photo&&onPier(x,z)&&x< -11.56){if(!nearBoat)message('E  登艇　·　LT');nearBoat=true}else nearBoat=false}
function moorReset(){clearCue();sailing=false;nearBoat=false;launch.reset(seatSpawn);cam.rotation.z=0;}
