// Use an original startup WAV when provided. Keep the synthesized fallback otherwise.
const startup = Object.values(
  import.meta.glob<string>('./sounds/startup*.wav', { eager: true, query: '?url', import: 'default' }),
)[0];
let recording: HTMLAudioElement | undefined;
let context: AudioContext | undefined;
let output: GainNode | undefined;

export function whenPowerAudioRuns(play: () => void) {
  const audio = context;
  if (!audio) return;
  const ready = () => {
    if (audio.state === 'running') play();
  };
  audio.addEventListener('statechange', ready);
  ready();
  return () => audio.removeEventListener('statechange', ready);
}

export function unlockPowerAudio() {
  try {
    if (!context || context.state === 'closed') context = new AudioContext();
    if (context.state !== 'running') void context.resume().catch(() => {});
  } catch {
    // The portfolio also works in browsers without Web Audio.
  }
}

export function stopPowerSound() {
  recording?.pause();
  recording = undefined;
  output?.disconnect();
  output = undefined;
}

export function playPowerSound(starting: boolean, gesture = true) {
  try {
    if (!context || context.state === 'closed') context = new AudioContext();
    if (context.state !== 'running') {
      if (!gesture) return false;
      unlockPowerAudio();
    }
    stopPowerSound();
    const src = starting ? startup : '/sounds/tada.wav';
    if (src) {
      recording = new Audio(src);
      void recording.play().catch((e) => {
        if (e.name !== 'AbortError') console.warn('Power sound failed', e);
      });
      return true;
    }
    const audio = context;
    const now = audio.currentTime;
    const duration = 1.95;
    output = audio.createGain();
    output.connect(audio.destination);
    output.gain.setValueAtTime(0, now);
    output.gain.linearRampToValueAtTime(0.28, now + 0.055);
    output.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    for (const [ratio, level] of [
      [1, 1],
      [1.006, 0.44],
      [2, 0.43],
      [3.02, 0.25],
      [4.09, 0.12],
      [6.15, 0.06],
    ]) {
      const voice = audio.createOscillator();
      const partial = audio.createGain();
      partial.gain.value = level;
      voice.frequency.setValueAtTime(215 * ratio, now);
      voice.frequency.exponentialRampToValueAtTime(432 * ratio, now + 0.18);
      voice.connect(partial).connect(output);
      voice.start(now);
      voice.stop(now + duration);
    }
    return true;
  } catch {
    return false;
  }
}
