import { Box3, Group, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, Object3D, Vector3 } from 'three'
import { lightWoodlandMaterial } from './woodland-light'
import { forestFloor } from './woodland-floor'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

type Placement = [x: number, z: number, height: number, yaw: number, depthScale?: number]

function seededRandom(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

function scatter(parent: Group, model: Object3D, placements: Placement[], variants: boolean, width = 1) {
  model.updateMatrixWorld(true)
  const choices = variants ? model.children : [model]
  for (const [variant, source] of choices.entries()) {
    const positions = placements.filter((_, index) => index % choices.length === variant)
    if (!positions.length) continue
    const box = new Box3().setFromObject(source)
    const center = box.getCenter(new Vector3())
    const offset = new Matrix4().makeTranslation(-center.x, -box.min.y, -center.z)
    const transform = new Object3D()
    source.traverse(node => {
      if (!(node instanceof Mesh)) return
      const zones: Placement[][] = [[], [], [], []]
      for (const point of positions) {
        const [x, z] = point
        const zone = Math.abs(z) > Math.abs(x) ? (z < 0 ? 0 : 1) : (x < 0 ? 2 : 3)
        zones[zone].push(point)
      }
      for (const zone of zones) {
        if (!zone.length) continue
        const instances = new InstancedMesh(node.geometry, node.material, zone.length)
        for (const [i, [x, z, height, yaw, depthScale = 1]] of zone.entries()) {
          transform.position.set(x, forestFloor(x, z) - .025, z)
          transform.rotation.y = yaw
          const scale = height / (box.max.y - box.min.y)
          transform.scale.set(scale * width, scale, scale * width * depthScale)
          transform.updateMatrix()
          instances.setMatrixAt(i, transform.matrix.clone().multiply(offset).multiply(node.matrixWorld))
        }
        instances.receiveShadow = true
        instances.computeBoundingSphere()
        parent.add(instances)
      }
    })
  }
}

export async function makeWoodland() {
  const loader = new GLTFLoader()
  const paths = [
    'pine_tree_01/model.gltf', 'fern_02/model.gltf', 'nettle_plant/model.gltf',
    'rock_moss_set_01/model.gltf', 'tree_stump_01/model.gltf', 'shrub_03/model.gltf',
    'grass_medium_02/model.gltf', 'moss_01/model.gltf', 'fir-sapling.glb', 'shrub_04/model.gltf',
  ]
  const [pine, fern, nettle, rock, stump, shrub, grass, moss, fir, broadleaf] = await Promise.all(paths.map(path =>
    loader.loadAsync(`${import.meta.env.BASE_URL}woods/${path}`),
  ))
  const forest = new Group()
  const trunks: Placement[] = [
    [-6.6, -12.9, 15, .3], [-1.4, -16.6, 19, 1.8], [5.1, -14.1, 18, 2.4], [9, -18.4, 17, -1.6],
    [-4.7, 13.8, 16, -.9], [.6, 17.5, 18, .6], [6.8, 13.7, 15, 2.7], [13.1, 3.8, 17, .9],
  ]
  scatter(forest, pine.scene, trunks, false)

  const random = seededRandom(20261206)
  const between = (min: number, max: number) => min + (max - min) * random()
  const yaw = () => between(0, Math.PI * 2)
  const firs: Placement[] = []
  for (let attempt = 0; attempt < 1100 && firs.length < 108; attempt++) {
    const angle = yaw()
    const depth = 14 + 43 * Math.sqrt(random())
    const x = Math.cos(angle) * depth
    const z = Math.sin(angle) * depth
    if (firs.some(point => Math.hypot(x - point[0], z - point[1]) < 3.2)) continue
    const height = between(5.5, 11) + (depth > 29 ? between(1.6, 5.8) : 0)
    firs.push([x, z, height, yaw(), between(.81, 1.24)])
  }
  fir.scene.traverse(node => {
    if (node instanceof Mesh && node.material instanceof MeshStandardMaterial && node.material.map) {
      node.material.emissive.setHex(0x48543a)
      node.material.emissiveMap = node.material.map
      node.material.emissiveIntensity = .42
    }
  })
  scatter(forest, fir.scene, firs, false, 1.55)
  // Every clearing uses the same weighted mix. Vary the density and height with depth.
  const fernSites: Placement[] = []
  const nettleSites: Placement[] = []
  const shrubSites: Placement[] = []
  const broadleafSites: Placement[] = []
  const grassSites: Placement[] = []
  const mossSites: Placement[] = []
  const rockSites: Placement[] = []
  const stumpSites: Placement[] = []
  for (const side of [0, 1, 2]) {
    const position = (across: number, depth: number, height: number): Placement =>
      side === 2 ? [depth - 1.65, across, height, yaw(), between(.78, 1.25)] :
        [across, (side === 0 ? -1 : 1) * depth, height, yaw(), between(.78, 1.25)]

    for (let i = 0; i < 52; i++) {
      const across = between(-13, 13)
      const depth = between(11.25, 21)
      mossSites.push(position(across, depth, between(.075, .19)))
      grassSites.push(position(across + between(-1.3, 1.3), depth + between(-.45, 1.3), between(.15, .41)))
      const species = random()
      if (species < .36) fernSites.push(position(across, depth, between(.41, .96)))
      else if (species < .57) nettleSites.push(position(across, depth, between(.31, .75)))
      else shrubSites.push(position(across, depth, between(.66, 1.56)))
    }

    // Deep thickets have uneven centers and a mixture of silhouettes at each center.
    for (let i = 0; i < 31; i++) {
      const across = between(-23, 23)
      const depth = between(22, 53)
      const height = between(1.4, 3.5) + (depth > 30 ? between(1.0, 3.2) : 0)
      shrubSites.push(position(across, depth, height))
      shrubSites.push(position(across + between(-2.2, 2.2), depth + between(-1.2, 2), height * between(.53, .9)))
      if (i % 4 === 0) broadleafSites.push(position(across + between(-2, 2), depth + 1.5, height * between(.85, 1.25)))
      if (i % 4 === 0) fernSites.push(position(across + between(-2, 2), depth - .75, between(.65, 1.2)))
    }

    // A few uneven outcrops and scattered stones interrupt the patches of plants.
    for (let i = 0; i < 12; i++) {
      const across = between(-13, 13)
      const depth = i < 4 ? between(11.35, 18) : between(20, 42)
      const height = i < 4 ? between(.28, .58) : between(.52, 1.35)
      rockSites.push(position(across, depth, height))
      if (i % 2 === 0) rockSites.push(position(across + between(.55, 1.5), depth + between(.35, 1.4), height * .59))
      if (i % 3 === 0) stumpSites.push(position(across + between(-2.1, 2.1), depth + 1.2, between(.35, .9)))
    }
  }

  scatter(forest, fern.scene, fernSites, true, 1.24)
  scatter(forest, nettle.scene, nettleSites, true)
  scatter(forest, shrub.scene, shrubSites, true, 1.46)
  scatter(forest, broadleaf.scene, broadleafSites, false, 1.34)
  scatter(forest, grass.scene, grassSites, true)
  scatter(forest, moss.scene, mossSites, true)
  scatter(forest, rock.scene, rockSites, true, 1.19)
  scatter(forest, stump.scene, stumpSites, false)
  const materials = new Set<MeshStandardMaterial>()
  forest.traverse(node => {
    if (node instanceof Mesh && node.material instanceof MeshStandardMaterial) materials.add(node.material)
  })
  materials.forEach(material => lightWoodlandMaterial(material))
  return forest
}
