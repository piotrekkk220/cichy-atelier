"""Bake diffuse room lighting into the four-by-four surface atlas."""

import json
import sys
from pathlib import Path

import bpy
from mathutils import Vector


ROOT = Path(__file__).resolve().parents[1]
PLAN = json.loads((ROOT / "src/three/floorplan.json").read_text())
OUTPUT = Path(sys.argv[-1]) if "--" in sys.argv else ROOT / "public/materials/daylight.png"
OCCLUSION_OUTPUT = OUTPUT.with_name(OUTPUT.stem + "-ao.png")
WIDTH = PLAN["width"]
HEIGHT = PLAN["height"]
REAR = PLAN["rear"]
FRONT = PLAN["front"]
DOOR = PLAN["doorHalf"]
DEPTH = FRONT - REAR
MID = (FRONT + REAR) / 2
HALF = WIDTH / 2

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.samples = 96
scene.cycles.max_bounces = 5
scene.cycles.diffuse_bounces = 4
scene.view_settings.view_transform = "Standard"

world = bpy.data.worlds.new("Cichy Atelier sky")
world.use_nodes = True
world.node_tree.nodes["Background"].inputs[0].default_value = (.61, .75, 1, 1)
world.node_tree.nodes["Background"].inputs[1].default_value = .43
scene.world = world

image = bpy.data.images.new("Daylight atlas", width=768, height=768, alpha=False)
image.colorspace_settings.name = "sRGB"


def material(name, color):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    shader = mat.node_tree.nodes["Principled BSDF"]
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Roughness"].default_value = .8
    target = mat.node_tree.nodes.new("ShaderNodeTexImage")
    target.image = image
    mat.node_tree.nodes.active = target
    return mat


plaster = material("Lime plaster", (.65, .56, .46))
stone = material("Travertine", (.55, .43, .29))
oak = material("Walnut", (.26, .12, .056))
cloth = material("Linen", (.71, .61, .49))


def point(room, x, y, z):
    turn = -1 if room["turn"] else 1
    return (room["x"] + turn * x, -(room["z"] + turn * z), y)


def solid(room, size, center, mat):
    bpy.ops.mesh.primitive_cube_add(size=1, location=point(room, *center))
    bpy.context.object.dimensions = (size[0], size[2], size[1])
    bpy.context.object.data.materials.append(mat)


def add_area(room, center, target, color, watts, width, height):
    source = bpy.data.lights.new("Soft daylight", "AREA")
    source.shape = "RECTANGLE"
    source.size = width
    source.size_y = height
    source.energy = watts
    source.color = color
    fixture = bpy.data.objects.new("Soft daylight", source)
    scene.collection.objects.link(fixture)
    fixture.location = point(room, *center)
    direction = Vector(point(room, *target)) - fixture.location
    fixture.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()


vertices, faces, tiles, materials = [], [], [], []


def panel(index, room, surface, corners, mat, uv):
    base = len(vertices)
    vertices.extend(point(room, *corner) for corner in corners)
    faces.append(tuple(range(base, base + 4)))
    tiles.append([((index + .035 + u * .93) / 4, (surface + .035 + v * .93) / 4) for u, v in uv])
    materials.append(mat)


def wall_panel(index, room, side, surface, z0, z1):
    normal_corners = [(side * (HALF - .087), 0, z0), (side * (HALF - .087), 0, z1),
                      (side * (HALF - .087), HEIGHT, z1), (side * (HALF - .087), HEIGHT, z0)]
    start, end = (z0 - REAR) / DEPTH, (z1 - REAR) / DEPTH
    uv = [(start, 0), (end, 0), (end, 1), (start, 1)]
    if side < 0:
        normal_corners.reverse()
        uv.reverse()
    panel(index, room, surface, normal_corners, plaster, uv)


