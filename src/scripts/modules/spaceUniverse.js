import { PHOTO_GALLERY } from "../config/state.js";
import { escapeHtml } from "../utils/helpers.js";

const TITLES = [
  "Partner in Crime",
  "Day One Energy",
  "Golden Hour",
  "Unstoppable Squad",
  "Late Night Drives",
  "Main Character",
  "Core Memory",
  "Chaos & Coffee",
  "Bestie Era",
  "Pure Gold",
  "Zero Secrets",
  "Vibe Check",
  "Sunsets & Laughs",
  "Forever Grateful",
  "Ride or Die",
  "Iconic Moments",
  "2 AM Rants",
  "Brightest Smile",
  "Always Us",
  "Happy Birthday"
];

const CARD_H = 1.15;
const RADIUS = 3.8;
const RADIUS_STEP = 0.055;
const CAMERA_Z = 10.6;
const FOV = 48;
const NEAR = 0.1;
const FAR = 60;

const DRAG = 0.007;
const EASE = 0.075;
const SNAP_IDLE = 300;
const SNAP_EASE = 0.055;
const CLICK_SLOP = 6;

const BEND = 2.7;
const BEND_EASE = 0.12;
const BEND_MAX = 0.07;

const HOVER_IN = 0.095;
const HOVER_OUT = 0.07;
const HOVER_SETTLE = 8;
const FOCUS_FALLOFF = 0.7;

const ENTRY_MS = 1050;
const ENTRY_STAGGER_MS = 60;
const ENTRY_SPIN = 9.4;
const ENTRY_SPIN_MS = 2400;
const CLICK_MS = 1300;

const CELL_PX = 7.5;
const FOCUS_BAND = 0.34;
const TWIST = 0.58;
const RISE = 0.62;
const CARD_RATIO = 1.25;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const inOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

const BAYER = `
float bayer2(vec2 a) { a = floor(a); return fract(a.x / 2.0 + a.y * a.y * 0.75); }
#define bayer4(a) (bayer2(0.5 * (a)) * 0.25 + bayer2(a))
#define bayer8(a) (bayer4(0.5 * (a)) * 0.25 + bayer2(a))
`;

const CARD_VERT = `#version 300 es
in vec2 aPos;

uniform float uIndex;
uniform float uProgress;
uniform float uCount;
uniform float uAngleStep;
uniform float uPitch;
uniform float uVelocity;
uniform vec2  uCard;
uniform float uFocal;
uniform float uAspect;

out vec2 vUv;
out float vDepth;

const float RADIUS = ${RADIUS.toFixed(3)};
const float RADIUS_STEP = ${RADIUS_STEP.toFixed(4)};
const float CAMERA_Z = ${CAMERA_Z.toFixed(1)};
const float NEAR = ${NEAR.toFixed(2)};
const float FAR = ${FAR.toFixed(1)};
const float BEND = ${BEND.toFixed(2)};

void main() {
  vUv = vec2(aPos.x, 1.0 - aPos.y);
  vec2 local = (aPos - 0.5) * uCard;

  float slot = mod(uIndex - uProgress, uCount) - floor(uCount * 0.5);
  float baseAngle = slot * uAngleStep;
  float baseY = slot * uPitch;

  float ty = (aPos.y - 0.5) * 2.0;
  baseAngle += uVelocity * BEND * ty * ty * uAngleStep * 0.5;

  float r = RADIUS + slot * RADIUS_STEP;
  float theta = baseAngle + local.x / r;
  vec3 p = vec3(sin(theta) * r, local.y + baseY, cos(theta) * r);

  float vz = p.z - CAMERA_Z;
  vDepth = -vz;
  gl_Position = vec4(
    p.x * uFocal / uAspect,
    p.y * uFocal,
    ((FAR + NEAR) * vz + 2.0 * FAR * NEAR) / (NEAR - FAR),
    -vz
  );
}`;

