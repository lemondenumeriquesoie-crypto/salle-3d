import * as THREE from 'three';

/**
 * Deterministic PRNG + 2D smooth value noise / fBM for crisp, repeatable PBR maps.
 */
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createNoiseGrid(size, seed) {
  const rand = mulberry32(seed);
  const grid = new Float32Array(size * size);
  for (let i = 0; i < grid.length; i++) grid[i] = rand();
  return {
    sample(x, y) {
      const xi = ((Math.floor(x) % size) + size) % size;
      const yi = ((Math.floor(y) % size) + size) % size;
      const x1 = (xi + 1) % size;
      const y1 = (yi + 1) % size;
      const xf = x - Math.floor(x);
      const yf = y - Math.floor(y);
      const u = xf * xf * (3 - 2 * xf);
      const v = yf * yf * (3 - 2 * yf);
      const a = grid[yi * size + xi];
      const b = grid[yi * size + x1];
      const c = grid[y1 * size + xi];
      const d = grid[y1 * size + x1];
      return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
    }
  };
}

function fbm(grid, x, y, octaves = 4) {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    value += grid.sample(x * freq, y * freq) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return value / norm;
}

function heightToNormalTexture(height, size, strength = 2.0, repeatX = 1, repeatY = 1) {
  const data = new Uint8Array(size * size * 4);
  const idx = (x, y) => (((y % size) + size) % size) * size + (((x % size) + size) % size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const tl = height[idx(x - 1, y - 1)];
      const t = height[idx(x, y - 1)];
      const tr = height[idx(x + 1, y - 1)];
      const l = height[idx(x - 1, y)];
      const r = height[idx(x + 1, y)];
      const bl = height[idx(x - 1, y + 1)];
      const b = height[idx(x, y + 1)];
      const br = height[idx(x + 1, y + 1)];

      const dX = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dY = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dZ = 1.0;
      const invLen = 1 / Math.sqrt(dX * dX + dY * dY + dZ * dZ);

      const o = (y * size + x) * 4;
      data[o] = Math.round((-dX * invLen * 0.5 + 0.5) * 255);
      data[o + 1] = Math.round((-dY * invLen * 0.5 + 0.5) * 255);
      data[o + 2] = Math.round((dZ * invLen * 0.5 + 0.5) * 255);
      data[o + 3] = 255;
    }
  }

  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function finalizeTexture(tex, isColor = true, repeatX = 1, repeatY = 1, aniso = 8) {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = aniso;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createFloorTextures(maxAniso = 8) {
  const size = 256;
  const g1 = createNoiseGrid(32, 101);
  const g2 = createNoiseGrid(64, 202);
  const rand = mulberry32(303);

  const albedoData = new Uint8Array(size * size * 4);
  const roughData = new Uint8Array(size * size * 4);
  const height = new Float32Array(size * size);

  const tileCount = 2;
  const tilePx = size / tileCount;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = (x / size) * 8;
      const ny = (y / size) * 8;
      const macro = fbm(g1, nx, ny, 4);
      const micro = fbm(g2, nx * 4.5, ny * 4.5, 3);
      const grain = (rand() - 0.5) * 0.08;

      const lx = x % tilePx;
      const ly = y % tilePx;
      const dx = Math.min(lx, tilePx - lx);
      const dy = Math.min(ly, tilePx - ly);
      const edgeDist = Math.min(dx, dy);

      let jointMask = 1.0;
      let jointBevel = 0.0;
      if (edgeDist < 2.2) {
        jointMask = 0.25;
        jointBevel = -0.85;
      } else if (edgeDist < 5.0) {
        const t = (edgeDist - 2.2) / 2.8;
        jointMask = 0.55 + 0.45 * t;
        jointBevel = -0.35 * (1 - t);
      }

      const sheenPatch = fbm(g1, nx * 0.7 + 11.3, ny * 0.7 + 4.2, 3);
      const scuff = Math.max(0, fbm(g2, nx * 2.2 + 7.1, ny * 0.9 + 2.4, 3) - 0.68) * 1.4;

      const baseTone = (18 + macro * 18 + micro * 10 + grain * 26 + scuff * 14) * jointMask;
      const r = Math.min(255, Math.max(4, Math.round(baseTone * 0.97)));
      const g = Math.min(255, Math.max(4, Math.round(baseTone * 0.99)));
      const b = Math.min(255, Math.max(5, Math.round(baseTone * 1.04)));

      let rough = 0.18 + (1.0 - sheenPatch) * 0.24 + micro * 0.11 + scuff * 0.22;
      if (edgeDist < 3.5) rough = Math.max(rough, 0.84);
      rough = Math.min(0.95, Math.max(0.11, rough));

      const o = (y * size + x) * 4;
      albedoData[o] = r;
      albedoData[o + 1] = g;
      albedoData[o + 2] = b;
      albedoData[o + 3] = 255;

      const rv = Math.round(rough * 255);
      roughData[o] = rv;
      roughData[o + 1] = rv;
      roughData[o + 2] = rv;
      roughData[o + 3] = 255;

      height[y * size + x] = macro * 0.35 + micro * 0.45 + grain * 0.25 + jointBevel;
    }
  }

  const map = finalizeTexture(new THREE.DataTexture(albedoData, size, size, THREE.RGBAFormat), true, 1, 1, maxAniso);
  const roughnessMap = finalizeTexture(new THREE.DataTexture(roughData, size, size, THREE.RGBAFormat), false, 1, 1, maxAniso);
  const normalMap = heightToNormalTexture(height, size, 1.4, 1, 1);
  normalMap.anisotropy = maxAniso;

  return { map, roughnessMap, normalMap };
}