for i, room in enumerate(PLAN["rooms"]):
    panel(i, room, 0, [(-HALF, 0, REAR), (-HALF, 0, FRONT), (HALF, 0, FRONT), (HALF, 0, REAR)],
          stone, [(0, 0), (0, 1), (1, 1), (1, 0)])
    panel(i, room, 3, [(-HALF, HEIGHT, REAR), (HALF, HEIGHT, REAR), (HALF, HEIGHT, FRONT), (-HALF, HEIGHT, FRONT)],
          oak if i == 0 else plaster, [(0, 0), (1, 0), (1, 1), (0, 1)])
    for side in (-1, 1):
        open_edge = (i == 0 and side == 1) or (i == 1 and side == -1)
        wall_panel(i, room, side, 1 if side == -1 else 2, REAR, 1.46 if open_edge else FRONT)
        if open_edge:
            wall_panel(i, room, side, 1 if side == -1 else 2, 2.92, FRONT)
        wall_width = HALF - DOOR
        solid(room, (wall_width, HEIGHT, .22), ((DOOR + wall_width / 2) * side, HEIGHT / 2, FRONT), plaster)
    solid(room, (2 * DOOR, .65, .22), (0, HEIGHT - .325, FRONT), plaster)
    solid(room, (WIDTH, .26, .13), (0, HEIGHT - .13, REAR), plaster)
    for x in (-3.35, -1.65, 0, 1.65, 3.35):
        solid(room, (.055, HEIGHT, .13), (x, HEIGHT / 2, REAR), oak)
    add_area(room, (0, 1.89, -4.48), (0, .61, .7), (.81, .89, 1), 335 if i < 2 else 245, 6.6, 2.85)
    if i == 0:
        solid(room, (1.20, .58, 3.40), (1.86, .34, -.67), cloth)
        solid(room, (.28, .74, 3.40), (2.31, .49, -.67), cloth)
        solid(room, (1.17, .245, 1.72), (-.24, .25, -.69), oak)
        solid(room, (.91, .095, 1.38), (-.24, .093, -.69), oak)
        solid(room, (.36, .39, .36), (-1.94, .195, -3.1), stone)
        solid(room, (.47, 2.37, 2.66), (-3.42, 2.055, -1.57), stone)
    elif i == 1:
        solid(room, (1.24, 1, 2.55), (-.28, .5, -.43), stone)
        solid(room, (.65, 2.76, 5.2), (-3.27, 1.39, -1.02), oak)
    elif i == 2:
        solid(room, (2.3, .64, 2.53), (.02, .32, -1.52), cloth)
        solid(room, (2.49, 1.11, .26), (.02, .65, -2.76), cloth)
        solid(room, (4.08, 1.39, .15), (.02, .695, -2.966), oak)
        for x in (-1.62, 1.66):
            solid(room, (.65, .49, .59), (x, .266, -2.402), oak)
    else:
        bpy.ops.mesh.primitive_cone_add(vertices=64, radius1=.625, radius2=.886, depth=.62,
                                        location=point(room, .08, .31, -.83), rotation=(0, 0, -.23))
        bpy.context.object.scale.y = .62
        bpy.context.object.data.materials.append(stone)
        solid(room, (.39, .055, .39), (1.19, .41, -.55), oak)
        solid(room, (.66, .61, 2.5), (2.89, .494, -.92), oak)

# The hallway provides nearby reflecting surfaces for the four door openings.
solid({"x": 0, "z": 0, "turn": 0}, (14.8, .14, 2.62), (0, -.076, 0), stone)
solid({"x": 0, "z": 0, "turn": 0}, (14.8, .16, 2.62), (0, 3.32, 0), oak)

mesh = bpy.data.meshes.new("Interior receiver surfaces")
mesh.from_pydata(vertices, [], faces)
mesh.update()
for mat in (plaster, stone, oak, cloth):
    mesh.materials.append(mat)
uv_layer = mesh.uv_layers.new(name="Lightmap")
for polygon, tile, mat in zip(mesh.polygons, tiles, materials):
    polygon.material_index = mesh.materials.find(mat.name)
    for loop, uv in zip(polygon.loop_indices, tile):
        uv_layer.data[loop].uv = uv

receiver = bpy.data.objects.new("Lightmap receiver", mesh)
scene.collection.objects.link(receiver)
bpy.ops.object.select_all(action="DESELECT")
receiver.select_set(True)
bpy.context.view_layer.objects.active = receiver
scene.render.bake.use_pass_direct = True
scene.render.bake.use_pass_indirect = True
scene.render.bake.use_pass_color = False
scene.render.bake.margin = 4
bpy.ops.object.bake(type="DIFFUSE")
OUTPUT.parent.mkdir(parents=True, exist_ok=True)
image.filepath_raw = str(OUTPUT)
image.file_format = "PNG"
image.save()

occlusion = bpy.data.images.new("Contact shadow atlas", width=768, height=768, alpha=False)
occlusion.colorspace_settings.name = "Non-Color"
for mat in (plaster, stone, oak, cloth):
    nodes = mat.node_tree.nodes
    target = nodes.active
    target.image = occlusion
    ao = nodes.new("ShaderNodeAmbientOcclusion")
    ao.inputs["Distance"].default_value = .66
    ao.samples = 24
    emit = nodes.new("ShaderNodeEmission")
    mat.node_tree.links.new(ao.outputs["AO"], emit.inputs["Color"])
    mat.node_tree.links.new(emit.outputs[0], nodes["Material Output"].inputs["Surface"])
    nodes.active = target
scene.cycles.samples = 32
bpy.ops.object.bake(type="EMIT")
occlusion.filepath_raw = str(OCCLUSION_OUTPUT)
occlusion.file_format = "PNG"
occlusion.save()
