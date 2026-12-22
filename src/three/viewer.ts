import {
  EquirectangularReflectionMapping, AgXToneMapping, CurvePath, LineCurve3, MathUtils, PCFShadowMap, PerspectiveCamera,
  PMREMGenerator, QuadraticBezierCurve3, SRGBColorSpace, Vector2, Vector3, WebGLRenderer,
} from 'three'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import { applyRoomIrradiance, loadRoomIrradiance } from './irradiance'
import { loadFurnishings } from './houseplants'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { makeHouse } from './model'
import { floorplan, roomPoint } from './layout'
import { compactSceneQuery, tourScrollQuery, tourScrollRange } from '../tourScroll'

type View = {
  host: HTMLDivElement
  region: HTMLElement
  mode: 'hero' | 'tour'
  ratio: number
  requested: number
  current: number
  reportRoom?: (room: number) => void
}

type Pose = { at: Vector3; yaw: number; pitch: number }
type Journey = { path: CurvePath<Vector3>; from: Pose; to: Pose; room: number; started: number; duration: number; hallYaw: number }

function roomPose(mode: View['mode'], room: number, portraitHero = false): Pose {
  if (portraitHero) {
    return { at: roomPoint(room, -.55, 1.57, 3.04), yaw: .11, pitch: -.12 }
  }

  const views = [
    { offset: -.91, yaw: .12, pitch: -.079 },
    { offset: .67, yaw: -.235, pitch: -.071 },
    { offset: .38, yaw: -.165, pitch: -.105 },
    { offset: -.48, yaw: .18, pitch: -.122 },
  ]
  const view = views[room]
  return {
    at: roomPoint(room, view.offset, 1.54, mode === 'hero' ? 2.87 : 2.31),
    yaw: view.yaw + floorplan.rooms[room].turn * Math.PI,
    pitch: view.pitch,
  }
}

function route(a: Pose, b: Pose, startRoom: number, endRoom: number) {
  const from = floorplan.rooms[startRoom]
  const to = floorplan.rooms[endRoom]
  const points = [
    a.at,
    roomPoint(startRoom, 0, a.at.y, floorplan.front - .18),
    new Vector3(from.x, a.at.y, 0),
    new Vector3(to.x, b.at.y, 0),
    roomPoint(endRoom, 0, b.at.y, floorplan.front - .18),
    b.at,
  ].filter((point, index, list) => index === 0 || !point.equals(list[index - 1]))
  const path = new CurvePath<Vector3>()
  let head = points[0]
  for (let i = 1; i < points.length - 1; i++) {
    const point = points[i]
    const arrive = point.clone().lerp(points[i - 1], .36).sub(point).clampLength(0, .77).add(point)
    const leave = point.clone().lerp(points[i + 1], .36).sub(point).clampLength(0, .77).add(point)
    path.add(new LineCurve3(head, arrive))
    path.add(new QuadraticBezierCurve3(arrive, point, leave))
    head = leave
  }
  path.add(new LineCurve3(head, b.at))
  return path
}

function blendHeading(from: number, to: number, amount: number) {
  const arc = Math.atan2(Math.sin(to - from), Math.cos(to - from))
  return from + amount * arc
}

function poseAlong(journey: Journey, t: number): Pose {
  const turnToHall = MathUtils.smootherstep(t, .015, .35)
  const turnToRoom = MathUtils.smootherstep(t, .62, .99)
  const yaw = blendHeading(blendHeading(journey.from.yaw, journey.hallYaw, turnToHall), journey.to.yaw, turnToRoom)
  return {
    at: journey.path.getPointAt(t),
    yaw,
    pitch: MathUtils.lerp(-.022, MathUtils.lerp(journey.from.pitch, journey.to.pitch, t), Math.abs(2 * t - 1)),
  }
}

function makeJourney(mode: View['mode'], current: number, requested: number, now: number): Journey {
  const from = roomPose(mode, current)
  const to = roomPose(mode, requested)
  const path = route(from, to, current, requested)
  const dx = floorplan.rooms[requested].x - floorplan.rooms[current].x
  const dz = floorplan.rooms[requested].z - floorplan.rooms[current].z
  const hallYaw = dx ? Math.sign(dx) * Math.PI / 2 : dz > 0 ? Math.PI : 0
  return { path, from, to, room: requested, started: now, duration: 2450 + 155 * path.getLength(), hallYaw }
}

