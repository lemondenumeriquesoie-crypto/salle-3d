import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';

export function buildReflectiveFloor(scene, textures, isMobile = false) {
  const floorW = 16.0;
  const floorL = 34.4;
  const floorZCenter = -4.0;

  const texRes = isMobile ? 384 : 512;
  const geo = new THREE.PlaneGeometry(floorW, floorL);

  const customFloorShader = {
    name: 'SealedConcreteReflectorShader',
    uniforms: {
      color: { value: null },
      tDiffuse: { value: null },
      textureMatrix: { value: null },
      tAlbedo: { value: textures.floor.map },
      tRoughness: { value: textures.floor.roughnessMap },
      tNormal: { value: textures.floor.normalMap },
      uRepeat: { value: new THREE.Vector2(5.5, 11.5) },
      uTexelSize: { value: new THREE.Vector2(1 / texRes, 1 / texRes) },
      uFogColor: { value: new THREE.Color(0x0a0c10) },
      uFogDensity: { value: 0.018 },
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
        return clamp(max(texture2D(tDiffuse, clamp(uv, 0.002, 0.998)).rgb, vec3(0.0)), vec3(0.0), vec3(7.0));
      }

      void main() {
        if (uReveal < 0.999) {
          float rNorm = length(vWorldPos.xz * vec2(0.11, 0.052));
          if (rNorm > uReveal * 1.45) discard;
        }

        vec2 tileUv = vTexUv * uRepeat;

        vec3 albedo = texture2D(tAlbedo, tileUv).rgb;
        albedo = pow(albedo, vec3(2.2));

        float rough = texture2D(tRoughness, tileUv).r;
        vec3 nMap = texture2D(tNormal, tileUv).xyz * 2.0 - 1.0;

        vec3 N = normalize(vec3(nMap.x * 0.22, 1.0, nMap.y * 0.22));
        vec3 V = normalize(cameraPosition - vWorldPos);
        float NdotV = max(dot(N, V), 0.001);

        vec2 baseUv = vProjUv.xy / max(vProjUv.w, 0.0001);
        float distCam = length(cameraPosition - vWorldPos);
        float distortAmp = (0.0018 + rough * 0.0042) / (1.0 + distCam * 0.08);
        vec2 uv = baseUv + nMap.xy * distortAmp;

        float blurRadius = (0.8 + rough * 5.2) * (1.0 + min(distCam, 12.0) * 0.035);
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

        float smoothness = clamp(1.0 - rough, 0.05, 0.95);
        float F0 = mix(0.035, 0.16, smoothness);
        float fresnel = F0 + (1.0 - F0) * pow(1.0 - NdotV, 4.2);
        float reflWeight = clamp(fresnel * (0.52 + smoothness * 0.82), 0.06, 0.72) * smoothstep(0.15, 0.95, uReveal);

        float centerDist = abs(vWorldPos.x);
        float spineGlow = exp(-centerDist * 0.24) * 0.42 * uLedPower;
        float floorTrackGlow = (exp(-abs(centerDist - 2.08) * 3.8)) * 0.58 * uLedPower;
        float heroPool = exp(-dot(vWorldPos.xz, vWorldPos.xz) * 0.09) * 0.56 * (0.35 + 0.65 * uLedPower);

        vec3 L = normalize(vec3(0.0, 4.75, vWorldPos.z - 2.5) - vWorldPos);
        vec3 H = normalize(L + V);
        float specPow = mix(14.0, 96.0, smoothness * smoothness);
        float spec = pow(max(dot(N, H), 0.0), specPow) * (0.14 + smoothness * 0.32) * uLedPower;

        vec3 warmLight = vec3(1.0, 0.44, 0.06);
        vec3 coolAmb = vec3(0.058, 0.066, 0.078);
        vec3 baseLit = albedo * (coolAmb + warmLight * (spineGlow + floorTrackGlow + heroPool));
        baseLit += warmLight * spec * (0.42 + spineGlow);

        float footDist = length(vWorldPos.xz * vec2(1.45, 1.85));
        float footAO = smoothstep(0.12, 0.74, footDist);
        float footShadowMix = mix(1.0, mix(0.18, 1.0, footAO), uMascotAO);

        vec3 finalCol = mix(baseLit, refl * color, reflWeight) * footShadowMix;
        finalCol += warmLight * floorTrackGlow * 0.11 * (0.55 + smoothness * 0.65);

        if (uReveal < 0.995) {
          float rNorm = length(vWorldPos.xz * vec2(0.11, 0.052));
          float rim = smoothstep(uReveal * 1.45 - 0.14, uReveal * 1.45, rNorm);
          finalCol += vec3(1.1, 0.52, 0.08) * rim * 0.55;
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
    color: 0xc2beb8,
    shader: customFloorShader,
    multisample: 0
  });

  reflector.rotation.x = -Math.PI / 2;
  reflector.position.set(0, 0, floorZCenter);
  reflector.name = 'ReflectiveConcreteFloor';
  scene.add(reflector);

  const shadowFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(floorW, floorL),
    new THREE.ShadowMaterial({ opacity: 0.72 })
  );
  shadowFloor.rotation.x = -Math.PI / 2;
  shadowFloor.position.set(0, 0.0014, floorZCenter);
  shadowFloor.receiveShadow = true;
  scene.add(shadowFloor);

  function setBuildState(reveal, ledPower, mascotAO, fogDensity = 0.018) {
    const r = THREE.MathUtils.clamp(reveal, 0, 1);
    reflector.visible = r > 0.005;
    reflector.position.y = -0.16 * Math.pow(1 - r, 2);
    reflector.material.uniforms.uReveal.value = r;
    reflector.material.uniforms.uLedPower.value = THREE.MathUtils.clamp(ledPower, 0, 1);
    reflector.material.uniforms.uMascotAO.value = THREE.MathUtils.clamp(mascotAO, 0, 1);
    reflector.material.uniforms.uFogDensity.value = fogDensity;
    shadowFloor.visible = r > 0.7 && mascotAO > 0.1;
    shadowFloor.material.opacity = 0.72 * THREE.MathUtils.clamp(mascotAO, 0, 1);
  }

  return { reflector, shadowFloor, setBuildState };
}
