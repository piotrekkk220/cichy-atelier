import { DoubleSide, Mesh, PlaneGeometry, PointLight, ShaderMaterial, type Object3D } from 'three'

export function addFire(parent: Object3D) {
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
        vec2 drift = vec2(uv.x*11., uv.y*3.6-time*2.7);
        float turbulence = noise(drift)*.57 + noise(drift*2.1)*.28 + noise(drift*4.4)*.15;
        float toes = pow(abs(sin((uv.x + .051*noise(vec2(uv.x*9., uv.y*3. - time)))*22.)), 1.12);
        float shoulder = (1.-smoothstep(.3,.5,abs(uv.x-.5)));
        float fuel = (.17 + .64*turbulence) * (.28 + .72*toes) * shoulder;
        float heat = fuel - uv.y + .10;
        float alpha = smoothstep(-.05,.05,heat) * smoothstep(0.,.11,uv.y) * shoulder;
        vec3 color = mix(vec3(1.,.07,.008), vec3(2.4,.74,.06), smoothstep(.01,.20,heat));
        color = mix(color, vec3(3.1,1.9,.63), smoothstep(.19,.42,heat));
        gl_FragColor = vec4(color, alpha*.86);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
  const geometry = new PlaneGeometry(1.62, .35)
  for (const [depth, offset, rotation] of [[-3.42, 0, 0], [-3.34, .07, .11], [-3.26, -.05, -.13]]) {
    const flame = new Mesh(geometry, material)
    flame.position.set(depth, .655, -1.55 + offset)
    flame.rotation.y = Math.PI / 2 + rotation
    parent.add(flame)
  }
  const glow = new PointLight(0xff943d, 6, 3, 2)
  glow.position.set(-3.06, .62, -1.59)
  parent.add(glow)
  return (time: number) => {
    material.uniforms.time.value = time
    glow.intensity = 2.8 + .5 * Math.sin(time*8.3) + .28 * Math.sin(time*17.2)
  }
}

