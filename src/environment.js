import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/**
 * Generates a neutral, photorealistic PMREM environment using Three.js
 * RoomEnvironment, augmented subtly with a cool daylight window card on -X
 * and a warm-white ceiling accent strip on +Y so brushed metals, mirrors,
 * and satin anthracite tiles catch authentic industrial loft reflections.
 */
export function createGymEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const roomEnv = new RoomEnvironment();

  // Subtle cool overcast daylight reflection card matching left factory windows
  const windowCardMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0.85, 0.98, 1.15),
    side: THREE.DoubleSide
  });
  const windowCard = new THREE.Mesh(new THREE.PlaneGeometry(16, 6), windowCardMat);
  windowCard.position.set(-12, 2.8, 0);
  windowCard.rotation.y = Math.PI / 2;
  roomEnv.add(windowCard);

  // Subtle warm-white 3700K ceiling reflection strip
  const ceilCardMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(1.35, 1.12, 0.85),
    side: THREE.DoubleSide
  });
  const ceilCard = new THREE.Mesh(new THREE.PlaneGeometry(6, 18), ceilCardMat);
  ceilCard.position.set(0, 9.5, 0);
  ceilCard.rotation.x = Math.PI / 2;
  roomEnv.add(ceilCard);

  const envRT = pmrem.fromScene(roomEnv, 0.04);

  windowCard.geometry.dispose();
  windowCardMat.dispose();
  ceilCard.geometry.dispose();
  ceilCardMat.dispose();
  if (typeof roomEnv.dispose === 'function') roomEnv.dispose();
  pmrem.dispose();

  return envRT.texture;
}
