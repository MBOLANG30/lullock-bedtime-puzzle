// Lullock's sound: a soft WebAudio pad and a chime for each settled star.
// Nothing is loaded from anywhere: every sound is a sine oscillator made
// here, in the browser. Audio starts only after the player's first gesture
// (browsers forbid sound before that), and its loudness always follows the
// dimming — as the scene darkens, the pad quietly gets softer too.
import { AUDIO } from './config.js';

export class LullabyAudio {
  constructor() {
    this.context = null;
    this.padGain = null;
    this.level = 0;
  }

  // Create the audio graph on the first gesture. Safe to call again: it
  // does nothing once the pad is playing.
  ensure() {
    if (this.context) {
      if (this.context.state === 'suspended') this.context.resume();
      return;
    }
    const Ctor = window.AudioContext ?? window.webkitAudioContext;
    if (!Ctor) return;
    const ctx = new Ctor();
    this.context = ctx;
    const gain = ctx.createGain();
    gain.gain.value = AUDIO.padGain * AUDIO.gains[this.level];
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 640;
    filter.connect(gain);
    gain.connect(ctx.destination);
    this.padGain = gain;
    // Three low sines, slightly detuned, breathing almost imperceptibly.
    for (const [index, freq] of AUDIO.padNotes.entries()) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      osc.detune.value = index === 1 ? 4 : -3;
      const voice = ctx.createGain();
      voice.gain.value = index === 2 ? 0.25 : 0.5;
      osc.connect(voice);
      voice.connect(filter);
      osc.start();
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.07 + index * 0.02;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 0.08;
      lfo.connect(lfoGain);
      lfoGain.connect(voice.gain);
      lfo.start();
    }
  }

  // Follow the dimming: `level` is 0 (opening) to 4 (breathing cue). The
  // change glides over two seconds — never a sudden jump in volume.
  setLevel(level) {
    this.level = Math.max(0, Math.min(AUDIO.gains.length - 1, level));
    if (!this.context || !this.padGain) return;
    const target = AUDIO.padGain * AUDIO.gains[this.level];
    this.padGain.gain.setTargetAtTime(target, this.context.currentTime, 0.8);
  }

  // One soft chime when a lantern settles on its star: a sine that fades
  // out slowly, with a quiet fifth above it.
  chime(freq) {
    if (!this.context) return;
    const now = this.context.currentTime;
    const out = this.context.createGain();
    out.gain.setValueAtTime(0, now);
    out.gain.linearRampToValueAtTime(0.16, now + 0.03);
    out.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);
    out.connect(this.context.destination);
    for (const [mult, vol] of [[1, 1], [1.5, 0.25]]) {
      const osc = this.context.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq * mult;
      const voice = this.context.createGain();
      voice.gain.value = vol;
      osc.connect(voice);
      voice.connect(out);
      osc.start(now);
      osc.stop(now + 2.5);
    }
  }
}
