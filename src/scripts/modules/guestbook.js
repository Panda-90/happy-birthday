import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { getAuth, signInAnonymously, signInWithCustomToken } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import { getFirestore, collection, addDoc, onSnapshot } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

import { DEFAULT_SEED_WISHES, addLocalVisitorWish, getVisitorWishes, setVisitorWishes } from "../config/state.js";
import {
  isIphoneChatVisible,
  openIphoneChat,
  renderFullChatWithVisitors,
  renderLockScreenVisitorPreviews
} from "./iphoneSurprise.js";
import { spawnEmbers } from "./theaterCountdown.js";

const LOCAL_STORAGE_KEY = "bestie_birthday_guestbook_wishes_v1";

let db = null;
let authInstance = null;
let currentUser = null;
const appId = typeof window.__app_id !== "undefined" ? window.__app_id : "birthday-bestie-guestbook";

function loadPersistedLocalWishes() {
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return [...DEFAULT_SEED_WISHES];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || !parsed.length) return [...DEFAULT_SEED_WISHES];

    const seen = new Set();
    const merged = [];
    [...DEFAULT_SEED_WISHES, ...parsed].forEach((item) => {
      const key = item?.clientId || item?.id;
      if (item && item.sender && item.text && key && !seen.has(key)) {
        seen.add(key);
        merged.push(item);
      }
    });
    return merged;
  } catch {
    return [...DEFAULT_SEED_WISHES];
  }
}

function savePersistedLocalWishes(wishes) {
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(wishes));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

async function handleNewVisitorWish(senderRaw, textRaw) {
  const sender = senderRaw.trim();
  const text = textRaw.trim();
  if (!sender || !text) return;

  const clientId = `local-${Date.now()}`;
  const newWish = {
    clientId,
    sender,
    text,
    createdAt: Date.now()
  };

  addLocalVisitorWish({ id: clientId, ...newWish });
  savePersistedLocalWishes(getVisitorWishes());
  renderLockScreenVisitorPreviews();
  openIphoneChat({ animated: false });
  spawnEmbers(35, true);

  const wishSentFeedback = document.getElementById("wishSentFeedback");
  if (wishSentFeedback) {
    wishSentFeedback.classList.remove("hidden");
    setTimeout(() => wishSentFeedback.classList.add("hidden"), 4000);
  }

  if (db) {
    try {
      if (!currentUser && authInstance) {
        currentUser = authInstance.currentUser || (await signInAnonymously(authInstance)).user;
      }
      const wishesCol = collection(db, "wishes");
      await addDoc(wishesCol, {
        ...newWish,
        type: "guestbook",
        timestamp: newWish.createdAt
      });
    } catch (err) {
      console.error("Could not sync wish to cloud:", err);
    }
  }
}

export async function initGuestbook() {
  setVisitorWishes(loadPersistedLocalWishes());

  const customChatForm = document.getElementById("customChatForm");
  customChatForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const senderEl = document.getElementById("iphoneSenderNameInput");
    const msgEl = document.getElementById("customChatInput");
    await handleNewVisitorWish(senderEl.value, msgEl.value);
    msgEl.value = "";
  });

  renderLockScreenVisitorPreviews();

  if (typeof window.__firebase_config === "undefined") {
    return;
  }

  try {
    const firebaseConfig =
      typeof window.__firebase_config === "string"
        ? JSON.parse(window.__firebase_config)
        : window.__firebase_config;
    const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
    authInstance = getAuth(app);
    db = getFirestore(app);

    const wishesCol = collection(db, "wishes");
    onSnapshot(
      wishesCol,
      (snapshot) => {
        const cloudWishes = [];
        const seen = new Set();
        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          if (data && data.type === "guestbook" && data.sender && data.text) {
            const key = data.clientId || docSnap.id;
            if (seen.has(key)) return;
            seen.add(key);
            cloudWishes.push({
              id: docSnap.id,
              clientId: data.clientId || docSnap.id,
              sender: data.sender,
              text: data.text,
              createdAt: data.createdAt || data.timestamp || 0
            });
          }
        });
        cloudWishes.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));

        const merged = [...DEFAULT_SEED_WISHES, ...cloudWishes];
        setVisitorWishes(merged);
        savePersistedLocalWishes(merged);
        renderLockScreenVisitorPreviews();
        if (isIphoneChatVisible()) {
          renderFullChatWithVisitors();
        }
      },
      (error) => {
        console.error("Guestbook snapshot error:", error);
      }
    );

    if (typeof window.__initial_auth_token !== "undefined" && window.__initial_auth_token) {
      const cred = await signInWithCustomToken(authInstance, window.__initial_auth_token);
      currentUser = cred.user;
    } else {
      currentUser = authInstance.currentUser || (await signInAnonymously(authInstance)).user;
    }
  } catch (err) {
    console.error("Firebase initialization skipped:", err);
  }
}