export function createConcreteWallTextures(maxAniso = 8) {
  const size = 256;
  const g1 = createNoiseGrid(32, 411);
  const g2 = createNoiseGrid(64, 512);
  const rand = mulberry32(613);

  const albedoData = new Uint8Array(size * size * 4);
  const roughData = new Uint8Array(size * size * 4);
  const height = new Float32Array(size * size);

  const panelW = size / 2;
  const panelH = size / 2;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = (x / size) * 6;
      const ny = (y / size) * 6;
      const macro = fbm(g1, nx, ny, 4);
      const streak = fbm(g1, nx * 3.5, ny * 0.45, 3);
      const micro = fbm(g2, nx * 5.0, ny * 5.0, 3);
      const pit = rand() > 0.992 ? -0.45 : 0.0;

      const px = x % panelW;
      const py = y % panelH;
      const seamX = Math.min(px, panelW - px);
      const seamY = Math.min(py, panelH - py);
      const seam = Math.min(seamX, seamY) < 2.0 ? -0.6 : 0.0;

      let tieHole = 0;
      const holeCenters = [
        [panelW * 0.25, panelH * 0.5],
        [panelW * 0.75, panelH * 0.5]
      ];
      for (const [hx, hy] of holeCenters) {
        const d = Math.hypot(px - hx, py - hy);
        if (d < 5.5) tieHole = -0.9;
        else if (d < 8.0) tieHole = -0.25;
      }

      const shade = 29 + macro * 22 + micro * 12 - streak * 8 + pit * 18 + seam * 18 + tieHole * 22;
      const c = Math.min(255, Math.max(8, Math.round(shade)));
      const o = (y * size + x) * 4;
      albedoData[o] = Math.round(c * 0.96);
      albedoData[o + 1] = Math.round(c * 0.98);
      albedoData[o + 2] = Math.min(255, Math.round(c * 1.03));
      albedoData[o + 3] = 255;

      const rough = Math.min(0.98, Math.max(0.65, 0.76 + (1 - macro) * 0.16 + micro * 0.08));
      const rv = Math.round(rough * 255);
      roughData[o] = rv;
      roughData[o + 1] = rv;
      roughData[o + 2] = rv;
      roughData[o + 3] = 255;

      height[y * size + x] = macro * 0.4 + micro * 0.35 + pit + seam + tieHole;
    }
  }

  const map = finalizeTexture(new THREE.DataTexture(albedoData, size, size, THREE.RGBAFormat), true, 4, 2, maxAniso);
  const roughnessMap = finalizeTexture(new THREE.DataTexture(roughData, size, size, THREE.RGBAFormat), false, 4, 2, maxAniso);
  const normalMap = heightToNormalTexture(height, size, 3.0, 4, 2);
  normalMap.anisotropy = maxAniso;

  return { map, roughnessMap, normalMap };
}

