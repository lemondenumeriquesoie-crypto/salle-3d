import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  createFloorTextures,
  createBrickWallTextures,
  createWoodPlankTextures,
  createNeonSignTexture,
  createWindowGlassTexture,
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
import { buildPricingWall, PRICING_PLANS } from './pricingWall.js';
import { buildGymMap, GYM_LOCATIONS } from './gymMap.js';

const urlParams = new URLSearchParams(window.location.search);
const isStillMode = urlParams.get('still') === '1';
const initialView = urlParams.get('view') || 'corridor';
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
  if (window.innerWidth >= 2200) return Math.min(dpr, 1.5);
  return Math.min(dpr, 1.75);
}
renderer.setPixelRatio(computePixelRatio());
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
// Official ACESFilmicToneMapping is applied cleanly once in the final Cinema ShaderPass
renderer.toneMapping = THREE.NoToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;
rootEl.appendChild(renderer.domElement);

// --- SCENE & ARCHITECTURAL CAMERA ---
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x101318);

const camera = new THREE.PerspectiveCamera(
  mobile ? 56 : 50,
  window.innerWidth / window.innerHeight,
  0.10,
  52
);

function getCameraPresets() {
  const portrait = isPortraitMobile();
  return {
    corridor: {
      // Distance ~7.7–8.0m (safely inside OrbitControls maxDistance 9.5) facing dead-center down aisle to FORGE.14
      pos: portrait ? new THREE.Vector3(0.0, 1.54, 6.15) : new THREE.Vector3(0.0, 1.50, 5.85),
      target: new THREE.Vector3(0.0, 1.52, -1.85)
    },
    cardio: {
      pos: new THREE.Vector3(0.45, 1.42, 4.6),
      target: new THREE.Vector3(-3.25, 0.92, -3.5)
    },
    weights: {
      pos: new THREE.Vector3(-0.55, 1.45, 4.4),
      target: new THREE.Vector3(3.45, 1.12, -3.5)
    },
    hero: {
      pos: portrait ? new THREE.Vector3(0.0, 0.80, -12.05) : new THREE.Vector3(0.0, 0.78, -12.35),
      target: new THREE.Vector3(0.0, 0.62, -14.8)
    }
  };
}

let presets = getCameraPresets();
camera.position.copy(presets.corridor.pos);

// --- ORBIT CONTROLS WITH STRICT COLLISION BLOCKING ---
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.copy(presets.corridor.target);
controls.enableDamping = true;
controls.dampingFactor = 0.065;
controls.enablePan = true;
controls.screenSpacePanning = true;
controls.panSpeed = 0.60;
controls.minDistance = 1.25;
controls.maxDistance = 9.5;
controls.minPolarAngle = 0.30;
controls.maxPolarAngle = Math.PI * 0.54;
controls.rotateSpeed = 0.65;
controls.zoomSpeed = 0.80;
controls.update();

// Inner room collision bounds & 3D machine/rack AABBs (with 0.34m camera buffer)
const ROOM_BOUNDS = {
  minX: -4.6,
  maxX: 4.6,
  minY: 0.42,
  maxY: 4.35,
  minZ: -16.6,
  maxZ: 8.6
};

const COLLIDER_BOXES = [
  // Left treadmill row (10 units, x: -4.25..-1.95, y: 0..1.62, z: -9.5..4.9)
  { name: 'treadmills', minX: -4.55, maxX: -1.62, minY: 0.0, maxY: 1.92, minZ: -9.75, maxZ: 5.15 },
  // Left rear cardio stations
  { name: 'rear_cardio', minX: -4.55, maxX: -1.95, minY: 0.0, maxY: 1.95, minZ: -15.1, maxZ: -9.95 },
  // Right foreground flat bench (low collider so camera can stay above or in aisle)
  { name: 'front_bench', minX: 1.95, maxX: 3.45, minY: 0.0, maxY: 0.85, minZ: 2.95, maxZ: 4.25 },
  // Right foreground complete squat cage
  { name: 'squat_cage_front', minX: 2.55, maxX: 4.70, minY: 0.0, maxY: 2.82, minZ: -0.35, maxZ: 2.05 },
  // Right 3-tier hex dumbbell racks + adjustable incline benches
  { name: 'dumbbell_racks', minX: 3.45, maxX: 5.15, minY: 0.0, maxY: 1.55, minZ: -9.75, maxZ: -1.15 },
  { name: 'incline_benches', minX: 1.85, maxX: 3.25, minY: 0.0, maxY: 1.25, minZ: -8.35, maxZ: -3.05 },
  // Right rear squat cage
  { name: 'squat_cage_rear', minX: 2.55, maxX: 4.70, minY: 0.0, maxY: 2.82, minZ: -12.6, maxZ: -10.2 },
  // Right rear dual-pulley cable tower
  { name: 'cable_tower', minX: 2.85, maxX: 4.85, minY: 0.0, maxY: 2.75, minZ: -16.2, maxZ: -13.4 },
  // Back wall racks (below FORGE.14)
  { name: 'back_racks', minX: -2.65, maxX: 1.85, minY: 0.0, maxY: 1.85, minZ: -18.5, maxZ: -16.9 }
];

