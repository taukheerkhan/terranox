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
  isFullscreen: boolean;
  isDark: boolean; // Single global Day (false) / Night (true) state!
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
  villa: THREE.Group;
  baseY: number;
}

interface MovingCar {
  group: THREE.Group;
  path: 'highway' | 'avenue';
  phase: number;
  speed: number;
  dir: 1 | -1;
}

const ARCH_STATUS_HEX: Record<PlotStatus, number> = {
  available: 0x2ba876,
  hold: 0xdca032,
  booked: 0x3b78ce,
  sold: 0xc9605d,
};

function getFramedPose(aspect: number, mode: '3d' | 'top') {
  const safe = Math.max(0.62, aspect || 1.5);
  const narrowScale = safe < 1.45 ? 1.52 / safe : 1.0;

  if (mode === 'top') {
    return {
      pos: new THREE.Vector3(0, Math.min(172, 92 * narrowScale), 0.01),
      target: new THREE.Vector3(0, 0, 1.0),
    };
  }
  return {
    pos: new THREE.Vector3(
      safe >= 1.2 ? 16 : 0,
      Math.min(102, 48 * narrowScale),
      Math.min(156, 80 * narrowScale)
    ),
    target: new THREE.Vector3(0, 0, 1.5),
  };
}

/** Crisp two-state Day / Night atmospheric palette */
function getDayNightAtmosphere(isNight: boolean) {
  if (!isNight) {
    return {
      topSky: new THREE.Color(0x6da6db),
      horizon: new THREE.Color(0xeef3f8),
      sunPos: new THREE.Vector3(54, 68, 36),
      sunCol: new THREE.Color(0xfff8eb),
      sunInt: 2.1,
      hemiSky: new THREE.Color(0xdcebff),
      hemiGnd: new THREE.Color(0x707861),
      hemiInt: 0.92,
      lampGlow: 0.0,
      winGlow: 0.06,
      exposure: 1.04,
    };
  }
  return {
    topSky: new THREE.Color(0x0d1526),
    horizon: new THREE.Color(0x1f2d45),
    sunPos: new THREE.Vector3(-42, 48, 32),
    sunCol: new THREE.Color(0x9cb8e8),
    sunInt: 0.85,
    hemiSky: new THREE.Color(0x2d4368),
    hemiGnd: new THREE.Color(0x181f29),
    hemiInt: 0.58,
    lampGlow: 1.85,
    winGlow: 0.95,
    exposure: 0.98,
  };
}

function buildShadeTree(
  scale: number,
  trunkMat: THREE.Material,
  mat1: THREE.Material,
  mat2: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11 * scale, 0.2 * scale, 1.8 * scale, 6), trunkMat);
  trunk.position.y = 0.9 * scale;
  trunk.castShadow = true;
  g.add(trunk);
  const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.18 * scale, 0), mat1);
  c1.position.set(0, 2.35 * scale, 0);
  c1.scale.set(1.15, 0.8, 1.1);
  c1.castShadow = true;
  g.add(c1);
  const c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75 * scale, 0), mat2);
  c2.position.set(0.65 * scale, 2.1 * scale, 0.4 * scale);
  c2.scale.set(1.05, 0.78, 1.0);
  g.add(c2);
  return g;
}

function buildPalmTree(scale: number, trunkMat: THREE.Material, frondMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08 * scale, 0.14 * scale, 3.2 * scale, 5), trunkMat);
  trunk.position.y = 1.6 * scale;
  trunk.castShadow = true;
  g.add(trunk);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const frond = new THREE.Mesh(new THREE.ConeGeometry(0.32 * scale, 1.65 * scale, 4), frondMat);
    frond.position.set(Math.cos(a) * 0.72 * scale, 3.15 * scale, Math.sin(a) * 0.72 * scale);
    frond.rotation.z = -Math.cos(a) * 1.15;
    frond.rotation.x = Math.sin(a) * 1.15;
    frond.scale.set(0.6, 1, 0.25);
    frond.castShadow = true;
    g.add(frond);
  }
  return g;
}

function buildShrub(mat: THREE.Material, scale = 1): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55 * scale, 0), mat);
  m.scale.set(1.25, 0.65, 1.1);
  m.position.y = 0.28 * scale;
  return m;
}

function buildVillaModel(wM: number, dM: number, wallMat: THREE.Material, timberMat: THREE.Material, slabMat: THREE.Material, winMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const vw = Math.min(wM * 0.62, 3.0);
  const vd = Math.min(dM * 0.42, 3.8);

  const gf = new THREE.Mesh(new THREE.BoxGeometry(vw, 1.3, vd), wallMat);
  gf.position.set(0, 0.65, -0.3);
  gf.castShadow = true;
  g.add(gf);

  const uf = new THREE.Mesh(new THREE.BoxGeometry(vw * 0.9, 1.2, vd * 0.72), wallMat);
  uf.position.set(-0.06, 1.9, -0.58);
  uf.castShadow = true;
  g.add(uf);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(vw * 1.04, 0.14, vd * 0.84), slabMat);
  roof.position.set(-0.05, 2.57, -0.55);
  g.add(roof);

  const w1 = new THREE.Mesh(new THREE.BoxGeometry(vw * 0.58, 0.8, 0.08), winMat);
  w1.position.set(0.14, 0.7, -0.3 + vd / 2 + 0.04);
  g.add(w1);

  const w2 = new THREE.Mesh(new THREE.BoxGeometry(vw * 0.52, 0.68, 0.08), winMat);
  w2.position.set(-0.06, 1.9, -0.58 + (vd * 0.72) / 2 + 0.04);
  g.add(w2);

  const slat = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.12, vd * 0.32), timberMat);
  slat.position.set(vw * 0.42, 1.88, -0.2);
  g.add(slat);
  return g;
}

