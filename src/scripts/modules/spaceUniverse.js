import { PHOTO_GALLERY } from "../config/state.js";
import { bindModalBackdropClose, closeFlexModal, openFlexModal } from "../utils/helpers.js";

const PARTICLE_COUNT = 1500;
const IMAGE_COUNT = 24;

const MEMORY_LABELS = [
  "Partner in Crime 🤜🤛",
  "Day One 🌟",
  "Iconic 🥳",
  "Chaos Buddy 🎉",
  "Vibe Check ✨",
  "Pure Gold 🙌",
  "Legend 🔥",
  "Bestie Forever 💫",
  "Core Memory ⚡",
  "Ride or Die 🚀",
  "Unstoppable Squad 💥",
  "Golden Hour 🌅"
];

let starfieldCanvas;
let starCtx;
let spaceViewport;
let spaceWorld;
let spaceLightboxModal;
let spaceLightboxImg;
let spaceLightboxCaption;

let particles = [];
let rotX = -12;
let rotY = -24;
let zoomZ = 0;
let isOrbitDragging = false;
let lastMouseX = 0;
let lastMouseY = 0;
let dragDistance = 0;
let rafId = 0;
let initialized = false;

function buildParticleSphere() {
  particles = [];
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const phi = Math.acos(-1 + (2 * i) / PARTICLE_COUNT);
    const theta = Math.sqrt(PARTICLE_COUNT * Math.PI) * phi;
    const radiusVar = 1 + (Math.random() - 0.5) * 0.44;
    const x = radiusVar * Math.cos(theta) * Math.sin(phi);
    const y = radiusVar * Math.cos(phi);
    const z = radiusVar * Math.sin(theta) * Math.sin(phi);
    const hue = Math.round((Math.random() * 0.1 + 0.05) * 360);
    const light = Math.round((0.6 + Math.random() * 0.3) * 100);
    particles.push({
      x,
      y,
      z,
      size: 0.7 + Math.random() * 1.4,
      color: `hsl(${hue}, 82%, ${light}%)`,
      phase: Math.random() * Math.PI * 2
    });
  }
}

export function initStarfield() {
  if (!starfieldCanvas || !spaceViewport) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = spaceViewport.clientWidth || window.innerWidth;
  const h = spaceViewport.clientHeight || window.innerHeight;
  starfieldCanvas.width = Math.round(w * dpr);
  starfieldCanvas.height = Math.round(h * dpr);
  if (starCtx) starCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (!particles.length) buildParticleSphere();
}

function updateSpaceTransform() {
  if (!spaceWorld) return;
  spaceWorld.style.transform = `translateZ(${zoomZ}px) rotateX(${rotX}deg) rotateY(${rotY}deg)`;
}

function renderLoop(time) {
  if (!isOrbitDragging) {
    rotY += 0.085;
    updateSpaceTransform();
  }

  if (starCtx && starfieldCanvas && spaceViewport) {
    const w = spaceViewport.clientWidth || window.innerWidth;
    const h = spaceViewport.clientHeight || window.innerHeight;
    starCtx.clearRect(0, 0, w, h);

    const sphereR = Math.min(w, h) * 0.38 + zoomZ * 0.25;
    const fov = 720;
    const radY = (rotY * Math.PI) / 180;
    const radX = (rotX * Math.PI) / 180;
    const cosY = Math.cos(radY);
    const sinY = Math.sin(radY);
    const cosX = Math.cos(radX);
    const sinX = Math.sin(radX);
    const cx = w * 0.5;
    const cy = h * 0.5;

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const px = p.x * sphereR;
      const py = p.y * sphereR;
      const pz = p.z * sphereR;

      // Rotate Y then X to match CSS spaceWorld transform
      const x1 = px * cosY + pz * sinY;
      const z1 = -px * sinY + pz * cosY;
      const y2 = py * cosX - z1 * sinX;
      const z2 = py * sinX + z1 * cosX;

      const depth = fov / Math.max(120, fov - z2);
      if (depth <= 0) continue;

      const sx = cx + x1 * depth;
      const sy = cy + y2 * depth;
      const r = p.size * depth;
      const twinkle = 0.6 + 0.4 * Math.sin(time * 0.002 + p.phase);

      starCtx.globalAlpha = Math.min(1, Math.max(0.18, (0.35 + (z2 / sphereR + 1) * 0.32) * twinkle));
      starCtx.fillStyle = p.color;
      starCtx.beginPath();
      starCtx.arc(sx, sy, r, 0, Math.PI * 2);
      starCtx.fill();
    }
    starCtx.globalAlpha = 1;
  }

  rafId = requestAnimationFrame(renderLoop);
}

