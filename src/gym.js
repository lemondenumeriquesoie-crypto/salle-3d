import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';

function easeOutCubic(t) {
  const c = THREE.MathUtils.clamp(t, 0, 1);
  return 1 - Math.pow(1 - c, 3);
}

function makeBrickMat(baseTextures, repeatX, repeatY) {
  const map = baseTextures.map.clone();
  const roughnessMap = baseTextures.roughnessMap.clone();
  const normalMap = baseTextures.normalMap.clone();
  map.repeat.set(repeatX, repeatY);
  roughnessMap.repeat.set(repeatX, repeatY);
  normalMap.repeat.set(repeatX, repeatY);
  map.needsUpdate = true;
  roughnessMap.needsUpdate = true;
  normalMap.needsUpdate = true;

  return new THREE.MeshStandardMaterial({
    map,
    roughnessMap,
    normalMap,
    normalScale: new THREE.Vector2(1.15, 1.15),
    roughness: 0.90,
    metalness: 0.04,
    color: new THREE.Color(0xd4d0cc)
  });
}

export function buildGymArchitecture(scene, textures, isMobile = false) {
  const group = new THREE.Group();
  group.name = 'GymArchitecture';

  const wallsGroup = new THREE.Group();
  const structureGroup = new THREE.Group();
  const ledHousingGroup = new THREE.Group();
  const ledEmitGroup = new THREE.Group();
  group.add(wallsGroup, structureGroup, ledHousingGroup, ledEmitGroup);

  const W = 10.6;
  const H = 5.4;
  const zBack = -18.5;
  const zFront = 9.5;
  const L = zFront - zBack; // 28.0
  const zCenter = (zBack + zFront) * 0.5; // -4.5

  // World brick scale: ~1.44m wide x 1.20m high per texture repeat (6x16 bricks)
  const brickTileW = 1.44;
  const brickTileH = 1.20;

  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x16191f,
    roughness: 0.42,
    metalness: 0.78
  });

  const windowSillMat = new THREE.MeshStandardMaterial({
    color: 0x1d2128,
    roughness: 0.46,
    metalness: 0.65
  });

  const ductMat = new THREE.MeshStandardMaterial({
    color: 0x262b33,
    roughness: 0.36,
    metalness: 0.78
  });

  const ceilingWoodMap = textures.wood.map.clone();
  const ceilingWoodRough = textures.wood.roughnessMap.clone();
  const ceilingWoodNorm = textures.wood.normalMap.clone();
  ceilingWoodMap.repeat.set(3.0, 5.5);
  ceilingWoodRough.repeat.set(3.0, 5.5);
  ceilingWoodNorm.repeat.set(3.0, 5.5);
  ceilingWoodMap.needsUpdate = true;
  ceilingWoodRough.needsUpdate = true;
  ceilingWoodNorm.needsUpdate = true;

  const ceilingWoodMat = new THREE.MeshStandardMaterial({
    map: ceilingWoodMap,
    roughnessMap: ceilingWoodRough,
    normalMap: ceilingWoodNorm,
    normalScale: new THREE.Vector2(1.0, 1.0),
    roughness: 0.72,
    metalness: 0.04,
    color: new THREE.Color(0xb8a898)
  });

  const windowGlassMat = new THREE.MeshBasicMaterial({
    map: textures.windowGlass,
    color: new THREE.Color(1.45, 1.58, 1.78)
  });

  const ceilingLedMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(2.25, 1.92, 1.42)
  });
  const spotLensMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(2.4, 2.15, 1.72)
  });
  const mirrorBacklightMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(1.95, 1.38, 0.72)
  });
  const neonSignMat = new THREE.MeshBasicMaterial({
    map: textures.neonSign,
    transparent: true,
    depthWrite: false,
    color: new THREE.Color(1.65, 1.35, 0.92)
  });
  const neonHaloMat = new THREE.MeshBasicMaterial({
    map: textures.sprites.dustTex,
    color: new THREE.Color(0xff9a38),
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });

  // --- 1. RIGHT WALL (full dark brick + steel pilasters) ---
  const rightWallMat = makeBrickMat(textures.brick, L / brickTileW, H / brickTileH);
  const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(L, H), rightWallMat);
  rightWall.position.set(W / 2, H / 2, zCenter);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.receiveShadow = true;
  wallsGroup.add(rightWall);

  // --- 2. BACK & FRONT WALLS (dark brick) ---
  const endWallMat = makeBrickMat(textures.brick, W / brickTileW, H / brickTileH);
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(W, H), endWallMat);
  backWall.position.set(0, H / 2, zBack);
  backWall.receiveShadow = true;
  wallsGroup.add(backWall);

  const frontWall = new THREE.Mesh(new THREE.PlaneGeometry(W, H), endWallMat);
  frontWall.position.set(0, H / 2, zFront);
  frontWall.rotation.y = Math.PI;
  wallsGroup.add(frontWall);

  // --- 3. LEFT WALL (recessed multi-pane industrial factory windows) ---
  const winZs = [3.0, -0.8, -4.6, -8.4, -12.2];
  const winW = 2.45;
  const winBot = 0.85;
  const winTop = 4.35;
  const winH = winTop - winBot; // 3.50
  const revealDepth = 0.36;
  const wallX = -W / 2;
  const glassX = wallX - revealDepth + 0.04;

  // Lower dado wall (y: 0 -> 0.85)
  const dadoMat = makeBrickMat(textures.brick, L / brickTileW, winBot / brickTileH);
  const dado = new THREE.Mesh(new THREE.BoxGeometry(revealDepth, winBot, L), dadoMat);
  dado.position.set(wallX - revealDepth * 0.5, winBot * 0.5, zCenter);
  dado.receiveShadow = true;
  wallsGroup.add(dado);

  // Upper spandrel wall (y: 4.35 -> 5.4)
  const spandrelH = H - winTop;
  const spandrelMat = makeBrickMat(textures.brick, L / brickTileW, spandrelH / brickTileH);
  const spandrel = new THREE.Mesh(new THREE.BoxGeometry(revealDepth, spandrelH, L), spandrelMat);
  spandrel.position.set(wallX - revealDepth * 0.5, winTop + spandrelH * 0.5, zCenter);
  spandrel.receiveShadow = true;
  wallsGroup.add(spandrel);

  // Brick piers between & outside the 5 window openings (z sorted descending -> ascending)
  const sortedWins = [...winZs].sort((a, b) => a - b); // [-12.2, -8.4, -4.6, -0.8, 3.0]
  const pierRanges = [];
  let cursorZ = zBack;
  sortedWins.forEach((wz) => {
    const startW = wz - winW * 0.5;
    if (startW > cursorZ) pierRanges.push([cursorZ, startW]);
    cursorZ = wz + winW * 0.5;
  });
  if (cursorZ < zFront) pierRanges.push([cursorZ, zFront]);

  pierRanges.forEach(([z0, z1]) => {
    const pw = z1 - z0;
    const pMat = makeBrickMat(textures.brick, Math.max(0.5, pw / brickTileW), winH / brickTileH);
    const pier = new THREE.Mesh(new THREE.BoxGeometry(revealDepth, winH, pw), pMat);
    pier.position.set(wallX - revealDepth * 0.5, winBot + winH * 0.5, (z0 + z1) * 0.5);
    pier.castShadow = true;
    pier.receiveShadow = true;
    wallsGroup.add(pier);
  });

  // 5 Recessed multi-pane factory sash windows
  winZs.forEach((wz) => {
    // Daylight glass backdrop
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(winW + 0.04, winH + 0.04), windowGlassMat);
    glass.position.set(glassX, winBot + winH * 0.5, wz);
    glass.rotation.y = Math.PI / 2;
    wallsGroup.add(glass);

    // Matte-black steel perimeter sill & lintel
    const sill = new THREE.Mesh(new THREE.BoxGeometry(revealDepth + 0.08, 0.06, winW + 0.10), windowSillMat);
    sill.position.set(wallX - revealDepth * 0.5 + 0.02, winBot + 0.02, wz);
    wallsGroup.add(sill);

    const frameX = glassX + 0.045;
    // Outer sash border
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.055, winW), darkSteelMat);
    topBar.position.set(frameX, winTop - 0.025, wz);
    const botBar = topBar.clone();
    botBar.position.y = winBot + 0.05;
    wallsGroup.add(topBar, botBar);

    [-1, 1].forEach((s) => {
      const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.06, winH, 0.055), darkSteelMat);
      jamb.position.set(frameX, winBot + winH * 0.5, wz + s * (winW * 0.5 - 0.025));
      wallsGroup.add(jamb);
    });

    // 2 vertical mullions (3 columns)
    [-winW / 6, winW / 6].forEach((dz) => {
      const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.045, winH, 0.036), darkSteelMat);
      mullion.position.set(frameX, winBot + winH * 0.5, wz + dz);
      wallsGroup.add(mullion);
    });

    // 4 horizontal muntins (5 rows)
    for (let m = 1; m <= 4; m++) {
      const my = winBot + (winH * m) / 5;
      const muntin = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.032, winW), darkSteelMat);
      muntin.position.set(frameX, my, wz);
      wallsGroup.add(muntin);
    }
  });

  // Baseboards
  const baseL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, L), darkSteelMat);
  baseL.position.set(-W / 2 + 0.04, 0.07, zCenter);
  const baseR = baseL.clone();
  baseR.position.x = W / 2 - 0.04;
  wallsGroup.add(baseL, baseR);

  // --- 4. DARK WOOD PLANK CEILING ---
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(W, L), ceilingWoodMat);
  ceiling.position.set(0, H, zCenter);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.receiveShadow = true;
  wallsGroup.add(ceiling);

  // --- 5. LARGE BACKLIT RIGHT-WALL MIRRORS ---
  const mirrorZStart = -13.2;
  const mirrorZEnd = 3.6;
  const mirrorLen = mirrorZEnd - mirrorZStart; // 16.8
  const mirrorZMid = (mirrorZStart + mirrorZEnd) * 0.5; // -4.8
  const mirrorBot = 0.72;
  const mirrorTop = 2.68;
  const mirrorH = mirrorTop - mirrorBot; // 1.96
  const mirrorY = (mirrorBot + mirrorTop) * 0.5;
  const mirrorX = W / 2 - 0.10;
  const mirrorRes = isMobile ? 256 : 512;

  const mirrorReflector = new Reflector(new THREE.PlaneGeometry(mirrorLen, mirrorH), {
    clipBias: 0.004,
    textureWidth: mirrorRes,
    textureHeight: mirrorRes,
    color: 0xd8dce4,
    multisample: 0
  });
  mirrorReflector.rotation.y = -Math.PI / 2;
  mirrorReflector.position.set(mirrorX, mirrorY, mirrorZMid);
  mirrorReflector.name = 'RightWallBacklitMirror';
  wallsGroup.add(mirrorReflector);

  // Dark recess backing behind mirrors + slim black perimeter frame & 4 vertical bay dividers
  const mirrorBacking = new THREE.Mesh(new THREE.BoxGeometry(0.03, mirrorH + 0.08, mirrorLen + 0.08), darkSteelMat);
  mirrorBacking.position.set(mirrorX + 0.035, mirrorY, mirrorZMid);
  wallsGroup.add(mirrorBacking);

  const mTopBar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, mirrorLen + 0.08), darkSteelMat);
  mTopBar.position.set(mirrorX + 0.01, mirrorTop + 0.015, mirrorZMid);
  const mBotBar = mTopBar.clone();
  mBotBar.position.y = mirrorBot - 0.015;
  wallsGroup.add(mTopBar, mBotBar);

  for (let b = 0; b <= 5; b++) {
    const bz = mirrorZStart + (mirrorLen / 5) * b;
    const div = new THREE.Mesh(new THREE.BoxGeometry(0.045, mirrorH + 0.06, 0.036), darkSteelMat);
    div.position.set(mirrorX - 0.005, mirrorY, bz);
    wallsGroup.add(div);
  }

  // Reinforced warm amber LED cove strips (#ffaa33) licking the brick around the mirror perimeter
  mirrorBacklightMat.color.setRGB(2.45, 1.62, 0.48);
  const mGlowTop = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.036, mirrorLen + 0.06), mirrorBacklightMat);
  mGlowTop.position.set(mirrorX + 0.055, mirrorTop + 0.048, mirrorZMid);
  const mGlowBot = mGlowTop.clone();
  mGlowBot.position.y = mirrorBot - 0.048;
  const mGlowLeft = new THREE.Mesh(new THREE.BoxGeometry(0.032, mirrorH + 0.12, 0.036), mirrorBacklightMat);
  mGlowLeft.position.set(mirrorX + 0.055, mirrorY, mirrorZStart - 0.03);
  const mGlowRight = mGlowLeft.clone();
  mGlowRight.position.z = mirrorZEnd + 0.03;
  ledEmitGroup.add(mGlowTop, mGlowBot, mGlowLeft, mGlowRight);

  // --- 6. "FORGE.14" OUTLINED NEON SIGN ON BACK BRICK WALL ---
  const neonBackingMat = new THREE.MeshStandardMaterial({
    color: 0x0d0e11,
    roughness: 0.85,
    metalness: 0.4
  });
  const neonBackingPlate = new THREE.Mesh(new THREE.BoxGeometry(3.85, 1.06, 0.06), neonBackingMat);
  neonBackingPlate.position.set(0, 2.68, zBack + 0.032);
  ledHousingGroup.add(neonBackingPlate);

  const neonRail = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.05, 0.04), darkSteelMat);
  neonRail.position.set(0, 2.68, zBack + 0.058);
  ledHousingGroup.add(neonRail);

  const neonPlane = new THREE.Mesh(new THREE.PlaneGeometry(3.55, 0.88), neonSignMat);
  neonPlane.position.set(0, 2.68, zBack + 0.095);
  ledEmitGroup.add(neonPlane);

  const neonHalo = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 2.2), neonHaloMat);
  neonHalo.position.set(0, 2.68, zBack + 0.066);
  ledEmitGroup.add(neonHalo);

  // --- 7. STEEL COLUMNS, 8 WARREN OPEN-WEB TRUSSES, PURLINS & TWIN HVAC DUCTS ---
  const bayZs = [];
  for (let z = -16.8; z <= 7.1; z += 3.4) bayZs.push(Number(z.toFixed(2))); // 8 bays
  const trussSpan = W - 0.2; // 10.4
  const topChordY = H - 0.14;
  const botChordY = H - 0.72;
  const trussH = topChordY - botChordY; // 0.58
  const trussMidY = (topChordY + botChordY) * 0.5;
  const diagSegs = 6;
  const segSpanX = trussSpan / diagSegs;
  const diagLen = Math.hypot(segSpanX, trussH);
  const diagAngle = Math.atan2(trussH, segSpanX);

  const dummy = new THREE.Object3D();

  const colMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.18, H, 0.22), darkSteelMat, bayZs.length * 2);
  const topChordMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(trussSpan, 0.08, 0.09), darkSteelMat, bayZs.length);
  const botChordMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(trussSpan, 0.08, 0.09), darkSteelMat, bayZs.length);
  const endVertMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, trussH, 0.08), darkSteelMat, bayZs.length * 2);
  const diagMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(diagLen, 0.042, 0.048), darkSteelMat, bayZs.length * diagSegs);
  const vertWebMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.038, trussH, 0.042), darkSteelMat, bayZs.length * (diagSegs - 1));

  function updateStructureMatrices(progress) {
    let ci = 0;
    let evi = 0;
    let di = 0;
    let vwi = 0;

    bayZs.forEach((z, idx) => {
      const delay = (idx / Math.max(1, bayZs.length - 1)) * 0.52;
      const localP = easeOutCubic((progress - delay) / 0.48);
      const colScaleY = Math.max(0.001, localP);
      const colY = (H * colScaleY) * 0.5;

      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(localP > 0.01 ? 1 : 0.001, colScaleY, localP > 0.01 ? 1 : 0.001);
      dummy.position.set(-W / 2 + 0.11, colY, z);
      dummy.updateMatrix();
      colMesh.setMatrixAt(ci++, dummy.matrix);

      dummy.position.set(W / 2 - 0.11, colY, z);
      dummy.updateMatrix();
      colMesh.setMatrixAt(ci++, dummy.matrix);

      const gP = easeOutCubic((progress - delay - 0.10) / 0.40);
      const yLift = (1 - gP) * 0.55;
      const sx = Math.max(0.001, gP);
      const syz = gP > 0.01 ? 1 : 0.001;

      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(sx, syz, syz);
      dummy.position.set(0, topChordY + yLift, z);
      dummy.updateMatrix();
      topChordMesh.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(0, botChordY + yLift, z);
      dummy.updateMatrix();
      botChordMesh.setMatrixAt(idx, dummy.matrix);

      dummy.scale.set(syz, Math.max(0.001, gP), syz);
      [-trussSpan * 0.5 + 0.03, trussSpan * 0.5 - 0.03].forEach((ex) => {
        dummy.position.set(ex, trussMidY + yLift, z);
        dummy.updateMatrix();
        endVertMesh.setMatrixAt(evi++, dummy.matrix);
      });

      for (let s = 0; s < diagSegs; s++) {
        const cx = -trussSpan * 0.5 + (s + 0.5) * segSpanX;
        const rotZ = s % 2 === 0 ? diagAngle : -diagAngle;
        dummy.position.set(cx, trussMidY + yLift, z);
        dummy.rotation.set(0, 0, rotZ);
        dummy.scale.set(Math.max(0.001, gP), syz, syz);
        dummy.updateMatrix();
        diagMesh.setMatrixAt(di++, dummy.matrix);
      }

      dummy.rotation.set(0, 0, 0);
      for (let v = 1; v < diagSegs; v++) {
        const vx = -trussSpan * 0.5 + v * segSpanX;
        dummy.position.set(vx, trussMidY + yLift, z);
        dummy.scale.set(syz, Math.max(0.001, gP), syz);
        dummy.updateMatrix();
        vertWebMesh.setMatrixAt(vwi++, dummy.matrix);
      }
    });

    colMesh.instanceMatrix.needsUpdate = true;
    topChordMesh.instanceMatrix.needsUpdate = true;
    botChordMesh.instanceMatrix.needsUpdate = true;
    endVertMesh.instanceMatrix.needsUpdate = true;
    diagMesh.instanceMatrix.needsUpdate = true;
    vertWebMesh.instanceMatrix.needsUpdate = true;
  }
  updateStructureMatrices(1);
  structureGroup.add(colMesh, topChordMesh, botChordMesh, endVertMesh, diagMesh, vertWebMesh);

  // 3 longitudinal black steel purlin beams
  const purlinGeo = new THREE.BoxGeometry(0.09, 0.10, L - 0.2);
  [-2.6, 0, 2.6].forEach((px) => {
    const purlin = new THREE.Mesh(purlinGeo, darkSteelMat);
    purlin.position.set(px, H - 0.16, zCenter);
    structureGroup.add(purlin);
  });

  // Twin cylindrical matte-black HVAC ducts along upper wall corners
  const ductsGroup = new THREE.Group();
  const ductX = W / 2 - 0.52; // 4.78
  const ductY = H - 0.56; // 4.84
  const ductGeo = new THREE.CylinderGeometry(0.26, 0.26, L - 0.4, 20);
  ductGeo.rotateX(Math.PI / 2);
  [-ductX, ductX].forEach((dx) => {
    const duct = new THREE.Mesh(ductGeo, ductMat);
    duct.position.set(dx, ductY, zCenter);
    ductsGroup.add(duct);
  });

  // Duct seam joint rings every 2.4m
  const ringZs = [];
  for (let z = zBack + 1.2; z <= zFront - 1.0; z += 2.4) ringZs.push(z);
  const ringGeo = new THREE.CylinderGeometry(0.276, 0.276, 0.045, 20);
  ringGeo.rotateX(Math.PI / 2);
  const ductRings = new THREE.InstancedMesh(ringGeo, darkSteelMat, ringZs.length * 2);
  let dri = 0;
  ringZs.forEach((rz) => {
    [-ductX, ductX].forEach((dx) => {
      dummy.position.set(dx, ductY, rz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      ductRings.setMatrixAt(dri++, dummy.matrix);
    });
  });
  ductRings.instanceMatrix.needsUpdate = true;
  ductsGroup.add(ductRings);

  // Downward supply-air register grilles every 4.8m
  const grilleZs = [];
  for (let z = zBack + 2.4; z <= zFront - 1.5; z += 4.8) grilleZs.push(z);
  const grilleGeo = new THREE.BoxGeometry(0.30, 0.08, 0.46);
  const ductGrilles = new THREE.InstancedMesh(grilleGeo, darkSteelMat, grilleZs.length * 2);
  let dgi = 0;
  grilleZs.forEach((gz) => {
    [-ductX, ductX].forEach((dx) => {
      dummy.position.set(dx, ductY - 0.27, gz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      ductGrilles.setMatrixAt(dgi++, dummy.matrix);
    });
  });
  ductGrilles.instanceMatrix.needsUpdate = true;
  ductsGroup.add(ductGrilles);

  structureGroup.add(ductsGroup);

  // --- 8. SLIM RECESSED WARM-WHITE CEILING LED BARS & TRACK SPOTLIGHTS (NO FLOOR LEDs!) ---
  const ledY = H - 0.022;
  ceilingLedMat.color.setRGB(2.45, 2.08, 1.52);

  const ledSegments = [];
  for (let i = 0; i < bayZs.length - 1; i++) {
    ledSegments.push([bayZs[i] + 0.38, bayZs[i + 1] - 0.38]);
  }
  // Extra foreground segment extending above default corridor camera
  ledSegments.push([bayZs[bayZs.length - 1] + 0.38, zFront - 0.35]);

  ledSegments.forEach(([segZ0, segZ1]) => {
    const segLen = segZ1 - segZ0;
    const segZMid = (segZ0 + segZ1) * 0.5;
    [-2.08, 2.08].forEach((lx) => {
      const housing = new THREE.Mesh(
        new THREE.BoxGeometry(0.135, 0.028, segLen + 0.04),
        darkSteelMat
      );
      housing.position.set(lx, H - 0.014, segZMid);
      ledHousingGroup.add(housing);

      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(0.088, 0.024, segLen),
        ceilingLedMat
      );
      strip.position.set(lx, H - 0.028, segZMid);
      ledEmitGroup.add(strip);
    });
  });

  // Ceiling-mounted cylindrical matte-black track spotlights (2 per bay at x = ±1.85)
  const canGeo = new THREE.CylinderGeometry(0.065, 0.072, 0.16, 14);
  const lensGeo = new THREE.CircleGeometry(0.056, 14);
  lensGeo.rotateX(Math.PI / 2);
  const spotCans = new THREE.InstancedMesh(canGeo, darkSteelMat, bayZs.length * 2);
  const spotLenses = new THREE.InstancedMesh(lensGeo, spotLensMat, bayZs.length * 2);
  let sci = 0;
  bayZs.forEach((bz) => {
    [-1.85, 1.85].forEach((sx) => {
      const tilt = sx < 0 ? -0.18 : 0.18;
      dummy.position.set(sx, H - 0.84, bz + 0.12);
      dummy.rotation.set(0.1, 0, tilt);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      spotCans.setMatrixAt(sci, dummy.matrix);

      dummy.position.set(sx - Math.sin(tilt) * 0.082, H - 0.92, bz + 0.12);
      dummy.rotation.set(0.1, 0, tilt);
      dummy.updateMatrix();
      spotLenses.setMatrixAt(sci, dummy.matrix);
      sci++;
    });
  });
  spotCans.instanceMatrix.needsUpdate = true;
  spotLenses.instanceMatrix.needsUpdate = true;
  ledHousingGroup.add(spotCans);
  ledEmitGroup.add(spotLenses);

  // --- 9. NEUTRAL & BALANCED LIGHTING RIG (3500K-4000K WARM WHITE + COOL LEFT DAYLIGHT) ---
  const hemiLight = new THREE.HemisphereLight(0xd4e2f4, 0x363432, 0.58);
  group.add(hemiLight);

  const workLight = new THREE.DirectionalLight(0xa8bdd8, 0.0);
  workLight.position.set(-2.0, 4.5, 5.0);
  group.add(workLight);

  const windowDaylight = new THREE.DirectionalLight(0xd4e7ff, 1.45);
  windowDaylight.position.set(-10.0, 4.4, 2.0);
  windowDaylight.target.position.set(1.5, 0.7, -2.5);
  windowDaylight.castShadow = true;
  windowDaylight.shadow.mapSize.set(2048, 2048);
  windowDaylight.shadow.camera.left = -14;
  windowDaylight.shadow.camera.right = 14;
  windowDaylight.shadow.camera.top = 14;
  windowDaylight.shadow.camera.bottom = -14;
  windowDaylight.shadow.camera.near = 1.0;
  windowDaylight.shadow.camera.far = 28.0;
  windowDaylight.shadow.bias = -0.0003;
  windowDaylight.shadow.normalBias = 0.018;
  group.add(windowDaylight, windowDaylight.target);

  const ceilingBounce = new THREE.DirectionalLight(0xc8bfb6, 0.36);
  ceilingBounce.position.set(0, -4.0, -2.0);
  ceilingBounce.target.position.set(0, 5.4, -4.5);
  group.add(ceilingBounce, ceilingBounce.target);

  const winFillLights = [2.2, -4.8, -11.4].map((wz) => {
    const pt = new THREE.PointLight(0xd0e4ff, 6.5, 11.5, 1.6);
    pt.position.set(-4.4, 2.7, wz);
    group.add(pt);
    return pt;
  });

  const trackSpots = [3.2, -2.4, -8.0, -13.6].map((sz) => {
    const sp = new THREE.SpotLight(0xfff0da, 15.5, 13.5, Math.PI * 0.36, 0.85, 1.45);
    sp.position.set(0, 4.85, sz);
    sp.target.position.set(0, 0.4, sz);
    group.add(sp, sp.target);
    return sp;
  });

  const mirrorCoveLights = [-2.8, -8.6].map((mz) => {
    const pt = new THREE.PointLight(0xffc67c, 5.0, 7.5, 1.65);
    pt.position.set(4.35, 1.9, mz);
    group.add(pt);
    return pt;
  });

  const neonGlowLight = new THREE.PointLight(0xff9e38, 5.2, 6.2, 1.6);
  neonGlowLight.position.set(0, 2.68, zBack + 0.85);
  group.add(neonGlowLight);

  const mascotKey = new THREE.SpotLight(0xfff4e6, 7.5, 8, Math.PI * 0.3, 0.85, 1.4);
  mascotKey.position.set(-1.2, 2.6, -12.4);
  mascotKey.target.position.set(0, 0.56, -14.8);
  group.add(mascotKey, mascotKey.target);

  let lastWallsP = 1;
  let lastStructP = 1;
  let lastLedP = 1;

  function setBuildState({ walls = 1, structure = 1, leds = 1 }) {
    const wp = THREE.MathUtils.clamp(walls, 0, 1);
    const sp = THREE.MathUtils.clamp(structure, 0, 1);
    const lp = THREE.MathUtils.clamp(leds, 0, 1);

    if (wp !== lastWallsP) {
      lastWallsP = wp;
      wallsGroup.visible = wp > 0.005;
      const we = easeOutCubic(wp);
      wallsGroup.scale.set(1, Math.max(0.001, we), 1);
      ceiling.visible = wp > 0.55;
      ceiling.position.y = H + (1 - easeOutCubic((wp - 0.55) / 0.45)) * 1.1;
      mirrorReflector.visible = wp > 0.65;
    }

    if (sp !== lastStructP) {
      lastStructP = sp;
      structureGroup.visible = sp > 0.005;
      updateStructureMatrices(sp);
      const ductE = easeOutCubic((sp - 0.5) / 0.5);
      ductsGroup.visible = ductE > 0.01;
      ductsGroup.position.y = (1 - ductE) * 0.85;
    }

    if (lp !== lastLedP) {
      lastLedP = lp;
      const houseP = easeOutCubic(lp / 0.25);
      ledHousingGroup.visible = lp > 0.005;
      ledHousingGroup.scale.setScalar(Math.max(0.001, houseP));

      const pCeil = easeOutCubic((lp - 0.12) / 0.36);
      const pMirror = easeOutCubic((lp - 0.32) / 0.36);
      const pNeon = easeOutCubic((lp - 0.52) / 0.42);

      ledEmitGroup.visible = lp > 0.10;
      ceilingLedMat.color.setRGB(2.45 * pCeil, 2.08 * pCeil, 1.52 * pCeil);
      spotLensMat.color.setRGB(2.4 * pCeil, 2.15 * pCeil, 1.72 * pCeil);
      mirrorBacklightMat.color.setRGB(2.45 * pMirror, 1.62 * pMirror, 0.48 * pMirror);
      neonSignMat.color.setRGB(1.65 * pNeon, 1.35 * pNeon, 0.92 * pNeon);
      neonHaloMat.opacity = 0.22 * pNeon;

      const overallLight = easeOutCubic((lp - 0.12) / 0.88);
      workLight.intensity = 1.0 * (1 - overallLight);
      hemiLight.intensity = 0.58 + 0.14 * (1 - overallLight);
      windowDaylight.intensity = 1.45 * (0.45 + 0.55 * overallLight);
      ceilingBounce.intensity = 0.36 * (0.35 + 0.65 * overallLight);

      winFillLights.forEach((l) => { l.intensity = 6.5 * (0.45 + 0.55 * overallLight); });
      trackSpots.forEach((s) => { s.intensity = 15.5 * pCeil; });
      mirrorCoveLights.forEach((m) => { m.intensity = 5.0 * pMirror; });
      neonGlowLight.intensity = 5.2 * pNeon;
      mascotKey.intensity = 7.5 * (0.35 + 0.65 * overallLight);
    }
  }

  scene.add(group);
  return { group, ledY, zBack, zFront, W, H, L, setBuildState, mirrorReflector };
}
