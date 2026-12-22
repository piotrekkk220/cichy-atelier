import {
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  Float32BufferAttribute,
  Fog,
  Group,
  HemisphereLight,
  InstancedMesh,
  LatheGeometry,
  Material,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  MirroredRepeatWrapping,
  Object3D,
  PlaneGeometry,
  PointLight,
  Scene,
  SphereGeometry,
  SpotLight,
  SRGBColorSpace,
  Texture,
  TextureLoader,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';

import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { FurnishingSlot } from './houseplants';
import { forestFloor } from './woodland-floor';
import { addFire } from './fire';
import { floorplan } from './layout';

const {
  width: ROOM_WIDTH,
  height: WALL_HEIGHT,
  rear: GARDEN_WALL,
  front: DOOR_Z,
  doorHalf: DOOR_HALF,
} = floorplan;
const HALF_ROOM = ROOM_WIDTH / 2;
const ROOM_DEPTH = DOOR_Z - GARDEN_WALL;

type XYZ = [number, number, number];

function matte(color: number, roughness = 0.78, metalness = 0) {
  return new MeshStandardMaterial({ color, roughness, metalness });
}

function surface(map: Texture, roughness: number, bumpScale: number, color = 0xffffff) {
  return new MeshStandardMaterial({ color, map, bumpMap: map, bumpScale, roughness });
}

function pigmentPrint(index: number) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 704;
  const ctx = canvas.getContext('2d')!;
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  const print = surface(map, 0.97, 0.001);
  if (!ctx.ellipse) return print; // headless geometry export
  ctx.fillStyle = '#e6d9bf';
  ctx.fillRect(0, 0, 512, 704);
  const colors = ['#353a31', '#ab5738', '#b19671', '#647164', '#d7b583', '#58463c'];
  const disk = (x: number, y: number, r: number, color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };
  const ink = colors[0],
    clay = colors[1],
    sage = colors[3],
    cream = '#e6d9bf';
  const rect = (x: number, y: number, w: number, h: number, fill: string) => {
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w, h);
  };
  const stroke = (path: string, color: string, width: number) => {
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke(new Path2D(path));
  };
  switch (index) {
    case 0: // Arch study over the console
      rect(53, 105, 235, 503, sage);
      disk(322, 304, 119, clay);
      for (let r = 28; r < 172; r += 10)
        stroke(`M${252 - r} 644 V450 a${r} ${r} 0 0 1 ${r * 2} 0 V644`, cream, 3);
      break;
    case 1: // Late afternoon in the hills
      disk(174, 193, 81, clay);
      for (let k = 0; k < 5; k++) {
        ctx.fillStyle = [colors[4], colors[2], sage, colors[5], ink][k];
        ctx.beginPath();
        ctx.moveTo(0, 704);
        for (let x = 0; x <= 512; x++)
          ctx.lineTo(x, 317 + k * 77 + 64 * Math.sin(x / 133 + k + 1) + 10 * Math.cos(x / 51 + k));
        ctx.lineTo(512, 704);
        ctx.fill();
      }
      break;
    case 2: // Botanical woodcut
      rect(0, 0, 512, 704, '#414f42');
      stroke('M114 704 Q212 338 378 78', cream, 6);
      for (let n = 0; n < 11; n++) {
        const t = n / 12;
        ctx.save();
        ctx.translate(114 + 196 * t + 68 * t * t, 704 - 732 * t + 106 * t * t);
        ctx.rotate(n % 2 ? -0.58 : -1.96);
        ctx.fillStyle = n % 3 ? cream : colors[4];
        ctx.fill(new Path2D('M0 0 Q74 -68 159 0 Q87 48 0 0'));
        ctx.restore();
      }
      break;
    case 3: // Continuous line portrait
      disk(287, 236, 163, '#cc9f80');
      stroke(
        'M43 634 C198 564 223 524 179 427 C27 77 474 58 357 256 L382 326 L338 332 Q315 453 230 381 C311 404 251 576 464 611',
        ink,
        7,
      );
      stroke('M191 259 Q286 189 325 270 Q269 293 249 262 M308 361 Q327 351 337 361', ink, 5);
      break;
    case 4: // Kitchen still life
      rect(0, 428, 512, 276, sage);
      ctx.fillStyle = ink;
      ctx.fill(new Path2D('M65 495 L79 284 Q80 257 121 234 L121 96 H171 V234 Q213 257 213 284 L225 495Z'));
      disk(345, 411, 85, clay);
      disk(268, 473, 63, colors[4]);
      stroke('M340 366 Q345 290 424 254', ink, 8);
      break;
    case 5: // Hall, relief stripes
      rect(0, 0, 512, 704, clay);
      for (let n = 0; n < 13; n++) {
        const y = 55 + n * 42;
        stroke(`M0 ${y} Q185 ${y + 196} 296 ${y + 43} T555 ${y}`, cream, 13);
      }
      break;
    case 6: // Ink stones
      for (const [x, y, w, h, a] of [
        [232, 537, 174, 88, -0.08],
        [288, 368, 138, 76, 0.23],
        [224, 186, 99, 106, -0.46],
      ]) {
        ctx.beginPath();
        ctx.ellipse(x, y, w, h, a, 0, 2 * Math.PI);
        ctx.fillStyle = y === 368 ? sage : ink;
        ctx.fill();
      }
      break;
    case 7: // Architectural colour blocks
      rect(68, 86, 188, 353, colors[4]);
      rect(256, 86, 188, 177, ink);
      rect(256, 263, 188, 354, clay);
      rect(68, 439, 188, 178, sage);
      disk(256, 439, 95, cream);
      break;
  }
  const pixels = ctx.getImageData(0, 0, 512, 704);
  let seed = index + 1;
  for (let i = 0; i < pixels.data.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const noise = (seed >>> 27) - 16;
    for (let c = 0; c < 3; c++) pixels.data[i + c] += noise;
  }
  ctx.putImageData(pixels, 0, 0);
  return print;
}

type TextureSource = (name: string) => Promise<Texture>;

async function loadMaterials(load: TextureSource) {
  const names = [
    'orzech',
    'trawertyn',
    'len',
    'tynk',
    'atelier-daylight',
    'atelier-daylight-ao',
    'bath-stone-color',
    'bath-stone-normal',
    'bath-stone-rough',
  ];
  const [drape, [walnut, stone, linen, plaster, daylight, occlusion, bathColor, bathNormal, bathRough]] =
    await Promise.all([
      fetch(import.meta.env.BASE_URL + 'materials/drape.bin')
        .then((r) => r.arrayBuffer())
        .then((b) => new Int16Array(b)),
      Promise.all(
        names.map(async (name) => {
          const texture = await load(name);
          if (!['atelier-daylight-ao', 'bath-stone-normal', 'bath-stone-rough'].includes(name))
            texture.colorSpace = SRGBColorSpace;
          texture.anisotropy = 4;
          if (!name.startsWith('atelier-daylight')) texture.wrapS = texture.wrapT = MirroredRepeatWrapping;
          return texture;
        }),
      ),
    ]);
  for (const map of [bathColor, bathNormal, bathRough]) map.anisotropy = 8;
  const bathStone = new MeshStandardMaterial({
    map: bathColor,
    normalMap: bathNormal,
    normalScale: new Vector2(0.64, 0.64),
    roughnessMap: bathRough,
    roughness: 0.88,
    color: 0xe9dfd0,
  });

  const floor = stone.clone();
  for (const map of [walnut, stone, linen]) map.anisotropy = 8;
  daylight.channel = 1;
  occlusion.channel = 1;
  floor.repeat.set(1, 1);
  const rug = linen.clone();
  rug.repeat.set(7, 9);
  linen.repeat.set(3.2, 3.2);
  const contactCanvas = document.createElement('canvas');
  contactCanvas.width = contactCanvas.height = 64;
  const context = contactCanvas.getContext('2d')!;
  const gradient = context.createRadialGradient(32, 32, 4, 32, 32, 31);
  gradient.addColorStop(0, 'rgba(6,4,2,0.76)');
  gradient.addColorStop(0.52, 'rgba(6,4,2,0.42)');
  gradient.addColorStop(1, 'rgba(24,18,12,0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 64, 64);

  const floorSurface = surface(floor, 0.83, 0.005, 0xe7d8c6);
  const wallSurface = surface(plaster, 0.96, 0.014, 0xe7d9c6);
  const ceiling = surface(plaster, 0.97, 0.007, 0xeee2d1);
  const wood = surface(walnut, 0.58, 0.005, 0xd5c4af);
  function lit(base: MeshStandardMaterial, strength: number) {
    const material = base.clone();
    material.lightMap = daylight;
    material.lightMapIntensity = strength;
    material.aoMap = occlusion;
    material.aoMapIntensity = 0.9;
    return material;
  }

  return {
    wood,
    darkWood: surface(walnut, 0.58, 0.015, 0x98765f),
    stone: surface(stone, 0.68, 0.022),
    floor: floorSurface,
    bathStone,
    litFloor: lit(floorSurface, 1.7),
    litWall: lit(wallSurface, 1.6),
    litCeiling: lit(ceiling, 1.35),
    drape,
    ivory: surface(linen, 0.92, 0.005),
    sand: surface(linen, 0.91, 0.005, 0xc3a88d),
    olive: surface(linen, 0.91, 0.005, 0x7d8163),
    rug: surface(rug, 1, 0.018, 0xa29680),
    wall: wallSurface,
    ceiling,
    charcoal: matte(0x28251f, 0.62),
    brass: matte(0xb69b77, 0.24, 0.83),
    ceramic: surface(plaster, 0.37, 0.0014, 0xb39c84),
    ceramicDark: matte(0x463b2b, 0.8),
    treeBark: surface(walnut, 0.98, 0.02, 0x846e56),
    leaf: new MeshStandardMaterial({
      color: 0xacba87,
      roughness: 0.61,
      side: DoubleSide,
      vertexColors: true,
      emissive: 0x25320e,
      emissiveIntensity: 0.095,
      envMapIntensity: 0.27,
    }),
    soil: matte(0x33271d, 0.98),
    artwork: pigmentPrint(1),
    bedroomPrint: pigmentPrint(2),
    paper: matte(0xc9bca5),
    glass: new MeshPhysicalMaterial({
      color: 0xf6faf7,
      roughness: 0.065,
      ior: 1.45,
      opacity: 0.045,
      transparent: true,
      depthWrite: false,
      envMapIntensity: 0.62,
      specularIntensity: 0.24,
      side: DoubleSide,
    }),
    shower: new MeshBasicMaterial({ color: 0xc4ded3, transparent: true, opacity: 0.13, depthWrite: false }),
    contact: new MeshBasicMaterial({
      map: new CanvasTexture(contactCanvas),
      transparent: true,
      depthWrite: false,
    }),
    glow: new MeshBasicMaterial({ color: 0xffdf9f }),
  };
}

type Surfaces = Awaited<ReturnType<typeof loadMaterials>>;

function place(
  container: Object3D,
  geometry: BufferGeometry,
  material: Material,
  [x, y, z]: XYZ,
  turn = 0,
  shadow = true,
) {
  const mesh = new Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.rotation.y = turn;
  mesh.castShadow = shadow;
  mesh.receiveShadow = shadow;
  container.add(mesh);
  return mesh;
}

function slab(container: Object3D, material: Material, [w, h, d]: XYZ, at: XYZ, edge = 0, turn = 0) {
  const geometry = edge
    ? new RoundedBoxGeometry(w, h, d, material.userData.compact ? 1 : 2, edge)
    : new BoxGeometry(w, h, d);
  return place(container, geometry, material, at, turn);
}

function bakeUV(mesh: Mesh, room: number, face: 0 | 1 | 2 | 3) {
  mesh.updateMatrix();
  const points = mesh.geometry.attributes.position;
  const uv = new Float32Array(points.count * 2);
  const point = new Vector3();
  for (let i = 0; i < points.count; i++) {
    point.fromBufferAttribute(points, i).applyMatrix4(mesh.matrix);
    const depth = (point.z - GARDEN_WALL) / ROOM_DEPTH;
    const wall = face === 1 || face === 2;
    const u = wall ? depth : point.x / ROOM_WIDTH + 0.5;
    const v = wall ? point.y / WALL_HEIGHT : depth;
    uv[2 * i] = (room + 0.035 + 0.93 * MathUtils.clamp(u, 0, 1)) / 4;
    uv[2 * i + 1] = (face + 0.035 + 0.93 * MathUtils.clamp(v, 0, 1)) / 4;
  }
  mesh.geometry.setAttribute('uv1', new Float32BufferAttribute(uv, 2));
}

function round(
  container: Object3D,
  material: Material,
  top: number,
  bottom: number,
  height: number,
  at: XYZ,
) {
  return place(container, new CylinderGeometry(top, bottom, height, 24), material, at);
}

function lamp(group: Object3D, at: XYZ, intensity: number, distance: number) {
  const light = new PointLight(0xffcc88, intensity, distance, 2);
  light.position.set(...at);
  group.add(light);
}

function shaft(container: Object3D, material: Material, a: XYZ, b: XYZ, base: number, top = base) {
  const from = new Vector3(...a);
  const to = new Vector3(...b);
  const center = from.clone().lerp(to, 0.5);
  const piece = place(
    container,
    new CylinderGeometry(top, base, from.distanceTo(to), 8),
    material,
    center.toArray(),
  );
  piece.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), to.sub(from).normalize());
  return piece;
}

