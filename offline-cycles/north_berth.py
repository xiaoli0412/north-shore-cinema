"""RIME / 416 • cold berth • Blender Cycles 
The hero mesh is the unmodified Sculta 0.4.6 Rig GLB (meters).
Blender coordinates: X starboard, +Y bow, +Z up. No geometry converted to photos."""
import bpy, math, os, sys, json, hashlib, time, random
from pathlib import Path
from mathutils import Vector
from math import sin,cos,pi,tanh,sinh,exp,sqrt
p=Path(__file__).resolve().parent
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
W,H,S=map(int,args[:3]) if args else (1024,720,24)
MODE=args[3] if len(args)>3 else 'preview'
start=time.monotonic()
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.engine='CYCLES'
backend=os.environ.get('RIME_DEVICE','CPU').upper()
devices=[]
scene.cycles.device='CPU'
if backend!='CPU':
 prefs=bpy.context.preferences.addons['cycles'].preferences
 prefs.compute_device_type=backend
 prefs.refresh_devices()
 for device in prefs.devices:
  device.use=(device.type==backend)
  if device.use:devices.append(dict(name=device.name,type=device.type,id=device.id))
 if not devices:raise RuntimeError('Requested '+backend+' but no such Cycles device is visible')
 scene.cycles.device='GPU'
scene.cycles.samples=S
scene.cycles.seed=642
scene.cycles.use_adaptive_sampling=True
scene.cycles.adaptive_threshold=.026 if S<64 else .015
scene.cycles.adaptive_min_samples=min(16,S)
try:
 scene.cycles.denoiser='OPTIX' if backend=='OPTIX' else 'OPENIMAGEDENOISE';scene.cycles.use_denoising=True
except TypeError:
 scene.cycles.use_denoising=False
scene.cycles.max_bounces=12
scene.cycles.diffuse_bounces=5
scene.cycles.glossy_bounces=7
scene.cycles.transmission_bounces=9
scene.cycles.transparent_max_bounces=9
scene.cycles.volume_bounces=2
scene.cycles.sample_clamp_indirect=15
scene.render.resolution_x=W
scene.camera=None
scene.render.resolution_y=H
scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG'
scene.render.image_settings.color_mode='RGB'
scene.render.image_settings.color_depth='16' if S>=48 else '8'
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.view_settings.exposure=.36
scene.view_settings.gamma=1
scene.world=bpy.data.worlds.new('Broken overcast / photographed CC0 HDRI')
world=scene.world;world.use_nodes=True;ns=world.node_tree.nodes;ls=world.node_tree.links
img=bpy.data.images.load(str(p/'snow_field_2_puresky_2k.hdr'),check_existing=True)
environment=ns.new('ShaderNodeTexEnvironment');environment.image=img
coordinates=ns.new('ShaderNodeTexCoord');rot=ns.new('ShaderNodeMapping');rot.inputs['Rotation'].default_value.z=math.radians(134)
ls.new(coordinates.outputs['Generated'],rot.inputs['Vector']);ls.new(rot.outputs[0],environment.inputs['Vector'])
ls.new(environment.outputs['Color'],ns.get('Background').inputs['Color'])
ns.get('Background').inputs['Strength'].default_value=1.34

rnd=random.Random(416)
def lin(v):return v/12.92 if v<.04045 else ((v+.055)/1.055)**2.4
def h(s):
 if isinstance(s,str):return tuple(lin(int(s[j:j+2],16)/255) for j in (0,2,4))+(1,)
 return (*s,1)
def mat(name,col,rough=.52,metal=0):
 m=bpy.data.materials.get(name) or bpy.data.materials.new(name);m.use_nodes=True
 n=m.node_tree.nodes;q=m.node_tree.links
 bs=n.get('Principled BSDF')
 bs.inputs['Base Color'].default_value=h(col);bs.inputs['Roughness'].default_value=rough;bs.inputs['Metallic'].default_value=metal
 m.diffuse_color=h(col);m.roughness=rough;m.metallic=metal
 return m,bs,n,q
def texture(n,q,scale,detail=2,stretch=(1,1,1),coordinate='Object',off=(0,0,0)):
 coord=n.new('ShaderNodeTexCoord');mp=n.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=stretch;mp.inputs['Location'].default_value=off
 q.new(coord.outputs[coordinate],mp.inputs[0])
 j=n.new('ShaderNodeTexNoise');j.inputs['Scale'].default_value=scale;j.inputs['Detail'].default_value=detail;j.inputs['Roughness'].default_value=.64
 q.new(mp.outputs[0],j.inputs['Vector'])
 return j.outputs['Fac']
