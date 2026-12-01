import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { getAuth, signInAnonymously, signInWithCustomToken } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import { getFirestore, collection, addDoc, onSnapshot } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

import { DEFAULT_SEED_WISHES, addLocalVisitorWish, setVisitorWishes } from "../config/state.js";
import {
  isIphoneChatVisible,
  openIphoneChat,
  renderFullChatWithVisitors,
  renderLockScreenVisitorPreviews
} from "./iphoneSurprise.js";
import { spawnEmbers } from "./theaterCountdown.js";

let db = null;
let currentUser = null;
const appId = typeof window.__app_id !== "undefined" ? window.__app_id : "birthday-sweety-guestbook";

async function handleNewVisitorWish(senderRaw, textRaw) {
  const sender = senderRaw.trim();
  const text = textRaw.trim();
  if (!sender || !text) return;

  const newWish = {
    sender,
    text,
    createdAt: Date.now()
  };

  addLocalVisitorWish({ id: `local-${Date.now()}`, ...newWish });
  renderLockScreenVisitorPreviews();
  openIphoneChat({ animated: false });
  spawnEmbers(35, true);

  const wishSentFeedback = document.getElementById("wishSentFeedback");
  if (wishSentFeedback) {
    wishSentFeedback.classList.remove("hidden");
    setTimeout(() => wishSentFeedback.classList.add("hidden"), 4000);
  }

  if (db && currentUser) {
    try {
      const wishesCol = collection(db, "artifacts", appId, "public", "data", "visitor_wishes");
      await addDoc(wishesCol, newWish);
    } catch (err) {
      console.error("Could not sync wish to cloud:", err);
    }
  }
}

export async function initGuestbook() {
  const sideGuestbookForm = document.getElementById("sideGuestbookForm");
  sideGuestbookForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const nameInput = document.getElementById("sideVisitorName");
    const msgInput = document.getElementById("sideVisitorMessage");
    await handleNewVisitorWish(nameInput.value, msgInput.value);
    msgInput.value = "";
  });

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
    const firebaseConfig = JSON.parse(window.__firebase_config);
    const app = initializeApp(firebaseConfig);
    const auth = getAuth(app);
    db = getFirestore(app);

    if (typeof window.__initial_auth_token !== "undefined" && window.__initial_auth_token) {
      const cred = await signInWithCustomToken(auth, window.__initial_auth_token);
      currentUser = cred.user;
    } else {
      const cred = await signInAnonymously(auth);
      currentUser = cred.user;
    }

    if (!currentUser) return;

    const wishesCol = collection(db, "artifacts", appId, "public", "data", "visitor_wishes");
    onSnapshot(
      wishesCol,
      (snapshot) => {
        const cloudWishes = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          if (data && data.sender && data.text) {
            cloudWishes.push({
              id: docSnap.id,
              sender: data.sender,
              text: data.text,
              createdAt: data.createdAt || 0
            });
          }
        });

        setVisitorWishes([...DEFAULT_SEED_WISHES, ...cloudWishes]);
        renderLockScreenVisitorPreviews();
        if (isIphoneChatVisible()) {
          renderFullChatWithVisitors();
        }
      },
      (error) => {
        console.error("Guestbook snapshot error:", error);
      }
    );
  } catch (err) {
    console.error("Firebase initialization skipped:", err);
  }
}
