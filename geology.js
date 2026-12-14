// Material projection blends the three orthogonal planes; each cap is an independent mesh.
{
 const src=window.NorthGeom,visible=[],stats={boulders:0,grass:0,capFaces:0,rockFaces:0,activeHigh:0,activeFaces:0};
 const geoUniforms={t:timeU,wind:windU,dense:densityU,...meteor,...terrainImages};
 function surface(type){
 let vert=`attribute vec3 color;
 #ifndef GRASS
 attribute float rgFloor;varying float rgGrade;
 #endif
 varying vec3 P,N,tint;varying vec2 atlas;uniform float t,wind;
 void main(){vec4 p=modelMatrix*vec4(position,1.);P=p.xyz;N=normalize(normalMatrix*normal*mat3(viewMatrix));tint=color;atlas=uv;
 #ifndef GRASS
 rgGrade=rgFloor;
 #endif
 #ifdef GRASS
 float drift=uv.y*uv.y;P.x+=drift*(.078*wind+.019*sin(2.34*t+.81*P.z+.76*P.x)+.004*sin(5.1*t+22.*P.z));P.y-=drift*wind*.05;
 #endif
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`;
 let frag=shared+`varying vec3 P,N,tint;varying vec2 atlas;

 #ifndef GRASS
 varying float rgGrade;
 #endif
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
 vec3 n=normalize(N),w=pow(abs(n),vec3(3.7));w/=max(dot(w,vec3(1.)),.001);
 vec3 p=P*1.16+vec3(.125,.114,-.197),L=normalize(vec3(-.657,.724,.324)),v=normalize(cameraPosition-P);
 float light=dot(n,L),d=length(cameraPosition-P);vec3 c;
 #ifdef BASALT
 vec3 stone=rgTri(basaltC,p,w),arm=rgTri(basaltARM,p,w);
 vec3 nm=normalize(n+rgRelief(basaltN,p,w,n)*.547);
 float diffuse=.674+.281*max(0.,dot(nm,L))+.156*nm.y;
 vec2 cutUV=vec2(P.x*.79+P.z*.44,P.y+.071*P.z-.094*P.x);
 float fleck=no(cutUV*vec2(27.8,39.4))-.5;
 float ragged=no(cutUV*vec2(7.4,13.75))-.5;
 float joint=no(cutUV*vec2(5.23,32.63)+vec2(.12,.51)*ragged+.13*fleck);
 float band=(1.-smoothstep(.017,.086,abs(joint-.41)))*(1.-smoothstep(.29,.79,n.y))*(1.-smoothstep(4.,16.,d));
 float pocket=1.-smoothstep(.012,.115,rgGrade+.026*ragged);
 float wet=clamp(.74-.64*arm.g+.26*(1.-n.y)+.23*pocket,.084,.86);
 float sky=smoothstep(-.31,.718,reflect(-v,nm).y);
 float fresnel=.044+.427*pow(clamp(1.-abs(dot(nm,v)),0.,1.),4.);
 c=(vec3(.076,.086,.097)+stone*.907+.055*fleck+.058*ragged)*diffuse*tint*(.476+.58*arm.r);
 c*=1.-.174*band-.163*pocket;
 c+=vec3(.353,.39,.416)*(wet*sky*fresnel)*tint;
 // A few flurries caught in low recesses and underside shelves, not white vertical streaks.
 float tucked=smoothstep(.49,.91,n.y+.24*ragged+.29*fleck+.17*n.x);
 float inset=smoothstep(.11,.31,rgGrade);
 float tie=smoothstep(.22,.59,n.y+.19*ragged+.084*fleck+.12*n.x)*(1.-smoothstep(.008,.078,rgGrade-.026*ragged));
 c=mix(c,vec3(.472,.518,.546)*tint*(.92+.125*dot(nm,L)),clamp(.48*tucked*(1.-.72*inset)+.71*tie,0.,.86));
 #elif defined(SNOWCAP)
 vec3 cover=rgTri(snowC,p*1.035,w);
 vec3 ns=normalize(n+rgRelief(snowN,p*1.035,w,n)*.462);
 float sub=.737+.236*dot(ns,L)+.059*ns.y;
 float seam=no(vec2(P.x*32.7+P.z*14.3,P.y*43.3-P.z*29.59));
 float fine=no(vec2(P.x*109.+P.y*87.,P.z*138.-P.x*51.));
 float hem=smoothstep(.079,.435,atlas.x+.24*(seam-.5)+.13*(fine-.51));
 float base=1.-smoothstep(.009,.104,rgGrade);
 c=(vec3(.675,.714,.747)+.48*(cover-.641))*tint*sub;
 c+=.028*(fine-.51)*(1.-smoothstep(3.,9.,d))+.026*(seam-.5);
 c*=1.-.143*base;
 c=mix(vec3(.225,.252,.269)+.097*(seam-.47),c,.44+.56*hem);
 #else
 float blade=1.-abs(2.*atlas.x-1.);
 c=vec3(.566,.489,.352)*tint*(.842+.232*abs(light))*(.889+.202*blade);
 c=mix(c,vec3(.651,.698,.711),.382*smoothstep(.888,1.,atlas.y)*smoothstep(.58,.778,fb(P.xz*18.)));
 #endif
 gl_FragColor=vec4(air(c,d,P.y),1.);}`;
 let mat=new T.ShaderMaterial({uniforms:geoUniforms,defines:{[type]:1},vertexShader:vert,fragmentShader:frag,side:type==='BASALT'?T.FrontSide:T.DoubleSide});return mat
 }
 const stone=surface('BASALT'),ice=surface('SNOWCAP'),blade=surface('GRASS');

 // windpack-relief-v2. Grow only on supported vertices, sink every free edge into its own stone.
 // Sunken skin is removed at construction. Relative height above the local grade travels with the mesh.
 function coat(g,seed,w,h,d,pack,holder,x,z){
  const {position:pos,normal:norm}=g.attributes,idx=g.index.array,count=pos.count;
  const cap=new Float32Array(count),hm=new Float32Array(count),scour=new Float32Array(count);
  const base=new Float32Array(count),rr=holder.rotation.y,co=Math.cos(rr),si=Math.sin(rr);
  const bx=holder.position.x,by=holder.position.y,bz=holder.position.z,rad=.63*Math.hypot(w,d);
  const grade=[]; for(let j=0;j<5;j++)for(let i=0;i<5;i++)grade.push(ground(bx+(i-2)*rad*.5,-bz-(j-2)*rad*.5));
  const exposed=hash(seed,184),bank=hash(seed,917),wrap=.47+.49*hash(seed,121);
  const depth=Math.min(.068,pack*(.245+.56*bank)),bared=.19*exposed+.15*(1-bank);
  const seed2=seed*.318;
  for(let k=0;k<count;k++){
    let X=pos.getX(k),Y=pos.getY(k),Z=pos.getZ(k),xx=X*co+Z*si,zz=Z*co-X*si;
    let a=clamp(2+2*xx/rad,0,3.9999),b=clamp(2+2*zz/rad,0,3.9999),i=a|0,j=b|0,u=i+j*5;
    base[k]=Y+by-mix(mix(grade[u],grade[u+1],a-i),mix(grade[u+5],grade[u+6],a-i),b-j);
    let nx=norm.getX(k)*co+norm.getZ(k)*si;
    let eddy=n(seed2+xx*4.34+zz*.61,zz*3.87+Y*2.17)-.5;
    let fleck=n(seed2+xx*15.3+zz*3.1,zz*19.42+Y*8.9)-.5;
    let face=norm.getY(k)+.186*nx+.18*xx/w; // prevailing flow +X
    let density=face-.386-bared+.56*eddy+.24*fleck-.43*(1-sm(Y/h,.34,.81));
    cap[k]=density;hm[k]=Y;
    scour[k]=clamp(.81+.34*eddy+.15*fleck+.41*xx/w,.30,1.14);
  }
  g.setAttribute("rgFloor",new T.BufferAttribute(base,1));
  // Smooth small pits, not every feature. Keep exposed scars where the wind has removed the mantle.
  const strength=new Float32Array(count),sum=new Float32Array(count),sumH=new Float32Array(count);
  for(let j=0;j<idx.length;j++)strength[idx[j]]+=2;
  for(let pass=0;pass<2;pass++){
   sum.fill(0);sumH.fill(0);
   for(let j=0;j<idx.length;j+=3){let a=idx[j],b=idx[j+1],c=idx[j+2];
    sum[a]+=cap[b]+cap[c];sum[b]+=cap[c]+cap[a];sum[c]+=cap[a]+cap[b];
    sumH[a]+=hm[b]+hm[c];sumH[b]+=hm[c]+hm[a];sumH[c]+=hm[a]+hm[b];}
   for(let i=0;i<count;i++){
    cap[i]=mix(cap[i],sum[i]/strength[i],.56);
    hm[i]=mix(hm[i],sumH[i]/strength[i],.69);
   }
  }
  const take=[],keep=new Int32Array(count).fill(-1),p=[],uv=[],col=[],floor=[];
  function point(i){
    if(keep[i]>=0)return keep[i];
    const a=sm(cap[i],-.013,.34+.18*wrap),c=Math.sqrt(a),v=depth*scour[i]*c;
    const y=pos.getY(i),l=clamp(hm[i]-y,-.46*v,.51*v);
    let off=v*.24-.0036*(1.-sm(cap[i],-.1,.05));
    let yUp=v*.84+l-.0037*(1.-sm(cap[i],-.13,.03));
    if(cap[i]<=0){off=-.0037;yUp=-.0039}
    const dy=yUp+off*norm.getY(i),id=p.length/3,shade=.861+.135*c;
    p.push(pos.getX(i)+off*norm.getX(i),y+dy,pos.getZ(i)+off*norm.getZ(i));
    col.push(shade*.991,shade,shade*1.008);uv.push(c,scour[i]);floor.push(base[i]+dy);
    return keep[i]=id;
  }
  for(let j=0;j<idx.length;j+=3){
    const a=idx[j],b=idx[j+1],c=idx[j+2];
    if(Math.max(cap[a],cap[b],cap[c])>.002)take.push(point(a),point(b),point(c));
  }
  if(!take.length)return null;
  const skin=new T.BufferGeometry();skin.setIndex(take);
  for(const [key,v,s] of [["position",p,3],["color",col,3],["uv",uv,2],["rgFloor",floor,1]])skin.setAttribute(key,new T.Float32BufferAttribute(v,s));
  skin.computeVertexNormals();skin.computeBoundingSphere();return skin;
 }
 function pair(seed,w,h,d,snow,segments,high,holder,x,z){
  let group=new T.Group(),g=src.boulder(T,{seed,width:w,height:h,depth:d,snow:0,roughness:.63+hash(seed,81)*.32,segments});
  g.snow=coat(g.rock,seed,w,h,d,snow,holder,x,z);
 let rocky=new T.Mesh(g.rock,stone);group.add(rocky);
 if(g.snow){let horizontal=new T.Mesh(g.snow,ice);group.add(horizontal)}
 group.userData.faces=(g.rock.index.count+(g.snow?.index.count||0))/3;
 if(high){stats.rockFaces+=g.rock.index.count/3;stats.capFaces+=(g.snow?.index.count||0)/3}
 return group
 }
 for(let [x,z,w,h,d,snow,seed] of heroDefs){
 let holder=new T.Group(),sigma=hash(seed,874);
 holder.position.set(x,ground(x,z)-h*(.313+.167*sigma),-z);holder.rotation.y=(sigma-.5)*1.42;
 let hi=pair(seed,w,h,d,snow,w>.81?37:w>.56?28:21,true,holder,x,z),lo=pair(seed,w,h,d,snow,13,false,holder,x,z);
 holder.add(hi,lo);scene.add(holder);visible.push({holder,hi,lo,w});stats.boulders++;
 occlude(x,z,w*.775,d*.803);occlude(x+.024*w,z-.023*d,w*.553,d*.554);barriers.push([x,z,.351*(w+d)*.63+.162]);
 }
 for(let i=0;i<55;i++){
 let [x,z,w,h,d]=heroDefs[i%heroDefs.length],angle=TAU*hash(i,42),a=x+(w*.612+.09)*Math.cos(angle),b=z+(d*.581+.124)*Math.sin(angle);
 if(houseCourt(a,b)||onPier(a,b)||Math.abs(a-axis(b))<1.764||ground(a,b)<-.5||withinHero(a,b,.02))continue;
 let tu=src.marram(T,{seed:8107+i,height:.165+.188*hash(i,9),blades:19+Math.floor(hash(i,12)*14),segments:6});
 let o=mesh(tu,blade,a,ground(a,b)-.011,b);o.rotation.y=.961*(hash(i,22)-.5);occlude(a,b,.165,.109);stats.grass++
 }
 aoMap.needsUpdate=true;
 window.shoreGeology={stats,update(camera){
 let count=0,tris=0,k=45/camera.fov;
 for(let {holder,hi,lo,w} of visible){
 let range=camera.position.distanceTo(holder.position),fine=range<k*(7.75+6.25*w);
 hi.visible=fine;lo.visible=!fine;tris+=(fine?hi:lo).userData.faces;count+=+fine
 }
 stats.activeHigh=count;stats.activeFaces=tris
 }};
}