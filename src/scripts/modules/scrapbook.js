import { ALLOW_CAPTION_EDIT, APP_STATE, PHOTO_GALLERY } from "../config/state.js";
import { closeFlexModal, escapeHtml, openFlexModal } from "../utils/helpers.js";
import { getCaptionFor, saveSectionCaption, subscribeSectionCaptions } from "../utils/captionSync.js";

const OPEN = 5;
const SIDE = 80;
const FOLD = 174;

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function spreadAspect(stageW, stageH) {
  return stageW < 640 && stageH > stageW ? 0.86 : 1.25;
}

function spreadWidth(stageW, stageH) {
  if (stageW <= 0 || stageH <= 0) return 0;
  const narrow = stageW < 640;
  return Math.round(
    Math.min(
      stageW * (narrow ? 0.84 : 0.54),
      stageH * 0.9 * spreadAspect(stageW, stageH),
      980
    )
  );
}

function poseFor(p, w) {
  const d = Math.abs(p);
  const a = d < 1 ? d : 1;
  const s = p < 0 ? -1 : 1;
  const out = d > 1 ? d - 1 : 0;
  const x = s * (a * (w * 0.5 + w * 0.03) + out * w * 0.055);
  const z = -(a * w * 0.42 + out * w * 0.06);
  const fold = a * a;
  const left = p > 0 ? OPEN + (FOLD - OPEN) * fold : OPEN + (SIDE - OPEN) * a;
  const right = p < 0 ? -(OPEN + (FOLD - OPEN) * fold) : -(OPEN + (SIDE - OPEN) * a);
  const shade = (deg) => clamp((Math.abs(deg) - OPEN) / 95, 0, 0.62);
  return {
    x,
    z,
    left,
    right,
    shadeLeft: shade(left),
    shadeRight: shade(right),
    opacity: clamp(7.2 - d, 0, 1),
    hidden: d > 7.2,
  };
}

function settle(pos, velocity, n) {
  return clamp(Math.round(pos + clamp(velocity * 0.18, -1.5, 1.5)), 0, Math.max(0, n - 1));
}

function durationFor(steps) {
  return steps <= 0 ? 0 : Math.round(560 * Math.sqrt(Math.min(steps, 12)));
}

