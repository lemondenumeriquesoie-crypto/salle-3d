import * as THREE from 'three';

export const PRICING_PLANS = [
  {
    id: 'weekend',
    name: 'WEEKEND',
    price: '4,99 $',
    period: '/ 2 sem.',
    annual: '129,75 $/an',
    popular: false,
    badge: null,
    tagline: 'Vendredi au dimanche, cardio & muscu.',
    perks: [
      'Accès vendredi au dimanche',
      'Zone cardio & musculation',
      'Vestiaires & douches inclus'
    ]
  },
  {
    id: 'econo',
    name: 'ÉCONO',
    price: '10,99 $',
    period: '/ 2 sem.',
    annual: '285,75 $/an',
    popular: false,
    badge: null,
    tagline: 'Accès 7/7 à ton gym local.',
    perks: [
      'Accès illimité 7 jours / 7',
      'Ton gym local FORGE.14',
      'Cardio, poids libres & cages'
    ]
  },
  {
    id: 'platine',
    name: 'PLATINE',
    price: '15,99 $',
    period: '/ 2 sem.',
    annual: '415,75 $/an',
    popular: true,
    badge: 'LE PLUS POPULAIRE',
    tagline: 'Tous les gyms, 24/7, Zone Détente & Entraînement Platine.',
    perks: [
      'Accès à tous les gyms, 24/7',
      'Zone Détente incluse',
      'Entraînement Platine',
      'Espaces premium & récupération'
    ]
  },
  {
    id: 'extra',
    name: 'EXTRA',
    price: '24,99 $',
    period: '/ 2 sem.',
    annual: '649,75 $/an',
    popular: false,
    badge: null,
    tagline: 'Tout Platine + cours en groupe, Zumba, bronzage.',
    perks: [
      'Tous les avantages Platine',
      'Cours en groupe illimités',
      'Zumba & studios collectifs',
      'Bronzage inclus 7/7'
    ]
  }
];

function drawRoundedRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function createHeaderTexture(maxAniso = 8) {
  const w = 1024;
  const h = 140;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Subtle decorative horizontal amber rules
  const lineGradL = ctx.createLinearGradient(60, 0, 290, 0);
  lineGradL.addColorStop(0, 'rgba(255, 168, 56, 0.0)');
  lineGradL.addColorStop(1, 'rgba(255, 168, 56, 0.78)');
  ctx.fillStyle = lineGradL;
  ctx.fillRect(60, h * 0.5 - 1.5, 210, 3);

  const lineGradR = ctx.createLinearGradient(w - 270, 0, w - 60, 0);
  lineGradR.addColorStop(0, 'rgba(255, 168, 56, 0.78)');
  lineGradR.addColorStop(1, 'rgba(255, 168, 56, 0.0)');
  ctx.fillStyle = lineGradR;
  ctx.fillRect(w - 270, h * 0.5 - 1.5, 210, 3);

  ctx.font = '700 44px "Inter", "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#f4f6fa';
  ctx.shadowColor = 'rgba(255, 160, 48, 0.45)';
  ctx.shadowBlur = 16;
  ctx.fillText('TARIFS  ·  FORGE.14', w * 0.5, h * 0.5 + 1);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

function createHaloTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(size * 0.5, size * 0.5, 18, size * 0.5, size * 0.5, size * 0.5);
  grad.addColorStop(0.0, 'rgba(255, 224, 176, 0.92)');
  grad.addColorStop(0.52, 'rgba(255, 166, 66, 0.34)');
  grad.addColorStop(0.82, 'rgba(255, 140, 32, 0.08)');
  grad.addColorStop(1.0, 'rgba(255, 140, 32, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPlanScreenTexture(plan, maxAniso = 8) {
  const w = 1024;
  const h = 1408;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Obsidian-slate vertical background gradient
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  if (plan.popular) {
    bg.addColorStop(0.0, '#181410');
    bg.addColorStop(0.35, '#12141b');
    bg.addColorStop(1.0, '#090b10');
  } else {
    bg.addColorStop(0.0, '#121620');
    bg.addColorStop(0.45, '#0e1118');
    bg.addColorStop(1.0, '#090b10');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle top radial glow behind badge/title
  const topGlow = ctx.createRadialGradient(w * 0.5, 120, 20, w * 0.5, 120, 560);
  if (plan.popular) {
    topGlow.addColorStop(0.0, 'rgba(255, 152, 32, 0.34)');
    topGlow.addColorStop(0.55, 'rgba(255, 130, 18, 0.08)');
    topGlow.addColorStop(1.0, 'rgba(255, 130, 18, 0.0)');
  } else {
    topGlow.addColorStop(0.0, 'rgba(210, 224, 245, 0.14)');
    topGlow.addColorStop(0.6, 'rgba(180, 196, 220, 0.03)');
    topGlow.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
  }
  ctx.fillStyle = topGlow;
  ctx.fillRect(0, 0, w, h);

  // Subtle architectural grid lines
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.026)';
  ctx.lineWidth = 1;
  for (let gx = 64; gx < w; gx += 64) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, h);
    ctx.stroke();
  }
  for (let gy = 64; gy < h; gy += 64) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(w, gy);
    ctx.stroke();
  }

  // Crisp inner hairline border
  drawRoundedRect(ctx, 34, 34, w - 68, h - 68, 30);
  ctx.strokeStyle = plan.popular ? 'rgba(255, 168, 52, 0.65)' : 'rgba(220, 230, 245, 0.18)';
  ctx.lineWidth = plan.popular ? 4 : 2;
  ctx.stroke();

  // Top luminous accent strip
  const stripGrad = ctx.createLinearGradient(120, 0, w - 120, 0);
  if (plan.popular) {
    stripGrad.addColorStop(0, 'rgba(255, 148, 28, 0)');
    stripGrad.addColorStop(0.5, 'rgba(255, 194, 92, 1)');
    stripGrad.addColorStop(1, 'rgba(255, 148, 28, 0)');
  } else {
    stripGrad.addColorStop(0, 'rgba(230, 238, 250, 0)');
    stripGrad.addColorStop(0.5, 'rgba(235, 240, 248, 0.55)');
    stripGrad.addColorStop(1, 'rgba(230, 238, 250, 0)');
  }
  ctx.fillStyle = stripGrad;
  ctx.fillRect(120, 34, w - 240, 6);

  // Popular badge pill on PLATINE
  if (plan.popular && plan.badge) {
    const bw = 490;
    const bh = 66;
    const bx = (w - bw) * 0.5;
    const by = 88;
    ctx.save();
    ctx.shadowColor = 'rgba(255, 140, 0, 0.55)';
    ctx.shadowBlur = 22;
    drawRoundedRect(ctx, bx, by, bw, bh, 33);
    const pillGrad = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
    pillGrad.addColorStop(0, '#ffa938');
    pillGrad.addColorStop(1, '#ff7708');
    ctx.fillStyle = pillGrad;
    ctx.fill();
    ctx.restore();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#120d08';
    ctx.font = '800 30px "Inter", "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`★  ${plan.badge}`, w * 0.5, by + bh * 0.5 + 1);
  } else {
    // Subtle tier tag
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(210, 220, 234, 0.55)';
    ctx.font = '600 24px "Inter", "Segoe UI", system-ui, sans-serif';
    ctx.fillText('FORFAIT FORGE.14', w * 0.5, 122);
  }

  // Plan Name
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = plan.popular ? '#ffd28c' : '#f4f6fa';
  ctx.font = '800 102px "Inter", "Segoe UI", system-ui, sans-serif';
  if (plan.popular) {
    ctx.save();
    ctx.shadowColor = 'rgba(255, 152, 32, 0.35)';
    ctx.shadowBlur = 20;
    ctx.fillText(plan.name, w * 0.5, 258);
    ctx.restore();
  } else {
    ctx.fillText(plan.name, w * 0.5, 258);
  }

  // Main price
  ctx.fillStyle = plan.popular ? '#ffaa3d' : '#ffffff';
  ctx.font = '800 144px "Inter", "Segoe UI", system-ui, sans-serif';
  ctx.fillText(plan.price, w * 0.5, 434);

  // Billing period
  ctx.fillStyle = 'rgba(220, 228, 240, 0.78)';
  ctx.font = '600 44px "Inter", "Segoe UI", system-ui, sans-serif';
  ctx.fillText(plan.period, w * 0.5, 532);

  // Annual total pill
  const aw = 370;
  const ah = 64;
  const ax = (w - aw) * 0.5;
  const ay = 584;
  drawRoundedRect(ctx, ax, ay, aw, ah, 32);
  ctx.fillStyle = plan.popular ? 'rgba(255, 152, 36, 0.16)' : 'rgba(255, 255, 255, 0.06)';
  ctx.fill();
  ctx.strokeStyle = plan.popular ? 'rgba(255, 168, 52, 0.5)' : 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = plan.popular ? '#ffda9e' : '#dfe6f0';
  ctx.font = '600 32px "Inter", "Segoe UI", system-ui, sans-serif';
  ctx.fillText(plan.annual, w * 0.5, ay + ah * 0.5 + 1);

  // Divider rule
  const divGrad = ctx.createLinearGradient(110, 0, w - 110, 0);
  divGrad.addColorStop(0, 'rgba(255,255,255,0)');
  divGrad.addColorStop(0.5, plan.popular ? 'rgba(255, 164, 48, 0.55)' : 'rgba(255,255,255,0.22)');
  divGrad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = divGrad;
  ctx.fillRect(110, 706, w - 220, 3);

  // Check-marked perks list
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  let py = 804;
  const lineStep = plan.perks.length >= 4 ? 102 : 118;

  plan.perks.forEach((perk) => {
    const cx = 132;
    ctx.beginPath();
    ctx.arc(cx, py, 24, 0, Math.PI * 2);
    ctx.fillStyle = plan.popular ? 'rgba(255, 152, 36, 0.22)' : 'rgba(255, 255, 255, 0.09)';
    ctx.fill();
    ctx.strokeStyle = plan.popular ? '#ffaa38' : 'rgba(220, 230, 244, 0.55)';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Checkmark
    ctx.beginPath();
    ctx.moveTo(cx - 10, py + 1);
    ctx.lineTo(cx - 2, py + 9);
    ctx.lineTo(cx + 11, py - 8);
    ctx.strokeStyle = plan.popular ? '#ffd28a' : '#f4f7fc';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();

    ctx.fillStyle = '#edf1f7';
    ctx.font = '500 40px "Inter", "Segoe UI", system-ui, sans-serif';
    ctx.fillText(perk, cx + 48, py + 2);
    py += lineStep;
  });

  // Bottom decorative indicator bar inside screen
  drawRoundedRect(ctx, 110, h - 146, w - 220, 68, 34);
  ctx.fillStyle = plan.popular ? 'rgba(255, 148, 28, 0.20)' : 'rgba(255, 255, 255, 0.05)';
  ctx.fill();
  ctx.strokeStyle = plan.popular ? 'rgba(255, 168, 52, 0.72)' : 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = plan.popular ? '#ffdeaa' : 'rgba(232, 238, 246, 0.85)';
  ctx.font = '700 30px "Inter", "Segoe UI", system-ui, sans-serif';
  ctx.fillText(plan.popular ? 'MEILLEUR RAPPORT QUALITÉ-PRIX' : 'DÉCOUVRIR CE FORFAIT', w * 0.5, h - 111);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds the dedicated "Mur des Tarifs 3D" mounted on the front dark brick wall
 * (z = gymInfo.zFront, facing -Z) with 4 high-sharpness backlit 3D screens and
 * zero extra GPU Three.js light sources.
 */
