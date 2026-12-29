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
  const size = 512;
  const g1 = createNoiseGrid(32, 101);
  const g2 = createNoiseGrid(64, 202);
  const rand = mulberry32(303);

  const albedoData = new Uint8Array(size * size * 4);
  const roughData = new Uint8Array(size * size * 4);
  const height = new Float32Array(size * size);

  const tileCount = 2;
  const tilePx = size / tileCount;
  const tileOffsets = [-4, 3, 2, -2];

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = (x / size) * 8;
      const ny = (y / size) * 8;
      const macro = fbm(g1, nx, ny, 4);
      const micro = fbm(g2, nx * 4.5, ny * 4.5, 3);
      const grain = (rand() - 0.5) * 0.05;

      const tx = Math.floor(x / tilePx);
      const ty = Math.floor(y / tilePx);
      const tileToneOffset = tileOffsets[(ty * tileCount + tx) % 4];

      const lx = x % tilePx;
      const ly = y % tilePx;
      const dx = Math.min(lx, tilePx - lx);
      const dy = Math.min(ly, tilePx - ly);
      const edgeDist = Math.min(dx, dy);

      let jointMask = 1.0;
      let jointBevel = 0.0;
      if (edgeDist < 3.0) {
        jointMask = 0.36;
        jointBevel = -0.78;
      } else if (edgeDist < 5.5) {
        const t = (edgeDist - 3.0) / 2.5;
        jointMask = 0.72 + 0.28 * t;
        jointBevel = -0.24 * (1 - t);
      }

      const stonePatch = fbm(g1, nx * 0.9 + 5.7, ny * 0.9 + 2.3, 3);
      const baseTone = (52 + tileToneOffset + macro * 14 + micro * 8 + grain * 18) * jointMask;
      const c = Math.min(78, Math.max(18, baseTone));
      const r = Math.min(255, Math.max(14, Math.round(c * 0.98)));
      const g = Math.min(255, Math.max(14, Math.round(c * 0.99)));
      const b = Math.min(255, Math.max(15, Math.round(c * 1.01)));

      // Satin anthracite porcelain roughness strictly in 0.45 - 0.60 (grout 0.85)
      let rough = 0.45 + (1.0 - stonePatch) * 0.11 + micro * 0.04;
      rough = Math.min(0.60, Math.max(0.45, rough));
      if (edgeDist < 3.2) rough = 0.85;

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

      height[y * size + x] = macro * 0.28 + micro * 0.34 + grain * 0.18 + jointBevel;
    }
  }

  const map = finalizeTexture(new THREE.DataTexture(albedoData, size, size, THREE.RGBAFormat), true, 1, 1, maxAniso);
  const roughnessMap = finalizeTexture(new THREE.DataTexture(roughData, size, size, THREE.RGBAFormat), false, 1, 1, maxAniso);
  const normalMap = heightToNormalTexture(height, size, 0.9, 1, 1);
  normalMap.anisotropy = maxAniso;

  return { map, roughnessMap, normalMap };
}

