// Ember Isle — sound, all synthesized with WebAudio: no audio files.
// A tiny synth: short shaped noise bursts and sine blips for chopping,
// gathering, eating, building, hurt and the wolves' howl at nightfall.

'use strict';

const Sound = (() => {
  let ctx = null;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, gain, slideTo) {
    const ac = ensure(); if (!ac) return;
    const t = ac.currentTime;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(gain || 0.12, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(ac.destination);
    osc.start(t); osc.stop(t + dur);
  }

  function noise(dur, gain, freq) {
    const ac = ensure(); if (!ac) return;
    const t = ac.currentTime;
    const len = Math.max(1, (dur * ac.sampleRate) | 0);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource(); src.buffer = buf;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = freq || 900;
    const g = ac.createGain(); g.gain.value = gain || 0.15;
    src.connect(filter).connect(g).connect(ac.destination);
    src.start(t);
  }

  return {
    unlock: ensure,
    chop() { noise(0.09, 0.22, 700); tone(140, 0.07, 'square', 0.05); },
    gather() { tone(520, 0.09, 'sine', 0.1, 760); },
    splash() { noise(0.16, 0.12, 1400); },
    eat() { tone(300, 0.08, 'sine', 0.1, 210); setTimeout(() => tone(340, 0.08, 'sine', 0.09, 240), 90); },
    craft() { tone(660, 0.07, 'triangle', 0.11); setTimeout(() => tone(880, 0.09, 'triangle', 0.11), 70); },
    place() { noise(0.08, 0.18, 500); tone(180, 0.1, 'triangle', 0.1); },
    hurt() { tone(160, 0.16, 'sawtooth', 0.12, 90); },
    howl() { tone(392, 0.7, 'sine', 0.07, 587); setTimeout(() => tone(415, 0.9, 'sine', 0.06, 622), 500); },
    win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.11), i * 130)); },
    lose() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.26, 'triangle', 0.1), i * 150)); },
  };
})();