function easeInOut(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOut(t) {
  return 1 - Math.pow(1 - t, 3);
}

let journalRoot;
let journalTitle;
let journalMeta;
let journalStage;
let journalScene;
let journalLiveStatus;
let journalSpreadViewBtn;
let journalGridViewBtn;
let journalPrevBtn;
let journalNextBtn;
let journalGridOverlay;
let journalGridList;
let closeJournalGridBtn;
let scrapbookPhotoUploader;
let journalActionEdit;
let journalEditModal;
let journalEditForm;
let journalEditModalHeading;
let journalEditLabelInput;
let journalEditNotesFields;
let journalEditPrintsFields;
let closeJournalEditBtn;
let cancelJournalEditBtn;

let editingSpreadIdx = 0;

let onPhotoSwapCallback = null;
let activeSwapGalleryIdx = null;

let spreads = [];
let itemEls = [];
let pageEls = [];
let stageWidth = 0;
let currentIndex = 2;
let pos = 2;
let target = 2;
let tween = null;
let rafId = 0;
let dragState = null;
let touched = false;
let reducedMotion = false;
let autoPlayTimer = 0;
let resizeObserver = null;
let intersectionObserver = null;

function buildSpreads() {
  const safeName = escapeHtml(APP_STATE.recipientName || "Bestie");
  const g = (i) => PHOTO_GALLERY[i % PHOTO_GALLERY.length];

  return [
    {
      label: "Day One Energy",
      image: g(9),
      prints: [{ src: g(10), x: 5, y: 9, w: 21, rotate: -7, caption: "day one :)", galleryIdx: 10 }],
      notes: [
        {
          x: 28,
          y: 63,
          w: 24,
          rotate: 2,
          title: "Chapter 1",
          body: `For ${safeName} — endless laughs from day one.`,
        },
      ],
    },
    {
      label: "Golden Hour Chaos",
      image: g(11),
      prints: [
        { src: g(12), x: 72, y: 50, w: 21, rotate: 6, caption: "golden hour", galleryIdx: 12 },
        { src: g(13), x: 6, y: 56, w: 21, rotate: -4, tape: true, caption: "no filter", galleryIdx: 13 },
      ],
      notes: [
        {
          x: 7,
          y: 7,
          w: 42,
          style: "ink",
          title: "Unfiltered",
          body: "2 AM rants, coffee runs, and zero regrets.",
        },
      ],
    },
    {
      label: "Partner in Crime",
      image: g(14),
      prints: [{ src: g(15), x: 70, y: 8, w: 21, rotate: 5, caption: "bestie era", galleryIdx: 15 }],
      notes: [
        {
          x: 6,
          y: 9,
          w: 28,
          rotate: -2,
          title: "Partner in Crime",
          body: "Life is 100x brighter with you in it.",
        },
      ],
    },
    {
      label: "Core Memories",
      image: g(16),
      prints: [
        { src: g(17), x: 6, y: 48, w: 21, rotate: -5, caption: "pure joy", galleryIdx: 17 },
        { src: g(18), x: 74, y: 52, w: 19, rotate: 7, tape: true, caption: "vibes ✨", galleryIdx: 18 },
      ],
      notes: [
        {
          x: 32,
          y: 8,
          w: 44,
          style: "ink",
          title: "Core Memory",
          body: "Every detour turned into our favorite story.",
        },
      ],
    },
    {
      label: "Late Night Drives",
      image: g(19),
      prints: [
        { src: g(20), x: 72, y: 7, w: 21, rotate: 6, caption: "late night", galleryIdx: 20 },
        { src: g(21), x: 74, y: 54, w: 19, rotate: -5, tape: true, galleryIdx: 21 },
      ],
      notes: [
        {
          x: 5,
          y: 68,
          w: 27,
          rotate: -3,
          title: "Soundtrack On",
          body: "Singing every lyric at the top of our lungs.",
        },
      ],
    },
    {
      label: "Main Character",
      image: g(22),
      prints: [
        { src: g(23), x: 5, y: 52, w: 21, rotate: -6, caption: "iconic", galleryIdx: 23 },
        { src: g(24), x: 75, y: 50, w: 19, rotate: 5, tape: true, galleryIdx: 24 },
      ],
      notes: [
        {
          x: 30,
          y: 4,
          w: 44,
          style: "ink",
          title: "Main Character",
          body: "Unstoppable energy wherever we go.",
        },
      ],
    },
    {
      label: "Sunsets & Secrets",
      image: g(25),
      prints: [{ src: g(26), x: 7, y: 10, w: 22, rotate: -5, caption: "always us", galleryIdx: 26 }],
      notes: [
        {
          x: 64,
          y: 62,
          w: 28,
          rotate: 2,
          title: "Zero Secrets",
          body: "You know every single story before I finish.",
        },
      ],
    },
    {
      label: "Forever Grateful",
      image: g(27),
      prints: [
        { src: g(28), x: 73, y: 7, w: 20, rotate: 5, caption: "forever", galleryIdx: 28 },
        { src: g(29), x: 74, y: 52, w: 19, rotate: -4, tape: true, galleryIdx: 29 },
      ],
      notes: [
        {
          x: 5,
          y: 8,
          w: 27,
          rotate: -2,
          title: "Always",
          body: "Thank you for being my safe place.",
        },
      ],
    },
    {
      label: "Happy Birthday",
      paper: "#efe8da",
      prints: [
        { src: g(30), x: 7, y: 9, w: 23, rotate: -4, caption: "cheers!", galleryIdx: 30 },
        { src: g(31), x: 31, y: 44, w: 21, rotate: 5, caption: "birthday glow", galleryIdx: 31 },
        { src: g(32), x: 58, y: 8, w: 20, rotate: 3, tape: true, galleryIdx: 32 },
      ],
      notes: [
        {
          x: 60,
          y: 60,
          w: 32,
          rotate: -2,
          title: `Happy Birthday, ${safeName}!`,
          body: "Here is to a hundred more spreads together.",
        },
      ],
    },
  ];
}

function applyJournalEdits(spreadIdx, baseSpread) {
  const raw = getCaptionFor("journal_caption", spreadIdx, "");
  if (!raw) return baseSpread;
  try {
    const saved = JSON.parse(raw);
    if (!saved || typeof saved !== "object") return baseSpread;
    return {
      ...baseSpread,
      label: typeof saved.label === "string" && saved.label.trim() ? saved.label : baseSpread.label,
      notes: (baseSpread.notes || []).map((note, ni) => {
        const sn = Array.isArray(saved.notes) ? saved.notes[ni] : null;
        if (!sn || typeof sn !== "object") return note;
        return {
          ...note,
          title: typeof sn.title === "string" ? sn.title : note.title,
          body: typeof sn.body === "string" ? sn.body : note.body,
        };
      }),
      prints: (baseSpread.prints || []).map((print, pi) => {
        const sp = Array.isArray(saved.prints) ? saved.prints[pi] : null;
        if (typeof sp !== "string") return print;
        return { ...print, caption: sp };
      }),
    };
  } catch {
    return baseSpread;
  }
}

function openJournalEditor(spreadIdx) {
  if (!ALLOW_CAPTION_EDIT || !journalEditModal || !spreads[spreadIdx]) return;
  editingSpreadIdx = spreadIdx;
  touched = true;
  const s = spreads[spreadIdx];

  if (journalEditModalHeading) {
    journalEditModalHeading.textContent = `Edit Page ${spreadIdx + 1} of ${spreads.length}`;
  }
  if (journalEditLabelInput) {
    journalEditLabelInput.value = s.label || "";
  }

  if (journalEditNotesFields) {
    journalEditNotesFields.innerHTML = (s.notes || [])
      .map(
        (n, ni) => `
        <div class="rounded-xl bg-[#F7F0E5] border border-[rgba(37,29,43,0.12)] p-3 space-y-2">
          <p class="text-[11px] font-bold uppercase tracking-wider text-[#633347]">Journal Note ${s.notes.length > 1 ? ni + 1 : ""}</p>
          <div>
            <label class="block text-xs font-semibold text-[#5C4B5E] mb-1">Note Heading</label>
            <input type="text" data-note-title="${ni}" maxlength="48" value="${escapeHtml(n.title || "")}"
              class="w-full min-h-[38px] rounded-lg bg-white border border-[rgba(37,29,43,0.16)] px-3 py-1.5 text-sm text-[#251D2B] focus:outline-none focus:border-[#633347]" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-[#5C4B5E] mb-1">Note Message</label>
            <textarea rows="2" data-note-body="${ni}" maxlength="160"
              class="w-full rounded-lg bg-white border border-[rgba(37,29,43,0.16)] px-3 py-1.5 text-sm text-[#251D2B] focus:outline-none focus:border-[#633347] resize-none">${escapeHtml(n.body || "")}</textarea>
          </div>
        </div>`
      )
      .join("");
  }

  if (journalEditPrintsFields) {
    journalEditPrintsFields.innerHTML = (s.prints || [])
      .map(
        (p, pi) => `
        <div>
          <label class="block text-xs font-bold text-[#5C4B5E] mb-1">Photo ${pi + 1} Caption</label>
          <input type="text" data-print-caption="${pi}" maxlength="36" value="${escapeHtml(p.caption || "")}"
            placeholder="Write a short photo caption..."
            class="w-full min-h-[38px] rounded-xl bg-white border border-[rgba(37,29,43,0.18)] px-3 py-1.5 text-sm text-[#251D2B] focus:outline-none focus:border-[#633347]" />
        </div>`
      )
      .join("");
  }

  openFlexModal(journalEditModal);
  setTimeout(() => journalEditLabelInput?.focus(), 40);
}

function closeJournalEditor() {
  closeFlexModal(journalEditModal);
}

function renderSheetHtml(spread) {
  const bgStyle = spread.paper ? `background:${spread.paper};` : "";
  const bgImg = spread.image
    ? `<img class="jsc-bg" src="${spread.image}" alt="" draggable="false" decoding="async" style="max-width:none;" />`
    : "";

  const printsHtml = (spread.prints || [])
    .map((p) => {
      const tapeAttr = p.tape ? ' data-tape=""' : "";
      const captionHtml = p.caption ? `<figcaption>${escapeHtml(p.caption)}</figcaption>` : "";
      return `
        <figure class="jsc-print" data-gallery-idx="${p.galleryIdx ?? 0}"${tapeAttr}
          style="left:${p.x}%;top:${p.y}%;width:${p.w}%;transform:rotate(${p.rotate ?? 0}deg);"
          title="Tap to swap photo">
          <img src="${p.src}" alt="" draggable="false" decoding="async" style="max-width:none;" />
          ${captionHtml}
        </figure>`;
    })
    .join("");

  const notesHtml = (spread.notes || [])
    .map((t) => {
      const style = t.style ?? "card";
      const titleHtml = t.title ? `<b>${escapeHtml(t.title)}</b>` : "";
      const bodyHtml = t.body ? `<span>${escapeHtml(t.body)}</span>` : "";
      const editTitle = ALLOW_CAPTION_EDIT ? ' title="Tap to edit page text"' : "";
      const editCursor = ALLOW_CAPTION_EDIT ? "cursor:pointer;" : "";
      return `
        <div class="jsc-note" data-style="${style}"${editTitle}
          style="left:${t.x}%;top:${t.y}%;width:${t.w}%;transform:rotate(${t.rotate ?? 0}deg);${editCursor}">
          ${titleHtml}${bodyHtml}
        </div>`;
    })
    .join("");

  return `<div class="jsc-sheet" style="${bgStyle}">${bgImg}${printsHtml}${notesHtml}</div>`;
}

function updateHeaderMeta() {
  if (!journalMeta || !journalLiveStatus) return;
  const s = spreads[currentIndex];
  const label = s ? s.label : `Spread ${currentIndex + 1}`;
  journalMeta.textContent = `${spreads.length * 2} Pages • ${label} (${currentIndex + 1}/${spreads.length})`;
  journalLiveStatus.textContent = `${label}, ${currentIndex + 1} of ${spreads.length}`;
}

function paint() {
  const w = stageWidth;
  if (!w) return;
  for (let i = 0; i < itemEls.length; i++) {
    const el = itemEls[i];
    if (!el) continue;
    const q = poseFor(i - pos, w);
    if (q.hidden) {
      el.style.visibility = "hidden";
      continue;
    }
    el.style.visibility = "visible";
    el.style.opacity = String(q.opacity);
    el.style.transform = `translate3d(${q.x.toFixed(2)}px,0,${q.z.toFixed(2)}px)`;
    const l = pageEls[i * 2];
    const r = pageEls[i * 2 + 1];
    if (l) {
      l.style.transform = `rotateY(${q.left.toFixed(2)}deg)`;
      l.style.setProperty("--jsc-s", q.shadeLeft.toFixed(3));
    }
    if (r) {
      r.style.transform = `rotateY(${q.right.toFixed(2)}deg)`;
      r.style.setProperty("--jsc-s", q.shadeRight.toFixed(3));
    }
  }
}

function frame(t) {
  rafId = 0;
  if (tween) {
    const k = tween.dur > 0 ? clamp((t - tween.t0) / tween.dur, 0, 1) : 1;
    pos = tween.from + (tween.to - tween.from) * tween.ease(k);
    if (k >= 1) tween = null;
  }
  paint();
  if (tween) rafId = requestAnimationFrame(frame);
}

function kick() {
  if (!rafId) rafId = requestAnimationFrame(frame);
}

function go(to, ease = easeInOut) {
  const n = spreads.length;
  if (!n) return;
  const next = clamp(to, 0, n - 1);
  if (next !== target) {
    target = next;
    currentIndex = next;
    itemEls.forEach((el, idx) => {
      if (el) el.setAttribute("aria-hidden", String(idx !== next));
    });
    updateHeaderMeta();
  }
  const dur = reducedMotion ? 0 : durationFor(Math.abs(next - pos));
  tween = { from: pos, to: next, t0: performance.now(), dur, ease };
  kick();
}

function renderGridOverlay() {
  if (!journalGridList) return;
  journalGridList.innerHTML = spreads
    .map((s, idx) => {
      const thumb = s.image || s.prints?.[0]?.src || PHOTO_GALLERY[0];
      const activeClass = idx === currentIndex ? "border-[#e3af35] ring-2 ring-[#e3af35]/40" : "border-white/10";
      return `
        <button type="button" data-grid-idx="${idx}"
          class="group text-left rounded-xl overflow-hidden bg-[#101013] border ${activeClass} hover:border-[#e3af35]/70 transition cursor-pointer">
          <div class="aspect-[5/4] w-full overflow-hidden bg-[#17171b]">
            <img src="${thumb}" alt="${escapeHtml(s.label)}" class="w-full h-full object-cover group-hover:scale-105 transition duration-300" />
          </div>
          <div class="p-2.5 flex items-center justify-between gap-2">
            <span class="text-xs font-bold text-[#fafafa] truncate">${escapeHtml(s.label)}</span>
            <span class="text-[10px] font-mono text-[#e3af35] shrink-0">${idx + 1}/${spreads.length}</span>
          </div>
        </button>`;
    })
    .join("");

  journalGridList.querySelectorAll("[data-grid-idx]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.getAttribute("data-grid-idx"));
      touched = true;
      closeGrid();
      go(idx);
    });
  });
}

