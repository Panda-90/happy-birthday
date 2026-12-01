import { PHOTO_GALLERY } from "../config/state.js";
import { closeFlexModal, escapeHtml, openFlexModal } from "../utils/helpers.js";

const CYLINDER_CAPTIONS = [
  "Partner in Crime 🤜🤛",
  "Day One 🌟",
  "Chaos Buddy 🎉",
  "Vibe Check ✨",
  "Pure Gold 🙌",
  "Legend 🔥",
  "Iconic 🥳",
  "Bestie Forever 💫"
];

let cylinderViewport;
let cylinderTrack;
let lightboxModal;
let lightboxImg;
let lightboxCaption;
let lightboxCounter;

let angleY = 0;
let isDragging = false;
let isHoverPaused = false;
let pointerStartX = 0;
let pointerStartY = 0;
let startAngle = 0;
let pointerMoved = 0;
let pressedCard = null;
let lastFrameTime = 0;
let rafId = null;

let currentLightboxIdx = 0;
let isLightboxOpen = false;
let lastOpenedAt = 0;

function getCylinderRadius() {
  if (window.innerWidth < 640) return 175;
  if (window.innerWidth < 1024) return 245;
  return 315;
}

function getCylinderItems() {
  return Array.from({ length: 8 }, (_, idx) => ({
    img: PHOTO_GALLERY[idx % PHOTO_GALLERY.length],
    caption: CYLINDER_CAPTIONS[idx]
  }));
}

function applyTrackTransform() {
  if (!cylinderTrack) return;
  cylinderTrack.style.transform = `rotateY(${angleY}deg)`;
}

function renderLightboxSlide() {
  const items = getCylinderItems();
  const safeIdx = ((currentLightboxIdx % items.length) + items.length) % items.length;
  currentLightboxIdx = safeIdx;
  const current = items[safeIdx];

  if (lightboxImg) {
    lightboxImg.src = current.img;
    lightboxImg.alt = current.caption;
  }
  if (lightboxCaption) {
    lightboxCaption.textContent = current.caption;
  }
  if (lightboxCounter) {
    lightboxCounter.textContent = `${safeIdx + 1} / ${items.length}`;
  }
}

export function openBigScreenLightbox(index) {
  const now = Date.now();
  if (now - lastOpenedAt < 180) return;
  lastOpenedAt = now;

  currentLightboxIdx = index;
  renderLightboxSlide();
  isLightboxOpen = true;
  openFlexModal(lightboxModal);
}

export function closeBigScreenLightbox() {
  isLightboxOpen = false;
  closeFlexModal(lightboxModal);
}

function stepLightbox(delta) {
  currentLightboxIdx += delta;
  renderLightboxSlide();
}

function animateCylinder(timestamp) {
  if (!lastFrameTime) lastFrameTime = timestamp;
  const dt = Math.min(50, timestamp - lastFrameTime);
  lastFrameTime = timestamp;

  if (!isDragging && !isHoverPaused && !isLightboxOpen) {
    angleY -= dt * 0.012;
    applyTrackTransform();
  }

  rafId = requestAnimationFrame(animateCylinder);
}

export function buildRibbonCarousel() {
  if (!cylinderTrack) return;
  cylinderTrack.innerHTML = "";
  const radius = getCylinderRadius();
  const items = getCylinderItems();

  items.forEach((item, idx) => {
    const card = document.createElement("div");
    card.className = "cylinder-card";
    card.dataset.index = String(idx);
    card.setAttribute("role", "button");
    card.setAttribute("tabindex", "0");
    card.setAttribute("aria-label", `Open memory ${idx + 1}: ${item.caption}`);
    card.style.transform = `translate(-50%, -50%) rotateY(${idx * 45}deg) translateZ(${radius}px)`;

    card.innerHTML = `
      <img src="${item.img}" alt="${escapeHtml(item.caption)}" loading="lazy" onerror="this.src='https://placehold.co/300x340/e5e5e5/525252?text=Bestie+${idx + 1}'" />
      <p class="font-handwriting text-center text-sm sm:text-base text-neutral-800 mt-1.5 leading-none truncate">${escapeHtml(item.caption)}</p>
    `;

    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openBigScreenLightbox(idx);
      }
    });

    cylinderTrack.appendChild(card);
  });

  applyTrackTransform();
  if (isLightboxOpen) {
    renderLightboxSlide();
  }
}

