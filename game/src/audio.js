// Sound effects, generated with the Web Audio API — no audio files, no network.
// The context is created on the first user gesture (browsers refuse audio before
// one), and every effect is a short burst of shaped noise or an oscillator sweep.

export function createAudio() {
  let context = null;
  let master = null;

  function ensure() {
    if (!context) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.35;
      master.connect(context.destination);
    }
    if (context.state === 'suspended') context.resume();
    return context;
  }

  function noiseBuffer(duration) {
    const length = Math.floor(context.sampleRate * duration);
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  function burst({ frequency = 120, duration = 0.12, type = 'sine', gain = 0.8, slideTo = null }) {
    const ctx = ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, now);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    amp.gain.setValueAtTime(gain, now);
    amp.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(amp);
    amp.connect(master);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function thump({ duration = 0.1, frequency = 900, gain = 0.5 }) {
    const ctx = ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer(duration);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(frequency, now);
    filter.frequency.exponentialRampToValueAtTime(120, now + duration);
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(gain, now);
    amp.gain.exponentialRampToValueAtTime(0.001, now + duration);
    source.connect(filter);
    filter.connect(amp);
    amp.connect(master);
    source.start(now);
  }

  return {
    /** Call from any keydown or click so the context exists before a sound is needed. */
    unlock() {
      ensure();
    },
    jab() {
      thump({ duration: 0.08, frequency: 1100, gain: 0.45 });
      burst({ frequency: 150, duration: 0.09, gain: 0.5, slideTo: 70 });
    },
    kick() {
      thump({ duration: 0.12, frequency: 800, gain: 0.6 });
      burst({ frequency: 110, duration: 0.13, gain: 0.6, slideTo: 45 });
    },
    special() {
      thump({ duration: 0.18, frequency: 1400, gain: 0.7 });
      burst({ frequency: 220, duration: 0.2, type: 'sawtooth', gain: 0.25, slideTo: 60 });
    },
    block() {
      burst({ frequency: 1400, duration: 0.05, type: 'square', gain: 0.18 });
    },
    jump() {
      burst({ frequency: 300, duration: 0.12, type: 'sine', gain: 0.15, slideTo: 600 });
    },
    round() {
      burst({ frequency: 660, duration: 0.12, gain: 0.35 });
      setTimeout(() => burst({ frequency: 880, duration: 0.18, gain: 0.35 }), 130);
    },
    ko() {
      burst({ frequency: 320, duration: 0.7, type: 'sawtooth', gain: 0.3, slideTo: 55 });
      thump({ duration: 0.4, frequency: 500, gain: 0.7 });
    },
  };
}
