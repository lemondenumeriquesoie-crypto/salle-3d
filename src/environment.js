import * as THREE from 'three';

/**
 * Generates a custom HDRI cubemap (PMREM) tailored specifically to the dark
 * underground industrial gym: deep charcoal enclosure, intense golden-orange
 * rectangular ceiling LED strips, mid-wall orange horizontal band, and subtle
 * cool slate industrial bounce for realistic PBR reflections on leather,
 * scratched metal, chrome dumbbells, and amber aviator goggles.
 */
export function createGymEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x040507);

  // Dark industrial enclosure box
  const roomMat = new THREE.MeshBasicMaterial({
    color: 0x090b0f,
    side: THREE.BackSide
  });
  const room = new THREE.Mesh(new THREE.BoxGeometry(22, 8, 34), roomMat);
  room.position.set(0, 3.5, 0);
  envScene.add(room);

  // True orange HDR ceiling strips in PMREM (low green ratio so reflections stay warm orange, not yellow!)
  const orangeStripMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(4.8, 1.35, 0.08)
  });
  const softAmberMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(2.6, 0.78, 0.06)
  });

  // Left & right ceiling LED rails
  const sideRailGeo = new THREE.BoxGeometry(0.18, 0.08, 30);
  const leftRail = new THREE.Mesh(sideRailGeo, orangeStripMat);
  leftRail.position.set(-6.8, 7.2, 0);
  envScene.add(leftRail);

  const rightRail = new THREE.Mesh(sideRailGeo, orangeStripMat);
  rightRail.position.set(6.8, 7.2, 0);
  envScene.add(rightRail);

  // Center ceiling LED line
  const centerRail = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 30), orangeStripMat);
  centerRail.position.set(0, 7.25, 0);
  envScene.add(centerRail);

  // Front & back ceiling perimeter crossbars
  const crossGeo = new THREE.BoxGeometry(13.8, 0.08, 0.18);
  const backCross = new THREE.Mesh(crossGeo, orangeStripMat);
  backCross.position.set(0, 7.2, -15);
  envScene.add(backCross);

  const frontCross = new THREE.Mesh(crossGeo, softAmberMat);
  frontCross.position.set(0, 7.2, 13);
  envScene.add(frontCross);

  // Horizontal mid-wall LED band on back wall (reflects strongly in aviator goggles!)
  const backMidBand = new THREE.Mesh(new THREE.BoxGeometry(14, 0.14, 0.1), orangeStripMat);
  backMidBand.position.set(0, 2.2, -16.5);
  envScene.add(backMidBand);

  // Subtle front soft warm-neutral key panel so hero goggles & helmet get natural catchlights
  const frontCatchMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(2.2, 1.35, 0.55)
  });
  const frontCatch = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 0.9), frontCatchMat);
  frontCatch.position.set(-1.5, 4.4, 14.5);
  frontCatch.lookAt(0, 1, 0);
  envScene.add(frontCatch);

  // Subtle neutral steel ambient fill panels (no saturated blue hotspots on dark leather!)
  const coolFillMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0.36, 0.40, 0.48)
  });
  const coolLeft = new THREE.Mesh(new THREE.PlaneGeometry(18, 3.2), coolFillMat);
  coolLeft.position.set(-10.5, 3.6, 0);
  coolLeft.rotation.y = Math.PI / 2;
  envScene.add(coolLeft);

  const coolRight = new THREE.Mesh(new THREE.PlaneGeometry(18, 3.2), coolFillMat);
  coolRight.position.set(10.5, 3.6, 0);
  coolRight.rotation.y = -Math.PI / 2;
  envScene.add(coolRight);

  // Warm floor reflection bounce
  const floorBounce = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 28),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.28, 0.14, 0.04) })
  );
  floorBounce.rotation.x = -Math.PI / 2;
  floorBounce.position.set(0, -0.45, 0);
  envScene.add(floorBounce);

  const envRT = pmrem.fromScene(envScene, 0.035);
  pmrem.dispose();

  return envRT.texture;
}
