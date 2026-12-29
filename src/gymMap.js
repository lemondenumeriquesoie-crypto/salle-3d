import * as THREE from 'three';

const BLOCK_PITCH = 12.0;

export const GYM_LOCATIONS = [
  {
    id: 'plateau',
    name: 'Gym Plateau Mont-Royal',
    tag: 'PLATEAU MONT-ROYAL • 24/7',
    status: 'OUVERT',
    rating: '4.9 (1.2k)',
    ratingNum: '4.9',
    reviewsShort: '(1.2k)',
    distance: '1.2 km',
    summary: '24/7 • 1.2 km • Musculation & Cardio • ★ 4.9 (1 245 avis)',
    address: '4200 av. du Mont-Royal Est, Montréal',
    mapsQuery: '4200+Avenue+du+Mont-Royal+Est,+Montréal,+QC',
    is247: true,
    hasPlatine: true,
    activites: ['Musculation', 'Cardio', 'Studio HIIT'],
    coords: { x: 0, z: 0 }
  },
  {
    id: 'mcgill',
    name: 'Gym Montréal Centre-Ville (McGill)',
    tag: 'MCGILL • 24/7',
    status: 'OUVERT',
    rating: '4.8 (1.9k)',
    ratingNum: '4.8',
    reviewsShort: '(1.9k)',
    distance: '0.9 km',
    summary: '24/7 • 0.9 km • Équipements premium • ★ 4.8 (1 920 avis)',
    address: '625 rue Ste-Catherine Ouest, Montréal',
    mapsQuery: '625+Rue+Sainte-Catherine+Ouest,+Montréal,+QC',
    is247: true,
    hasPlatine: true,
    activites: ['Musculation', 'Cardio', 'Cours virtuels'],
    coords: { x: 72, z: -48 }
  },
  {
    id: 'berri',
    name: 'Gym Berri-UQAM',
    tag: 'BERRI-UQAM • 24/7',
    status: 'OUVERT',
    rating: '4.7 (980)',
    ratingNum: '4.7',
    reviewsShort: '(980)',
    distance: '2.4 km',
    summary: '24/7 • 2.4 km • Cages olympiques & Sauna • ★ 4.7 (980 avis)',
    address: '1550 boul. de Maisonneuve Est, Montréal',
    mapsQuery: '1550+Boulevard+de+Maisonneuve+Est,+Montréal,+QC',
    is247: true,
    hasPlatine: true,
    activites: ['Musculation', 'Sauna', 'Haltérophilie'],
    coords: { x: -72, z: -48 }
  },
  {
    id: 'atwater',
    name: 'Gym Atwater / Griffintown',
    tag: 'ATWATER • 24/7',
    status: 'OUVERT',
    rating: '4.9 (840)',
    ratingNum: '4.9',
    reviewsShort: '(840)',
    distance: '2.8 km',
    summary: '24/7 • 2.8 km • Piste de turf & Haltères • ★ 4.9 (840 avis)',
    address: '2450 rue Notre-Dame Ouest, Montréal',
    mapsQuery: '2450+Rue+Notre-Dame+Ouest,+Montréal,+QC',
    is247: true,
    hasPlatine: true,
    activites: ['Musculation', 'Turf', 'Parking'],
    coords: { x: -60, z: 60 }
  },
  {
    id: 'laval',
    name: 'Gym Laval (Centropolis)',
    tag: 'LAVAL • 24/7',
    status: 'OUVERT',
    rating: '4.8 (1.4k)',
    ratingNum: '4.8',
    reviewsShort: '(1.4k)',
    distance: '14.5 km',
    summary: '24/7 • 14.5 km • Zone Platine & Parking • ★ 4.8 (1 410 avis)',
    address: '2900 av. du Cosmodôme, Laval',
    mapsQuery: '2900+Avenue+du+Cosmodôme,+Laval,+QC',
    is247: true,
    hasPlatine: true,
    activites: ['Musculation', 'Cardio', 'Parking'],
    coords: { x: 72, z: 60 }
  }
];

function createSeededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// --- 1. PROCEDURAL NIGHT ARCHITECTURAL PMREM ENVIRONMENT ---
function createMapEnvironment(renderer) {
  if (!renderer) return null;
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();

  // Gradient night dome: #0a101d zenith -> #1e293d horizon -> #120e0a ground
  const domeCanvas = document.createElement('canvas');
  domeCanvas.width = 64;
  domeCanvas.height = 256;
  const dctx = domeCanvas.getContext('2d');
  const grad = dctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, '#0a101d');
  grad.addColorStop(0.42, '#162033');
  grad.addColorStop(0.52, '#1e293d');
  grad.addColorStop(0.62, '#16161a');
  grad.addColorStop(1.0, '#120e0a');
  dctx.fillStyle = grad;
  dctx.fillRect(0, 0, 64, 256);

  const domeTex = new THREE.CanvasTexture(domeCanvas);
  domeTex.colorSpace = THREE.SRGBColorSpace;
  const domeGeo = new THREE.SphereGeometry(60, 32, 16);
  const domeMat = new THREE.MeshBasicMaterial({ map: domeTex, side: THREE.BackSide });
  envScene.add(new THREE.Mesh(domeGeo, domeMat));

  const disposables = [domeGeo, domeMat, domeTex];

  const addPanel = (w, h, color, mult, pos, lookAt) => {
    const geo = new THREE.PlaneGeometry(w, h);
    const c = new THREE.Color(color).multiplyScalar(mult);
    const mat = new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.lookAt(lookAt[0], lookAt[1], lookAt[2]);
    envScene.add(mesh);
    disposables.push(geo, mat);
  };

  // 3 cool-blue overhead architectural reflection panels
  addPanel(26, 10, 0x8bb4e6, 1.15, [18, 28, 20], [0, 0, 0]);
  addPanel(24, 9, 0x8bb4e6, 1.0, [-20, 26, 12], [0, 0, 0]);
  addPanel(22, 8, 0x9fc2ee, 0.9, [0, 30, -22], [0, 0, 0]);

  // 2 lower lateral warm amber bounce panels
  addPanel(16, 7, 0xffaa3b, 1.1, [26, 4, -8], [0, 2, 0]);
  addPanel(16, 7, 0xffaa3b, 0.95, [-8, 4, 26], [0, 2, 0]);

  const rt = pmrem.fromScene(envScene, 0.04);

  for (const d of disposables) d.dispose();
  pmrem.dispose();

  return rt.texture;
}

// --- 2. HIGH-RES PROCEDURAL PBR TEXTURE LIBRARY ---
function createConcreteTextures(maxAniso) {
  const size = 512;
  const rng = createSeededRandom(101);

  const cAlbedo = document.createElement('canvas');
  cAlbedo.width = size;
  cAlbedo.height = size;
  const ctxA = cAlbedo.getContext('2d');

  const cBump = document.createElement('canvas');
  cBump.width = size;
  cBump.height = size;
  const ctxB = cBump.getContext('2d');

  const cRough = document.createElement('canvas');
  cRough.width = size;
  cRough.height = size;
  const ctxR = cRough.getContext('2d');

  ctxA.fillStyle = '#363d48';
  ctxA.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#808080';
  ctxB.fillRect(0, 0, size, size);
  ctxR.fillStyle = '#b8b8b8';
  ctxR.fillRect(0, 0, size, size);

  // Subtle architectural mineral noise patches
  for (let i = 0; i < 4200; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const s = 1 + rng() * 5;
    const v = rng();
    const shade = Math.floor(48 + v * 20);
    ctxA.fillStyle = `rgba(${shade}, ${shade + 5}, ${shade + 14}, ${0.14 + rng() * 0.16})`;
    ctxA.fillRect(x, y, s, s);
    const bv = Math.floor(105 + v * 46);
    ctxB.fillStyle = `rgba(${bv}, ${bv}, ${bv}, 0.28)`;
    ctxB.fillRect(x, y, s, s);
    const rv = Math.floor(155 + (1 - v) * 65);
    ctxR.fillStyle = `rgba(${rv}, ${rv}, ${rv}, 0.25)`;
    ctxR.fillRect(x, y, s, s);
  }

  // Fine sidewalk slab joints
  const step = 128;
  ctxA.strokeStyle = 'rgba(18, 22, 29, 0.55)';
  ctxA.lineWidth = 2;
  ctxB.strokeStyle = 'rgba(40, 40, 40, 0.85)';
  ctxB.lineWidth = 2;
  ctxR.strokeStyle = 'rgba(225, 225, 225, 0.65)';
  ctxR.lineWidth = 2;
  for (let i = 0; i <= size; i += step) {
    ctxA.beginPath(); ctxA.moveTo(i, 0); ctxA.lineTo(i, size); ctxA.stroke();
    ctxA.beginPath(); ctxA.moveTo(0, i); ctxA.lineTo(size, i); ctxA.stroke();
    ctxB.beginPath(); ctxB.moveTo(i, 0); ctxB.lineTo(i, size); ctxB.stroke();
    ctxB.beginPath(); ctxB.moveTo(0, i); ctxB.lineTo(size, i); ctxB.stroke();
    ctxR.beginPath(); ctxR.moveTo(i, 0); ctxR.lineTo(i, size); ctxR.stroke();
    ctxR.beginPath(); ctxR.moveTo(0, i); ctxR.lineTo(size, i); ctxR.stroke();
  }

  const albedo = new THREE.CanvasTexture(cAlbedo);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.wrapS = albedo.wrapT = THREE.RepeatWrapping;
  albedo.anisotropy = maxAniso;

  const bump = new THREE.CanvasTexture(cBump);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  bump.anisotropy = maxAniso;

  const roughness = new THREE.CanvasTexture(cRough);
  roughness.wrapS = roughness.wrapT = THREE.RepeatWrapping;
  roughness.anisotropy = maxAniso;

  return { albedo, bump, roughness };
}