function shade(group: Group, m: Surfaces, x: number, z: number, w: number, d: number, height = 0.009) {
  const patch = place(group, new PlaneGeometry(w, d), m.contact, [x, height, z], 0, false);
  patch.rotation.x = -Math.PI / 2;
  return patch;
}

function vessel(group: Group, material: Material, x: number, y: number, z: number, size: number) {
  const silhouette = [
    [0, 0],
    [0.45, 0],
    [0.58, 0.13],
    [0.63, 0.42],
    [0.53, 0.78],
    [0.26, 0.93],
    [0.22, 1],
    [0.16, 1],
    [0.15, 0.94],
    [0.17, 0.85],
  ];
  return place(
    group,
    new LatheGeometry(
      silhouette.map(([r, h]) => new Vector2(r * size, h * size)),
      28,
    ),
    material,
    [x, y, z],
  );
}

// Two softly inflated cloth panels joined at a pinched, piped perimeter.
function pillow(group: Group, material: Material, dims: XYZ, at: XYZ, seed: number) {
  const shape = new Group();
  shape.position.set(...at);
  group.add(shape);
  const [width, height, depth] = dims;
  const outline = (u: number, v: number) =>
    new Vector3(
      u * width * (0.5 - 0.037 * v ** 6),
      v * height * (0.5 - 0.037 * u ** 6),
      0.006 * Math.sin(u * 3.1 + v * 3.3 + seed),
    );
  for (const side of [-1, 1]) {
    const cloth = material.userData.compact
      ? new PlaneGeometry(2, 2, 24, 18)
      : new PlaneGeometry(2, 2, 40, 30);
    const points = cloth.attributes.position;
    for (let i = 0; i < points.count; i++) {
      const u = points.getX(i) * side;
      const v = points.getY(i);
      const edge = Math.max(0, (1 - u * u) * (1 - v * v));
      const crease = Math.cos(14 * v + seed + u * 4 + 2 * Math.sin(6 * v + seed)) ** 8;
      const tuck = 0.016 * crease * Math.exp(-((Math.abs(u) - 0.85) ** 2) * 55);
      const p = outline(u, v);
      points.setXYZ(
        i,
        p.x,
        p.y,
        p.z +
          side *
            (0.5 * depth * edge ** 0.245 +
              0.004 *
                edge ** 0.45 *
                Math.sin(24 * v + seed + 3 * u + Math.sin(u * 11)) *
                Math.cos(13 * u - v) -
              tuck * Math.min(edge * 8, 1)),
      );
    }
    cloth.computeVertexNormals();
    place(shape, cloth, material, [0, 0, 0]);
  }
  const seam = [];
  for (let i = 0; i < 80; i++) {
    const t = (i % 20) / 10 - 1;
    seam.push(i < 20 ? outline(t, -1) : i < 40 ? outline(1, t) : i < 60 ? outline(-t, 1) : outline(-1, -t));
  }
  place(shape, new TubeGeometry(new CatmullRomCurve3(seam, true), 100, 0.0046, 6, true), material, [0, 0, 0]);
  return shape;
}

function book(group: Object3D, m: Surfaces, x: number, y: number, z: number, turn: number, dark: boolean) {
  const cover = dark ? m.charcoal : m.sand;
  slab(group, m.paper, [0.247, 0.021, 0.329], [x, y + 0.013, z], 0.003, turn);
  for (const height of [0, 0.026]) slab(group, cover, [0.263, 0.006, 0.345], [x, y + height, z], 0.003, turn);
  const spine = new Group();
  spine.position.set(x, y, z);
  spine.rotation.y = turn;
  group.add(spine);
  for (const z of [-0.134, 0.134]) slab(spine, m.brass, [0.002, 0.02, 0.006], [-0.132, 0.013, z]);
  slab(spine, m.brass, [0.145, 0.001, 0.012], [-0.019, 0.0296, -0.089]);
  slab(spine, m.brass, [0.081, 0.001, 0.004], [-0.051, 0.0296, -0.067]);
  slab(spine, cover, [0.007, 0.027, 0.342], [-0.128, 0.013, 0], 0.002);
}

function houseplant(
  group: Object3D,
  m: Surfaces,
  at: XYZ,
  size: number,
  wide: number,
  kind: 'calathea' | 'haworthia',
  potHeight = 0,
) {
  const planter = new Group();
  planter.position.set(...at);
  group.add(planter);
  if (potHeight) {
    const radius = wide * 0.22;
    shade(planter, m, 0, 0, radius * 2.45, radius * 2.45, 0.004);
    const profile = [
      [0, 0],
      [0.73, 0],
      [0.79, 0.035],
      [0.96, 0.89],
      [1, 0.95],
      [0.99, 1],
      [0.89, 1],
      [0.87, 0.91],
      [0.71, 0.06],
      [0, 0.06],
    ];
    place(
      planter,
      new LatheGeometry(
        profile.map(([r, y]) => new Vector2(r * radius, y * potHeight)),
        48,
      ),
      m.ceramic,
      [0, 0, 0],
    );
    round(planter, m.soil, radius * 0.87, radius * 0.84, 0.017, [0, potHeight * 0.9, 0]);
  }
  const slot = new FurnishingSlot(kind, size, wide);
  slot.position.y = potHeight * 0.87;
  slot.rotation.y = Math.PI * 0.24;
  planter.add(slot);
}

function ceramicVase(group: Object3D, at: XYZ, height: number) {
  const prop = new FurnishingSlot('vase', height, height * 0.64);
  prop.position.set(...at);
  group.add(prop);
}

function faceArtwork(
  group: Group,
  m: Surfaces,
  side: -1 | 1,
  z: number,
  y: number,
  width: number,
  height: number,
  picture = m.artwork,
) {
  slab(group, m.darkWood, [0.044, height, width], [side * 3.568, y, z], 0.008);
  slab(group, picture, [0.012, height - 0.058, width - 0.058], [side * 3.539, y, z]);
}

function oliveSprig(group: Object3D, m: Surfaces, x: number, y: number, z: number, height: number) {
  const tree = new Group();
  tree.position.set(x, y, z);
  tree.scale.setScalar(height);
  group.add(tree);
  const stemTop = 0;
  const base = new Vector3(0, stemTop, 0);
  const elbow = new Vector3(-0.052, stemTop + 0.291, 0.026);
  const fork = new Vector3(0.057, stemTop + 0.581, -0.026);
  const crown = new Vector3(0.018, stemTop + 0.89, 0.04);
  shaft(tree, m.treeBark, base.toArray(), elbow.toArray(), 0.026, 0.019);
  shaft(tree, m.treeBark, elbow.toArray(), fork.toArray(), 0.019, 0.011);
  shaft(tree, m.treeBark, fork.toArray(), crown.toArray(), 0.011, 0.0035);

  const positions: number[] = [];
  const colors: number[] = [];
  const triangles: number[] = [];
  const verdure = new Color();
  const up = new Vector3(0, 1, 0);

  function leaf(origin: Vector3, direction: Vector3, length: number, hue: number) {
    const cross = new Vector3().crossVectors(direction, up).normalize();
    const lift = new Vector3().crossVectors(cross, direction).normalize();
    const offset = positions.length / 3;
    for (let row = 0; row <= 5; row++) {
      const t = row / 5;
      const width = Math.pow(Math.sin(Math.PI * t), 1.04) * length * 0.185;
      const bend = Math.sin(t * Math.PI) * length * 0.095;
      for (const edge of [-1, 0, 1]) {
        const point = origin
          .clone()
          .addScaledVector(direction, t * length)
          .addScaledVector(cross, edge * width)
          .addScaledVector(lift, bend - Math.abs(edge) * width * 0.42);
        positions.push(point.x, point.y, point.z);
        verdure.setHSL(
          0.19 + hue * 0.046,
          0.26 + hue * 0.28,
          edge === 0 ? 0.42 + hue * 0.1 : 0.29 + hue * 0.13,
        );
        colors.push(verdure.r, verdure.g, verdure.b);
      }
      if (row === 0) continue;
      for (let col = 0; col < 2; col++) {
        const a = offset + (row - 1) * 3 + col;
        triangles.push(a, a + 1, a + 3, a + 1, a + 4, a + 3);
      }
    }
  }

  for (let i = 0; i < 14; i++) {
    const angle = i * 2.399 + 0.4;
    const trunk = i < 6 ? elbow.clone().lerp(fork, i / 6) : fork.clone().lerp(crown, (i - 6) / 9);
    const span = 0.37 + 0.15 * Math.sin(i * 1.8) - i * 0.012;
    const mid = trunk
      .clone()
      .add(new Vector3(Math.sin(angle) * span * 0.58, 0.08, Math.cos(angle) * span * 0.58));
    const tip = trunk
      .clone()
      .add(new Vector3(Math.sin(angle) * span, 0.18 + 0.027 * (i % 3), Math.cos(angle) * span));
    shaft(tree, m.treeBark, trunk.toArray(), mid.toArray(), 0.008, 0.0045);
    shaft(tree, m.treeBark, mid.toArray(), tip.toArray(), 0.0045, 0.0014);
    for (let j = 0; j < 11; j++) {
      const origin = j < 4 ? trunk.clone().lerp(mid, 0.3 + j * 0.2) : mid.clone().lerp(tip, (j - 3) * 0.124);
      const rotation = angle + (j % 2 ? 0.91 : -0.91);
      const direction = new Vector3(
        Math.sin(rotation),
        0.18 + Math.sin(j * 2.8) * 0.45,
        Math.cos(rotation),
      ).normalize();
      leaf(origin, direction, 0.062 + 0.055 * Math.sin((j + 1) * 1.26) ** 2, ((i * 3 + j * 7) % 13) / 12);
      if (j % 2 === 0) {
        const end = origin.clone().addScaledVector(direction, 0.12);
        end.y += 0.068;
        shaft(tree, m.treeBark, origin.toArray(), end.toArray(), 0.0029, 0.0011);
        leaf(end, direction.clone().add(up.clone().multiplyScalar(0.5)).normalize(), 0.079, 0.5);
        leaf(
          origin.clone().lerp(end, 0.57),
          direction.clone().cross(up).addScaledVector(up, 0.3).normalize(),
          0.068,
          0.82,
        );
      }
    }
  }
  const foliage = new BufferGeometry();
  foliage.setAttribute('position', new Float32BufferAttribute(positions, 3));
  foliage.setAttribute('color', new Float32BufferAttribute(colors, 3));
  foliage.setIndex(triangles);
  foliage.computeVertexNormals();
  place(tree, foliage, m.leaf, [0, 0, 0]);
}

function windowWall(group: Group, m: Surfaces) {
  for (const x of [-3.34, -1.65, 0, 1.65, 3.34]) {
    slab(group, m.charcoal, [0.045, 2.93, 0.12], [x, 1.55, GARDEN_WALL], 0.003);
  }
  slab(group, m.charcoal, [0.018, 0.146, 0.045], [1.617, 1.07, GARDEN_WALL + 0.073], 0.006);
  slab(group, m.brass, [0.108, 0.014, 0.022], [1.575, 1.106, GARDEN_WALL + 0.102], 0.005);
  for (const y of [0.08, 3.02]) slab(group, m.charcoal, [6.75, 0.08, 0.11], [0, y, GARDEN_WALL], 0.004);
  place(group, new PlaneGeometry(6.68, 2.85), m.glass, [0, 1.55, GARDEN_WALL], 0, false);
  for (const x of [-3.5, 3.5])
    slab(group, m.wall, [0.32, WALL_HEIGHT, 0.36], [x, WALL_HEIGHT / 2, GARDEN_WALL]);
  slab(group, m.wall, [6.85, 0.24, 0.26], [0, 3.13, GARDEN_WALL], 0.009);
}

function curtain(group: Group, m: Surfaces, x: number) {
  const cloth = new PlaneGeometry(0.86, 2.967, 108, 24);
  const points = cloth.attributes.position;
  for (let i = 0; i < points.count; i++) {
    const u = points.getX(i);
    const v = points.getY(i);
    const fall = 0.5 - v / 2.967;
    const wave = u * 56 + Math.sin(u * 17 + fall) * 0.52 + fall * Math.sin(u * 7) * 0.69;
    points.setXYZ(
      i,
      u * (1 + fall * 0.106),
      v + Math.cos(u * 13) * 0.017 * fall,
      Math.sin(wave) * (0.051 + fall * 0.027) + 0.014 * Math.cos(2 * wave) + 0.015 * Math.sin(u * 16),
    );
  }
  cloth.computeVertexNormals();
  const linen = m.ivory.clone();
  linen.side = DoubleSide;
  place(group, cloth, linen, [x, 1.506, -3.73]);
}

