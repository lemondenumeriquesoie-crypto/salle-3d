import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  createFloorTextures,
  createConcreteWallTextures,
  createLeatherTextures,
  createRibbedKnitTextures,
  createHelmetTextures,
  createTacticalAndBootTextures,
  createMetalEquipmentTextures,
  createTreadmillTextures,
  createHexPatchTexture,
  createUtilitySprites
} from './textures.js';
import { createGymEnvironment } from './environment.js';
import { buildGymArchitecture } from './gym.js';
import { buildReflectiveFloor } from './floor.js';
import { buildGymEquipment } from './equipment.js';
import { buildRobotMascot } from './mascot.js';
import { buildAtmosphere } from './atmosphere.js';
import { createPostProcessing } from './postprocessing.js';
import { createConstructionDirector } from './construction.js';

const urlParams = new URLSearchParams(window.location.search);
const isStillMode = urlParams.get('still') === '1';
const initialView = urlParams.get('view') || 'hero';
const autoBuild = urlParams.get('build') === '1';
const buildAtParam = urlParams.has('buildAt') ? parseFloat(urlParams.get('buildAt')) : null;

const rootEl = document.getElementById('canvas-root');
const loaderEl = document.getElementById('loader');
const loaderBar = document.getElementById('loader-bar');
const loaderStatus = document.getElementById('loader-status');

function setProgress(pct, label) {
  if (loaderBar) loaderBar.style.width = `${pct}%`;
  if (loaderStatus && label) loaderStatus.textContent = label;
}

const isPortraitMobile = () => window.innerWidth < 680 || window.innerHeight > window.innerWidth * 1.15;

// --- RENDERER ---
const renderer = new THREE.WebGLRenderer({
  antialias: false,
  powerPreference: 'high-performance',
  stencil: false
});
const mobile = isPortraitMobile();
function computePixelRatio() {
  const dpr = window.devicePixelRatio || 1;
  if (window.innerWidth >= 1600) return Math.min(dpr, 1.0);
  return Math.min(dpr, isPortraitMobile() ? 1.5 : 1.35);
}
renderer.setPixelRatio(computePixelRatio());
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
// ACES Filmic tone mapping is performed cleanly once in the final Cinema ShaderPass
renderer.toneMapping = THREE.NoToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
// Static shadow updates prevent per-frame shadow texel swimming / flicker
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;
rootEl.appendChild(renderer.domElement);

// --- SCENE & 24MM FULL-FRAME CINEMA CAMERA ---
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0a0c10);

const camera = new THREE.PerspectiveCamera(
  mobile ? 56 : 52,
  window.innerWidth / window.innerHeight,
  0.08,
  55
);

function getCameraPresets() {
  const portrait = isPortraitMobile();
  return {
    hero: {
      pos: portrait ? new THREE.Vector3(0.0, 0.72, 2.75) : new THREE.Vector3(0.0, 0.68, 2.42),
      target: portrait ? new THREE.Vector3(0.0, 0.54, 0.0) : new THREE.Vector3(0.0, 0.56, 0.0)
    },
    corridor: {
      pos: portrait ? new THREE.Vector3(0.0, 1.05, 5.1) : new THREE.Vector3(0.0, 0.96, 4.45),
      target: new THREE.Vector3(0.0, 0.78, -2.2)
    },
    cardio: {
      pos: new THREE.Vector3(-1.35, 1.25, 3.85),
      target: new THREE.Vector3(-3.8, 0.92, -3.5)
    },
    weights: {
      pos: new THREE.Vector3(1.35, 1.22, 3.85),
      target: new THREE.Vector3(3.85, 0.85, -3.5)
    }
  };
}

let presets = getCameraPresets();
camera.position.copy(presets.hero.pos);

// --- ORBIT CONTROLS (360° drag + zoom) ---
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.copy(presets.hero.target);
controls.enableDamping = true;
controls.dampingFactor = 0.065;
controls.enablePan = false;
controls.minDistance = 1.15;
controls.maxDistance = 8.6;
controls.minPolarAngle = 0.24;
controls.maxPolarAngle = Math.PI * 0.492;
controls.rotateSpeed = 0.68;
controls.zoomSpeed = 0.85;
controls.update();

let transition = null;
function goToPreset(name, instant = false) {
  presets = getCameraPresets();
  const p = presets[name] || presets.hero;
  if (instant) {
    camera.position.copy(p.pos);
    controls.target.copy(p.target);
    controls.update();
    transition = null;
  } else {
    transition = {
      startPos: camera.position.clone(),
      endPos: p.pos.clone(),
      startTarget: controls.target.clone(),
      endTarget: p.target.clone(),
      t: 0
    };
  }
  document.querySelectorAll('.ctrl-btn[data-cam]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.cam === name);
  });
}

controls.addEventListener('start', () => {
  transition = null;
});

// --- ASYNC STAGED SCENE INITIALIZATION ---
let mascot = null;
let atmosphere = null;
let post = null;
let construction = null;