const CARD_FRAG = `#version 300 es
precision highp float;

in vec2 vUv;
in float vDepth;

uniform sampler2D uMap;
uniform vec2 uImageRatio;
uniform vec3 uBackground;
uniform float uHover;
uniform float uDim;
uniform float uEntry;
uniform float uEntryScale;
uniform float uEntryAspect;

layout(location = 0) out vec4 outScene;
layout(location = 1) out vec4 outMeta;

const float FOG_NEAR = 8.0;
const float FOG_FAR = 20.6;
const float DIM_FADE = 0.67;
const float ENTRY_SOFTNESS = 0.45;

${BAYER}

bool notArrived(vec2 uv) {
  if (uEntry <= 0.0) return false;
  vec2 offset = (uv - 0.5) * vec2(uEntryAspect, 1.0);
  float d = length(offset) / length(vec2(uEntryAspect, 1.0) * 0.5);
  float front = (1.0 - uEntry) * (1.0 + ENTRY_SOFTNESS);
  return (front - d) / ENTRY_SOFTNESS <= bayer8(gl_FragCoord.xy / uEntryScale);
}

void main() {
  if (notArrived(vUv)) discard;

  vec2 uv = (vUv - 0.5) * uImageRatio + 0.5;
  vec3 color = texture(uMap, uv).rgb;

  float fog = smoothstep(FOG_NEAR, FOG_FAR, vDepth) * (1.0 - uHover);
  color = mix(color, uBackground, fog);
  color = mix(color, uBackground, 1.0 - pow(1.0 - uDim * DIM_FADE, 2.2));

  outScene = vec4(color, 1.0 - fog);
  outMeta = vec4(0.0, uDim, uHover, 1.0 - uEntry);
}`;

const QUAD_VERT = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos;
  gl_Position = vec4(aPos * 2.0 - 1.0, 0.0, 1.0);
}`;

const BLUR_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uMap;
uniform vec2 uTexel;
uniform float uSpread;
out vec4 fragColor;
void main() {
  vec2 stride = vec2(0.0, uTexel.y) * uSpread;
  vec4 sum = vec4(0.0);
  float total = 0.0;
  for (int i = -8; i <= 8; i++) {
    float fi = float(i);
    float w = exp(-fi * fi / 18.0);
    sum += texture(uMap, vUv + stride * fi) * w;
    total += w;
  }
  fragColor = sum / total;
}`;

