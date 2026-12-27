import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { STATUS_META } from '../data/layouts';
import {
  createCourtTexture,
  createGateSignTexture,
  createLimestoneTexture,
  createPlotPlaqueTexture,
  createRoadTexture,
  createTurfTexture,
  terrainHeight,
} from '../three/textures';
import type { LayoutData, PlotData, PlotStatus } from '../types';
import { calculatePlotCost, formatLakhs } from '../utils/cost';

export interface MasterplanSceneHandle {
  set3DView: () => void;
  setTopPlan: () => void;
  zoomIn: () => void;
  zoomOut: () => void;
  resetView: () => void;
  focusPlot: (plot: PlotData) => void;
}

interface MasterplanSceneProps {
  layout: LayoutData;
  statusMap: Record<string, PlotStatus>;
  filteredPlotIds: Set<string>;
  selectedPlotId: string | null;
  onSelectPlot: (plotId: string) => void;
  sunTime: number; // 0..100
  isFullscreen: boolean;
  isDark: boolean;
  showVillas: boolean;
  onAzimuthChange?: (deg: number) => void;
}

interface PlotEntry {
  plot: PlotData;
  slab: THREE.Mesh;
  slabMat: THREE.MeshStandardMaterial;
  coping: THREE.LineSegments;
  copingMat: THREE.LineBasicMaterial;
  plaque: THREE.Mesh;
  plaqueMat: THREE.MeshBasicMaterial;
  beaconGroup: THREE.Group;
  beaconMat: THREE.MeshBasicMaterial;
  frameMat: THREE.LineBasicMaterial;
  villa: THREE.Group;
  baseY: number;
}

interface MovingCar {
  group: THREE.Group;
  path: 'highway' | 'ring';
  phase: number;
  speed: number;
  dir: 1 | -1;
}

/** Refined architectural status palette (soft sunlit natural hues, NOT harsh neon plastic) */
const ARCH_STATUS_HEX: Record<PlotStatus, number> = {
  available: 0x2ba876, // Soft lush sage-emerald
  hold: 0xdca032,      // Warm golden ochre
  booked: 0x3b78ce,    // Calm architectural slate-blue
  sold: 0xc9605d,      // Muted terracotta-rose
};

/** Responsive aspect-aware framing so all 20 plots + gatehouse fit on desktop & portrait mobile */
function getFramedPose(aspect: number, mode: '3d' | 'top') {
  const safe = Math.max(0.62, aspect || 1.5);
  const narrowScale = safe < 1.38 ? 1.38 / safe : 1.0;

  if (mode === 'top') {
    return {
      pos: new THREE.Vector3(0, Math.min(168, 92 * narrowScale), 0.01),
      target: new THREE.Vector3(0, 0, 1.2),
    };
  }
  return {
    pos: new THREE.Vector3(
      safe >= 1.2 ? 18 : 0,
      Math.min(96, 44 * narrowScale),
      Math.min(148, 76 * narrowScale)
    ),
    target: new THREE.Vector3(0, 0, 2.0),
  };
}

/** Smooth Morning -> Midday -> Golden Hour -> Evening atmospheric palette */
function getAtmosphere(sunTime: number, isDark: boolean) {
  const t = Math.max(0, Math.min(100, sunTime)) / 100;
  const az = Math.PI * (0.1 + t * 0.8);
  const elev = Math.sin(Math.PI * (0.14 + t * 0.72));
  const sunPos = new THREE.Vector3(Math.cos(az) * 96, 18 + elev * 62, Math.sin(az) * 46 + 18);

  let topSky = new THREE.Color(0x70a9dc);
  let horizon = new THREE.Color(0xeef3f7);
  let sunCol = new THREE.Color(0xfff6e8);
  let sunInt = 2.05;
  let hemiSky = new THREE.Color(0xdcebff);
  let hemiGnd = new THREE.Color(0x727862);
  let hemiInt = 0.88;
  let lampGlow = 0.0;

  if (t < 0.3) {
    const k = t / 0.3;
    topSky.setHex(0x88b1d6).lerp(new THREE.Color(0x69a4dc), k);
    horizon.setHex(0xfae9d4).lerp(new THREE.Color(0xe8f1f8), k);
    sunCol.setHex(0xffd7a8).lerp(new THREE.Color(0xfffaf0), k);
    sunInt = 1.7 + k * 0.45;
  } else if (t < 0.65) {
    const k = (t - 0.3) / 0.35;
    topSky.setHex(0x69a4dc).lerp(new THREE.Color(0x527fb3), k);
    horizon.setHex(0xe8f1f8).lerp(new THREE.Color(0xf7d8b5), k);
    sunCol.setHex(0xfffaf0).lerp(new THREE.Color(0xffb56b), k);
    sunInt = 2.15 - k * 0.32;
    lampGlow = k * 0.3;
  } else {
    const k = (t - 0.65) / 0.35;
    topSky.setHex(0x527fb3).lerp(new THREE.Color(0x18253a), k);
    horizon.setHex(0xf7d8b5).lerp(new THREE.Color(0x2a3952), k);
    sunCol.setHex(0xffb56b).lerp(new THREE.Color(0x9ab4de), k);
    sunInt = 1.83 - k * 1.0;
    hemiSky.setHex(0xffcfa1).lerp(new THREE.Color(0x3a4f73), k);
    hemiGnd.setHex(0x5a5043).lerp(new THREE.Color(0x1d242c), k);
    hemiInt = 0.85 - k * 0.25;
    lampGlow = 0.3 + k * 1.65;
  }

  if (isDark && t < 0.78) {
    topSky.lerp(new THREE.Color(0x151e2b), 0.35);
    horizon.lerp(new THREE.Color(0x1f2b3a), 0.32);
  }

  return { sunPos, topSky, horizon, sunCol, sunInt, hemiSky, hemiGnd, hemiInt, lampGlow };
}

/** Multi-species architectural foliage helpers */
function buildShadeTree(scale: number, c1: number, c2: number): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11 * scale, 0.2 * scale, 1.85 * scale, 7),
    new THREE.MeshStandardMaterial({ color: 0x6e503a, roughness: 0.94 })
  );
  trunk.position.y = 0.92 * scale;
  trunk.castShadow = true;
  g.add(trunk);

  const canopyA = new THREE.Mesh(
    new THREE.DodecahedronGeometry(1.22 * scale, 1),
    new THREE.MeshStandardMaterial({ color: c1, roughness: 0.88 })
  );
  canopyA.position.set(0, 2.38 * scale, 0);
  canopyA.scale.set(1.18, 0.78, 1.12);
  canopyA.castShadow = true;
  canopyA.receiveShadow = true;
  g.add(canopyA);

  const canopyB = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.78 * scale, 1),
    new THREE.MeshStandardMaterial({ color: c2, roughness: 0.86 })
  );
  canopyB.position.set(0.68 * scale, 2.15 * scale, 0.42 * scale);
  canopyB.scale.set(1.05, 0.75, 1.0);
  canopyB.castShadow = true;
  g.add(canopyB);
  return g;
}

