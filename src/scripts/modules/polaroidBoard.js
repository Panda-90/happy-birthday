import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { getAuth, signInAnonymously, signInWithCustomToken } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import { getFirestore, collection, addDoc, onSnapshot } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

import { ALLOW_CAPTION_EDIT, PHOTO_GALLERY } from "../config/state.js";
import { bindModalBackdropClose, closeFlexModal, escapeHtml, openFlexModal } from "../utils/helpers.js";
import { destroyWishShader, mountWishShader } from "./atcShaderSection.js";

const WISH_STORAGE_KEY = "bestie_wish_wall_butterflies_v1";
const CAPTION_STORAGE_KEY = "bestie_wish_wall_captions_v1";
const appId = typeof window.__app_id !== "undefined" ? window.__app_id : "birthday-bestie-guestbook";

let wishDb = null;
let wishAuth = null;
let wishUser = null;
let cloudButterflies = [];
let cloudCaptions = {};
let hasCloudSnapshot = false;
let jsonBinPoller = 0;
let pinnedButterflyId = null;

const PRESET_BUTTERFLIES = [];

let polaroidBoardArea;
let customWishModal;
let wishWallLightbox;
let wishWallShaderCanvas;
let wishWallLightboxFallbackImg;
let wishWallLightboxCaption;
let wishWallLightboxCounter;

let topZIndex = 20;
let pinnedButterflyNode = null;
let currentLightboxIndex = 0;
let isWishLightboxOpen = false;

