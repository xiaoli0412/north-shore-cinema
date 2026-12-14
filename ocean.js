// A 16-bit coastal profile follows ground() at y=-2.23. The water's signed
// shoreline distance and the map share these world units, not screen UVs.
const shoreField=(()=>{
 const len=1024,data=new Uint8Array(4*len);
 for(let j=0;j<len;j++){
 let z=(j+.5)*155/len-48,lo=-30,hi=6;
 for(let k=0;k<18;k++){let a=(lo+hi)*.5;if(ground(a,z)<-2.23)lo=a;else hi=a}
 let bin=Math.round(65535*clamp(((lo+hi)*.5+30)/36));data[4*j]=bin>>8;data[4*j+1]=bin&255;data[4*j+3]=255
 }
 let tex=new T.DataTexture(data,len,1,T.RGBAFormat);
 tex.minFilter=tex.magFilter=T.LinearFilter;tex.needsUpdate=true;return tex
})();
// A finite mirror is clipped below sea level. At a grazing angle a tilted
// lookup can cross that clip plane. Integrate the reflection over the pixel
// footprint; unresolved or below-plane rays use overcast sky, never a black texel.
const tideShader=window.NorthWater.fragment
 .replace('slope*=1.-smoothstep(1.9,13.,px);','slope*=1.-smoothstep(.39,3.67,px);')
 .replace('float rough=clamp(', 'slope*=mix(.27,1.,smoothstep(.014,.079,V.y));float rough=clamp(')
 .replace('vec2 blur=nswTexel*','float projectedRise=V.y+.145*(R.y-V.y);float validRise=min(projectedRise,V.y);live*=smoothstep(.009,.033,validRise);vec2 blur=nswTexel*')
 .replace('sky=mix(sky,sceneRGB*','float validity=smoothstep(.026,.146,max(sceneRGB.g,sceneRGB.b));live*=validity;sky=mix(sky,sceneRGB*');
const seaMat=material(`
 uniform sampler2D coastlineData;
 ${tideShader}
 void main(){
 float d=distance(cameraPosition,P);
 vec3 ray=normalize(P-cameraPosition);
 vec3 mirror=reflect(ray,vec3(0.,1.,0.));
 vec2 skyUV=mirror.xz/(.19+max(.024,mirror.y));
 float ceiling=fb(1.11*skyUV+vec2(-t*.008,2.8));
 float bank=fb(2.45*skyUV-vec2(.014*t,ceiling));
 vec3 sk=mix(vec3(.679,.691,.699),vec3(.197,.255,.292),smoothstep(-.035,.69,mirror.y));
 sk+=((ceiling-.47)*.238+(bank-.51)*.132)*smoothstep(.008,.248,mirror.y);
 sk+=vec3(.094,.083,.071)*pow(max(0.,dot(mirror,normalize(vec3(-.69,.165,-1.)))),18.);
 sk=mix(sk,vec3(.638,.67,.692),frontU*.9);
 vec2 code=texture2D(coastlineData,vec2((-P.z+48.)/155.,.5)).rg;
 float shoreline=36.*(256.*code.x+code.y)/257.-30.;
 float edge=shoreline-P.x;
 vec3 gravel=vec3(.117,.134,.142)+.43*texture2D(basaltC,P.xz*1.08).rgb;
 vec3 c=nsWater(P,cameraPosition,sk,gravel,edge,t);
 gl_FragColor=vec4(air(c,d,-2.),1.);}`,{coastlineData:{value:shoreField}});
