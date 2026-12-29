import * as THREE from 'three';

export const GYM_LOCATIONS = [
  {
    id: 'plateau',
    name: 'Gym Plateau Mont-Royal',
    tag: 'PLATEAU MONT-ROYAL • 24/7',
    status: 'OUVERT',
    rating: '4.9 (1.2k)',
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
    distance: '0.9 km',
    summary: '24/7 • 0.9 km • Équipements premium • ★ 4.8 (1 920 avis)',
    address: '625 rue Ste-Catherine Ouest, Montréal',
    mapsQuery: '625+Rue+Sainte-Catherine+Ouest,+Montréal,+QC',
    is247: true,
    hasPlatine: true,
    activites: ['Musculation', 'Cardio', 'Cours virtuels'],
    coords: { x: -16, z: 12 }
  },
  {
    id: 'berri',
    name: 'Gym Berri-UQAM',
    tag: 'BERRI-UQAM • 24/7',
    status: 'OUVERT',
    rating: '4.7 (980)',
    distance: '2.4 km',
    summary: '24/7 • 2.4 km • Cages olympiques & Sauna • ★ 4.7 (980 avis)',
    address: '1550 boul. de Maisonneuve Est, Montréal',
    mapsQuery: '1550+Boulevard+de+Maisonneuve+Est,+Montréal,+QC',
    is247: true,
    hasPlatine: true,
    activites: ['Musculation', 'Sauna', 'Haltérophilie'],
    coords: { x: 16, z: -10 }
  },
  {
    id: 'atwater',
    name: 'Gym Atwater / Griffintown',
    tag: 'ATWATER • 24/7',
    status: 'OUVERT',
    rating: '4.9 (840)',
    distance: '2.8 km',
    summary: '24/7 • 2.8 km • Piste de turf & Haltères • ★ 4.9 (840 avis)',
    address: '2450 rue Notre-Dame Ouest, Montréal',
    mapsQuery: '2450+Rue+Notre-Dame+Ouest,+Montréal,+QC',
    is247: true,
    hasPlatine: true,
    activites: ['Musculation', 'Turf', 'Parking'],
    coords: { x: -14, z: -18 }
  },
  {
    id: 'laval',
    name: 'Gym Laval (Centropolis)',
    tag: 'LAVAL • 24/7',
    status: 'OUVERT',
    rating: '4.8 (1.4k)',
    distance: '14.5 km',
    summary: '24/7 • 14.5 km • Zone Platine & Parking • ★ 4.8 (1 410 avis)',
    address: '2900 av. du Cosmodôme, Laval',
    mapsQuery: '2900+Avenue+du+Cosmodôme,+Laval,+QC',
    is247: true,
    hasPlatine: true,
    activites: ['Musculation', 'Cardio', 'Parking'],
    coords: { x: 18, z: 16 }
  }
];

