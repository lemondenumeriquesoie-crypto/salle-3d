import * as THREE from 'three';

/**
 * Live 44-second block-by-block "Construction" choreographer:
 * Phase 1 (00–05s): Sol béton scellé & miroir planaire
 * Phase 2 (05–11s): Murs béton brut, plafond et charpente acier
 * Phase 3 (11–16.5s): Pose et allumage séquentiel des bandes LED orange
 * Phase 4 (16.5–22.5s): Installation des 14 tapis de course (un par un)
 * Phase 5 (22.5–28.5s): Montage des 7 racks et des 168 haltères gradués
 * Phase 6 (28.5–33.5s): Assemblage des cages de traction, power racks et barres olympiques
 * Phase 7 (33.5–39.5s): Assemblage de la mascotte robot (bottes → pantalon → cuir → casque → LED)
 * Phase 8 (39.5–44.0s): Brume volumétrique, poussières en suspension et étalonnage cinéma
 */
export const CONSTRUCTION_DURATION = 44.0;

const PHASES = [
  { id: 1, start: 0.0,  end: 5.0,  label: 'Coulage du sol béton miroir' },
  { id: 2, start: 5.0,  end: 11.0, label: 'Murs béton brut et charpente acier' },
  { id: 3, start: 11.0, end: 16.5, label: 'Pose et allumage des bandes LED orange' },
  { id: 4, start: 16.5, end: 22.5, label: 'Installation des 14 tapis de course' },
  { id: 5, start: 22.5, end: 28.5, label: 'Montage des racks et 168 haltères' },
  { id: 6, start: 28.5, end: 33.5, label: 'Cages de traction et barres olympiques' },
  { id: 7, start: 33.5, end: 39.5, label: 'Assemblage de la mascotte robot' },
  { id: 8, start: 39.5, end: 44.0, label: 'Brume volumétrique et étalonnage cinéma' }
];

function rangeProgress(t, start, end) {
  return THREE.MathUtils.clamp((t - start) / Math.max(0.0001, end - start), 0, 1);
}

