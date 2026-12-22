import {
  BoxGeometry, BufferGeometry, CanvasTexture, CatmullRomCurve3, Color, CylinderGeometry, DirectionalLight,
  DoubleSide, Float32BufferAttribute, Fog, Group, HemisphereLight, InstancedMesh, LatheGeometry, Material, MathUtils, Mesh,
  MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, MirroredRepeatWrapping, Object3D, PlaneGeometry,
  PointLight, Scene, SphereGeometry, SpotLight, SRGBColorSpace, Texture, TextureLoader, TubeGeometry, Vector2, Vector3,
} from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'

import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { FurnishingSlot } from './houseplants'
import { addFire } from './fire'
import { floorplan } from './layout'

const { width: ROOM_WIDTH, height: WALL_HEIGHT, rear: GARDEN_WALL, front: DOOR_Z, doorHalf: DOOR_HALF } = floorplan
const HALF_ROOM = ROOM_WIDTH / 2
const ROOM_DEPTH = DOOR_Z - GARDEN_WALL

type XYZ = [number, number, number]

function matte(color: number, roughness = .78, metalness = 0) {
  return new MeshStandardMaterial({ color, roughness, metalness })
}

function surface(map: Texture, roughness: number, bumpScale: number, color = 0xffffff) {
  return new MeshStandardMaterial({ color, map, bumpMap: map, bumpScale, roughness })
}

async function loadMaterials() {
  const loader = new TextureLoader()
  const names = ['orzech', 'trawertyn', 'len', 'tynk', 'obraz', 'refined-daylight', 'refined-daylight-ao', 'bath-stone-color', 'bath-stone-normal', 'bath-stone-rough']
  const [bedroomPrint, walnut, stone, linen, plaster, art, daylight, occlusion, bathColor, bathNormal, bathRough] = await Promise.all([
    loader.loadAsync(`${import.meta.env.BASE_URL}fotografie/detal-640.webp`),
    ...names.map(async (name) => {
      const texture = await loader.loadAsync(`${import.meta.env.BASE_URL}materials/${name}.webp`)
      if (!['refined-daylight-ao','bath-stone-normal','bath-stone-rough'].includes(name)) texture.colorSpace = SRGBColorSpace
      texture.anisotropy = 4
      if (!name.startsWith('refined-daylight')) texture.wrapS = texture.wrapT = MirroredRepeatWrapping
      return texture
    }),
  ])
  for (const map of [bathColor, bathNormal, bathRough]) map.anisotropy = 8
  const bathStone = new MeshStandardMaterial({
    map: bathColor, normalMap: bathNormal, normalScale: new Vector2(.64, .64),
    roughnessMap: bathRough, roughness: .88, color: 0xe9dfd0,
  })
  bedroomPrint.colorSpace = SRGBColorSpace
  bedroomPrint.anisotropy = 4
  const floor = stone.clone()
  for (const map of [walnut, stone, linen]) map.anisotropy = 8
  daylight.channel = 1
  occlusion.channel = 1
  floor.repeat.set(1, 1)
  const rug = linen.clone()
  rug.repeat.set(7, 9)
  linen.repeat.set(3.2, 3.2)
  const contactCanvas = document.createElement('canvas')
  contactCanvas.width = contactCanvas.height = 64
  const context = contactCanvas.getContext('2d')!
  const gradient = context.createRadialGradient(32, 32, 4, 32, 32, 31)
  gradient.addColorStop(0, 'rgba(24,18,12,0.5)')
  gradient.addColorStop(.52, 'rgba(24,18,12,0.31)')
  gradient.addColorStop(1, 'rgba(24,18,12,0)')
  context.fillStyle = gradient
  context.fillRect(0, 0, 64, 64)

  const floorSurface = surface(floor, .83, .005, 0xe7d8c6)
  const wallSurface = surface(plaster, .96, .014, 0xe7d9c6)
  const ceiling = surface(plaster, .97, .007, 0xeee2d1)
  const wood = surface(walnut, .58, .005, 0xd5c4af)
  function lit(base: MeshStandardMaterial, strength: number) {
    const material = base.clone()
    material.lightMap = daylight
    material.lightMapIntensity = strength
    material.aoMap = occlusion
    material.aoMapIntensity = .9
    return material
  }

  return {
    wood,
    darkWood: surface(walnut, .58, .015, 0x98765f),
    stone: surface(stone, .68, .022),
    floor: floorSurface,
    bathStone,
    litFloor: lit(floorSurface, 1.7),
    litWall: lit(wallSurface, 1.6),
    litCeiling: lit(ceiling, 1.35),
    ivory: surface(linen, .92, .005),
    sand: surface(linen, .91, .005, 0xc3a88d),
    olive: surface(linen, .91, .005, 0x7d8163),
    rug: surface(rug, 1, .018, 0xa29680),
    wall: wallSurface,
    ceiling,
    charcoal: matte(0x28251f, .62),
    brass: matte(0xb69b77, .24, .83),
    ceramic: surface(plaster, .37, .0014, 0xb39c84),
    ceramicDark: matte(0x463b2b, .8),
    treeBark: surface(walnut, .98, .02, 0x846e56),
    leaf: new MeshStandardMaterial({ color: 0xacba87, roughness: .61, side: DoubleSide, vertexColors: true, emissive: 0x25320e, emissiveIntensity: .095, envMapIntensity: .27 }),
    soil: matte(0x33271d, .98),
    artwork: surface(art, .96, .002),
    bedroomPrint: new MeshStandardMaterial({ map: bedroomPrint, roughness: .88 }),
    paper: matte(0xc9bca5),
    glass: new MeshPhysicalMaterial({
      color: 0xf6faf7, roughness: .065, ior: 1.45, opacity: .045,
      transparent: true, depthWrite: false,
      envMapIntensity: .62, specularIntensity: .24, side: DoubleSide,
    }),
    shower: new MeshBasicMaterial({ color: 0xc4ded3, transparent: true, opacity: .13, depthWrite: false }),
    contact: new MeshBasicMaterial({ map: new CanvasTexture(contactCanvas), transparent: true, depthWrite: false }),
    glow: new MeshBasicMaterial({ color: 0xffdf9f }),
  }
}

type Surfaces = Awaited<ReturnType<typeof loadMaterials>>

function place(container: Object3D, geometry: BufferGeometry, material: Material, [x, y, z]: XYZ, turn = 0, shadow = true) {
  const mesh = new Mesh(geometry, material)
  mesh.position.set(x, y, z)
  mesh.rotation.y = turn
  mesh.castShadow = shadow
  mesh.receiveShadow = shadow
  container.add(mesh)
  return mesh
}

function slab(container: Object3D, material: Material, [w, h, d]: XYZ, at: XYZ, edge = 0, turn = 0) {
  const geometry = edge ? new RoundedBoxGeometry(w, h, d, 2, edge) : new BoxGeometry(w, h, d)
  return place(container, geometry, material, at, turn)
}

