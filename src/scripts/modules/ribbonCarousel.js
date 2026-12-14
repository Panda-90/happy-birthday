import { PHOTO_GALLERY } from "../config/state.js";
import { bindCaptionEditor, getCaptionFor, subscribeSectionCaptions } from "../utils/captionSync.js";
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

/* ── Tilted Grid Hero (8-slice curved inside-cylinder band) ── */
const SLICES = 8;
const CAMERA = 1.6;
const MAX_WIDTH = 55;

const TILTED_CONFIG = {
  speed: 5,
  tileHeight: 58,
  aspectRatio: 4 / 3,
  gap: 6,
  axis: 50,
  curve: 80,
  fade: 12
};

function arc(bend) {
  return (CAMERA - 1 + Math.cos(bend)) / (2 * CAMERA * Math.sin(bend));
}

function measure(width, height, tile, aspect, gap, bend) {
  const h = Math.min((tile / 100) * height, ((MAX_WIDTH / 100) * width) / aspect);
  const radius = width * arc(bend);
  if (!(h > 0) || !(radius > 0)) {
    return { columns: 2, sweep: 0, unit: 0, limit: 0 };
  }
  const deg = (rad) => (rad * 180) / Math.PI;
  const unit = deg(h / radius);
  const pitch = (aspect + gap / 100) * unit;
  const limit = deg(bend) + (aspect * unit) / 2;
  const columns = Math.min(60, Math.max(2, Math.ceil((2 * limit) / pitch)));
  const round = (n) => +n.toFixed(4);
  const sweep = round((columns * pitch) / 2);
  return {
    columns,
    sweep,
    unit: round(unit),
    limit: round(Math.min(sweep, limit))
  };
}

let cylinderViewport;
let cylinderTrack;
let lightboxModal;
let lightboxImg;
let lightboxCaption;
let lightboxCounter;

let currentLayout = null;
let resizeObserver = null;
let currentLightboxIdx = 0;
let isLightboxOpen = false;
let lastOpenedAt = 0;

function getCylinderItems() {
  return Array.from({ length: 8 }, (_, idx) => ({
    img: PHOTO_GALLERY[idx % PHOTO_GALLERY.length],
    caption: getCaptionFor("cylinder_caption", idx, CYLINDER_CAPTIONS[idx])
  }));
}

function preloadGalleryImages() {
  getCylinderItems().forEach((item) => {
    const pre = new Image();
    pre.decoding = "async";
    pre.src = item.img;
    if (typeof pre.decode === "function") {
      pre.decode().catch(() => {});
    }
  });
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

function ensureStyleTag(cssText) {
  let styleEl = document.getElementById("tiltedGridHeroStyles");
  if (!styleEl) {
    styleEl = document.createElement("style");
    styleEl.id = "tiltedGridHeroStyles";
    document.head.appendChild(styleEl);
  }
  styleEl.textContent = cssText;
}

function renderTiltedGridBand(layout) {
  if (!cylinderViewport || !cylinderTrack) return;

  const { speed, tileHeight, aspectRatio, axis, curve, fade } = TILTED_CONFIG;
  const bend = (Math.min(85, Math.max(5, curve)) * Math.PI) / 180;
  const { columns, sweep, unit, limit } = layout;

  const u = (n) =>
    `calc(${+n.toFixed(4)} * min(${tileHeight}cqh, ${+(MAX_WIDTH / aspectRatio).toFixed(4)}cqw))`;

  const r = 100 * arc(bend);
  const radius = `${+r.toFixed(3)}cqw`;
  const turn = (deg) =>
    `translateZ(${radius}) rotateY(${+deg.toFixed(4)}deg) translateZ(-${radius})`;

  const hide = +(((sweep - limit) / (2 * sweep || 1)) * 100).toFixed(4);
  const orbitName = "tgh-orbit-bestie";
  const tileClass = "tgh-tile-bestie";

  const css =
    `@keyframes ${orbitName}{` +
    `from{transform:${turn(-sweep)}}to{transform:${turn(sweep)}}` +
    `0%,${hide}%,${100 - hide}%,100%{visibility:hidden}` +
    `${hide + 0.001}%,${100 - hide - 0.001}%{visibility:visible}}` +
    `@media(prefers-reduced-motion:reduce){.${tileClass}{animation-play-state:paused}}`;

  ensureStyleTag(css);

  const share = aspectRatio / SLICES;
  const duration = columns * speed;
  const mask = `linear-gradient(90deg,transparent,#000 ${fade}%,#000 ${100 - fade}%,transparent)`;

  cylinderViewport.style.containerType = "size";
  cylinderTrack.className = "absolute inset-0 transition-opacity duration-500";
  cylinderTrack.style.opacity = "1";
  cylinderTrack.style.perspective = `${+(r * CAMERA).toFixed(3)}cqw`;
  cylinderTrack.style.perspectiveOrigin = `50% ${axis}%`;
  cylinderTrack.style.maskImage = mask;
  cylinderTrack.style.webkitMaskImage = mask;
  cylinderTrack.innerHTML = "";

  const items = getCylinderItems();

  for (let t = 0; t < columns; t++) {
    const first = columns - 1 - t;
    let currentImgIdx = first % items.length;
    const item = items[currentImgIdx];

    const tileEl = document.createElement("div");
    tileEl.className = `${tileClass} absolute cursor-pointer`;
    tileEl.setAttribute("role", "button");
    tileEl.setAttribute("tabindex", "0");
    tileEl.setAttribute("aria-label", `Open memory: ${item.caption}`);
    tileEl.style.left = `calc(50% - ${u(aspectRatio / 2)})`;
    tileEl.style.top = `calc(${axis}% - ${u(0.5)})`;
    tileEl.style.width = u(aspectRatio);
    tileEl.style.height = u(1);
    tileEl.style.transformStyle = "preserve-3d";
    tileEl.style.animation = `${orbitName} ${duration}s linear ${-t * speed}s infinite`;

    const tileInner = document.createElement("div");
    tileInner.className = "tgh-tile-inner relative";

    const sliceImgs = [];

    for (let k = 0; k < SLICES; k++) {
      const slice = document.createElement("div");
      slice.className = `tgh-slice-bestie absolute top-0 overflow-hidden bg-[#101013]${k === 0
        ? " tgh-slice-first rounded-l-[var(--radius)]"
        : k === SLICES - 1
          ? " tgh-slice-last rounded-r-[var(--radius)]"
          : ""
        }`;
      slice.style.left = u((aspectRatio - share) / 2);
      slice.style.width = k === SLICES - 1 ? u(share) : `calc(${u(share)} + 1px)`;
      slice.style.height = u(1);
      slice.style.transform = turn((aspectRatio / 2 - (k + 0.5) * share) * unit);

      const img = document.createElement("img");
      img.src = item.img;
      img.alt = k === 0 ? escapeHtml(item.caption) : "";
      img.draggable = false;
      img.decoding = "async";
      img.loading = "eager";
      img.className = "absolute top-0 max-w-none object-cover";
      img.style.left = u(-k * share);
      img.style.width = u(aspectRatio);
      img.style.height = u(1);
      sliceImgs.push(img);

      slice.appendChild(img);
      tileInner.appendChild(slice);
    }

    tileEl.appendChild(tileInner);

    tileEl.addEventListener("pointerenter", (e) => {
      if (e.pointerType === "mouse") {
        cylinderTrack.classList.add("stream-paused");
      }
    });

    tileEl.addEventListener("pointerleave", (e) => {
      if (e.pointerType === "mouse") {
        cylinderTrack.classList.remove("stream-paused");
      }
    });

    tileEl.addEventListener("animationiteration", (e) => {
      const lap = Math.round(e.elapsedTime / duration);
      const nextSlot = lap * columns + first;
      const nextIdx = ((nextSlot % items.length) + items.length) % items.length;
      if (nextIdx !== currentImgIdx) {
        currentImgIdx = nextIdx;
        const nextItem = items[currentImgIdx];
        tileEl.setAttribute("aria-label", `Open memory: ${nextItem.caption}`);
        sliceImgs.forEach((imgEl, idx) => {
          imgEl.src = nextItem.img;
          if (idx === 0) imgEl.alt = escapeHtml(nextItem.caption);
        });
      }
    });

    tileEl.addEventListener("click", () => {
      openBigScreenLightbox(currentImgIdx);
    });

    tileEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openBigScreenLightbox(currentImgIdx);
      }
    });

    cylinderTrack.appendChild(tileEl);
  }
}