export function createLeatherTextures(maxAniso = 8) {
  const size = 256;
  const gMacro = createNoiseGrid(16, 701);
  const gMid = createNoiseGrid(32, 709);
  const rand = mulberry32(719);

  const cells = 28;
  const ptsX = new Float32Array(cells * cells);
  const ptsY = new Float32Array(cells * cells);
  for (let i = 0; i < cells * cells; i++) {
    ptsX[i] = rand();
    ptsY[i] = rand();
  }

  const albedoData = new Uint8Array(size * size * 4);
  const roughData = new Uint8Array(size * size * 4);
  const height = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const gx = (x / size) * cells;
      const gy = (y / size) * cells;
      const cx = Math.floor(gx);
      const cy = Math.floor(gy);

      let d1Sq = 10;
      let d2Sq = 10;
      for (let oy = -1; oy <= 1; oy++) {
        for (let ox = -1; ox <= 1; ox++) {
          const ncx = ((cx + ox) % cells + cells) % cells;
          const ncy = ((cy + oy) % cells + cells) % cells;
          const idx = ncy * cells + ncx;
          const dx = gx - (cx + ox + ptsX[idx]);
          const dy = gy - (cy + oy + ptsY[idx]);
          const distSq = dx * dx + dy * dy;
          if (distSq < d1Sq) {
            d2Sq = d1Sq;
            d1Sq = distSq;
          } else if (distSq < d2Sq) {
            d2Sq = distSq;
          }
        }
      }

      const edgeGap = Math.min(1.0, (Math.sqrt(d2Sq) - Math.sqrt(d1Sq)) * 4.2);
      const pebble = Math.pow(edgeGap, 0.55);

      const u = (x / size) * 4.0;
      const v = (y / size) * 4.0;
      const warp = fbm(gMacro, u, v, 3) * 1.4;
      const creaseWave = Math.abs(Math.sin((v * 2.2 + warp * 1.8) * Math.PI));
      const crease = Math.pow(creaseWave, 0.45);
      const wear = fbm(gMid, u * 2.1 + 3.0, v * 2.1 + 1.5, 3);

      const base = 14 + pebble * 13 + crease * 7 + wear * 8;
      const o = (y * size + x) * 4;
      albedoData[o] = Math.min(255, Math.round(base * 1.07));
      albedoData[o + 1] = Math.min(255, Math.round(base * 1.01));
      albedoData[o + 2] = Math.min(255, Math.round(base * 0.96));
      albedoData[o + 3] = 255;

      const rough = Math.min(0.88, Math.max(0.24, 0.66 - pebble * 0.28 - wear * 0.12 + (1 - crease) * 0.18));
      const rv = Math.round(rough * 255);
      roughData[o] = rv;
      roughData[o + 1] = rv;
      roughData[o + 2] = rv;
      roughData[o + 3] = 255;

      height[y * size + x] = pebble * 0.55 + crease * 0.45;
    }
  }

  const map = finalizeTexture(new THREE.DataTexture(albedoData, size, size, THREE.RGBAFormat), true, 2.5, 2.5, maxAniso);
  const roughnessMap = finalizeTexture(new THREE.DataTexture(roughData, size, size, THREE.RGBAFormat), false, 2.5, 2.5, maxAniso);
  const normalMap = heightToNormalTexture(height, size, 1.35, 2.5, 2.5);
  normalMap.anisotropy = maxAniso;

  return { map, roughnessMap, normalMap };
}

export function createRibbedKnitTextures(maxAniso = 8) {
  const size = 256;
  const albedoData = new Uint8Array(size * size * 4);
  const height = new Float32Array(size * size);
  const rand = mulberry32(808);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const rib = Math.sin((x / size) * Math.PI * 2 * 36) * 0.5 + 0.5;
      const stitch = Math.sin((y / size) * Math.PI * 2 * 64 + (x % 4) * 0.8) * 0.5 + 0.5;
      const h = rib * 0.72 + stitch * 0.18 + rand() * 0.1;
      height[y * size + x] = h;

      const c = Math.round(13 + h * 15);
      const o = (y * size + x) * 4;
      albedoData[o] = c;
      albedoData[o + 1] = c;
      albedoData[o + 2] = Math.min(255, c + 2);
      albedoData[o + 3] = 255;
    }
  }

  const map = finalizeTexture(new THREE.DataTexture(albedoData, size, size, THREE.RGBAFormat), true, 2, 1, maxAniso);
  const normalMap = heightToNormalTexture(height, size, 3.5, 2, 1);
  return { map, normalMap };
}