// Seamless 4x4-block urban ground (covers 48x48 world units, repeated 7x7 = 336x336)
// Phase: block centers at 0, 512, 1024, 1536, 2048; street centerlines at 256, 768, 1280, 1792
function createUrbanGroundTextures(maxAniso) {
  const size = 2048;
  const rng = createSeededRandom(202);
  const blockPx = 512; // 12 world units = 512 px (~42.67 px/unit)
  const streetHalfPx = Math.round((1.3 / BLOCK_PITCH) * blockPx); // 2.6-unit street
  const sidewalkHalfPx = streetHalfPx + 18; // slate curb strip around each block

  const cMap = document.createElement('canvas');
  cMap.width = size;
  cMap.height = size;
  const ctx = cMap.getContext('2d');

  const cEm = document.createElement('canvas');
  cEm.width = size;
  cEm.height = size;
  const ectx = cEm.getContext('2d');

  const cBump = document.createElement('canvas');
  cBump.width = size;
  cBump.height = size;
  const bctx = cBump.getContext('2d');

  const cRough = document.createElement('canvas');
  cRough.width = size;
  cRough.height = size;
  const rctx = cRough.getContext('2d');

  // Slate sidewalks base (#1c222e)
  ctx.fillStyle = '#1c222e';
  ctx.fillRect(0, 0, size, size);
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#929292';
  bctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#c8c8c8';
  rctx.fillRect(0, 0, size, size);

  // Subtle courtyard/lot dark concrete interior inside each block
  for (let bx = 0; bx < 4; bx++) {
    for (let by = 0; by < 4; by++) {
      const cx = bx * blockPx;
      const cy = by * blockPx;
      // Draw across wrapped edges
      for (const ox of [cx, cx + (bx === 0 ? size : 0)]) {
        for (const oy of [cy, cy + (by === 0 ? size : 0)]) {
          const halfInner = blockPx / 2 - sidewalkHalfPx - 6;
          ctx.fillStyle = '#161b25';
          ctx.fillRect(ox - halfInner, oy - halfInner, halfInner * 2, halfInner * 2);
          // Fine sidewalk slab lines
          ctx.strokeStyle = 'rgba(12, 15, 20, 0.35)';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(ox - halfInner, oy - halfInner, halfInner * 2, halfInner * 2);
        }
      }
    }
  }

  // Subtle concrete/asphalt micro-grain across entire tile
  for (let i = 0; i < 18000; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const g = rng();
    const bVal = Math.floor(110 + g * 45);
    bctx.fillStyle = `rgba(${bVal},${bVal},${bVal},0.22)`;
    bctx.fillRect(x, y, 2, 2);
    const rVal = Math.floor(155 + (1 - g) * 60);
    rctx.fillStyle = `rgba(${rVal},${rVal},${rVal},0.16)`;
    rctx.fillRect(x, y, 3, 3);
  }

  // Dark micro-grained asphalt roadbeds centered at 256, 768, 1280, 1792
  const streetCenters = [256, 768, 1280, 1792];
  for (let i = 0; i < streetCenters.length; i++) {
    const sc = streetCenters[i];
    const isMain = i === 0 || i === 2;
    const hw = isMain ? streetHalfPx + 4 : streetHalfPx;
    ctx.fillStyle = '#12161f';
    ctx.fillRect(sc - hw, 0, hw * 2, size);
    ctx.fillRect(0, sc - hw, size, hw * 2);
    bctx.fillStyle = '#5e5e5e';
    bctx.fillRect(sc - hw, 0, hw * 2, size);
    bctx.fillRect(0, sc - hw, size, hw * 2);
    rctx.fillStyle = '#9a9a9a';
    rctx.fillRect(sc - hw, 0, hw * 2, size);
    rctx.fillRect(0, sc - hw, size, hw * 2);

    // Faint asphalt lane divider dashes
    ctx.strokeStyle = 'rgba(245, 195, 110, 0.14)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([16, 22]);
    ctx.beginPath(); ctx.moveTo(sc, 0); ctx.lineTo(sc, size); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, sc); ctx.lineTo(size, sc); ctx.stroke();
    ctx.setLineDash([]);
  }

  // Crisp fine amber/gold avenue curb lines (halo pass + crisp core pass)
  const drawEdgePair = (pos, hw, isMain) => {
    const drawLine = (targetCtx, x1, y1, x2, y2, color, lw) => {
      targetCtx.strokeStyle = color;
      targetCtx.lineWidth = lw;
      targetCtx.beginPath();
      targetCtx.moveTo(x1, y1);
      targetCtx.lineTo(x2, y2);
      targetCtx.stroke();
    };
    const haloAlpha = isMain ? 0.24 : 0.11;
    const coreAlpha = isMain ? 0.88 : 0.44;
    const haloW = isMain ? 8.0 : 4.5;
    const coreW = isMain ? 2.0 : 1.1;

    for (const s of [pos - hw, pos + hw]) {
      // Halo pass
      drawLine(ctx, s, 0, s, size, `rgba(255, 170, 51, ${haloAlpha})`, haloW);
      drawLine(ctx, 0, s, size, s, `rgba(255, 170, 51, ${haloAlpha})`, haloW);
      drawLine(ectx, s, 0, s, size, `rgba(255, 166, 35, ${haloAlpha * 1.15})`, haloW);
      drawLine(ectx, 0, s, size, s, `rgba(255, 166, 35, ${haloAlpha * 1.15})`, haloW);
      // Crisp core line
      drawLine(ctx, s, 0, s, size, `rgba(245, 178, 66, ${coreAlpha})`, coreW);
      drawLine(ctx, 0, s, size, s, `rgba(245, 178, 66, ${coreAlpha})`, coreW);
      drawLine(ectx, s, 0, s, size, `rgba(255, 198, 92, ${coreAlpha * 0.92})`, coreW);
      drawLine(ectx, 0, s, size, s, `rgba(255, 198, 92, ${coreAlpha * 0.92})`, coreW);
    }
  };

  for (let i = 0; i < streetCenters.length; i++) {
    const isMain = i === 0 || i === 2;
    const hw = isMain ? streetHalfPx + 4 : streetHalfPx;
    drawEdgePair(streetCenters[i], hw, isMain);
  }

  // Subtle zebra crosswalks + warm intersection glow
  for (let ix = 0; ix < streetCenters.length; ix++) {
    for (let iy = 0; iy < streetCenters.length; iy++) {
      const x = streetCenters[ix];
      const y = streetCenters[iy];
      const mainX = ix === 0 || ix === 2;
      const mainY = iy === 0 || iy === 2;
      const hwX = mainX ? streetHalfPx + 4 : streetHalfPx;
      const hwY = mainY ? streetHalfPx + 4 : streetHalfPx;

      // Warm radial pool at intersection center
      const r = mainX && mainY ? 96 : 56;
      const ig = ectx.createRadialGradient(x, y, 2, x, y, r);
      ig.addColorStop(0, mainX && mainY ? 'rgba(255, 190, 90, 0.36)' : 'rgba(255, 175, 65, 0.16)');
      ig.addColorStop(1, 'rgba(255, 160, 40, 0.0)');
      ectx.fillStyle = ig;
      ectx.fillRect(x - r, y - r, r * 2, r * 2);

      // Subtle zebra stripes
      ctx.fillStyle = 'rgba(215, 222, 232, 0.12)';
      for (let z = -hwX + 10; z <= hwX - 10; z += 11) {
        ctx.fillRect(x + z, y - hwY - 12, 5, 10);
        ctx.fillRect(x + z, y + hwY + 2, 5, 10);
      }
      for (let z = -hwY + 10; z <= hwY - 10; z += 11) {
        ctx.fillRect(x - hwX - 12, y + z, 10, 5);
        ctx.fillRect(x + hwX + 2, y + z, 10, 5);
      }
    }
  }

  const setup = (canvas, isSRGB) => {
    const tex = new THREE.CanvasTexture(canvas);
    if (isSRGB) tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(7, 7);
    tex.anisotropy = maxAniso;
    return tex;
  };

  return {
    map: setup(cMap, true),
    emissiveMap: setup(cEm, true),
    bumpMap: setup(cBump, false),
    roughnessMap: setup(cRough, false)
  };
}

function createCityFacadeTextures(maxAniso) {
  const size = 512;
  const rng = createSeededRandom(303);

  const cAlbedo = document.createElement('canvas');
  cAlbedo.width = size; cAlbedo.height = size;
  const ctxA = cAlbedo.getContext('2d');

  const cBump = document.createElement('canvas');
  cBump.width = size; cBump.height = size;
  const ctxB = cBump.getContext('2d');

  const cRough = document.createElement('canvas');
  cRough.width = size; cRough.height = size;
  const ctxR = cRough.getContext('2d');

  const cEm = document.createElement('canvas');
  cEm.width = size; cEm.height = size;
  const ctxE = cEm.getContext('2d');

  // Matte architectural stone/slate base (uses instance color multiplier cleanly)
  ctxA.fillStyle = '#c8d0dc';
  ctxA.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#d4d4d4';
  ctxB.fillRect(0, 0, size, size);
  ctxR.fillStyle = '#d6d6d6'; // ~0.84 concrete/stone roughness
  ctxR.fillRect(0, 0, size, size);
  ctxE.fillStyle = '#000000';
  ctxE.fillRect(0, 0, size, size);

  // Subtle horizontal floor band variations
  const rows = 4;
  const cols = 6;
  const rowH = size / rows;
  const colW = size / cols;

  for (let r = 0; r < rows; r++) {
    const bandY = r * rowH;
    const tone = 188 + Math.floor(rng() * 24);
    ctxA.fillStyle = `rgb(${tone}, ${tone + 6}, ${tone + 16})`;
    ctxA.fillRect(0, bandY, size, rowH);

    // Cornice/spandrel groove
    ctxA.fillStyle = 'rgba(40, 48, 62, 0.35)';
    ctxA.fillRect(0, bandY, size, 12);
    ctxB.fillStyle = '#f2f2f2';
    ctxB.fillRect(0, bandY, size, 10);

    for (let c = 0; c < cols; c++) {
      const wx = c * colW + 14;
      const wy = bandY + 26;
      const ww = colW - 28;
      const wh = rowH - 44;

      // Recessed dark window pane
      ctxA.fillStyle = '#2d3748';
      ctxA.fillRect(wx, wy, ww, wh);
      ctxB.fillStyle = '#383838'; // recessed
      ctxB.fillRect(wx, wy, ww, wh);
      ctxR.fillStyle = '#383838'; // ~0.22 glossy window glass
      ctxR.fillRect(wx, wy, ww, wh);

      // Subtle vertical mullion in window center
      ctxA.fillStyle = '#8b95a6';
      ctxA.fillRect(wx + ww / 2 - 1.5, wy, 3, wh);
      ctxB.fillStyle = '#b8b8b8';
      ctxB.fillRect(wx + ww / 2 - 1.5, wy, 3, wh);
      ctxR.fillStyle = '#b8b8b8';
      ctxR.fillRect(wx + ww / 2 - 1.5, wy, 3, wh);

      // Only 3.5% - 5% softly lit muted amber windows
      if (rng() < 0.045) {
        const g = ctxE.createLinearGradient(wx, wy, wx, wy + wh);
        g.addColorStop(0, 'rgba(201, 138, 59, 0.85)');
        g.addColorStop(1, 'rgba(130, 82, 28, 0.45)');
        ctxE.fillStyle = g;
        ctxE.fillRect(wx + 2, wy + 2, ww - 4, wh - 4);
      }
    }
  }

  const wrap = (c, isSRGB) => {
    const t = new THREE.CanvasTexture(c);
    if (isSRGB) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = maxAniso;
    return t;
  };

  return {
    albedo: wrap(cAlbedo, true),
    bump: wrap(cBump, false),
    roughness: wrap(cRough, false),
    emissive: wrap(cEm, true)
  };
}

