"""Original reference-shaped CC0 MakeHuman head. No user photo or projection.
Run with Blender 4.3+: blender -b --python build_head.py -- OUTDIR
Inputs are pinned MakeHuman base.obj and shape targets (LICENSE.ASSETS CC0).
"""
import bpy, math, os, sys, random, bmesh
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree
ROOT=Path(os.environ.get("AMK_ASSET_DIR",Path(__file__).resolve().parent)); OUT=Path(sys.argv[sys.argv.index('--')+1]);OUT.mkdir(exist_ok=True,parents=True)
data=ROOT/'makehuman/data';verts=[];uvs=[];groups={};group=''
for line in (data/'3dobjs/base.obj').open():
 a=line.split()
 if not a:continue
 if a[0]=='v':verts.append(Vector(tuple(map(float,a[1:4]))))
 elif a[0]=='vt':uvs.append(tuple(map(float,a[1:3])))
 elif a[0]=='g':group=a[1];groups.setdefault(group,[])
 elif a[0]=='f':
  groups[group].append([(int(x.split('/')[0])-1,int(x.split('/')[1])-1) for x in a[1:]])
# Average generic young adult masculine template; no ethnicity is inferred from the photo.
for name in ['african-male-young','asian-male-young','caucasian-male-young']:
 for line in (data/'targets/macrodetails'/f'{name}.target').open():
  q=line.split()
  if len(q)==4 and q[0].isdigit():verts[int(q[0])]+=Vector(tuple(map(float,q[1:])))/3
weights={'head/head-oval':.27,'head/head-scale-horiz-decr':.08,'chin/chin-width-decr':.13,'chin/chin-height-incr':.18,'chin/chin-prominent-incr':.12,'nose/nose-width2-decr':.10,'nose/nose-scale-vert-incr':.12,'nose/nose-point-width-decr':.18,'nose/nose-hump-decr':.24,'mouth/mouth-upperlip-volume-incr':.025,'mouth/mouth-lowerlip-volume-incr':.075,'eyebrows/eyebrows-trans-down':.18,'eyes/l-eye-scale-decr':-.12,'eyes/r-eye-scale-decr':-.12}
for name,w in weights.items():
 for line in (data/'targets'/f'{name}.target').open():
  q=line.split()
  if len(q)==4 and q[0].isdigit():verts[int(q[0])]+=Vector(tuple(map(float,q[1:])))*w
# Origin at chin/neck, front in Blender -Y (glTF +Z), real metre scale.
Y0=7.10; Z0=.56; S=.10
def convert(v):return Vector((v.x*S,-(v.z-Z0)*S,(v.y-Y0)*S))
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
def mat(name,color,rough=.65,metal=0):
 m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*color,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
 return m
skin=mat('AMK sculpt skin',(.43,.245,.145),.61)
# Paint broad anatomically motivated variations on the 3-D mesh, not a photograph.
nodes=skin.node_tree.nodes;bs=nodes.get('Principled BSDF');bs.inputs['Subsurface Weight'].default_value=.065
vc=nodes.new('ShaderNodeVertexColor');vc.layer_name='SkinTone';
tex=nodes.new('ShaderNodeTexImage');tex.image=bpy.data.images.load(str(ROOT/'skin-game.jpg'));skin.node_tree.links.new(tex.outputs['Color'],bs.inputs['Base Color'])
noise=nodes.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=650;noise.inputs['Detail'].default_value=2;noise.inputs['Roughness'].default_value=.62
bump=nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.11;bump.inputs['Distance'].default_value=.0012;skin.node_tree.links.new(noise.outputs['Fac'],bump.inputs['Height']);skin.node_tree.links.new(bump.outputs['Normal'],bs.inputs['Normal'])
def smooth(x,a,b):q=max(0,min(1,(x-a)/(b-a)));return q*q*(3-2*q)
def mix(a,b,w):return tuple(x+(y-x)*w for x,y in zip(a,b))
def make_mesh(name,coords,polys,material,uvsets=None):
 me=bpy.data.meshes.new(name);me.from_pydata(coords,[],polys);me.update();ob=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(ob);ob.data.materials.append(material)
 for p in me.polygons:p.use_smooth=True
 if uvsets:
  uv=me.uv_layers.new(name='UVMap')
  for poly,us in zip(me.polygons,uvsets):
   for loop,tex in zip(poly.loop_indices,us):uv.data[loop].uv=tex
 return ob