export function createBrickWallTextures(maxAniso = 8) {
  const size = 512;
  const g1 = createNoiseGrid(32, 1701);
  const g2 = createNoiseGrid(64, 1709);
  const rand = mulberry32(1721);

  const albedoData = new Uint8Array(size * size * 4);
  const roughData = new Uint8Array(size * size * 4);
  const height = new Float32Array(size * size);

  const rows = 16;
  const cols = 6;
  const brickH = size / rows;
  const brickW = size / cols;
  const mortar = 3.5;

  const hash2 = (cx, cy) => {
    let n = Math.imul(cx * 374761393 + cy * 668265263, 1274126177);
    n = (n ^ (n >>> 13)) >>> 0;
    return n / 4294967296;
  };

  for (let y = 0; y < size; y++) {
    const row = Math.floor(y / brickH);
    const ly = y - row * brickH;
    const xShift = (row % 2) * (brickW * 0.5);

    for (let x = 0; x < size; x++) {
      const sx = (x + xShift) % size;
      const col = Math.floor(sx / brickW);
      const lx = sx - col * brickW;

      const edgeX = Math.min(lx, brickW - lx);
      const edgeY = Math.min(ly, brickH - ly);
      const edgeDist = Math.min(edgeX, edgeY);

      const chip = (fbm(g2, (x / size) * 24, (y / size) * 24, 2) - 0.5) * 1.4;
      const effEdge = edgeDist + chip;
      const isMortar = effEdge < mortar * 0.5;
      const bevelT = THREE.MathUtils.clamp((effEdge - mortar * 0.5) / 3.0, 0, 1);

      const brickSeed = hash2(col, row);
      const brickWarm = hash2(col + 17, row + 31);
      const macro = fbm(g1, (x / size) * 8, (y / size) * 8, 3);
      const micro = fbm(g2, (x / size) * 22, (y / size) * 22, 3);
      const pit = rand() > 0.985 ? -0.35 : 0.0;

      const o = (y * size + x) * 4;
      if (isMortar) {
        const m = Math.round(38 + micro * 10 + (rand() - 0.5) * 4);
        albedoData[o] = Math.round(m * 1.00);
        albedoData[o + 1] = Math.round(m * 0.98);
        albedoData[o + 2] = Math.round(m * 0.95);
        albedoData[o + 3] = 255;

        const rv = Math.round(0.94 * 255);
        roughData[o] = rv;
        roughData[o + 1] = rv;
        roughData[o + 2] = rv;
        roughData[o + 3] = 255;

        height[y * size + x] = 0.08 + micro * 0.12;
      } else {
        const brickBase = 46 + brickSeed * 30 + macro * 10 + (micro - 0.5) * 14 + pit * 14;
        const c = Math.min(84, Math.max(36, brickBase));
        const warmBias = 0.98 + brickWarm * 0.10;
        albedoData[o] = Math.min(255, Math.round(c * 1.05 * warmBias));
        albedoData[o + 1] = Math.min(255, Math.round(c * 0.99));
        albedoData[o + 2] = Math.min(255, Math.round(c * 0.94 / (0.97 + brickWarm * 0.05)));
        albedoData[o + 3] = 255;

        const rough = Math.min(0.92, Math.max(0.76, 0.80 + (1 - micro) * 0.10 + (1 - brickSeed) * 0.04));
        const rv = Math.round(rough * 255);
        roughData[o] = rv;
        roughData[o + 1] = rv;
        roughData[o + 2] = rv;
        roughData[o + 3] = 255;

        height[y * size + x] = 0.35 + bevelT * 0.42 + micro * 0.22 + pit * 0.28;
      }
    }
  }

  const map = finalizeTexture(new THREE.DataTexture(albedoData, size, size, THREE.RGBAFormat), true, 1, 1, maxAniso);
  const roughnessMap = finalizeTexture(new THREE.DataTexture(roughData, size, size, THREE.RGBAFormat), false, 1, 1, maxAniso);
  const normalMap = heightToNormalTexture(height, size, 2.8, 1, 1);
  normalMap.anisotropy = maxAniso;

  return { map, roughnessMap, normalMap };
}

