import { createServer } from 'vite';
import { Texture, TextureLoader } from 'three';
import { readFileSync, writeFileSync } from 'node:fs';

// Rebuild the visibility field from precisely the opaque geometry used by the viewer.
TextureLoader.prototype.loadAsync = async () => new Texture();
globalThis.fetch = async (path) => new Response(readFileSync('public/materials/' + path.split('/').pop()));
globalThis.Image = class {
  async decode() {}
};
globalThis.document = {
  createElement: () => ({
    getContext: () => ({
      createRadialGradient: () => ({ addColorStop() {} }),
      fillRect() {},
    }),
  }),
};
const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom' });
try {
  const { makeHouse } = await server.ssrLoadModule('/src/three/model.ts');
  const { scene } = await makeHouse();
  scene.updateMatrixWorld(true);
  const meshes = [];
  scene.traverse((mesh) => {
    if (!mesh.isMesh || mesh.isInstancedMesh || !mesh.castShadow || mesh.material.transparent) return;
    const g = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);
    const p = g.getAttribute('position');
    const vertices = Array.from({ length: p.count }, (_, i) => [p.getX(i), p.getY(i), p.getZ(i)]);
    const indices = g.index ? Array.from(g.index.array) : Array.from({ length: p.count }, (_, i) => i);
    meshes.push({ vertices, indices });
  });
  writeFileSync(process.argv[2], JSON.stringify(meshes));
} finally {
  await server.close();
}
