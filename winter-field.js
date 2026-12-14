/* WinterField / r147 + WebGL2. Absolute seconds, metres, shutter seconds. */
(function(host){'use strict';
const vertexShader="\n// Three instanced quad, real depths. Explicit view-space shutter integration.\nattribute vec4 wfSeed;          // absolute cell, size variate\nattribute vec4 wfTrait;         // speed, tumble, density quantile, reflectance\nuniform float wfTime,wfI,wfEx,wfGust,wfWind,wfHeightPx,wfShutter,wfFocus,wfPupil;\nuniform float wfIndoor;\nuniform vec2 wfTravel,wfVelocity;\nuniform vec4 wfBand;           // world tile span, inner radius, outer radius, layer\nuniform sampler2D wfFloor;\nuniform vec3 wfArea;\nvarying vec4 wfQ;\nvarying vec4 wfLight;\nconst float TWO=6.28318530718;\nvoid main(){\n float L=wfBand.x,layer=wfBand.w,phase=wfTrait.y*TWO;\n float size=wfSeed.w*wfSeed.w;\n float vis=1.-smoothstep(wfI-.025,wfI+.025,.028+wfTrait.z*1.485);\n if(vis<.001||wfIndoor>.5){gl_Position=vec4(3.,3.,3.,1.);wfQ=wfLight=vec4(0.);return;}\n float fall=clamp(.48+.60*wfTrait.x+.52*size,.42,1.75);\n fall=floor(fall*1024./L+.5)*L/1024.;\n // The quantized period keeps time wrapping continuous. Advection is provided\n // in metres rather than re-multiplying instantaneous wind by wall time.\n float tick=TWO*wfTime/1024.;\n float a=phase+tick*(199.+floor(wfTrait.x*197.));\n float b=phase*1.53+tick*(307.+floor(wfTrait.w*247.));\n float carry=.58+.38*wfTrait.x+.27*wfTrait.w;\n vec3 p=wfSeed.xyz*L+vec3(mod(wfTravel.x*carry,L),-wfTime*fall,mod(wfTravel.y*carry,L));\n p+=floor((cameraPosition-p)/L+.5)*L;\n float d=length(p-cameraPosition);\n float fade=(1.-smoothstep(wfBand.z*.816,wfBand.z,d));\n fade*=smoothstep(wfBand.y*.77,wfBand.y+.019,d);\n if(fade<.001){gl_Position=vec4(3.,3.,3.,1.);wfQ=wfLight=vec4(0.);return;}\n float gustPhase=dot(p.xz,vec2(.373,-.221))-.177*p.y-136.*tick;\n float eddy=sin(gustPhase),ripple=cos(.62*p.z+.87*p.y+114.*tick);\n float amp=.055+.063*wfTrait.x;\n vec3 flutter=vec3(sin(a)*amp+.089*eddy,.040*cos(a)+.014*ripple,cos(b)*amp+.086*ripple);\n p+=flutter+vec3(.133*eddy,.044*ripple,.096*eddy)*wfGust;\n vec4 v=viewMatrix*vec4(p,1.);float depth=-v.z;\n if(depth<.115){gl_Position=vec4(3.,3.,3.,1.);wfQ=wfLight=vec4(0.);return;}\n vec2 groundUV=(p.xz-wfArea.xy)*wfArea.z;\n vec2 rg=texture2D(wfFloor,groundUV).rg;\n float floorY=dot(rg,vec2(65280.,255.))/64.-256.;\n float above=p.y-floorY;\n fade*=smoothstep(-.006,.046,above)*smoothstep(.14,.54,d);\n float r0=(.00145+.00520*size+.00233*step(.929,wfTrait.y))*(1.+layer*.34);\n float tumble=.81+.19*abs(sin(b));\n float focalPx=.5*wfHeightPx*projectionMatrix[1][1];\n float r=r0*focalPx/depth*tumble;\n float coc=.5*focalPx*wfPupil*abs(1./depth-1./wfFocus);\n // Diffraction/sampling footprint and optical circle of confusion are separate.\n float width=sqrt(r*r+.66*.66+coc*coc);\n width=min(width,.019*wfHeightPx);\n vec3 flow=vec3(wfVelocity.x*carry,-fall,wfVelocity.y*carry);\n flow+=vec3(.21*cos(a)+.12*cos(gustPhase),-.071*sin(a),-.26*sin(b)-.091*eddy);\n flow+=wfGust*vec3(.27*ripple,.128*eddy,.25*cos(gustPhase));\n vec3 velocity=mat3(viewMatrix)*flow;\n vec2 trace=(velocity.xy+v.xy*velocity.z/depth)*(wfShutter*focalPx/depth);\n float motion=min(length(trace),.069*wfHeightPx);\n vec2 axis=length(trace)>.0001?normalize(trace):vec2(0.,1.);\n vec2 across=vec2(-axis.y,axis.x);\n float halfTrail=.5*motion;\n vec2 pixel=position.xy*vec2(2.12*width,halfTrail+2.19*width);\n vec2 shift=pixel.x*across+pixel.y*axis;\n gl_Position=projectionMatrix*v;\n gl_Position.xy+=vec2(projectionMatrix[0][0],projectionMatrix[1][1])*shift*(depth/focalPx);\n float density=pow(clamp(r/max(width,.001),0.,1.),.84);\n float motionLoss=inversesqrt(1.+.34*motion/max(width,.001));\n float nearSoft=clamp(coc/max(width,.001),0.,1.);\n float horizon=smoothstep(-.02,.56,(p.y-cameraPosition.y)/max(d,.1));\n float trans=exp(-d*(.012+.008*wfI));\n vec3 flake=mix(vec3(.834,.866,.884),vec3(.548,.590,.631),horizon);\n flake*=mix(.86,1.035,wfTrait.w)*clamp(.85+.15*wfEx,.8,1.16);\n float light=.91+.41*wfTrait.w;\n float energy=vis*fade*density*motionLoss*light*trans*(1.-.34*nearSoft);\n wfLight=vec4(flake,energy);\n wfQ=vec4(pixel/max(width,.001),halfTrail/max(width,.001),phase+.57*sin(a));\n}\n";
const fragmentShader="varying vec4 wfQ;\nvarying vec4 wfLight;\nvoid main(){\n vec2 q=vec2(wfQ.x,wfQ.y-clamp(wfQ.y,-wfQ.z,wfQ.z));\n float a=wfQ.w;\n // Off-centre aggregate + optical skirt. No star sprites or opaque white dots.\n float j=sin(a+wfQ.y*.35);\n float k=cos(a*1.37);\n vec2 w=q+vec2(.11*j,.075*k);\n float rr=dot(w,w);\n float body=.54*exp(-1.69*rr)+.16*exp(-.61*rr);\n vec2 u=q+vec2(.39*k,.28*j);\n vec2 z=q-vec2(.33*j,.245*k);\n body+=.195*exp(-3.2*dot(u,u))+.105*exp(-3.5*dot(z,z));\n float alpha=wfLight.a*body*(1.-smoothstep(2.57,4.42,rr));\n if(alpha<.0025)discard;\n gl_FragColor=vec4(wfLight.rgb,min(.79,alpha));\n}";
const accretionGLSL="\n// Local deposition field; windTo in world XZ points downwind, lee is an\n// externally measured obstruction/concavity in [0,1], not guessed from colour.\n// Returns: coverage, thickness in metres, exposed windward fraction.\nfloat wfAHash(vec2 p){\n vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);\n return fract((q.x+q.y)*q.z);\n}\nfloat wfANoise(vec2 p){\n vec2 x=floor(p),f=fract(p);f=f*f*(3.-2.*f);\n return mix(mix(wfAHash(x),wfAHash(x+vec2(1.,0.)),f.x),\n mix(wfAHash(x+vec2(0.,1.)),wfAHash(x+vec2(1.,1.)),f.x),f.y);\n}\nvec3 wfDeposit(vec3 wp,vec3 wn,vec2 windTo,float lee,float depthM){\n vec2 w=length(windTo)>.0001?normalize(windTo):vec2(1.,0.);\n vec2 q=vec2(dot(wp.xz,w),dot(wp.xz,vec2(-w.y,w.x)));\n float ridge=wfANoise(q*vec2(.61,1.77)+.35*wp.y);\n float dust=wfANoise(q*vec2(3.33,8.46)+.82*ridge);\n float up=clamp(wn.y,0.,1.),lip=clamp(-dot(wn.xz,w),0.,1.);\n float leeSide=clamp(lee+.39*max(0.,dot(wn.xz,w)),0.,1.);\n float scour=lip*(1.-.8*leeSide);\n float amount=max(0.,depthM);\n float shelter=.56+.21*ridge+.11*dust+.75*leeSide-.84*scour;\n float hold=smoothstep(.115,.76,up+.25*leeSide-.36*scour+.15*(ridge-.5));\n float h=amount*max(0.,shelter)*hold;\n return vec3(smoothstep(.002,.036,h)*hold,h,scour);\n}";
function create(T,o={}){
 const group=new T.Group();group.name='Winter / suspended aggregates';
 const mapSize=o.ground?112:1,cell=1,signal=new Uint8Array(mapSize*mapSize*4);
 const floorTex=new T.DataTexture(signal,mapSize,mapSize,T.RGBAFormat,T.UnsignedByteType);
 floorTex.minFilter=floorTex.magFilter=T.LinearFilter;floorTex.generateMipmaps=false;
 floorTex.needsUpdate=true;
 let gx=Infinity,gz=Infinity,clock=0,distX=0,distZ=0,dead=false;
 const eye=new T.Vector3(),tmp=new T.Vector2();
 const val=(x,d=0)=>Number.isFinite(x)?x:d,clamp=(x,l,h)=>Math.max(l,Math.min(x,h));
 let seed=val(o.seed,81235)|0;
 function rand(){seed=(seed+0x6d2b79f5)|0;let k=seed;k=Math.imul(k^k>>>15,k|1);k^=k+Math.imul(k^k>>>7,k|61);return ((k^k>>>14)>>>0)/4294967296;}
 const U={wfTime:{value:0},wfI:{value:1},wfEx:{value:1},wfGust:{value:0},wfWind:{value:0},wfHeightPx:{value:1080},
 wfShutter:{value:.01},wfFocus:{value:8},wfPupil:{value:.00875},wfIndoor:{value:0},
 wfTravel:{value:new T.Vector2()},wfVelocity:{value:new T.Vector2()},wfFloor:{value:floorTex},
 wfArea:{value:new T.Vector3(0,0,1/(mapSize*cell))}};
 function groundGrid(){
   if(!o.ground)return;
   const x=8*Math.round(eye.x/8)-mapSize*cell/2,z=8*Math.round(eye.z/8)-mapSize*cell/2;
   if(x===gx&&z===gz)return;
   const ox=(x-gx)/cell,oz=(z-gz)/cell,old=signal.slice();
   for(let j=0;j<mapSize;j++)for(let i=0;i<mapSize;i++){
     const k=(i+j*mapSize)*4;
     if(i+ox>=0&&j+oz>=0&&i+ox<mapSize&&j+oz<mapSize){
       const h=((i+ox)+(j+oz)*mapSize)*4;
       signal[k]=old[h];signal[k+1]=old[h+1];
     }else{
       const y=val(o.ground(x+(i+.5)*cell,z+(j+.5)*cell),-256);
       const packed=clamp(Math.round(64*(y+256)),0,65535);
       signal[k]=packed>>8;signal[k+1]=packed&255;
     }
     signal[k+3]=255;
   }
   gx=x;gz=z;U.wfArea.value.set(x,z,1/(mapSize*cell));floorTex.needsUpdate=true;
 }
 const quality=clamp(val(o.quality,1),.15,2);
 const layers=[[9.6,.19,4.52,7100],[31,3.85,14.45,21300],[86,12.8,40.5,35800]];
 for(let b=2;b>=0;b--){
  const [L,lo,hi,amount]=layers[b],count=Math.round(amount*quality);
  const g=new T.InstancedBufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);
  const attr=new Float32Array(count*4),trait=new Float32Array(count*4);
  for(let i=0;i<count*4;i++){attr[i]=rand();trait[i]=rand();}
  g.setAttribute('wfSeed',new T.InstancedBufferAttribute(attr,4));
  g.setAttribute('wfTrait',new T.InstancedBufferAttribute(trait,4));g.instanceCount=count;
  const m=new T.ShaderMaterial({uniforms:{...U,wfBand:{value:new T.Vector4(L,lo,hi,b)}},vertexShader,fragmentShader,
      transparent:true,depthWrite:false,depthTest:true,side:T.DoubleSide,blending:T.NormalBlending});
  m.forceSinglePass=true;
  const mesh=new T.Mesh(g,m);mesh.name=['Winter / close defocus','Winter / middle field','Winter / veiled snow'][b];
  mesh.frustumCulled=false;mesh.renderOrder=val(o.renderOrder,30)+2-b;group.add(mesh);
 }
 if(o.scene)o.scene.add(group);
 function update(dt,camera,s={}){
   if(dead)return;
   const h=s.paused?0:clamp(val(dt),0,.2),absolute=Number.isFinite(s.time);
   const wind=clamp(val(s.wind,1.9),-16,16),wz=clamp(val(s.windZ,0),-16,16);
   clock=absolute?s.time:clock+h;
   distX=val(s.travel,absolute?wind*clock:distX+wind*h);distZ=val(s.travelZ,absolute?wz*clock:distZ+wz*h);
   U.wfTime.value=((clock%1024)+1024)%1024;
   U.wfWind.value=wind;U.wfGust.value=clamp(val(s.gust),0,1);U.wfTravel.value.set(distX,distZ);U.wfVelocity.value.set(wind,wz);
   U.wfIndoor.value=s.indoor?1:0;U.wfI.value=clamp(val(s.intensity,1.1),0,1.55);U.wfEx.value=clamp(val(s.exposure,1),0,3);
   U.wfShutter.value=clamp(val(s.shutter,.01),1/2000,1/20);U.wfFocus.value=clamp(val(s.focus,9),.32,6000);
   U.wfPupil.value=.001*clamp(val(s.focalMM,35),12,240)/clamp(val(s.fStop,4),1.4,32);
   const h0=o.renderer?o.renderer.getDrawingBufferSize(tmp).y:1080;
   U.wfHeightPx.value=clamp(val(s.height,h0),64,16384);
   group.visible=!s.indoor&&U.wfI.value>.001;
   if(group.visible){camera.getWorldPosition(eye);groundGrid();}
 }
 function dispose(){
   if(dead)return;dead=true;group.removeFromParent();floorTex.dispose();
   for(const mesh of group.children){mesh.geometry.dispose();mesh.material.dispose();}
 }
 return {group,uniforms:U,update,dispose,invalidateGround(){gx=gz=Infinity;}};
}
const api=Object.freeze({create,accretionGLSL,version:'1.0'});
host.WinterField=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window==='undefined'?globalThis:window);
