import {
  Color,
  DodecahedronGeometry,
  InstancedMesh,
  MeshBasicMaterial,
  Object3D,
  DoubleSide,
  Mesh,
  PlaneGeometry,
  PointLight,
  ShaderMaterial,
} from 'three';

export function addFire(parent: Object3D) {
  const coals = new InstancedMesh(new DodecahedronGeometry(1), new MeshBasicMaterial(), 96);
  const coal = new Object3D();
  for (let i = 0; i < coals.count; i++) {
    const seed = i * 7.163;
    coal.position.set(-3.31 + 0.096 * Math.sin(seed), 0.503 + 0.01 * Math.sin(i), -2.29 + i * 0.0155);
    coal.rotation.set(i, seed, 0);
    coal.scale.set(0.042, 0.023, 0.051 + 0.016 * Math.cos(seed));
    coal.updateMatrix();
    coals.setMatrixAt(i, coal.matrix);
    coals.setColorAt(i, new Color(i % 5 === 0 ? 0xff591e : i % 3 === 0 ? 0x9b2607 : 0x261815));
  }
  parent.add(coals);
  const material = new ShaderMaterial({
    uniforms: { time: { value: 0 } },
    side: DoubleSide,
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying vec2 flameUV;
      void main() {
        flameUV = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }
    `,
    fragmentShader: `
      uniform float time;
      varying vec2 flameUV;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
                   mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
      }
      void main() {
        vec2 uv = flameUV;
        uv.x += (.015+.078*uv.y)*(noise(vec2(uv.x*14.,uv.y*4.-time*2.))-0.5);
        vec2 drift = vec2(uv.x*23., uv.y*3.6-time*3.1);
        float turbulence = noise(drift)*.57 + noise(drift*2.1)*.28 + noise(drift*4.4)*.15;
        float toes = pow(abs(sin((uv.x + .025*noise(vec2(uv.x*9., uv.y*3. - time)))*41.)), 2.4);
        float shoulder = (1.-smoothstep(.3,.5,abs(uv.x-.5)));
        float fuel = (.14 + .79*turbulence) * (.17 + .83*toes) * shoulder;
        float heat = fuel - uv.y + .045 + .09*(noise(drift*6.)-.5);
        float alpha = smoothstep(-.05,.05,heat) * smoothstep(0.,.11,uv.y) * shoulder;
        vec3 color = mix(vec3(1.,.07,.008), vec3(2.4,.74,.06), smoothstep(.01,.20,heat));
        color = mix(color, vec3(3.1,1.9,.63), smoothstep(.19,.42,heat));
        vec2 sparks = vec2(uv.x*48.,uv.y*9.-time*2.6);
        float ember = step(.972,hash(floor(sparks)))*(1.-smoothstep(.02,.23,length(fract(sparks)-.5)));
        float spark=ember*shoulder*(1.-uv.y);
        gl_FragColor = vec4(color+vec3(3.,.5,.04)*spark,alpha*.76+spark);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const geometry = new PlaneGeometry(1.62, 0.35);
  for (const [depth, offset, rotation] of [
    [-3.42, 0, 0],
    [-3.34, 0.07, 0.11],
    [-3.26, -0.05, -0.13],
  ]) {
    const flame = new Mesh(geometry, material);
    flame.position.set(depth, 0.655, -1.55 + offset);
    flame.rotation.y = Math.PI / 2 + rotation;
    parent.add(flame);
  }
  const glow = new PointLight(0xff943d, 6, 3, 2);
  glow.position.set(-3.06, 0.62, -1.59);
  parent.add(glow);
  return (time: number) => {
    material.uniforms.time.value = time;
    glow.intensity = 2.8 + 0.5 * Math.sin(time * 8.3) + 0.28 * Math.sin(time * 17.2);
  };
}