function resolveCameraCollisions(pos, target) {
  target.x = THREE.MathUtils.clamp(target.x, -3.8, 3.8);
  target.y = THREE.MathUtils.clamp(target.y, 0.35, 3.8);
  target.z = THREE.MathUtils.clamp(target.z, -16.5, 6.5);

  pos.x = THREE.MathUtils.clamp(pos.x, ROOM_BOUNDS.minX, ROOM_BOUNDS.maxX);
  pos.y = THREE.MathUtils.clamp(pos.y, ROOM_BOUNDS.minY, ROOM_BOUNDS.maxY);
  pos.z = THREE.MathUtils.clamp(pos.z, ROOM_BOUNDS.minZ, ROOM_BOUNDS.maxZ);

  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < COLLIDER_BOXES.length; i++) {
      const b = COLLIDER_BOXES[i];
      if (
        pos.x > b.minX && pos.x < b.maxX &&
        pos.y > b.minY && pos.y < b.maxY &&
        pos.z > b.minZ && pos.z < b.maxZ
      ) {
        const dMinX = pos.x - b.minX;
        const dMaxX = b.maxX - pos.x;
        const dMaxY = b.maxY - pos.y;
        const dMinZ = pos.z - b.minZ;
        const dMaxZ = b.maxZ - pos.z;

        const minPen = Math.min(dMinX, dMaxX, dMaxY, dMinZ, dMaxZ);
        if (minPen === dMaxX) pos.x = b.maxX;
        else if (minPen === dMinX) pos.x = b.minX;
        else if (minPen === dMaxY) pos.y = b.maxY;
        else if (minPen === dMaxZ) pos.z = b.maxZ;
        else pos.z = b.minZ;
      }
    }
  }

  pos.x = THREE.MathUtils.clamp(pos.x, ROOM_BOUNDS.minX, ROOM_BOUNDS.maxX);
  pos.y = THREE.MathUtils.clamp(pos.y, ROOM_BOUNDS.minY, ROOM_BOUNDS.maxY);
  pos.z = THREE.MathUtils.clamp(pos.z, ROOM_BOUNDS.minZ, ROOM_BOUNDS.maxZ);
}

// --- PRICING WALL ("MUR DES TARIFS 3D") STATE & HUD ---
let pricingWall = null;
let pricingMode = false;
let activePlanIndex = 2; // Default featured plan: PLATINE
let transition = null;
let slideArcTimer = 0;

const pricingHudEl = document.getElementById('pricing-hud');
const pricingPlanNameEl = document.getElementById('pricing-plan-name');
const pricingPlanPriceEl = document.getElementById('pricing-plan-price');
const btnPlanPrev = document.getElementById('btn-plan-prev');
const btnPlanNext = document.getElementById('btn-plan-next');
const btnSubscribe = document.getElementById('btn-subscribe');
const pricingDots = Array.from(document.querySelectorAll('.pricing-dot'));

const subModalEl = document.getElementById('subscribe-modal');
const subModalBadgeEl = document.getElementById('sub-modal-badge');
const subModalTitleEl = document.getElementById('sub-modal-title');
const subModalPriceEl = document.getElementById('sub-modal-price');
const subModalPeriodEl = document.getElementById('sub-modal-period');
const subModalAnnualEl = document.getElementById('sub-modal-annual');
const subModalDescEl = document.getElementById('sub-modal-desc');
const subConfirmMsgEl = document.getElementById('sub-modal-confirm-msg');
const btnSubConfirm = document.getElementById('btn-sub-confirm');
const btnSubClose = document.getElementById('btn-sub-close');
const btnSubCloseX = document.getElementById('sub-modal-close-x');
const subModalBackdrop = document.getElementById('sub-modal-backdrop');

function setActiveNavButton(name) {
  document.querySelectorAll('.ctrl-btn[data-cam]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.cam === name);
  });
}

function updatePricingHud() {
  const plan = PRICING_PLANS[activePlanIndex] || PRICING_PLANS[2];
  if (pricingPlanNameEl) pricingPlanNameEl.textContent = plan.name;
  if (pricingPlanPriceEl) pricingPlanPriceEl.textContent = `${plan.price} ${plan.period}`;
  pricingDots.forEach((dot, idx) => {
    const isActive = idx === activePlanIndex;
    dot.classList.toggle('active', isActive);
    dot.setAttribute('aria-selected', isActive ? 'true' : 'false');
  });
  if (btnPlanPrev) btnPlanPrev.disabled = activePlanIndex <= 0;
  if (btnPlanNext) btnPlanNext.disabled = activePlanIndex >= PRICING_PLANS.length - 1;
}

function getPricingCameraPose(planIndex) {
  const portrait = isPortraitMobile();
  const center = pricingWall
    ? pricingWall.screenCenters[planIndex]
    : new THREE.Vector3(3.27 - planIndex * 2.18, 2.02, 9.39);
  return {
    pos: new THREE.Vector3(center.x, 1.98, portrait ? 4.45 : 4.78),
    target: new THREE.Vector3(center.x, 1.96, 9.38)
  };
}

function startCameraTransition(endPos, endTarget, speed = 1.45, withSlideArc = false) {
  transition = {
    startPos: camera.position.clone(),
    endPos: endPos.clone(),
    startTarget: controls.target.clone(),
    endTarget: endTarget.clone(),
    t: 0,
    speed,
    withSlideArc
  };
}

function openSubscribeModal() {
  if (!subModalEl) return;
  const plan = PRICING_PLANS[activePlanIndex] || PRICING_PLANS[2];
  if (subModalBadgeEl) {
    subModalBadgeEl.hidden = !plan.popular;
    if (plan.badge) subModalBadgeEl.textContent = plan.badge;
  }
  if (subModalTitleEl) subModalTitleEl.textContent = `Forfait ${plan.name}`;
  if (subModalPriceEl) subModalPriceEl.textContent = plan.price;
  if (subModalPeriodEl) subModalPeriodEl.textContent = plan.period;
  if (subModalAnnualEl) subModalAnnualEl.textContent = plan.annual;
  if (subModalDescEl) subModalDescEl.textContent = plan.tagline;
  if (subConfirmMsgEl) subConfirmMsgEl.hidden = true;
  if (btnSubConfirm) btnSubConfirm.disabled = false;
  subModalEl.hidden = false;
}

function closeSubscribeModal() {
  if (subModalEl) subModalEl.hidden = true;
}

function exitPricingMode() {
  if (!pricingMode && (!pricingHudEl || !pricingHudEl.classList.contains('visible'))) return;
  pricingMode = false;
  if (pricingHudEl) pricingHudEl.classList.remove('visible');
  closeSubscribeModal();
  controls.enabled = true;
}

