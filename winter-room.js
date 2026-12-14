// A single clipped camera for the whole front wall. The room is a shallow
// parallax proxy behind the glazing, not a reconstructed historical interior.
function createWindowMirror(T,o={}){
  const wallX=Number.isFinite(o.height)?o.height:-2.23;
  const epsilon=o.clipMetres==null ? .024:Math.max(0,o.clipMetres);
  const interval=Math.max(1,Math.round(o.interval||2));
  const rt=new T.WebGLRenderTarget(Math.max(16,o.width|0||800),Math.max(16,o.textureHeight|0||450),{
    minFilter:T.LinearFilter,magFilter:T.LinearFilter,format:T.RGBAFormat,
    type:T.UnsignedByteType,depthBuffer:true,stencilBuffer:false,generateMipmaps:false});
  rt.texture.name='North Shore / snow window';
  const camera=new T.PerspectiveCamera(),uniforms={
    nswReflection:{value:rt.texture},nswProject:{value:new T.Matrix4()},
    nswMirrorValid:{value:0},nswTexel:{value:new T.Vector2(1/rt.width,1/rt.height)}
  };
  const reflectY=new T.Matrix4().makeScale(-1,1,1),reverseX=new T.Matrix4().makeScale(-1,1,1);
  reflectY.elements[12]=2*wallX;
  const row=new T.Vector4(),corner=new T.Vector4(),plane=new T.Plane(),up=new T.Vector3(-1,0,0);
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
    if(!(eye.x<wallX-.045)){reset();return false;}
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
    plane.set(up,wallX-epsilon).applyMatrix4(camera.matrixWorldInverse);
    row.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);
    const inv=camera.projectionMatrixInverse.copy(projection).invert();
    corner.set(row.x<0?-1:1,row.y<0?-1:1,1,1).applyMatrix4(inv);
    const denom=row.dot(corner);
    if(!(denom>1e-5)){reset();return false;}
    // Replace the near halfspace with x <= glass - epsilon. No global clip planes.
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

const glassRig=(()=>{
 const mirror=createWindowMirror(T,{height:houseAt.x-5.622,interval:5,width:620,textureHeight:350,sky});
 const pane=cabin.children.find(q=>q.material?.name==='glass');
 const mat=new T.ShaderMaterial({uniforms:{...mirror.uniforms,fogE,frontU,snowN:terrainImages.snowN},vertexShader:`
 varying vec3 wp,local;
 void main(){local=position;wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
 fragmentShader:`
 varying vec3 wp,local;
 uniform sampler2D nswReflection,snowN;uniform mat4 nswProject;
 uniform vec2 nswTexel;uniform float nswMirrorValid,fogE,frontU;
 float h(float seed){return fract(sin(seed)*6411.412);}
 float box(vec2 p,vec2 c,vec2 w){vec2 d=abs(p-c)-w;return 1.-smoothstep(-.012,.012,max(d.x,d.y));}
 void main(){
  vec3 eye=cameraPosition-wp;float meters=length(eye);eye=normalize(eye);
  float slot=floor(local.x/1.976+.5),u=local.x-slot*1.976;
  float id=h(slot+27.);
  vec2 q=vec2(u,local.y-1.16);
  vec2 slope=vec2(-eye.z,-eye.y)/max(.24,-eye.x);
  float grit=texture2D(snowN,q*1.26+id).g-.5;
  float edge=max(abs(u)/.643,abs(q.y-1.15)/1.15);
  float corner=smoothstep(.71,1.,edge+grit*.14);
  vec2 coord=q+.57*slope;
  vec3 room=vec3(.091,.102,.104)+id*.018;
  float light=smoothstep(.13,.55,id)*exp(-1.38*length((coord-vec2(.1,1.2))*vec2(1.,.64)));
  room+=vec3(.194,.118,.052)*light;
  float fabric=1.-smoothstep(.09,.22,abs(coord.x-(.48+id*.19)));
  room+=vec3(.091,.086,.069)*fabric*(.75+.19*cos(coord.x*84.+.07*coord.y));
  vec2 nearP=q+.26*slope;
  float rail=box(nearP,vec2(.24,.21),vec2(.57,.036))+box(nearP,vec2(.59,.066),vec2(.031,.15));
  float post=box(nearP,vec2(-.39,.609),vec2(.043,.416));
  room=mix(room,room*.41,clamp(rail+post,0.,1.));
  vec3 reflected=mix(vec3(.265,.304,.343),vec3(.608,.654,.695),smoothstep(-.13,.13,eye.y));
  bool front=local.z>5.57&&local.y<3.65;
  if(nswMirrorValid>.5&&front){
   vec4 p=nswProject*vec4(wp,1.);vec2 uv=p.xy/max(.01,p.w)*.5+.5;
   uv+=.00072*vec2(sin(19.*u+id),sin(13.*local.y+u))+.0011*grit;
   vec2 d=nswTexel*(.64+.87*corner);vec2 a=min(uv,1.-uv);
   vec3 source=.47*texture2D(nswReflection,uv).rgb+.265*(texture2D(nswReflection,uv+d).rgb+texture2D(nswReflection,uv-d).rgb);
   reflected=mix(reflected,source,smoothstep(.001,.024,min(a.x,a.y)));
  }
  float fres=.172+.58*pow(1.-max(0.,-eye.x),4.);
  vec3 color=mix(room,reflected*vec3(.854,.948,1.),fres+.089+id*.047);
  color+=grit*.054;
  color=mix(color,vec3(.47,.501,.532),(.163+.067*grit)*corner);
  if(!front)color=mix(color,vec3(.17,.216,.244),.52);
  vec3 haze=mix(vec3(.569,.610,.641),vec3(.64,.671,.692),frontU);
  gl_FragColor=vec4(mix(haze,color,exp(-meters*fogE)),1.);
 }`});
 mat.name='glass';pane.material=mat;
 let frames=0,enabled=true;
 function draw(){
  cam.updateMatrixWorld();let pos=cam.position,dir=cam.getWorldDirection(V());
  let dx=houseAt.face-pos.x,dz=-houseAt.z-pos.z;
  let dist=Math.hypot(dx,Math.max(0,Math.abs(dz)-11.4));
  if(!enabled||dist>40||dx<.06||dir.x<-.23||dir.x*dx+dir.z*dz< -10){mirror.uniforms.nswMirrorValid.value=0;return}
  let w=(photo||saveBusy)?Math.min(typeof exportLongEdge!=="undefined"&&exportLongEdge>=3840?1920:1100,Math.ceil(canvas.width*.55)):Math.min(600,Math.ceil(canvas.width*.30));
  mirror.resize(w,Math.max(120,Math.round(w/cam.aspect)));
  let old=shoreMirror.uniforms.nswMirrorValid.value;shoreMirror.uniforms.nswMirrorValid.value=0;
  try{if(mirror.update(renderer,scene,cam,[cabin,bankGrit,winterField?.group,...field,launch.wake],photo||saveBusy))frames++}
  finally{shoreMirror.uniforms.nswMirrorValid.value=old}
 }
 return {draw,mirror,pane,get frames(){return frames},toggle(v){enabled=v}};
})();