function bakeUV(mesh: Mesh, room: number, face: 0 | 1 | 2 | 3) {
  mesh.updateMatrix()
  const points = mesh.geometry.attributes.position
  const uv = new Float32Array(points.count * 2)
  const point = new Vector3()
  for (let i = 0; i < points.count; i++) {
    point.fromBufferAttribute(points, i).applyMatrix4(mesh.matrix)
    const depth = (point.z - GARDEN_WALL) / ROOM_DEPTH
    const wall = face === 1 || face === 2
    const u = wall ? depth : point.x / ROOM_WIDTH + .5
    const v = wall ? point.y / WALL_HEIGHT : depth
    uv[2 * i] = (room + .035 + .93 * MathUtils.clamp(u, 0, 1)) / 4
    uv[2 * i + 1] = (face + .035 + .93 * MathUtils.clamp(v, 0, 1)) / 4
  }
  mesh.geometry.setAttribute('uv1', new Float32BufferAttribute(uv, 2))
}

function round(container: Object3D, material: Material, top: number, bottom: number, height: number, at: XYZ) {
  return place(container, new CylinderGeometry(top, bottom, height, 24), material, at)
}

function lamp(group: Object3D, at: XYZ, intensity: number, distance: number) {
  const light = new PointLight(0xffcc88, intensity, distance, 2)
  light.position.set(...at)
  group.add(light)
}

function shaft(container: Object3D, material: Material, a: XYZ, b: XYZ, base: number, top = base) {
  const from = new Vector3(...a)
  const to = new Vector3(...b)
  const center = from.clone().lerp(to, .5)
  const piece = place(container, new CylinderGeometry(top, base, from.distanceTo(to), 8), material, center.toArray())
  piece.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), to.sub(from).normalize())
  return piece
}

function shade(group: Group, m: Surfaces, x: number, z: number, w: number, d: number, height = .009) {
  const patch = place(group, new PlaneGeometry(w, d), m.contact, [x, height, z], 0, false)
  patch.rotation.x = -Math.PI / 2
}

function vessel(group: Group, material: Material, x: number, y: number, z: number, size: number) {
  const silhouette = [[0, 0], [.45, 0], [.58, .13], [.63, .42], [.53, .78], [.26, .93], [.22, 1], [.16, 1], [.15, .94], [.17, .85]]
  return place(group, new LatheGeometry(silhouette.map(([r, h]) => new Vector2(r * size, h * size)), 28), material, [x, y, z])
}

// Two softly inflated cloth panels joined at a pinched, piped perimeter.
function pillow(group: Group, material: Material, dims: XYZ, at: XYZ, seed: number) {
  const shape = new Group()
  shape.position.set(...at)
  group.add(shape)
  const [width, height, depth] = dims
  const outline = (u: number, v: number) => new Vector3(
    u * width * (.5 - .037 * v ** 6), v * height * (.5 - .037 * u ** 6),
    .006 * Math.sin(u * 3.1 + v * 3.3 + seed),
  )
  for (const side of [-1, 1]) {
    const cloth = new PlaneGeometry(2, 2, 40, 30)
    const points = cloth.attributes.position
    for (let i = 0; i < points.count; i++) {
      const u = points.getX(i) * side
      const v = points.getY(i)
      const edge = Math.max(0, (1 - u*u) * (1 - v*v))
      const crease = Math.cos(20 * v + seed + u * 4) ** 8
      const tuck = .008 * crease * Math.exp(-((Math.abs(u) - .85) ** 2) * 55)
      const p = outline(u, v)
      points.setXYZ(i, p.x, p.y, p.z + side * (.5 * depth * edge ** .46 - tuck * Math.min(edge * 8, 1)))
    }
    cloth.computeVertexNormals()
    place(shape, cloth, material, [0,0,0])
  }
  const seam = []
  for (let i = 0; i < 80; i++) {
    const t = (i % 20) / 10 - 1
    seam.push(i < 20 ? outline(t,-1) : i < 40 ? outline(1,t) : i < 60 ? outline(-t,1) : outline(-1,-t))
  }
  place(shape, new TubeGeometry(new CatmullRomCurve3(seam,true), 100, .003, 5, true), material, [0,0,0])
  return shape
}

function book(group: Object3D, m: Surfaces, x: number, y: number, z: number, turn: number, dark: boolean) {
  const cover = dark ? m.charcoal : m.sand
  slab(group, m.paper, [.247, .021, .329], [x, y + .013, z], .003, turn)
  for (const height of [0, .026]) slab(group, cover, [.263, .006, .345], [x, y + height, z], .003, turn)
  const spine = new Group()
  spine.position.set(x, y, z)
  spine.rotation.y = turn
  group.add(spine)
  slab(spine, cover, [.007, .027, .342], [-.128, .013, 0], .002)
}

function houseplant(group: Object3D, m: Surfaces, at: XYZ, size: number, wide: number, kind: 'calathea' | 'haworthia', potHeight = 0) {
  const planter = new Group()
  planter.position.set(...at)
  group.add(planter)
  if (potHeight) {
    const radius = wide * .22
    const profile = [[0,0],[.73,0],[.79,.035],[.96,.89],[1,.95],[.99,1],[.89,1],[.87,.91],[.71,.06],[0,.06]]
    place(planter, new LatheGeometry(profile.map(([r,y]) => new Vector2(r * radius, y * potHeight)), 48), m.ceramic, [0,0,0])
    round(planter, m.soil, radius * .87, radius * .84, .017, [0,potHeight * .90,0])
  }
  const slot = new FurnishingSlot(kind, size, wide)
  slot.position.y = potHeight * .87
  slot.rotation.y = Math.PI * .24
  planter.add(slot)
}

function ceramicVase(group: Object3D, at: XYZ, height: number) {
  const prop = new FurnishingSlot('vase', height, height * .64)
  prop.position.set(...at)
  group.add(prop)
}

function faceArtwork(group: Group, m: Surfaces, side: -1 | 1, z: number, y: number, width: number, height: number, picture = m.artwork) {
  slab(group, m.darkWood, [.044, height, width], [side * 3.568, y, z], .008)
  slab(group, picture, [.012, height - .058, width - .058], [side * 3.539, y, z])
}

