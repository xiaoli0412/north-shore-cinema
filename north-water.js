// North Shore / cross swell 2.0 / planar headland reflection. Metres, y-up. Include between shared GLSL and main.
// World-space gradients only; derivatives suppress subpixel wave frequencies.
(function(host){
'use strict';
const fragment = `
uniform sampler2D nswReflection;
uniform mat4 nswProject;
uniform vec2 nswTexel;
uniform float nswMirrorValid;
vec4 nswRand4(vec2 ij){
    vec4 k=vec4(ij.x,ij.x+1.,ij.x,ij.x+1.);
    vec4 l=vec4(ij.y,ij.y,ij.y+1.,ij.y+1.);
    vec4 px=fract(k*.1031), py=fract(l*.1030), pz=fract((k+l)*.0973);
    vec4 w=px*(py+33.33)+py*(pz+33.33)+pz*(px+33.33);
    return fract((px+py+2.*w)*(pz+w));
}
// Return value and its analytical spatial derivatives in the sampling frame.
vec3 nswField(vec2 q){
    vec4 v=nswRand4(floor(q));vec2 f=fract(q);
    vec2 u=f*f*(3.-2.*f),du=6.*f*(1.-f);
    float k=v.x-v.y-v.z+v.w;
    return vec3(v.x+(v.y-v.x)*u.x+(v.z-v.x)*u.y+k*u.x*u.y,
                du*(vec2(v.y,v.z)-v.xx+k*u.yx));
}
// Compact gradient-noise wavelets; tangents are analytic, avoiding grid-shaped
// stationary patches and the eight extra samples of central differences.
vec3 nswWaves(vec2 q){
    vec2 f=fract(q);vec4 seed=nswRand4(floor(q));
    vec4 gx=4.*abs(seed-.5)-1.;
    vec4 gy=4.*abs(fract(seed+.25)-.5)-1.;
    vec4 value=gx*(f.x-vec4(0.,1.,0.,1.))+gy*(f.y-vec4(0.,0.,1.,1.));
    vec2 s=f*f*(3.-2.*f),du=6.*f*(1.-f);
    vec4 weights=vec4(1.-s.x,s.x,1.-s.x,s.x)*vec4(1.-s.y,1.-s.y,s.y,s.y);
    vec2 dif=vec2(mix(value.y-value.x,value.w-value.z,s.y),mix(value.z-value.x,value.w-value.y,s.x));
    return vec3(.5+1.07*dot(weights,value),vec2(dot(weights,gx),dot(weights,gy))+du*dif);
}
vec3 nsWater(vec3 nswP,vec3 nswEye,vec3 nswSky,vec3 nswGravel,float nswSea,float nswT){
    vec2 p=nswP.xz;
    vec3 V=normalize(nswEye-nswP);
    
    vec2 dx=dFdx(p),dy=dFdy(p);
    float px=mix(sqrt(abs(dx.x*dy.y-dx.y*dy.x)),max(length(dx),length(dy)),.41);
    float bankAA=clamp(fwidth(nswSea)*.56,.028,.84);
    float breeze=clamp(.76+.29*wind+.12*nearU+.10*frontU,.66,1.29);
    // Long wind sea and a crossing train. Their phase stays fixed in world metres
    // when the viewpoint changes. Advection follows +x towards the black beach.
    const mat2 A=mat2(.9611,-.2762,.2762,.9611);
    const mat2 B=mat2(.8207,.5714,-.5714,.8207);
    const mat2 C=mat2(.9578,.2873,-.2873,.9578);
    vec3 swell=nswWaves(A*p*vec2(.196,.108)-vec2(.358,.038)*nswT);
    vec3 crossing=nswWaves(B*p*vec2(.361,.188)-vec2(.273,-.043)*nswT+9.17);
    vec2 warp=vec2(swell.x-.5,crossing.x-.5);
    vec3 chop=nswWaves(C*p*vec2(.853,.424)+warp*.59-vec2(.865,.111)*nswT+71.62);
    vec3 shortSea=nswWaves(A*p*vec2(2.74,1.18)-vec2(1.54,-.224)*nswT+warp*1.3+25.9);
    vec3 capillary=nswWaves(C*p*vec2(7.33,3.43)-vec2(2.94,.34)*nswT+chop.xx*.54+12.1);
    float w1=1.-smoothstep(.38,1.95,px);
    float w2=1.-smoothstep(.125,.62,px);
    float w3=1.-smoothstep(.032,.209,px);
    float w4=1.-smoothstep(.013,.076,px);
    vec2 slope=(swell.yz*vec2(.091,.044))*A+(crossing.yz*vec2(.063,.037))*B;
    slope*=1.-smoothstep(1.9,13.,px);
    slope+=w1*(chop.yz*vec2(.096,.054))*C;
    slope+=w2*(shortSea.yz*vec2(.087,.043))*A;
    slope+=w3*(capillary.yz*vec2(.079,.042))*C;
    float rough=clamp(.95+.39*(chop.x-.5)*w1+.12*(shortSea.x-.5)*w3,.58,1.16);
    vec3 N=normalize(vec3(-slope.x*breeze*rough,1.,-slope.y*breeze*rough));
    float facing=max(.024,dot(N,V));
    vec3 R=reflect(-V,N);
    // Dielectric Fresnel + limiting normal at the grazing horizon. Input sky
    // covers the flat ray; compensate for its change in elevation at each facet.
    float fres=.0204+.9796*pow(max(0.,1.-facing),5.);
    float rise=smoothstep(-.035,.69,max(R.y,-.025))-smoothstep(-.035,.69,V.y);
    vec3 sky=max(vec3(.16),nswSky-vec3(.482,.436,.407)*rise);
    float openness=smoothstep(-.074,.056,R.y);
    vec3 deep=vec3(.157,.221,.244)+vec3(.045,.049,.047)*(swell.x-.5)
             +vec3(.022,.025,.026)*(crossing.x-.5)+vec3(.018)*(chop.x-.5)*w1;
    sky=mix(deep+.098,sky,.31+.69*openness);
    // The mirror view maps world points directly. Surface tilt perturbs its ray,
    // not a scrolling screen texture; near the render edge return to sky lighting.
    float live=0.;
    if(nswMirrorValid>.5){
        vec4 clip=nswProject*vec4(nswP,1.);
        vec2 base=.5+.5*clip.xy/max(clip.w,.001);
        vec3 offset=R-vec3(-V.x,V.y,-V.z);
        vec4 warped=nswProject*vec4(nswP+offset*length(nswEye-nswP)*.145,1.);
        vec2 screenUV=base+clamp(.5+.5*warped.xy/max(.001,warped.w)-base,vec2(-.052),vec2(.052));
        vec2 border=min(screenUV,1.-screenUV);
        live=step(.001,clip.w)*smoothstep(.002,.028,min(border.x,border.y));
        vec2 blur=nswTexel*(.64+.61*breeze+.53*rough);
        vec3 sceneRGB=.53*texture2D(nswReflection,screenUV).rgb+
          .235*(texture2D(nswReflection,screenUV+blur*vec2(.47,1.0)).rgb+
                texture2D(nswReflection,screenUV-blur*vec2(.47,1.0)).rgb);
        sky=mix(sky,sceneRGB*vec3(.947,.981,.993),live*.962);
    }
    vec3 c=mix(deep,sky,min(.955,.094+.830*fres+.113*live));
    // Broken low glints under a broad, occluded cold-sky light.
    vec3 key=normalize(vec3(-.69,.165,-1.));
    float glint=clamp(dot(R,key),0.,1.);
    float lobe=mix(110.,525.,w3);
    c+=vec3(.99,.953,.897)*(.057*pow(glint,32.)+.24*pow(glint,lobe)*(.24+.76*w3))*
       (.45+.55*openness)*(.64+.46*shortSea.x*w2);
    float breaker=chop.x*.46+swell.x*.34+crossing.x*.20+.16*(shortSea.x-.5)*w2;
    float cap=smoothstep(.743,.849,breaker+.027*nearU)*w1*(.26+.74*shortSea.x);
    c=mix(c,vec3(.676,.712,.731),.56*cap);
    // The actual signed coastline comes from terrain. Swash fractures on the
    // porous wet gravel instead of drawing a scrolling band over open water.
    if(nswSea<4.8){
        vec3 wash=nswField(vec2(p.y*.168+nswSea*.193,nswT*.315+7.11));
        vec3 braid=nswField(vec2(nswSea*2.65+.45*wash.x,p.y*1.57)+vec2(.49,-.16)*nswT);
        vec3 lace=nswField(A*p*vec2(8.2,6.8)+.49*warp+vec2(.36,.08)*nswT);
        vec3 frothGrain=nswWaves(B*p*vec2(23.4,14.7)+.7*braid.xx+vec2(.88,.79)*nswT);
        float edge=.105+.99*wash.x+.25*(braid.x-.5)+.165*(lace.x-.5)*w3+.077*(frothGrain.x-.5)*w4;
        float x=nswSea-edge;
        float wet=smoothstep(-.13-bankAA,.145+bankAA,x);
        vec3 gravel=nswGravel*vec3(.62,.65,.68);
        vec3 film=mix(gravel,sky,.093+.22*fres);
        vec3 bed=mix(gravel*vec3(.87,1.06,1.08),deep,smoothstep(.0,2.25,nswSea));
        c=mix(film,c+(bed-deep)*(.76-.53*fres),wet);
        float front=1.-smoothstep(.008,.138+bankAA,abs(x));
        float aft=smoothstep(-.035,.17,x)*(1.-smoothstep(.23,1.3,x));
        float pore=.51*braid.x+.34*mix(.5,lace.x,w3)+.15*mix(.5,capillary.x,w4);
        float froth=front*(.17+.59*smoothstep(.21,.67,pore))+
             aft*smoothstep(.454,.73,pore)*(.22+.7*smoothstep(.27,.77,wash.x));
        float veins=1.-smoothstep(.016,.115,abs(lace.x-.48+.36*(frothGrain.x-.5)));
        froth+=w3*veins*(.21*front+.28*aft)*smoothstep(.28,.6,braid.x);
        froth*=1.+.55*w4*(frothGrain.x-.55);
        c=mix(c,vec3(.750,.769,.777),clamp(froth*(.55+.45*w2),0.,.88));
    }
    return clamp(c,vec3(0.),vec3(.983));
}
`;

// Standalone implementation; no Reflector import. S_y * eyeWorld * flipX
// reflects the viewpoint while keeping a proper (right-handed) camera basis.
function createMirror(T,o={}){
  const waterY=Number.isFinite(o.height)?o.height:-2.23;
  const epsilon=o.clipMetres==null ? .024:Math.max(0,o.clipMetres);
  const interval=Math.max(1,Math.round(o.interval||2));
  const rt=new T.WebGLRenderTarget(Math.max(16,o.width|0||800),Math.max(16,o.textureHeight|0||450),{
    minFilter:T.LinearFilter,magFilter:T.LinearFilter,format:T.RGBAFormat,
    type:T.UnsignedByteType,depthBuffer:true,stencilBuffer:false,generateMipmaps:false});
  rt.texture.name='North Shore / live reflection';
  const camera=new T.PerspectiveCamera(),uniforms={
    nswReflection:{value:rt.texture},nswProject:{value:new T.Matrix4()},
    nswMirrorValid:{value:0},nswTexel:{value:new T.Vector2(1/rt.width,1/rt.height)}
  };
  const reflectY=new T.Matrix4().makeScale(1,-1,1),reverseX=new T.Matrix4().makeScale(-1,1,1);
  reflectY.elements[13]=2*waterY;
  const row=new T.Vector4(),corner=new T.Vector4(),plane=new T.Plane(),up=new T.Vector3(0,1,0);
  const oldSky=new T.Vector3(),eye=new T.Vector3(),lastEye=new T.Vector3();
  const rot=new T.Quaternion(),lastRot=new T.Quaternion(),oldP=new T.Matrix4();
  let busy=false,dead=false,tick=0;
  const hidden=new Map();
  function reset(){uniforms.nswMirrorValid.value=0;tick=0;}
  function resize(w,h){
    w=Math.max(16,Math.round(w));h=Math.max(16,Math.round(h));
    if(w===rt.width&&h===rt.height)return;
    rt.setSize(w,h);uniforms.nswTexel.value.set(1/w,1/h);reset();
  }
  function update(renderer,scene,source,exclude=[],force=false){
    if(dead||busy)return false;
    if(!source||!source.isPerspectiveCamera||!renderer||!scene){reset();return false;}
    source.updateWorldMatrix(true,false);
    eye.setFromMatrixPosition(source.matrixWorld);rot.setFromRotationMatrix(source.matrixWorld);
    if(!(eye.y>waterY+.045)){reset();return false;}
    if(!force&&uniforms.nswMirrorValid.value>.5&&++tick<interval&&
      lastEye.distanceToSquared(eye)<.09&&Math.abs(lastRot.dot(rot))>.99960&&
      oldP.equals(source.projectionMatrix))return false;
    tick=0;
    camera.near=source.near;camera.far=source.far;camera.layers.mask=source.layers.mask;
    camera.fov=source.fov;camera.zoom=source.zoom;camera.aspect=source.aspect;
    camera.matrixWorld.multiplyMatrices(reflectY,source.matrixWorld).multiply(reverseX);
    camera.matrixWorld.decompose(camera.position,camera.quaternion,camera.scale);
    camera.updateMatrixWorld(true);
    const projection=camera.projectionMatrix.copy(source.projectionMatrix),e=projection.elements;
    // Mirror the principal point for lens-shift / asymmetric projections.
    e[8]*=-1;e[12]*=-1;
    plane.set(up,-waterY-epsilon).applyMatrix4(camera.matrixWorldInverse);
    row.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);
    const inv=camera.projectionMatrixInverse.copy(projection).invert();
    corner.set(row.x<0?-1:1,row.y<0?-1:1,1,1).applyMatrix4(inv);
    const denom=row.dot(corner);
    if(!(denom>1e-5)){reset();return false;}
    // Replace the near halfspace with y >= sea + epsilon. No global clip planes.
    row.multiplyScalar(2/denom);
    e[2]=row.x-e[3];e[6]=row.y-e[7];e[10]=row.z-e[11];e[14]=row.w-e[15];
    inv.copy(projection).invert();
    const prev=renderer.getRenderTarget(),face=renderer.getActiveCubeFace?.()||0,mip=renderer.getActiveMipmapLevel?.()||0;
    const xr=renderer.xr,shadow=renderer.shadowMap,auto=renderer.autoClear;
    const xrWas=xr?.enabled,shWas=shadow?.autoUpdate;
    const sky=o.sky&&o.sky.position?o.sky:null;
    busy=true;uniforms.nswMirrorValid.value=0;
    if(sky)oldSky.copy(sky.position);
    try{
      for(const obj of exclude)if(obj&&obj.isObject3D&&!hidden.has(obj)){hidden.set(obj,obj.visible);obj.visible=false;}
      if(sky){sky.position.copy(camera.position);if(sky.parent&&sky.parent!==scene)sky.parent.worldToLocal(sky.position);}
      if(xr)xr.enabled=false;if(shadow)shadow.autoUpdate=false;
      renderer.autoClear=false;
      renderer.setRenderTarget(rt);
      renderer.state?.buffers?.depth?.setMask(true);
      renderer.clear(true,true,false);
      renderer.render(scene,camera);
      uniforms.nswProject.value.multiplyMatrices(projection,camera.matrixWorldInverse);
      uniforms.nswMirrorValid.value=1;
      lastEye.copy(eye);lastRot.copy(rot);oldP.copy(source.projectionMatrix);
      return true;
    }finally{
      for(const [obj,was] of hidden)obj.visible=was;hidden.clear();
      if(sky){sky.position.copy(oldSky);sky.updateMatrixWorld(true);}
      if(xr)xr.enabled=xrWas;if(shadow)shadow.autoUpdate=shWas;
      renderer.autoClear=auto;
      busy=false;
      renderer.setRenderTarget(prev,face,mip);
    }
  }
  function dispose(){if(!dead){dead=true;rt.dispose();reset();}}
  return {uniforms,update,resize,dispose,target:rt,camera};
}
host.NorthWater=Object.freeze({fragment,createMirror});
if(typeof module!=='undefined'&&module.exports)module.exports=host.NorthWater;
})(typeof window!=='undefined'?window:globalThis);

