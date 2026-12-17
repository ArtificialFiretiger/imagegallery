import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildGalleryScene, type BuiltGallery } from '../three/galleryBuilder';
import type {
  ArtworkSlot,
  CameraMode,
  GalleryPreset,
  LightingEnvironment,
  RecordedTour,
  TourKeyframe,
} from '../types/gallery';

interface GalleryViewportProps {
  preset: GalleryPreset;
  lightingEnv: LightingEnvironment;
  slots: ArtworkSlot[];
  activeSlotIndex: number;
  cameraMode: CameraMode;
  autoTour: boolean;
  isRecordingTour: boolean;
  isPlayingRecordedTour: boolean;
  recordedTour: RecordedTour | null;
  glideTrigger: { slotIndex: number; seq: number } | null;
  resetTrigger: number;
  touchMoveRef?: React.MutableRefObject<{ x: number; y: number }>;
  onSelectArtwork: (slotIndex: number) => void;
  onReachArtwork?: (slotIndex: number) => void;
  onUserMove?: () => void;
  onTourRecorded?: (tour: RecordedTour) => void;
  onRecordingProgress?: (elapsedMs: number) => void;
  onPlaybackProgress?: (elapsedMs: number) => void;
  onPlaybackEnded?: () => void;
}

const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _move = new THREE.Vector3();
const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _currentLook = new THREE.Vector3();
const _euler = new THREE.Euler(0, 0, 0, 'YXZ');
const _mouse = new THREE.Vector2();
const _colorA = new THREE.Color();
const _colorB = new THREE.Color();

function resolveCollision(
  pos: THREE.Vector3,
  preset: GalleryPreset,
  playerRadius = 0.55
) {
  if (preset.bounds.radius) {
    const maxR = preset.bounds.radius - playerRadius;
    const distSq = pos.x * pos.x + pos.z * pos.z;
    if (distSq > maxR * maxR) {
      const dist = Math.sqrt(distSq);
      pos.x = (pos.x / dist) * maxR;
      pos.z = (pos.z / dist) * maxR;
    }
  } else {
    pos.x = THREE.MathUtils.clamp(
      pos.x,
      preset.bounds.minX + playerRadius,
      preset.bounds.maxX - playerRadius
    );
    pos.z = THREE.MathUtils.clamp(
      pos.z,
      preset.bounds.minZ + playerRadius,
      preset.bounds.maxZ - playerRadius
    );
  }

  for (const box of preset.obstacles) {
    const minX = box.minX - playerRadius;
    const maxX = box.maxX + playerRadius;
    const minZ = box.minZ - playerRadius;
    const maxZ = box.maxZ + playerRadius;

    if (pos.x > minX && pos.x < maxX && pos.z > minZ && pos.z < maxZ) {
      const dLeft = pos.x - minX;
      const dRight = maxX - pos.x;
      const dTop = pos.z - minZ;
      const dBottom = maxZ - pos.z;
      const minD = Math.min(dLeft, dRight, dTop, dBottom);

      if (minD === dLeft) pos.x = minX;
      else if (minD === dRight) pos.x = maxX;
      else if (minD === dTop) pos.z = minZ;
      else pos.z = maxZ;
    }
  }
}