export function buildSpaceUniverse() {
  if (!spaceWorld || !spaceViewport) return;
  spaceWorld.innerHTML = "";

  const w = spaceViewport.clientWidth || window.innerWidth;
  const h = spaceViewport.clientHeight || window.innerHeight;
  const sphereR = Math.min(w * 0.38, h * 0.44, 300);
  const cardSize = w < 640 ? 64 : 84;
  const half = cardSize / 2;

  for (let i = 0; i < IMAGE_COUNT; i++) {
    const angle = (i / IMAGE_COUNT) * Math.PI * 2;
    const x = sphereR * Math.cos(angle);
    const z = sphereR * Math.sin(angle);
    const rotDeg = (Math.atan2(x, z) * 180) / Math.PI;
    const imgSrc = PHOTO_GALLERY[i % PHOTO_GALLERY.length];
    const label = MEMORY_LABELS[i % MEMORY_LABELS.length];

    const el = document.createElement("div");
    el.className =
      "space-photo-node rounded-xl overflow-hidden border border-white/25 bg-[#101013] shadow-[0_10px_28px_rgba(0,0,0,0.85)]";
    el.style.width = `${cardSize}px`;
    el.style.height = `${Math.round(cardSize * 1.18)}px`;
    el.style.transform = `translate3d(${(x - half).toFixed(2)}px, ${(-half * 1.18).toFixed(2)}px, ${z.toFixed(2)}px) rotateY(${rotDeg.toFixed(2)}deg)`;
    el.innerHTML = `<img src="${imgSrc}" alt="Orbit Memory ${i + 1}" class="w-full h-full object-cover pointer-events-none" loading="lazy" />`;

    el.addEventListener("click", (e) => {
      if (dragDistance > 6) return;
      e.stopPropagation();
      if (spaceLightboxImg) spaceLightboxImg.src = imgSrc;
      if (spaceLightboxCaption) spaceLightboxCaption.textContent = label;
      openFlexModal(spaceLightboxModal);
    });

    spaceWorld.appendChild(el);
  }
}

export function initSpaceUniverse() {
  starfieldCanvas = document.getElementById("starfieldCanvas");
  starCtx = starfieldCanvas?.getContext("2d");
  spaceViewport = document.getElementById("spaceViewport");
  spaceWorld = document.getElementById("spaceWorld");
  spaceLightboxModal = document.getElementById("spaceLightboxModal");
  spaceLightboxImg = document.getElementById("spaceLightboxImg");
  spaceLightboxCaption = document.getElementById("spaceLightboxCaption");

  initStarfield();
  buildSpaceUniverse();
  updateSpaceTransform();

  if (!initialized) {
    initialized = true;
    rafId = requestAnimationFrame(renderLoop);

    document.getElementById("closeSpaceLightbox")?.addEventListener("click", () => closeFlexModal(spaceLightboxModal));
    bindModalBackdropClose(spaceLightboxModal);

    spaceViewport?.addEventListener("pointerdown", (e) => {
      isOrbitDragging = true;
      dragDistance = 0;
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
    });

    window.addEventListener("pointermove", (e) => {
      if (!isOrbitDragging) return;
      const dx = e.clientX - lastMouseX;
      const dy = e.clientY - lastMouseY;
      dragDistance += Math.hypot(dx, dy);
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
      rotY += dx * 0.28;
      rotX = Math.max(-72, Math.min(72, rotX - dy * 0.24));
      updateSpaceTransform();
    });

    window.addEventListener("pointerup", () => {
      isOrbitDragging = false;
    });

    window.addEventListener("pointercancel", () => {
      isOrbitDragging = false;
    });

    spaceViewport?.addEventListener(
      "wheel",
      (e) => {
        if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 2) {
          e.preventDefault();
          rotY += e.deltaX * 0.16;
          updateSpaceTransform();
        }
      },
      { passive: false }
    );

    document.getElementById("resetSpaceBtn")?.addEventListener("click", () => {
      rotX = -12;
      rotY = -24;
      zoomZ = 0;
      updateSpaceTransform();
    });
  }
}
