import { APP_STATE } from "../config/state.js";
import { formatOrdinal } from "../utils/helpers.js";

let curtainLeft;
let curtainRight;
let candleNumberBtn;
let currentAgeDisplay;
let candleHintText;
let countdownProgressBar;
let celebrationBackdrop;
let balloonsLayer;
let happyBirthdayArc;
let cakeBadge;
let scrollDownPrompt;
let emberCanvas;
let emberCtx;

let candleState = "counting";
let countdownTimers = [];
let particles = [];

function resizeEmberCanvas() {
  if (!emberCanvas) return;
  emberCanvas.width = window.innerWidth;
  emberCanvas.height = window.innerHeight;
}

export function spawnEmbers(count = 45, isConfetti = false) {
  if (!emberCanvas) return;
  const cx = emberCanvas.width / 2;
  const cy = emberCanvas.height / 2;
  const spreadX = Math.min(emberCanvas.width * 0.85, isConfetti ? 360 : 170);
  const confettiColors = ["#38bdf8", "#fb7185", "#fbbf24", "#34d399", "#c084fc", "#f97316"];

  for (let i = 0; i < count; i++) {
    particles.push({
      x: cx + (Math.random() - 0.5) * spreadX,
      y: cy + (Math.random() - 0.5) * 90,
      vx: (Math.random() - 0.5) * (isConfetti ? 6 : 2.5),
      vy: isConfetti ? -Math.random() * 6 - 2 : -Math.random() * 3.5 - 1.2,
      size: isConfetti ? Math.random() * 6 + 4 : Math.random() * 3.5 + 1.5,
      alpha: 1,
      color: isConfetti
        ? confettiColors[Math.floor(Math.random() * confettiColors.length)]
        : Math.random() > 0.4
          ? "#ff9e2c"
          : "#ff4500",
      isConfetti
    });
  }
}

function animateEmbers() {
  if (!emberCtx || !emberCanvas) return;
  emberCtx.clearRect(0, 0, emberCanvas.width, emberCanvas.height);

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    if (p.isConfetti) p.vy += 0.12;
    p.alpha -= p.isConfetti ? 0.008 : 0.016;

    if (p.alpha <= 0) {
      particles.splice(i, 1);
      continue;
    }

    emberCtx.save();
    emberCtx.globalAlpha = p.alpha;
    emberCtx.fillStyle = p.color;
    emberCtx.shadowBlur = p.isConfetti ? 0 : 12;
    emberCtx.shadowColor = p.color;
    emberCtx.beginPath();
    if (p.isConfetti) {
      emberCtx.fillRect(p.x, p.y, p.size, p.size * 0.6);
    } else {
      emberCtx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      emberCtx.fill();
    }
    emberCtx.restore();
  }

  requestAnimationFrame(animateEmbers);
}

export function startTheaterIntro() {
  if (!curtainLeft) return;
  countdownTimers.forEach(clearTimeout);
  countdownTimers = [];

  candleState = "counting";
  curtainLeft.classList.remove("open");
  curtainRight.classList.remove("open");
  currentAgeDisplay.classList.remove("burning-number");
  currentAgeDisplay.style.opacity = "1";
  celebrationBackdrop.style.opacity = "0";
  balloonsLayer.style.opacity = "0";
  happyBirthdayArc.classList.add("hidden");
  cakeBadge.classList.add("hidden");
  scrollDownPrompt.classList.add("hidden");

  const prevAge = Math.max(1, APP_STATE.targetAge - 1);
  const startRoll = prevAge * 2;
  currentAgeDisplay.textContent = startRoll;
  countdownProgressBar.style.width = "30%";
  candleHintText.classList.remove("text-amber-300");
  candleHintText.textContent = "Opening the stage...";

  countdownTimers.push(
    setTimeout(() => {
      curtainLeft.classList.add("open");
      curtainRight.classList.add("open");
    }, 350)
  );

  countdownTimers.push(
    setTimeout(() => {
      currentAgeDisplay.textContent = APP_STATE.targetAge;
      countdownProgressBar.style.width = "65%";
    }, 1350)
  );

  countdownTimers.push(
    setTimeout(() => {
      currentAgeDisplay.textContent = prevAge;
      countdownProgressBar.style.width = "100%";
      candleHintText.textContent = `Tap ${prevAge} to ignite the birthday madness! 🔥`;
      candleHintText.classList.add("text-amber-300");
      candleState = "ready";
    }, 2150)
  );
}

export function initTheaterCountdown() {
  curtainLeft = document.getElementById("curtainLeft");
  curtainRight = document.getElementById("curtainRight");
  candleNumberBtn = document.getElementById("candleNumberBtn");
  currentAgeDisplay = document.getElementById("currentAgeDisplay");
  candleHintText = document.getElementById("candleHintText");
  countdownProgressBar = document.getElementById("countdownProgressBar");
  celebrationBackdrop = document.getElementById("celebrationBackdrop");
  balloonsLayer = document.getElementById("balloonsLayer");
  happyBirthdayArc = document.getElementById("happyBirthdayArc");
  cakeBadge = document.getElementById("cakeBadge");
  scrollDownPrompt = document.getElementById("scrollDownPrompt");
  emberCanvas = document.getElementById("emberCanvas");
  emberCtx = emberCanvas?.getContext("2d");

  window.addEventListener("resize", resizeEmberCanvas);
  resizeEmberCanvas();
  animateEmbers();

  candleNumberBtn?.addEventListener("click", () => {
    if (candleState !== "ready") return;
    candleState = "burning";
    candleHintText.textContent = "Make a wish... ✨";

    currentAgeDisplay.classList.add("burning-number");
    const emberBurst = setInterval(() => spawnEmbers(16, false), 140);

    setTimeout(() => {
      clearInterval(emberBurst);
      currentAgeDisplay.classList.remove("burning-number");
      currentAgeDisplay.textContent = APP_STATE.targetAge;
      currentAgeDisplay.style.opacity = "1";

      candleState = "celebrating";
      celebrationBackdrop.style.opacity = "1";
      balloonsLayer.style.opacity = "1";
      happyBirthdayArc.classList.remove("hidden");
      cakeBadge.classList.remove("hidden");
      scrollDownPrompt.classList.remove("hidden");
      candleHintText.textContent = `Happy ${formatOrdinal(APP_STATE.targetAge)} Birthday, ${APP_STATE.recipientName}! 🔥🎉`;
      spawnEmbers(90, true);
    }, 1850);
  });

  document.getElementById("replayIntroBtn")?.addEventListener("click", startTheaterIntro);
}
