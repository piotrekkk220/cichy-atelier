import {
  InstancedMesh,
  Texture,
  EquirectangularReflectionMapping,
  AgXToneMapping,
  CurvePath,
  LineCurve3,
  MathUtils,
  PCFShadowMap,
  PerspectiveCamera,
  PMREMGenerator,
  QuadraticBezierCurve3,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { applyRoomIrradiance, loadRoomIrradiance } from './irradiance';
import { loadFurnishings } from './houseplants';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { terracePlanting } from './woodland';
import { breeze } from './woodland-light';
import { makeHouse } from './model';
import { floorplan, roomPoint } from './layout';
import { compactSceneQuery, tourScrollQuery, tourScrollRange } from '../hooks/tour-scroll';

type View = {
  host: HTMLDivElement;
  region: HTMLElement;
  requested: number;
  current: number;
  time: number;
  yaw: number;
  pitch: number;
  zoom: number;
  reportRoom?: (room: number) => void;
};

type Pose = { at: Vector3; yaw: number; pitch: number };
type Journey = {
  path: CurvePath<Vector3>;
  from: Pose;
  to: Pose;
  room: number;
  started: number;
  duration: number;
  hallYaw: number;
};

function roomPose(room: number): Pose {
  const views = [
    { offset: -0.91, yaw: 0.12, pitch: -0.079 },
    { offset: 0.67, yaw: 0.005, pitch: -0.122 },
    { offset: 0.38, yaw: -0.127, pitch: -0.174 },
    { offset: -0.48, yaw: 0.18, pitch: -0.122 },
  ];
  const view = views[room];
  return {
    at: roomPoint(room, view.offset, 1.54, [2.54, 2.84, 2.89, 2.51][room]),
    yaw: view.yaw + floorplan.rooms[room].turn * Math.PI,
    pitch: view.pitch,
  };
}

function route(a: Pose, b: Pose, startRoom: number, endRoom: number) {
  const from = floorplan.rooms[startRoom];
  const to = floorplan.rooms[endRoom];
  const points = [
    a.at,
    roomPoint(startRoom, 0, a.at.y, floorplan.front - 0.18),
    new Vector3(from.x, a.at.y, 0),
    new Vector3(to.x, b.at.y, 0),
    roomPoint(endRoom, 0, b.at.y, floorplan.front - 0.18),
    b.at,
  ].filter((point, index, list) => index === 0 || !point.equals(list[index - 1]));
  const path = new CurvePath<Vector3>();
  let head = points[0];
  for (let i = 1; i < points.length - 1; i++) {
    const point = points[i];
    const arrive = point
      .clone()
      .lerp(points[i - 1], 0.36)
      .sub(point)
      .clampLength(0, 0.77)
      .add(point);
    const leave = point
      .clone()
      .lerp(points[i + 1], 0.36)
      .sub(point)
      .clampLength(0, 0.77)
      .add(point);
    path.add(new LineCurve3(head, arrive));
    path.add(new QuadraticBezierCurve3(arrive, point, leave));
    head = leave;
  }
  path.add(new LineCurve3(head, b.at));
  return path;
}

function blendHeading(from: number, to: number, amount: number) {
  const arc = Math.atan2(Math.sin(to - from), Math.cos(to - from));
  return from + amount * arc;
}

function poseAlong(journey: Journey, t: number): Pose {
  const turnToHall = MathUtils.smootherstep(t, 0.015, 0.35);
  const turnToRoom = MathUtils.smootherstep(t, 0.62, 0.99);
  const yaw = blendHeading(
    blendHeading(journey.from.yaw, journey.hallYaw, turnToHall),
    journey.to.yaw,
    turnToRoom,
  );
  return {
    at: journey.path.getPointAt(t),
    yaw,
    pitch: MathUtils.lerp(
      -0.022,
      MathUtils.lerp(journey.from.pitch, journey.to.pitch, t),
      Math.abs(2 * t - 1),
    ),
  };
}

function makeJourney(current: number, requested: number, now: number): Journey {
  const from = roomPose(current);
  const to = roomPose(requested);
  const path = route(from, to, current, requested);
  const dx = floorplan.rooms[requested].x - floorplan.rooms[current].x;
  const dz = floorplan.rooms[requested].z - floorplan.rooms[current].z;
  const hallYaw = dx ? (Math.sign(dx) * Math.PI) / 2 : dz > 0 ? Math.PI : 0;
  return { path, from, to, room: requested, started: now, duration: 2450 + 155 * path.getLength(), hallYaw };
}

const scrollJourneys = [0, 1, 2].map((room) => makeJourney(room, room + 1, 0));
const MAX_SCROLL_SPEED = 1.65;

async function createRuntime(onContextLost: () => void, initialRoom: number, preferGallery?: () => void) {
  const compact = matchMedia(compactSceneQuery).matches;
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  const context = canvas.getContext('webgl2', {
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  });
  if (!context) throw new Error('WebGL 2 unavailable');
  const rendererInfo = context.getExtension('WEBGL_debug_renderer_info');
  const adapter = rendererInfo ? String(context.getParameter(rendererInfo.UNMASKED_RENDERER_WEBGL)) : '';
  const softwareRendering = /swiftshader|llvmpipe|basic render|software/i.test(adapter);
  if (softwareRendering && preferGallery) {
    context.getExtension('WEBGL_lose_context')?.loseContext();
    preferGallery();
    return;
  }
  const renderer = new WebGLRenderer({ canvas, context });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.toneMapping = AgXToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = SRGBColorSpace;
  const desktop = !compact && window.matchMedia('(min-width: 1000px) and (pointer: fine)').matches;
  const extendedEffects = desktop && !softwareRendering && !!context.getExtension('EXT_color_buffer_float');
  const camera = new PerspectiveCamera(50, 1, 0.075, 72);
  camera.rotation.order = 'YXZ';
  const panoramaSize = Math.min(
    renderer.capabilities.maxTextureSize,
    compact ? 2048 : devicePixelRatio > 1 || innerWidth > 1500 ? 6144 : 4096,
  );
  const compressed =
    compact && !softwareRendering
      ? await import('three/addons/loaders/KTX2Loader.js')
          .then(({ KTX2Loader }) =>
            new KTX2Loader()
              .setTranscoderPath(import.meta.env.BASE_URL + 'basis/')
              .setWorkerLimit(1)
              .detectSupport(renderer),
          )
          .catch(() => undefined)
      : undefined;
  const [model, environment, addFurnishings, irradiance] = await Promise.all([
    makeHouse(panoramaSize, compact, compressed).finally(() => compressed?.dispose()),
    new HDRLoader().loadAsync(`${import.meta.env.BASE_URL}materials/forest-light.hdr`),
    loadFurnishings(),
    compact ? undefined : loadRoomIrradiance(),
  ]).catch((error: unknown) => {
    renderer.dispose();
    renderer.forceContextLoss();
    throw error;
  });
  if (!compact) addFurnishings(model.scene);
  const strength = { value: 1 };
  if (irradiance) applyRoomIrradiance(model.scene, irradiance, strength);
  let time = -1;
  const detailed = new Set([0]);
  environment.mapping = EquirectangularReflectionMapping;
  const pmrem = new PMREMGenerator(renderer);
  const reflections = pmrem.fromEquirectangular(environment);
  environment.dispose();
  const probe = new RoomEnvironment();
  const indoorReflections = pmrem.fromScene(probe, 0.045, 0.1, 30, { size: compact ? 64 : 128 });
  probe.dispose();
  pmrem.dispose();
  model.glass.envMap = indoorReflections.texture;
  model.scene.environment = reflections.texture;
  model.scene.environmentRotation.y = 0.98;
  model.scene.environmentIntensity = 0.34;

  model.scene.updateMatrixWorld(true);
  model.scene.matrixWorldAutoUpdate = false;
  if (compact) {
    model.selectRoom(initialRoom, addFurnishings);
    if (context.getExtension('KHR_parallel_shader_compile')) {
      await renderer.compileAsync(model.scene, camera);
    }
  }

  const composer = extendedEffects ? new EffectComposer(renderer) : undefined;
  const renderPass = composer ? new RenderPass(model.scene, camera) : undefined;
  const bloom = composer ? new UnrealBloomPass(new Vector2(1, 1), 0.042, 0.21, 1.75) : undefined;
  const output = composer ? new OutputPass() : undefined;
  if (composer && renderPass && bloom && output) {
    const supported = context.getInternalformatParameter(
      context.RENDERBUFFER,
      context.RGBA16F,
      context.SAMPLES,
    ) as Int32Array;
    const samples = Array.from(supported).find((count) => count <= 4) ?? 0;
    composer.renderTarget1.samples = samples;
    composer.renderTarget2.samples = samples;
    composer.addPass(renderPass);
    composer.addPass(bloom);
    composer.addPass(output);
  }

  let view: View | undefined;
  let journey: Journey | undefined;
  let frame = 0;
  let touched = false;
  let lastTime = 0;
  let nativeRatio = 1;
  let slowFrames = 0;
  let movingRatio = 1;
  let dragging = false;
  let settleTimer = 0;
  const details: import('three').Group[] = [];
  let scroll = 0;
  let cameraScroll = 0;
  let pointerX = 0;
  let pointerY = 0;
  let easedX = 0;
  let easedY = 0;
  let tourProgress: number | undefined;
  let easedTourProgress: number | undefined;
  let tourVelocity = 0;
  const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const scrollMode = window.matchMedia(tourScrollQuery);

  function draw(now: number) {
    frame = 0;
    if (!view || document.hidden) return;
    if (compact && lastTime && now - lastTime < 30) {
      request();
      return;
    }
    const noMotion = preference.matches;
    const seconds = Math.min(0.32, (now - lastTime) * 0.001) || 0.016;
    lastTime = now;
    const settle = 1 - Math.exp(-seconds * 6.5);
    if (compact) {
      view.current = view.requested;
      if (model.selectRoom(view.current, addFurnishings)) {
        renderer.shadowMap.needsUpdate = true;
        time = -1;
      }
    }
    const { current, requested } = view;
    if (!compact && current && !detailed.has(current)) {
      detailed.add(current);
      import('./objects')
        .then((module) => (disposed ? undefined : module.loadDetail(model.scene, current)))
        .then((detail) => {
          if (detail) details.push(detail);
          renderer.shadowMap.needsUpdate = true;
          request();
        })
        .catch(() => detailed.delete(current));
    }
    if (time !== view.time) {
      time =
        time < 0 || compact || softwareRendering || noMotion
          ? view.time
          : MathUtils.lerp(time, view.time, settle);
      if (Math.abs(time - view.time) < 0.003) time = view.time;
      const late = Math.max(0, time - 1);
      strength.value = 1 - late * 0.85;
      model.daylight(time);
      renderer.toneMappingExposure = 1.05 - late * 0.28;
      renderer.shadowMap.needsUpdate = true;
    }
    breeze.value = noMotion ? 0 : now * 0.0014;
    if (noMotion || compact) {
      view.current = requested;
      journey = undefined;
    } else if (tourProgress !== undefined) {
      journey = undefined;
    } else if (!journey && current !== requested) {
      journey = makeJourney(current, requested, now);
    }

    let pose = roomPose(view.current);
    let response = journey ? 0 : 1;
    if (tourProgress !== undefined && !noMotion) {
      // On software adapters a single frame can take longer than the easing interval.
      const position = softwareRendering ? tourProgress : (easedTourProgress ?? tourProgress);
      const remaining = tourProgress - position;
      const desired = MathUtils.clamp(remaining * 5, -MAX_SCROLL_SPEED, MAX_SCROLL_SPEED);
      const acceleration = 6 * seconds;
      tourVelocity =
        Math.sign(remaining) *
        Math.min(Math.abs(desired), Math.max(0, Math.sign(remaining) * tourVelocity) + acceleration);
      const step = tourVelocity * seconds;
      if (Math.abs(remaining) < 0.00065 || (step * remaining > 0 && Math.abs(step) >= Math.abs(remaining))) {
        easedTourProgress = tourProgress;
        tourVelocity = 0;
      } else {
        easedTourProgress = MathUtils.clamp(position + step, 0, scrollJourneys.length);
      }

      const segment = Math.min(Math.floor(easedTourProgress), scrollJourneys.length - 1);
      const phase = easedTourProgress - segment;
      pose = poseAlong(scrollJourneys[segment], 0.48 * phase + 0.52 * MathUtils.smootherstep(phase, 0, 1));
      response = (1 - Math.sin(Math.PI * phase)) ** 2;
      const visibleRoom = Math.round(easedTourProgress);
      if (visibleRoom !== view.current) {
        view.current = visibleRoom;
        view.reportRoom?.(visibleRoom);
      }
    } else if (journey) {
      const progress = MathUtils.clamp((now - journey.started) / journey.duration, 0, 1);
      pose = poseAlong(journey, MathUtils.smootherstep(progress, 0, 1));
      if (progress === 1) {
        view.current = journey.room;
        journey = undefined;
      }
    }

    cameraScroll = noMotion ? 0 : MathUtils.lerp(cameraScroll, scroll, settle);
    easedX = noMotion ? 0 : MathUtils.lerp(easedX, pointerX, settle);
    easedY = noMotion ? 0 : MathUtils.lerp(easedY, pointerY, settle);
    const forward = cameraScroll * 0.64 * response;
    const sideways = (easedX * 0.19 + cameraScroll * 0.18) * response;
    view.host.classList.toggle('in-hall', Math.abs(pose.at.z) < floorplan.rooms[2].z - floorplan.front);
    camera.position.copy(pose.at);
    camera.position.x += Math.sin(pose.yaw) * forward + Math.cos(pose.yaw) * sideways;
    camera.position.y -= easedY * 0.09 * response;
    camera.position.z += -Math.cos(pose.yaw) * forward + Math.sin(pose.yaw) * sideways;
    camera.rotation.set(
      pose.pitch + (view.pitch - easedY * 0.13) * response,
      -(pose.yaw + (view.yaw + easedX * 0.15 + cameraScroll * 0.13) * response),
      0,
    );
    if (camera.zoom !== view.zoom) {
      camera.zoom = view.zoom;
      camera.updateProjectionMatrix();
    }
    const living = floorplan.rooms[0];
    const nearHearth =
      Math.abs(camera.position.x - living.x) < 3.7 && Math.abs(camera.position.z - living.z) < 3.6;
    model.updateFire(noMotion ? 0 : now * 0.001);
    for (const detail of details) detail.visible = detail.position.distanceToSquared(camera.position) < 70;
    if (!softwareRendering && !noMotion) {
      const moving =
        journey ||
        time !== view.time ||
        Math.abs((easedTourProgress ?? 0) - (tourProgress ?? 0)) > 0.00065 ||
        Math.abs(easedX - pointerX) > 0.001 ||
        Math.abs(easedY - pointerY) > 0.001 ||
        Math.abs(cameraScroll - scroll) > 0.001;
      if (moving && seconds < 0.18) {
        slowFrames += seconds > (compact ? 0.045 : 0.026) ? 1 : -1;
        if (slowFrames >= 10 || slowFrames <= -80) {
          movingRatio = MathUtils.clamp(movingRatio + (slowFrames > 0 ? -0.14 : 0.07), 0.68, 1);
          slowFrames = 0;
        }
      }
      const ratio = nativeRatio * (dragging ? 0.62 : moving ? movingRatio : 1);
      if (Math.abs(renderer.getPixelRatio() - ratio) > 0.001) {
        renderer.setPixelRatio(ratio);
        composer?.setPixelRatio(ratio);
      }
    }
    if (composer) composer.render(seconds);
    else renderer.render(model.scene, camera);
    if (!touched) {
      view.host.dataset.scene = 'live';
      touched = true;
    }

    const followingScroll =
      tourProgress !== undefined && Math.abs((easedTourProgress ?? tourProgress) - tourProgress) > 0.00065;
    if (
      time !== view.time ||
      journey ||
      (tourProgress === undefined && view.current !== requested) ||
      (!noMotion &&
        ((!compact && !softwareRendering && nearHearth) ||
          followingScroll ||
          Math.abs(cameraScroll - scroll) > 0.001 ||
          Math.abs(easedX - pointerX) > 0.001 ||
          Math.abs(easedY - pointerY) > 0.001))
    )
      request();
  }

  let disposed = false;
  terracePlanting(compact)
    .then((forest) => {
      if (disposed) {
        forest.traverse((node) => {
          if (node instanceof InstancedMesh) {
            node.dispose();
            node.geometry.dispose();
            for (const value of Object.values(node.material)) if (value instanceof Texture) value.dispose();
            node.material.dispose();
          }
        });
        return;
      }
      model.scene.add(forest);
      forest.updateMatrixWorld(true);
      request();
    })
    .catch((error) => console.warn('Terrace plants unavailable', error));

  function request() {
    if (view && !frame && !document.hidden) frame = requestAnimationFrame(draw);
  }

  function trackScroll() {
    if (!view) return;
    const { top, height } = view.host.getBoundingClientRect();
    tourProgress = undefined;
    if (!compact && scrollMode.matches) {
      const range = tourScrollRange(view.region.closest<HTMLElement>('.tour')!);
      if (range.distance > 0)
        tourProgress = scrollJourneys.length * MathUtils.clamp(-range.top / range.distance, 0, 1);
    }
    scroll =
      compact || tourProgress !== undefined
        ? 0
        : MathUtils.clamp((window.innerHeight * 0.42 - (top + height * 0.42)) / height, -0.25, 0.6);
    request();
  }

  const resize = new ResizeObserver(() => {
    if (!view) return;
    const { clientWidth: width, clientHeight: height } = view.host;
    if (!width || !height) return;
    const maxDpr = softwareRendering ? 1 : compact ? 1.5 : 1.75;
    const pixelBudget = softwareRendering ? 980_000 : compact ? 500_000 : 4_000_000;
    nativeRatio = Math.min(window.devicePixelRatio || 1, maxDpr, Math.sqrt(pixelBudget / (width * height)));
    renderer.setPixelRatio(nativeRatio);
    renderer.setSize(width, height, false);
    composer?.setPixelRatio(renderer.getPixelRatio());
    composer?.setSize(width, height);
    camera.aspect = width / height;
    const portrait = window.innerWidth < window.innerHeight && matchMedia('(max-width: 700px)').matches;
    const horizontalFov = 54;
    const verticalFov = MathUtils.radToDeg(
      2 * Math.atan(Math.tan(MathUtils.degToRad(horizontalFov / 2)) / camera.aspect),
    );
    camera.fov = portrait ? MathUtils.clamp(verticalFov, 49, 88) : camera.aspect < 1 ? 66 : 51;
    camera.updateProjectionMatrix();
    trackScroll();
  });

  function attach(next: View | undefined) {
    if (view) {
      resize.unobserve(view.host);
      delete view.host.dataset.scene;
    }
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    canvas.remove();
    view = next;
    journey = undefined;
    tourProgress = undefined;
    easedTourProgress = undefined;
    tourVelocity = 0;
    touched = false;
    lastTime = 0;
    pointerX = pointerY = easedX = easedY = cameraScroll = 0;
    if (!next) return;
    next.current = next.requested;
    next.host.append(canvas);
    next.host.dataset.render = softwareRendering ? 'software' : 'hardware';
    resize.observe(next.host);
    trackScroll();
  }

  function adjustLook() {
    if (compact) {
      dragging = true;
      clearTimeout(settleTimer);
      settleTimer = window.setTimeout(() => {
        dragging = false;
        request();
      }, 180);
    }
    request();
  }

  function move(x: number, y: number) {
    pointerX = x;
    pointerY = y;
    request();
  }

  function lost(event: Event) {
    event.preventDefault();
    onContextLost();
  }

  preference.addEventListener('change', trackScroll);
  scrollMode.addEventListener('change', trackScroll);
  canvas.addEventListener('webglcontextlost', lost);
  if (!compact) window.addEventListener('scroll', trackScroll, { passive: true });
  document.addEventListener('visibilitychange', request);

  function dispose() {
    disposed = true;
    clearTimeout(settleTimer);
    attach(undefined);
    resize.disconnect();
    preference.removeEventListener('change', trackScroll);
    scrollMode.removeEventListener('change', trackScroll);
    canvas.removeEventListener('webglcontextlost', lost);
    window.removeEventListener('scroll', trackScroll);
    document.removeEventListener('visibilitychange', request);
    model.dispose();
    irradiance?.dispose();
    reflections.dispose();
    indoorReflections?.dispose();
    bloom?.dispose();
    output?.dispose();
    composer?.dispose();
    renderer.dispose();
    if (compact) renderer.forceContextLoss();
  }

  return { attach, request, adjustLook, move, dispose };
}

export function registerViewport(
  host: HTMLDivElement,
  room: number,
  reportRoom?: View['reportRoom'],
  preferGallery?: () => void,
) {
  const region = host.closest<HTMLElement>('.tour-stage') ?? host;
  const view: View = {
    time: 1,
    yaw: 0,
    pitch: 0,
    zoom: 1,
    host,
    region,
    current: room,
    requested: room,
    reportRoom,
  };
  let runtime: Awaited<ReturnType<typeof createRuntime>> | undefined;
  let disposed = false;
  let visible = false;

  const observer = new IntersectionObserver(
    ([entry]) => {
      const next = entry.intersectionRatio >= 0.06;
      if (visible === next) return;
      visible = next;
      runtime?.attach(visible ? view : undefined);
    },
    { threshold: 0.06 },
  );
  observer.observe(host);

  function unavailable() {
    observer.disconnect();
    runtime?.dispose();
    runtime = undefined;
    if (!disposed) host.dataset.scene = 'failed';
  }

  createRuntime(unavailable, room, preferGallery)
    .then((ready) => {
      if (!ready) return;
      if (disposed) return ready.dispose();
      runtime = ready;
      if (visible) ready.attach(view);
    })
    .catch(unavailable);

  function move(event: PointerEvent) {
    if (
      matchMedia('(pointer:coarse)').matches ||
      host.dataset.render === 'software' ||
      !visible ||
      event.pointerType !== 'mouse'
    )
      return;
    const bounds = view.region.getBoundingClientRect();
    runtime?.move(
      MathUtils.clamp((2 * (event.clientX - bounds.left)) / bounds.width - 1, -1, 1),
      MathUtils.clamp((2 * (event.clientY - bounds.top)) / bounds.height - 1, -1, 1),
    );
  }

  function leave() {
    if (visible) runtime?.move(0, 0);
  }

  region.addEventListener('pointermove', move, { passive: true });
  region.addEventListener('pointerleave', leave);

  return {
    lighting(value: number) {
      view.time = value;
      runtime?.request();
    },
    look(dx: number, dy: number, zoom: number) {
      if (view.yaw === dx && view.pitch === dy && view.zoom === zoom) return;
      view.yaw = MathUtils.clamp(dx, -1.15, 1.15);
      view.pitch = MathUtils.clamp(dy, -0.6, 0.48);
      view.zoom = zoom;
      runtime?.adjustLook();
    },
    select(next: number) {
      view.requested = next;
      if (visible) runtime?.request();
    },
    dispose() {
      observer.disconnect();
      region.removeEventListener('pointermove', move);
      region.removeEventListener('pointerleave', leave);
      disposed = true;
      runtime?.dispose();
    },
  };
}
