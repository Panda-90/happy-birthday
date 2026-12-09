import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { getAuth, signInAnonymously, signInWithCustomToken } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import { getFirestore, collection, addDoc, onSnapshot } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

import { ALLOW_CAPTION_EDIT } from "../config/state.js";

let sharedDb = null;
let sharedAuth = null;
let sharedUser = null;
let listenerStarted = false;

const listenersByType = new Map();
const cloudCaptionsByType = new Map();

function storageKey(type) {
  return `bestie_captions_${type}_v1`;
}

export function loadLocalCaptions(type) {
  try {
    const raw = window.localStorage.getItem(storageKey(type));
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function saveLocalCaptions(type, map) {
  try {
    window.localStorage.setItem(storageKey(type), JSON.stringify(map));
  } catch {
    // Ignore storage errors
  }
}

export function getCaptionFor(type, index, fallback) {
  const cloud = cloudCaptionsByType.get(type) || {};
  const local = loadLocalCaptions(type);
  return cloud[index] || local[index] || fallback;
}

function ensureFirestoreListener() {
  if (listenerStarted) return;
  if (typeof window.__firebase_config === "undefined" || !window.__firebase_config) return;
  listenerStarted = true;

  try {
    const firebaseConfig =
      typeof window.__firebase_config === "string"
        ? JSON.parse(window.__firebase_config)
        : window.__firebase_config;
    const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
    sharedAuth = getAuth(app);
    sharedDb = getFirestore(app);

    onSnapshot(
      collection(sharedDb, "wishes"),
      (snapshot) => {
        const grouped = new Map();
        const timestamps = new Map();

        snapshot.forEach((docSnap) => {
          const d = docSnap.data();
          if (
            d &&
            typeof d.type === "string" &&
            d.type.endsWith("_caption") &&
            typeof d.cardIndex === "number" &&
            typeof d.caption === "string"
          ) {
            if (!grouped.has(d.type)) {
              grouped.set(d.type, {});
              timestamps.set(d.type, {});
            }
            const ts = d.timestamp || 0;
            const prevTs = timestamps.get(d.type)[d.cardIndex] || 0;
            if (ts >= prevTs) {
              timestamps.get(d.type)[d.cardIndex] = ts;
              grouped.get(d.type)[d.cardIndex] = d.caption;
            }
          }
        });

        listenersByType.forEach((cb, type) => {
          const nextMap = grouped.get(type) || {};
          cloudCaptionsByType.set(type, nextMap);
          saveLocalCaptions(type, nextMap);
          cb(nextMap);
        });
      },
      (err) => console.error("Shared caption snapshot error:", err)
    );
  } catch (err) {
    console.error("Shared caption sync skipped:", err);
  }
}

export function subscribeSectionCaptions(type, onUpdate) {
  listenersByType.set(type, onUpdate);
  ensureFirestoreListener();
}

export async function saveSectionCaption(type, cardIndex, caption) {
  const local = loadLocalCaptions(type);
  const next = { ...local, ...(cloudCaptionsByType.get(type) || {}), [cardIndex]: caption };
  cloudCaptionsByType.set(type, next);
  saveLocalCaptions(type, next);
  listenersByType.get(type)?.(next);

  if (sharedDb) {
    try {
      if (!sharedUser && sharedAuth) {
        if (typeof window.__initial_auth_token !== "undefined" && window.__initial_auth_token) {
          const cred = await signInWithCustomToken(sharedAuth, window.__initial_auth_token);
          sharedUser = cred.user;
        } else {
          sharedUser = sharedAuth.currentUser || (await signInAnonymously(sharedAuth)).user;
        }
      }
      await addDoc(collection(sharedDb, "wishes"), {
        type,
        cardIndex,
        caption,
        timestamp: Date.now()
      });
    } catch (err) {
      console.error(`Could not sync ${type} caption to Firestore:`, err);
    }
  }
}

export function bindCaptionEditor({
  type,
  wrapId,
  openBtnId,
  formId,
  inputId,
  cancelBtnId,
  getIndex,
  getCurrentCaption,
  onAfterSave
}) {
  const wrap = document.getElementById(wrapId);
  const openBtn = document.getElementById(openBtnId);
  const form = document.getElementById(formId);
  const input = document.getElementById(inputId);
  const cancelBtn = document.getElementById(cancelBtnId);

  if (!wrap) return;
  wrap.classList.toggle("hidden", !ALLOW_CAPTION_EDIT);
  if (!ALLOW_CAPTION_EDIT) return;

  openBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    if (input) input.value = getCurrentCaption() || "";
    openBtn.classList.add("hidden");
    form?.classList.remove("hidden");
    setTimeout(() => input?.focus(), 40);
  });

  cancelBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    form?.classList.add("hidden");
    openBtn?.classList.remove("hidden");
  });

  form?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const nextCaption = input?.value.trim();
    if (!nextCaption) return;
    form.classList.add("hidden");
    openBtn?.classList.remove("hidden");
    await saveSectionCaption(type, getIndex(), nextCaption);
    onAfterSave?.();
  });
}
