// Quay Lights Derby — sound: whistle, kick and crowd cheer from local files.
// One job: load the three original WAVs under assets/ and play them on events.
export function makeSound() {
  const sounds = {
    whistle: new Audio('assets/whistle.wav'),
    kick: new Audio('assets/kick.wav'),
    cheer: new Audio('assets/cheer.wav'),
  };
  for (const a of Object.values(sounds)) {
    a.preload = 'auto';
    a.volume = 0.6;
  }
  return { sounds, enabled: true };
}

export function playSound(sound, name) {
  if (!sound || !sound.enabled) return;
  const audio = sound.sounds[name];
  if (!audio) return;
  try {
    audio.currentTime = 0;
    const p = audio.play();
    if (p && typeof p.catch === 'function') p.catch(() => {});
  } catch {
    // Browsers block audio before the first gesture; the game still plays.
  }
}

export function unlockSound(sound) {
  if (!sound) return;
  for (const a of Object.values(sound.sounds)) {
    try {
      a.play().then(() => a.pause()).catch(() => {});
    } catch {
      // Ignore: audio unlock is best-effort.
    }
  }
}