export function buildRibbonCarousel() {
  preloadGalleryImages();
  if (!cylinderViewport) return;

  const { tileHeight, aspectRatio, gap, curve } = TILTED_CONFIG;
  const bend = (Math.min(85, Math.max(5, curve)) * Math.PI) / 180;
  const width = cylinderViewport.clientWidth || 1200;
  const height = cylinderViewport.clientHeight || 360;
  const next = measure(width, height, tileHeight, aspectRatio, gap, bend);
  currentLayout = next;
  renderTiltedGridBand(next);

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

  if (cylinderViewport && typeof ResizeObserver !== "undefined") {
    resizeObserver?.disconnect();
    const { tileHeight, aspectRatio, gap, curve } = TILTED_CONFIG;
    const bend = (Math.min(85, Math.max(5, curve)) * Math.PI) / 180;
    resizeObserver = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      const next = measure(width, height, tileHeight, aspectRatio, gap, bend);
      if (
        currentLayout &&
        currentLayout.columns === next.columns &&
        currentLayout.sweep === next.sweep &&
        currentLayout.unit === next.unit
      ) {
        return;
      }
      currentLayout = next;
      renderTiltedGridBand(next);
    });
    resizeObserver.observe(cylinderViewport);
  }

  if (cylinderViewport && cylinderTrack && typeof IntersectionObserver !== "undefined") {
    const visibilityObserver = new IntersectionObserver(
      ([entry]) => {
        cylinderTrack.classList.toggle("offscreen-paused", !entry.isIntersecting);
      },
      { threshold: 0.01 }
    );
    visibilityObserver.observe(cylinderViewport);
  }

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

  subscribeSectionCaptions("cylinder_caption", () => {
    buildRibbonCarousel();
    if (isLightboxOpen) renderLightboxSlide();
  });

  bindCaptionEditor({
    type: "cylinder_caption",
    wrapId: "cylinderCaptionEditWrap",
    openBtnId: "openCylinderCaptionEditBtn",
    formId: "cylinderCaptionForm",
    inputId: "cylinderCaptionInput",
    cancelBtnId: "cancelCylinderCaptionBtn",
    getIndex: () => currentLightboxIdx,
    getCurrentCaption: () => getCylinderItems()[currentLightboxIdx]?.caption || "",
    onAfterSave: () => {
      buildRibbonCarousel();
      if (isLightboxOpen) renderLightboxSlide();
    }
  });
}
