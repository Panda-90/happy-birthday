import { APP_STATE, getVisitorWishes } from "../config/state.js";
import { escapeHtml, formatShortTime } from "../utils/helpers.js";

let iphoneLockView;
let iphoneChatView;
let chatMessagesContainer;
let typingIndicator;
let lockVisitorPreviews;
let lockTotalWishesCount;

let chatTimeouts = [];

function clearChatTimers() {
  chatTimeouts.forEach(clearTimeout);
  chatTimeouts = [];
}

function appendVisitorBubble(wish, animate = true) {
  if (!chatMessagesContainer) return;
  const wrapper = document.createElement("div");
  wrapper.className = `${animate ? "animate-bubble" : ""} self-start max-w-[88%] flex flex-col items-start`;
  wrapper.innerHTML = `
    <div class="flex items-center gap-1.5 mb-1 px-1">
      <span class="w-4 h-4 rounded-full bg-gradient-to-br from-rose-400 to-amber-400 text-[9px] font-black text-black flex items-center justify-center">
        ${escapeHtml(wish.sender.charAt(0).toUpperCase())}
      </span>
      <span class="text-[10px] font-bold text-amber-300">${escapeHtml(wish.sender)}</span>
      <span class="text-[9px] text-white/40">• ${formatShortTime(wish.createdAt)}</span>
    </div>
    <div class="px-3.5 py-2.5 rounded-2xl rounded-tl-sm visitor-chat-bubble text-xs leading-relaxed">
      ${escapeHtml(wish.text)}
    </div>
  `;
  chatMessagesContainer.appendChild(wrapper);
  chatMessagesContainer.scrollTop = chatMessagesContainer.scrollHeight;
}

function appendVisitorSection() {
  if (!chatMessagesContainer) return;
  const wishes = getVisitorWishes();

  const divider = document.createElement("div");
  divider.className =
    "mx-auto my-1 px-2.5 py-0.5 rounded-full bg-amber-400/15 border border-amber-300/20 text-[9px] font-bold tracking-wider uppercase text-amber-200";
  divider.textContent = `✨ Visitor Wishes (${wishes.length})`;
  chatMessagesContainer.appendChild(divider);

  const sortedWishes = [...wishes].sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
  sortedWishes.forEach((w) => appendVisitorBubble(w, false));
}

export function renderLockScreenVisitorPreviews() {
  if (!lockVisitorPreviews) return;
  const wishes = getVisitorWishes();
  const latestTwo = [...wishes]
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
    .slice(0, 2);

  if (lockTotalWishesCount) {
    lockTotalWishesCount.textContent = `Tap to read ${wishes.length} visitor wishes + love note`;
  }

  lockVisitorPreviews.innerHTML = latestTwo
    .map(
      (w) => `
      <button type="button" class="lock-preview-item w-full min-h-[64px] text-left p-3 rounded-2xl bg-[#18181d]/90 hover:bg-[#23232a] active:scale-[0.98] border border-white/10 shadow-lg transition cursor-pointer">
        <div class="flex items-center justify-between gap-2">
          <span class="text-[11px] font-bold text-amber-300 flex items-center gap-1.5">
            <span class="w-4 h-4 rounded-full bg-gradient-to-tr from-pink-500 to-amber-400 text-[9px] text-black font-black flex items-center justify-center">
              ${escapeHtml(w.sender.charAt(0).toUpperCase())}
            </span>
            ${escapeHtml(w.sender)}
          </span>
          <span class="text-[9px] text-white/40">${formatShortTime(w.createdAt)}</span>
        </div>
        <p class="text-[11px] text-white/80 line-clamp-2 mt-1 leading-snug">${escapeHtml(w.text)}</p>
      </button>
    `
    )
    .join("");

  lockVisitorPreviews.querySelectorAll(".lock-preview-item").forEach((btn) => {
    btn.addEventListener("click", () => openIphoneChat({ animated: false }));
  });
}