function openGrid() {
  if (!journalGridOverlay) return;
  renderGridOverlay();
  journalGridOverlay.classList.remove("hidden");
  journalGridOverlay.classList.add("flex");
  journalSpreadViewBtn?.setAttribute("aria-pressed", "false");
  journalGridViewBtn?.setAttribute("aria-pressed", "true");
}

function closeGrid() {
  if (!journalGridOverlay) return;
  journalGridOverlay.classList.add("hidden");
  journalGridOverlay.classList.remove("flex");
  journalSpreadViewBtn?.setAttribute("aria-pressed", "true");
  journalGridViewBtn?.setAttribute("aria-pressed", "false");
}

export function renderScrapbookSpread() {
  if (!journalScene) return;
  spreads = buildSpreads().map((s, idx) => applyJournalEdits(idx, s));
  const safeName = escapeHtml(APP_STATE.recipientName || "Bestie");
  if (journalTitle) journalTitle.textContent = `${safeName}'s Journal`;

  journalScene.innerHTML = spreads
    .map((s, i) => {
      const sheetHtml = renderSheetHtml(s);
      return `
        <div class="jsc-item" data-i="${i}" role="group" aria-roledescription="spread"
          aria-label="${escapeHtml(s.label)}, ${i + 1} of ${spreads.length}"
          aria-hidden="${i !== currentIndex}">
          <div class="jsc-page" data-side="l">
            ${sheetHtml}
            <div class="jsc-gutter"></div>
            <div class="jsc-shade"></div>
          </div>
          <div class="jsc-page" data-side="r">
            ${sheetHtml}
            <div class="jsc-gutter"></div>
            <div class="jsc-shade"></div>
          </div>
        </div>`;
    })
    .join("");

  itemEls = Array.from(journalScene.querySelectorAll(".jsc-item"));
  pageEls = Array.from(journalScene.querySelectorAll(".jsc-page"));

  journalScene.querySelectorAll(".jsc-print").forEach((fig) => {
    fig.addEventListener("click", (e) => {
      if (dragState?.moved) return;
      e.stopPropagation();
      touched = true;
      activeSwapGalleryIdx = Number(fig.getAttribute("data-gallery-idx") ?? 0);
      scrapbookPhotoUploader?.click();
    });
  });

  if (ALLOW_CAPTION_EDIT) {
    journalScene.querySelectorAll(".jsc-note").forEach((noteEl) => {
      noteEl.addEventListener("click", (e) => {
        if (dragState?.moved) return;
        e.stopPropagation();
        const itemEl = noteEl.closest(".jsc-item");
        const idx = Number(itemEl?.getAttribute("data-i") ?? currentIndex);
        openJournalEditor(idx);
      });
    });
  }

  currentIndex = clamp(currentIndex, 0, Math.max(0, spreads.length - 1));
  pos = currentIndex;
  target = currentIndex;
  updateHeaderMeta();
  paint();
}

