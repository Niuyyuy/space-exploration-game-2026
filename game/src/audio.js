// Driftlight Survey — sound. Everything is synthesised with WebAudio, so the
// game ships no audio files. Sounds start only after the first user gesture,
// which is also when browsers allow audio.

export function createAudio() {
  let context = null;
  let master = null;

  function ensure() {
    if (context) return context;
    try {
      const Ctor = window.AudioContext ?? window.webkitAudioContext;
      if (!Ctor) return null;
      context = new Ctor();
      // One master gain so overlapping sounds never clip.
      master = context.createGain();
      master.gain.value = 0.9;
      master.connect(context.destination);
    } catch {
      return null;
    }
    return context;
  }

  function tone(startFreq, endFreq, seconds, kind, gainValue, delay) {
    const ctx = ensure();
    if (!ctx) return;
    if (ctx.state === 'suspended') void ctx.resume();
    const now = ctx.currentTime + (delay ?? 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = kind;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, endFreq), now + seconds);
    gain.gain.setValueAtTime(gainValue, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    osc.connect(gain);
    gain.connect(master ?? ctx.destination);
    osc.start(now);
    osc.stop(now + seconds + 0.02);
  }

  return {
    /** The player touched anything: unlock audio for the run. */
    unlock() { ensure(); },
    /** A ping leaves the ship: a low sonar sweep. */
    ping() { tone(620, 140, 0.5, 'sine', 0.16); },
    /** A ping's echo came back with a body on it. */
    found() { tone(880, 1320, 0.18, 'triangle', 0.12); tone(1320, 1760, 0.22, 'triangle', 0.1, 0.12); },
    /** A survey finished: a small rising chime. */
    surveyed() { tone(523, 523, 0.12, 'triangle', 0.12); tone(659, 659, 0.12, 'triangle', 0.12, 0.1); tone(784, 784, 0.2, 'triangle', 0.12, 0.2); },
    /** Fuel ran dry. */
    empty() { tone(220, 110, 0.35, 'sawtooth', 0.08); },
    /** A button or confirm press. */
    click() { tone(700, 900, 0.07, 'sine', 0.08); },
  };
}
