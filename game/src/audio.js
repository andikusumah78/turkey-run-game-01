// All sound is synthesized with WebAudio at run time — no audio files, no
// network. Every call is guarded: with no user gesture yet (or no audio
// device, as in a screenshot run) the context stays silent and nothing throws.
let context = null;
let muted = false;

function audio() {
  if (muted) return null;
  try {
    if (!context) {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    }
    if (context.state === 'suspended') void context.resume();
    return context;
  } catch {
    return null;
  }
}

/** A short blip: frequency slides from `from` to `to` over `seconds`. */
function blip(from, to, seconds, type, volume, when = 0) {
  const ctx = audio();
  if (!ctx) return;
  try {
    const start = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), start + seconds);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + seconds + 0.02);
  } catch {
    // Sound is garnish; a failed blip never breaks the game.
  }
}

export const sounds = {
  /** Unlock audio on the first gesture so later sounds may play. */
  unlock() {
    audio();
  },
  mute() {
    muted = true;
  },
  gobble() {
    blip(320, 140, 0.09, 'square', 0.08);
    blip(300, 130, 0.09, 'square', 0.08, 0.11);
    blip(340, 150, 0.12, 'square', 0.09, 0.22);
  },
  jump() {
    blip(280, 520, 0.16, 'sine', 0.1);
  },
  land() {
    blip(160, 70, 0.1, 'triangle', 0.12);
  },
  corn() {
    blip(660, 990, 0.12, 'sine', 0.1);
    blip(990, 1320, 0.14, 'sine', 0.08, 0.09);
  },
  spotted() {
    blip(880, 880, 0.1, 'square', 0.11);
    blip(880, 880, 0.1, 'square', 0.11, 0.14);
    blip(1170, 1170, 0.16, 'square', 0.11, 0.28);
  },
  hurt() {
    blip(220, 60, 0.3, 'sawtooth', 0.14);
  },
  dash() {
    blip(300, 900, 0.18, 'sine', 0.07);
  },
  escape() {
    [523, 659, 784, 1047].forEach((note, i) => blip(note, note, 0.22, 'triangle', 0.1, i * 0.13));
  },
  caught() {
    [392, 330, 262, 196].forEach((note, i) => blip(note, note * 0.94, 0.26, 'triangle', 0.1, i * 0.16));
  },
};
