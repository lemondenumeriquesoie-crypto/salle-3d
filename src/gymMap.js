import * as THREE from 'three';

const BLOCK_PITCH = 12.0;
const NEIGHBORHOOD_SPACING = 180.0;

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
    seed: 1101,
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
    seed: 2202,
    coords: { x: NEIGHBORHOOD_SPACING, z: 0 }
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
    seed: 3303,
    coords: { x: NEIGHBORHOOD_SPACING * 2, z: 0 }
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
    seed: 4404,
    coords: { x: NEIGHBORHOOD_SPACING * 3, z: 0 }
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
    seed: 5505,
    coords: { x: NEIGHBORHOOD_SPACING * 4, z: 0 }
  }
];

function createSeededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// =========================================================================
// 1. BALANCED DARK NIGHT PMREM ENVIRONMENT (ZERO WHITE PANELS -> NO HAZE)
// =========================================================================
function createMapEnvironment(renderer) {
  if (!renderer) return null;
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();

  const domeCanvas = document.createElement('canvas');
  domeCanvas.width = 64;
  domeCanvas.height = 256;
  const dctx = domeCanvas.getContext('2d');
  const grad = dctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, '#060911');
  grad.addColorStop(0.42, '#0f1624');
  grad.addColorStop(0.52, '#141c2b');
  grad.addColorStop(0.65, '#100e0d');
  grad.addColorStop(1.0, '#0d0a07');
  dctx.fillStyle = grad;
  dctx.fillRect(0, 0, 64, 256);

  const domeTex = new THREE.CanvasTexture(domeCanvas);
  domeTex.colorSpace = THREE.SRGBColorSpace;
  const domeGeo = new THREE.SphereGeometry(60, 32, 16);
  const domeMat = new THREE.MeshBasicMaterial({ map: domeTex, side: THREE.BackSide });
  envScene.add(new THREE.Mesh(domeGeo, domeMat));

  const disposables = [domeGeo, domeMat, domeTex];

  const addStrip = (w, h, color, mult, pos, lookAt) => {
    const geo = new THREE.PlaneGeometry(w, h);
    const c = new THREE.Color(color).multiplyScalar(mult);
    const mat = new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.lookAt(lookAt[0], lookAt[1], lookAt[2]);
    envScene.add(mesh);
    disposables.push(geo, mat);
  };

  // 2 thin moderate steel-blue upper strips (zero white glare)
  addStrip(22, 4.5, 0x5a7ba8, 0.95, [20, 26, 18], [0, 0, 0]);
  addStrip(20, 4.0, 0x5a7ba8, 0.85, [-18, 24, -14], [0, 0, 0]);

  // 2 lower lateral warm amber bounce accents
  addStrip(16, 4.5, 0xd4862a, 0.9, [24, 3.5, -10], [0, 2, 0]);
  addStrip(16, 4.5, 0xd4862a, 0.85, [-10, 3.5, 24], [0, 2, 0]);

  const rt = pmrem.fromScene(envScene, 0.04);
  for (const d of disposables) d.dispose();
  pmrem.dispose();
  return rt.texture;
}

// =========================================================================
// 2. PROCEDURAL PBR TEXTURE LIBRARY (1024px & 512px)
// =========================================================================
function createConcreteTextures(maxAniso) {
  const size = 512;
  const rng = createSeededRandom(101);
  const cA = document.createElement('canvas'); cA.width = size; cA.height = size;
  const ctxA = cA.getContext('2d');
  const cB = document.createElement('canvas'); cB.width = size; cB.height = size;
  const ctxB = cB.getContext('2d');
  const cR = document.createElement('canvas'); cR.width = size; cR.height = size;
  const ctxR = cR.getContext('2d');

  ctxA.fillStyle = '#353b45'; ctxA.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#808080'; ctxB.fillRect(0, 0, size, size);
  ctxR.fillStyle = '#c4c4c4'; ctxR.fillRect(0, 0, size, size);

  for (let i = 0; i < 6000; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const s = 1 + rng() * 5.5;
    const v = rng();
    const shade = Math.floor(46 + v * 26);
    ctxA.fillStyle = `rgba(${shade}, ${shade + 4}, ${shade + 12}, ${0.14 + rng() * 0.16})`;
    ctxA.fillRect(x, y, s, s);
    const bv = Math.floor(96 + v * 64);
    ctxB.fillStyle = `rgba(${bv},${bv},${bv},0.30)`;
    ctxB.fillRect(x, y, s, s);
    const rv = Math.floor(165 + (1 - v) * 65);
    ctxR.fillStyle = `rgba(${rv},${rv},${rv},0.22)`;
    ctxR.fillRect(x, y, s, s);
  }

  // Clean architectural expansion slab joints
  ctxA.strokeStyle = 'rgba(14, 17, 23, 0.58)'; ctxA.lineWidth = 2;
  ctxB.strokeStyle = 'rgba(30, 30, 30, 0.88)'; ctxB.lineWidth = 2;
  ctxR.strokeStyle = 'rgba(230, 230, 230, 0.7)'; ctxR.lineWidth = 2;
  for (let i = 0; i <= size; i += 128) {
    ctxA.beginPath(); ctxA.moveTo(i, 0); ctxA.lineTo(i, size); ctxA.stroke();
    ctxA.beginPath(); ctxA.moveTo(0, i); ctxA.lineTo(size, i); ctxA.stroke();
    ctxB.beginPath(); ctxB.moveTo(i, 0); ctxB.lineTo(i, size); ctxB.stroke();
    ctxB.beginPath(); ctxB.moveTo(0, i); ctxB.lineTo(size, i); ctxB.stroke();
    ctxR.beginPath(); ctxR.moveTo(i, 0); ctxR.lineTo(i, size); ctxR.stroke();
    ctxR.beginPath(); ctxR.moveTo(0, i); ctxR.lineTo(size, i); ctxR.stroke();
  }

  const albedo = new THREE.CanvasTexture(cA); albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.wrapS = albedo.wrapT = THREE.RepeatWrapping; albedo.anisotropy = maxAniso;
  const bump = new THREE.CanvasTexture(cB); bump.wrapS = bump.wrapT = THREE.RepeatWrapping; bump.anisotropy = maxAniso;
  const roughness = new THREE.CanvasTexture(cR); roughness.wrapS = roughness.wrapT = THREE.RepeatWrapping; roughness.anisotropy = maxAniso;
  return { albedo, bump, roughness };
}

function createGymFloorTextures(maxAniso) {
  const size = 512;
  const rng = createSeededRandom(404);
  const cA = document.createElement('canvas'); cA.width = size; cA.height = size;
  const ctxA = cA.getContext('2d');
  const cR = document.createElement('canvas'); cR.width = size; cR.height = size;
  const ctxR = cR.getContext('2d');

  // Warm industrial wood-concrete base (#7a5c3c -> #4d3b28)
  ctxA.fillStyle = '#6b5034'; ctxA.fillRect(0, 0, size, size);
  ctxR.fillStyle = '#909090'; ctxR.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 22) {
    const d = Math.floor((rng() - 0.5) * 20);
    ctxA.fillStyle = `rgb(${114 + d}, ${86 + Math.floor(d * 0.85)}, ${58 + Math.floor(d * 0.6)})`;
    ctxA.fillRect(0, y, size, 21);
    ctxA.fillStyle = 'rgba(32, 22, 12, 0.25)';
    ctxA.fillRect(0, y + 21, size, 1);
    const rv = Math.floor(120 + (rng() - 0.5) * 44);
    ctxR.fillStyle = `rgb(${rv},${rv},${rv})`;
    ctxR.fillRect(0, y, size, 22);
  }

  // Painted GI warm light pools simulating V-Ray baked global illumination
  const pools = [
    [0.28, 0.72, 0.42],
    [0.72, 0.28, 0.42],
    [0.36, 0.36, 0.48],
    [0.62, 0.62, 0.44]
  ];
  for (const [px, py, rad] of pools) {
    const g = ctxA.createRadialGradient(px * size, py * size, 10, px * size, py * size, rad * size);
    g.addColorStop(0.0, 'rgba(255, 210, 124, 0.50)');
    g.addColorStop(0.45, 'rgba(240, 168, 70, 0.22)');
    g.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
    ctxA.fillStyle = g;
    ctxA.fillRect(0, 0, size, size);
  }

  // Subtle AO border darkening near back walls
  const aoN = ctxA.createLinearGradient(0, 0, 0, 72);
  aoN.addColorStop(0, 'rgba(18, 12, 8, 0.60)');
  aoN.addColorStop(1, 'rgba(18, 12, 8, 0.0)');
  ctxA.fillStyle = aoN; ctxA.fillRect(0, 0, size, 72);
  const aoW = ctxA.createLinearGradient(0, 0, 72, 0);
  aoW.addColorStop(0, 'rgba(18, 12, 8, 0.60)');
  aoW.addColorStop(1, 'rgba(18, 12, 8, 0.0)');
  ctxA.fillStyle = aoW; ctxA.fillRect(0, 0, 72, size);

  const albedo = new THREE.CanvasTexture(cA); albedo.colorSpace = THREE.SRGBColorSpace; albedo.anisotropy = maxAniso;
  const roughness = new THREE.CanvasTexture(cR); roughness.anisotropy = maxAniso;
  return { albedo, roughness };
}

function createGymBackWallTextures(maxAniso) {
  const size = 512;
  const rng = createSeededRandom(455);
  const cA = document.createElement('canvas'); cA.width = size; cA.height = size;
  const ctxA = cA.getContext('2d');
  const cB = document.createElement('canvas'); cB.width = size; cB.height = size;
  const ctxB = cB.getContext('2d');

  // Dark warm industrial brick base
  ctxA.fillStyle = '#2d231c'; ctxA.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#4a4a4a'; ctxB.fillRect(0, 0, size, size);

  const bh = 16; const bw = 42;
  for (let row = 0; row < size / bh; row++) {
    const off = (row % 2) * (bw / 2);
    for (let x = -bw; x < size + bw; x += bw) {
      const v = Math.floor((rng() - 0.5) * 18);
      ctxA.fillStyle = `rgb(${56 + v}, ${41 + Math.floor(v * 0.7)}, ${30 + Math.floor(v * 0.5)})`;
      ctxA.fillRect(x + off + 2, row * bh + 2, bw - 4, bh - 4);
      const bv = Math.floor(135 + rng() * 55);
      ctxB.fillStyle = `rgb(${bv},${bv},${bv})`;
      ctxB.fillRect(x + off + 2, row * bh + 2, bw - 4, bh - 4);
    }
  }

  // Architectural concrete pilaster bands & warm floor-line glow gradient
  for (const fx of [0, 170, 342]) {
    ctxA.fillStyle = 'rgba(20, 16, 14, 0.35)';
    ctxA.fillRect(fx, 0, 14, size);
  }
  const warmWash = ctxA.createLinearGradient(0, 0, 0, size);
  warmWash.addColorStop(0.0, 'rgba(255, 190, 96, 0.24)');
  warmWash.addColorStop(0.35, 'rgba(240, 162, 64, 0.08)');
  warmWash.addColorStop(0.75, 'rgba(0, 0, 0, 0.12)');
  warmWash.addColorStop(1.0, 'rgba(255, 175, 70, 0.16)');
  ctxA.fillStyle = warmWash;
  ctxA.fillRect(0, 0, size, size);

  const albedo = new THREE.CanvasTexture(cA); albedo.colorSpace = THREE.SRGBColorSpace; albedo.anisotropy = maxAniso;
  const bump = new THREE.CanvasTexture(cB); bump.anisotropy = maxAniso;
  return { albedo, bump };
}

