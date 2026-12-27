import * as THREE from 'three';
import type { Facing, PlotData } from '../types';

function rng(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** Module-level texture cache so switching layouts or navigating back to 3D Map is instant */
const texCache = new Map<string, THREE.CanvasTexture>();

function cachedTexture(key: string, builder: () => THREE.CanvasTexture): THREE.CanvasTexture {
  const hit = texCache.get(key);
  if (hit) return hit;
  const tex = builder();
  texCache.set(key, tex);
  return tex;
}

/** Seamless fine mowed turf texture (cached, lightweight generation) */
export function createTurfTexture(
  baseHex: string,
  stripeLight: string,
  stripeDark: string,
  seed = 11
): THREE.CanvasTexture {
  return cachedTexture(`turf:${baseHex}:${stripeLight}:${stripeDark}:${seed}`, () => {
    const size = 128;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d')!;
    const rand = rng(seed);

    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, size, size);

    const bandCount = 8;
    const bandH = size / bandCount;
    for (let i = 0; i < bandCount; i++) {
      ctx.fillStyle = i % 2 === 0 ? stripeLight : stripeDark;
      ctx.fillRect(0, i * bandH, size, bandH);
    }

    for (let i = 0; i < 420; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(10,25,10,0.045)';
      ctx.fillRect(rand() * size, rand() * size, 2, 2);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  });
}

/** Refined warm-slate urban avenue asphalt with slim lane dashes (cached) */
export function createRoadTexture(
  orientation: 'horizontal' | 'vertical' | 'plain',
  repeatCount = 4
): THREE.CanvasTexture {
  return cachedTexture(`road:${orientation}:${repeatCount}`, () => {
    const size = 128;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d')!;
    const rand = rng(47);

    ctx.fillStyle = '#434952';
    ctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 550; i++) {
      const v = 56 + Math.floor(rand() * 32);
      ctx.fillStyle = `rgb(${v},${v + 4},${v + 9})`;
      ctx.fillRect(rand() * size, rand() * size, 1.5, 1.5);
    }

    if (orientation !== 'plain') {
      ctx.fillStyle = 'rgba(248, 250, 252, 0.36)';
      if (orientation === 'vertical') {
        ctx.fillRect(5, 0, 1.8, size);
        ctx.fillRect(size - 6.8, 0, 1.8, size);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
        ctx.fillRect(size / 2 - 1.5, 10, 3, 34);
        ctx.fillRect(size / 2 - 1.5, 74, 3, 34);
      } else {
        ctx.fillRect(0, 5, size, 1.8);
        ctx.fillRect(0, size - 6.8, size, 1.8);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
        ctx.fillRect(10, size / 2 - 1.5, 34, 3);
        ctx.fillRect(74, size / 2 - 1.5, 34, 3);
      }
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(
      orientation === 'horizontal' ? repeatCount : 1,
      orientation === 'vertical' ? repeatCount : 1
    );
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  });
}

/** Warm cream travertine / limestone promenade paving texture (cached) */
export function createLimestoneTexture(repeatX = 5, repeatY = 2): THREE.CanvasTexture {
  return cachedTexture(`limestone:${repeatX}:${repeatY}`, () => {
    const size = 128;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d')!;
    const rand = rng(91);

    ctx.fillStyle = '#e7e1d6';
    ctx.fillRect(0, 0, size, size);

    const cols = 4;
    const rows = 4;
    const tw = size / cols;
    const th = size / rows;
    for (let r = 0; r < rows; r++) {
      const off = r % 2 === 0 ? 0 : tw / 2;
      for (let col = -1; col <= cols; col++) {
        const s = 224 + Math.floor(rand() * 18);
        ctx.fillStyle = `rgb(${s},${s - 5},${s - 13})`;
        ctx.fillRect(col * tw + off + 1, r * th + 1, tw - 2, th - 2);
      }
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  });
}

/**
 * Ultra-crisp high-contrast plot number badge (14:1 contrast!)
 * Crisp white rounded card + bold obsidian numerals so EVERY number is instantly readable
 * from angled 3D, top-down, Day mode, Night mode, desktop, and 390px mobile screens.
 */
export function createPlotPlaqueTexture(plot: PlotData): THREE.CanvasTexture {
  return cachedTexture(`plaque:${plot.id}:${plot.number}:${plot.widthFt}x${plot.depthFt}:${plot.facing}:${plot.isCorner ? 1 : 0}`, () => {
    const w = 256;
    const h = 320;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d')!;
    ctx.clearRect(0, 0, w, h);

    // Subtle soft drop shadow behind crisp card
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.34)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 4;

    const cardX = 8;
    const cardY = 14;
    const cardW = w - 16;
    const cardH = h - 28;

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardW, cardH, 36);
    ctx.fill();
    ctx.restore();

    // Crisp hairline dark border for maximum sharpness
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.2)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardW, cardH, 36);
    ctx.stroke();

    // Top tiny facing badge inside card
    const arrow: Record<Facing, string> = { North: '↑ N', South: '↓ S', East: '→ E', West: '← W' };
    const topLabel = plot.isCorner ? `${arrow[plot.facing]} · C` : arrow[plot.facing];
    ctx.fillStyle = plot.facing === 'East' ? '#d93829' : '#475569';
    ctx.font = '800 34px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(topLabel, w / 2, 66);

    // Huge bold plot number
    ctx.fillStyle = '#0f172a';
    ctx.font = '900 134px "DM Sans", Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(plot.number, w / 2, 168);

    // Crisp dimensions line
    ctx.fillStyle = '#334155';
    ctx.font = '800 36px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(`${plot.widthFt}×${plot.depthFt}`, w / 2, 256);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = 8;
    tex.generateMipmaps = false;
    return tex;
  });
}