# Preserve complete anatomical topology, omit all body below the upper neck.
faces=[f for f in groups['body'] if min(verts[i].y for i,_ in f)>6.18]
indices=sorted({i for f in faces for i,_ in f});index={v:i for i,v in enumerate(indices)}
head=make_mesh('AMK_head_anatomy',[convert(verts[i]) for i in indices],[[index[i] for i,_ in f] for f in faces],skin,[[uvs[t] for _,t in f] for f in faces])
colors=head.data.color_attributes.new(name='SkinTone',type='FLOAT_COLOR',domain='POINT')
for v,old in zip(head.data.vertices,indices):
 x,y,z=verts[old];front=smooth(z,.70,1.15)
 c=(.46,.267,.166)
 # lightly warm cheeks and ears, realistic upper eyelid dimness.
 warm=math.exp(-((abs(x)-.48)/.27)**2-((y-7.73)/.32)**2)*front
 c=mix(c,(.47,.214,.133),warm*.22)
 eye=math.exp(-((abs(x)-.30)/.28)**2-((y-8.01)/.16)**2)*front
 c=mix(c,(.31,.175,.115),eye*.23)
 # actual lip surface lies at central mouth coordinates, saturate gently.
 lip=math.exp(-(x/.29)**6-((y-7.34)/.078)**4)*smooth(z,1.23,1.49)
 c=mix(c,(.37,.145,.117),lip*.58)
 # jaw and upper-lip stubble use subtle pigment; no decal or texture projection.
 chin=math.exp(-((y-7.02)/.20)**2-(x/.49)**4)*front
 jaw=math.exp(-((abs(x)-.52)/.16)**2-((y-7.29)/.33)**2)*front
 moust=math.exp(-((y-7.47)/.045)**2-((abs(x)-.13)/.15)**2)*front
 c=mix(c,(.165,.103,.069),max(chin*.43,jaw*.44,moust*.44))
 random.seed(old);variation=(random.random()-.5)*.018
 colors.data[v.index].color=(*tuple(max(0,t+variation) for t in c),1)
# Cut the anatomical lower neck at a clean continuous collar height. The
# previous whole-face cut created a jagged visible edge on the t-shirt.
# Bisect interpolates existing generic UVs and keeps the boundary below the
# collar, with no photo or extra body data.
bm=bmesh.new();bm.from_mesh(head.data)
bmesh.ops.bisect_plane(bm,geom=list(bm.verts)+list(bm.edges)+list(bm.faces),dist=.00001,plane_co=Vector((0,0,(6.48-Y0)*S)),plane_no=Vector((0,0,1)),clear_inner=True,clear_outer=False)
bm.to_mesh(head.data);bm.free();head.data.update()
# Geometry lookup for eyebrow/beard hairs and scalp offsets.
bvh=BVHTree.FromPolygons([v.co.copy() for v in head.data.vertices],[tuple(p.vertices) for p in head.data.polygons])
def front_point(x,z):
 hit,normal,_,_=bvh.ray_cast(Vector((x,-.24,z)),Vector((0,1,0)),.5)
 return (hit,normal) if hit else (None,None)
# Real eyeballs: geometry of original MakeHuman helper positions; dark brown iris.
white=mat('Eyes sclera',(.53,.47,.41),.36);iris=mat('Dark brown iris',(.028,.015,.009),.39);pupil=mat('Pupil',(.006,.005,.004),.18);edge=mat('Iris rim',(.028,.018,.012),.36)
for side in ['l','r']:
 ids=sorted({i for f in groups[f'helper-{side}-eye'] for i,_ in f});pts=[convert(verts[i]) for i in ids];center=sum(pts,Vector())/len(pts);r=.014
 # actual socket helper globe; orient front-facing iris to normal viewing direction.
 bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=20,radius=r,location=center);eye=bpy.context.object;eye.name=f'{side}_eye_globe';eye.data.materials.append(white)
 for p in eye.data.polygons:p.use_smooth=True
 def disk(name,inner,outer,m):
  vs=[];fs=[];n=40
  for rr in [inner,outer]:
   for i in range(n):
    a=i*2*math.pi/n;h=math.sqrt(max(0,r*r-rr*rr));vs.append(center+Vector((rr*math.cos(a),-h-.0003,rr*math.sin(a))))
  for i in range(n):fs.append((i,(i+1)%n,(i+1)%n+n,i+n))
  return make_mesh(name,vs,fs,m)
 disk(side+'_iris',.0026,.0055,iris);disk(side+'_limbal_ring',.0055,.0061,edge);disk(side+'_pupil',0,.0026,pupil)