function createCityFacadeTextures(maxAniso) {
  const size = 1024;
  const rng = createSeededRandom(303);
  const cA = document.createElement('canvas'); cA.width = size; cA.height = size;
  const ctxA = cA.getContext('2d');
  const cB = document.createElement('canvas'); cB.width = size; cB.height = size;
  const ctxB = cB.getContext('2d');
  const cR = document.createElement('canvas'); cR.width = size; cR.height = size;
  const ctxR = cR.getContext('2d');
  const cE = document.createElement('canvas'); cE.width = size; cE.height = size;
  const ctxE = cE.getContext('2d');

  // Neutral slate stone/concrete (multiplied cleanly by instance slate color)
  ctxA.fillStyle = '#c4cddb'; ctxA.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#dcdcdc'; ctxB.fillRect(0, 0, size, size);
  ctxR.fillStyle = '#d9d9d9'; ctxR.fillRect(0, 0, size, size); // ~0.85 concrete
  ctxE.fillStyle = '#000000'; ctxE.fillRect(0, 0, size, size);

  const rows = 5;
  const cols = 8;
  const rH = size / rows;
  const cW = size / cols;

  for (let r = 0; r < rows; r++) {
    const by = r * rH;
    const tone = 186 + Math.floor(rng() * 28);
    ctxA.fillStyle = `rgb(${tone}, ${tone + 7}, ${tone + 18})`;
    ctxA.fillRect(0, by, size, rH);

    // Raised floor spandrel ledge
    ctxA.fillStyle = 'rgba(22, 28, 38, 0.42)';
    ctxA.fillRect(0, by, size, 16);
    ctxB.fillStyle = '#f6f6f6';
    ctxB.fillRect(0, by, size, 14);
    ctxA.fillStyle = 'rgba(220, 232, 248, 0.16)';
    ctxA.fillRect(0, by + 16, size, 4);

    for (let c = 0; c < cols; c++) {
      const wx = c * cW + 18;
      const wy = by + 34;
      const ww = cW - 36;
      const wh = rH - 58;

      // Vertical stone column shadow edge
      ctxA.fillStyle = 'rgba(18, 22, 30, 0.18)';
      ctxA.fillRect(c * cW, by, 6, rH);

      // Recessed dark glossy window pane
      ctxA.fillStyle = '#242d3d';
      ctxA.fillRect(wx, wy, ww, wh);
      ctxB.fillStyle = '#2a2a2a';
      ctxB.fillRect(wx, wy, ww, wh);
      ctxR.fillStyle = '#2e2e2e'; // ~0.18 glossy glass
      ctxR.fillRect(wx, wy, ww, wh);

      // Thin central mullion + transom
      ctxA.fillStyle = '#7e8a9e';
      ctxA.fillRect(wx + ww / 2 - 2, wy, 4, wh);
      ctxA.fillRect(wx, wy + wh * 0.55, ww, 3);
      ctxB.fillStyle = '#b0b0b0';
      ctxB.fillRect(wx + ww / 2 - 2, wy, 4, wh);
      ctxR.fillStyle = '#b4b4b4';
      ctxR.fillRect(wx + ww / 2 - 2, wy, 4, wh);

      // Exactly ~4% softly lit muted amber windows (#b87c32)
      if (rng() < 0.04) {
        const g = ctxE.createLinearGradient(wx, wy, wx, wy + wh);
        g.addColorStop(0.0, 'rgba(184, 124, 50, 0.85)');
        g.addColorStop(1.0, 'rgba(110, 70, 26, 0.42)');
        ctxE.fillStyle = g;
        ctxE.fillRect(wx + 3, wy + 3, ww - 6, wh - 6);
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
    albedo: wrap(cA, true),
    bump: wrap(cB, false),
    roughness: wrap(cR, false),
    emissive: wrap(cE, true)
  };
}

function createUrbanGroundTextures(maxAniso) {
  const size = 2048;
  const rng = createSeededRandom(202);
  const blockPx = 512; // 12 units = 512 px
  const streetHalfPx = Math.round((1.3 / BLOCK_PITCH) * blockPx); // 2.6-unit street
  const sidewalkHalfPx = streetHalfPx + 20;

  const cMap = document.createElement('canvas'); cMap.width = size; cMap.height = size;
  const ctx = cMap.getContext('2d');
  const cEm = document.createElement('canvas'); cEm.width = size; cEm.height = size;
  const ectx = cEm.getContext('2d');
  const cBump = document.createElement('canvas'); cBump.width = size; cBump.height = size;
  const bctx = cBump.getContext('2d');
  const cRough = document.createElement('canvas'); cRough.width = size; cRough.height = size;
  const rctx = cRough.getContext('2d');

  // Curbed slate sidewalks (#1d2330)
  ctx.fillStyle = '#1d2330'; ctx.fillRect(0, 0, size, size);
  ectx.fillStyle = '#000000'; ectx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#929292'; bctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#c8c8c8'; rctx.fillRect(0, 0, size, size);

  // Subtle courtyard interiors inside each block
  for (let bx = 0; bx < 4; bx++) {
    for (let by = 0; by < 4; by++) {
      const cx = bx * blockPx;
      const cy = by * blockPx;
      for (const ox of [cx, cx + (bx === 0 ? size : 0)]) {
        for (const oy of [cy, cy + (by === 0 ? size : 0)]) {
          const halfInner = blockPx / 2 - sidewalkHalfPx - 6;
          ctx.fillStyle = '#151a24';
          ctx.fillRect(ox - halfInner, oy - halfInner, halfInner * 2, halfInner * 2);
          ctx.strokeStyle = 'rgba(10, 12, 18, 0.42)';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(ox - halfInner, oy - halfInner, halfInner * 2, halfInner * 2);
        }
      }
    }
  }

  // Asphalt micro-grain
  for (let i = 0; i < 20000; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const v = rng();
    const bv = Math.floor(104 + v * 52);
    bctx.fillStyle = `rgba(${bv},${bv},${bv},0.22)`;
    bctx.fillRect(x, y, 2, 2);
    const rv = Math.floor(150 + (1 - v) * 65);
    rctx.fillStyle = `rgba(${rv},${rv},${rv},0.16)`;
    rctx.fillRect(x, y, 3, 3);
  }

  // Streets at 256, 768, 1280, 1792 (exact midpoint between block centers!)
  const streetCenters = [256, 768, 1280, 1792];
  for (let i = 0; i < streetCenters.length; i++) {
    const sc = streetCenters[i];
    const isMain = i === 0 || i === 2;
    const hw = isMain ? streetHalfPx + 5 : streetHalfPx;
    ctx.fillStyle = '#11151e';
    ctx.fillRect(sc - hw, 0, hw * 2, size);
    ctx.fillRect(0, sc - hw, size, hw * 2);
    bctx.fillStyle = '#565656';
    bctx.fillRect(sc - hw, 0, hw * 2, size);
    bctx.fillRect(0, sc - hw, size, hw * 2);
    rctx.fillStyle = '#929292';
    rctx.fillRect(sc - hw, 0, hw * 2, size);
    rctx.fillRect(0, sc - hw, size, hw * 2);

    // Subtle dashed lane divider
    ctx.strokeStyle = 'rgba(245, 195, 108, 0.14)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([16, 22]);
    ctx.beginPath(); ctx.moveTo(sc, 0); ctx.lineTo(sc, size); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, sc); ctx.lineTo(size, sc); ctx.stroke();
    ctx.setLineDash([]);
  }

  // Crisp fine golden avenue edge lines (#f5a92e)
  for (let i = 0; i < streetCenters.length; i++) {
    const pos = streetCenters[i];
    const isMain = i === 0 || i === 2;
    const hw = isMain ? streetHalfPx + 5 : streetHalfPx;
    const haloA = isMain ? 0.25 : 0.11;
    const coreA = isMain ? 0.90 : 0.44;
    const haloW = isMain ? 8.5 : 4.5;
    const coreW = isMain ? 2.1 : 1.1;
    const line = (tc, x1, y1, x2, y2, col, lw) => {
      tc.strokeStyle = col; tc.lineWidth = lw;
      tc.beginPath(); tc.moveTo(x1, y1); tc.lineTo(x2, y2); tc.stroke();
    };
    for (const s of [pos - hw, pos + hw]) {
      line(ctx, s, 0, s, size, `rgba(245,169,46,${haloA})`, haloW);
      line(ctx, 0, s, size, s, `rgba(245,169,46,${haloA})`, haloW);
      line(ectx, s, 0, s, size, `rgba(245,169,46,${haloA * 1.2})`, haloW);
      line(ectx, 0, s, size, s, `rgba(245,169,46,${haloA * 1.2})`, haloW);
      line(ctx, s, 0, s, size, `rgba(255,204,104,${coreA})`, coreW);
      line(ctx, 0, s, size, s, `rgba(255,204,104,${coreA})`, coreW);
      line(ectx, s, 0, s, size, `rgba(255,204,104,${coreA * 0.95})`, coreW);
      line(ectx, 0, s, size, s, `rgba(255,204,104,${coreA * 0.95})`, coreW);
    }
  }

  // Zebra crosswalks & warm intersection pools
  for (let ix = 0; ix < streetCenters.length; ix++) {
    for (let iy = 0; iy < streetCenters.length; iy++) {
      const x = streetCenters[ix]; const y = streetCenters[iy];
      const mX = ix === 0 || ix === 2; const mY = iy === 0 || iy === 2;
      const hwX = mX ? streetHalfPx + 5 : streetHalfPx;
      const hwY = mY ? streetHalfPx + 5 : streetHalfPx;
      const rad = mX && mY ? 105 : 58;
      const ig = ectx.createRadialGradient(x, y, 2, x, y, rad);
      ig.addColorStop(0, mX && mY ? 'rgba(255, 194, 94, 0.38)' : 'rgba(255, 178, 68, 0.16)');
      ig.addColorStop(1, 'rgba(255, 160, 40, 0.0)');
      ectx.fillStyle = ig;
      ectx.fillRect(x - rad, y - rad, rad * 2, rad * 2);

      ctx.fillStyle = 'rgba(218, 226, 236, 0.13)';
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
    tex.repeat.set(22, 8); // 1056 x 384 world units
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

function createSolarTextures(maxAniso) {
  const size = 512;
  const cA = document.createElement('canvas'); cA.width = size; cA.height = size;
  const ctxA = cA.getContext('2d');
  const cB = document.createElement('canvas'); cB.width = size; cB.height = size;
  const ctxB = cB.getContext('2d');
  const cR = document.createElement('canvas'); cR.width = size; cR.height = size;
  const ctxR = cR.getContext('2d');

  ctxA.fillStyle = '#101b2c'; ctxA.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#606060'; ctxB.fillRect(0, 0, size, size);
  ctxR.fillStyle = '#363636'; ctxR.fillRect(0, 0, size, size);

  ctxA.strokeStyle = 'rgba(195, 218, 246, 0.65)'; ctxA.lineWidth = 3;
  ctxB.strokeStyle = '#e0e0e0'; ctxB.lineWidth = 3;
  ctxR.strokeStyle = '#9a9a9a'; ctxR.lineWidth = 3;
  for (let i = 0; i <= size; i += 64) {
    ctxA.beginPath(); ctxA.moveTo(i, 0); ctxA.lineTo(i, size); ctxA.stroke();
    ctxB.beginPath(); ctxB.moveTo(i, 0); ctxB.lineTo(i, size); ctxB.stroke();
    ctxR.beginPath(); ctxR.moveTo(i, 0); ctxR.lineTo(i, size); ctxR.stroke();
  }
  for (let j = 0; j <= size; j += 128) {
    ctxA.beginPath(); ctxA.moveTo(0, j); ctxA.lineTo(size, j); ctxA.stroke();
    ctxB.beginPath(); ctxB.moveTo(0, j); ctxB.lineTo(size, j); ctxB.stroke();
    ctxR.beginPath(); ctxR.moveTo(0, j); ctxR.lineTo(size, j); ctxR.stroke();
  }
  ctxA.strokeStyle = '#8b99ad'; ctxA.lineWidth = 14;
  ctxA.strokeRect(0, 0, size, size);

  const albedo = new THREE.CanvasTexture(cA); albedo.colorSpace = THREE.SRGBColorSpace; albedo.anisotropy = maxAniso;
  const bump = new THREE.CanvasTexture(cB); bump.anisotropy = maxAniso;
  const roughness = new THREE.CanvasTexture(cR); roughness.anisotropy = maxAniso;
  return { albedo, bump, roughness };
}

function createHvacTextures(maxAniso) {
  const size = 256;
  const cTop = document.createElement('canvas'); cTop.width = size; cTop.height = size;
  const ctxT = cTop.getContext('2d');
  const cTopB = document.createElement('canvas'); cTopB.width = size; cTopB.height = size;
  const ctxTB = cTopB.getContext('2d');
  const cSide = document.createElement('canvas'); cSide.width = size; cSide.height = size;
  const ctxS = cSide.getContext('2d');

  // Light brushed steel cabinet (#5e697d)
  ctxT.fillStyle = '#606b80'; ctxT.fillRect(0, 0, size, size);
  ctxTB.fillStyle = '#a0a0a0'; ctxTB.fillRect(0, 0, size, size);
  ctxT.strokeStyle = '#424b5b'; ctxT.lineWidth = 10; ctxT.strokeRect(5, 5, size - 10, size - 10);

  // Two dark circular fan grilles side by side
  for (const fx of [72, 184]) {
    ctxT.beginPath(); ctxT.arc(fx, 128, 46, 0, Math.PI * 2);
    ctxT.fillStyle = '#151921'; ctxT.fill();
    ctxT.strokeStyle = '#7e8ba0'; ctxT.lineWidth = 4; ctxT.stroke();
    ctxTB.beginPath(); ctxTB.arc(fx, 128, 46, 0, Math.PI * 2);
    ctxTB.fillStyle = '#202020'; ctxTB.fill();
    ctxT.fillStyle = '#2e3542';
    for (let a = 0; a < 4; a++) {
      ctxT.save(); ctxT.translate(fx, 128); ctxT.rotate((a * Math.PI) / 2 + 0.35);
      ctxT.fillRect(-6, 5, 12, 34); ctxT.restore();
    }
    ctxT.strokeStyle = '#4d586a'; ctxT.lineWidth = 1.5;
    ctxT.beginPath(); ctxT.arc(fx, 128, 22, 0, Math.PI * 2); ctxT.stroke();
    ctxT.beginPath(); ctxT.arc(fx, 128, 36, 0, Math.PI * 2); ctxT.stroke();
  }

  ctxS.fillStyle = '#5a6578'; ctxS.fillRect(0, 0, size, size);
  for (let y = 24; y < 232; y += 16) {
    ctxS.fillStyle = '#232934'; ctxS.fillRect(18, y, size - 36, 6);
  }

  const topAlbedo = new THREE.CanvasTexture(cTop); topAlbedo.colorSpace = THREE.SRGBColorSpace; topAlbedo.anisotropy = maxAniso;
  const topBump = new THREE.CanvasTexture(cTopB); topBump.anisotropy = maxAniso;
  const sideAlbedo = new THREE.CanvasTexture(cSide); sideAlbedo.colorSpace = THREE.SRGBColorSpace; sideAlbedo.anisotropy = maxAniso;
  return { topAlbedo, topBump, sideAlbedo };
}

function createSkylightTexture(maxAniso) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0.0, '#ffd485');
  g.addColorStop(0.55, '#d88e36');
  g.addColorStop(1.0, '#9e5f1e');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#181c24'; ctx.lineWidth = 6;
  for (let x = 0; x <= 256; x += 51.2) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 128); ctx.stroke();
  }
  ctx.strokeRect(0, 0, 256, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso;
  return t;
}

function createRadialGlowTexture() {
  const size = 256;
  const c = document.createElement('canvas'); c.width = size; c.height = size;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (x / (size - 1) - 0.5) * 2;
      const dy = (y / (size - 1) - 0.5) * 2;
      const r = Math.min(1, Math.hypot(dx, dy));
      const a = Math.pow(1 - r, 2.8);
      const idx = (y * size + x) * 4;
      img.data[idx] = Math.round(255);
      img.data[idx + 1] = Math.round(205 + 45 * Math.pow(1 - r, 2.0));
      img.data[idx + 2] = Math.round(105 + 125 * Math.pow(1 - r, 3.0));
      img.data[idx + 3] = Math.round(a * 255);
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createContactAOTexture() {
  const size = 128;
  const c = document.createElement('canvas'); c.width = size; c.height = size;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 18, 64, 64, 62);
  g.addColorStop(0.0, 'rgba(0, 0, 0, 0.80)');
  g.addColorStop(0.68, 'rgba(0, 0, 0, 0.45)');
  g.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(c);
}

function createParkIslandTexture(maxAniso, seed) {
  const size = 512;
  const rng = createSeededRandom(seed);
  const c = document.createElement('canvas'); c.width = size; c.height = size;
  const ctx = c.getContext('2d');

  // Stone curb border
  ctx.fillStyle = '#262e3c'; ctx.fillRect(0, 0, size, size);
  // Dark forest green lawn (#1a3629)
  ctx.fillStyle = '#1a3629'; ctx.fillRect(14, 14, size - 28, size - 28);

  for (let i = 0; i < 800; i++) {
    const x = 18 + rng() * (size - 36);
    const y = 18 + rng() * (size - 36);
    ctx.fillStyle = rng() > 0.5 ? 'rgba(42, 86, 62, 0.38)' : 'rgba(18, 38, 28, 0.34)';
    ctx.fillRect(x, y, 8 + rng() * 14, 8 + rng() * 14);
  }

  // Winding gravel walkways (#365949)
  ctx.strokeStyle = '#365949'; ctx.lineWidth = 24; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(16, size * 0.24);
  ctx.bezierCurveTo(size * 0.36, size * 0.68, size * 0.64, size * 0.26, size - 16, size * 0.72);
  ctx.stroke();
  ctx.lineWidth = 15;
  ctx.beginPath();
  ctx.moveTo(size * 0.30, 16);
  ctx.quadraticCurveTo(size * 0.54, size * 0.52, size * 0.72, size - 16);
  ctx.stroke();

  ctx.fillStyle = '#3d6352';
  ctx.beginPath(); ctx.arc(size * 0.5, size * 0.5, 44, 0, Math.PI * 2); ctx.fill();

  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = maxAniso;
  return tex;
}

function createForgeSignTexture(text) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 48;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#151921'; ctx.fillRect(0, 0, 256, 48);
  ctx.font = '800 28px Inter, system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffcb63';
  ctx.fillText(text, 128, 25);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// =========================================================================
// 3. CUSTOM GLSL SHADERS (FRESNEL GLASS, HOLO PRISM VEIL, LASER STEM)
// =========================================================================
function createFresnelGlassMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uCoolColor: { value: new THREE.Color(0x9fc2ea) },
      uWarmColor: { value: new THREE.Color(0xffd699) }
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormalW;
      varying vec3 vViewDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vNormalW = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uCoolColor;
      uniform vec3 uWarmColor;
      varying vec3 vNormalW;
      varying vec3 vViewDir;
      void main() {
        float ndv = abs(dot(normalize(vNormalW), normalize(vViewDir)));
        float fresnel = pow(1.0 - ndv, 3.6);
        float alpha = 0.032 + 0.16 * fresnel;
        vec3 col = mix(uWarmColor, uCoolColor, 0.55);
        gl_FragColor = vec4(col, alpha);
      }
    `
  });
}

function createLaserBeamMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uColorCore: { value: new THREE.Color(0xfff1c4) },
      uColorGlow: { value: new THREE.Color(0xffb84d) }
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColorCore;
      uniform vec3 uColorGlow;
      varying vec2 vUv;
      void main() {
        float core = exp(-pow((vUv.x - 0.5) * 8.5, 2.0));
        float halo = exp(-pow((vUv.x - 0.5) * 3.2, 2.0)) * 0.45;
        float vFade = smoothstep(1.0, 0.72, vUv.y) * smoothstep(0.0, 0.04, vUv.y);
        float alpha = clamp((core + halo) * vFade, 0.0, 1.0);
        vec3 col = mix(uColorGlow, uColorCore, core);
        gl_FragColor = vec4(col * alpha * 1.35, alpha);
      }
    `
  });
}

