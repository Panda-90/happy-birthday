import { APP_STATE, PHOTO_GALLERY } from "../config/state.js";
import { escapeHtml } from "../utils/helpers.js";

let scrapbookStage;
let scrapbookSwipeZone;
let scrapbookDots;
let pageIndicator;
let prevPageBtn;
let nextPageBtn;
let scrapbookPhotoUploader;

let currentSpreadIndex = 0;
let activeSwapTargetImg = null;
let activeSwapGalleryIdx = null;
let onPhotoSwapCallback = null;

function renderSpiralSpine() {
  let rings = "";
  for (let i = 0; i < 14; i++) {
    rings +=
      '<div class="w-5 h-2 rounded-full bg-gradient-to-r from-neutral-400 via-white to-neutral-500 shadow border border-neutral-600"></div>';
  }
  return `<div class="hidden md:flex flex-col justify-between py-4 -mx-2.5 z-30 pointer-events-none">${rings}</div>`;
}

function renderScrapbookDots() {
  if (!scrapbookDots) return;
  scrapbookDots.innerHTML = [0, 1, 2, 3]
    .map(
      (i) => `
      <button type="button" aria-label="Go to page ${i + 1}" data-page="${i}" class="min-w-[44px] min-h-[44px] flex items-center justify-center cursor-pointer">
        <span class="block rounded-full transition-all ${
          i === currentSpreadIndex ? "w-6 h-2 bg-[#e3af35]" : "w-2 h-2 bg-white/25"
        }"></span>
      </button>
    `
    )
    .join("");

  scrapbookDots.querySelectorAll("button").forEach((btn) => {
    btn.addEventListener("click", () => {
      currentSpreadIndex = Number(btn.dataset.page);
      renderScrapbookSpread();
    });
  });
}

