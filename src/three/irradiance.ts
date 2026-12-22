import { Data3DTexture, LinearFilter, Mesh, MeshStandardMaterial, RGBAFormat, Scene } from 'three';

// One texture lookup per fragment. The volume stores mean incident light and
// its directional first moment, computed from the actual furnished house.
export async function loadRoomIrradiance() {
  const response = await fetch(`${import.meta.env.BASE_URL}materials/room-irradiance-refined.bin`);
  if (!response.ok) throw new Error('Room irradiance unavailable');
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (bytes.length !== 80 * 20 * 92 * 4) throw new Error('Invalid room irradiance volume');
  const field = new Data3DTexture(bytes, 80, 20, 92);
  field.format = RGBAFormat;
  field.minFilter = field.magFilter = LinearFilter;
  field.unpackAlignment = 1;
  field.needsUpdate = true;
  return field;
}

export function applyRoomIrradiance(scene: Scene, field: Data3DTexture, strength = { value: 1 }) {
  const materials = new Set<MeshStandardMaterial>();
  scene.traverse((object) => {
    if (
      object instanceof Mesh &&
      object.name !== 'woodland-ground' &&
      object.material instanceof MeshStandardMaterial
    )
      materials.add(object.material);
  });
  for (const material of materials) {
    material.onBeforeCompile = (shader) => {
      shader.uniforms.dayStrength = strength;
      shader.uniforms.roomField = { value: field };
      shader.vertexShader =
        'varying vec3 roomPosition;\n' +
        shader.vertexShader.replace(
          '#include <worldpos_vertex>',
          '#include <worldpos_vertex>\nvec4 roomVertex = vec4(transformed,1.);\n#ifdef USE_INSTANCING\nroomVertex = instanceMatrix * roomVertex;\n#endif\nroomPosition = (modelMatrix * roomVertex).xyz;',
        );
      shader.fragmentShader =
        'uniform float dayStrength; uniform highp sampler3D roomField;\nvarying vec3 roomPosition;\n' +
        shader.fragmentShader.replace(
          '#include <lights_fragment_end>',
          `vec3 roomNormal = inverseTransformDirection(normal, viewMatrix);
         vec3 probePosition = (roomPosition + roomNormal * .135 - vec3(-7.6, -.2, -8.8)) / vec3(15.2, 3.7, 17.6);
         vec4 probe = texture(roomField, clamp(probePosition, 0., 1.));
         float daylight = max(.018, probe.r + 2. * dot(probe.gba - vec3(128./255.), roomNormal));
         irradiance += vec3(.90, .95, 1.) * (daylight * 3.5 * dayStrength);
         #include <lights_fragment_end>
         float outdoor = smoothstep(0., .45, max(abs(roomPosition.x) - 7.48, abs(roomPosition.z) - 8.57));
         reflectedLight.indirectDiffuse *= smoothstep(.015, .27, daylight) * .68 + .32 + outdoor * .24;
         reflectedLight.indirectSpecular *= .28 + .72 * smoothstep(.035, .28, daylight);`,
        );
    };
    material.needsUpdate = true;
  }
}
