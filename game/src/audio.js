// WebAudio rotor, wind and crew calls. Everything is synthesised; no audio files ship.

export function createAudio() {
  let ctx = null;
  let master = null;
  let rotorOsc = null;
  let rotorGain = null;
  let windGain = null;
  let muted = false;

  function start() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    ctx = new AudioCtor();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);

    // Rotor chop: a low sawtooth amplitude-gated at blade-pass rate.
    rotorOsc = ctx.createOscillator();
    rotorOsc.type = 'sawtooth';
    rotorOsc.frequency.value = 41;
    const rotorFilter = ctx.createBiquadFilter();
    rotorFilter.type = 'lowpass';
    rotorFilter.frequency.value = 320;
    rotorGain = ctx.createGain();
    rotorGain.gain.value = 0.05;
    const chop = ctx.createOscillator();
    chop.type = 'square';
    chop.frequency.value = 13.5;
    const chopGain = ctx.createGain();
    chopGain.gain.value = 0.035;
    chop.connect(chopGain);
    chopGain.connect(rotorGain.gain);
    rotorOsc.connect(rotorFilter);
    rotorFilter.connect(rotorGain);
    rotorGain.connect(master);
    rotorOsc.start();
    chop.start();

    // Wind: filtered noise whose level follows airspeed.
    const noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    noise.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 620;
    windFilter.Q.value = 0.7;
    windGain = ctx.createGain();
    windGain.gain.value = 0.015;
    noise.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(master);
    noise.start();
  }

  function tone(freq, seconds, type = 'sine', level = 0.12, when = 0) {
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const t0 = ctx.currentTime + when;
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(level, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.02);
  }

  return {
    start,
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    update(flight, winching) {
      if (!ctx) return;
      rotorOsc.frequency.value = 34 + flight.rotor * 0.09;
      rotorGain.gain.value = 0.035 + flight.collective * 0.045;
      windGain.gain.value = 0.008 + (flight.speed / 118) * 0.05;
      if (winching && Math.random() < 0.06) tone(1180, 0.07, 'square', 0.03);
    },
    rescued() {
      tone(660, 0.16, 'sine', 0.14);
      tone(880, 0.2, 'sine', 0.14, 0.14);
      tone(1320, 0.34, 'sine', 0.12, 0.3);
    },
    warning() {
      tone(196, 0.18, 'square', 0.07);
      tone(196, 0.18, 'square', 0.07, 0.24);
    },
    touchdown(good) {
      tone(good ? 523 : 147, 0.4, 'triangle', 0.16);
      if (good) tone(784, 0.5, 'triangle', 0.14, 0.18);
    },
    click() {
      tone(920, 0.06, 'sine', 0.06);
    },
  };
}
