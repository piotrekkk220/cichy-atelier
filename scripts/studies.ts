import * as T from 'three'
import { makeHouse } from '../src/three/model'
import { roomPoint } from '../src/three/layout'
import { loadDetail } from '../src/three/objects'
import { loadFurnishings } from '../src/three/houseplants'
import { terracePlanting } from '../src/three/woodland'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import { applyRoomIrradiance, loadRoomIrradiance } from '../src/three/irradiance'

export async function studio() {
  const renderer = new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  renderer.toneMapping=T.AgXToneMapping
  const camera = new T.PerspectiveCamera(51,1.6,.05,72)
  renderer.setSize(1600,1000)
  const [house,plants,outdoors,field,hdr] = await Promise.all([makeHouse(),loadFurnishings(),terracePlanting(false),loadRoomIrradiance(),new HDRLoader().loadAsync('/materials/forest-light.hdr')])
  const {scene}=house
  plants(scene)
  await Promise.all([1,2,3].map(i=>loadDetail(scene,i)))
  const strength={value:1}
  applyRoomIrradiance(scene,field,strength)
  scene.add(outdoors)
  hdr.mapping=T.EquirectangularReflectionMapping
  scene.environment=hdr
  scene.environmentRotation.y=.98
  house.updateFire(.4)
  const clay=new T.MeshStandardMaterial({color:0xe9deca,roughness:.9,side:T.DoubleSide})
  const normal=new T.MeshNormalMaterial({side:T.DoubleSide})
  const target=new T.WebGLRenderTarget(1600,1000)
  const plane=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:{tex:{value:target.texture}},
    vertexShader:'varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`varying vec2 v; uniform sampler2D tex;
    void main(){vec3 c=texture2D(tex,v).rgb;
    float f=length(c-texture2D(tex,v+vec2(.0008,0.)).rgb)+length(c-texture2D(tex,v+vec2(0.,.0013)).rgb);
    gl_FragColor=vec4(mix(vec3(.155,.16,.118),vec3(.95,.875,.72),smoothstep(.06,.33,f)),1.);}`
  }))
  plane.frustumCulled=false
  return ([room,x,y,z,tx,ty,tz,fov,time=1,style=0]:number[])=>{
    camera.position.copy(roomPoint(room,x,y,z))
    camera.lookAt(roomPoint(room,tx,ty,tz))
    camera.fov=fov
    camera.updateProjectionMatrix()
    house.daylight(time)
    strength.value=1-Math.max(0,time-1)*.85
    renderer.toneMappingExposure=style?1.38:1.05-Math.max(0,time-1)*.28
    scene.overrideMaterial=style===1?normal:style===2?clay:null
    renderer.setRenderTarget(style===1?target:null)
    renderer.render(scene,camera)
    if(style===1){
      renderer.setRenderTarget(null)
      renderer.render(plane,camera)
    }
    return renderer.domElement.toDataURL('image/webp',.91).split(',')[1]
  }
}

export const views = [[0,-0.91,1.54,2.54,-0.22,1.08,-3,51],
  [1,0.67,1.54,2.84,0.7,0.84,-3,51],
  [2,0.38,1.54,2.89,-0.34,0.52,-3,51],
  [3,-0.48,1.54,2.51,0.49,0.87,-3,51],
  [0,2.72,1.29,1.42,-2.62,0.87,-1.47,44],
  [0,-1.61,1.53,0.81,-0.22,0.37,-0.63,34],
  [1,1.6,1.47,1.29,-0.73,1.09,-0.59,32],
  [1,-1.8,1.29,-1.78,2.45,0.95,-2.26,43],
  [1,0.3,1.44,0.19,3.3,1.21,0.04,41],
  [1,1.6,1.5,-0.51,2.42,0.97,-2.41,47],
  [1,-1.84,1.55,1.79,-0.28,1.06,0.08,34],
  [1,2.26,1.58,2.61,-0.75,1.04,-0.94,49,1.85],
  [2,-1.99,1.4,0.84,0.21,0.78,-1.86,43],
  [2,0.22,1.29,0.17,2.56,0.84,-1.48,44],
  [2,-0.85,1.11,-0.68,-1.61,0.71,-2.43,35],
  [3,1.78,1.35,0.8,-0.25,0.62,-0.91,38],
  [3,0.19,1.54,0.9,2.88,1.29,-0.93,41],
  [2,0.05,1.32,1.96,0.08,0.82,-1.86,46,2],
  [0,-0.91,1.54,2.54,-0.22,1.08,-3,51,1,1],
  [0,-0.91,1.54,2.54,-0.22,1.08,-3,51,1,2]]