function oliveSprig(group: Object3D, m: Surfaces, x: number, y: number, z: number, height: number) {
  const tree = new Group()
  tree.position.set(x, y, z)
  tree.scale.setScalar(height)
  group.add(tree)
  const stemTop = 0
  const base = new Vector3(0, stemTop, 0)
  const elbow = new Vector3(-.052, stemTop + .291, .026)
  const fork = new Vector3(.057, stemTop + .581, -.026)
  const crown = new Vector3(.018, stemTop + .89, .04)
  shaft(tree, m.treeBark, base.toArray(), elbow.toArray(), .026, .019)
  shaft(tree, m.treeBark, elbow.toArray(), fork.toArray(), .019, .011)
  shaft(tree, m.treeBark, fork.toArray(), crown.toArray(), .011, .0035)

  const positions: number[] = []
  const colors: number[] = []
  const triangles: number[] = []
  const verdure = new Color()
  const up = new Vector3(0, 1, 0)

  function leaf(origin: Vector3, direction: Vector3, length: number, hue: number) {
    const cross = new Vector3().crossVectors(direction, up).normalize()
    const lift = new Vector3().crossVectors(cross, direction).normalize()
    const offset = positions.length / 3
    for (let row = 0; row <= 5; row++) {
      const t = row / 5
      const width = Math.pow(Math.sin(Math.PI * t), 1.04) * length * .185
      const bend = Math.sin(t * Math.PI) * length * .095
      for (const edge of [-1, 0, 1]) {
        const point = origin.clone().addScaledVector(direction, t * length)
          .addScaledVector(cross, edge * width)
          .addScaledVector(lift, bend - Math.abs(edge) * width * .42)
        positions.push(point.x, point.y, point.z)
        verdure.setHSL(.19 + hue * .046, .26 + hue * .28, edge === 0 ? .42 + hue * .1 : .29 + hue * .13)
        colors.push(verdure.r, verdure.g, verdure.b)
      }
      if (row === 0) continue
      for (let col = 0; col < 2; col++) {
        const a = offset + (row - 1) * 3 + col
        triangles.push(a, a + 1, a + 3, a + 1, a + 4, a + 3)
      }
    }
  }

  for (let i = 0; i < 14; i++) {
    const angle = i * 2.399 + .4
    const trunk = (i < 6 ? elbow.clone().lerp(fork, i / 6) : fork.clone().lerp(crown, (i - 6) / 9))
    const span = .37 + .15 * Math.sin(i * 1.8) - i * .012
    const mid = trunk.clone().add(new Vector3(Math.sin(angle) * span * .58, .08, Math.cos(angle) * span * .58))
    const tip = trunk.clone().add(new Vector3(Math.sin(angle) * span, .18 + .027 * (i % 3), Math.cos(angle) * span))
    shaft(tree, m.treeBark, trunk.toArray(), mid.toArray(), .008, .0045)
    shaft(tree, m.treeBark, mid.toArray(), tip.toArray(), .0045, .0014)
    for (let j = 0; j < 11; j++) {
      const origin = j < 4 ? trunk.clone().lerp(mid, .3 + j * .2) : mid.clone().lerp(tip, (j - 3) * .124)
      const rotation = angle + (j % 2 ? .91 : -.91)
      const direction = new Vector3(Math.sin(rotation), .18 + Math.sin(j * 2.8) * .45, Math.cos(rotation)).normalize()
      leaf(origin, direction, .062 + .055 * Math.sin((j + 1) * 1.26) ** 2, ((i * 3 + j * 7) % 13) / 12)
      if (j % 2 === 0) {
        const end = origin.clone().addScaledVector(direction, .12)
        end.y += .068
        shaft(tree, m.treeBark, origin.toArray(), end.toArray(), .0029, .0011)
        leaf(end, direction.clone().add(up.clone().multiplyScalar(.5)).normalize(), .079, .5)
        leaf(origin.clone().lerp(end, .57), direction.clone().cross(up).addScaledVector(up, .3).normalize(), .068, .82)
      }
    }
  }
  const foliage = new BufferGeometry()
  foliage.setAttribute('position', new Float32BufferAttribute(positions, 3))
  foliage.setAttribute('color', new Float32BufferAttribute(colors, 3))
  foliage.setIndex(triangles)
  foliage.computeVertexNormals()
  place(tree, foliage, m.leaf, [0, 0, 0])
}

function windowWall(group: Group, m: Surfaces) {
  for (const x of [-3.34, -1.65, 0, 1.65, 3.34]) {
    slab(group, m.charcoal, [.045, 2.93, .12], [x, 1.55, GARDEN_WALL], .003)
  }
  slab(group, m.charcoal, [.018, .146, .045], [1.617, 1.07, GARDEN_WALL + .073], .006)
  slab(group, m.brass, [.108, .014, .022], [1.575, 1.106, GARDEN_WALL + .102], .005)
  for (const y of [.08, 3.02]) slab(group, m.charcoal, [6.75, .08, .11], [0, y, GARDEN_WALL], .004)
  place(group, new PlaneGeometry(6.68, 2.85), m.glass, [0, 1.55, GARDEN_WALL], 0, false)
  for (const x of [-3.5, 3.5]) slab(group, m.wall, [.32, WALL_HEIGHT, .36], [x, WALL_HEIGHT / 2, GARDEN_WALL])
  slab(group, m.wall, [6.85, .24, .26], [0, 3.13, GARDEN_WALL], .009)
}

function curtain(group: Group, m: Surfaces, x: number) {
  const cloth = new PlaneGeometry(.86, 2.94, 48, 7)
  const points = cloth.attributes.position
  for (let i = 0; i < points.count; i++) {
    const u = points.getX(i)
    const v = points.getY(i)
    points.setZ(i, Math.sin(u * 64) * (.05 + (.5 - v / 3) * .032) + Math.cos(u * 25) * .012)
    points.setY(i, v + Math.cos(u * 13) * .023)
  }
  cloth.computeVertexNormals()
  place(group, cloth, m.ivory, [x, 1.52, -3.73])
}

function roomShell(group: Group, m: Surfaces, index: number) {
  // Large individual stone tiles keep the material scale consistent.
  for (let col = 0; col < 6; col++) {
    for (let row = 0; row < 7; row++) {
      const tile = slab(group, m.litFloor, [1.229, .075, 1.033], [-3.075 + col * 1.233, -.038, -3.48 + row * 1.035], 0, (col + row) % 2 * Math.PI)
      bakeUV(tile, index, 0)
    }
  }
  const ceiling = slab(group, m.litCeiling, [ROOM_WIDTH, .16, ROOM_DEPTH + .16], [0, WALL_HEIGHT + .08, -.38])
  bakeUV(ceiling, index, 3)
  for (const side of [-1, 1]) {
    const openEdge = (index === 0 && side === 1) || (index === 1 && side === -1)
    const segments = openEdge ? [[GARDEN_WALL, 1.46], [2.92, DOOR_Z]] : [[GARDEN_WALL, DOOR_Z]]
    for (const [rear, front] of segments) {
      const wall = slab(group, m.litWall, [.087, WALL_HEIGHT, front - rear], [side * (HALF_ROOM - .0435), WALL_HEIGHT / 2, (front + rear) / 2])
      bakeUV(wall, index, side === -1 ? 1 : 2)
      slab(group, m.stone, [.035, .064, front - rear], [side * (HALF_ROOM - .097), .032, (front + rear) / 2])
    }
    if (openEdge) {
      slab(group, m.wall, [.174, .57, 1.46], [side * HALF_ROOM, WALL_HEIGHT - .285, 2.19])
      slab(group, m.wood, [.185, .052, 1.46], [side * HALF_ROOM, WALL_HEIGHT - .57, 2.19])
    }
    slab(group, m.wall, [HALF_ROOM - DOOR_HALF, WALL_HEIGHT, .22], [side * ((HALF_ROOM + DOOR_HALF) / 2), WALL_HEIGHT / 2, DOOR_Z])
    slab(group, m.wood, [.085, 2.58, .256], [side * DOOR_HALF, 1.29, DOOR_Z], .008)
  }
  slab(group, m.wall, [2.1, .68, .24], [0, 2.9, DOOR_Z])
  slab(group, m.wood, [2.09, .065, .27], [0, 2.58, DOOR_Z])
  windowWall(group, m)
  if (index < 3) curtain(group, m, -2.94)
}

