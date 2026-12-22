"""Bake first-order directional diffuse visibility for static geometry in Three.js coordinates.
Run after node scripts/export-light-geometry.mjs .npm-cache/lighting-mesh.json.
"""
import json
import math
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree

root = Path(__file__).resolve().parents[1]
vertices, triangles = [], []
for mesh in json.loads((root / ".npm-cache/lighting-mesh.json").read_text()):
    base = len(vertices)
    vertices.extend(mesh["vertices"])
    ids = mesh["indices"]
    triangles.extend((base+a, base+b, base+c) for a,b,c in zip(ids[::3], ids[1::3], ids[2::3]))
tree = BVHTree.FromPolygons(vertices, triangles, all_triangles=True)
size = (80, 20, 92)
low, high = (-7.6, -.2, -8.8), (7.6, 3.5, 8.8)
rays = []
for i in range(80):
    y = (i+.5)*2/80-1
    r = math.sqrt(1-y*y)
    rays.append(Vector((r*math.cos(i*2.399963), y, r*math.sin(i*2.399963))))
data = bytearray()
for z in range(size[2]):
    for y in range(size[1]):
        for x in range(size[0]):
            origin = Vector([low[j]+(high[j]-low[j])*(n+.5)/size[j] for j,n in enumerate((x,y,z))])
            energy = 0
            moment = Vector((0,0,0))
            for direction in rays:
                hit, normal, face, dist = tree.ray_cast(origin, direction, 23)
                if hit is None:
                    value = .60 + .40 * max(0, direction.y)
                else:
                    value = .24 * (1-math.exp(-dist*.76))
                energy += value
                moment += direction * value
            values = [energy/80, *[.5+v/80 for v in moment]]
            data.extend(round(255*min(1,max(0,v))) for v in values)
(root / "public/materials/room-irradiance-refined.bin").write_bytes(data)

