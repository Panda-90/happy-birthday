let audioCtx = null;
let isPlayingMusic = false;
let musicInterval = null;

function toggleAmbientMusic() {
  const playIcon = document.getElementById("playIcon");
  const pauseIcon = document.getElementById("pauseIcon");
  const eqBars = document.getElementById("eqBars");

  if (!isPlayingMusic) {
    if (!audioCtx) {
      const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AudioContextCtor();
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }
    isPlayingMusic = true;
    playIcon?.classList.add("hidden");
    pauseIcon?.classList.remove("hidden");
    eqBars?.classList.remove("eq-paused");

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
    musicInterval = setInterval(playStep, 520);
  } else {
    isPlayingMusic = false;
    clearInterval(musicInterval);
    playIcon?.classList.remove("hidden");
    pauseIcon?.classList.add("hidden");
    eqBars?.classList.add("eq-paused");
  }
}

export function initAudioPlayer() {
  const toggleBtn = document.getElementById("toggleMusicBtn");
  toggleBtn?.addEventListener("click", toggleAmbientMusic);
}
