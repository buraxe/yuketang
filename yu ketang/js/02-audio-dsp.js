/* 鱼课堂 — audio engine and pitch detection.
   Loaded by the main HTML in order; do not reorder. */
"use strict";
const __m2 = (() => {

// Audio graph: [mic | demo voice] → input gain → 55 Hz high-pass ×2 → 1 kHz low-pass → tap.
// The tap is an AudioWorklet that hands over every 10 ms of audio, so pitch
// analysis runs at a fixed rate whatever the screen refresh rate is (30 fps
// laptops, projectors and phones lost frames before). Browsers without
// AudioWorklet fall back to reading an AnalyserNode once per animation frame.
// Nothing is recorded or sent anywhere; samples are analysed and discarded.

const TAP_HOP = 480; // samples per message (10 ms at 48 kHz)

const TAP_SOURCE = `
class ToneTap extends AudioWorkletProcessor {
  constructor() { super(); this.buf = new Float32Array(${TAP_HOP}); this.n = 0; this.silence = new Float32Array(128); }
  process(inputs) {
    // With nothing connected (demo voice finished, no microphone) the input has
    // no channels: treat it as silence so utterances still end on time.
    const ch = (inputs[0] && inputs[0][0]) || this.silence;
    for (let i = 0; i < ch.length; i++) {
      this.buf[this.n++] = ch[i];
      if (this.n === this.buf.length) { this.port.postMessage(this.buf.slice(0)); this.n = 0; }
    }
    return true;
  }
}
registerProcessor('tone-tap', ToneTap);
`;

class AudioEngine {
  constructor() {
    this.ctx = null;
    this.stream = null;
    this.micSource = null;
    this.analyser = null;
    this.buffer = null;
    this.tap = null;          // AudioWorkletNode when available
    this.onSamples = null;    // callback(ring, hopSeconds, time) for each 10 ms of audio
    this.ring = null;
    this.samplesIn = 0;
  }

  /** Must be called from a user gesture (Safari / mobile autoplay rules). */
  ensureContext() {
    if (!this.ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new Ctx();
      this.input = this.ctx.createGain();
      // Two high-pass stages at 55 Hz: remove mains hum, desk rumble and breath pops
      const hp1 = this.ctx.createBiquadFilter();
      hp1.type = 'highpass';
      hp1.frequency.value = 55;
      hp1.Q.value = 0.707;
      const hp2 = this.ctx.createBiquadFilter();
      hp2.type = 'highpass';
      hp2.frequency.value = 55;
      hp2.Q.value = 0.707;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1000;
      lp.Q.value = 0.707;
      this.analyser = this.ctx.createAnalyser();
      // ~85 ms of history; the tracker reads only the newest ~45 ms
      this.analyser.fftSize = this.ctx.sampleRate > 50000 ? 8192 : 4096;
      this.analyser.smoothingTimeConstant = 0;
      this.input.connect(hp1);
      hp1.connect(hp2);
      hp2.connect(lp);
      lp.connect(this.analyser);
      this.buffer = new Float32Array(this.analyser.fftSize);
      this.ring = new Float32Array(this.analyser.fftSize);
      this.startTap(lp);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  async startTap(source) {
    if (!this.ctx.audioWorklet || typeof AudioWorkletNode === 'undefined') return;
    try {
      const url = URL.createObjectURL(new Blob([TAP_SOURCE], { type: 'application/javascript' }));
      await this.ctx.audioWorklet.addModule(url);
      const tap = new AudioWorkletNode(this.ctx, 'tone-tap', { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [1] });
      const sink = this.ctx.createGain();
      sink.gain.value = 0; // keep the node pulled by the graph without making sound
      source.connect(tap);
      tap.connect(sink);
      sink.connect(this.ctx.destination);
      tap.port.onmessage = (e) => this.receive(e.data);
      this.tap = tap;
    } catch (e) {
      this.tap = null; // fall back to per-frame analyser reads
    }
  }

  receive(chunk) {
    const ring = this.ring, n = chunk.length;
    ring.copyWithin(0, n);
    ring.set(chunk, ring.length - n);
    this.samplesIn += n;
    if (this.onSamples) this.onSamples(ring, n / this.ctx.sampleRate, this.ctx.currentTime);
  }

  /** True once the worklet is delivering audio. */
  get tapActive() { return !!this.tap && this.samplesIn > 0; }

  static micSupported() {
    return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia) && window.isSecureContext !== false;
  }

  /** Resolves 'ok' | 'denied' | 'insecure'. */
  async startMic() {
    this.ensureContext();
    if (!AudioEngine.micSupported()) return 'insecure';
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 },
      });
    } catch (e) {
      return 'denied';
    }
    this.micSource = this.ctx.createMediaStreamSource(this.stream);
    this.micSource.connect(this.input);
    return 'ok';
  }

  /** Mute or unmute the microphone without giving up the permission. */
  setMicEnabled(on) {
    if (this.stream) this.stream.getAudioTracks().forEach((t) => { t.enabled = on; });
  }

  stopMic() {
    if (this.micSource) this.micSource.disconnect();
    if (this.stream) this.stream.getTracks().forEach((t) => t.stop());
    this.micSource = null;
    this.stream = null;
  }

  get hasMic() { return !!this.micSource; }

  read() {
    if (!this.analyser) return null;
    if (this.analyser.getFloatTimeDomainData) this.analyser.getFloatTimeDomainData(this.buffer);
    return this.buffer;
  }

  get sampleRate() { return this.ctx ? this.ctx.sampleRate : 48000; }
  get now() { return this.ctx ? this.ctx.currentTime : performance.now() / 1000; }
}