function buildPalmTree(scale: number): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08 * scale, 0.14 * scale, 3.3 * scale, 6),
    new THREE.MeshStandardMaterial({ color: 0x846b54, roughness: 0.95 })
  );
  trunk.position.y = 1.65 * scale;
  trunk.rotation.z = 0.04;
  trunk.castShadow = true;
  g.add(trunk);

  const frondMat = new THREE.MeshStandardMaterial({ color: 0x3b8c52, roughness: 0.82, side: THREE.DoubleSide });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const frond = new THREE.Mesh(new THREE.ConeGeometry(0.32 * scale, 1.7 * scale, 4), frondMat);
    frond.position.set(Math.cos(a) * 0.75 * scale, 3.25 * scale, Math.sin(a) * 0.75 * scale);
    frond.rotation.z = -Math.cos(a) * 1.15;
    frond.rotation.x = Math.sin(a) * 1.15;
    frond.scale.set(0.6, 1, 0.28);
    frond.castShadow = true;
    g.add(frond);
  }
  return g;
}

function buildShrub(colorHex: number, scale = 1): THREE.Mesh {
  const m = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.55 * scale, 1),
    new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.9 })
  );
  m.scale.set(1.25, 0.65, 1.1);
  m.position.y = 0.28 * scale;
  m.castShadow = true;
  return m;
}

/** Contemporary minimalist 2-story courtyard villa concept massing */
function buildVillaModel(wM: number, dM: number, windowMat: THREE.MeshStandardMaterial): THREE.Group {
  const g = new THREE.Group();
  const vw = Math.min(wM * 0.66, 3.1);
  const vd = Math.min(dM * 0.44, 4.1);

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf7f4ef, roughness: 0.78 });
  const timberMat = new THREE.MeshStandardMaterial({ color: 0x9c6e49, roughness: 0.72 });
  const slabMat = new THREE.MeshStandardMaterial({ color: 0xdad5cc, roughness: 0.7 });

  const groundFloor = new THREE.Mesh(new THREE.BoxGeometry(vw, 1.35, vd), wallMat);
  groundFloor.position.set(0, 0.68, -0.35);
  groundFloor.castShadow = true;
  groundFloor.receiveShadow = true;
  g.add(groundFloor);

  // Cantilevered upper volume
  const upperFloor = new THREE.Mesh(new THREE.BoxGeometry(vw * 0.92, 1.25, vd * 0.74), wallMat);
  upperFloor.position.set(-0.08, 1.98, -0.65);
  upperFloor.castShadow = true;
  g.add(upperFloor);

  // Crisp flat roof overhang
  const roof = new THREE.Mesh(new THREE.BoxGeometry(vw * 1.04, 0.14, vd * 0.86), slabMat);
  roof.position.set(-0.06, 2.66, -0.62);
  roof.castShadow = true;
  g.add(roof);

  // Warm recessed glass facade panel
  const win1 = new THREE.Mesh(new THREE.BoxGeometry(vw * 0.62, 0.85, 0.08), windowMat);
  win1.position.set(0.18, 0.72, -0.35 + vd / 2 + 0.02);
  g.add(win1);

  const win2 = new THREE.Mesh(new THREE.BoxGeometry(vw * 0.56, 0.72, 0.08), windowMat);
  win2.position.set(-0.08, 1.95, -0.65 + (vd * 0.74) / 2 + 0.02);
  g.add(win2);

  // Timber balcony privacy accent
  const slat = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.18, vd * 0.36), timberMat);
  slat.position.set(vw * 0.44, 1.96, -0.2);
  g.add(slat);

  return g;
}

/** Sleek minimalist architectural car */
function buildCar(bodyColor: number): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 0.46, 0.98),
    new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.35, metalness: 0.35 })
  );
  body.position.y = 0.32;
  body.castShadow = true;
  g.add(body);

  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 0.38, 0.84),
    new THREE.MeshStandardMaterial({ color: 0x26323d, roughness: 0.25, metalness: 0.5 })
  );
  cabin.position.set(-0.1, 0.66, 0);
  g.add(cabin);
  return g;
}

function buildModernLamp(bulbMat: THREE.MeshStandardMaterial): THREE.Group {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.075, 2.9, 6),
    new THREE.MeshStandardMaterial({ color: 0x2d333b, roughness: 0.48, metalness: 0.6 })
  );
  pole.position.y = 1.45;
  pole.castShadow = true;
  g.add(pole);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.09, 0.2), bulbMat);
  head.position.set(0.22, 2.9, 0);
  g.add(head);
  return g;
}

