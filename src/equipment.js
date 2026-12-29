import * as THREE from 'three';

function easeOutCubic(t) {
  const c = THREE.MathUtils.clamp(t, 0, 1);
  return 1 - Math.pow(1 - c, 3);
}

export function buildGymEquipment(scene, textures) {
  const group = new THREE.Group();
  group.name = 'GymEquipment';

  const dummy = new THREE.Object3D();

  // --- COMMERCIAL INDUSTRIAL MATERIALS ---
  const matteBlackMat = new THREE.MeshStandardMaterial({
    color: 0x1e2127,
    roughness: 0.48,
    metalness: 0.38
  });

  const satinSteelMat = new THREE.MeshStandardMaterial({
    color: 0x454c58,
    roughness: 0.30,
    metalness: 0.82
  });

  const chromeKnurlMat = new THREE.MeshStandardMaterial({
    color: 0xd0d7e2,
    roughness: 0.24,
    metalness: 0.95,
    normalMap: textures.metal.knurlNormal,
    normalScale: new THREE.Vector2(0.65, 0.65)
  });

  const chromeSmoothMat = new THREE.MeshStandardMaterial({
    color: 0xdbe2ec,
    roughness: 0.16,
    metalness: 0.95
  });

  const rubberBumperMat = new THREE.MeshStandardMaterial({
    map: textures.metal.ironMap,
    normalMap: textures.metal.ironNormal,
    normalScale: new THREE.Vector2(0.75, 0.75),
    color: 0x262930,
    roughness: 0.62,
    metalness: 0.12
  });

  const benchLeatherMat = new THREE.MeshStandardMaterial({
    normalMap: textures.leather.normalMap,
    normalScale: new THREE.Vector2(0.45, 0.45),
    color: 0x24262b,
    roughness: 0.46,
    metalness: 0.06
  });

  const beltMat = new THREE.MeshStandardMaterial({
    map: textures.treadmill.beltMap,
    roughness: 0.78,
    metalness: 0.05
  });

  const thinAmberLedMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(1.9, 1.02, 0.22)
  });

  const consoleMat = new THREE.MeshStandardMaterial({
    map: textures.treadmill.consoleMap,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: textures.treadmill.consoleMap,
    emissiveIntensity: 0.72,
    roughness: 0.12,
    metalness: 0.08,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2
  });

  const contactShadowMat = new THREE.MeshBasicMaterial({
    map: textures.sprites.contactShadowTex,
    transparent: true,
    opacity: 0.50,
    depthWrite: false
  });

  // =========================================================================
  // 1. LEFT ROW: 10 DETAILED COMMERCIAL TREADMILLS (PERPENDICULAR TO WINDOWS)
  //    Facing -X (consoles at x ≈ -4.05, rear running deck extending to -1.95)
  // =========================================================================
  const treadmillsGroup = new THREE.Group();
  group.add(treadmillsGroup);

  const treadmillZs = [4.2, 2.75, 1.3, -0.15, -1.6, -3.05, -4.5, -5.95, -7.4, -8.85];
  const treadmillCenterX = -3.10;
  const tCount = treadmillZs.length;
  const treadmillParts = [];

  function addTreadmillPart(geometry, material, localPos, localRot = [0, 0, 0], cast = false) {
    const mesh = new THREE.InstancedMesh(geometry, material, tCount);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    treadmillsGroup.add(mesh);
    treadmillParts.push({ mesh, localPos, localRot });
    return mesh;
  }

  // Thick matte-black lower deck base
  addTreadmillPart(new THREE.BoxGeometry(2.12, 0.20, 0.94), matteBlackMat, [0.05, 0.11, 0], [0, 0, 0], true);
  // Rear roller beveled end cap
  const rearCapGeo = new THREE.CylinderGeometry(0.10, 0.10, 0.92, 16);
  rearCapGeo.rotateX(Math.PI / 2);
  addTreadmillPart(rearCapGeo, matteBlackMat, [1.11, 0.11, 0]);
  // Slim recessed amber LED strip along both lower skirts
  addTreadmillPart(new THREE.BoxGeometry(2.02, 0.018, 0.955), thinAmberLedMat, [0.04, 0.085, 0]);
  // Wide running belt
  addTreadmillPart(new THREE.BoxGeometry(1.58, 0.025, 0.60), beltMat, [0.24, 0.215, 0]);
  // Brushed dark-metal side step rails
  addTreadmillPart(new THREE.BoxGeometry(1.60, 0.036, 0.13), satinSteelMat, [0.24, 0.218, -0.375]);
  addTreadmillPart(new THREE.BoxGeometry(1.60, 0.036, 0.13), satinSteelMat, [0.24, 0.218, 0.375]);
  // Sculpted front motor shroud hood
  addTreadmillPart(new THREE.BoxGeometry(0.56, 0.28, 0.90), matteBlackMat, [-0.74, 0.24, 0], [0, 0, 0.18], true);
  // Sloped side deck cheeks near front shroud
  addTreadmillPart(new THREE.BoxGeometry(0.58, 0.12, 0.08), satinSteelMat, [-0.66, 0.25, -0.43], [0, 0, 0.22]);
  addTreadmillPart(new THREE.BoxGeometry(0.58, 0.12, 0.08), satinSteelMat, [-0.66, 0.25, 0.43], [0, 0, 0.22]);
  // Swept thick angled upright columns
  addTreadmillPart(new THREE.BoxGeometry(0.16, 1.18, 0.085), matteBlackMat, [-0.78, 0.78, -0.39], [0, 0, -0.22], true);
  addTreadmillPart(new THREE.BoxGeometry(0.16, 1.18, 0.085), matteBlackMat, [-0.78, 0.78, 0.39], [0, 0, -0.22], true);
  // Ergonomic curved side handlebars with grip sleeves
  const sideRailGeo = new THREE.CylinderGeometry(0.026, 0.026, 0.68, 12);
  sideRailGeo.rotateZ(Math.PI / 2);
  addTreadmillPart(sideRailGeo, matteBlackMat, [-0.46, 0.98, -0.40], [0, 0, -0.10]);
  addTreadmillPart(sideRailGeo, matteBlackMat, [-0.46, 0.98, 0.40], [0, 0, -0.10]);
  // Front pulse crossbar
  const frontBarGeo = new THREE.CylinderGeometry(0.024, 0.024, 0.80, 12);
  frontBarGeo.rotateX(Math.PI / 2);
  addTreadmillPart(frontBarGeo, satinSteelMat, [-0.76, 1.06, 0]);
  // Twin cup-holder accessory tray below console
  addTreadmillPart(new THREE.BoxGeometry(0.24, 0.08, 0.72), matteBlackMat, [-0.76, 1.12, 0]);
  // Modern commercial touchscreen console housing + screen facing runner (+X)
  const consoleTilt = 0.42;
  const consoleNormalOffset = 0.056;
  const tConsoleGeo = new THREE.PlaneGeometry(0.62, 0.34);
  tConsoleGeo.rotateY(Math.PI / 2);
  addTreadmillPart(new THREE.BoxGeometry(0.09, 0.40, 0.68), matteBlackMat, [-0.88, 1.38, 0], [0, 0, consoleTilt], true);
  addTreadmillPart(
    tConsoleGeo,
    consoleMat,
    [-0.88 + consoleNormalOffset * Math.cos(consoleTilt), 1.38 + consoleNormalOffset * Math.sin(consoleTilt), 0],
    [0, 0, consoleTilt]
  );
  // Contact shadow
  const tShadowGeo = new THREE.PlaneGeometry(2.55, 1.32);
  tShadowGeo.rotateX(-Math.PI / 2);
  addTreadmillPart(tShadowGeo, contactShadowMat, [0.05, 0.002, 0]);

  // 3 rear cardio elliptical / ergometer stations in sleek matte black
  const cardioGroup = new THREE.Group();
  const cardioZs = [-10.8, -12.4, -14.0];
  const eConsoleGeo = new THREE.PlaneGeometry(0.32, 0.20);
  eConsoleGeo.rotateY(Math.PI / 2);
  const eNormalOffset = 0.046;
  cardioZs.forEach((cz) => {
    const unit = new THREE.Group();
    unit.position.set(-3.25, 0, cz);

    const base = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.14, 0.72), matteBlackMat);
    base.position.set(0, 0.07, 0);
    base.castShadow = true;
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.32, 20), matteBlackMat);
    drum.rotation.x = Math.PI / 2;
    drum.position.set(-0.52, 0.32, 0);
    const drumCap = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.20, 0.34, 20), rubberBumperMat);
    drumCap.rotation.x = Math.PI / 2;
    drumCap.position.set(-0.52, 0.32, 0);

    const post = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.32, 0.12), matteBlackMat);
    post.position.set(-0.56, 0.88, 0);
    post.rotation.z = -0.18;

    [-0.24, 0.24].forEach((sz) => {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.24, 10), matteBlackMat);
      arm.position.set(-0.34, 1.02, sz);
      arm.rotation.z = sz > 0 ? 0.18 : -0.12;
      const pedal = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.16), matteBlackMat);
      pedal.position.set(0.18, 0.22, sz);
      unit.add(arm, pedal);
    });

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.26, 0.38), matteBlackMat);
    head.position.set(-0.68, 1.50, 0);
    head.rotation.z = consoleTilt;
    const scr = new THREE.Mesh(eConsoleGeo, consoleMat);
    scr.position.set(
      -0.68 + eNormalOffset * Math.cos(consoleTilt),
      1.50 + eNormalOffset * Math.sin(consoleTilt),
      0
    );
    scr.rotation.set(0, 0, consoleTilt);

    const sh = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.1), contactShadowMat);
    sh.rotation.x = -Math.PI / 2;
    sh.position.set(0, 0.002, 0);

    unit.add(base, drum, drumCap, post, head, scr, sh);
    cardioGroup.add(unit);
  });
  treadmillsGroup.add(cardioGroup);

  function updateTreadmills(progress) {
    treadmillsGroup.visible = progress > 0.005;
    if (!treadmillsGroup.visible) return;
    const pFade = easeOutCubic((progress - 0.12) / 0.88);
    consoleMat.emissiveIntensity = 0.72 * pFade;
    thinAmberLedMat.color.setRGB(1.9 * pFade, 1.02 * pFade, 0.22 * pFade);

    for (let i = 0; i < tCount; i++) {
      const tz = treadmillZs[i];
      const delay = (i / tCount) * 0.68;
      const p = easeOutCubic((progress - delay) / 0.32);
      const yLift = -(1 - p) * 0.7;
      const s = p > 0.005 ? 0.35 + 0.65 * p : 0.0001;
      for (let k = 0; k < treadmillParts.length; k++) {
        const part = treadmillParts[k];
        dummy.position.set(
          treadmillCenterX + part.localPos[0] * s,
          part.localPos[1] * s + yLift,
          tz + part.localPos[2] * s
        );
        dummy.rotation.set(part.localRot[0], part.localRot[1], part.localRot[2]);
        dummy.scale.set(s, s, s);
        dummy.updateMatrix();
        part.mesh.setMatrixAt(i, dummy.matrix);
      }
    }
    for (let k = 0; k < treadmillParts.length; k++) {
      treadmillParts[k].mesh.instanceMatrix.needsUpdate = true;
    }

    const cp = easeOutCubic((progress - 0.55) / 0.45);
    cardioGroup.visible = cp > 0.01;
    cardioGroup.position.y = -(1 - cp) * 0.5;
  }
  updateTreadmills(1);

  // =========================================================================
  // 2. RIGHT SIDE: 3-TIER HEX DUMBBELL RACKS (72 HEX DUMBBELLS)
  // =========================================================================
  const racksGroup = new THREE.Group();
  const dumbbellsGroup = new THREE.Group();
  group.add(racksGroup, dumbbellsGroup);

  const rackX = 4.28;
  const rackZs = [-2.6, -5.4, -8.2];
  const rackLen = 2.55;
  const tierHeights = [0.28, 0.62, 0.96];
  const tierOffsetsX = [-0.14, 0.02, 0.18];
  const rCount = rackZs.length;

  const legGeo = new THREE.BoxGeometry(0.64, 1.06, 0.08);
  const rackLegs = new THREE.InstancedMesh(legGeo, matteBlackMat, rCount * 2);
  rackLegs.castShadow = true;
  rackLegs.receiveShadow = true;

  const shelfGeo = new THREE.BoxGeometry(0.24, 0.05, rackLen);
  const rackShelves = new THREE.InstancedMesh(shelfGeo, matteBlackMat, rCount * 3);
  rackShelves.receiveShadow = true;

  const lipGeo = new THREE.BoxGeometry(0.03, 0.065, rackLen);
  const rackLips = new THREE.InstancedMesh(lipGeo, satinSteelMat, rCount * 3);

  const rShadowGeo = new THREE.PlaneGeometry(1.12, rackLen + 0.45);
  rShadowGeo.rotateX(-Math.PI / 2);
  const rackShadows = new THREE.InstancedMesh(rShadowGeo, contactShadowMat, rCount);
  racksGroup.add(rackLegs, rackShelves, rackLips, rackShadows);

  function updateRacks(progress) {
    racksGroup.visible = progress > 0.005;
    if (!racksGroup.visible) return;
    let li = 0;
    let si = 0;
    rackZs.forEach((rz, idx) => {
      const delay = (idx / rCount) * 0.55;
      const p = easeOutCubic((progress - delay) / 0.45);
      const s = p > 0.005 ? p : 0.0001;
      const yOff = -(1 - p) * 0.5;

      [-rackLen * 0.48, rackLen * 0.48].forEach((dz) => {
        dummy.position.set(rackX, 0.53 * s + yOff, rz + dz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(s, s, s);
        dummy.updateMatrix();
        rackLegs.setMatrixAt(li++, dummy.matrix);
      });

      for (let t = 0; t < 3; t++) {
        dummy.position.set(rackX + tierOffsetsX[t], (tierHeights[t] - 0.055) * s + yOff, rz);
        dummy.rotation.set(0, 0, 0.14);
        dummy.scale.set(s, s, s);
        dummy.updateMatrix();
        rackShelves.setMatrixAt(si, dummy.matrix);

        dummy.position.set(rackX + tierOffsetsX[t] - 0.11 * s, (tierHeights[t] - 0.04) * s + yOff, rz);
        dummy.updateMatrix();
        rackLips.setMatrixAt(si, dummy.matrix);
        si++;
      }

      dummy.position.set(rackX, 0.002, rz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      rackShadows.setMatrixAt(idx, dummy.matrix);
    });
    rackLegs.instanceMatrix.needsUpdate = true;
    rackShelves.instanceMatrix.needsUpdate = true;
    rackLips.instanceMatrix.needsUpdate = true;
    rackShadows.instanceMatrix.needsUpdate = true;
  }
  updateRacks(1);

  // 72 True Hexagonal Rubber Dumbbells (3 racks x 3 tiers x 8 dumbbells)
  const dbPerTier = 8;
  const totalDbs = rCount * 3 * dbPerTier;

  const dbHandleGeo = new THREE.CylinderGeometry(0.017, 0.017, 0.34, 10);
  dbHandleGeo.rotateZ(Math.PI / 2);
  const dbHandles = new THREE.InstancedMesh(dbHandleGeo, chromeKnurlMat, totalDbs);

  // True 6-sided hexagonal rubber heads
  const dbHexHeadGeo = new THREE.CylinderGeometry(0.072, 0.072, 0.088, 6);
  dbHexHeadGeo.rotateZ(Math.PI / 2);
  const dbHeads = new THREE.InstancedMesh(dbHexHeadGeo, rubberBumperMat, totalDbs * 2);
  dbHeads.castShadow = true;

  const dbCapGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.092, 12);
  dbCapGeo.rotateZ(Math.PI / 2);
  const dbCaps = new THREE.InstancedMesh(dbCapGeo, satinSteelMat, totalDbs * 2);
  dumbbellsGroup.add(dbHandles, dbHeads, dbCaps);

  const dbSpecs = [];
  rackZs.forEach((rz, rIdx) => {
    for (let t = 0; t < 3; t++) {
      const tierScale = t === 0 ? 1.18 : t === 1 ? 0.98 : 0.80;
      for (let k = 0; k < dbPerTier; k++) {
        const z = rz - rackLen * 0.42 + (k / (dbPerTier - 1)) * (rackLen * 0.84);
        const weightGrad = 0.88 + (k / (dbPerTier - 1)) * 0.24;
        const headRadScale = tierScale * weightGrad;
        const x = rackX + tierOffsetsX[t];
        const y = tierHeights[t] + 0.055 * headRadScale;
        const order = (rIdx * 24 + t * 8 + k) / totalDbs;
        dbSpecs.push({ x, y, z, headRadScale, order });
      }
    }
  });

  function updateDumbbells(progress) {
    dumbbellsGroup.visible = progress > 0.005;
    if (!dumbbellsGroup.visible) return;
    const halfSpan = 0.135;
    const cosA = Math.cos(0.14);
    const sinA = Math.sin(0.14);
    for (let i = 0; i < totalDbs; i++) {
      const sp = dbSpecs[i];
      const p = easeOutCubic((progress - sp.order * 0.72) / 0.28);
      const s = p > 0.005 ? p : 0.0001;
      const dropY = (1 - p) * 0.22;

      dummy.position.set(sp.x, sp.y + dropY, sp.z);
      dummy.rotation.set(0, 0, 0.14);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      dbHandles.setMatrixAt(i, dummy.matrix);

      for (let sideIdx = 0; sideIdx < 2; sideIdx++) {
        const side = sideIdx === 0 ? -1 : 1;
        const hi = i * 2 + sideIdx;
        dummy.position.set(
          sp.x + side * halfSpan * cosA * s,
          sp.y + dropY + side * halfSpan * sinA * s,
          sp.z
        );
        dummy.rotation.set(0, 0, 0.14);
        const hx = (0.88 + (sp.headRadScale - 0.85) * 0.5) * s;
        const hr = sp.headRadScale * s;
        dummy.scale.set(hx, hr, hr);
        dummy.updateMatrix();
        dbHeads.setMatrixAt(hi, dummy.matrix);
        dbCaps.setMatrixAt(hi, dummy.matrix);
      }
    }
    dbHandles.instanceMatrix.needsUpdate = true;
    dbHeads.instanceMatrix.needsUpdate = true;
    dbCaps.instanceMatrix.needsUpdate = true;
  }
  updateDumbbells(1);

  // =========================================================================
  // 3. SQUAT CAGES, BENCHES, CABLE TOWER & BACK WALL RACKS
  // =========================================================================
  const otherMachinesGroup = new THREE.Group();
  const barbellsGroup = new THREE.Group();
  group.add(otherMachinesGroup);

  function buildSquatCage(cx, cz) {
    const cage = new THREE.Group();
    cage.position.set(cx, 0, cz);
    const depth = 1.40;
    const width = 1.50;
    const height = 2.48;
    const hx = depth * 0.5;
    const hz = width * 0.5;

    const postGeo = new THREE.BoxGeometry(0.085, height, 0.085);
    const basePlateGeo = new THREE.BoxGeometry(0.24, 0.024, 0.24);
    const gussetGeo = new THREE.BoxGeometry(0.04, 0.14, 0.14);

    // 4 steel uprights with bolted base plates & gussets
    [-hx, hx].forEach((xo) => {
      [-hz, hz].forEach((zo) => {
        const post = new THREE.Mesh(postGeo, matteBlackMat);
        post.position.set(xo, height * 0.5, zo);
        post.castShadow = true;
        post.receiveShadow = true;

        const plate = new THREE.Mesh(basePlateGeo, satinSteelMat);
        plate.position.set(xo, 0.012, zo);
        const gusset = new THREE.Mesh(gussetGeo, matteBlackMat);
        gusset.position.set(xo, 0.09, zo);
        cage.add(post, plate, gusset);
      });
    });

    // Top perimeter beams
    [-hz, hz].forEach((zo) => {
      const topX = new THREE.Mesh(new THREE.BoxGeometry(depth + 0.085, 0.085, 0.085), matteBlackMat);
      topX.position.set(0, height - 0.04, zo);
      cage.add(topX);
    });
    [-hx, hx].forEach((xo) => {
      const topZ = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, width), matteBlackMat);
      topZ.position.set(xo, height - 0.04, 0);
      cage.add(topZ);
    });

    // Multi-grip pull-up crossbar on front top
    const pullBar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, width, 12), chromeSmoothMat);
    pullBar.rotation.x = Math.PI / 2;
    pullBar.position.set(-hx, height - 0.14, 0);
    cage.add(pullBar);

    // Lower safety spotter arms & J-cups
    [-hz, hz].forEach((zo) => {
      const spotter = new THREE.Mesh(new THREE.BoxGeometry(depth - 0.12, 0.06, 0.065), satinSteelMat);
      spotter.position.set(0, 0.86, zo);
      cage.add(spotter);

      const jcup = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.095), satinSteelMat);
      jcup.position.set(-hx - 0.055, 1.35, zo);
      cage.add(jcup);
    });

    // Side weight storage horns loaded with matte-black calibrated bumper plates
    const hornRadii = [0.225, 0.19, 0.145];
    const hornYs = [0.46, 0.94, 1.42];
    hornYs.forEach((hy, hi) => {
      const r = hornRadii[hi];
      [-hz, hz].forEach((zo) => {
        const sideSign = zo > 0 ? 1 : -1;
        const horn = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.023, 0.24, 10), chromeSmoothMat);
        horn.rotation.x = Math.PI / 2;
        horn.position.set(hx, hy, zo + sideSign * 0.12);
        cage.add(horn);

        const storedPlate = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.046, 22), rubberBumperMat);
        storedPlate.rotation.x = Math.PI / 2;
        storedPlate.position.set(hx, hy, zo + sideSign * 0.09);
        const storedHub = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.050, 16), satinSteelMat);
        storedHub.rotation.x = Math.PI / 2;
        storedHub.position.set(hx, hy, zo + sideSign * 0.09);
        cage.add(storedPlate, storedHub);
      });
    });

    // Contact shadow
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(depth + 0.6, width + 0.8), contactShadowMat);
    sh.rotation.x = -Math.PI / 2;
    sh.position.set(0, 0.002, 0);
    cage.add(sh);

    // Olympic barbell racked on front J-cups
    const barGroup = new THREE.Group();
    barGroup.position.set(cx - hx - 0.065, 1.38, cz);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 2.22, 12), chromeKnurlMat);
    shaft.rotation.x = Math.PI / 2;
    barGroup.add(shaft);

    [-1, 1].forEach((side) => {
      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.42, 12), chromeSmoothMat);
      sleeve.rotation.x = Math.PI / 2;
      sleeve.position.z = side * 0.90;
      barGroup.add(sleeve);

      [0, 1].forEach((p) => {
        const pz = side * (0.76 + p * 0.06);
        const pr = p === 0 ? 0.225 : 0.205;
        const plate = new THREE.Mesh(new THREE.CylinderGeometry(pr, pr, 0.048, 24), rubberBumperMat);
        plate.rotation.x = Math.PI / 2;
        plate.position.z = pz;
        plate.castShadow = true;

        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.052, 18), satinSteelMat);
        hub.rotation.x = Math.PI / 2;
        hub.position.z = pz;

        barGroup.add(plate, hub);
      });
    });

    otherMachinesGroup.add(cage);
    barbellsGroup.add(barGroup);
  }

  // Foreground hero squat cage & rear squat cage
  buildSquatCage(3.62, 0.85);
  buildSquatCage(3.62, -11.4);
  otherMachinesGroup.add(barbellsGroup);

  // Foreground right flat bench at (2.65, 0, 3.6)
  function buildFlatBench(x, z, rotY = 0) {
    const bench = new THREE.Group();
    bench.position.set(x, 0, z);
    bench.rotation.y = rotY;

    const padBack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.075, 0.86), benchLeatherMat);
    padBack.position.set(0, 0.45, -0.18);
    padBack.castShadow = true;
    const padSeat = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.075, 0.34), benchLeatherMat);
    padSeat.position.set(0, 0.45, 0.46);
    padSeat.castShadow = true;

    const spine = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.08), matteBlackMat);
    spine.position.set(0, 0.34, 0.08);
    const footF = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.08), matteBlackMat);
    footF.position.set(0, 0.04, 0.56);
    const footB = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.06, 0.08), matteBlackMat);
    footB.position.set(0, 0.04, -0.44);
    const postF = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.34, 0.07), matteBlackMat);
    postF.position.set(0, 0.19, 0.52);
    const postB = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.34, 0.07), matteBlackMat);
    postB.position.set(0, 0.19, -0.42);
    const adjBar = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.24, 10), chromeSmoothMat);
    adjBar.rotation.z = Math.PI / 2;
    adjBar.position.set(0, 0.38, 0.26);

    const sh = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 1.55), contactShadowMat);
    sh.rotation.x = -Math.PI / 2;
    sh.position.set(0, 0.002, 0.08);

    bench.add(padBack, padSeat, spine, footF, footB, postF, postB, adjBar, sh);
    otherMachinesGroup.add(bench);
  }
  buildFlatBench(2.65, 3.6, Math.PI / 2);

  // Two Adjustable Incline Benches in front of the dumbbell racks
  function buildInclineBench(x, z, rotY = 0) {
    const bench = new THREE.Group();
    bench.position.set(x, 0, z);
    bench.rotation.y = rotY;

    const spine = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.24), matteBlackMat);
    spine.position.set(0, 0.34, 0);
    const footF = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.055, 0.08), matteBlackMat);
    footF.position.set(0, 0.035, 0.56);
    const footB = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.055, 0.08), matteBlackMat);
    footB.position.set(0, 0.035, -0.54);
    const legF = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.32, 0.075), matteBlackMat);
    legF.position.set(0, 0.19, 0.50);
    const legB = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.34, 0.075), matteBlackMat);
    legB.position.set(0, 0.19, -0.46);

    // Chrome transport wheels & front handle
    [-0.24, 0.24].forEach((wx) => {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.03, 12), rubberBumperMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(wx, 0.04, -0.54);
      bench.add(wheel);
    });
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.16, 8), chromeSmoothMat);
    handle.position.set(0, 0.12, 0.64);
    handle.rotation.x = Math.PI / 2;

    // Angled seat pad
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.07, 0.34), benchLeatherMat);
    seat.position.set(0, 0.45, 0.34);
    seat.rotation.x = -0.22;
    seat.castShadow = true;

    // Tilted backrest (34 degrees)
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.07, 0.86), benchLeatherMat);
    back.position.set(0, 0.66, -0.18);
    back.rotation.x = 0.59; // ~34°
    back.castShadow = true;

    // Chrome notched ladder brace under backrest
    const ladder = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.42, 0.04), chromeSmoothMat);
    ladder.position.set(0, 0.48, -0.26);
    ladder.rotation.x = -0.48;

    const sh = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 1.65), contactShadowMat);
    sh.rotation.x = -Math.PI / 2;
    sh.position.set(0, 0.002, 0);

    bench.add(spine, footF, footB, legF, legB, handle, seat, back, ladder, sh);
    otherMachinesGroup.add(bench);
  }
  buildInclineBench(2.45, -4.0, 0.22);
  buildInclineBench(2.55, -7.4, -0.18);

  // Rear Right Dual-Pulley Functional Cable Crossover Tower (x = 3.65, z = -14.8)
  const cableTower = new THREE.Group();
  cableTower.position.set(3.65, 0, -14.8);
  const twH = 2.42;
  [-0.95, 0.95].forEach((cz) => {
    const shroud = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.88, 0.36), matteBlackMat);
    shroud.position.set(0.18, 0.94, cz);
    shroud.castShadow = true;
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.09, twH, 0.09), matteBlackMat);
    col.position.set(-0.22, twH * 0.5, cz);
    const guide = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, twH - 0.12, 8), chromeSmoothMat);
    guide.position.set(-0.14, twH * 0.5, cz);
    const carriage = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.14), satinSteelMat);
    carriage.position.set(-0.28, 1.52, cz);
    cableTower.add(shroud, col, guide, carriage);
  });
  const twTop = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.09, 2.02), matteBlackMat);
  twTop.position.set(-0.02, twH - 0.04, 0);
  const twChin = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.84, 10), chromeSmoothMat);
  twChin.rotation.x = Math.PI / 2;
  twChin.position.set(-0.24, twH - 0.16, 0);
  const twBase = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.05, 2.25), matteBlackMat);
  twBase.position.set(0, 0.025, 0);
  const twSh = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.6), contactShadowMat);
  twSh.rotation.x = -Math.PI / 2;
  twSh.position.set(0, 0.002, 0);
  cableTower.add(twTop, twChin, twBase, twSh);
  otherMachinesGroup.add(cableTower);

  // Back Wall Low 2-tier Kettlebell / Dumbbell Rack at (-1.6, 0, -17.65)
  const backRack = new THREE.Group();
  backRack.position.set(-1.6, 0, -17.65);
  [-0.78, 0.78].forEach((rx) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.76, 0.52), matteBlackMat);
    leg.position.set(rx, 0.38, 0);
    backRack.add(leg);
  });
  [0.26, 0.62].forEach((ry) => {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.05, 0.32), matteBlackMat);
    shelf.position.set(0, ry, 0);
    backRack.add(shelf);
    for (let k = 0; k < 5; k++) {
      const kb = new THREE.Mesh(new THREE.SphereGeometry(0.075 + (ry === 0.26 ? 0.015 : 0), 12, 10), rubberBumperMat);
      kb.position.set(-0.56 + k * 0.28, ry + 0.095, 0);
      backRack.add(kb);
    }
  });
  otherMachinesGroup.add(backRack);

  // Back Wall Upright Dip / Leg-Raise Tower at (1.1, 0, -17.65)
  const dipTower = new THREE.Group();
  dipTower.position.set(1.1, 0, -17.65);
  const dtBase = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.05, 0.88), matteBlackMat);
  dtBase.position.set(0, 0.025, 0);
  [-0.32, 0.32].forEach((dx) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.56, 0.07), matteBlackMat);
    post.position.set(dx, 0.78, -0.22);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.56), matteBlackMat);
    arm.position.set(dx, 1.24, 0.08);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.05, 0.34), benchLeatherMat);
    pad.position.set(dx, 1.28, 0.04);
    dipTower.add(post, arm, pad);
  });
  const backPad = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.44, 0.06), benchLeatherMat);
  backPad.position.set(0, 1.38, -0.18);
  dipTower.add(dtBase, backPad);
  otherMachinesGroup.add(dipTower);

  let lastT = 1;
  let lastR = 1;
  let lastD = 1;
  let lastO = 1;

  function setBuildState({ treadmills = 1, racks = 1, dumbbells = 1, other = 1 }) {
    const tp = THREE.MathUtils.clamp(treadmills, 0, 1);
    const rp = THREE.MathUtils.clamp(racks, 0, 1);
    const dp = THREE.MathUtils.clamp(dumbbells, 0, 1);
    const op = THREE.MathUtils.clamp(other, 0, 1);

    if (tp !== lastT) {
      lastT = tp;
      updateTreadmills(tp);
    }
    if (rp !== lastR) {
      lastR = rp;
      updateRacks(rp);
    }
    if (dp !== lastD) {
      lastD = dp;
      updateDumbbells(dp);
    }
    if (op !== lastO) {
      lastO = op;
      otherMachinesGroup.visible = op > 0.005;
      if (otherMachinesGroup.visible) {
        const frameE = easeOutCubic(op / 0.65);
        otherMachinesGroup.scale.set(1, Math.max(0.001, frameE), 1);
        const barE = easeOutCubic((op - 0.5) / 0.5);
        barbellsGroup.visible = barE > 0.01;
        barbellsGroup.position.y = (1 - barE) * 0.45;
      }
    }
  }

  scene.add(group);
  return { group, setBuildState };
}
