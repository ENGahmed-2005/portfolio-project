"""Original CC0 anatomical head and body, licensed original AMK city skeleton
and animations repurposed for the player only. No user photo is present.
Run: blender -b --python build_full_character.py -- output-dir
"""
import pathlib,sys,os
HERE=pathlib.Path(__file__).resolve().parent
# Reuse the current genuine head build through its geometry stage.
src=(HERE/'build_head_refined.py').read_text().split('# Export only the constructed head hierarchy.')[0]
exec(compile(src,str(HERE/'build_head_refined.py'),'exec'))
import json,bmesh
from mathutils.kdtree import KDTree
head_objs=[o for o in bpy.data.objects if o.type=='MESH']
# Full MakeHuman body in metre coordinates. No uncovered torso mesh exported.
FS=.103;GROUND=-8.187
def world(v):return Vector((v.x*FS,-v.z*FS,(v.y-GROUND)*FS))
def full_from_head(v):return Vector((v.x*FS/S,v.y*FS/S-Z0*FS,v.z*FS/S+(Y0-GROUND)*FS))
source_coords=[world(v) for v in verts]
rig=json.load(open(data/'rigs/default.mhskel'));raw_weights=json.load(open(data/'rigs/default_weights.mhw'))['weights']
def joint(name):
 b=rig['bones'][name];inds=rig['joints'][b['head']];return sum((source_coords[i] for i in inds),Vector())/len(inds)
def collapse(name):
 side='_L' if name.endswith('.L') else '_R' if name.endswith('.R') else ''
 if name.startswith(('upperarm','shoulder')):return 'UpperArm'+side
 if name.startswith('lowerarm'):return 'LowerArm'+side
 if name.startswith(('wrist','finger','metacarpal')):return 'Hand'+side
 if name.startswith('upperleg'):return 'UpperLeg'+side
 if name.startswith('lowerleg'):return 'LowerLeg'+side
 if name.startswith(('foot','toe')):return 'Foot'+side
 if name.startswith(('pelvis','root')):return 'Hips'
 if name.startswith(('spine05','spine04')):return 'Spine'
 if name.startswith(('spine','breast','clavicle')):return 'Chest'
 if name.startswith('neck'):return 'Neck'
 return 'Head'
baseweights=[{} for _ in verts]
for name,entries in raw_weights.items():
 bone=collapse(name)
 for index,w in entries:baseweights[index][bone]=baseweights[index].get(bone,0.)+float(w)
def normalize(weights):
 a=sorted(((b,w) for b,w in weights.items() if w>.0001),key=lambda a:a[1],reverse=True)[:4];total=sum(w for _,w in a)
 return {b:w/total for b,w in a} if total>0 else {}
for i in range(len(baseweights)):baseweights[i]=normalize(baseweights[i])
kd=KDTree(len(source_coords));
for i,v in enumerate(source_coords):
 if baseweights[i]:kd.insert(v,i)
kd.balance()
# Import the old rig (its CC-BY attribution retained). Preserve actual animation actions.
bpy.ops.import_scene.gltf(filepath=str(Path(os.environ.get('AMK_BASE_RIG',HERE.parent.parent/'public/models/gaza-avatar.glb'))))
arm=next(o for o in bpy.data.objects if o.type=='ARMATURE');arm.data.pose_position='REST'
old=next(o for o in bpy.data.objects if o.type=='MESH' and o.name.startswith('Casual_Man'))
heads={b.name:b.head_local.copy() for b in arm.data.bones}
# Fit anatomy to the proven game skeleton by bone segment transforms and
# blended official skin weights, retaining the original walk/run/idle tracks.
source_names={'Hips':'root','Spine':'spine03','Chest':'spine01','Neck':'neck01','Head':'head'}
for side in ['L','R']:
 for a,b in [('UpperArm','upperarm01'),('LowerArm','lowerarm01'),('Hand','wrist'),('UpperLeg','upperleg01'),('LowerLeg','lowerleg01'),('Foot','foot')]:source_names[a+'_'+side]=b+'.'+side