function livingRoom(group: Group, m: Surfaces) {
  const couch = new Group()
  couch.position.set(1.86, 0, -.67)
  couch.rotation.y = -Math.PI / 2
  group.add(couch)
  shade(group, m, 1.64, -.65, 2.25, 4.1, .032)
  shade(group, m, 1.86, -.67, 1.46, 3.65, .035)
  slab(couch, m.darkWood, [3.4, .12, 1.05], [0, .102, 0], .055)
  slab(couch, m.ivory, [3.51, .245, 1.13], [0, .252, 0], .09)
  slab(couch, m.ivory, [3.43, .58, .28], [0, .58, -.47], .13)
  for (const x of [-1.57, 1.57]) slab(couch, m.ivory, [.33, .455, 1.126], [x, .448, 0], .15)
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * .92
    const seat = pillow(couch, m.ivory, [.916, .91, .195], [x, .449, .075], i + .8)
    seat.rotation.x = -Math.PI / 2
    const back = pillow(couch, m.ivory, [.91, .52, .267], [x, .704, -.322], 2.7 * i)
    back.rotation.x = -.17
  }
  for (const [x, y, turn] of [[-1.11, .68, -.28], [1.1, .68, .24]]) {
    const accent = pillow(couch, x > 0 ? m.olive : m.sand, [.48, .45, .22], [x, y + .02, -.087], x)
    accent.rotation.z = turn
    accent.rotation.x = -.23
  }

  slab(group, m.rug, [3.78, .025, 3.35], [.44, .016, -.66], .009)
  shade(group, m, -.22, -.69, 2.02, 2.2, .034)
  shade(group, m, -.24, -.69, 1.22, 1.72, .036)
  slab(group, m.darkWood, [.94, .115, 1.48], [-.24, .096, -.69], .04)
  slab(group, m.wood, [1.17, .206, 1.72], [-.24, .234, -.69], .044)
  slab(group, m.wood, [1.118, .031, 1.672], [-.24, .353, -.69], .011)
  book(group, m, .04, .372, -.2, -.12, false)
  book(group, m, .025, .4, -.195, .066, true)
  houseplant(group, m, [-.51, .373, -.99], .28, .34, 'haworthia')
  houseplant(group, m, [-1.94, .006, -3.1], .88, 1.03, 'calathea', .39)
  shade(group, m, -1.94, -3.1, .77, .70)
  const bowl = [[0, 0], [.099, 0], [.118, .017], [.162, .064], [.165, .074], [.158, .078], [.147, .067], [.111, .028], [0, .023]]
  place(group, new LatheGeometry(bowl.map(([r, h]) => new Vector2(r, h)), 48), m.ceramic, [-.1, .371, -.8])

  // Fireplace surround and recessed dark opening.
  for (let i = 0; i < 5; i++) {
    slab(group, m.darkWood, [.12, 3.22, .58], [-3.56, 1.62, .32 + i * .585])
  }
  slab(group, m.stone, [.66, .43, 3.17], [-3.11, .21, -1.65], .012)
  slab(group, m.stone, [.47, 2.37, 2.66], [-3.42, 2.055, -1.57])
  for (const z of [-2.84, -.32]) slab(group, m.stone, [.51, .49, .24], [-3.37, .644, z])
  slab(group, m.charcoal, [.045, .43, 2.45], [-3.526, .625, -1.58])
  slab(group, m.charcoal, [.29, .035, 2.38], [-3.41, .448, -1.58])
  for (const z of [-1.68, -1.29, -1.02]) {
    const logs = round(group, m.wood, .04, .06, .44, [-3.37, .503, z])
    logs.rotation.x = Math.PI / 2 + z * .23
  }
  vessel(group, m.ceramicDark, -3.08, .43, -.106, .38)

  slab(group, m.darkWood, [.07, 1.54, 1.06], [3.594, 1.93, -.95], .012)
  slab(group, m.artwork, [.014, 1.455, .976], [3.55, 1.93, -.95])
  const endTable = round(group, m.darkWood, .265, .241, .505, [2.41, .253, 1.53])
  endTable.scale.z = .87
  vessel(group, m.ceramic, 2.41, .51, 1.54, .225)
  shaft(group, m.charcoal, [2.86, .04, -2.72], [2.86, 2.06, -2.72], .016)
  round(group, m.charcoal, .045, .211, .13, [2.86, 2.014, -2.72])
  round(group, m.glow, .157, .157, .009, [2.86, 1.951, -2.72])
  lamp(group, [2.86, 1.83, -2.72], 4.3, 2.4)
  vessel(group, m.ceramic, 2.40, .512, 1.71, .12)
  book(group, m, 2.39, .512, 1.40, -.22, true)
  const iron = matte(0x282522, .38, .55)
  for (const y of [.455, .845]) slab(group, iron, [.036, .028, 2.45], [-3.252, y, -1.58], .004)
  for (const z of [-2.793, -.367]) slab(group, iron, [.036, .38, .028], [-3.252, .65, z], .004)
  slab(group, iron, [.07, .118, .028], [-3.213, .64, -.49], .012)
  for (const y of [.52, .78]) round(group, iron, .016, .016, .057, [-3.225, y, -2.786])
  const doorGlass = new MeshStandardMaterial({
    color: 0xaaa096, roughness: .12, metalness: .52, transparent: true, opacity: .14, depthWrite: false,
  })
  place(group, new PlaneGeometry(2.408, .365), doorGlass, [-3.235, .65, -1.58], Math.PI / 2, false).renderOrder = 2
}