function formatClock(sec) {
  const s = Math.max(0, Math.min(Math.round(CONSTRUCTION_DURATION), Math.floor(sec)));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

export function createConstructionDirector({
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
}) {
  const hudEl = document.getElementById('build-hud');
  const stepEl = document.getElementById('build-step');
  const labelEl = document.getElementById('build-label');
  const pctEl = document.getElementById('build-pct');
  const timeEl = document.getElementById('build-time');
  const barEl = document.getElementById('build-bar');
  const btnBuild = document.getElementById('btn-build');
  const btnSkip = document.getElementById('btn-build-skip');

  let active = false;
  let elapsed = CONSTRUCTION_DURATION;
  let cameraGuided = true;
  let lastShadowUpdateTime = -1;

  // Yield guided camera immediately if the user drags or scrolls (360° always stays free!)
  controls.addEventListener('start', () => {
    if (active) cameraGuided = false;
  });

  function updateHud(t) {
    if (!hudEl) return;
    const pct = Math.round((THREE.MathUtils.clamp(t / CONSTRUCTION_DURATION, 0, 1)) * 100);
    let current = PHASES[PHASES.length - 1];
    for (let i = 0; i < PHASES.length; i++) {
      if (t < PHASES[i].end || i === PHASES.length - 1) {
        current = PHASES[i];
        break;
      }
    }

    if (stepEl) stepEl.textContent = `CHANTIER · ${current.id}/${PHASES.length}`;
    if (labelEl) labelEl.textContent = current.label;
    if (pctEl) pctEl.textContent = `${pct} %`;
    if (timeEl) timeEl.textContent = `${formatClock(t)} / ${formatClock(CONSTRUCTION_DURATION)}`;
    if (barEl) barEl.style.width = `${pct}%`;

    if (btnBuild) {
      btnBuild.classList.toggle('active', active);
      btnBuild.textContent = active ? 'Relancer' : 'Construction';
    }
  }

  function applyGuidedCamera(t, instant = false) {
    if (!cameraGuided) return;
    const presets = getCameraPresets();
    const desiredPos = new THREE.Vector3();
    const desiredTarget = new THREE.Vector3();

    if (t < 16.5) {
      desiredPos.copy(presets.corridor.pos);
      desiredPos.y += 0.22;
      desiredPos.z += 0.45;
      desiredTarget.copy(presets.corridor.target);
    } else if (t < 22.5) {
      const p = rangeProgress(t, 16.5, 22.5);
      desiredPos.set(0.75 + p * 0.45, 1.32, 4.35 - p * 0.4);
      desiredTarget.set(-2.35, 0.85, -3.2);
    } else if (t < 28.5) {
      const p = rangeProgress(t, 22.5, 28.5);
      desiredPos.set(-0.75 - p * 0.4, 1.28, 4.25 - p * 0.4);
      desiredTarget.set(2.35, 0.78, -3.2);
    } else if (t < 33.5) {
      desiredPos.copy(presets.corridor.pos);
      desiredTarget.copy(presets.corridor.target);
    } else {
      const p = rangeProgress(t, 33.5, 37.0);
      const ease = 1 - Math.pow(1 - p, 3);
      desiredPos.lerpVectors(presets.corridor.pos, presets.hero.pos, ease);
      desiredTarget.lerpVectors(presets.corridor.target, presets.hero.target, ease);
    }

    if (instant) {
      camera.position.copy(desiredPos);
      controls.target.copy(desiredTarget);
    } else {
      camera.position.lerp(desiredPos, 0.045);
      controls.target.lerp(desiredTarget, 0.055);
    }
  }

  function applyAtTime(t, instantCamera = false) {
    elapsed = THREE.MathUtils.clamp(t, 0, CONSTRUCTION_DURATION);

    const floorP = rangeProgress(elapsed, 0.0, 5.0);
    const wallsP = rangeProgress(elapsed, 5.0, 8.2);
    const structP = rangeProgress(elapsed, 7.2, 11.0);
    const ledsP = rangeProgress(elapsed, 11.0, 16.5);
    const treadmillsP = rangeProgress(elapsed, 16.5, 22.5);
    const racksP = rangeProgress(elapsed, 22.5, 25.4);
    const dumbbellsP = rangeProgress(elapsed, 24.4, 28.5);
    const otherP = rangeProgress(elapsed, 28.5, 33.5);
    const mascotP = rangeProgress(elapsed, 33.5, 39.5);
    const atmoP = rangeProgress(elapsed, 39.5, 44.0);

    const fogDensity = atmosphere.setBuildProgress(atmoP);
    floor.setBuildState(floorP, ledsP, mascotP, fogDensity);
    gym.setBuildState({ walls: wallsP, structure: structP, leds: ledsP });
    equipment.setBuildState({
      treadmills: treadmillsP,
      racks: racksP,
      dumbbells: dumbbellsP,
      other: otherP
    });
    mascot.setBuildProgress(mascotP);
    if (post) {
      post.setEffectsAmount(0.25 + 0.75 * atmoP);
    }

    if (Math.abs(elapsed - lastShadowUpdateTime) > 0.2 || elapsed >= CONSTRUCTION_DURATION) {
      renderer.shadowMap.needsUpdate = true;
      lastShadowUpdateTime = elapsed;
    }

    applyGuidedCamera(elapsed, instantCamera);
    updateHud(elapsed);
  }

  function start(startAtSeconds = 0, instantCamera = true) {
    active = startAtSeconds < CONSTRUCTION_DURATION;
    cameraGuided = true;
    lastShadowUpdateTime = -1;
    if (hudEl) hudEl.classList.toggle('visible', active);
    applyAtTime(startAtSeconds, instantCamera);
  }

  function finishImmediately() {
    active = false;
    cameraGuided = false;
    applyAtTime(CONSTRUCTION_DURATION, false);
    if (hudEl) hudEl.classList.remove('visible');
    renderer.shadowMap.needsUpdate = true;
  }

  function update(delta) {
    if (!active) return;
    elapsed += delta;
    if (elapsed >= CONSTRUCTION_DURATION) {
      elapsed = CONSTRUCTION_DURATION;
      applyAtTime(CONSTRUCTION_DURATION, false);
      active = false;
      if (hudEl) {
        if (stepEl) stepEl.textContent = 'CHANTIER · TERMINÉ';
        if (labelEl) labelEl.textContent = 'Salle prête — exploration 360° libre';
        setTimeout(() => {
          if (!active && hudEl) hudEl.classList.remove('visible');
        }, 2000);
      }
      updateHud(CONSTRUCTION_DURATION);
      renderer.shadowMap.needsUpdate = true;
      return;
    }
    applyAtTime(elapsed, false);
  }

  if (btnBuild) {
    btnBuild.addEventListener('click', () => start(0, false));
  }
  if (btnSkip) {
    btnSkip.addEventListener('click', () => finishImmediately());
  }

  return {
    start,
    finishImmediately,
    applyAtTime,
    update,
    isActive: () => active,
    getElapsed: () => elapsed
  };
}