export function renderScrapbookSpread() {
  if (!scrapbookStage) return;
  const safeName = escapeHtml(APP_STATE.recipientName);

  pageIndicator.textContent =
    currentSpreadIndex === 0
      ? "Cover (1 / 4)"
      : `Spread ${currentSpreadIndex} (${currentSpreadIndex + 1} / 4)`;

  prevPageBtn.disabled = currentSpreadIndex === 0;
  nextPageBtn.disabled = currentSpreadIndex === 3;
  renderScrapbookDots();

  if (currentSpreadIndex === 0) {
    scrapbookStage.innerHTML = `
      <div class="scrapbook-page-card mx-auto w-[min(340px,90vw)] sm:w-[360px] h-[410px] sm:h-[430px] rounded-r-2xl rounded-l-md bg-[#101013] border-2 border-white/10 p-4 sm:p-5 relative overflow-hidden shadow-2xl flex flex-col justify-between">
        <div class="absolute left-1.5 inset-y-4 flex flex-col justify-between z-30">
          ${Array(14).fill('<div class="w-3.5 sm:w-4 h-1.5 rounded-full bg-gradient-to-r from-[#52525b] via-[#e3af35] to-[#a1a1aa] shadow"></div>').join("")}
        </div>

        <div class="flex items-center justify-between pl-4">
          <span class="px-2 py-0.5 bg-[#e3af35] text-[#09090b] font-mono text-[10px] font-bold rounded rotate-[-4deg] shadow">THE BESTIE EDITION</span>
          <span class="text-2xl sm:text-3xl drop-shadow">🔥</span>
        </div>

        <div class="pl-4 my-1 flex flex-wrap items-center justify-center gap-1 z-20">
          <span class="px-2 py-0.5 bg-[#e3af35] text-[#09090b] font-black text-lg sm:text-2xl rotate-[-6deg] shadow">S</span>
          <span class="px-2 py-0.5 bg-[#1c1c21] text-[#fafafa] border border-white/10 font-editorial font-bold text-lg sm:text-2xl rotate-[4deg] shadow">c</span>
          <span class="px-2 py-0.5 bg-[#fafafa] text-[#09090b] font-black text-lg sm:text-2xl rotate-[-3deg] shadow">r</span>
          <span class="px-2 py-0.5 bg-[#e3af35] text-[#09090b] font-handwriting font-bold text-xl sm:text-3xl rotate-[5deg] shadow">a</span>
          <span class="px-2 py-0.5 bg-[#17171b] text-[#e3af35] border border-[#e3af35]/40 font-black text-lg sm:text-2xl rotate-[-4deg] shadow">p</span>
          <span class="px-2 py-0.5 bg-[#fafafa] text-[#09090b] font-editorial font-bold text-lg sm:text-2xl rotate-[3deg] shadow">b</span>
          <span class="px-2 py-0.5 bg-[#1c1c21] text-[#e3af35] border border-white/10 font-black text-lg sm:text-2xl rotate-[-5deg] shadow">o</span>
          <span class="px-2 py-0.5 bg-[#fafafa] text-[#09090b] font-black text-lg sm:text-2xl rotate-[6deg] shadow">o</span>
          <span class="px-2 py-0.5 bg-[#e3af35] text-[#09090b] font-black text-lg sm:text-2xl rotate-[-4deg] shadow">k</span>
        </div>

        <div class="relative flex-1 pl-4 flex items-center justify-center">
          <div class="w-28 sm:w-32 h-32 sm:h-36 bg-[#17171b] border border-white/10 p-1.5 shadow-lg -rotate-6 cursor-pointer swappable-photo" data-gallery-idx="16" title="Tap to replace photo">
            <img src="${PHOTO_GALLERY[16]}" alt="Scrapbook Cover Photo 1" class="w-full h-full object-cover grayscale" />
          </div>
          <div class="w-28 sm:w-32 h-32 sm:h-36 bg-[#17171b] border border-white/10 p-1.5 shadow-lg rotate-6 -ml-4 mt-6 cursor-pointer swappable-photo" data-gallery-idx="17" title="Tap to replace photo">
            <img src="${PHOTO_GALLERY[17]}" alt="Scrapbook Cover Photo 2" class="w-full h-full object-cover grayscale" />
          </div>
          <span class="absolute bottom-2 left-6 text-2xl sm:text-3xl rotate-[-12deg]">🤜🤛</span>
          <span class="absolute top-2 right-2 px-2 py-1 bg-[#e3af35] text-[#09090b] text-[10px] font-bold uppercase tracking-wider rotate-6 shadow">FOR ${safeName}</span>
        </div>

        <div class="pl-4 text-center">
          <span class="text-[#a1a1aa] font-handwriting text-lg">Swipe or tap "Next →" to open</span>
        </div>
      </div>
    `;
  } else if (currentSpreadIndex === 1) {
    scrapbookStage.innerHTML = `
      <div class="scrapbook-page-card mx-auto w-[min(350px,92vw)] md:w-full grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] bg-[#101013] text-[#fafafa] rounded-2xl overflow-hidden border-2 border-white/10 shadow-2xl">
        <div class="p-4 sm:p-6 relative flex flex-col justify-between min-h-[340px] sm:min-h-[390px]">
          <div class="flex justify-between items-center">
            <span class="text-xs font-black uppercase tracking-widest text-[#e3af35]">CORE MEMORIES</span>
            <span class="text-xl">🌟</span>
          </div>
          <div class="mx-auto w-40 sm:w-44 bg-[#17171b] p-2 pb-5 shadow-md border border-white/10 -rotate-2 cursor-pointer swappable-photo" data-gallery-idx="18" title="Tap to replace photo">
            <img src="${PHOTO_GALLERY[18]}" alt="Day One Energy" class="w-full h-36 sm:h-40 object-cover" />
            <p class="font-handwriting text-center text-lg mt-1 text-[#fafafa]">Day One Energy ✨</p>
          </div>
          <p class="font-handwriting text-lg sm:text-xl text-[#a1a1aa] text-center leading-snug">
            "From random 2 AM rants to unstoppable laughing fits—life is 100x better with you as my bestie."
          </p>
        </div>
        ${renderSpiralSpine()}
        <div class="p-4 sm:p-6 relative flex flex-col justify-between min-h-[340px] sm:min-h-[390px] border-t-2 border-dashed md:border-t-0 border-white/10">
          <div class="flex justify-between items-center">
            <span class="text-xl">⚡</span>
            <span class="px-2 py-0.5 bg-[#e3af35]/15 text-[#e3af35] border border-[#e3af35]/30 rounded text-[10px] font-black tracking-wider">UNSTOPPABLE DUO</span>
          </div>
          <div class="mx-auto w-40 sm:w-44 bg-[#17171b] p-2 pb-5 shadow-md border border-white/10 rotate-2 cursor-pointer swappable-photo" data-gallery-idx="19" title="Tap to replace photo">
            <img src="${PHOTO_GALLERY[19]}" alt="Partner in Crime" class="w-full h-36 sm:h-40 object-cover" />
            <p class="font-handwriting text-center text-lg mt-1 text-[#fafafa]">Partner in Crime 🤜🤛</p>
          </div>
          <div class="flex justify-center gap-2 text-lg">
            <span>🎉</span><span>🙌</span><span>🔥</span>
          </div>
        </div>
      </div>
    `;
  } else if (currentSpreadIndex === 2) {
    scrapbookStage.innerHTML = `
      <div class="scrapbook-page-card mx-auto w-[min(350px,92vw)] md:w-full grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] bg-[#101013] text-[#fafafa] rounded-2xl overflow-hidden border-2 border-white/10 shadow-2xl">
        <div class="p-4 sm:p-6 relative flex flex-col justify-between min-h-[340px] sm:min-h-[390px]">
          <div class="w-20 h-20 sm:w-24 sm:h-24 gingham-pattern rounded-br-3xl absolute top-0 left-0 opacity-85"></div>
          <div class="relative z-10 text-right">
            <span class="font-handwriting text-2xl font-bold text-[#e3af35]">CHAOS &amp; LAUGHS</span>
          </div>
          <div class="relative z-10 mx-auto w-40 sm:w-44 bg-[#17171b] p-2 pb-5 shadow-md border border-white/10 rotate-2 cursor-pointer swappable-photo" data-gallery-idx="0" title="Tap to replace photo">
            <img src="${PHOTO_GALLERY[0]}" alt="Chaos and Laughs" class="w-full h-36 sm:h-40 object-cover" />
            <p class="font-handwriting text-center text-lg mt-1 text-[#fafafa]">Pure Gold 🙌</p>
          </div>
          <p class="relative z-10 text-xs text-[#a1a1aa] text-center italic">Zero filter, endless inside jokes, and iconic energy every single time.</p>
        </div>
        ${renderSpiralSpine()}
        <div class="p-4 sm:p-6 relative flex flex-col justify-between min-h-[340px] sm:min-h-[390px] border-t-2 border-dashed md:border-t-0 border-white/10">
          <div class="w-20 h-20 sm:w-24 sm:h-24 gingham-pattern rounded-tl-3xl absolute bottom-0 right-0 opacity-85"></div>
          <div class="relative z-10 flex items-center gap-1 text-[#e3af35] text-lg">
            <span>★</span><span>★</span><span>★</span>
          </div>
          <div class="relative z-10 mx-auto w-40 sm:w-44 bg-[#17171b] p-2 pb-5 shadow-md border border-white/10 -rotate-2 cursor-pointer swappable-photo" data-gallery-idx="2" title="Tap to replace photo">
            <img src="${PHOTO_GALLERY[2]}" alt="Bestie Forever" class="w-full h-36 sm:h-40 object-cover" />
            <p class="font-handwriting text-center text-lg mt-1 text-[#fafafa]">Bestie Forever 💫</p>
          </div>
          <span class="relative z-10 font-handwriting text-xl text-[#e3af35] font-bold">Always got your back 🤜🤛</span>
        </div>
      </div>
    `;
  } else {
    scrapbookStage.innerHTML = `
      <div class="scrapbook-page-card mx-auto w-[min(350px,92vw)] md:w-full grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] bg-[#17171b] text-[#fafafa] rounded-2xl overflow-hidden border-2 border-white/10 shadow-2xl">
        <div class="p-4 sm:p-6 relative flex flex-col items-center justify-between min-h-[340px] sm:min-h-[390px]">
          <span class="px-3 py-1 bg-[#101013] border border-white/10 text-[#e3af35] text-[10px] font-bold tracking-widest uppercase rounded-full text-center">SOUNDTRACK OF OUR FRIENDSHIP</span>
          <div class="relative w-36 h-36 sm:w-40 sm:h-40 rounded-full bg-[#09090b] border-4 border-[#1c1c21] shadow-xl flex items-center justify-center vinyl-disc my-2">
            <div class="w-24 h-24 sm:w-28 sm:h-28 rounded-full border border-white/15 flex items-center justify-center">
              <div class="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-gradient-to-tr from-[#e3af35] to-[#b8860b] flex items-center justify-center">
                <div class="w-3.5 h-3.5 rounded-full bg-[#09090b]"></div>
              </div>
            </div>
          </div>
          <div class="px-3 py-1.5 rounded-xl bg-[#101013] shadow border border-white/10 text-center">
            <p class="text-[11px] font-bold text-[#fafafa]">♪ Starboy — Bestie Anthem</p>
          </div>
        </div>
        ${renderSpiralSpine()}
        <div class="p-4 sm:p-6 relative flex flex-col justify-between min-h-[340px] sm:min-h-[390px] border-t-2 border-dashed md:border-t-0 border-white/10">
          <div class="flex justify-between items-center">
            <span class="px-2.5 py-1 bg-[#e3af35] text-[#09090b] font-black text-xs rotate-[-4deg] shadow">HALL OF FAME</span>
            <span class="text-[#e3af35] text-xl">★</span>
          </div>
          <div class="mx-auto w-40 sm:w-44 bg-[#101013] p-2 pb-5 shadow-md border border-white/10 rotate-2 cursor-pointer swappable-photo" data-gallery-idx="4" title="Tap to replace photo">
            <img src="${PHOTO_GALLERY[4]}" alt="Happy Birthday Bestie" class="w-full h-36 sm:h-40 object-cover" />
            <p class="font-handwriting text-center text-lg mt-1 text-[#fafafa]">Happy Birthday ${safeName}!</p>
          </div>
          <div class="text-center">
            <span class="px-3 py-1 bg-[#e3af35]/15 text-[#e3af35] border border-[#e3af35]/40 font-black text-xs tracking-wider uppercase rounded shadow">BESTIES FOR LIFE 🔥</span>
          </div>
        </div>
      </div>
    `;
  }

  scrapbookStage.querySelectorAll(".swappable-photo").forEach((box) => {
    box.addEventListener("click", () => {
      activeSwapTargetImg = box.querySelector("img");
      activeSwapGalleryIdx = Number(box.dataset.galleryIdx);
      scrapbookPhotoUploader?.click();
    });
  });
}