// =========================================================================
// 4. TRUE 3D EXTRUDED "GYM" LETTERS & HOLLOW PARAPET FRAME
// =========================================================================
function buildExtrudedGymLetters(frontMat, sideMat) {
  const group = new THREE.Group();
  const extrudeOpts = {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.015,
    bevelSegments: 2
  };
  const mats = [frontMat, sideMat];

  const gShape = new THREE.Shape();
  gShape.moveTo(0.46, 0.48); gShape.lineTo(0.36, 0.48); gShape.lineTo(0.36, 0.50);
  gShape.lineTo(0.11, 0.50); gShape.lineTo(0.11, 0.10); gShape.lineTo(0.36, 0.10);
  gShape.lineTo(0.36, 0.25); gShape.lineTo(0.24, 0.25); gShape.lineTo(0.24, 0.34);
  gShape.lineTo(0.46, 0.34); gShape.lineTo(0.46, 0.0); gShape.lineTo(0.0, 0.0);
  gShape.lineTo(0.0, 0.60); gShape.lineTo(0.46, 0.60); gShape.closePath();

  const yShape = new THREE.Shape();
  yShape.moveTo(0.0, 0.60); yShape.lineTo(0.11, 0.60); yShape.lineTo(0.23, 0.36);
  yShape.lineTo(0.35, 0.60); yShape.lineTo(0.46, 0.60); yShape.lineTo(0.285, 0.25);
  yShape.lineTo(0.285, 0.0); yShape.lineTo(0.175, 0.0); yShape.lineTo(0.175, 0.25);
  yShape.closePath();

  const mShape = new THREE.Shape();
  mShape.moveTo(0.0, 0.0); mShape.lineTo(0.10, 0.0); mShape.lineTo(0.10, 0.40);
  mShape.lineTo(0.27, 0.14); mShape.lineTo(0.44, 0.40); mShape.lineTo(0.44, 0.0);
  mShape.lineTo(0.54, 0.0); mShape.lineTo(0.54, 0.60); mShape.lineTo(0.43, 0.60);
  mShape.lineTo(0.27, 0.32); mShape.lineTo(0.11, 0.60); mShape.lineTo(0.0, 0.60);
  mShape.closePath();

  const lG = new THREE.Mesh(new THREE.ExtrudeGeometry(gShape, extrudeOpts), mats);
  const lY = new THREE.Mesh(new THREE.ExtrudeGeometry(yShape, extrudeOpts), mats); lY.position.x = 0.56;
  const lM = new THREE.Mesh(new THREE.ExtrudeGeometry(mShape, extrudeOpts), mats); lM.position.x = 1.12;
  group.add(lG, lY, lM);
  return group;
}