export function initScrapbook({ onPhotoSwap } = {}) {
  onPhotoSwapCallback = onPhotoSwap || null;

  journalRoot = document.getElementById("journalRoot");
  journalTitle = document.getElementById("journalTitle");
  journalMeta = document.getElementById("journalMeta");
  journalStage = document.getElementById("journalStage");
  journalScene = document.getElementById("journalScene");
  journalLiveStatus = document.getElementById("journalLiveStatus");
  journalSpreadViewBtn = document.getElementById("journalSpreadViewBtn");
  journalGridViewBtn = document.getElementById("journalGridViewBtn");
  journalPrevBtn = document.getElementById("journalPrevBtn");
  journalNextBtn = document.getElementById("journalNextBtn");
  journalGridOverlay = document.getElementById("journalGridOverlay");
  journalGridList = document.getElementById("journalGridList");
  closeJournalGridBtn = document.getElementById("closeJournalGridBtn");
  scrapbookPhotoUploader = document.getElementById("scrapbookPhotoUploader");
  journalActionEdit = document.getElementById("journalActionEdit");
  journalEditModal = document.getElementById("journalEditModal");
  journalEditForm = document.getElementById("journalEditForm");
  journalEditModalHeading = document.getElementById("journalEditModalHeading");
  journalEditLabelInput = document.getElementById("journalEditLabelInput");
  journalEditNotesFields = document.getElementById("journalEditNotesFields");
  journalEditPrintsFields = document.getElementById("journalEditPrintsFields");
  closeJournalEditBtn = document.getElementById("closeJournalEditBtn");
  cancelJournalEditBtn = document.getElementById("cancelJournalEditBtn");

  if (!journalRoot || !journalStage || !journalScene) return;

  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  reducedMotion = mq.matches;
  mq.addEventListener("change", () => {
    reducedMotion = mq.matches;
  });

  renderScrapbookSpread();

  resizeObserver?.disconnect();
  resizeObserver = new ResizeObserver(([entry]) => {
    const { width: sw, height: sh } = entry.contentRect;
    const w = spreadWidth(sw, sh);
    stageWidth = w;
    journalRoot.style.setProperty("--jsc-w", `${w}px`);
    journalRoot.style.setProperty("--jsc-h", `${Math.round(w / spreadAspect(sw, sh))}px`);
    paint();
  });
  resizeObserver.observe(journalStage);

  journalStage.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || spreads.length < 1) return;
    touched = true;
    tween = null;
    dragState = {
      id: e.pointerId,
      x: e.clientX,
      from: pos,
      lastX: e.clientX,
      lastT: e.timeStamp,
      v: 0,
      moved: false,
    };
  });

  journalStage.addEventListener("pointermove", (e) => {
    const d = dragState;
    if (!d || d.id !== e.pointerId || !stageWidth) return;
    const dx = e.clientX - d.x;
    if (!d.moved && Math.abs(dx) > 6) {
      d.moved = true;
      journalStage.setAttribute("data-drag", "");
      journalStage.setPointerCapture(e.pointerId);
    }
    if (!d.moved) return;
    const dt = Math.max(1, e.timeStamp - d.lastT);
    d.v = d.v * 0.6 + (-(e.clientX - d.lastX) / (stageWidth * 0.42) / (dt / 1000)) * 0.4;
    d.lastX = e.clientX;
    d.lastT = e.timeStamp;
    pos = clamp(d.from - dx / (stageWidth * 0.42), -0.3, spreads.length - 0.7);
    kick();
  });

  const handlePointerEnd = (e) => {
    const d = dragState;
    if (!d || d.id !== e.pointerId) return;
    dragState = null;
    journalStage.removeAttribute("data-drag");
    if (d.moved) {
      go(settle(pos, d.v, spreads.length), easeOut);
      return;
    }
    const hit = e.target.closest?.("[data-i]");
    const i = hit ? Number(hit.getAttribute("data-i")) : target;
    go(i);
  };

  journalStage.addEventListener("pointerup", handlePointerEnd);
  journalStage.addEventListener("pointercancel", handlePointerEnd);

  journalRoot.addEventListener("keydown", (e) => {
    if (e.target !== journalRoot) return;
    const map = { ArrowRight: 1, ArrowDown: 1, PageDown: 1, ArrowLeft: -1, ArrowUp: -1, PageUp: -1 };
    if (e.key in map) go(target + map[e.key]);
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(spreads.length - 1);
    else return;
    e.preventDefault();
    touched = true;
  });

  let wheelAcc = 0;
  let wheelAt = 0;
  journalStage.addEventListener(
    "wheel",
    (e) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      wheelAcc += e.deltaX;
      if (Math.abs(wheelAcc) < 40 || e.timeStamp - wheelAt < 320) return;
      touched = true;
      wheelAt = e.timeStamp;
      go(target + (wheelAcc > 0 ? 1 : -1));
      wheelAcc = 0;
    },
    { passive: true }
  );

  let isVisible = false;
  intersectionObserver?.disconnect();
  intersectionObserver = new IntersectionObserver(([entry]) => {
    isVisible = entry.isIntersecting;
  });
  intersectionObserver.observe(journalRoot);

  window.clearInterval(autoPlayTimer);
  autoPlayTimer = window.setInterval(() => {
    if (touched || reducedMotion || !isVisible || document.hidden || dragState || spreads.length < 2) return;
    go(target >= spreads.length - 1 ? 0 : target + 1);
  }, 2800);

  journalSpreadViewBtn?.addEventListener("click", closeGrid);
  journalGridViewBtn?.addEventListener("click", openGrid);
  closeJournalGridBtn?.addEventListener("click", closeGrid);

  journalPrevBtn?.addEventListener("click", () => {
    touched = true;
    go(target - 1);
  });
  journalNextBtn?.addEventListener("click", () => {
    touched = true;
    go(target + 1);
  });

  document.getElementById("journalActionMore")?.addEventListener("click", () => {
    document.getElementById("sec-space")?.scrollIntoView({ behavior: "smooth" });
  });
  document.getElementById("journalActionShare")?.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
    } catch {
      // Clipboard may be unavailable on file:// origins
    }
    if (journalMeta) {
      const prev = journalMeta.textContent;
      journalMeta.textContent = "Link copied to clipboard ✨";
      setTimeout(() => {
        if (journalMeta.textContent === "Link copied to clipboard ✨") journalMeta.textContent = prev;
      }, 2000);
    }
  });
  document.getElementById("journalActionReset")?.addEventListener("click", () => {
    touched = true;
    go(0);
  });
  document.getElementById("journalActionAdd")?.addEventListener("click", () => {
    touched = true;
    const firstPrint = spreads[currentIndex]?.prints?.[0];
    activeSwapGalleryIdx = firstPrint?.galleryIdx ?? currentIndex;
    scrapbookPhotoUploader?.click();
  });

  if (journalActionEdit) {
    journalActionEdit.classList.toggle("hidden", !ALLOW_CAPTION_EDIT);
    if (ALLOW_CAPTION_EDIT) {
      journalActionEdit.addEventListener("click", () => {
        openJournalEditor(currentIndex);
      });
    }
  }

  closeJournalEditBtn?.addEventListener("click", closeJournalEditor);
  cancelJournalEditBtn?.addEventListener("click", closeJournalEditor);
  journalEditModal?.addEventListener("click", (e) => {
    if (e.target === journalEditModal) closeJournalEditor();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && journalEditModal && !journalEditModal.classList.contains("hidden")) {
      closeJournalEditor();
    }
  });

  journalEditForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!ALLOW_CAPTION_EDIT) return;
    const label = journalEditLabelInput?.value.trim() || spreads[editingSpreadIdx]?.label || "";
    const notes = [];
    journalEditNotesFields?.querySelectorAll("[data-note-title]").forEach((titleInput) => {
      const ni = Number(titleInput.getAttribute("data-note-title"));
      const bodyInput = journalEditNotesFields.querySelector(`[data-note-body="${ni}"]`);
      notes[ni] = {
        title: titleInput.value.trim(),
        body: bodyInput?.value.trim() || "",
      };
    });
    const prints = [];
    journalEditPrintsFields?.querySelectorAll("[data-print-caption]").forEach((capInput) => {
      const pi = Number(capInput.getAttribute("data-print-caption"));
      prints[pi] = capInput.value.trim();
    });

    closeJournalEditor();
    await saveSectionCaption("journal_caption", editingSpreadIdx, JSON.stringify({ label, notes, prints }));
    renderScrapbookSpread();
    if (journalGridOverlay && !journalGridOverlay.classList.contains("hidden")) {
      renderGridOverlay();
    }
  });

  subscribeSectionCaptions("journal_caption", () => {
    renderScrapbookSpread();
    if (journalGridOverlay && !journalGridOverlay.classList.contains("hidden")) {
      renderGridOverlay();
    }
  });

  scrapbookPhotoUploader?.addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result;
      if (typeof dataUrl === "string" && activeSwapGalleryIdx !== null) {
        PHOTO_GALLERY[activeSwapGalleryIdx] = dataUrl;
        renderScrapbookSpread();
        onPhotoSwapCallback?.();
      }
      e.target.value = "";
    };
    reader.readAsDataURL(file);
  });
}