const COMPOSITE_FRAG = `#version 300 es
precision highp float;

in vec2 vUv;

uniform sampler2D uScene;
uniform sampler2D uMeta;
uniform sampler2D uBlur1;
uniform sampler2D uBlur2;
uniform sampler2D uBlur3;
uniform sampler2D uBlur4;

uniform vec2  uResolution;
uniform vec3  uBackground;
uniform vec3  uAccent;
uniform float uFocusSize;
uniform float uDitherScale;
uniform float uEntryScale;

out vec4 fragColor;

const float EDGE_POWER = 1.65;
const float BLUR_STRENGTH = 0.47;
const float FADE_STRENGTH = 0.4;
const float DITHER_AMOUNT = 0.77;
const float DITHER_START = 0.64;
const float DITHER_POWER = 1.25;
const float LEVELS = 8.0;
const float GAMMA = 1.8;
const float MONO = 0.22;

const float STAGING = 0.55;
const float SMEAR_END = 0.55;
const float GRAIN_BEGIN = 0.45;
const float YIELD = 0.75;

const float HOVER_BLUR = 0.13;
const float HOVER_DITHER = 0.3;
const float HOVER_CURVE = 1.9;
const float HOVER_LEVELS = 8.0;
const float HOVER_CUTOFF = 0.22;
const float HOVER_GAMMA = 1.8;
const float ENTRY_DITHER = 0.45;
const float ENTRY_LEVELS = 4.0;
const float ENTRY_GAMMA = 1.5;

${BAYER}

float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }

vec3 blurStack(vec2 uv, float lvl) {
  vec3 c = texture(uScene, uv).rgb;
  c = mix(c, texture(uBlur1, uv).rgb, clamp(lvl - 0.0, 0.0, 1.0));
  c = mix(c, texture(uBlur2, uv).rgb, clamp(lvl - 1.0, 0.0, 1.0));
  c = mix(c, texture(uBlur3, uv).rgb, clamp(lvl - 2.0, 0.0, 1.0));
  c = mix(c, texture(uBlur4, uv).rgb, clamp(lvl - 3.0, 0.0, 1.0));
  return c;
}

vec3 towardPage(vec3 c, float fade) { return mix(c, uBackground, fade); }

vec2 latticeUv(float cell) {
  return (floor(gl_FragCoord.xy / cell) + 0.5) * cell / uResolution;
}

vec3 toneScale(float t) {
  return t < 0.5
    ? mix(uBackground, uAccent, t * 2.0)
    : mix(uAccent, uBackground, (t - 0.5) * 2.0);
}

vec3 quantise(vec3 c, float threshold, float levels, float gamma) {
  float steps = max(levels - 1.0, 1.0);
  vec3 toned = toneScale(floor(pow(clamp(luma(c), 0.0, 1.0), gamma) * steps + threshold) / steps);
  vec3 quantized = floor(c * steps + threshold) / steps;
  return mix(quantized, toned, MONO);
}

void main() {
  float d = abs(vUv.y - 0.5) * 2.0;
  float edge = pow(smoothstep(uFocusSize, 1.0, d), EDGE_POWER);

  vec4 scene = texture(uScene, vUv);
  vec4 meta = texture(uMeta, vUv);
  float dim = meta.g;
  float entry = 1.0 - meta.a;
  float keep = 1.0 - meta.b;

  float distance = 1.0 - scene.a;
  float dissolve = max(edge, distance);

  float grainFree = pow(smoothstep(DITHER_START, 1.0, max(d, distance)), DITHER_POWER);
  float grainStaged = pow(smoothstep(GRAIN_BEGIN, 1.0, dissolve), DITHER_POWER);
  float smearStaged = smoothstep(0.0, SMEAR_END, dissolve) * (1.0 - grainStaged * YIELD);

  float blurDrive = mix(dissolve, smearStaged, STAGING);
  float ditherDrive = mix(grainFree, grainStaged, STAGING);

  float softness = max(blurDrive, dim * HOVER_BLUR) * keep;
  float lvl = softness * BLUR_STRENGTH * 4.0;
  float fade = edge * FADE_STRENGTH * keep;

  vec3 c = towardPage(blurStack(vUv, lvl), fade);

  float threshold = bayer8(gl_FragCoord.xy / uDitherScale);
  vec3 source = uDitherScale > 1.0
    ? towardPage(blurStack(latticeUv(uDitherScale), lvl), fade)
    : c;
  vec3 result = mix(c, quantise(source, threshold, LEVELS, GAMMA), DITHER_AMOUNT * ditherDrive * keep);

  float hoverRamp = smoothstep(HOVER_CUTOFF, 1.0, pow(dim, HOVER_CURVE)) * HOVER_DITHER;
  float hoverThreshold = bayer8(gl_FragCoord.xy / (uDitherScale * 1.35));
  vec3 hoverSource = towardPage(blurStack(latticeUv(uDitherScale * 1.35), lvl), fade);
  result = mix(result, quantise(hoverSource, hoverThreshold, HOVER_LEVELS, HOVER_GAMMA), hoverRamp);

  float entryThreshold = bayer8(gl_FragCoord.xy / uEntryScale);
  vec3 entrySource = towardPage(blurStack(latticeUv(uEntryScale), lvl), fade);
  result = mix(
    result,
    quantise(entrySource, entryThreshold, ENTRY_LEVELS, ENTRY_GAMMA),
    entry * ENTRY_DITHER
  );

  fragColor = vec4(clamp(result, 0.0, 1.0), 1.0);
}`;

function compileProgram(gl, vert, frag) {
  const program = gl.createProgram();
  if (!program) return null;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vert],
    [gl.FRAGMENT_SHADER, frag]
  ]) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.error(gl.getShaderInfoLog(shader));
      return null;
    }
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.bindAttribLocation(program, 0, "aPos");
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error(gl.getProgramInfoLog(program));
    return null;
  }
  return program;
}

function makeUniformLookup(gl, program) {
  const cache = new Map();
  return (name) => {
    let loc = cache.get(name);
    if (loc === undefined) {
      loc = gl.getUniformLocation(program, name);
      cache.set(name, loc);
    }
    return loc;
  };
}

function makeTexture(gl, w, h) {
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return tex;
}