function enterPricingMode(planIdx = activePlanIndex, instant = false) {
  if (construction && construction.isActive()) {
    construction.finishImmediately();
  }
  pricingMode = true;
  activePlanIndex = THREE.MathUtils.clamp(planIdx, 0, PRICING_PLANS.length - 1);
  controls.enabled = false;
  setActiveNavButton('pricing');
  if (pricingHudEl) pricingHudEl.classList.add('visible');
  updatePricingHud();

  const pose = getPricingCameraPose(activePlanIndex);
  if (instant) {
    camera.position.copy(pose.pos);
    controls.target.copy(pose.target);
    camera.lookAt(controls.target);
    transition = null;
  } else {
    startCameraTransition(pose.pos, pose.target, 1.25, false);
  }
}

function selectPricingPlan(newIdx) {
  const clamped = THREE.MathUtils.clamp(newIdx, 0, PRICING_PLANS.length - 1);
  const changed = clamped !== activePlanIndex;
  activePlanIndex = clamped;
  updatePricingHud();
  if (!pricingMode) {
    enterPricingMode(clamped, false);
    return;
  }
  const pose = getPricingCameraPose(activePlanIndex);
  slideArcTimer = changed ? 0.45 : 0;
  startCameraTransition(pose.pos, pose.target, 2.25, changed);
}

function goToPreset(name, instant = false) {
  if (name === 'pricing') {
    enterPricingMode(activePlanIndex, instant);
    return;
  }
  if (name === 'gyms') {
    enterGymMapMode(activeBranchIndex, instant);
    return;
  }
  exitPricingMode();
  exitGymMapMode();
  presets = getCameraPresets();
  const p = presets[name] || presets.corridor;
  if (instant) {
    camera.position.copy(p.pos);
    controls.target.copy(p.target);
    resolveCameraCollisions(camera.position, controls.target);
    controls.update();
    transition = null;
  } else {
    startCameraTransition(p.pos, p.target, 1.35, false);
  }
  setActiveNavButton(name);
}

// --- GYM MAP 3D ("TROUVER MON GYM") CONTROLLER ---
let gymMap = null;
let gymMapMode = false;
let activeBranchIndex = 0;
let selectedGymForSub = null;
let gymRefs = null; // { gym, floor, equipment, mascot, atmosphere, pricingWall }
let savedGymState = null;
let activeActivityFilter = 'all';
let filter247Only = true;

const gymMapHudEl = document.getElementById('gym-map-hud');
const mapSearchInputEl = document.getElementById('map-search-input');
const mapSearchDrawerEl = document.getElementById('map-search-drawer');
const btnMapSearchToggle = document.getElementById('btn-map-search-toggle');
const btnMapSalles = document.getElementById('btn-map-salles');
const btnMapActivites = document.getElementById('btn-map-activites');
const btnMap247 = document.getElementById('btn-map-247');
const mapDropdownSalles = document.getElementById('map-dropdown-salles');
const mapDropdownActivites = document.getElementById('map-dropdown-activites');
const mapFloatingBadgeEl = document.getElementById('map-floating-badge');
const mapBadgeTitleEl = document.getElementById('map-badge-title');
const mapBadgeSubEl = document.getElementById('map-badge-sub');
const mapCarouselEl = document.getElementById('map-carousel');
const mapDotsEl = document.getElementById('map-dots');
const mapDetailModalEl = document.getElementById('map-detail-modal');
const mapModalTitleEl = document.getElementById('map-modal-title');
const mapModalAddrEl = document.getElementById('map-modal-addr');
const btnMapGmaps = document.getElementById('btn-map-gmaps');
const btnMapModalClose = document.getElementById('btn-map-modal-close');
const mapBadgeProjVec = new THREE.Vector3();
const mapPillsRowEl = document.querySelector('.map-pills-row');
let mapOrbitAz = 0;
let mapOrbitEl = 0;
let mapOrbitDrag = null;
let carouselSwipeStartX = null;

function getGymMapCameraPose(branchIndex) {
  const loc = GYM_LOCATIONS[branchIndex] || GYM_LOCATIONS[0];
  const gx = loc.coords.x;
  const gz = loc.coords.z;
  const aspect = window.innerWidth / Math.max(1, window.innerHeight);
  const portrait = isPortraitMobile();
  const halfTan = Math.tan(THREE.MathUtils.degToRad(15)); // FOV 30°
  const rForWidth = 15.6 / (2 * halfTan * aspect);
  const rForHeight = 19.2 / (2 * halfTan);
  const R = Math.max(rForWidth, rForHeight);

  const baseAz = Math.PI / 4; // Exact 45° symmetrical front corner
  const baseEl = THREE.MathUtils.degToRad(33);
  const az = baseAz + mapOrbitAz;
  const el = THREE.MathUtils.clamp(baseEl + mapOrbitEl, THREE.MathUtils.degToRad(22), THREE.MathUtils.degToRad(62));
  const cosEl = Math.cos(el);
  const targetY = portrait ? 2.05 : 2.75;
  return {
    pos: new THREE.Vector3(
      gx + Math.sin(az) * cosEl * R,
      targetY + Math.sin(el) * R,
      gz + Math.cos(az) * cosEl * R
    ),
    target: new THREE.Vector3(gx, targetY, gz),
    distance: R
  };
}

function openMapDetailModal(idx) {
  const loc = GYM_LOCATIONS[idx] || GYM_LOCATIONS[activeBranchIndex];
  if (!mapDetailModalEl) return;
  if (mapModalTitleEl) mapModalTitleEl.textContent = loc.name;
  if (mapModalAddrEl) mapModalAddrEl.textContent = loc.address;
  if (btnMapGmaps) {
    btnMapGmaps.href = `https://www.google.com/maps/search/?api=1&query=${loc.mapsQuery}`;
  }
  mapDetailModalEl.hidden = false;
}