function createGymFloorTextures(maxAniso) {
  const size = 512;
  const rng = createSeededRandom(404);

  const cAlbedo = document.createElement('canvas');
  cAlbedo.width = size; cAlbedo.height = size;
  const ctxA = cAlbedo.getContext('2d');

  const cRough = document.createElement('canvas');
  cRough.width = size; cRough.height = size;
  const ctxR = cRough.getContext('2d');

  // Warm wood/polished concrete industrial base
  ctxA.fillStyle = '#5c4632';
  ctxA.fillRect(0, 0, size, size);
  ctxR.fillStyle = '#929292';
  ctxR.fillRect(0, 0, size, size);

  // Subtle plank strips
  for (let y = 0; y < size; y += 24) {
    const d = Math.floor((rng() - 0.5) * 18);
    ctxA.fillStyle = `rgb(${98 + d}, ${74 + d}, ${52 + Math.floor(d * 0.7)})`;
    ctxA.fillRect(0, y, size, 23);
    ctxA.fillStyle = 'rgba(28, 20, 14, 0.25)';
    ctxA.fillRect(0, y + 23, size, 1);
    const rv = Math.floor(125 + (rng() - 0.5) * 40);
    ctxR.fillStyle = `rgb(${rv}, ${rv}, ${rv})`;
    ctxR.fillRect(0, y, size, 24);
  }

  // Painted warm global-illumination pools under LED rails
  const gi = ctxA.createRadialGradient(size * 0.52, size * 0.52, 24, size * 0.5, size * 0.5, size * 0.52);
  gi.addColorStop(0.0, 'rgba(255, 204, 118, 0.44)');
  gi.addColorStop(0.55, 'rgba(220, 152, 68, 0.16)');
  gi.addColorStop(1.0, 'rgba(18, 13, 10, 0.42)');
  ctxA.fillStyle = gi;
  ctxA.fillRect(0, 0, size, size);

  // Subtle dark perimeter AO shadow border
  const aoGrad = ctxA.createLinearGradient(0, 0, 0, 54);
  aoGrad.addColorStop(0, 'rgba(10, 8, 6, 0.5)');
  aoGrad.addColorStop(1, 'rgba(10, 8, 6, 0.0)');
  ctxA.fillStyle = aoGrad;
  ctxA.fillRect(0, 0, size, 54);

  const albedo = new THREE.CanvasTexture(cAlbedo);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.anisotropy = maxAniso;

  const roughness = new THREE.CanvasTexture(cRough);
  roughness.anisotropy = maxAniso;

  return { albedo, roughness };
}

function createSolarTextures(maxAniso) {
  const size = 256;
  const cA = document.createElement('canvas'); cA.width = size; cA.height = size;
  const ctxA = cA.getContext('2d');
  const cB = document.createElement('canvas'); cB.width = size; cB.height = size;
  const ctxB = cB.getContext('2d');
  const cR = document.createElement('canvas'); cR.width = size; cR.height = size;
  const ctxR = cR.getContext('2d');

  ctxA.fillStyle = '#111c2d';
  ctxA.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#606060';
  ctxB.fillRect(0, 0, size, size);
  ctxR.fillStyle = '#383838'; // glossy glass cells
  ctxR.fillRect(0, 0, size, size);

  // Fine silver busbars
  ctxA.strokeStyle = 'rgba(185, 208, 236, 0.55)';
  ctxA.lineWidth = 2;
  ctxB.strokeStyle = '#d8d8d8';
  ctxB.lineWidth = 2;
  ctxR.strokeStyle = '#909090';
  ctxR.lineWidth = 2;
  for (let i = 0; i <= size; i += 32) {
    ctxA.beginPath(); ctxA.moveTo(i, 0); ctxA.lineTo(i, size); ctxA.stroke();
    ctxB.beginPath(); ctxB.moveTo(i, 0); ctxB.lineTo(i, size); ctxB.stroke();
    ctxR.beginPath(); ctxR.moveTo(i, 0); ctxR.lineTo(i, size); ctxR.stroke();
  }
  for (let j = 0; j <= size; j += 64) {
    ctxA.beginPath(); ctxA.moveTo(0, j); ctxA.lineTo(size, j); ctxA.stroke();
    ctxB.beginPath(); ctxB.moveTo(0, j); ctxB.lineTo(size, j); ctxB.stroke();
    ctxR.beginPath(); ctxR.moveTo(0, j); ctxR.lineTo(size, j); ctxR.stroke();
  }

  // Aluminum outer frame
  ctxA.strokeStyle = '#7e8ba0';
  ctxA.lineWidth = 8;
  ctxA.strokeRect(0, 0, size, size);

  const albedo = new THREE.CanvasTexture(cA); albedo.colorSpace = THREE.SRGBColorSpace; albedo.anisotropy = maxAniso;
  const bump = new THREE.CanvasTexture(cB); bump.anisotropy = maxAniso;
  const roughness = new THREE.CanvasTexture(cR); roughness.anisotropy = maxAniso;
  return { albedo, bump, roughness };
}

function createHvacTextures(maxAniso) {
  const size = 256;
  const cA = document.createElement('canvas'); cA.width = size; cA.height = size;
  const ctxA = cA.getContext('2d');
  const cB = document.createElement('canvas'); cB.width = size; cB.height = size;
  const ctxB = cB.getContext('2d');

  ctxA.fillStyle = '#47505e';
  ctxA.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#8a8a8a';
  ctxB.fillRect(0, 0, size, size);

  // Side louvers
  for (let y = 26; y < 230; y += 14) {
    ctxA.fillStyle = '#252b35';
    ctxA.fillRect(18, y, size - 36, 5);
    ctxB.fillStyle = '#363636';
    ctxB.fillRect(18, y, size - 36, 5);
  }
  // Circular dark fan grille overlay
  ctxA.beginPath(); ctxA.arc(128, 128, 86, 0, Math.PI * 2);
  ctxA.fillStyle = '#181c24'; ctxA.fill();
  ctxA.strokeStyle = '#6c7789'; ctxA.lineWidth = 6; ctxA.stroke();

  ctxB.beginPath(); ctxB.arc(128, 128, 86, 0, Math.PI * 2);
  ctxB.fillStyle = '#242424'; ctxB.fill();

  // Concentric wire rings & blades
  ctxA.strokeStyle = '#5a6373'; ctxA.lineWidth = 2;
  for (const r of [24, 48, 70]) {
    ctxA.beginPath(); ctxA.arc(128, 128, r, 0, Math.PI * 2); ctxA.stroke();
  }
  ctxA.fillStyle = '#2e3542';
  for (let a = 0; a < 4; a++) {
    ctxA.save();
    ctxA.translate(128, 128);
    ctxA.rotate((a * Math.PI) / 2 + 0.4);
    ctxA.fillRect(-10, 6, 20, 68);
    ctxA.restore();
  }

  const albedo = new THREE.CanvasTexture(cA); albedo.colorSpace = THREE.SRGBColorSpace; albedo.anisotropy = maxAniso;
  const bump = new THREE.CanvasTexture(cB); bump.anisotropy = maxAniso;
  return { albedo, bump };
}

function createSkylightTexture(maxAniso) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0.0, '#ffd485');
  g.addColorStop(0.55, '#d88e36');
  g.addColorStop(1.0, '#8a541d');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 128);
  // Subtle glazing dividers
  ctx.strokeStyle = '#1b1f27';
  ctx.lineWidth = 6;
  for (let x = 0; x <= 256; x += 51.2) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 128); ctx.stroke();
  }
  ctx.strokeRect(0, 0, 256, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createRadialGlowTexture() {
  const size = 256;
  const c = document.createElement('canvas'); c.width = size; c.height = size;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0.0, 'rgba(255, 245, 210, 1.0)');
  g.addColorStop(0.16, 'rgba(255, 200, 102, 0.72)');
  g.addColorStop(0.45, 'rgba(245, 160, 42, 0.24)');
  g.addColorStop(0.75, 'rgba(245, 140, 28, 0.05)');
  g.addColorStop(1.0, 'rgba(245, 140, 28, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createContactAOTexture() {
  const size = 128;
  const c = document.createElement('canvas'); c.width = size; c.height = size;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 18, 64, 64, 62);
  g.addColorStop(0.0, 'rgba(0, 0, 0, 0.78)');
  g.addColorStop(0.68, 'rgba(0, 0, 0, 0.45)');
  g.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(c);
}