/** Crisp architectural entrance signage board (cached) */
export function createGateSignTexture(layoutName: string): THREE.CanvasTexture {
  return cachedTexture(`gate:${layoutName}`, () => {
    const w = 512;
    const h = 96;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d')!;

    ctx.fillStyle = '#1f242c';
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#d9a46c';
    ctx.fillRect(38, h - 16, w - 76, 3);

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 28px "DM Sans", Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(layoutName.toUpperCase(), w / 2, h / 2 - 4);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  });
}

/** Subtle architectural sports court lines (cached) */
export function createCourtTexture(): THREE.CanvasTexture {
  return cachedTexture('sports-court', () => {
    const w = 256;
    const h = 160;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d')!;

    ctx.fillStyle = '#3d736b';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 4;
    ctx.strokeRect(18, 18, w - 36, h - 36);
    ctx.beginPath();
    ctx.moveTo(w / 2, 18);
    ctx.lineTo(w / 2, h - 18);
    ctx.moveTo(18, h / 2);
    ctx.lineTo(w - 18, h / 2);
    ctx.moveTo(74, 18);
    ctx.lineTo(74, h - 18);
    ctx.moveTo(w - 74, 18);
    ctx.lineTo(w - 74, h - 18);
    ctx.stroke();

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  });
}

/** Gentle organic noise helper for seamless rolling Deccan hills terrain */
export function terrainHeight(x: number, z: number): number {
  const distFromCenterX = Math.max(0, Math.abs(x) - 48);
  const distFromCenterZ = Math.max(0, Math.abs(z) - 41);
  const edgeDist = Math.hypot(distFromCenterX, distFromCenterZ);
  if (edgeDist < 2) return -0.36;

  const blend = Math.min(1, (edgeDist - 2) / 55);
  const smooth = blend * blend * (3 - 2 * blend);

  const hills =
    Math.sin(x * 0.032) * Math.cos(z * 0.028) * 6.5 +
    Math.sin(x * 0.015 + 1.2) * Math.sin(z * 0.018 + 0.4) * 11.0 +
    Math.cos((x + z) * 0.048) * 2.2;

  return -0.36 + smooth * Math.max(0, hills + 4.5);
}

/** Warm up core procedural textures lazily in idle time so opening 3D Map feels instant */
export function prewarmMapTextures(): void {
  createTurfTexture('#639a5f', 'rgba(255,255,255,0.03)', 'rgba(0,0,0,0.03)', 7);
  createTurfTexture('#57995b', 'rgba(255,255,255,0.05)', 'rgba(0,0,0,0.04)', 22);
  createTurfTexture('#f2f4f2', 'rgba(255,255,255,0.2)', 'rgba(0,0,0,0.06)', 14);
  createRoadTexture('horizontal', 5);
  createRoadTexture('vertical', 4);
  createRoadTexture('plain', 1);
  createLimestoneTexture(5, 2);
}