function createUrbanGroundTextures() {
  const size = 2048;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d');

  const emissiveCanvas = document.createElement('canvas');
  emissiveCanvas.width = size;
  emissiveCanvas.height = size;
  const ectx = emissiveCanvas.getContext('2d');

  // Night slate ground (#101319)
  ctx.fillStyle = '#101319';
  ctx.fillRect(0, 0, size, size);
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, size, size);

  const step = 128;
  // Urban parks (dark forest green #15231d with curved paths #24352d)
  const parkBlocks = [
    [3, 2], [4, 2], [11, 3], [12, 3], [2, 11], [10, 12], [11, 12]
  ];
  for (const [bx, by] of parkBlocks) {
    const px = bx * step + 10;
    const py = by * step + 10;
    const pw = step - 20;
    const ph = step - 20;
    ctx.fillStyle = '#15231d';
    ctx.fillRect(px, py, pw, ph);
    ctx.strokeStyle = '#24352d';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(px + 8, py + ph * 0.25);
    ctx.quadraticCurveTo(px + pw * 0.5, py + ph * 0.65, px + pw - 8, py + ph * 0.3);
    ctx.stroke();
  }

  // Dark roadbeds (#0b0d12)
  ctx.fillStyle = '#0b0d12';
  for (let i = 0; i <= size; i += step) {
    const isMain = (i / step) % 3 === 0;
    const w = isMain ? 22 : 14;
    ctx.fillRect(i - w / 2, 0, w, size);
    ctx.fillRect(0, i - w / 2, size, w);
  }

  // Crisp thin amber/gold road edge lines
  const drawRoadLine = (x1, y1, x2, y2, alpha, width) => {
    ctx.strokeStyle = `rgba(245, 166, 35, ${alpha})`;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ectx.strokeStyle = `rgba(245, 166, 35, ${alpha * 0.85})`;
    ectx.lineWidth = width;
    ectx.beginPath();
    ectx.moveTo(x1, y1);
    ectx.lineTo(x2, y2);
    ectx.stroke();
  };

  for (let i = 0; i <= size; i += step) {
    const isMain = (i / step) % 3 === 0;
    const halfW = isMain ? 11 : 7;
    const alpha = isMain ? 0.62 : 0.28;
    const lw = isMain ? 1.8 : 1.0;
    drawRoadLine(i - halfW, 0, i - halfW, size, alpha, lw);
    drawRoadLine(i + halfW, 0, i + halfW, size, alpha, lw);
    drawRoadLine(0, i - halfW, size, i - halfW, alpha, lw);
    drawRoadLine(0, i + halfW, size, i + halfW, alpha, lw);
  }

  // Subtle intersection crosswalks on main avenues
  ctx.fillStyle = 'rgba(245, 185, 85, 0.22)';
  ectx.fillStyle = 'rgba(245, 185, 85, 0.18)';
  for (let x = 0; x <= size; x += step * 3) {
    for (let y = 0; y <= size; y += step * 3) {
      ctx.fillRect(x - 6, y - 6, 12, 12);
      ectx.fillRect(x - 6, y - 6, 12, 12);
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;

  const emissiveMap = new THREE.CanvasTexture(emissiveCanvas);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.anisotropy = 8;

  return { map, emissiveMap };
}

function createFacadeWindowTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1d222c';
  ctx.fillRect(0, 0, 256, 512);

  for (let y = 12; y < 500; y += 22) {
    for (let x = 10; x < 246; x += 18) {
      const r = Math.random();
      if (r < 0.045) {
        ctx.fillStyle = 'rgba(255, 195, 105, 0.55)';
      } else if (r < 0.35) {
        ctx.fillStyle = '#28303d';
      } else {
        ctx.fillStyle = '#141820';
      }
      ctx.fillRect(x, y, 10, 14);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createSolarPanelTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#162232';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = 'rgba(180, 205, 235, 0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 128; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 128);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(128, i);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createHoloPrismTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 256;
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 256, 0, 0);
  grad.addColorStop(0.0, 'rgba(255, 210, 122, 0.92)');
  grad.addColorStop(0.18, 'rgba(245, 166, 35, 0.42)');
  grad.addColorStop(0.65, 'rgba(245, 166, 35, 0.12)');
  grad.addColorStop(1.0, 'rgba(245, 166, 35, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createStemTexture() {
  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 256;
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 256, 0, 0);
  grad.addColorStop(0.0, 'rgba(255, 225, 165, 1.0)');
  grad.addColorStop(0.75, 'rgba(255, 200, 110, 0.85)');
  grad.addColorStop(1.0, 'rgba(255, 235, 195, 0.25)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 16, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRooftopSignTexture(label) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#15181f';
  ctx.fillRect(0, 0, 256, 64);
  ctx.font = '800 34px Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = '#ffaa33';
  ctx.shadowBlur = 12;
  ctx.fillStyle = '#ffcb6b';
  ctx.fillText(label, 128, 34);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createHeroGymDiorama(gymData, index, shared) {
  const root = new THREE.Group();
  root.position.set(gymData.coords.x, 0, gymData.coords.z);

  // Holographic ground base (stays at y = 0.03)
  const holoGroup = new THREE.Group();
  const frameMat = new THREE.MeshBasicMaterial({
    color: 0xffd27a,
    transparent: true,
    opacity: 0.95
  });

  const makeRectFrame = (size, thickness) => {
    const g = new THREE.Group();
    const h = size / 2;
    const barGeoH = new THREE.PlaneGeometry(size, thickness);
    const barGeoV = new THREE.PlaneGeometry(thickness, size);
    const n = new THREE.Mesh(barGeoH, frameMat);
    n.rotation.x = -Math.PI / 2;
    n.position.set(0, 0.03, -h);
    const s = n.clone();
    s.position.set(0, 0.03, h);
    const w = new THREE.Mesh(barGeoV, frameMat);
    w.rotation.x = -Math.PI / 2;
    w.position.set(-h, 0.03, 0);
    const e = w.clone();
    e.position.set(h, 0.03, 0);
    g.add(n, s, w, e);
    return g;
  };
  holoGroup.add(makeRectFrame(7.2, 0.09));
  holoGroup.add(makeRectFrame(6.4, 0.05));

  // 4-wall vertical holographic prism
  const prismMat = new THREE.MeshBasicMaterial({
    map: shared.holoPrismTex,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const wallGeo = new THREE.PlaneGeometry(7.2, 0.85);
  const pN = new THREE.Mesh(wallGeo, prismMat);
  pN.position.set(0, 0.45, -3.6);
  const pS = new THREE.Mesh(wallGeo, prismMat);
  pS.position.set(0, 0.45, 3.6);
  const pW = new THREE.Mesh(wallGeo, prismMat);
  pW.rotation.y = Math.PI / 2;
  pW.position.set(-3.6, 0.45, 0);
  const pE = new THREE.Mesh(wallGeo, prismMat);
  pE.rotation.y = Math.PI / 2;
  pE.position.set(3.6, 0.45, 0);
  holoGroup.add(pN, pS, pW, pE);

  const groundGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(8.6, 8.6),
    new THREE.MeshBasicMaterial({
      color: 0xffaa33,
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  groundGlow.rotation.x = -Math.PI / 2;
  groundGlow.position.y = 0.02;
  holoGroup.add(groundGlow);
  root.add(holoGroup);

  // Levitating building group
  const building = new THREE.Group();
  root.add(building);

  // Concrete plinth (7.4 x 0.24 x 7.4)
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(7.4, 0.24, 7.4),
    new THREE.MeshStandardMaterial({ color: 0x2d323b, roughness: 0.78, metalness: 0.12 })
  );
  plinth.position.y = 0.03;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  building.add(plinth);

  const frameDarkMat = new THREE.MeshStandardMaterial({
    color: 0x1a1e25,
    roughness: 0.45,
    metalness: 0.65
  });
  const floorWoodMat = new THREE.MeshStandardMaterial({
    color: 0x5c4938,
    roughness: 0.72,
    metalness: 0.08
  });
  const backWallMat = new THREE.MeshStandardMaterial({
    color: 0x2a231e,
    roughness: 0.85,
    metalness: 0.1
  });
  const ledMat = new THREE.MeshStandardMaterial({
    color: 0xffe0a3,
    emissive: 0xffcf77,
    emissiveIntensity: 1.5,
    roughness: 0.3
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xdce8ff,
    transparent: true,
    opacity: 0.16,
    roughness: 0.1,
    metalness: 0.2,
    depthWrite: false,
    side: THREE.DoubleSide
  });

  // 3 floor slabs + roof slab
  const slabYs = [0.15, 1.55, 2.95, 4.35];
  slabYs.forEach((y, idx) => {
    const isMezz = idx === 2;
    const slab = new THREE.Mesh(
      new THREE.BoxGeometry(6.2, 0.14, 6.2),
      idx === 3 ? frameDarkMat : floorWoodMat
    );
    slab.position.y = y;
    slab.castShadow = true;
    slab.receiveShadow = true;
    building.add(slab);

    if (idx < 3) {
      // Warm linear LED strip under ceiling
      const led = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.04, 0.12), ledMat);
      led.position.set(0, y + 1.24, 0);
      building.add(led);
      const led2 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 4.8), ledMat);
      led2.position.set(0, y + 1.24, 0);
      building.add(led2);
    }
    if (isMezz) {
      // Gold handrail accent on front-corner mezzanine
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 0.04, 0.04),
        new THREE.MeshStandardMaterial({ color: 0xffc864, emissive: 0xd98a2b, emissiveIntensity: 0.5, metalness: 0.8 })
      );
      rail.position.set(1.6, y + 0.42, 2.95);
      building.add(rail);
    }
  });

  // Corner & intermediate pillars
  const pillarGeo = new THREE.BoxGeometry(0.22, 4.25, 0.22);
  const corners = [
    [-3.0, -3.0], [3.0, -3.0], [-3.0, 3.0], [3.0, 3.0],
    [0, 3.0], [3.0, 0], [-3.0, 0], [0, -3.0]
  ];
  for (const [cx, cz] of corners) {
    const p = new THREE.Mesh(pillarGeo, frameDarkMat);
    p.position.set(cx, 2.25, cz);
    p.castShadow = true;
    building.add(p);
  }

  // Partial warm back walls (back-left & back-right)
  const backW1 = new THREE.Mesh(new THREE.BoxGeometry(6.0, 4.1, 0.14), backWallMat);
  backW1.position.set(0, 2.2, -3.0);
  building.add(backW1);
  const backW2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 4.1, 6.0), backWallMat);
  backW2.position.set(-3.0, 2.2, 0);
  building.add(backW2);

  // Transparent curtain-wall glass on front-facing facades (+Z and +X)
  const glassFront = new THREE.Mesh(new THREE.PlaneGeometry(6.0, 4.15), glassMat);
  glassFront.position.set(0, 2.25, 3.02);
  building.add(glassFront);
  const glassRight = new THREE.Mesh(new THREE.PlaneGeometry(6.0, 4.15), glassMat);
  glassRight.rotation.y = Math.PI / 2;
  glassRight.position.set(3.02, 2.25, 0);
  building.add(glassRight);

  // Ground-floor double glass entrance + lit canopy
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.08, 0.65), frameDarkMat);
  canopy.position.set(0, 1.32, 3.3);
  building.add(canopy);
  const canopyLed = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.03, 0.08), ledMat);
  canopyLed.position.set(0, 1.27, 3.55);
  building.add(canopyLed);

  // --- 3-STORY FURNISHED INTERIOR ---
  const equipDarkMat = new THREE.MeshStandardMaterial({ color: 0x181b22, roughness: 0.5, metalness: 0.6 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xd0d7e2, roughness: 0.2, metalness: 0.9 });
  const screenCyanMat = new THREE.MeshBasicMaterial({ color: 0x6ce5ff });

  // Floor 1 (y = 0.22): 5 treadmills + reception desk
  for (let i = 0; i < 5; i++) {
    const tm = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.9), equipDarkMat);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.52, 0.08), equipDarkMat);
    post.position.set(0, 0.28, 0.36);
    const consoleMesh = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.06), screenCyanMat);
    consoleMesh.position.set(0, 0.54, 0.34);
    tm.add(base, post, consoleMesh);
    tm.position.set(-1.8 + i * 0.85, 0.26, 1.7);
    building.add(tm);
  }
  const desk = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.55, 0.5), equipDarkMat);
  desk.position.set(-1.5, 0.5, -1.9);
  building.add(desk);

  // Floor 2 (y = 1.62): 2 squat racks + dumbbell rack + benches + cable crossover
  for (let i = 0; i < 2; i++) {
    const rack = new THREE.Group();
    const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.0, 0.07), equipDarkMat);
    p1.position.set(-0.4, 0.5, 0);
    const p2 = p1.clone();
    p2.position.set(0.4, 0.5, 0);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.15, 8), chromeMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 0.65, 0);
    rack.add(p1, p2, bar);
    rack.position.set(-1.6 + i * 1.4, 1.62, 1.6);
    building.add(rack);
  }
  // Dumbbell rack + amber mirror wall
  const dbRack = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.42, 0.4), equipDarkMat);
  dbRack.position.set(1.3, 1.83, -2.2);
  building.add(dbRack);
  const mirrorGlow = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.85), ledMat);
  mirrorGlow.position.set(1.3, 2.25, -2.85);
  building.add(mirrorGlow);
  // Benches
  for (let i = 0; i < 3; i++) {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.78), equipDarkMat);
    bench.position.set(0.6 + i * 0.75, 1.73, 0.8);
    building.add(bench);
  }

  // Floor 3 (y = 3.02): Mezzanine cardio + kettlebell rack
  for (let i = 0; i < 4; i++) {
    const elip = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.58, 0.72), equipDarkMat);
    elip.position.set(-1.6 + i * 0.9, 3.31, 1.4);
    building.add(elip);
  }

  // --- DETAILED ROOFTOP TERRACE (y = 4.42) ---
  // Perimeter parapet
  const paraH = 0.34;
  const paraN = new THREE.Mesh(new THREE.BoxGeometry(6.2, paraH, 0.14), frameDarkMat);
  paraN.position.set(0, 4.55, -3.03);
  const paraS = paraN.clone();
  paraS.position.set(0, 4.55, 3.03);
  const paraW = new THREE.Mesh(new THREE.BoxGeometry(0.14, paraH, 6.2), frameDarkMat);
  paraW.position.set(-3.03, 4.55, 0);
  const paraE = paraW.clone();
  paraE.position.set(3.03, 4.55, 0);
  building.add(paraN, paraS, paraW, paraE);

  // 3D glowing rooftop sign ("FORGE.14")
  const signTex = createRooftopSignTexture('FORGE.14');
  const signMesh = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 0.48, 0.12),
    [
      frameDarkMat, frameDarkMat, frameDarkMat, frameDarkMat,
      new THREE.MeshBasicMaterial({ map: signTex }),
      frameDarkMat
    ]
  );
  signMesh.position.set(-1.4, 4.92, 3.02);
  building.add(signMesh);

  // Solar panels (2 rows of 4)
  const solarMat = new THREE.MeshStandardMaterial({
    map: shared.solarTex,
    roughness: 0.25,
    metalness: 0.6
  });
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 4; c++) {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.04, 0.85), solarMat);
      panel.rotation.x = 0.32;
      panel.position.set(-2.2 + c * 0.68, 4.58, -1.6 + r * 1.1);
      building.add(panel);
    }
  }

  // Skylight
  const skylight = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.16, 1.1),
    new THREE.MeshStandardMaterial({ color: 0x222c3a, emissive: 0xffb84d, emissiveIntensity: 0.35, roughness: 0.15 })
  );
  skylight.position.set(0.6, 4.46, 0.2);
  building.add(skylight);

  // Technical penthouse + 2 HVAC units
  const penthouse = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.68, 1.3), frameDarkMat);
  penthouse.position.set(2.0, 4.72, -2.0);
  building.add(penthouse);
  for (let i = 0; i < 2; i++) {
    const hvac = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.38, 0.55),
      new THREE.MeshStandardMaterial({ color: 0x4b5362, roughness: 0.6, metalness: 0.4 })
    );
    hvac.position.set(0.4 + i * 0.72, 4.6, -2.1);
    building.add(hvac);
  }

  // Lounge corner (2 round tables + greenery planters)
  const bushMat = new THREE.MeshStandardMaterial({ color: 0x1d3326, roughness: 0.9 });
  for (let i = 0; i < 2; i++) {
    const table = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.05, 12), frameDarkMat);
    table.position.set(1.8, 4.62, 1.2 + i * 0.95);
    building.add(table);
    const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), bushMat);
    bush.position.set(2.55, 4.64, 0.8 + i * 1.4);
    building.add(bush);
  }

  // Small golden roof disc + ultra-thin vertical light stem
  const roofDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.18, 0.04, 20),
    new THREE.MeshBasicMaterial({ color: 0xffd27a })
  );
  roofDisc.position.set(0, 4.44, 0);
  building.add(roofDisc);

  const stemMat = new THREE.MeshBasicMaterial({
    map: shared.stemTex,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 3.2, 8, 1, true), stemMat);
  stem.position.set(0, 4.44 + 1.6, 0);
  building.add(stem);

  // Clickable pin for inactive branches
  const pin = new THREE.Mesh(
    new THREE.SphereGeometry(0.45, 16, 16),
    new THREE.MeshBasicMaterial({ color: 0xf5a623, transparent: true, opacity: 0.9 })
  );
  pin.position.set(0, 5.2, 0);
  pin.userData.branchIndex = index;
  building.add(pin);

  return {
    root,
    building,
    holoGroup,
    prismMat,
    frameMat,
    stem,
    stemMat,
    pin,
    ledMat,
    currentY: index === 0 ? 0.85 : 0.0
  };
}