function createHollowParapetGeometry() {
  const outer = new THREE.Shape();
  outer.moveTo(-0.5, -0.5); outer.lineTo(0.5, -0.5); outer.lineTo(0.5, 0.5); outer.lineTo(-0.5, 0.5); outer.closePath();
  const t = 0.075;
  const hole = new THREE.Path();
  hole.moveTo(-0.5 + t, -0.5 + t); hole.lineTo(0.5 - t, -0.5 + t);
  hole.lineTo(0.5 - t, 0.5 - t); hole.lineTo(-0.5 + t, 0.5 - t); hole.closePath();
  outer.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(outer, { depth: 0.14, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

// =========================================================================
// 5. MINIATURE GYM EQUIPMENT BUILDERS (55+ DETAILED 3D PIECES)
// =========================================================================
function createMiniTreadmill(shared, warmScreen = false) {
  const g = new THREE.Group();
  const deck = new THREE.Mesh(shared.tmDeckGeo, shared.equipDarkMat);
  deck.position.set(0, 0.055, 0); deck.rotation.x = 0.06;
  const belt = new THREE.Mesh(shared.tmBeltGeo, shared.leatherMat);
  belt.position.set(0, 0.105, -0.04); belt.rotation.x = 0.06;
  const upL = new THREE.Mesh(shared.tmPostGeo, shared.equipDarkMat);
  upL.position.set(-0.15, 0.31, 0.33); upL.rotation.x = -0.18;
  const upR = upL.clone(); upR.position.x = 0.15;
  const bar = new THREE.Mesh(shared.tmBarGeo, shared.steelMat);
  bar.position.set(0, 0.53, 0.27);
  const con = new THREE.Mesh(shared.tmConsoleGeo, warmScreen ? shared.amberScreenMat : shared.cyanScreenMat);
  con.position.set(0, 0.58, 0.25); con.rotation.x = -0.42;
  g.add(deck, belt, upL, upR, bar, con);
  return g;
}

function createMiniBike(shared) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(shared.bikeBaseGeo, shared.equipDarkMat);
  base.position.set(0, 0.04, 0);
  const wheel = new THREE.Mesh(shared.wheelGeo, shared.chromeMat);
  wheel.rotation.z = Math.PI / 2; wheel.position.set(0, 0.23, 0.20);
  const postS = new THREE.Mesh(shared.tmPostGeo, shared.equipDarkMat);
  postS.scale.set(1, 0.72, 1); postS.position.set(0, 0.22, -0.18);
  const seat = new THREE.Mesh(shared.seatGeo, shared.leatherMat);
  seat.position.set(0, 0.42, -0.18);
  const postH = new THREE.Mesh(shared.tmPostGeo, shared.equipDarkMat);
  postH.scale.set(1, 0.88, 1); postH.position.set(0, 0.28, 0.20);
  const hbar = new THREE.Mesh(shared.tmBarGeo, shared.steelMat);
  hbar.scale.set(0.75, 1, 1); hbar.position.set(0, 0.52, 0.18);
  g.add(base, wheel, postS, seat, postH, hbar);
  return g;
}

function createMiniPowerRack(shared) {
  const g = new THREE.Group();
  for (const [px, pz] of [[-0.42, -0.34], [0.42, -0.34], [-0.42, 0.34], [0.42, 0.34]]) {
    const p = new THREE.Mesh(shared.rackPostGeo, shared.equipDarkMat);
    p.position.set(px, 0.56, pz); g.add(p);
  }
  const t1 = new THREE.Mesh(shared.rackBeamGeo, shared.equipDarkMat); t1.position.set(0, 1.10, 0.34);
  const t2 = t1.clone(); t2.position.z = -0.34;
  const pullup = new THREE.Mesh(shared.rackBeamGeo, shared.chromeMat);
  pullup.scale.set(0.95, 0.6, 0.6); pullup.position.set(0, 1.06, 0);
  g.add(t1, t2, pullup);

  const bar = new THREE.Mesh(shared.barbellGeo, shared.chromeMat);
  bar.rotation.z = Math.PI / 2; bar.position.set(0, 0.70, 0.16); g.add(bar);
  for (const side of [-1, 1]) {
    for (let k = 0; k < 2; k++) {
      const px = side * (0.45 + k * 0.055);
      const plate = new THREE.Mesh(shared.plateGeo, shared.equipDarkMat);
      plate.rotation.z = Math.PI / 2; plate.position.set(px, 0.70, 0.16);
      const rim = new THREE.Mesh(shared.plateRimGeo, shared.goldAccentMat);
      rim.rotation.z = Math.PI / 2; rim.position.set(px + side * 0.022, 0.70, 0.16);
      g.add(plate, rim);
    }
  }
  return g;
}

function createMiniDumbbellRack(shared) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(shared.dbRackGeo, shared.equipDarkMat);
  body.position.set(0, 0.24, 0); g.add(body);
  for (let tier = 0; tier < 2; tier++) {
    for (let i = 0; i < 8; i++) {
      const db = new THREE.Mesh(shared.dbGeo, shared.chromeMat);
      db.rotation.x = Math.PI / 2;
      db.position.set(-0.84 + i * 0.24, 0.22 + tier * 0.19, 0.08 - tier * 0.05);
      g.add(db);
    }
  }
  return g;
}

function createMiniBench(shared, inclined = false) {
  const g = new THREE.Group();
  const leg = new THREE.Mesh(shared.benchLegGeo, shared.equipDarkMat);
  leg.position.set(0, 0.11, 0);
  const pad = new THREE.Mesh(shared.benchPadGeo, shared.leatherMat);
  pad.position.set(0, 0.22, -0.10);
  g.add(leg, pad);
  if (inclined) {
    const back = new THREE.Mesh(shared.benchBackGeo, shared.leatherMat);
    back.position.set(0, 0.36, 0.22);
    back.rotation.x = -0.68;
    g.add(back);
  } else {
    const front = new THREE.Mesh(shared.benchBackGeo, shared.leatherMat);
    front.position.set(0, 0.22, 0.24);
    g.add(front);
  }
  return g;
}

// =========================================================================
// 6. ULTRA-REALISTIC 3-STORY CUTAWAY GYM DIORAMA
// =========================================================================
function buildUltraRealisticGymDiorama(gymData, index, shared) {
  const root = new THREE.Group();
  root.position.set(gymData.coords.x, 0, gymData.coords.z);
  root.visible = index === 0;

  // --- Ground Holographic Veil (Custom GLSL ShaderMaterial) ---
  const holoGroup = new THREE.Group();

  const groundGlow = new THREE.Mesh(
    shared.groundGlowGeo,
    new THREE.MeshBasicMaterial({
      map: shared.radialGlowTex,
      color: 0xffae38,
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  groundGlow.rotation.x = -Math.PI / 2;
  groundGlow.position.y = 0.02;
  holoGroup.add(groundGlow);

  const laserLineMat = new THREE.MeshBasicMaterial({
    color: 0xffdf8e,
    transparent: true,
    opacity: 0.94,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const makeLaserFrame = (size, thickness) => {
    const fg = new THREE.Group();
    const h = size / 2;
    const hGeo = new THREE.PlaneGeometry(size + thickness, thickness);
    const vGeo = new THREE.PlaneGeometry(thickness, size + thickness);
    const n = new THREE.Mesh(hGeo, laserLineMat); n.rotation.x = -Math.PI / 2; n.position.set(0, 0.03, -h);
    const s = n.clone(); s.position.z = h;
    const w = new THREE.Mesh(vGeo, laserLineMat); w.rotation.x = -Math.PI / 2; w.position.set(-h, 0.03, 0);
    const e = w.clone(); e.position.x = h;
    fg.add(n, s, w, e);
    return fg;
  };
  holoGroup.add(makeLaserFrame(8.6, 0.055));
  holoGroup.add(makeLaserFrame(7.7, 0.032));

  // Faint golden architectural grid lines inside footprint
  const gridLineMat = new THREE.MeshBasicMaterial({
    color: 0xf5a623,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  for (const gp of [-2.4, -0.8, 0.8, 2.4]) {
    const gx = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 0.024), gridLineMat);
    gx.rotation.x = -Math.PI / 2; gx.position.set(0, 0.025, gp);
    const gz = new THREE.Mesh(new THREE.PlaneGeometry(0.024, 7.6), gridLineMat);
    gz.rotation.x = -Math.PI / 2; gz.position.set(gp, 0.025, 0);
    holoGroup.add(gx, gz);
  }

  const veilUniforms = {
    uTime: { value: 0 },
    uOpacity: { value: 1.0 },
    uColorBase: { value: new THREE.Color(0xffe7a8) },
    uColorMid: { value: new THREE.Color(0xffa730) }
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
        float baseLine = smoothstep(0.10, 0.0, vUv.y) * 1.0;
        float veil = pow(max(0.0, 1.0 - vUv.y), 1.9) * 0.56;
        float edgeBoost = pow(abs(vUv.x - 0.5) * 2.0, 5.0) * 0.48 * (1.0 - vUv.y * 0.8);
        float energyWave = 0.92 + 0.08 * sin(vUv.y * 16.0 - uTime * 2.0 + vUv.x * 3.1415);
        float alpha = clamp((baseLine + veil + edgeBoost) * energyWave, 0.0, 1.0) * uOpacity;
        vec3 col = mix(uColorMid, uColorBase, clamp(baseLine * 1.15 + edgeBoost * 1.3, 0.0, 1.0));
        gl_FragColor = vec4(col * alpha * 1.35, alpha);
      }
    `
  });

  const veilWalls = new THREE.Group();
  const veilGeo = new THREE.PlaneGeometry(8.6, 1.0);
  const vN = new THREE.Mesh(veilGeo, veilMat); vN.position.set(0, 0, -4.3);
  const vS = new THREE.Mesh(veilGeo, veilMat); vS.position.set(0, 0, 4.3);
  const vW = new THREE.Mesh(veilGeo, veilMat); vW.rotation.y = Math.PI / 2; vW.position.set(-4.3, 0, 0);
  const vE = new THREE.Mesh(veilGeo, veilMat); vE.rotation.y = Math.PI / 2; vE.position.set(4.3, 0, 0);
  veilWalls.add(vN, vS, vW, vE);
  holoGroup.add(veilWalls);
  root.add(holoGroup);

  // --- Levitating Building Group ---
  const building = new THREE.Group();
  root.add(building);

  // Chamfered architectural concrete plinth (8.4 x 0.28 x 8.4)
  const plinth = new THREE.Mesh(shared.plinthGeo, shared.concreteMat);
  plinth.position.y = 0.02;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  building.add(plinth);

  const subBase = new THREE.Mesh(shared.subBaseGeo, shared.darkSubBaseMat);
  subBase.position.y = -0.18;
  building.add(subBase);

  // Subtle entrance steps + warm threshold strips
  const stepF = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.08, 0.42), shared.concreteMat);
  stepF.position.set(0.4, 0.14, 3.68);
  const stepR = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 1.8), shared.concreteMat);
  stepR.position.set(3.68, 0.14, 0.4);
  const threshF = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.025, 0.06), shared.ledWarmMat);
  threshF.position.set(0.4, 0.185, 3.60);
  const threshR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.025, 1.7), shared.ledWarmMat);
  threshR.position.set(3.60, 0.185, 0.4);
  building.add(stepF, stepR, threshF, threshR);

  // --- Floor Slabs (L-shaped Open Atrium on Floors 2 & 3 + Roof Cutaway) ---
  const slab1 = new THREE.Mesh(shared.slabFullGeo, shared.gymFloorMat);
  slab1.position.y = 0.16;
  slab1.receiveShadow = true;
  building.add(slab1);

  const addLSlab = (y) => {
    const wingA = new THREE.Mesh(new THREE.BoxGeometry(4.05, 0.14, 6.64), shared.gymFloorMat);
    wingA.position.set(-1.32, y, 0);
    wingA.castShadow = true; wingA.receiveShadow = true;
    const wingB = new THREE.Mesh(new THREE.BoxGeometry(2.64, 0.14, 4.02), shared.gymFloorMat);
    wingB.position.set(2.0, y, -1.31);
    wingB.castShadow = true; wingB.receiveShadow = true;
    building.add(wingA, wingB);

    // Ultra-clear glass balustrades + black/gold handrails
    const balA = new THREE.Mesh(new THREE.PlaneGeometry(2.66, 0.42), shared.balustradeMat);
    balA.rotation.y = Math.PI / 2; balA.position.set(0.70, y + 0.28, 2.02);
    const balB = new THREE.Mesh(new THREE.PlaneGeometry(2.66, 0.42), shared.balustradeMat);
    balB.position.set(2.02, y + 0.28, 0.70);
    const railA = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 2.68), shared.goldAccentMat);
    railA.position.set(0.70, y + 0.49, 2.02);
    const railB = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.04, 0.04), shared.goldAccentMat);
    railB.position.set(2.02, y + 0.49, 0.70);
    building.add(balA, balB, railA, railB);
  };
  addLSlab(1.74);
  addLSlab(3.32);

  // Slab edge fascias (visible horizontally across all 4 edges)
  for (const sy of [0.16, 1.74, 3.32, 4.90]) {
    const fZ = new THREE.Mesh(new THREE.BoxGeometry(6.88, 0.16, 0.10), shared.fasciaMat);
    fZ.position.set(0, sy, 3.40);
    const fX = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.16, 6.88), shared.fasciaMat);
    fX.position.set(3.40, sy, 0);
    building.add(fZ, fX);
  }
  // Continuous outer steel roofline cornice frame around all 4 sides
  const rcN = new THREE.Mesh(new THREE.BoxGeometry(6.92, 0.18, 0.18), shared.steelMat); rcN.position.set(0, 4.92, -3.38);
  const rcS = rcN.clone(); rcS.position.z = 3.38;
  const rcW = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 6.92), shared.steelMat); rcW.position.set(-3.38, 4.92, 0);
  const rcE = rcW.clone(); rcE.position.x = 3.38;
  building.add(rcN, rcS, rcW, rcE);

  // 5 warm recessed LED ceiling rails per floor
  for (const cy of [1.63, 3.21, 4.79]) {
    for (const rx of [-2.4, -1.2, 0.0]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.025, 5.8), shared.ledWarmMat);
      rail.position.set(rx, cy, 0); building.add(rail);
    }
    for (const rz of [-2.4, -1.0]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.025, 0.065), shared.ledWarmMat);
      rail.position.set(0, cy, rz); building.add(rail);
    }
  }

  // --- 8-BAY CURTAIN-WALL MULLIONS (NO BIG SOLID END SLABS!) ---
  const steel = shared.steelMat;
  // Back pillars (0.18) + slim front cutaway corner mullion (0.10)
  for (const [cx, cz, sz] of [[-3.36, -3.36, 0.20], [3.36, -3.36, 0.20], [-3.36, 3.36, 0.20], [3.38, 3.38, 0.10]]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(sz, 4.82, sz), steel);
    p.position.set(cx, 2.52, cz); p.castShadow = true; building.add(p);
  }

  // 7 fine intermediate vertical mullions -> 8 narrow glazed bays per facade!
  for (let i = 1; i <= 7; i++) {
    const t = -3.36 + (i / 8) * 6.72;
    const mF = new THREE.Mesh(shared.mullionGeo, steel);
    mF.position.set(t, 2.52, 3.40);
    const mR = new THREE.Mesh(shared.mullionGeo, steel);
    mR.position.set(3.40, 2.52, t);
    building.add(mF, mR);
  }
  // Thin horizontal transoms per floor
  for (const ty of [0.92, 1.42, 2.50, 3.00, 4.08, 4.58]) {
    const trF = new THREE.Mesh(new THREE.BoxGeometry(6.78, 0.028, 0.042), steel);
    trF.position.set(0, ty, 3.40);
    const trR = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.028, 6.78), steel);
    trR.position.set(3.40, ty, 0);
    building.add(trF, trR);
  }

  // Ultra-limpid Fresnel GLSL glass on front facades (zero milky haze!)
  const glassF = new THREE.Mesh(shared.facadeGlassGeo, shared.fresnelGlassMat);
  glassF.position.set(0, 2.52, 3.415);
  const glassR = new THREE.Mesh(shared.facadeGlassGeo, shared.fresnelGlassMat);
  glassR.rotation.y = Math.PI / 2; glassR.position.set(3.415, 2.52, 0);
  building.add(glassF, glassR);

  // Double glass entrance doors with canopies & warm exterior sconces
  const makeEntrance = (rotY, pos) => {
    const eg = new THREE.Group();
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.065, 0.56), steel);
    canopy.position.set(0, 1.38, 0.28);
    const cLed = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.025, 0.05), shared.ledWarmMat);
    cLed.position.set(0, 1.34, 0.48);
    for (const sx of [-0.96, 0.96]) {
      const sconce = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.06), shared.ledWarmMat);
      sconce.position.set(sx, 1.06, 0.06);
      eg.add(sconce);
    }
    const hL = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.34, 0.03), shared.chromeMat);
    hL.position.set(-0.08, 0.72, 0.05);
    const hR = hL.clone(); hR.position.x = 0.08;
    eg.add(canopy, cLed, hL, hR);
    eg.rotation.y = rotY;
    eg.position.set(pos[0], 0, pos[1]);
    building.add(eg);
  };
  makeEntrance(0, [0.4, 3.41]);
  makeEntrance(Math.PI / 2, [3.41, 0.4]);

  // Warm industrial back walls (-X and -Z) + amber-backlit mirrors on all 3 floors
  const backWLeft = new THREE.Mesh(new THREE.BoxGeometry(0.16, 4.78, 6.72), shared.gymBackWallMat);
  backWLeft.position.set(-3.32, 2.52, 0);
  const backWRight = new THREE.Mesh(new THREE.BoxGeometry(6.72, 4.78, 0.16), shared.gymBackWallMat);
  backWRight.position.set(0, 2.52, -3.32);
  building.add(backWLeft, backWRight);

  for (const my of [0.94, 2.52, 4.10]) {
    for (const [mx, w] of [[0.7, 2.5], [-1.9, 1.6]]) {
      const halo = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.14, 0.90), shared.mirrorHaloMat);
      halo.position.set(mx, my, -3.22);
      const mir = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.80), shared.mirrorGlassMat);
      mir.position.set(mx, my, -3.21);
      building.add(halo, mir);
    }
    const haloX = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.90), shared.mirrorHaloMat);
    haloX.rotation.y = Math.PI / 2; haloX.position.set(-3.22, my, 1.1);
    const mirX = new THREE.Mesh(new THREE.PlaneGeometry(3.06, 0.80), shared.mirrorGlassMat);
    mirX.rotation.y = Math.PI / 2; mirX.position.set(-3.21, my, 1.1);
    building.add(haloX, mirX);
  }

  // --- 55+ DETAILED 3D INTERIOR PIECES ACROSS 3 LEVELS ---
  // FLOOR 1 (RDC, y = 0.23): 10 treadmills, 4 bikes, slatted wood reception desk + FORGE.14 sign
  for (let i = 0; i < 5; i++) {
    const tm = createMiniTreadmill(shared, i % 2 === 0);
    tm.position.set(-2.35 + i * 0.78, 0.23, 2.25);
    building.add(tm);
  }
  for (let i = 0; i < 5; i++) {
    const tm = createMiniTreadmill(shared, i % 2 === 1);
    tm.rotation.y = Math.PI / 2;
    tm.position.set(2.25, 0.23, -2.35 + i * 0.78);
    building.add(tm);
  }
  for (let i = 0; i < 4; i++) {
    const bk = createMiniBike(shared);
    bk.position.set(-1.55 + i * 0.78, 0.23, 0.95);
    building.add(bk);
  }
  const desk = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.62, 0.56), shared.woodDeskMat);
  desk.position.set(-1.55, 0.54, -2.25);
  const deskLed = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.04, 0.04), shared.ledWarmMat);
  deskLed.position.set(-1.55, 0.80, -1.96);
  const deskSign = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.28), shared.forgeSignMat);
  deskSign.position.set(-1.55, 1.24, -3.19);
  building.add(desk, deskLed, deskSign);

  // FLOOR 2 (y = 1.81): 3 Power Racks, 2 Dumbbell Racks, 5 Benches, Cable Crossover, Open Staircase
  [[-2.05, 1.95, 0], [-0.45, 1.95, 0], [2.0, -1.75, Math.PI / 2]].forEach(([rx, rz, rot]) => {
    const pr = createMiniPowerRack(shared);
    pr.position.set(rx, 1.81, rz); pr.rotation.y = rot; building.add(pr);
  });
  const db1 = createMiniDumbbellRack(shared); db1.position.set(0.75, 1.81, -2.72);
  const db2 = createMiniDumbbellRack(shared); db2.rotation.y = Math.PI / 2; db2.position.set(-2.72, 1.81, 1.15);
  building.add(db1, db2);

  [[-1.65, 0.55, true], [-0.65, 0.55, false], [0.85, -1.25, true], [1.75, -0.35, false], [-0.25, -1.25, false]].forEach(([bx, bz, inc]) => {
    const b = createMiniBench(shared, inc);
    b.position.set(bx, 1.81, bz); building.add(b);
  });

  // Dual-pulley Cable Crossover
  const cable = new THREE.Group();
  const cT1 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.12, 0.24), shared.equipDarkMat); cT1.position.set(-0.78, 0.56, 0);
  const cT2 = cT1.clone(); cT2.position.x = 0.78;
  const cArch = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.08, 0.12), shared.equipDarkMat); cArch.position.set(0, 1.12, 0);
  cable.add(cT1, cT2, cArch);
  cable.position.set(-1.35, 1.81, -1.4);
  building.add(cable);

  // Open steel-and-wood interior staircase (Floor 1 -> 2 -> 3)
  for (let flight = 0; flight < 2; flight++) {
    const baseY = flight === 0 ? 0.23 : 1.81;
    for (let s = 0; s < 8; s++) {
      const tread = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.05, 0.19), shared.woodDeskMat);
      tread.position.set(-2.65, baseY + 0.19 * (s + 1), -1.85 + s * 0.22);
      building.add(tread);
    }
  }

  // FLOOR 3 / MEZZANINE (y = 3.39): 6 treadmills/rowers, 2 KB racks, rig, 4 mats, 4 lit wall screens, 3 potted plants
  for (let i = 0; i < 4; i++) {
    const tm = createMiniTreadmill(shared, true);
    tm.position.set(-2.15 + i * 0.78, 3.39, 2.05);
    building.add(tm);
  }
  for (let i = 0; i < 2; i++) {
    const tm = createMiniTreadmill(shared, false);
    tm.rotation.y = Math.PI / 2;
    tm.position.set(2.15, 3.39, -1.45 + i * 0.92);
    building.add(tm);
  }
  for (let i = 0; i < 2; i++) {
    const kb = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.34, 0.30), shared.equipDarkMat);
    kb.position.set(-1.55 + i * 1.4, 3.56, -1.75);
    building.add(kb);
  }
  for (let i = 0; i < 4; i++) {
    const mat = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.02, 1.05), shared.darkSubBaseMat);
    mat.position.set(-1.95 + i * 0.75, 3.40, 0.25);
    building.add(mat);
  }
  for (let i = 0; i < 4; i++) {
    const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.74), shared.ledWarmMat);
    sc.position.set(-0.2 + i * 0.62, 4.02, -3.19);
    building.add(sc);
  }
  for (const [px, pz] of [[-2.75, -2.55], [-2.75, 0.15], [0.25, -2.55]]) {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.24, 10), shared.darkSubBaseMat);
    pot.position.set(px, 3.51, pz);
    const plant = new THREE.Mesh(new THREE.IcosahedronGeometry(0.18, 0), shared.shrubMat);
    plant.position.set(px, 3.74, pz);
    building.add(pot, plant);
  }

  // --- DETAILED ARCHITECTURAL ROOFTOP (y = 4.90, ZERO FLAT YELLOW SQUARE!) ---
  const roofA = new THREE.Mesh(new THREE.BoxGeometry(3.65, 0.14, 6.80), shared.roofDeckMat);
  roofA.position.set(-1.58, 4.90, 0); roofA.receiveShadow = true; roofA.castShadow = true;
  const roofB = new THREE.Mesh(new THREE.BoxGeometry(3.20, 0.14, 3.65), shared.roofDeckMat);
  roofB.position.set(1.80, 4.90, -1.58); roofB.receiveShadow = true; roofB.castShadow = true;
  building.add(roofA, roofB);

  // Perimeter parapet with metallic coping (#535e6e)
  const addParapet = (w, d, x, z) => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(w, 0.36, d), shared.concreteMat);
    wall.position.set(x, 5.15, z); wall.castShadow = true; wall.receiveShadow = true;
    const coping = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.06, d + 0.04), shared.copingMat);
    coping.position.set(x, 5.35, z);
    building.add(wall, coping);
  };
  addParapet(6.82, 0.22, 0, -3.30);
  addParapet(3.72, 0.22, -1.55, 3.30);
  addParapet(0.22, 6.82, -3.30, 0);
  addParapet(0.22, 3.72, 3.30, -1.55);

  // Glass guard along inner rooftop cutaway
  const atrG1 = new THREE.Mesh(new THREE.BoxGeometry(3.15, 0.38, 0.04), shared.balustradeMat);
  atrG1.position.set(1.80, 5.14, 0.25);
  const atrG2 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.38, 3.15), shared.balustradeMat);
  atrG2.position.set(0.25, 5.14, 1.80);
  building.add(atrG1, atrG2);

  // TRUE 3D Extruded "GYM" Letters on front-left roof corner (zero smudge sub-badge!)
  const gymLetters = buildExtrudedGymLetters(shared.signFrontMat, shared.steelMat);
  gymLetters.position.set(-2.62, 5.38, 3.12);
  building.add(gymLetters);
  const signSpill = new THREE.Mesh(
    shared.groundGlowGeo,
    new THREE.MeshBasicMaterial({
      map: shared.radialGlowTex, color: 0xffb84d, transparent: true, opacity: 0.34,
      blending: THREE.AdditiveBlending, depthWrite: false
    })
  );
  signSpill.scale.set(0.26, 0.14, 1); signSpill.rotation.x = -Math.PI / 2;
  signSpill.position.set(-1.78, 4.99, 2.55);
  building.add(signSpill);

  // 5-Bay Inclined Warm-Lit Skylight (Verrière)
  const skyG = new THREE.Group();
  const skyGlass = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.06, 0.96), shared.skylightMat);
  skyGlass.rotation.x = 0.28; skyG.add(skyGlass);
  for (let i = 0; i <= 5; i++) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.11, 1.00), shared.steelMat);
    rib.position.x = -1.025 + i * 0.41; rib.rotation.x = 0.28; skyG.add(rib);
  }
  skyG.position.set(-1.12, 5.10, 1.18);
  building.add(skyG);

  // 2 Rows of 6 Inclined Solar Panels (12 panels along back-left wing)
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 6; c++) {
      const panel = new THREE.Mesh(shared.solarPanelGeo, shared.solarMat);
      panel.rotation.x = 0.38;
      panel.position.set(-2.82 + c * 0.46, 5.16, -2.05 + r * 1.18);
      panel.castShadow = true;
      building.add(panel);
    }
  }

  // Technical Penthouse + FORGE.14 plaque + warm lit door
  const ph = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.88, 1.35), shared.concreteMat);
  ph.position.set(0.95, 5.40, -1.55); ph.castShadow = true; ph.receiveShadow = true;
  const phCornice = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.08, 1.46), shared.copingMat);
  phCornice.position.set(0.95, 5.86, -1.55);
  const phDoor = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.62), shared.ledWarmMat);
  phDoor.rotation.y = Math.PI / 2; phDoor.position.set(1.79, 5.28, -1.45);
  const phBadge = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.15), shared.forgeSignMat);
  phBadge.position.set(0.95, 5.62, -0.86);
  building.add(ph, phCornice, phDoor, phBadge);

  // 2 Brushed Steel HVAC Units with Dark Top Fan Grilles + Conduits
  const hvacMats = [
    shared.hvacSideMat, shared.hvacSideMat, shared.hvacTopMat,
    shared.hvacSideMat, shared.hvacSideMat, shared.hvacSideMat
  ];
  for (let i = 0; i < 2; i++) {
    const hvac = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.42, 0.56), hvacMats);
    hvac.position.set(-0.78 + i * 0.78, 5.18, -2.62); hvac.castShadow = true;
    building.add(hvac);
  }
  const conduit1 = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.5, 8), shared.copingMat);
  conduit1.rotation.z = Math.PI / 2; conduit1.position.set(-0.2, 5.04, -2.20);
  const conduit2 = conduit1.clone(); conduit2.position.set(-0.2, 5.04, -2.06);
  building.add(conduit1, conduit2);

  // Landscaped Lounge Terrace (front-right wing, lighter deck #3b4250)
  const deckWood = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.06, 2.75), shared.terraceDeckMat);
  deckWood.position.set(2.42, 4.99, -1.45); building.add(deckWood);
  for (let i = 0; i < 2; i++) {
    const tz = -2.05 + i * 1.15;
    const table = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.04, 14), shared.steelMat);
    table.position.set(2.30, 5.18, tz); building.add(table);
    for (const [cx, cz] of [[-0.32, 0], [0.32, 0], [0, -0.32], [0, 0.32]]) {
      const ch = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.12), shared.copingMat);
      ch.position.set(2.30 + cx, 5.09, tz + cz); building.add(ch);
    }
    const planter = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.22, 0.85), shared.darkSubBaseMat);
    planter.position.set(3.04, 5.12, tz);
    const b1 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.18, 1), shared.shrubMat);
    b1.position.set(3.04, 5.32, tz - 0.18);
    const b2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 1), shared.shrubMat);
    b2.position.set(3.04, 5.30, tz + 0.18);
    building.add(planter, b1, b2);
  }

  // --- Soft Radial Anchor Point + Anti-Aliased Crossed-Ribbon GLSL Laser Stem ---
  const anchorLocal = [-0.35, 4.98, -0.35];
  const anchorGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 0.95),
    new THREE.MeshBasicMaterial({
      map: shared.radialGlowTex, color: 0xffd27a, transparent: true, opacity: 0.92,
      blending: THREE.AdditiveBlending, depthWrite: false
    })
  );
  anchorGlow.rotation.x = -Math.PI / 2;
  anchorGlow.position.set(anchorLocal[0], anchorLocal[1], anchorLocal[2]);
  building.add(anchorGlow);

  const anchorDot = new THREE.Mesh(
    new THREE.SphereGeometry(0.065, 16, 16),
    new THREE.MeshBasicMaterial({ color: 0xfff3ca })
  );
  anchorDot.position.set(anchorLocal[0], anchorLocal[1] + 0.04, anchorLocal[2]);
  building.add(anchorDot);

  const stemHeight = 2.35;
  const stemGroup = new THREE.Group();
  const stemGeo = new THREE.PlaneGeometry(0.095, stemHeight);
  const sA = new THREE.Mesh(stemGeo, shared.laserBeamMat);
  const sB = new THREE.Mesh(stemGeo, shared.laserBeamMat);
  sB.rotation.y = Math.PI / 2;
  stemGroup.add(sA, sB);
  stemGroup.position.set(anchorLocal[0], anchorLocal[1] + stemHeight * 0.5, anchorLocal[2]);
  building.add(stemGroup);

  const pin = new THREE.Mesh(
    new THREE.SphereGeometry(0.45, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0xf5a623, transparent: true, opacity: 0.0 })
  );
  pin.position.set(anchorLocal[0], 6.0, anchorLocal[2]);
  pin.userData.branchIndex = index;
  building.add(pin);

  return {
    root,
    building,
    holoGroup,
    veilWalls,
    veilUniforms,
    stemGroup,
    anchorGlow,
    anchorDot,
    pin,
    anchorLocal,
    stemTopLocalY: anchorLocal[1] + stemHeight,
    currentY: index === 0 ? 1.48 : -0.2
  };
}

// =========================================================================
// 7. MAIN EXPORT: buildGymMap(scene, renderer)
// =========================================================================
export function buildGymMap(scene, renderer) {
  const maxAniso = renderer ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 8;
  const envMap = createMapEnvironment(renderer);

  const mapSceneGroup = new THREE.Group();
  mapSceneGroup.name = 'GymMapDioramaGroup';
  mapSceneGroup.visible = false;
  scene.add(mapSceneGroup);

  // Bi-tone cinematic architectural lighting
  const hemiLight = new THREE.HemisphereLight(0x5e7aa3, 0x201a14, 1.15);
  mapSceneGroup.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0xa4c4eb, 1.75);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.set(2048, 2048);
  dirLight.shadow.camera.left = -26; dirLight.shadow.camera.right = 26;
  dirLight.shadow.camera.top = 26; dirLight.shadow.camera.bottom = -26;
  dirLight.shadow.camera.near = 5; dirLight.shadow.camera.far = 95;
  dirLight.shadow.bias = -0.00035;
  dirLight.shadow.normalBias = 0.03;
  mapSceneGroup.add(dirLight, dirLight.target);

  const rimLight = new THREE.DirectionalLight(0x3a5275, 0.42);
  mapSceneGroup.add(rimLight, rimLight.target);

  // 3 warm amber interior PointLights (1 per story) + 1 under-plinth PointLight
  const floor1Light = new THREE.PointLight(0xffa436, 4.2, 13, 1.7);
  const floor2Light = new THREE.PointLight(0xffb44a, 4.8, 14, 1.6);
  const floor3Light = new THREE.PointLight(0xffbe5c, 4.0, 14, 1.6);
  const plinthLight = new THREE.PointLight(0xffa733, 4.0, 18, 1.5);
  mapSceneGroup.add(floor1Light, floor2Light, floor3Light, plinthLight);

  // Shared PBR texture library
  const concreteTex = createConcreteTextures(maxAniso);
  const gymFloorTex = createGymFloorTextures(maxAniso);
  const gymBackWallTex = createGymBackWallTextures(maxAniso);
  const cityFacadeTex = createCityFacadeTextures(maxAniso);
  const urbanGroundTex = createUrbanGroundTextures(maxAniso);
  const solarTex = createSolarTextures(maxAniso);
  const hvacTex = createHvacTextures(maxAniso);
  const skylightTex = createSkylightTexture(maxAniso);
  const radialGlowTex = createRadialGlowTexture();
  const aoPatchTex = createContactAOTexture();
  const forgeSignTex = createForgeSignTexture('FORGE.14');

  const shared = {
    radialGlowTex,
    fresnelGlassMat: createFresnelGlassMaterial(),
    laserBeamMat: createLaserBeamMaterial(),
    concreteMat: new THREE.MeshStandardMaterial({
      map: concreteTex.albedo, bumpMap: concreteTex.bump, bumpScale: 0.022,
      roughnessMap: concreteTex.roughness, roughness: 0.85, metalness: 0.08
    }),
    roofDeckMat: new THREE.MeshStandardMaterial({
      color: 0x2f3644, bumpMap: concreteTex.bump, bumpScale: 0.028,
      roughness: 0.88, metalness: 0.06
    }),
    copingMat: new THREE.MeshStandardMaterial({
      color: 0x627084, roughness: 0.30, metalness: 0.55
    }),
    terraceDeckMat: new THREE.MeshStandardMaterial({
      color: 0x4b5466, bumpMap: concreteTex.bump, bumpScale: 0.02,
      roughness: 0.68, metalness: 0.12
    }),
    darkSubBaseMat: new THREE.MeshStandardMaterial({
      color: 0x141820, roughness: 0.78, metalness: 0.25
    }),
    steelMat: new THREE.MeshStandardMaterial({
      color: 0x161a21, roughness: 0.32, metalness: 0.78, envMapIntensity: 1.2
    }),
    fasciaMat: new THREE.MeshStandardMaterial({
      color: 0x2c3645, roughness: 0.36, metalness: 0.65
    }),
    equipDarkMat: new THREE.MeshStandardMaterial({
      color: 0x1c222d, roughness: 0.48, metalness: 0.60
    }),
    chromeMat: new THREE.MeshStandardMaterial({
      color: 0xd4dce8, roughness: 0.20, metalness: 0.92
    }),
    leatherMat: new THREE.MeshStandardMaterial({
      color: 0x292b32, roughness: 0.70, metalness: 0.06
    }),
    woodDeskMat: new THREE.MeshStandardMaterial({
      color: 0x62462e, roughness: 0.68, metalness: 0.05
    }),
    goldAccentMat: new THREE.MeshStandardMaterial({
      color: 0xffcf73, emissive: 0xe69a28, emissiveIntensity: 0.6,
      roughness: 0.25, metalness: 0.85
    }),
    // Painted-GI warm emissive floor -> guarantees all 3 stories glow warmly!
    gymFloorMat: new THREE.MeshStandardMaterial({
      map: gymFloorTex.albedo,
      roughnessMap: gymFloorTex.roughness,
      emissiveMap: gymFloorTex.albedo,
      emissive: 0xffb44c,
      emissiveIntensity: 0.46,
      roughness: 0.66, metalness: 0.08
    }),
    gymBackWallMat: new THREE.MeshStandardMaterial({
      map: gymBackWallTex.albedo,
      bumpMap: gymBackWallTex.bump, bumpScale: 0.02,
      emissiveMap: gymBackWallTex.albedo,
      emissive: 0xffaa3b,
      emissiveIntensity: 0.26,
      roughness: 0.88, metalness: 0.08
    }),
    mirrorHaloMat: new THREE.MeshBasicMaterial({ color: 0xffb84d }),
    mirrorGlassMat: new THREE.MeshStandardMaterial({
      color: 0x242a35, roughness: 0.08, metalness: 0.92
    }),
    ledWarmMat: new THREE.MeshBasicMaterial({ color: 0xffe19c }),
    amberScreenMat: new THREE.MeshBasicMaterial({ color: 0xffc864 }),
    cyanScreenMat: new THREE.MeshBasicMaterial({ color: 0x7be0ff }),
    balustradeMat: new THREE.MeshBasicMaterial({
      color: 0xffe2a8, transparent: true, opacity: 0.14,
      depthWrite: false, side: THREE.DoubleSide
    }),
    solarMat: new THREE.MeshStandardMaterial({
      map: solarTex.albedo, bumpMap: solarTex.bump, bumpScale: 0.015,
      roughnessMap: solarTex.roughness, roughness: 0.20, metalness: 0.65,
      emissiveMap: solarTex.albedo, emissive: 0x5c80b8, emissiveIntensity: 0.36
    }),
    hvacTopMat: new THREE.MeshStandardMaterial({
      map: hvacTex.topAlbedo, bumpMap: hvacTex.topBump, bumpScale: 0.02,
      roughness: 0.42, metalness: 0.50
    }),
    hvacSideMat: new THREE.MeshStandardMaterial({
      map: hvacTex.sideAlbedo, roughness: 0.48, metalness: 0.48
    }),
    skylightMat: new THREE.MeshStandardMaterial({
      map: skylightTex, emissiveMap: skylightTex,
      emissive: 0xffb84d, emissiveIntensity: 1.05, roughness: 0.16, metalness: 0.30
    }),
    signFrontMat: new THREE.MeshBasicMaterial({ color: 0xffcb63 }),
    forgeSignMat: new THREE.MeshBasicMaterial({ map: forgeSignTex }),
    shrubMat: new THREE.MeshStandardMaterial({ color: 0x1b3526, roughness: 0.92, metalness: 0.0 }),

    // Reusable geometries
    groundGlowGeo: new THREE.PlaneGeometry(12.0, 12.0),
    plinthGeo: new THREE.BoxGeometry(8.4, 0.28, 8.4),
    subBaseGeo: new THREE.BoxGeometry(8.0, 0.12, 8.0),
    slabFullGeo: new THREE.BoxGeometry(6.64, 0.14, 6.64),
    mullionGeo: new THREE.BoxGeometry(0.042, 4.78, 0.052),
    facadeGlassGeo: new THREE.PlaneGeometry(6.74, 4.74),
    solarPanelGeo: new THREE.BoxGeometry(0.40, 0.035, 0.96),
    tmDeckGeo: new THREE.BoxGeometry(0.40, 0.085, 0.90),
    tmBeltGeo: new THREE.BoxGeometry(0.32, 0.02, 0.72),
    tmPostGeo: new THREE.BoxGeometry(0.042, 0.50, 0.048),
    tmBarGeo: new THREE.BoxGeometry(0.36, 0.038, 0.048),
    tmConsoleGeo: new THREE.BoxGeometry(0.28, 0.14, 0.035),
    bikeBaseGeo: new THREE.BoxGeometry(0.28, 0.07, 0.62),
    wheelGeo: new THREE.CylinderGeometry(0.16, 0.16, 0.045, 14),
    seatGeo: new THREE.BoxGeometry(0.14, 0.055, 0.18),
    rackPostGeo: new THREE.BoxGeometry(0.055, 1.12, 0.055),
    rackBeamGeo: new THREE.BoxGeometry(0.90, 0.05, 0.05),
    barbellGeo: new THREE.CylinderGeometry(0.02, 0.02, 1.18, 8),
    plateGeo: new THREE.CylinderGeometry(0.14, 0.14, 0.038, 14),
    plateRimGeo: new THREE.TorusGeometry(0.14, 0.012, 6, 16),
    dbRackGeo: new THREE.BoxGeometry(2.05, 0.44, 0.34),
    dbGeo: new THREE.CylinderGeometry(0.042, 0.042, 0.15, 8),
    benchLegGeo: new THREE.BoxGeometry(0.18, 0.20, 0.64),
    benchPadGeo: new THREE.BoxGeometry(0.26, 0.05, 0.46),
    benchBackGeo: new THREE.BoxGeometry(0.26, 0.05, 0.36)
  };

  // --- URBAN GROUND PLANE (1056 x 384 centered at (360, 0) -> aligns block centers at 12*k) ---
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(1056, 384),
    new THREE.MeshStandardMaterial({
      map: urbanGroundTex.map,
      emissiveMap: urbanGroundTex.emissiveMap,
      emissive: 0xffffff,
      emissiveIntensity: 0.94,
      bumpMap: urbanGroundTex.bumpMap,
      bumpScale: 0.022,
      roughnessMap: urbanGroundTex.roughnessMap,
      roughness: 0.88,
      metalness: 0.08
    })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(360, 0, 0);
  ground.receiveShadow = true;
  mapSceneGroup.add(ground);

  // --- 5 ISOLATED ULTRA-DENSE MONTREAL NEIGHBORHOODS (x = idx * 180) ---
  const allSubVolumes = [];
  const allParkTrees = [];
  const allLampPts = [];
  const parkIslandGeo = new THREE.PlaneGeometry(9.4, 9.4);

  GYM_LOCATIONS.forEach((loc) => {
    const rng = createSeededRandom(loc.seed);
    const bkx = Math.round(loc.coords.x / BLOCK_PITCH);
    const bkz = Math.round(loc.coords.z / BLOCK_PITCH);

    // Always place 2 connected forest-green parks in the upper-right quadrant + 1 foreground-left
    const parks = new Set([
      `${bkx + 1},${bkz - 1}`,
      `${bkx + 1},${bkz - 2}`,
      `${bkx - 2},${bkz + 1}`
    ]);

    const pTexA = createParkIslandTexture(maxAniso, loc.seed + 11);
    const pTexB = createParkIslandTexture(maxAniso, loc.seed + 22);
    let pCounter = 0;

    for (let dx = -4; dx <= 4; dx++) {
      for (let dz = -4; dz <= 4; dz++) {
        if (dx === 0 && dz === 0) continue; // Keep central gym block 100% clear
        const kx = bkx + dx;
        const kz = bkz + dz;
        const cx = kx * BLOCK_PITCH;
        const cz = kz * BLOCK_PITCH;
        const key = `${kx},${kz}`;

        if (parks.has(key)) {
          const pm = new THREE.MeshStandardMaterial({
            map: pCounter % 2 === 0 ? pTexA : pTexB,
            roughness: 0.94, metalness: 0.02
          });
          const island = new THREE.Mesh(parkIslandGeo, pm);
          island.rotation.x = -Math.PI / 2;
          island.position.set(cx, 0.022, cz);
          island.receiveShadow = true;
          mapSceneGroup.add(island);

          const nTrees = 16 + Math.floor(rng() * 5);
          for (let t = 0; t < nTrees; t++) {
            allParkTrees.push({
              x: cx + (rng() - 0.5) * 7.8,
              z: cz + (rng() - 0.5) * 7.8,
              s: 0.72 + rng() * 0.70
            });
          }
          pCounter++;
          continue;
        }

        // Subdivide every city block into 5-7 tight attached L/U/rowhouse volumes
        const pushVol = (ox, oz, w, d) => {
          const wx = cx + ox;
          const wz = cz + oz;
          const dist = Math.hypot(wx - loc.coords.x, wz - loc.coords.z);
          const rx = wx - loc.coords.x;
          const rz = wz - loc.coords.z;
          const inSightCone = rx > -1.2 && rz > -1.2 && dist < 28;
          let h;
          if (inSightCone) {
            h = 1.05 + rng() * 0.55; // Strictly <= 1.60 in front of camera!
          } else if (rx + rz < -8) {
            h = 1.65 + rng() * 1.65; // Up to 3.3 in background
          } else {
            h = 1.20 + rng() * 1.20; // 1.2..2.4 around hero
          }
          allSubVolumes.push({ x: wx, z: wz, w, d, h, seedVal: rng() });
        };

        const pattern = Math.floor(rng() * 3);
        if (pattern === 0) {
          // Dense U-block (6 volumes around inner courtyard)
          pushVol(-2.8, -2.8, 2.8, 2.8);
          pushVol(0.0, -2.85, 2.6, 2.7);
          pushVol(2.8, -2.8, 2.8, 2.8);
          pushVol(-2.9, 0.4, 2.5, 3.3);
          pushVol(2.9, 0.4, 2.5, 3.3);
          pushVol(-2.6, 3.0, 3.1, 2.2);
        } else if (pattern === 1) {
          // Attached L-block + stepped townhouses (5-6 volumes)
          pushVol(-2.75, -2.4, 2.9, 3.6);
          pushVol(-2.75, 1.8, 2.9, 4.2);
          pushVol(0.2, -2.75, 2.9, 2.8);
          pushVol(2.9, -2.75, 2.4, 2.8);
          pushVol(1.9, 1.9, 3.8, 3.6);
        } else {
          // Twin Montreal rowhouses split by alley (6 volumes)
          pushVol(-2.65, -2.7, 3.1, 2.9);
          pushVol(0.6, -2.7, 2.2, 2.9);
          pushVol(3.0, -2.7, 2.3, 2.9);
          pushVol(-2.65, 2.2, 3.1, 3.4);
          pushVol(0.6, 2.2, 2.2, 3.4);
          pushVol(3.0, 2.2, 2.3, 3.4);
        }
      }
    }

    // ~96 micro-streetlamps per neighborhood
    for (let sx = -24; sx <= 24; sx += 12) {
      for (let sz = -24; sz <= 24; sz += 12) {
        allLampPts.push({ x: loc.coords.x + sx + 4.9, z: loc.coords.z + sz + 4.9 });
        allLampPts.push({ x: loc.coords.x + sx - 4.9, z: loc.coords.z + sz - 4.9 });
        if ((Math.abs(sx) + Math.abs(sz)) % 24 === 0) {
          allLampPts.push({ x: loc.coords.x + sx + 4.9, z: loc.coords.z + sz - 4.9 });
        }
      }
    }
  });

  // Render city InstancedMeshes
  const dummy = new THREE.Object3D();
  const slatePalette = [
    new THREE.Color(0x333f54),
    new THREE.Color(0x3e4b64),
    new THREE.Color(0x2d374a),
    new THREE.Color(0x475670)
  ];

  const cityBlocksMesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({
      map: cityFacadeTex.albedo,
      bumpMap: cityFacadeTex.bump, bumpScale: 0.028,
      roughnessMap: cityFacadeTex.roughness,
      roughness: 0.85, metalness: 0.14,
      emissiveMap: cityFacadeTex.emissive,
      emissive: 0xffffff, emissiveIntensity: 0.52
    }),
    allSubVolumes.length
  );
  cityBlocksMesh.castShadow = true;
  cityBlocksMesh.receiveShadow = true;

  const cityParapetsMesh = new THREE.InstancedMesh(
    createHollowParapetGeometry(),
    new THREE.MeshStandardMaterial({ color: 0x3a4558, roughness: 0.62, metalness: 0.25 }),
    allSubVolumes.length
  );

  const cityRoofDetailsMesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({ color: 0x2a3342, roughness: 0.72, metalness: 0.22 }),
    allSubVolumes.length
  );

  const cityContactShadowsMesh = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ map: aoPatchTex, transparent: true, opacity: 0.52, depthWrite: false }),
    allSubVolumes.length
  );

  const rngDecor = createSeededRandom(888);
  let rCount = 0;
  allSubVolumes.forEach((v, idx) => {
    dummy.position.set(v.x, v.h / 2, v.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(v.w, v.h, v.d);
    dummy.updateMatrix();
    cityBlocksMesh.setMatrixAt(idx, dummy.matrix);
    cityBlocksMesh.setColorAt(idx, slatePalette[Math.floor(v.seedVal * slatePalette.length) % slatePalette.length]);

    dummy.position.set(v.x, v.h, v.z);
    dummy.scale.set(v.w + 0.05, 1.0, v.d + 0.05);
    dummy.updateMatrix();
    cityParapetsMesh.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(v.x, 0.015, v.z);
    dummy.rotation.set(-Math.PI / 2, 0, 0);
    dummy.scale.set(v.w + 0.85, v.d + 0.85, 1);
    dummy.updateMatrix();
    cityContactShadowsMesh.setMatrixAt(idx, dummy.matrix);

    if (rngDecor() < 0.65) {
      const rw = v.w * (0.18 + rngDecor() * 0.26);
      const rd = v.d * (0.18 + rngDecor() * 0.26);
      const rh = 0.14 + rngDecor() * 0.26;
      const ox = (rngDecor() - 0.5) * Math.max(0.15, v.w - rw - 0.35);
      const oz = (rngDecor() - 0.5) * Math.max(0.15, v.d - rd - 0.35);
      dummy.position.set(v.x + ox, v.h + rh / 2, v.z + oz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(rw, rh, rd);
      dummy.updateMatrix();
      cityRoofDetailsMesh.setMatrixAt(rCount++, dummy.matrix);
    }
  });
  cityRoofDetailsMesh.count = rCount;
  cityBlocksMesh.instanceMatrix.needsUpdate = true;
  if (cityBlocksMesh.instanceColor) cityBlocksMesh.instanceColor.needsUpdate = true;
  cityParapetsMesh.instanceMatrix.needsUpdate = true;
  cityRoofDetailsMesh.instanceMatrix.needsUpdate = true;
  cityContactShadowsMesh.instanceMatrix.needsUpdate = true;
  mapSceneGroup.add(cityBlocksMesh, cityParapetsMesh, cityRoofDetailsMesh, cityContactShadowsMesh);

  // Park Trees InstancedMeshes
  const trunkMesh = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.055, 0.085, 0.45, 6),
    new THREE.MeshStandardMaterial({ color: 0x261d17, roughness: 0.95 }),
    allParkTrees.length
  );
  const crownMesh = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(0.45, 0),
    new THREE.MeshStandardMaterial({ color: 0x1a3628, roughness: 0.90 }),
    allParkTrees.length
  );
  crownMesh.castShadow = true;
  crownMesh.receiveShadow = true;
  allParkTrees.forEach((tr, idx) => {
    dummy.position.set(tr.x, 0.22 * tr.s, tr.z);
    dummy.rotation.set(0, idx * 0.65, 0);
    dummy.scale.set(tr.s, tr.s, tr.s);
    dummy.updateMatrix();
    trunkMesh.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(tr.x, 0.64 * tr.s, tr.z);
    dummy.scale.set(tr.s * (0.9 + (idx % 3) * 0.12), tr.s * 1.15, tr.s);
    dummy.updateMatrix();
    crownMesh.setMatrixAt(idx, dummy.matrix);
  });
  trunkMesh.instanceMatrix.needsUpdate = true;
  crownMesh.instanceMatrix.needsUpdate = true;
  mapSceneGroup.add(trunkMesh, crownMesh);

  // Micro-Streetlamps InstancedMeshes
  const poleMesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.03, 0.95, 0.03),
    new THREE.MeshStandardMaterial({ color: 0x1b2029, roughness: 0.5, metalness: 0.7 }),
    allLampPts.length
  );
  const bulbMesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.068, 0.068, 0.068),
    new THREE.MeshBasicMaterial({ color: 0xffd88a }),
    allLampPts.length
  );
  const poolMesh = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1.4, 1.4),
    new THREE.MeshBasicMaterial({
      map: radialGlowTex, color: 0xffb84d, transparent: true, opacity: 0.25,
      blending: THREE.AdditiveBlending, depthWrite: false
    }),
    allLampPts.length
  );
  allLampPts.forEach((lp, idx) => {
    dummy.position.set(lp.x, 0.475, lp.z);
    dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
    poleMesh.setMatrixAt(idx, dummy.matrix);
    dummy.position.set(lp.x, 0.96, lp.z); dummy.updateMatrix();
    bulbMesh.setMatrixAt(idx, dummy.matrix);
    dummy.position.set(lp.x, 0.022, lp.z); dummy.rotation.set(-Math.PI / 2, 0, 0); dummy.updateMatrix();
    poolMesh.setMatrixAt(idx, dummy.matrix);
  });
  poleMesh.instanceMatrix.needsUpdate = true;
  bulbMesh.instanceMatrix.needsUpdate = true;
  poolMesh.instanceMatrix.needsUpdate = true;
  mapSceneGroup.add(poleMesh, bulbMesh, poolMesh);

  // --- 5 HERO DIORAMAS (STRICTLY 1 VISIBLE AT A TIME) ---
  const branches = GYM_LOCATIONS.map((loc, idx) => {
    const b = buildUltraRealisticGymDiorama(loc, idx, shared);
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
      const targetY = isActive ? 1.48 + Math.sin(animTime * 1.45) * 0.04 : -0.2;
      b.currentY += (targetY - b.currentY) * Math.min(1, delta * 7.2);
      b.building.position.y = b.currentY;

      // Strict single-gym visibility: hide inactive settled buildings completely
      b.root.visible = isActive || b.currentY > 0.02;
      if (!b.root.visible) return;

      const showHolo = isActive || b.currentY > 0.05;
      b.holoGroup.visible = showHolo;
      if (showHolo) {
        const vh = Math.max(0.01, b.currentY);
        b.veilWalls.scale.y = vh;
        b.veilWalls.position.y = 0.02 + vh * 0.5;
        b.veilUniforms.uTime.value = animTime;
        b.veilUniforms.uOpacity.value = isActive ? 1.0 : Math.max(0, Math.min(1, b.currentY * 0.8));
      }

      b.stemGroup.visible = isActive;
      b.anchorGlow.visible = isActive;
      b.anchorDot.visible = isActive;
      b.pin.visible = false;

      if (isActive) {
        const ax = b.root.position.x;
        const az = b.root.position.z;
        dirLight.position.set(ax + 26, 42, az + 16);
        dirLight.target.position.set(ax, 0, az);
        dirLight.target.updateMatrixWorld();

        rimLight.position.set(ax - 24, 18, az - 26);
        rimLight.target.position.set(ax, 1.5, az);
        rimLight.target.updateMatrixWorld();

        floor1Light.position.set(ax + 0.3, b.currentY + 0.9, az + 0.3);
        floor2Light.position.set(ax - 0.2, b.currentY + 2.45, az + 0.2);
        floor3Light.position.set(ax - 0.6, b.currentY + 3.95, az - 0.5);
        plinthLight.position.set(ax, 0.38, az);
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