const scrollJourneys = [0, 1, 2].map((room) => makeJourney('tour', room, room + 1, 0))
const MAX_SCROLL_SPEED = .245
const views = new Set<View>()
let active: View | undefined
let runtime: Awaited<ReturnType<typeof createRuntime>> | undefined
let loading = false
let unsupported = false

async function createRuntime(onContextLost: () => void) {
  // Request the context explicitly so unsupported devices can display a status message.
  const compact = matchMedia(compactSceneQuery).matches
  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')
  const context = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' })
  if (!context) throw new Error('WebGL 2 unavailable')
  const rendererInfo = context.getExtension('WEBGL_debug_renderer_info')
  const adapter = rendererInfo ? String(context.getParameter(rendererInfo.UNMASKED_RENDERER_WEBGL)) : ''
  const softwareRendering = /swiftshader|llvmpipe|basic render|software/i.test(adapter)
  const renderer = new WebGLRenderer({ canvas, context })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  renderer.toneMapping = AgXToneMapping
  renderer.toneMappingExposure = 1.05
  renderer.outputColorSpace = SRGBColorSpace
  const desktop = !compact && window.matchMedia('(min-width: 1000px) and (pointer: fine)').matches
  const extendedEffects = desktop && !softwareRendering && !!context.getExtension('EXT_color_buffer_float')
  const camera = new PerspectiveCamera(50, 1, .075, 72)
  camera.rotation.order = 'YXZ'
  const panoramaSize = Math.min(renderer.capabilities.maxTextureSize, compact ? 4096 : 6144)
  const [model, environment, addFurnishings, irradiance] = await Promise.all([
    makeHouse(panoramaSize, compact),
    new HDRLoader().loadAsync(`${import.meta.env.BASE_URL}materials/forest-light.hdr`),
    loadFurnishings(),
    compact ? undefined : loadRoomIrradiance(),
  ]).catch((error: unknown) => {
    renderer.dispose()
    renderer.forceContextLoss()
    throw error
  })
  addFurnishings(model.scene)
  if (irradiance) applyRoomIrradiance(model.scene, irradiance)
  environment.mapping = EquirectangularReflectionMapping
  const pmrem = new PMREMGenerator(renderer)
  const reflections = pmrem.fromEquirectangular(environment)
  environment.dispose()
  const probe = new RoomEnvironment()
  const indoorReflections = pmrem.fromScene(probe, .045, .1, 30, { size: compact ? 64 : 128 })
  probe.dispose()
  pmrem.dispose()
  model.glass.envMap = indoorReflections.texture
  model.scene.environment = reflections.texture
  model.scene.environmentRotation.y = 1.12
  model.scene.environmentIntensity = .34
  renderer.shadowMap.needsUpdate = true

  const composer = extendedEffects ? new EffectComposer(renderer) : undefined
  const renderPass = composer ? new RenderPass(model.scene, camera) : undefined
  const bloom = composer ? new UnrealBloomPass(new Vector2(1, 1), .042, .21, 1.75) : undefined
  const output = composer ? new OutputPass() : undefined
  if (composer && renderPass && bloom && output) {
    const supported = context.getInternalformatParameter(context.RENDERBUFFER, context.RGBA16F, context.SAMPLES) as Int32Array
    const samples = Array.from(supported).find(count => count <= 4) ?? 0
    composer.renderTarget1.samples = samples
    composer.renderTarget2.samples = samples
    composer.addPass(renderPass)
    composer.addPass(bloom)
    composer.addPass(output)
  }

  let view: View | undefined
  let journey: Journey | undefined
  let frame = 0
  let touched = false
  let lastTime = 0
  let scroll = 0
  let cameraScroll = 0
  let pointerX = 0
  let pointerY = 0
  let easedX = 0
  let easedY = 0
  let tourProgress: number | undefined
  let easedTourProgress: number | undefined
  let tourVelocity = 0
  let settleWheel = 0
  const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
  const scrollMode = window.matchMedia(tourScrollQuery)

  function draw(now: number) {
    frame = 0
    if (!view || document.hidden) return
    if (compact && lastTime && now - lastTime < 30) {
      request()
      return
    }
    const noMotion = preference.matches
    const seconds = Math.min(.32, (now - lastTime) * .001) || .016
    lastTime = now
    const settle = 1 - Math.exp(-seconds * 6.5)
    const { mode, current, requested } = view
    if (noMotion) {
      view.current = requested
      journey = undefined
    } else if (tourProgress !== undefined) {
      journey = undefined
    } else if (!journey && current !== requested) {
      journey = makeJourney(mode, current, requested, now)
    }

    const portraitHero = mode === 'hero' && camera.aspect < 1
    let pose = roomPose(mode, view.current, portraitHero)
    let response = journey ? 0 : 1
    if (tourProgress !== undefined && !noMotion) {
      const position = easedTourProgress ?? tourProgress
      const remaining = tourProgress - position
      const desired = MathUtils.clamp(remaining * 2.65, -MAX_SCROLL_SPEED, MAX_SCROLL_SPEED)
      const acceleration = .61 * seconds
      tourVelocity += MathUtils.clamp(desired - tourVelocity, -acceleration, acceleration)
      const step = tourVelocity * seconds
      if (Math.abs(remaining) < .00065 || (step * remaining > 0 && Math.abs(step) >= Math.abs(remaining))) {
        easedTourProgress = tourProgress
        tourVelocity = 0
      } else {
        easedTourProgress = MathUtils.clamp(position + step, 0, scrollJourneys.length)
      }

      const segment = Math.min(Math.floor(easedTourProgress), scrollJourneys.length - 1)
      const phase = easedTourProgress - segment
      pose = poseAlong(scrollJourneys[segment], .48 * phase + .52 * MathUtils.smootherstep(phase, 0, 1))
      response = (1 - Math.sin(Math.PI * phase)) ** 2
      const visibleRoom = Math.round(easedTourProgress)
      if (visibleRoom !== view.current) {
        view.current = visibleRoom
        view.reportRoom?.(visibleRoom)
      }
    } else if (journey) {
      const progress = MathUtils.clamp((now - journey.started) / journey.duration, 0, 1)
      pose = poseAlong(journey, MathUtils.smootherstep(progress, 0, 1))
      if (progress === 1) {
        view.current = journey.room
        journey = undefined
      }
    }

    cameraScroll = noMotion ? 0 : MathUtils.lerp(cameraScroll, scroll, settle)
    easedX = noMotion ? 0 : MathUtils.lerp(easedX, pointerX, settle)
    easedY = noMotion ? 0 : MathUtils.lerp(easedY, pointerY, settle)
    const distance = mode === 'hero' ? 1.19 : .64
    const forward = cameraScroll * distance * response
    const sideways = (easedX * .19 + cameraScroll * .18) * response
    camera.position.copy(pose.at)
    camera.position.x += Math.sin(pose.yaw) * forward + Math.cos(pose.yaw) * sideways
    camera.position.y -= easedY * .09 * response
    camera.position.z += -Math.cos(pose.yaw) * forward + Math.sin(pose.yaw) * sideways
    camera.rotation.set(
      pose.pitch - easedY * .13 * response,
      -(pose.yaw + (easedX * .15 + cameraScroll * .13) * response),
      0,
    )
    const living = floorplan.rooms[0]
    const nearHearth = Math.abs(camera.position.x - living.x) < 3.7 && Math.abs(camera.position.z - living.z) < 3.6
    model.updateFire(noMotion ? 0 : now * .001)
    if (composer) composer.render(seconds)
    else renderer.render(model.scene, camera)
    if (!touched) {
      view.host.dataset.scene = 'live'
      touched = true
    }

    const followingScroll = tourProgress !== undefined && Math.abs((easedTourProgress ?? tourProgress) - tourProgress) > .00065
    if (journey || (tourProgress === undefined && view.current !== requested) || (!noMotion && (
      (!compact && nearHearth) || followingScroll ||
      Math.abs(cameraScroll - scroll) > .001 || Math.abs(easedX - pointerX) > .001 || Math.abs(easedY - pointerY) > .001
    ))) request()
  }

  function request() {
    if (view && !frame && !document.hidden) frame = requestAnimationFrame(draw)
  }

  function trackScroll() {
    if (!view) return
    const { top, height } = view.host.getBoundingClientRect()
    tourProgress = undefined
    if (view.mode === 'tour' && scrollMode.matches) {
      const range = tourScrollRange(view.region.closest<HTMLElement>('.tour')!)
      if (range.distance > 0) tourProgress = scrollJourneys.length * MathUtils.clamp(-range.top / range.distance, 0, 1)
    }
    scroll = compact ? 0 : view.mode === 'hero'
      ? MathUtils.clamp(-top / (height * .85), 0, 1)
      : tourProgress === undefined ? MathUtils.clamp((window.innerHeight * .42 - (top + height * .42)) / height, -.25, .6) : 0
    request()
  }

  function paceWheel(event: WheelEvent) {
    if (!view || easedTourProgress === undefined || !scrollMode.matches || !event.cancelable || event.ctrlKey) return
    if (Math.abs(event.deltaX) > Math.abs(event.deltaY) || !event.deltaY) return
    const { top, distance } = tourScrollRange(view.region.closest<HTMLElement>('.tour')!)
    if (distance <= 0 || top > 1 || top < -distance - 1) return
    clearTimeout(settleWheel)
    const rooms = scrollJourneys.length
    const current = -top / distance * rooms
    const pixels = event.deltaY * (event.deltaMode === 1 ? 18 : event.deltaMode === 2 ? innerHeight : 1)
    if (pixels > 0 && easedTourProgress >= rooms - .015) return
    if (pixels < 0 && easedTourProgress <= .015) return
    const intended = current + pixels / distance * rooms
    const bounded = MathUtils.clamp(intended, Math.max(0, easedTourProgress - .54), Math.min(rooms, easedTourProgress + .54))
    if (Math.abs(intended - bounded) < .001) return
    event.preventDefault()
    if (Math.sign(bounded - current) === Math.sign(pixels)) {
      window.scrollBy({ top: (bounded - current) / rooms * distance, behavior: 'instant' })
      if (Math.abs(intended - current) > .35) {
        const section = view.region.closest<HTMLElement>('.tour')!
        settleWheel = window.setTimeout(() => {
          const currentRange = tourScrollRange(section)
          const stop = Math.round(-currentRange.top / currentRange.distance * rooms)
          if (currentRange.top < 0 && currentRange.top > -currentRange.distance && stop !== Math.round(easedTourProgress ?? 0)) {
            window.scrollTo({ top: window.scrollY + currentRange.top + currentRange.distance * stop / rooms, behavior: 'smooth' })
          }
        }, 300)
      }
    }
  }

  function cancelWheelSettle() {
    clearTimeout(settleWheel)
  }

  const resize = new ResizeObserver(() => {
    if (!view) return
    const { clientWidth: width, clientHeight: height } = view.host
    if (!width || !height) return
    const maxDpr = softwareRendering ? 1 : compact ? 1.5 : 1.75
    const pixelBudget = softwareRendering ? 1_600_000 : compact ? 850_000 : 4_000_000
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr, Math.sqrt(pixelBudget / (width * height))))
    renderer.setSize(width, height, false)
    composer?.setPixelRatio(renderer.getPixelRatio())
    composer?.setSize(width, height)
    camera.aspect = width / height
    const portrait = window.innerWidth < window.innerHeight && matchMedia('(max-width: 700px)').matches
    const horizontalFov = view.mode === 'hero' ? 62 : 54
    const verticalFov = MathUtils.radToDeg(2 * Math.atan(Math.tan(MathUtils.degToRad(horizontalFov / 2)) / camera.aspect))
    camera.fov = portrait ? MathUtils.clamp(verticalFov, 49, 88) : camera.aspect < 1 ? 66 : 51
    camera.updateProjectionMatrix()
    trackScroll()
  })

  function attach(next: View | undefined) {
    if (view) {
      resize.unobserve(view.host)
      delete view.host.dataset.scene
      if (view.mode === 'tour') {
        const shell = view.region.closest<HTMLElement>('.tour-shell')
        shell?.removeEventListener('wheel', paceWheel)
        shell?.removeEventListener('pointerdown', cancelWheelSettle)
        cancelWheelSettle()
      }
    }
    if (frame) cancelAnimationFrame(frame)
    frame = 0
    canvas.remove()
    view = next
    journey = undefined
    tourProgress = undefined
    easedTourProgress = undefined
    tourVelocity = 0
    touched = false
    lastTime = 0
    pointerX = pointerY = easedX = easedY = cameraScroll = 0
    if (!next) return
    next.current = next.requested
    next.host.append(canvas)
    if (next.mode === 'tour') {
      const shell = next.region.closest<HTMLElement>('.tour-shell')
      shell?.addEventListener('wheel', paceWheel, { passive: false })
      shell?.addEventListener('pointerdown', cancelWheelSettle)
    }
    resize.observe(next.host)
    trackScroll()
  }

  function move(x: number, y: number) {
    pointerX = x
    pointerY = y
    request()
  }

  function lost(event: Event) {
    event.preventDefault()
    onContextLost()
  }

  preference.addEventListener('change', trackScroll)
  scrollMode.addEventListener('change', trackScroll)
  canvas.addEventListener('webglcontextlost', lost)
  if (!compact) window.addEventListener('scroll', trackScroll, { passive: true })
  document.addEventListener('visibilitychange', request)

  function dispose() {
    attach(undefined)
    resize.disconnect()
    preference.removeEventListener('change', trackScroll)
    scrollMode.removeEventListener('change', trackScroll)
    canvas.removeEventListener('webglcontextlost', lost)
    window.removeEventListener('scroll', trackScroll)
    document.removeEventListener('visibilitychange', request)
    model.dispose()
    irradiance?.dispose()
    reflections.dispose()
    indoorReflections?.dispose()
    bloom?.dispose()
    output?.dispose()
    composer?.dispose()
    renderer.dispose()
  }

  return { attach, request, move, dispose }
}