export function createHelmetTextures(maxAniso = 8) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#191b20';
  ctx.fillRect(0, 0, size, size);

  const rand = mulberry32(909);
  for (let i = 0; i < 650; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 4 + rand() * 26;
    const alpha = 0.02 + rand() * 0.04;
    ctx.fillStyle = rand() > 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha * 1.4})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d');
  rCtx.fillStyle = 'rgb(78,78,78)';
  rCtx.fillRect(0, 0, size, size);

  const hCanvas = document.createElement('canvas');
  hCanvas.width = size;
  hCanvas.height = size;
  const hCtx = hCanvas.getContext('2d');
  hCtx.fillStyle = 'rgb(140,140,140)';
  hCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 220; i++) {
    const x1 = rand() * size;
    const y1 = rand() * size;
    const len = 8 + rand() * 58;
    const ang = rand() * Math.PI * 2;
    const x2 = x1 + Math.cos(ang) * len;
    const y2 = y1 + Math.sin(ang) * len;
    const isDeep = rand() > 0.85;

    ctx.strokeStyle = isDeep ? 'rgba(98, 104, 114, 0.36)' : 'rgba(65, 70, 80, 0.16)';
    ctx.lineWidth = isDeep ? 1.2 : 0.65;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    rCtx.strokeStyle = isDeep ? 'rgb(165,165,165)' : 'rgb(122,122,122)';
    rCtx.lineWidth = isDeep ? 1.5 : 0.8;
    rCtx.beginPath();
    rCtx.moveTo(x1, y1);
    rCtx.lineTo(x2, y2);
    rCtx.stroke();

    hCtx.strokeStyle = isDeep ? 'rgb(50,50,50)' : 'rgb(100,100,100)';
    hCtx.lineWidth = isDeep ? 1.4 : 0.8;
    hCtx.beginPath();
    hCtx.moveTo(x1, y1);
    hCtx.lineTo(x2, y2);
    hCtx.stroke();
  }

  const hPixels = hCtx.getImageData(0, 0, size, size).data;
  const height = new Float32Array(size * size);
  for (let i = 0; i < size * size; i++) height[i] = hPixels[i * 4] / 255;

  const map = finalizeTexture(new THREE.CanvasTexture(canvas), true, 1, 1, maxAniso);
  const roughnessMap = finalizeTexture(new THREE.CanvasTexture(rCanvas), false, 1, 1, maxAniso);
  const normalMap = heightToNormalTexture(height, size, 1.9, 1, 1);

  return { map, roughnessMap, normalMap };
}

export function createTacticalAndBootTextures(maxAniso = 8) {
  const pSize = 256;
  const pAlbedo = new Uint8Array(pSize * pSize * 4);
  const pHeight = new Float32Array(pSize * pSize);
  const gP = createNoiseGrid(32, 1101);

  for (let y = 0; y < pSize; y++) {
    for (let x = 0; x < pSize; x++) {
      const gridLine = x % 8 === 0 || y % 8 === 0 ? 0.25 : 0.0;
      const weave = ((x + y) & 1) * 0.12;
      const fold = fbm(gP, (x / pSize) * 4, (y / pSize) * 4, 3);
      const h = fold * 0.6 + gridLine + weave;
      pHeight[y * pSize + x] = h;
      const c = Math.round(20 + fold * 14 + gridLine * 12);
      const o = (y * pSize + x) * 4;
      pAlbedo[o] = c;
      pAlbedo[o + 1] = c + 1;
      pAlbedo[o + 2] = c + 3;
      pAlbedo[o + 3] = 255;
    }
  }

  const pantsMap = finalizeTexture(new THREE.DataTexture(pAlbedo, pSize, pSize, THREE.RGBAFormat), true, 3, 3, maxAniso);
  const pantsNormal = heightToNormalTexture(pHeight, pSize, 1.8, 3, 3);

  const bSize = 256;
  const bCanvas = document.createElement('canvas');
  bCanvas.width = bSize;
  bCanvas.height = bSize;
  const bCtx = bCanvas.getContext('2d');
  bCtx.fillStyle = '#141518';
  bCtx.fillRect(0, 0, bSize, bSize);

  const rand = mulberry32(1202);
  const dustGrad = bCtx.createLinearGradient(0, bSize * 0.45, 0, bSize);
  dustGrad.addColorStop(0, 'rgba(62, 57, 52, 0.0)');
  dustGrad.addColorStop(0.65, 'rgba(66, 60, 54, 0.28)');
  dustGrad.addColorStop(1, 'rgba(78, 71, 64, 0.55)');
  bCtx.fillStyle = dustGrad;
  bCtx.fillRect(0, 0, bSize, bSize);

  for (let i = 0; i < 480; i++) {
    const x = rand() * bSize;
    const y = rand() * bSize;
    const dustChance = y / bSize;
    const r = 1 + rand() * 3.5;
    bCtx.fillStyle =
      rand() < dustChance * 0.75
        ? `rgba(92, 84, 76, ${0.15 + rand() * 0.25})`
        : `rgba(28, 30, 34, ${0.2 + rand() * 0.2})`;
    bCtx.fillRect(x, y, r, r * 0.7);
  }
  const bootMap = finalizeTexture(new THREE.CanvasTexture(bCanvas), true, 1, 1, maxAniso);

  return { pantsMap, pantsNormal, bootMap };
}

