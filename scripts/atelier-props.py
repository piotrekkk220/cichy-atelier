import bpy, math, sys
from math import sin,cos,pi
from pathlib import Path
bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(name,color,rough=.7,metal=0):
    m=bpy.data.materials.new(name)
    m.diffuse_color=(*color,1)
    m.roughness=rough
    m.metallic=metal
    return m
flax=mat('Flax',(.62,.54,.39))
wheat=mat('Crust',(.39,.159,.048))
flour=mat('Scoring',(.69,.39,.148))
board=mat('Oak',(.29,.145,.05))
bronze=mat('Bronze',(.62,.39,.15),.23,.86)
umber=mat('Umber',(.108,.045,.02),.3)
label=mat('Cotton paper',(.77,.68,.53))
def form(material,loc,dims,kind='box',radius=.003):
    if kind=='sphere':
        bpy.ops.mesh.primitive_uv_sphere_add(segments=28,ring_count=14,location=loc)
    elif kind=='jar':
        bpy.ops.mesh.primitive_cylinder_add(vertices=24,radius=1,depth=2,location=loc)
    else:
        bpy.ops.mesh.primitive_cube_add(location=loc)
    o=bpy.context.object
    o.dimensions=dims
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    o.data.materials.append(material)
    if kind=='sphere': bpy.ops.object.shade_smooth()
    else:
        b=o.modifiers.new('Soft edge','BEVEL')
        b.width=radius
        b.segments=3
        o.modifiers.new('Normals','WEIGHTED_NORMAL')
    return o
def export(name):
    bpy.ops.export_scene.gltf(filepath=str(Path.cwd()/'public'/ (name+'.glb')),export_format='GLB',export_meshopt_compression_enable=True,export_apply=True,export_yup=True)
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete()
form(board,(0,0,.012),(.38,.244,.024),radius=.011)
form(board,(.22,0,.012),(.124,.058,.022),radius=.01)
bread=form(wheat,(-.019,0,.067),(.297,.184,.128),'sphere')
for v in bread.data.vertices:
    x,y,z=v.co
    v.co.z=max(-.043,z+.002*sin(x*144)*cos(y*78))
for i in [-1,0,1]:
    cut=form(flour,(-.019+i*.063,0,.122-.006*abs(i)),(.014,.117,.021),'sphere')
    cut.rotation_euler.z=-.42
export('sourdough')
for i,(x,h,r) in enumerate([(-.059,.181,.036),(.026,.135,.031),(.093,.071,.032)]):
    form(umber,(x,0,h*.46),(2*r,2*r,h*.92),'jar',.009)
    form(label,(x,0,h*.44),(2*r+.001,2*r+.001,h*.46),'jar',.001)
    for k in range(3):
        form(umber,(x,-r-.001,h*.49-k*.005),(.029-.005*k,.001,.001))
    form(bronze,(x,0,h*.95),(r*1.35,r*1.35,.028),'jar')
export('amber')
for x in [-.088,.088]:
    form(flax,(x,0,.014),(.118,.275,.032),'sphere')
    form(umber,(x,0,.008),(.116,.272,.016),'sphere')
    hood=form(flax,(x,.074,.032),(.123,.153,.078),'sphere')
    for v in hood.data.vertices:
        v.co.z=max(-.017,v.co.z+.002*sin(100*v.co.y))
    form(umber,(x,.007,.039),(.089,.021,.029),'sphere')
export('slippers')