function roomShell(group: Group, m: Surfaces, index: number) {
  // Large individual stone tiles keep the material scale consistent.
  for (let col = 0; col < 6; col++) {
    for (let row = 0; row < 7; row++) {
      const tile = slab(
        group,
        m.litFloor,
        [1.229, 0.075, 1.033],
        [-3.075 + col * 1.233, -0.038, -3.48 + row * 1.035],
        0,
        ((col + row) % 2) * Math.PI,
      );
      bakeUV(tile, index, 0);
    }
  }
  const ceiling = slab(
    group,
    m.litCeiling,
    [ROOM_WIDTH, 0.16, ROOM_DEPTH + 0.16],
    [0, WALL_HEIGHT + 0.08, -0.38],
  );
  bakeUV(ceiling, index, 3);
  for (const side of [-1, 1]) {
    const openEdge = (index === 0 && side === 1) || (index === 1 && side === -1);
    const segments = openEdge
      ? [
          [GARDEN_WALL, 1.46],
          [2.92, DOOR_Z],
        ]
      : [[GARDEN_WALL, DOOR_Z]];
    for (const [rear, front] of segments) {
      const wall = slab(
        group,
        m.litWall,
        [0.087, WALL_HEIGHT, front - rear],
        [side * (HALF_ROOM - 0.0435), WALL_HEIGHT / 2, (front + rear) / 2],
      );
      bakeUV(wall, index, side === -1 ? 1 : 2);
      slab(
        group,
        m.stone,
        [0.035, 0.064, front - rear],
        [side * (HALF_ROOM - 0.097), 0.032, (front + rear) / 2],
      );
    }
    if (openEdge) {
      slab(group, m.wall, [0.174, 0.57, 1.46], [side * HALF_ROOM, WALL_HEIGHT - 0.285, 2.19]);
      slab(group, m.wood, [0.185, 0.052, 1.46], [side * HALF_ROOM, WALL_HEIGHT - 0.57, 2.19]);
    }
    slab(
      group,
      m.wall,
      [HALF_ROOM - DOOR_HALF, WALL_HEIGHT, 0.22],
      [side * ((HALF_ROOM + DOOR_HALF) / 2), WALL_HEIGHT / 2, DOOR_Z],
    );
    slab(group, m.wood, [0.085, 2.58, 0.256], [side * DOOR_HALF, 1.29, DOOR_Z], 0.008);
  }
  slab(group, m.wall, [2.1, 0.68, 0.24], [0, 2.9, DOOR_Z]);
  slab(group, m.wood, [2.09, 0.065, 0.27], [0, 2.58, DOOR_Z]);
  windowWall(group, m);
  if (index < 3) {
    slab(group, m.darkWood, [6.82, 0.045, 0.066], [0, 3.008, -3.73], 0.007);
    curtain(group, m, -2.94);
    if (index !== 1) curtain(group, m, 2.94);
  }
}

function loungeChair(room: Group, m: Surfaces, x: number, z: number, angle: number, fabric: Material) {
  const frame = new Group();
  frame.position.set(x, 0, z);
  frame.rotation.y = angle;
  room.add(frame);
  shade(frame, m, 0, 0, 1.36, 1.24);
  for (const side of [-1, 1]) {
    const sx = side * 0.396;
    for (const end of [-1, 1]) {
      const foot = end * 0.365;
      shaft(frame, m.wood, [sx, 0.006, foot], [sx, 0.594, end * 0.23], 0.021, 0.034);
      shade(frame, m, sx, foot, 0.19, 0.19, 0.013);
    }
    slab(frame, m.wood, [0.084, 0.048, 0.774], [sx, 0.593, 0.014], 0.023).rotation.x = -0.062;
    slab(frame, m.darkWood, [0.053, 0.067, 0.74], [sx, 0.304, 0], 0.014).rotation.x = -0.1;
    shaft(frame, m.wood, [sx, 0.274, -0.225], [sx, 0.92, -0.41], 0.036, 0.023);
    shaft(frame, m.brass, [sx, 0.334, 0.29], [sx + side * 0.031, 0.334, 0.29], 0.013);
  }
  for (let i = 0; i < 6; i++)
    slab(frame, m.wood, [0.79, 0.035, 0.098], [0, 0.303 + i * 0.012, -0.29 + i * 0.117], 0.008);
  for (const y of [0.51, 0.69, 0.865])
    slab(frame, m.wood, [0.8, 0.103, 0.034], [0, y, -0.242 - (y - 0.29) * 0.28], 0.012).rotation.x = -0.27;
  pillow(frame, fabric, [0.754, 0.74, 0.19], [0, 0.436, 0.036], 4).rotation.x = -Math.PI / 2 - 0.1;
  pillow(frame, fabric, [0.737, 0.646, 0.236], [0, 0.707, -0.235], 7).rotation.x = -0.27;
  pillow(frame, m.sand, [0.51, 0.251, 0.164], [0.034, 0.59, -0.035], 2).rotation.x = -0.38;
}

function coffee(group: Group, m: Surfaces, x: number, y: number, z: number, turn: number) {
  const cup = new Group();
  cup.position.set(x, y, z);
  cup.rotation.y = turn;
  group.add(cup);
  shade(cup, m, 0, 0, 0.246, 0.246, 0.002);
  round(cup, m.ceramic, 0.093, 0.06, 0.012, [0, 0.006, 0]);
  const profile = [
    [0, 0.012],
    [0.031, 0.012],
    [0.043, 0.027],
    [0.05, 0.094],
    [0.045, 0.094],
    [0.041, 0.072],
    [0, 0.068],
  ];
  place(
    cup,
    new LatheGeometry(
      profile.map(([r, h]) => new Vector2(r, h)),
      32,
    ),
    m.ceramic,
    [0, 0, 0],
  );
  round(cup, m.darkWood, 0.044, 0.044, 0.002, [0, 0.081, 0]);
  const handle = new CatmullRomCurve3([
    new Vector3(0.045, 0.079, 0),
    new Vector3(0.073, 0.075, 0),
    new Vector3(0.071, 0.047, 0),
    new Vector3(0.041, 0.032, 0),
  ]);
  place(cup, new TubeGeometry(handle, 16, 0.005, 8), m.ceramic, [0, 0, 0]);
}

function drape(parent: Group, m: Surfaces, bed: boolean, cover = false) {
  const width = bed ? 72 : 44;
  const rows = bed ? 48 : 24;
  const start = cover ? 25 : 0;
  const fabric = new PlaneGeometry(1, 1, width, rows - start);
  const p = fabric.attributes.position;
  const offset = bed ? 0 : 73 * 49;
  const material = (bed && !cover ? m.ivory : m.sand).clone();
  material.side = DoubleSide;
  if (!bed) material.color.setHex(0x926349);
  for (let i = 0; i < p.count; i++) {
    const row = Math.floor(i / (width + 1));
    const col = i % (width + 1);
    const k = (offset + i + start * (width + 1)) * 3;
    const x = m.drape[k] / 10000,
      y = m.drape[k + 1] / 10000,
      z = m.drape[k + 2] / 10000;
    const edge = Math.exp(-row * 0.45);
    const ripple = 0.003 * Math.sin(43 * x + 3 * Math.sin(z * 8)) * Math.cos(27 * z + x);
    p.setXYZ(i, x, y + ripple + edge * 0.012, z + (bed ? 0.025 * Math.sin(col * 0.17) * edge : 0));
  }
  fabric.computeVertexNormals();
  if (cover) {
    const n = fabric.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      const h = 0.019 + 0.004 * Math.cos(i * 0.33);
      p.setXYZ(i, p.getX(i) + h * n.getX(i), p.getY(i) + h * n.getY(i), p.getZ(i) + h * n.getZ(i));
    }
    fabric.computeVertexNormals();
  }
  place(parent, fabric, material, [0, 0, 0]);
  for (const row of [0, rows - start]) {
    const seam = Array.from({ length: width + 1 }, (_, i) =>
      new Vector3().fromBufferAttribute(p, (width + 1) * row + i),
    );
    place(
      parent,
      new TubeGeometry(new CatmullRomCurve3(seam), width * 2, cover ? 0.009 : 0.005, 6),
      material,
      [0, 0, 0],
    );
  }
  if (!bed)
    for (let j = 0; j <= rows; j++) {
      const v = new Vector3().fromBufferAttribute(p, j * (width + 1) + width);
      shaft(parent, material, v.toArray(), [v.x + 0.007, v.y - 0.05 + 0.009 * Math.cos(j), v.z], 0.0025);
    }
}

function paperPendant(group: Group, m: Surfaces, x: number, y: number, z: number, radius: number) {
  const height = radius * 0.62;
  shaft(group, m.charcoal, [x, 3.24, z], [x, y + height, z], 0.005);
  round(group, m.brass, 0.062, 0.062, 0.035, [x, 3.22, z]);
  const paper = m.ivory.clone();
  paper.emissive.setHex(0xffcc88);
  paper.emissiveIntensity = 0.34;
  const profile: Vector2[] = [];
  for (let i = 0; i <= 36; i++) {
    const angle = -1.32 + (i * 2.64) / 36;
    profile.push(new Vector2(radius * Math.cos(angle) + (i % 2 ? 0.007 : 0), height * Math.sin(angle)));
  }
  place(group, new LatheGeometry(profile, 36), paper, [x, y, z]);
  for (let i = -8; i <= 8; i++) {
    const angle = (i * 2.64) / 18;
    const rib = new TorusGeometry(radius * Math.cos(angle) + 0.002, 0.0026, 4, 36);
    place(group, rib, m.sand, [x, y + height * Math.sin(angle), z]).rotation.x = Math.PI / 2;
  }
  for (const sign of [-1, 1])
    round(group, m.darkWood, radius * 0.25, radius * 0.25, 0.014, [x, y + sign * height * 0.969, z]);
  round(group, m.glow, radius * 0.22, radius * 0.22, 0.004, [x, y - height * 0.969 - 0.008, z]);
}

function rugTrim(group: Group, m: Surfaces, width: number, depth: number, x: number, y: number, z: number) {
  for (const side of [-1, 1]) {
    const end = z + (side * depth) / 2;
    for (const inset of [0.046, 0.075, 0.085]) {
      slab(group, m.sand, [width - 0.02, 0.001, inset === 0.046 ? 0.015 : 0.005], [x, y, end - inset * side]);
    }
    for (let i = 0; i < 110; i++) {
      const px = x + (i / 110 - 0.495) * (width - 0.03);
      shaft(
        group,
        m.rug,
        [px, y - 0.005, end],
        [px + 0.01 * Math.sin(i), 0.004, end + side * (0.052 + 0.009 * Math.cos(i * 3))],
        0.005,
        0.008,
      );
    }
  }
}

function linenBasket(group: Group, m: Surfaces, x: number, z: number) {
  const profile = [new Vector2(0, 0)];
  for (let i = 0; i <= 40; i++)
    profile.push(new Vector2(0.222 + i * 0.001 + (i % 2 ? 0.006 : 0), 0.01 + i * 0.01));
  profile.push(new Vector2(0.249, 0.416), new Vector2(0.24, 0.26), new Vector2(0, 0.26));
  place(group, new LatheGeometry(profile, 36), m.treeBark, [x, 0, z]);
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12;
    shaft(
      group,
      m.wood,
      [x + 0.224 * Math.cos(a), 0.012, z + 0.224 * Math.sin(a)],
      [x + 0.266 * Math.cos(a), 0.41, z + 0.266 * Math.sin(a)],
      0.004,
    );
  }
  for (const [i, fabric] of [m.ivory, m.sand, m.ivory].entries()) {
    const tx = x + 0.122 * Math.sin(i * 2.094);
    const tz = z + 0.122 * Math.cos(i * 2.094);
    const h = 0.231 + 0.034 * i;
    round(group, fabric, 0.103, 0.091, h, [tx, 0.26 + h / 2, tz]);
    for (const r of [0.082, 0.061, 0.04])
      round(group, fabric, r, r + 0.001, 0.007, [tx, 0.26 + h + (0.09 - r) * 0.19, tz]);
  }
  shade(group, m, x, z, 0.91, 0.91);
}

function loungeDetails(group: Group, m: Surfaces) {
  paperPendant(group, m, -0.13, 2.34, -1.08, 0.46);
  rugTrim(group, m, 3.78, 3.35, 0.44, 0.029, -0.66);
  for (const [x, z, height] of [
    [0.094, -1.27, 0.146],
    [0.198, -1.18, 0.092],
  ]) {
    round(group, m.ceramicDark, 0.057, 0.055, height, [x, 0.369 + height / 2, z]);
    round(group, m.paper, 0.05, 0.05, 0.003, [x, 0.369 + height, z]);
    shaft(group, m.charcoal, [x, 0.369 + height, z], [x + 0.002, 0.382 + height, z], 0.002);
    shade(group, m, x, z, 0.21, 0.21, 0.37);
  }
  const specs = new Group();
  specs.position.set(0.03, 0.441, -0.19);
  specs.rotation.y = -0.29;
  group.add(specs);
  for (const side of [-1, 1]) {
    const lens = place(specs, new TorusGeometry(0.028, 0.0018, 6, 28), m.brass, [side * 0.035, 0, 0]);
    lens.rotation.x = -1.34;
    lens.scale.y = 0.8;
    shaft(specs, m.charcoal, [side * 0.063, 0, 0], [-side * 0.049, -0.008, -0.027], 0.002);
  }
  shaft(specs, m.brass, [-0.009, 0, 0], [0.009, 0, 0], 0.002);
}