async function initScene() {
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const yieldTick = () => new Promise((r) => setTimeout(r, 0));

  setProgress(18, 'Synthèse des textures béton, cuir et métal…');
  await yieldTick();

  const textures = {
    floor: createFloorTextures(maxAniso),
    wall: createConcreteWallTextures(maxAniso),
    leather: createLeatherTextures(maxAniso),
    knit: createRibbedKnitTextures(maxAniso),
    helmet: createHelmetTextures(maxAniso),
    tactical: createTacticalAndBootTextures(maxAniso),
    metal: createMetalEquipmentTextures(maxAniso),
    treadmill: createTreadmillTextures(maxAniso),
    hexPatch: createHexPatchTexture(),
    sprites: createUtilitySprites()
  };

  setProgress(42, 'Calcul de la carte HDRI industrielle…');
  await yieldTick();

  scene.environment = createGymEnvironment(renderer);
  scene.environmentIntensity = 1.1;

  setProgress(62, 'Construction de la salle et du sol miroir…');
  await yieldTick();

  const gym = buildGymArchitecture(scene, textures);
  const floor = buildReflectiveFloor(scene, textures, mobile);

  setProgress(78, 'Installation des équipements et de la mascotte…');
  await yieldTick();

  const equipment = buildGymEquipment(scene, textures);
  mascot = buildRobotMascot(scene, textures);
  atmosphere = buildAtmosphere(scene, textures, gym, mobile);

  setProgress(92, 'Calibration optique 24 mm f/1.8 et post-traitement…');
  await yieldTick();

  post = createPostProcessing(
    renderer,
    scene,
    camera,
    window.innerWidth,
    window.innerHeight,
    mobile
  );

  construction = createConstructionDirector({
    renderer,
    floor,
    gym,
    equipment,
    mascot,
    atmosphere,
    post,
    camera,
    controls,
    getCameraPresets
  });

  // Bind French HUD camera buttons
  document.querySelectorAll('.ctrl-btn[data-cam]').forEach((btn) => {
    btn.addEventListener('click', () => goToPreset(btn.dataset.cam));
  });
  const resetBtn = document.getElementById('btn-reset');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => goToPreset('hero'));
  }

  // Initial mode: either Construction mode (?build=1 / ?buildAt=...) or full completed scene
  if (autoBuild || (buildAtParam !== null && !Number.isNaN(buildAtParam))) {
    const startSec = buildAtParam !== null && !Number.isNaN(buildAtParam) ? buildAtParam : 0;
    construction.start(startSec, true);
  } else if (initialView && initialView !== 'hero') {
    goToPreset(initialView, true);
  }

  renderer.shadowMap.needsUpdate = true;

  window.__SALLE_3D__ = {
    goToPreset,
    construction,
    camera,
    controls,
    scene,
    renderer
  };

  setProgress(100, 'Prêt.');
  if (isStillMode && loaderEl) {
    loaderEl.style.transition = 'none';
    loaderEl.classList.add('hidden');
  } else {
    setTimeout(() => {
      if (loaderEl) loaderEl.classList.add('hidden');
    }, 60);
  }

  startRenderLoop();
}

// --- STABLE RESIZE HANDLER (ignores spurious zero-change resize events) ---
let lastWinW = window.innerWidth;
let lastWinH = window.innerHeight;
window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  if (w === lastWinW && h === lastWinH) return;
  lastWinW = w;
  lastWinH = h;

  const nowMobile = isPortraitMobile();
  camera.aspect = w / h;
  camera.fov = nowMobile ? 56 : 52;
  camera.updateProjectionMatrix();

  renderer.setPixelRatio(computePixelRatio());
  renderer.setSize(w, h);
  if (post) post.setSize(w, h);
});

// --- MAIN ANIMATION LOOP ---
const clock = new THREE.Clock();
const mascotFocusPoint = new THREE.Vector3(0, 0.68, 0);

function startRenderLoop() {
  let renderedFrames = 0;
  function renderFrame() {
    renderedFrames++;
    const delta = Math.min(clock.getDelta(), 0.05);
    const elapsed = isStillMode ? 1.2 : clock.elapsedTime;

    if (construction && !isStillMode) {
      construction.update(delta);
    }

    if (transition) {
      transition.t = Math.min(1, transition.t + delta * 1.35);
      const ease = 1 - Math.pow(1 - transition.t, 3);
      camera.position.lerpVectors(transition.startPos, transition.endPos, ease);
      controls.target.lerpVectors(transition.startTarget, transition.endTarget, ease);
      if (transition.t >= 1) transition = null;
    }

    controls.update();
    camera.position.x = THREE.MathUtils.clamp(camera.position.x, -6.4, 6.4);
    camera.position.z = THREE.MathUtils.clamp(camera.position.z, -16.0, 10.6);
    camera.position.y = THREE.MathUtils.clamp(camera.position.y, 0.24, 4.45);

    if (mascot) mascot.update(elapsed, delta);
    if (atmosphere) atmosphere.update(elapsed);

    if (post) {
      const focusDist = camera.position.distanceTo(mascotFocusPoint);
      post.update(focusDist);
      post.composer.render();
    } else {
      renderer.render(scene, camera);
    }

    window.__SALLE_3D_FRAMES__ = renderedFrames;
    if (isStillMode) {
      window.__SALLE_3D_RENDERED__ = renderedFrames;
    } else {
      requestAnimationFrame(renderFrame);
    }
  }
  renderFrame();
}

initScene();