export function buildGymMap(scene) {
  const mapSceneGroup = new THREE.Group();
  mapSceneGroup.visible = false;
  scene.add(mapSceneGroup);

  // Dedicated bi-tone architectural lighting (active only in Gyms mode)
  const hemiLight = new THREE.HemisphereLight(0x4b5c78, 0x161412, 0.85);
  mapSceneGroup.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0x9fb8db, 1.15);
  dirLight.position.set(-28, 42, 22);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.set(1024, 1024);
  dirLight.shadow.camera.near = 5;
  dirLight.shadow.camera.far = 110;
  const d = 38;
  dirLight.shadow.camera.left = -d;
  dirLight.shadow.camera.right = d;
  dirLight.shadow.camera.top = d;
  dirLight.shadow.camera.bottom = -d;
  mapSceneGroup.add(dirLight);

  const activeCoreLight = new THREE.PointLight(0xffb84d, 3.8, 22, 1.6);
  mapSceneGroup.add(activeCoreLight);

  const activePlinthLight = new THREE.PointLight(0xffaa33, 2.2, 12, 1.8);
  mapSceneGroup.add(activePlinthLight);

  // Urban ground (160x160)
  const { map: groundMap, emissiveMap: groundEmissive } = createUrbanGroundTextures();
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(160, 160),
    new THREE.MeshStandardMaterial({
      map: groundMap,
      emissiveMap: groundEmissive,
      emissive: 0xffffff,
      emissiveIntensity: 0.9,
      roughness: 0.86,
      metalness: 0.1
    })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  mapSceneGroup.add(ground);

  // Dense isometric surrounding city (InstancedMesh)
  const facadeTex = createFacadeWindowTexture();
  const cityMat = new THREE.MeshStandardMaterial({
    map: facadeTex,
    roughness: 0.78,
    metalness: 0.15
  });
  const maxBuildings = 420;
  const cityMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), cityMat, maxBuildings);
  cityMesh.castShadow = true;
  cityMesh.receiveShadow = true;

  const roofDetailMat = new THREE.MeshStandardMaterial({
    color: 0x262c38,
    roughness: 0.7,
    metalness: 0.25
  });
  const roofDetailMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), roofDetailMat, maxBuildings);

  const dummy = new THREE.Object3D();
  const palette = [
    new THREE.Color(0x1c212b),
    new THREE.Color(0x222834),
    new THREE.Color(0x272e3b),
    new THREE.Color(0x181d26)
  ];

  let count = 0;
  for (let gx = -56; gx <= 56 && count < maxBuildings; gx += 6.5) {
    for (let gz = -56; gz <= 56 && count < maxBuildings; gz += 6.5) {
      // Keep clear around the 5 hero branches
      let tooClose = false;
      for (const loc of GYM_LOCATIONS) {
        const dist = Math.hypot(gx - loc.coords.x, gz - loc.coords.z);
        if (dist < 7.6) {
          tooClose = true;
          break;
        }
      }
      if (tooClose) continue;
      if (Math.random() < 0.14) continue; // occasional courtyard / park gap

      const w = 2.6 + Math.random() * 2.4;
      const depth = 2.6 + Math.random() * 2.4;
      const distCenter = Math.hypot(gx, gz);
      const h = distCenter > 32 ? 1.4 + Math.random() * 2.8 : 1.0 + Math.random() * 1.9;

      dummy.position.set(gx + (Math.random() - 0.5) * 1.2, h / 2, gz + (Math.random() - 0.5) * 1.2);
      dummy.scale.set(w, h, depth);
      dummy.updateMatrix();
      cityMesh.setMatrixAt(count, dummy.matrix);
      cityMesh.setColorAt(count, palette[count % palette.length]);

      // Roof detail (HVAC / parapet block)
      dummy.position.y = h + 0.18;
      dummy.scale.set(w * 0.48, 0.36, depth * 0.48);
      dummy.updateMatrix();
      roofDetailMesh.setMatrixAt(count, dummy.matrix);

      count++;
    }
  }
  cityMesh.count = count;
  roofDetailMesh.count = count;
  cityMesh.instanceMatrix.needsUpdate = true;
  if (cityMesh.instanceColor) cityMesh.instanceColor.needsUpdate = true;
  roofDetailMesh.instanceMatrix.needsUpdate = true;
  mapSceneGroup.add(cityMesh, roofDetailMesh);

  // Micro-streetlights along avenues
  const streetPts = [];
  for (let i = -48; i <= 48; i += 12) {
    for (let j = -48; j <= 48; j += 12) {
      streetPts.push(i, 0.18, j);
    }
  }
  const ptGeo = new THREE.BufferGeometry();
  ptGeo.setAttribute('position', new THREE.Float32BufferAttribute(streetPts, 3));
  const streetLights = new THREE.Points(
    ptGeo,
    new THREE.PointsMaterial({ color: 0xffc864, size: 0.28, transparent: true, opacity: 0.75 })
  );
  mapSceneGroup.add(streetLights);

  // 5 Hero Gym Dioramas
  const shared = {
    solarTex: createSolarPanelTexture(),
    holoPrismTex: createHoloPrismTexture(),
    stemTex: createStemTexture()
  };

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
      const targetY = isActive ? 0.85 + Math.sin(animTime * 1.8) * 0.06 : 0.0;
      b.currentY += (targetY - b.currentY) * Math.min(1, delta * 7.5);
      b.building.position.y = b.currentY;

      b.holoGroup.visible = isActive || b.currentY > 0.08;
      b.prismMat.opacity = isActive ? 0.78 : Math.max(0, b.currentY * 0.6);
      b.stem.visible = isActive;
      b.pin.visible = !isActive;
      b.ledMat.emissiveIntensity = isActive ? 1.55 : 0.45;

      if (isActive) {
        activeCoreLight.position.set(b.root.position.x, b.currentY + 2.2, b.root.position.z);
        activePlinthLight.position.set(b.root.position.x, 0.35, b.root.position.z);
      }
    });
  }

  function getActiveTopWorldPos(activeBranchIndex, outVec) {
    const b = branches[activeBranchIndex] || branches[0];
    outVec.set(b.root.position.x, b.currentY + 4.44 + 3.2, b.root.position.z);
    return outVec;
  }

  return {
    group: mapSceneGroup,
    locations: GYM_LOCATIONS,
    pinMeshes,
    setVisible,
    update,
    getActiveTopWorldPos
  };
}