export const MasterplanScene = forwardRef<MasterplanSceneHandle, MasterplanSceneProps>(
  (
    {
      layout,
      statusMap,
      filteredPlotIds,
      selectedPlotId,
      onSelectPlot,
      sunTime,
      isFullscreen,
      isDark,
      showVillas,
      onAzimuthChange,
    },
    ref
  ) => {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const [hoveredInfo, setHoveredInfo] = useState<{
      plot: PlotData;
      x: number;
      y: number;
      containerW: number;
    } | null>(null);
    const [webglUnavailable, setWebglUnavailable] = useState(false);

    const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
    const sceneRef = useRef<THREE.Scene | null>(null);
    const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
    const controlsRef = useRef<OrbitControls | null>(null);
    const sunRef = useRef<THREE.DirectionalLight | null>(null);
    const hemiRef = useRef<THREE.HemisphereLight | null>(null);
    const skyUniformsRef = useRef<{
      topColor: { value: THREE.Color };
      bottomColor: { value: THREE.Color };
    } | null>(null);
    const lampBulbMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
    const villaWinMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
    const worldRef = useRef<THREE.Group | null>(null);
    const entriesRef = useRef<PlotEntry[]>([]);
    const carsRef = useRef<MovingCar[]>([]);
    const waterMeshesRef = useRef<THREE.Mesh[]>([]);

    const latestRef = useRef({
      onSelectPlot,
      onAzimuthChange,
      filteredPlotIds,
      selectedPlotId,
      statusMap,
      showVillas,
    });

    useEffect(() => {
      latestRef.current = {
        onSelectPlot,
        onAzimuthChange,
        filteredPlotIds,
        selectedPlotId,
        statusMap,
        showVillas,
      };
    }, [onSelectPlot, onAzimuthChange, filteredPlotIds, selectedPlotId, statusMap, showVillas]);

    const hoverIdRef = useRef<string | null>(null);
    const animRef = useRef({
      active: false,
      pos: new THREE.Vector3(18, 44, 76),
      target: new THREE.Vector3(0, 0, 2),
    });

    const getAspect = () => {
      const el = containerRef.current;
      return el && el.clientHeight > 0 ? el.clientWidth / el.clientHeight : 1.5;
    };

    const flyTo = (pos: THREE.Vector3, target: THREE.Vector3) => {
      animRef.current = { active: true, pos: pos.clone(), target: target.clone() };
    };

    useImperativeHandle(ref, () => ({
      set3DView: () => {
        const p = getFramedPose(getAspect(), '3d');
        flyTo(p.pos, p.target);
      },
      setTopPlan: () => {
        const p = getFramedPose(getAspect(), 'top');
        flyTo(p.pos, p.target);
      },
      zoomIn: () => {
        const cam = cameraRef.current;
        const ctl = controlsRef.current;
        if (!cam || !ctl) return;
        const d = cam.position.clone().sub(ctl.target);
        d.normalize().multiplyScalar(Math.max(22, d.length() * 0.76));
        flyTo(ctl.target.clone().add(d), ctl.target.clone());
      },
      zoomOut: () => {
        const cam = cameraRef.current;
        const ctl = controlsRef.current;
        if (!cam || !ctl) return;
        const d = cam.position.clone().sub(ctl.target);
        d.normalize().multiplyScalar(Math.min(188, d.length() * 1.28));
        flyTo(ctl.target.clone().add(d), ctl.target.clone());
      },
      resetView: () => {
        const p = getFramedPose(getAspect(), '3d');
        flyTo(p.pos, p.target);
      },
      focusPlot: (plot: PlotData) => {
        const t = new THREE.Vector3(plot.x, 0.35, plot.z);
        const p = new THREE.Vector3(plot.x + (plot.x < 0 ? 11 : -11), 24, plot.z + 22);
        flyTo(p, t);
      },
    }));

    // Mount WebGL renderer, sky dome, lighting, raycasting, and animation loop
    useEffect(() => {
      const container = containerRef.current;
      if (!container) return;

      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({
          antialias: true,
          powerPreference: 'high-performance',
          alpha: false,
        });
      } catch {
        queueMicrotask(() => setWebglUnavailable(true));
        return;
      }

      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.setSize(container.clientWidth || 800, container.clientHeight || 500, false);
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.style.display = 'block';
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.shadowMap.autoUpdate = false;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.06;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      container.innerHTML = '';
      container.appendChild(renderer.domElement);
      rendererRef.current = renderer;

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0xeef3f7);
      scene.fog = new THREE.FogExp2(0xeef3f7, 0.0034);
      sceneRef.current = scene;

      // Atmospheric Gradient Sky Dome (GLSL shader — zero flat cardboard backdrop!)
      const skyUniforms = {
        topColor: { value: new THREE.Color(0x69a4dc) },
        bottomColor: { value: new THREE.Color(0xeef3f7) },
      };
      skyUniformsRef.current = skyUniforms;
      const skyMat = new THREE.ShaderMaterial({
        uniforms: skyUniforms,
        side: THREE.BackSide,
        depthWrite: false,
        vertexShader: `
          varying vec3 vWorldPosition;
          void main() {
            vec4 worldPosition = modelMatrix * vec4(position, 1.0);
            vWorldPosition = worldPosition.xyz;
            gl_Position = projectionMatrix * viewMatrix * worldPosition;
          }
        `,
        fragmentShader: `
          uniform vec3 topColor;
          uniform vec3 bottomColor;
          varying vec3 vWorldPosition;
          void main() {
            float h = normalize(vWorldPosition).y;
            float t = clamp(pow(max(h, 0.0), 0.58), 0.0, 1.0);
            gl_FragColor = vec4(mix(bottomColor, topColor, t), 1.0);
          }
        `,
      });
      scene.add(new THREE.Mesh(new THREE.SphereGeometry(620, 24, 16), skyMat));

      const aspect = (container.clientWidth || 800) / (container.clientHeight || 500);
      const initPose = getFramedPose(aspect, '3d');
      const camera = new THREE.PerspectiveCamera(38, aspect, 0.5, 1500);
      camera.position.copy(initPose.pos);
      cameraRef.current = camera;

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.target.copy(initPose.target);
      controls.enableDamping = true;
      controls.dampingFactor = 0.06;
      controls.minDistance = 22;
      controls.maxDistance = 195;
      controls.maxPolarAngle = Math.PI / 2 - 0.14;
      controls.minPolarAngle = 0.02;
      controls.update();
      controlsRef.current = controls;

      controls.addEventListener('start', () => {
        animRef.current.active = false;
      });

      const hemi = new THREE.HemisphereLight(0xdcebff, 0x727862, 0.88);
      scene.add(hemi);
      hemiRef.current = hemi;

      const sun = new THREE.DirectionalLight(0xfff6e8, 2.05);
      sun.position.set(52, 64, 34);
      sun.castShadow = true;
      sun.shadow.mapSize.set(1024, 1024);
      sun.shadow.camera.near = 10;
      sun.shadow.camera.far = 230;
      sun.shadow.camera.left = -62;
      sun.shadow.camera.right = 62;
      sun.shadow.camera.top = 54;
      sun.shadow.camera.bottom = -54;
      sun.shadow.bias = -0.0006;
      sun.shadow.normalBias = 0.04;
      scene.add(sun);
      sunRef.current = sun;

      const bulbMat = new THREE.MeshStandardMaterial({
        color: 0xfff5d6,
        emissive: 0xffb347,
        emissiveIntensity: 0,
        roughness: 0.3,
      });
      lampBulbMatRef.current = bulbMat;

      const villaWinMat = new THREE.MeshStandardMaterial({
        color: 0x5c7c94,
        emissive: 0xffc97a,
        emissiveIntensity: 0.08,
        roughness: 0.18,
        metalness: 0.45,
      });
      villaWinMatRef.current = villaWinMat;

      // Pointer raycasting (clean tap vs drag)
      const raycaster = new THREE.Raycaster();
      const pointer = new THREE.Vector2();
      let downX = 0;
      let downY = 0;

      const hitTest = (e: PointerEvent) => {
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const slabs = entriesRef.current.map((p) => p.slab);
        const hits = raycaster.intersectObjects(slabs, false);
        if (!hits.length) return null;
        return {
          entry: entriesRef.current.find((p) => p.slab === hits[0].object) ?? null,
          localX: e.clientX - rect.left,
          localY: e.clientY - rect.top,
          w: rect.width,
        };
      };

      const onDown = (e: PointerEvent) => {
        downX = e.clientX;
        downY = e.clientY;
      };
      const onMove = (e: PointerEvent) => {
        const res = hitTest(e);
        if (res?.entry) {
          hoverIdRef.current = res.entry.plot.id;
          renderer.domElement.style.cursor = 'pointer';
          setHoveredInfo({
            plot: res.entry.plot,
            x: res.localX,
            y: res.localY,
            containerW: res.w,
          });
        } else {
          hoverIdRef.current = null;
          renderer.domElement.style.cursor = 'grab';
          setHoveredInfo(null);
        }
      };
      const onUp = (e: PointerEvent) => {
        if (Math.hypot(e.clientX - downX, e.clientY - downY) > 7) return;
        const res = hitTest(e);
        if (res?.entry) {
          latestRef.current.onSelectPlot(res.entry.plot.id);
        }
      };
      const onLeave = () => {
        hoverIdRef.current = null;
        setHoveredInfo(null);
      };

      renderer.domElement.addEventListener('pointerdown', onDown);
      renderer.domElement.addEventListener('pointermove', onMove);
      renderer.domElement.addEventListener('pointerup', onUp);
      renderer.domElement.addEventListener('pointerleave', onLeave);

      const ro = new ResizeObserver(() => {
        const w = container.clientWidth;
        const h = container.clientHeight;
        if (!w || !h) return;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      });
      ro.observe(container);

      let raf = 0;
      let lastAz = 999;
      const clock = new THREE.Clock();

      const animate = () => {
        raf = requestAnimationFrame(animate);
        const elapsed = clock.getElapsedTime();

        if (animRef.current.active) {
          camera.position.lerp(animRef.current.pos, 0.085);
          controls.target.lerp(animRef.current.target, 0.085);
          if (
            camera.position.distanceTo(animRef.current.pos) < 0.22 &&
            controls.target.distanceTo(animRef.current.target) < 0.22
          ) {
            animRef.current.active = false;
          }
        }

        controls.update();
        controls.target.x = THREE.MathUtils.clamp(controls.target.x, -30, 30);
        controls.target.z = THREE.MathUtils.clamp(controls.target.z, -22, 22);
        controls.target.y = THREE.MathUtils.clamp(controls.target.y, -0.5, 4);

        // Emit live camera azimuth to Compass HUD (throttled when changed > 1.5 deg)
        const azDeg = (Math.atan2(camera.position.x - controls.target.x, camera.position.z - controls.target.z) * 180) / Math.PI;
        if (Math.abs(azDeg - lastAz) > 1.5) {
          lastAz = azDeg;
          latestRef.current.onAzimuthChange?.(azDeg);
        }

        // Smooth plot hover/selection lift & animated villa reveal + beacon pulse
        const activeId = latestRef.current.selectedPlotId;
        const hoverId = hoverIdRef.current;
        const showV = latestRef.current.showVillas;
        for (const e of entriesRef.current) {
          const sel = e.plot.id === activeId;
          const hov = e.plot.id === hoverId;
          const st = latestRef.current.statusMap[e.plot.id] ?? e.plot.defaultStatus;
          const targetY = e.baseY + (sel ? 0.22 : hov ? 0.12 : 0);
          e.slab.position.y += (targetY - e.slab.position.y) * 0.18;
          const topY = e.slab.position.y + 0.14;
          e.coping.position.y = e.slab.position.y;
          e.plaque.position.y = topY + 0.06;
          e.beaconGroup.visible = sel;
          e.beaconGroup.position.y = topY + 0.03;
          if (sel) {
            const pulse = 0.65 + Math.sin(elapsed * 4.5) * 0.28;
            e.beaconMat.opacity = pulse;
            e.frameMat.opacity = 0.95;
          }

          // Smoothly show villas when toggle is ON (sold/booked always show; available show compact preview if toggled)
          const villaVisible = showV && (st === 'sold' || st === 'booked' || sel);
          e.villa.visible = villaVisible || e.villa.scale.y > 0.04;
          const targetScale = villaVisible ? 1 : 0.001;
          e.villa.scale.y += (targetScale - e.villa.scale.y) * 0.16;
          e.villa.position.y = topY;
        }

        // Gently cruise miniature cars along approach highway & avenue loop
        for (const car of carsRef.current) {
          if (car.path === 'highway') {
            const span = 128;
            let x = ((elapsed * car.speed + car.phase) % span) - span / 2;
            x *= car.dir;
            car.group.position.set(x, -0.22, car.dir === 1 ? 37.6 : 40.6);
            car.group.rotation.y = car.dir === 1 ? 0 : Math.PI;
          } else {
            const t = (elapsed * car.speed * 0.04 + car.phase) % 1;
            const x = -35.4 + 70.8 * (t < 0.5 ? t * 2 : 2 - t * 2);
            const z = t < 0.5 ? 26.4 : -26.4;
            car.group.position.set(x, 0.06, z);
            car.group.rotation.y = t < 0.5 ? 0 : Math.PI;
          }
        }

        // Subtle shimmering water motion
        for (const wm of waterMeshesRef.current) {
          const mat = wm.material as THREE.MeshStandardMaterial;
          mat.roughness = 0.12 + Math.sin(elapsed * 2.2) * 0.03;
        }

        renderer.render(scene, camera);
      };

      animate();

      return () => {
        cancelAnimationFrame(raf);
        ro.disconnect();
        renderer.domElement.removeEventListener('pointerdown', onDown);
        renderer.domElement.removeEventListener('pointermove', onMove);
        renderer.domElement.removeEventListener('pointerup', onUp);
        renderer.domElement.removeEventListener('pointerleave', onLeave);
        controls.dispose();
        renderer.dispose();
      };
    }, []);

    // Mobile scroll safety (inline) vs full orbit/pinch-zoom (fullscreen)
    useEffect(() => {
      const ctl = controlsRef.current;
      const renderer = rendererRef.current;
      if (!ctl || !renderer) return;
      if (isFullscreen) {
        renderer.domElement.style.touchAction = 'none';
        ctl.enableZoom = true;
        ctl.enablePan = true;
        ctl.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
      } else {
        renderer.domElement.style.touchAction = 'pan-y';
        ctl.enableZoom = false;
        ctl.enablePan = false;
        ctl.touches = { ONE: null as unknown as THREE.TOUCH, TWO: THREE.TOUCH.DOLLY_ROTATE };
      }
      ctl.update();
    }, [isFullscreen]);

    // Update sky dome, fog, directional sun, lamp glow & bake shadows ONCE on sun slider change
    useEffect(() => {
      const scene = sceneRef.current;
      const sun = sunRef.current;
      const hemi = hemiRef.current;
      const renderer = rendererRef.current;
      const skyU = skyUniformsRef.current;
      const bulb = lampBulbMatRef.current;
      const vWin = villaWinMatRef.current;
      if (!scene || !sun || !hemi || !renderer || !skyU) return;

      const atmo = getAtmosphere(sunTime, isDark);
      skyU.topColor.value.copy(atmo.topSky);
      skyU.bottomColor.value.copy(atmo.horizon);
      scene.background = atmo.horizon.clone();
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.copy(atmo.horizon);
      }
      sun.position.copy(atmo.sunPos);
      sun.color.copy(atmo.sunCol);
      sun.intensity = atmo.sunInt;
      hemi.color.copy(atmo.hemiSky);
      hemi.groundColor.copy(atmo.hemiGnd);
      hemi.intensity = atmo.hemiInt;
      if (bulb) bulb.emissiveIntensity = atmo.lampGlow;
      if (vWin) vWin.emissiveIntensity = 0.08 + atmo.lampGlow * 0.55;
      renderer.shadowMap.needsUpdate = true;
    }, [sunTime, isDark, layout.id]);

    // Build entire architectural masterplan world from scratch per active layout
    useEffect(() => {
      const scene = sceneRef.current;
      const renderer = rendererRef.current;
      const bulbMat = lampBulbMatRef.current;
      const villaWinMat = villaWinMatRef.current;
      if (!scene || !renderer || !bulbMat || !villaWinMat) return;

      if (worldRef.current) {
        worldRef.current.traverse((obj) => {
          if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
            obj.geometry?.dispose();
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            for (const m of mats) {
              if (!m || m === bulbMat || m === villaWinMat) continue;
              if ('map' in m && m.map instanceof THREE.Texture) m.map.dispose();
              m.dispose();
            }
          }
        });
        scene.remove(worldRef.current);
      }

      const world = new THREE.Group();
      worldRef.current = world;
      entriesRef.current = [];
      carsRef.current = [];
      waterMeshesRef.current = [];

      const themes = {
        solar: { meadowA: 0x8ea67a, meadowB: 0xaab488, leaf1: 0x3b7f4c, leaf2: 0x5aa162, accent: 0x2f5f50, shrub: 0x4f9055 },
        heritage: { meadowA: 0x9aa37b, meadowB: 0xb7aa86, leaf1: 0x427549, leaf2: 0x67945e, accent: 0xb47b4a, shrub: 0xd95f76 },
        lakefront: { meadowA: 0x7a9e74, meadowB: 0x92ad7e, leaf1: 0x2e6e46, leaf2: 0x4d9960, accent: 0x2c6e58, shrub: 0x458b59 },
        plateau: { meadowA: 0x9c9874, meadowB: 0xb59c7d, leaf1: 0x416e47, leaf2: 0x6b9360, accent: 0x986d54, shrub: 0xc96953 },
      }[layout.envPreset];

      // 1. SEAMLESS VERTEX-COLORED ORGANIC DECCAN PLATEAU TERRAIN (zero checkerboard tile seams!)
      const terrainGeo = new THREE.PlaneGeometry(380, 380, 60, 60);
      terrainGeo.rotateX(-Math.PI / 2);
      const posAttr = terrainGeo.attributes.position;
      const colors: number[] = [];
      const colA = new THREE.Color(themes.meadowA);
      const colB = new THREE.Color(themes.meadowB);
      const tmp = new THREE.Color();

      for (let i = 0; i < posAttr.count; i++) {
        const vx = posAttr.getX(i);
        const vz = posAttr.getZ(i);
        const vy = terrainHeight(vx, vz);
        posAttr.setY(i, vy);
        const mix = THREE.MathUtils.clamp((vy + 0.36) / 14 + (Math.sin(vx * 0.06) * Math.cos(vz * 0.05) * 0.25 + 0.25), 0, 1);
        tmp.copy(colA).lerp(colB, mix);
        colors.push(tmp.r, tmp.g, tmp.b);
      }
      terrainGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      terrainGeo.computeVertexNormals();
      const terrain = new THREE.Mesh(
        terrainGeo,
        new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0 })
      );
      terrain.receiveShadow = true;
      world.add(terrain);

      // External approach highway
      const hwyTex = createRoadTexture('horizontal', 12);
      const hwy = new THREE.Mesh(
        new THREE.BoxGeometry(260, 0.08, 8.6),
        new THREE.MeshStandardMaterial({ map: hwyTex, roughness: 0.88 })
      );
      hwy.position.set(0, -0.3, 39.2);
      hwy.receiveShadow = true;
      world.add(hwy);

      // Connector driveway into Gatehouse
      const gateDrive = new THREE.Mesh(
        new THREE.BoxGeometry(7.2, 0.08, 9.6),
        new THREE.MeshStandardMaterial({ map: createRoadTexture('vertical', 2), roughness: 0.88 })
      );
      gateDrive.position.set(0, -0.14, 32.2);
      gateDrive.receiveShadow = true;
      world.add(gateDrive);

      // 2. Sanctioned Township Plinth (warm limestone retaining curb around lush grass)
      const plinthTurf = createTurfTexture('#639a5f', 'rgba(255,255,255,0.03)', 'rgba(0,0,0,0.03)', 7);
      const plinth = new THREE.Mesh(
        new THREE.BoxGeometry(82.4, 0.34, 64.4),
        new THREE.MeshStandardMaterial({ map: plinthTurf, roughness: 0.94 })
      );
      plinth.position.y = -0.19;
      plinth.receiveShadow = true;
      world.add(plinth);

      const plinthTrim = new THREE.Mesh(
        new THREE.BoxGeometry(83.6, 0.24, 65.6),
        new THREE.MeshStandardMaterial({ color: 0xd8d1c4, roughness: 0.84 })
      );
      plinthTrim.position.y = -0.26;
      world.add(plinthTrim);

      // 3. Urban Asphalt Avenues & Raised Limestone Sidewalks
      const rH6 = new THREE.MeshStandardMaterial({ map: createRoadTexture('horizontal', 6), roughness: 0.86 });
      const rH5 = new THREE.MeshStandardMaterial({ map: createRoadTexture('horizontal', 5), roughness: 0.86 });
      const rV4 = new THREE.MeshStandardMaterial({ map: createRoadTexture('vertical', 4), roughness: 0.86 });
      const rV1 = new THREE.MeshStandardMaterial({ map: createRoadTexture('vertical', 1.5), roughness: 0.86 });
      const rPlain = new THREE.MeshStandardMaterial({ map: createRoadTexture('plain', 1), roughness: 0.86 });
      const walkMat = new THREE.MeshStandardMaterial({ map: createLimestoneTexture(5, 2), roughness: 0.82 });

      const addRoad = (x: number, z: number, w: number, d: number, m: THREE.Material, yTop = 0.04) => {
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, d), m);
        mesh.position.set(x, yTop - 0.03, z);
        mesh.receiveShadow = true;
        world.add(mesh);
      };

      addRoad(0, -26.4, 76.0, 5.2, rH6);
      addRoad(0, 26.4, 76.0, 5.2, rH6);
      addRoad(-35.4, 0, 5.2, 58.0, rV4);
      addRoad(35.4, 0, 5.2, 58.0, rV4);
      addRoad(0, -8.7, 65.8, 4.6, rH5);
      addRoad(0, 8.7, 65.8, 4.6, rH5);
      addRoad(0, -17.4, 6.0, 12.8, rV1);
      addRoad(0, 17.4, 6.0, 12.8, rV1);

      // Clean junction patches
      const junctions: Array<[number, number, number, number]> = [
        [-35.4, -26.4, 5.2, 5.2], [35.4, -26.4, 5.2, 5.2],
        [-35.4, 26.4, 5.2, 5.2], [35.4, 26.4, 5.2, 5.2],
        [0, -26.4, 6.0, 5.2], [0, 26.4, 6.0, 5.2],
        [0, -8.7, 6.0, 4.6], [0, 8.7, 6.0, 4.6],
        [-35.4, -8.7, 5.2, 4.6], [35.4, -8.7, 5.2, 4.6],
        [-35.4, 8.7, 5.2, 4.6], [35.4, 8.7, 5.2, 4.6],
      ];
      for (const [jx, jz, jw, jd] of junctions) addRoad(jx, jz, jw, jd, rPlain, 0.046);

      // Crisp pedestrian zebra stripes at main gate
      const stripeMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc, polygonOffset: true, polygonOffsetFactor: -2 });
      for (let i = -2; i <= 2; i++) {
        const s = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 2.0), stripeMat);
        s.rotation.x = -Math.PI / 2;
        s.position.set(i * 0.95, 0.052, 26.4);
        world.add(s);
      }

      // Warm limestone sidewalk plinths beneath each of the 4 residential blocks
      for (const b of [
        { x: -17.5, z: -16.8 }, { x: 17.5, z: -16.8 },
        { x: -17.5, z: 16.8 }, { x: 17.5, z: 16.8 },
      ]) {
        const pad = new THREE.Mesh(new THREE.BoxGeometry(28.3, 0.12, 10.9), walkMat);
        pad.position.set(b.x, 0.04, b.z);
        pad.receiveShadow = true;
        world.add(pad);
      }

      // 4. Resort-Grade Central Park + Flanking Clubhouse & Sports Court
      const parkWalk = new THREE.Mesh(new THREE.BoxGeometry(28.0, 0.12, 11.4), walkMat);
      parkWalk.position.set(0, 0.04, 0);
      parkWalk.receiveShadow = true;
      world.add(parkWalk);

      const parkLawnTex = createTurfTexture('#57995b', 'rgba(255,255,255,0.05)', 'rgba(0,0,0,0.04)', 22);
      const parkLawn = new THREE.Mesh(
        new THREE.BoxGeometry(24.8, 0.1, 8.4),
        new THREE.MeshStandardMaterial({ map: parkLawnTex, roughness: 0.9 })
      );
      parkLawn.position.set(0, 0.11, 0);
      parkLawn.receiveShadow = true;
      world.add(parkLawn);

      // Circular central promenade
      const plaza = new THREE.Mesh(
        new THREE.CylinderGeometry(4.0, 4.15, 0.1, 32),
        new THREE.MeshStandardMaterial({ color: 0xeae3d7, roughness: 0.78 })
      );
      plaza.position.set(0, 0.14, 0);
      plaza.receiveShadow = true;
      world.add(plaza);

      // Signature Centerpiece
      if (layout.envPreset === 'lakefront') {
        const poolRim = new THREE.Mesh(
          new THREE.CylinderGeometry(2.8, 2.95, 0.34, 24),
          new THREE.MeshStandardMaterial({ color: 0xeae4da, roughness: 0.7 })
        );
        poolRim.position.set(0, 0.32, 0);
        poolRim.castShadow = true;
        world.add(poolRim);
        const poolWater = new THREE.Mesh(
          new THREE.CylinderGeometry(2.45, 2.45, 0.1, 24),
          new THREE.MeshStandardMaterial({ color: 0x2da9d4, roughness: 0.12, metalness: 0.35 })
        );
        poolWater.position.set(0, 0.46, 0);
        world.add(poolWater);
        waterMeshesRef.current.push(poolWater);
      } else {
        // Contemporary timber-slat pavilion or sandstone heritage gazebo
        const pMat = new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.72 });
        for (let i = 0; i < 4; i++) {
          const a = (i * Math.PI) / 2 + Math.PI / 4;
          const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 2.5, 8), pMat);
          col.position.set(Math.cos(a) * 2.0, 1.4, Math.sin(a) * 2.0);
          col.castShadow = true;
          world.add(col);
        }
        const roof = new THREE.Mesh(
          layout.envPreset === 'heritage'
            ? new THREE.SphereGeometry(2.6, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2)
            : new THREE.BoxGeometry(5.0, 0.24, 5.0),
          new THREE.MeshStandardMaterial({ color: themes.accent, roughness: 0.62 })
        );
        roof.position.set(0, layout.envPreset === 'heritage' ? 2.65 : 2.75, 0);
        roof.castShadow = true;
        world.add(roof);
      }

      // Flanking West pocket: Modern Glass Clubhouse Pavilion + reflecting pool
      const westBase = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.12, 11.4), walkMat);
      westBase.position.set(-23.4, 0.04, 0);
      westBase.receiveShadow = true;
      world.add(westBase);

      const clubBody = new THREE.Mesh(
        new THREE.BoxGeometry(7.2, 2.7, 4.4),
        new THREE.MeshStandardMaterial({ color: 0xfaf7f2, roughness: 0.72 })
      );
      clubBody.position.set(-23.8, 1.48, -0.6);
      clubBody.castShadow = true;
      clubBody.receiveShadow = true;
      world.add(clubBody);

      const clubGlass = new THREE.Mesh(
        new THREE.BoxGeometry(5.4, 1.9, 0.12),
        villaWinMat
      );
      clubGlass.position.set(-23.8, 1.32, 1.62);
      world.add(clubGlass);

      const clubRoof = new THREE.Mesh(
        new THREE.BoxGeometry(8.4, 0.26, 5.4),
        new THREE.MeshStandardMaterial({ color: themes.accent, roughness: 0.55 })
      );
      clubRoof.position.set(-23.8, 2.95, -0.4);
      clubRoof.castShadow = true;
      world.add(clubRoof);

      const reflPool = new THREE.Mesh(
        new THREE.BoxGeometry(5.8, 0.14, 2.2),
        new THREE.MeshStandardMaterial({ color: 0x38a3cc, roughness: 0.1, metalness: 0.3 })
      );
      reflPool.position.set(-23.8, 0.15, 3.2);
      world.add(reflPool);
      waterMeshesRef.current.push(reflPool);

      // Flanking East pocket: Badminton / Pickleball Court + Shaded Seating
      const eastBase = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.12, 11.4), walkMat);
      eastBase.position.set(23.4, 0.04, 0);
      eastBase.receiveShadow = true;
      world.add(eastBase);

      const court = new THREE.Mesh(
        new THREE.BoxGeometry(9.6, 0.1, 6.0),
        new THREE.MeshStandardMaterial({ map: createCourtTexture(), roughness: 0.78 })
      );
      court.position.set(23.4, 0.13, 0);
      court.receiveShadow = true;
      world.add(court);

      // Multi-species lush landscaping (Shade Trees + Palms + Flowering Bougainvillea Shrubs)
      const treeSpots: Array<[number, number, number, 'shade' | 'palm']> = [
        [-9.2, -2.5, 1.05, 'shade'], [-6.0, 2.5, 0.9, 'palm'], [-10.8, 2.4, 0.85, 'shade'],
        [6.0, -2.5, 0.98, 'shade'], [9.6, 2.4, 1.05, 'palm'], [10.6, -2.4, 0.85, 'shade'],
        [-29.2, -3.2, 0.9, 'shade'], [-17.8, 3.0, 0.85, 'palm'], [-18.2, -3.2, 0.85, 'shade'],
        [17.6, -3.1, 0.88, 'palm'], [29.4, 3.0, 0.96, 'shade'], [29.2, -3.0, 0.82, 'palm'],
        [-39.2, -16, 1.05, 'shade'], [-39.2, 0, 0.92, 'palm'], [-39.2, 16, 1.04, 'shade'],
        [39.2, -16, 1.05, 'shade'], [39.2, 0, 0.92, 'palm'], [39.2, 16, 1.04, 'shade'],
        [-21, -29.8, 0.95, 'shade'], [-9, -29.8, 0.85, 'palm'], [9, -29.8, 0.88, 'palm'], [21, -29.8, 0.94, 'shade'],
        [-20, 29.8, 0.9, 'palm'], [20, 29.8, 0.9, 'palm'],
        [-10, 32.8, 0.82, 'shade'], [10, 32.8, 0.82, 'shade'],
      ];
      for (const [tx, tz, ts, kind] of treeSpots) {
        const t = kind === 'palm' ? buildPalmTree(ts) : buildShadeTree(ts, themes.leaf1, themes.leaf2);
        t.position.set(tx, 0.08, tz);
        world.add(t);
      }

      // Flowering shrub accents along central park corners
      for (const [sx, sz] of [[-12.2, -3.4], [-12.2, 3.4], [12.2, -3.4], [12.2, 3.4], [-5.2, -2.8], [5.2, 2.8]]) {
        const sh = buildShrub(themes.shrub, 0.95);
        sh.position.set(sx, 0.14, sz);
        world.add(sh);
      }

      // Modern warm streetlamps
      for (const [lx, lz, rot] of [
        [-3.25, -17.5, 0], [3.25, -17.5, Math.PI],
        [-3.25, 17.5, 0], [3.25, 17.5, Math.PI],
        [-14, -6.1, -Math.PI / 2], [14, -6.1, -Math.PI / 2],
        [-14, 6.1, Math.PI / 2], [14, 6.1, Math.PI / 2],
      ] as Array<[number, number, number]>) {
        const lamp = buildModernLamp(bulbMat);
        lamp.position.set(lx, 0.05, lz);
        lamp.rotation.y = rot;
        world.add(lamp);
      }

      // 5. Refined Compound Walls + Architectural Cantilevered Gatehouse
      const wallMat = new THREE.MeshStandardMaterial({ color: 0xe9e4da, roughness: 0.86 });
      const capMat = new THREE.MeshStandardMaterial({ color: themes.accent, roughness: 0.6 });
      const addWall = (x: number, z: number, w: number, d: number) => {
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, 1.45, d), wallMat);
        mesh.position.set(x, 0.68, z);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        world.add(mesh);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, 0.14, d + 0.12), capMat);
        cap.position.set(x, 1.44, z);
        world.add(cap);
      };
      addWall(0, -31.0, 81.6, 0.52);
      addWall(-40.5, 0, 0.52, 62.5);
      addWall(40.5, 0, 0.52, 62.5);
      addWall(-22.5, 31.0, 36.2, 0.52);
      addWall(22.5, 31.0, 36.2, 0.52);

      // Grand Cantilevered Gatehouse
      const stoneMat = new THREE.MeshStandardMaterial({ color: 0xede6da, roughness: 0.72 });
      const darkTrim = new THREE.MeshStandardMaterial({ color: 0x262b33, roughness: 0.55 });
      for (const s of [-1, 1]) {
        const pier = new THREE.Mesh(new THREE.BoxGeometry(1.4, 4.2, 1.8), stoneMat);
        pier.position.set(s * 4.6, 2.0, 31.0);
        pier.castShadow = true;
        world.add(pier);
      }
      // Security glass cabin on west pier
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.1, 2.0), villaWinMat);
      cabin.position.set(-5.8, 1.05, 31.0);
      world.add(cabin);

      const canopy = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.55, 3.2), darkTrim);
      canopy.position.set(0, 4.35, 31.0);
      canopy.castShadow = true;
      world.add(canopy);

      const signBox = new THREE.Mesh(new THREE.BoxGeometry(9.6, 1.45, 0.45), stoneMat);
      signBox.position.set(0, 5.15, 31.0);
      signBox.castShadow = true;
      world.add(signBox);

      const signTex = createGateSignTexture(layout.name);
      const sFront = new THREE.Mesh(new THREE.PlaneGeometry(9.2, 1.25), new THREE.MeshBasicMaterial({ map: signTex }));
      sFront.position.set(0, 5.15, 31.25);
      world.add(sFront);
      const sBack = new THREE.Mesh(new THREE.PlaneGeometry(9.2, 1.25), new THREE.MeshBasicMaterial({ map: signTex }));
      sBack.rotation.y = Math.PI;
      sBack.position.set(0, 5.15, 30.75);
      world.add(sBack);

      // 6. Signature Layout Backdrop Scenery
      if (layout.envPreset === 'lakefront') {
        const lake = new THREE.Mesh(
          new THREE.PlaneGeometry(66, 118),
          new THREE.MeshStandardMaterial({ color: 0x2692c2, roughness: 0.14, metalness: 0.35 })
        );
        lake.rotation.x = -Math.PI / 2;
        lake.position.set(78, -0.22, -4);
        world.add(lake);
        waterMeshesRef.current.push(lake);
        const deck = new THREE.Mesh(new THREE.BoxGeometry(10, 0.25, 4.5), new THREE.MeshStandardMaterial({ color: 0x8d6342, roughness: 0.85 }));
        deck.position.set(47, -0.05, 0);
        world.add(deck);
      } else if (layout.envPreset === 'plateau') {
        const fortMat = new THREE.MeshStandardMaterial({ color: 0xb17d60, roughness: 0.92 });
        const fortWall = new THREE.Mesh(new THREE.BoxGeometry(40, 9.5, 5.5), fortMat);
        fortWall.position.set(-24, 4.2, -74);
        fortWall.castShadow = true;
        world.add(fortWall);
        for (const ox of [-44, -24, -4]) {
          const bastion = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.9, 11.4, 14), fortMat);
          bastion.position.set(ox, 5.2, -72);
          world.add(bastion);
        }
      }

      // 7. Miniature cruising cars for living architectural scale
      const carColors = [0xffffff, 0xc94235, 0x3b658f];
      const carConfigs: Array<{ path: 'highway' | 'ring'; phase: number; speed: number; dir: 1 | -1 }> = [
        { path: 'highway', phase: 12, speed: 6.5, dir: 1 },
        { path: 'highway', phase: 68, speed: 5.2, dir: -1 },
        { path: 'ring', phase: 0.15, speed: 1.0, dir: 1 },
      ];
      carConfigs.forEach((cfg, idx) => {
        const car = buildCar(carColors[idx]);
        world.add(car);
        carsRef.current.push({ group: car, ...cfg });
      });

      // 8. Build 20 Architectural Plot Parcels + Optional Villa Concepts + Floating Beacon
      // Neutral light mowed turf map so material.color applies exact luminous architectural hue
      const neutralPlotTurf = createTurfTexture('#f2f4f2', 'rgba(255,255,255,0.22)', 'rgba(0,0,0,0.06)', 14);

      for (const plot of layout.plots) {
        const st = latestRef.current.statusMap[plot.id] ?? plot.defaultStatus;
        const slabGeo = new THREE.BoxGeometry(plot.wM, 0.28, plot.dM);
        const slabMat = new THREE.MeshStandardMaterial({
          map: neutralPlotTurf,
          color: new THREE.Color(ARCH_STATUS_HEX[st]),
          roughness: 0.65,
          metalness: 0.02,
        });
        const slab = new THREE.Mesh(slabGeo, slabMat);
        const baseY = 0.24;
        slab.position.set(plot.x, baseY, plot.z);
        slab.castShadow = true;
        slab.receiveShadow = true;
        world.add(slab);

        // Crisp warm-cream boundary coping outline
        const copingMat = new THREE.LineBasicMaterial({ color: 0xfefdf9, transparent: true, opacity: 0.85 });
        const coping = new THREE.LineSegments(new THREE.EdgesGeometry(slabGeo), copingMat);
        coping.position.copy(slab.position);
        world.add(coping);

        // Refined translucent architectural number plaque (no bulky black sticker!)
        const plaqueMat = new THREE.MeshBasicMaterial({
          map: createPlotPlaqueTexture(plot),
          transparent: true,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -3,
          polygonOffsetUnits: -3,
        });
        const plaque = new THREE.Mesh(
          new THREE.PlaneGeometry(Math.min(plot.wM * 0.94, 4.5), Math.min(plot.dM * 0.86, 6.8)),
          plaqueMat
        );
        plaque.rotation.x = -Math.PI / 2;
        plaque.position.set(plot.x, baseY + 0.2, plot.z);
        world.add(plaque);

        // Architectural selection beacon & crisp white frame
        const beaconGroup = new THREE.Group();
        beaconGroup.position.set(plot.x, baseY + 0.17, plot.z);
        const frameMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95 });
        const frame = new THREE.LineSegments(
          new THREE.EdgesGeometry(new THREE.BoxGeometry(plot.wM + 0.45, 0.18, plot.dM + 0.45)),
          frameMat
        );
        beaconGroup.add(frame);

        const beaconMat = new THREE.MeshBasicMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0.85,
        });
        const pinStem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.2, 8), beaconMat);
        pinStem.position.set(0, 1.75, 0);
        beaconGroup.add(pinStem);
        const pinOrb = new THREE.Mesh(
          new THREE.SphereGeometry(0.45, 16, 12),
          new THREE.MeshBasicMaterial({ color: 0xd93829 })
        );
        pinOrb.position.set(0, 3.45, 0);
        beaconGroup.add(pinOrb);
        beaconGroup.visible = plot.id === latestRef.current.selectedPlotId;
        world.add(beaconGroup);

        // Optional contemporary courtyard villa preview massing
        const villa = buildVillaModel(plot.wM, plot.dM, villaWinMat);
        villa.position.set(plot.x, baseY + 0.14, plot.z);
        villa.rotation.y = plot.z < 0 ? 0 : Math.PI;
        villa.scale.y = 0.001;
        villa.visible = false;
        world.add(villa);

        entriesRef.current.push({
          plot, slab, slabMat, coping, copingMat, plaque, plaqueMat, beaconGroup, beaconMat, frameMat, villa, baseY,
        });
      }

      scene.add(world);
      renderer.shadowMap.needsUpdate = true;

      syncPlots(entriesRef.current, latestRef.current.statusMap, latestRef.current.filteredPlotIds, latestRef.current.selectedPlotId);
    }, [layout]);

    // Instant reactive sync when filters / statuses / selection change
    useEffect(() => {
      syncPlots(entriesRef.current, statusMap, filteredPlotIds, selectedPlotId);
    }, [statusMap, filteredPlotIds, selectedPlotId]);

    const hoverCost = hoveredInfo ? calculatePlotCost(hoveredInfo.plot, layout.ratePerSqFt) : null;
    const hoverStatus = hoveredInfo ? statusMap[hoveredInfo.plot.id] ?? hoveredInfo.plot.defaultStatus : null;

    if (webglUnavailable) {
      return (
        <div className="flex h-full min-h-[380px] flex-col items-center justify-center bg-[var(--bg-subtle)] p-8 text-center">
          <p className="font-display text-lg font-bold text-[var(--ink)]">3D preview unavailable</p>
          <p className="mt-2 text-sm text-[var(--ink-secondary)]">Switch to List View to browse all 20 plots cleanly.</p>
        </div>
      );
    }

    return (
      <div className="relative h-full w-full overflow-hidden select-none">
        <div ref={containerRef} className="h-full w-full" />

        {hoveredInfo && hoverCost && hoverStatus && (
          <div
            className="pointer-events-none absolute z-20 hidden w-52 rounded-2xl border border-[var(--border)] bg-[var(--bg)]/95 p-3 text-xs shadow-xl backdrop-blur-sm sm:block"
            style={{
              left: Math.min(hoveredInfo.x + 14, hoveredInfo.containerW - 220),
              top: Math.max(12, hoveredInfo.y - 106),
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-display text-sm font-bold text-[var(--ink)]">Plot #{hoveredInfo.plot.number}</span>
              <span
                className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold"
                style={{ backgroundColor: STATUS_META[hoverStatus].softBg, color: STATUS_META[hoverStatus].color }}
              >
                {STATUS_META[hoverStatus].label}
              </span>
            </div>
            <div className="mt-1 flex items-center justify-between text-[var(--ink-secondary)]">
              <span>{hoveredInfo.plot.widthFt}×{hoveredInfo.plot.depthFt} ft · {hoveredInfo.plot.areaSqFt} sf</span>
              <span className="font-bold text-[var(--ink)]">{hoveredInfo.plot.facing}</span>
            </div>
            <div className="mt-1.5 flex items-center justify-between border-t border-[var(--border)] pt-1.5">
              <span className="text-[var(--ink-muted)]">All-In Est.</span>
              <span className="font-mono-tech font-bold text-[var(--ink)]">{formatLakhs(hoverCost.totalEstimate)}</span>
            </div>
          </div>
        )}
      </div>
    );
  }
);

