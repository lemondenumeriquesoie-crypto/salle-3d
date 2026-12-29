import * as THREE from 'three';

function easeOutCubic(t) {
  const c = THREE.MathUtils.clamp(t, 0, 1);
  return 1 - Math.pow(1 - c, 3);
}

export function buildGymArchitecture(scene, textures) {
  const group = new THREE.Group();
  group.name = 'GymArchitecture';

  const wallsGroup = new THREE.Group();
  const structureGroup = new THREE.Group();
  const ledHousingGroup = new THREE.Group();
  const ledEmitGroup = new THREE.Group();
  group.add(wallsGroup, structureGroup, ledHousingGroup, ledEmitGroup);

  const W = 15.6;
  const H = 5.1;
  const L = 34.0;
  const zBack = -20.5;
  const zFront = 12.5;
  const zCenter = (zBack + zFront) * 0.5;

  const wallConcreteMat = new THREE.MeshStandardMaterial({
    map: textures.wall.map,
    roughnessMap: textures.wall.roughnessMap,
    normalMap: textures.wall.normalMap,
    normalScale: new THREE.Vector2(1.05, 1.05),
    roughness: 0.9,
    metalness: 0.04,
    color: new THREE.Color(0x9ea5b2)
  });

  const backWallMat = wallConcreteMat.clone();
  backWallMat.map = textures.wall.map.clone();
  backWallMat.map.repeat.set(3, 1.8);
  backWallMat.map.needsUpdate = true;

  const ceilingConcreteMat = new THREE.MeshStandardMaterial({
    map: textures.wall.map,
    roughnessMap: textures.wall.roughnessMap,
    normalMap: textures.wall.normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.92,
    metalness: 0.05,
    color: new THREE.Color(0x6d7380)
  });

  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x16191f,
    roughness: 0.42,
    metalness: 0.85
  });

  const matteDuctMat = new THREE.MeshStandardMaterial({
    color: 0x20242b,
    roughness: 0.52,
    metalness: 0.72
  });

  const diffuserHousingMat = new THREE.MeshStandardMaterial({
    color: 0x0d0f13,
    roughness: 0.35,
    metalness: 0.88
  });

  const ledPerimMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.1, 0.52, 0.018) });
  const ledCenterMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.25, 0.56, 0.02) });
  const ledWallMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.95, 0.46, 0.015) });
  const ledFloorMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.75, 0.42, 0.014) });

  const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(L, H), wallConcreteMat);
  leftWall.position.set(-W / 2, H / 2, zCenter);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.receiveShadow = true;
  wallsGroup.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(L, H), wallConcreteMat);
  rightWall.position.set(W / 2, H / 2, zCenter);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.receiveShadow = true;
  wallsGroup.add(rightWall);

  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(W, H), backWallMat);
  backWall.position.set(0, H / 2, zBack);
  backWall.receiveShadow = true;
  wallsGroup.add(backWall);

  const ribGeo = new THREE.BoxGeometry(0.42, H, 0.28);
  const ribCount = 9;
  const backRibs = new THREE.InstancedMesh(ribGeo, wallConcreteMat, ribCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < ribCount; i++) {
    dummy.position.set(-6.4 + i * 1.6, H / 2, zBack + 0.14);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    backRibs.setMatrixAt(i, dummy.matrix);
  }
  backRibs.instanceMatrix.needsUpdate = true;
  wallsGroup.add(backRibs);

  const frontWall = new THREE.Mesh(new THREE.PlaneGeometry(W, H), backWallMat);
  frontWall.position.set(0, H / 2, zFront);
  frontWall.rotation.y = Math.PI;
  wallsGroup.add(frontWall);

  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(W, L), ceilingConcreteMat);
  ceiling.position.set(0, H, zCenter);
  ceiling.rotation.x = Math.PI / 2;
  wallsGroup.add(ceiling);

  const baseGeoSide = new THREE.BoxGeometry(0.18, 0.26, L);
  const baseL = new THREE.Mesh(baseGeoSide, darkSteelMat);
  baseL.position.set(-W / 2 + 0.09, 0.13, zCenter);
  const baseR = baseL.clone();
  baseR.position.x = W / 2 - 0.09;
  wallsGroup.add(baseL, baseR);

  const bayZs = [];
  for (let z = zBack + 2.5; z <= zFront - 1.5; z += 4.2) bayZs.push(z);

  const colWebGeo = new THREE.BoxGeometry(0.22, H, 0.28);
  const colMesh = new THREE.InstancedMesh(colWebGeo, darkSteelMat, bayZs.length * 2);
  const trussGeo = new THREE.BoxGeometry(W - 0.2, 0.28, 0.22);
  const trussMesh = new THREE.InstancedMesh(trussGeo, darkSteelMat, bayZs.length);

  function updateStructureMatrices(progress) {
    let ci = 0;
    bayZs.forEach((z, idx) => {
      const delay = (idx / Math.max(1, bayZs.length - 1)) * 0.55;
      const localP = easeOutCubic((progress - delay) / 0.45);
      const colScaleY = Math.max(0.001, localP);
      const colY = (H * colScaleY) * 0.5;

      dummy.position.set(-W / 2 + 0.14, colY, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(localP > 0.01 ? 1 : 0.001, colScaleY, localP > 0.01 ? 1 : 0.001);
      dummy.updateMatrix();
      colMesh.setMatrixAt(ci++, dummy.matrix);

      dummy.position.set(W / 2 - 0.14, colY, z);
      dummy.updateMatrix();
      colMesh.setMatrixAt(ci++, dummy.matrix);

      const girderP = easeOutCubic((progress - delay - 0.12) / 0.38);
      dummy.position.set(0, H - 0.18 + (1 - girderP) * 0.65, z);
      dummy.scale.set(Math.max(0.001, girderP), girderP > 0.01 ? 1 : 0.001, girderP > 0.01 ? 1 : 0.001);
      dummy.updateMatrix();
      trussMesh.setMatrixAt(idx, dummy.matrix);
    });
    colMesh.instanceMatrix.needsUpdate = true;
    trussMesh.instanceMatrix.needsUpdate = true;
  }
  updateStructureMatrices(1);
  structureGroup.add(colMesh, trussMesh);

  const ductsGroup = new THREE.Group();
  const ductGeo = new THREE.CylinderGeometry(0.24, 0.24, L - 1, 16);
  ductGeo.rotateX(Math.PI / 2);
  [-3.8, 3.8].forEach((dx) => {
    const duct = new THREE.Mesh(ductGeo, matteDuctMat);
    duct.position.set(dx, H - 0.56, zCenter);
    ductsGroup.add(duct);
  });

  const pipeGeo = new THREE.CylinderGeometry(0.032, 0.032, L - 1, 8);
  pipeGeo.rotateX(Math.PI / 2);
  [-0.55, 0.55].forEach((px) => {
    const pipe = new THREE.Mesh(pipeGeo, darkSteelMat);
    pipe.position.set(px, H - 0.22, zCenter);
    ductsGroup.add(pipe);
  });
  structureGroup.add(ductsGroup);

  const ledY = H - 0.34;
  const perimX = W / 2 - 0.62;
  const perimZStart = zBack + 0.65;
  const perimZEnd = 6.2;
  const perimLen = perimZEnd - perimZStart;
  const perimZMid = (perimZStart + perimZEnd) * 0.5;

  function addLedBar(w, h, d, x, y, z, mat, withHousing = true) {
    if (withHousing) {
      const house = new THREE.Mesh(
        new THREE.BoxGeometry(w + 0.04, h + 0.03, d + 0.04),
        diffuserHousingMat
      );
      house.position.set(x, y + (y > 2.5 ? 0.025 : -0.015), z);
      ledHousingGroup.add(house);
    }
    const bar = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    bar.position.set(x, y, z);
    ledEmitGroup.add(bar);
    return bar;
  }

  addLedBar(0.072, 0.042, perimLen, -perimX, ledY, perimZMid, ledPerimMat);
  addLedBar(0.072, 0.042, perimLen, perimX, ledY, perimZMid, ledPerimMat);
  addLedBar(perimX * 2 + 0.07, 0.042, 0.072, 0, ledY, perimZStart, ledPerimMat);
  addLedBar(perimX * 2 + 0.07, 0.042, 0.072, 0, ledY, perimZEnd, ledPerimMat);

  addLedBar(0.088, 0.044, perimLen, 0, ledY + 0.02, perimZMid, ledCenterMat);
  addLedBar(W - 1.0, 0.062, 0.05, 0, 2.15, zBack + 0.34, ledWallMat);

  const channelX = 2.08;
  const floorZStart = -18.8;
  const floorZEnd = 4.6;
  const floorLedLen = floorZEnd - floorZStart;
  const floorLedZ = (floorZStart + floorZEnd) * 0.5;
  [-channelX, channelX].forEach((cx) => {
    const track = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.008, floorLedLen),
      diffuserHousingMat
    );
    track.position.set(cx, 0.004, floorLedZ);
    ledHousingGroup.add(track);

    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(0.038, 0.01, floorLedLen - 0.06),
      ledFloorMat
    );
    strip.position.set(cx, 0.006, floorLedZ);
    ledEmitGroup.add(strip);
  });

  const crossTrack = new THREE.Mesh(new THREE.BoxGeometry(channelX * 2 + 0.1, 0.008, 0.1), diffuserHousingMat);
  crossTrack.position.set(0, 0.004, -5.8);
  ledHousingGroup.add(crossTrack);
  const crossStrip = new THREE.Mesh(new THREE.BoxGeometry(channelX * 2, 0.01, 0.038), ledFloorMat);
  crossStrip.position.set(0, 0.006, -5.8);
  ledEmitGroup.add(crossStrip);

  const hemiLight = new THREE.HemisphereLight(0x6c7c94, 0x261c14, 0.62);
  group.add(hemiLight);

  const workLight = new THREE.DirectionalLight(0x98b4dc, 0.0);
  workLight.position.set(-2.0, 4.5, 5.0);
  group.add(workLight);

  const overheadSpine = new THREE.DirectionalLight(0xff8c14, 0.55);
  overheadSpine.position.set(0.25, 4.8, -1.5);
  group.add(overheadSpine);

  const heroKey = new THREE.SpotLight(0xfff0df, 20.0, 15, Math.PI * 0.30, 0.78, 1.4);
  heroKey.position.set(-1.55, 2.85, 2.95);
  heroKey.target.position.set(0, 0.52, 0);
  heroKey.castShadow = true;
  heroKey.shadow.mapSize.set(1024, 1024);
  heroKey.shadow.camera.near = 0.8;
  heroKey.shadow.camera.far = 9.5;
  heroKey.shadow.bias = -0.00035;
  heroKey.shadow.normalBias = 0.018;
  group.add(heroKey, heroKey.target);

  const heroRim = new THREE.SpotLight(0xff7800, 24.0, 14, Math.PI * 0.28, 0.72, 1.4);
  heroRim.position.set(0.85, 2.35, -2.65);
  heroRim.target.position.set(0, 0.62, 0);
  heroRim.castShadow = false;
  group.add(heroRim, heroRim.target);

  const mascotLowAccent = new THREE.PointLight(0xffe6cc, 5.2, 5.5, 1.5);
  mascotLowAccent.position.set(0.85, 0.92, 2.15);
  group.add(mascotLowAccent);

  const coolKicker = new THREE.PointLight(0xd4dce8, 3.8, 8.0, 1.5);
  coolKicker.position.set(2.35, 1.65, 1.65);
  group.add(coolKicker);

  const hallGlow = new THREE.PointLight(0xff8414, 18.0, 18, 1.45);
  hallGlow.position.set(0, 3.4, -9.8);
  group.add(hallGlow);

  const leftWingLight = new THREE.PointLight(0xff9636, 17.5, 13, 1.45);
  leftWingLight.position.set(-3.1, 2.65, -0.8);
  group.add(leftWingLight);

  const rightWingLight = new THREE.PointLight(0xff9a3c, 19.0, 13, 1.45);
  rightWingLight.position.set(3.1, 2.55, -0.8);
  group.add(rightWingLight);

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

      const pFloor = easeOutCubic((lp - 0.15) / 0.3);
      const pWall = easeOutCubic((lp - 0.32) / 0.3);
      const pPerim = easeOutCubic((lp - 0.5) / 0.3);
      const pCenter = easeOutCubic((lp - 0.68) / 0.32);

      ledEmitGroup.visible = lp > 0.12;
      ledFloorMat.color.setRGB(1.75 * pFloor, 0.42 * pFloor, 0.014 * pFloor);
      ledWallMat.color.setRGB(1.95 * pWall, 0.46 * pWall, 0.015 * pWall);
      ledPerimMat.color.setRGB(2.1 * pPerim, 0.52 * pPerim, 0.018 * pPerim);
      ledCenterMat.color.setRGB(2.25 * pCenter, 0.56 * pCenter, 0.02 * pCenter);

      const overallLight = easeOutCubic((lp - 0.15) / 0.85);
      workLight.intensity = 1.0 * (1 - overallLight);
      hemiLight.intensity = 0.62 + 0.18 * (1 - overallLight);

      overheadSpine.intensity = 0.55 * overallLight;
      heroKey.intensity = 20.0 * (0.25 + 0.75 * overallLight);
      heroRim.intensity = 24.0 * overallLight;
      mascotLowAccent.intensity = 5.2 * (0.25 + 0.75 * overallLight);
      coolKicker.intensity = 3.8 * (0.35 + 0.65 * overallLight);
      hallGlow.intensity = 18.0 * overallLight;
      leftWingLight.intensity = 17.5 * overallLight;
      rightWingLight.intensity = 19.0 * overallLight;
    }
  }

  scene.add(group);
  return { group, ledY, zBack, zFront, W, H, L, setBuildState };
}
