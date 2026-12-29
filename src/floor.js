import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';

export function buildReflectiveFloor(scene, textures, isMobile = false) {
  const floorW = 10.8;
  const floorL = 28.4;
  const floorZCenter = -4.5;

  const texRes = isMobile ? 384 : 512;
  const geo = new THREE.PlaneGeometry(floorW, floorL);

  const customFloorShader = {
    name: 'SatinAnthraciteTileReflectorShader',
    uniforms: {
      color: { value: null },
      tDiffuse: { value: null },
      textureMatrix: { value: null },
      tAlbedo: { value: textures.floor.map },
      tRoughness: { value: textures.floor.roughnessMap },
      tNormal: { value: textures.floor.normalMap },
      uRepeat: { value: new THREE.Vector2(4.5, 11.8) },
      uTexelSize: { value: new THREE.Vector2(1 / texRes, 1 / texRes) },
      uFogColor: { value: new THREE.Color(0x101318) },
      uFogDensity: { value: 0.0085 },
      uReveal: { value: 1.0 },
      uLedPower: { value: 1.0 },
      uMascotAO: { value: 1.0 }
    },
    vertexShader: /* glsl */ `
      uniform mat4 textureMatrix;
      varying vec4 vProjUv;
      varying vec2 vTexUv;
      varying vec3 vWorldPos;

      void main() {
        vProjUv = textureMatrix * vec4(position, 1.0);
        vTexUv = uv;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 color;
      uniform sampler2D tDiffuse;
      uniform sampler2D tAlbedo;
      uniform sampler2D tRoughness;
      uniform sampler2D tNormal;
      uniform vec2 uRepeat;
      uniform vec2 uTexelSize;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      uniform float uReveal;
      uniform float uLedPower;
      uniform float uMascotAO;

      varying vec4 vProjUv;
      varying vec2 vTexUv;
      varying vec3 vWorldPos;

      vec3 safeRefl(vec2 uv) {
        return clamp(max(texture2D(tDiffuse, clamp(uv, 0.002, 0.998)).rgb, vec3(0.0)), vec3(0.0), vec3(4.0));
      }

      void main() {
        if (uReveal < 0.999) {
          float rNorm = length(vWorldPos.xz * vec2(0.14, 0.056));
          if (rNorm > uReveal * 1.45) discard;
        }

        vec2 tileUv = vTexUv * uRepeat;

        // Hardware-linearized sRGB satin anthracite porcelain tile albedo (lifted slightly from crushed black)
        vec3 albedo = texture2D(tAlbedo, tileUv).rgb * 1.18 + vec3(0.008, 0.009, 0.011);

        float rough = clamp(texture2D(tRoughness, tileUv).r * 0.88, 0.42, 0.72);
        vec3 nMap = texture2D(tNormal, tileUv).xyz * 2.0 - 1.0;

        vec3 N = normalize(vec3(nMap.x * 0.24, 1.0, nMap.y * 0.24));
        vec3 V = normalize(cameraPosition - vWorldPos);
        float NdotV = max(dot(N, V), 0.001);

        vec2 baseUv = vProjUv.xy / max(vProjUv.w, 0.0001);
        float distCam = length(cameraPosition - vWorldPos);
        float distortAmp = (0.0022 + rough * 0.0046) / (1.0 + distCam * 0.07);
        vec2 uv = baseUv + nMap.xy * distortAmp;

        // Frosted satin reflection blur matching roughness 0.42-0.52
        float blurRadius = (1.8 + rough * 6.5) * (1.0 + min(distCam, 12.0) * 0.04);
        vec2 stepUv = uTexelSize * blurRadius;

        vec3 refl = safeRefl(uv) * 0.24;
        refl += safeRefl(uv + vec2( stepUv.x,  0.0)) * 0.115;
        refl += safeRefl(uv + vec2(-stepUv.x,  0.0)) * 0.115;
        refl += safeRefl(uv + vec2( 0.0,  stepUv.y)) * 0.115;
        refl += safeRefl(uv + vec2( 0.0, -stepUv.y)) * 0.115;
        refl += safeRefl(uv + vec2( stepUv.x,  stepUv.y) * 0.85) * 0.075;
        refl += safeRefl(uv + vec2(-stepUv.x,  stepUv.y) * 0.85) * 0.075;
        refl += safeRefl(uv + vec2( stepUv.x, -stepUv.y) * 0.85) * 0.075;
        refl += safeRefl(uv + vec2(-stepUv.x, -stepUv.y) * 0.85) * 0.075;

        float smoothness = clamp(1.0 - rough, 0.18, 0.62);
        float F0 = 0.052;
        float fresnel = F0 + (1.0 - F0) * pow(1.0 - NdotV, 4.2);
        float reflWeight = clamp(fresnel * (0.34 + smoothness * 0.68), 0.05, 0.38) * smoothstep(0.15, 0.95, uReveal);

        // Cool soft daylight wash from the 5 tall left factory windows
        float leftDaylight = smoothstep(3.5, -5.0, vWorldPos.x) * (0.55 + 0.45 * smoothstep(-16.0, 4.0, vWorldPos.z));
        vec3 daylightContrib = vec3(0.76, 0.86, 1.00) * leftDaylight * 0.42;

        // Soft warm-white 3700K ceiling track-spot pools down the central aisle
        float xAisle = exp(-vWorldPos.x * vWorldPos.x * 0.085);
        float poolSum =
          exp(-pow((vWorldPos.z - 3.2) * 0.24, 2.0)) +
          exp(-pow((vWorldPos.z + 2.2) * 0.24, 2.0)) +
          exp(-pow((vWorldPos.z + 7.8) * 0.24, 2.0)) +
          exp(-pow((vWorldPos.z + 13.4) * 0.24, 2.0));
        vec3 spotContrib = vec3(1.00, 0.92, 0.80) * clamp(poolSum, 0.0, 1.25) * xAisle * 0.46 * (0.35 + 0.65 * uLedPower);

        // Subtle warm indirect bounce along right backlit mirrors
        float mirrorX = smoothstep(1.2, 4.9, vWorldPos.x);
        float mirrorZ = smoothstep(-14.2, -12.6, vWorldPos.z) * smoothstep(4.8, 3.2, vWorldPos.z);
        float mirrorBounce = mirrorX * mirrorZ;
        vec3 mirrorContrib = vec3(1.00, 0.74, 0.42) * mirrorBounce * 0.16 * uLedPower;

        // Soft grazing specular from overhead warm-white LED strips & left daylight
        vec3 L1 = normalize(vec3(-4.8, 3.1, vWorldPos.z + 0.5) - vWorldPos);
        vec3 H1 = normalize(L1 + V);
        float spec1 = pow(max(dot(N, H1), 0.0), mix(12.0, 38.0, smoothness)) * leftDaylight * 0.10;

        vec3 L2 = normalize(vec3(0.0, 5.2, vWorldPos.z - 3.2) - vWorldPos);
        vec3 H2 = normalize(L2 + V);
        float spec2 = pow(max(dot(N, H2), 0.0), mix(14.0, 42.0, smoothness)) * 0.09 * uLedPower;

        vec3 neutralAmb = vec3(0.20, 0.21, 0.23);
        vec3 baseLit = albedo * (neutralAmb + daylightContrib + spotContrib + mirrorContrib);
        baseLit += vec3(0.84, 0.91, 1.00) * spec1 + vec3(1.00, 0.93, 0.82) * spec2;

        // Soft robot mascot ambient occlusion at rear hero spot (0, 0, -14.8)
        float footDist = length((vWorldPos.xz - vec2(0.0, -14.8)) * vec2(1.45, 1.85));
        float footAO = smoothstep(0.14, 0.72, footDist);
        float footShadowMix = mix(1.0, mix(0.45, 1.0, footAO), uMascotAO);

        vec3 finalCol = mix(baseLit, refl * color, reflWeight) * footShadowMix;

        if (uReveal < 0.995) {
          float rNorm = length(vWorldPos.xz * vec2(0.14, 0.056));
          float rim = smoothstep(uReveal * 1.45 - 0.14, uReveal * 1.45, rNorm);
          finalCol += vec3(0.95, 0.82, 0.65) * rim * 0.40;
        }

        float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * distCam * distCam);
        finalCol = mix(finalCol, uFogColor, clamp(fogFactor, 0.0, 1.0));

        gl_FragColor = vec4(finalCol, 1.0);
      }
    `
  };

  const reflector = new Reflector(geo, {
    clipBias: 0.003,
    textureWidth: texRes,
    textureHeight: texRes,
    color: 0xaab0b8,
    shader: customFloorShader,
    multisample: 0
  });

  reflector.rotation.x = -Math.PI / 2;
  reflector.position.set(0, 0, floorZCenter);
  reflector.name = 'SatinAnthraciteFloor';
  scene.add(reflector);

  const shadowFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(floorW, floorL),
    new THREE.ShadowMaterial({ opacity: 0.34 })
  );
  shadowFloor.rotation.x = -Math.PI / 2;
  shadowFloor.position.set(0, 0.0014, floorZCenter);
  shadowFloor.receiveShadow = true;
  scene.add(shadowFloor);

  function setBuildState(reveal, ledPower, mascotAO, fogDensity = 0.0085) {
    const r = THREE.MathUtils.clamp(reveal, 0, 1);
    reflector.visible = r > 0.005;
    reflector.position.y = -0.16 * Math.pow(1 - r, 2);
    reflector.material.uniforms.uReveal.value = r;
    reflector.material.uniforms.uLedPower.value = THREE.MathUtils.clamp(ledPower, 0, 1);
    reflector.material.uniforms.uMascotAO.value = THREE.MathUtils.clamp(mascotAO, 0, 1);
    reflector.material.uniforms.uFogDensity.value = fogDensity;
    shadowFloor.visible = r > 0.7;
    shadowFloor.material.opacity = 0.34;
  }

  return { reflector, shadowFloor, setBuildState };
}