def range_link(n,q,source,lo,hi,imin=0.,imax=1.):
 r=n.new('ShaderNodeMapRange')
 for name,value in [('From Min',imin),('From Max',imax),('To Min',lo),('To Max',hi)]:r.inputs[name].default_value=value
 q.new(source,r.inputs['Value']);return r.outputs[0]
def mixcol(n,q,fac,c0,c1,imin=0,imax=1):
 r=n.new('ShaderNodeValToRGB');r.color_ramp.elements[0].position=imin;r.color_ramp.elements[1].position=imax
 r.color_ramp.elements[0].color=h(c0);r.color_ramp.elements[1].color=h(c1);q.new(fac,r.inputs[0]);return r.outputs[0]
def bump(n,q,fac,out,dist=.0001,strength=.18,prev=None):
 nod=n.new('ShaderNodeBump');nod.inputs['Strength'].default_value=strength;nod.inputs['Distance'].default_value=dist
 q.new(fac,nod.inputs['Height'])
 if prev:q.new(prev,nod.inputs['Normal'])
 q.new(nod.outputs[0],out)
 return nod.outputs[0]
def coat(bs,t,r):
 bs.inputs['Coat Weight'].default_value=t;bs.inputs['Coat Roughness'].default_value=r
def newmesh(name,verts,faces,materials=None,mids=None,smooth=False):
 me=bpy.data.meshes.new(name);me.from_pydata(verts,[],faces);me.update()
 o=bpy.data.objects.new(name,me);scene.collection.objects.link(o)
 for m in (materials or []):me.materials.append(m)
 if smooth:me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
 if mids:me.polygons.foreach_set('material_index',mids)
 return o