// HULL SEA 1.0 | one projected ocean surface; rig and navigation remain independent.
const skerrySea=(()=>{
 const path=[],marks=Array.from({length:24},()=>new T.Vector4(0,0,8,0));
 const pose=new T.Vector4(0,0,1,0),motion=new T.Vector4(),motor=new T.Vector3();
 const u={nwPose:{value:pose},nwMotion:{value:motion},nwMotor:{value:motor},nwTrail:{value:marks},nwCount:{value:0}};
 Object.assign(seaMat.uniforms,u);
 const vertex=`uniform vec4 nwPose;      // centre X,Z in Three world space, cosine/sine of survey yaw
uniform vec4 nwMotion;    // signed m/s, heave, pitch, roll
uniform vec3 nwMotor;     // physics seconds, rudder, throttle
uniform vec4 nwTrail[24]; // outboard X,Z, age of parcel in seconds, emitted energy
uniform int nwCount;
varying vec4 nwSurface;   // hull distance, crest froth, prop aeration, turbulence
float nwFall(float q){return exp(-q*q);}
float nwRise(vec2 p){
 vec2 rel=p-nwPose.xy;
 float rr=dot(rel,rel);
 nwSurface=vec4(8.,0.,0.,0.);
 if(rr>1089.)return 0.;
 float clockS=nwMotor.x;
 vec2 q=vec2(dot(rel,nwPose.zw),dot(rel,vec2(-nwPose.w,nwPose.z)));
 float speed=nwMotion.x,drive=smoothstep(.18,7.2,abs(speed));
 float ahead=smoothstep(.1,1.42,speed),astern=smoothstep(.09,1.53,-speed);
 float arm=clamp(.12+.88*drive,0.,1.);
 float bowPush=ahead*arm,backPush=astern*(.14+drive);
 float h=0.,turb=0.,foam=0.,aer=0.;
 // A single continuous surface. Height at the stem follows local trim and roll.
 if(rr<43.){
   float a=abs(q.x),r=q.y;
   float dh=clamp(-nwMotion.y+nwMotion.z*r-nwMotion.w*q.x,-.154,.146);
   // Fitted to intersections of RIME 416 triangles at Y = 0, +/-.04 m.
   float fore=r+2.52*dh*(1.-smoothstep(-1.47,-.59,r));
   float stem=clamp((fore+1.717)/.966,0.,1.);
   float host=.685-.011*(r-.37)*(r-.37)+.266*dh;
   float width=max(.0,host)*(1.-pow(max(0.,1.-stem),1.80));
   vec2 edge=vec2((a-width)*(.674+.326*stem),max(-1.721-fore,r-2.024));
   float wall=length(max(edge,vec2(0.)))+min(0.,max(edge.x,edge.y));
   float leg=length(vec2((q.x+.08*nwMotor.y)*1.12,(r-2.24)*.71))-.062;
   wall=min(wall,leg);nwSurface.x=clamp(wall,-.39,4.);
   float gust=sin(.93+dot(p,vec2(1.47,-2.41))-clockS*3.03);
   float tide=.011*gust+.005*sin(dot(p,vec2(5.73,1.19))-clockS*4.37);
   float contact=nwFall((wall-.023)/.105);
   h+=tide*(1.-smoothstep(.08,2.3,abs(wall)))+.011*contact;
   float side=sign(q.x)*nwMotor.y;
   float fwd=r+1.675;
   float lip=mix(wall-.037,a-(.655+.134*(r+1.09)+.057*side),smoothstep(-1.37,-.55,r));
   float lineWidth=.094+.058*max(fwd,0.);
   float shoulder=smoothstep(-.29,.179,fwd)*(1.-smoothstep(.86,5.06,fwd));
   float crest=nwFall(lip/lineWidth)*shoulder*bowPush;
   float trough=nwFall((lip-.182-.089*fwd)/(lineWidth*1.37))*shoulder*bowPush;
   float stern=nwFall((wall-.043)/.138)*smoothstep(1.17,1.92,r)*backPush;
   float wriggle=sin(14.*q.x-8.14*r+clockS*6.71)*sin(10.6*r+clockS*4.47);
   float sheet=contact*(bowPush*(1.-smoothstep(-1.38,.98,r))+.7*backPush*smoothstep(1.06,1.9,r));
   h+=(.072*crest-.028*trough+.042*sheet+.081*stern)*(1.+.137*wriggle);
   float jetSense=mix(1.,-1.,smoothstep(.03,.55,-speed));
   float j=(r-2.39)*jetSense;
   float thrust=clamp(abs(nwMotor.z)*.61+.53*drive,0.,1.);
   float jet=nwFall((q.x+.24*nwMotor.y*j)/(.146+.22*max(0.,j)))*
       smoothstep(-.16,.14,j)*(1.-smoothstep(.23,1.96,j))*max(thrust,backPush);
   h+=jet*(.026+.018*wriggle);
   foam=(.73*crest+.60*sheet+.94*stern)*(.884+.140*wriggle);
   aer=jet;turb=max(crest+.58*trough,max(jet,.67*sheet+stern));
   h*=smoothstep(-.12,-.017,wall);
 }
 // Project onto the actual curving track, not the current boat heading.
 if(nwCount>1){
   float bd=1e4,age=8.,energy=0.,along=0.;
   
   for(int k=1;k<24;k++){
     if(k>=nwCount)break;
     vec4 A=nwTrail[k-1],B=nwTrail[k];
     vec2 D=B.xy-A.xy;
     float l2=max(.000001,dot(D,D));
     float u=dot(p-A.xy,D)/l2;
     float l=clamp(u,0.,1.);
     vec2 diff=p-mix(A.xy,B.xy,l);
     float d2=dot(diff,diff);
     if(d2<bd){
       bd=d2;age=mix(A.z,B.z,l);energy=mix(A.w,B.w,l);
       along=(l-u)*sqrt(l2);
     }
   }
   float lifetime=(1.-smoothstep(.41,4.18,age))*energy*(1.-smoothstep(.014,.59,abs(along)));
   float spread=.83+age*(.44+1.46*energy);
   float wide=.137+.222*age;
   float lateral=sqrt(bd);
   float bend=sin(1.67*p.x+.82*p.y+1.73*age)*sin(2.35*p.y-.74*p.x-clockS*.91);
   float edgeD=lateral-spread+(min(.22,.04+.12*age))*bend;
   float ridge=nwFall(edgeD/wide)*lifetime;
   float trough=nwFall((edgeD-.27-.071*age)/(wide*1.32))*lifetime;
   float prop=nwFall(lateral/(.207+.479*age+.09*bend))*lifetime;
   float rattle=sin(dot(p,vec2(5.21,3.62))-clockS*3.04)*sin(dot(p,vec2(-2.77,7.85))+clockS*2.67);
   float crossChop=sin(9.23*age+.55*rattle);
   float feather=(1.-smoothstep(.3,1.,abs(edgeD)/(.54+age*.29)))*lifetime;
   float intGain=smoothstep(-.07,.02,nwSurface.x);
   h+=intGain*((.057*ridge-.023*trough)*(1.+.24*rattle)+prop*(.018*rattle+.01*crossChop)+.013*feather*crossChop);
   foam=max(foam,ridge*(.56+.24*rattle+.16*bend));aer=max(aer,prop*(.89+.23*crossChop+.19*bend));
   float boil=nwFall((edgeD+.32+.31*age)/(.213+age*.29))*lifetime;
   aer+=boil*(.18+.20*rattle+.087*crossChop);
   turb=max(turb,max(.94*prop,.61*feather+.44*ridge+.24*boil));
 }
 float edgeMask=1.-smoothstep(576.,1089.,rr);
 nwSurface.yzw=clamp(vec3(foam,aer,turb)*edgeMask,0.,1.);
 return clamp(h*edgeMask,-.082,.112);
}
`;
 const normals=`    // Real displaced depth and angular reflection perturbation share the same sheet.
    vec3 geomN=cross(dFdx(nswP),dFdy(nswP));
    vec2 displaced=-geomN.xz/(sign(geomN.y)*max(abs(geomN.y),1.e-10)+1.e-14);
    float nwActive=nwSurface.w*(1.-smoothstep(.020,.126,px));

    slope+=clamp(displaced,vec2(-.33),vec2(.33))*.71*smoothstep(.027,.12,V.y);
    slope+=nwActive*(.094*capillary.yz*w3+.071*shortSea.yz*w2);
    rough=clamp(rough*(1.+.28*nwActive),.51,1.44);
    vec3 N=normalize(vec3(-slope.x*breeze*rough,1.,-slope.y*breeze*rough));`;
 const aeration=`    // Keep the main sky/shore mirror and breaker response. No decal, no Z fighting.
    if(nwSurface.x<.91||nwSurface.w>.002||nwSurface.y>.002||nwSurface.z>.002){
      float offshore=smoothstep(-.02,.39,nswSea);
      float crest=nwSurface.y,prop=nwSurface.z;
      vec2 curl=p+vec2(.084,-.071)*nswT+.105*vec2(swell.x,crossing.x);
      float knots=nswWaves(B*curl*vec2(3.89,5.89)+.67*warp).x;
      float churn=nswWaves(A*curl*vec2(13.25,9.74)+vec2(.94,-.71)*nswT+.72*knots).x;
      float micro=nswField(C*curl*vec2(64.,51.)+vec2(1.64,-1.18)*nswT+.83*churn).x;
      float cells=mix(.5,micro,1.-smoothstep(.0047,.024,px));
      float pieces=.46*knots+.37*mix(.5,churn,w3)+.17*cells;
      float silk=1.-smoothstep(.011,.116,abs(churn-.48+.32*(cells-.54)));
      float lace=clamp(smoothstep(.284,.654,pieces)+.35*silk*w3*(.4+.6*knots),0.,1.);
      float patchiness=smoothstep(.145,.737,.69*nswWaves(B*p*vec2(1.37,1.81)+.67*warp+.24*nswT).x+.31*knots);
      float contact=nwSurface.x+.022*(knots-.48)+.011*(churn-.51);
      float shade=(1.-smoothstep(-.031,.78+min(.18,px),contact))*offshore;
      float dark=(1.-smoothstep(-.019,.147+min(.09,px),contact))*offshore;
      float meniscus=(1.-smoothstep(.003,.034+min(.024,px),abs(contact-.032)))*w3;
      c*=vec3(1.)-vec3(.238,.197,.166)*shade-vec3(.254,.238,.202)*dark;
      c+=vec3(.027,.037,.041)*meniscus*(.27+.73*lace);
      float aerate=clamp((.215*crest+.49*prop+.123*nwActive)*(.54+.74*patchiness),0.,.66);
      c=mix(c,vec3(.373,.512,.527),aerate*offshore);
      float foam=clamp((.90*crest+.97*prop)*(.044+1.03*lace)*(.36+.965*patchiness)*
           (.62+.73*cells)*(.76+.24*w3),0.,.92);
      vec3 froth=mix(vec3(.629,.706,.734),vec3(.849,.879,.897),.47*lace+.53*cells);
      c=mix(c,froth,foam*offshore);
    }
    return clamp(c,vec3(0.),vec3(.983));`;
 function insert(source,what,replacement){
   if(!source.includes(what))throw Error('Winter ocean shader mismatch: '+what);
   return source.replace(what,()=>replacement);
 }
 seaMat.vertexShader=vertex+insert(seaMat.vertexShader,'gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);','P.y+=nwRise(P.xz);gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);');
 const n='vec3 N=normalize(vec3(-slope.x*breeze*rough,1.,-slope.y*breeze*rough));';
 const end='return clamp(c,vec3(0.),vec3(.983));';
 seaMat.fragmentShader='varying vec4 nwSurface;\n'+insert(insert(seaMat.fragmentShader,n,normals),end,aeration);
 // Focus 3.5 cm samples within 4.2 m, graduate to the original flat horizon.
 function offset(s){
  let a=(s-.5)*400,k=Math.abs(a),d;
  if(k<=120)d=.035*k;
  else if(k<=184){let f=(k-120)/64;d=4.2+2.24*f+27.56*f*f;}
  else{let f=(k-184)/16;d=34+14.34*f+651.66*f*f;}
  return Math.sign(a)*d;
 }
 const sheet=mesh(grid(400,400,(i,j)=>[offset(i),-2.23,-offset(j)]),seaMat);
 sheet.name='Winter / single hull-displaced ocean';sheet.frustumCulled=false;
 let lastTime=-1,lastPut=-8,prevX=0,prevZ=0;
 function sync(boat,rig){
  const s=boat.state,x=s.x,z=-s.z,sn=Math.sin(s.yaw),cs=Math.cos(s.yaw),clock=s.clock;
  const v=s.moored?0:s.speed;
  if(![x,z,sn,cs,clock,v,s.heave,s.pitch,s.roll].every(Number.isFinite))return;
  // The previous 2 cm ribbons can remain in the controller for compatibility, never drawn.
  if(boat.wake){boat.wake.visible=false;if(boat.wake.parent)boat.wake.removeFromParent();}
  sheet.position.set(x,0,z);
  pose.set(x,z,cs,sn);motion.set(v,s.heave,s.pitch,s.roll);
  motor.set(clock%2048,s.rudder,s.moored?0:(rig?.userData?.state?.throttle||0));
  if(s.moored||clock<lastTime||clock-lastTime>.65||Math.hypot(prevX-x,prevZ-z)>2.26){
    path.length=0;lastPut=-8;
  }
  lastTime=clock;prevX=x;prevZ=z;
  while(path.length&&clock-path[path.length-1].t>4.20)path.pop();
  const energy=clamp((Math.abs(v)-.14)/6.24);
  const ax=x-2.363*sn-.095*s.rudder*cs,az=z+2.363*cs-.095*s.rudder*sn;
  if(energy>.016&&clock-lastPut>=.181){
   path.unshift({x:ax,z:az,t:clock,v:energy});lastPut=clock;
   if(path.length>23)path.pop();
  }
  let i=0;
  if(energy>.016&&clock>lastPut+.001)marks[i++].set(ax,az,0,energy);
  for(let b of path)marks[i++].set(b.x,b.z,clock-b.t,b.v);
  u.nwCount.value=i;
 }
 return {sheet,sync,uniforms:u};
})();
const ocean=skerrySea.sheet;
const shoreMirror=NorthWater.createMirror(T,{height:-2.23,width:800,textureHeight:450,interval:2,sky});
Object.assign(seaMat.uniforms,shoreMirror.uniforms);
let mirrorAllowed=true,mirrorLast=-50,mirrorLocked=false,mirrorW=800,mirrorH=450,mirrorFrames=0;
function updateShoreReflection(t){
 skerrySea.sync(launch,skiff);
 if(!mirrorAllowed||mirrorLocked){shoreMirror.uniforms.nswMirrorValid.value=0;return}
 mirrorLocked=true;
 try{
 cam.updateMatrixWorld();
 let detail=photo||saveBusy,w=detail?Math.min(typeof exportLongEdge!=="undefined"&&exportLongEdge>=3840?2304:1344,Math.ceil(canvas.width*.63)):Math.min(864,Math.ceil(canvas.width*.44)),h=Math.max(128,Math.round(w/cam.aspect));
 if(w!==mirrorW||h!==mirrorH){shoreMirror.resize(w,h);mirrorW=w;mirrorH=h;mirrorLast=-50}
 let forced=detail||paused||t-mirrorLast>.19||t<mirrorLast||mapsReady<5;
 shoreMirror.update(renderer,scene,cam,[ocean,bankGrit,...field,launch.wake,winterField?.group],forced);
 mirrorFrames++;mirrorLast=t
 }finally{mirrorLocked=false}
}