function loadCustomWishes() {
  try {
    const raw = window.localStorage.getItem(WISH_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((w) => w && typeof w.message === "string") : [];
  } catch {
    return [];
  }
}

function saveCustomWishes(wishes) {
  try {
    window.localStorage.setItem(WISH_STORAGE_KEY, JSON.stringify(wishes));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

function loadCustomCaptions() {
  try {
    const raw = window.localStorage.getItem(CAPTION_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function saveCustomCaptions(captions) {
  try {
    window.localStorage.setItem(CAPTION_STORAGE_KEY, JSON.stringify(captions));
  } catch {
    // Ignore storage errors
  }
}

function getEffectiveCaption(idx, defaultCaption) {
  const local = loadCustomCaptions();
  return cloudCaptions[idx] || local[idx] || defaultCaption;
}

function getPolaroidLayout() {
  const isMobile = window.innerWidth < 640;
  const base = isMobile
    ? [
      { caption: "Partner in Crime 🤜🤛", x: 10, y: 2, rot: -6, img: PHOTO_GALLERY[20] },
      { caption: "Day One 🌟", x: 57, y: 3, rot: 5, img: PHOTO_GALLERY[21] },
      { caption: "Chaos Buddy 🎉", x: 10, y: 23, rot: 4, img: PHOTO_GALLERY[22] },
      { caption: "Vibe Check ✨", x: 57, y: 24, rot: -5, img: PHOTO_GALLERY[23] },
      { caption: "Pure Gold 🙌", x: 10, y: 44, rot: -4, img: PHOTO_GALLERY[24] },
      { caption: "Legend 🔥", x: 57, y: 45, rot: 6, img: PHOTO_GALLERY[25] },
      { caption: "Iconic 🥳", x: 10, y: 65, rot: 5, img: PHOTO_GALLERY[26] },
      { caption: "Bestie Forever 💫", x: 57, y: 66, rot: -4, img: PHOTO_GALLERY[27] }
    ]
    : [
      { caption: "Partner in Crime 🤜🤛", x: 8, y: 6, rot: -7, img: PHOTO_GALLERY[20] },
      { caption: "Day One 🌟", x: 31, y: 5, rot: 4, img: PHOTO_GALLERY[21] },
      { caption: "Chaos Buddy 🎉", x: 54, y: 7, rot: -5, img: PHOTO_GALLERY[22] },
      { caption: "Vibe Check ✨", x: 76, y: 6, rot: 6, img: PHOTO_GALLERY[23] },
      { caption: "Pure Gold 🙌", x: 8, y: 48, rot: 5, img: PHOTO_GALLERY[24] },
      { caption: "Legend 🔥", x: 31, y: 50, rot: -6, img: PHOTO_GALLERY[25] },
      { caption: "Iconic 🥳", x: 54, y: 48, rot: 4, img: PHOTO_GALLERY[26] },
      { caption: "Bestie Forever 💫", x: 76, y: 49, rot: -5, img: PHOTO_GALLERY[27] }
    ];

  return base.map((item, idx) => ({
    ...item,
    caption: getEffectiveCaption(idx, item.caption)
  }));
}

function renderWishWallLightboxSlide() {
  const items = getPolaroidLayout();
  const safeIdx = ((currentLightboxIndex % items.length) + items.length) % items.length;
  currentLightboxIndex = safeIdx;
  const item = items[safeIdx];

  if (wishWallLightboxCounter) {
    wishWallLightboxCounter.textContent = `${safeIdx + 1} / ${items.length}`;
  }
  if (wishWallLightboxCaption) {
    wishWallLightboxCaption.textContent = item.caption;
  }

  mountWishShader({
    canvas: wishWallShaderCanvas,
    fallbackImg: wishWallLightboxFallbackImg,
    imageSrc: item.img
  });
}

function openWishWallLightbox(index) {
  currentLightboxIndex = index;
  isWishLightboxOpen = true;
  openFlexModal(wishWallLightbox);
  renderWishWallLightboxSlide();
}

function closeWishWallLightboxModal() {
  if (!isWishLightboxOpen) return;
  isWishLightboxOpen = false;
  destroyWishShader();
  closeFlexModal(wishWallLightbox);
}

function stepWishWallLightbox(delta) {
  currentLightboxIndex += delta;
  renderWishWallLightboxSlide();
}

function clampNum(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function getMinButterflyDistance(candidate, placed) {
  let minD = Infinity;
  for (const p of placed) {
    const d = Math.hypot((candidate.x - p.x) * 0.9, candidate.y - p.y);
    if (d < minD) minD = d;
  }
  return minD;
}

function resolveButterflyPositions(butterflies) {
  const MIN_DIST = 14;
  const placed = [];

  return butterflies.map((b) => {
    const baseX = clampNum(Number(b.x) || 50, 8, 86);
    const baseY = clampNum(Number(b.y) || 50, 10, 82);

    if (placed.length === 0 || getMinButterflyDistance({ x: baseX, y: baseY }, placed) >= MIN_DIST) {
      placed.push({ x: baseX, y: baseY });
      return { ...b, x: baseX, y: baseY };
    }

    let best = { x: baseX, y: baseY };
    let bestMinD = getMinButterflyDistance(best, placed);

    // Search outward in a spiral for the nearest non-overlapping spot
    for (let radius = 6; radius <= 70; radius += 5) {
      let foundSpot = false;
      for (let angle = 0; angle < Math.PI * 2; angle += Math.PI / 6) {
        const cx = clampNum(Math.round(baseX + Math.cos(angle) * radius), 8, 86);
        const cy = clampNum(Math.round(baseY + Math.sin(angle) * radius), 10, 82);
        const minD = getMinButterflyDistance({ x: cx, y: cy }, placed);
        if (minD >= MIN_DIST) {
          best = { x: cx, y: cy };
          bestMinD = minD;
          foundSpot = true;
          break;
        }
        if (minD > bestMinD) {
          bestMinD = minD;
          best = { x: cx, y: cy };
        }
      }
      if (foundSpot) break;
    }

    placed.push(best);
    return { ...b, x: best.x, y: best.y };
  });
}

function pickFreeButterflyPosition(existingList) {
  const MIN_DIST = 14;
  let best = {
    x: Math.round(12 + Math.random() * 70),
    y: Math.round(14 + Math.random() * 62)
  };
  let bestMinD = getMinButterflyDistance(best, existingList);

  for (let attempt = 0; attempt < 40; attempt++) {
    const candidate = {
      x: Math.round(10 + Math.random() * 74),
      y: Math.round(12 + Math.random() * 66)
    };
    const minD = getMinButterflyDistance(candidate, existingList);
    if (minD >= MIN_DIST) return candidate;
    if (minD > bestMinD) {
      bestMinD = minD;
      best = candidate;
    }
  }
  return best;
}

function clampButterflyTooltip(node) {
  if (!node || !polaroidBoardArea) return;
  const tooltip = node.querySelector(".butterfly-tooltip");
  if (!tooltip) return;

  tooltip.style.translate = "0px 0px";
  const tipRect = tooltip.getBoundingClientRect();
  const boardRect = polaroidBoardArea.getBoundingClientRect();

  const minLeft = Math.max(12, boardRect.left + 12);
  const maxRight = Math.min(window.innerWidth - 12, boardRect.right - 12);
  const minTop = Math.max(8, boardRect.top + 8);
  const maxBottom = Math.min(window.innerHeight - 12, boardRect.bottom - 8);

  let dx = 0;
  let dy = 0;

  if (tipRect.left < minLeft) {
    dx = minLeft - tipRect.left;
  } else if (tipRect.right > maxRight) {
    dx = maxRight - tipRect.right;
  }

  if (tipRect.top < minTop) {
    dy = minTop - tipRect.top;
  } else if (tipRect.bottom > maxBottom) {
    dy = maxBottom - tipRect.bottom;
  }

  tooltip.style.translate = `${Math.round(dx)}px ${Math.round(dy)}px`;
}

function closeAllButterflyTooltips() {
  if (!polaroidBoardArea) return;
  polaroidBoardArea.querySelectorAll(".butterfly-node.is-open").forEach((node) => {
    node.classList.remove("is-open");
  });
  pinnedButterflyNode = null;
}

function createButterflyNode(b) {
  const node = document.createElement("div");
  node.className = "butterfly-node";
  node.style.left = `${b.x}%`;
  node.style.top = `${b.y}%`;
  node.style.animationDelay = b.delay || "0s";

  const verticalPos = b.y < 32 ? "top-full mt-2" : "bottom-full mb-2";
  const horizontalPos =
    b.x < 30
      ? "left-0"
      : b.x > 70
        ? "right-0"
        : "left-[-88px]";

  const senderLabel = b.sender?.trim() ? escapeHtml(b.sender.trim()) : "Birthday Wish";

  node.innerHTML = `
    <button type="button" class="butterfly-btn focus:outline-none" aria-label="View wish from ${senderLabel}">
      <svg width="46" height="40" viewBox="0 0 64 56" fill="none">
        <g class="wing-l">
          <path d="M31 28 C18 8, 2 10, 6 26 C8 34, 20 33, 31 30 Z" fill="${b.color1}" stroke="${b.color2}" stroke-width="1.5"/>
          <path d="M31 30 C18 33, 8 44, 16 50 C23 54, 29 42, 31 32 Z" fill="${b.color2}" opacity="0.9"/>
        </g>
        <g class="wing-r">
          <path d="M33 28 C46 8, 62 10, 58 26 C56 34, 44 33, 33 30 Z" fill="${b.color1}" stroke="${b.color2}" stroke-width="1.5"/>
          <path d="M33 30 C46 33, 56 44, 48 50 C41 54, 35 42, 33 32 Z" fill="${b.color2}" opacity="0.9"/>
        </g>
        <rect x="30.5" y="18" width="3" height="22" rx="1.5" fill="#fafafa"/>
      </svg>
    </button>
    <div class="butterfly-tooltip ${verticalPos} ${horizontalPos}" role="tooltip">
      <div class="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#633347] mb-1">
        <span>🦋</span>
        <span class="truncate">${senderLabel}</span>
      </div>
      <p class="text-xs leading-relaxed text-[#251D2B]">${escapeHtml(b.message)}</p>
    </div>
  `;

  node.dataset.wishId = b.clientId || b.id || "";

  const btn = node.querySelector(".butterfly-btn");

  node.addEventListener("pointerenter", (e) => {
    if (e.pointerType !== "mouse") return;
    if (pinnedButterflyNode && pinnedButterflyNode !== node) {
      pinnedButterflyNode.classList.remove("is-open");
      pinnedButterflyNode = null;
    }
    node.classList.add("is-open");
    clampButterflyTooltip(node);
  });

  node.addEventListener("pointerleave", (e) => {
    if (e.pointerType !== "mouse") return;
    if (pinnedButterflyNode !== node) {
      node.classList.remove("is-open");
    }
  });

  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (pinnedButterflyNode === node) {
      node.classList.remove("is-open");
      pinnedButterflyNode = null;
      pinnedButterflyId = null;
      return;
    }
    closeAllButterflyTooltips();
    node.classList.add("is-open");
    clampButterflyTooltip(node);
    pinnedButterflyNode = node;
    pinnedButterflyId = node.dataset.wishId || null;
  });

  return node;
}

export function buildPolaroidBoard() {
  if (!polaroidBoardArea) return;
  polaroidBoardArea.innerHTML = "";
  pinnedButterflyNode = null;
  const polaroids = getPolaroidLayout();

  polaroids.forEach((item, index) => {
    const card = document.createElement("div");
    card.className = "polaroid-draggable";
    card.setAttribute("tabindex", "0");
    card.setAttribute("aria-label", `View ${item.caption} in full screen`);
    card.style.left = `${item.x}%`;
    card.style.top = `${item.y}%`;
    card.style.transform = `rotate(${item.rot}deg)`;
    card.style.zIndex = 10 + index;

    card.innerHTML = `
      <div class="relative w-full aspect-[4/4.1] overflow-hidden rounded-[3px] bg-[#EFD9DC] pointer-events-none">
        <img src="${item.img}" alt="${escapeHtml(item.caption)}" class="w-full h-full object-cover" onerror="this.src='https://placehold.co/300x320/EFD9DC/633347?text=Bestie+Memory'" />
      </div>
      <p class="font-handwriting text-center text-base sm:text-xl text-[#251D2B] mt-1 leading-none pointer-events-none">${escapeHtml(item.caption)}</p>
    `;

    let isPointerDown = false;
    let isDragging = false;
    let maxPointerMove = 0;
    let startX = 0;
    let startY = 0;
    let origLeft = 0;
    let origTop = 0;

    card.addEventListener("pointerdown", (e) => {
      closeAllButterflyTooltips();
      isPointerDown = true;
      isDragging = false;
      maxPointerMove = 0;
      topZIndex++;
      card.style.zIndex = topZIndex;
      card.setPointerCapture(e.pointerId);
      startX = e.clientX;
      startY = e.clientY;
      origLeft = card.offsetLeft;
      origTop = card.offsetTop;
    });

    card.addEventListener("pointermove", (e) => {
      if (!isPointerDown) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      maxPointerMove = Math.max(maxPointerMove, Math.hypot(dx, dy));

      if (!isDragging && maxPointerMove >= 6) {
        isDragging = true;
        card.style.transform = "rotate(0deg) scale(1.06)";
      }

      if (!isDragging) return;
      const maxLeft = polaroidBoardArea.clientWidth - card.offsetWidth;
      const maxTop = polaroidBoardArea.clientHeight - card.offsetHeight;
      const nextLeft = Math.max(0, Math.min(maxLeft, origLeft + dx));
      const nextTop = Math.max(0, Math.min(maxTop, origTop + dy));
      card.style.left = `${nextLeft}px`;
      card.style.top = `${nextTop}px`;
    });

    const endInteraction = (e) => {
      if (!isPointerDown) return;
      const moved = maxPointerMove;
      const wasCancelled = e.type === "pointercancel";
      isPointerDown = false;
      isDragging = false;
      if (card.hasPointerCapture(e.pointerId)) {
        card.releasePointerCapture(e.pointerId);
      }
      card.style.transform = `rotate(${item.rot}deg) scale(1)`;

      if (!wasCancelled && moved < 6) {
        openWishWallLightbox(index);
      }
    };

    card.addEventListener("pointerup", endInteraction);
    card.addEventListener("pointercancel", endInteraction);
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openWishWallLightbox(index);
      }
    });

    polaroidBoardArea.appendChild(card);
  });

  const existingIds = new Set();
  const mergedCustom = [...cloudButterflies, ...loadCustomWishes()].filter((b) => {
    if (!b || !b.message || existingIds.has(b.id)) return false;
    existingIds.add(b.id);
    return true;
  });

  const allButterflies = resolveButterflyPositions([...PRESET_BUTTERFLIES, ...mergedCustom]);
  allButterflies.forEach((b) => {
    polaroidBoardArea.appendChild(createButterflyNode(b));
  });
}

function showWishSyncToast(text, isError = false) {
  if (!polaroidBoardArea) return;
  let toast = document.getElementById("wishSyncToast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "wishSyncToast";
    toast.className =
      "fixed top-4 left-1/2 -translate-x-1/2 z-[120] px-4 py-2 rounded-full text-xs font-semibold shadow-lg pointer-events-none transition-opacity duration-300";
    document.body.appendChild(toast);
  }
  toast.textContent = text;
  toast.style.background = isError ? "#9E2A3B" : "#633347";
  toast.style.color = "#FFFAF1";
  toast.style.opacity = "1";
  window.clearTimeout(toast._hideTimer);
  toast._hideTimer = window.setTimeout(() => {
    toast.style.opacity = "0";
  }, isError ? 6000 : 2800);
}

function getMergedCustomButterflies() {
  const source = hasCloudSnapshot ? cloudButterflies : [...cloudButterflies, ...loadCustomWishes()];
  const existingIds = new Set();
  return source.filter((b) => {
    const key = b?.clientId || b?.id;
    if (!b || !b.message || !key || existingIds.has(key)) return false;
    existingIds.add(key);
    return true;
  });
}

function renderCustomButterfliesOnly() {
  if (!polaroidBoardArea) return;
  polaroidBoardArea.querySelectorAll(".butterfly-node").forEach((el) => el.remove());
  pinnedButterflyNode = null;
  const resolved = resolveButterflyPositions([...PRESET_BUTTERFLIES, ...getMergedCustomButterflies()]);
  resolved.forEach((b) => {
    const node = createButterflyNode(b);
    polaroidBoardArea.appendChild(node);
    if (pinnedButterflyId && node.dataset.wishId === pinnedButterflyId) {
      node.classList.add("is-open");
      clampButterflyTooltip(node);
      pinnedButterflyNode = node;
    }
  });
}

async function initWishWallCloudSync() {
  // Option 1: Firebase Firestore (real-time live sync across all devices)
  if (typeof window.__firebase_config !== "undefined" && window.__firebase_config) {
    try {
      const firebaseConfig =
        typeof window.__firebase_config === "string"
          ? JSON.parse(window.__firebase_config)
          : window.__firebase_config;
      const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
      wishAuth = getAuth(app);
      wishDb = getFirestore(app);

      // Listen immediately (rules allow public read)
      const col = collection(wishDb, "wishes");
      onSnapshot(
        col,
        (snapshot) => {
          const list = [];
          const latestCaptions = {};
          const latestTimestamps = {};

          snapshot.forEach((docSnap) => {
            const d = docSnap.data();
            if (d && d.type === "butterfly" && d.message) {
              list.push({ ...d, id: docSnap.id });
            } else if (
              d &&
              d.type === "polaroid_caption" &&
              typeof d.cardIndex === "number" &&
              typeof d.caption === "string"
            ) {
              const ts = d.timestamp || 0;
              if (ts >= (latestTimestamps[d.cardIndex] || 0)) {
                latestTimestamps[d.cardIndex] = ts;
                latestCaptions[d.cardIndex] = d.caption;
              }
            }
          });
          hasCloudSnapshot = true;
          cloudButterflies = list;
          cloudCaptions = latestCaptions;
          saveCustomWishes(list);
          saveCustomCaptions(latestCaptions);
          buildPolaroidBoard();
          if (isWishLightboxOpen) {
            renderWishWallLightboxSlide();
          }
        },
        (err) => {
          console.error("Wish Wall Firestore snapshot error:", err);
          showWishSyncToast(`Sync read failed: ${err?.code || err?.message || "check Firestore rules"}`, true);
        }
      );

      if (typeof window.__initial_auth_token !== "undefined" && window.__initial_auth_token) {
        const cred = await signInWithCustomToken(wishAuth, window.__initial_auth_token);
        wishUser = cred.user;
      } else {
        wishUser = wishAuth.currentUser || (await signInAnonymously(wishAuth)).user;
      }
      return;
    } catch (err) {
      console.error("Wish Wall Firebase sync skipped:", err);
      showWishSyncToast(`Auth failed: ${err?.code || err?.message || "enable Anonymous Auth"}`, true);
    }
  }

  // Option 2: JSONBin.io (pure hosted JSON sync without backend server)
  const jb = window.__jsonbin_config;
  if (jb && jb.binId && jb.accessKey) {
    const fetchJsonBin = async () => {
      try {
        const res = await fetch(`https://api.jsonbin.io/v3/b/${jb.binId}/latest`, {
          headers: { "X-Access-Key": jb.accessKey }
        });
        if (!res.ok) return;
        const json = await res.json();
        const list = Array.isArray(json?.record?.butterflies) ? json.record.butterflies : [];
        cloudButterflies = list;
        saveCustomWishes(list);
        renderCustomButterfliesOnly();
      } catch (err) {
        console.error("JSONBin fetch error:", err);
      }
    };

    await fetchJsonBin();
    window.clearInterval(jsonBinPoller);
    jsonBinPoller = window.setInterval(fetchJsonBin, 8000);
  }
}

async function saveCaptionToCloud(cardIndex, caption) {
  const updated = { ...loadCustomCaptions(), ...cloudCaptions, [cardIndex]: caption };
  cloudCaptions = updated;
  saveCustomCaptions(updated);
  buildPolaroidBoard();
  if (isWishLightboxOpen) {
    renderWishWallLightboxSlide();
  }

  if (wishDb) {
    try {
      if (!wishUser && wishAuth) {
        wishUser = wishAuth.currentUser || (await signInAnonymously(wishAuth)).user;
      }
      const col = collection(wishDb, "wishes");
      await addDoc(col, {
        type: "polaroid_caption",
        cardIndex,
        caption,
        timestamp: Date.now()
      });
      showWishSyncToast("Caption updated for all devices ✨");
    } catch (err) {
      console.error("Could not sync caption to Firestore:", err);
      showWishSyncToast(`Caption save failed: ${err?.code || err?.message || "check Firestore rules"}`, true);
    }
  }
}

async function saveWishToCloud(newButterfly) {
  if (wishDb) {
    try {
      if (!wishUser && wishAuth) {
        wishUser = wishAuth.currentUser || (await signInAnonymously(wishAuth)).user;
      }
      const col = collection(wishDb, "wishes");
      await addDoc(col, {
        ...newButterfly,
        clientId: newButterfly.id,
        type: "butterfly",
        timestamp: newButterfly.createdAt || Date.now()
      });
      showWishSyncToast("Butterfly wish synced live to all devices 🦋");
      return;
    } catch (err) {
      console.error("Could not save Wish Wall butterfly to Firestore:", err);
      showWishSyncToast(`Cloud save failed: ${err?.code || err?.message || "check Firestore rules"}`, true);
    }
  }

  const jb = window.__jsonbin_config;
  if (jb && jb.binId && jb.accessKey) {
    try {
      const next = [...cloudButterflies, newButterfly];
      cloudButterflies = next;
      await fetch(`https://api.jsonbin.io/v3/b/${jb.binId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "X-Access-Key": jb.accessKey
        },
        body: JSON.stringify({ butterflies: next })
      });
    } catch (err) {
      console.error("Could not save Wish Wall butterfly to JSONBin:", err);
    }
  }
}

export function initPolaroidBoard() {
  polaroidBoardArea = document.getElementById("polaroidBoardArea");
  customWishModal = document.getElementById("customWishModal");
  wishWallLightbox = document.getElementById("wishWallLightbox");
  wishWallShaderCanvas = document.getElementById("wishWallShaderCanvas");
  wishWallLightboxFallbackImg = document.getElementById("wishWallLightboxFallbackImg");
  wishWallLightboxCaption = document.getElementById("wishWallLightboxCaption");
  wishWallLightboxCounter = document.getElementById("wishWallLightboxCounter");

  buildPolaroidBoard();
  initWishWallCloudSync();

  polaroidBoardArea?.addEventListener("click", (e) => {
    if (!e.target.closest(".butterfly-node")) {
      closeAllButterflyTooltips();
    }
  });

  document.getElementById("closeWishWallLightbox")?.addEventListener("click", closeWishWallLightboxModal);
  document.getElementById("prevWishWallLightbox")?.addEventListener("click", (e) => {
    e.stopPropagation();
    stepWishWallLightbox(-1);
  });
  document.getElementById("nextWishWallLightbox")?.addEventListener("click", (e) => {
    e.stopPropagation();
    stepWishWallLightbox(1);
  });

  // Editable Polaroid Captions (controlled by ALLOW_CAPTION_EDIT in state.js)
  const captionEditWrap = document.getElementById("wishWallCaptionEditWrap");
  const openCaptionEditBtn = document.getElementById("openCaptionEditBtn");
  const captionForm = document.getElementById("wishWallCaptionForm");
  const captionInput = document.getElementById("wishWallCaptionInput");
  const cancelCaptionBtn = document.getElementById("cancelWishWallCaptionBtn");

  if (captionEditWrap) {
    captionEditWrap.classList.toggle("hidden", !ALLOW_CAPTION_EDIT);
  }

  openCaptionEditBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    const items = getPolaroidLayout();
    const safeIdx = ((currentLightboxIndex % items.length) + items.length) % items.length;
    if (captionInput) captionInput.value = items[safeIdx]?.caption || "";
    openCaptionEditBtn.classList.add("hidden");
    captionForm?.classList.remove("hidden");
    setTimeout(() => captionInput?.focus(), 40);
  });

  cancelCaptionBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    captionForm?.classList.add("hidden");
    openCaptionEditBtn?.classList.remove("hidden");
  });

  captionForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const nextCaption = captionInput?.value.trim();
    if (!nextCaption) return;
    const items = getPolaroidLayout();
    const safeIdx = ((currentLightboxIndex % items.length) + items.length) % items.length;
    captionForm.classList.add("hidden");
    openCaptionEditBtn?.classList.remove("hidden");
    await saveCaptionToCloud(safeIdx, nextCaption);
  });

  wishWallLightbox?.addEventListener("click", (e) => {
    if (e.target === wishWallLightbox || e.target.id === "wishWallLightboxStage") {
      closeWishWallLightboxModal();
    }
  });

  let lbSwipeStartX = 0;
  let lbSwipeStartY = 0;
  wishWallLightbox?.addEventListener(
    "touchstart",
    (e) => {
      lbSwipeStartX = e.touches[0].clientX;
      lbSwipeStartY = e.touches[0].clientY;
    },
    { passive: true }
  );

  wishWallLightbox?.addEventListener(
    "touchend",
    (e) => {
      if (!isWishLightboxOpen) return;
      const dx = e.changedTouches[0].clientX - lbSwipeStartX;
      const dy = e.changedTouches[0].clientY - lbSwipeStartY;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
        stepWishWallLightbox(dx < 0 ? 1 : -1);
      }
    },
    { passive: true }
  );

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeAllButterflyTooltips();
      closeWishWallLightboxModal();
    }
    if (!isWishLightboxOpen) return;
    if (e.key === "ArrowLeft") stepWishWallLightbox(-1);
    if (e.key === "ArrowRight") stepWishWallLightbox(1);
  });

  const wishSenderInput = document.getElementById("wishSenderInput");
  const wishMessageInput = document.getElementById("wishMessageInput");

  document.getElementById("openCustomWishBtn")?.addEventListener("click", () => {
    closeAllButterflyTooltips();
    openFlexModal(customWishModal);
    setTimeout(() => wishMessageInput?.focus(), 60);
  });

  document.getElementById("closeCustomWishModal")?.addEventListener("click", () => closeFlexModal(customWishModal));
  document.getElementById("cancelCustomWishBtn")?.addEventListener("click", () => closeFlexModal(customWishModal));
  bindModalBackdropClose(customWishModal);

  document.getElementById("customWishForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const message = wishMessageInput?.value.trim();
    if (!message) return;

    const sender = wishSenderInput?.value.trim() || "Bestie";
    const clientId = `custom-${Date.now()}`;
    const existing = loadCustomWishes();
    const pos = pickFreeButterflyPosition([...PRESET_BUTTERFLIES, ...getMergedCustomButterflies(), ...existing]);
    const newButterfly = {
      id: clientId,
      clientId,
      x: pos.x,
      y: pos.y,
      color1: "#EDB2C6",
      color2: "#633347",
      delay: `${(Math.random() * 2.5).toFixed(2)}s`,
      sender,
      message,
      createdAt: Date.now(),
      isCustom: true
    };

    saveCustomWishes([...existing, newButterfly]);

    const node = createButterflyNode(newButterfly);
    polaroidBoardArea?.appendChild(node);

    closeAllButterflyTooltips();
    node.classList.add("is-open");
    clampButterflyTooltip(node);
    pinnedButterflyNode = node;
    pinnedButterflyId = clientId;

    if (wishSenderInput) wishSenderInput.value = "";
    if (wishMessageInput) wishMessageInput.value = "";
    closeFlexModal(customWishModal);

    await saveWishToCloud(newButterfly);
  });
}
