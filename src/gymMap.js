import * as THREE from 'three';

export const GYM_LOCATIONS = [
  {
    id: 'mcgill',
    name: 'MONTRÉAL CENTRE-VILLE (MCGILL)',
    shortTitle: 'Gym Montréal Centre-Ville',
    tag: 'MCGILL • 24/7',
    address: '625 rue Ste-Catherine Ouest',
    badges: ['Ouvert 24/7', 'Zone Platine'],
    distance: '1.2 km',
    rating: '4.9',
    reviews: '1.2k',
    info: '• 1.2 km • Équipements premium • Cours virtuels',
    is247: true,
    hasPlatine: true,
    hasSauna: false,
    hasParking: false,
    coords: [0, 0],
    mapsQuery: '625+Rue+Sainte-Catherine+Ouest,+Montréal,+QC'
  },
  {
    id: 'berri',
    name: 'MONTRÉAL BERRI-UQAM',
    shortTitle: 'Gym Berri-UQAM',
    tag: 'BERRI-UQAM • 24/7',
    address: '1550 boul. de Maisonneuve Est',
    badges: ['Ouvert 24/7', 'Zone Platine'],
    distance: '2.4 km',
    rating: '4.8',
    reviews: '980',
    info: '• 2.4 km • Cages olympiques • Sauna sec',
    is247: true,
    hasPlatine: true,
    hasSauna: true,
    hasParking: false,
    coords: [14, -8],
    mapsQuery: '1550+Boulevard+de+Maisonneuve+Est,+Montréal,+QC'
  },
  {
    id: 'plateau',
    name: 'LE PLATEAU-MONT-ROYAL',
    shortTitle: 'Gym Plateau Mont-Royal',
    tag: 'PLATEAU • 24/7',
    address: '4200 av. du Mont-Royal Est',
    badges: ['Ouvert 24/7', 'Zone Détente'],
    distance: '3.1 km',
    rating: '4.9',
    reviews: '1.4k',
    info: '• 3.1 km • Studio HIIT • Espace récupération',
    is247: true,
    hasPlatine: false,
    hasSauna: true,
    hasParking: false,
    coords: [10, -22],
    mapsQuery: '4200+Avenue+du+Mont-Royal+Est,+Montréal,+QC'
  },
  {
    id: 'atwater',
    name: 'ATWATER / GRIFFINTOWN',
    shortTitle: 'Gym Atwater / Griffintown',
    tag: 'ATWATER • 24/7',
    address: '2450 rue Notre-Dame Ouest',
    badges: ['Ouvert 24/7', 'Zone Platine'],
    distance: '2.8 km',
    rating: '4.8',
    reviews: '860',
    info: '• 2.8 km • Piste de turf • Haltères 150 lb',
    is247: true,
    hasPlatine: true,
    hasSauna: false,
    hasParking: true,
    coords: [-15, 9],
    mapsQuery: '2450+Rue+Notre-Dame+Ouest,+Montréal,+QC'
  },
  {
    id: 'laval',
    name: 'LAVAL (CENTROPOLIS)',
    shortTitle: 'Gym Laval Centropolis',
    tag: 'LAVAL • 24/7',
    address: '2900 av. du Cosmodôme, Laval',
    badges: ['Ouvert 24/7', 'Zone Platine'],
    distance: '14.5 km',
    rating: '4.9',
    reviews: '1.6k',
    info: '• 14.5 km • Stationnement gratuit • Bronzage 7/7',
    is247: true,
    hasPlatine: true,
    hasSauna: true,
    hasParking: true,
    coords: [-18, -24],
    mapsQuery: '2900+Avenue+du+Cosmodôme,+Laval,+QC'
  }
];

