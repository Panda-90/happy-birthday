import { PHOTO_GALLERY } from "../config/state.js";
import { bindModalBackdropClose, closeFlexModal, openFlexModal } from "../utils/helpers.js";

let starfieldCanvas;
let starCtx;
let spaceViewport;
let spaceWorld;
let spaceLightboxModal;
let spaceLightboxImg;
let spaceLightboxCaption;

let stars = [];
let rotX = 0;
let rotY = 0;
let zoomZ = 0;
let isOrbitDragging = false;
let lastMouseX = 0;
let lastMouseY = 0;
let dragDistance = 0;

export function initStarfield() {
  if (!starfieldCanvas || !spaceViewport) return;
  starfieldCanvas.width = spaceViewport.clientWidth || window.innerWidth;
  starfieldCanvas.height = spaceViewport.clientHeight || window.innerHeight;
  stars = Array.from({ length: 180 }, () => ({
    x: Math.random() * starfieldCanvas.width,
    y: Math.random() * starfieldCanvas.height,
    r: Math.random() * 1.6 + 0.3,
    phase: Math.random() * Math.PI * 2
  }));
}

function renderStarfield(time) {
  if (!starCtx || !starfieldCanvas) return;
  starCtx.clearRect(0, 0, starfieldCanvas.width, starfieldCanvas.height);
  stars.forEach((s) => {
    const alpha = 0.35 + 0.65 * Math.abs(Math.sin(time * 0.0015 + s.phase));
    starCtx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
    starCtx.beginPath();
    starCtx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    starCtx.fill();
  });
  requestAnimationFrame(renderStarfield);
}

function updateSpaceTransform() {
  if (!spaceWorld) return;
  spaceWorld.style.transform = `translateZ(${zoomZ}px) rotateX(${rotX}deg) rotateY(${rotY}deg)`;
}

export function buildSpaceUniverse() {
  if (!spaceWorld) return;
  spaceWorld.innerHTML = "";
  const maxRadius = Math.min(window.innerWidth * 0.36, 260);
  const scaleFactor = maxRadius / 260;

  const SPACE_NODES = [
    { x: -240, y: -120, z: 120, ry: 18, label: "Partner in Crime 🤜🤛", img: PHOTO_GALLERY[9] },
    { x: 220, y: -140, z: 80, ry: -20, label: "Day One 🌟", img: PHOTO_GALLERY[10] },
    { x: 0, y: -10, z: 200, ry: 0, label: "Iconic 🥳", img: PHOTO_GALLERY[11] },
    { x: -255, y: 110, z: 40, ry: 24, label: "Chaos Buddy 🎉", img: PHOTO_GALLERY[12] },
    { x: 245, y: 120, z: 140, ry: -22, label: "Vibe Check ✨", img: PHOTO_GALLERY[13] },
    { x: -95, y: 145, z: -60, ry: 10, label: "Pure Gold 🙌", img: PHOTO_GALLERY[14] },
    { x: 110, y: -165, z: -90, ry: -12, label: "Legend 🔥", img: PHOTO_GALLERY[15] },
    { x: -140, y: -170, z: -40, ry: 14, label: "Bestie Forever 💫", img: PHOTO_GALLERY[16] },
    { x: 15, y: 175, z: 75, ry: -6, label: "Core Memory ⚡", img: PHOTO_GALLERY[17] },
    { x: -185, y: 5, z: -110, ry: 26, label: "Ride or Die 🚀", img: PHOTO_GALLERY[18] },
    { x: 185, y: -10, z: -100, ry: -26, label: "Unstoppable Squad 💥", img: PHOTO_GALLERY[19] }
  ];

  const halfW = window.innerWidth < 640 ? 48 : 68;
  const halfH = window.innerWidth < 640 ? 60 : 84;

  SPACE_NODES.forEach((node, idx) => {
    const el = document.createElement("div");
    el.className =
      "space-photo-node w-24 sm:w-36 h-[120px] sm:h-44 rounded-xl overflow-hidden border-2 border-white/25 bg-neutral-900 shadow-[0_12px_35px_rgba(0,0,0,0.85)]";
    const nx = node.x * scaleFactor;
    const ny = node.y * scaleFactor;
    const nz = node.z * scaleFactor;
    el.style.transform = `translate3d(${nx - halfW}px, ${ny - halfH}px, ${nz}px) rotateY(${node.ry}deg)`;
    el.innerHTML = `<img src="${node.img}" alt="3D Memory ${idx + 1}" class="w-full h-full object-cover pointer-events-none" />`;

    el.addEventListener("click", (e) => {
      if (dragDistance > 8) return;
      e.stopPropagation();
      spaceLightboxImg.src = node.img;
      spaceLightboxCaption.textContent = node.label;
      openFlexModal(spaceLightboxModal);
    });

    spaceWorld.appendChild(el);
  });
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
  requestAnimationFrame(renderStarfield);
  buildSpaceUniverse();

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
    rotY = Math.max(-50, Math.min(50, rotY + dx * 0.25));
    rotX = Math.max(-38, Math.min(38, rotX - dy * 0.25));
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
        rotY = Math.max(-50, Math.min(50, rotY + e.deltaX * 0.15));
        updateSpaceTransform();
      }
    },
    { passive: false }
  );

  document.getElementById("resetSpaceBtn")?.addEventListener("click", () => {
    rotX = 0;
    rotY = 0;
    zoomZ = 0;
    updateSpaceTransform();
  });
}
