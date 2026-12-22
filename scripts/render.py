import bpy, sys, json, math
from mathutils import Vector
from pathlib import Path
out,width,quality,*ids=sys.argv[sys.argv.index('--')+1:]
portrait='--portrait' in ids
if portrait: ids.remove('--portrait')
out=Path(out)
base=Path(__file__).resolve().parents[1]
views=json.loads((base/'scripts/studies.ts').read_text().split('export const views = ')[1])
if portrait:
    views=[
        [0,-2.36,1.52,2.77,.6,1.1,-2.2,66],
        [1,-1.85,1.54,2.85,.54,1,-1.7,69],
        [2,0,1.44,2.94,0,.84,-2,64],
        [3,-.48,1.55,2.73,.54,.87,-3,67],
    ]
rooms=json.loads((base/'src/three/floorplan.json').read_text())['rooms']
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.render.engine='CYCLES'
prefs=bpy.context.preferences.addons['cycles'].preferences
prefs.compute_device_type='CUDA'
prefs.get_devices()
for d in prefs.devices:
    print(d.name,d.type)
    d.use=d.type=='CUDA'
if any(d.use for d in prefs.devices):sc.cycles.device='GPU'
sc.cycles.samples=int(quality)
sc.cycles.use_denoising=True
sc.cycles.max_bounces=5
sc.cycles.diffuse_bounces=3
sc.cycles.sample_clamp_indirect=5
sc.render.use_persistent_data=True
sc.render.resolution_x=int(width)
sc.render.resolution_y=int(width)*5//4 if portrait else int(width)*5//8
sc.render.resolution_percentage=100
sc.render.image_settings.file_format='WEBP'
sc.render.image_settings.quality=95
sc.view_settings.look='AgX - Medium High Contrast'
bpy.ops.import_scene.gltf(filepath=str(out/'house.glb'))
for m in bpy.data.materials:
    if not m.node_tree:continue
    nodes=m.node_tree.nodes
    bs=nodes.get('Principled BSDF')
    if not bs:continue
    if m.name.startswith(('len.', 'orzech.', 'trawertyn.', 'tynk.')):
        tex=next((x for x in nodes if x.type=='TEX_IMAGE'),None)
        if not tex:continue
        tex.extension='MIRROR'
        bump=nodes.new('ShaderNodeBump')
        bump.inputs['Strength'].default_value=.28
        bump.inputs['Distance'].default_value=.003
        m.node_tree.links.new(tex.outputs[0],bump.inputs['Height'])
        m.node_tree.links.new(bump.outputs[0],bs.inputs['Normal'])
        if m.name.startswith('len.'):bs.inputs['Sheen Weight'].default_value=.23
world=bpy.data.worlds.new('Garden')
sc.world=world
world.use_nodes=True
nodes=world.node_tree.nodes
links=world.node_tree.links
bg=nodes.get('Background')
env=nodes.new('ShaderNodeTexEnvironment')
env.image=bpy.data.images.load(str(base/'public/materials/forest-light.hdr'))
links.new(env.outputs[0],bg.inputs[0])
bpy.ops.mesh.primitive_uv_sphere_add(segments=100,ring_count=60,radius=19,location=(0,0,1.47))
dome=bpy.context.object
dome.visible_shadow=False
dome.visible_diffuse=False
dome.visible_glossy=False
sky=bpy.data.materials.new('Forest')
sky.use_nodes=True
dome.data.materials.append(sky)
n=sky.node_tree.nodes
l=sky.node_tree.links
tex=n.new('ShaderNodeTexImage')
tex.image=bpy.data.images.load(str(base/'public/materials/forest-detail-6144.webp'))
emit=n.new('ShaderNodeEmission')
l.new(tex.outputs[0],emit.inputs[0])
l.new(emit.outputs[0],n.get('Material Output').inputs[0])
uv=dome.data.uv_layers.active.data
for poly in dome.data.polygons:
    for li in poly.loop_indices:
        x,y,z=dome.data.vertices[dome.data.loops[li].vertex_index].co.normalized()
        u=(math.atan2(-y,x)+.98)/(2*math.pi)
        if poly.center.x<0 and poly.center.y<0 and u<0:u+=1
        if poly.center.x<0 and poly.center.y>0 and u>.5:u-=1
        uv[li].uv=(u,1-math.acos(z)/math.pi)
def light(kind,pos,color,power,size):
    bpy.ops.object.light_add(type=kind,location=pos)
    o=bpy.context.object
    o.data.color=color
    o.data.energy=power
    if kind!='SUN':o.data.shadow_soft_size=size
    return o
sun=light('SUN',(0,0,8),(1,.81,.56),3,0)
sun.data.angle=.11
bulbs=[]
for x,y,z,w,*rgb in json.loads((out/'lamps.json').read_text()):
    bulbs.append((light('POINT',(x,-z,y),rgb,w*4,.10),w))
fill=light('POINT',(0,0,1.8),(0.80,.91,1),90,1.35)
bpy.ops.object.camera_add()
cam=bpy.context.object
sc.camera=cam
for id in ids:
    room,x,y,z,a,b,c,f,*rest=views[int(id)]
    r=rooms[room]
    sign=-1 if r['turn'] else 1
    def pos(x,y,z):return Vector((r['x']+x*sign,-r['z']-z*sign,y))
    cam.location=pos(x,y,z)
    target=pos(a,b,c)
    cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler()
    cam.data.lens=36/((2 if portrait else 3.2)*math.tan(math.radians(f)/2))
    cam.data.dof.use_dof=int(id) in (5,6,7,9,10,14,15)
    cam.data.dof.focus_distance={5:1.55,6:1.9,7:1.3,9:1.65,10:1.85,14:1.48,15:1.85}.get(int(id),3)
    cam.data.dof.aperture_fstop=4.5
    dusk=bool(rest)
    fill.location=pos(.4,2.4,1.4)
    fill.data.energy=38 if dusk else 165
    bg.inputs[1].default_value=.15 if dusk else 2.8
    emit.inputs[1].default_value=.16 if dusk else 1.75
    sun.rotation_euler=Vector((.45*sign,-sign,-.58)).to_track_quat('-Z','Y').to_euler()
    sun.data.energy=.05 if dusk else 4
    for o,w in bulbs:o.data.energy=w*(8 if dusk else 3)
    sc.render.filepath=str(out/(('mobile' if portrait else 'view')+id+'.webp'))
    bpy.ops.render.render(write_still=True)