let glCtx = null;
let canvasEl = null;
let titleEl = null;
let counterEl = null;
let cardTextures = [];
let initialized = false;
let stepFn = () => { };
let resetFn = () => { };
let resizeObserver = null;

function getHelixGallery() {
  return [...PHOTO_GALLERY.slice(20), ...PHOTO_GALLERY.slice(0, 20)];
}

function loadGalleryTextures() {
  if (!glCtx) return;
  const gl = glCtx;
  cardTextures.forEach((c) => {
    if (c.texture) gl.deleteTexture(c.texture);
  });
  cardTextures = getHelixGallery().map((src) => {
    const entry = { texture: null, aspect: 1.5 };
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.decoding = "async";
    image.onload = () => {
      if (!glCtx) return;
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.generateMipmap(gl.TEXTURE_2D);
      entry.texture = tex;
      entry.aspect = image.naturalWidth / Math.max(image.naturalHeight, 1);
    };
    image.src = src;
    return entry;
  });
}

function renderFallbackList() {
  const fallback = document.getElementById("ditherHelixFallback");
  const list = document.getElementById("ditherHelixFallbackList");
  if (!fallback || !list) return;
  fallback.classList.remove("hidden");
  canvasEl?.classList.add("hidden");
  list.innerHTML = getHelixGallery().map(
    (src, i) => `
      <li class="rounded-xl overflow-hidden bg-[#101013] border border-white/[0.08]">
        <img src="${src}" alt="${escapeHtml(TITLES[i % TITLES.length])}" class="w-full aspect-[16/10] object-cover" />
        <p class="px-3 py-2 text-sm font-bold text-[#fafafa]">${escapeHtml(TITLES[i % TITLES.length])}</p>
      </li>`
  ).join("");
}

export function initStarfield() {
  // Handled by ResizeObserver inside initSpaceUniverse
}

export function buildSpaceUniverse() {
  if (glCtx) {
    loadGalleryTextures();
  } else {
    renderFallbackList();
  }
}