function kitchen(group: Group, m: Surfaces) {
  slab(group, m.darkWood, [.66, 2.76, 4.93], [-3.27, 1.39, -.99])
  for (let i = 0; i < 6; i++) {
    slab(group, m.wood, [.04, 2.65, .799], [-2.918, 1.392, -3.18 + i * .81], .006)
  }
  const fridgeZ = -1.56
  const fridge = matte(0x655f57, .41, .67)
  const fridgeTrim = matte(0x242222, .57, .28)
  slab(group, fridgeTrim, [.056, 2.40, .80], [-2.888, 1.33, fridgeZ], .013)
  slab(group, fridge, [.07, 1.65, .758], [-2.850, 1.67, fridgeZ], .014)
  slab(group, fridge, [.07, .645, .758], [-2.850, .505, fridgeZ], .014)
  slab(group, m.brass, [.061, .51, .021], [-2.803, 1.32, fridgeZ + .304], .008)
  slab(group, m.brass, [.061, .021, .39], [-2.803, .736, fridgeZ], .008)
  for (const z of [-2.37, .88, 1.68]) {
    slab(group, m.brass, [.025, .24, .017], [-2.887, 1.19, z + .34], .006)
  }
  slab(group, m.charcoal, [.049, .61, .61], [-2.889, 1.15, -.738], .009)
  slab(group, m.charcoal, [.01, .115, .585], [-2.856, 1.395, -.738], .003)
  const ovenGlass = matte(0x263031, .105, .52)
  slab(group, ovenGlass, [.012, .36, .51], [-2.856, 1.091, -.738], .012)
  for (const z of [-.932,-.545]) {
    const knob = round(group, m.brass, .025, .025, .023, [-2.841, 1.405, z])
    knob.rotation.z = Math.PI / 2
  }
  slab(group, m.brass, [.075, .027, .525], [-2.838, 1.298, -.737], .007)

  shade(group, m, -.25, -.45, 2.75, 4.5)
  slab(group, m.darkWood, [1.16, .085, 2.55], [-.28, .062, -.56], .016)
  slab(group, m.stone, [1.27, .719, 2.75], [-.28, .431, -.56], .028)
  const sink = { left: -.71, right: -.216, back: -1.32, front: -.771 }
  for (const [left, right, back, front] of [
    [-.99, sink.left, -2.025, .905], [sink.right, .43, -2.025, .905],
    [sink.left, sink.right, -2.025, sink.back], [sink.left, sink.right, sink.front, .905],
  ]) {
    slab(group, m.stone, [right - left, .147, front - back], [(left + right) / 2, .933, (back + front) / 2], .008)
  }
  slab(group, m.charcoal, [.493, .014, .545], [-.463, .798, -1.045], .012)
  round(group, m.brass, .032, .032, .011, [-.47, .805, -1.09])
  shaft(group, m.brass, [-.72, 1.003, -1.26], [-.72, 1.38, -1.26], .018)
  shaft(group, m.brass, [-.72, 1.38, -1.26], [-.49, 1.38, -1.164], .016)
  shaft(group, m.brass, [-.49, 1.38, -1.164], [-.49, 1.32, -1.164], .014)
  const dish = [[0, 0], [.13, 0], [.16, .012], [.24, .065], [.25, .079], [.246, .085], [.23, .073], [.145, .027], [0, .019]]
  place(group, new LatheGeometry(dish.map(([r, h]) => new Vector2(r, h)), 64), m.ceramicDark, [-.26, 1.007, .26])
  const peel = surface(m.wall.map!, .51, .002, 0xc7a238)
  for (const [x, z, angle] of [[-.31, .23, .45], [-.19, .26, -.8], [-.28, .34, 1.2]]) {
    const lemon = place(group, new SphereGeometry(.052, 20, 12), peel, [x, 1.084, z], angle)
    lemon.scale.set(1.27, .93, 1)
  }
  vessel(group, m.ceramic, -.1, 1.006, -1.73, .32)
  oliveSprig(group, m, -.1, 1.28, -1.73, .41)

  for (const z of [-1.34, -.43, .48]) {
    round(group, m.wood, .25, .237, .071, [.91, .654, z])
    for (const [x, dz] of [[-.15, -.11], [.15, -.11], [-.12, .13], [.12, .13]]) {
      const footX = .91 + x * 1.33
      const footZ = z + dz * 1.4
      shaft(group, m.darkWood, [footX, .014, footZ], [.91 + x, .65, z + dz], .026, .019)
      shade(group, m, footX, footZ, .17, .17, .012)
    }
    shade(group, m, .91, z, .61, .61)
  }
  const pendantShade = matte(0xa68c73, .66, .22)
  for (const z of [-1.25, .16]) {
    shaft(group, m.charcoal, [-.24, 2.32, z], [-.24, 3.21, z], .009)
    round(group, pendantShade, .09, .29, .17, [-.24, 2.24, z])
    round(group, m.glow, .215, .215, .013, [-.24, 2.155, z])
  }
  lamp(group, [-.24, 2.00, -.51], 3.8, 2.45)

  const table = round(group, m.wood, .68, .68, .076, [2.45, .758, -2.36])
  table.scale.x = .76
  table.scale.z = 1.18
  for (const z of [-2.73, -1.99]) {
    round(group, m.darkWood, .102, .16, .715, [2.45, .362, z])
  }
  shade(group, m, 2.49, -2.31, 1.75, 2.35)
  ceramicVase(group, [2.41, .798, -2.67], .26)
  slab(group, m.olive, [.24,.013,.26], [2.22,.805,-2.16], .005, -.28)
  for (const [x, z] of [[2.24, -2.16], [2.57, -1.99]]) {
    vessel(group, m.ceramic, x, .809, z, .091)
  }
  slab(group, m.darkWood, [.40, .027, .27], [-.46, 1.017, .62], .013, -.16)
  slab(group, m.sand, [.15, .014, .19], [.13, 1.014, -.64], .004, .18)
  ceramicVase(group, [3.40, 1.43, -2.85], .23)
  slab(group, m.wood, [.27,.044,.93], [3.47,1.407,-2.84], .009)
  faceArtwork(group, m, 1, -2.85, 1.98, .51, .63)
  for (const z of [-2.73, -1.99]) shade(group, m, 2.45, z, .46, .45, .012)
  for (const [x, z, direction] of [[2.42, -1.15, Math.PI], [3.19, -2.63, -Math.PI / 2], [2.39, -3.49, 0]]) {
    const chair = new Group()
    chair.position.set(x, 0, z)
    chair.rotation.y = direction
    group.add(chair)
    shade(chair, m, 0, 0, .66, .64, .011)
    slab(chair, m.sand, [.48, .075, .47], [0, .454, .025], .03)
    slab(chair, m.wood, [.49, .177, .071], [0, .793, -.209], .03)
    for (const legX of [-.18, .18]) {
      shaft(chair, m.darkWood, [legX * 1.24, .017, .214], [legX, .444, .178], .027, .022)
      shaft(chair, m.darkWood, [legX * 1.22, .017, -.234], [legX, .86, -.203], .025, .019)
      shade(chair, m, legX * 1.24, .214, .15, .15, .014)
      shade(chair, m, legX * 1.22, -.234, .15, .15, .014)
    }
  }
}