function createCityGridTexture() {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Deep obsidian-anthracite ground
  ctx.fillStyle = '#08090c';
  ctx.fillRect(0, 0, size, size);

  // Secondary streets (dark bronze-grey)
  ctx.strokeStyle = '#2a241b';
  ctx.lineWidth = 3;
  const subStep = 64;
  for (let i = 0; i <= size; i += subStep) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  // Major glowing amber/gold avenues
  const majStep = 256;
  const drawAvenues = (stroke, width, alpha = 1) => {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    for (let i = 128; i < size; i += majStep) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, size);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(size, i);
      ctx.stroke();
    }
    // Diagonal boulevard
    ctx.beginPath();
    ctx.moveTo(0, size * 0.25);
    ctx.lineTo(size * 0.75, size);
    ctx.stroke();
    ctx.restore();
  };

  drawAvenues('#ff9d1c', 16, 0.14);
  drawAvenues('#ff9d1c', 8, 0.28);
  drawAvenues('#f5a623', 2.5, 0.92);

  // Lit intersections
  for (let x = 128; x < size; x += majStep) {
    for (let y = 128; y < size; y += majStep) {
      const grad = ctx.createRadialGradient(x, y, 2, x, y, 28);
      grad.addColorStop(0, 'rgba(255, 198, 96, 0.75)');
      grad.addColorStop(0.5, 'rgba(245, 166, 35, 0.18)');
      grad.addColorStop(1, 'rgba(245, 166, 35, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, 28, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function createGlazedFacadeTexture() {
  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#0f1218';
  ctx.fillRect(0, 0, w, h);

  const cols = 6;
  const rows = 10;
  const cellW = w / cols;
  const cellH = h / rows;

  let seed = 777;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c * cellW + 4;
      const y = r * cellH + 5;
      const ww = cellW - 8;
      const wh = cellH - 10;
      const lit = rand();
      if (lit > 0.22) {
        const g = ctx.createLinearGradient(x, y, x, y + wh);
        if (lit > 0.58) {
          g.addColorStop(0, '#ffbe55');
          g.addColorStop(1, '#e69524');
        } else {
          g.addColorStop(0, '#d98a26');
          g.addColorStop(1, '#8c5312');
        }
        ctx.fillStyle = g;
      } else {
        ctx.fillStyle = '#181c24';
      }
      ctx.fillRect(x, y, ww, wh);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createBeamTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 256, 0, 0);
  grad.addColorStop(0.0, 'rgba(255, 198, 92, 0.90)');
  grad.addColorStop(0.25, 'rgba(245, 166, 35, 0.42)');
  grad.addColorStop(0.7, 'rgba(245, 166, 35, 0.10)');
  grad.addColorStop(1.0, 'rgba(245, 166, 35, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createHaloRingTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(128, 128, 22, 128, 128, 126);
  grad.addColorStop(0.0, 'rgba(255, 198, 92, 0.72)');
  grad.addColorStop(0.45, 'rgba(245, 166, 35, 0.30)');
  grad.addColorStop(0.8, 'rgba(245, 166, 35, 0.06)');
  grad.addColorStop(1.0, 'rgba(245, 166, 35, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function easeOutBackLight(t) {
  const c1 = 1.15;
  const c3 = c1 + 1;
  const x = THREE.MathUtils.clamp(t, 0, 1) - 1;
  return 1 + c3 * x * x * x + c1 * x * x;
}

export function buildGymMap(scene) {
  const mapSceneGroup = new THREE.Group();
  mapSceneGroup.name = 'GymMap3D';
  mapSceneGroup.visible = false;

  // Ambient + directional moonlight for crisp 3D city block relief
  const mapHemi = new THREE.HemisphereLight(0x889ab8, 0x161412, 0.65);
  const mapDir = new THREE.DirectionalLight(0xc8d6eb, 0.85);
  mapDir.position.set(-22, 34, 18);
  mapSceneGroup.add(mapHemi, mapDir);

  // 1. Urban 180x180 Ground Plane
  const gridTex = createCityGridTexture();
  const groundMat = new THREE.MeshStandardMaterial({
    map: gridTex,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: gridTex,
    emissiveIntensity: 0.78,
    roughness: 0.78,
    metalness: 0.18
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(180, 180), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = 0;
  mapSceneGroup.add(ground);

  // 2. 280 Surrounding Urban Blocks in a single InstancedMesh (60 FPS)
  const blockCount = 280;
  const blockGeo = new THREE.BoxGeometry(1, 1, 1);
  const blockMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.72,
    metalness: 0.25
  });
  const cityMesh = new THREE.InstancedMesh(blockGeo, blockMat, blockCount);
  const dummy = new THREE.Object3D();
  const palette = [
    new THREE.Color(0x121419),
    new THREE.Color(0x161920),
    new THREE.Color(0x1a1d25),
    new THREE.Color(0x1e2129)
  ];

  let seed = 202614;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  let placed = 0;
  let attempts = 0;
  while (placed < blockCount && attempts < 2000) {
    attempts++;
    const bx = (rand() - 0.5) * 92;
    const bz = (rand() - 0.5) * 92 - 6;

    // Keep clear radius around each of the 5 FORGE.14 branches
    let tooClose = false;
    for (let j = 0; j < GYM_LOCATIONS.length; j++) {
      const [gx, gz] = GYM_LOCATIONS[j].coords;
      if (Math.hypot(bx - gx, bz - gz) < 4.2) {
        tooClose = true;
        break;
      }
    }
    if (tooClose) continue;

    const bw = 1.4 + rand() * 2.8;
    const bd = 1.4 + rand() * 2.8;
    const distCenter = Math.hypot(bx, bz);
    const bh = distCenter > 26 ? 1.2 + rand() * 4.4 : 0.8 + rand() * 2.6;

    dummy.position.set(bx, bh * 0.5, bz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(bw, bh, bd);
    dummy.updateMatrix();
    cityMesh.setMatrixAt(placed, dummy.matrix);
    cityMesh.setColorAt(placed, palette[Math.floor(rand() * palette.length)]);
    placed++;
  }
  cityMesh.count = placed;
  cityMesh.instanceMatrix.needsUpdate = true;
  if (cityMesh.instanceColor) cityMesh.instanceColor.needsUpdate = true;
  mapSceneGroup.add(cityMesh);

  // 3. The 5 FORGE.14 Hero Extruded Branches
  const facadeTex = createGlazedFacadeTexture();
  const beamTex = createBeamTexture();
  const haloTex = createHaloRingTexture();

  const branchEntries = [];
  const pinMeshes = [];

  GYM_LOCATIONS.forEach((loc, idx) => {
    const [gx, gz] = loc.coords;
    const root = new THREE.Group();
    root.position.set(gx, 0, gz);

    // Extruded tower group (scales Y from 0.25 to 1.0)
    const towerGroup = new THREE.Group();
    const towerH = 4.2;
    const towerW = 2.6;
    const towerD = 2.6;

    const towerMat = new THREE.MeshStandardMaterial({
      map: facadeTex,
      emissive: new THREE.Color(0xffb84d),
      emissiveMap: facadeTex,
      emissiveIntensity: 0.9,
      roughness: 0.25,
      metalness: 0.45
    });

    const towerBody = new THREE.Mesh(
      new THREE.BoxGeometry(towerW, towerH, towerD),
      towerMat
    );
    towerBody.position.y = towerH * 0.5;
    towerGroup.add(towerBody);

    // Ground podium
    const podiumMat = new THREE.MeshStandardMaterial({
      color: 0x181b22,
      emissive: new THREE.Color(0xf5a623),
      emissiveIntensity: 0.25,
      roughness: 0.4,
      metalness: 0.5
    });
    const podium = new THREE.Mesh(new THREE.BoxGeometry(towerW + 0.5, 0.45, towerD + 0.5), podiumMat);
    podium.position.y = 0.225;
    towerGroup.add(podium);

    // Rooftop parapet + glowing golden core
    const parapet = new THREE.Mesh(
      new THREE.BoxGeometry(towerW + 0.16, 0.18, towerD + 0.16),
      new THREE.MeshStandardMaterial({ color: 0x121419, roughness: 0.6, metalness: 0.5 })
    );
    parapet.position.y = towerH + 0.09;
    towerGroup.add(parapet);

    const roofCoreMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, 1.25, 0.42) });
    const roofCore = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.12, 1.1), roofCoreMat);
    roofCore.position.y = towerH + 0.18;
    towerGroup.add(roofCore);

    root.add(towerGroup);

    // Vertical Light Beam
    const beamMat = new THREE.MeshBasicMaterial({
      map: beamTex,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.42, 11.0, 16, 1, true), beamMat);
    beam.position.y = towerH + 5.5;
    root.add(beam);

    // Local amber PointLight illuminating neighboring blocks
    const localLight = new THREE.PointLight(0xffa838, 12.0, 16.0, 1.5);
    localLight.position.set(0, 3.2, 0);
    root.add(localLight);

    // Ground amber halo
    const haloMat = new THREE.MeshBasicMaterial({
      map: haloTex,
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 7.2), haloMat);
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = 0.03;
    root.add(halo);

    // Clickable Pin Marker for inactive branches
    const pinGroup = new THREE.Group();
    pinGroup.position.set(0, 2.2, 0);
    const pinRing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.55, 0.14, 20),
      new THREE.MeshStandardMaterial({ color: 0x151820, roughness: 0.4, metalness: 0.6 })
    );
    pinRing.rotation.x = Math.PI / 2;
    const pinDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 14, 12),
      new THREE.MeshBasicMaterial({ color: 0xf5a623 })
    );
    pinRing.userData.branchIndex = idx;
    pinDot.userData.branchIndex = idx;
    pinGroup.add(pinRing, pinDot);
    pinMeshes.push(pinRing, pinDot);
    root.add(pinGroup);

    mapSceneGroup.add(root);
    branchEntries.push({
      loc,
      root,
      towerGroup,
      towerH,
      towerMat,
      beamMat,
      beam,
      localLight,
      haloMat,
      pinGroup,
      curScaleY: idx === 0 ? 1.0 : 0.26,
      animProgress: idx === 0 ? 1.0 : 0.0
    });
  });

  scene.add(mapSceneGroup);

  function setVisible(visible) {
    mapSceneGroup.visible = Boolean(visible);
  }

  function update(delta, activeIndex = 0) {
    if (!mapSceneGroup.visible) return;
    const k = Math.min(1, delta * 5.2);

    for (let i = 0; i < branchEntries.length; i++) {
      const b = branchEntries[i];
      const isActive = i === activeIndex;

      if (isActive) {
        b.animProgress = Math.min(1, b.animProgress + delta * 1.9);
        const eased = easeOutBackLight(b.animProgress);
        b.curScaleY = 0.26 + (1.0 - 0.26) * eased;
      } else {
        b.animProgress = Math.max(0, b.animProgress - delta * 2.4);
        b.curScaleY += (0.26 - b.curScaleY) * k;
      }

      b.towerGroup.scale.y = Math.max(0.24, b.curScaleY);
      b.towerMat.emissiveIntensity += ((isActive ? 1.05 : 0.22) - b.towerMat.emissiveIntensity) * k;
      b.beamMat.opacity += ((isActive ? 0.85 : 0.0) - b.beamMat.opacity) * k;
      b.beam.visible = b.beamMat.opacity > 0.01;
      b.localLight.intensity += ((isActive ? 12.0 : 0.0) - b.localLight.intensity) * k;
      b.haloMat.opacity += ((isActive ? 0.78 : 0.14) - b.haloMat.opacity) * k;
      b.pinGroup.visible = !isActive;
    }
  }

  function getActiveTopWorldPos(activeIndex = 0, outVec = new THREE.Vector3()) {
    const b = branchEntries[activeIndex] || branchEntries[0];
    outVec.set(b.loc.coords[0], b.towerH * b.curScaleY + 0.25, b.loc.coords[1]);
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
