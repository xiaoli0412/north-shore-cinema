const ridgeMat=material(`
 void main(){
 vec3 normal=normalize(N);float d=distance(P,cameraPosition);
 float ravine=fb(.071*P.xz+P.y*.023);
 vec2 u=vec2(P.x+.47*P.z+2.*ravine,P.y-.054*P.z+.85*ravine);
 float a=fb(u*.091),fractures=fb((u+vec2(a*1.78,a*.45))*vec2(1.07,.254));
 float f=no(vec2(u.x*.154,u.y*1.053)),bend=.62*sin(.13*u.x)+1.52*a+.542*fractures;
 float bed=fb(vec2(.424*u.x,1.76*(u.y+bend))),channels=abs(fb(vec2(u.x*.22+.026*u.y,u.y*.061))-.451);
 vec2 sampleUV=vec2(u.x*.147,u.y*.186)+vec2(a*.14,.087*f);
 vec3 grains=texture2D(basaltC,sampleUV).rgb,nn=texture2D(basaltN,sampleUV).xyz*2.-1.;
 float shale=texture2D(basaltARM,vec2(sampleUV.x*1.11,sampleUV.y*.69)).r;
 float pocket=fb(vec2((u.x+ravine*1.36)*.77,u.y*.26));
 float base=normal.y+(fractures-.5)*.78+.41*(bed-.47)+.223*nn.x+(.29-channels)*.69+.17*(a-.53)+.282*(pocket-.496)-.071;
 float retention=smoothstep(.651,.927,base);
 float north=.77+.286*dot(normal,normalize(vec3(-.71,.71,.23)))+.12*nn.x;
 float exposed=1.-smoothstep(.13,.37,channels);
 vec3 rock=(vec3(.072,.089,.097)+grains*.875+.217*(fractures-.44)+.104*(bed-.57))*(.559+.487*north);
 vec3 snow=(vec3(.622,.685,.729)+.143*(a-.45)+.085*(bed-.46))*north;
 vec3 c=mix(rock*(.756+.256*shale),snow,retention*.967);
 float overhang=smoothstep(.43,.63,a)*smoothstep(.36,.62,pocket);
 c+=vec3(.054,.037,.022)*(1.-retention)*overhang;
 c*=.938+.109*smoothstep(.276,.65,pocket);
 float veil=smoothstep(.28,.78,fb(vec2(P.x*.023-t*.027,P.y*.088)+P.z*.002))*(1.-smoothstep(-5.,18.,P.y));
 c=mix(c,vec3(.652,.683,.709),.378*veil);
 gl_FragColor=vec4(air(c,d*(.913+exposed*.076),P.y),1.);
 }`);
function ridge(x,z){
 let arc=105+19*Math.cos(x*.027)-x*.19+9.31*fb(x*.086,z*.027,4);
 let shelf=(z-arc),spine=37+8*Math.sin(x*.056+3.4)+9.77*fb(x*.062,7.4);
 let f=sm(shelf,-31,2)*(1-sm(shelf,3,84))*sm(x,12,69);
 let headland=sm(z-9*fb(x*.093,2,4),113,131)*(1-sm(z,142,190))*sm(-x,28,82);
 let far=sm(z,158,231)*(1-sm(z,238,391))*(.84+.16*Math.sin(x*.027-.86)-.56*sm(x,-115,-23)*(1-sm(x,14,59)));
 let rise=spine*f+(21+4*Math.sin(x*.069))*headland+39*far;
 let rough=fb(x*.038+3,z*.032,6);
 let cuts=1-Math.abs(fb(x*.107+7.86,z*.047,5))*3.2;
 let ravine=sm(x,-8,86)*(1-sm(z,109,147))*Math.abs(fb(x*.071-.21*rough,z*.015,4))*22;
 let divide=sm(z,86,126)*(1-sm(z,136,188))*(1-sm(Math.abs(x+77+11*rough),4,33));
 let lift=rise*(.88+.61*rough)+sm(rise,0,19)*(9*fb(x*.073,z*.065,4)+3.4*cuts-ravine)+divide*11.9;
 let crest=sm(rise,4,27),flute=Math.abs(fb(x*.216+1.72*rough,z*.024,4));
 let sills=.117*Math.tanh(2.9*Math.sin(lift*1.37+4.7*rough));
 return -6+lift+crest*(sills+Math.min(1.,4.4*flute)*.53-.54-.73*(1-sm(flute,0,.062)))
}
// Narrow longitudinal tiles let the browser reject hidden slopes, while a
// non-uniform grid resolves the sea-facing layers and the smaller gullies.
const ridgePanels=[];
for(let tile=0;tile<14;tile++){
 let g=grid(72,322,(u,v)=>{let q=(u+tile)/7-1,x=q*(126+129*q*q*q*q);
 let z=37+179*v+101*v**4;return [x,ridge(x,z),-z]});
 let o=mesh(g,ridgeMat);o.name='North / basalt '+tile;ridgePanels.push(o);
 let back=new T.Mesh(g,ridgeMat);back.rotation.y=PI;back.position.set(32,-7,5);back.name='South / basalt '+tile;scene.add(back)
}
