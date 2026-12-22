import { Box3, Group, Mesh, Object3D, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const assets = {
  calathea: 'calathea_orbifolia_01',
  haworthia: 'potted_plant_04',
  vase: 'ceramic_vase_01',
};

export class FurnishingSlot extends Group {
  constructor(
    readonly species: keyof typeof assets,
    readonly height: number,
    readonly maxWidth: number,
  ) {
    super();
  }
}

export async function loadFurnishings() {
  const loader = new GLTFLoader();
  const furnishings = await Promise.all(
    Object.entries(assets).map(async ([species, folder]) => {
      const { scene: asset } = await loader.loadAsync(
        `${import.meta.env.BASE_URL}houseplants/${folder}/model.gltf`,
      );
      // The Calathea file contains several planted-size variants on separate pivots.
      const source = species === 'calathea' ? asset.children[0] : asset;
      const box = new Box3().setFromObject(source);
      const origin = box.getCenter(new Vector3());
      origin.y = box.min.y;
      const size = box.getSize(new Vector3());
      return { species, source, origin, size };
    }),
  );

  return (scene: Object3D) => {
    const slots: FurnishingSlot[] = [];
    scene.traverse((node) => {
      if (node instanceof FurnishingSlot) slots.push(node);
    });
    for (const slot of slots) {
      const { source, origin, size } = furnishings.find((item) => item.species === slot.species)!;
      const holder = new Group();
      const furnishing = source.clone(true);
      const scale = slot.height / size.y;
      const horizontal = Math.min(scale, slot.maxWidth / Math.max(size.x, size.z));
      furnishing.position.sub(origin);
      furnishing.traverse((node) => {
        if (node instanceof Mesh) {
          node.castShadow = true;
          node.receiveShadow = true;
        }
      });
      holder.scale.set(horizontal, scale, horizontal);
      holder.add(furnishing);
      slot.add(holder);
    }
  };
}
