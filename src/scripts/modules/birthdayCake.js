import { APP_STATE } from "../config/state.js";
import { escapeHtml } from "../utils/helpers.js";

let cakeSection;
let confettiCanvas;
let confettiCtx;
let cakeCardBtn;
let micBlowBtn;
let tapBlowBtn;
let relightBtn;
let micMeterWrap;
let micMeterBar;
let cakeStatusText;
let cakeClosingCard;
let cakeWishHeadline;

let flamesOut = false;
let micStream = null;
let audioCtx = null;
let analyser = null;
let micRaf = 0;
let confettiRaf = 0;
let confettiPieces = [];
let blowStrength = 0;

const CONFETTI_COLORS = ["#633347", "#EDB2C6", "#FFFAF1", "#F59E0B", "#9E4765", "#EFD9DC"];

function setFlamesState(blownOut) {
  flamesOut = blownOut;
  const flames = cakeSection?.querySelectorAll(".cake-flame") || [];
  const glows = cakeSection?.querySelectorAll(".cake-flame-glow") || [];
  const smokes = cakeSection?.querySelectorAll(".cake-smoke") || [];

  flames.forEach((f) => {
    f.classList.toggle("opacity-0", blownOut);
    f.classList.toggle("scale-50", blownOut);
    if (!blownOut) f.style.transform = "";
  });

  glows.forEach((g) => {
    g.classList.toggle("opacity-0", blownOut);
  });

  smokes.forEach((s) => {
    s.classList.remove("is-smoking");
    if (blownOut) {
      void s.getBoundingClientRect();
      s.classList.add("is-smoking");
    } else {
      s.classList.add("opacity-0");
    }
  });

  if (cakeClosingCard) {
    cakeClosingCard.classList.toggle("hidden", !blownOut);
    cakeClosingCard.classList.toggle("flex", blownOut);
  }
  if (relightBtn) {
    relightBtn.classList.toggle("hidden", !blownOut);
  }
  if (tapBlowBtn) {
    tapBlowBtn.classList.toggle("hidden", blownOut);
  }
  if (micBlowBtn) {
    micBlowBtn.classList.toggle("hidden", blownOut);
  }
  if (micMeterWrap && blownOut) {
    micMeterWrap.classList.add("hidden");
  }
}

function stopMicListener() {
  if (micRaf) {
    cancelAnimationFrame(micRaf);
    micRaf = 0;
  }
  if (micStream) {
    micStream.getTracks().forEach((t) => t.stop());
    micStream = null;
  }
  if (audioCtx) {
    audioCtx.close().catch(() => {});
    audioCtx = null;
  }
  analyser = null;
  blowStrength = 0;
}

