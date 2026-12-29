import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';

/**
 * Photorealistic Neutral Cinema Post-Processing Pipeline:
 * - Official Three.js / Khronos RRT+ODT ACESFilmicToneMapping
 * - Light symmetric valley SSAO (zero false darkening on flat brick/tile walls)
 * - FXAA-lite edge anti-aliasing + subtle CAS micro-sharpening
 * - Exact piecewise IEC linearToSRGB output encoding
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

  const baseBloomStrength = 0.14;
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(width, height),
    baseBloomStrength,
    0.25,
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
      uFocusDist: { value: 12.0 },
      uAperture: { value: 0.0016 },
      uExposure: { value: 1.05 },
      uGrain: { value: 0.0045 },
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

      float calcLuma(vec3 c) {
        return dot(c, vec3(0.2126, 0.7152, 0.0722));
      }

      // Official Three.js / Khronos ACESFilmicToneMapping (RRT + ODT fit)
      vec3 RRTAndODTFit(vec3 v) {
        vec3 a = v * (v + 0.0245786) - 0.000090537;
        vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081;
        return a / b;
      }

      vec3 ACESFilmicToneMapping(vec3 color) {
        const mat3 ACESInputMat = mat3(
          vec3(0.59719, 0.07600, 0.02840),
          vec3(0.35458, 0.90834, 0.13383),
          vec3(0.04823, 0.01566, 0.83777)
        );
        const mat3 ACESOutputMat = mat3(
          vec3( 1.60475, -0.10208, -0.00327),
          vec3(-0.53108,  1.10813, -0.07276),
          vec3(-0.07367, -0.00605,  1.07602)
        );
        color *= 1.0 / 0.6;
        color = ACESInputMat * color;
        color = RRTAndODTFit(color);
        color = ACESOutputMat * color;
        return clamp(color, 0.0, 1.0);
      }

      vec3 linearToSRGB(vec3 c) {
        vec3 lo = c * 12.92;
        vec3 hi = 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055;
        return mix(lo, hi, step(vec3(0.0031308), c));
      }

      float filmGrain(vec2 px) {
        vec3 p3 = fract(vec3(px.xyx) * 0.1031);
        p3 += dot(p3, p3.yzx + 33.33);
        return fract((p3.x + p3.y) * p3.z) - 0.5;
      }

      void main() {
        vec2 texel = 1.0 / uResolution;
        float depth = getLinearDepth(vUv);

        // Light symmetric opposing-pair valley SSAO
        float aoRadius = clamp(4.8 / max(depth, 0.85), 1.5, 6.5);
        float occ = 0.0;
        vec2 pairDirs[4];
        pairDirs[0] = vec2( 1.0,  0.0);
        pairDirs[1] = vec2( 0.0,  1.0);
        pairDirs[2] = vec2( 0.7071,  0.7071);
        pairDirs[3] = vec2( 0.7071, -0.7071);

        for (int i = 0; i < 4; i++) {
          vec2 off = pairDirs[i] * aoRadius * texel;
          float dPos = getLinearDepth(vUv + off);
          float dNeg = getLinearDepth(vUv - off);
          float pairDiff = depth - 0.5 * (dPos + dNeg);
          if (pairDiff > 0.015 && pairDiff < 0.38) {
            occ += smoothstep(0.38, 0.015, pairDiff) * 0.25;
          }
        }
        float ao = mix(1.0, clamp(1.0 - occ * 0.30, 0.80, 1.0), uEffectsAmount);

        float distDiff = abs(depth - uFocusDist);
        float coc = clamp((distDiff / max(depth, 0.55)) * uAperture * 10.0, 0.0, 1.0);
        coc = smoothstep(0.55, 1.0, coc) * uEffectsAmount;

        // FXAA-lite edge anti-aliasing + subtle CAS micro-sharpening
        vec3 cM  = safeColor(texture2D(tDiffuse, vUv).rgb);
        vec3 cN  = safeColor(texture2D(tDiffuse, vUv + vec2( 0.0,  1.0) * texel).rgb);
        vec3 cS  = safeColor(texture2D(tDiffuse, vUv + vec2( 0.0, -1.0) * texel).rgb);
        vec3 cE  = safeColor(texture2D(tDiffuse, vUv + vec2( 1.0,  0.0) * texel).rgb);
        vec3 cW  = safeColor(texture2D(tDiffuse, vUv + vec2(-1.0,  0.0) * texel).rgb);
        vec3 cNW = safeColor(texture2D(tDiffuse, vUv + vec2(-1.0,  1.0) * texel).rgb);
        vec3 cNE = safeColor(texture2D(tDiffuse, vUv + vec2( 1.0,  1.0) * texel).rgb);
        vec3 cSW = safeColor(texture2D(tDiffuse, vUv + vec2(-1.0, -1.0) * texel).rgb);
        vec3 cSE = safeColor(texture2D(tDiffuse, vUv + vec2( 1.0, -1.0) * texel).rgb);

        float lM  = calcLuma(cM);
        float lNW = calcLuma(cNW);
        float lNE = calcLuma(cNE);
        float lSW = calcLuma(cSW);
        float lSE = calcLuma(cSE);
        float lMin = min(lM, min(min(lNW, lNE), min(lSW, lSE)));
        float lMax = max(lM, max(max(lNW, lNE), max(lSW, lSE)));
        float lRange = lMax - lMin;

        vec3 col = cM;
        if (lRange > max(0.032, lMax * 0.08)) {
          vec2 dir = vec2(
            -((lNW + lNE) - (lSW + lSE)),
             ((lNW + lSW) - (lNE + lSE))
          );
          float dirReduce = max((lNW + lNE + lSW + lSE) * 0.03125, 0.0078125);
          float rcpDirMin = 1.0 / (min(abs(dir.x), abs(dir.y)) + dirReduce);
          dir = clamp(dir * rcpDirMin, vec2(-4.0), vec2(4.0)) * texel;

          vec3 rgbA = 0.5 * (
            safeColor(texture2D(tDiffuse, vUv + dir * (1.0 / 3.0 - 0.5)).rgb) +
            safeColor(texture2D(tDiffuse, vUv + dir * (2.0 / 3.0 - 0.5)).rgb)
          );
          vec3 rgbB = rgbA * 0.5 + 0.25 * (
            safeColor(texture2D(tDiffuse, vUv + dir * -0.5).rgb) +
            safeColor(texture2D(tDiffuse, vUv + dir *  0.5).rgb)
          );
          float lB = calcLuma(rgbB);
          col = (lB < lMin || lB > lMax) ? rgbA : rgbB;
        } else {
          vec3 cardMin = min(cM, min(min(cN, cS), min(cE, cW)));
          vec3 cardMax = max(cM, max(max(cN, cS), max(cE, cW)));
          vec3 cardAvg = 0.25 * (cN + cS + cE + cW);
          float casAmount = 0.12 * (1.0 - coc);
          col = clamp(cM + (cM - cardAvg) * casAmount, cardMin, cardMax);
        }

        if (coc > 0.01) {
          float r = coc * 1.6;
          vec3 acc = col * 0.24;
          acc += safeColor(texture2D(tDiffuse, vUv + vec2( r,  0.0) * texel).rgb) * 0.11;
          acc += safeColor(texture2D(tDiffuse, vUv + vec2(-r,  0.0) * texel).rgb) * 0.11;
          acc += safeColor(texture2D(tDiffuse, vUv + vec2( 0.0,  r) * texel).rgb) * 0.11;
          acc += safeColor(texture2D(tDiffuse, vUv + vec2( 0.0, -r) * texel).rgb) * 0.11;
          acc += safeColor(texture2D(tDiffuse, vUv + vec2( r,  r) * 0.72 * texel).rgb) * 0.08;
          acc += safeColor(texture2D(tDiffuse, vUv + vec2(-r,  r) * 0.72 * texel).rgb) * 0.08;
          acc += safeColor(texture2D(tDiffuse, vUv + vec2( r, -r) * 0.72 * texel).rgb) * 0.08;
          acc += safeColor(texture2D(tDiffuse, vUv + vec2(-r, -r) * 0.72 * texel).rgb) * 0.08;
          col = mix(col, acc, coc * 0.30);
        }

        float hdrLuma = calcLuma(col);
        float aoMix = mix(ao, 1.0, smoothstep(0.9, 1.9, hdrLuma));
        col *= aoMix;

        col *= uExposure;
        col = ACESFilmicToneMapping(col);

        // Subtle neutral architectural grade
        float luma = calcLuma(col);
        vec3 shadowTint = vec3(0.985, 0.994, 1.015);
        vec3 highlightTint = vec3(1.012, 1.000, 0.984);
        col *= mix(shadowTint, highlightTint, smoothstep(0.12, 0.65, luma));

        float lumaPost = calcLuma(col);
        col = clamp(mix(vec3(lumaPost), col, 1.02), 0.0, 1.0);

        vec2 centered = vUv - 0.5;
        float radial2 = dot(centered, centered);
        float vig = 1.0 - radial2 * (0.20 * mix(0.65, 1.0, uEffectsAmount));
        col *= clamp(vig, 0.86, 1.0);

        col = linearToSRGB(clamp(col, 0.0, 1.0));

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