export function initSpaceUniverse() {
  canvasEl = document.getElementById("ditherHelixCanvas");
  titleEl = document.getElementById("ditherHelixTitle");
  counterEl = document.getElementById("ditherHelixCounter");

  if (!canvasEl || initialized) return;
  initialized = true;

  const gl = canvasEl.getContext("webgl2", { alpha: false, antialias: false });
  if (!gl) {
    renderFallbackList();
    return;
  }
  glCtx = gl;

  const cardProgram = compileProgram(gl, CARD_VERT, CARD_FRAG);
  const blurProgram = compileProgram(gl, QUAD_VERT, BLUR_FRAG);
  const compositeProgram = compileProgram(gl, QUAD_VERT, COMPOSITE_FRAG);
  if (!cardProgram || !blurProgram || !compositeProgram) {
    glCtx = null;
    renderFallbackList();
    return;
  }

  const cardU = makeUniformLookup(gl, cardProgram);
  const blurU = makeUniformLookup(gl, blurProgram);
  const compositeU = makeUniformLookup(gl, compositeProgram);

  const COLS = 40;
  const ROWS = 8;
  const verts = [];
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const x0 = x / COLS;
      const x1 = (x + 1) / COLS;
      const y0 = y / ROWS;
      const y1 = (y + 1) / ROWS;
      verts.push(x0, y0, x1, y0, x0, y1, x0, y1, x1, y0, x1, y1);
    }
  }

  const cardMesh = gl.createVertexArray();
  gl.bindVertexArray(cardMesh);
  const cardBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, cardBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const cardVertexCount = verts.length / 2;

  const quad = gl.createVertexArray();
  gl.bindVertexArray(quad);
  const quadBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const sceneFbo = gl.createFramebuffer();
  let sceneTex = makeTexture(gl, 1, 1);
  let metaTex = makeTexture(gl, 1, 1);
  const depth = gl.createRenderbuffer();
  const blurFbos = [0, 1, 2, 3].map(() => gl.createFramebuffer());
  let blurTex = [0, 1, 2, 3].map(() => makeTexture(gl, 1, 1));

  const attach = (w, h) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, sceneFbo);
    gl.deleteTexture(sceneTex);
    gl.deleteTexture(metaTex);
    sceneTex = makeTexture(gl, w, h);
    metaTex = makeTexture(gl, w, h);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, sceneTex, 0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, metaTex, 0);
    gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);

    blurTex.forEach((tex) => gl.deleteTexture(tex));
    blurTex = blurFbos.map((fbo, i) => {
      const tex = makeTexture(gl, Math.max(1, w >> (i + 1)), Math.max(1, h >> (i + 1)));
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      return tex;
    });
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  };

  loadGalleryTextures();

  const count = PHOTO_GALLERY.length;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const dim = new Float32Array(count);
  const hover = new Float32Array(count);
  const entryOf = new Float32Array(count).fill(reduced ? 0 : 1);
  const order = Array.from({ length: count }, (_, i) => i).sort(() => Math.random() - 0.5);

  const focal = 1 / Math.tan((FOV * Math.PI) / 360);
  const FRONT = Math.floor(count / 2);

  // Warm Scrapbook palette: #EFD9DC soft blush background, #633347 burgundy grain accent
  const background = [239 / 255, 217 / 255, 220 / 255];
  const accentRgb = [99 / 255, 51 / 255, 71 / 255];

  let width = 0;
  let height = 0;
  let progress = 0;
  let goal = 0;
  let smoothed = 0;
  let lastInput = 0;
  let snapped = true;
  let hovered = -1;
  let pointerX = -1;
  let pointerY = -1;
  let pointerSpeed = 0;
  let entryStart = 0;
  let lastNow = 0;
  let activeIndex = -1;
  let tween = null;

  const resize = () => {
    if (!canvasEl) return;
    const w = canvasEl.clientWidth;
    const h = canvasEl.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = w;
    height = h;
    canvasEl.width = Math.round(w * dpr);
    canvasEl.height = Math.round(h * dpr);
    attach(canvasEl.width, canvasEl.height);
  };
  resize();
  resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvasEl);

  const project = (index) => {
    const slot = ((((index - progress) % count) + count) % count) - FRONT;
    const angle = slot * TWIST;
    const y = slot * RISE * CARD_H;
    const z = Math.cos(angle) * (RADIUS + slot * RADIUS_STEP);
    const away = CAMERA_Z - z;
    if (away <= NEAR) return null;
    const aspect = width / Math.max(height, 1);
    const sx = ((Math.sin(angle) * (RADIUS + slot * RADIUS_STEP) * focal) / aspect / away) * 0.5 + 0.5;
    const sy = 0.5 - ((y * focal) / away) * 0.5;
    return {
      x: sx * width,
      y: sy * height,
      halfW: ((CARD_H * CARD_RATIO * focal) / aspect / away) * 0.5 * width * 0.5,
      halfH: ((CARD_H * focal) / away) * 0.5 * height * 0.5,
      away
    };
  };

  const pick = (px, py) => {
    let best = -1;
    let bestAway = Infinity;
    for (let i = 0; i < count; i++) {
      const at = project(i);
      if (!at) continue;
      if (Math.abs(px - at.x) > at.halfW || Math.abs(py - at.y) > at.halfH) continue;
      if (at.away < bestAway) {
        bestAway = at.away;
        best = i;
      }
    }
    return best;
  };

  stepFn = (by) => {
    tween = { from: goal, to: Math.round(goal) + by, at: performance.now() };
    lastInput = performance.now();
    snapped = true;
  };

  resetFn = () => {
    tween = { from: goal, to: 0, at: performance.now() };
    lastInput = performance.now();
    snapped = true;
  };

  let dragFrom = null;
  let dragTravel = 0;

  canvasEl.addEventListener("pointerdown", (event) => {
    dragFrom = event.clientY;
    dragTravel = 0;
    tween = null;
    canvasEl.setPointerCapture(event.pointerId);
  });

  canvasEl.addEventListener("pointermove", (event) => {
    const box = canvasEl.getBoundingClientRect();
    const nx = event.clientX - box.left;
    const ny = event.clientY - box.top;
    pointerSpeed = Math.hypot(nx - pointerX, ny - pointerY);
    pointerX = nx;
    pointerY = ny;
    if (dragFrom !== null) {
      const travel = dragFrom - event.clientY;
      dragTravel += Math.abs(travel);
      dragFrom = event.clientY;
      goal += travel * DRAG;
      lastInput = performance.now();
      snapped = false;
    }
  });

  const onUp = () => {
    const wasClick = dragFrom !== null && dragTravel < CLICK_SLOP;
    dragFrom = null;
    if (!wasClick) return;
    const hit = pick(pointerX, pointerY);
    if (hit >= 0) {
      const want = (((hit - FRONT) % count) + count) % count;
      const to = want + Math.round((goal - want) / count) * count;
      tween = { from: goal, to, at: performance.now() };
      snapped = true;
    }
  };

  canvasEl.addEventListener("pointerup", onUp);
  canvasEl.addEventListener("pointercancel", onUp);
  canvasEl.addEventListener("pointerleave", () => {
    pointerX = -1;
    pointerY = -1;
    hovered = -1;
  });

  canvasEl.addEventListener("keydown", (event) => {
    if (event.key === "ArrowDown") stepFn(1);
    else if (event.key === "ArrowUp") stepFn(-1);
    else return;
    event.preventDefault();
  });

  document.getElementById("ditherHelixPrevBtn")?.addEventListener("click", () => stepFn(-1));
  document.getElementById("ditherHelixNextBtn")?.addEventListener("click", () => stepFn(1));
  document.getElementById("resetSpaceBtn")?.addEventListener("click", () => resetFn());

  const drawQuad = () => {
    gl.bindVertexArray(quad);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  };

  const draw = (now) => {
    requestAnimationFrame(draw);
    const dt = lastNow ? Math.min((now - lastNow) / 1000, 0.05) : 0;
    lastNow = now;
    if (!width || !height) return;
    const cardW = CARD_H * CARD_RATIO;

    const ready = cardTextures.length === count && cardTextures.every((c) => c.texture);
    if (ready && !entryStart) entryStart = now;
    const elapsed = entryStart ? now - entryStart : 0;
    if (ready && !reduced) {
      for (let rank = 0; rank < count; rank++) {
        const t = (elapsed - rank * ENTRY_STAGGER_MS) / ENTRY_MS;
        entryOf[order[rank]] = 1 - clamp(t, 0, 1);
      }
      const spin = clamp(elapsed / ENTRY_SPIN_MS, 0, 1);
      progress = goal - ENTRY_SPIN * (1 - inOutCubic(spin));
    } else if (ready) {
      entryOf.fill(0);
    }
    const arriving = !reduced && ready && elapsed < ENTRY_SPIN_MS;

    if (tween) {
      const t = clamp((now - tween.at) / CLICK_MS, 0, 1);
      goal = tween.from + (tween.to - tween.from) * inOutCubic(t);
      if (t >= 1) tween = null;
    } else if (!reduced && ready && !arriving && dragFrom === null && hovered < 0 && now - lastInput > 900) {
      goal += dt * 0.42;
      snapped = false;
    } else if (!snapped && now - lastInput > SNAP_IDLE) {
      goal = Math.round(goal);
      snapped = true;
    }

    const before = progress;
    if (!arriving) {
      progress += (goal - progress) * (reduced ? 1 : snapped ? SNAP_EASE : EASE);
    }
    const velocity = progress - before;
    smoothed += (clamp(velocity, -BEND_MAX, BEND_MAX) - smoothed) * BEND_EASE;

    const near = (((Math.round(goal) + FRONT) % count) + count) % count;
    if (near !== activeIndex) {
      activeIndex = near;
      if (titleEl) titleEl.textContent = TITLES[near % TITLES.length];
      if (counterEl) {
        counterEl.innerHTML = `<span class="text-[#251D2B] font-bold">${String(near + 1).padStart(
          2,
          "0"
        )}</span><span class="opacity-60"> / ${String(count).padStart(2, "0")}</span>`;
      }
    }

    if (pointerX >= 0 && pointerSpeed < HOVER_SETTLE) hovered = pick(pointerX, pointerY);
    pointerSpeed *= 0.8;
    for (let i = 0; i < count; i++) {
      const wantHover = i === hovered ? 1 : 0;
      hover[i] += (wantHover - hover[i]) * (wantHover > hover[i] ? HOVER_IN : HOVER_OUT);
      let wantDim = 0;
      if (hovered >= 0) {
        let gapTo = Math.abs(i - hovered);
        gapTo = Math.min(gapTo, count - gapTo);
        wantDim = clamp(gapTo / FOCUS_FALLOFF, 0, 1);
      }
      dim[i] += (wantDim - dim[i]) * (wantDim > dim[i] ? HOVER_IN : HOVER_OUT);
    }

    gl.bindFramebuffer(gl.FRAMEBUFFER, sceneFbo);
    gl.viewport(0, 0, canvasEl.width, canvasEl.height);
    gl.enable(gl.DEPTH_TEST);
    gl.clearBufferfv(gl.COLOR, 0, [background[0], background[1], background[2], 1]);
    gl.clearBufferfv(gl.COLOR, 1, [0, 0, 0, 1]);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(cardProgram);
    gl.bindVertexArray(cardMesh);
    gl.uniform1f(cardU("uCount"), count);
    gl.uniform1f(cardU("uProgress"), progress);
    gl.uniform1f(cardU("uAngleStep"), TWIST);
    gl.uniform1f(cardU("uPitch"), RISE * CARD_H);
    gl.uniform1f(cardU("uVelocity"), smoothed);
    gl.uniform2f(cardU("uCard"), cardW, CARD_H);
    gl.uniform1f(cardU("uFocal"), focal);
    gl.uniform1f(cardU("uAspect"), width / height);
    gl.uniform3fv(cardU("uBackground"), background);
    gl.uniform1i(cardU("uMap"), 0);
    gl.uniform1f(cardU("uEntryScale"), 9.5);
    gl.uniform1f(cardU("uEntryAspect"), CARD_RATIO);
    gl.activeTexture(gl.TEXTURE0);

    for (let i = 0; i < count; i++) {
      const card = cardTextures[i];
      if (!card || !card.texture) continue;
      gl.bindTexture(gl.TEXTURE_2D, card.texture);
      gl.uniform1f(cardU("uIndex"), i);
      gl.uniform1f(cardU("uHover"), hover[i]);
      gl.uniform1f(cardU("uDim"), dim[i]);
      gl.uniform1f(cardU("uEntry"), entryOf[i]);
      gl.uniform2f(
        cardU("uImageRatio"),
        card.aspect < CARD_RATIO ? 1 : CARD_RATIO / card.aspect,
        card.aspect < CARD_RATIO ? card.aspect / CARD_RATIO : 1
      );
      gl.drawArrays(gl.TRIANGLES, 0, cardVertexCount);
    }
    gl.disable(gl.DEPTH_TEST);

    gl.useProgram(blurProgram);
    gl.uniform1i(blurU("uMap"), 0);
    gl.uniform1f(blurU("uSpread"), 4.5);
    let source = sceneTex;
    for (let i = 0; i < 4; i++) {
      const w = Math.max(1, canvasEl.width >> (i + 1));
      const h = Math.max(1, canvasEl.height >> (i + 1));
      gl.bindFramebuffer(gl.FRAMEBUFFER, blurFbos[i]);
      gl.viewport(0, 0, w, h);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, source);
      gl.uniform2f(blurU("uTexel"), 1 / w, 1 / h);
      drawQuad();
      source = blurTex[i];
    }

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvasEl.width, canvasEl.height);
    gl.useProgram(compositeProgram);
    const bound = [sceneTex, metaTex, ...blurTex];
    const names = ["uScene", "uMeta", "uBlur1", "uBlur2", "uBlur3", "uBlur4"];
    bound.forEach((tex, unit) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.uniform1i(compositeU(names[unit]), unit);
    });
    gl.uniform2f(compositeU("uResolution"), canvasEl.width, canvasEl.height);
    gl.uniform3fv(compositeU("uBackground"), background);
    gl.uniform3fv(compositeU("uAccent"), accentRgb);
    gl.uniform1f(compositeU("uFocusSize"), FOCUS_BAND);
    gl.uniform1f(compositeU("uDitherScale"), CELL_PX);
    gl.uniform1f(compositeU("uEntryScale"), 9.5);
    drawQuad();
    gl.activeTexture(gl.TEXTURE0);
  };

  requestAnimationFrame(draw);
}