function markSceneUnavailable() {
  unsupported = true
  runtime?.dispose()
  runtime = undefined
  for (const view of views) view.host.dataset.scene = 'failed'
}

function chooseViewport() {
  const next = [...views].reduce<View | undefined>((best, view) => view.ratio >= .06 && (!best || view.ratio > best.ratio) ? view : best, undefined)
  if (next !== active) {
    active = next
    runtime?.attach(next)
  }
  if (!next || runtime || loading || unsupported) return

  loading = true
  createRuntime(markSceneUnavailable).then((ready) => {
    if (!views.size) {
      ready.dispose()
      return
    }
    runtime = ready
    ready.attach(active)
  }).catch(markSceneUnavailable).finally(() => {
    loading = false
  })
}

export function registerViewport(host: HTMLDivElement, mode: View['mode'], room: number, reportRoom?: View['reportRoom']) {
  const region = host.closest<HTMLElement>(mode === 'hero' ? '.hero' : '.tour-stage') ?? host
  const view: View = { host, region, mode, ratio: 0, current: room, requested: room, reportRoom }
  views.add(view)
  if (unsupported) host.dataset.scene = 'failed'
  const observer = new IntersectionObserver(([entry]) => {
    view.ratio = entry.intersectionRatio
    chooseViewport()
  }, { threshold: [0, .06, .25, .55, .8, 1] })
  observer.observe(host)

  function move(event: PointerEvent) {
    if (active !== view || event.pointerType !== 'mouse') return
    const bounds = view.region.getBoundingClientRect()
    runtime?.move(
      MathUtils.clamp(2 * (event.clientX - bounds.left) / bounds.width - 1, -1, 1),
      MathUtils.clamp(2 * (event.clientY - bounds.top) / bounds.height - 1, -1, 1),
    )
  }

  function leave() {
    if (active === view) runtime?.move(0, 0)
  }

  region.addEventListener('pointermove', move, { passive: true })
  region.addEventListener('pointerleave', leave)

  return {
    select(next: number) {
      view.requested = next
      if (active === view) runtime?.request()
    },
    dispose() {
      observer.disconnect()
      region.removeEventListener('pointermove', move)
      region.removeEventListener('pointerleave', leave)
      views.delete(view)
      chooseViewport()
      if (!views.size) {
        runtime?.dispose()
        runtime = undefined
      }
    },
  }
}

