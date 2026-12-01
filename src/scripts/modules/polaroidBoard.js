import { PHOTO_GALLERY } from "../config/state.js";
import { bindModalBackdropClose, closeFlexModal, escapeHtml, openFlexModal } from "../utils/helpers.js";

const BUTTERFLIES = [
  { x: 38, y: 20, color1: "#93c5fd", color2: "#3b82f6", delay: "0s" },
  { x: 42, y: 46, color1: "#f9a8d4", color2: "#ec4899", delay: "1.4s" },
  { x: 39, y: 70, color1: "#fcd34d", color2: "#f59e0b", delay: "2.3s" }
];

let polaroidBoardArea;
let butterflyModal;
let topZIndex = 20;

function getPolaroidLayout() {
  const isMobile = window.innerWidth < 640;
  return isMobile
    ? [
        { caption: "Partner in Crime 🤜🤛", x: 5, y: 3, rot: -6, img: PHOTO_GALLERY[8] },
        { caption: "Day One 🌟", x: 54, y: 4, rot: 5, img: PHOTO_GALLERY[9] },
        { caption: "Chaos Buddy 🎉", x: 6, y: 26, rot: 4, img: PHOTO_GALLERY[10] },
        { caption: "Vibe Check ✨", x: 53, y: 27, rot: -5, img: PHOTO_GALLERY[11] },
        { caption: "Pure Gold 🙌", x: 5, y: 49, rot: -4, img: PHOTO_GALLERY[12] },
        { caption: "Legend 🔥", x: 54, y: 50, rot: 6, img: PHOTO_GALLERY[13] },
        { caption: "Iconic 🥳", x: 6, y: 71, rot: 5, img: PHOTO_GALLERY[14] },
        { caption: "Bestie Forever 💫", x: 53, y: 72, rot: -4, img: PHOTO_GALLERY[15] }
      ]
    : [
        { caption: "Partner in Crime 🤜🤛", x: 9, y: 10, rot: -7, img: PHOTO_GALLERY[8] },
        { caption: "Day One 🌟", x: 31, y: 8, rot: 4, img: PHOTO_GALLERY[9] },
        { caption: "Chaos Buddy 🎉", x: 53, y: 10, rot: -5, img: PHOTO_GALLERY[10] },
        { caption: "Vibe Check ✨", x: 75, y: 12, rot: 6, img: PHOTO_GALLERY[11] },
        { caption: "Pure Gold 🙌", x: 8, y: 52, rot: 5, img: PHOTO_GALLERY[12] },
        { caption: "Legend 🔥", x: 28, y: 55, rot: -6, img: PHOTO_GALLERY[13] },
        { caption: "Iconic 🥳", x: 50, y: 52, rot: 4, img: PHOTO_GALLERY[14] },
        { caption: "Bestie Forever 💫", x: 73, y: 51, rot: -5, img: PHOTO_GALLERY[15] }
      ];
}

export function buildPolaroidBoard() {
  if (!polaroidBoardArea) return;
  polaroidBoardArea.innerHTML = "";
  const polaroids = getPolaroidLayout();

  polaroids.forEach((item, index) => {
    const card = document.createElement("div");
    card.className = "polaroid-draggable";
    card.style.left = `${item.x}%`;
    card.style.top = `${item.y}%`;
    card.style.transform = `rotate(${item.rot}deg)`;
    card.style.zIndex = 10 + index;

    card.innerHTML = `
      <span class="absolute -top-2.5 -right-2.5 text-base sm:text-lg drop-shadow pointer-events-none">⚡</span>
      <div class="w-full aspect-[4/4.1] overflow-hidden rounded-[3px] bg-neutral-100 pointer-events-none">
        <img src="${item.img}" alt="${escapeHtml(item.caption)}" class="w-full h-full object-cover" onerror="this.src='https://placehold.co/300x320/fde68a/78350f?text=Bestie+Memory'" />
      </div>
      <p class="font-handwriting text-center text-base sm:text-xl text-neutral-800 mt-1 leading-none pointer-events-none">${escapeHtml(item.caption)}</p>
    `;

    let isDragging = false;
    let startX = 0;
    let startY = 0;
    let origLeft = 0;
    let origTop = 0;

    card.addEventListener("pointerdown", (e) => {
      isDragging = true;
      topZIndex++;
      card.style.zIndex = topZIndex;
      card.setPointerCapture(e.pointerId);
      startX = e.clientX;
      startY = e.clientY;
      origLeft = card.offsetLeft;
      origTop = card.offsetTop;
      card.style.transform = "rotate(0deg) scale(1.06)";
    });

    card.addEventListener("pointermove", (e) => {
      if (!isDragging) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      const maxLeft = polaroidBoardArea.clientWidth - card.offsetWidth;
      const maxTop = polaroidBoardArea.clientHeight - card.offsetHeight;
      const nextLeft = Math.max(0, Math.min(maxLeft, origLeft + dx));
      const nextTop = Math.max(0, Math.min(maxTop, origTop + dy));
      card.style.left = `${nextLeft}px`;
      card.style.top = `${nextTop}px`;
    });

    const endDrag = (e) => {
      if (!isDragging) return;
      isDragging = false;
      if (card.hasPointerCapture(e.pointerId)) {
        card.releasePointerCapture(e.pointerId);
      }
      card.style.transform = `rotate(${item.rot}deg) scale(1)`;
    };

    card.addEventListener("pointerup", endDrag);
    card.addEventListener("pointercancel", endDrag);

    polaroidBoardArea.appendChild(card);
  });

  BUTTERFLIES.forEach((b) => {
    const btn = document.createElement("button");
    btn.className = "butterfly-btn focus:outline-none";
    btn.style.left = `${b.x}%`;
    btn.style.top = `${b.y}%`;
    btn.style.animationDelay = b.delay;
    btn.setAttribute("aria-label", "Catch butterfly for secret message");

    btn.innerHTML = `
      <svg width="46" height="40" viewBox="0 0 64 56" fill="none">
        <g class="wing-l">
          <path d="M31 28 C18 8, 2 10, 6 26 C8 34, 20 33, 31 30 Z" fill="${b.color1}" stroke="${b.color2}" stroke-width="1.5"/>
          <path d="M31 30 C18 33, 8 44, 16 50 C23 54, 29 42, 31 32 Z" fill="${b.color2}" opacity="0.9"/>
        </g>
        <g class="wing-r">
          <path d="M33 28 C46 8, 62 10, 58 26 C56 34, 44 33, 33 30 Z" fill="${b.color1}" stroke="${b.color2}" stroke-width="1.5"/>
          <path d="M33 30 C46 33, 56 44, 48 50 C41 54, 35 42, 33 32 Z" fill="${b.color2}" opacity="0.9"/>
        </g>
        <rect x="30.5" y="18" width="3" height="22" rx="1.5" fill="#1f2937"/>
      </svg>
    `;

    btn.addEventListener("click", () => openFlexModal(butterflyModal));
    polaroidBoardArea.appendChild(btn);
  });
}

export function initPolaroidBoard() {
  polaroidBoardArea = document.getElementById("polaroidBoardArea");
  butterflyModal = document.getElementById("butterflyModal");

  buildPolaroidBoard();
  document.getElementById("resetBoardBtn")?.addEventListener("click", buildPolaroidBoard);
  document.getElementById("closeButterflyModal")?.addEventListener("click", () => closeFlexModal(butterflyModal));
  bindModalBackdropClose(butterflyModal);
}