export function createMetalEquipmentTextures(maxAniso = 8) {
  const kSize = 128;
  const kHeight = new Float32Array(kSize * kSize);
  for (let y = 0; y < kSize; y++) {
    for (let x = 0; x < kSize; x++) {
      const a = Math.sin(((x + y) / kSize) * Math.PI * 2 * 24);
      const b = Math.sin(((x - y) / kSize) * Math.PI * 2 * 24);
      kHeight[y * kSize + x] = (a * b) * 0.5 + 0.5;
    }
  }
  const knurlNormal = heightToNormalTexture(kHeight, kSize, 3.2, 2, 1);

  const iSize = 256;
  const gI = createNoiseGrid(32, 1303);
  const iHeight = new Float32Array(iSize * iSize);
  const iAlbedo = new Uint8Array(iSize * iSize * 4);
  for (let y = 0; y < iSize; y++) {
    for (let x = 0; x < iSize; x++) {
      const n = fbm(gI, (x / iSize) * 14, (y / iSize) * 14, 3);
      iHeight[y * iSize + x] = n;
      const c = Math.round(20 + n * 18);
      const o = (y * iSize + x) * 4;
      iAlbedo[o] = c;
      iAlbedo[o + 1] = c;
      iAlbedo[o + 2] = c + 2;
      iAlbedo[o + 3] = 255;
    }
  }
  const ironMap = finalizeTexture(new THREE.DataTexture(iAlbedo, iSize, iSize, THREE.RGBAFormat), true, 2, 2, maxAniso);
  const ironNormal = heightToNormalTexture(iHeight, iSize, 2.2, 2, 2);

  return { knurlNormal, ironMap, ironNormal };
}