return { AudioEngine };
})();

const __m3 = (() => {

// F0 estimation with YIN (de Cheveigné & Kawahara, 2002).
// Frames arrive at the device rate, are decimated to ~12 kHz (the audio graph
// low-passes at 1 kHz first), and YIN picks the first CMND dip under threshold.

function decimate(input, factor, out) {
  const n = Math.floor(input.length / factor);
  const o = out && out.length === n ? out : new Float32Array(n);
  for (let i = 0, j = 0; i < n; i++, j += factor) {
    let s = 0;
    for (let k = 0; k < factor; k++) s += input[j + k];
    o[i] = s / factor;
  }
  return o;
}

/**
 * YIN on one frame. Returns { f0, clarity } where clarity = 1 - CMND(tau*).
 */
function yin(x, sampleRate, opts, scratch) {
  const tauMin = Math.max(2, Math.floor(sampleRate / opts.fMax));
  let tauMax = Math.ceil(sampleRate / opts.fMin);
  const W = Math.max(8, x.length - tauMax - 2);
  tauMax = Math.min(tauMax, x.length - W - 2);
  const d = scratch && scratch.length >= tauMax + 2 ? scratch : new Float32Array(tauMax + 2);

  // Difference function + cumulative mean normalisation in one pass
  d[0] = 1;
  let running = 0;
  for (let tau = 1; tau <= tauMax + 1; tau++) {
    let sum = 0;
    for (let j = 0; j < W; j++) {
      const diff = x[j] - x[j + tau];
      sum += diff * diff;
    }
    running += sum;
    d[tau] = running > 0 ? (sum * tau) / running : 1;
  }

  // Absolute threshold: first dip under threshold, then walk to its local minimum
  let best = -1;
  for (let tau = tauMin; tau <= tauMax; tau++) {
    if (d[tau] < opts.yinThreshold) {
      while (tau + 1 <= tauMax && d[tau + 1] < d[tau]) tau++;
      best = tau;
      break;
    }
  }
  if (best < 0) {
    // No dip under threshold: take the global minimum, clarity will be low
    let min = Infinity;
    for (let tau = tauMin; tau <= tauMax; tau++) {
      if (d[tau] < min) { min = d[tau]; best = tau; }
    }
  }

  // Sub-harmonic guard. During onsets, offsets and loudness changes the dip at
  // the true period can sit just above the threshold while a dip at 2x..8x the
  // period sneaks under it, giving a pitch several octaves too low. If a dip at
  // best/k is nearly as deep, the shorter lag is the real period.
  for (let k = 8; k >= 2; k--) {
    const center = best / k;
    if (center < tauMin) continue;
    const r = Math.max(2, Math.round(center * 0.06));
    let loc = -1, v = Infinity;
    for (let t = Math.max(tauMin, Math.floor(center - r)); t <= Math.min(tauMax, Math.ceil(center + r)); t++) {
      if (d[t] < v) { v = d[t]; loc = t; }
    }
    if (loc > 0 && v < 0.45 && v < d[best] + 0.15 && d[loc - 1] >= v && d[loc + 1] >= v) {
      best = loc;
      break;
    }
  }

  // A "minimum" on the edge of the search range is not a periodicity dip
  if (best >= tauMax - 1 || best <= tauMin) return { f0: sampleRate / best, clarity: 0 };

  // Parabolic interpolation around the chosen lag
  const a = d[best - 1], b = d[best], c = d[best + 1];
  const denom = a - 2 * b + c;
  let shift = denom > 1e-9 ? (0.5 * (a - c)) / denom : 0;
  if (shift > 1) shift = 1; else if (shift < -1) shift = -1;

  return { f0: sampleRate / (best + shift), clarity: 1 - Math.min(1, b) };
}

/**
 * Stateful per-frame analyser: level gate with an adaptive noise floor + YIN.
 */
class PitchTracker {
  constructor(sampleRate, pitchCfg) {
    this.cfg = { ...pitchCfg };
    this.factor = Math.max(1, Math.round(sampleRate / pitchCfg.targetRate));
    this.rate = sampleRate / this.factor;
    this.noiseFloor = 0.0004;
    this.sensitivity = 1;
    this.steadyTime = 0; // seconds of uninterrupted voicing
    this.dec = null;
    this.scratch = new Float32Array(Math.ceil(this.rate / pitchCfg.fMin) + 4);
  }

  setSensitivity(mult) { this.sensitivity = mult; }

  /** Raw samples needed per analysis: a 25 ms YIN window plus the longest lag. */
  get frameLength() {
    const w = Math.ceil(0.025 * this.rate);
    const tauMax = Math.ceil(this.rate / this.cfg.fMin);
    return (w + tauMax + 2) * this.factor;
  }

  /** buffer: newest samples; dt: seconds since the previous call (for level tracking). */
  analyze(buffer, dt = 1 / 60) {
    // Use only the newest ~45 ms: short enough to follow fast tone glides,
    // long enough for two periods of a low voice.
    const need = this.frameLength;
    const frame = buffer.length > need ? buffer.subarray(buffer.length - need) : buffer;
    const n = frame.length;
    let s = 0;
    for (let i = 0; i < n; i++) s += frame[i] * frame[i];
    const rms = Math.sqrt(s / n);

    this.dec = decimate(frame, this.factor, this.dec);
    const { f0, clarity } = yin(this.dec, this.rate, this.cfg, this.scratch);

    const gate = Math.max(this.cfg.minRms * this.sensitivity, this.noiseFloor * this.cfg.noiseRatio);
    const inRange = f0 >= this.cfg.fMin && f0 <= this.cfg.fMax;
    const voiced = rms > gate && clarity >= this.cfg.minClarity && inRange;

    // Background level by minimum statistics: falls quickly to quiet moments,
    // rises slowly (~6 s) so a spoken syllable barely moves it, but a fan or
    // a noisy room is learned within seconds.
    const k = (tau) => 1 - Math.exp(-dt / tau);
    if (!voiced) {
      this.noiseFloor += (rms - this.noiseFloor) * (rms < this.noiseFloor ? k(0.08) : k(6));
    }
    // Periodic sound that never stops (mains hum, a running machine) is not
    // speech: after 2.5 s of uninterrupted voicing, learn its level as background.
    this.steadyTime = voiced ? this.steadyTime + dt : 0;
    if (this.steadyTime > 2.5) this.noiseFloor += (rms - this.noiseFloor) * k(0.5);
    this.noiseFloor = Math.min(0.05, Math.max(0.00005, this.noiseFloor));
    return { voiced, f0, clarity, rms, gate };
  }
}

return { decimate, yin, PitchTracker };
})();

