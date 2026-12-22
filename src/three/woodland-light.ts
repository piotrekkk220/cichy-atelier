import type { MeshStandardMaterial } from 'three';

export const breeze = { value: 0 };

const forestPosition = `
  vec4 forestVertex = vec4(transformed, 1.);
  #ifdef USE_INSTANCING
    forestVertex = instanceMatrix * forestVertex;
  #endif
  forestPosition = (modelMatrix * forestVertex).xyz;
  transformed.x += .011 * max(0., transformed.y) * sin(breeze + forestPosition.x * 2. + forestPosition.z);
`;

const canopyLight = `
  varying vec3 forestPosition;

  float sunThroughCanopy(vec3 world) {
    // Project the same canopy openings onto branches, rocks and the forest floor.
    vec2 p = world.xz + world.y * vec2(.63, -.42);
    vec2 q = vec2(p.x * .34 + p.y * .21, p.y * .54 - p.x * .13);
    float opening = sin(q.x + .55 * sin(q.y)) * cos(q.y + .75 * cos(q.x*.64));
    float detail = sin(p.x*1.41 + p.y*.8) * sin(p.y*1.67 - p.x*.32);
    return smoothstep(.16, .86, opening + .14 * detail);
  }
`;

export function lightWoodlandMaterial(material: MeshStandardMaterial, ground = false) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.breeze = breeze;
    shader.vertexShader =
      'uniform float breeze; varying vec3 forestPosition;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + forestPosition);
    shader.fragmentShader = canopyLight + shader.fragmentShader;
    if (ground) {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <fog_fragment>',
        `
        #include <fog_fragment>
        vec2 p = forestPosition.xz;
        float mossCoverage = sin(p.x*.87 + sin(p.y*.59)*2.1) * cos(p.y*.73 - p.x*.38);
        float detail = dot(gl_FragColor.rgb, vec3(.2126, .7152, .0722));
        vec3 humus = vec3(.074, .043, .028) + detail * vec3(.37, .25, .16);
        vec3 moss = vec3(.060, .071, .027) + detail * vec3(.27, .31, .13);
        vec3 soil = mix(humus, moss, smoothstep(.12, .78, mossCoverage) * .78);
        gl_FragColor.rgb = soil + sunThroughCanopy(forestPosition) * vec3(.105, .078, .033);
      `,
      );
    } else {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        float sun = sunThroughCanopy(forestPosition);
        outgoingLight = outgoingLight * mix(vec3(.84,.91,.92), vec3(1.34,1.21,.96), sun)
          + diffuseColor.rgb * (vec3(.11,.145,.12) + sun * vec3(.39,.30,.15));
        #include <opaque_fragment>
      `,
      );
    }
  };
  material.customProgramCacheKey = () => (ground ? 'woodland-soil' : 'woodland-vegetation');
}