export function createWoodPlankTextures(maxAniso = 8) {
  const size = 512;
  const g1 = createNoiseGrid(32, 1901);
  const g2 = createNoiseGrid(64, 1913);

  const albedoData = new Uint8Array(size * size * 4);
  const roughData = new Uint8Array(size * size * 4);
  const height = new Float32Array(size * size);

  const planks = 10;
  const plankW = size / planks;

  const hash = (n) => {
    let h = Math.imul((n + 1) * 374761393, 668265263);
    h = (h ^ (h >>> 13)) >>> 0;
    return h / 4294967296;
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const pIdx = Math.floor(x / plankW);
      const lx = x - pIdx * plankW;
      const edgeX = Math.min(lx, plankW - lx);

      const buttY = Math.round(hash(pIdx + 11) * size);
      const distButt = Math.min(Math.abs(y - buttY), size - Math.abs(y - buttY));

      const isGap = edgeX < 1.6 || distButt < 1.3;
      const bevel = THREE.MathUtils.clamp((Math.min(edgeX, distButt) - 1.3) / 2.2, 0, 1);

      const stain = hash(pIdx + 41);
      const grainWarp = fbm(g1, (x / size) * 6 + pIdx * 1.7, (y / size) * 1.4, 3) * 2.2;
      const rings = Math.sin((lx * 0.55 + grainWarp * 8.0)) * 0.5 + 0.5;
      const streaks = fbm(g2, (x / size) * 28 + pIdx * 3.1, (y / size) * 3.0, 3);

      const o = (y * size + x) * 4;
      if (isGap) {
        albedoData[o] = 18;
        albedoData[o + 1] = 14;
        albedoData[o + 2] = 11;
        albedoData[o + 3] = 255;

        const rv = Math.round(0.92 * 255);
        roughData[o] = rv;
        roughData[o + 1] = rv;
        roughData[o + 2] = rv;
        roughData[o + 3] = 255;

        height[y * size + x] = 0.05;
      } else {
        const lum = 54 + stain * 26 + rings * 8 + (streaks - 0.5) * 12;
        const r = Math.min(96, Math.max(42, Math.round(lum * 1.12)));
        const g = Math.min(78, Math.max(32, Math.round(lum * 0.86)));
        const b = Math.min(62, Math.max(24, Math.round(lum * 0.65)));

        albedoData[o] = r;
        albedoData[o + 1] = g;
        albedoData[o + 2] = b;
        albedoData[o + 3] = 255;

        const rough = Math.min(0.78, Math.max(0.60, 0.63 + (1 - rings) * 0.09 + (1 - streaks) * 0.06));
        const rv = Math.round(rough * 255);
        roughData[o] = rv;
        roughData[o + 1] = rv;
        roughData[o + 2] = rv;
        roughData[o + 3] = 255;

        height[y * size + x] = 0.45 + bevel * 0.35 + rings * 0.12 + streaks * 0.10;
      }
    }
  }

  const map = finalizeTexture(new THREE.DataTexture(albedoData, size, size, THREE.RGBAFormat), true, 1, 1, maxAniso);
  const roughnessMap = finalizeTexture(new THREE.DataTexture(roughData, size, size, THREE.RGBAFormat), false, 1, 1, maxAniso);
  const normalMap = heightToNormalTexture(height, size, 1.8, 1, 1);
  normalMap.anisotropy = maxAniso;

  return { map, roughnessMap, normalMap };
}

