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

/** Seamless fine mowed turf texture for plots and central lawns (zero harsh checkerboard tiling) */
export function createTurfTexture(
  baseHex: string,
  stripeLight: string,
  stripeDark: string,
  seed = 11
): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const rand = rng(seed);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  // Ultra-subtle architectural lawn mowing bands
  const bandCount = 8;
  const bandH = size / bandCount;
  for (let i = 0; i < bandCount; i++) {
    ctx.fillStyle = i % 2 === 0 ? stripeLight : stripeDark;
    ctx.fillRect(0, i * bandH, size, bandH);
  }

  // Soft fine organic grain
  for (let i = 0; i < 1800; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(10,25,10,0.045)';
    ctx.fillRect(rand() * size, rand() * size, 2, 2);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Refined warm-slate urban avenue asphalt with delicate aggregate and crisp thin markings */
export function createRoadTexture(
  orientation: 'horizontal' | 'vertical' | 'plain',
  repeatCount = 4
): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const rand = rng(47);

  // Modern architectural charcoal-slate (not harsh black)
  ctx.fillStyle = '#474d56';
  ctx.fillRect(0, 0, size, size);

  // Fine mineral grain
  for (let i = 0; i < 3200; i++) {
    const v = 58 + Math.floor(rand() * 34);
    ctx.fillStyle = `rgb(${v},${v + 4},${v + 9})`;
    ctx.fillRect(rand() * size, rand() * size, 1.8, 1.8);
  }

  if (orientation !== 'plain') {
    // Delicate edge shoulder lines
    ctx.fillStyle = 'rgba(248, 250, 252, 0.34)';
    if (orientation === 'vertical') {
      ctx.fillRect(10, 0, 2.5, size);
      ctx.fillRect(size - 12.5, 0, 2.5, size);
      // Slim refined dashes
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.fillRect(size / 2 - 2, 18, 4, 62);
      ctx.fillRect(size / 2 - 2, 146, 4, 62);
    } else {
      ctx.fillRect(0, 10, size, 2.5);
      ctx.fillRect(0, size - 12.5, size, 2.5);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.fillRect(18, size / 2 - 2, 62, 4);
      ctx.fillRect(146, size / 2 - 2, 62, 4);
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
}

/** Warm cream travertine / limestone promenade paving texture */
export function createLimestoneTexture(repeatX = 5, repeatY = 2): THREE.CanvasTexture {
  const size = 256;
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
      ctx.fillRect(col * tw + off + 1.5, r * th + 1.5, tw - 3, th - 3);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Sleek translucent architectural plot number plaque (zero ugly black sticker box!) */
export function createPlotPlaqueTexture(plot: PlotData): THREE.CanvasTexture {
  const w = 256;
  const h = 384;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  // Subtle translucent soft shadow halo behind crisp white typography
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.42)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 3;

  // Plot number
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 102px "DM Sans", Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(plot.number, w / 2, h / 2 - 22);

  // Crisp dimensions subtitle
  ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.font = '600 32px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText(`${plot.widthFt}×${plot.depthFt}`, w / 2, h / 2 + 44);
  ctx.restore();

  // Delicate pill tag for East / Corner facing orientation
  const arrow: Record<Facing, string> = { North: '↑ N', South: '↓ S', East: '→ E', West: '← W' };
  const pillLabel = plot.isCorner ? `${arrow[plot.facing]} · CORNER` : arrow[plot.facing];
  ctx.font = '700 22px Inter, system-ui, sans-serif';
  const tw = ctx.measureText(pillLabel).width + 28;
  const px = (w - tw) / 2;
  const py = h / 2 - 116;

  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.beginPath();
  ctx.roundRect(px, py, tw, 36, 18);
  ctx.fill();

  ctx.fillStyle = '#1f2937';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(pillLabel, w / 2, py + 19);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Crisp architectural entrance signage board */
export function createGateSignTexture(layoutName: string): THREE.CanvasTexture {
  const w = 640;
  const h = 112;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#1f242c';
  ctx.fillRect(0, 0, w, h);

  // Thin warm bronze accent line
  ctx.fillStyle = '#d9a46c';
  ctx.fillRect(48, h - 18, w - 96, 3);

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 34px "DM Sans", Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(layoutName.toUpperCase(), w / 2, h / 2 - 4);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Subtle architectural sports court lines (badminton / pickleball) */
export function createCourtTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 160;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#3d736b';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.82)';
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
