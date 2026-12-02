// Synthesised sound, no audio files: a sawtooth engine whose pitch follows
// speed, filtered-noise skid, countdown beeps, boost whoosh and a finish
// jingle. Everything starts on the first user gesture; M mutes.

export function createAudio() {
  let ctx = null;
  let engine = null;
  let engineGain = null;
  let skid = null;
  let skidGain = null;
  let muted = false;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    engine = ctx.createOscillator();
    engine.type = 'sawtooth';
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    engine.connect(filter).connect(engineGain).connect(ctx.destination);
    engine.start();

    const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    skid = ctx.createBufferSource();
    skid.buffer = noise;
    skid.loop = true;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 1400;
    skidGain = ctx.createGain();
    skidGain.gain.value = 0;
    skid.connect(band).connect(skidGain).connect(ctx.destination);
    skid.start();
    return true;
  }

  function beep(freq, seconds, type = 'square', volume = 0.12, delay = 0) {
    if (!ensure() || muted) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + seconds + 0.02);
  }

  return {
    unlock: ensure,
    toggleMute() {
      muted = !muted;
      if (engineGain) engineGain.gain.value = 0;
      if (skidGain) skidGain.gain.value = 0;
      return muted;
    },
    update(speed, drifting, racing) {
      if (!ctx || muted) return;
      const t = ctx.currentTime;
      engine.frequency.setTargetAtTime(55 + Math.abs(speed) * 0.55, t, 0.05);
      engineGain.gain.setTargetAtTime(racing ? 0.045 : 0, t, 0.08);
      skidGain.gain.setTargetAtTime(drifting ? 0.06 : 0, t, 0.05);
    },
    event(name) {
      if (name === 'count') beep(440, 0.16);
      else if (name === 'go') beep(880, 0.42, 'square', 0.16);
      else if (name === 'lap') { beep(660, 0.12, 'triangle', 0.14); beep(990, 0.16, 'triangle', 0.14, 0.1); }
      else if (name === 'boost') { beep(220, 0.3, 'sawtooth', 0.08); beep(440, 0.24, 'sawtooth', 0.06, 0.08); }
      else if (name === 'scrape' || name === 'bump') beep(120, 0.09, 'square', 0.07);
      else if (name === 'finish') [523, 659, 784, 1047].forEach((f, i) => beep(f, 0.24, 'triangle', 0.15, i * 0.14));
    },
  };
}
