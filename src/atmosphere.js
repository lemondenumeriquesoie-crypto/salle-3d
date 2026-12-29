import * as THREE from 'three';

/**
 * Adds subtle neutral industrial loft haze, delicate cool-daylight slanted
 * shafts entering from the 5 tall left factory windows, and faint suspended
 * dust motes catching the daylight.
 */
export function buildAtmosphere(scene, textures, gymInfo, isMobile = false) {
  scene.fog = new THREE.FogExp2(0x101318, 0.0085);

  const group = new THREE.Group();
  group.name = 'DaylightAtmosphere';

  const shaftUniforms = {
    uTime: { value: 0 },
    uColor: { value: new THREE.Color(0xd4e6ff) },
    uIntensity: { value: 0.018 }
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
        edgeX = pow(max(edgeX, 0.0), 2.2);

        float vertFade = pow(clamp(vUv.y, 0.0, 1.0), 1.35) * smoothstep(0.0, 0.25, vUv.y);

        vec3 V = normalize(cameraPosition - vWorldPos);
        float facing = pow(abs(dot(normalize(vNormalW), V)), 0.85);

        float mist = 0.72 + 0.28 * noise(vec2(vUv.x * 3.2 + uTime * 0.025, vUv.y * 2.4 - uTime * 0.03));
        float alpha = edgeX * vertFade * facing * mist * uIntensity;
        gl_FragColor = vec4(uColor * alpha, alpha);
      }
    `
  });

  // Soft slanted cool daylight beams entering from the 5 left factory windows
  const winZs = [3.0, -0.8, -4.6, -8.4, -12.2];
  winZs.forEach((wz) => {
    const beam = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 4.4), shaftMat);
    beam.position.set(-3.85, 2.35, wz);
    beam.rotation.z = 0.42;
    beam.rotation.y = Math.PI / 2 - 0.12;
    group.add(beam);
  });

  // Faint floating dust motes catching daylight near left side and upper volume
  const dustCount = isMobile ? 120 : 220;
  const positions = new Float32Array(dustCount * 3);
  const colors = new Float32Array(dustCount * 3);
  const phases = new Float32Array(dustCount);

  const coolDust = new THREE.Color(0xc8d8ee);
  const warmDust = new THREE.Color(0xdcc29e);

  let seed = 1414;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = 0; i < dustCount; i++) {
    const x = -4.8 + rand() * 9.6;
    const y = 0.7 + rand() * 4.2;
    const z = -17.0 + rand() * 23.0;
    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;
    phases[i] = rand() * Math.PI * 2;

    const mixT = THREE.MathUtils.clamp((x + 4.8) / 9.6, 0, 1);
    const c = coolDust.clone().lerp(warmDust, mixT * 0.65);
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }

  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  dustGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const dustMat = new THREE.PointsMaterial({
    size: isMobile ? 0.019 : 0.016,
    map: textures.sprites.dustTex,
    vertexColors: true,
    transparent: true,
    opacity: 0.12,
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
    const fogDensity = 0.003 + 0.0055 * atmoAmount;
    scene.fog.density = fogDensity;
    shaftUniforms.uIntensity.value = 0.018 * atmoAmount;
    dustMat.opacity = 0.12 * atmoAmount;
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
      arr[idx] += Math.sin(elapsed * 0.18 + ph) * 0.00038;
      arr[idx + 1] += Math.cos(elapsed * 0.15 + ph * 1.2) * 0.00032;
      if (arr[idx + 1] > 5.0) arr[idx + 1] = 0.4;
      if (arr[idx + 1] < 0.35) arr[idx + 1] = 4.9;
    }
    attr.needsUpdate = true;
  }

  return { group, setBuildProgress, update };
}