function kitchenDetails(group: Group, m: Surfaces) {
  paperPendant(group, m, 2.45, 1.94, -2.36, 0.34);
  const hob = matte(0x191b1b, 0.14, 0.26);
  slab(group, hob, [0.55, 0.009, 0.65], [-0.567, 1.011, -0.34], 0.004);
  for (const z of [-0.49, -0.21]) {
    for (const x of [-0.686, -0.445]) {
      const rim = place(group, new TorusGeometry(0.103, 0.0013, 5, 40), m.ceramic, [x, 1.016, z]);
      rim.rotation.x = Math.PI / 2;
    }
  }
  const enamel = matte(0x59614a, 0.26, 0.22);
  const pot = new Group();
  pot.position.set(-0.686, 1.016, -0.49);
  group.add(pot);
  round(pot, enamel, 0.123, 0.113, 0.137, [0, 0.069, 0]);
  round(pot, m.charcoal, 0.127, 0.127, 0.008, [0, 0.138, 0]);
  round(pot, enamel, 0.075, 0.128, 0.025, [0, 0.154, 0]);
  round(pot, m.brass, 0.03, 0.017, 0.026, [0, 0.179, 0]);
  for (const side of [-1, 1]) slab(pot, m.charcoal, [0.061, 0.019, 0.067], [side * 0.144, 0.111, 0], 0.009);
  for (let i = 0; i < 3; i++) round(group, m.paper, 0.103, 0.079, 0.013, [2.46, 0.803 + i * 0.016, -2.36]);
  oliveSprig(group, m, 2.41, 1.037, -2.67, 0.39);
  for (const z of [-1.92, 0.8]) slab(group, m.wood, [1.24, 0.028, 0.037], [-0.28, 0.77, z]);
  for (let i = 0; i < 59; i++)
    slab(group, m.darkWood, [0.028, 0.66, 0.032], [0.36, 0.441, -1.884 + i * 0.046]);
}

function readingCorner(group: Group, m: Surfaces) {
  rugTrim(group, m, 3.51, 3.1, 0.02, 0.027, -1.31);
  const x = 2.87,
    z = -2.23;
  shade(group, m, x, z, 0.68, 0.68);
  round(group, m.brass, 0.168, 0.18, 0.032, [x, 0.016, z]);
  shaft(group, m.brass, [x, 0.03, z], [x, 1.68, z], 0.014);
  round(group, m.ivory, 0.172, 0.271, 0.316, [x, 1.57, z]);
  for (let i = 0; i < 44; i++) {
    const a = (i * Math.PI) / 22;
    shaft(
      group,
      m.sand,
      [x + 0.272 * Math.cos(a), 1.412, z + 0.272 * Math.sin(a)],
      [x + 0.173 * Math.cos(a), 1.728, z + 0.173 * Math.sin(a)],
      0.003,
    );
  }
  round(group, m.glow, 0.24, 0.24, 0.006, [x, 1.411, z]);
  shade(group, m, 2.11, -0.65, 0.71, 0.71);
  round(group, m.darkWood, 0.09, 0.178, 0.461, [2.11, 0.231, -0.65]);
  round(group, m.stone, 0.24, 0.236, 0.032, [2.11, 0.478, -0.65]);
  coffee(group, m, 2.094, 0.495, -0.62, -0.6);
  const pouf = new Group();
  pouf.position.set(-2.39, 0, -0.78);
  group.add(pouf);
  shade(pouf, m, 0, 0, 1.18, 1.18);
  round(pouf, m.darkWood, 0.284, 0.272, 0.06, [0, 0.031, 0]);
  const upholstery = [
    [0, 0.05],
    [0.3, 0.05],
    [0.339, 0.071],
    [0.354, 0.116],
    [0.356, 0.31],
    [0.346, 0.347],
    [0.316, 0.375],
    [0.26, 0.388],
    [0.128, 0.394],
    [0, 0.39],
  ];
  place(
    pouf,
    new LatheGeometry(
      upholstery.map(([r, h]) => new Vector2(r, h)),
      48,
    ),
    m.sand,
    [0, 0, 0],
  );
  place(pouf, new TorusGeometry(0.351, 0.005, 6, 48), m.ivory, [0, 0.337, 0]).rotation.x = Math.PI / 2;
  book(pouf, m, 0.022, 0.393, -0.023, -0.32, true);
  oliveSprig(group, m, -1.55, 0.59, -2.25, 0.278);
}

function bathDetails(group: Group, m: Surfaces) {
  linenBasket(group, m, 1.925, -1.91);
  oliveSprig(group, m, 2.94, 1.13, -1.76, 0.488);
  for (const [x, z, h] of [
    [2.93, 0.046, 0.171],
    [2.795, 0.093, 0.128],
  ]) {
    round(group, m.ceramicDark, 0.045, 0.046, h, [x, 0.914 + h / 2, z]);
    round(group, m.paper, 0.046, 0.046, 0.066, [x, 0.914 + h * 0.49, z]);
    round(group, m.brass, 0.021, 0.023, 0.039, [x, 0.933 + h, z]);
    shaft(group, m.charcoal, [x, 0.953 + h, z], [x, 0.98 + h, z], 0.007);
    shaft(group, m.charcoal, [x, 0.98 + h, z], [x - 0.062, 0.976 + h, z], 0.007);
  }
  for (const z of [-1.81, -1.11]) shaft(group, m.wood, [-3.02, 0.018, z], [-3.54, 2.08, z], 0.026);
  for (let i = 0; i < 5; i++) {
    const y = 0.37 + i * 0.35;
    const x = -3.015 - 0.252 * y;
    shaft(group, m.wood, [x, y, -1.81], [x, y, -1.11], 0.018);
    if (i !== 2 && i !== 4) continue;
    const cloth = new PlaneGeometry(0.48, 1, 32, 32);
    const p = cloth.attributes.position;
    for (let j = 0; j < p.count; j++) {
      const u = p.getX(j),
        v = p.getY(j);
      const t = (Math.max(-1, Math.min(1, v * 20)) * Math.PI) / 2;
      const drop = Math.max(0, Math.abs(v) - 0.05);
      p.setXYZ(
        j,
        drop * 0.252 + 0.044 * Math.sin(t) + 0.008 * Math.cos(u * 55),
        0.044 * Math.cos(t) - drop,
        u,
      );
    }
    cloth.computeVertexNormals();
    const terry = (i === 4 ? m.ivory : m.sand).clone();
    terry.side = DoubleSide;
    place(group, cloth, terry, [x, y, -1.46]);
  }
}

function livingRoom(group: Group, m: Surfaces) {
  loungeDetails(group, m);
  loungeChair(group, m, -1.89, -0.34, 2.08, m.olive);
  shade(group, m, -1.43, -1.84, 0.83, 0.78, 0.033);
  round(group, m.darkWood, 0.119, 0.184, 0.474, [-1.43, 0.264, -1.84]);
  round(group, m.stone, 0.295, 0.275, 0.043, [-1.43, 0.522, -1.84]);
  book(group, m, -1.47, 0.545, -1.81, 0.21, true);
  vessel(group, m.ceramic, -1.31, 0.545, -1.98, 0.123);

  shade(group, m, 3.32, -0.89, 0.93, 3.37);
  slab(group, m.darkWood, [0.44, 0.47, 2.88], [3.39, 0.475, -0.89], 0.013);
  for (let i = 0; i < 6; i++) {
    const z = -2.09 + i * 0.48;
    slab(group, m.wood, [0.026, 0.446, 0.473], [3.158, 0.474, z], 0.006);
    slab(group, m.brass, [0.028, 0.016, 0.112], [3.133, 0.628, z], 0.005);
  }
  slab(group, m.stone, [0.493, 0.034, 2.92], [3.36, 0.727, -0.89], 0.009);
  vessel(group, m.ceramicDark, 3.36, 0.744, -1.95, 0.312);
  oliveSprig(group, m, 3.36, 1.03, -1.95, 0.681);
  vessel(group, m.ceramic, 3.31, 0.744, -1.61, 0.184);
  for (let i = 0; i < 3; i++) book(group, m, 3.33, 0.745 + i * 0.028, -0.16, i * 0.08, i === 1);
  round(group, m.charcoal, 0.176, 0.194, 0.048, [2.86, 0.024, -2.72]);
  const couch = new Group();
  couch.position.set(1.86, 0, -0.67);
  couch.rotation.y = -Math.PI / 2;
  group.add(couch);
  drape(couch, m, false);
  coffee(group, m, -0.545, 0.369, -0.288, -0.71);
  shade(group, m, -0.51, -0.99, 0.32, 0.32, 0.37);
  shade(group, m, -0.1, -0.8, 0.41, 0.41, 0.37);
  for (const z of [-2.26, 0.94]) slab(group, m.sand, [3.71, 0.002, 0.017], [0.44, 0.029, z]);
  for (const x of [-1.374, 2.254]) slab(group, m.sand, [0.017, 0.002, 3.2], [x, 0.029, -0.66]);
  shade(group, m, 1.64, -0.65, 2.25, 4.1, 0.032);
  shade(group, m, 1.86, -0.67, 1.46, 3.65, 0.035);
  slab(couch, m.darkWood, [3.4, 0.12, 1.05], [0, 0.102, 0], 0.055);
  slab(couch, m.ivory, [3.51, 0.245, 1.13], [0, 0.252, 0], 0.09);
  slab(couch, m.ivory, [3.43, 0.58, 0.28], [0, 0.58, -0.47], 0.13);
  for (const x of [-1.57, 1.57]) slab(couch, m.ivory, [0.33, 0.455, 1.126], [x, 0.448, 0], 0.15);
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 0.92;
    shade(couch, m, x, 0.076, 1.17, 1.13, 0.376);
    const seat = pillow(couch, m.ivory, [0.919, 0.942, 0.198], [x, 0.434, 0.075], i + 0.8);
    seat.rotation.x = -Math.PI / 2;
    const back = pillow(
      couch,
      m.ivory,
      [0.923, 0.566, 0.282],
      [x, 0.704 + 0.009 * Math.sin(i * 4), -0.313],
      2.7 * i,
    );
    back.rotation.x = -0.19 + 0.025 * Math.cos(i * 3);
  }
  for (const [x, y, turn] of [
    [-1.11, 0.68, -0.28],
    [1.1, 0.68, 0.24],
  ]) {
    const accent = pillow(couch, x > 0 ? m.olive : m.sand, [0.48, 0.45, 0.22], [x, y + 0.04, -0.106], x);
    accent.rotation.z = turn;
    accent.rotation.x = -0.23;
  }

  slab(group, m.rug, [3.78, 0.025, 3.35], [0.44, 0.016, -0.66], 0.009);
  shade(group, m, -0.22, -0.69, 2.02, 2.2, 0.034);
  shade(group, m, -0.24, -0.69, 1.22, 1.72, 0.036);
  slab(group, m.darkWood, [0.94, 0.115, 1.48], [-0.24, 0.096, -0.69], 0.04);
  slab(group, m.wood, [1.17, 0.206, 1.72], [-0.24, 0.234, -0.69], 0.044);
  slab(group, m.wood, [1.118, 0.031, 1.672], [-0.24, 0.353, -0.69], 0.011);
  book(group, m, 0.04, 0.372, -0.2, -0.12, false);
  book(group, m, 0.025, 0.4, -0.195, 0.066, true);
  houseplant(group, m, [-0.51, 0.373, -0.99], 0.28, 0.34, 'haworthia');
  houseplant(group, m, [-1.94, 0.006, -3.1], 0.88, 1.03, 'calathea', 0.39);
  shade(group, m, -1.94, -3.1, 0.77, 0.7);
  const bowl = [
    [0, 0],
    [0.099, 0],
    [0.118, 0.017],
    [0.162, 0.064],
    [0.165, 0.074],
    [0.158, 0.078],
    [0.147, 0.067],
    [0.111, 0.028],
    [0, 0.023],
  ];
  place(
    group,
    new LatheGeometry(
      bowl.map(([r, h]) => new Vector2(r, h)),
      48,
    ),
    m.ceramic,
    [-0.1, 0.371, -0.8],
  );

  for (let i = 0; i < 5; i++) {
    slab(group, m.darkWood, [0.12, 3.22, 0.58], [-3.56, 1.62, 0.32 + i * 0.585]);
  }
  slab(group, m.stone, [0.66, 0.43, 3.17], [-3.11, 0.21, -1.65], 0.012);
  slab(group, m.stone, [0.47, 2.37, 2.66], [-3.42, 2.055, -1.57]);
  for (const z of [-2.84, -0.32]) slab(group, m.stone, [0.51, 0.49, 0.24], [-3.37, 0.644, z]);
  slab(group, m.charcoal, [0.045, 0.43, 2.45], [-3.526, 0.625, -1.58]);
  slab(group, m.charcoal, [0.29, 0.035, 2.38], [-3.41, 0.448, -1.58]);
  for (const z of [-1.68, -1.29, -1.02]) {
    const logs = round(group, m.wood, 0.04, 0.06, 0.44, [-3.37, 0.503, z]);
    logs.rotation.x = Math.PI / 2 + z * 0.23;
  }
  vessel(group, m.ceramicDark, -3.08, 0.43, -0.106, 0.38);

  slab(group, m.darkWood, [0.07, 1.54, 1.06], [3.594, 1.93, -0.95], 0.012);
  slab(group, m.artwork, [0.014, 1.455, 0.976], [3.55, 1.93, -0.95]);
  const endTable = round(group, m.darkWood, 0.265, 0.241, 0.505, [2.41, 0.253, 1.53]);
  endTable.scale.z = 0.87;
  vessel(group, m.ceramic, 2.41, 0.51, 1.54, 0.225);
  shaft(group, m.charcoal, [2.86, 0.04, -2.72], [2.86, 2.06, -2.72], 0.016);
  round(group, m.charcoal, 0.045, 0.211, 0.13, [2.86, 2.014, -2.72]);
  round(group, m.glow, 0.157, 0.157, 0.009, [2.86, 1.951, -2.72]);
  lamp(group, [2.86, 1.83, -2.72], 4.3, 2.4);
  vessel(group, m.ceramic, 2.4, 0.512, 1.71, 0.12);
  book(group, m, 2.39, 0.512, 1.4, -0.22, true);
  const iron = matte(0x282522, 0.38, 0.55);
  for (const y of [0.455, 0.845]) slab(group, iron, [0.036, 0.028, 2.45], [-3.252, y, -1.58], 0.004);
  for (const z of [-2.793, -0.367]) slab(group, iron, [0.036, 0.38, 0.028], [-3.252, 0.65, z], 0.004);
  slab(group, iron, [0.07, 0.118, 0.028], [-3.213, 0.64, -0.49], 0.012);
  for (const y of [0.52, 0.78]) round(group, iron, 0.016, 0.016, 0.057, [-3.225, y, -2.786]);
  const doorGlass = new MeshStandardMaterial({
    color: 0xaaa096,
    roughness: 0.12,
    metalness: 0.52,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
  });
  place(
    group,
    new PlaneGeometry(2.408, 0.365),
    doorGlass,
    [-3.235, 0.65, -1.58],
    Math.PI / 2,
    false,
  ).renderOrder = 2;
}

