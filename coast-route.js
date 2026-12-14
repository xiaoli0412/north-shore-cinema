// Metres along the route, positive z = map north; Three.js uses world -Z.
const routeEnds=[-5.2,98.6];
function axis(z){
 const old=1.12-.171*z+2.2*Math.sin((z-4)*.085)+.00184*z*z;
 const inland=-.61+3.9*sm(z,34,52)+2.67*sm(z,50,68)-7.82*sm(z,70,97)+.58*Math.sin(.26*z);
 return mix(old,inland,sm(z,18,39))
}
const splitAt=z=>sm(z,28,48)*(1-sm(z,73,94));
const outerPath=z=>axis(z)-splitAt(z)*(5.65+.42*Math.sin(z*.223));
const terrace=z=>1.98*sm(z,28,50)+2.18*sm(z,47,69)-2.68*sm(z,72,99);
function oldCorridor(z){
 const a=axis(z),left=outerPath(z)-3.18-.94*sm(z,11,18)*(1-sm(z,24,29))-.5*Math.cos(z*.24);
 return [left,a+4.36+.9*Math.sin(z*.182)+1.06*sm(z,47,71)];
}
const waypoints=[
 {x:-.63,z:0,label:'潮雪起点',detail:'北向 · 沿车辙上行'},
 {x:axis(23)-2.64,z:23,label:'近岸岬角',detail:'海滩与高路将分开'},
 {x:axis(49),z:49,label:'岩脊弯道',detail:'左边是临海小径'},
 {x:axis(70)+.55,z:70,label:'背风台',detail:'向西看潮水与海岬'},
 {x:axis(95)-.38,z:95,label:'海崖尽头',detail:'可原路返回'}
];
function coastHeight(x,z){
 let a=axis(z),delta=x-a,lane=Math.abs(delta),split=splitAt(z);
 let tx=x-outerPath(z),side=Math.abs(tx),ledgeBlend=sm(z,18,38);
 let coastalCut=split*sm(-delta,.23,5.2);
 let crown=terrace(z)-2.44*coastalCut;
 let windbank=.24+.83*fb(x*.183,z*.184,5)+.124*fb(x*.71,z*.46,3);
 let rise=sm(delta,3.94,17.07)*(2.43+3.32*fb(x*.036,z*.046,4));
 let loc=hypsoBase(x,z);
 let shoe=sm(split,.2,.78)*(1-sm(side,.51,1.23));
 loc=mix(loc,.067+windbank*.171+.046*fb(x*.7,z*.7,3)+.016*fb(x*3.61,z*3.48,3),shoe);
 let cape=-delta-5.7*split+1.23*Math.sin(z*.143)+.36*Math.sin(z*.41);
 let ledge=sm(cape,3.43,10.27);
 let base=mix(loc+rise,windbank+rise,sm(lane,4+split*3,15));
 let low=base+crown-(4.6+crown)*ledge;
 low-=sm(z,98.62,112.2)*(4.15+terrace(116));
 return mix(loc+sm(x,5,32)*(2.18+3.71*fb(x*.036,z*.046,4))-4.05*sm(-x-.084*z,2.35,14),low,ledgeBlend)
}
const houseAt={x:11.75,z:26.5,y:.245,face:6.035},wharfZ=7.42;
function onPier(x,z){return Math.abs(z-wharfZ)<=.892&&x>=-14.44&&x< -1.96}
function deckHeight(x){return .383-1.697*sm(-x,2.45,10.84)}
function onStep(x,z){return Math.abs(z-houseAt.z)<1.32&&x>4.36&&x<houseAt.face}
function corridor(z){
 let [l,r]=oldCorridor(z);
 if(Math.abs(z-wharfZ)<=.892)l=-14.44;
 if(Math.abs(z-houseAt.z)<12.52)r=Math.max(r,houseAt.face-.259);
 return [l,r]
}
function houseCourt(x,z){return x>3.92&&x<17.55&&Math.abs(z-houseAt.z)<11.90}
function ground(x,z){
 let y=coastHeight(x,z),dx=Math.abs(x-houseAt.x),dz=Math.abs(z-houseAt.z);
 if(dx<9.30&&dz<15.98){
 let w=(1-sm(dx,7.23,9.30))*(1-sm(dz,11.81,15.98));
 y=mix(y,houseAt.y+.025*fb(x*2.1,z*2.11,3)-.001,w)
 }
 if(Math.abs(z-wharfZ)<1.75&&x<-.9)y=mix(y,Math.min(y,deckHeight(x)-.092),1-sm(Math.abs(z-wharfZ),1,1.75));
 return y
}
function floorAt(x,z){
 if(onPier(x,z))return deckHeight(x);
 if(onStep(x,z))return houseAt.y+(x>5.33?.36:x>4.91?.24:.12);
 return ground(x,z)
}
waypoints.splice(1,0,{x:-12.9,z:wharfZ,label:'冬泊',detail:'栈桥尽头 E 登艇'});
waypoints.splice(3,0,{x:4,z:houseAt.z,label:'雪屋',detail:'门右蓝窗 · K 近看'});
const routeGLSL=`
 float nsAxis(float z){
 float old=1.12-.171*z+2.2*sin((z-4.)*.085)+.00184*z*z;
 float inland=-.61+3.9*smoothstep(34.,52.,z)+2.67*smoothstep(50.,68.,z)-7.82*smoothstep(70.,97.,z)+.58*sin(.26*z);
 return mix(old,inland,smoothstep(18.,39.,z));}
 float nsFork(float z){return smoothstep(28.,48.,z)*(1.-smoothstep(73.,94.,z));}
 float nsLowPath(float z){return nsAxis(z)-nsFork(z)*(5.65+.42*sin(z*.223));}
`;