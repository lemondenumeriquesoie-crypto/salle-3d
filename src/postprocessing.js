import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';

/**
 * Flicker-Free Photorealistic Cinema Post-Processing Pipeline
 */
export function createPostProcessing(renderer, scene, camera, width, height, isMobile = false) {
  const pixelRatio = renderer.getPixelRatio();
  const rtWidth = Math.max(1, Math.floor(width * pixelRatio));
  const rtHeight = Math.max(1, Math.floor(height * pixelRatio));

  const renderTarget = new THREE.WebGLRenderTarget(rtWidth, rtHeight, {
    type: THREE.HalfFloatType,
    samples: 0,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter
  });

  const composer = new EffectComposer(renderer, renderTarget);
  const readDepthTexture = new THREE.DepthTexture(rtWidth, rtHeight);
  readDepthTexture.type = THREE.UnsignedIntType;
  composer.readBuffer.depthTexture = readDepthTexture;
  composer.writeBuffer.depthTexture = null;

  composer.setPixelRatio(pixelRatio);
  composer.setSize(width, height);

  const renderPass = new RenderPass(scene, camera);
  renderPass.needsSwap = false;
  composer.addPass(renderPass);

  const baseBloomStrength = 0.22;
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(width, height),
    baseBloomStrength,
    0.32,
    1.15
  );
  bloomPass.needsSwap = false;
  composer.addPass(bloomPass);

  const cinemaShader = {
    uniforms: {
      tDiffuse: { value: null },
      tDepth: { value: readDepthTexture },
      uResolution: { value: new THREE.Vector2(rtWidth, rtHeight) },
      uNear: { value: camera.near },
      uFar: { value: camera.far },
      uFocusDist: { value: 2.45 },
      uAperture: { value: isMobile ? 0.009 : 0.013 },
      uExposure: { value: 1.02 },
      uGrain: { value: 0.009 },
      uEffectsAmount: { value: 1.0 }
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      #include <packing>

      uniform sampler2D tDiffuse;
      uniform sampler2D tDepth;
      uniform vec2 uResolution;
      uniform float uNear;
      uniform float uFar;
      uniform float uFocusDist;
      uniform float uAperture;
      uniform float uExposure;
      uniform float uGrain;
      uniform float uEffectsAmount;

      varying vec2 vUv;

      float getLinearDepth(vec2 uv) {
        float fragCoordZ = texture2D(tDepth, clamp(uv, 0.001, 0.999)).x;
        float viewZ = perspectiveDepthToViewZ(fragCoordZ, uNear, uFar);
        return clamp(-viewZ, uNear, uFar);
      }

      vec3 safeColor(vec3 c) {
        return clamp(max(c, vec3(0.0)), vec3(0.0), vec3(16.0));
      }

      vec3 acesToneMap(vec3 x) {
        const float a = 2.51;
        const float b = 0.03;
        const float c = 2.43;
        const float d = 0.59;
        const float e = 0.14;
        return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
      }

      float filmGrain(vec2 px) {
        vec3 p3 = fract(vec3(px.xyx) * 0.1031);
        p3 += dot(p3, p3.yzx + 33.33);
        return fract((p3.x + p3.y) * p3.z) - 0.5;
      }

      void main() {
        vec2 texel = 1.0 / uResolution;
        float depth = getLinearDepth(vUv);

        float aoRadius = clamp(5.5 / max(depth, 0.65), 1.5, 8.0);
        float occ = 0.0;
        vec2 offsets[8];
        offsets[0] = vec2( 1.0,  0.0);
        offsets[1] = vec2(-1.0,  0.0);
        offsets[2] = vec2( 0.0,  1.0);
        offsets[3] = vec2( 0.0, -1.0);
        offsets[4] = vec2( 0.7,  0.7);
        offsets[5] = vec2(-0.7,  0.7);
        offsets[6] = vec2( 0.7, -0.7);
        offsets[7] = vec2(-0.7, -0.7);

        for (int i = 0; i < 8; i++) {
          float sDepth = getLinearDepth(vUv + offsets[i] * aoRadius * texel);
          float diff = depth - sDepth;
          if (diff > 0.018 && diff < 0.40) {
            occ += smoothstep(0.40, 0.018, diff) * 0.125;
          }
        }
        float ao = mix(1.0, clamp(1.0 - occ * 0.52, 0.56, 1.0), uEffectsAmount);

        float distDiff = abs(depth - uFocusDist);
        float coc = clamp((distDiff / max(depth, 0.45)) * uAperture * 14.0, 0.0, 1.0);
        coc = smoothstep(0.22, 1.0, coc) * uEffectsAmount;

        vec3 col = safeColor(texture2D(tDiffuse, vUv).rgb);
        if (coc > 0.01) {
          float r = coc * 2.2;
          vec3 acc = col * 0.24;
          acc += safeColor(texture2D(tDiffuse, vUv + vec2( r,  0.0) * texel).rgb) * 0.11;
          acc += safeColor(texture2D(tDiffuse, vUv + vec2(-r,  0.0) * texel).rgb) * 0.11;
          acc += safeColor(texture2D(tDiffuse, vUv + vec2( 0.0,  r) * texel).rgb) * 0.11;
          acc += safeColor(texture2D(tDiffuse, vUv + vec2( 0.0, -r) * texel).rgb) * 0.11;
          acc += safeColor(texture2D(tDiffuse, vUv + vec2( r,  r) * 0.72 * texel).rgb) * 0.08;
          acc += safeColor(texture2D(tDiffuse, vUv + vec2(-r,  r) * 0.72 * texel).rgb) * 0.08;
          acc += safeColor(texture2D(tDiffuse, vUv + vec2( r, -r) * 0.72 * texel).rgb) * 0.08;
          acc += safeColor(texture2D(tDiffuse, vUv + vec2(-r, -r) * 0.72 * texel).rgb) * 0.08;
          col = mix(col, acc, coc * 0.72);
        }

        float hdrLuma = dot(col, vec3(0.2126, 0.7152, 0.0722));
        float aoMix = mix(ao, 1.0, smoothstep(0.85, 1.8, hdrLuma));
        col *= aoMix;

        vec2 centered = vUv - 0.5;
        float radial2 = dot(centered, centered);
        if (radial2 > 0.10) {
          vec2 caOffset = centered * radial2 * 0.0032 * uEffectsAmount;
          col.r = mix(col.r, safeColor(texture2D(tDiffuse, vUv + caOffset).rgb).r, 0.45);
          col.b = mix(col.b, safeColor(texture2D(tDiffuse, vUv - caOffset).rgb).b, 0.45);
        }

        col *= uExposure;
        col = acesToneMap(col);

        float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
        vec3 shadowTint = vec3(0.95, 0.98, 1.03);
        vec3 highlightTint = vec3(1.05, 0.94, 0.86);
        col *= mix(shadowTint, highlightTint, smoothstep(0.10, 0.60, luma));

        col = pow(max(col, 0.0), vec3(1.02));

        float lumaPost = dot(col, vec3(0.2126, 0.7152, 0.0722));
        col = clamp(mix(vec3(lumaPost), col, 1.08), 0.0, 1.0);

        float vig = 1.0 - radial2 * (0.36 * mix(0.65, 1.0, uEffectsAmount));
        col *= clamp(vig, 0.74, 1.0);

        col = pow(clamp(col, 0.0, 1.0), vec3(1.0 / 2.2));

        float grain = filmGrain(gl_FragCoord.xy) * uGrain * uEffectsAmount;
        col = clamp(col + grain, 0.0, 1.0);

        gl_FragColor = vec4(col, 1.0);
      }
    `
  };

  const cinemaPass = new ShaderPass(cinemaShader);
  cinemaPass.needsSwap = false;
  cinemaPass.renderToScreen = true;
  composer.addPass(cinemaPass);

  let lastW = width;
  let lastH = height;
  let lastPr = pixelRatio;

  function setSize(w, h) {
    const pr = renderer.getPixelRatio();
    if (w === lastW && h === lastH && pr === lastPr) return;
    lastW = w;
    lastH = h;
    lastPr = pr;

    const rw = Math.max(1, Math.floor(w * pr));
    const rh = Math.max(1, Math.floor(h * pr));
    composer.setPixelRatio(pr);
    composer.setSize(w, h);
    bloomPass.setSize(w, h);
    cinemaPass.uniforms.uResolution.value.set(rw, rh);
    cinemaPass.uniforms.tDepth.value = composer.readBuffer.depthTexture;
  }

  function setEffectsAmount(amount) {
    const a = THREE.MathUtils.clamp(amount, 0, 1);
    bloomPass.strength = baseBloomStrength * (0.28 + 0.72 * a);
    cinemaPass.uniforms.uEffectsAmount.value = a;
  }

  function update(focusDist) {
    cinemaPass.uniforms.uFocusDist.value = focusDist;
    cinemaPass.uniforms.tDepth.value = composer.readBuffer.depthTexture;
  }

  return { composer, bloomPass, cinemaPass, setSize, setEffectsAmount, update };
}