function closeMapDetailModal() {
  if (mapDetailModalEl) mapDetailModalEl.hidden = true;
}

function renderMapCarousel() {
  if (!mapCarouselEl) return;
  mapCarouselEl.innerHTML = '';
  const total = GYM_LOCATIONS.length;
  const indices = [
    (activeBranchIndex - 1 + total) % total,
    activeBranchIndex,
    (activeBranchIndex + 1) % total
  ];

  indices.forEach((idx, posIdx) => {
    const loc = GYM_LOCATIONS[idx];
    const isActive = posIdx === 1;
    const card = document.createElement('div');
    card.className = `map-carousel-card${isActive ? ' active' : ''}`;
    card.innerHTML = `
      <h3>${loc.name}</h3>
      <p class="map-carousel-sub">${loc.summary}</p>
      <div class="map-carousel-actions">
        <button class="map-btn-sub" type="button">Je m'abonne</button>
        <button class="map-btn-more" type="button">En savoir plus →</button>
      </div>
    `;
    if (!isActive) {
      card.addEventListener('click', () => selectGymBranch(idx));
    } else {
      const subBtn = card.querySelector('.map-btn-sub');
      const moreBtn = card.querySelector('.map-btn-more');
      if (subBtn) {
        subBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          selectedGymForSub = loc;
          enterPricingMode(activePlanIndex, false);
        });
      }
      if (moreBtn) {
        moreBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          openMapDetailModal(idx);
        });
      }
    }
    mapCarouselEl.appendChild(card);
  });
}

function renderMapDots() {
  if (!mapDotsEl) return;
  mapDotsEl.innerHTML = '';
  GYM_LOCATIONS.forEach((loc, idx) => {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = `map-page-dot${idx === activeBranchIndex ? ' active' : ''}`;
    dot.setAttribute('aria-label', loc.name);
    dot.title = loc.name;
    dot.addEventListener('click', () => selectGymBranch(idx));
    mapDotsEl.appendChild(dot);
  });
}

function updateGymMapHud() {
  const loc = GYM_LOCATIONS[activeBranchIndex] || GYM_LOCATIONS[0];
  if (mapBadgeTitleEl) mapBadgeTitleEl.textContent = loc.tag;
  if (mapBadgeSubEl) {
    mapBadgeSubEl.innerHTML = `<span class="map-status-live"><span class="map-dot-live"></span> ${loc.status}</span> <span class="map-sep">•</span> <span class="map-rating-stars"><span class="map-star">★</span> ${loc.ratingNum} <span class="map-star">★</span> <span class="map-rev">${loc.reviewsShort}</span></span> <span class="map-sep">•</span> <span class="map-dist">📍 ${loc.distance}</span>`;
  }
  if (mapDropdownSalles) {
    mapDropdownSalles.innerHTML = '';
    GYM_LOCATIONS.forEach((item, idx) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `map-drop-item${idx === activeBranchIndex ? ' active' : ''}`;
      b.textContent = item.name;
      b.addEventListener('click', () => {
        mapDropdownSalles.hidden = true;
        selectGymBranch(idx);
      });
      mapDropdownSalles.appendChild(b);
    });
  }
  renderMapCarousel();
  renderMapDots();
}

function setGymSceneVisible(visible) {
  if (!gymRefs) return;
  const { gym, floor, equipment, mascot, atmosphere, pricingWall } = gymRefs;
  if (gym && gym.group) gym.group.visible = visible;
  if (floor && floor.reflector) floor.reflector.visible = visible;
  if (floor && floor.shadowFloor) floor.shadowFloor.visible = visible;
  if (equipment && equipment.group) equipment.group.visible = visible;
  if (mascot && mascot.root) mascot.root.visible = visible;
  if (atmosphere && atmosphere.group) atmosphere.group.visible = visible;
  if (pricingWall && pricingWall.group) pricingWall.group.visible = visible;
}

function enterGymMapMode(branchIdx = activeBranchIndex, instant = false) {
  if (construction && construction.isActive()) {
    construction.finishImmediately();
  }
  exitPricingMode();
  gymMapMode = true;
  activeBranchIndex = THREE.MathUtils.clamp(branchIdx, 0, GYM_LOCATIONS.length - 1);
  controls.enabled = false;
  setActiveNavButton('gyms');

  if (!savedGymState) {
    savedGymState = {
      environment: scene.environment,
      environmentIntensity: scene.environmentIntensity,
      background: scene.background ? scene.background.clone() : new THREE.Color(0x101318),
      fogColor: scene.fog ? scene.fog.color.clone() : null,
      fogDensity: scene.fog ? scene.fog.density : null,
      fov: camera.fov,
      near: camera.near,
      far: camera.far,
      toneMappingExposure: renderer.toneMappingExposure,
      postExposure: post && post.cinemaPass ? post.cinemaPass.uniforms.uExposure.value : 1.05,
      bloomStrength: post && post.bloomPass ? post.bloomPass.strength : 0.14,
      shadowAutoUpdate: renderer.shadowMap.autoUpdate,
      camPos: camera.position.clone(),
      ctrlTarget: controls.target.clone()
    };
  }

  setGymSceneVisible(false);
  if (gymMap) {
    gymMap.setVisible(true);
    if (gymMap.envMap) scene.environment = gymMap.envMap;
  }
  scene.environmentIntensity = 1.05;

  const pose = getGymMapCameraPose(activeBranchIndex);
  camera.fov = 30;
  camera.near = 0.5;
  camera.far = 280;
  camera.updateProjectionMatrix();

  scene.background = new THREE.Color(0x090c13);
  if (scene.fog) {
    scene.fog.color.setHex(0x090c13);
    scene.fog.density = 0.0105 * Math.min(1, 35.8 / pose.distance);
  }

  renderer.toneMappingExposure = 1.08;
  if (post && post.cinemaPass) {
    post.cinemaPass.uniforms.uExposure.value = 1.08;
    post.cinemaPass.uniforms.uNear.value = 0.5;
    post.cinemaPass.uniforms.uFar.value = 280;
  }
  if (post && post.bloomPass) {
    post.bloomPass.strength = 0.16;
  }
  renderer.shadowMap.autoUpdate = true;
  renderer.shadowMap.needsUpdate = true;

  mapOrbitAz = 0;
  mapOrbitEl = 0;

  if (gymMapHudEl) {
    gymMapHudEl.hidden = false;
    gymMapHudEl.classList.add('visible');
  }
  updateGymMapHud();

  if (instant) {
    camera.position.copy(pose.pos);
    controls.target.copy(pose.target);
    camera.lookAt(controls.target);
    transition = null;
  } else {
    startCameraTransition(pose.pos, pose.target, 1.35, false, 0);
  }
}