function kitchen(group: Group, m: Surfaces) {
  kitchenDetails(group, m);
  shade(group, m, 3.28, 0.52, 1.17, 3.02);
  slab(group, m.darkWood, [0.51, 0.12, 2.45], [3.35, 0.06, 0.52]);
  slab(group, m.darkWood, [0.6, 0.77, 2.52], [3.31, 0.495, 0.52], 0.008);
  slab(group, m.stone, [0.67, 0.058, 2.58], [3.28, 0.909, 0.52], 0.012);
  slab(group, m.stone, [0.03, 0.62, 2.58], [3.594, 1.248, 0.52]);
  for (const z of [-0.425, 0.205, 0.835, 1.465]) {
    for (const y of [0.242, 0.493, 0.744]) {
      slab(group, m.wood, [0.032, 0.239, 0.622], [2.997, y, z], 0.006);
      slab(group, m.brass, [0.034, 0.013, 0.18], [2.966, y + 0.075, z], 0.005);
    }
  }
  for (const y of [1.58, 2.063]) {
    slab(group, m.darkWood, [0.34, 0.045, 2.58], [3.44, y, 0.52], 0.008);
    slab(group, m.glow, [0.014, 0.005, 2.46], [3.31, y - 0.024, 0.52]);
    for (let i = 0; i < 3; i++) {
      const z = i * 0.325 - 0.495;
      const h = 0.235 - i * 0.038;
      round(group, m.ceramic, 0.093, 0.089, h, [3.411, y + 0.023 + h / 2, z]);
      round(group, m.wood, 0.096, 0.096, 0.021, [3.411, y + 0.033 + h, z]);
    }
    for (let i = 0; i < 6; i++)
      round(group, m.ceramic, 0.144, 0.102, 0.024, [3.43, y + 0.035 + i * 0.021, 0.61]);
    vessel(group, m.ceramicDark, 3.415, y + 0.023, 1.19, 0.268);
  }
  slab(group, m.charcoal, [0.255, 0.36, 0.37], [3.388, 1.118, -0.26], 0.021);
  for (const y of [0.963, 1.256])
    slab(group, m.charcoal, [0.415, y > 1 ? 0.11 : 0.05, 0.37], [3.31, y, -0.26], 0.014);
  for (const dz of [-0.077, 0.077]) {
    shaft(group, m.brass, [3.174, 1.202, -0.26 + dz], [3.174, 1.154, -0.26 + dz], 0.032, 0.012);
    round(group, m.ceramic, 0.046, 0.034, 0.078, [3.174, 1.027, -0.26 + dz]);
    round(group, m.darkWood, 0.041, 0.04, 0.003, [3.174, 1.067, -0.26 + dz]);
  }
  houseplant(group, m, [3.28, 0.939, 0.38], 0.34, 0.39, 'haworthia');
  for (const z of [0.96, 1.32]) {
    slab(group, m.wood, [0.035, 0.37, 0.268], [3.507, 1.121, z], 0.017).rotation.z = -0.21;
    shaft(group, m.wood, [3.54, 1.29, z], [3.566, 1.41, z], 0.036, 0.023);
  }
  slab(group, m.darkWood, [0.66, 2.76, 4.93], [-3.27, 1.39, -0.99]);
  for (let i = 0; i < 6; i++) {
    slab(group, m.wood, [0.04, 2.65, 0.799], [-2.918, 1.392, -3.18 + i * 0.81], 0.006);
  }
  const fridgeZ = -1.56;
  const fridge = matte(0x655f57, 0.41, 0.67);
  const fridgeTrim = matte(0x242222, 0.57, 0.28);
  slab(group, fridgeTrim, [0.056, 2.4, 0.8], [-2.888, 1.33, fridgeZ], 0.013);
  slab(group, fridge, [0.07, 1.65, 0.758], [-2.85, 1.67, fridgeZ], 0.014);
  slab(group, fridge, [0.07, 0.645, 0.758], [-2.85, 0.505, fridgeZ], 0.014);
  slab(group, m.brass, [0.061, 0.51, 0.021], [-2.803, 1.32, fridgeZ + 0.304], 0.008);
  slab(group, m.brass, [0.061, 0.021, 0.39], [-2.803, 0.736, fridgeZ], 0.008);
  for (const z of [-2.37, 0.88]) {
    slab(group, m.brass, [0.025, 0.24, 0.017], [-2.887, 1.19, z + 0.34], 0.006);
  }
  slab(group, m.charcoal, [0.049, 0.61, 0.61], [-2.889, 1.15, -0.738], 0.009);
  slab(group, m.charcoal, [0.01, 0.115, 0.585], [-2.856, 1.395, -0.738], 0.003);
  const ovenGlass = matte(0x263031, 0.105, 0.52);
  slab(group, ovenGlass, [0.012, 0.36, 0.51], [-2.856, 1.091, -0.738], 0.012);
  for (const z of [-0.932, -0.545]) {
    const knob = round(group, m.brass, 0.025, 0.025, 0.023, [-2.841, 1.405, z]);
    knob.rotation.z = Math.PI / 2;
  }
  slab(group, m.brass, [0.075, 0.027, 0.525], [-2.838, 1.298, -0.737], 0.007);

  shade(group, m, -0.25, -0.45, 2.75, 4.5);
  slab(group, m.darkWood, [1.16, 0.085, 2.55], [-0.28, 0.062, -0.56], 0.016);
  slab(group, m.stone, [1.27, 0.719, 2.75], [-0.28, 0.431, -0.56], 0.028);
  const sink = { left: -0.71, right: -0.216, back: -1.32, front: -0.771 };
  for (const [left, right, back, front] of [
    [-0.99, sink.left, -2.025, 0.905],
    [sink.right, 0.43, -2.025, 0.905],
    [sink.left, sink.right, -2.025, sink.back],
    [sink.left, sink.right, sink.front, 0.905],
  ]) {
    slab(
      group,
      m.stone,
      [right - left, 0.218, front - back],
      [(left + right) / 2, 0.8975, (back + front) / 2],
      0.008,
    );
  }
  slab(group, m.charcoal, [0.493, 0.014, 0.545], [-0.463, 0.798, -1.045], 0.012);
  round(group, m.brass, 0.032, 0.032, 0.011, [-0.47, 0.805, -1.09]);
  const tap = new CatmullRomCurve3(
    [
      [-0.766, 1.006, -1.26],
      [-0.766, 1.265, -1.26],
      [-0.724, 1.373, -1.24],
      [-0.633, 1.414, -1.203],
      [-0.539, 1.376, -1.165],
      [-0.506, 1.273, -1.15],
    ].map(([x, y, z]) => new Vector3(x, y, z)),
  );
  place(group, new TubeGeometry(tap, 42, 0.014, 12), m.brass, [0, 0, 0]);
  round(group, m.brass, 0.029, 0.034, 0.119, [-0.766, 1.066, -1.26]);
  shaft(group, m.brass, [-0.766, 1.096, -1.26], [-0.766, 1.153, -1.139], 0.008);
  const dish = [
    [0, 0],
    [0.13, 0],
    [0.16, 0.012],
    [0.24, 0.065],
    [0.25, 0.079],
    [0.246, 0.085],
    [0.23, 0.073],
    [0.145, 0.027],
    [0, 0.019],
  ];
  place(
    group,
    new LatheGeometry(
      dish.map(([r, h]) => new Vector2(r, h)),
      64,
    ),
    m.ceramicDark,
    [-0.26, 1.007, 0.26],
  );
  const peel = surface(m.wall.map!, 0.51, 0.002, 0xc7a238);
  for (const [x, z, angle] of [
    [-0.31, 0.23, 0.45],
    [-0.19, 0.26, -0.8],
    [-0.28, 0.34, 1.2],
  ]) {
    const lemon = place(group, new SphereGeometry(0.052, 20, 12), peel, [x, 1.084, z], angle);
    lemon.scale.set(1.27, 0.93, 1);
  }
  vessel(group, m.ceramic, -0.1, 1.006, -1.73, 0.32);
  oliveSprig(group, m, -0.1, 1.28, -1.73, 0.41);

  for (const z of [-1.34, -0.43, 0.48]) {
    round(group, m.wood, 0.25, 0.237, 0.071, [0.91, 0.654, z]);
    const bow = new CatmullRomCurve3();
    for (let i = -4; i <= 4; i++) {
      const dx = Math.cos(i * 0.252),
        dz = Math.sin(i * 0.252);
      bow.points.push(new Vector3(0.91 + 0.264 * dx, 0.968 - 0.062 * dz * dz, z + 0.264 * dz));
      if (i % 2 === 0)
        shaft(
          group,
          m.darkWood,
          [0.91 + 0.218 * dx, 0.672, z + 0.218 * dz],
          bow.points.at(-1)!.toArray(),
          0.013,
        );
    }
    place(group, new TubeGeometry(bow, 24, 0.026, 10), m.wood, [0, 0, 0]);
    for (const dz of [-0.121, 0.154])
      shaft(group, m.brass, [0.73, 0.24, z + dz], [1.09, 0.24, z + dz], 0.011);
    shaft(group, m.brass, [0.73, 0.24, z - 0.121], [0.765, 0.24, z + 0.154], 0.012);
    for (const [x, dz] of [
      [-0.15, -0.11],
      [0.15, -0.11],
      [-0.12, 0.13],
      [0.12, 0.13],
    ]) {
      const footX = 0.91 + x * 1.33;
      const footZ = z + dz * 1.4;
      shaft(group, m.darkWood, [footX, 0.014, footZ], [0.91 + x, 0.65, z + dz], 0.026, 0.019);
      shade(group, m, footX, footZ, 0.17, 0.17, 0.012);
    }
    shade(group, m, 0.91, z, 0.61, 0.61);
  }
  coffee(group, m, 0.129, 1.007, 0.572, 0.43);
  shade(group, m, -0.26, 0.26, 0.47, 0.47, 1.008);
  shade(group, m, -0.1, -1.73, 0.55, 0.55, 1.008);
  for (const [x, r, h] of [
    [-0.567, 0.042, 0.168],
    [-0.452, 0.036, 0.123],
  ]) {
    round(group, m.darkWood, r * 0.71, r, h, [x, 1.031 + h * 0.5, 0.61]);
    round(group, m.brass, r * 0.76, r * 0.76, 0.009, [x, 1.032 + h, 0.61]);
    place(group, new SphereGeometry(r * 0.96, 24, 14), m.wood, [x, 1.031 + h + r * 0.84, 0.61]);
  }
  const pendantShade = matte(0xa68c73, 0.66, 0.22);
  for (const z of [-1.25, 0.16]) {
    shaft(group, m.charcoal, [-0.24, 2.32, z], [-0.24, 3.24, z], 0.006);
    round(group, m.charcoal, 0.072, 0.072, 0.042, [-0.24, 3.219, z]);
    round(group, m.brass, 0.026, 0.035, 0.063, [-0.24, 2.35, z]);
    round(group, pendantShade, 0.09, 0.29, 0.17, [-0.24, 2.24, z]);
    round(group, m.glow, 0.215, 0.215, 0.013, [-0.24, 2.155, z]);
  }
  lamp(group, [-0.24, 2.0, -0.51], 3.8, 2.45);

  const table = round(group, m.wood, 0.68, 0.68, 0.076, [2.45, 0.758, -2.36]);
  table.scale.x = 0.76;
  table.scale.z = 1.18;
  for (const z of [-2.73, -1.99]) {
    round(group, m.darkWood, 0.102, 0.16, 0.715, [2.45, 0.362, z]);
  }
  shade(group, m, 2.49, -2.31, 1.75, 2.35);
  ceramicVase(group, [2.41, 0.798, -2.67], 0.26);
  slab(group, m.olive, [0.24, 0.013, 0.26], [2.22, 0.805, -2.16], 0.005, -0.28);
  coffee(group, m, 2.22, 0.812, -2.16, 2.36);
  coffee(group, m, 2.665, 0.797, -2.41, -0.55);
  for (const z of [-2.535, -2.062]) {
    round(group, m.paper, 0.14, 0.11, 0.023, [2.414, 0.809, z + 0.092]);
    round(group, m.ceramic, 0.109, 0.11, 0.004, [2.414, 0.82, z + 0.092]);
  }
  slab(group, m.darkWood, [0.4, 0.027, 0.27], [-0.46, 1.017, 0.62], 0.013, -0.16);
  slab(group, m.sand, [0.15, 0.014, 0.19], [0.13, 1.014, -0.64], 0.004, 0.18);
  ceramicVase(group, [3.4, 1.43, -2.85], 0.23);
  slab(group, m.wood, [0.27, 0.044, 0.93], [3.47, 1.407, -2.84], 0.009);
  faceArtwork(group, m, 1, -2.85, 1.98, 0.51, 0.63, pigmentPrint(4));
  for (const z of [-2.73, -1.99]) shade(group, m, 2.45, z, 0.46, 0.45, 0.012);
  for (const [x, z, direction] of [
    [2.42, -1.15, Math.PI],
    [3.19, -2.63, -Math.PI / 2],
    [2.39, -3.49, 0],
  ]) {
    const chair = new Group();
    chair.position.set(x, 0, z);
    chair.rotation.y = direction;
    group.add(chair);
    shade(chair, m, 0, 0, 0.66, 0.64, 0.011);
    slab(chair, m.sand, [0.48, 0.075, 0.47], [0, 0.454, 0.025], 0.03);
    slab(chair, m.wood, [0.49, 0.177, 0.071], [0, 0.793, -0.209], 0.03);
    for (const legX of [-0.18, 0.18]) {
      shaft(chair, m.darkWood, [legX * 1.24, 0.017, 0.214], [legX, 0.444, 0.178], 0.027, 0.022);
      shaft(chair, m.darkWood, [legX * 1.22, 0.017, -0.234], [legX, 0.86, -0.203], 0.025, 0.019);
      shade(chair, m, legX * 1.24, 0.214, 0.15, 0.15, 0.014);
      shade(chair, m, legX * 1.22, -0.234, 0.15, 0.15, 0.014);
    }
  }
}

