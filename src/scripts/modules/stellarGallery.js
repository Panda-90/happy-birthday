import { PHOTO_GALLERY } from "../config/state.js";
import { closeFlexModal, escapeHtml, openFlexModal } from "../utils/helpers.js";
import { bindCaptionEditor, getCaptionFor, subscribeSectionCaptions } from "../utils/captionSync.js";

const STELLAR_TITLES = [
  "Partner in Crime 🤜🤛",
  "Day One 🌟",
  "Chaos Buddy 🎉",
  "Vibe Check ✨",
  "Pure Gold 🙌",
  "Legend 🔥",
  "Iconic 🥳",
  "Bestie Forever 💫",
  "Core Memory ⚡",
  "Ride or Die 🚀",
  "Unstoppable 💥",
  "Main Character 👑",
  "Golden Hour 🌅",
  "Zero Regrets 🎯",
  "Squad Goals 🤝",
  "2 AM Laughs 😂",
  "All Smiles 😊",
  "Birthday Star ⭐",
  "Forever Crew 🥂",
  "Bestie Anthem 🎵"
];

let stellarViewport;
let stellarWorld;
let stellarCanvas;
let stellarCtx;
let stellarCardModal;
let stellarTiltCard;
let stellarModalImg;
let stellarModalTitle;
let stellarDownloadLink;
let stellarFavBtn;
let stellarFavIcon;

let stars = [];
let rotX = -6;
let rotY = 0;
let zoomZ = 0;
let isDragging = false;
let lastX = 0;
let lastY = 0;
let dragDistance = 0;
let isHoverPaused = false;
let isModalOpen = false;
let favSet = new Set();
let activeCardIdx = 0;
let rafId = null;

export function initStellarStarfield() {
  if (!stellarCanvas || !stellarViewport) return;
  stellarCanvas.width = stellarViewport.clientWidth || window.innerWidth;
  stellarCanvas.height = stellarViewport.clientHeight || window.innerHeight;
  stars = Array.from({ length: 260 }, () => ({
    x: (Math.random() - 0.5) * stellarCanvas.width * 1.6,
    y: (Math.random() - 0.5) * stellarCanvas.height * 1.6,
    z: Math.random() * 900 + 100,
    r: Math.random() * 1.5 + 0.4,
    phase: Math.random() * Math.PI * 2
  }));
}

function renderStellarStarfield(time) {
  if (!stellarCtx || !stellarCanvas) return;
  const w = stellarCanvas.width;
  const h = stellarCanvas.height;
  const cx = w / 2;
  const cy = h / 2;

  stellarCtx.clearRect(0, 0, w, h);

  stars.forEach((s) => {
    s.z -= 0.35;
    if (s.z <= 40) s.z = 950;
    const scale = 320 / s.z;
    const sx = cx + s.x * scale;
    const sy = cy + s.y * scale;
    if (sx < 0 || sx > w || sy < 0 || sy > h) return;

    const alpha = (0.35 + 0.65 * Math.abs(Math.sin(time * 0.0014 + s.phase))) * Math.min(1, (950 - s.z) / 300);
    stellarCtx.fillStyle = s.phase > 5.2 ? `rgba(99, 51, 71, ${alpha * 0.65})` : `rgba(237, 178, 198, ${alpha * 0.85})`;
    stellarCtx.beginPath();
    stellarCtx.arc(sx, sy, Math.max(0.4, s.r * scale), 0, Math.PI * 2);
    stellarCtx.fill();
  });

  if (!isDragging && !isHoverPaused && !isModalOpen) {
    rotY += 0.08;
    updateStellarTransform();
  }

  rafId = requestAnimationFrame(renderStellarStarfield);
}

function updateStellarTransform() {
  if (!stellarWorld) return;
  stellarWorld.style.transform = `translateZ(${zoomZ}px) rotateX(${rotX}deg) rotateY(${rotY}deg)`;
}

function updateFavoriteUi() {
  if (!stellarFavIcon) return;
  const isFav = favSet.has(activeCardIdx);
  stellarFavIcon.setAttribute("fill", isFav ? "currentColor" : "none");
  stellarFavBtn?.classList.toggle("scale-110", isFav);
}

function getStellarPhotos() {
  return PHOTO_GALLERY.slice(14, 34);
}

