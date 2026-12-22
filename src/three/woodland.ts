import { Box3, Group, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, Object3D, Vector3 } from 'three';
import { lightWoodlandMaterial } from './woodland-light';
import { forestFloor } from './woodland-floor';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

type Placement = [x: number, z: number, height: number, yaw: number, depthScale?: number];

function seededRandom(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function scatter(parent: Group, model: Object3D, placements: Placement[], width = 1) {
  model.updateMatrixWorld(true);
  const choices = model.children;
  for (const [variant, source] of choices.entries()) {
    const positions = placements.filter((_, index) => index % choices.length === variant);
    if (!positions.length) continue;
    const box = new Box3().setFromObject(source);
    const center = box.getCenter(new Vector3());
    const offset = new Matrix4().makeTranslation(-center.x, -box.min.y, -center.z);
    const transform = new Object3D();
    source.traverse((node) => {
      if (!(node instanceof Mesh)) return;
      const zones: Placement[][] = [[], [], [], []];
      for (const point of positions) {
        const [x, z] = point;
        const zone = Math.abs(z) > Math.abs(x) ? (z < 0 ? 0 : 1) : x < 0 ? 2 : 3;
        zones[zone].push(point);
      }
      for (const zone of zones) {
        if (!zone.length) continue;
        const instances = new InstancedMesh(node.geometry, node.material, zone.length);
        for (const [i, [x, z, height, yaw, depthScale = 1]] of zone.entries()) {
          transform.position.set(x, forestFloor(x, z) - 0.025, z);
          transform.rotation.y = yaw;
          const scale = height / (box.max.y - box.min.y);
          transform.scale.set(scale * width, scale, scale * width * depthScale);
          transform.updateMatrix();
          instances.setMatrixAt(i, transform.matrix.clone().multiply(offset).multiply(node.matrixWorld));
        }
        instances.receiveShadow = true;
        instances.computeBoundingSphere();
        parent.add(instances);
      }
    });
  }
}

export async function terracePlanting(compact: boolean) {
  const loader = new GLTFLoader();
  const forest = new Group();
  const random = seededRandom(83726);
  const beds: Placement[][] = [[], [], []];
  for (const side of compact ? [-1, 1] : [-1, 1, 0]) {
    const centers =
      side < 0
        ? [-7.3, -5.8, -0.92, 0.54, 2.45, 6.4]
        : side > 0
          ? [-7, -4.92, -1.5, 1.4, 5.2, 7.24]
          : [-2.26, -0.78, 1.71];
    for (const center of centers) {
      const add = (kind: number, x: number, depth: number, height: number) => {
        const site: Placement = side
          ? [x, side * depth, height, random() * 6.28]
          : [depth - 1.65, x, height, random() * 6.28];
        beds[kind].push(site);
      };
      add(0, center, 11.84 + random() * 1.82, 0.88 + random() * 1.28);
      if (!compact) {
        add(0, center + 0.85, 13.7 + random(), 1.45 + random() * 1.7);
        add(1, center - 0.72, 11.44 + random(), 0.64 + random() * 0.48);
      }
      add(1, center + random() - 0.56, 10.97 + random() * 0.6, 0.59 + random() * 0.43);
      for (let i = 0; i < (compact ? 2 : 5); i++)
        add(2, center + random() * 2.7 - 1.35, 10.67 + random() * 0.9, 0.23 + random() * 0.43);
    }
  }
  const species = compact ? ['shrub_03'] : ['shrub_03', 'fern_02', 'grass_medium_02'];
  await Promise.all(
    species.map(async (folder, i) => {
      const asset = await loader.loadAsync(`${import.meta.env.BASE_URL}woods/${folder}/model.gltf`);
      scatter(forest, asset.scene, beds[i], i === 0 ? 1.15 : 1);
    }),
  );
  const materials = new Set<MeshStandardMaterial>();
  forest.traverse((node) => {
    if (node instanceof Mesh && node.material instanceof MeshStandardMaterial) materials.add(node.material);
  });
  materials.forEach((material) => lightWoodlandMaterial(material));
  return forest;
}