export default function GalleryViewport({
  preset,
  lightingEnv,
  slots,
  activeSlotIndex,
  cameraMode,
  autoTour,
  isRecordingTour,
  isPlayingRecordedTour,
  recordedTour,
  glideTrigger,
  resetTrigger,
  touchMoveRef,
  onSelectArtwork,
  onReachArtwork,
  onUserMove,
  onTourRecorded,
  onRecordingProgress,
  onPlaybackProgress,
  onPlaybackEnded,
}: GalleryViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  // Refs synced to props so WebGL lifecycle never tears down on UI state changes
  const presetRef = useRef(preset);
  const lightingEnvRef = useRef(lightingEnv);
  const slotsRef = useRef(slots);
  const cameraModeRef = useRef(cameraMode);
  const autoTourRef = useRef(autoTour);
  const isRecordingTourRef = useRef(isRecordingTour);
  const isPlayingRecordedTourRef = useRef(isPlayingRecordedTour);
  const recordedTourRef = useRef(recordedTour);
  const activeSlotRef = useRef(activeSlotIndex);
  const touchMovePropRef = useRef(touchMoveRef);
  touchMovePropRef.current = touchMoveRef;
  const callbacksRef = useRef({
    onSelectArtwork,
    onReachArtwork,
    onUserMove,
    onTourRecorded,
    onRecordingProgress,
    onPlaybackProgress,
    onPlaybackEnded,
  });

  presetRef.current = preset;
  lightingEnvRef.current = lightingEnv;
  slotsRef.current = slots;
  cameraModeRef.current = cameraMode;
  autoTourRef.current = autoTour;
  isRecordingTourRef.current = isRecordingTour;
  isPlayingRecordedTourRef.current = isPlayingRecordedTour;
  recordedTourRef.current = recordedTour;
  activeSlotRef.current = activeSlotIndex;
  callbacksRef.current = {
    onSelectArtwork,
    onReachArtwork,
    onUserMove,
    onTourRecorded,
    onRecordingProgress,
    onPlaybackProgress,
    onPlaybackEnded,
  };

  // Scene control handles exposed via refs for prop-driven transitions
  const sceneHandlesRef = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    hemi: THREE.HemisphereLight;
    keyLight: THREE.DirectionalLight;
    fillLight: THREE.DirectionalLight;
    interiorLight: THREE.PointLight;
    built: BuiltGallery | null;
    maxAnisotropy: number;
    applyLightingAndBackdrop: (
      p: GalleryPreset,
      env: LightingEnvironment,
      builtOverride?: BuiltGallery | null
    ) => void;
    setGlideToSlot: (slotIdx: number) => void;
    setSpawnCamera: (p: GalleryPreset) => void;
    setOverviewCamera: (p: GalleryPreset) => void;
    updateCeilingVisibility: (show: boolean) => void;
    startRecording: () => void;
    stopRecording: () => void;
    startPlayback: () => void;
    stopPlayback: () => void;
  } | null>(null);

  // Initialize Three.js WebGLRenderer & Scene once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = lightingEnvRef.current.exposure;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.cursor = 'grab';
    renderer.domElement.style.touchAction = 'none';
    container.style.touchAction = 'none';
    container.appendChild(renderer.domElement);

    const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 1);

    const scene = new THREE.Scene();
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = lightingEnvRef.current.environmentIntensity;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      60,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      140
    );

    // 3-Point Architectural Lighting Rig (<= 1 shadow caster for crisp gallery performance)
    const hemi = new THREE.HemisphereLight('#f8fafc', '#d6d3d1', 1.1);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#fff8ed', 1.8);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 55;
    keyLight.shadow.camera.left = -24;
    keyLight.shadow.camera.right = 24;
    keyLight.shadow.camera.top = 24;
    keyLight.shadow.camera.bottom = -24;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);
    scene.add(keyLight.target);

    const fillLight = new THREE.DirectionalLight('#dbeafe', 0.3);
    fillLight.position.set(-10, 9, -8);
    scene.add(fillLight);

    const interiorLight = new THREE.PointLight('#fff3df', 0.25, 42, 1.2);
    interiorLight.position.set(0, 4.2, 0);
    scene.add(interiorLight);

    // Camera state
    let yaw = 0;
    let pitch = 0;
    let targetYaw = 0;
    let targetPitch = 0;
    const velocity = new THREE.Vector3();
    let isGliding = false;
    const glideDest = new THREE.Vector3();
    let glideYaw = 0;
    let glidePitch = 0;
    let tourTimer = 0;
    let tourIndex = 0;

    // Recorded Tour Capture & Playback State
    let isRecordingLocal = false;
    let recordStartTime = 0;
    let lastSampleTime = 0;
    let lastRecordUiTime = 0;
    let recordedFrames: TourKeyframe[] = [];

    let isPlayingLocal = false;
    let playbackTimeMs = 0;
    let playbackCursor = 0;
    let lastPlaybackUiTime = 0;
    let lastPlaybackCeilingShow: boolean | null = null;

    const applyLightingAndBackdrop = (
      p: GalleryPreset,
      env: LightingEnvironment,
      builtOverride?: BuiltGallery | null
    ) => {
      renderer.toneMappingExposure = env.exposure;
      scene.environmentIntensity = env.environmentIntensity;

      const tintScale = p.lighting.isDark && !env.isDarkMood ? 0.3 : 1;
      const weight = THREE.MathUtils.clamp(env.skyTintWeight * tintScale, 0, 1);

      _colorA.set(p.palette.background);
      _colorB.set(env.skyTint);
      _colorA.lerp(_colorB, weight);
      scene.background = _colorA.clone();

      _colorA.set(p.palette.fogColor);
      _colorA.lerp(_colorB, weight);
      scene.fog = new THREE.FogExp2(
        _colorA.getHex(),
        p.palette.fogDensity * env.fogDensityMultiplier
      );

      const darkRoomHemiScale = p.lighting.isDark && !env.isDarkMood ? 0.78 : 1;
      const darkRoomKeyScale = p.lighting.isDark && !env.isDarkMood ? 0.9 : 1;

      hemi.color.set(env.hemiSky);
      hemi.groundColor.set(env.hemiGround);
      hemi.intensity = env.hemiIntensity * darkRoomHemiScale;

      keyLight.color.set(env.keyColor);
      keyLight.intensity = env.keyIntensity * darkRoomKeyScale;
      keyLight.position.set(...env.keyPosition);

      fillLight.color.set(env.fillColor);
      fillLight.intensity = env.fillIntensity;

      interiorLight.color.set(env.interiorGlowColor);
      interiorLight.intensity = env.interiorGlowIntensity;

      const targetBuilt = builtOverride ?? sceneHandlesRef.current?.built;
      if (targetBuilt) {
        targetBuilt.root.traverse((obj) => {
          if (!obj.userData.isSkylight && !obj.userData.isLampGlow) return;
          const mat = (obj as THREE.Mesh).material;
          if (mat instanceof THREE.MeshStandardMaterial) {
            mat.emissiveIntensity = obj.userData.isSkylight
              ? env.skylightEmissive
              : env.lampEmissive;
          }
        });
      }
    };

    const setSpawnCamera = (p: GalleryPreset) => {
      camera.position.set(...p.spawn.position);
      _targetLook.set(...p.spawn.lookAt);
      camera.lookAt(_targetLook);
      _euler.setFromQuaternion(camera.quaternion, 'YXZ');
      yaw = targetYaw = _euler.y;
      pitch = targetPitch = _euler.x;
      isGliding = false;
      velocity.set(0, 0, 0);
    };

    const setGlideToSlot = (slotIdx: number) => {
      const p = presetRef.current;
      const placement = p.placements.find((pl) => pl.slotIndex === slotIdx);
      if (!placement) return;
      const artScale = placement.scale ?? 1;
      const dist = placement.viewDistance ?? 2.0 + artScale * 1.25;
      const nx = Math.sin(placement.rotationY);
      const nz = Math.cos(placement.rotationY);

      glideDest.set(
        placement.position[0] + nx * dist,
        1.72,
        placement.position[2] + nz * dist
      );
      resolveCollision(glideDest, p, 0.5);

      _targetPos.copy(glideDest);
      _targetLook.set(placement.position[0], placement.position[1] - 0.05, placement.position[2]);
      const lookMat = new THREE.Matrix4().lookAt(_targetPos, _targetLook, camera.up);
      _euler.setFromRotationMatrix(lookMat, 'YXZ');
      glideYaw = _euler.y;
      glidePitch = _euler.x;
      isGliding = true;
      tourIndex = slotIdx;
    };

    const setOverviewCamera = (p: GalleryPreset) => {
      const span = Math.max(p.dimensions.width, p.dimensions.depth);
      glideDest.set(0, span * 0.68, span * 0.62);
      _targetLook.set(0, 1.0, 0);
      const lookMat = new THREE.Matrix4().lookAt(glideDest, _targetLook, camera.up);
      _euler.setFromRotationMatrix(lookMat, 'YXZ');
      glideYaw = _euler.y;
      glidePitch = _euler.x;
      isGliding = true;
    };

    const updateCeilingVisibility = (show: boolean) => {
      const built = sceneHandlesRef.current?.built;
      if (!built) return;
      built.root.traverse((obj) => {
        if (obj.userData.isCeiling) {
          obj.visible = show;
        }
      });
    };

    const captureKeyframe = (elapsedMs: number): TourKeyframe => ({
      t: Math.max(0, Math.round(elapsedMs)),
      x: Number(camera.position.x.toFixed(3)),
      y: Number(camera.position.y.toFixed(3)),
      z: Number(camera.position.z.toFixed(3)),
      yaw: Number(yaw.toFixed(4)),
      pitch: Number(pitch.toFixed(4)),
      cameraMode: cameraModeRef.current,
    });

    const startRecording = () => {
      recordStartTime = performance.now();
      lastSampleTime = 0;
      lastRecordUiTime = 0;
      recordedFrames = [captureKeyframe(0)];
      isRecordingLocal = true;
      callbacksRef.current.onRecordingProgress?.(0);
    };

    const stopRecording = () => {
      if (!isRecordingLocal) return;
      isRecordingLocal = false;
      const durationMs = Math.max(200, Math.round(performance.now() - recordStartTime));
      recordedFrames.push(captureKeyframe(durationMs));
      const frames = recordedFrames;
      recordedFrames = [];
      callbacksRef.current.onTourRecorded?.({
        durationMs,
        recordedAt: Date.now(),
        galleryId: presetRef.current.id,
        keyframes: frames,
      });
    };

    const startPlayback = () => {
      const tour = recordedTourRef.current;
      if (!tour || tour.keyframes.length < 2) return;
      isPlayingLocal = true;
      playbackTimeMs = 0;
      playbackCursor = 0;
      lastPlaybackUiTime = 0;
      lastPlaybackCeilingShow = null;
      isGliding = false;
      velocity.set(0, 0, 0);
      const first = tour.keyframes[0];
      camera.position.set(first.x, first.y, first.z);
      yaw = targetYaw = first.yaw;
      pitch = targetPitch = first.pitch;
      const showCeil = first.cameraMode !== 'overview';
      updateCeilingVisibility(showCeil);
      lastPlaybackCeilingShow = showCeil;
      callbacksRef.current.onPlaybackProgress?.(0);
    };

    const stopPlayback = () => {
      if (!isPlayingLocal) return;
      isPlayingLocal = false;
      targetYaw = yaw;
      targetPitch = pitch;
      velocity.set(0, 0, 0);
    };

    // Initial Gallery Build
    const initialBuilt = buildGalleryScene(
      presetRef.current,
      slotsRef.current,
      maxAnisotropy
    );
    scene.add(initialBuilt.root);
    applyLightingAndBackdrop(presetRef.current, lightingEnvRef.current, initialBuilt);
    setSpawnCamera(presetRef.current);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    sceneHandlesRef.current = {
      renderer,
      scene,
      camera,
      hemi,
      keyLight,
      fillLight,
      interiorLight,
      built: initialBuilt,
      maxAnisotropy,
      applyLightingAndBackdrop,
      setGlideToSlot,
      setSpawnCamera,
      setOverviewCamera,
      updateCeilingVisibility,
      startRecording,
      stopRecording,
      startPlayback,
      stopPlayback,
    };

    // Input Handling (WASD + Arrows + Multi-touch Drag-to-Look & Pinch-to-Walk + Wheel-to-Walk + Raycast Click)
    const keys: Record<string, boolean> = {};
    const activePointers = new Map<number, { x: number; y: number; type: string }>();
    let dragDistance = 0;
    let prevX = 0;
    let prevY = 0;
    let prevPinchDist: number | null = null;
    let wasPinching = false;
    let wheelForward = 0;
    let wheelRight = 0;
    let pinchForward = 0;
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);

    const getPinchDistance = (): number | null => {
      if (activePointers.size < 2) return null;
      const iter = activePointers.values();
      const p1 = iter.next().value;
      const p2 = iter.next().value;
      if (!p1 || !p2) return null;
      return Math.hypot(p2.x - p1.x, p2.y - p1.y);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      keys[e.code] = true;
      if (
        ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(
          e.code
        )
      ) {
        isGliding = false;
        callbacksRef.current.onUserMove?.();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keys[e.code] = false;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (activePointers.size >= 2 && !activePointers.has(e.pointerId)) return;

      activePointers.set(e.pointerId, {
        x: e.clientX,
        y: e.clientY,
        type: e.pointerType,
      });

      try {
        renderer.domElement.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture failure on unsupported targets
      }

      if (activePointers.size === 1) {
        dragDistance = 0;
        wasPinching = false;
        prevX = e.clientX;
        prevY = e.clientY;
        prevPinchDist = null;
        renderer.domElement.style.cursor = 'grabbing';
      } else if (activePointers.size === 2) {
        wasPinching = true;
        dragDistance = 999;
        prevPinchDist = getPinchDistance();
      }
    };

    let lastHoverCheck = 0;
    const onPointerMove = (e: PointerEvent) => {
      const tracked = activePointers.get(e.pointerId);
      if (tracked) {
        tracked.x = e.clientX;
        tracked.y = e.clientY;

        if (activePointers.size === 2) {
          const nextDist = getPinchDistance();
          if (nextDist !== null && prevPinchDist !== null) {
            const deltaDist = nextDist - prevPinchDist;
            prevPinchDist = nextDist;
            // Pinch out (spread apart) moves forward (+), pinch in moves backward (-)
            pinchForward = THREE.MathUtils.clamp(
              pinchForward + deltaDist * 0.048,
              -2.2,
              2.2
            );
            if (Math.abs(deltaDist) > 0.5) {
              isGliding = false;
              callbacksRef.current.onUserMove?.();
            }
          }
          return;
        }

        if (activePointers.size === 1) {
          const dx = e.clientX - prevX;
          const dy = e.clientY - prevY;
          dragDistance += Math.abs(dx) + Math.abs(dy);
          prevX = e.clientX;
          prevY = e.clientY;

          if (dragDistance > 3) {
            isGliding = false;
            const yawSpeed = tracked.type === 'touch' ? 0.0044 : 0.0032;
            const pitchSpeed = tracked.type === 'touch' ? 0.0036 : 0.0028;
            targetYaw -= dx * yawSpeed;
            targetPitch = THREE.MathUtils.clamp(
              targetPitch - dy * pitchSpeed,
              -Math.PI / 2.3,
              Math.PI / 2.3
            );
            if (dragDistance > 14) {
              callbacksRef.current.onUserMove?.();
            }
          }
        }
        return;
      }

      if (activePointers.size > 0 || e.pointerType === 'touch') return;

      // Throttled hover raycast (desktop pointer only)
      const now = performance.now();
      if (now - lastHoverCheck < 65) return;
      lastHoverCheck = now;
      const built = sceneHandlesRef.current?.built;
      if (!built) return;
      const rect = renderer.domElement.getBoundingClientRect();
      _mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_mouse, camera);
      const hits = raycaster.intersectObjects(built.hitboxes, false);
      renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
    };

    const onPointerUp = (e: PointerEvent) => {
      const tracked = activePointers.get(e.pointerId);
      if (!tracked) return;
      const pointerType = tracked.type;
      activePointers.delete(e.pointerId);
      try {
        renderer.domElement.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if already released
      }

      if (activePointers.size === 1) {
        // Sync remaining finger position so releasing one pinch finger doesn't jump camera look
        prevPinchDist = null;
        const remaining = activePointers.values().next().value;
        if (remaining) {
          prevX = remaining.x;
          prevY = remaining.y;
        }
        return;
      }

      if (activePointers.size === 0) {
        prevPinchDist = null;
        renderer.domElement.style.cursor = 'grab';

        const tapThreshold = pointerType === 'touch' ? 12 : 7;
        // Treat short single-finger click/tap as artwork inspection
        if (e.type === 'pointerup' && !wasPinching && dragDistance < tapThreshold) {
          const built = sceneHandlesRef.current?.built;
          if (!built) return;
          const rect = renderer.domElement.getBoundingClientRect();
          _mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
          _mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
          raycaster.setFromCamera(_mouse, camera);
          const hits = raycaster.intersectObjects(built.hitboxes, false);
          if (hits.length > 0) {
            const slotIdx = hits[0].object.userData.slotIndex as number;
            if (typeof slotIdx === 'number') {
              callbacksRef.current.onSelectArtwork(slotIdx);
              setGlideToSlot(slotIdx);
            }
          }
        }
        wasPinching = false;
      }
    };

    // Prevent iOS Safari / mobile browsers from scrolling, bouncing, or page-zooming on the canvas
    const onTouchPrevent = (e: TouchEvent) => {
      if (e.cancelable) e.preventDefault();
    };

    const onGesturePrevent = (e: Event) => {
      if (e.cancelable) e.preventDefault();
    };

    // Convert mouse-wheel / trackpad scroll & trackpad pinch into camera walk movement
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const unitScale = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 120 : 1;
      const dy = e.deltaY * unitScale;
      const dx = e.deltaX * unitScale;
      wheelForward = THREE.MathUtils.clamp(wheelForward - dy * 0.012, -1.6, 1.6);
      wheelRight = THREE.MathUtils.clamp(wheelRight + dx * 0.008, -1.2, 1.2);
      if (Math.abs(dy) > 1 || Math.abs(dx) > 1) {
        isGliding = false;
        callbacksRef.current.onUserMove?.();
      }
    };

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('resize', onResize);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    renderer.domElement.addEventListener('touchstart', onTouchPrevent, { passive: false });
    renderer.domElement.addEventListener('touchmove', onTouchPrevent, { passive: false });
    renderer.domElement.addEventListener('gesturestart', onGesturePrevent, { passive: false });
    renderer.domElement.addEventListener('gesturechange', onGesturePrevent, { passive: false });
    renderer.domElement.addEventListener('gestureend', onGesturePrevent, { passive: false });
    renderer.domElement.addEventListener('wheel', onWheel, { passive: false });
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    // Animation & Render Loop (paced for software WebGL)
    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();

    function shortestAngleDelta(current: number, target: number): number {
      let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
      if (diff < -Math.PI) diff += Math.PI * 2;
      return diff;
    }

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || !gl.fenceSync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const delta = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;

      const tour = recordedTourRef.current;

      if (isPlayingLocal && isPlayingRecordedTourRef.current && tour && tour.keyframes.length >= 2) {
        // Interpolate along recorded walkthrough keyframes
        playbackTimeMs += delta * 1000;
        const kfs = tour.keyframes;

        while (playbackCursor < kfs.length - 2 && kfs[playbackCursor + 1].t <= playbackTimeMs) {
          playbackCursor++;
        }

        const k0 = kfs[playbackCursor];
        const k1 = kfs[Math.min(kfs.length - 1, playbackCursor + 1)];
        const span = Math.max(1, k1.t - k0.t);
        const alpha = THREE.MathUtils.clamp((playbackTimeMs - k0.t) / span, 0, 1);

        camera.position.set(
          THREE.MathUtils.lerp(k0.x, k1.x, alpha),
          THREE.MathUtils.lerp(k0.y, k1.y, alpha),
          THREE.MathUtils.lerp(k0.z, k1.z, alpha)
        );
        yaw = k0.yaw + shortestAngleDelta(k0.yaw, k1.yaw) * alpha;
        pitch = k0.pitch + shortestAngleDelta(k0.pitch, k1.pitch) * alpha;
        targetYaw = yaw;
        targetPitch = pitch;

        const showCeil = k0.cameraMode !== 'overview';
        if (lastPlaybackCeilingShow !== showCeil) {
          lastPlaybackCeilingShow = showCeil;
          updateCeilingVisibility(showCeil);
        }

        if (playbackTimeMs - lastPlaybackUiTime >= 200) {
          lastPlaybackUiTime = playbackTimeMs;
          callbacksRef.current.onPlaybackProgress?.(Math.min(playbackTimeMs, tour.durationMs));
        }

        if (playbackTimeMs >= tour.durationMs) {
          const last = kfs[kfs.length - 1];
          camera.position.set(last.x, last.y, last.z);
          yaw = targetYaw = last.yaw;
          pitch = targetPitch = last.pitch;
          isPlayingLocal = false;
          callbacksRef.current.onPlaybackProgress?.(tour.durationMs);
          callbacksRef.current.onPlaybackEnded?.();
        }
      } else {
        // Auto-tour pacing
        if (autoTourRef.current && cameraModeRef.current === 'walk') {
          tourTimer += delta;
          if (tourTimer > 4.2) {
            tourTimer = 0;
            tourIndex = (activeSlotRef.current + 1) % 30;
            setGlideToSlot(tourIndex);
            callbacksRef.current.onReachArtwork?.(tourIndex);
          }
        } else {
          tourTimer = 0;
        }

        if (isGliding) {
          camera.position.x = THREE.MathUtils.damp(camera.position.x, glideDest.x, 4.5, delta);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, glideDest.y, 4.5, delta);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, glideDest.z, 4.5, delta);

          const dy = shortestAngleDelta(yaw, glideYaw);
          const dp = shortestAngleDelta(pitch, glidePitch);
          yaw += dy * (1 - Math.exp(-5.2 * delta));
          pitch += dp * (1 - Math.exp(-5.2 * delta));
          targetYaw = yaw;
          targetPitch = pitch;

          if (
            camera.position.distanceToSquared(glideDest) < 0.002 &&
            Math.abs(dy) < 0.005 &&
            Math.abs(dp) < 0.005
          ) {
            isGliding = false;
          }
        } else {
          // Smooth look damping
          yaw += shortestAngleDelta(yaw, targetYaw) * (1 - Math.exp(-16 * delta));
          pitch += shortestAngleDelta(pitch, targetPitch) * (1 - Math.exp(-16 * delta));

          // Keyboard + Virtual Thumbstick + Wheel + Pinch walk movement
          const keyForward =
            (keys['KeyW'] || keys['ArrowUp'] ? 1 : 0) -
            (keys['KeyS'] || keys['ArrowDown'] ? 1 : 0);
          const keyRight =
            (keys['KeyD'] || keys['ArrowRight'] ? 1 : 0) -
            (keys['KeyA'] || keys['ArrowLeft'] ? 1 : 0);

          const joy = touchMovePropRef.current?.current;
          const joyX = joy ? joy.x : 0;
          const joyY = joy ? joy.y : 0;

          if (Math.abs(joyX) > 0.05 || Math.abs(joyY) > 0.05) {
            isGliding = false;
            callbacksRef.current.onUserMove?.();
          }

          wheelForward = THREE.MathUtils.damp(wheelForward, 0, 10, delta);
          wheelRight = THREE.MathUtils.damp(wheelRight, 0, 10, delta);
          pinchForward = THREE.MathUtils.damp(pinchForward, 0, 12, delta);
          if (Math.abs(wheelForward) < 0.005) wheelForward = 0;
          if (Math.abs(wheelRight) < 0.005) wheelRight = 0;
          if (Math.abs(pinchForward) < 0.005) pinchForward = 0;

          const moveForward = keyForward + joyY + wheelForward + pinchForward;
          const moveRight = keyRight + joyX + wheelRight;

          const walkSpeed = keys['ShiftLeft'] || keys['ShiftRight'] ? 7.8 : 4.8;

          _forward.set(-Math.sin(yaw), 0, -Math.cos(yaw)).normalize();
          _right.set(Math.cos(yaw), 0, -Math.sin(yaw)).normalize();

          _move.set(0, 0, 0);
          if (moveForward !== 0) _move.addScaledVector(_forward, moveForward);
          if (moveRight !== 0) _move.addScaledVector(_right, moveRight);
          const moveLen = _move.length();
          if (moveLen > 1) {
            _move.multiplyScalar(walkSpeed / Math.max(1, moveLen));
          } else if (moveLen > 0) {
            _move.multiplyScalar(walkSpeed);
          }

          velocity.x = THREE.MathUtils.damp(velocity.x, _move.x, 10, delta);
          velocity.z = THREE.MathUtils.damp(velocity.z, _move.z, 10, delta);

          if (cameraModeRef.current === 'walk') {
            camera.position.x += velocity.x * delta;
            camera.position.z += velocity.z * delta;
            camera.position.y = THREE.MathUtils.damp(camera.position.y, 1.72, 8, delta);
            resolveCollision(camera.position, presetRef.current);
          } else {
            // Allow free pan & pinch/wheel zoom along view angle in overview mode
            camera.position.x += velocity.x * delta * 1.5;
            camera.position.z += velocity.z * delta * 1.5;
            const zoomInput = THREE.MathUtils.clamp(wheelForward + pinchForward, -1.5, 1.5);
            if (Math.abs(zoomInput) > 0.01) {
              camera.position.y = THREE.MathUtils.clamp(
                camera.position.y + Math.sin(pitch) * zoomInput * walkSpeed * 1.3 * delta,
                2.5,
                32
              );
            }
          }
        }

        // Sample camera pose while recording
        if (isRecordingLocal && isRecordingTourRef.current) {
          const elapsed = now - recordStartTime;
          if (elapsed - lastSampleTime >= 55 && recordedFrames.length < 3599) {
            lastSampleTime = elapsed;
            recordedFrames.push(captureKeyframe(elapsed));
          }
          if (elapsed - lastRecordUiTime >= 250) {
            lastRecordUiTime = elapsed;
            callbacksRef.current.onRecordingProgress?.(elapsed);
          }
          if (recordedFrames.length >= 3599) {
            stopRecording();
          }
        }
      }

      _euler.set(pitch, yaw, 0, 'YXZ');
      camera.quaternion.setFromEuler(_euler);

      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    if (isSoftwareGl) {
      renderer.render(scene, camera);
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);

      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      renderer.domElement.removeEventListener('touchstart', onTouchPrevent);
      renderer.domElement.removeEventListener('touchmove', onTouchPrevent);
      renderer.domElement.removeEventListener('gesturestart', onGesturePrevent);
      renderer.domElement.removeEventListener('gesturechange', onGesturePrevent);
      renderer.domElement.removeEventListener('gestureend', onGesturePrevent);
      renderer.domElement.removeEventListener('wheel', onWheel);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      if (sceneHandlesRef.current?.built) {
        scene.remove(sceneHandlesRef.current.built.root);
        sceneHandlesRef.current.built.dispose();
      }
      envTarget.dispose();
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      sceneHandlesRef.current = null;
    };
  }, []);

  // Switch between the 10 galleries cleanly
  useEffect(() => {
    const handles = sceneHandlesRef.current;
    if (!handles) return;

    if (handles.built) {
      handles.scene.remove(handles.built.root);
      handles.built.dispose();
    }

    const nextBuilt = buildGalleryScene(preset, slotsRef.current, handles.maxAnisotropy);
    handles.built = nextBuilt;
    handles.scene.add(nextBuilt.root);
    handles.applyLightingAndBackdrop(preset, lightingEnvRef.current, nextBuilt);
    handles.updateCeilingVisibility(cameraModeRef.current !== 'overview');

    if (!isPlayingRecordedTourRef.current) {
      if (cameraModeRef.current === 'overview') {
        handles.setOverviewCamera(preset);
      } else {
        handles.setSpawnCamera(preset);
      }
    }
  }, [preset]);

  // Apply any of the 10 lighting environments live without resetting position
  useEffect(() => {
    const handles = sceneHandlesRef.current;
    if (!handles) return;
    handles.applyLightingAndBackdrop(presetRef.current, lightingEnv);
  }, [lightingEnv]);

  // Update individual artwork slots in-place when user uploads/edits/reorders images
  useEffect(() => {
    const built = sceneHandlesRef.current?.built;
    if (!built) return;
    built.stations.forEach((station) => {
      const slot = slots[station.slotIndex];
      if (slot) station.updateSlot(slot);
    });
  }, [slots]);

  // Handle Camera Mode switches (Walk <-> Aerial Overview)
  useEffect(() => {
    const handles = sceneHandlesRef.current;
    if (!handles || isPlayingRecordedTourRef.current) return;
    handles.updateCeilingVisibility(cameraMode !== 'overview');
    if (cameraMode === 'overview') {
      handles.setOverviewCamera(presetRef.current);
    } else {
      handles.setSpawnCamera(presetRef.current);
    }
  }, [cameraMode]);

  // Start / Stop Camera Walkthrough Recording
  useEffect(() => {
    const handles = sceneHandlesRef.current;
    if (!handles) return;
    if (isRecordingTour) {
      handles.startRecording();
    } else {
      handles.stopRecording();
    }
  }, [isRecordingTour]);

  // Start / Stop Recorded Tour Playback
  useEffect(() => {
    const handles = sceneHandlesRef.current;
    if (!handles) return;
    if (isPlayingRecordedTour) {
      handles.startPlayback();
    } else {
      handles.stopPlayback();
    }
  }, [isPlayingRecordedTour]);

  // Handle Glide to Artwork trigger
  useEffect(() => {
    if (!glideTrigger) return;
    const handles = sceneHandlesRef.current;
    if (!handles) return;
    handles.updateCeilingVisibility(true);
    handles.setGlideToSlot(glideTrigger.slotIndex);
  }, [glideTrigger]);

  // Handle Reset View trigger
  useEffect(() => {
    if (resetTrigger === 0) return;
    const handles = sceneHandlesRef.current;
    if (!handles) return;
    handles.updateCeilingVisibility(true);
    handles.setSpawnCamera(presetRef.current);
  }, [resetTrigger]);

  // Silence unused variable warning for _currentLook if unused
  void _currentLook;

  return (
    <div className="relative w-full h-full overflow-hidden touch-none overscroll-none">
      <div ref={mountRef} className="w-full h-full touch-none overscroll-none" />
      {contextLost && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-stone-950 text-stone-100 p-6">
          <div className="max-w-md text-center space-y-2">
            <h2 className="font-serif text-2xl font-medium">3D Graphics Context Paused</h2>
            <p className="text-sm text-stone-400">
              WebGL rendering was temporarily interrupted by your browser. Reload or switch galleries to restore the exhibition space.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