export function initScrapbook({ onPhotoSwap } = {}) {
  onPhotoSwapCallback = onPhotoSwap || null;
  scrapbookStage = document.getElementById("scrapbookStage");
  scrapbookSwipeZone = document.getElementById("scrapbookSwipeZone");
  scrapbookDots = document.getElementById("scrapbookDots");
  pageIndicator = document.getElementById("pageIndicator");
  prevPageBtn = document.getElementById("prevPageBtn");
  nextPageBtn = document.getElementById("nextPageBtn");
  scrapbookPhotoUploader = document.getElementById("scrapbookPhotoUploader");

  scrapbookPhotoUploader?.addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (!file || !activeSwapTargetImg) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target.result;
      activeSwapTargetImg.src = dataUrl;
      if (Number.isInteger(activeSwapGalleryIdx) && activeSwapGalleryIdx >= 0 && activeSwapGalleryIdx < PHOTO_GALLERY.length) {
        PHOTO_GALLERY[activeSwapGalleryIdx] = dataUrl;
        onPhotoSwapCallback?.();
      }
      e.target.value = "";
    };
    reader.readAsDataURL(file);
  });

  prevPageBtn?.addEventListener("click", () => {
    if (currentSpreadIndex > 0) {
      currentSpreadIndex--;
      renderScrapbookSpread();
    }
  });

  nextPageBtn?.addEventListener("click", () => {
    if (currentSpreadIndex < 3) {
      currentSpreadIndex++;
      renderScrapbookSpread();
    }
  });

  let swipeStartX = 0;
  let swipeStartY = 0;
  scrapbookSwipeZone?.addEventListener(
    "touchstart",
    (e) => {
      swipeStartX = e.touches[0].clientX;
      swipeStartY = e.touches[0].clientY;
    },
    { passive: true }
  );

  scrapbookSwipeZone?.addEventListener(
    "touchend",
    (e) => {
      const dx = e.changedTouches[0].clientX - swipeStartX;
      const dy = e.changedTouches[0].clientY - swipeStartY;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
        if (dx < 0 && currentSpreadIndex < 3) {
          currentSpreadIndex++;
          renderScrapbookSpread();
        } else if (dx > 0 && currentSpreadIndex > 0) {
          currentSpreadIndex--;
          renderScrapbookSpread();
        }
      }
    },
    { passive: true }
  );

  renderScrapbookSpread();
}
