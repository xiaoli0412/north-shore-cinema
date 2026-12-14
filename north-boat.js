/* Island Boat / North Shore. Offline r147. Survey x=east, z=north (Three -Z).
   Yaw radians clockwise from north. All lengths metres, time seconds.
   Controller owns the pier map and boarding/exit rules; set moored:true outside the helm. */
(function(host){'use strict';
const {sin,cos,min,max,abs,exp,PI,sqrt}=Math;
const num=(v,d=0)=>Number.isFinite(v)?v:d,lim=(x,a,b)=>max(a,min(b,x));
const angle=a=>Math.atan2(sin(a),cos(a)),follow=(a,b,f,h)=>b+(a-b)*exp(-f*h);
function drive(o={}){
  const valid=typeof o.isWater==='function'?o.isWater:()=>true;
  const s={x:0,z:0,yaw:0,speed:0,rudder:0,turn:0,pitch:0,roll:0,heave:0,clock:0,moored:true,blocked:false};
  function can(x,z,yaw){
    if(!Number.isFinite(x+z+yaw)||!valid(x,z))return false;
    if(o.probeHull===false)return true;
    const a=sin(yaw),b=cos(yaw);
    return valid(x+1.74*a,z+1.74*b)&&valid(x-1.70*a,z-1.70*b)&&
    valid(x+.72*b,z-.72*a)&&valid(x-.72*b,z+.72*a)&&
    valid(x+.54*b+1.06*a,z-.54*a+1.06*b)&&valid(x-.54*b+1.06*a,z+.54*a+1.06*b)&&
    valid(x+.60*b-1.20*a,z-.60*a-1.20*b)&&valid(x-.60*b-1.20*a,z+.60*a-1.20*b);
  }
  function restore(v={}){
    if(!v||![v.x,v.z,v.yaw].every(Number.isFinite)||!can(v.x,v.z,v.yaw))return false;
    s.x=v.x;s.z=v.z;s.yaw=angle(v.yaw);s.clock=lim(num(v.clock),0,1e6);
    s.moored=v.moored!==false;s.speed=s.moored?0:lim(num(v.speed),-2.25,7.6);
    s.rudder=s.moored?0:lim(num(v.rudder),-1,1);
    s.turn=s.moored?0:lim(num(v.turn),-1.26,1.26);
    s.roll=lim(num(v.roll),-.155,.155);s.pitch=lim(num(v.pitch),-.069,.135);
    s.heave=lim(num(v.heave),-.107,.107);s.blocked=false;return true;
  }
  function reset(v={}){return restore({x:v.x,z:v.z,yaw:num(v.yaw),moored:true});}
  function step(dt,input={},time){
    const elapsed=lim(num(dt),0,.24);
    if(!elapsed||input.paused)return s;
    const n=Math.ceil(elapsed*60),h=elapsed/n;
    s.blocked=false;s.moored=!!input.moored;
    const gas=lim(num(input.throttle),-1,1),steer=lim(num(input.steer),-1,1);
    for(let j=0;j<n;j++){
      s.clock=(s.clock+h)%1000000;
      if(s.moored){s.speed=s.turn=s.rudder=0;}
      else{
        s.rudder=follow(s.rudder,steer,5.8,h);
        const old=s.speed,opposing=gas*old<0;
        const thrust=gas*(opposing?5.0:gas>0?3.24:1.53);
        const drag=.192+.034*abs(old)+.104*abs(s.rudder)+(abs(gas)<.02 ? .139:0);
        s.speed=lim((old+thrust*h)/(1+drag*h),-2.25,7.6);
        if(abs(s.speed)<.012&&abs(gas)<.01)s.speed=0;
        const speed=abs(s.speed),yawRate=s.rudder*(s.speed<-.08?-1:1)*(.58+.42*min(1,speed/.93))*(1.23-.059*speed);
        s.turn=follow(s.turn,yawRate,5.1,h);
        const yaw=angle(s.yaw+s.turn*h),dist=s.speed*h;
        const x=s.x+sin(yaw)*dist,z=s.z+cos(yaw)*dist;
        if(can(x,z,yaw)){s.x=x;s.z=z;s.yaw=yaw;}
        else{
          s.speed=0;s.blocked=true;
          if(can(s.x,s.z,yaw))s.yaw=yaw;
          s.turn*=.42;
        }
      }
      const t=s.clock,f=abs(s.speed)/7.6,phase=.17*s.x+.098*s.z;
      const heave=(.032*sin(t*1.58+phase)+.018*cos(1.017*t-.082*s.x)+.008*sin(2.86*t+.10*s.z))*(s.moored ? .7:1)+.025*f;
      const pitch=.013*cos(1.58*t+phase)+.009*sin(2.76*t-.12*s.z)+.049*f;
      const roll=.023*sin(1.078*t+.24+.09*s.x)+.009*cos(t*1.81-.076*s.z)-s.turn*.112*f;
      s.heave=follow(s.heave,heave,6.3,h);s.pitch=follow(s.pitch,pitch,6.1,h);s.roll=follow(s.roll,roll,5.3,h);
    }
    return s;
  }
  if(o.spawn)reset(o.spawn);
  return {state:s,step,reset,save:()=>({...s}),restore,can};
}

// Compact batches: chrome and rails, painted hull, furniture, wheel and outboard
// are individually editable. Baked paint values are display RGB as in the host.
function build(T,o){
 const group=new T.Group();group.name='Skerry / open runabout 4.18 m';
 const fog=new T.Color(o.fogColor||0xaab4ba);
 const coat=new T.ShaderMaterial({side:T.DoubleSide,vertexColors:true,uniforms:{
   boatFog:{value:fog},fogLength:{value:num(o.fogDistance,220)}},
 vertexShader:`varying vec3 bc,bn,bp,bl;
 void main(){vec4 p=modelMatrix*vec4(position,1.);bp=p.xyz;bl=position;bn=normalize(mat3(modelMatrix)*normal);
 bc=color;gl_Position=projectionMatrix*viewMatrix*p;}`,
 fragmentShader:`varying vec3 bc,bn,bp,bl;uniform vec3 boatFog;uniform float fogLength;
 float grain(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+31.32);return fract((p.x+p.y)*p.z);}
 void main(){
  vec3 v=normalize(cameraPosition-bp),n=normalize(bn);
  if(dot(n,v)<0.)n=-n;
  float up=clamp(.57+.43*n.y,0.,1.);
  vec3 l=normalize(vec3(-.64,.75,-.39));float sun=max(0.,dot(n,l));
  float satin=pow(max(0.,dot(reflect(-v,n),l)),31.);
  float rim=pow(max(0.,1.-dot(n,v)),4.);
  float distanceM=distance(bp,cameraPosition);
  float micro=(grain(floor(bl*327.))-.5)*.025*(1.-smoothstep(2.,5.,distanceM));
  vec3 c=bc*(.54+.33*up+.14*sun)+vec3(.087,.108,.118)*rim+vec3(.078*satin+micro);
  c*=.66+.34*smoothstep(-.065,.19,bl.y);
  float mist=1.-exp(-pow(distanceM/max(10.,fogLength),1.48));
  gl_FragColor=vec4(mix(c,boatFog,mist),1.);}`});
 const steel=0x9ca8a8,chrome=0xc5ccca,deck=0x808982,pearl=0xd3d6ca,teal=0x34595b,
  dark=0x202a2e,rubber=0x161f20,clay=0xa45139,oak=0x947456,sand=0xb59c76;
 const V=(x,y,z)=>new T.Vector3(x,y,z);
 let pos=[],nor=[],col=[];
 function push(g,color,x=0,y=0,z=0,rx=0,ry=0,rz=0){
   if(rx)g.rotateX(rx);if(ry)g.rotateY(ry);if(rz)g.rotateZ(rz);g.translate(x,y,z);
   if(!g.attributes.normal)g.computeVertexNormals();
   const a=g.attributes.position.array,b=g.attributes.normal.array,I=g.index&&g.index.array;
   const r=(color>>16)/255,G=((color>>8)&255)/255,B=(color&255)/255;
   for(let j=0,n=I?I.length:a.length/3;j<n;j++){const k=(I?I[j]:j)*3;
     pos.push(a[k],a[k+1],a[k+2]);nor.push(b[k],b[k+1],b[k+2]);col.push(r,G,B);
   }g.dispose();
 }
 function finish(name,parent=group){
   const g=new T.BufferGeometry();
   for(const [name,values] of [['position',pos],['normal',nor],['color',col]])g.setAttribute(name,new T.Float32BufferAttribute(values,3));
   g.computeBoundingBox();g.computeBoundingSphere();const m=new T.Mesh(g,coat);m.name=name;parent.add(m);pos=[];nor=[];col=[];return m;
 }
 function box(x,y,z,a,b,d,c,rx=0,ry=0,rz=0){push(new T.BoxGeometry(a,b,d),c,x,y,z,rx,ry,rz);}
 function cyl(x,y,z,a,b,L,c,R=0,n=14){push(new T.CylinderGeometry(a,b,L,n),c,x,y,z,R);}
 function rod(a,b,r,c,n=7){
   const A=V(...a),B=V(...b),D=B.clone().sub(A),M=A.clone().lerp(B,.5);
   const g=new T.CylinderGeometry(r,r,D.length(),n);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),D.normalize()));
   push(g,c,M.x,M.y,M.z);
 }
 function hose(pts,r,c,numSeg=18,rad=6){
   const path=new T.CatmullRomCurve3(pts.map(a=>V(...a)));push(new T.TubeGeometry(path,numSeg,r,rad,false),c);
 }
 function ring(x,y,z,r,R,c,rx=0,ry=0){push(new T.TorusGeometry(r,R,8,32),c,x,y,z,rx,ry);}
 function strip(top,bottom,c){
   let points=[],f=[];
   for(let j=0;j<top.length;j++){points.push(...top[j],...bottom[j]);const k=2*j;
     if(j)f.push(k-2,k-1,k,k,k-1,k+1);}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setIndex(f);g.computeVertexNormals();push(g,c);
 }
 // Station list: local z, half-breadth, freeboard, keel ordinate.
 const stations=[[1.73,.646,.485,-.191],[1.38,.739,.499,-.243],[.82,.807,.504,-.286],[.17,.829,.514,-.324],
  [-.52,.801,.551,-.331],[-1.08,.706,.601,-.276],[-1.56,.497,.676,-.148],[-1.88,.229,.750,.055],[-2.055,.014,.803,.406]];
 const profile=new T.CatmullRomCurve3(stations.map(a=>V(a[0],a[1],a[2])));
 const bottom=new T.CatmullRomCurve3(stations.map(a=>V(a[0],a[3],0)));
 const sections=Array.from({length:39},(_,i)=>{const p=profile.getPoint(i/38),k=bottom.getPoint(i/38);
   return {z:p.x,w:p.y,h:p.z,b:k.y};});
 for(const sign of [-1,1]){
   const line=(span,ratio)=>sections.map(q=>[sign*q.w*span,q.b+(q.h-q.b)*ratio,q.z]);
   const bands=[[0,0],[.43,.075],[.78,.214],[.835,.294],[.847,.319],[.965,.775],[.971,.801],[.988,.927],[1,1],[.876,1],[.835,.886],[.744,.55],[.54,.42],[0,.42]];
   const colors=[0x423b34,0x673e32,clay,0x152a2e,teal,0xb5704e,0xc8cfc5,dark,pearl,0xaab3af,0x7d8985,0x657571,0x7c8780];
   for(let i=0;i<colors.length;i++)strip(line(...bands[i]),line(...bands[i+1]),colors[i]);
   hose(line(.997,.955),.025,rubber,42,8);
   hose(line(.927,1),.014,chrome,42,7);
   hose(line(.80,.216),.012,0x586460,36,6);
   // Ribs and laminated cap each follow the true hull width.
   for(let i of [4,8,12,16,20,24,28,32]){
     const q=sections[i];rod(line(.76,.55)[i],line(.857,.99)[i],.018,deck);
   }
 }
 // Closing the tip and stern prevents light leaks when seen from the dock.
 for(const j of [0,sections.length-1]){const {z,w,h,b}=sections[j];
   const left=[[-.003,b,z],[-w*.78,b+(h-b)*.214,z],[-w,h,z]];
   strip(left,left.map(a=>[-a[0],a[1],a[2]]),j===0?teal:pearl);}
 box(0,.462,1.716,1.26,.068,.082,oak);
 finish('01 / formed keel, chines, topside, gunwales');
 // Slatted floor, thwarts, dry locker, and visible reinforcement.
 for(let j=-6;j<=6;j++)box(.079*j,.128,.226+.025*abs(j),.074,.038,2.79-.068*abs(j),j%2?0x7a7769:0x898375);
 for(const [z,w,y] of [[1.18,1.29,.425],[.61,1.33,.431],[-.91,1.17,.471]]){
   for(let j=-1;j<=1;j++)box(0,y,z+.097*j,w,.054,.092,j===1?0x98785c:j===0?0xa3876c:oak);
   for(const side of [-1,1]){
    box(side*w*.39,(y+.12)*.5,z,.049,y-.127,.243,deck);
    for(let j of [-1,1])cyl(side*w*.429,y+.03,z+j*.097,.011,.011,.007,steel,0,8);
   }
 }
 strip([[-.59,.477,-1.103],[-.425,.538,-1.525],[-.157,.635,-1.887],[-.014,.72,-2.02]],
       [[.59,.477,-1.103],[.425,.538,-1.525],[.157,.635,-1.887],[.014,.72,-2.02]],0x889893);
 box(0,.334,-1.110,1.162,.302,.033,deck);
 box(0,.527,-1.376,.53,.034,.378,0xb0b6aa,.14);
 box(0,.526,-1.263,.093,.016,.046,steel);
 for(let side of [-1,1]){
   hose([[side*.68,.59,-.947],[side*.651,.747,-1.05],[side*.507,.801,-1.45],[side*.159,.879,-1.92],[side*.137,.762,-1.945]],.014,chrome,24);
   rod([side*.476,.64,-1.53],[side*.483,.807,-1.49],.012,steel);
   for(let z of [1.24,-.85]){const x=side*(z>0 ? .71:.70),y=z>0 ? .51:.582;
     box(x,y+.026,z,.046,.054,.077,steel);rod([x,y+.057,z-.075],[x,y+.057,z+.075],.014,chrome);}
   // Short fender lines and ribbed off-white fenders.
   for(let j=0;j<2;j++){
    const z=.895-j*1.41,x=side*(j ? .828:.839),y=.285+j*.029;
    hose([[x*.85,.49,z+.088],[x*.91,.538+j*.038,z+.048],[x,.453+j*.028,z]],.007,sand,8);
    cyl(x,y,z,.061,.061,.212,0xb5bbb1,0,12);
    for(let k of [-1,1]){cyl(x,y+k*.116,z,k<0?.060:.024,k<0?.024:.060,.043,0x818f90,0,12);
      cyl(x,y+k*.147,z,.019,.019,.021,dark,0,10);}
   }
 }
 finish('02 / thwarts, floor, bow locker and fenders');
 // Offset, low helm for an open sightline; glass and wheel below eye height.
 box(.267,.412,-.161,.398,.54,.352,0xadb5ab);
 box(.267,.715,-.161,.476,.136,.411,pearl);
 box(.267,.801,-.032,.433,.142,.058,0x303e40,-.29);
 for(const [x,r] of [[.203,.061],[.342,.039]]){
   cyl(x,.814,.004,r,r,.021,chrome,PI/2+.16,24);
   cyl(x,.815,.017,r*.821,r*.821,.012,0x162429,PI/2+.16,24);
   rod([x,.814,.028],[x+.32*r,.814+.53*r,.025],.0034,0xe8ae75);
 }
 box(.266,.882,-.315,.444,.233,.017,0x557176,-.246);
 for(let sign of [-1,1])rod([.266+sign*.23,.77,-.347],[.266+sign*.23,1.014,-.288],.011,steel);
 rod([.035,1.014,-.289],[.493,1.014,-.289],.009,chrome);
 rod([.476,.69,.013],[.511,.799,.109],.014,steel);
 cyl(.511,.806,.11,.031,.026,.057,rubber,0,12);
 // Rope coil in the forepeak. No texture or billboard.
 for(let i=0;i<4;i++)ring(-.09,.579+i*.013,-1.491,.119+.005*sin(i*2.1),.009,sand,PI/2+.14);
 hose([[-.212,.586,-1.49],[-.301,.555,-1.438],[-.324,.496,-1.2],[-.474,.49,-1.047],[-.531,.494,-.921]],.008,sand,20);
 ring(-.334,.51,-.899,.178,.041,0xbb5632,PI/2);
 for(let i=0;i<4;i++){const a=i*PI*.5+.57;
   box(-.334+.177*cos(a),.511,-.899+.177*sin(a),.087,.086,.054,0xdfd7bf,0,-a);}
 finish('03 / offset helm, gauges, mooring rope and buoy');
 const wheel=new T.Group();wheel.position.set(.239,.717,.114);wheel.rotation.x=-.34;group.add(wheel);
 ring(0,0,0,.14,.013,dark);
 for(let i=0;i<3;i++)rod([0,0,0],[.135*cos(i*2.094+.54),.135*sin(i*2.094+.54),0],.008,steel);
 cyl(0,0,0,.037,.033,.089,chrome,PI*.5,18);
 finish('04 / steering wheel',wheel);
 const engine=new T.Group();engine.position.set(0,.306,1.818);group.add(engine);
 box(0,.013,-.05,.262,.182,.211,dark);box(0,-.321,.071,.108,.601,.19,0x243034);
 box(0,.174,.063,.368,.288,.393,0x293439);
 box(0,.326,.049,.341,.052,.365,0x3b494d);
 box(0,.087,.073,.375,.029,.399,0x986345);
 for(let j=0;j<4;j++)box(0,.186+.021*j,.263,.217,.009,.011,rubber);
 cyl(0,-.52,.081,.053,.045,.268,dark,PI*.5);
 hose([[.08,.197,-.092],[.196,.158,-.208],[.22,-.026,-.249],[.283,-.117,-.276]],.017,rubber,11);
 finish('05 / outboard and cable',engine);
 return {group,engine,wheel,coat};
}