trans={}
from mathutils import Quaternion
for old_name,src_name in source_names.items():
 origin=joint(src_name);target=heads[old_name];rot=Quaternion((1,0,0,0));factor=1.
 side=old_name[-2:] if old_name.endswith(('_L','_R')) else ''
 following={'UpperArm':'LowerArm','LowerArm':'Hand','UpperLeg':'LowerLeg','LowerLeg':'Foot'}.get(old_name[:-2]) if side else None
 if following:
  next_b=following+side;svec=joint(source_names[next_b])-origin;tvec=heads[next_b]-target;rot=svec.rotation_difference(tvec);factor=tvec.length/max(svec.length,.0001)
 elif old_name.startswith('Hand'):
  rot=trans['LowerArm'+side][2] if 'LowerArm'+side in trans else rot
 trans[old_name]=(origin,target,rot,factor)
def transformed(v,weights):
 if not weights:return v.copy()
 return sum(((trans[b][1]+trans[b][2]@((v-trans[b][0])*trans[b][3]))*w for b,w in weights.items() if b in trans),Vector())
def weights_at(i):
 if baseweights[i]:return baseweights[i]
 _,index,_=kd.find(source_coords[i]);return baseweights[index]
def bind(ob,ws):
 for name in source_names:
  vg=ob.vertex_groups.new(name=name)
  for i,w in enumerate(ws):
   if w.get(name,0)>.00001:vg.add([i],w[name],'REPLACE')
 mod=ob.modifiers.new('AMK deformation','ARMATURE');mod.object=arm;ob.parent=arm
# Head created from real topology, eyelids, hair and independent UV materials.
# Rigid head binding, soft collar blend for the low neck edge.
for obj in head_objs:
 obj_matrix=obj.matrix_world.copy()
 ww=[]
 for v in obj.data.vertices:
  coord=full_from_head(obj_matrix@v.co)
  # upper neck blends down to old neck; other meshes follow head rigidly.
  if obj.name.startswith('AMK_head_anatomy') and coord.z<1.54:
   t=max(0,min(1,(coord.z-1.47)/.07));ch=max(0,min(1,(1.47-coord.z)/.07));weights={'Head':t,'Neck':(1-t)*(1-ch),'Chest':(1-t)*ch}
  else:weights={'Head':1.}
  v.co=transformed(coord,weights);ww.append(weights)
 obj.matrix_world.identity();obj.location=(0,0,0);obj.rotation_euler=(0,0,0);obj.scale=(1,1,1)
 bind(obj,ww)
# Real upper garment and jeans, using official mapping to shape-adjusted body.
cloth=mat('CC0 navy collared shirt and jeans',(.17,.21,.29),.82)
outfit=fit_proxy('clothes/male_casualsuit01','male_casualsuit01',cloth,ROOT/'clothing-game.jpg')
bs=cloth.node_tree.nodes.get('Principled BSDF')
for link in list(bs.inputs['Alpha'].links):cloth.node_tree.links.remove(link)
normal_img=cloth.node_tree.nodes.new('ShaderNodeTexImage');normal_img.image=bpy.data.images.load(str(ROOT/'clothing-normal.jpg'));normal_img.image.colorspace_settings.name='Non-Color'
nm=cloth.node_tree.nodes.new('ShaderNodeNormalMap');nm.inputs['Strength'].default_value=.50;cloth.node_tree.links.new(normal_img.outputs['Color'],nm.inputs['Color']);cloth.node_tree.links.new(nm.outputs['Normal'],bs.inputs['Normal'])
def proxy_weights(path):
 rows=[];active=False
 for line in path.open():
  a=line.split()
  if not a or a[0].startswith('#'):continue
  if a[0]=='verts':active=True;continue
  if not active:continue
  refs=[]
  if len(a)==1 and a[0].isdigit():refs=[(int(a[0]),1.)]
  elif len(a)==9 and a[0].isdigit():refs=[(int(a[i]),float(a[i+3])) for i in range(3)]
  else:break
  weights={}
  for i,f in refs:
   for bone,w in weights_at(i).items():weights[bone]=weights.get(bone,0.)+w*f
  rows.append(normalize(weights))
 return rows
ws=proxy_weights(ROOT/'system/clothes/male_casualsuit01/male_casualsuit01.mhclo');assert len(ws)==len(outfit.data.vertices)
for v,w in zip(outfit.data.vertices,ws):
 co=transformed(full_from_head(v.co),w)
 # Tailor the loose torso without changing joints, hands, knees or animation.
 torso=smooth(co.z,.93,1.09)*(1-smooth(co.z,1.45,1.56))*(1-smooth(abs(co.x),.19,.30))
 co.y*=1-.22*torso
 co.x*=1-.075*torso
 shoulder=smooth(co.z,1.32,1.44)*(1-smooth(co.z,1.48,1.55))*smooth(abs(co.x),.12,.20)*(1-smooth(abs(co.x),.25,.33))
 co.z-=.024*shoulder
 v.co=co
