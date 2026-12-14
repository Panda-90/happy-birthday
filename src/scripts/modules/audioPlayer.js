const SONG_SRC = "./assets/audio/WhatsApp%20Audio%202026-12-14%20at%207.27.46%20PM.mp4";

let bgAudio = null;
let audioCtx = null;
let isPlayingMusic = false;
let musicInterval = null;

function setPlayingUI(playing) {
  const playIcon = document.getElementById("playIcon");
  const pauseIcon = document.getElementById("pauseIcon");
  const eqBars = document.getElementById("eqBars");
  isPlayingMusic = playing;
  if (playing) {
    playIcon?.classList.add("hidden");
    pauseIcon?.classList.remove("hidden");
    eqBars?.classList.remove("eq-paused");
  } else {
    playIcon?.classList.remove("hidden");
    pauseIcon?.classList.add("hidden");
    eqBars?.classList.add("eq-paused");
  }
}

function startFallbackSynth() {
  if (!audioCtx) {
    const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioContextCtor();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume();
  }
  setPlayingUI(true);

  const notes = [261.63, 329.63, 392.0, 493.88, 392.0, 329.63, 293.66, 349.23];
  let step = 0;

  const playStep = () => {
    if (!isPlayingMusic || !audioCtx) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(notes[step % notes.length], now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.045, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.65);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.68);
    step++;
  };

  playStep();
  clearInterval(musicInterval);
  musicInterval = setInterval(playStep, 520);
}

function ensureBgAudio() {
  if (!bgAudio) {
    bgAudio = new Audio(SONG_SRC);
    bgAudio.loop = true;
    bgAudio.preload = "auto";
    bgAudio.addEventListener("ended", () => {
      if (!bgAudio.loop) setPlayingUI(false);
    });
  }
  return bgAudio;
}

async function startMusic({ fallbackToSynth = true } = {}) {
  if (isPlayingMusic) return true;
  const audio = ensureBgAudio();
  try {
    await audio.play();
    setPlayingUI(true);
    return true;
  } catch (err) {
    if (fallbackToSynth && err?.name !== "NotAllowedError") {
      startFallbackSynth();
      return true;
    }
    return false;
  }
}

function stopMusic() {
  if (bgAudio && !bgAudio.paused) {
    bgAudio.pause();
  }
  clearInterval(musicInterval);
  setPlayingUI(false);
}

async function toggleAmbientMusic() {
  if (!isPlayingMusic) {
    await startMusic({ fallbackToSynth: true });
  } else {
    stopMusic();
  }
}

export function initAudioPlayer() {
  const toggleBtn = document.getElementById("toggleMusicBtn");
  let userPaused = false;

  const cleanupAutoplayListeners = () => {
    document.removeEventListener("pointerdown", handleFirstInteraction);
    document.removeEventListener("touchstart", handleFirstInteraction);
    document.removeEventListener("keydown", handleFirstInteraction);
  };

  const handleFirstInteraction = async (e) => {
    if (userPaused || isPlayingMusic) {
      cleanupAutoplayListeners();
      return;
    }
    if (toggleBtn && e.target instanceof Node && toggleBtn.contains(e.target)) {
      cleanupAutoplayListeners();
      return;
    }
    const started = await startMusic({ fallbackToSynth: true });
    if (started) {
      cleanupAutoplayListeners();
    }
  };

  toggleBtn?.addEventListener("click", async () => {
    if (isPlayingMusic) {
      userPaused = true;
      cleanupAutoplayListeners();
    }
    await toggleAmbientMusic();
  });

  // Try immediate autoplay; if browser blocks it, start on first tap/key anywhere
  startMusic({ fallbackToSynth: false }).then((started) => {
    if (started) {
      cleanupAutoplayListeners();
    } else if (!userPaused) {
      document.addEventListener("pointerdown", handleFirstInteraction, { passive: true });
      document.addEventListener("touchstart", handleFirstInteraction, { passive: true });
      document.addEventListener("keydown", handleFirstInteraction, { passive: true });
    }
  });
}