function duvet(bed: Group, material: MeshStandardMaterial, start: number, end: number, height: number) {
  const fabric = new PlaneGeometry(2.6, end - start, 104, 72)
  const points = fabric.attributes.position
  for (let i = 0; i < points.count; i++) {
    const u = points.getX(i)
    const t = .5 - points.getY(i) / (end - start)
    const z = MathUtils.lerp(start, end, t)
    const drop = MathUtils.smoothstep(Math.abs(u), .99, 1.29) * .4 + MathUtils.smoothstep(z, 1.10, 1.37) * .22
    const bias = .34 * Math.sin(z * 2.4 + u * .8)
    const crease = Math.sin((u + bias) * 7.3 + z * 3.2)
    const folds = .027 * crease * Math.sin(u * 2.4 + z * 2) + .018 * Math.cos(u * 5.2 - z * 3.5)
    const edge = MathUtils.smoothstep(Math.abs(u), .75, 1.25) * Math.sin(z * 8.5 + u * 5.5) * .017
    points.setXYZ(i, u + .027 * Math.sin(z * 8), height - drop + folds + edge, z)
  }
  fabric.computeVertexNormals()
  const cloth = material.clone()
  cloth.side = DoubleSide
  place(bed, fabric, cloth, [0, 0, 0])
}

function bedroom(group: Group, m: Surfaces) {
  const bed = new Group()
  bed.position.set(.02, 0, -1.52)
  group.add(bed)
  // A low-screen wall anchors the bed and leaves the upper glazing exposed.
  slab(group, m.darkWood, [4.08, 1.39, .15], [.02, .695, -2.966], .012)
  slab(group, m.wood, [4.13, .048, .17], [.02, 1.413, -2.966], .012)
  for (const x of [-1.32, -.66, 0, .66, 1.32]) {
    slab(group, m.charcoal, [.007, 1.376, .015], [x, .694, -2.885], .002)
  }
  shade(group, m, .02, -1.52, 3.39, 3.07)
  faceArtwork(group, m, -1, -2.55, 1.69, .74, .96)
  faceArtwork(group, m, -1, -1.68, 1.69, .74, .96, m.bedroomPrint)
  slab(bed, m.rug, [3.51, .025, 3.1], [0, .014, .21], .008)
  slab(bed, m.darkWood, [2.34, .27, 2.58], [0, .18, .008], .11)
  slab(bed, m.sand, [2.49, 1.11, .28], [0, .65, -1.24], .126)
  slab(bed, m.ivory, [2.23, .42, 2.45], [0, .43, -.015], .15)
  duvet(bed, m.ivory, -.56, 1.36, .697)
  duvet(bed, m.sand, .49, 1.315, .742)
  for (const x of [-.54, .54]) {
    const linen = pillow(bed, m.ivory, [.99, .56, .31], [x, .821, -.89], x * 5)
    linen.rotation.x = -.78
    linen.rotation.z = x * .085
    const cushion = pillow(bed, m.sand, [.49, .43, .23], [x * .9, .81, -.63], x * 7)
    cushion.rotation.x = -.41
    cushion.rotation.z = -.095 * x
  }
  for (const x of [-1.64, 1.64]) {
    slab(bed, m.wood, [.65, .47, .59], [x, .272, -.882], .033)
    slab(bed, m.darkWood, [.54, .013, .018], [x, .352, -.579])
    round(bed, m.brass, .016, .115, .034, [x, .528, -.956])
    shaft(bed, m.brass, [x, .541, -.956], [x, .911, -.956], .017)
    round(bed, m.brass, .061, .206, .135, [x, .955, -.956])
    round(bed, m.glow, .156, .156, .012, [x, .889, -.956])
  }
  book(bed, m, 1.65, .512, -.70, .17, true)
  vessel(bed, m.ceramicDark, -1.57, .511, -.73, .09)
  for (const x of [-1.64, 1.64]) shade(bed, m, x, -.88, .75, .68)
  lamp(bed, [1.64, .849, -.956], 3.1, 1.9)
  lamp(bed, [-1.64, .849, -.956], 2.3, 1.65)
  for (let i = 0; i < 7; i++) {
    slab(group, m.darkWood, [.19, 3.21, .53], [-3.55, 1.61, -.2 + i * .536])
  }
  slab(group, m.wall, [.075, 2.29, .94], [3.574, 1.47, -.97], .014)
  slab(group, m.sand, [.082, 1.74, .66], [3.526, 1.47, -.97], .008)
}