function exitGymMapMode() {
  if (!gymMapMode && (!gymMapHudEl || !gymMapHudEl.classList.contains('visible'))) return;
  gymMapMode = false;
  closeMapDetailModal();
  if (gymMapHudEl) {
    gymMapHudEl.classList.remove('visible');
    gymMapHudEl.hidden = true;
  }
  if (gymMap) gymMap.setVisible(false);
  setGymSceneVisible(true);

  if (savedGymState) {
    scene.environment = savedGymState.environment;
    scene.environmentIntensity = savedGymState.environmentIntensity;
    scene.background = savedGymState.background;
    if (scene.fog && savedGymState.fogColor) {
      scene.fog.color.copy(savedGymState.fogColor);
      scene.fog.density = savedGymState.fogDensity;
    }
    camera.fov = savedGymState.fov;
    camera.near = savedGymState.near;
    camera.far = savedGymState.far;
    camera.position.copy(savedGymState.camPos);
    controls.target.copy(savedGymState.ctrlTarget);
    camera.updateProjectionMatrix();

    renderer.toneMappingExposure = savedGymState.toneMappingExposure;
    if (post && post.cinemaPass) {
      post.cinemaPass.uniforms.uExposure.value = savedGymState.postExposure;
      post.cinemaPass.uniforms.uNear.value = savedGymState.near;
      post.cinemaPass.uniforms.uFar.value = savedGymState.far;
    }
    if (post && post.bloomPass) {
      post.bloomPass.strength = savedGymState.bloomStrength;
    }
    renderer.shadowMap.autoUpdate = savedGymState.shadowAutoUpdate;
    renderer.shadowMap.needsUpdate = true;
    savedGymState = null;
  } else {
    scene.background = new THREE.Color(0x101318);
  }
  controls.enabled = true;
}

function selectGymBranch(newIdx) {
  const total = GYM_LOCATIONS.length;
  const prevIdx = activeBranchIndex;
  activeBranchIndex = ((newIdx % total) + total) % total;
  mapOrbitAz = 0;
  mapOrbitEl = 0;
  updateGymMapHud();
  if (!gymMapMode) {
    enterGymMapMode(activeBranchIndex, false);
    return;
  }
  const pose = getGymMapCameraPose(activeBranchIndex);
  if (scene.fog) {
    scene.fog.density = 0.0105 * Math.min(1, 35.8 / pose.distance);
  }
  const prevLoc = GYM_LOCATIONS[prevIdx] || GYM_LOCATIONS[0];
  const nextLoc = GYM_LOCATIONS[activeBranchIndex] || GYM_LOCATIONS[0];
  const dist = Math.hypot(nextLoc.coords.x - prevLoc.coords.x, nextLoc.coords.z - prevLoc.coords.z);
  startCameraTransition(pose.pos, pose.target, 1.85, false, dist > 20 ? 10.0 : 0);
}

function applyMapFiltersAndSearch() {
  const q = (mapSearchInputEl ? mapSearchInputEl.value : '').trim().toLowerCase();
  const matches = GYM_LOCATIONS.map((loc, idx) => ({ loc, idx })).filter(({ loc }) => {
    const ok247 = !filter247Only || loc.is247;
    const okAct = activeActivityFilter === 'all' || loc.activites.includes(activeActivityFilter);
    const okSearch = !q || `${loc.name} ${loc.address} ${loc.tag} ${loc.summary}`.toLowerCase().includes(q);
    return ok247 && okAct && okSearch;
  });
  if (matches.length > 0 && !matches.some((m) => m.idx === activeBranchIndex)) {
    selectGymBranch(matches[0].idx);
  }
}

if (btnMapSearchToggle && mapSearchDrawerEl) {
  btnMapSearchToggle.addEventListener('click', () => {
    mapSearchDrawerEl.hidden = !mapSearchDrawerEl.hidden;
    if (!mapSearchDrawerEl.hidden && mapSearchInputEl) mapSearchInputEl.focus();
  });
}
if (mapSearchInputEl) {
  mapSearchInputEl.addEventListener('input', applyMapFiltersAndSearch);
}
if (btnMapSalles && mapDropdownSalles) {
  btnMapSalles.addEventListener('click', () => {
    if (mapDropdownActivites) mapDropdownActivites.hidden = true;
    mapDropdownSalles.hidden = !mapDropdownSalles.hidden;
  });
}
if (btnMapActivites && mapDropdownActivites) {
  btnMapActivites.addEventListener('click', () => {
    if (mapDropdownSalles) mapDropdownSalles.hidden = true;
    mapDropdownActivites.hidden = !mapDropdownActivites.hidden;
  });
  mapDropdownActivites.querySelectorAll('.map-drop-item').forEach((item) => {
    item.addEventListener('click', () => {
      activeActivityFilter = item.dataset.act || 'all';
      mapDropdownActivites.querySelectorAll('.map-drop-item').forEach((el) => el.classList.toggle('active', el === item));
      mapDropdownActivites.hidden = true;
      applyMapFiltersAndSearch();
    });
  });
}
if (btnMap247) {
  btnMap247.addEventListener('click', () => {
    filter247Only = !filter247Only;
    btnMap247.classList.toggle('active', filter247Only);
    applyMapFiltersAndSearch();
  });
}
if (btnMapModalClose) btnMapModalClose.addEventListener('click', closeMapDetailModal);

