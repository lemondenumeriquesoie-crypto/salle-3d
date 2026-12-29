import * as THREE from 'three';

function easeOutCubic(t) {
  const c = THREE.MathUtils.clamp(t, 0, 1);
  return 1 - Math.pow(1 - c, 3);
}

export function buildGymEquipment(scene, textures) {
  const group = new THREE.Group();
  group.name = 'GymEquipment';

  const dummy = new THREE.Object3D();

  const powderSteelMat = new THREE.MeshStandardMaterial({
    color: 0x242830,
    roughness: 0.42,
    metalness: 0.8
  });

  const satinSteelMat = new THREE.MeshStandardMaterial({
    color: 0x353b47,
    roughness: 0.34,
    metalness: 0.86
  });

  const chromeKnurlMat = new THREE.MeshStandardMaterial({
    color: 0xc8d0da,
    roughness: 0.24,
    metalness: 0.96,
    normalMap: textures.metal.knurlNormal,
    normalScale: new THREE.Vector2(0.65, 0.65)
  });

  const chromeSmoothMat = new THREE.MeshStandardMaterial({
    color: 0xd8dfe8,
    roughness: 0.16,
    metalness: 0.98
  });

  const rubberCastMat = new THREE.MeshStandardMaterial({
    map: textures.metal.ironMap,
    normalMap: textures.metal.ironNormal,
    normalScale: new THREE.Vector2(0.75, 0.75),
    color: 0x343840,
    roughness: 0.66,
    metalness: 0.24
  });

  const rubberGripMat = new THREE.MeshStandardMaterial({
    color: 0x1d2026,
    roughness: 0.82,
    metalness: 0.06
  });

  const orangeAccentMat = new THREE.MeshStandardMaterial({
    color: 0xff7c00,
    emissive: 0xff6200,
    emissiveIntensity: 0.35,
    roughness: 0.38,
    metalness: 0.25
  });

  const beltMat = new THREE.MeshStandardMaterial({
    map: textures.treadmill.beltMap,
    roughness: 0.78,
    metalness: 0.06
  });

  const consoleMat = new THREE.MeshStandardMaterial({
    map: textures.treadmill.consoleMap,
    emissive: new THREE.Color(0xff8c14),
    emissiveMap: textures.treadmill.consoleMap,
    emissiveIntensity: 1.25,
    roughness: 0.15,
    metalness: 0.1
  });

  const contactShadowMat = new THREE.MeshBasicMaterial({
    map: textures.sprites.contactShadowTex,
    transparent: true,
    opacity: 0.88,
    depthWrite: false
  });

  const treadmillsGroup = new THREE.Group();
  group.add(treadmillsGroup);

  const treadmillPositions = [];
  const tRows = 7;
  const tCols = [-3.25, -4.95];
  for (let r = tRows - 1; r >= 0; r--) {
    const z = 4.6 - r * 3.15;
    for (const x of tCols) {
      treadmillPositions.push({ x, z });
    }
  }
  const tCount = treadmillPositions.length;
  const treadmillParts = [];

  function addTreadmillPart(geometry, material, localPos, localRot = [0, 0, 0], cast = false) {
    const mesh = new THREE.InstancedMesh(geometry, material, tCount);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    treadmillsGroup.add(mesh);
    treadmillParts.push({ mesh, localPos, localRot });
    return mesh;
  }

  addTreadmillPart(new THREE.BoxGeometry(0.92, 0.14, 2.08), powderSteelMat, [0, 0.12, 0], [0, 0, 0], true);
  addTreadmillPart(new THREE.BoxGeometry(0.62, 0.03, 1.56), beltMat, [0, 0.195, -0.14]);
  addTreadmillPart(new THREE.BoxGeometry(0.11, 0.04, 1.58), satinSteelMat, [-0.39, 0.2, -0.14]);
  addTreadmillPart(new THREE.BoxGeometry(0.11, 0.04, 1.58), satinSteelMat, [0.39, 0.2, -0.14]);
  addTreadmillPart(new THREE.BoxGeometry(0.9, 0.24, 0.48), powderSteelMat, [0, 0.26, 0.8], [0.16, 0, 0], true);
  addTreadmillPart(new THREE.BoxGeometry(0.76, 0.022, 0.03), orangeAccentMat, [0, 0.28, 1.04]);
  addTreadmillPart(new THREE.BoxGeometry(0.08, 1.18, 0.11), powderSteelMat, [-0.39, 0.74, 0.72], [-0.14, 0, 0], true);
  addTreadmillPart(new THREE.BoxGeometry(0.08, 1.18, 0.11), powderSteelMat, [0.39, 0.74, 0.72], [-0.14, 0, 0], true);
  addTreadmillPart(new THREE.CylinderGeometry(0.026, 0.026, 0.72, 10), rubberGripMat, [-0.41, 0.96, 0.34], [Math.PI / 2 - 0.12, 0, 0]);
  addTreadmillPart(new THREE.CylinderGeometry(0.026, 0.026, 0.72, 10), rubberGripMat, [0.41, 0.96, 0.34], [Math.PI / 2 - 0.12, 0, 0]);
  addTreadmillPart(new THREE.CylinderGeometry(0.024, 0.024, 0.82, 10), rubberGripMat, [0, 1.05, 0.62], [0, 0, Math.PI / 2]);
  addTreadmillPart(new THREE.BoxGeometry(0.88, 0.38, 0.14), powderSteelMat, [0, 1.32, 0.64], [0.48, 0, 0], true);
  addTreadmillPart(new THREE.PlaneGeometry(0.68, 0.28), consoleMat, [0, 1.355, 0.565], [Math.PI - 0.48, 0, Math.PI]);
  addTreadmillPart(new THREE.PlaneGeometry(0.62, 0.22), consoleMat, [0, 1.31, 0.715], [0.48, 0, 0]);
  const tShadowGeo = new THREE.PlaneGeometry(1.42, 2.55);
  tShadowGeo.rotateX(-Math.PI / 2);
  addTreadmillPart(tShadowGeo, contactShadowMat, [0, 0.002, 0]);

  function updateTreadmills(progress) {
    treadmillsGroup.visible = progress > 0.005;
    if (!treadmillsGroup.visible) return;
    consoleMat.emissiveIntensity = 1.25 * easeOutCubic((progress - 0.12) / 0.88);
    for (let i = 0; i < tCount; i++) {
      const tp = treadmillPositions[i];
      const delay = (i / tCount) * 0.72;
      const p = easeOutCubic((progress - delay) / 0.28);
      const yLift = -(1 - p) * 0.75;
      const s = p > 0.005 ? 0.35 + 0.65 * p : 0.0001;
      for (let k = 0; k < treadmillParts.length; k++) {
        const part = treadmillParts[k];
        dummy.position.set(tp.x + part.localPos[0] * s, part.localPos[1] * s + yLift, tp.z + part.localPos[2] * s);
        dummy.rotation.set(part.localRot[0], part.localRot[1], part.localRot[2]);
        dummy.scale.set(s, s, s);
        dummy.updateMatrix();
        part.mesh.setMatrixAt(i, dummy.matrix);
      }
    }
    for (let k = 0; k < treadmillParts.length; k++) {
      treadmillParts[k].mesh.instanceMatrix.needsUpdate = true;
    }
  }
  updateTreadmills(1);

  const racksGroup = new THREE.Group();
  const dumbbellsGroup = new THREE.Group();
  group.add(racksGroup, dumbbellsGroup);

  const rackX = 3.55;
  const rackZs = [-14.4, -11.4, -8.4, -5.4, -2.4, 0.6, 3.6];
  const rackLen = 2.68;
  const tierHeights = [0.28, 0.62, 0.96];
  const tierOffsetsX = [-0.14, 0.02, 0.18];
  const rCount = rackZs.length;

  const legGeo = new THREE.BoxGeometry(0.68, 1.08, 0.08);
  const rackLegs = new THREE.InstancedMesh(legGeo, powderSteelMat, rCount * 2);
  rackLegs.castShadow = true;
  rackLegs.receiveShadow = true;

  const shelfGeo = new THREE.BoxGeometry(0.24, 0.045, rackLen);
  const rackShelves = new THREE.InstancedMesh(shelfGeo, satinSteelMat, rCount * 3);
  rackShelves.receiveShadow = true;

  const rShadowGeo = new THREE.PlaneGeometry(1.15, rackLen + 0.45);
  rShadowGeo.rotateX(-Math.PI / 2);
  const rackShadows = new THREE.InstancedMesh(rShadowGeo, contactShadowMat, rCount);
  racksGroup.add(rackLegs, rackShelves, rackShadows);

  function updateRacks(progress) {
    racksGroup.visible = progress > 0.005;
    if (!racksGroup.visible) return;
    let li = 0;
    let si = 0;
    rackZs.forEach((rz, idx) => {
      const delay = (idx / rCount) * 0.65;
      const p = easeOutCubic((progress - delay) / 0.35);
      const s = p > 0.005 ? p : 0.0001;
      const yOff = -(1 - p) * 0.55;

      [-rackLen * 0.48, rackLen * 0.48].forEach((dz) => {
        dummy.position.set(rackX, 0.54 * s + yOff, rz + dz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(s, s, s);
        dummy.updateMatrix();
        rackLegs.setMatrixAt(li++, dummy.matrix);
      });

      for (let t = 0; t < 3; t++) {
        dummy.position.set(rackX + tierOffsetsX[t], (tierHeights[t] - 0.06) * s + yOff, rz);
        dummy.rotation.set(0, 0, 0.14);
        dummy.scale.set(s, s, s);
        dummy.updateMatrix();
        rackShelves.setMatrixAt(si++, dummy.matrix);
      }

      dummy.position.set(rackX, 0.002, rz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      rackShadows.setMatrixAt(idx, dummy.matrix);
    });
    rackLegs.instanceMatrix.needsUpdate = true;
    rackShelves.instanceMatrix.needsUpdate = true;
    rackShadows.instanceMatrix.needsUpdate = true;
  }
  updateRacks(1);

  const dbPerTier = 8;
  const totalDbs = rCount * 3 * dbPerTier;

  const dbHandleGeo = new THREE.CylinderGeometry(0.017, 0.017, 0.34, 10);
  dbHandleGeo.rotateZ(Math.PI / 2);
  const dbHandles = new THREE.InstancedMesh(dbHandleGeo, chromeKnurlMat, totalDbs);

  const dbHeadGeo = new THREE.CylinderGeometry(0.072, 0.072, 0.088, 8);
  dbHeadGeo.rotateZ(Math.PI / 2);
  const dbHeads = new THREE.InstancedMesh(dbHeadGeo, rubberCastMat, totalDbs * 2);
  dbHeads.castShadow = true;

  const dbCapGeo = new THREE.CylinderGeometry(0.042, 0.042, 0.094, 12);
  dbCapGeo.rotateZ(Math.PI / 2);
  const dbCaps = new THREE.InstancedMesh(dbCapGeo, satinSteelMat, totalDbs * 2);
  dumbbellsGroup.add(dbHandles, dbHeads, dbCaps);

  const dbSpecs = [];
  rackZs.forEach((rz, rIdx) => {
    for (let t = 0; t < 3; t++) {
      const tierScale = t === 0 ? 1.18 : t === 1 ? 0.98 : 0.82;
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
      const p = easeOutCubic((progress - sp.order * 0.78) / 0.22);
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

  const otherMachinesGroup = new THREE.Group();
  group.add(otherMachinesGroup);

  const rigZs = [];
  for (let z = 3.8; z >= -16.5; z -= 2.4) rigZs.push(z);
  const rigXFront = -6.25;
  const rigXBack = -7.35;

  const uprightGeo = new THREE.BoxGeometry(0.085, 3.05, 0.085);
  const rigUprights = new THREE.InstancedMesh(uprightGeo, powderSteelMat, rigZs.length * 2);
  const footPlateGeo = new THREE.BoxGeometry(0.2, 0.025, 0.2);
  const rigFeet = new THREE.InstancedMesh(footPlateGeo, satinSteelMat, rigZs.length * 2);
  const crossBarGeo = new THREE.CylinderGeometry(0.019, 0.019, 1.12, 10);
  crossBarGeo.rotateZ(Math.PI / 2);
  const rigCrossBars = new THREE.InstancedMesh(crossBarGeo, satinSteelMat, rigZs.length * 2);

  let ui = 0;
  let cbi = 0;
  rigZs.forEach((z) => {
    [rigXFront, rigXBack].forEach((rx) => {
      dummy.position.set(rx, 1.525, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      rigUprights.setMatrixAt(ui, dummy.matrix);

      dummy.position.set(rx, 0.0125, z);
      dummy.updateMatrix();
      rigFeet.setMatrixAt(ui, dummy.matrix);
      ui++;
    });

    [2.32, 2.86].forEach((py) => {
      dummy.position.set((rigXFront + rigXBack) * 0.5, py, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      rigCrossBars.setMatrixAt(cbi++, dummy.matrix);
    });
  });
  rigUprights.instanceMatrix.needsUpdate = true;
  rigFeet.instanceMatrix.needsUpdate = true;
  rigCrossBars.instanceMatrix.needsUpdate = true;
  otherMachinesGroup.add(rigUprights, rigFeet, rigCrossBars);

  const longPullBarLen = rigZs[0] - rigZs[rigZs.length - 1];
  const longPullZ = (rigZs[0] + rigZs[rigZs.length - 1]) * 0.5;
  const monkeyBarGeo = new THREE.CylinderGeometry(0.02, 0.02, longPullBarLen, 10);
  monkeyBarGeo.rotateX(Math.PI / 2);
  [2.38, 2.92].forEach((my) => {
    const bar = new THREE.Mesh(monkeyBarGeo, chromeSmoothMat);
    bar.position.set(rigXFront, my, longPullZ);
    otherMachinesGroup.add(bar);
  });

  const powerRackZs = [2.8, -1.6, -6.0, -10.4, -14.8];
  const prX = 6.25;
  const prDepth = 1.25;
  const prWidth = 1.45;
  const prCount = powerRackZs.length;

  const prPostGeo = new THREE.BoxGeometry(0.08, 2.55, 0.08);
  const prPosts = new THREE.InstancedMesh(prPostGeo, powderSteelMat, prCount * 4);
  const prTopGeo = new THREE.BoxGeometry(prDepth, 0.08, 0.08);
  const prTops = new THREE.InstancedMesh(prTopGeo, powderSteelMat, prCount * 2);
  const prSideBarGeo = new THREE.BoxGeometry(0.06, 0.06, prWidth);
  const prSideBars = new THREE.InstancedMesh(prSideBarGeo, satinSteelMat, prCount * 4);

  const olympicBarGeo = new THREE.CylinderGeometry(0.015, 0.015, 2.2, 12);
  olympicBarGeo.rotateX(Math.PI / 2);
  const olympicBars = new THREE.InstancedMesh(olympicBarGeo, chromeKnurlMat, prCount);

  const sleeveGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.42, 12);
  sleeveGeo.rotateX(Math.PI / 2);
  const barSleeves = new THREE.InstancedMesh(sleeveGeo, chromeSmoothMat, prCount * 2);

  const plateGeo = new THREE.CylinderGeometry(0.225, 0.225, 0.048, 24);
  plateGeo.rotateX(Math.PI / 2);
  const bumperPlates = new THREE.InstancedMesh(plateGeo, rubberCastMat, prCount * 4);
  bumperPlates.castShadow = true;

  const plateRingGeo = new THREE.TorusGeometry(0.145, 0.008, 8, 24);
  plateRingGeo.rotateY(Math.PI / 2);
  const plateRings = new THREE.InstancedMesh(plateRingGeo, orangeAccentMat, prCount * 4);

  let pi = 0;
  let ti = 0;
  let sbi = 0;
  let sli = 0;
  let bpi = 0;

  powerRackZs.forEach((pz, idx) => {
    const xOffsets = [-prDepth / 2, prDepth / 2];
    const zOffsets = [-prWidth / 2, prWidth / 2];
    for (const xo of xOffsets) {
      for (const zo of zOffsets) {
        dummy.position.set(prX + xo, 1.275, pz + zo);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        prPosts.setMatrixAt(pi++, dummy.matrix);
      }
    }

    for (const zo of zOffsets) {
      dummy.position.set(prX, 2.51, pz + zo);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      prTops.setMatrixAt(ti++, dummy.matrix);
    }

    for (const xo of xOffsets) {
      for (const sy of [2.51, 0.88]) {
        dummy.position.set(prX + xo, sy, pz);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        prSideBars.setMatrixAt(sbi++, dummy.matrix);
      }
    }

    const barX = prX - prDepth / 2 - 0.06;
    const barY = 1.38;
    dummy.position.set(barX, barY, pz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    olympicBars.setMatrixAt(idx, dummy.matrix);

    for (const side of [-1, 1]) {
      dummy.position.set(barX, barY, pz + side * 0.9);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      barSleeves.setMatrixAt(sli++, dummy.matrix);

      for (let p = 0; p < 2; p++) {
        const plateZ = pz + side * (0.76 + p * 0.062);
        dummy.position.set(barX, barY, plateZ);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        bumperPlates.setMatrixAt(bpi, dummy.matrix);

        dummy.rotation.set(0, Math.PI / 2, 0);
        dummy.position.set(barX, barY, plateZ + side * 0.025);
        dummy.updateMatrix();
        plateRings.setMatrixAt(bpi, dummy.matrix);
        bpi++;
      }
    }
  });

  prPosts.instanceMatrix.needsUpdate = true;
  prTops.instanceMatrix.needsUpdate = true;
  prSideBars.instanceMatrix.needsUpdate = true;
  olympicBars.instanceMatrix.needsUpdate = true;
  barSleeves.instanceMatrix.needsUpdate = true;
  bumperPlates.instanceMatrix.needsUpdate = true;
  plateRings.instanceMatrix.needsUpdate = true;

  const barbellsGroup = new THREE.Group();
  barbellsGroup.add(olympicBars, barSleeves, bumperPlates, plateRings);
  otherMachinesGroup.add(prPosts, prTops, prSideBars, barbellsGroup);

  const benchMat = new THREE.MeshStandardMaterial({
    map: textures.leather.map,
    normalMap: textures.leather.normalMap,
    normalScale: new THREE.Vector2(0.4, 0.4),
    color: 0x1c1d21,
    roughness: 0.58,
    metalness: 0.08
  });

  [-7.2, -13.2].forEach((bz) => {
    const bench = new THREE.Group();
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.08, 1.24), benchMat);
    pad.position.set(0, 0.44, 0);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.05), powderSteelMat);
    frame.position.set(0, 0.36, 0);
    const legF = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.36, 0.07), powderSteelMat);
    legF.position.set(0, 0.18, 0.46);
    const legB = legF.clone();
    legB.position.z = -0.46;
    bench.add(pad, frame, legF, legB);
    bench.position.set(4.95, 0, bz);
    otherMachinesGroup.add(bench);
  });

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
