import * as THREE from 'three';

function applyOrganicFolds(geo, amp = 0.006, freqY = 18, freqAngle = 5, seed = 0) {
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const angle = Math.atan2(v.z, v.x);
    const r = Math.hypot(v.x, v.z);
    if (r < 0.002) continue;
    const wave =
      Math.sin(v.y * freqY + Math.sin(angle * 2.0 + seed) * 1.4) * 0.55 +
      Math.cos(angle * freqAngle + v.y * (freqY * 0.45) + seed) * 0.45;
    const scale = 1.0 + (wave * amp) / Math.max(r, 0.03);
    pos.setXYZ(i, v.x * scale, v.y, v.z * scale);
  }
  geo.computeVertexNormals();
  return geo;
}

export function buildRobotMascot(scene, textures) {
  const root = new THREE.Group();
  root.name = 'RobotMascot';
  root.position.set(0, 0, -14.8);

  const leatherMat = new THREE.MeshPhysicalMaterial({
    map: textures.leather.map,
    roughnessMap: textures.leather.roughnessMap,
    normalMap: textures.leather.normalMap,
    normalScale: new THREE.Vector2(0.45, 0.45),
    color: new THREE.Color(0x34363c),
    roughness: 0.44,
    metalness: 0.06,
    clearcoat: 0.28,
    clearcoatRoughness: 0.32,
    sheen: 0.10,
    sheenRoughness: 0.58,
    sheenColor: new THREE.Color(0x5a5652),
    envMapIntensity: 0.85
  });

  const ribbedKnitMat = new THREE.MeshStandardMaterial({
    map: textures.knit.map,
    normalMap: textures.knit.normalMap,
    normalScale: new THREE.Vector2(0.5, 0.5),
    color: 0x343840,
    roughness: 0.90,
    metalness: 0.02,
    envMapIntensity: 0.52
  });

  const helmetMat = new THREE.MeshPhysicalMaterial({
    map: textures.helmet.map,
    roughnessMap: textures.helmet.roughnessMap,
    normalMap: textures.helmet.normalMap,
    normalScale: new THREE.Vector2(0.32, 0.32),
    color: new THREE.Color(0x4c5462),
    roughness: 0.36,
    metalness: 0.52,
    clearcoat: 0.34,
    clearcoatRoughness: 0.26,
    envMapIntensity: 0.95
  });

  const darkTrimMetalMat = new THREE.MeshStandardMaterial({
    color: 0x242932,
    roughness: 0.34,
    metalness: 0.84,
    envMapIntensity: 0.88
  });

  const zipperMetalMat = new THREE.MeshStandardMaterial({
    color: 0xa4aebc,
    roughness: 0.22,
    metalness: 0.94,
    envMapIntensity: 1.1
  });

  const brassMetalMat = new THREE.MeshStandardMaterial({
    color: 0x947448,
    roughness: 0.28,
    metalness: 0.88,
    envMapIntensity: 1.1
  });

  const visorGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x06080d,
    roughness: 0.10,
    metalness: 0.08,
    clearcoat: 0.80,
    clearcoatRoughness: 0.08,
    reflectivity: 0.6,
    envMapIntensity: 0.72
  });

  const amberLensMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0xc86a18),
    emissive: new THREE.Color(0x1a0a00),
    emissiveIntensity: 0.14,
    roughness: 0.07,
    metalness: 0.32,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    ior: 1.62,
    reflectivity: 1.0,
    envMapIntensity: 1.25
  });

  const ledEyeMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(1.52, 0.56, 0.08)
  });

  const ledMouthMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(1.40, 0.50, 0.07)
  });

  const pantsMat = new THREE.MeshStandardMaterial({
    map: textures.tactical.pantsMap,
    normalMap: textures.tactical.pantsNormal,
    normalScale: new THREE.Vector2(0.42, 0.42),
    color: 0x404652,
    roughness: 0.84,
    metalness: 0.05,
    envMapIntensity: 0.58
  });

  const kneePadMat = new THREE.MeshStandardMaterial({
    color: 0x242830,
    roughness: 0.44,
    metalness: 0.32,
    envMapIntensity: 0.78
  });

  const bootUpperMat = new THREE.MeshStandardMaterial({
    map: textures.tactical.bootMap,
    normalMap: textures.leather.normalMap,
    normalScale: new THREE.Vector2(0.3, 0.3),
    color: 0x48423e,
    roughness: 0.64,
    metalness: 0.08,
    envMapIntensity: 0.62
  });

  const bootSoleMat = new THREE.MeshStandardMaterial({
    map: textures.tactical.bootMap,
    color: 0x2f2d2b,
    roughness: 0.84,
    metalness: 0.05,
    envMapIntensity: 0.50
  });

  const hexPatchMat = new THREE.MeshStandardMaterial({
    map: textures.hexPatch,
    emissive: new THREE.Color(0xff8418),
    emissiveMap: textures.hexPatch,
    emissiveIntensity: 0.30,
    transparent: true,
    alphaTest: 0.15,
    roughness: 0.62,
    metalness: 0.1
  });

  function setShadow(obj, cast = true, receive = true) {
    obj.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = cast;
        child.receiveShadow = receive;
      }
    });
    return obj;
  }

  const bootsGroup = new THREE.Group();
  [-1, 1].forEach((side) => {
    const boot = new THREE.Group();
    boot.position.set(side * 0.128, 0, 0.01);
    boot.rotation.y = side * 0.14;

    const soleMain = new THREE.Mesh(new THREE.BoxGeometry(0.118, 0.036, 0.228), bootSoleMat);
    soleMain.position.set(0, 0.022, 0.028);
    boot.add(soleMain);

    const soleToe = new THREE.Mesh(new THREE.CylinderGeometry(0.059, 0.062, 0.036, 18), bootSoleMat);
    soleToe.position.set(0, 0.022, 0.132);
    boot.add(soleToe);

    const lugGeo = new THREE.BoxGeometry(0.128, 0.016, 0.018);
    for (let z = -0.07; z <= 0.14; z += 0.034) {
      const lug = new THREE.Mesh(lugGeo, bootSoleMat);
      lug.position.set(0, 0.008, z);
      boot.add(lug);
    }

    const vamp = new THREE.Mesh(new THREE.BoxGeometry(0.104, 0.068, 0.165), bootUpperMat);
    vamp.position.set(0, 0.068, 0.024);
    boot.add(vamp);

    const toeCap = new THREE.Mesh(new THREE.SphereGeometry(0.054, 18, 14), bootUpperMat);
    toeCap.scale.set(1.0, 0.72, 1.15);
    toeCap.position.set(0, 0.064, 0.115);
    boot.add(toeCap);

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.056, 0.115, 18), bootUpperMat);
    shaft.position.set(0, 0.132, -0.015);
    boot.add(shaft);

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.053, 0.014, 10, 20), bootSoleMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.186, -0.015);
    boot.add(collar);

    const laceGeo = new THREE.CylinderGeometry(0.004, 0.004, 0.048, 6);
    laceGeo.rotateZ(Math.PI / 2);
    for (let i = 0; i < 4; i++) {
      const lace = new THREE.Mesh(laceGeo, bootSoleMat);
      lace.position.set(0, 0.092 + i * 0.022, 0.048 - i * 0.004);
      boot.add(lace);
    }

    bootsGroup.add(boot);
  });
  setShadow(bootsGroup);
  root.add(bootsGroup);

  const legsGroup = new THREE.Group();
  [-1, 1].forEach((side) => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.118, 0, -0.005);

    const shinGeo = applyOrganicFolds(new THREE.CylinderGeometry(0.068, 0.072, 0.165, 22, 10), 0.005, 24, 5, side);
    const shin = new THREE.Mesh(shinGeo, pantsMat);
    shin.position.set(0, 0.245, 0);
    leg.add(shin);

    const kneePad = new THREE.Mesh(new THREE.SphereGeometry(0.048, 16, 12), kneePadMat);
    kneePad.scale.set(1.05, 1.15, 0.55);
    kneePad.position.set(0, 0.33, 0.056);
    leg.add(kneePad);

    const thighGeo = applyOrganicFolds(new THREE.CylinderGeometry(0.086, 0.071, 0.165, 22, 10), 0.006, 20, 4, side * 2);
    const thigh = new THREE.Mesh(thighGeo, pantsMat);
    thigh.position.set(-side * 0.008, 0.398, 0);
    leg.add(thigh);

    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.095, 0.078), pantsMat);
    pocket.position.set(side * 0.078, 0.382, 0.005);
    leg.add(pocket);
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.022, 0.082), kneePadMat);
    flap.position.set(side * 0.079, 0.422, 0.005);
    leg.add(flap);

    legsGroup.add(leg);
  });

  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.168, 0.158, 0.09, 24), pantsMat);
  pelvis.scale.set(1.08, 1, 0.78);
  pelvis.position.set(0, 0.46, 0);
  legsGroup.add(pelvis);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.172, 0.172, 0.032, 26), kneePadMat);
  belt.scale.set(1.08, 1, 0.79);
  belt.position.set(0, 0.478, 0);
  legsGroup.add(belt);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.038, 0.018), darkTrimMetalMat);
  buckle.position.set(0, 0.478, 0.136);
  legsGroup.add(buckle);

  setShadow(legsGroup);
  root.add(legsGroup);

  const upperBody = new THREE.Group();
  upperBody.position.set(0, 0.48, 0);
  root.add(upperBody);

  const jacketGroup = new THREE.Group();

  const waistHem = new THREE.Mesh(new THREE.CylinderGeometry(0.174, 0.162, 0.054, 28), ribbedKnitMat);
  waistHem.scale.set(1.12, 1, 0.8);
  waistHem.position.set(0, 0.022, 0);
  jacketGroup.add(waistHem);

  const torsoProfile = [
    new THREE.Vector2(0.168, 0.035),
    new THREE.Vector2(0.194, 0.095),
    new THREE.Vector2(0.205, 0.175),
    new THREE.Vector2(0.196, 0.245),
    new THREE.Vector2(0.168, 0.285),
    new THREE.Vector2(0.092, 0.302)
  ];
  const rawTorsoGeo = new THREE.LatheGeometry(torsoProfile, 40);
  rawTorsoGeo.scale(1.12, 1.0, 0.78);
  applyOrganicFolds(rawTorsoGeo, 0.0045, 20, 5, 1.3);
  const torsoMesh = new THREE.Mesh(rawTorsoGeo, leatherMat);
  jacketGroup.add(torsoMesh);

  [-1, 1].forEach((side) => {
    const lapelRidge = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.013, 0.255, 10), leatherMat);
    lapelRidge.position.set(side * 0.016, 0.162, 0.151);
    lapelRidge.rotation.x = -0.05;
    jacketGroup.add(lapelRidge);

    const welt = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.082, 0.018), leatherMat);
    welt.position.set(side * 0.118, 0.105, 0.132);
    welt.rotation.set(-0.08, side * 0.42, -side * 0.32);
    jacketGroup.add(welt);
  });

  const zipBacking = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.272, 0.008), kneePadMat);
  zipBacking.position.set(0, 0.154, 0.157);
  zipBacking.rotation.x = -0.04;
  jacketGroup.add(zipBacking);

  const toothGeo = new THREE.BoxGeometry(0.0085, 0.0036, 0.007);
  const teethCount = 34;
  const zipTeeth = new THREE.InstancedMesh(toothGeo, zipperMetalMat, teethCount);
  const zDummy = new THREE.Object3D();
  for (let i = 0; i < teethCount; i++) {
    const ty = 0.028 + i * 0.0076;
    const tz = 0.16 + Math.sin((ty / 0.28) * Math.PI) * 0.007;
    zDummy.position.set((i % 2 === 0 ? -1 : 1) * 0.0012, ty, tz);
    zDummy.rotation.set(0, 0, 0);
    zDummy.updateMatrix();
    zipTeeth.setMatrixAt(i, zDummy.matrix);
  }
  zipTeeth.instanceMatrix.needsUpdate = true;
  jacketGroup.add(zipTeeth);

  const zipSlider = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.02, 0.014), zipperMetalMat);
  zipSlider.position.set(0, 0.258, 0.162);
  jacketGroup.add(zipSlider);

  const zipPull = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.026, 0.004), zipperMetalMat);
  zipPull.position.set(0, 0.24, 0.17);
  zipPull.rotation.x = 0.24;
  jacketGroup.add(zipPull);

  const collarMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.108, 0.048, 28, 1, false), ribbedKnitMat);
  collarMesh.scale.set(1.06, 1, 0.94);
  collarMesh.position.set(0, 0.3, -0.004);
  jacketGroup.add(collarMesh);

  const patchGeo = new THREE.PlaneGeometry(0.068, 0.068);
  const patchMesh = new THREE.Mesh(patchGeo, hexPatchMat);
  patchMesh.position.set(0.112, 0.205, 0.146);
  patchMesh.rotation.set(-0.14, 0.44, 0.04);
  jacketGroup.add(patchMesh);

  const patchBack = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.033, 0.005, 6), kneePadMat);
  patchBack.rotation.set(Math.PI / 2 - 0.14, 0.0, -0.44);
  patchBack.position.set(0.11, 0.204, 0.142);
  jacketGroup.add(patchBack);

  const arms = [];
  [-1, 1].forEach((side) => {
    const armRoot = new THREE.Group();
    armRoot.position.set(side * 0.192, 0.222, 0.004);
    armRoot.rotation.z = side * 0.14;
    armRoot.rotation.x = 0.04;

    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.064, 20, 16), leatherMat);
    shoulder.scale.set(0.92, 0.84, 0.92);
    armRoot.add(shoulder);

    const upperSleeveGeo = applyOrganicFolds(
      new THREE.CylinderGeometry(0.06, 0.055, 0.155, 22, 10),
      0.0038,
      24,
      4,
      side * 3.1
    );
    const upperSleeve = new THREE.Mesh(upperSleeveGeo, leatherMat);
    upperSleeve.position.set(0, -0.088, 0);
    armRoot.add(upperSleeve);

    if (side === 1) {
      const sleevePocket = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.068, 0.048), leatherMat);
      sleevePocket.position.set(0.058, -0.072, 0.006);
      armRoot.add(sleevePocket);
      const sleeveZip = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.052, 0.006), zipperMetalMat);
      sleeveZip.position.set(0.068, -0.072, 0.022);
      armRoot.add(sleeveZip);
    }

    const forearm = new THREE.Group();
    forearm.position.set(0, -0.165, 0);
    forearm.rotation.x = -0.22;
    forearm.rotation.z = -side * 0.12;
    armRoot.add(forearm);

    const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.057, 16, 12), leatherMat);
    forearm.add(elbow);

    const lowerSleeveGeo = applyOrganicFolds(
      new THREE.CylinderGeometry(0.058, 0.047, 0.132, 20, 8),
      0.0045,
      28,
      5,
      side * 5.2
    );
    const lowerSleeve = new THREE.Mesh(lowerSleeveGeo, leatherMat);
    lowerSleeve.position.set(0, -0.066, 0);
    forearm.add(lowerSleeve);

    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.042, 0.042, 20), ribbedKnitMat);
    cuff.position.set(0, -0.145, 0);
    forearm.add(cuff);

    const hand = new THREE.Group();
    hand.position.set(0, -0.184, 0.006);
    forearm.add(hand);

    const wristJoint = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.024, 14), darkTrimMetalMat);
    wristJoint.position.set(0, 0.016, 0);
    hand.add(wristJoint);

    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.052, 0.032), helmetMat);
    palm.position.set(0, -0.014, 0);
    hand.add(palm);

    const knuckle = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.014, 0.012), darkTrimMetalMat);
    knuckle.position.set(0, -0.034, 0.014);
    hand.add(knuckle);

    for (let f = 0; f < 4; f++) {
      const fx = -0.016 + f * 0.0108;
      const f1 = new THREE.Mesh(new THREE.CylinderGeometry(0.0052, 0.0048, 0.028, 8), darkTrimMetalMat);
      f1.position.set(fx, -0.048, 0.006);
      f1.rotation.x = -0.35;
      hand.add(f1);

      const f2 = new THREE.Mesh(new THREE.CylinderGeometry(0.0046, 0.0042, 0.022, 8), helmetMat);
      f2.position.set(fx, -0.064, 0.014);
      f2.rotation.x = -0.82;
      hand.add(f2);
    }

    const thumb = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.0052, 0.032, 8), darkTrimMetalMat);
    thumb.position.set(-side * 0.026, -0.028, 0.018);
    thumb.rotation.set(-0.4, 0, side * 0.45);
    hand.add(thumb);

    jacketGroup.add(armRoot);
    arms.push(armRoot);
  });

  setShadow(jacketGroup);
  upperBody.add(jacketGroup);

  const neckGroup = new THREE.Group();
  neckGroup.position.set(0, 0.312, 0);
  upperBody.add(neckGroup);

  for (let i = 0; i < 4; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.0085, 8, 20), darkTrimMetalMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = i * 0.013;
    neckGroup.add(ring);
  }
  const neckCore = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.044, 0.06, 16), kneePadMat);
  neckCore.position.y = 0.02;
  neckGroup.add(neckCore);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.136, 0.004);
  neckGroup.add(headGroup);

  const helmetShell = new THREE.Mesh(new THREE.SphereGeometry(0.138, 36, 28), helmetMat);
  helmetShell.scale.set(1.06, 0.92, 0.98);
  headGroup.add(helmetShell);

  const jawGuard = new THREE.Mesh(new THREE.CylinderGeometry(0.122, 0.106, 0.072, 28), helmetMat);
  jawGuard.scale.set(1.05, 1, 0.94);
  jawGuard.position.set(0, -0.064, 0.008);
  headGroup.add(jawGuard);

  const crestRidge = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.014, 0.165), darkTrimMetalMat);
  crestRidge.position.set(0, 0.122, -0.015);
  headGroup.add(crestRidge);

  const bezelRing = new THREE.Mesh(new THREE.TorusGeometry(0.104, 0.016, 14, 32), darkTrimMetalMat);
  bezelRing.scale.set(1.16, 0.78, 0.72);
  bezelRing.position.set(0, -0.018, 0.112);
  headGroup.add(bezelRing);

  const visorMesh = new THREE.Mesh(new THREE.SphereGeometry(0.118, 32, 24), visorGlassMat);
  visorMesh.scale.set(1.04, 0.74, 0.42);
  visorMesh.position.set(0, -0.018, 0.088);
  headGroup.add(visorMesh);

  const faceLeds = new THREE.Group();
  faceLeds.position.set(0, -0.018, 0.139);
  headGroup.add(faceLeds);

  const eyeMeshes = [];
  [-1, 1].forEach((side) => {
    const eyePivot = new THREE.Group();
    eyePivot.position.set(side * 0.044, 0.015, -0.003);
    eyePivot.rotation.y = side * 0.16;

    const eyeGeo = new THREE.CapsuleGeometry(0.0135, 0.015, 8, 16);
    const eye = new THREE.Mesh(eyeGeo, ledEyeMat);
    eye.scale.set(1.05, 1.0, 0.35);
    eyePivot.add(eye);

    faceLeds.add(eyePivot);
    eyeMeshes.push(eyePivot);
  });

  const smileSegments = 9;
  const smileGeo = new THREE.BoxGeometry(0.0085, 0.0068, 0.004);
  for (let i = 0; i < smileSegments; i++) {
    const t = (i / (smileSegments - 1)) * 2 - 1;
    const sx = t * 0.042;
    const sy = -0.032 + t * t * 0.014;
    const sz = -t * t * 0.008;
    const dot = new THREE.Mesh(smileGeo, ledMouthMat);
    dot.position.set(sx, sy, sz);
    dot.rotation.set(0, t * 0.28, t * 0.32);
    faceLeds.add(dot);
  }

  const faceGlowLight = new THREE.PointLight(0xff8c14, 0.22, 0.85, 2.0);
  faceGlowLight.position.set(0, -0.07, 0.24);
  headGroup.add(faceGlowLight);

  const gogglesGroup = new THREE.Group();
  gogglesGroup.position.set(0, 0.072, 0.004);
  gogglesGroup.rotation.x = -0.22;
  headGroup.add(gogglesGroup);

  const strap = new THREE.Mesh(new THREE.TorusGeometry(0.144, 0.015, 10, 40), leatherMat);
  strap.rotation.x = Math.PI / 2;
  strap.scale.set(1.04, 0.96, 1.35);
  strap.position.set(0, 0.006, -0.006);
  gogglesGroup.add(strap);

  [-1, 1].forEach((side) => {
    const sBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.032, 0.028), brassMetalMat);
    sBuckle.position.set(side * 0.148, 0.006, 0.012);
    gogglesGroup.add(sBuckle);
  });

  [-1, 1].forEach((side) => {
    const cup = new THREE.Group();
    cup.position.set(side * 0.056, 0.008, 0.124);
    cup.rotation.y = side * 0.3;

    const cushion = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.012, 12, 28), leatherMat);
    cushion.position.z = -0.008;
    cup.add(cushion);

    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.045, 0.024, 28, 1, true), brassMetalMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.z = 0.006;
    cup.add(rim);

    const frontBezel = new THREE.Mesh(new THREE.TorusGeometry(0.041, 0.0055, 10, 28), darkTrimMetalMat);
    frontBezel.position.z = 0.018;
    cup.add(frontBezel);

    const lens = new THREE.Mesh(new THREE.SphereGeometry(0.04, 24, 18), amberLensMat);
    lens.scale.set(1.0, 1.0, 0.34);
    lens.position.z = 0.014;
    cup.add(lens);

    gogglesGroup.add(cup);
  });

  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.013, 0.012), brassMetalMat);
  bridge.position.set(0, 0.012, 0.144);
  gogglesGroup.add(bridge);

  const antennas = [];
  [-1, 1].forEach((side) => {
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.04, 0.026, 20), darkTrimMetalMat);
    pod.rotation.z = Math.PI / 2;
    pod.position.set(side * 0.148, -0.005, -0.005);
    headGroup.add(pod);

    const podCap = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.032, 16), helmetMat);
    podCap.rotation.z = Math.PI / 2;
    podCap.position.set(side * 0.15, -0.005, -0.005);
    headGroup.add(podCap);

    const antPivot = new THREE.Group();
    antPivot.position.set(side * 0.158, 0.012, -0.012);
    antPivot.rotation.z = -side * 0.12;
    antPivot.rotation.x = -0.08;

    const antBase = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.011, 0.022, 10), brassMetalMat);
    antBase.position.y = 0.011;
    antPivot.add(antBase);

    const antRod = new THREE.Mesh(new THREE.CylinderGeometry(0.0024, 0.0044, 0.145, 8), darkTrimMetalMat);
    antRod.position.y = 0.092;
    antPivot.add(antRod);

    const antTip = new THREE.Mesh(new THREE.SphereGeometry(0.0062, 12, 10), brassMetalMat);
    antTip.position.y = 0.166;
    antPivot.add(antTip);

    headGroup.add(antPivot);
    antennas.push(antPivot);
  });

  setShadow(neckGroup);

  const contactGroup = new THREE.Group();
  const footShadowMat = new THREE.MeshBasicMaterial({
    map: textures.sprites.contactShadowTex,
    transparent: true,
    opacity: 0.72,
    depthWrite: false
  });
  const bootShadowGeo = new THREE.PlaneGeometry(0.32, 0.42);
  bootShadowGeo.rotateX(-Math.PI / 2);

  [-1, 1].forEach((side) => {
    const s = new THREE.Mesh(bootShadowGeo, footShadowMat);
    s.position.set(side * 0.128, 0.0028, 0.025);
    s.rotation.y = side * 0.14;
    contactGroup.add(s);
  });

  const poolGeo = new THREE.PlaneGeometry(0.92, 0.78);
  poolGeo.rotateX(-Math.PI / 2);
  const poolShadow = new THREE.Mesh(
    poolGeo,
    new THREE.MeshBasicMaterial({
      map: textures.sprites.contactShadowTex,
      transparent: true,
      opacity: 0.56,
      depthWrite: false
    })
  );
  poolShadow.position.set(0, 0.0022, 0.02);
  contactGroup.add(poolShadow);
  root.add(contactGroup);

  scene.add(root);

  let nextBlink = 3.2;
  let blinkTimer = 0;
  let buildProgress = 1.0;

  function easeOutCubic(t) {
    const c = THREE.MathUtils.clamp(t, 0, 1);
    return 1 - Math.pow(1 - c, 3);
  }

  function setBuildProgress(p) {
    buildProgress = THREE.MathUtils.clamp(p, 0, 1);
    root.visible = buildProgress > 0.005;
    if (!root.visible) return;

    const shadowP = easeOutCubic(buildProgress / 0.16);
    contactGroup.visible = shadowP > 0.01;
    footShadowMat.opacity = 0.72 * shadowP;
    poolShadow.material.opacity = 0.56 * shadowP;

    const bootsP = easeOutCubic((buildProgress - 0.10) / 0.22);
    bootsGroup.visible = bootsP > 0.01;
    bootsGroup.position.y = -(1 - bootsP) * 0.18;
    bootsGroup.scale.setScalar(Math.max(0.001, 0.4 + 0.6 * bootsP));

    const legsP = easeOutCubic((buildProgress - 0.26) / 0.22);
    legsGroup.visible = legsP > 0.01;
    legsGroup.position.y = -(1 - legsP) * 0.24;
    legsGroup.scale.set(1, Math.max(0.001, legsP), 1);

    const jacketP = easeOutCubic((buildProgress - 0.44) / 0.24);
    jacketGroup.visible = jacketP > 0.01;
    jacketGroup.position.y = (1 - jacketP) * 0.28;
    jacketGroup.scale.setScalar(Math.max(0.001, 0.35 + 0.65 * jacketP));

    const headP = easeOutCubic((buildProgress - 0.64) / 0.22);
    neckGroup.visible = headP > 0.01;
    neckGroup.position.y = 0.312 + (1 - headP) * 0.32;
    neckGroup.scale.setScalar(Math.max(0.001, 0.35 + 0.65 * headP));

    const ledP = easeOutCubic((buildProgress - 0.82) / 0.18);
    faceLeds.visible = ledP > 0.02;
    ledEyeMat.color.setRGB(1.52 * ledP, 0.56 * ledP, 0.08 * ledP);
    ledMouthMat.color.setRGB(1.40 * ledP, 0.50 * ledP, 0.07 * ledP);
    faceGlowLight.intensity = 0.22 * ledP;
  }

  function update(elapsed, delta) {
    if (buildProgress < 0.995) {
      upperBody.position.y = 0.48;
      headGroup.rotation.set(0, 0, 0);
      return;
    }

    const breath = Math.sin(elapsed * 1.45);
    upperBody.position.y = 0.48 + breath * 0.0028;

    headGroup.rotation.y = Math.sin(elapsed * 0.45) * 0.045;
    headGroup.rotation.z = Math.cos(elapsed * 0.62) * 0.018;
    headGroup.rotation.x = Math.sin(elapsed * 0.7) * 0.014;

    antennas.forEach((ant, idx) => {
      const side = idx === 0 ? -1 : 1;
      ant.rotation.z = -side * 0.12 + Math.sin(elapsed * 2.1 + idx) * 0.018;
    });

    nextBlink -= delta;
    if (nextBlink <= 0) {
      blinkTimer = 0.16;
      nextBlink = 3.6 + ((Math.sin(elapsed * 17.3) * 0.5 + 0.5) * 2.8);
    }
    if (blinkTimer > 0) {
      blinkTimer = Math.max(0, blinkTimer - delta);
      const t = blinkTimer / 0.16;
      const blinkScale = 1.0 - Math.sin(t * Math.PI) * 0.88;
      eyeMeshes.forEach((e) => {
        e.scale.y = blinkScale;
      });
    } else {
      eyeMeshes.forEach((e) => {
        e.scale.y = 1.0;
      });
    }
  }

  return { root, headGroup, setBuildProgress, update };
}
