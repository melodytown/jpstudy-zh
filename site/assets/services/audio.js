let audioEl = null;
export function playAudio(file) {
  if (!file) return;
  if (!audioEl) audioEl = new Audio();
  audioEl.src = `media/${file}`;
  audioEl.currentTime = 0;
  audioEl.play().catch(() => {});
}

export function stopPlayback() {
  audioEl?.pause();
  if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
}