controls.addEventListener('start', () => {
  if (!pricingMode) transition = null;
});

// --- SWIPE, POINTER DRAG, DIRECT 3D RAYCAST & KEYBOARD INTERACTIONS ---
const raycaster = new THREE.Raycaster();
const ndcPointer = new THREE.Vector2();
let gestureStart = null;

function handleGestureEnd(endX, endY, isTouch = false) {
  if (!gestureStart) return;
  const dx = endX - gestureStart.x;
  const dy = endY - gestureStart.y;
  const absX = Math.abs(dx);
  const absY = Math.abs(dy);
  gestureStart = null;

  if (subModalEl && !subModalEl.hidden) return;

  if (gymMapMode) {
    // Horizontal swipe switches between branches
    if (absX > 44 && absX > absY * 1.15) {
      if (dx < 0) selectGymBranch(activeBranchIndex + 1);
      else selectGymBranch(activeBranchIndex - 1);
      return;
    }

    // Touch swipe DOWN exits Gyms map back to corridor
    if (isTouch && dy > 80 && absY > absX * 1.45) {
      goToPreset('corridor');
      return;
    }

    // Direct click/tap on inactive branch pins
    if (gymMap && absX < 8 && absY < 8) {
      const rect = renderer.domElement.getBoundingClientRect();
      ndcPointer.x = ((endX - rect.left) / rect.width) * 2 - 1;
      ndcPointer.y = -((endY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ndcPointer, camera);
      const hits = raycaster.intersectObjects(gymMap.pinMeshes, false);
      if (hits.length > 0 && typeof hits[0].object.userData.branchIndex === 'number') {
        selectGymBranch(hits[0].object.userData.branchIndex);
      }
    }
    return;
  }

  if (!pricingMode) {
    // Touch swipe UP enters Mur des Tarifs 3D
    if (isTouch && dy < -75 && absY > absX * 1.45) {
      enterPricingMode(activePlanIndex, false);
    }
    return;
  }

  // Inside Pricing Mode: horizontal swipe changes screen, swipe down exits
  if (absX > 45 && absX > absY * 1.15) {
    if (dx < 0) selectPricingPlan(activePlanIndex + 1);
    else selectPricingPlan(activePlanIndex - 1);
    return;
  }
  if (isTouch && dy > 85 && absY > absX * 1.35) {
    goToPreset('corridor');
    return;
  }

  // Direct click/tap on any of the 4 3D pricing screens
  if (pricingWall && absX < 8 && absY < 8) {
    const rect = renderer.domElement.getBoundingClientRect();
    ndcPointer.x = ((endX - rect.left) / rect.width) * 2 - 1;
    ndcPointer.y = -((endY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(ndcPointer, camera);
    const hits = raycaster.intersectObjects(pricingWall.screenMeshes, false);
    if (hits.length > 0 && typeof hits[0].object.userData.planIndex === 'number') {
      selectPricingPlan(hits[0].object.userData.planIndex);
    }
  }
}

if (mapCarouselEl) {
  mapCarouselEl.addEventListener('touchstart', (e) => {
    if (e.touches.length === 1) carouselSwipeStartX = e.touches[0].clientX;
  }, { passive: true });
  mapCarouselEl.addEventListener('touchend', (e) => {
    if (carouselSwipeStartX === null || e.changedTouches.length < 1) return;
    const dx = e.changedTouches[0].clientX - carouselSwipeStartX;
    carouselSwipeStartX = null;
    if (Math.abs(dx) > 40) selectGymBranch(activeBranchIndex + (dx < 0 ? 1 : -1));
  }, { passive: true });
}

rootEl.addEventListener('touchstart', (e) => {
  if (e.touches.length !== 1) {
    gestureStart = null;
    mapOrbitDrag = null;
    return;
  }
  const t = e.touches[0];
  gestureStart = { x: t.clientX, y: t.clientY, isTouch: true };
  if (gymMapMode) mapOrbitDrag = { x: t.clientX, y: t.clientY, startAz: mapOrbitAz, startEl: mapOrbitEl };
}, { passive: true });

rootEl.addEventListener('touchmove', (e) => {
  if (!gymMapMode || !mapOrbitDrag || e.touches.length !== 1) return;
  const t = e.touches[0];
  const dx = t.clientX - mapOrbitDrag.x;
  const dy = t.clientY - mapOrbitDrag.y;
  mapOrbitAz = THREE.MathUtils.clamp(mapOrbitDrag.startAz - dx * 0.0028, -0.38, 0.38);
  mapOrbitEl = THREE.MathUtils.clamp(mapOrbitDrag.startEl + dy * 0.0020, -0.22, 0.28);
}, { passive: true });

rootEl.addEventListener('touchend', (e) => {
  mapOrbitDrag = null;
  if (!gestureStart || !gestureStart.isTouch || e.changedTouches.length < 1) return;
  const t = e.changedTouches[0];
  handleGestureEnd(t.clientX, t.clientY, true);
}, { passive: true });

rootEl.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'touch') return;
  if (!pricingMode && !gymMapMode) return;
  gestureStart = { x: e.clientX, y: e.clientY, isTouch: false };
  if (gymMapMode) mapOrbitDrag = { x: e.clientX, y: e.clientY, startAz: mapOrbitAz, startEl: mapOrbitEl };
});