function bathroom(group: Group, m: Surfaces, compact = false) {
  for (let i = 0; i < 10; i++) {
    slab(group, m.wood, [.05, 2.86, .095], [.73 + i * .235, 1.5, -3.72], .009, -.33)
  }
  const outline = [
    [0, .048], [.52, .048], [.67, .08], [.75, .21], [.84, .43], [.884, .58],
    [.882, .619], [.85, .632], [.817, .612], [.77, .44], [.69, .25], [.61, .172], [0, .17],
  ]
  const tub = place(group, new LatheGeometry(outline.map(([r, h]) => new Vector2(r, h)), 96), m.bathStone, [.08, 0, -.83], -.23)
  tub.scale.z = .62
  shade(group, m, .08, -.83, 2.45, 1.62)
  shade(group, m, .08, -.83, 1.60, .98, .012)
  shade(group, m, -.91, -1.22, .30, .30, .013)
  round(group, m.brass, .069, .074, .019, [-.91,.013,-1.22])
  const towel = new PlaneGeometry(.43, .66, 34, 52)
  const weave = towel.attributes.position
  for (let i = 0; i < weave.count; i++) {
    const x = weave.getX(i)
    const t = (weave.getY(i) + .33) / .66
    const angle = Math.PI * MathUtils.smoothstep(t, .14, .47)
    const hanging = MathUtils.smoothstep(t, .44, 1)
    const ripple = Math.sin(x * 68 + t * 1.7) * .009 + Math.cos(x * 31 - t) * .012
    weave.setXYZ(i, x + .012 * Math.sin(t * 3), .598 + .052 * Math.sin(angle) - .39 * hanging + ripple * .33,
      -.389 + .069 * (1 - Math.cos(angle)) - x * .51 - hanging * .092 + ripple * (.45 + hanging))
  }
  towel.computeVertexNormals()
  const terry = m.ivory.clone()
  terry.side = DoubleSide
  place(group, towel, terry, [.40, 0, 0])
  shaft(group, m.brass, [-.91, .02, -1.22], [-.91, .88, -1.22], .024)
  shaft(group, m.brass, [-.91, .88, -1.22], [-.68, .88, -1.22], .019)
  shaft(group, m.brass, [-.68, .88, -1.22], [-.68, .82, -1.22], .017)

  slab(group, m.darkWood, [.66, .61, 2.5], [2.89, .494, -.92], .033)
  slab(group, m.bathStone, [.74, .126, 2.61], [2.87, .851, -.92], .028)
  const profile = [[0, 0], [.21, 0], [.265, .047], [.31, .128], [.308, .135], [.293, .134], [.255, .069], [.175, .025], [0, .018]]
  const basin = place(group, new LatheGeometry(profile.map(([r, h]) => new Vector2(r, h)), 72), m.stone, [2.83, .913, -.92])
  basin.scale.x = .86
  round(group, m.brass, .024, .024, .005, [2.83, .934, -.92])
  shaft(group, m.brass, [3.11, .913, -1.19], [3.11, 1.235, -1.19], .018)
  shaft(group, m.brass, [3.11, 1.235, -1.19], [2.87, 1.235, -1.19], .016)
  slab(group, m.brass, [.065, 1.16, 1.22], [3.505, 1.82, -.943], .018)
  const mirror = new Reflector(new PlaneGeometry(1.15, 1.09), {
    textureWidth: compact ? 384 : 1024, textureHeight: compact ? 384 : 1024,
    color: 0xc5c7c5, clipBias: .004, multisample: compact ? 0 : 2,
  })
  mirror.position.set(3.46, 1.82, -.943)
  mirror.rotation.y = -Math.PI / 2
  group.add(mirror)
  const diffuser = new MeshBasicMaterial({ color: 0xffe6c6 })
  slab(group, diffuser, [.021, .93, .067], [3.46, 1.82, -1.63], .01)
  for (const y of [1.51, 1.82, 2.13]) lamp(group, [3.34, y, -1.64], .66, 1.3)
  ceramicVase(group, [2.94, .915, -1.76], .24)
  slab(group, m.darkWood, [.24, .026, .32], [2.8, .927, -.16], .01)
  round(group, m.ceramicDark, .042, .046, .107, [2.77, .991, -.21])
  shaft(group, m.brass, [2.77, 1.038, -.21], [2.77, 1.063, -.21], .012)
  houseplant(group, m, [-1.60, .009, .18], .63, .63, 'calathea', .28)
  shade(group, m, -1.60, .18, .67, .62)
  const stoolX = 1.19
  const stoolZ = -.55
  round(group, m.wood, .219, .216, .058, [stoolX, .412, stoolZ])
  for (const angle of [0, 2.095, 4.19]) {
    const x = Math.cos(angle), z = Math.sin(angle)
    shaft(group, m.darkWood, [stoolX+x*.17, .013, stoolZ+z*.17], [stoolX+x*.12, .39, stoolZ+z*.12], .026, .019)
  }
  shade(group, m, stoolX, stoolZ, .57, .55)
  slab(group, m.ivory, [.27, .036, .23], [stoolX, .459, stoolZ], .014, .2)
  slab(group, m.sand, [.235, .034, .195], [stoolX+.011, .493, stoolZ], .013, .12)
  place(group, new BoxGeometry(.018, 2.44, 1.26), m.shower, [-2.39, 1.23, -2.91], 0, false)
  slab(group, m.brass, [.036, 2.44, .031], [-2.39, 1.23, -2.28])
}

function corridor(scene: Scene, m: Surfaces) {
  const width = ROOM_WIDTH * 2
  const depth = 2 * (Math.abs(floorplan.rooms[0].z) - DOOR_Z) + .11
  for (let i = 0; i < 12; i++) {
    slab(scene, m.floor, [width / 12 - .003, .095, depth], [-HALF_ROOM * 2 + (i + .5) * width / 12, -.046, 0])
  }
  slab(scene, m.ceiling, [width + .15, .16, depth], [0, 3.32, 0])

  // Entry door at the west end, daylight at the east end.
  slab(scene, m.wall, [.18, WALL_HEIGHT, depth], [-ROOM_WIDTH, WALL_HEIGHT / 2, 0])
  slab(scene, m.darkWood, [.12, 2.49, 1.36], [-ROOM_WIDTH + .105, 1.245, 0], .014)
  slab(scene, m.brass, [.052, .42, .036], [-ROOM_WIDTH + .19, 1.13, -.48], .015)
  for (const z of [-1.31, 0, 1.31]) slab(scene, m.charcoal, [.13, 3.05, .06], [ROOM_WIDTH, 1.535, z])
  slab(scene, m.stone, [.23, .14, depth], [ROOM_WIDTH, .07, 0])
  slab(scene, m.wall, [.21, .22, depth], [ROOM_WIDTH, 3.12, 0])
  place(scene, new PlaneGeometry(depth, 2.91), m.glass, [ROOM_WIDTH, 1.53, 0], -Math.PI / 2, false)

  slab(scene, m.rug, [13.5, .014, .91], [0, .007, 0], .004)
  for (const x of [-6.1, -3.2, 0, 3.2, 6.1]) {
    round(scene, m.charcoal, .085, .085, .04, [x, 3.219, 0])
    round(scene, m.glow, .057, .057, .019, [x, 3.187, 0])
  }
  for (const x of [-3.2, 3.2]) {
    const downlight = new SpotLight(0xffdbad, 48, 5.7, .94, .94, 2)
    downlight.position.set(x, 3.16, 0)
    downlight.target.position.set(x, 0, 0)
    scene.add(downlight, downlight.target)
  }
  slab(scene, m.darkWood, [1.34, .41, .32], [5.67, .277, 1.056], .02)
  slab(scene, m.sand, [1.36, .09, .35], [5.67, .519, 1.059], .04)
  // Recessed gallery rail and framed prints between the door openings.
  for (const side of [-1, 1]) {
    const wallZ = side * (depth / 2 - .18)
    slab(scene, m.darkWood, [4.6, .045, .12], [0, .083, wallZ])
    for (const [i, x] of [-1.4, 0, 1.4].entries()) {
      const frameZ = wallZ - side * .027
      slab(scene, m.darkWood, [.88, 1.22, .052], [x, 1.66, frameZ], .008)
      slab(scene, m.paper, [.852, 1.19, .008], [x, 1.66, frameZ - side * .031])
      const print = m.artwork.clone()
      print.map = m.artwork.map!.clone()
      print.map.repeat.set(.46, .71)
      print.map.offset.set(i * .27, i * .12)
      slab(scene, print, [.67, .92, .006], [x, 1.66, frameZ - side * .038])
    }
  }
  for (const x of [-1.38, 1.38]) {
    const light = new SpotLight(0xffe6c6, 16, 3.1, .52, .85, 2)
    light.position.set(x, 3.14, -.63)
    light.target.position.set(x, 1.65, -1.22)
    scene.add(light, light.target)
  }
  book(scene, m, 5.94, .566, 1.04, -.11, true)
  houseplant(scene, m, [-5.84, .008, -1.02], .55, .50, 'calathea', .22)
}