bind(outfit,ws)
# Hands only. Exposed realistic fingers and skin follow the same rig; body
# surface covered by clothing is omitted. UVs use the licensed generic skin.
handfaces=[f for f in groups['body'] if all(abs(verts[i].x)>4.43 and verts[i].y<3.40 for i,_ in f)]
hand_indices=sorted({i for f in handfaces for i,_ in f});mapping={x:i for i,x in enumerate(hand_indices)}
hands=make_mesh('Anatomical_hands',[transformed(source_coords[i],weights_at(i)) for i in hand_indices],[[mapping[i] for i,_ in f] for f in handfaces],skin,[[uvs[t] for _,t in f] for f in handfaces])
bind(hands,[weights_at(i) for i in hand_indices])
# Retain the separately credited original rig's sneakers only. No stylized
# head/clothes/limbs remain in the detailed replacement player.
bm=bmesh.new();bm.from_mesh(old.data)
shoeidx={i for i,m in enumerate(old.data.materials) if m and m.name in ['Sneaker_White','Sole_White']}
bmesh.ops.delete(bm,geom=[f for f in bm.faces if f.material_index not in shoeidx],context='FACES')
bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS')
bm.to_mesh(old.data);bm.free();old.name='Original_credited_sneakers'
for o in list(bpy.data.objects):
 if o.type=='MESH' and o.name=='Icosphere':bpy.data.objects.remove(o,do_unlink=True)
# Name original actions for current Three.js animation bindings.
for a in bpy.data.actions:
 for tag in ['Idle','Walk','Run']:
  if a.name.startswith(tag):a.name=tag
# Export ONLY detailed player geometry and rig; source/user image not included.
bpy.ops.object.select_all(action='DESELECT')
for o in bpy.data.objects:
 if o.type in ['MESH','ARMATURE']:o.select_set(True)
bpy.context.view_layer.objects.active=arm
arm.data.pose_position='POSE'
bpy.ops.export_scene.gltf(filepath=str(OUT/'amk-real-avatar.glb'),export_format='GLB',use_selection=True,export_yup=True,export_materials='EXPORT',export_animation_mode='ACTIONS',export_animations=True)
# Render actual full-body candidate in neutral rest pose from three angles.
arm.data.pose_position='REST'
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=24;scene.cycles.use_denoising=False;scene.render.resolution_x=900;scene.render.resolution_y=1100;scene.render.resolution_percentage=100;scene.world.color=(.13,.13,.13);scene.view_settings.view_transform='AgX';scene.view_settings.exposure=-.55
def look(obj,point):obj.rotation_euler=(Vector(point)-obj.location).to_track_quat('-Z','Y').to_euler()
def light(name,pos,energy,size,color):
 bpy.ops.object.light_add(type='AREA',location=pos);o=bpy.context.object;o.name=name;o.data.energy=energy;o.data.shape='DISK';o.data.size=size;o.data.color=color;look(o,(0,0,1.0))
light('Key',(-2,-3,3.2),450,2.2,(1,.92,.85));light('Fill',(2,-2.2,1.8),225,2.4,(.84,.91,1));light('Rim',(1,2,3),350,2,(1,.93,.84))
bpy.ops.object.camera_add(location=(0,-4.8,1.0));cam=bpy.context.object;cam.data.lens=70;scene.camera=cam
for name,pos in [('full-front',(0,-4.8,1.0)),('full-quarter',(2.4,-4.3,1.12)),('full-side',(4.8,-.25,1.0))]:
 cam.location=pos;look(cam,(0,0,.91));scene.render.filepath=str(OUT/(name+'.png'));bpy.ops.render.render(write_still=True)
# A material-free clay render is an explicit geometry-quality checkpoint.
clay=mat('Neutral clay',(.42,.42,.42),.84)
scene.view_layers[0].material_override=clay
cam.location=(2.4,-4.3,1.12);look(cam,(0,0,.91));scene.render.filepath=str(OUT/'clay-quarter.png');bpy.ops.render.render(write_still=True)
print('GLB_BYTES',(OUT/'amk-real-avatar.glb').stat().st_size,'actions',[a.name for a in bpy.data.actions],'cloth vertices',len(outfit.data.vertices),'hands',len(hands.data.vertices))
