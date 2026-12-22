import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { Mesh, MeshStandardMaterial, Group } from 'three';
import { makeHouse } from '../src/three/model';
import { loadFurnishings } from '../src/three/houseplants';
import { loadDetail } from '../src/three/objects';

export async function exportHouse() {
  const [{ scene, glass }, plants] = await Promise.all([makeHouse(), loadFurnishings()]);
  plants(scene);
  await Promise.all([1, 2, 3].map((i) => loadDetail(scene, i)));
  scene.updateMatrixWorld(true);
  const group = new Group();
  const lamps = [];
  scene.traverse((o) => {
    if (o.isPointLight)
      lamps.push([...o.matrixWorld.elements.slice(12, 15), o.intensity, ...o.color.toArray()]);
    if (!(o instanceof Mesh) || ['panorama', 'moss'].includes(o.name)) return;
    const m = o.material;
    if (m === glass || (m.transparent && !m.alphaTest && !m.isMeshPhysicalMaterial)) return;
    const material = o.isReflector ? new MeshStandardMaterial({ metalness: 1, roughness: 0.04 }) : m;
    if (material.isShaderMaterial) return;
    if (material.map?.image?.src) material.name = material.map.image.src.split('/').pop();
    const clone = new Mesh(o.geometry, material);
    o.matrixWorld.decompose(clone.position, clone.quaternion, clone.scale);
    group.add(clone);
  });
  const glb = await new GLTFExporter().parseAsync(group, { binary: true, maxTextureSize: 1536 });
  return { glb: new Uint8Array(glb as ArrayBuffer), lamps };
}

// Run from Vite, then pass the directory containing both downloads to render.py.
export async function downloadHouse() {
  const { glb, lamps } = await exportHouse();
  function download(name: string, data: Blob) {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(data);
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
  }
  download('house.glb', new Blob([glb]));
  download('lamps.json', new Blob([JSON.stringify(lamps)]));
}