rootEl.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch' || !gymMapMode || !mapOrbitDrag) return;
  const dx = e.clientX - mapOrbitDrag.x;
  const dy = e.clientY - mapOrbitDrag.y;
  mapOrbitAz = THREE.MathUtils.clamp(mapOrbitDrag.startAz - dx * 0.0025, -0.38, 0.38);
  mapOrbitEl = THREE.MathUtils.clamp(mapOrbitDrag.startEl + dy * 0.0018, -0.22, 0.28);
});

rootEl.addEventListener('pointerup', (e) => {
  if (e.pointerType === 'touch') return;
  mapOrbitDrag = null;
  if (!gestureStart || gestureStart.isTouch) return;
  handleGestureEnd(e.clientX, e.clientY, false);
});

window.addEventListener('keydown', (e) => {
  if (!pricingMode && !gymMapMode) return;
  if (e.key === 'Escape') {
    if (subModalEl && !subModalEl.hidden) closeSubscribeModal();
    else goToPreset('corridor');
    return;
  }
  if (subModalEl && !subModalEl.hidden) return;
  if (gymMapMode) {
    if (e.key === 'ArrowRight') selectGymBranch(activeBranchIndex + 1);
    else if (e.key === 'ArrowLeft') selectGymBranch(activeBranchIndex - 1);
    return;
  }
  if (e.key === 'ArrowRight') selectPricingPlan(activePlanIndex + 1);
  else if (e.key === 'ArrowLeft') selectPricingPlan(activePlanIndex - 1);
});

// Bind Pricing HUD & Modal controls
if (btnPlanPrev) btnPlanPrev.addEventListener('click', () => selectPricingPlan(activePlanIndex - 1));
if (btnPlanNext) btnPlanNext.addEventListener('click', () => selectPricingPlan(activePlanIndex + 1));
pricingDots.forEach((dot) => {
  dot.addEventListener('click', () => {
    const idx = parseInt(dot.dataset.plan, 10);
    if (!Number.isNaN(idx)) selectPricingPlan(idx);
  });
});
if (btnSubscribe) btnSubscribe.addEventListener('click', openSubscribeModal);
if (btnSubClose) btnSubClose.addEventListener('click', closeSubscribeModal);
if (btnSubCloseX) btnSubCloseX.addEventListener('click', closeSubscribeModal);
if (subModalBackdrop) subModalBackdrop.addEventListener('click', closeSubscribeModal);
if (btnSubConfirm) {
  btnSubConfirm.addEventListener('click', () => {
    if (subConfirmMsgEl) subConfirmMsgEl.hidden = false;
    btnSubConfirm.disabled = true;
  });
}

// --- ASYNC STAGED SCENE INITIALIZATION ---
let mascot = null;
let atmosphere = null;
let post = null;
let construction = null;

async function initScene() {
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const yieldTick = () => new Promise((r) => setTimeout(r, 0));

  setProgress(18, 'Synthèse des briques, du bois et des dalles anthracite…');
  await yieldTick();

  const textures = {
    floor: createFloorTextures(maxAniso),
    brick: createBrickWallTextures(maxAniso),
    wood: createWoodPlankTextures(maxAniso),
    neonSign: createNeonSignTexture(),
    windowGlass: createWindowGlassTexture(),
    leather: createLeatherTextures(maxAniso),
    knit: createRibbedKnitTextures(maxAniso),
    helmet: createHelmetTextures(maxAniso),
    tactical: createTacticalAndBootTextures(maxAniso),
    metal: createMetalEquipmentTextures(maxAniso),
    treadmill: createTreadmillTextures(maxAniso),
    hexPatch: createHexPatchTexture(),
    sprites: createUtilitySprites()
  };

  setProgress(42, 'Calcul de la carte RoomEnvironment…');
  await yieldTick();

  scene.environment = createGymEnvironment(renderer);
  scene.environmentIntensity = 0.68;

  setProgress(62, 'Construction du loft, fenêtres et miroirs…');
  await yieldTick();

  const gym = buildGymArchitecture(scene, textures, mobile);
  const floor = buildReflectiveFloor(scene, textures, mobile);

  // Recursion guard between satin floor Reflector and right backlit mirror Reflector
  if (floor.reflector && gym.mirrorReflector) {
    const origFloorBefore = floor.reflector.onBeforeRender;
    const origMirrorBefore = gym.mirrorReflector.onBeforeRender;

    floor.reflector.onBeforeRender = function (...args) {
      const prevMirrorVis = gym.mirrorReflector.visible;
      gym.mirrorReflector.visible = false;
      try {
        origFloorBefore.apply(this, args);
      } finally {
        gym.mirrorReflector.visible = prevMirrorVis;
      }
    };

    gym.mirrorReflector.onBeforeRender = function (...args) {
      const prevFloorVis = floor.reflector.visible;
      floor.reflector.visible = false;
      try {
        origMirrorBefore.apply(this, args);
      } finally {
        floor.reflector.visible = prevFloorVis;
      }
    };
  }

  setProgress(78, 'Installation des équipements et du Mur des Tarifs 3D…');
  await yieldTick();

  const equipment = buildGymEquipment(scene, textures);
  mascot = buildRobotMascot(scene, textures);
  atmosphere = buildAtmosphere(scene, textures, gym, mobile);
  pricingWall = buildPricingWall(scene, gym, maxAniso);
  gymMap = buildGymMap(scene, renderer);
  gymRefs = { gym, floor, equipment, mascot, atmosphere, pricingWall };
  updatePricingHud();
  updateGymMapHud();

  setProgress(92, 'Calibration optique ACESFilmic et SSAO…');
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

  document.querySelectorAll('.ctrl-btn[data-cam]').forEach((btn) => {
    btn.addEventListener('click', () => goToPreset(btn.dataset.cam));
  });
  const resetBtn = document.getElementById('btn-reset');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => goToPreset('corridor'));
  }
  const btnBuild = document.getElementById('btn-build');
  if (btnBuild) {
    btnBuild.addEventListener('click', () => {
      exitPricingMode();
      exitGymMapMode();
    });
  }
  const btnBuildSkip = document.getElementById('btn-build-skip');
  if (btnBuildSkip) {
    btnBuildSkip.addEventListener('click', () => setActiveNavButton('corridor'));
  }

  if (autoBuild || (buildAtParam !== null && !Number.isNaN(buildAtParam))) {
    const startSec = buildAtParam !== null && !Number.isNaN(buildAtParam) ? buildAtParam : 0;
    construction.start(startSec, true);
  } else if (initialView === 'pricing') {
    enterPricingMode(activePlanIndex, true);
  } else if (initialView === 'gyms') {
    enterGymMapMode(activeBranchIndex, true);
  } else {
    goToPreset(initialView || 'corridor', true);
  }

  renderer.shadowMap.needsUpdate = true;

  window.__SALLE_3D__ = {
    goToPreset,
    enterPricingMode,
    exitPricingMode,
    selectPricingPlan,
    getActivePlanIndex: () => activePlanIndex,
    isPricingMode: () => pricingMode,
    enterGymMapMode,
    exitGymMapMode,
    selectGymBranch,
    getActiveBranchIndex: () => activeBranchIndex,
    isGymMapMode: () => gymMapMode,
    gymMap,
    construction,
    pricingWall,
    camera,
    controls,
    scene,
    renderer,
    COLLIDER_BOXES,
    resolveCameraCollisions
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

// --- STABLE RESIZE HANDLER ---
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
  if (gymMapMode) {
    if (savedGymState) savedGymState.fov = nowMobile ? 56 : 50;
    camera.fov = 30;
  } else {
    camera.fov = nowMobile ? 56 : 50;
  }
  camera.updateProjectionMatrix();

  renderer.setPixelRatio(computePixelRatio());
  renderer.setSize(w, h);
  if (post) post.setSize(w, h);

  if (pricingMode) {
    const pose = getPricingCameraPose(activePlanIndex);
    startCameraTransition(pose.pos, pose.target, 3.0, false);
  } else if (gymMapMode) {
    const pose = getGymMapCameraPose(activeBranchIndex);
    if (scene.fog) scene.fog.density = 0.0105 * Math.min(1, 35.8 / pose.distance);
    camera.position.copy(pose.pos);
    controls.target.copy(pose.target);
    camera.lookAt(controls.target);
    transition = null;
  }
});