function bedroom(group: Group, m: Surfaces) {
  readingCorner(group, m);
  loungeChair(group, m, 2.62, -1.32, -1.09, m.sand);
  shade(group, m, 0.02, 0.481, 2.36, 0.88);
  for (const x of [-0.764, 0.804]) {
    for (const z of [0.302, 0.66]) {
      shaft(group, m.darkWood, [x, 0.003, z], [x, 0.406, z], 0.027, 0.036);
      shade(group, m, x, z, 0.185, 0.185, 0.014);
    }
    slab(group, m.darkWood, [0.052, 0.042, 0.422], [x, 0.138, 0.481], 0.006);
  }
  for (let i = 0; i < 6; i++)
    slab(group, m.wood, [1.62, 0.022, 0.044], [0.02, 0.169, 0.321 + i * 0.064], 0.006);
  slab(group, m.darkWood, [1.91, 0.068, 0.506], [0.02, 0.385, 0.481], 0.023);
  slab(group, m.olive, [1.33, 0.115, 0.49], [-0.254, 0.473, 0.481], 0.055);
  book(group, m, 0.677, 0.42, 0.48, 0.13, true);
  book(group, m, 0.664, 0.448, 0.48, -0.046, false);
  for (const z of [0.068, 1.14, 2.212]) {
    for (const offset of [-0.048, 0.048])
      slab(group, m.brass, [0.047, 0.73, 0.017], [-3.434, 1.115, z + offset], 0.008);
  }
  const bed = new Group();
  bed.position.set(0.02, 0, -1.52);
  group.add(bed);
  slab(group, m.darkWood, [4.08, 1.39, 0.15], [0.02, 0.695, -2.966], 0.012);
  slab(group, m.wood, [4.13, 0.048, 0.17], [0.02, 1.413, -2.966], 0.012);
  for (const x of [-1.32, -0.66, 0, 0.66, 1.32]) {
    slab(group, m.charcoal, [0.007, 1.376, 0.015], [x, 0.694, -2.885], 0.002);
  }
  shade(group, m, 0.02, -1.52, 3.39, 3.07);
  faceArtwork(group, m, -1, -2.55, 1.69, 0.74, 0.96, pigmentPrint(3));
  faceArtwork(group, m, -1, -1.68, 1.69, 0.74, 0.96, m.bedroomPrint);
  slab(bed, m.rug, [3.51, 0.025, 3.1], [0, 0.014, 0.21], 0.008);
  slab(bed, m.darkWood, [2.13, 0.095, 2.32], [0, 0.073, 0.008], 0.018);
  shade(bed, m, 0, 0.05, 3.22, 3.13, 0.028);
  houseplant(group, m, [-2.69, 0.004, -1.821], 1.06, 1.02, 'calathea', 0.41);
  shade(group, m, -2.69, -1.821, 0.91, 0.87);
  slab(bed, m.darkWood, [2.34, 0.27, 2.58], [0, 0.18, 0.008], 0.11);
  slab(bed, m.sand, [2.49, 1.11, 0.28], [0, 0.65, -1.24], 0.126);
  slab(bed, m.ivory, [2.23, 0.42, 2.45], [0, 0.43, -0.015], 0.15);
  drape(bed, m, true);
  drape(bed, m, true, true);
  for (const x of [-0.54, 0.54]) {
    const linen = pillow(bed, m.ivory, [0.99, 0.56, 0.31], [x, 0.821, -0.89], x * 5);
    linen.rotation.x = -0.78;
    linen.rotation.z = x * 0.085;
    const cushion = pillow(bed, m.sand, [0.49, 0.43, 0.23], [x * 0.9, 0.81, -0.63], x * 7);
    cushion.rotation.x = -0.41;
    cushion.rotation.z = -0.095 * x;
  }
  for (const x of [-1.64, 1.64]) {
    slab(bed, m.wood, [0.65, 0.47, 0.59], [x, 0.272, -0.882], 0.033);
    slab(bed, m.darkWood, [0.54, 0.013, 0.018], [x, 0.352, -0.579]);
    round(bed, m.brass, 0.016, 0.115, 0.034, [x, 0.528, -0.956]);
    shaft(bed, m.brass, [x, 0.541, -0.956], [x, 0.911, -0.956], 0.017);
    round(bed, m.brass, 0.061, 0.206, 0.135, [x, 0.955, -0.956]);
    round(bed, m.glow, 0.156, 0.156, 0.012, [x, 0.889, -0.956]);
  }
  book(bed, m, 1.65, 0.512, -0.7, 0.17, true);
  vessel(bed, m.ceramicDark, -1.57, 0.511, -0.73, 0.09);
  for (const x of [-1.64, 1.64]) shade(bed, m, x, -0.88, 0.75, 0.68);
  lamp(bed, [1.64, 0.849, -0.956], 3.1, 1.9);
  lamp(bed, [-1.64, 0.849, -0.956], 2.3, 1.65);
  for (let i = 0; i < 7; i++) {
    slab(group, m.darkWood, [0.19, 3.21, 0.53], [-3.55, 1.61, -0.2 + i * 0.536]);
  }
  slab(group, m.wall, [0.075, 2.29, 0.94], [3.574, 1.47, -0.97], 0.014);
  slab(group, m.sand, [0.082, 1.74, 0.66], [3.526, 1.47, -0.97], 0.008);
}