def box(name,loc,scale,m,bevel=0,R=(0,0,0),sgs=3):
 x,y,z=map(lambda a:a*.5,scale)
 v=[(-x,-y,-z),(x,-y,-z),(x,y,-z),(-x,y,-z),(-x,-y,z),(x,-y,z),(x,y,z),(-x,y,z)]
 f=[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
 ob=newmesh(name,v,f,[m]);ob.location=loc;ob.rotation_euler=R
 if bevel:
  b=ob.modifiers.new('Rounded edges','BEVEL');b.width=bevel;b.segments=sgs
  n=ob.modifiers.new('Weighted normals','WEIGHTED_NORMAL');n.keep_sharp=True
 return ob
def profile(name,vs,rs,sides,m):
 u=Vector((0,0,1));pos=[Vector(a) for a in vs];v=[];f=[]
 for j,(a,r) in enumerate(zip(pos,rs)):
  T=(pos[min(j+1,len(pos)-1)]-pos[max(j-1,0)]).normalized()
  U=T.cross(u).normalized()
  if not U.length:U=T.cross(Vector((0,1,0))).normalized()
  V=T.cross(U).normalized()
  for k in range(sides):
   t=2*pi*k/sides;v.append(a+r*(cos(t)*U+sin(t)*V))
 for j in range(len(vs)-1):
  for k in range(sides):f.append((j*sides+k,j*sides+(k+1)%sides,(j+1)*sides+(k+1)%sides,(j+1)*sides+k))
 f.extend([tuple(range(sides-1,-1,-1)),tuple((len(vs)-1)*sides+u for u in range(sides))])
 return newmesh(name,v,f,[m],smooth=True)

# Real conductors and roughness, replace glTF game-tuned equivalents but preserve every mesh/pivot.
native=p/'SK-416-Rig.glb'
assert hashlib.sha256(native.read_bytes()).hexdigest()=='a61a52b6c04009c332b6d95e0ecb52e9b91eb89d2611779d0d5b15f4e1733967'
bpy.ops.import_scene.gltf(filepath=str(native))
boat=[o for o in scene.objects]
diel={}
for name,col,r,metal in [
 ('marineAlloy',(.71,.738,.755),.35,.98),('wetHull',(.62,.66,.682),.28,.985),('ink','29464b',.39,.12),
 ('enamel','c5c6b6',.37,.0),('nonskid','697c80',.74,.05),('cast',(.55,.6,.625),.47,.95),
 ('seal','232927',.72,.0),('rubber','263031',.63,.0),('chrome',(.71,.713,.713),.21,.998),
 ('drift','ad9e80',.71,.0),('pad','283334',.52,.0),('weave','c8ad7a',.72,.0),
 ('liner',(.51,.563,.58),.44,.93),('blaze','ba542c',.45,.003),('lamp','b88c46',.39,.0),
 ('dial','1d292c',.37,.0),('index','f4e9cd',.46,.012),('smoke','ffffff',.06,.0),
 ('power','343d3d',.55,.0),('reflect','e8dfc5',.61,.01),('nickel',(.65,.60,.48),.48,.92),
 ('weld',(.63,.642,.628),.487,.98),('fastener',(.74,.75,.75),.283,.99),
 ('wash',(.52,.535,.525),.45,.94),('rubrail','292e30',.69,.02),('wear','71796d',.58,.20),
 ('splash','ffffff',.046,.0),('graphite','333535',.62,.0),('tracer','88785f',.54,.37)]:
 if not bpy.data.materials.get(name):continue
 m,bs,n,q=mat(name,col,r,metal);diel[name]=m
 for nm in ['Alpha','Emission Strength','Coat Weight']:
  sock=bs.inputs[nm]
  for j in list(sock.links):q.remove(j)
 bs.inputs['Alpha'].default_value=1
 bs.inputs['Emission Strength'].default_value=.033 if name=='lamp' else 0
 if name=='lamp':bs.inputs['Emission Color'].default_value=h('c3893a')
 if name in ('smoke','splash'):
  bs.inputs['IOR'].default_value=1.49 if name=='smoke' else 1.333
  bs.inputs['Transmission Weight'].default_value=1
  bs.inputs['Roughness'].default_value=.027 if name=='smoke' else .039
  if name=='smoke':
   j=n.new('ShaderNodeVolumeAbsorption');j.inputs['Color'].default_value=(.76,.89,.91,1);j.inputs['Density'].default_value=1.9
   q.new(j.outputs[0],n.get('Material Output').inputs['Volume'])
  if hasattr(m,'surface_render_method'):m.surface_render_method='DITHERED'
  continue
 if metal>.8:
  s=texture(n,q,150,2,(.65,1.17,5.3),coordinate='Generated' if name in ('fastener','wash') else 'Object')
  q.new(range_link(n,q,s,max(.12,r-.10),min(.8,r+.12),.22,.84),bs.inputs['Roughness'])
  bs.inputs['Anisotropic'].default_value=.38 if name in ('marineAlloy','liner','cast') else .11
  bump(n,q,s,bs.inputs['Normal'],.00055 if name in ('marineAlloy','liner') else .00014,.24)
  if name=='wetHull':coat(bs,.19,.17)
  if name in ('weld','wash'):coat(bs,.055,.19)
 else:
  if name in ('weave','drift'):
   s=texture(n,q,550,2,(1,1,1));q.new(mixcol(n,q,s,'957e57','d2bd91',.18,.83),bs.inputs['Base Color'])
   bs.inputs['Sheen Weight'].default_value=.21;bump(n,q,s,bs.inputs['Normal'],.00072,.46)
  if name in ('rubber','pad','graphite','seal','rubrail','nonskid','power','enamel'):
   s=texture(n,q,333,2)
   q.new(range_link(n,q,s,r*.65,min(1.,r*1.31),.19,.86),bs.inputs['Roughness'])
   bump(n,q,s,bs.inputs['Normal'],.0004 if name=='nonskid' else .00019,.33 if name!='enamel' else .22)
  if name=='enamel':coat(bs,.19,.31)
  if name in ('blaze','pad'):coat(bs,.105,.28)
# Transparent glass if multiple glTF clones shared the IR copy; never disable the geometry.
for o in boat:
 if o.type=='MESH':o['geometry_provenance']='RIME-416-Precision / Sculta 0.4.6; unmodified Rig geometry'
 
# Physically dielectric water. Multiscale surface, actual geometry and bounded absorption volume.
water,wbs,n,l=mat('Inlet / filmed water IOR 1.333','fffefe',.095,0.)
wbs.inputs['Transmission Weight'].default_value=1;wbs.inputs['IOR'].default_value=1.333
cross=texture(n,l,1.15,3,(2.1,1.2,.35));dimple=texture(n,l,14.2,2,(1.25,2.8,.4))
l.new(range_link(n,l,cross,.055,.16,.21,.85),wbs.inputs['Roughness'])
X=bump(n,l,cross,wbs.inputs['Normal'],.024,.31)
bump(n,l,dimple,wbs.inputs['Normal'],.00343,.32,X)
vol=n.new('ShaderNodeVolumeAbsorption');vol.inputs['Color'].default_value=(.252,.462,.473,1);vol.inputs['Density'].default_value=.66;l.new(vol.outputs[0],n.get('Material Output').inputs['Volume'])
gentle=[(.033,4.2,.83,.54,.19),(.018,2.15,.42,.90,2.44),(.0133,1.24,.98,-.21,1.3),(.0072,.71,.55,-.76,.93),(.0031,.35,.38,.92,1.29),(.0014,.205,.967,.25,.22),(.00073,.128,.691,-.723,1.78)]
def wave(x,y):
 d=sqrt((x*1.26)**2+(y*.48)**2)
 shadow=.48+.52*(.5+.5*tanh((d-1.2)*1.3))
 A=shadow*sum(a*sin(2*pi/w*(ux*x+uy*y)+t+.30*sin(x*.19+y*.51)) for a,w,ux,uy,t in gentle)
 berth=.24*(1-tanh((x+1.83)*4))
 return A*(1-berth)+.008*cos(x*.57+y*.183)
N=307
gx=[sinh((i/(N-1)*2-1)*5.1)*1.62 for i in range(N)]
gy=[sinh((j/(N-1)*2-1)*5.1)*1.62 for j in range(N)]
verts=[(x,y,wave(x,y)) for y in gy for x in gx]
faces=[(j*N+i,j*N+i+1,(j+1)*N+i+1,(j+1)*N+i) for j in range(N-1) for i in range(N-1)]
edge=(list(range(N))+[j*N+N-1 for j in range(1,N)]+list(range(N*N-2,N*(N-1)-1,-1))+[j*N for j in range(N-2,0,-1)])
e0=len(verts);verts.extend([(verts[a][0],verts[a][1],-4.83) for a in edge])
for j,b in enumerate(edge):k=(j+1)%len(edge);faces.append((edge[k],b,e0+j,e0+k))
faces.append(tuple(reversed(range(e0,len(verts)))))
lake=newmesh('WATER / displaced closed volume',verts,faces,[water],smooth=True)
for o in [lake]:o['roughness']='0.055–0.16, wave geometry and shared Fresnel reflection / refraction'
gravel,bs,n,q=mat('Bed / basalt gravel','343b35',.82,0)
noise=texture(n,q,8,3)
q.new(mixcol(n,q,noise,'242e2d','4b5348',.10,.77),bs.inputs['Base Color']);bump(n,q,noise,bs.inputs['Normal'],.072,.55)
box('Submerged bed', (0,0,-4.84),(255,255,.1),gravel)

wood,bs,n,q=mat('Douglas fir / water-darkened weathering', '685749',.55,0)
f=texture(n,q,29,4,(.13,1.5,3.9));scale=texture(n,q,4.91,2,(.22,1.3,3.5))
q.new(mixcol(n,q,f,'302927','83715a',.21,.78),bs.inputs['Base Color'])
q.new(range_link(n,q,scale,.32,.70,.1,.84),bs.inputs['Roughness']);bump(n,q,f,bs.inputs['Normal'],.0023,.47)
coat(bs,.18,.28)
beam,bs,n,q=mat('End grain / older lower joists', '514940',.69,0)
s=texture(n,q,23,4,(1.6,5.2,.17));q.new(mixcol(n,q,s,'2e2b29','6f6250',.16,.85),bs.inputs['Base Color']);bump(n,q,s,bs.inputs['Normal'],.004,.52)
q.new(range_link(n,q,s,.43,.77,.20,.68),bs.inputs['Roughness'])
rope,bs,n,q=mat('Mooring painter / damp polyamide', 'bb9c64',.67,.0)
s=texture(n,q,600,2,(2,1,1));q.new(mixcol(n,q,s,'88785a','c3ad80',.21,.78),bs.inputs['Base Color']);bump(n,q,s,bs.inputs['Normal'],.00033,.38);bs.inputs['Sheen Weight'].default_value=.18
cold,bs,n,q=mat('304 stakes / oxide scale',(.62,.64,.62),.425,.97)
s=texture(n,q,37,2);q.new(range_link(n,q,s,.31,.62,.17,.78),bs.inputs['Roughness']);bump(n,q,s,bs.inputs['Normal'],.00041,.32)
snow,bs,n,q=mat('New snow / dry crushed grains', 'e1ebef',.727,0)
bs.inputs['Subsurface Weight'].default_value=.09;bs.inputs['Subsurface Radius'].default_value=(1.0,.63,.42);bs.inputs['Subsurface Scale'].default_value=.004
bs.inputs['IOR'].default_value=1.309
g=texture(n,q,277,2)
q.new(mixcol(n,q,g,'bfcdd2','edf3f3',.14,.75),bs.inputs['Base Color'])
q.new(range_link(n,q,g,.53,.86,.1,.87),bs.inputs['Roughness']);bump(n,q,g,bs.inputs['Normal'],.0038,.67)
# Plank ends, exposed gaps, round iron tops and winter coats.
# Wood grain runs along the long plank, exactly parallel to the length.
for j in range(59):
 y=-5.4+j*.175;z=.482+rnd.uniform(-.0036,.0036)
 o=box('Fir planking %02d'%j,(-1.92+rnd.uniform(-.010,.011),y,z),(1.89,.165,.061),wood,.006,R=(0,pi/2*0,pi/2),sgs=2)
 # Rotate in local space before configuring dimensions so wood mapping follows length.
 o.rotation_euler.z=0
 o.material_slots[0].material=wood
 for x in (-2.66,-1.182):
  if j%1==0:
   X=x+rnd.uniform(-.005,.004);Y=y+rnd.uniform(-.003,.003)
   # Recessed rings and safe edge bevels on meter-scale dock hardware.
   bvs=[(X+r*cos(k*2*pi/16),Y+r*sin(k*2*pi/16),z+Z) for r,Z in [(.012,.0289),(.012,.0305),(.0105,.0323),(.0078,.0328)] for k in range(16)]
   bfs=[(j*16+k,j*16+(k+1)%16,(j+1)*16+(k+1)%16,(j+1)*16+k) for j in range(3) for k in range(16)]
   bfs.append(tuple(range(48,64)));newmesh('Countersunk carriage bolt',bvs,bfs,[cold],smooth=True)
for x in [-2.629,-1.153]:
 box('Lower longitudinal joist', (x,-.335,.345),(.158,10.36,.216),beam,.009)
for y in [-4.51,-2.10,.326,2.804,4.20]:
 box('Cross runner',(-1.92,y,.263),(2.22,.203,.197),beam,.012)
 for x in [-2.63,-1.15]:
  box('Round water-worn pile', (x,y,-.371),(.238,.263,1.615),beam,.041,(rnd.random()*.015,.016,rnd.random()*.092),sgs=5)
  if x>-2:
   box('Wet rubber rub edge',(x+.122,y,.151),(.043,.247,.565),diel['rubrail'],.018)
for y in [-1.40,1.55,3.72]:
 box('Square cap mooring post',(-1.148,y,.631),(.129,.139,.39),beam,.021,(.0,.013,.014),sgs=4)
 box('Worn bollard galvanized cap',(-1.145,y,.822),(.14,.147,.027),cold,.010)
for x in [-2.811]:
 box('Outer fascia', (x,-.335,.375),(.084,10.38,.250),beam,.011)
 
def patch(name,x0,x1,y0,y1,z,height,noise=1,mat=snow,M=16,N=12):
 v=[];faces=[]
 phases=(rnd.uniform(0,6.28),rnd.uniform(0,6.28))
 for j in range(N+1):
  b=j/N
  for i in range(M+1):
   a=i/M
   x=x0+(x1-x0)*a+(.034+.052*a)*sin(b*9+phases[0])*noise+(.010+.013*a)*sin(b*23+phases[1])*noise
   y=y0+(y1-y0)*b+(.028+.023*abs(b-.5))*sin(a*11+phases[1])*noise
   shape=(sin(pi*a)*sin(pi*b))**.40
   r=(.49+.33*sin(x*24+y*13)+.18*cos(x*37-y*58))
   v.append((x,y,z+.0007+height*shape*(.77+.23*r)))
 for j in range(N):
  for i in range(M):
   k=j*(M+1)+i;faces.append((k,k+1,k+M+2,k+M+1))
 return newmesh(name,v,faces,[mat],smooth=True)
# High wind scours open deck, deposits are shallow on lee side, no blanket confetti.
for j,(a,b,l,r) in enumerate([
 (-5.35,-3.99,-2.83,-2.51),(-4.04,-3.21,-2.805,-2.58),(-2.77,-1.83,-2.88,-2.52),
 (-1.69,-.67,-2.81,-2.45),(-.51,.62,-2.68,-2.51),(.75,2.07,-2.81,-2.49),(2.22,4.58,-2.84,-2.41),
 (-4.04,-3.68,-1.24,-.994),(-1.644,-1.221,-1.31,-.994),(1.11,1.991,-1.13,-.994),
 (.498,.635,-2.11,-1.90),(-3.06,-2.78,-2.29,-2.085),(2.51,2.87,-1.92,-1.76)]):
 patch('Scoured granular drifts %02d'%j,l,r,a,b,.512,rnd.uniform(.009,.027))
for a in [(-.689,-.595,-1.65,-1.47,.432,.008),(-.635,-.405,-1.522,-1.37,.477,.008),
          (-.586,-.499,-1.522,-1.448,.475,.010),(-.514,-.353,-1.596,-1.496,.452,.012),
          (-.477,-.28,1.48,1.583,.452,.004),(-.26,-.058,1.507,1.573,.451,.007)]:
 patch('Wind settled crystals on boat lockers',*a,noise=.27,M=11,N=8)
# Two static lines with gravity-like sag, not a declared fluid/rope simulation.
for j,(B,P) in enumerate([
 ((-.672,1.069,.531),(-1.138,1.548,.689)),
 ((-.783,-1.808,.512),(-1.139,-1.40,.691))]):
 C=[tuple((1-t)*x+t*y-.048*sin(pi*t) if k==2 else (1-t)*x+t*y for k,(x,y) in enumerate(zip(B,P))) for t in [i/50 for i in range(51)]]
 for spin in range(1,49):
  a=spin*.25
  C.append((P[0]-.074*(1-cos(a)),P[1]+.059*sin(a),P[2]+.0021*spin))
 profile('Static looped dock painter %d'%j,C,[.0066]*len(C),14,rope)
 
# Wind-flattened snow over a far band of basalt. Image reference, not a site reconstruction.
landrock,bs,n,q=mat('Basalt / distant wet pilings and cliff', '516064',.81,0)
g=texture(n,q,1.12,5,(1.2,1.1,3.3));s=texture(n,q,4.7,3)
q.new(mixcol(n,q,g,'323b3d','5b6460',.135,.86),bs.inputs['Base Color'])
bump(n,q,s,bs.inputs['Normal'],.089,.32)
# Smooth BSDF transitions, not binary polygons: wind scour follows local
# steepness and concavity, with broken streaks away from flat summit ledges.
geometry=n.new('ShaderNodeNewGeometry')
normal=n.new('ShaderNodeSeparateXYZ');q.new(geometry.outputs['Normal'],normal.inputs[0])
position=n.new('ShaderNodeSeparateXYZ');q.new(geometry.outputs['Position'],position.inputs[0])
medium=texture(n,q,.32,4,(1.12,.67,.93),off=(9,5,3))
streak=texture(n,q,1.37,3,(1.55,.9,.38))
def calc(op,*vals):
 node=n.new('ShaderNodeMath');node.operation=op
 for i,x in enumerate(vals):
  if isinstance(x,(float,int)):node.inputs[i].default_value=x
  else:q.new(x,node.inputs[i])
 return node.outputs[0]
slopes=calc('ADD', normal.outputs['Z'],calc('MULTIPLY',calc('SUBTRACT',medium,.5),.62))
patchiness=calc('ADD',slopes,calc('MULTIPLY',calc('SUBTRACT',streak,.5),.19))
size=range_link(n,q,patchiness,0.,1.,.875,1.061)
height=range_link(n,q,position.outputs['Z'],.03,.95,1.04,11.83)
amount=calc('MULTIPLY',size,height)
shade=n.new('ShaderNodeMixRGB');q.new(amount,shade.inputs[0])
q.new(mixcol(n,q,g,'26393f','596464',.18,.77),shade.inputs[1]);q.new(mixcol(n,q,streak,'abbcc3','e8eced',.12,.82),shade.inputs[2])
q.new(shade.outputs[0],bs.inputs['Base Color'])
N=187;M=106
def hill(x,y):
 front=64+7.2*sin(x*.092)+6.4*sin(x*.201+.32)
 d=(y-front)
 start=max(0,min(1,d/16))
 back=x+6*sin(y*.16)
 peaks=3.1+10.3*exp(-((back-38)/20)**2)+6.2*exp(-((back+34)/43)**2)+4.2*exp(-((back+63)/39)**2)
 H=start*(.4+peaks*(.46+.54*exp(-((y-99)/68)**2)))
 H+=start*(1.18*sin(x*.255+y*.173)+.67*sin(x*.482-y*.224)+.18*sin(x*.978+y*.711)+.092*cos(x*1.62+y*.59))
 return H+max(-6,min(0,d*.3))
lv=[(-97+194*i/(N-1),45+120*j/(M-1),0.) for j in range(M) for i in range(N)]
lv=[(x,y,hill(x,y)) for x,y,_ in lv]
lf=[];mids=[]
for j in range(M-1):
 for i in range(N-1):
  a=j*N+i;x,y,z=lv[a];hx=abs(lv[a+1][2]-z)/1.57;hy=abs(lv[a+N][2]-z)/1.41
  lf.append((a,a+1,a+N+1,a+N));mids.append(int(z> .25 and sqrt(hx*hx+hy*hy)<(.65+.18*sin(x*.77+y*.44)+.08*sin(y*1.1)) and sin(x*.111-y*.33)+.4*sin(.38*y+x*.37)>-1.08))
newmesh('Distant north ridge / artist landscape',lv,lf,[landrock],smooth=True)
# Faint actual volume for distance separation; camera/exploration haze not realtime.
mist=bpy.data.materials.new('Snow air / optical extinction (finite region)');mist.use_nodes=True
n=mist.node_tree.nodes;n.remove(n.get('Principled BSDF'));s=n.new('ShaderNodeVolumeScatter');s.inputs['Color'].default_value=(.865,.910,.956,1);s.inputs['Density'].default_value=.00315;s.inputs['Anisotropy'].default_value=.26
mist.node_tree.links.new(s.outputs[0], n.get('Material Output').inputs['Volume'])
box('Air / 140m volume', (0,30,12),(170,158,25),mist)
 
# Irregular snowflakes in three depths with actual silhouette and lens blur.
# No post PNG compositing. Nearby flakes are deliberately sparse, as in a still.
flake,bs,n,q=mat('Falling snow / matte ice grains','ebf0f1',.78,0)
bs.inputs['Subsurface Weight'].default_value=.055
vv=[];ff=[]
def flake_mesh(x,y,z,r,turn):
 k=len(vv)
 center=Vector((x,y,z));A=Vector((cos(turn),sin(turn),.38+.47*rnd.random())).normalized()
 C=Vector((-.33,.52,.72)).cross(A).normalized()
 rr=r*(.53+.38*rnd.random())
 vv.extend([center+A*r, center+C*rr,center-A*r*.82,center-C*rr*.72,center+A.cross(C)*rr*.31,center-A.cross(C)*rr*.23])
 ff.extend((k+j,k+(j+1)%4,k+4) for j in range(4));ff.extend((k+(j+1)%4,k+j,k+5) for j in range(4))
for j in range(5100):
 x=rnd.uniform(-13,7);y=rnd.uniform(-4.5,27);z=rnd.uniform(.13,8)
 r=rnd.uniform(.00076,.00345)
 if abs(x)<.9 and abs(y)<2.4 and z<1.14:continue
 flake_mesh(x,y,z,r,rnd.uniform(0,2*pi))
for j in range(91):
 x=rnd.uniform(1.75,4.21);y=rnd.uniform(-5.55,-2.64);z=rnd.uniform(.28,1.88)
 flake_mesh(x,y,z,rnd.uniform(.00087,.0037),rnd.random()*tau if 'tau' in globals() else rnd.random()*2*pi)
newmesh('Snowfall / in-volume geometric grains',vv,ff,[flake],smooth=True)
 
def camera(name,loc,target,lens,fstop,focus):
 dat=bpy.data.cameras.new(name);ob=bpy.data.objects.new(name,dat);scene.collection.objects.link(ob)
 ob.location=loc;ob.rotation_euler=(Vector(target)-ob.location).to_track_quat('-Z','Y').to_euler()
 dat.lens=lens;dat.sensor_width=36;dat.sensor_fit='HORIZONTAL';dat.clip_start=.035;dat.clip_end=390
 dat.dof.use_dof=True;dat.dof.aperture_fstop=fstop;dat.dof.aperture_blades=9
 dat.dof.focus_distance=(Vector(focus)-ob.location).length;return ob
overview=camera('01 • full frame from stern-quarter', (4.82,-5.79,1.73),(-.34,.35,.45),42,5.6,(.35,-.18,.7))
helm=camera('02 • photographer at helm',(.92,-1.84,1.29),(.255,-.16,.78),42,5.6,(.35,-.48,.79))
scene.camera=helm if MODE=='cockpit' else overview
# Light topology flags are explicit. First pass uses full camera and material transport.
def evidence(dur,name):
 return dict(blender=bpy.app.version_string,engine=scene.render.engine,device=scene.cycles.device,deviceBackend=backend,devices=devices,threads=scene.render.threads,samples=scene.cycles.samples,maxBounces=scene.cycles.max_bounces,diffuse=scene.cycles.diffuse_bounces,glossy=scene.cycles.glossy_bounces,transmission=scene.cycles.transmission_bounces,transparent=scene.cycles.transparent_max_bounces,volumeBounces=scene.cycles.volume_bounces,adaptive=scene.cycles.use_adaptive_sampling,denoise=(scene.cycles.denoiser if scene.cycles.use_denoising else 'disabled – not in installed build'),resolution=[W,H],look=scene.view_settings.look,exposure=scene.view_settings.exposure,camera=scene.camera.name,APERTURE=scene.camera.data.dof.aperture_fstop,FOCUS=scene.camera.data.dof.focus_distance,renderTimeSec=round(dur,4),cameraLocation=list(scene.camera.location),cameraQuaternionWXYZ=list(scene.camera.rotation_euler.to_quaternion()),cameraTarget=[-.34,.35,.45] if MODE!='cockpit' else [.255,-.16,.78],sensorWidthMM=scene.camera.data.sensor_width,lensMM=scene.camera.data.lens,cameraAxis='GLB (X,Y,Z) to Blender (X,-Z,Y)',mesh=hashlib.sha256(native.read_bytes()).hexdigest(),hdr=hashlib.sha256((p/'snow_field_2_puresky_2k.hdr').read_bytes()).hexdigest(),fileSHA256=hashlib.sha256((p/name).read_bytes()).hexdigest())
def capture(name):
 t=time.monotonic()
 scene.render.filepath=str(p/name)
 bpy.ops.render.render(write_still=True)
 record=evidence(time.monotonic()-t,name);(p/(name+'.json')).write_text(json.dumps(record,indent=2))
 print('CYCLES_EVIDENCE',json.dumps(record),flush=True)
 if MODE=='hero' and not scene.cycles.use_denoising:
  scene.render.image_settings.file_format='OPEN_EXR'
  scene.render.image_settings.color_mode='RGB'
  scene.render.image_settings.color_depth='32'
  x=p/'North-Berth-Hero-Linear.exr'
  bpy.data.images['Render Result'].save_render(str(x),scene=scene)
  (p/'North-Berth-Hero-Linear.exr.json').write_text(json.dumps(dict(linear=True,blender=bpy.app.version_string,sha256=hashlib.sha256(x.read_bytes()).hexdigest(),rawPNG=record['fileSHA256'],resolution=[W,H]),indent=2))
if MODE=='save':
 for im in bpy.data.images:
  if im.source=='FILE':im.pack()
 scene.render.filepath='//North-Berth-Cycles.png';bpy.ops.wm.save_as_mainfile(filepath=str(p/'North-Berth-Cycles.blend'),compress=True)
if MODE=='pair':
 capture('North-Berth-On.png')
 scene.cycles.glossy_bounces=0;scene.cycles.transmission_bounces=0
 capture('North-Berth-Ablation.png')
elif MODE=='cockpit':capture('North-Berth-Cockpit.png')
elif MODE=='hero':capture('North-Berth-Hero.png')
elif MODE=='bright':capture('North-Berth-Bright-Proof.png')
else:capture('North-Berth-Preview.png')

