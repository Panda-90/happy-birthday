import { PHOTO_GALLERY } from "../config/state.js";

const RIBBON_SLOTS = [
  { x: 4, y: 78, rot: -4 },
  { x: 11, y: 78, rot: -2 },
  { x: 18, y: 78, rot: 0 },
  { x: 25, y: 77, rot: -3 },
  { x: 32, y: 75, rot: -8 },
  { x: 38, y: 70, rot: -18 },
  { x: 44, y: 60, rot: -36 },
  { x: 47, y: 46, rot: -68 },
  { x: 46, y: 31, rot: -115 },
  { x: 40, y: 20, rot: -165 },
  { x: 33, y: 24, rot: 145 },
  { x: 31, y: 39, rot: 95 },
  { x: 35, y: 54, rot: 48 },
  { x: 43, y: 65, rot: 22 },
  { x: 52, y: 70, rot: 6 },
  { x: 61, y: 70, rot: -4 },
  { x: 70, y: 67, rot: -9 },
  { x: 78, y: 62, rot: -13 },
  { x: 86, y: 56, rot: -16 },
  { x: 94, y: 49, rot: -18 }
];

let ribbonTrack;

export function buildRibbonCarousel() {
  if (!ribbonTrack) return;
  ribbonTrack.innerHTML = "";
  const isMobile = window.innerWidth < 640;
  const offsetX = isMobile ? 26 : 38;
  const offsetY = isMobile ? 33 : 48;

  RIBBON_SLOTS.forEach((slot, idx) => {
    const card = document.createElement("div");
    card.className = "ribbon-card";
    card.style.left = `calc(${slot.x}% - ${offsetX}px)`;
    card.style.top = `calc(${slot.y}% - ${offsetY}px)`;
    card.style.transform = `rotate(${slot.rot}deg)`;
    card.style.zIndex = 10 + idx;

    const img = document.createElement("img");
    img.src = PHOTO_GALLERY[idx % PHOTO_GALLERY.length];
    img.alt = `Memory ${idx + 1}`;
    img.loading = "lazy";
    img.onerror = function () {
      this.src = `https://placehold.co/200x240/e5e5e5/525252?text=Memory+${idx + 1}`;
    };

    card.addEventListener("mouseenter", () => {
      if (!card.classList.contains("color-active")) {
        card.style.transform = "rotate(0deg) scale(1.42) translateY(-12px)";
      }
    });
    card.addEventListener("mouseleave", () => {
      if (!card.classList.contains("color-active")) {
        card.style.transform = `rotate(${slot.rot}deg) scale(1)`;
      }
    });
    card.addEventListener("click", () => {
      const active = card.classList.toggle("color-active");
      card.style.transform = active
        ? "rotate(0deg) scale(1.38) translateY(-10px)"
        : `rotate(${slot.rot}deg) scale(1)`;
    });

    card.appendChild(img);
    ribbonTrack.appendChild(card);
  });
}

export function initRibbonCarousel() {
  ribbonTrack = document.getElementById("ribbonTrack");
  buildRibbonCarousel();

  // Touch-scrubbing across ribbon cards on mobile
  ribbonTrack?.addEventListener(
    "touchmove",
    (e) => {
      const touch = e.touches[0];
      const targetEl = document.elementFromPoint(touch.clientX, touch.clientY);
      const card = targetEl?.closest(".ribbon-card");
      if (card && !card.classList.contains("color-active")) {
        card.classList.add("color-active");
        card.style.transform = "rotate(0deg) scale(1.32) translateY(-8px)";
      }
    },
    { passive: true }
  );
}