export function createNeonSignTexture() {
  const w = 1024;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  const text = 'FORGE.14';
  ctx.font = '800 132px "Inter", "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const spacing = 12;
  const chars = Array.from(text);
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const totalW = widths.reduce((sum, cw) => sum + cw, 0) + spacing * (chars.length - 1);

  const drawOutlinedText = () => {
    let cursorX = (w - totalW) * 0.5;
    for (let i = 0; i < chars.length; i++) {
      const cx = cursorX + widths[i] * 0.5;
      ctx.strokeText(chars[i], cx, h * 0.52);
      cursorX += widths[i] + spacing;
    }
  };

  // Pass 1: Soft wide outer amber glow
  ctx.save();
  ctx.shadowColor = 'rgba(255, 148, 36, 0.85)';
  ctx.shadowBlur = 24;
  ctx.strokeStyle = '#ff9a2e';
  ctx.lineWidth = 10;
  drawOutlinedText();
  ctx.restore();

  // Pass 2: Crisp mid amber neon tube
  ctx.save();
  ctx.shadowColor = 'rgba(255, 178, 86, 0.55)';
  ctx.shadowBlur = 8;
  ctx.strokeStyle = '#ffc46b';
  ctx.lineWidth = 5.5;
  drawOutlinedText();
  ctx.restore();

  // Pass 3: Bright warm-cream inner filament core
  ctx.save();
  ctx.strokeStyle = '#fff2d6';
  ctx.lineWidth = 2.2;
  drawOutlinedText();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

export function createWindowGlassTexture() {
  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Bright overcast industrial daylight sky gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
  skyGrad.addColorStop(0.0, '#edf4fc');
  skyGrad.addColorStop(0.55, '#dce8f5');
  skyGrad.addColorStop(0.82, '#c2cfdd');
  skyGrad.addColorStop(1.0, '#9aa4b0');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, h);

  // Soft distant cloud wisps
  const rand = mulberry32(2026);
  for (let i = 0; i < 28; i++) {
    const cx = rand() * w;
    const cy = rand() * h * 0.65;
    const rx = 24 + rand() * 75;
    const ry = 10 + rand() * 24;
    ctx.fillStyle = `rgba(255, 255, 255, ${0.14 + rand() * 0.16})`;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft lower urban industrial silhouettes
  ctx.fillStyle = 'rgba(128, 138, 150, 0.36)';
  let bx = 0;
  while (bx < w) {
    const bw = 22 + rand() * 44;
    const bh = 38 + rand() * 76;
    ctx.fillRect(bx, h - bh, bw - 3, bh);
    bx += bw;
  }

  ctx.fillStyle = 'rgba(148, 158, 168, 0.28)';
  ctx.fillRect(0, h - 26, w, 26);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

export function createConcreteWallTextures(maxAniso = 8) {
  const size = 512;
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
      const seam = Math.min(seamX, seamY) < 3.5 ? -0.6 : 0.0;

      let tieHole = 0;
      const holeCenters = [
        [panelW * 0.25, panelH * 0.5],
        [panelW * 0.75, panelH * 0.5]
      ];
      for (const [hx, hy] of holeCenters) {
        const d = Math.hypot(px - hx, py - hy);
        if (d < 10.0) tieHole = -0.9;
        else if (d < 15.0) tieHole = -0.25;
      }

      const shade = 76 + macro * 26 + micro * 14 - streak * 9 + pit * 20 + seam * 22 + tieHole * 26;
      const c = Math.min(136, Math.max(34, Math.round(shade)));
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
  const normalMap = heightToNormalTexture(height, size, 2.6, 4, 2);
  normalMap.anisotropy = maxAniso;

  return { map, roughnessMap, normalMap };
}

export function createLeatherTextures(maxAniso = 8) {
  const size = 512;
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

      const base = 78 + pebble * 28 + crease * 15 + wear * 16;
      const o = (y * size + x) * 4;
      albedoData[o] = Math.min(255, Math.round(base * 1.05));
      albedoData[o + 1] = Math.min(255, Math.round(base * 1.00));
      albedoData[o + 2] = Math.min(255, Math.round(base * 0.95));
      albedoData[o + 3] = 255;

      const rough = Math.min(0.86, Math.max(0.26, 0.68 - pebble * 0.26 - wear * 0.12 + (1 - crease) * 0.14));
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
  const normalMap = heightToNormalTexture(height, size, 1.55, 2.5, 2.5);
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

      const c = Math.round(70 + h * 38);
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

  ctx.fillStyle = '#505764';
  ctx.fillRect(0, 0, size, size);

  const rand = mulberry32(909);
  for (let i = 0; i < 650; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 4 + rand() * 26;
    const alpha = 0.025 + rand() * 0.025;
    ctx.fillStyle = rand() > 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha * 1.25})`;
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

    ctx.strokeStyle = isDeep ? 'rgba(168, 178, 194, 0.38)' : 'rgba(118, 126, 140, 0.20)';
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
      const c = Math.round(76 + fold * 26 + gridLine * 22 + weave * 18);
      const o = (y * pSize + x) * 4;
      pAlbedo[o] = Math.min(255, c);
      pAlbedo[o + 1] = Math.min(255, c + 2);
      pAlbedo[o + 2] = Math.min(255, c + 6);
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
  bCtx.fillStyle = '#484340';
  bCtx.fillRect(0, 0, bSize, bSize);

  const rand = mulberry32(1202);
  const dustGrad = bCtx.createLinearGradient(0, bSize * 0.45, 0, bSize);
  dustGrad.addColorStop(0, 'rgba(132, 122, 110, 0.0)');
  dustGrad.addColorStop(0.65, 'rgba(132, 122, 110, 0.24)');
  dustGrad.addColorStop(1, 'rgba(132, 122, 110, 0.45)');
  bCtx.fillStyle = dustGrad;
  bCtx.fillRect(0, 0, bSize, bSize);

  for (let i = 0; i < 480; i++) {
    const x = rand() * bSize;
    const y = rand() * bSize;
    const dustChance = y / bSize;
    const r = 1 + rand() * 3.5;
    bCtx.fillStyle =
      rand() < dustChance * 0.75
        ? `rgba(148, 136, 124, ${0.18 + rand() * 0.24})`
        : `rgba(52, 48, 46, ${0.2 + rand() * 0.18})`;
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
  const knurlNormal = heightToNormalTexture(kHeight, kSize, 3.4, 2, 1);

  const iSize = 256;
  const gI = createNoiseGrid(32, 1303);
  const iHeight = new Float32Array(iSize * iSize);
  const iAlbedo = new Uint8Array(iSize * iSize * 4);
  for (let y = 0; y < iSize; y++) {
    for (let x = 0; x < iSize; x++) {
      const n = fbm(gI, (x / iSize) * 14, (y / iSize) * 14, 3);
      iHeight[y * iSize + x] = n;
      const c = Math.round(82 + n * 34);
      const o = (y * iSize + x) * 4;
      iAlbedo[o] = c;
      iAlbedo[o + 1] = c;
      iAlbedo[o + 2] = Math.min(255, c + 3);
      iAlbedo[o + 3] = 255;
    }
  }
  const ironMap = finalizeTexture(new THREE.DataTexture(iAlbedo, iSize, iSize, THREE.RGBAFormat), true, 2, 2, maxAniso);
  const ironNormal = heightToNormalTexture(iHeight, iSize, 2.4, 2, 2);

  return { knurlNormal, ironMap, ironNormal };
}

export function createTreadmillTextures(maxAniso = 8) {
  // Running belt: dark matte vulcanized rubber with crisp white speed stripes
  const bCanvas = document.createElement('canvas');
  bCanvas.width = 256;
  bCanvas.height = 512;
  const bCtx = bCanvas.getContext('2d');
  bCtx.fillStyle = '#282b31';
  bCtx.fillRect(0, 0, 256, 512);

  bCtx.fillStyle = 'rgba(255, 255, 255, 0.032)';
  for (let y = 0; y < 512; y += 4) {
    bCtx.fillRect(0, y, 256, 1);
  }

  const wearGrad = bCtx.createLinearGradient(0, 0, 256, 0);
  wearGrad.addColorStop(0, 'rgba(0,0,0,0.22)');
  wearGrad.addColorStop(0.28, 'rgba(64,68,76,0.16)');
  wearGrad.addColorStop(0.5, 'rgba(78,82,90,0.22)');
  wearGrad.addColorStop(0.72, 'rgba(64,68,76,0.16)');
  wearGrad.addColorStop(1, 'rgba(0,0,0,0.22)');
  bCtx.fillStyle = wearGrad;
  bCtx.fillRect(0, 0, 256, 512);

  // Subtle white commercial deck speed/brand chevron bars near rear
  bCtx.fillStyle = 'rgba(215, 222, 232, 0.55)';
  for (let i = 0; i < 6; i++) {
    bCtx.save();
    bCtx.translate(102 + i * 10, 396);
    bCtx.transform(1, 0, -0.38, 1, 0, 0);
    bCtx.fillRect(0, 0, 5, 24);
    bCtx.restore();
  }
  bCtx.fillRect(20, 42, 4, 428);
  bCtx.fillRect(232, 42, 4, 428);

  const beltMap = finalizeTexture(new THREE.CanvasTexture(bCanvas), true, 1, 1, maxAniso);

  // Modern commercial touchscreen console (sleek cool white + soft amber dial)
  const cCanvas = document.createElement('canvas');
  cCanvas.width = 512;
  cCanvas.height = 256;
  const cCtx = cCanvas.getContext('2d');
  cCtx.fillStyle = '#0d1118';
  cCtx.fillRect(0, 0, 512, 256);

  // Subtle slate inner gradient
  const bgGrad = cCtx.createLinearGradient(0, 0, 0, 256);
  bgGrad.addColorStop(0, '#141922');
  bgGrad.addColorStop(1, '#0b0e14');
  cCtx.fillStyle = bgGrad;
  cCtx.fillRect(6, 6, 500, 244);

  // Thin brushed-grey outer bezel border
  cCtx.strokeStyle = 'rgba(180, 192, 208, 0.35)';
  cCtx.lineWidth = 2;
  cCtx.strokeRect(8, 8, 496, 240);

  // Top header bar
  cCtx.fillStyle = 'rgba(226, 234, 244, 0.88)';
  cCtx.font = '600 15px "Inter", system-ui, sans-serif';
  cCtx.fillText('FORGE.14  ·  RUN PRO', 24, 34);
  cCtx.fillStyle = 'rgba(255, 190, 110, 0.90)';
  cCtx.font = '600 14px "Inter", system-ui, sans-serif';
  cCtx.fillText('04.0% INC', 412, 34);

  // Subtle divider line
  cCtx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  cCtx.fillRect(22, 46, 468, 1);

  // Left circular speed/pace dial
  const dx = 112;
  const dy = 136;
  const dr = 62;
  cCtx.beginPath();
  cCtx.arc(dx, dy, dr, Math.PI * 0.75, Math.PI * 2.25);
  cCtx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  cCtx.lineWidth = 9;
  cCtx.lineCap = 'round';
  cCtx.stroke();

  cCtx.beginPath();
  cCtx.arc(dx, dy, dr, Math.PI * 0.75, Math.PI * 1.78);
  cCtx.strokeStyle = '#ffaa4a';
  cCtx.lineWidth = 9;
  cCtx.lineCap = 'round';
  cCtx.stroke();

  cCtx.fillStyle = '#f2f5fa';
  cCtx.font = '700 36px "Inter", system-ui, sans-serif';
  cCtx.textAlign = 'center';
  cCtx.fillText('12.4', dx, dy + 6);
  cCtx.fillStyle = 'rgba(200, 210, 224, 0.72)';
  cCtx.font = '600 12px "Inter", system-ui, sans-serif';
  cCtx.fillText('KM/H', dx, dy + 26);
  cCtx.textAlign = 'left';

  // Right minimalist telemetry bar graph
  for (let i = 0; i < 16; i++) {
    const h = 14 + Math.abs(Math.sin(i * 0.52 + 0.4)) * 52;
    cCtx.fillStyle = i > 10 ? 'rgba(255, 174, 78, 0.88)' : 'rgba(208, 218, 232, 0.36)';
    cCtx.fillRect(216 + i * 16, 136 - h, 9, h);
  }

  // Bottom clean metric cards
  const metrics = [
    ['TEMPS', '24:18'],
    ['DIST', '4.86'],
    ['BPM', '142']
  ];
  metrics.forEach(([label, val], idx) => {
    const bx = 214 + idx * 92;
    cCtx.fillStyle = 'rgba(255, 255, 255, 0.05)';
    cCtx.fillRect(bx, 158, 84, 58);
    cCtx.fillStyle = 'rgba(186, 198, 214, 0.68)';
    cCtx.font = '600 11px "Inter", system-ui, sans-serif';
    cCtx.fillText(label, bx + 10, 178);
    cCtx.fillStyle = '#edf1f7';
    cCtx.font = '700 20px "Inter", system-ui, sans-serif';
    cCtx.fillText(val, bx + 10, 204);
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
  sGrad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  sGrad.addColorStop(0.45, 'rgba(0, 0, 0, 0.48)');
  sGrad.addColorStop(0.78, 'rgba(0, 0, 0, 0.16)');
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