// History is in world metres, so the wake does not rotate like a rigid cone.
// At most 33 samples × three broken ribbons, no sprites or temporal feedback.
function trail(T,o,sea){
 const M=33,K=3,points=[],g=new T.BufferGeometry(),P=new T.BufferAttribute(new Float32Array(M*K*2*3),3);
 const V=new T.BufferAttribute(new Float32Array(M*K*2*3),3),I=[];
 P.setUsage(T.DynamicDrawUsage);V.setUsage(T.DynamicDrawUsage);
 g.setAttribute('position',P);g.setAttribute('aWake',V);
 for(let j=1;j<M;j++)for(let k=0;k<K;k++){const a=(j*K+k)*2,b=a-2*K;I.push(b,b+1,a,b+1,a+1,a);}
 g.setIndex(I);g.setDrawRange(0,0);
 const uniform={value:0};
 const mat=new T.ShaderMaterial({uniforms:{boatTime:uniform},transparent:true,depthWrite:false,side:T.DoubleSide,
 vertexShader:`attribute vec3 aWake;varying vec3 va;varying vec2 wp;
 void main(){va=aWake;wp=position.xz;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
 fragmentShader:`uniform float boatTime;varying vec3 va;varying vec2 wp;
 float bh(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+31.71);return fract((q.x+q.y)*q.z);}
 float bn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(bh(i),bh(i+vec2(1.,0.)),f.x),mix(bh(i+vec2(0.,1.)),bh(i+1.),f.x),f.y);}
 void main(){
  vec2 drift=vec2(.22,-.16)*boatTime;
  float a=bn(wp*2.27+drift),b=bn(wp*7.11-drift*1.6+a*.7);
  float bubble=bn(wp*18.9+drift*2.7+b*.93);
  float edge=1.-smoothstep(.08,.96,abs(va.x+.41*(a-.5)));
  float foam=smoothstep(.28,.75,.40*a+.39*b+.21*bubble);
  float opacity=va.y*edge*(.16+.72*foam)*(.68+.32*bubble);
  gl_FragColor=vec4(mix(vec3(.53,.61,.64),vec3(.87,.89,.87),foam),opacity);
 }`});
 const object=new T.Mesh(g,mat);object.name='Skerry / world-space prop wash';object.frustumCulled=false;object.visible=false;object.renderOrder=3;
 let last=-8,now=0;
 function clear(){points.length=0;object.visible=false;g.setDrawRange(0,0);last=-8;now=0;}
 function advance(dt,s){
   now+=dt;uniform.value=now%3600;
   while(points.length&&now-points[points.length-1].t>2.48)points.pop();
   if(!s.moored&&s.speed>.36&&now-last>=.070){
     points.unshift({x:s.x,z:s.z,a:s.yaw,t:now,v:lim((s.speed-.34)/5.4,0,1)});
     if(points.length>=M)points.length=M-1;last=now;
   }
   const insert=!s.moored&&s.speed>.36&&now-last>.003;
   const count=points.length+(insert?1:0);
   object.visible=count>1;
   if(count<2){g.setDrawRange(0,0);return;}
   for(let j=0;j<count;j++){
     const b=insert&&j===0?{x:s.x,z:s.z,a:s.yaw,t:now,v:lim((s.speed-.34)/5.4,0,1)}:points[j-(insert?1:0)];
     const age=now-b.t,u=age/2.48,sn=sin(b.a),cs=cos(b.a);
     for(let k=0;k<K;k++){
       const prop=k===1;
       const centre=(k-1)*(.58+age*(.42+.39*b.v)+.072*sin(7.2*b.t+k));
       const width=prop ? .17+.46*age:.14+.32*age;
       const astern=prop?1.958:1.02;
       for(let l=0;l<2;l++){
         const side=2*l-1,index=(j*K+k)*2+l,offset=centre+side*width;
         const x=b.x-astern*sn+cs*offset,z=b.z-astern*cs-sn*offset;
         let alpha=(1-u)*(1-u)*b.v*(prop ? .84:.55);
         if(typeof o.isWater==='function'&&!o.isWater(x,z))alpha=0;
         P.setXYZ(index,x,sea+.019+.001*k,-z);V.setXYZ(index,side,alpha,u);
       }
     }
   }
   g.setDrawRange(0,(count-1)*K*6);P.needsUpdate=V.needsUpdate=true;
 }
 return {object,advance,clear};
}
function create(T,o={}){
 const sea=num(o.seaLevel,-2.23),d=drive(o),s=d.state,rig=build(T,o),group=rig.group,tr=trail(T,o,sea),wake=tr.object;
 let dead=false;
 if(o.scene)o.scene.add(group,wake);
 function pose(){
   group.position.set(s.x,sea+s.heave,-s.z);
   group.rotation.set(s.pitch,-s.yaw,s.roll,'YXZ');
   rig.wheel.rotation.z=-s.rudder*1.27;rig.engine.rotation.y=-s.rudder*.39;
   group.updateMatrixWorld(true);
 }
 function reset(v=o.spawn||{}){const ok=d.reset(v);if(ok){tr.clear();pose();}return ok;}
 function restore(v){const ok=d.restore(v);if(ok){tr.clear();pose();}return ok;}
 function update(dt,input={},time){
   const h=lim(num(dt),0,.24);
   if(!dead&&h>0&&!input.paused){d.step(h,input,time);pose();tr.advance(h,s);}
   return s;
 }
 function eye(out=new T.Vector3()){
   out.set(.239,1.332,.459).applyMatrix4(group.matrixWorld);out.y=max(out.y,sea+1.10);return out;
 }
 function dispose(){
   if(dead)return;dead=true;
   group.removeFromParent();wake.removeFromParent();group.traverse(m=>{if(m.isMesh)m.geometry.dispose();});
   rig.coat.dispose();wake.geometry.dispose();wake.material.dispose();tr.clear();
 }
 pose();return {group,wake,state:s,reset,update,save:d.save,restore,eye,dispose,canOccupy:d.can};
}
const api=Object.freeze({version:'1.0',create,drive});
host.IslandBoat=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);