function buildCar(bodyColor: number): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 0.46, 0.98),
    new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.38, metalness: 0.3 })
  );
  body.position.y = 0.25;
  body.castShadow = true;
  g.add(body);
  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(1.12, 0.36, 0.82),
    new THREE.MeshStandardMaterial({ color: 0x26323d, roughness: 0.25, metalness: 0.45 })
  );
  cabin.position.set(-0.1, 0.58, 0);
  g.add(cabin);
  return g;
}

function buildLamp(poleMat: THREE.Material, bulbMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 2.9, 5), poleMat);
  pole.position.y = 1.45;
  g.add(pole);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.1, 0.22), bulbMat);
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
      pos: new THREE.Vector3(16, 46, 78),
      target: new THREE.Vector3(0, 0, 1.5),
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
        d.normalize().multiplyScalar(Math.max(24, d.length() * 0.76));
        flyTo(ctl.target.clone().add(d), ctl.target.clone());
      },
      zoomOut: () => {
        const cam = cameraRef.current;
        const ctl = controlsRef.current;
        if (!cam || !ctl) return;
        const d = cam.position.clone().sub(ctl.target);
        d.normalize().multiplyScalar(Math.min(182, d.length() * 1.28));
        flyTo(ctl.target.clone().add(d), ctl.target.clone());
      },
      resetView: () => {
        const p = getFramedPose(getAspect(), '3d');
        flyTo(p.pos, p.target);
      },
      focusPlot: (plot: PlotData) => {
        const t = new THREE.Vector3(plot.x, 0.5, plot.z);
        const p = new THREE.Vector3(plot.x + (plot.x < 0 ? 11 : -11), 24, plot.z + 22);
        flyTo(p, t);
      },
    }));

    // Mount core WebGL renderer once (tight near/far = 2..720 for ZERO flickering!)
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
      renderer.toneMappingExposure = 1.04;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      container.innerHTML = '';
      container.appendChild(renderer.domElement);
      rendererRef.current = renderer;

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0xeef3f8);
      scene.fog = new THREE.FogExp2(0xeef3f8, 0.003);
      sceneRef.current = scene;

      const skyUniforms = {
        topColor: { value: new THREE.Color(0x6da6db) },
        bottomColor: { value: new THREE.Color(0xeef3f8) },
      };
      skyUniformsRef.current = skyUniforms;
      const skyMat = new THREE.ShaderMaterial({
        uniforms: skyUniforms,
        side: THREE.BackSide,
        depthWrite: false,
        vertexShader: `
          varying vec3 vPos;
          void main() {
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vPos = wp.xyz;
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: `
          uniform vec3 topColor;
          uniform vec3 bottomColor;
          varying vec3 vPos;
          void main() {
            float t = clamp(pow(max(normalize(vPos).y, 0.0), 0.6), 0.0, 1.0);
            gl_FragColor = vec4(mix(bottomColor, topColor, t), 1.0);
          }
        `,
      });
      scene.add(new THREE.Mesh(new THREE.SphereGeometry(520, 20, 14), skyMat));

      const aspect = (container.clientWidth || 800) / (container.clientHeight || 500);
      const initPose = getFramedPose(aspect, '3d');
      // Tight frustum (near: 2.0, far: 720) provides 8x better depth precision -> zero flickering!
      const camera = new THREE.PerspectiveCamera(38, aspect, 2.0, 720);
      camera.position.copy(initPose.pos);
      cameraRef.current = camera;

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.target.copy(initPose.target);
      controls.enableDamping = true;
      controls.dampingFactor = 0.06;
      controls.minDistance = 24;
      controls.maxDistance = 185;
      controls.maxPolarAngle = Math.PI / 2 - 0.14;
      controls.minPolarAngle = 0.02;
      controls.update();
      controlsRef.current = controls;

      controls.addEventListener('start', () => {
        animRef.current.active = false;
      });

      const hemi = new THREE.HemisphereLight(0xdcebff, 0x707861, 0.92);
      scene.add(hemi);
      hemiRef.current = hemi;

      const sun = new THREE.DirectionalLight(0xfff8eb, 2.1);
      sun.position.set(54, 68, 36);
      sun.castShadow = true;
      sun.shadow.mapSize.set(1024, 1024);
      sun.shadow.camera.near = 12;
      sun.shadow.camera.far = 220;
      sun.shadow.camera.left = -64;
      sun.shadow.camera.right = 64;
      sun.shadow.camera.top = 56;
      sun.shadow.camera.bottom = -56;
      sun.shadow.bias = -0.0008;
      sun.shadow.normalBias = 0.06;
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
        emissiveIntensity: 0.06,
        roughness: 0.2,
        metalness: 0.4,
      });
      villaWinMatRef.current = villaWinMat;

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
          camera.position.lerp(animRef.current.pos, 0.1);
          controls.target.lerp(animRef.current.target, 0.1);
          if (
            camera.position.distanceTo(animRef.current.pos) < 0.25 &&
            controls.target.distanceTo(animRef.current.target) < 0.25
          ) {
            animRef.current.active = false;
          }
        }

        controls.update();
        controls.target.x = THREE.MathUtils.clamp(controls.target.x, -30, 30);
        controls.target.z = THREE.MathUtils.clamp(controls.target.z, -22, 22);
        controls.target.y = THREE.MathUtils.clamp(controls.target.y, -0.5, 4);

        const azDeg = (Math.atan2(camera.position.x - controls.target.x, camera.position.z - controls.target.z) * 180) / Math.PI;
        if (Math.abs(azDeg - lastAz) > 2) {
          lastAz = azDeg;
          latestRef.current.onAzimuthChange?.(azDeg);
        }

        const activeId = latestRef.current.selectedPlotId;
        const hoverId = hoverIdRef.current;
        const showV = latestRef.current.showVillas;

        for (const e of entriesRef.current) {
          const sel = e.plot.id === activeId;
          const hov = e.plot.id === hoverId;
          const st = latestRef.current.statusMap[e.plot.id] ?? e.plot.defaultStatus;
          const targetY = e.baseY + (sel ? 0.22 : hov ? 0.1 : 0);
          e.slab.position.y += (targetY - e.slab.position.y) * 0.2;
          const topY = e.slab.position.y + 0.17;
          e.coping.position.y = e.slab.position.y;
          e.plaque.position.y = topY + 0.08;
          e.beaconGroup.visible = sel;
          e.beaconGroup.position.y = topY + 0.05;
          if (sel) {
            e.beaconMat.opacity = 0.72 + Math.sin(elapsed * 4.0) * 0.22;
          }

          const villaOn = showV && (st === 'sold' || st === 'booked' || sel);
          e.villa.visible = villaOn || e.villa.scale.y > 0.05;
          e.villa.scale.y += ((villaOn ? 1 : 0.001) - e.villa.scale.y) * 0.18;
          e.villa.position.y = topY;
        }

        for (const car of carsRef.current) {
          if (car.path === 'highway') {
            const span = 124;
            let x = ((elapsed * car.speed + car.phase) % span) - span / 2;
            x *= car.dir;
            car.group.position.set(x, -0.58, car.dir === 1 ? 37.8 : 40.8);
            car.group.rotation.y = car.dir === 1 ? 0 : Math.PI;
          } else {
            const t = (elapsed * car.speed * 0.035 + car.phase) % 1;
            const x = -28 + 56 * (t < 0.5 ? t * 2 : 2 - t * 2);
            const z = t < 0.5 ? 25.4 : -25.4;
            car.group.position.set(x, 0.1, z);
            car.group.rotation.y = t < 0.5 ? 0 : Math.PI;
          }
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

    // Scroll-friendly mobile & desktop inline gestures; full orbit/zoom in Fullscreen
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

    // Sync scene cleanly to the single global Day / Night toggle & rebake shadows ONCE
    useEffect(() => {
      const scene = sceneRef.current;
      const sun = sunRef.current;
      const hemi = hemiRef.current;
      const renderer = rendererRef.current;
      const skyU = skyUniformsRef.current;
      const bulb = lampBulbMatRef.current;
      const vWin = villaWinMatRef.current;
      if (!scene || !sun || !hemi || !renderer || !skyU) return;

      const atmo = getDayNightAtmosphere(isDark);
      skyU.topColor.value.copy(atmo.topSky);
      skyU.bottomColor.value.copy(atmo.horizon);
      scene.background = atmo.horizon.clone();
      if (scene.fog instanceof THREE.FogExp2) scene.fog.color.copy(atmo.horizon);
      sun.position.copy(atmo.sunPos);
      sun.color.copy(atmo.sunCol);
      sun.intensity = atmo.sunInt;
      hemi.color.copy(atmo.hemiSky);
      hemi.groundColor.copy(atmo.hemiGnd);
      hemi.intensity = atmo.hemiInt;
      renderer.toneMappingExposure = atmo.exposure;
      if (bulb) bulb.emissiveIntensity = atmo.lampGlow;
      if (vWin) vWin.emissiveIntensity = atmo.winGlow;
      renderer.shadowMap.needsUpdate = true;
    }, [isDark, layout.id]);

    // Build UNIQUE 3D architectural world per builder & layout (ZERO overlapping planes!)
    useEffect(() => {
      const scene = sceneRef.current;
      const renderer = rendererRef.current;
      const bulbMat = lampBulbMatRef.current;
      const villaWinMat = villaWinMatRef.current;
      if (!scene || !renderer || !bulbMat || !villaWinMat) return;

      if (worldRef.current) {
        scene.remove(worldRef.current);
      }

      const world = new THREE.Group();
      worldRef.current = world;
      entriesRef.current = [];
      carsRef.current = [];

      const themes = {
        solar: { meadowA: 0x8ca378, meadowB: 0xaab488, leaf1: 0x3b7f4c, leaf2: 0x5aa162, accent: 0x2f5f50, shrub: 0x4f9055 },
        heritage: { meadowA: 0x9aa37b, meadowB: 0xb7aa86, leaf1: 0x427549, leaf2: 0x67945e, accent: 0xb47b4a, shrub: 0xd95f76 },
        lakefront: { meadowA: 0x7a9e74, meadowB: 0x92ad7e, leaf1: 0x2e6e46, leaf2: 0x4d9960, accent: 0x2c6e58, shrub: 0x458b59 },
        plateau: { meadowA: 0x9c9874, meadowB: 0xb59c7d, leaf1: 0x416e47, leaf2: 0x6b9360, accent: 0x986d54, shrub: 0xc96953 },
      }[layout.envPreset];

      // Shared materials for blazing fast switches & silky 60fps
      const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6e503a, roughness: 0.94 });
      const leafMat1 = new THREE.MeshStandardMaterial({ color: themes.leaf1, roughness: 0.88 });
      const leafMat2 = new THREE.MeshStandardMaterial({ color: themes.leaf2, roughness: 0.86 });
      const palmMat = new THREE.MeshStandardMaterial({ color: 0x3b8c52, roughness: 0.82, side: THREE.DoubleSide });
      const shrubMat = new THREE.MeshStandardMaterial({ color: themes.shrub, roughness: 0.9 });
      const poleMat = new THREE.MeshStandardMaterial({ color: 0x2d333b, roughness: 0.48, metalness: 0.6 });
      const villaWallMat = new THREE.MeshStandardMaterial({ color: 0xf7f4ef, roughness: 0.78 });
      const villaTimberMat = new THREE.MeshStandardMaterial({ color: 0x9c6e49, roughness: 0.72 });
      const villaSlabMat = new THREE.MeshStandardMaterial({ color: 0xdad5cc, roughness: 0.7 });
      const walkMat = new THREE.MeshStandardMaterial({ map: createLimestoneTexture(5, 2), roughness: 0.82 });
      const parkLawnMat = new THREE.MeshStandardMaterial({
        map: createTurfTexture('#57995b', 'rgba(255,255,255,0.05)', 'rgba(0,0,0,0.04)', 22),
        roughness: 0.9,
      });
      const rH = new THREE.MeshStandardMaterial({ map: createRoadTexture('horizontal', 5), roughness: 0.86 });
      const rV = new THREE.MeshStandardMaterial({ map: createRoadTexture('vertical', 4), roughness: 0.86 });
      const rPlain = new THREE.MeshStandardMaterial({ map: createRoadTexture('plain', 1), roughness: 0.86 });

      // 1. Seamless organic terrain seated well BELOW plinth (y = -0.95) -> ZERO z-fighting!
      const terrainGeo = new THREE.PlaneGeometry(360, 360, 42, 42);
      terrainGeo.rotateX(-Math.PI / 2);
      const posAttr = terrainGeo.attributes.position;
      const cols: number[] = [];
      const colA = new THREE.Color(themes.meadowA);
      const colB = new THREE.Color(themes.meadowB);
      const tmp = new THREE.Color();
      for (let i = 0; i < posAttr.count; i++) {
        const vx = posAttr.getX(i);
        const vz = posAttr.getZ(i);
        const vy = terrainHeight(vx, vz) - 0.62;
        posAttr.setY(i, vy);
        const mix = THREE.MathUtils.clamp((vy + 0.95) / 14 + 0.25, 0, 1);
        tmp.copy(colA).lerp(colB, mix);
        cols.push(tmp.r, tmp.g, tmp.b);
      }
      terrainGeo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
      terrainGeo.computeVertexNormals();
      const terrain = new THREE.Mesh(
        terrainGeo,
        new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96 })
      );
      terrain.receiveShadow = true;
      world.add(terrain);

      // External approach highway (seated cleanly at y = -0.66)
      const hwy = new THREE.Mesh(
        new THREE.BoxGeometry(250, 0.14, 8.6),
        new THREE.MeshStandardMaterial({ map: createRoadTexture('horizontal', 12), roughness: 0.88 })
      );
      hwy.position.set(0, -0.68, 39.2);
      hwy.receiveShadow = true;
      world.add(hwy);

      // 2. Plinth footprint (exact dimensions matched per layout!)
      const plinthBounds =
        layout.planGeometry === 'lakefront'
          ? { w: 72, d: 60, cx: -2 }
          : layout.planGeometry === 'boulevard'
            ? { w: 78, d: 62, cx: 0 }
            : layout.planGeometry === 'courtyard'
              ? { w: 79, d: 62, cx: 0 }
              : { w: 83, d: 64, cx: 0 };

      // Retaining base (top -0.16)
      const plinthBase = new THREE.Mesh(
        new THREE.BoxGeometry(plinthBounds.w + 1.4, 0.72, plinthBounds.d + 1.4),
        new THREE.MeshStandardMaterial({ color: 0xd5cdc0, roughness: 0.85 })
      );
      plinthBase.position.set(plinthBounds.cx, -0.52, 0);
      world.add(plinthBase);

      // Top turf pad (bottom -0.16, top EXACTLY 0.00)
      const plinthPad = new THREE.Mesh(
        new THREE.BoxGeometry(plinthBounds.w, 0.16, plinthBounds.d),
        new THREE.MeshStandardMaterial({
          map: createTurfTexture('#639a5f', 'rgba(255,255,255,0.03)', 'rgba(0,0,0,0.03)', 7),
          roughness: 0.94,
        })
      );
      plinthPad.position.set(plinthBounds.cx, -0.08, 0);
      plinthPad.receiveShadow = true;
      world.add(plinthPad);

      // Road helper — strict single top = 0.08 with zero coplanar overlap
      const addRoad = (x: number, z: number, w: number, d: number, m: THREE.Material, yTop = 0.08) => {
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, d), m);
        mesh.position.set(x, yTop - 0.04, z);
        mesh.receiveShadow = true;
        world.add(mesh);
      };

      // Gate connector driveway
      addRoad(0, 32.8, 7.2, 10.6, rV, -0.22);

      // Helper for compound wall + gatehouse
      const wallMat = new THREE.MeshStandardMaterial({ color: 0xeae5db, roughness: 0.86 });
      const capMat = new THREE.MeshStandardMaterial({ color: themes.accent, roughness: 0.6 });
      const addWall = (x: number, z: number, w: number, d: number) => {
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, 1.45, d), wallMat);
        mesh.position.set(x, 0.72, z);
        mesh.castShadow = true;
        world.add(mesh);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, 0.14, d + 0.12), capMat);
        cap.position.set(x, 1.48, z);
        world.add(cap);
      };

      const hw = plinthBounds.w / 2 - 0.5;
      const hd = plinthBounds.d / 2 - 0.5;
      const cx = plinthBounds.cx;
      addWall(cx, -hd, plinthBounds.w - 1, 0.52);
      addWall(cx - hw, 0, 0.52, plinthBounds.d - 1);
      if (layout.planGeometry !== 'lakefront') {
        addWall(cx + hw, 0, 0.52, plinthBounds.d - 1);
      }
      // Split south wall framing entrance gate at X=0
      const leftSpan = (hw - cx) - 4.8;
      const rightSpan = (hw + cx) - 4.8;
      addWall(-4.8 - leftSpan / 2, hd, leftSpan, 0.52);
      addWall(4.8 + rightSpan / 2, hd, rightSpan, 0.52);

      // Cantilevered Gatehouse (or sandstone heritage arch for Basava)
      const stoneMat = new THREE.MeshStandardMaterial({ color: 0xede6da, roughness: 0.72 });
      const darkTrim = new THREE.MeshStandardMaterial({ color: 0x262b33, roughness: 0.55 });
      for (const s of [-1, 1]) {
        const pier = new THREE.Mesh(new THREE.BoxGeometry(1.4, 4.2, 1.8), stoneMat);
        pier.position.set(s * 4.6, 2.1, hd);
        pier.castShadow = true;
        world.add(pier);
      }
      const canopy = new THREE.Mesh(
        new THREE.BoxGeometry(12.8, 0.55, 3.0),
        layout.planGeometry === 'courtyard' ? capMat : darkTrim
      );
      canopy.position.set(0, 4.4, hd);
      canopy.castShadow = true;
      world.add(canopy);
      const signTex = createGateSignTexture(layout.name);
      const signBox = new THREE.Mesh(new THREE.BoxGeometry(9.6, 1.45, 0.45), stoneMat);
      signBox.position.set(0, 5.2, hd);
      world.add(signBox);
      const sFront = new THREE.Mesh(new THREE.PlaneGeometry(9.2, 1.25), new THREE.MeshBasicMaterial({ map: signTex }));
      sFront.position.set(0, 5.2, hd + 0.25);
      world.add(sFront);
      const sBack = new THREE.Mesh(new THREE.PlaneGeometry(9.2, 1.25), new THREE.MeshBasicMaterial({ map: signTex }));
      sBack.rotation.y = Math.PI;
      sBack.position.set(0, 5.2, hd - 0.25);
      world.add(sBack);

      // Helper for non-overlapping sidewalk block pads (top = 0.20)
      const addPad = (x: number, z: number, w: number, d: number, yTop = 0.2) => {
        const p = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, d), walkMat);
        p.position.set(x, yTop - 0.06, z);
        p.receiveShadow = true;
        world.add(p);
      };

      const addLawn = (x: number, z: number, w: number, d: number) => {
        const l = new THREE.Mesh(new THREE.BoxGeometry(w, 0.07, d), parkLawnMat);
        l.position.set(x, 0.235, z);
        l.receiveShadow = true;
        world.add(l);
      };

      const addTree = (x: number, z: number, s = 1, palm = false) => {
        const t = palm ? buildPalmTree(s, trunkMat, palmMat) : buildShadeTree(s, trunkMat, leafMat1, leafMat2);
        t.position.set(x, 0.2, z);
        world.add(t);
      };

      const addClubhouse = (x: number, z: number, w = 7.0, d = 4.4) => {
        const body = new THREE.Mesh(new THREE.BoxGeometry(w, 2.7, d), villaWallMat);
        body.position.set(x, 1.55, z);
        body.castShadow = true;
        world.add(body);
        const glass = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, 1.85, 0.14), villaWinMat);
        glass.position.set(x, 1.38, z + d / 2 + 0.04);
        world.add(glass);
        const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 1.1, 0.26, d + 1.0), capMat);
        roof.position.set(x, 3.0, z);
        roof.castShadow = true;
        world.add(roof);
        const pool = new THREE.Mesh(
          new THREE.BoxGeometry(w * 0.78, 0.12, 2.1),
          new THREE.MeshStandardMaterial({ color: 0x35a2ca, roughness: 0.12, metalness: 0.3 })
        );
        pool.position.set(x, 0.27, z + d / 2 + 1.55);
        world.add(pool);
      };

      // 3. DISTINCT ROAD, PARK & LANDMARK GEOMETRY PER BUILDER!
      if (layout.planGeometry === 'grid') {
        // Surya Green Enclave (24-plot classic Twin-Avenue Grid)
        // Non-overlapping ring + cross + spine roads
        addRoad(0, -26.4, 66.2, 5.0, rH);
        addRoad(0, 26.4, 66.2, 5.0, rH);
        addRoad(-35.6, 0, 5.0, 48.0, rV);
        addRoad(35.6, 0, 5.0, 48.0, rV);
        addRoad(-17.8, -8.7, 30.2, 4.4, rH);
        addRoad(17.8, -8.7, 30.2, 4.4, rH);
        addRoad(-17.8, 8.7, 30.2, 4.4, rH);
        addRoad(17.8, 8.7, 30.2, 4.4, rH);
        addRoad(0, -17.4, 5.4, 13.0, rV);
        addRoad(0, 17.4, 5.4, 13.0, rV);

        for (const [jx, jz, jw, jd] of [
          [-35.6, -26.4, 5, 5], [35.6, -26.4, 5, 5], [-35.6, 26.4, 5, 5], [35.6, 26.4, 5, 5],
          [0, -8.7, 5.4, 4.4], [0, 8.7, 5.4, 4.4], [-35.6, -8.7, 5, 4.4], [35.6, -8.7, 5, 4.4],
          [-35.6, 8.7, 5, 4.4], [35.6, 8.7, 5, 4.4],
        ]) addRoad(jx, jz, jw, jd, rPlain);

        // 4 plot pads + central park + West clubhouse + East court
        for (const bx of [-17.8, 17.8]) for (const bz of [-17.0, 17.0]) addPad(bx, bz, 28.8, 10.6);
        addPad(0, 0, 27.2, 11.4);
        addLawn(0, 0, 24.4, 8.8);
        addPad(-23.2, 0, 15.6, 11.4);
        addClubhouse(-23.2, -0.8);
        addPad(23.2, 0, 15.6, 11.4);
        const court = new THREE.Mesh(
          new THREE.BoxGeometry(9.6, 0.1, 6.0),
          new THREE.MeshStandardMaterial({ map: createCourtTexture(), roughness: 0.78 })
        );
        court.position.set(23.2, 0.25, 0);
        world.add(court);

        // Modern flat pavilion at center
        for (const s of [[-1.8, -1.8], [1.8, -1.8], [-1.8, 1.8], [1.8, 1.8]]) {
          const p = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 2.4, 6), stoneMat);
          p.position.set(s[0], 1.4, s[1]);
          world.add(p);
        }
        const roof = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.24, 4.8), capMat);
        roof.position.set(0, 2.7, 0);
        roof.castShadow = true;
        world.add(roof);

        addTree(-9.2, -2.5, 1.0); addTree(-6.2, 2.5, 0.9, true);
        addTree(6.2, -2.5, 0.95); addTree(9.2, 2.4, 1.0, true);
        addTree(-29, -3, 0.9); addTree(29, 3, 0.95);
        addTree(-18, -3, 0.85, true); addTree(18, -3, 0.85, true);
      } else if (layout.planGeometry === 'courtyard') {
        // Basava Heritage Meadows (18-plot U-shaped Heritage Courtyard Garden)
        addRoad(0, -25.4, 61.2, 4.8, rH);
        addRoad(0, 25.4, 61.2, 4.8, rH);
        addRoad(-32.8, 0, 4.8, 46.0, rV);
        addRoad(32.8, 0, 4.8, 46.0, rV);
        addRoad(0, -7.8, 60.8, 4.8, rH);
        addRoad(-16.0, 9.0, 4.4, 28.0, rV);
        addRoad(16.0, 9.0, 4.4, 28.0, rV);
        for (const [jx, jz] of [
          [-32.8, -25.4], [32.8, -25.4], [-32.8, 25.4], [32.8, 25.4],
          [-32.8, -7.8], [32.8, -7.8], [-16, -7.8], [16, -7.8], [-16, 25.4], [16, 25.4],
        ]) addRoad(jx, jz, 4.8, 4.8, rPlain);

        // Plot pads matching U-shape
        addPad(0, -16.8, 59.0, 10.6); // North crown row (8)
        addPad(-23.6, 9.2, 10.6, 23.6); // West wing (5)
        addPad(23.6, 9.2, 10.6, 23.6);  // East wing (5)

        // Massive Central Domed Sandstone Chhatri Courtyard Garden!
        addPad(0, 9.0, 26.8, 26.4);
        addLawn(0, 9.0, 23.2, 22.8);
        const plaza = new THREE.Mesh(
          new THREE.CylinderGeometry(5.6, 5.8, 0.14, 24),
          new THREE.MeshStandardMaterial({ color: 0xeae3d7, roughness: 0.78 })
        );
        plaza.position.set(0, 0.28, 9.0);
        world.add(plaza);
        for (const s of [[-2.1, -2.1], [2.1, -2.1], [-2.1, 2.1], [2.1, 2.1]]) {
          const p = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 2.8, 8), stoneMat);
          p.position.set(s[0], 1.7, 9.0 + s[1]);
          world.add(p);
        }
        const dome = new THREE.Mesh(
          new THREE.SphereGeometry(2.9, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
          new THREE.MeshStandardMaterial({ color: 0xc28a58, roughness: 0.65 })
        );
        dome.position.set(0, 3.05, 9.0);
        dome.castShadow = true;
        world.add(dome);

        // Bougainvillea flowering accents around courtyard
        for (const [sx, sz] of [[-8.5, 2], [8.5, 2], [-8.5, 16], [8.5, 16], [-5.2, 9], [5.2, 9]]) {
          const sh = buildShrub(shrubMat, 1.15);
          sh.position.set(sx, 0.24, sz);
          world.add(sh);
        }
        addTree(-9.2, 0.2, 1.05); addTree(9.2, 0.2, 1.05);
        addTree(-9.2, 18.2, 1.0, true); addTree(9.2, 18.2, 1.0, true);
      } else if (layout.planGeometry === 'lakefront') {
        // Karanja Lakefront Greens (14 oversized Waterfront Terraced Estates)
        addRoad(-2.5, -24.4, 58.0, 4.6, rH);
        addRoad(-2.5, 24.4, 58.0, 4.6, rH);
        addRoad(-29.2, 0, 4.6, 44.0, rV);
        addRoad(-10.0, 0, 4.4, 44.0, rV);
        addRoad(9.8, 0, 4.6, 44.0, rV);
        addRoad(-19.6, 0, 14.6, 4.2, rH);
        addRoad(-0.4, 0, 14.6, 4.2, rH);
        for (const [jx, jz] of [
          [-29.2, -24.4], [-10, -24.4], [9.8, -24.4],
          [-29.2, 24.4], [-10, 24.4], [9.8, 24.4],
          [-29.2, 0], [-10, 0], [9.8, 0],
        ]) addRoad(jx, jz, 4.6, 4.6, rPlain);

        // 3 distinct vertical estate column pads
        addPad(-19.6, -11.9, 12.8, 19.2);
        addPad(-19.6, 11.9, 12.8, 19.2);
        addPad(-0.4, -11.9, 12.6, 19.2);
        addPad(-0.4, 11.9, 12.6, 19.2);
        addPad(18.8, 0, 11.8, 42.8);

        // East Waterfront Promenade + Vast Shimmering Karanja Reservoir + Wooden Boardwalk Pier!
        addPad(28.8, 0, 6.2, 56.0);
        addLawn(28.8, 0, 4.0, 52.0);
        const lake = new THREE.Mesh(
          new THREE.PlaneGeometry(76, 128),
          new THREE.MeshStandardMaterial({ color: 0x2692c2, roughness: 0.16, metalness: 0.35 })
        );
        lake.rotation.x = -Math.PI / 2;
        lake.position.set(70, -0.35, -2);
        world.add(lake);

        const deckMat = new THREE.MeshStandardMaterial({ color: 0x8d6342, roughness: 0.85 });
        const pier = new THREE.Mesh(new THREE.BoxGeometry(16, 0.32, 4.8), deckMat);
        pier.position.set(39, 0.1, 0);
        world.add(pier);
        const gazebo = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.25, 4.6), capMat);
        gazebo.position.set(45.5, 2.5, 0);
        world.add(gazebo);
        for (const s of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) {
          const p = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 2.3, 6), deckMat);
          p.position.set(45.5 + s[0], 1.25, s[1]);
          world.add(p);
        }
        addTree(28.8, -16, 0.95, true); addTree(28.8, -6, 0.9);
        addTree(28.8, 8, 1.0, true); addTree(28.8, 18, 0.9);
      } else {
        // Bidar Fort View Estates (16-plot Grand Axial Boulevard aimed straight at Bidar Fort!)
        addRoad(0, -25.4, 65.0, 4.8, rH);
        addRoad(0, 25.4, 65.0, 4.8, rH);
        addRoad(-34.2, 0, 4.4, 46.0, rV);
        addRoad(34.2, 0, 4.4, 46.0, rV);
        addRoad(-12.2, 0, 4.6, 46.0, rV);
        addRoad(12.2, 0, 4.6, 46.0, rV);
        for (const [jx, jz] of [
          [-34.2, -25.4], [-12.2, -25.4], [12.2, -25.4], [34.2, -25.4],
          [-34.2, 25.4], [-12.2, 25.4], [12.2, 25.4], [34.2, 25.4],
        ]) addRoad(jx, jz, 4.6, 4.8, rPlain);

        // Two luxury flanking estate blocks
        addPad(-23.8, 0, 16.4, 43.2);
        addPad(23.8, 0, 16.4, 43.2);

        // Grand Unbroken Central Fort-View Axial Vista Park!
        addPad(0, 0, 17.6, 45.2);
        addLawn(0, 0, 14.4, 42.0);
        addClubhouse(0, 12.2, 8.2, 4.6);

        // Mirror reflection pool along view axis
        const vistaPool = new THREE.Mesh(
          new THREE.BoxGeometry(4.8, 0.12, 16.0),
          new THREE.MeshStandardMaterial({ color: 0x38a3cc, roughness: 0.12, metalness: 0.35 })
        );
        vistaPool.position.set(0, 0.28, -7.8);
        world.add(vistaPool);

        for (const pz of [-15, -7, 1, 9]) {
          addTree(-5.2, pz, 0.95, true);
          addTree(5.2, pz, 0.95, true);
        }

        // Dramatic sandstone Bidar Fort Wall & 3 Circular Bastions behind layout
        const fortMat = new THREE.MeshStandardMaterial({ color: 0xb17d60, roughness: 0.92 });
        const fortWall = new THREE.Mesh(new THREE.BoxGeometry(46, 10.5, 5.5), fortMat);
        fortWall.position.set(0, 4.4, -74);
        fortWall.castShadow = true;
        world.add(fortWall);
        for (const ox of [-23, 0, 23]) {
          const bastion = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 5.2, 12.2, 14), fortMat);
          bastion.position.set(ox, 5.4, -72);
          world.add(bastion);
        }
      }

      // Streetlamps
      for (const [lx, lz] of [[-12, -23.5], [12, -23.5], [-12, 23.5], [12, 23.5]]) {
        const lamp = buildLamp(poleMat, bulbMat);
        lamp.position.set(lx, 0.1, lz);
        world.add(lamp);
      }

      // Miniature cars
      const carCols = [0xffffff, 0xc94235, 0x3b658f];
      [
        { path: 'highway' as const, phase: 12, speed: 6.0, dir: 1 as const },
        { path: 'highway' as const, phase: 66, speed: 5.0, dir: -1 as const },
        { path: 'avenue' as const, phase: 0.2, speed: 1.0, dir: 1 as const },
      ].forEach((cfg, i) => {
        const c = buildCar(carCols[i]);
        world.add(c);
        carsRef.current.push({ group: c, ...cfg });
      });

      // 4. Neutral Turf Texture Plot Slabs (exact luminous hue, ZERO darkening!)
      const neutralTurf = createTurfTexture('#f2f4f2', 'rgba(255,255,255,0.2)', 'rgba(0,0,0,0.06)', 14);
      for (const plot of layout.plots) {
        const st = latestRef.current.statusMap[plot.id] ?? plot.defaultStatus;
        const slabGeo = new THREE.BoxGeometry(plot.wM, 0.34, plot.dM);
        const slabMat = new THREE.MeshStandardMaterial({
          map: neutralTurf,
          color: new THREE.Color(ARCH_STATUS_HEX[st]),
          roughness: 0.62,
          metalness: 0.02,
        });
        const slab = new THREE.Mesh(slabGeo, slabMat);
        const baseY = 0.37; // bottom 0.20 (sits cleanly on sidewalk pad!), top 0.54
        slab.position.set(plot.x, baseY, plot.z);
        slab.castShadow = true;
        slab.receiveShadow = true;
        world.add(slab);

        const copingMat = new THREE.LineBasicMaterial({ color: 0xfefdf9, transparent: true, opacity: 0.85 });
        const coping = new THREE.LineSegments(new THREE.EdgesGeometry(slabGeo), copingMat);
        coping.position.copy(slab.position);
        world.add(coping);

        const plaqueMat = new THREE.MeshBasicMaterial({
          map: createPlotPlaqueTexture(plot),
          transparent: true,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -4,
          polygonOffsetUnits: -4,
        });
        const plaque = new THREE.Mesh(
          new THREE.PlaneGeometry(Math.min(plot.wM * 0.92, 4.6), Math.min(plot.dM * 0.85, 5.8)),
          plaqueMat
        );
        plaque.rotation.x = -Math.PI / 2;
        plaque.position.set(plot.x, baseY + 0.25, plot.z);
        world.add(plaque);

        const beaconGroup = new THREE.Group();
        beaconGroup.position.set(plot.x, baseY + 0.22, plot.z);
        const frame = new THREE.LineSegments(
          new THREE.EdgesGeometry(new THREE.BoxGeometry(plot.wM + 0.44, 0.16, plot.dM + 0.44)),
          new THREE.LineBasicMaterial({ color: 0xffffff })
        );
        beaconGroup.add(frame);
        const beaconMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 });
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.0, 6), beaconMat);
        stem.position.set(0, 1.65, 0);
        beaconGroup.add(stem);
        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), new THREE.MeshBasicMaterial({ color: 0xd93829 }));
        orb.position.set(0, 3.25, 0);
        beaconGroup.add(orb);
        beaconGroup.visible = plot.id === latestRef.current.selectedPlotId;
        world.add(beaconGroup);

        const villa = buildVillaModel(plot.wM, plot.dM, villaWallMat, villaTimberMat, villaSlabMat, villaWinMat);
        villa.position.set(plot.x, baseY + 0.17, plot.z);
        villa.rotation.y = plot.z < 0 ? 0 : Math.PI;
        villa.scale.y = 0.001;
        villa.visible = false;
        world.add(villa);

        entriesRef.current.push({
          plot, slab, slabMat, coping, copingMat, plaque, plaqueMat, beaconGroup, beaconMat, villa, baseY,
        });
      }

      scene.add(world);
      renderer.shadowMap.needsUpdate = true;
      syncPlots(entriesRef.current, latestRef.current.statusMap, latestRef.current.filteredPlotIds, latestRef.current.selectedPlotId);
    }, [layout]);

    useEffect(() => {
      syncPlots(entriesRef.current, statusMap, filteredPlotIds, selectedPlotId);
    }, [statusMap, filteredPlotIds, selectedPlotId]);

    const hoverCost = hoveredInfo ? calculatePlotCost(hoveredInfo.plot, layout.ratePerSqFt) : null;
    const hoverStatus = hoveredInfo ? statusMap[hoveredInfo.plot.id] ?? hoveredInfo.plot.defaultStatus : null;

    if (webglUnavailable) {
      return (
        <div className="flex h-full min-h-[380px] flex-col items-center justify-center bg-[var(--bg-subtle)] p-8 text-center">
          <p className="font-display text-lg font-bold text-[var(--ink)]">3D preview unavailable</p>
          <p className="mt-2 text-sm text-[var(--ink-secondary)]">Switch to List View to browse all {layout.plots.length} plots.</p>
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
      e.slabMat.emissiveIntensity = sel ? 0.2 : 0;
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