function resizeConfettiCanvas() {
  if (!confettiCanvas || !cakeSection) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = cakeSection.clientWidth || window.innerWidth;
  const h = cakeSection.clientHeight || window.innerHeight;
  confettiCanvas.width = Math.round(w * dpr);
  confettiCanvas.height = Math.round(h * dpr);
  if (confettiCtx) confettiCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function launchConfettiBurst() {
  if (!confettiCanvas || !confettiCtx || !cakeSection) return;
  resizeConfettiCanvas();
  const w = cakeSection.clientWidth || window.innerWidth;
  const h = cakeSection.clientHeight || window.innerHeight;

  confettiPieces = Array.from({ length: 120 }, () => {
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.4;
    const speed = 5 + Math.random() * 10;
    return {
      x: w * 0.5 + (Math.random() - 0.5) * 80,
      y: h * 0.46,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 2,
      size: 6 + Math.random() * 6,
      color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.2,
      tumble: Math.random() * Math.PI * 2,
      vTumble: 0.1 + Math.random() * 0.16,
      swayPhase: Math.random() * Math.PI * 2,
      life: 1
    };
  });

  if (confettiRaf) cancelAnimationFrame(confettiRaf);

  const step = () => {
    confettiCtx.clearRect(0, 0, w, h);
    let alive = 0;
    for (const p of confettiPieces) {
      p.vy += 0.19;
      p.vx *= 0.985;
      p.swayPhase += 0.08;
      p.x += p.vx + Math.sin(p.swayPhase) * 0.85;
      p.y += p.vy;
      p.rot += p.vRot;
      p.tumble += p.vTumble;
      if (p.y > h * 0.85) p.life -= 0.03;
      if (p.life <= 0 || p.y > h + 30) continue;
      alive++;

      confettiCtx.save();
      confettiCtx.globalAlpha = Math.max(0, p.life);
      confettiCtx.translate(p.x, p.y);
      confettiCtx.rotate(p.rot);
      confettiCtx.scale(1, Math.cos(p.tumble));
      confettiCtx.fillStyle = p.color;
      confettiCtx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
      confettiCtx.restore();
    }

    if (alive > 0) {
      confettiRaf = requestAnimationFrame(step);
    } else {
      confettiCtx.clearRect(0, 0, w, h);
      confettiRaf = 0;
    }
  };

  confettiRaf = requestAnimationFrame(step);
}

function triggerBlowOut() {
  if (flamesOut) return;
  stopMicListener();
  setFlamesState(true);
  launchConfettiBurst();

  const safeName = escapeHtml(APP_STATE.recipientName || "Bestie");
  if (cakeStatusText) {
    cakeStatusText.textContent = `Wish locked in! Happy Birthday, ${safeName}!`;
  }
  if (cakeWishHeadline) {
    cakeWishHeadline.textContent = `Make it the brightest year yet, ${safeName}.`;
  }
}

function relightCandles() {
  stopMicListener();
  setFlamesState(false);
  if (cakeStatusText) {
    cakeStatusText.textContent = "Blow into your mic or tap the cake to blow out the candles";
  }
}

async function startMicBlowDetection() {
  if (flamesOut) return;
  if (!navigator.mediaDevices?.getUserMedia) {
    if (cakeStatusText) {
      cakeStatusText.textContent = "Mic unavailable on this browser — tap the cake to blow out!";
    }
    return;
  }

  try {
    micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioCtx();
    const source = audioCtx.createMediaStreamSource(micStream);
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 256;
    source.connect(analyser);

    const data = new Uint8Array(analyser.frequencyBinCount);
    micMeterWrap?.classList.remove("hidden");
    if (cakeStatusText) {
      cakeStatusText.textContent = "Listening... blow gently toward your mic!";
    }

    const poll = () => {
      if (!analyser || flamesOut) return;
      analyser.getByteFrequencyData(data);
      let sum = 0;
      for (let i = 0; i < data.length; i++) sum += data[i];
      const avg = sum / data.length;

      const pct = Math.min(100, Math.round((avg / 75) * 100));
      if (micMeterBar) micMeterBar.style.width = `${pct}%`;

      // Bend & shrink flames dynamically with live breath intensity
      const windSkew = Math.min(28, (pct / 100) * 28);
      const flameScaleY = Math.max(0.55, 1 - (pct / 100) * 0.42);
      cakeSection?.querySelectorAll(".cake-flame").forEach((f) => {
        f.style.transform = `skewX(${windSkew.toFixed(1)}deg) scaleY(${flameScaleY.toFixed(2)})`;
      });

      if (avg > 42) {
        blowStrength += 1.6;
      } else {
        blowStrength = Math.max(0, blowStrength - 0.6);
      }

      if (blowStrength >= 10) {
        triggerBlowOut();
        return;
      }
      micRaf = requestAnimationFrame(poll);
    };

    micRaf = requestAnimationFrame(poll);
  } catch {
    if (cakeStatusText) {
      cakeStatusText.textContent = "Mic permission denied — tap the cake instead!";
    }
  }
}

export function initBirthdayCake() {
  cakeSection = document.getElementById("sec-cake");
  confettiCanvas = document.getElementById("cakeConfettiCanvas");
  confettiCtx = confettiCanvas?.getContext("2d");
  cakeCardBtn = document.getElementById("cakeInteractiveBtn");
  micBlowBtn = document.getElementById("micBlowBtn");
  tapBlowBtn = document.getElementById("tapBlowBtn");
  relightBtn = document.getElementById("relightCakeBtn");
  micMeterWrap = document.getElementById("micBlowMeterWrap");
  micMeterBar = document.getElementById("micBlowMeterBar");
  cakeStatusText = document.getElementById("cakeStatusText");
  cakeClosingCard = document.getElementById("cakeClosingCard");
  cakeWishHeadline = document.getElementById("cakeWishHeadline");

  if (!cakeSection) return;

  resizeConfettiCanvas();
  window.addEventListener("resize", resizeConfettiCanvas);

  cakeCardBtn?.addEventListener("click", triggerBlowOut);
  tapBlowBtn?.addEventListener("click", triggerBlowOut);
  micBlowBtn?.addEventListener("click", startMicBlowDetection);
  relightBtn?.addEventListener("click", relightCandles);

  // Interactive 3D perspective tilt as pointer moves over the cake section
  cakeSection.addEventListener("pointermove", (e) => {
    if (!cakeCardBtn || e.pointerType !== "mouse") return;
    const rect = cakeSection.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    cakeCardBtn.style.animation = "none";
    cakeCardBtn.style.transform = `rotateX(${(-ny * 18).toFixed(2)}deg) rotateY(${(nx * 22).toFixed(2)}deg) translateZ(12px)`;
  });

  cakeSection.addEventListener("pointerleave", () => {
    if (!cakeCardBtn) return;
    cakeCardBtn.style.animation = "";
    cakeCardBtn.style.transform = "";
  });
}
