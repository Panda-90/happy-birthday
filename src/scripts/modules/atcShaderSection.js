const VERTEX_SHADER = `#version 300 es
in vec2 a_position;
out vec2 v_uv;

void main() {
  v_uv = vec2(a_position.x * 0.5 + 0.5, 0.5 - a_position.y * 0.5);
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER = `#version 300 es
precision highp float;

uniform sampler2D u_image;
uniform float u_time;
uniform vec2 u_pointer;
uniform float u_pointerActive;

in vec2 v_uv;
out vec4 outColor;

void main() {
  vec2 uv = v_uv;

  // Gentle dreamy liquid wave ripple that keeps faces crisp
  float w1 = sin(uv.y * 7.5 + u_time * 1.25) * cos(uv.x * 5.5 - u_time * 0.95);
  float w2 = sin((uv.x + uv.y) * 9.0 - u_time * 1.45) * 0.5;
  vec2 ripple = vec2(w1 + w2, w1 - w2) * 0.0038;

  // Subtle interactive ripple boost near cursor/touch
  if (u_pointerActive > 0.01) {
    float dist = distance(uv, u_pointer);
    float ring = sin(dist * 24.0 - u_time * 4.0) * exp(-dist * 5.5);
    vec2 dir = normalize(uv - u_pointer + vec2(0.0001));
    ripple += dir * ring * 0.0045 * u_pointerActive;
  }

  vec2 sampleUv = clamp(uv + ripple, 0.002, 0.998);
  vec4 texColor = texture(u_image, sampleUv);

  // Subtle warm amber sheen on wave crests
  float sheen = max(0.0, w1) * 0.028;
  vec3 amberTint = vec3(0.890, 0.686, 0.208);
  vec3 finalRgb = mix(texColor.rgb, amberTint, sheen);

  outColor = vec4(finalRgb, texColor.a);
}
`;

let gl = null;
let program = null;
let positionBuffer = null;
let texture = null;
let rafId = null;
let startTime = 0;
let activeCanvas = null;
let activeFallbackImg = null;
let currentLoadToken = 0;

let pointerX = 0.5;
let pointerY = 0.5;
let pointerActive = 0;
let boundPointerMove = null;
let boundPointerLeave = null;

function compileShader(context, type, source) {
  const shader = context.createShader(type);
  if (!shader) return null;
  context.shaderSource(shader, source);
  context.compileShader(shader);
  if (!context.getShaderParameter(shader, context.COMPILE_STATUS)) {
    context.deleteShader(shader);
    return null;
  }
  return shader;
}

function initWebGL2(canvas) {
  const context = canvas.getContext("webgl2", {
    alpha: true,
    antialias: true,
    powerPreference: "high-performance"
  });
  if (!context) return false;

  const vs = compileShader(context, context.VERTEX_SHADER, VERTEX_SHADER);
  const fs = compileShader(context, context.FRAGMENT_SHADER, FRAGMENT_SHADER);
  if (!vs || !fs) return false;

  const prog = context.createProgram();
  if (!prog) return false;
  context.attachShader(prog, vs);
  context.attachShader(prog, fs);
  context.linkProgram(prog);
  context.deleteShader(vs);
  context.deleteShader(fs);

  if (!context.getProgramParameter(prog, context.LINK_STATUS)) {
    context.deleteProgram(prog);
    return false;
  }

  const buf = context.createBuffer();
  context.bindBuffer(context.ARRAY_BUFFER, buf);
  context.bufferData(
    context.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
    context.STATIC_DRAW
  );

  const posLoc = context.getAttribLocation(prog, "a_position");
  context.enableVertexAttribArray(posLoc);
  context.vertexAttribPointer(posLoc, 2, context.FLOAT, false, 0, 0);

  gl = context;
  program = prog;
  positionBuffer = buf;
  return true;
}

function sizeCanvasToAspect(canvas, naturalW, naturalH) {
  const maxW = Math.min(window.innerWidth * 0.84, 520);
  const maxH = Math.min(window.innerHeight * 0.58, 560);
  const ratio = naturalW > 0 && naturalH > 0 ? naturalW / naturalH : 4 / 5;

  let fitW = maxW;
  let fitH = fitW / ratio;
  if (fitH > maxH) {
    fitH = maxH;
    fitW = fitH * ratio;
  }

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.max(1, Math.round(fitW * dpr));
  canvas.height = Math.max(1, Math.round(fitH * dpr));
  canvas.style.width = `${Math.round(fitW)}px`;
  canvas.style.height = `${Math.round(fitH)}px`;
}

function renderLoop(now) {
  if (!gl || !program || !activeCanvas || !texture) return;

  const elapsed = (now - startTime) * 0.001;
  gl.viewport(0, 0, activeCanvas.width, activeCanvas.height);
  gl.useProgram(program);

  const timeLoc = gl.getUniformLocation(program, "u_time");
  const pointerLoc = gl.getUniformLocation(program, "u_pointer");
  const activeLoc = gl.getUniformLocation(program, "u_pointerActive");

  gl.uniform1f(timeLoc, elapsed);
  gl.uniform2f(pointerLoc, pointerX, pointerY);
  gl.uniform1f(activeLoc, pointerActive);

  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.drawArrays(gl.TRIANGLES, 0, 6);

  rafId = requestAnimationFrame(renderLoop);
}

function showFallbackImage(imageSrc) {
  if (activeCanvas) activeCanvas.classList.add("hidden");
  if (activeFallbackImg) {
    activeFallbackImg.src = imageSrc;
    activeFallbackImg.classList.remove("hidden");
  }
}

export function mountWishShader({ canvas, fallbackImg, imageSrc }) {
  activeCanvas = canvas;
  activeFallbackImg = fallbackImg;

  if (!canvas || !imageSrc) {
    showFallbackImage(imageSrc || "");
    return;
  }

  const token = ++currentLoadToken;

  const ready = (gl && program) || initWebGL2(canvas);
  if (!ready) {
    showFallbackImage(imageSrc);
    return;
  }

  if (fallbackImg) fallbackImg.classList.add("hidden");
  canvas.classList.remove("hidden");

  if (!boundPointerMove) {
    boundPointerMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointerX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      pointerY = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
      pointerActive = 1;
    };
    boundPointerLeave = () => {
      pointerActive = 0;
    };
    canvas.addEventListener("pointermove", boundPointerMove);
    canvas.addEventListener("pointerleave", boundPointerLeave);
  }

  const img = new Image();
  img.crossOrigin = "anonymous";
  img.onload = () => {
    if (token !== currentLoadToken || !gl) return;

    sizeCanvasToAspect(canvas, img.naturalWidth, img.naturalHeight);

    if (texture) {
      gl.deleteTexture(texture);
      texture = null;
    }

    const nextTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, nextTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    texture = nextTex;

    if (!rafId) {
      startTime = performance.now();
      rafId = requestAnimationFrame(renderLoop);
    }
  };
  img.onerror = () => {
    if (token !== currentLoadToken) return;
    showFallbackImage(imageSrc);
  };
  img.src = imageSrc;
}

export function destroyWishShader() {
  currentLoadToken++;
  if (rafId) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
  pointerActive = 0;

  if (activeCanvas && boundPointerMove) {
    activeCanvas.removeEventListener("pointermove", boundPointerMove);
    activeCanvas.removeEventListener("pointerleave", boundPointerLeave);
    boundPointerMove = null;
    boundPointerLeave = null;
  }

  if (gl) {
    if (texture) {
      gl.deleteTexture(texture);
      texture = null;
    }
    if (positionBuffer) {
      gl.deleteBuffer(positionBuffer);
      positionBuffer = null;
    }
    if (program) {
      gl.deleteProgram(program);
      program = null;
    }
    gl = null;
  }

  activeCanvas = null;
  activeFallbackImg = null;
}