function bathroom(group: Group, m: Surfaces, compact = false) {
  bathDetails(group, m);
  const bridge = new Group();
  bridge.position.set(0.08, 0.632, -0.83);
  bridge.rotation.y = -0.23;
  group.add(bridge);
  for (let i = 0; i < 5; i++)
    slab(bridge, m.wood, [0.045, 0.023, 1.137], [-0.385 + i * 0.052, 0.012, 0], 0.006);
  for (const z of [-0.424, 0.424])
    slab(bridge, m.darkWood, [0.251, 0.028, 0.038], [-0.281, -0.014, z], 0.004);
  round(bridge, m.ceramicDark, 0.064, 0.059, 0.099, [-0.281, 0.073, -0.302]);
  round(bridge, m.paper, 0.056, 0.056, 0.006, [-0.281, 0.122, -0.302]);
  shaft(bridge, m.charcoal, [-0.281, 0.125, -0.302], [-0.281, 0.141, -0.302], 0.002);
  slab(bridge, m.stone, [0.159, 0.021, 0.202], [-0.283, 0.034, 0.199], 0.009);
  slab(bridge, m.ivory, [0.081, 0.039, 0.124], [-0.283, 0.063, 0.199], 0.019, -0.17);

  slab(group, m.bathStone, [0.075, 2.81, 1.68], [-3.565, 1.405, -2.812], 0.009);
  slab(group, m.stone, [1.149, 0.027, 1.65], [-2.957, 0.013, -2.812], 0.009);
  slab(group, m.charcoal, [0.043, 0.004, 0.82], [-3.397, 0.028, -2.86]);
  shaft(group, m.brass, [-3.44, 1.041, -2.89], [-3.44, 2.318, -2.89], 0.015);
  shaft(group, m.brass, [-3.44, 2.318, -2.89], [-2.949, 2.318, -2.89], 0.015);
  shaft(group, m.brass, [-2.949, 2.318, -2.89], [-2.949, 2.253, -2.89], 0.016);
  round(group, m.brass, 0.124, 0.168, 0.031, [-2.949, 2.247, -2.89]);
  round(group, m.charcoal, 0.151, 0.151, 0.006, [-2.949, 2.23, -2.89]);
  for (const y of [1.044, 2.136]) shaft(group, m.brass, [-3.54, y, -2.89], [-3.438, y, -2.89], 0.024);
  shaft(group, m.brass, [-3.44, 1.044, -3.04], [-3.44, 1.044, -2.74], 0.034);
  slab(group, m.stone, [0.19, 0.035, 0.39], [-3.434, 1.217, -2.278], 0.009);
  for (let i = 0; i < 3; i++) {
    const z = -2.411 + i * 0.129;
    const h = 0.183 - i * 0.024;
    round(group, i === 1 ? m.ceramic : m.ceramicDark, 0.041, 0.043, h, [-3.421, 1.234 + h / 2, z]);
    round(group, m.brass, 0.017, 0.017, 0.033, [-3.421, 1.25 + h, z]);
  }
  for (const z of [-1.537, -0.303]) {
    for (const y of [0.352, 0.634]) {
      slab(group, m.wood, [0.027, 0.272, 1.222], [2.551, y, z], 0.006);
      slab(group, m.brass, [0.034, 0.014, 0.297], [2.524, y + 0.083, z], 0.005);
    }
  }
  for (let i = 0; i < 10; i++) {
    slab(group, m.wood, [0.05, 2.86, 0.095], [0.73 + i * 0.235, 1.5, -3.72], 0.009, -0.33);
  }
  const outline = [
    [0, 0.005],
    [0.61, 0.005],
    [0.65, 0.025],
    [0.69, 0.08],
    [0.75, 0.21],
    [0.84, 0.43],
    [0.884, 0.58],
    [0.882, 0.619],
    [0.85, 0.632],
    [0.817, 0.612],
    [0.77, 0.44],
    [0.69, 0.25],
    [0.61, 0.172],
    [0, 0.17],
  ];
  const base = round(group, m.bathStone, 0.62, 0.61, 0.012, [0.08, 0.006, -0.83]);
  base.scale.z = 0.62;
  base.rotation.y = -0.23;
  const tub = place(
    group,
    new LatheGeometry(
      outline.map(([r, h]) => new Vector2(r, h)),
      96,
    ),
    m.bathStone,
    [0.08, 0, -0.83],
    -0.23,
  );
  tub.scale.z = 0.62;
  const water = new MeshPhysicalMaterial({
    color: 0x97b1a6,
    transparent: true,
    opacity: 0.63,
    roughness: 0.12,
    clearcoat: 1,
    envMapIntensity: 1.6,
    depthWrite: false,
  });
  const surface = round(group, water, 0.789, 0.789, 0.003, [0.08, 0.484, -0.83]);
  surface.rotation.y = -0.23;
  surface.scale.z = 0.62;
  surface.castShadow = false;
  for (let i = 0; i < 3; i++) {
    const ring = place(
      group,
      new TorusGeometry(0.032 + 0.027 * i, 0.0014, 4, 36),
      water,
      [-0.586, 0.486, -1.08],
    );
    ring.rotation.x = Math.PI / 2;
  }
  shade(group, m, 0.08, -0.83, 2.24, 1.41).rotation.z = -0.23;
  shade(group, m, 0.08, -0.83, 1.78, 1.1, 0.011).rotation.z = -0.23;
  slab(group, m.sand, [1.39, 0.021, 0.588], [0.045, 0.012, 0.216], 0.009, -0.23);
  for (const side of [-1, 1]) {
    for (const offset of [0.576, 0.602, 0.641])
      slab(
        group,
        m.ivory,
        [0.011, 0.002, 0.57],
        [0.045 + side * offset * Math.cos(0.23), 0.023, 0.216 + side * offset * Math.sin(0.23)],
        0,
        -0.23,
      );
  }
  shade(group, m, 0.08, -0.83, 1.6, 0.98, 0.012).rotation.z = -0.23;
  shade(group, m, -0.91, -1.22, 0.3, 0.3, 0.013);
  round(group, m.brass, 0.069, 0.074, 0.019, [-0.91, 0.013, -1.22]);
  for (const z of [-1.614, -0.526]) shaft(group, m.brass, [-3.61, 1.36, z], [-3.438, 1.36, z], 0.018);
  shaft(group, m.brass, [-3.438, 1.36, -1.65], [-3.438, 1.36, -0.49], 0.012);
  for (const [j, center] of [-1.347, -0.821].entries()) {
    const fabric = new PlaneGeometry(0.444, 1, 38, 48);
    const p = fabric.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const z = p.getX(i),
        t = 0.5 - p.getY(i);
      const theta = Math.PI * MathUtils.smoothstep(t, 0.39, 0.51);
      const folds = (0.017 * Math.cos(z * 51 + t) + 0.008 * Math.cos(z * 85)) * Math.abs(t - 0.46) * 2;
      const hang = Math.max(0.39 - t, t - 0.51, 0);
      p.setXYZ(
        i,
        -3.438 - 0.028 * Math.cos(theta) + folds,
        1.36 + 0.028 * Math.sin(theta) - hang * (1.51 - 0.39 * j) + folds * 0.24,
        z + center,
      );
    }
    fabric.computeVertexNormals();
    const terry = (j ? m.ivory : m.olive).clone();
    terry.side = DoubleSide;
    place(group, fabric, terry, [0, 0, 0]);
  }
  const towel = new PlaneGeometry(0.43, 0.66, 34, 52);
  const weave = towel.attributes.position;
  for (let i = 0; i < weave.count; i++) {
    const x = weave.getX(i);
    const t = (weave.getY(i) + 0.33) / 0.66;
    const angle = Math.PI * MathUtils.smoothstep(t, 0.14, 0.47);
    const hanging = MathUtils.smoothstep(t, 0.44, 1);
    const ripple = Math.sin(x * 68 + t * 1.7) * 0.009 + Math.cos(x * 31 - t) * 0.012;
    weave.setXYZ(
      i,
      x + 0.012 * Math.sin(t * 3),
      0.598 + 0.052 * Math.sin(angle) - 0.39 * hanging + ripple * 0.33,
      -0.389 + 0.069 * (1 - Math.cos(angle)) - x * 0.51 - hanging * 0.092 + ripple * (0.45 + hanging),
    );
  }
  towel.computeVertexNormals();
  const terry = m.ivory.clone();
  terry.side = DoubleSide;
  place(group, towel, terry, [0.4, 0, 0]);
  shaft(group, m.brass, [-0.91, 0.02, -1.22], [-0.91, 0.88, -1.22], 0.024);
  shaft(group, m.brass, [-0.91, 0.88, -1.22], [-0.68, 0.88, -1.22], 0.019);
  shaft(group, m.brass, [-0.68, 0.88, -1.22], [-0.68, 0.82, -1.22], 0.017);

  slab(group, m.darkWood, [0.42, 0.53, 2.31], [3.411, 0.497, -0.92], 0.015);
  shade(group, m, 3.08, -0.92, 1.77, 3.63);
  slab(group, m.darkWood, [0.66, 0.61, 2.5], [2.89, 0.494, -0.92], 0.033);
  slab(group, m.bathStone, [1.11, 0.126, 2.61], [3.055, 0.851, -0.92], 0.028);
  const profile = [
    [0, 0],
    [0.21, 0],
    [0.265, 0.047],
    [0.31, 0.128],
    [0.308, 0.135],
    [0.293, 0.134],
    [0.255, 0.069],
    [0.175, 0.025],
    [0, 0.018],
  ];
  const basin = place(
    group,
    new LatheGeometry(
      profile.map(([r, h]) => new Vector2(r, h)),
      72,
    ),
    m.stone,
    [2.83, 0.913, -0.92],
  );
  basin.scale.x = 0.86;
  round(group, m.brass, 0.024, 0.024, 0.005, [2.83, 0.934, -0.92]);
  shaft(group, m.brass, [3.11, 0.913, -1.19], [3.11, 1.235, -1.19], 0.018);
  shaft(group, m.brass, [3.11, 1.235, -1.19], [2.87, 1.235, -1.19], 0.016);
  slab(group, m.brass, [0.065, 1.16, 1.22], [3.505, 1.82, -0.943], 0.018);
  const mirror = new Reflector(new PlaneGeometry(1.15, 1.09), {
    textureWidth: compact ? 384 : 1024,
    textureHeight: compact ? 384 : 1024,
    color: 0xc5c7c5,
    clipBias: 0.004,
    multisample: compact ? 0 : 2,
  });
  mirror.position.set(3.46, 1.82, -0.943);
  mirror.rotation.y = -Math.PI / 2;
  group.add(mirror);
  const diffuser = new MeshBasicMaterial({ color: 0xffe6c6 });
  slab(group, diffuser, [0.021, 0.93, 0.067], [3.46, 1.82, -1.63], 0.01);
  for (const y of [1.51, 1.82, 2.13]) lamp(group, [3.34, y, -1.64], 0.66, 1.3);
  ceramicVase(group, [2.94, 0.915, -1.76], 0.24);
  slab(group, m.darkWood, [0.24, 0.026, 0.32], [2.8, 0.927, -0.16], 0.01);
  round(group, m.ceramicDark, 0.042, 0.046, 0.107, [2.77, 0.991, -0.21]);
  shaft(group, m.brass, [2.77, 1.038, -0.21], [2.77, 1.063, -0.21], 0.012);
  houseplant(group, m, [-1.6, 0.009, 0.18], 0.63, 0.63, 'calathea', 0.28);
  shade(group, m, -1.6, 0.18, 0.67, 0.62);
  const stoolX = 1.19;
  const stoolZ = -0.55;
  round(group, m.wood, 0.219, 0.216, 0.058, [stoolX, 0.412, stoolZ]);
  for (const angle of [0, 2.095, 4.19]) {
    const x = Math.cos(angle),
      z = Math.sin(angle);
    shade(group, m, stoolX + x * 0.17, stoolZ + z * 0.17, 0.147, 0.147, 0.011);
    shaft(
      group,
      m.darkWood,
      [stoolX + x * 0.17, 0.003, stoolZ + z * 0.17],
      [stoolX + x * 0.12, 0.39, stoolZ + z * 0.12],
      0.026,
      0.019,
    );
  }
  shade(group, m, stoolX, stoolZ, 0.74, 0.69);
  slab(group, m.ivory, [0.27, 0.036, 0.23], [stoolX, 0.459, stoolZ], 0.014, 0.2);
  slab(group, m.sand, [0.235, 0.034, 0.195], [stoolX + 0.011, 0.493, stoolZ], 0.013, 0.12);
  place(group, new BoxGeometry(0.018, 2.44, 1.26), m.shower, [-2.39, 1.23, -2.91], 0, false);
  slab(group, m.brass, [0.036, 2.44, 0.031], [-2.39, 1.23, -2.28]);
}

function corridor(scene: Scene, m: Surfaces) {
  const width = ROOM_WIDTH * 2;
  const depth = 2 * (Math.abs(floorplan.rooms[0].z) - DOOR_Z) + 0.11;
  for (let i = 0; i < 12; i++) {
    slab(
      scene,
      m.floor,
      [width / 12 - 0.003, 0.095, depth],
      [-HALF_ROOM * 2 + ((i + 0.5) * width) / 12, -0.046, 0],
    );
  }
  slab(scene, m.ceiling, [width + 0.15, 0.16, depth], [0, 3.32, 0]);

  slab(scene, m.wall, [0.18, WALL_HEIGHT, depth], [-ROOM_WIDTH, WALL_HEIGHT / 2, 0]);
  slab(scene, m.darkWood, [0.12, 2.49, 1.36], [-ROOM_WIDTH + 0.105, 1.245, 0], 0.014);
  slab(scene, m.brass, [0.052, 0.42, 0.036], [-ROOM_WIDTH + 0.19, 1.13, -0.48], 0.015);
  for (const z of [-1.31, 0, 1.31]) slab(scene, m.charcoal, [0.13, 3.05, 0.06], [ROOM_WIDTH, 1.535, z]);
  slab(scene, m.stone, [0.23, 0.14, depth], [ROOM_WIDTH, 0.07, 0]);
  slab(scene, m.wall, [0.21, 0.22, depth], [ROOM_WIDTH, 3.12, 0]);
  place(scene, new PlaneGeometry(depth, 2.91), m.glass, [ROOM_WIDTH, 1.53, 0], -Math.PI / 2, false);

  slab(scene, m.rug, [13.5, 0.014, 0.91], [0, 0.007, 0], 0.004);
  for (const x of [-6.1, -3.2, 0, 3.2, 6.1]) {
    round(scene, m.charcoal, 0.085, 0.085, 0.04, [x, 3.219, 0]);
    round(scene, m.glow, 0.057, 0.057, 0.019, [x, 3.187, 0]);
  }
  for (const x of [-3.2, 3.2]) {
    const downlight = new SpotLight(0xffdbad, 48, 5.7, 0.94, 0.94, 2);
    downlight.position.set(x, 3.16, 0);
    downlight.target.position.set(x, 0, 0);
    scene.add(downlight, downlight.target);
  }
  slab(scene, m.darkWood, [1.34, 0.41, 0.32], [5.67, 0.277, 1.056], 0.02);
  slab(scene, m.sand, [1.36, 0.09, 0.35], [5.67, 0.519, 1.059], 0.04);
  for (const side of [-1, 1]) {
    const wallZ = side * (depth / 2 - 0.18);
    slab(scene, m.darkWood, [4.6, 0.045, 0.12], [0, 0.083, wallZ]);
    if (side > 0) continue;
    for (const [i, x] of [-1.38, 0, 1.38].entries()) {
      const frameZ = wallZ - side * 0.027;
      slab(scene, m.darkWood, [0.88, 1.22, 0.052], [x, 1.66, frameZ], 0.008);
      slab(scene, m.paper, [0.852, 1.19, 0.008], [x, 1.66, frameZ - side * 0.031]);
      const print = pigmentPrint(i + 5);
      slab(scene, print, [0.67, 0.92, 0.006], [x, 1.66, frameZ - side * 0.038]);
    }
  }
  for (const x of [-1.38, 1.38]) {
    const light = new SpotLight(0xffe6c6, 16, 3.1, 0.52, 0.85, 2);
    light.position.set(x, 3.14, -0.63);
    light.target.position.set(x, 1.65, -1.22);
    scene.add(light, light.target);
  }
  const entry = new Group();
  scene.add(entry);
  slab(entry, m.darkWood, [2.28, 0.09, 0.347], [0, 0.836, 1.002], 0.016);
  for (const x of [-0.98, 0.98]) {
    slab(entry, m.wood, [0.079, 0.795, 0.312], [x, 0.399, 1.01], 0.012);
    shade(entry, m, x, 1.012, 0.36, 0.51);
  }
  slab(entry, m.wood, [1.96, 0.041, 0.297], [0, 0.21, 1.01], 0.005);
  for (let i = 0; i < 4; i++) {
    book(entry, m, -0.68, 0.882 + i * 0.028, 0.997, 0.04 * i, i % 2 === 0);
    book(entry, m, 0.59, 0.232 + i * 0.028, 1, -0.02 * i, i === 3);
  }
  vessel(entry, m.ceramicDark, 0.71, 0.882, 0.989, 0.263);
  oliveSprig(entry, m, 0.71, 1.121, 0.989, 0.575);
  round(entry, m.brass, 0.122, 0.089, 0.037, [-0.13, 0.901, 0.986]);
  slab(entry, m.darkWood, [0.932, 1.21, 0.046], [-0.17, 1.81, 1.158], 0.008);
  slab(entry, pigmentPrint(0), [0.89, 1.17, 0.01], [-0.17, 1.81, 1.132]);
  for (const x of [-1.68, 1.68]) {
    shaft(entry, m.brass, [x, 1.69, 1.19], [x, 1.69, 1.06], 0.035);
    place(entry, new SphereGeometry(0.098, 24, 16), m.glow, [x, 1.69, 1.018]);
  }
  for (const z of [-0.405, -0.385, 0.385, 0.405]) slab(entry, m.olive, [13.48, 0.002, 0.009], [0, 0.015, z]);
  book(scene, m, 5.94, 0.566, 1.04, -0.11, true);
  houseplant(scene, m, [-5.84, 0.008, -1.02], 0.55, 0.5, 'calathea', 0.22);
}

