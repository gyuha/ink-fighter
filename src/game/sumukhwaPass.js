// Sumukhwa (한국 수묵화) Procedural Brush/Hanji Textures & Full-Screen Ink-Wash Post-Processing
import * as THREE from 'three';

let _hanjiTex = null;
export function createHanjiTexture() {
  if (_hanjiTex) return _hanjiTex;
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  // Warm mulberry rice paper base
  ctx.fillStyle = '#efe8d8';
  ctx.fillRect(0, 0, size, size);

  // Soft cloudy pulp variation
  for (let i = 0; i < 60; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 30 + Math.random() * 110;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    const dark = Math.random() > 0.5;
    g.addColorStop(0, dark ? 'rgba(130, 118, 96, 0.06)' : 'rgba(255, 252, 245, 0.09)');
    g.addColorStop(1, 'rgba(130, 118, 96, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine Hanji mulberry fibers (닥나무 섬유질)
  for (let i = 0; i < 420; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const len = 10 + Math.random() * 36;
    const ang = Math.random() * Math.PI * 2;
    ctx.strokeStyle = Math.random() > 0.4
      ? `rgba(110, 98, 78, ${0.05 + Math.random() * 0.08})`
      : `rgba(255, 252, 244, ${0.08 + Math.random() * 0.1})`;
    ctx.lineWidth = 0.6 + Math.random() * 1.1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(
      x + Math.cos(ang + 0.3) * len * 0.5,
      y + Math.sin(ang + 0.3) * len * 0.5,
      x + Math.cos(ang) * len,
      y + Math.sin(ang) * len
    );
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  _hanjiTex = tex;
  return tex;
}

const _washCache = new Map();
export function createInkWashTexture(key = 'mid') {
  if (_washCache.has(key)) return _washCache.get(key);
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#f2ece0';
  ctx.fillRect(0, 0, size, size);

  // Broad dry-brush horizontal & diagonal ink strokes (갈필 붓터치)
  const strokeCount = key === 'dark' ? 95 : 55;
  for (let i = 0; i < strokeCount; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const w = 30 + Math.random() * 120;
    const h = 3 + Math.random() * 16;
    const alpha = key === 'dark' ? 0.08 + Math.random() * 0.14 : 0.04 + Math.random() * 0.09;
    ctx.fillStyle = `rgba(18, 20, 24, ${alpha})`;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((Math.random() - 0.5) * 0.5);
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.restore();
  }

  // Ink wash blotches (발묵 번짐)
  for (let i = 0; i < 18; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 18 + Math.random() * 55;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, `rgba(16, 18, 22, ${key === 'dark' ? 0.18 : 0.09})`);
    g.addColorStop(1, 'rgba(16, 18, 22, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  _washCache.set(key, tex);
  return tex;
}

let _slashTex = null;
export function createBrushSlashTexture() {
  if (_slashTex) return _slashTex;
  const w = 512;
  const h = 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  // Paint a bold sweeping calligraphy brushstroke along X with dry-brush bristle streaks
  for (let b = 0; b < 26; b++) {
    const yOff = (b / 25 - 0.5) * 140;
    const thickness = 4 + (1 - Math.abs(b / 25 - 0.5) * 2) * 18;
    const alpha = 0.25 + (1 - Math.abs(b / 25 - 0.5) * 2) * 0.72;
    const startX = 14 + Math.random() * 48;
    const endX = w - 10 - Math.random() * 42;
    const grad = ctx.createLinearGradient(startX, 0, endX, 0);
    grad.addColorStop(0, 'rgba(255,255,255,0)');
    grad.addColorStop(0.18, `rgba(255,255,255,${alpha * 0.7})`);
    grad.addColorStop(0.55, `rgba(255,255,255,${alpha})`);
    grad.addColorStop(0.88, `rgba(255,255,255,${alpha * 0.85})`);
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = thickness;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(startX, h / 2 + yOff * 0.45);
    ctx.quadraticCurveTo(w * 0.5, h / 2 + yOff, endX, h / 2 + yOff * 0.2);
    ctx.stroke();
  }

  // Scattered ink droplets (먹물 튀김)
  for (let i = 0; i < 42; i++) {
    const x = 40 + Math.random() * (w - 80);
    const y = h / 2 + (Math.random() - 0.5) * 200;
    const r = 1.5 + Math.random() * 5.5;
    ctx.fillStyle = `rgba(255,255,255,${0.35 + Math.random() * 0.6})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  _slashTex = tex;
  return tex;
}

let _talismanTex = null;
export function createTalismanTexture() {
  if (_talismanTex) return _talismanTex;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#e8b949';
  ctx.fillRect(0, 0, 128, 256);
  ctx.strokeStyle = '#b91c1c';
  ctx.lineWidth = 7;
  ctx.strokeRect(10, 10, 108, 236);

  // Brush-painted talisman runes
  ctx.strokeStyle = '#c81e1e';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(64, 34);
  ctx.lineTo(64, 218);
  ctx.moveTo(32, 62);
  ctx.lineTo(96, 62);
  ctx.moveTo(36, 98);
  ctx.quadraticCurveTo(64, 78, 92, 98);
  ctx.moveTo(30, 136);
  ctx.lineTo(98, 126);
  ctx.moveTo(36, 174);
  ctx.quadraticCurveTo(64, 198, 92, 168);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  _talismanTex = tex;
  return tex;
}

let _moonTex = null;
export function createMoonTexture() {
  if (_moonTex) return _moonTex;
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  const cx = size / 2;
  const cy = size / 2;
  // Soft misty ink halo around the moon
  const halo = ctx.createRadialGradient(cx, cy, 135, cx, cy, 250);
  halo.addColorStop(0, 'rgba(244, 238, 224, 0.96)');
  halo.addColorStop(0.55, 'rgba(244, 238, 224, 0.25)');
  halo.addColorStop(1, 'rgba(244, 238, 224, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, 250, 0, Math.PI * 2);
  ctx.fill();

  // Core hanji moon disc
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, 152, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = '#f6f0e2';
  ctx.fillRect(0, 0, size, size);

  // Delicate ink-wash lunar blotches (달의 수묵 번짐)
  for (let i = 0; i < 24; i++) {
    const x = cx + (Math.random() - 0.5) * 240;
    const y = cy + (Math.random() - 0.5) * 240;
    const r = 18 + Math.random() * 58;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, `rgba(60, 56, 48, ${0.07 + Math.random() * 0.1})`);
    g.addColorStop(1, 'rgba(60, 56, 48, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Ink-cloud brush streak drifting across the lower moon
  const cloudGrad = ctx.createLinearGradient(60, cy + 50, size - 60, cy + 70);
  cloudGrad.addColorStop(0, 'rgba(24, 26, 30, 0)');
  cloudGrad.addColorStop(0.35, 'rgba(24, 26, 30, 0.42)');
  cloudGrad.addColorStop(0.7, 'rgba(24, 26, 30, 0.28)');
  cloudGrad.addColorStop(1, 'rgba(24, 26, 30, 0)');
  ctx.fillStyle = cloudGrad;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 68, 175, 22, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  _moonTex = tex;
  return tex;
}

// =========================================================================
// SUMUKHWA POST-PROCESSING PASS (Sobel Ink Edges + Hanji Paper Grain + Wash)
// =========================================================================
export class SumukhwaPostProcessor {
  constructor(renderer) {
    this.renderer = renderer;
    const w = Math.max(1, Math.floor(window.innerWidth * Math.min(window.devicePixelRatio || 1, 2)));
    const h = Math.max(1, Math.floor(window.innerHeight * Math.min(window.devicePixelRatio || 1, 2)));

    this.target = new THREE.WebGLRenderTarget(w, h, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
    });

    this.orthoCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quadScene = new THREE.Scene();

    this.uniforms = {
      tDiffuse: { value: this.target.texture },
      tPaper: { value: createHanjiTexture() },
      uResolution: { value: new THREE.Vector2(w, h) },
      uTime: { value: 0 },
    };

    const mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      depthTest: false,
      depthWrite: false,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D tDiffuse;
        uniform sampler2D tPaper;
        uniform vec2 uResolution;
        uniform float uTime;
        varying vec2 vUv;

        float luma(vec3 c) {
          return dot(c, vec3(0.299, 0.587, 0.114));
        }

        void main() {
          vec2 texel = 1.0 / uResolution;
          vec3 col = texture2D(tDiffuse, vUv).rgb;

          // Subtle Hanji rice paper texture (tiled at screen scale)
          vec2 paperUv = vUv * (uResolution / 512.0) * 1.15;
          vec3 paper = texture2D(tPaper, paperUv).rgb;
          float paperGrain = luma(paper);

          // 3x3 Sobel edge detection for organic Sumi ink contour lines
          float tl = luma(texture2D(tDiffuse, vUv + texel * vec2(-1.0,  1.0)).rgb);
          float t  = luma(texture2D(tDiffuse, vUv + texel * vec2( 0.0,  1.0)).rgb);
          float tr = luma(texture2D(tDiffuse, vUv + texel * vec2( 1.0,  1.0)).rgb);
          float l  = luma(texture2D(tDiffuse, vUv + texel * vec2(-1.0,  0.0)).rgb);
          float r  = luma(texture2D(tDiffuse, vUv + texel * vec2( 1.0,  0.0)).rgb);
          float bl = luma(texture2D(tDiffuse, vUv + texel * vec2(-1.0, -1.0)).rgb);
          float b  = luma(texture2D(tDiffuse, vUv + texel * vec2( 0.0, -1.0)).rgb);
          float br = luma(texture2D(tDiffuse, vUv + texel * vec2( 1.0, -1.0)).rgb);

          float gx = -tl - 2.0 * l - bl + tr + 2.0 * r + br;
          float gy = -tl - 2.0 * t - tr + bl + 2.0 * b + br;
          float edge = sqrt(gx * gx + gy * gy);

          // Vary ink edge threshold slightly with paper fiber for hand-brushed feel
          float inkEdge = smoothstep(0.14, 0.42, edge + (paperGrain - 0.85) * 0.12);

          // Detect saturated accent pixels (Vermilion red, Jade spirit, Gold)
          float maxC = max(col.r, max(col.g, col.b));
          float minC = min(col.r, min(col.g, col.b));
          float sat = maxC - minC;
          float isAccent = smoothstep(0.14, 0.34, sat);

          // Convert non-accent areas into luminous Sumukhwa (여백의 미: 밝은 한지 + 농담 수묵)
          float y = luma(col);
          // Lift midtones gently so Hanji paper stays bright & airy while ink stays crisp black
          float wash = pow(clamp(y, 0.0, 1.0), 0.72);
          vec3 deepInk = vec3(0.06, 0.065, 0.08);
          vec3 midInk  = vec3(0.42, 0.41, 0.38);
          vec3 hanji   = vec3(0.95, 0.92, 0.85);

          vec3 sumiColor = wash < 0.36
            ? mix(deepInk, midInk, wash / 0.36)
            : mix(midInk, hanji, (wash - 0.36) / 0.64);

          // Blend back vibrant vermilion/jade accents cleanly
          vec3 outCol = mix(sumiColor, col * vec3(1.08, 1.02, 0.98), isAccent * 0.9);

          // Apply subtle Hanji mulberry paper texture across the painting
          outCol *= mix(vec3(0.94), vec3(1.03), paper);

          // Stamp organic sumi-ink contours onto edges
          outCol = mix(outCol, deepInk, inkEdge * 0.78 * (1.0 - isAccent * 0.45));

          // Soft traditional scroll vignette
          vec2 d = vUv - 0.5;
          float vig = 1.0 - dot(d, d) * 0.24;
          outCol *= clamp(vig, 0.82, 1.0);

          gl_FragColor = vec4(outCol, 1.0);
        }
      `,
    });

    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
    this.quadScene.add(quad);
  }

  resize(width, height) {
    const pr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.floor(width * pr));
    const h = Math.max(1, Math.floor(height * pr));
    this.target.setSize(w, h);
    this.uniforms.uResolution.value.set(w, h);
  }

  render(scene, camera, time) {
    this.uniforms.uTime.value = time;
    this.renderer.setRenderTarget(this.target);
    this.renderer.render(scene, camera);
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.quadScene, this.orthoCam);
  }
}