# Fit actual CC0 hair asset to the revised anatomical mesh with its
# MakeHuman barycentric garment mapping. This is a true textured hair surface
# with transparent strands; no user portrait is used.
def fit_proxy(folder,stem,material,texture_path=None):
 path=ROOT/'system'/folder/stem
 obj=path.with_suffix('.obj');mh=path.with_suffix('.mhclo')
 pv=[];pu=[];pf=[]
 for line in obj.open():
  a=line.split()
  if not a:continue
  if a[0]=='v':pv.append(Vector(tuple(map(float,a[1:4]))))
  elif a[0]=='vt':pu.append(tuple(map(float,a[1:3])))
  elif a[0]=='f':pf.append([(int(t.split('/')[0])-1,int(t.split('/')[1])-1) for t in a[1:]])
 scales=[1.,1.,1.];result=[];in_verts=False
 for line in mh.open():
  a=line.split()
  if not a or a[0].startswith('#'):continue
  if a[0] in ['x_scale','y_scale','z_scale']:
   axis=['x_scale','y_scale','z_scale'].index(a[0]);scales[axis]=abs(verts[int(a[1])][axis]-verts[int(a[2])][axis])/float(a[3])
  elif a[0]=='verts':in_verts=True
  elif in_verts:
   if len(a)==1 and a[0].isdigit():result.append(verts[int(a[0])].copy())
   elif len(a)==9 and a[0].isdigit():
    vv=sum((verts[int(a[i])]*float(a[i+3]) for i in range(3)),Vector())
    vv+=Vector(tuple(float(a[i+6])*scales[i] for i in range(3)));result.append(vv)
   else:break
 assert len(result)==len(pv),(stem,len(result),len(pv))
 ob=make_mesh(stem,[convert(v) for v in result],[[i for i,_ in f] for f in pf],material,[[pu[t] for _,t in f] for f in pf])
 if texture_path:
  n=material.node_tree.nodes;bs=n.get('Principled BSDF');im=n.new('ShaderNodeTexImage');im.image=bpy.data.images.load(str(texture_path))
  material.node_tree.links.new(im.outputs['Color'],bs.inputs['Base Color']);material.node_tree.links.new(im.outputs['Alpha'],bs.inputs['Alpha'])
  material.surface_render_method='DITHERED';material.use_backface_culling=False
 return ob
rng=random.Random(816)
hair=mat('CC0 textured short hair',(.021,.015,.011),.90);dark=mat('Trimmed facial hair',(.041,.024,.013),.89)
hair_model=fit_proxy('hair/short01','short01',hair,ROOT/'hair-game.png');hair.node_tree.nodes.get('Principled BSDF').inputs['Specular IOR Level'].default_value=.06
for v in hair_model.data.vertices:
 v.co.z+=.022*max(0,min(1,(v.co.z-.14)/.07))
# Original wavy raised locks, rooted in the actual scalp mesh. No photo,
# no image projection. Low-poly ribbon bundles follow smooth curves.
lock_mat=mat("Original layered dark hair",(.018,.012,.009),.94)
lock_mat.node_tree.nodes.get("Principled BSDF").inputs["Specular IOR Level"].default_value=.045
locks_v=[];locks_f=[];lock_colors=[]
for i in range(230):
 x=rng.uniform(-.069,.069);y=rng.uniform(-.065,.045)
 co,n,_,_=bvh.ray_cast(Vector((x,y,.38)),Vector((0,0,-1)),.33)
 if co is None or co.z<.139 or n.z<.24:continue
 lateral=.012*math.sin(29*x+13*y)+rng.uniform(-.009,.009)
 back=.017+rng.random()*.016
 lift=.013+rng.random()*.013
 w=rng.uniform(.0018,.0039);start=len(locks_v)
 for k in range(7):
  t=k/6;center=co+n*.002+Vector((lateral*t+.003*math.sin(math.pi*t),back*t,lift*math.sin(math.pi*t*.94)+.004*t))
  width=w*(math.sin(math.pi*(.08+.91*t))**.58)
  locks_v.extend([center+Vector((-width,0,.0012)),center,center+Vector((width,0,.0012))])
  shade=(.65+rng.random()*.30)*(1.06-.18*t)
  lock_colors.extend([(shade,shade*.82,shade*.69,1)]*3)
 for k in range(6):
  a=start+3*k;b=a+3
  locks_f.extend([(a,b,b+1,a+1),(a+1,b+1,b+2,a+2)])