export function renderFullChatWithVisitors() {
  if (!chatMessagesContainer) return;
  clearChatTimers();
  typingIndicator?.classList.add("hidden");

  chatMessagesContainer.innerHTML = `
    <div class="mx-auto px-2.5 py-0.5 rounded-full bg-white/10 text-[9px] tracking-wider uppercase text-white/60">
      TODAY 9:56 PM
    </div>
  `;

  APP_STATE.chatMessages.forEach((msgText) => {
    const bubble = document.createElement("div");
    bubble.className = "animate-bubble self-end max-w-[84%] flex flex-col items-end";
    bubble.innerHTML = `
      <span class="text-[9px] font-bold text-amber-300/90 mb-0.5 px-1">${escapeHtml(APP_STATE.chatName)}</span>
      <div class="px-3.5 py-2.5 rounded-2xl rounded-br-sm gold-chat-bubble text-xs font-semibold leading-relaxed">
        ${escapeHtml(msgText)}
      </div>
    `;
    chatMessagesContainer.appendChild(bubble);
  });

  appendVisitorSection();
}

export function playChatSequence() {
  if (!chatMessagesContainer) return;
  clearChatTimers();
  chatMessagesContainer.innerHTML = `
    <div class="mx-auto px-2.5 py-0.5 rounded-full bg-white/10 text-[9px] tracking-wider uppercase text-white/60">
      TODAY 9:56 PM
    </div>
  `;

  APP_STATE.chatMessages.forEach((msgText, idx) => {
    const showTypingAt = idx * 1100;
    const showBubbleAt = showTypingAt + 600;

    chatTimeouts.push(
      setTimeout(() => {
        typingIndicator?.classList.remove("hidden");
      }, showTypingAt)
    );

    chatTimeouts.push(
      setTimeout(() => {
        typingIndicator?.classList.add("hidden");
        const bubble = document.createElement("div");
        bubble.className = "animate-bubble self-end max-w-[84%] flex flex-col items-end";
        bubble.innerHTML = `
          <span class="text-[9px] font-bold text-amber-300/90 mb-0.5 px-1">${escapeHtml(APP_STATE.chatName)}</span>
          <div class="px-3.5 py-2.5 rounded-2xl rounded-br-sm gold-chat-bubble text-xs font-semibold leading-relaxed">
            ${escapeHtml(msgText)}
          </div>
        `;
        chatMessagesContainer.appendChild(bubble);
        chatMessagesContainer.scrollTop = chatMessagesContainer.scrollHeight;
      }, showBubbleAt)
    );
  });

  const finishAt = APP_STATE.chatMessages.length * 1100;
  chatTimeouts.push(
    setTimeout(() => {
      appendVisitorSection();
    }, finishAt)
  );
}

export function openIphoneChat({ animated = true } = {}) {
  iphoneLockView?.classList.add("hidden");
  iphoneChatView?.classList.remove("hidden");
  if (animated) {
    playChatSequence();
  } else {
    renderFullChatWithVisitors();
  }
}

export function isIphoneChatVisible() {
  return Boolean(iphoneChatView && !iphoneChatView.classList.contains("hidden"));
}

export function initIphoneSurprise() {
  iphoneLockView = document.getElementById("iphoneLockView");
  iphoneChatView = document.getElementById("iphoneChatView");
  chatMessagesContainer = document.getElementById("chatMessagesContainer");
  typingIndicator = document.getElementById("typingIndicator");
  lockVisitorPreviews = document.getElementById("lockVisitorPreviews");
  lockTotalWishesCount = document.getElementById("lockTotalWishesCount");

  document.getElementById("unlockNotificationBtn")?.addEventListener("click", () => {
    openIphoneChat({ animated: true });
  });

  document.getElementById("backToLockBtn")?.addEventListener("click", () => {
    clearChatTimers();
    iphoneChatView?.classList.add("hidden");
    iphoneLockView?.classList.remove("hidden");
  });

  document.getElementById("replayChatBtn")?.addEventListener("click", playChatSequence);

  document.getElementById("openWishComposerBtn")?.addEventListener("click", () => {
    openIphoneChat({ animated: false });
    setTimeout(() => document.getElementById("iphoneSenderNameInput")?.focus(), 60);
  });

  renderLockScreenVisitorPreviews();
}