function openStellarModal(idx) {
  const photos = getStellarPhotos();
  activeCardIdx = idx;
  const src = photos[idx % photos.length];
  const title = getCaptionFor("stellar_caption", idx, STELLAR_TITLES[idx % STELLAR_TITLES.length]);

  if (stellarModalImg) {
    stellarModalImg.src = src;
    stellarModalImg.alt = title;
  }
  if (stellarModalTitle) {
    stellarModalTitle.textContent = title;
  }
  if (stellarDownloadLink) {
    stellarDownloadLink.href = src;
    stellarDownloadLink.download = `bestie-memory-${idx + 1}.jpeg`;
  }
  updateFavoriteUi();
  isModalOpen = true;
  openFlexModal(stellarCardModal);
}

function closeStellarModal() {
  if (!isModalOpen) return;
  isModalOpen = false;
  if (stellarTiltCard) {
    stellarTiltCard.style.transform = "perspective(1000px) rotateX(0deg) rotateY(0deg)";
  }
  closeFlexModal(stellarCardModal);
}

export function buildStellarGallery() {
  if (!stellarWorld) return;
  stellarWorld.innerHTML = "";

  const isMobile = window.innerWidth < 640;
  const baseRadius = isMobile ? Math.min(window.innerWidth * 0.44, 175) : Math.min(window.innerWidth * 0.25, 310);
  const halfW = isMobile ? 48 : 66;
  const halfH = isMobile ? 62 : 84;

  // Nested wireframe orbital rings (inspired by CardGalaxy spheres)
  [baseRadius * 0.72, baseRadius * 1.05, baseRadius * 1.32].forEach((r, idx) => {
    const ring = document.createElement("div");
    ring.className = "stellar-ring pointer-events-none";
    ring.style.width = `${Math.round(r * 2)}px`;
    ring.style.height = `${Math.round(r * 2)}px`;
    ring.style.marginLeft = `${-Math.round(r)}px`;
    ring.style.marginTop = `${-Math.round(r)}px`;
    ring.style.transform = `rotateX(${idx === 0 ? 72 : idx === 1 ? 25 : -48}deg) rotateY(${idx * 35}deg)`;
    stellarWorld.appendChild(ring);
  });

  const stellarPhotos = getStellarPhotos();
  const numCards = stellarPhotos.length;
  const goldenRatio = (1 + Math.sqrt(5)) / 2;

  stellarPhotos.forEach((src, i) => {
    const y = 1 - (i / Math.max(1, numCards - 1)) * 2;
    const radiusAtY = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = (2 * Math.PI * i) / goldenRatio;
    const layerRadius = baseRadius * (0.78 + (i % 3) * 0.24);

    const px = Math.cos(theta) * radiusAtY * layerRadius;
    const py = y * layerRadius * 0.78;
    const pz = Math.sin(theta) * radiusAtY * layerRadius;
    const ry = (Math.atan2(px, pz) * 180) / Math.PI;

    const title = getCaptionFor("stellar_caption", i, STELLAR_TITLES[i % STELLAR_TITLES.length]);
    const card = document.createElement("div");
    card.className =
      "stellar-card w-24 sm:w-32 rounded-xl overflow-hidden bg-[#FFFAF1] border border-[rgba(37,29,43,0.14)] p-1.5 sm:p-2 shadow-[0_10px_24px_rgba(37,29,43,0.14)] select-none";
    card.setAttribute("role", "button");
    card.setAttribute("tabindex", "0");
    card.setAttribute("aria-label", `Inspect memory: ${title}`);
    card.style.transform = `translate3d(${px - halfW}px, ${py - halfH}px, ${pz}px) rotateY(${ry.toFixed(1)}deg)`;

    card.innerHTML = `
      <div class="w-full h-24 sm:h-32 rounded-lg overflow-hidden bg-[#F7F0E5] pointer-events-none">
        <img src="${src}" alt="${escapeHtml(title)}" loading="lazy" draggable="false" class="w-full h-full object-cover" />
      </div>
      <p class="text-[10px] sm:text-xs font-medium text-[#251D2B] text-center truncate mt-1.5 pointer-events-none">${escapeHtml(title)}</p>
    `;

    card.addEventListener("pointerenter", (e) => {
      if (e.pointerType === "mouse") isHoverPaused = true;
    });
    card.addEventListener("pointerleave", () => {
      isHoverPaused = false;
    });

    card.addEventListener("click", (e) => {
      if (dragDistance > 6) return;
      e.stopPropagation();
      openStellarModal(i);
    });

    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openStellarModal(i);
      }
    });

    stellarWorld.appendChild(card);
  });
}