export function createTreadmillTextures(maxAniso = 8) {
  const bCanvas = document.createElement('canvas');
  bCanvas.width = 256;
  bCanvas.height = 512;
  const bCtx = bCanvas.getContext('2d');
  bCtx.fillStyle = '#131417';
  bCtx.fillRect(0, 0, 256, 512);

  const wearGrad = bCtx.createLinearGradient(0, 0, 256, 0);
  wearGrad.addColorStop(0, 'rgba(0,0,0,0.3)');
  wearGrad.addColorStop(0.25, 'rgba(42,45,52,0.18)');
  wearGrad.addColorStop(0.5, 'rgba(56,59,66,0.28)');
  wearGrad.addColorStop(0.75, 'rgba(42,45,52,0.18)');
  wearGrad.addColorStop(1, 'rgba(0,0,0,0.3)');
  bCtx.fillStyle = wearGrad;
  bCtx.fillRect(0, 0, 256, 512);

  bCtx.fillStyle = 'rgba(255, 145, 24, 0.35)';
  for (let y = 18; y < 512; y += 64) {
    bCtx.fillRect(14, y, 4, 24);
    bCtx.fillRect(238, y, 4, 24);
  }
  const beltMap = finalizeTexture(new THREE.CanvasTexture(bCanvas), true, 1, 1, maxAniso);

  const cCanvas = document.createElement('canvas');
  cCanvas.width = 512;
  cCanvas.height = 256;
  const cCtx = cCanvas.getContext('2d');
  cCtx.fillStyle = '#07090d';
  cCtx.fillRect(0, 0, 512, 256);

  cCtx.strokeStyle = 'rgba(255, 148, 28, 0.55)';
  cCtx.lineWidth = 3;
  cCtx.strokeRect(10, 10, 492, 236);

  cCtx.fillStyle = '#ff921a';
  cCtx.font = 'bold 20px monospace';
  cCtx.fillText('FORGE-T900  //  PRO', 26, 42);
  cCtx.fillStyle = 'rgba(255, 185, 95, 0.72)';
  cCtx.font = '16px monospace';
  cCtx.fillText('INC 4.5%', 395, 42);

  cCtx.fillStyle = '#ffaa38';
  cCtx.font = 'bold 58px monospace';
  cCtx.fillText('14.8', 28, 126);
  cCtx.font = '18px monospace';
  cCtx.fillStyle = 'rgba(255, 170, 70, 0.75)';
  cCtx.fillText('KM/H', 176, 126);

  for (let i = 0; i < 20; i++) {
    const h = 16 + Math.abs(Math.sin(i * 0.55)) * 58;
    cCtx.fillStyle = i > 13 ? '#ff991f' : 'rgba(255, 140, 0, 0.45)';
    cCtx.fillRect(264 + i * 11, 134 - h, 7, h);
  }

  const metrics = [
    ['TEMPS', '24:18'],
    ['DIST', '5.92 KM'],
    ['BPM', '154'],
    ['KCAL', '412']
  ];
  metrics.forEach(([label, val], idx) => {
    const bx = 26 + idx * 118;
    cCtx.fillStyle = 'rgba(255, 148, 32, 0.1)';
    cCtx.fillRect(bx, 166, 108, 60);
    cCtx.fillStyle = 'rgba(255, 175, 92, 0.65)';
    cCtx.font = '13px monospace';
    cCtx.fillText(label, bx + 10, 186);
    cCtx.fillStyle = '#ffd18a';
    cCtx.font = 'bold 20px monospace';
    cCtx.fillText(val, bx + 10, 214);
  });

  const consoleMap = finalizeTexture(new THREE.CanvasTexture(cCanvas), true, 1, 1, maxAniso);
  consoleMap.wrapS = THREE.ClampToEdgeWrapping;
  consoleMap.wrapT = THREE.ClampToEdgeWrapping;

  return { beltMap, consoleMap };
}

export function createHexPatchTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  const cx = size / 2;
  const cy = size / 2;

  const drawHex = (r) => {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i - Math.PI / 2;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
  };

  drawHex(112);
  ctx.fillStyle = '#141110';
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#ff8c00';
  ctx.stroke();

  drawHex(86);
  ctx.fillStyle = '#ff8c00';
  ctx.fill();

  drawHex(64);
  ctx.fillStyle = '#1a1512';
  ctx.fill();

  drawHex(34);
  ctx.fillStyle = '#ffa828';
  ctx.fill();

  ctx.strokeStyle = 'rgba(0,0,0,0.22)';
  ctx.lineWidth = 1.5;
  for (let y = 20; y < size - 20; y += 5) {
    ctx.beginPath();
    ctx.moveTo(20, y);
    ctx.lineTo(size - 20, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createUtilitySprites() {
  const sCanvas = document.createElement('canvas');
  sCanvas.width = 256;
  sCanvas.height = 256;
  const sCtx = sCanvas.getContext('2d');
  const sGrad = sCtx.createRadialGradient(128, 128, 12, 128, 128, 124);
  sGrad.addColorStop(0, 'rgba(0, 0, 0, 0.94)');
  sGrad.addColorStop(0.42, 'rgba(0, 0, 0, 0.72)');
  sGrad.addColorStop(0.75, 'rgba(0, 0, 0, 0.24)');
  sGrad.addColorStop(1, 'rgba(0, 0, 0, 0.0)');
  sCtx.fillStyle = sGrad;
  sCtx.fillRect(0, 0, 256, 256);
  const contactShadowTex = new THREE.CanvasTexture(sCanvas);

  const dCanvas = document.createElement('canvas');
  dCanvas.width = 64;
  dCanvas.height = 64;
  const dCtx = dCanvas.getContext('2d');
  const dGrad = dCtx.createRadialGradient(32, 32, 0, 32, 32, 30);
  dGrad.addColorStop(0, 'rgba(255, 224, 178, 1.0)');
  dGrad.addColorStop(0.32, 'rgba(255, 162, 62, 0.65)');
  dGrad.addColorStop(1, 'rgba(255, 140, 0, 0.0)');
  dCtx.fillStyle = dGrad;
  dCtx.fillRect(0, 0, 64, 64);
  const dustTex = new THREE.CanvasTexture(dCanvas);

  return { contactShadowTex, dustTex };
}
