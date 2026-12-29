import * as THREE from 'three';

/**
 * Adds dense industrial haze, volumetric orange-amber light shafts descending
 * from the ceiling LEDs & back wall, and drifting suspended dust particles
 * illuminated in the volumetric beams.
 */
export function buildAtmosphere(scene, textures, gymInfo, isMobile = false) {
  // Dark charcoal depth fog with low density (never obscures floor, machines or mascot)
  scene.fog = new THREE.FogExp2(0x0a0c10, 0.018);

  const group = new THREE.Group();
  group.name = 'VolumetricAtmosphere';

  // --- 1. VOLUMETRIC LIGHT SHAFTS (delicate warm orange atmospheric beams) ---
  const shaftUniforms = {
    uTime: { value: 0 },
    uColor: { value: new THREE.Color(0xff7200) },
    uIntensity: { value: 0.042 }
  };

  const shaftMat = new THREE.ShaderMaterial({
    uniforms: shaftUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vWorldPos;

      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vNormalW = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uIntensity;
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vWorldPos;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      void main() {
        float edgeX = sin(vUv.x * 3.14159265);
        edgeX = pow(max(edgeX, 0.0), 2.1);

        float vertFade = pow(clamp(vUv.y, 0.0, 1.0), 1.45) * smoothstep(0.0, 0.22, vUv.y);

        vec3 V = normalize(cameraPosition - vWorldPos);
        float facing = pow(abs(dot(normalize(vNormalW), V)), 0.75);

        float mist1 = noise(vec2(vUv.x * 3.5 + uTime * 0.04, vUv.y * 2.2 - uTime * 0.05));
        float mist2 = noise(vec2(vUv.x * 7.0 - uTime * 0.03, vUv.y * 4.5 + uTime * 0.02));
        float mist = 0.62 + 0.38 * (mist1 * 0.65 + mist2 * 0.35);

        float alpha = edgeX * vertFade * facing * mist * uIntensity;
        gl_FragColor = vec4(uColor * alpha, alpha);
      }
    `
  });

  const shaftSpecs = [
    { w: 2.8, h: 4.55, pos: [0, 2.52, -2.6], rotY: 0 },
    { w: 3.4, h: 4.65, pos: [0, 2.52, -7.8], rotY: 0 },
    { w: 3.8, h: 4.65, pos: [0, 2.52, -13.5], rotY: 0 },
    { w: 7.5, h: 4.55, pos: [0, 2.52, -5.0], rotY: Math.PI / 2 },
    { w: 3.2, h: 4.4, pos: [-4.6, 2.5, -5.2], rotY: 0.38 },
    { w: 3.2, h: 4.4, pos: [4.6, 2.5, -5.2], rotY: -0.38 },
    { w: 3.5, h: 4.4, pos: [-4.8, 2.5, -12.4], rotY: 0.32 },
    { w: 3.5, h: 4.4, pos: [4.8, 2.5, -12.4], rotY: -0.32 }
  ];

  shaftSpecs.forEach((sp) => {
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(sp.w, sp.h), shaftMat);
    plane.position.set(sp.pos[0], sp.pos[1], sp.pos[2]);
    plane.rotation.y = sp.rotY;
    group.add(plane);
  });

  const backGlowMat = shaftMat.clone();
  backGlowMat.uniforms = {
    uTime: shaftUniforms.uTime,
    uColor: { value: new THREE.Color(0xff7000) },
    uIntensity: { value: 0.045 }
  };
  const backMist = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 2.9), backGlowMat);
  backMist.position.set(0, 1.85, gymInfo.zBack + 1.2);
  group.add(backMist);

  // --- 2. SUBTLE WARM AMBER DUST MOTES (zero floating blue or white pixels) ---
  const dustCount = isMobile ? 160 : 320;
  const positions = new Float32Array(dustCount * 3);
  const colors = new Float32Array(dustCount * 3);
  const phases = new Float32Array(dustCount);

  const warmColor = new THREE.Color(0xd96b12);
  const dimAmber = new THREE.Color(0x703b14);

  let seed = 4242;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = 0; i < dustCount; i++) {
    const x = (rand() - 0.5) * 12.2;
    const y = 0.6 + rand() * 4.0;
    const z = -17.0 + rand() * 19.5;
    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;
    phases[i] = rand() * Math.PI * 2;

    const warmth = Math.min(1, Math.exp(-Math.abs(x) * 0.25) * 0.8 + (y / 5.0) * 0.45);
    const c = dimAmber.clone().lerp(warmColor, warmth);
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }

  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  dustGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const dustMat = new THREE.PointsMaterial({
    size: isMobile ? 0.022 : 0.019,
    map: textures.sprites.dustTex,
    vertexColors: true,
    transparent: true,
    opacity: 0.20,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true
  });

  const dustPoints = new THREE.Points(dustGeo, dustMat);
  group.add(dustPoints);

  scene.add(group);

  let atmoAmount = 1.0;

  function setBuildProgress(p) {
    atmoAmount = THREE.MathUtils.clamp(p, 0, 1);
    const fogDensity = 0.005 + 0.013 * atmoAmount;
    scene.fog.density = fogDensity;
    shaftUniforms.uIntensity.value = 0.042 * atmoAmount;
    backGlowMat.uniforms.uIntensity.value = 0.040 * atmoAmount;
    dustMat.opacity = 0.20 * atmoAmount;
    group.visible = atmoAmount > 0.01;
    return fogDensity;
  }

  function update(elapsed) {
    if (atmoAmount <= 0.01) return;
    shaftUniforms.uTime.value = elapsed;
    const attr = dustGeo.attributes.position;
    const arr = attr.array;
    for (let i = 0; i < dustCount; i++) {
      const idx = i * 3;
      const ph = phases[i];
      arr[idx] += Math.sin(elapsed * 0.22 + ph) * 0.00048;
      arr[idx + 1] += Math.cos(elapsed * 0.18 + ph * 1.3) * 0.00038;
      if (arr[idx + 1] > 4.75) arr[idx + 1] = 0.25;
      if (arr[idx + 1] < 0.2) arr[idx + 1] = 4.65;
    }
    attr.needsUpdate = true;
  }

  return { group, setBuildProgress, update };
}