// --- MAIN ANIMATION LOOP ---
const clock = new THREE.Clock();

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
      transition.t = Math.min(1, transition.t + delta * (transition.speed || 1.35));
      const ease = 1 - Math.pow(1 - transition.t, 3);
      camera.position.lerpVectors(transition.startPos, transition.endPos, ease);
      if (transition.withSlideArc) {
        // Subtle mid-slide pull-back -> gentle zoom-in onto active pricing screen
        camera.position.z -= Math.sin(transition.t * Math.PI) * 0.22;
      }
      if (transition.mapArcHeight) {
        camera.position.y += Math.sin(transition.t * Math.PI) * transition.mapArcHeight;
      }
      controls.target.lerpVectors(transition.startTarget, transition.endTarget, ease);
      if (transition.t >= 1) transition = null;
    }

    if (pricingMode) {
      if (slideArcTimer > 0) slideArcTimer = Math.max(0, slideArcTimer - delta);
      camera.lookAt(controls.target);
    } else if (gymMapMode) {
      if (camera.fov !== 30) {
        camera.fov = 30;
        camera.updateProjectionMatrix();
      }
      if (!transition && !mapOrbitDrag) {
        const damp = Math.min(1, delta * 3.8);
        mapOrbitAz *= (1 - damp);
        mapOrbitEl *= (1 - damp);
        if (Math.abs(mapOrbitAz) < 0.0005) mapOrbitAz = 0;
        if (Math.abs(mapOrbitEl) < 0.0005) mapOrbitEl = 0;
      }
      if (!transition && (mapOrbitDrag || Math.abs(mapOrbitAz) > 0 || Math.abs(mapOrbitEl) > 0)) {
        const pose = getGymMapCameraPose(activeBranchIndex);
        camera.position.lerp(pose.pos, Math.min(1, delta * 12));
        controls.target.lerp(pose.target, Math.min(1, delta * 12));
      }
      camera.lookAt(controls.target);
    } else {
      controls.update();
      resolveCameraCollisions(camera.position, controls.target);
    }

    if (gymMapMode && gymMap) {
      gymMap.update(delta, activeBranchIndex);
      if (mapFloatingBadgeEl) {
        gymMap.getActiveTopWorldPos(activeBranchIndex, mapBadgeProjVec);
        mapBadgeProjVec.project(camera);
        if (mapBadgeProjVec.z < 1) {
          const sx = (mapBadgeProjVec.x * 0.5 + 0.5) * window.innerWidth;
          const rawSy = (-mapBadgeProjVec.y * 0.5 + 0.5) * window.innerHeight;
          const pillsBottom = mapPillsRowEl ? mapPillsRowEl.getBoundingClientRect().bottom : 104;
          const badgeH = mapFloatingBadgeEl.offsetHeight || 56;
          const minSy = Math.round(pillsBottom + badgeH + 22);
          const sy = Math.max(minSy, Math.min(window.innerHeight - 245, rawSy));
          mapFloatingBadgeEl.style.left = `${sx.toFixed(1)}px`;
          mapFloatingBadgeEl.style.top = `${sy.toFixed(1)}px`;
          mapFloatingBadgeEl.style.opacity = '1';
        } else {
          mapFloatingBadgeEl.style.opacity = '0';
        }
      }
    } else {
      if (mascot) mascot.update(elapsed, delta);
      if (atmosphere) atmosphere.update(elapsed);
      if (pricingWall) pricingWall.update(delta, activePlanIndex, pricingMode);
    }

    if (post) {
      const focusDist = camera.position.distanceTo(controls.target);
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