MasterplanScene.displayName = 'MasterplanScene';

function syncPlots(
  entries: PlotEntry[],
  statusMap: Record<string, PlotStatus>,
  filteredIds: Set<string>,
  selectedId: string | null
) {
  for (const e of entries) {
    const st = statusMap[e.plot.id] ?? e.plot.defaultStatus;
    const match = filteredIds.has(e.plot.id);
    const sel = e.plot.id === selectedId;
    const hex = new THREE.Color(ARCH_STATUS_HEX[st]);

    if (match) {
      e.slabMat.color.copy(hex);
      e.slabMat.emissive.copy(sel ? hex : new THREE.Color(0x000000));
      e.slabMat.emissiveIntensity = sel ? 0.22 : 0;
      e.slabMat.opacity = 1;
      e.slabMat.transparent = false;
      e.copingMat.opacity = sel ? 1 : 0.85;
      e.plaqueMat.opacity = 1;
    } else {
      e.slabMat.color.copy(hex).lerp(new THREE.Color(0x9ca3af), 0.78);
      e.slabMat.emissive.setHex(0x000000);
      e.slabMat.emissiveIntensity = 0;
      e.slabMat.opacity = 0.42;
      e.slabMat.transparent = true;
      e.copingMat.opacity = 0.2;
      e.plaqueMat.opacity = 0.25;
    }
    e.slabMat.needsUpdate = true;
    e.beaconGroup.visible = sel;
  }
}
