import { APP_STATE, PHOTO_GALLERY } from "../config/state.js";
import { bindModalBackdropClose, closeFlexModal, openFlexModal } from "../utils/helpers.js";
import { isIphoneChatVisible, playChatSequence } from "./iphoneSurprise.js";
import { buildPolaroidBoard } from "./polaroidBoard.js";
import { buildRibbonCarousel } from "./ribbonCarousel.js";
import { renderScrapbookSpread } from "./scrapbook.js";
import { buildSpaceUniverse } from "./spaceUniverse.js";
import { startTheaterIntro } from "./theaterCountdown.js";

let customizeModal;
let customPhotoPreviewStrip;

export function renderCustomizePhotoStrip() {
  if (!customPhotoPreviewStrip) return;
  customPhotoPreviewStrip.innerHTML = PHOTO_GALLERY.map(
    (src, i) => `
      <div class="relative w-12 h-14 rounded-lg overflow-hidden shrink-0 border border-white/20">
        <img src="${src}" alt="Slot ${i + 1}" class="w-full h-full object-cover" />
        <span class="absolute bottom-0 inset-x-0 bg-black/70 text-[9px] text-center text-white/90">${i + 1}</span>
      </div>
    `
  ).join("");
}

function refreshPhotoSections() {
  renderCustomizePhotoStrip();
  buildRibbonCarousel();
  buildPolaroidBoard();
  renderScrapbookSpread();
  buildSpaceUniverse();
}

export function initCustomizeDrawer() {
  customizeModal = document.getElementById("customizeModal");
  customPhotoPreviewStrip = document.getElementById("customPhotoPreviewStrip");

  renderCustomizePhotoStrip();

  document.getElementById("bulkGalleryUpload")?.addEventListener("change", (e) => {
    const files = Array.from(e.target.files || []).slice(0, PHOTO_GALLERY.length);
    if (!files.length) return;

    let loadedCount = 0;
    files.forEach((file, idx) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        PHOTO_GALLERY[idx] = ev.target.result;
        loadedCount++;
        if (loadedCount === files.length) {
          refreshPhotoSections();
        }
      };
      reader.readAsDataURL(file);
    });
    e.target.value = "";
  });

  document.getElementById("chatAvatarUpload")?.addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      APP_STATE.chatAvatar = ev.target.result;
      const avatarImg = document.getElementById("chatHeaderAvatarImg");
      if (avatarImg) avatarImg.src = APP_STATE.chatAvatar;
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  });

  document.getElementById("openCustomizeBtn")?.addEventListener("click", () => openFlexModal(customizeModal));
  document.getElementById("closeCustomizeBtn")?.addEventListener("click", () => closeFlexModal(customizeModal));
  bindModalBackdropClose(customizeModal);

  document.getElementById("saveCustomizeBtn")?.addEventListener("click", () => {
    const newName = document.getElementById("inputRecipientName").value.trim() || "Bestie";
    const newAge = parseInt(document.getElementById("inputTargetAge").value, 10) || 23;
    const newLockTitle =
      document.getElementById("inputLockTitle").value.trim() || "A little birthday surprise for my Bestie 🎉";
    const newChatName = document.getElementById("inputChatName").value.trim() || "Bestie Forever 🙌";
    const lines = document
      .getElementById("inputChatLines")
      .value.split("\n")
      .map((l) => l.trim())
      .filter(Boolean);

    APP_STATE.recipientName = newName;
    APP_STATE.targetAge = newAge;
    APP_STATE.lockTitle = newLockTitle;
    APP_STATE.chatName = newChatName;
    if (lines.length > 0) APP_STATE.chatMessages = lines;

    const heroEl = document.getElementById("heroRecipientName");
    if (heroEl) heroEl.textContent = APP_STATE.recipientName;
    const cardRecipientEl = document.getElementById("cardRecipientSpan");
    if (cardRecipientEl) cardRecipientEl.textContent = APP_STATE.recipientName;
    const lockTitleEl = document.getElementById("lockNotifTitle");
    if (lockTitleEl) lockTitleEl.textContent = APP_STATE.lockTitle;
    const chatNameEl = document.getElementById("chatContactName");
    if (chatNameEl) chatNameEl.textContent = APP_STATE.chatName;

    renderScrapbookSpread();
    startTheaterIntro();
    if (isIphoneChatVisible()) {
      playChatSequence();
    }

    closeFlexModal(customizeModal);
  });
}