export function buildPricingWall(scene, gymInfo, maxAniso = 8) {
  const group = new THREE.Group();
  group.name = 'PricingWall3D';

  const wallZ = gymInfo.zFront; // 9.5
  const screenW = 1.78;
  const screenH = 2.45;
  const screenY = 2.02;
  const screenZ = wallZ - 0.11;
  // Facing +Z wall from inside the gym: +X is viewer's LEFT, -X is viewer's RIGHT
  const xs = [3.27, 1.09, -1.09, -3.27];

  const chassisMat = new THREE.MeshStandardMaterial({
    color: 0x16191f,
    roughness: 0.36,
    metalness: 0.78
  });

  const haloTex = createHaloTexture();
  const headerTex = createHeaderTexture(maxAniso);

  // Architectural header plaque above the 4 pricing screens
  const headerRail = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.04, 0.04), chassisMat);
  headerRail.position.set(0, 3.44, wallZ - 0.05);
  group.add(headerRail);

  const headerPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(3.8, 0.50),
    new THREE.MeshBasicMaterial({
      map: headerTex,
      transparent: true,
      depthWrite: false
    })
  );
  headerPlane.position.set(0, 3.74, wallZ - 0.08);
  headerPlane.rotation.y = Math.PI;
  group.add(headerPlane);

  const screenCenters = [];
  const screenMeshes = [];
  const entries = [];

  PRICING_PLANS.forEach((plan, idx) => {
    const sx = xs[idx];
    const center = new THREE.Vector3(sx, screenY, screenZ);
    screenCenters.push(center);

    const cardRoot = new THREE.Group();
    cardRoot.position.copy(center);
    cardRoot.rotation.y = Math.PI; // face into the gym (-Z)

    // Matte-black anodized aluminum display chassis
    const chassis = new THREE.Mesh(
      new THREE.BoxGeometry(screenW + 0.08, screenH + 0.08, 0.08),
      chassisMat
    );
    cardRoot.add(chassis);

    // Rear LED cove backlight rim
    const baseFrameColor = plan.popular
      ? new THREE.Color(2.4, 1.35, 0.22)
      : new THREE.Color(1.42, 1.48, 1.62);

    const rimMat = new THREE.MeshBasicMaterial({
      color: baseFrameColor.clone()
    });
    const backRim = new THREE.Mesh(
      new THREE.BoxGeometry(screenW + 0.14, screenH + 0.14, 0.025),
      rimMat
    );
    backRim.position.z = -0.045;
    cardRoot.add(backRim);

    // Slim luminous front perimeter bezel (4 crisp strips)
    const bezelT = plan.popular ? 0.028 : 0.020;
    const bezelDepth = 0.018;
    const bezelZ = 0.044;
    const bezelTop = new THREE.Mesh(new THREE.BoxGeometry(screenW + bezelT * 2, bezelT, bezelDepth), rimMat);
    bezelTop.position.set(0, screenH * 0.5 + bezelT * 0.5, bezelZ);
    const bezelBot = bezelTop.clone();
    bezelBot.position.y = -(screenH * 0.5 + bezelT * 0.5);
    const bezelL = new THREE.Mesh(new THREE.BoxGeometry(bezelT, screenH, bezelDepth), rimMat);
    bezelL.position.set(-(screenW * 0.5 + bezelT * 0.5), 0, bezelZ);
    const bezelR = bezelL.clone();
    bezelR.position.x = screenW * 0.5 + bezelT * 0.5;
    cardRoot.add(bezelTop, bezelBot, bezelL, bezelR);

    // Soft additive halo cast onto the dark brick wall behind each screen (zero extra lights)
    const haloMat = new THREE.MeshBasicMaterial({
      map: haloTex,
      color: plan.popular ? new THREE.Color(0xffa430) : new THREE.Color(0xc8d8ee),
      transparent: true,
      opacity: plan.popular ? 0.42 : 0.20,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const haloPlane = new THREE.Mesh(new THREE.PlaneGeometry(screenW + 0.95, screenH + 0.95), haloMat);
    haloPlane.position.set(sx, screenY, wallZ - 0.02);
    haloPlane.rotation.y = Math.PI;
    group.add(haloPlane);

    // High-sharpness glare-free OLED screen display plane (zero light specular dots)
    const tex = createPlanScreenTexture(plan, maxAniso);
    const screenMat = new THREE.MeshBasicMaterial({
      map: tex,
      color: new THREE.Color(0.92, 0.92, 0.92),
      toneMapped: true,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1
    });

    const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(screenW, screenH), screenMat);
    screenMesh.position.z = 0.046;
    screenMesh.userData.planIndex = idx;
    cardRoot.add(screenMesh);
    screenMeshes.push(screenMesh);

    group.add(cardRoot);
    entries.push({
      plan,
      cardRoot,
      screenMat,
      rimMat,
      haloMat,
      baseZ: screenZ,
      curScale: 1.0,
      curZ: screenZ,
      curBright: 0.92,
      curHalo: plan.popular ? 0.42 : 0.20
    });
  });

  scene.add(group);

  function update(delta, activeIndex = 2, isPricingActive = false) {
    const k = Math.min(1, delta * 7.5);
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      const isSelected = isPricingActive && i === activeIndex;

      const targetScale = isSelected ? 1.032 : 1.0;
      const targetZ = e.baseZ - (isSelected ? 0.08 : 0.0); // pop forward along -Z toward camera
      const targetBright = isPricingActive ? (isSelected ? 1.06 : 0.72) : 0.85;
      const targetHalo = isPricingActive
        ? (isSelected ? (e.plan.popular ? 0.62 : 0.36) : (e.plan.popular ? 0.26 : 0.12))
        : (e.plan.popular ? 0.38 : 0.18);

      e.curScale += (targetScale - e.curScale) * k;
      e.curZ += (targetZ - e.curZ) * k;
      e.curBright += (targetBright - e.curBright) * k;
      e.curHalo += (targetHalo - e.curHalo) * k;

      e.cardRoot.scale.setScalar(e.curScale);
      e.cardRoot.position.z = e.curZ;
      e.screenMat.color.setScalar(e.curBright);
      e.haloMat.opacity = e.curHalo;

      if (e.plan.popular) {
        const boost = isSelected ? 1.25 : 0.90;
        e.rimMat.color.setRGB(2.4 * boost, 1.35 * boost, 0.22 * boost);
      } else {
        const boost = isSelected ? 1.38 : 0.78;
        e.rimMat.color.setRGB(1.42 * boost, 1.48 * boost, 1.62 * boost);
      }
    }
  }

  function setVisible(v) {
    group.visible = Boolean(v);
  }

  return {
    group,
    plans: PRICING_PLANS,
    screenCenters,
    screenMeshes,
    update,
    setVisible
  };
}