export function initRibbonCarousel() {
  cylinderViewport = document.getElementById("cylinderViewport");
  cylinderTrack = document.getElementById("cylinderTrack");
  lightboxModal = document.getElementById("bigScreenLightbox");
  lightboxImg = document.getElementById("lightboxImg");
  lightboxCaption = document.getElementById("lightboxCaption");
  lightboxCounter = document.getElementById("lightboxCounter");

  buildRibbonCarousel();

  if (rafId) cancelAnimationFrame(rafId);
  lastFrameTime = 0;
  rafId = requestAnimationFrame(animateCylinder);

  cylinderViewport?.addEventListener("pointerenter", (e) => {
    if (e.pointerType === "mouse") isHoverPaused = true;
  });

  cylinderViewport?.addEventListener("pointerleave", () => {
    isHoverPaused = false;
  });

  cylinderViewport?.addEventListener(
    "wheel",
    (e) => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 2) {
        e.preventDefault();
        angleY -= e.deltaX * 0.18;
        applyTrackTransform();
      }
    },
    { passive: false }
  );

  cylinderViewport?.addEventListener("pointerdown", (e) => {
    isDragging = true;
    pointerMoved = 0;
    pointerStartX = e.clientX;
    pointerStartY = e.clientY;
    startAngle = angleY;
    pressedCard = e.target.closest(".cylinder-card");
  });

  window.addEventListener("pointermove", (e) => {
    if (!isDragging) return;
    const dx = e.clientX - pointerStartX;
    const dy = e.clientY - pointerStartY;
    pointerMoved = Math.max(pointerMoved, Math.hypot(dx, dy));
    if (pointerMoved >= 4) {
      angleY = startAngle + dx * 0.35;
      applyTrackTransform();
    }
  });

  const finishDrag = (e) => {
    if (!isDragging) return;
    const totalMoved = Math.max(
      pointerMoved,
      Math.hypot((e.clientX ?? pointerStartX) - pointerStartX, (e.clientY ?? pointerStartY) - pointerStartY)
    );
    const targetCard = pressedCard || e.target?.closest?.(".cylinder-card");
    isDragging = false;
    pressedCard = null;

    if (totalMoved < 8 && targetCard) {
      openBigScreenLightbox(Number(targetCard.dataset.index));
    }
  };

  window.addEventListener("pointerup", finishDrag);
  window.addEventListener("pointercancel", () => {
    isDragging = false;
    pressedCard = null;
  });

  document.getElementById("closeBigLightboxBtn")?.addEventListener("click", closeBigScreenLightbox);
  document.getElementById("prevLightboxBtn")?.addEventListener("click", (e) => {
    e.stopPropagation();
    stepLightbox(-1);
  });
  document.getElementById("nextLightboxBtn")?.addEventListener("click", (e) => {
    e.stopPropagation();
    stepLightbox(1);
  });

  lightboxModal?.addEventListener("click", (e) => {
    if (e.target === lightboxModal || e.target.id === "lightboxStage") {
      closeBigScreenLightbox();
    }
  });

  document.addEventListener("keydown", (e) => {
    if (!isLightboxOpen) return;
    if (e.key === "Escape") closeBigScreenLightbox();
    if (e.key === "ArrowLeft") stepLightbox(-1);
    if (e.key === "ArrowRight") stepLightbox(1);
  });

  let lbSwipeStartX = 0;
  let lbSwipeStartY = 0;
  lightboxModal?.addEventListener(
    "touchstart",
    (e) => {
      lbSwipeStartX = e.touches[0].clientX;
      lbSwipeStartY = e.touches[0].clientY;
    },
    { passive: true }
  );

  lightboxModal?.addEventListener(
    "touchend",
    (e) => {
      if (!isLightboxOpen) return;
      const dx = e.changedTouches[0].clientX - lbSwipeStartX;
      const dy = e.changedTouches[0].clientY - lbSwipeStartY;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
        stepLightbox(dx < 0 ? 1 : -1);
      }
    },
    { passive: true }
  );
}
