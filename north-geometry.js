/* NORTH SHORE / GEOLOGY 1.0 | Original procedural mesh generator
   metres, Y up, positive winding. THREE r147 classic script. No dependencies beyond host THREE. */
(function (host) {
'use strict';
const {max,min,abs,cos,sin,PI,sqrt,pow,floor,imul}=Math;
const TAU=PI*2;
const sat=t=>min(1,max(0,t));
const mix=(x,y,t)=>x+(y-x)*t;
const smooth=t=>t*t*(3-2*t);
const step=(x,y,t)=>smooth(sat((t-x)/(y-x)));
function hash(k){
  k=imul(k^(k>>>16),0x7feb352d);
  k=imul(k^(k>>>15),0x846ca68b);
  return ((k^(k>>>16))>>>0)/4294967296;
}
function rng(seed){let k=seed|0;return ()=>hash(k=(k+0x9e3779b9)|0);}
function noise(x,y,z,s){
  let i=floor(x),j=floor(y),k=floor(z);
  const X=smooth(x-i),Y=smooth(y-j),Z=smooth(z-k);
  const h=(a,b,c)=>hash(imul(a,73856093)^imul(b,19349663)^imul(c,83492791)^s);
  return 2*mix(
    mix(mix(h(i,j,k),h(i+1,j,k),X),mix(h(i,j+1,k),h(i+1,j+1,k),X),Y),
    mix(mix(h(i,j,k+1),h(i+1,j,k+1),X),mix(h(i,j+1,k+1),h(i+1,j+1,k+1),X),Y),Z)-1;
}
function geometry(T,name,p,c,uv,f){
  const g=new T.BufferGeometry();g.name=name;
  for (let [key,values,size] of [['position',p,3],['color',c,3],['uv',uv,2]])
    g.setAttribute(key,new T.BufferAttribute(new Float32Array(values),size));
  g.setIndex(f);g.computeVertexNormals();
  g.computeBoundingBox();g.computeBoundingSphere();return g;
}
// Weld all six faces by integer addresses before deformation. This avoids both
// shading seams and degenerate poles at the most photographed part of the rock.
function cube(n,put){
  const M=n+1,ids=new Int32Array(M*M*M).fill(-1),tri=[];
  for(let ax=0;ax<3;ax++)for(let side=0;side<=n;side+=n){
    const table=new Int32Array(M*M);
    for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
      const q=[0,0,0];q[ax]=side;q[(ax+1)%3]=i;q[(ax+2)%3]=j;
      const key=q[0]+M*(q[1]+M*q[2]);
      if(ids[key]<0)ids[key]=put(2*q[0]/n-1,2*q[1]/n-1,2*q[2]/n-1);
      table[j*M+i]=ids[key];
      if(!i||!j)continue;
      const a=table[(j-1)*M+i-1],c=ids[key];
      let b=table[(j-1)*M+i],d=table[j*M+i-1];
      if(!side)[b,d]=[d,b];
      if((i+j+ax)&1)tri.push(a,b,c,a,c,d);else tri.push(a,b,d,b,c,d);
    }
  }
  return tri;
}
function boulder(T,o={}){
  const seed=o.seed|0,r=rng(seed),n=min(80,max(6,Math.round(o.segments||24)));
  const W=max(.001,o.width||1.25),H=max(.001,o.height||.78),D=max(.001,o.depth||.90);
  const snow=o.snow==null ? .085:max(0,o.snow);
  const raw=.24+.66*r(),rough=o.roughness==null?raw:sat(o.roughness);
  const A=2.9+2.8*r(),twist=(r()-.5)*1.25,dip=(r()-.5)*.59,slip=(r()-.5)*.42;
  const p=[],c=[],uv=[],dims=[W,H,D],lo=[9,9,9],hi=[-9,-9,-9];
  const faces=[],joints=[],beds=[];
  // Oblique support planes make column fragments, rather than scaled spheres.
  for(let i=0,N=5+floor(5*r());i<N;i++){
    const a=(i+.45*r())*TAU/N,tilt=(r()-.5)*.70;
    faces.push([cos(a),tilt,sin(a),.77+.42*r(),.032+.08*r()]);
  }
  for(let i=0;i<4;i++){
    const a=r()*TAU,b=.26+.72*r();
    faces.push([b*cos(a),i===3?-1:1,b*sin(a),.83+.33*r(),.046+.10*r()]);
  }
  for(let i=0;i<3;i++){
    const a=TAU*r();joints.push([cos(a),sin(a),.27*(r()-.5),1.24*(r()-.5),.026+.040*r(),.018+.06*r()]);
  }
  for(let i=0;i<5;i++)beds.push([-.80+(i+r()*.65)*.36,.021+.043*r(),.014+.031*r()]);
  const tri=cube(n,(qx,qy,qz)=>{
    const k=1/Math.hypot(qx,qy,qz),x=qx*k,y=qy*k,z=qz*k;
    // Slightly eased plane intersections mimic abraded, not razor-sharp, edges.
    let radial=pow(pow(abs(x),A)+pow(abs(y),A)+pow(abs(z),A),1/A);
    for(const [a,b,d,h,bevel] of faces){
      const v=(a*x+b*y+d*z)/h,u=max(0,bevel-abs(radial-v));
      radial=max(radial,v)+.25*u*u/bevel;
    }
    const X=x/radial,Y=y/radial,Z=z/radial;
    const warp=noise(2.6*X,2.2*Y,2.6*Z,seed+208),chip=noise(8*X,8*Y,8*Z,seed-847);
    const grain=noise(17*X,17*Y,17*Z,seed-422),tilted=Y+dip*X+slip*Z+.050*warp+.013*chip;
    let groove=0,cleft=0;
    for(const [cut,span,strength] of beds){
      const u=1-step(.15*span,1.9*span,abs(tilted-cut));
      groove+=strength*u;
    }
    for(const [a,b,dy,loc,span,strength] of joints){
      const t=X*a+Z*b+dy*Y-loc+.066*warp+.017*chip;
      const u=1-step(.12*span,1.6*span,abs(t));
      cleft+=strength*u*step(-.72,.20,Y+.5*X*b-.5*Z*a);
    }
    const k1=noise(1.9*X,1.9*Y,1.9*Z,seed+98);
    const k2=noise(4*X,5.2*Y,4*Z,seed+9);
    const texture=.063*k1+.038*k2+.022*chip+.009*grain;
    const amount=.51+.77*rough;
    const rad=1+amount*(texture-.72*groove*(1-y*y)-cleft);
    const vX=X*rad+.135*Y*twist,vY=Y*rad+.18*(X*slip+Z*dip),vZ=Z*rad-.084*Y*twist;
    const id=p.length/3;p.push(vX,vY,vZ);
    for(let j=0;j<3;j++){lo[j]=min(lo[j],p[3*id+j]);hi[j]=max(hi[j],p[3*id+j]);}
    const ao=max(.42,.94+.078*k1+.050*k2+.045*grain-4.9*cleft-3.1*groove)*(.76+.24*step(-.72,.2,Y));
    c.push(ao*(1+.019*k1),ao,ao*(1-.03*k1));return id;
  });
  for(let i=0;i<p.length;i+=3){
    for(let j=0;j<3;j++)p[i+j]=((p[i+j]-lo[j])/(hi[j]-lo[j])-(j===1?0:.5))*dims[j];
    uv.push((p[i]/W+.5)+.23*p[i+1]/H,(p[i+2]/D+.5)+.47*p[i+1]/H);
  }
  const rock=geometry(T,'Basalt / '+seed,p,c,uv,tri);
  return {rock,snow:snow?deposit(T,rock,seed,W,H,D,snow):null};
}

// Smooth the supporting rock over adjacent triangles only. Real snow fills small
// pits and fades around a windward corner; it doesn't reproduce every basalt pore.
function deposit(T,rock,seed,W,H,D,thickness){
  const P=rock.attributes.position.array,N=rock.attributes.normal.array,I=rock.index.array;
  const count=P.length/3;
  let field=new Float32Array(count),level=new Float32Array(count);
  const drift=new Float32Array(count),weight=new Uint16Array(count);
  for(let j=0;j<count;j++){
    const i=j*3,x=P[i]/W,y=P[i+1]/H,z=P[i+2]/D;
    const shelter=noise(3.5*x,2.5*y,3.5*z,seed+481);
    drift[j]=min(1.25,max(.5,.86+.17*shelter-.27*x+.053*noise(7*x,7*y,7*z,seed)));
    field[j]=N[i+1]-.348-.118*N[i]+.10*shelter+.095*noise(6*x,5*y,6*z,seed-30)
       +.12*step(.69,.94,y)-.68*(1-step(.29,.78,y));
    level[j]=P[i+1];
  }
  for(let i=0;i<I.length;i++)weight[I[i]]++;
  for(let pass=0;pass<4;pass++){
    const sum=new Float32Array(count),mean=new Float32Array(count);
    for(let a=0;a<I.length;a+=3){
      const j=I[a],k=I[a+1],l=I[a+2];
      sum[j]+=field[k]+field[l];sum[k]+=field[l]+field[j];sum[l]+=field[j]+field[k];
      mean[j]+=level[k]+level[l];mean[k]+=level[l]+level[j];mean[l]+=level[j]+level[k];
    }
    for(let j=0;j<count;j++){
      field[j]=mix(field[j],sum[j]/(2*weight[j]),.68);
      level[j]=mix(level[j],mean[j]/(2*weight[j]),.75);
    }
  }
  const pos=[],uv=[],col=[],idx=[],island=new Int32Array(count).fill(-1),edge=new Map();
  function point(i){
    if(island[i]>=0)return island[i];
    const j=i*3,id=pos.length/3;
    const f=sqrt(step(-.027,.66,field[i])),h=thickness*drift[i]*f;
    const y=P[j+1]+max(.0008, h+min(.66*h,max(-.52*h,.95*(level[i]-P[j+1]))));
    const shade=.82+.165*f+.035*(drift[i]-1);
    pos.push(P[j]*(1+.39*h/W),y,P[j+2]*(1+.39*h/D));
    col.push(shade*.994,shade,shade*1.007);uv.push(.5+P[j]/W,.5+P[j+2]/D);
    return island[i]=id;
  }
  function border(a,b){
    const key=min(a,b)*count+max(a,b);
    if(edge.has(key))return edge.get(key);
    const t=min(.995,max(.005,field[a]/(field[a]-field[b])));
    const i=a*3,j=b*3,id=pos.length/3;
    const x=mix(P[i],P[j],t),y=mix(P[i+1],P[j+1],t),z=mix(P[i+2],P[j+2],t);
    // Terminate 1–4 mm inside the stone to avoid floating hems and coplanarity.
    const inside=min(.0035,thickness*.071,.007*min(W,H,D));
    pos.push(x-inside*mix(N[i],N[j],t),y-inside*mix(N[i+1],N[j+1],t),z-inside*mix(N[i+2],N[j+2],t));
    col.push(.785,.808,.844);uv.push(.5+x/W,.5+z/D);edge.set(key,id);return id;
  }
  for(let i=0;i<I.length;i+=3){
    const a=I[i],b=I[i+1],c=I[i+2],A=field[a]>0,B=field[b]>0,C=field[c]>0;
    if(!(A||B||C))continue;
    if(A&&B&&C){idx.push(point(a),point(b),point(c));continue;}
    const poly=[];
    if(A)poly.push(point(a));if(A!==B)poly.push(border(a,b));
    if(B)poly.push(point(b));if(B!==C)poly.push(border(b,c));
    if(C)poly.push(point(c));if(C!==A)poly.push(border(c,a));
    idx.push(poly[0],poly[1],poly[2]);if(poly.length===4)idx.push(poly[0],poly[2],poly[3]);
  }
  return idx.length?geometry(T,'Windpack / '+seed,pos,col,uv,idx):null;
}

// Winter dune grass: individual blades folded along a midrib; old outer leaves
// lie down while younger central ones project. UV.y remains a wind weight.
function marram(T,o={}){
  const seed=o.seed|0,r=rng(seed*23+91),L=max(.02,o.height||.26);
  const count=min(144,max(4,Math.round(o.blades||36))),n=min(18,max(3,Math.round(o.segments||7)));
  const p=[],c=[],uv=[],idx=[],drift=.15+.26*r(),lean=.12*(r()-.5);
  const phase=r()*TAU;
  for(let q=0;q<count;q++){
    const A=phase+q*2.39996323+.51*r(),dx=cos(A),dz=sin(A),out=sqrt(r());
    const len=L*(.57+.67*r())*(1-.23*out),rad=L*(.045+.22*out)*(.53+.69*r());
    const width=len*(.014+.027*r()),a=r()*1.9-.95,twist=1.5*(r()-.5);
    const bent=out>.72&&r()<.42,arc=.12+out*(.48+.39*r()),tilt=.07+.2*r(),broken=r()<.16;
    const yBase=.003*r(),warm=.07*r(),light=.79+.28*r(),root=p.length/3,flute=r()*TAU;
    for(let j=0;j<=n;j++){
      const t=j/n,u=broken?t*.73:t,bend=u*(tilt+u*arc*(bent?1.25:.67));
      const x=dx*(rad+len*bend)+len*drift*u*u;
      const z=dz*(rad+len*bend)+len*(lean+.034*sin(flute+4*u))*u*u;
      const y=yBase+len*u*(1-u*u*(bent ? .77:.33)*arc);
      const w=.5*width*(.93+.07*sin(5*u))*pow(1-.986*u,.70);
      const tAngle=A+a+twist*u,bx=-sin(tAngle),bz=cos(tAngle);
      const shade=light*(.50+.54*step(.02,.88,u))*(bent ? .83:1);
      for(let m=-1;m<=1;m++){
        const ridge=m===0?w*.48:0;
        p.push(x+m*w*bx+ridge*bz,y,z+m*w*bz-ridge*bx);
        const v=shade*(m===0?1.07:m===-1 ? .97:1);
        c.push(v*(1+warm),v,v*(1-1.6*warm));uv.push(.5+.5*m,t);
      }
      if(!j)continue;
      const i=root+j*3;
      for(let m=0;m<2;m++)idx.push(i-3+m,i+m,i-2+m,i-2+m,i+m,i+1+m);
    }
  }
  return geometry(T,'Dune grass / '+seed,p,c,uv,idx);
}
const api=Object.freeze({version:'1.0.0',boulder,marram});
host.NorthGeom=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);