export function initStellarGallery() {
  stellarViewport = document.getElementById("stellarViewport");
  stellarWorld = document.getElementById("stellarWorld");
  stellarCanvas = document.getElementById("stellarStarfieldCanvas");
  stellarCtx = stellarCanvas?.getContext("2d");
  stellarCardModal = document.getElementById("stellarCardModal");
  stellarTiltCard = document.getElementById("stellarTiltCard");
  stellarModalImg = document.getElementById("stellarModalImg");
  stellarModalTitle = document.getElementById("stellarModalTitle");
  stellarDownloadLink = document.getElementById("stellarDownloadLink");
  stellarFavBtn = document.getElementById("stellarFavBtn");
  stellarFavIcon = document.getElementById("stellarFavIcon");

  initStellarStarfield();
  buildStellarGallery();
  updateStellarTransform();

  if (rafId) cancelAnimationFrame(rafId);
  rafId = requestAnimationFrame(renderStellarStarfield);

  stellarViewport?.addEventListener("pointerdown", (e) => {
    isDragging = true;
    dragDistance = 0;
    lastX = e.clientX;
    lastY = e.clientY;
  });

  window.addEventListener("pointermove", (e) => {
    if (!isDragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    dragDistance += Math.hypot(dx, dy);
    lastX = e.clientX;
    lastY = e.clientY;
    rotY += dx * 0.28;
    rotX = Math.max(-45, Math.min(45, rotX - dy * 0.25));
    updateStellarTransform();
  });

  window.addEventListener("pointerup", () => {
    isDragging = false;
  });
  window.addEventListener("pointercancel", () => {
    isDragging = false;
  });

  document.getElementById("stellarZoomInBtn")?.addEventListener("click", () => {
    zoomZ = Math.min(180, zoomZ + 45);
    updateStellarTransform();
  });

  document.getElementById("stellarZoomOutBtn")?.addEventListener("click", () => {
    zoomZ = Math.max(-180, zoomZ - 45);
    updateStellarTransform();
  });

  document.getElementById("stellarResetBtn")?.addEventListener("click", () => {
    rotX = -6;
    rotY = 0;
    zoomZ = 0;
    updateStellarTransform();
  });

  document.getElementById("closeStellarModal")?.addEventListener("click", closeStellarModal);
  stellarCardModal?.addEventListener("click", (e) => {
    if (e.target === stellarCardModal) closeStellarModal();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeStellarModal();
  });

  stellarFavBtn?.addEventListener("click", () => {
    if (favSet.has(activeCardIdx)) {
      favSet.delete(activeCardIdx);
    } else {
      favSet.add(activeCardIdx);
    }
    updateFavoriteUi();
  });

  stellarTiltCard?.addEventListener("mousemove", (e) => {
    const rect = stellarTiltCard.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const rotateX = (y - rect.height / 2) / 15;
    const rotateY = (rect.width / 2 - x) / 15;
    stellarTiltCard.style.transition = "transform 0.08s ease-out";
    stellarTiltCard.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
  });

  stellarTiltCard?.addEventListener("mouseleave", () => {
    stellarTiltCard.style.transition = "transform 0.5s ease-out";
    stellarTiltCard.style.transform = "perspective(1000px) rotateX(0deg) rotateY(0deg)";
  });

  subscribeSectionCaptions("stellar_caption", () => {
    buildStellarGallery();
    if (isModalOpen && stellarModalTitle) {
      stellarModalTitle.textContent = getCaptionFor(
        "stellar_caption",
        activeCardIdx,
        STELLAR_TITLES[activeCardIdx % STELLAR_TITLES.length]
      );
    }
  });

  bindCaptionEditor({
    type: "stellar_caption",
    wrapId: "stellarCaptionEditWrap",
    openBtnId: "openStellarCaptionEditBtn",
    formId: "stellarCaptionForm",
    inputId: "stellarCaptionInput",
    cancelBtnId: "cancelStellarCaptionBtn",
    getIndex: () => activeCardIdx,
    getCurrentCaption: () =>
      getCaptionFor("stellar_caption", activeCardIdx, STELLAR_TITLES[activeCardIdx % STELLAR_TITLES.length]),
    onAfterSave: () => {
      buildStellarGallery();
      if (isModalOpen && stellarModalTitle) {
        stellarModalTitle.textContent = getCaptionFor(
          "stellar_caption",
          activeCardIdx,
          STELLAR_TITLES[activeCardIdx % STELLAR_TITLES.length]
        );
      }
    }
  });
}
