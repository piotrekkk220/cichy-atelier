import bpy, math, struct
from pathlib import Path
from math import sin, cos
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
def solid(x,y,h,w,d,r):
    bpy.ops.mesh.primitive_cube_add(location=(x,y,h/2))
    o=bpy.context.object
    o.dimensions=(w,d,h)
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    b=o.modifiers.new("Edge","BEVEL")
    b.width=r
    b.segments=5
    o.modifiers.new("Collision","COLLISION")
    o.collision.thickness_outer=.012
solid(0,.015,.68,2.24,2.45,.115)
solid(6,-.075,.528,2.81,.94,.085)
solid(7.57,0,.68,.33,1.126,.115)
def sheet(name,n,m,point):
    mesh=bpy.data.meshes.new(name)
    faces=[(i,i+n+1,i+n+2,i+1) for i in range((n+1)*m) if i%(n+1)!=n]
    mesh.from_pydata([point(x/n,y/m) for y in range(m+1) for x in range(n+1)],[],faces)
    o=bpy.data.objects.new(name,mesh)
    sc.collection.objects.link(o)
    c=o.modifiers.new("Drape","CLOTH")
    c.settings.quality=6
    c.settings.bending_stiffness=.35
    c.settings.mass=.27
    c.settings.air_damping=3
    c.collision_settings.distance_min=.012
    c.collision_settings.collision_quality=4
    c.collision_settings.use_self_collision=True
    c.collision_settings.self_distance_min=.009
    return o
bed=sheet('bed',72,48,lambda u,v:((u-.5)*2.81+.026*sin(v*9),.61-2.23*v+.03*sin(u*13),.91+.041*sin(u*36+v*5)*cos(8*v)+.033*sin(22*v+6*u)+.013*sin(75*u-14*v)))
throw=sheet('throw',44,24,lambda u,v:(6.74+1.4*u+.04*cos(v*5),.1-.63*v+.045*sin(6*u),.85+.043*sin(23*v+u*5)+.02*sin(18*u-8*v)))
for i in range(1,17):
    sc.frame_set(i)
    graph=bpy.context.evaluated_depsgraph_get()
    graph.update()
with (Path(__file__).resolve().parents[1]/'public/materials/drape.bin').open('wb') as f:
    for obj,offset in [(bed,0),(throw,6)]:
        coords=[v.co.copy() for v in obj.evaluated_get(graph).data.vertices]
        print(obj.name,[(round(min(p[i] for p in coords),3),round(max(p[i] for p in coords),3)) for i in range(3)])
        for x,y,z in coords:
            f.write(struct.pack('<hhh',round((x-offset)*10000),round(z*10000),round(-y*10000)))
