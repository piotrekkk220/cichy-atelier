import { Mesh, type Scene } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { floorplan, roomPoint } from './layout';

const details = [
  ['sourdough', 1, -0.012, 1.007, -0.325, -0.1],
  ['slippers', 2, -1.43, 0.031, -0.91, -0.29],
  ['amber', 3, 2.85, 0.915, -1.42, -1.28],
] as const;

export async function loadDetail(scene: Scene, room: number) {
  const item = details.find((entry) => entry[1] === room);
  if (!item) return;
  const [name, , x, y, z, turn] = item;
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const { scene: model } = await loader.loadAsync(import.meta.env.BASE_URL + name + '.glb');
  model.position.copy(roomPoint(room, x, y, z));
  model.rotation.y = floorplan.rooms[room].turn * Math.PI + turn;
  model.traverse((o) => {
    if (o instanceof Mesh) o.castShadow = o.receiveShadow = true;
  });
  scene.add(model);
  model.updateMatrixWorld(true);
  return model;
}