if locks_v:
 locks=make_mesh("Original waves on sculpted scalp",locks_v,locks_f,lock_mat)
 vc=locks.data.color_attributes.new(name="HairShade",type="FLOAT_COLOR",domain="POINT")
 for i,c in enumerate(lock_colors):vc.data[i].color=c
 nl=lock_mat.node_tree.nodes;col=nl.new("ShaderNodeVertexColor");col.layer_name="HairShade";mix=nl.new("ShaderNodeMixRGB");mix.blend_type="MULTIPLY";mix.inputs[0].default_value=1;mix.inputs[1].default_value=(.031,.021,.015,1);lock_mat.node_tree.links.new(col.outputs["Color"],mix.inputs[2]);lock_mat.node_tree.links.new(mix.outputs[0],nl.get("Principled BSDF").inputs["Base Color"])
for folder,stem in [('eyebrows/eyebrow001','eyebrow001'),('eyelashes/eyelashes01','eyelashes01')]:
 path=ROOT/'system'/folder/(stem+'.png')
 if path.exists() and (ROOT/'system'/folder/(stem+'.mhclo')).exists():
  proxy=fit_proxy(folder,stem,mat(stem,(.032,.022,.014),.88),ROOT/'brow-game.png' if stem=='eyebrow001' else path)
  if stem=='eyebrow001':
   for side in [-1,1]:
    vv=[v for v in proxy.data.vertices if v.co.x*side>=0];center=sum(v.co.z for v in vv)/max(1,len(vv))
    for v in vv:v.co.z=center+(v.co.z-center)*1.21
# Individual facial hairs follow actual front of the head rather than a flat image.
rv=[];rf=[]
def bristle(x,z,length,angle,width):
 co,n=front_point(x,z)
 if co is None or -n.y<.3:return
 d=Vector((math.sin(angle),-.08,math.cos(angle))).normalized();side=d.cross(n).normalized()*width
 co+=n*.0008;q=len(rv);rv.extend([co-side,co+side,co+d*length+n*.0005]);rf.append((q,q+1,q+2))
for side in [-1,1]:
 # trimmed moustache and jaw line, based on general visible reference features.
 for i in range(240):
  t=rng.random();x=side*(.006+.022*t);z=.036+.002*math.sin(t*math.pi)+rng.uniform(-.003,.003)
  bristle(x,z,rng.uniform(.00045,.00095),2.5*side,.00013)
 for i in range(480):
  t=rng.random();x=side*(.011+.044*t);z=-.005+.050*t**1.7+rng.uniform(-.005,.004)
  bristle(x,z,rng.uniform(.0009,.00185),math.pi,.00018)
make_mesh('Brows_and_trimmed_facial_hairs',rv,rf,dark)
# Export only the constructed head hierarchy. No original human body or user photo is exported.
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=str(OUT/'amk-anatomical-head.glb'),export_format='GLB',use_selection=True,export_yup=True,export_materials='EXPORT')
# Separate neutral-light renders, actual 3-D geometry.
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=36;scene.cycles.use_denoising=False;scene.render.resolution_x=900;scene.render.resolution_y=900;scene.render.resolution_percentage=100
scene.world.color=(.12,.12,.12);scene.view_settings.view_transform='AgX'
def look(obj,point):obj.rotation_euler=(Vector(point)-obj.location).to_track_quat('-Z','Y').to_euler()
def light(name,pos,energy,size,color):
 bpy.ops.object.light_add(type='AREA',location=pos);o=bpy.context.object;o.name=name;o.data.energy=energy;o.data.shape='DISK';o.data.size=size;o.data.color=color;look(o,(0,0,.06))
light('Key',(-.30,-.4,.42),8,.28,(1,.92,.84));light('Fill',(.30,-.32,.15),4,.30,(.83,.90,1));light('Rim',(.14,.22,.32),5,.22,(1,.94,.88))
bpy.ops.object.camera_add(location=(0,-.65,.075));cam=bpy.context.object;cam.data.lens=76;scene.camera=cam;look(cam,(0,0,.075))
for name,pos in [('front',(0,-.65,.075)),('three-quarter',(.35,-.53,.10)),('side',(.60,-.10,.09))]:
 cam.location=pos;look(cam,(0,0,.07));scene.render.filepath=str(OUT/(name+'.png'));bpy.ops.render.render(write_still=True)
print('head faces',len(faces),'verts',len(indices),'glb', (OUT/'amk-anatomical-head.glb').stat().st_size)