function garden(scene: Scene, m: Surfaces, panorama: Texture, litter: Texture) {
  const groundLevel = -.145
  const dome = new Vector3(48, 1.47, 1.12) // radius, height, yaw
  const shell = new SphereGeometry(dome.x, 96, 64)
  shell.scale(-1, 1, 1)
  const sky = new Mesh(shell, new MeshBasicMaterial({
    map: panorama, depthWrite: false, toneMapped: false, fog: false,
  }))
  sky.position.y = dome.y
  sky.rotation.y = dome.z
  sky.renderOrder = -10
  scene.add(sky)

  const earth = new MeshBasicMaterial({ map: litter, toneMapped: false, fog: false })
  earth.onBeforeCompile = shader => {
    shader.uniforms.windowPanorama = { value: panorama }
    shader.uniforms.windowDome = { value: dome }
    shader.vertexShader = 'varying vec3 gardenPosition;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\ngardenPosition = (modelMatrix * vec4(position, 1.)).xyz;',
    )
    shader.fragmentShader = 'varying vec3 gardenPosition;\nuniform sampler2D windowPanorama;\nuniform vec3 windowDome;\n'
      + shader.fragmentShader.replace('#include <map_fragment>', `
        #include <map_fragment>
        vec2 p = gardenPosition.xz;
        float distanceFromHouse = max(abs(p.x) - 7.4, abs(p.y) - 8.55);
        vec3 origin = cameraPosition - vec3(0., windowDome.y, 0.);
        vec3 ray = normalize(gardenPosition - cameraPosition);
        float b = dot(origin, ray);
        float rayLength = -b + sqrt(max(0., b*b - dot(origin, origin) + windowDome.x * windowDome.x));
        vec3 normal = normalize(origin + ray * rayLength);
        vec2 photoUV = vec2(fract((atan(normal.z, normal.x) + windowDome.z) / (2.*PI)),
          1. - acos(clamp(normal.y, -1., 1.)) / PI);
        vec3 forest = texture2D(windowPanorama, photoUV).rgb;
        vec3 soil = diffuseColor.rgb * vec3(.70, .56, .39);
        diffuseColor.rgb = mix(soil, forest, smoothstep(1.7, 7.1, distanceFromHouse));
      `)
  }
  const floor = new PlaneGeometry(80, 80)
  const uv = floor.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 48, uv.getY(i) * 48)
  const nearGround = place(scene, floor, earth, [0, groundLevel, 0], 0, false)
  nearGround.rotation.x = -Math.PI / 2

  for (const side of [-1, 1]) {
    for (let i = 0; i < 12; i++) {
      slab(scene, m.stone, [1.226, .13, 1.83], [(i - 5.5) * 1.23, -.069, side * 9.40])
    }
  }
  slab(scene, m.stone, [1.1, .14, 2.65], [7.88, -.071, 0])
}

function batchMeshes(scene: Scene) {
  scene.updateMatrixWorld(true)
  const batches = new Map<string, Mesh[]>()
  scene.traverse((object) => {
    if (!(object instanceof Mesh) || object instanceof InstancedMesh || Array.isArray(object.material) || object.material.transparent) return
    const key = `${object.material.uuid}:${object.castShadow}`
    const batch = batches.get(key)
    if (batch) batch.push(object)
    else batches.set(key, [object])
  })

  for (const meshes of batches.values()) {
    if (meshes.length < 2) continue
    const geometries = meshes.map((mesh) =>
      (mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone()).applyMatrix4(mesh.matrixWorld),
    )
    const geometry = mergeGeometries(geometries)
    geometries.forEach((source) => source.dispose())
    if (!geometry) continue
    const batch = new Mesh(geometry, meshes[0].material)
    batch.castShadow = meshes[0].castShadow
    batch.receiveShadow = meshes[0].receiveShadow
    scene.add(batch)
    for (const mesh of meshes) {
      mesh.removeFromParent()
      mesh.geometry.dispose()
    }
  }
}

export async function makeHouse(panoramaSize = 4096, compact = false) {
  const panoramaFile = panoramaSize < 4096 ? 'forest-mobile-2048' : `forest-detail-${panoramaSize >= 6144 ? 6144 : 4096}`
  const forestImage = new Image()
  forestImage.fetchPriority = 'high'
  forestImage.src = `${import.meta.env.BASE_URL}materials/${panoramaFile}.webp${panoramaSize >= 4096 ? '?v=window' : ''}`
  const [m, panorama, litter] = await Promise.all([
    loadMaterials(),
    forestImage.decode().then(() => new Texture(forestImage)),
    new TextureLoader().loadAsync(`${import.meta.env.BASE_URL}materials/leaf-litter-color.webp`),
  ])
  panorama.colorSpace = SRGBColorSpace
  panorama.anisotropy = 8
  panorama.needsUpdate = true
  litter.colorSpace = SRGBColorSpace
  litter.wrapS = litter.wrapT = MirroredRepeatWrapping
  litter.anisotropy = 8
  const scene = new Scene()
  scene.background = new Color(0x858f80)
  scene.fog = new Fog(0x858f80, 31, 69)
  scene.add(new HemisphereLight(0xe0edff, 0x9a795d, .22))

  const sun = new DirectionalLight(0xffedcf, 3.3)
  sun.position.set(-10.6, 7.5, -19.2)
  sun.target.position.set(-1.5, .2, -1.2)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 15, bottom: -14, near: .2, far: 52 })
  sun.shadow.camera.updateProjectionMatrix()
  const shadowSize = compact ? 1024 : 2048
  sun.shadow.mapSize.set(shadowSize, shadowSize)
  sun.shadow.bias = -.00025
  sun.shadow.normalBias = .016
  sun.shadow.radius = 3
  scene.add(sun, sun.target)

  let hearth!: Group
  const rooms = [livingRoom, kitchen, bedroom, bathroom]
  rooms.forEach((furnish, index) => {
    const room = new Group()
    const anchor = floorplan.rooms[index]
    room.position.set(anchor.x, 0, anchor.z)
    room.rotation.y = anchor.turn * Math.PI
    roomShell(room, m, index)
    furnish(room, m, compact)
    if (index === 0) hearth = room
    scene.add(room)
  })
  const updateFire = addFire(hearth)
  corridor(scene, m)
  garden(scene, m, panorama, litter)
  batchMeshes(scene)

  function dispose() {
    const materials = new Set<Material>()
    const textures = new Set<Texture>()
    scene.traverse((object) => {
      if (!(object instanceof Mesh)) return
      if (object instanceof Reflector) object.dispose()
      object.geometry.dispose()
      if (object instanceof InstancedMesh) object.dispose()
      const material = object.material as Material
      materials.add(material)
      for (const value of Object.values(material)) {
        if (value instanceof Texture && !value.isRenderTargetTexture) textures.add(value)
      }
    })
    materials.forEach((material) => material.dispose())
    textures.forEach((texture) => texture.dispose())
    sun.shadow.dispose()
  }

  return { scene, dispose, updateFire, glass: m.glass }
}