function garden(scene: Scene, m: Surfaces, panorama: Texture, litter: Texture, compact: boolean) {
  const groundLevel = -0.145;
  const dome = new Vector3(19, 1.47, 0.98); // radius, height, yaw
  const shell = new SphereGeometry(dome.x, compact ? 48 : 96, compact ? 32 : 64);
  shell.scale(-1, 1, 1);
  const sky = new Mesh(
    shell,
    new MeshBasicMaterial({
      map: panorama,
      depthWrite: false,
      toneMapped: false,
      fog: false,
    }),
  );
  sky.position.y = dome.y;
  sky.rotation.y = dome.z;
  sky.renderOrder = -10;
  scene.add(sky);
  sky.name = 'panorama';

  const earth = new MeshBasicMaterial({ map: litter, toneMapped: false, fog: false });
  earth.onBeforeCompile = (shader) => {
    shader.uniforms.windowPanorama = { value: panorama };
    shader.uniforms.windowDome = { value: dome };
    shader.vertexShader =
      'varying vec3 gardenPosition;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\ngardenPosition = (modelMatrix * vec4(position, 1.)).xyz;',
      );
    shader.fragmentShader =
      'varying vec3 gardenPosition;\nuniform sampler2D windowPanorama;\nuniform vec3 windowDome;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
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
        vec3 forest = texture2D(windowPanorama, photoUV).rgb * diffuse;
        float moss = smoothstep(-.6,.6, sin(p.x*1.1 + sin(p.y*2.)) * cos(p.y*1.2));
          vec3 soil = diffuseColor.rgb * mix(vec3(.57,.48,.34),vec3(.39,.55,.24),moss);
        diffuseColor.rgb = mix(soil, forest, smoothstep(1.7, 7.1, distanceFromHouse));
      `,
      );
  };
  const grid = compact ? 48 : 144;
  const floor = new PlaneGeometry(80, 80, grid, grid);
  const terrain = floor.attributes.position;
  for (let i = 0; i < terrain.count; i++) {
    const x = terrain.getX(i),
      z = -terrain.getY(i);
    if (Math.max(Math.abs(x), Math.abs(z)) < 18) terrain.setZ(i, forestFloor(x, z) - groundLevel);
  }
  const uv = floor.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 48, uv.getY(i) * 48);
  const nearGround = place(scene, floor, earth, [0, groundLevel, 0], 0, false);
  nearGround.name = 'moss';
  nearGround.rotation.x = -Math.PI / 2;

  for (const side of [-1, 1]) {
    for (let row = 0; row < 13; row++) {
      for (let i = 0; i < 4; i++)
        slab(scene, m.wood, [3.695, 0.097, 0.137], [(i - 1.5) * 3.7, -0.056, side * (8.61 + row * 0.142)]);
    }
    const deck = new Group();
    deck.position.set(-5.65, 0, side * 9.54);
    deck.rotation.y = side > 0 ? Math.PI : 0;
    scene.add(deck);
    for (let j = 0; j < 6; j++) slab(deck, m.wood, [1.62, 0.041, 0.073], [0, 0.422, (j - 2.5) * 0.082]);
    for (const x of [-0.65, 0.65]) {
      for (const z of [-0.18, 0.18]) shaft(deck, m.charcoal, [x, 0, z], [x, 0.414, z], 0.024);
      slab(deck, m.charcoal, [0.05, 0.033, 0.47], [x, 0.39, 0]);
    }
    slab(deck, m.sand, [0.85, 0.058, 0.45], [0.293, 0.468, 0], 0.024);
    vessel(deck, m.ceramicDark, -0.54, 0.444, 0, 0.188);
    for (const x of [-7.51, -2.02, 4.93, 7.3]) {
      const z = side * (13.9 + Math.cos(x) * 1.25);
      const trunk = new CylinderGeometry(0.086, 0.176, 8, 14, 18);
      const p = trunk.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i),
          a = Math.atan2(p.getZ(i), p.getX(i));
        const s = 1 + 0.1 * Math.sin(a * 6 + y * 0.51) + 0.06 * Math.cos(a * 3 + y);
        p.setXYZ(
          i,
          p.getX(i) * s + 0.07 * Math.sin(y * 1.6 + x) + y * 0.055 * Math.sin(x),
          y,
          p.getZ(i) * s + 0.1 * Math.sin(y + x),
        );
      }
      trunk.computeVertexNormals();
      place(scene, trunk, m.treeBark, [x, 3.54, z]);
    }
  }
  slab(scene, m.stone, [1.1, 0.14, 2.65], [7.88, -0.071, 0]);
}

function batchMeshes(scene: Scene | Group) {
  scene.updateMatrixWorld(true);
  const batches = new Map<string, Mesh[]>();

  scene.traverse((object) => {
    if (
      !(object instanceof Mesh) ||
      object instanceof InstancedMesh ||
      Array.isArray(object.material) ||
      object.material.transparent
    )
      return;
    // Keep room boundaries so the frustum can reject furniture behind the camera.
    let zone = object.parent;
    while (zone && zone.parent !== scene) zone = zone.parent;
    const key = [zone?.id, object.material.uuid, object.castShadow, !!object.geometry.index].join(':');
    const batch = batches.get(key);
    if (batch) batch.push(object);
    else batches.set(key, [object]);
  });

  for (const meshes of batches.values()) {
    if (meshes.length < 2) continue;
    const geometries = meshes.map((mesh) => mesh.geometry.clone().applyMatrix4(mesh.matrixWorld));
    const geometry = mergeGeometries(geometries);
    geometries.forEach((source) => source.dispose());
    if (!geometry) continue;
    const batch = new Mesh(geometry, meshes[0].material);
    batch.castShadow = meshes[0].castShadow;
    batch.receiveShadow = meshes[0].receiveShadow;
    scene.add(batch);
    for (const mesh of meshes) {
      mesh.removeFromParent();
      mesh.geometry.dispose();
    }
  }
}

export async function makeHouse(
  panoramaSize = 4096,
  compact = false,
  compressed?: import('three/addons/loaders/KTX2Loader.js').KTX2Loader,
) {
  const loader = new TextureLoader();
  const load: TextureSource = async (name) => {
    const path = import.meta.env.BASE_URL + 'materials/' + name;
    if (compressed && (name === 'leaf-litter-color' || name === 'len')) {
      try {
        return await compressed.loadAsync(path + '.ktx2');
      } catch {
        /* Older WebViews may block the transcoder worker. */
      }
    }
    return loader.loadAsync(path + '.webp');
  };
  const panoramaFile =
    panoramaSize < 4096 ? 'forest-mobile-2048' : `forest-detail-${panoramaSize >= 6144 ? 6144 : 4096}`;
  const forestImage = new Image();
  forestImage.fetchPriority = 'high';
  forestImage.src = `${import.meta.env.BASE_URL}materials/${panoramaFile}.webp`;
  const [m, panorama, litter] = await Promise.all([
    loadMaterials(load),
    forestImage.decode().then(() => new Texture(forestImage)),
    load('leaf-litter-color'),
  ]);
  if (compact) {
    for (const material of Object.values(m)) {
      if (!(material instanceof Material)) continue;
      material.userData.compact = true;
      for (const value of Object.values(material)) {
        if (value instanceof Texture) value.anisotropy = Math.min(value.anisotropy, 2);
      }
    }
  }
  panorama.colorSpace = SRGBColorSpace;
  panorama.anisotropy = compact ? 2 : 8;
  panorama.needsUpdate = true;
  litter.colorSpace = SRGBColorSpace;
  litter.wrapS = litter.wrapT = MirroredRepeatWrapping;
  litter.anisotropy = compact ? 2 : 8;
  const scene = new Scene();
  scene.background = new Color(0x858f80);
  scene.fog = new Fog(0x858f80, 31, 69);
  scene.add(new HemisphereLight(0xe0edff, 0x9a795d, 0.22));

  const sun = new DirectionalLight(0xffedcf, 3.3);
  sun.position.set(-10.6, 7.5, -19.2);
  sun.target.position.set(-1.5, 0.2, -1.2);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 15, bottom: -14, near: 0.2, far: 52 });
  sun.shadow.camera.updateProjectionMatrix();
  const shadowSize = compact ? 768 : 2048;
  sun.shadow.mapSize.set(shadowSize, shadowSize);
  sun.shadow.bias = -0.00025;
  sun.shadow.normalBias = 0.016;
  sun.shadow.radius = 3;
  scene.add(sun, sun.target);

  const rooms = [livingRoom, kitchen, bedroom, bathroom];
  const lamps: [PointLight, number][] = [];
  let fire: ((time: number) => void) | undefined;
  function buildRoom(parent: Scene | Group, index: number) {
    const room = new Group();
    const anchor = floorplan.rooms[index];
    room.position.set(anchor.x, 0, anchor.z);
    room.rotation.y = anchor.turn * Math.PI;
    roomShell(room, m, index);
    rooms[index](room, m, compact);
    if (index === 0) fire = addFire(room);
    parent.add(room);
    const wall = new Group();
    wall.position.set(anchor.x, 0, anchor.z);
    wall.rotation.y = anchor.turn * Math.PI;
    parent.add(wall);
    for (const side of [-1, 1]) {
      slab(wall, m.paper, [0.105, 0.11, 0.018], [side * 1.27, 1.16, 3.12], 0.006);
      slab(wall, m.ceramic, [0.072, 0.077, 0.012], [side * 1.27, 1.16, 3.106]);
      for (const x of [0.0, 0.095]) {
        slab(wall, m.paper, [0.094, 0.09, 0.016], [side * (2.43 + x), 0.295, 3.12]);
        const socket = round(wall, m.charcoal, 0.026, 0.026, 0.009, [side * (2.43 + x), 0.295, 3.108]);
        socket.rotation.x = Math.PI / 2;
      }
    }
  }

  function collectLights(parent: Object3D) {
    parent.traverse((node) => {
      if (node instanceof PointLight) lamps.push([node, node.intensity]);
    });
  }

  if (!compact) {
    rooms.forEach((_, i) => buildRoom(scene, i));
    corridor(scene, m);
    collectLights(scene);
  }
  garden(scene, m, panorama, litter, compact);
  batchMeshes(scene);

  const interior = new Group();
  const shared = new Set(Object.values(m).filter((item) => item instanceof Material));
  let activeRoom = -1;
  function selectRoom(index: number, furnish: (root: Object3D) => void) {
    if (!compact || index === activeRoom) return false;
    activeRoom = index;
    lamps.length = 0;
    fire = undefined;
    interior.traverse((mesh) => {
      if (!(mesh instanceof Mesh)) return;
      if (mesh instanceof Reflector) mesh.dispose();
      if (mesh instanceof InstancedMesh) mesh.dispose();
      mesh.geometry.dispose();
      if (!shared.has(mesh.material)) {
        if (mesh.material.map instanceof CanvasTexture) mesh.material.map.dispose();
        mesh.material.dispose();
      }
    });
    interior.clear();
    buildRoom(interior, index);
    batchMeshes(interior);
    furnish(interior);
    collectLights(interior);
    // Keep shader variants stable when moving between rooms.
    for (let i = lamps.length; i < 3; i++) interior.add(new PointLight(0, 0, 1));
    if (!interior.parent) scene.add(interior);
    interior.updateMatrixWorld(true);
    return true;
  }

  function dispose() {
    const materials = new Set<Material>();
    const textures = new Set<Texture>();
    scene.traverse((object) => {
      if (!(object instanceof Mesh)) return;
      if (object instanceof Reflector) object.dispose();
      object.geometry.dispose();
      if (object instanceof InstancedMesh) object.dispose();
      const material = object.material as Material;
      materials.add(material);
      for (const value of Object.values(material)) {
        if (value instanceof Texture && !value.isRenderTargetTexture) textures.add(value);
      }
    });
    materials.forEach((material) => material.dispose());
    textures.forEach((texture) => texture.dispose());
    sun.shadow.dispose();
  }

  const sky = scene.getObjectByName('panorama') as Mesh<BufferGeometry, MeshBasicMaterial>;
  const earth = scene.getObjectByName('moss') as Mesh<BufferGeometry, MeshBasicMaterial>;
  const outside = new Color();
  function daylight(time: number) {
    const early = Math.max(0, 1 - time);
    const late = Math.max(0, time - 1);
    sun.position.set(-10.6 + early * 23 + late * 6, 7.5 - early * 3.4 - late * 5, -19.2);
    sun.updateMatrixWorld(true);
    sun.intensity = 3.3 - late * 3 + early * 0.75;
    sun.color.setRGB(1, 0.85 - late * 0.47 - early * 0.09, 0.625 - late * 0.48 - early * 0.21);
    for (const [light, intensity] of lamps) light.intensity = intensity * (1 + late * 1.9 - early * 0.24);
    outside.setRGB(1 - late * 0.87, 1 - late * 0.81 - early * 0.06, 1 - late * 0.67 - early * 0.19);
    sky.material.color.copy(outside);
    earth.material.color.copy(outside);
    scene.environmentIntensity = 0.34 - late * 0.265;
    m.litFloor.lightMapIntensity = 1.7 - late * 1.36;
    m.litWall.lightMapIntensity = 1.6 - late * 1.29;
    m.litCeiling.lightMapIntensity = 1.35 - late * 1.06;
  }
  return { scene, dispose, selectRoom, updateFire: (time: number) => fire?.(time), daylight, glass: m.glass };
}