function createParkIslandTexture(maxAniso, seed) {
  const size = 512;
  const rng = createSeededRandom(seed);
  const c = document.createElement('canvas'); c.width = size; c.height = size;
  const ctx = c.getContext('2d');

  // Slate curb outer border
  ctx.fillStyle = '#202632';
  ctx.fillRect(0, 0, size, size);

  // Dark forest green lawn (#14251e)
  ctx.fillStyle = '#14251e';
  ctx.fillRect(14, 14, size - 28, size - 28);

  // Subtle grass variation
  for (let i = 0; i < 650; i++) {
    const x = 18 + rng() * (size - 36);
    const y = 18 + rng() * (size - 36);
    ctx.fillStyle = rng() > 0.5 ? 'rgba(26, 52, 38, 0.35)' : 'rgba(12, 26, 20, 0.35)';
    ctx.fillRect(x, y, 8 + rng() * 14, 8 + rng() * 14);
  }

  // Curved winding gravel paths (#283d33)
  ctx.strokeStyle = '#283d33';
  ctx.lineWidth = 18;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(18, size * 0.25);
  ctx.bezierCurveTo(size * 0.35, size * 0.65, size * 0.65, size * 0.25, size - 18, size * 0.72);
  ctx.stroke();
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(size * 0.32, 18);
  ctx.quadraticCurveTo(size * 0.55, size * 0.5, size * 0.7, size - 18);
  ctx.stroke();

  // Inner circle plaza
  ctx.fillStyle = '#2d4238';
  ctx.beginPath();
  ctx.arc(size * 0.5, size * 0.5, 34, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createStemTexture() {
  const c = document.createElement('canvas'); c.width = 16; c.height = 256;
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 256, 0, 0);
  grad.addColorStop(0.0, 'rgba(255, 240, 200, 1.0)');
  grad.addColorStop(0.4, 'rgba(255, 206, 118, 0.92)');
  grad.addColorStop(0.85, 'rgba(255, 196, 102, 0.45)');
  grad.addColorStop(1.0, 'rgba(255, 224, 150, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 16, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSubBadgeTexture(text) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 48;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#141820';
  ctx.fillRect(0, 0, 256, 48);
  ctx.font = '800 26px Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffcb6b';
  ctx.fillText(text, 128, 25);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// --- 3. TRUE 3D EXTRUDED "GYM" LETTER GEOMETRIES ---
function buildExtrudedGymLetters(frontMat, sideMat) {
  const group = new THREE.Group();
  const extrudeOpts = {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.014,
    bevelSegments: 2
  };
  const mats = [frontMat, sideMat];

  // 'G' shape (0..0.46 x 0..0.60)
  const gShape = new THREE.Shape();
  gShape.moveTo(0.46, 0.48);
  gShape.lineTo(0.36, 0.48);
  gShape.lineTo(0.36, 0.50);
  gShape.lineTo(0.11, 0.50);
  gShape.lineTo(0.11, 0.10);
  gShape.lineTo(0.36, 0.10);
  gShape.lineTo(0.36, 0.25);
  gShape.lineTo(0.24, 0.25);
  gShape.lineTo(0.24, 0.34);
  gShape.lineTo(0.46, 0.34);
  gShape.lineTo(0.46, 0.0);
  gShape.lineTo(0.0, 0.0);
  gShape.lineTo(0.0, 0.60);
  gShape.lineTo(0.46, 0.60);
  gShape.closePath();

  // 'Y' shape (0..0.46 x 0..0.60)
  const yShape = new THREE.Shape();
  yShape.moveTo(0.0, 0.60);
  yShape.lineTo(0.11, 0.60);
  yShape.lineTo(0.23, 0.36);
  yShape.lineTo(0.35, 0.60);
  yShape.lineTo(0.46, 0.60);
  yShape.lineTo(0.285, 0.25);
  yShape.lineTo(0.285, 0.0);
  yShape.lineTo(0.175, 0.0);
  yShape.lineTo(0.175, 0.25);
  yShape.closePath();

  // 'M' shape (0..0.54 x 0..0.60)
  const mShape = new THREE.Shape();
  mShape.moveTo(0.0, 0.0);
  mShape.lineTo(0.10, 0.0);
  mShape.lineTo(0.10, 0.40);
  mShape.lineTo(0.27, 0.14);
  mShape.lineTo(0.44, 0.40);
  mShape.lineTo(0.44, 0.0);
  mShape.lineTo(0.54, 0.0);
  mShape.lineTo(0.54, 0.60);
  mShape.lineTo(0.43, 0.60);
  mShape.lineTo(0.27, 0.32);
  mShape.lineTo(0.11, 0.60);
  mShape.lineTo(0.0, 0.60);
  mShape.closePath();

  const letterG = new THREE.Mesh(new THREE.ExtrudeGeometry(gShape, extrudeOpts), mats);
  letterG.position.set(0, 0, 0);
  const letterY = new THREE.Mesh(new THREE.ExtrudeGeometry(yShape, extrudeOpts), mats);
  letterY.position.set(0.56, 0, 0);
  const letterM = new THREE.Mesh(new THREE.ExtrudeGeometry(mShape, extrudeOpts), mats);
  letterM.position.set(1.12, 0, 0);

  group.add(letterG, letterY, letterM);
  // Center horizontally around x = 0
  group.position.set(-0.83, 0, -0.07);
  return group;
}

// --- 4. HOLLOW RECTANGULAR PARAPET FRAME GEOMETRY FOR CITY BUILDINGS ---
function createHollowParapetGeometry() {
  const outer = new THREE.Shape();
  outer.moveTo(-0.5, -0.5);
  outer.lineTo(0.5, -0.5);
  outer.lineTo(0.5, 0.5);
  outer.lineTo(-0.5, 0.5);
  outer.closePath();

  const t = 0.075;
  const hole = new THREE.Path();
  hole.moveTo(-0.5 + t, -0.5 + t);
  hole.lineTo(0.5 - t, -0.5 + t);
  hole.lineTo(0.5 - t, 0.5 - t);
  hole.lineTo(-0.5 + t, 0.5 - t);
  hole.closePath();
  outer.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(outer, { depth: 0.14, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2); // Extrude upwards along +Y
  return geo;
}

// --- 5. MINIATURE EQUIPMENT HELPERS ---
function createMiniTreadmill(shared) {
  const g = new THREE.Group();
  const deck = new THREE.Mesh(shared.tmDeckGeo, shared.equipDarkMat);
  deck.position.set(0, 0.06, 0);
  deck.rotation.x = 0.06;
  const upL = new THREE.Mesh(shared.tmPostGeo, shared.equipDarkMat);
  upL.position.set(-0.16, 0.32, 0.34);
  upL.rotation.x = -0.18;
  const upR = upL.clone();
  upR.position.x = 0.16;
  const bar = new THREE.Mesh(shared.tmBarGeo, shared.equipDarkMat);
  bar.position.set(0, 0.54, 0.28);
  const consoleMesh = new THREE.Mesh(shared.tmConsoleGeo, shared.screenGlowMat);
  consoleMesh.position.set(0, 0.58, 0.26);
  consoleMesh.rotation.x = -0.4;
  g.add(deck, upL, upR, bar, consoleMesh);
  return g;
}

function createMiniBike(shared) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(shared.bikeBaseGeo, shared.equipDarkMat);
  base.position.set(0, 0.04, 0);
  const wheel = new THREE.Mesh(shared.wheelGeo, shared.chromeMat);
  wheel.rotation.z = Math.PI / 2;
  wheel.position.set(0, 0.22, 0.22);
  const seatPost = new THREE.Mesh(shared.tmPostGeo, shared.equipDarkMat);
  seatPost.scale.set(1, 0.72, 1);
  seatPost.position.set(0, 0.22, -0.18);
  const seat = new THREE.Mesh(shared.seatGeo, shared.leatherMat);
  seat.position.set(0, 0.42, -0.18);
  const handle = new THREE.Mesh(shared.tmPostGeo, shared.equipDarkMat);
  handle.scale.set(1, 0.9, 1);
  handle.position.set(0, 0.28, 0.2);
  g.add(base, wheel, seatPost, seat, handle);
  return g;
}

function createMiniPowerRack(shared) {
  const g = new THREE.Group();
  const posts = [[-0.42, -0.34], [0.42, -0.34], [-0.42, 0.34], [0.42, 0.34]];
  for (const [px, pz] of posts) {
    const p = new THREE.Mesh(shared.rackPostGeo, shared.equipDarkMat);
    p.position.set(px, 0.54, pz);
    g.add(p);
  }
  const topL = new THREE.Mesh(shared.rackBeamGeo, shared.equipDarkMat);
  topL.position.set(0, 1.08, 0.34);
  const topR = topL.clone();
  topR.position.z = -0.34;
  g.add(topL, topR);

  // Olympic barbell + gold-rimmed plates
  const bar = new THREE.Mesh(shared.barbellGeo, shared.chromeMat);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 0.68, 0.16);
  g.add(bar);
  for (const side of [-0.48, 0.48]) {
    const plate = new THREE.Mesh(shared.plateGeo, shared.equipDarkMat);
    plate.rotation.z = Math.PI / 2;
    plate.position.set(side, 0.68, 0.16);
    const rim = new THREE.Mesh(shared.plateRimGeo, shared.goldAccentMat);
    rim.rotation.z = Math.PI / 2;
    rim.position.set(side + (side > 0 ? 0.025 : -0.025), 0.68, 0.16);
    g.add(plate, rim);
  }
  return g;
}

function createMiniDumbbellRack(shared) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(shared.dbRackGeo, shared.equipDarkMat);
  body.position.set(0, 0.24, 0);
  g.add(body);
  for (let tier = 0; tier < 2; tier++) {
    for (let i = 0; i < 6; i++) {
      const db = new THREE.Mesh(shared.dbGeo, shared.chromeMat);
      db.rotation.x = Math.PI / 2;
      db.position.set(-0.75 + i * 0.3, 0.22 + tier * 0.18, 0.08 - tier * 0.06);
      g.add(db);
    }
  }
  return g;
}

// --- 6. HERO 3-STORY CUTAWAY GYM DIORAMA ---
function createHeroGymDiorama(gymData, index, shared) {
  const root = new THREE.Group();
  root.position.set(gymData.coords.x, 0, gymData.coords.z);

  // --- Ground Holographic Veil (Custom GLSL ShaderMaterial) ---
  const holoGroup = new THREE.Group();

  const groundGlow = new THREE.Mesh(
    shared.groundGlowGeo,
    new THREE.MeshBasicMaterial({
      map: shared.radialGlowTex,
      color: 0xffbe55,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  groundGlow.rotation.x = -Math.PI / 2;
  groundGlow.position.y = 0.018;
  holoGroup.add(groundGlow);

  const laserLineMat = new THREE.MeshBasicMaterial({
    color: 0xffe094,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const makeLaserFrame = (size, thickness) => {
    const fg = new THREE.Group();
    const h = size / 2;
    const hGeo = new THREE.PlaneGeometry(size + thickness, thickness);
    const vGeo = new THREE.PlaneGeometry(thickness, size + thickness);
    const n = new THREE.Mesh(hGeo, laserLineMat); n.rotation.x = -Math.PI / 2; n.position.set(0, 0.026, -h);
    const s = n.clone(); s.position.z = h;
    const w = new THREE.Mesh(vGeo, laserLineMat); w.rotation.x = -Math.PI / 2; w.position.set(-h, 0.026, 0);
    const e = w.clone(); e.position.x = h;
    fg.add(n, s, w, e);
    return fg;
  };
  holoGroup.add(makeLaserFrame(8.1, 0.048));
  holoGroup.add(makeLaserFrame(7.2, 0.028));

  const veilUniforms = {
    uTime: { value: 0 },
    uOpacity: { value: 1.0 },
    uColorBase: { value: new THREE.Color(0xffe29a) },
    uColorMid: { value: new THREE.Color(0xf5a623) }
  };
  const veilMat = new THREE.ShaderMaterial({
    uniforms: veilUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      uniform vec3 uColorBase;
      uniform vec3 uColorMid;
      varying vec2 vUv;
      void main() {
        float baseLine = exp(-vUv.y * 42.0) * 0.92;
        float veil = pow(max(0.0, 1.0 - vUv.y), 2.5) * 0.46;
        float edgeBoost = pow(abs(vUv.x - 0.5) * 2.0, 5.0) * 0.34 * pow(max(0.0, 1.0 - vUv.y), 1.2);
        float shimmer = 0.90 + 0.10 * sin(vUv.y * 14.0 - uTime * 2.2 + vUv.x * 3.1415);
        float alpha = clamp((baseLine + veil + edgeBoost) * shimmer, 0.0, 1.0) * uOpacity;
        vec3 col = mix(uColorMid, uColorBase, clamp(baseLine * 1.4 + edgeBoost * 1.5, 0.0, 1.0));
        gl_FragColor = vec4(col * alpha * 1.2, alpha);
      }
    `
  });

  const veilWalls = new THREE.Group();
  const veilGeo = new THREE.PlaneGeometry(8.1, 1.0);
  const vN = new THREE.Mesh(veilGeo, veilMat); vN.position.set(0, 0, -4.05);
  const vS = new THREE.Mesh(veilGeo, veilMat); vS.position.set(0, 0, 4.05);
  const vW = new THREE.Mesh(veilGeo, veilMat); vW.rotation.y = Math.PI / 2; vW.position.set(-4.05, 0, 0);
  const vE = new THREE.Mesh(veilGeo, veilMat); vE.rotation.y = Math.PI / 2; vE.position.set(4.05, 0, 0);
  veilWalls.add(vN, vS, vW, vE);
  holoGroup.add(veilWalls);

  root.add(holoGroup);

  // --- Levitating Building ---
  const building = new THREE.Group();
  root.add(building);

  // Chamfered architectural concrete plinth (8.2 x 0.24 x 8.2) + dark sub-base
  const plinth = new THREE.Mesh(shared.plinthGeo, shared.concreteMat);
  plinth.position.y = 0.02;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  building.add(plinth);

  const subBase = new THREE.Mesh(
    new THREE.BoxGeometry(7.7, 0.12, 7.7),
    shared.darkSubBaseMat
  );
  subBase.position.y = -0.14;
  building.add(subBase);

  // Subtle warm LED threshold strips at entrances
  const threshF = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.02, 0.08), shared.ledStripMat);
  threshF.position.set(0, 0.145, 3.62);
  const threshR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.02, 1.6), shared.ledStripMat);
  threshR.position.set(3.62, 0.145, 0);
  building.add(threshF, threshR);

  // --- Floor Slabs (with L-shaped open front-corner atrium on Floors 2 & 3) ---
  // Floor 1 (y = 0.14): full 6.6 x 6.6
  const slab1 = new THREE.Mesh(shared.slabFullGeo, shared.gymFloorMat);
  slab1.position.y = 0.14;
  slab1.receiveShadow = true;
  building.add(slab1);

  const addLSlab = (y, mat) => {
    // Wing A (left/back): x in [-3.3, +0.7], z in [-3.3, +3.3] (width 4.0, depth 6.6)
    const wingA = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.14, 6.6), mat);
    wingA.position.set(-1.3, y, 0);
    wingA.receiveShadow = true;
    wingA.castShadow = true;
    // Wing B (right/back): x in [+0.7, +3.3], z in [-3.3, +0.7] (width 2.6, depth 4.0)
    const wingB = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 4.0), mat);
    wingB.position.set(2.0, y, -1.3);
    wingB.receiveShadow = true;
    wingB.castShadow = true;
    building.add(wingA, wingB);

    // Glass balustrades + slim gold/black handrails along inner atrium edge
    const balMat = shared.balustradeGlassMat;
    const balA = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.42), balMat);
    balA.rotation.y = Math.PI / 2;
    balA.position.set(0.7, y + 0.28, 2.0);
    const balB = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.42), balMat);
    balB.position.set(2.0, y + 0.28, 0.7);
    const railA = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 2.62), shared.goldAccentMat);
    railA.position.set(0.7, y + 0.49, 2.0);
    const railB = new THREE.Mesh(new THREE.BoxGeometry(2.62, 0.04, 0.04), shared.goldAccentMat);
    railB.position.set(2.0, y + 0.49, 0.7);
    building.add(balA, balB, railA, railB);
  };
  addLSlab(1.68, shared.gymFloorMat);
  addLSlab(3.22, shared.gymFloorMat);

  // Slab outer edge metallic trims
  for (const sy of [0.14, 1.68, 3.22, 4.76]) {
    const tF = new THREE.Mesh(new THREE.BoxGeometry(6.86, 0.14, 0.08), shared.steelMat);
    tF.position.set(0, sy, 3.38);
    const tR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 6.86), shared.steelMat);
    tR.position.set(3.38, sy, 0);
    building.add(tF, tR);
  }

  // Warm recessed LED ceiling rails under each ceiling
  const ledRails = [];
  for (const cy of [1.58, 3.12, 4.66]) {
    for (const rx of [-2.1, -0.6]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.03, 5.2), shared.ledStripMat);
      rail.position.set(rx, cy, -0.2);
      building.add(rail);
      ledRails.push(rail);
    }
    for (const rz of [-2.1, -0.6]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.03, 0.08), shared.ledStripMat);
      rail.position.set(-0.2, cy, rz);
      building.add(rail);
      ledRails.push(rail);
    }
  }

  // --- Curtain-Wall Structural Steel Frame & Mullions ---
  const steel = shared.steelMat;
  // 4 structural corner pillars + architectural dark end-piers
  const cornerCoords = [[-3.32, -3.32], [3.32, -3.32], [-3.32, 3.32], [3.32, 3.32]];
  for (const [cx, cz] of cornerCoords) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.22, 4.76, 0.22), steel);
    p.position.set(cx, 2.45, cz);
    p.castShadow = true;
    building.add(p);
  }
  // End-piers framing the cutaway facades
  const pierL = new THREE.Mesh(new THREE.BoxGeometry(0.92, 4.72, 0.22), steel);
  pierL.position.set(-2.92, 2.46, 3.32);
  const pierR = new THREE.Mesh(new THREE.BoxGeometry(0.22, 4.72, 0.92), steel);
  pierR.position.set(3.32, 2.46, -2.92);
  building.add(pierL, pierR);

  // 6 fine vertical mullions per glazed front facade (+Z and +X)
  for (let i = 1; i <= 6; i++) {
    const t = -2.35 + (i / 7) * 5.6;
    const mF = new THREE.Mesh(shared.mullionGeo, steel);
    mF.position.set(t, 2.45, 3.38);
    const mR = new THREE.Mesh(shared.mullionGeo, steel);
    mR.position.set(3.38, 2.45, t);
    building.add(mF, mR);
  }
  // 2 horizontal transoms/spandrels per story
  for (const ty of [0.85, 1.38, 2.38, 2.92, 3.92, 4.46]) {
    const trF = new THREE.Mesh(new THREE.BoxGeometry(6.72, 0.038, 0.05), steel);
    trF.position.set(0, ty, 3.38);
    const trR = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.038, 6.72), steel);
    trR.position.set(3.38, ty, 0);
    building.add(trF, trR);
  }

  // PBR Curtain-Wall Glass (+Z and +X)
  const glassF = new THREE.Mesh(shared.facadeGlassGeo, shared.curtainGlassMat);
  glassF.position.set(0, 2.45, 3.40);
  const glassR = new THREE.Mesh(shared.facadeGlassGeo, shared.curtainGlassMat);
  glassR.rotation.y = Math.PI / 2;
  glassR.position.set(3.40, 2.45, 0);
  building.add(glassF, glassR);

  // Ground-floor double glass entrance doors + lit canopies
  const makeEntrance = (rotY, pos) => {
    const eg = new THREE.Group();
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.07, 0.65), steel);
    canopy.position.set(0, 1.36, 0.32);
    const cLed = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.025, 0.06), shared.ledStripMat);
    cLed.position.set(0, 1.32, 0.54);
    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.18, 0.06), steel);
    doorFrame.position.set(0, 0.72, 0.03);
    eg.add(canopy, cLed, doorFrame);
    eg.rotation.y = rotY;
    eg.position.set(pos[0], 0, pos[1]);
    building.add(eg);
  };
  makeEntrance(0, [0.4, 3.36]);
  makeEntrance(Math.PI / 2, [3.36, 0.4]);

  // Warm interior back walls (-X and -Z) + amber-backlit mirrors on all 3 floors
  const backWLeft = new THREE.Mesh(new THREE.BoxGeometry(0.16, 4.65, 6.7), shared.backWallMat);
  backWLeft.position.set(-3.3, 2.44, 0);
  const backWRight = new THREE.Mesh(new THREE.BoxGeometry(6.7, 4.65, 0.16), shared.backWallMat);
  backWRight.position.set(0, 2.44, -3.3);
  building.add(backWLeft, backWRight);

  for (const my of [0.88, 2.42, 3.96]) {
    // Amber-backlit mirror halo + dark reflective panel on -Z wall
    const haloZ = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.92), shared.mirrorHaloMat);
    haloZ.position.set(0.8, my, -3.20);
    const mirZ = new THREE.Mesh(new THREE.PlaneGeometry(3.26, 0.82), shared.mirrorGlassMat);
    mirZ.position.set(0.8, my, -3.19);
    building.add(haloZ, mirZ);
    // And on -X wall
    const haloX = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.92), shared.mirrorHaloMat);
    haloX.rotation.y = Math.PI / 2;
    haloX.position.set(-3.20, my, 1.1);
    const mirX = new THREE.Mesh(new THREE.PlaneGeometry(2.66, 0.82), shared.mirrorGlassMat);
    mirX.rotation.y = Math.PI / 2;
    mirX.position.set(-3.19, my, 1.1);
    building.add(haloX, mirX);
  }

  // --- 3-STORY DENSELY FURNISHED INTERIOR ---
  // FLOOR 1 (y = 0.21): 8 treadmills, 4 bikes, slatted wood reception desk
  for (let i = 0; i < 4; i++) {
    const tm = createMiniTreadmill(shared);
    tm.position.set(-1.9 + i * 0.82, 0.21, 2.15);
    building.add(tm);
  }
  for (let i = 0; i < 4; i++) {
    const tm = createMiniTreadmill(shared);
    tm.rotation.y = Math.PI / 2;
    tm.position.set(2.15, 0.21, -1.9 + i * 0.82);
    building.add(tm);
  }
  for (let i = 0; i < 4; i++) {
    const bk = createMiniBike(shared);
    bk.position.set(-1.4 + i * 0.8, 0.21, 0.85);
    building.add(bk);
  }
  // Reception desk
  const desk = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.62, 0.56), shared.woodDeskMat);
  desk.position.set(-1.6, 0.52, -2.25);
  const deskLed = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.04, 0.04), shared.ledStripMat);
  deskLed.position.set(-1.6, 0.78, -1.96);
  building.add(desk, deskLed);

  // FLOOR 2 (y = 1.75): 3 Power Racks, 2 Dumbbell Racks, 4 Benches, Cable Crossover, Open Staircase
  const rackCoords = [[-1.9, 1.9], [-0.4, 1.9], [1.9, -1.7]];
  rackCoords.forEach(([rx, rz], i) => {
    const pr = createMiniPowerRack(shared);
    pr.position.set(rx, 1.75, rz);
    if (i === 2) pr.rotation.y = Math.PI / 2;
    building.add(pr);
  });
  const db1 = createMiniDumbbellRack(shared);
  db1.position.set(0.6, 1.75, -2.65);
  const db2 = createMiniDumbbellRack(shared);
  db2.rotation.y = Math.PI / 2;
  db2.position.set(-2.65, 1.75, 1.1);
  building.add(db1, db2);

  for (let i = 0; i < 4; i++) {
    const bench = new THREE.Mesh(shared.benchGeo, shared.leatherMat);
    bench.position.set(i < 2 ? -1.4 + i * 0.9 : 0.7 + (i - 2) * 0.85, 1.91, i < 2 ? 0.5 : -1.2);
    building.add(bench);
  }
  // Cable crossover
  const cable = new THREE.Group();
  const cT1 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.08, 0.24), shared.equipDarkMat);
  cT1.position.set(-0.75, 0.54, 0);
  const cT2 = cT1.clone(); cT2.position.x = 0.75;
  const cBeam = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.08, 0.1), shared.equipDarkMat);
  cBeam.position.set(0, 1.08, 0);
  cable.add(cT1, cT2, cBeam);
  cable.position.set(-1.3, 1.75, -1.3);
  building.add(cable);

  // Open steel-and-wood staircase (Floor 1 -> 2 -> 3)
  for (let flight = 0; flight < 2; flight++) {
    const baseY = flight === 0 ? 0.21 : 1.75;
    for (let s = 0; s < 8; s++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.05, 0.18), shared.woodDeskMat);
      step.position.set(-2.55, baseY + 0.18 * (s + 1), -1.7 + s * 0.22);
      building.add(step);
    }
  }

  // FLOOR 3 / MEZZANINE (y = 3.29): 5 treadmills/rowers, kettlebells, espalier, mats, 4 lit wall screens
  for (let i = 0; i < 3; i++) {
    const tm = createMiniTreadmill(shared);
    tm.position.set(-1.8 + i * 0.82, 3.29, 2.0);
    building.add(tm);
  }
  for (let i = 0; i < 2; i++) {
    const tm = createMiniTreadmill(shared);
    tm.rotation.y = Math.PI / 2;
    tm.position.set(2.05, 3.29, -1.2 + i * 0.9);
    building.add(tm);
  }
  for (let i = 0; i < 2; i++) {
    const kbRack = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.34, 0.32), shared.equipDarkMat);
    kbRack.position.set(-1.5 + i * 1.4, 3.46, -1.6);
    building.add(kbRack);
    const mat = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.02, 1.1), shared.darkSubBaseMat);
    mat.position.set(-1.5 + i * 0.85, 3.30, 0.1);
    building.add(mat);
  }
  // 4 miniature glowing screens (nod to FORGE.14 Pricing Wall)
  for (let i = 0; i < 4; i++) {
    const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.72), shared.ledStripMat);
    sc.position.set(-0.2 + i * 0.62, 3.92, -3.16);
    building.add(sc);
  }

  // --- PHOTOREALISTIC ROOFTOP TERRACE (y = 4.76, L-shaped cutaway) ---
  // Roof gravel membrane slabs
  const roofA = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.14, 6.8), shared.roofDeckMat);
  roofA.position.set(-1.6, 4.76, 0);
  roofA.receiveShadow = true;
  roofA.castShadow = true;
  const roofB = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.14, 3.6), shared.roofDeckMat);
  roofB.position.set(1.8, 4.76, -1.6);
  roofB.receiveShadow = true;
  roofB.castShadow = true;
  building.add(roofA, roofB);

  // Perimeter parapet with light metallic coping
  const addParapet = (w, d, x, z) => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(w, 0.36, d), shared.concreteMat);
    wall.position.set(x, 5.01, z);
    wall.castShadow = true;
    wall.receiveShadow = true;
    const coping = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.06, d + 0.04), shared.copingMat);
    coping.position.set(x, 5.21, z);
    building.add(wall, coping);
  };
  addParapet(6.8, 0.22, 0, -3.29);
  addParapet(3.7, 0.22, -1.55, 3.29);
  addParapet(0.22, 6.8, -3.29, 0);
  addParapet(0.22, 3.7, 3.29, -1.55);

  // Cutaway glass guard over open front-right atrium corner
  const atrGlassF = new THREE.Mesh(new THREE.BoxGeometry(3.15, 0.36, 0.04), shared.balustradeGlassMat);
  atrGlassF.position.set(1.75, 4.98, 0.2);
  const atrGlassR = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.36, 3.15), shared.balustradeGlassMat);
  atrGlassR.position.set(0.2, 4.98, 1.75);
  building.add(atrGlassF, atrGlassR);

  // TRUE 3D Extruded "GYM" letters on front-left roof corner + FORGE.14 sub-badge + warm deck glow
  const gymLetters = buildExtrudedGymLetters(shared.signFrontMat, shared.steelMat);
  gymLetters.position.set(-2.45, 5.24, 3.22);
  building.add(gymLetters);

  const subBadge = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.22, 0.06), shared.subBadgeMat);
  subBadge.position.set(-1.62, 5.02, 3.41);
  building.add(subBadge);

  const signSpill = new THREE.Mesh(
    shared.groundGlowGeo,
    new THREE.MeshBasicMaterial({
      map: shared.radialGlowTex,
      color: 0xffb84d,
      transparent: true,
      opacity: 0.32,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  signSpill.scale.set(0.28, 0.16, 1);
  signSpill.rotation.x = -Math.PI / 2;
  signSpill.position.set(-1.62, 4.85, 2.55);
  building.add(signSpill);

  // 5-Bay Inclined Warm-Lit Skylight (Verrière lumineuse)
  const skyGroup = new THREE.Group();
  const skyGlass = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.06, 1.2), shared.skylightMat);
  skyGlass.rotation.x = 0.30;
  skyGroup.add(skyGlass);
  for (let i = 0; i <= 5; i++) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.1, 1.24), shared.steelMat);
    rib.position.x = -1.05 + i * 0.42;
    rib.rotation.x = 0.30;
    skyGroup.add(rib);
  }
  skyGroup.position.set(-1.25, 4.98, 1.38);
  building.add(skyGroup);

  // 2 Rows of 5 Inclined Solar Panels
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 5; c++) {
      const panel = new THREE.Mesh(shared.solarPanelGeo, shared.solarMat);
      panel.rotation.x = 0.32;
      panel.position.set(-2.75 + c * 0.56, 5.0, -1.65 + r * 1.15);
      panel.castShadow = true;
      building.add(panel);
    }
  }

  // Technical Penthouse + Warm Door + 2 Detailed HVAC Units
  const penthouse = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.82, 1.45), shared.concreteMat);
  penthouse.position.set(1.0, 5.24, -1.7);
  penthouse.castShadow = true;
  penthouse.receiveShadow = true;
  const phCornice = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.08, 1.56), shared.copingMat);
  phCornice.position.set(1.0, 5.66, -1.7);
  const phDoor = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.62), shared.ledStripMat);
  phDoor.position.set(1.0, 5.14, -0.96);
  building.add(penthouse, phCornice, phDoor);

  for (let i = 0; i < 2; i++) {
    const hvac = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.44, 0.62), shared.hvacMat);
    hvac.position.set(-0.85 + i * 0.82, 5.05, -2.4);
    hvac.castShadow = true;
    building.add(hvac);
  }
  const conduit = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.6, 8), shared.copingMat);
  conduit.rotation.z = Math.PI / 2;
  conduit.position.set(0.0, 4.92, -2.05);
  building.add(conduit);

  // Landscaped Lounge Terrace (right roof wing)
  const deckWood = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.06, 2.4), shared.woodDeskMat);
  deckWood.position.set(2.38, 4.86, -1.5);
  building.add(deckWood);
  for (let i = 0; i < 2; i++) {
    const tz = -2.05 + i * 1.1;
    const table = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.04, 14), shared.steelMat);
    table.position.set(2.25, 5.04, tz);
    building.add(table);
    for (const [cx, cz] of [[-0.32, 0], [0.32, 0], [0, -0.32], [0, 0.32]]) {
      const ch = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.12), shared.steelMat);
      ch.position.set(2.25 + cx, 4.96, tz + cz);
      building.add(ch);
    }
    const planter = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.85), shared.darkSubBaseMat);
    planter.position.set(3.02, 4.98, tz);
    const bush1 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.19, 1), shared.shrubMat);
    bush1.position.set(3.02, 5.18, tz - 0.18);
    const bush2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 1), shared.shrubMat);
    bush2.position.set(3.02, 5.16, tz + 0.2);
    building.add(planter, bush1, bush2);
  }

  // Soft Radial Roof Anchor Glow + Tiny Sphere + Ultra-Fine Laser Stem (at x === z for dead-center HUD projection)
  const anchorPos = [-0.45, 4.85, -0.45];
  const anchorGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 0.95),
    new THREE.MeshBasicMaterial({
      map: shared.radialGlowTex,
      color: 0xffd27a,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  anchorGlow.rotation.x = -Math.PI / 2;
  anchorGlow.position.set(anchorPos[0], anchorPos[1], anchorPos[2]);
  building.add(anchorGlow);

  const anchorDot = new THREE.Mesh(
    new THREE.SphereGeometry(0.075, 16, 16),
    new THREE.MeshBasicMaterial({ color: 0xfff0c2 })
  );
  anchorDot.position.set(anchorPos[0], anchorPos[1] + 0.04, anchorPos[2]);
  building.add(anchorDot);

  const stemHeight = 2.25;
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.018, stemHeight, 8, 1, true),
    new THREE.MeshBasicMaterial({
      map: shared.stemTex,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  stem.position.set(anchorPos[0], anchorPos[1] + stemHeight * 0.5, anchorPos[2]);
  building.add(stem);

  // Clickable pin for inactive branches
  const pin = new THREE.Mesh(
    new THREE.SphereGeometry(0.5, 16, 16),
    new THREE.MeshBasicMaterial({ color: 0xf5a623, transparent: true, opacity: 0.9 })
  );
  pin.position.set(anchorPos[0], 6.0, anchorPos[2]);
  pin.userData.branchIndex = index;
  building.add(pin);

  return {
    root,
    building,
    holoGroup,
    veilWalls,
    veilUniforms,
    groundGlow,
    laserLineMat,
    stem,
    anchorGlow,
    anchorDot,
    pin,
    ledRails,
    anchorLocal: anchorPos,
    stemTopLocalY: anchorPos[1] + stemHeight,
    currentY: index === 0 ? 0.78 : 0.0
  };
}

// --- 7. MAIN EXPORT: buildGymMap(scene, renderer) ---
export function buildGymMap(scene, renderer) {
  const maxAniso = renderer ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 8;
  const envMap = createMapEnvironment(renderer);

  const mapSceneGroup = new THREE.Group();
  mapSceneGroup.name = 'GymMapDioramaGroup';
  mapSceneGroup.visible = false;
  scene.add(mapSceneGroup);

  // Dedicated bi-tone architectural lighting
  const hemiLight = new THREE.HemisphereLight(0x526b91, 0x1b1712, 0.75);
  mapSceneGroup.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0xa6c4eb, 1.45);
  dirLight.position.set(24, 38, 18);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.set(2048, 2048);
  dirLight.shadow.camera.left = -28;
  dirLight.shadow.camera.right = 28;
  dirLight.shadow.camera.top = 28;
  dirLight.shadow.camera.bottom = -28;
  dirLight.shadow.camera.near = 5;
  dirLight.shadow.camera.far = 95;
  dirLight.shadow.bias = -0.0004;
  dirLight.shadow.normalBias = 0.035;
  mapSceneGroup.add(dirLight);
  mapSceneGroup.add(dirLight.target);

  const rimLight = new THREE.DirectionalLight(0x4d6b99, 0.45);
  rimLight.position.set(-26, 22, -24);
  mapSceneGroup.add(rimLight);
  mapSceneGroup.add(rimLight.target);

  const interiorLight1 = new THREE.PointLight(0xffb44c, 5.5, 16, 1.5);
  const interiorLight2 = new THREE.PointLight(0xffb44c, 4.8, 15, 1.5);
  const plinthLight = new THREE.PointLight(0xffaa33, 3.2, 14, 1.6);
  mapSceneGroup.add(interiorLight1, interiorLight2, plinthLight);

  // Build shared PBR texture library once
  const concreteTex = createConcreteTextures(maxAniso);
  const urbanGroundTex = createUrbanGroundTextures(maxAniso);
  const cityFacadeTex = createCityFacadeTextures(maxAniso);
  const gymFloorTex = createGymFloorTextures(maxAniso);
  const solarTex = createSolarTextures(maxAniso);
  const hvacTex = createHvacTextures(maxAniso);
  const skylightTex = createSkylightTexture(maxAniso);
  const radialGlowTex = createRadialGlowTexture();
  const aoPatchTex = createContactAOTexture();
  const stemTex = createStemTexture();
  const subBadgeTex = createSubBadgeTexture('FORGE.14');

  // Shared materials & mini-equipment geometries for all 5 hero branches
  const shared = {
    radialGlowTex,
    stemTex,
    concreteMat: new THREE.MeshStandardMaterial({
      map: concreteTex.albedo,
      bumpMap: concreteTex.bump,
      bumpScale: 0.02,
      roughnessMap: concreteTex.roughness,
      roughness: 0.85,
      metalness: 0.08
    }),
    roofDeckMat: new THREE.MeshStandardMaterial({
      color: 0x252a33,
      bumpMap: concreteTex.bump,
      bumpScale: 0.025,
      roughness: 0.9,
      metalness: 0.05
    }),
    copingMat: new THREE.MeshStandardMaterial({
      color: 0x4f5866,
      roughness: 0.35,
      metalness: 0.5
    }),
    darkSubBaseMat: new THREE.MeshStandardMaterial({
      color: 0x171b22,
      roughness: 0.78,
      metalness: 0.25
    }),
    steelMat: new THREE.MeshStandardMaterial({
      color: 0x171b22,
      roughness: 0.34,
      metalness: 0.72,
      envMapIntensity: 1.4
    }),
    equipDarkMat: new THREE.MeshStandardMaterial({
      color: 0x1b2029,
      roughness: 0.48,
      metalness: 0.62
    }),
    chromeMat: new THREE.MeshStandardMaterial({
      color: 0xd4dce8,
      roughness: 0.18,
      metalness: 0.92,
      envMapIntensity: 1.4
    }),
    leatherMat: new THREE.MeshStandardMaterial({
      color: 0x2c2e34,
      roughness: 0.68,
      metalness: 0.08
    }),
    woodDeskMat: new THREE.MeshStandardMaterial({
      color: 0x5c422c,
      roughness: 0.68,
      metalness: 0.06
    }),
    goldAccentMat: new THREE.MeshStandardMaterial({
      color: 0xffcf73,
      emissive: 0xe69a28,
      emissiveIntensity: 0.55,
      roughness: 0.25,
      metalness: 0.85
    }),
    gymFloorMat: new THREE.MeshStandardMaterial({
      map: gymFloorTex.albedo,
      roughnessMap: gymFloorTex.roughness,
      roughness: 0.68,
      metalness: 0.08
    }),
    backWallMat: new THREE.MeshStandardMaterial({
      color: 0x2b231d,
      bumpMap: concreteTex.bump,
      bumpScale: 0.015,
      roughness: 0.88,
      metalness: 0.08
    }),
    mirrorHaloMat: new THREE.MeshBasicMaterial({ color: 0xffb242 }),
    mirrorGlassMat: new THREE.MeshStandardMaterial({
      color: 0x222832,
      roughness: 0.06,
      metalness: 0.95,
      envMapIntensity: 1.6
    }),
    ledStripMat: new THREE.MeshBasicMaterial({ color: 0xffe1a3 }),
    screenGlowMat: new THREE.MeshBasicMaterial({ color: 0x8be4ff }),
    curtainGlassMat: new THREE.MeshPhysicalMaterial({
      color: 0xd8e6ff,
      transparent: true,
      opacity: 0.13,
      roughness: 0.06,
      metalness: 0.15,
      reflectivity: 0.95,
      envMapIntensity: 1.8,
      depthWrite: false,
      side: THREE.DoubleSide
    }),
    balustradeGlassMat: new THREE.MeshPhysicalMaterial({
      color: 0xcbe0ff,
      transparent: true,
      opacity: 0.22,
      roughness: 0.1,
      metalness: 0.1,
      depthWrite: false,
      side: THREE.DoubleSide
    }),
    solarMat: new THREE.MeshStandardMaterial({
      map: solarTex.albedo,
      bumpMap: solarTex.bump,
      bumpScale: 0.015,
      roughnessMap: solarTex.roughness,
      roughness: 0.22,
      metalness: 0.65,
      envMapIntensity: 1.5
    }),
    hvacMat: new THREE.MeshStandardMaterial({
      map: hvacTex.albedo,
      bumpMap: hvacTex.bump,
      bumpScale: 0.02,
      roughness: 0.45,
      metalness: 0.55
    }),
    skylightMat: new THREE.MeshStandardMaterial({
      map: skylightTex,
      emissiveMap: skylightTex,
      emissive: 0xffb84d,
      emissiveIntensity: 0.9,
      roughness: 0.14,
      metalness: 0.35
    }),
    signFrontMat: new THREE.MeshBasicMaterial({ color: 0xffd173 }),
    subBadgeMat: new THREE.MeshBasicMaterial({ map: subBadgeTex }),
    shrubMat: new THREE.MeshStandardMaterial({ color: 0x1b3526, roughness: 0.92, metalness: 0.0 }),

    // Reusable geometries
    groundGlowGeo: new THREE.PlaneGeometry(10.8, 10.8),
    plinthGeo: new THREE.BoxGeometry(8.2, 0.24, 8.2),
    slabFullGeo: new THREE.BoxGeometry(6.6, 0.14, 6.6),
    mullionGeo: new THREE.BoxGeometry(0.045, 4.65, 0.055),
    facadeGlassGeo: new THREE.PlaneGeometry(6.68, 4.62),
    solarPanelGeo: new THREE.BoxGeometry(0.50, 0.04, 0.92),
    tmDeckGeo: new THREE.BoxGeometry(0.42, 0.09, 0.92),
    tmPostGeo: new THREE.BoxGeometry(0.045, 0.52, 0.05),
    tmBarGeo: new THREE.BoxGeometry(0.38, 0.04, 0.05),
    tmConsoleGeo: new THREE.BoxGeometry(0.30, 0.14, 0.04),
    bikeBaseGeo: new THREE.BoxGeometry(0.28, 0.07, 0.62),
    wheelGeo: new THREE.CylinderGeometry(0.16, 0.16, 0.05, 14),
    seatGeo: new THREE.BoxGeometry(0.14, 0.06, 0.18),
    rackPostGeo: new THREE.BoxGeometry(0.055, 1.08, 0.055),
    rackBeamGeo: new THREE.BoxGeometry(0.9, 0.05, 0.05),
    barbellGeo: new THREE.CylinderGeometry(0.02, 0.02, 1.16, 8),
    plateGeo: new THREE.CylinderGeometry(0.14, 0.14, 0.04, 14),
    plateRimGeo: new THREE.TorusGeometry(0.14, 0.012, 6, 16),
    dbRackGeo: new THREE.BoxGeometry(1.9, 0.42, 0.34),
    dbGeo: new THREE.CylinderGeometry(0.045, 0.045, 0.16, 8),
    benchGeo: new THREE.BoxGeometry(0.32, 0.22, 0.80)
  };

  // --- URBAN GROUND PLANE (336 x 336, repeated 7x7 of 48x48 seamless tile) ---
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(336, 336),
    new THREE.MeshStandardMaterial({
      map: urbanGroundTex.map,
      emissiveMap: urbanGroundTex.emissiveMap,
      emissive: 0xffffff,
      emissiveIntensity: 0.92,
      bumpMap: urbanGroundTex.bumpMap,
      bumpScale: 0.02,
      roughnessMap: urbanGroundTex.roughnessMap,
      roughness: 0.88,
      metalness: 0.1
    })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  mapSceneGroup.add(ground);

  // --- ULTRA-DENSE MONTREAL CITY BLOCKS (4 InstancedMeshes) & PARKS ---
  const branchBlockKeys = new Set();
  const parkBlockKeys = new Set();
  const buildableBlocks = new Map();

  GYM_LOCATIONS.forEach((loc) => {
    const bkx = Math.round(loc.coords.x / BLOCK_PITCH);
    const bkz = Math.round(loc.coords.z / BLOCK_PITCH);
    branchBlockKeys.add(`${bkx},${bkz}`);
    // 3 dark forest-green parks per neighborhood (including upper-right behind hero gym)
    parkBlockKeys.add(`${bkx + 1},${bkz - 2}`);
    parkBlockKeys.add(`${bkx + 2},${bkz - 1}`);
    parkBlockKeys.add(`${bkx - 2},${bkz + 1}`);
  });

  // Collect deduplicated buildable blocks in ±4 radius around each branch
  GYM_LOCATIONS.forEach((loc) => {
    const bkx = Math.round(loc.coords.x / BLOCK_PITCH);
    const bkz = Math.round(loc.coords.z / BLOCK_PITCH);
    for (let dx = -4; dx <= 4; dx++) {
      for (let dz = -4; dz <= 4; dz++) {
        const kx = bkx + dx;
        const kz = bkz + dz;
        const key = `${kx},${kz}`;
        if (branchBlockKeys.has(key) || parkBlockKeys.has(key)) continue;
        if (!buildableBlocks.has(key)) {
          buildableBlocks.set(key, { kx, kz });
        }
      }
    }
  });

  // Render urban park islands & low-poly dark forest trees
  const parkTexList = [
    createParkIslandTexture(maxAniso, 501),
    createParkIslandTexture(maxAniso, 502)
  ];
  const parkIslandGeo = new THREE.PlaneGeometry(9.4, 9.4);
  const parkTreeTransforms = [];
  const parkRng = createSeededRandom(707);

  let pIdx = 0;
  for (const key of parkBlockKeys) {
    if (branchBlockKeys.has(key)) continue;
    const [kx, kz] = key.split(',').map(Number);
    const wx = kx * BLOCK_PITCH;
    const wz = kz * BLOCK_PITCH;
    const mat = new THREE.MeshStandardMaterial({
      map: parkTexList[pIdx % parkTexList.length],
      roughness: 0.94,
      metalness: 0.02
    });
    const island = new THREE.Mesh(parkIslandGeo, mat);
    island.rotation.x = -Math.PI / 2;
    island.position.set(wx, 0.022, wz);
    island.receiveShadow = true;
    mapSceneGroup.add(island);

    // 7-9 low-poly dark forest trees per park
    const nTrees = 7 + Math.floor(parkRng() * 3);
    for (let t = 0; t < nTrees; t++) {
      const tx = wx + (parkRng() - 0.5) * 7.2;
      const tz = wz + (parkRng() - 0.5) * 7.2;
      const ts = 0.72 + parkRng() * 0.65;
      parkTreeTransforms.push({ x: tx, z: tz, s: ts });
    }
    pIdx++;
  }

  const trunkMesh = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.06, 0.09, 0.45, 6),
    new THREE.MeshStandardMaterial({ color: 0x261d17, roughness: 0.95 }),
    Math.max(1, parkTreeTransforms.length)
  );
  const crownMesh = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(0.46, 0),
    new THREE.MeshStandardMaterial({ color: 0x183024, roughness: 0.92 }),
    Math.max(1, parkTreeTransforms.length)
  );
  crownMesh.castShadow = true;
  crownMesh.receiveShadow = true;

  const dummy = new THREE.Object3D();
  parkTreeTransforms.forEach((tr, idx) => {
    dummy.position.set(tr.x, 0.22 * tr.s, tr.z);
    dummy.scale.set(tr.s, tr.s, tr.s);
    dummy.rotation.set(0, idx * 0.7, 0);
    dummy.updateMatrix();
    trunkMesh.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(tr.x, 0.65 * tr.s, tr.z);
    dummy.scale.set(tr.s * (0.9 + (idx % 3) * 0.12), tr.s * 1.15, tr.s);
    dummy.updateMatrix();
    crownMesh.setMatrixAt(idx, dummy.matrix);
  });
  trunkMesh.instanceMatrix.needsUpdate = true;
  crownMesh.instanceMatrix.needsUpdate = true;
  mapSceneGroup.add(trunkMesh, crownMesh);

  // Subdivide buildable blocks into dense L / U / Courtyard / Rowhouse sub-volumes
  const rngCity = createSeededRandom(909);
  const subVolumes = [];

  const nearestBranchInfo = (wx, wz) => {
    let bestDist = Infinity;
    let best = GYM_LOCATIONS[0];
    for (const loc of GYM_LOCATIONS) {
      const d = Math.hypot(wx - loc.coords.x, wz - loc.coords.z);
      if (d < bestDist) {
        bestDist = d;
        best = loc;
      }
    }
    return { dist: bestDist, dx: wx - best.coords.x, dz: wz - best.coords.z };
  };

  for (const { kx, kz } of buildableBlocks.values()) {
    const cx = kx * BLOCK_PITCH;
    const cz = kz * BLOCK_PITCH;
    const pattern = Math.floor(rngCity() * 3); // 0: U-courtyard, 1: L-block + annex, 2: twin Montreal rowhouses

    const pushVol = (ox, oz, w, d) => {
      const wx = cx + ox;
      const wz = cz + oz;
      const info = nearestBranchInfo(wx, wz);

      // Sightline guarantee: cap foreground buildings strictly < 1.9 so every branch stays 100% unobstructed
      const inSightCone = info.dx > -1.2 && info.dz > -1.2 && info.dist < 26;
      let h;
      if (inSightCone) {
        h = 1.05 + rngCity() * 0.60; // 1.05 .. 1.65
      } else if (info.dx + info.dz < -8) {
        h = 1.65 + rngCity() * 1.85; // 1.65 .. 3.50 background
      } else {
        h = 1.25 + rngCity() * 1.20; // 1.25 .. 2.45 surrounding
      }
      subVolumes.push({ x: wx, z: wz, w, d, h });
    };

    if (pattern === 0) {
      // U-shaped courtyard block
      pushVol(0, -2.7, 8.2, 2.7);
      pushVol(-2.85, 0.9, 2.5, 4.6);
      pushVol(2.85, 0.9, 2.5, 4.6);
    } else if (pattern === 1) {
      // Corner L-block + annex
      pushVol(-2.7, 0, 2.8, 8.2);
      pushVol(1.4, -2.7, 5.4, 2.8);
      pushVol(2.2, 2.1, 3.6, 3.6);
    } else {
      // Twin Montreal rowhouses split by back alley
      pushVol(-2.35, -1.8, 3.5, 4.4);
      pushVol(2.35, -1.8, 3.5, 4.4);
      pushVol(-2.35, 2.4, 3.5, 3.2);
      pushVol(2.35, 2.4, 3.5, 3.2);
    }
  }

  const totalCity = subVolumes.length;
  const slatePalette = [
    new THREE.Color(0x222936),
    new THREE.Color(0x28303e),
    new THREE.Color(0x1d232e),
    new THREE.Color(0x2e3747)
  ];

  const cityBuildingsMesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({
      map: cityFacadeTex.albedo,
      bumpMap: cityFacadeTex.bump,
      bumpScale: 0.025,
      roughnessMap: cityFacadeTex.roughness,
      roughness: 0.85,
      metalness: 0.14,
      emissiveMap: cityFacadeTex.emissive,
      emissive: 0xffffff,
      emissiveIntensity: 0.55
    }),
    totalCity
  );
  cityBuildingsMesh.castShadow = true;
  cityBuildingsMesh.receiveShadow = true;

  const cityParapetsMesh = new THREE.InstancedMesh(
    createHollowParapetGeometry(),
    new THREE.MeshStandardMaterial({
      color: 0x323b4c,
      roughness: 0.65,
      metalness: 0.25
    }),
    totalCity
  );

  const cityRooftopsMesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({
      color: 0x262d3a,
      roughness: 0.72,
      metalness: 0.22
    }),
    totalCity
  );

  const cityAOMesh = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({
      map: aoPatchTex,
      transparent: true,
      opacity: 0.55,
      depthWrite: false
    }),
    totalCity
  );

  let roofCount = 0;
  subVolumes.forEach((v, idx) => {
    // Main building body
    dummy.position.set(v.x, v.h / 2, v.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(v.w, v.h, v.d);
    dummy.updateMatrix();
    cityBuildingsMesh.setMatrixAt(idx, dummy.matrix);
    cityBuildingsMesh.setColorAt(idx, slatePalette[Math.floor(rngCity() * slatePalette.length)]);

    // Hollow architectural parapet cornice at roofline
    dummy.position.set(v.x, v.h, v.z);
    dummy.scale.set(v.w + 0.06, 1.0, v.d + 0.06);
    dummy.updateMatrix();
    cityParapetsMesh.setMatrixAt(idx, dummy.matrix);

    // Ground contact AO shadow
    dummy.position.set(v.x, 0.015, v.z);
    dummy.rotation.set(-Math.PI / 2, 0, 0);
    dummy.scale.set(v.w + 0.9, v.d + 0.9, 1);
    dummy.updateMatrix();
    cityAOMesh.setMatrixAt(idx, dummy.matrix);

    // Asymmetric off-center rooftop detail on ~60% of buildings
    if (rngCity() < 0.62) {
      const rw = v.w * (0.20 + rngCity() * 0.24);
      const rd = v.d * (0.20 + rngCity() * 0.24);
      const rh = 0.16 + rngCity() * 0.24;
      const ox = (rngCity() - 0.5) * Math.max(0.2, v.w - rw - 0.45);
      const oz = (rngCity() - 0.5) * Math.max(0.2, v.d - rd - 0.45);
      dummy.position.set(v.x + ox, v.h + rh / 2, v.z + oz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(rw, rh, rd);
      dummy.updateMatrix();
      cityRooftopsMesh.setMatrixAt(roofCount++, dummy.matrix);
    }
  });
  cityRooftopsMesh.count = roofCount;
  cityBuildingsMesh.instanceMatrix.needsUpdate = true;
  if (cityBuildingsMesh.instanceColor) cityBuildingsMesh.instanceColor.needsUpdate = true;
  cityParapetsMesh.instanceMatrix.needsUpdate = true;
  cityRooftopsMesh.instanceMatrix.needsUpdate = true;
  cityAOMesh.instanceMatrix.needsUpdate = true;
  mapSceneGroup.add(cityBuildingsMesh, cityParapetsMesh, cityRooftopsMesh, cityAOMesh);

  // --- MICRO-STREETLIGHTS (~160 along sidewalks around each neighborhood) ---
  const lampPts = [];
  GYM_LOCATIONS.forEach((loc) => {
    for (let sx = -18; sx <= 18; sx += 12) {
      for (let sz = -18; sz <= 18; sz += 12) {
        lampPts.push({ x: loc.coords.x + sx + 4.8, z: loc.coords.z + sz + 4.8 });
        lampPts.push({ x: loc.coords.x + sx - 4.8, z: loc.coords.z + sz - 4.8 });
      }
    }
  });
  const poleMesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.03, 0.95, 0.03),
    new THREE.MeshStandardMaterial({ color: 0x1b2029, roughness: 0.5, metalness: 0.7 }),
    lampPts.length
  );
  const bulbMesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.07, 0.07, 0.07),
    new THREE.MeshBasicMaterial({ color: 0xffd685 }),
    lampPts.length
  );
  const poolMesh = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1.45, 1.45),
    new THREE.MeshBasicMaterial({
      map: radialGlowTex,
      color: 0xffb84d,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    }),
    lampPts.length
  );
  lampPts.forEach((lp, idx) => {
    dummy.position.set(lp.x, 0.475, lp.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    poleMesh.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(lp.x, 0.96, lp.z);
    dummy.updateMatrix();
    bulbMesh.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(lp.x, 0.022, lp.z);
    dummy.rotation.set(-Math.PI / 2, 0, 0);
    dummy.updateMatrix();
    poolMesh.setMatrixAt(idx, dummy.matrix);
  });
  poleMesh.instanceMatrix.needsUpdate = true;
  bulbMesh.instanceMatrix.needsUpdate = true;
  poolMesh.instanceMatrix.needsUpdate = true;
  mapSceneGroup.add(poleMesh, bulbMesh, poolMesh);

  // --- 5 HERO CUTAWAY GYM DIORAMAS ---
  const branches = GYM_LOCATIONS.map((loc, idx) => {
    const b = createHeroGymDiorama(loc, idx, shared);
    mapSceneGroup.add(b.root);
    return b;
  });
  const pinMeshes = branches.map((b) => b.pin);

  let animTime = 0;

  function setVisible(visible) {
    mapSceneGroup.visible = visible;
  }

  function update(delta, activeBranchIndex) {
    animTime += delta;
    branches.forEach((b, idx) => {
      const isActive = idx === activeBranchIndex;
      const targetY = isActive ? 0.78 + Math.sin(animTime * 1.5) * 0.045 : 0.0;
      b.currentY += (targetY - b.currentY) * Math.min(1, delta * 7.0);
      b.building.position.y = b.currentY;

      const showHolo = isActive || b.currentY > 0.04;
      b.holoGroup.visible = showHolo;
      if (showHolo) {
        const vh = Math.max(0.01, b.currentY);
        b.veilWalls.scale.y = vh;
        b.veilWalls.position.y = 0.02 + vh * 0.5;
        b.veilUniforms.uTime.value = animTime;
        b.veilUniforms.uOpacity.value = isActive ? 1.0 : Math.min(1, b.currentY * 1.2);
      }

      b.stem.visible = isActive;
      b.anchorGlow.visible = isActive;
      b.anchorDot.visible = isActive;
      b.pin.visible = !isActive;

      if (isActive) {
        const ax = b.root.position.x;
        const az = b.root.position.z;
        dirLight.position.set(ax + 24, 38, az + 18);
        dirLight.target.position.set(ax, 0, az);
        dirLight.target.updateMatrixWorld();

        rimLight.position.set(ax - 26, 22, az - 24);
        rimLight.target.position.set(ax, 1.5, az);
        rimLight.target.updateMatrixWorld();

        interiorLight1.position.set(ax + 0.4, b.currentY + 2.1, az + 0.4);
        interiorLight2.position.set(ax - 1.0, b.currentY + 3.7, az - 1.0);
        plinthLight.position.set(ax, 0.34, az);
      }
    });
  }

  function getActiveTopWorldPos(activeBranchIndex, outVec) {
    const b = branches[activeBranchIndex] || branches[0];
    outVec.set(
      b.root.position.x + b.anchorLocal[0],
      b.currentY + b.stemTopLocalY,
      b.root.position.z + b.anchorLocal[2]
    );
    return outVec;
  }

  return {
    group: mapSceneGroup,
    envMap,
    locations: GYM_LOCATIONS,
    pinMeshes,
    setVisible,
    update,
    getActiveTopWorldPos
  };
}
