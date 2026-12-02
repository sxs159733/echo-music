/* 回声 Echo · Web Audio 合成引擎
   - 加法/FM/Karplus-Strong/滤波合成，覆盖多种乐器音色
   - 旋律调度、实时按键、节拍器、鼓组、混响
   所有声音均由浏览器实时合成，无需音频资源。 */
(function () {
  "use strict";

  let ctx = null;
  let master, comp, convolver, wet, dry;
  let noiseBuffer = null;
  const liveVoices = new Set();
  let volume = 0.85;
  let muted = false;

  const NOTE_INDEX = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

  function midiToFreq(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  function nameToMidi(name) {
    if (!name || name === "R") return null;
    const m = /^([A-Ga-g])([#b]?)(-?\d)$/.exec(name.trim());
    if (!m) return null;
    let semi = NOTE_INDEX[m[1].toUpperCase()];
    if (m[2] === "#") semi += 1;
    if (m[2] === "b") semi -= 1;
    return 12 * (parseInt(m[3], 10) + 1) + semi;
  }

  const MIDI_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
  function midiToName(m) {
    return MIDI_NAMES[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1);
  }

  function parseNotes(str) {
    const tokens = String(str || "").trim().split(/\s+/).filter(Boolean);
    const out = [];
    let t = 0;
    for (const tok of tokens) {
      const parts = tok.split(":");
      const beats = parts.length > 1 ? parseFloat(parts[1]) : 1;
      if (!isFinite(beats) || beats <= 0) continue;
      const midi = parts[0] === "R" ? null : nameToMidi(parts[0]);
      out.push({ midi, beats, start: t, name: parts[0] });
      t += beats;
    }
    return out;
  }

  function makeNoiseBuffer() {
    const len = Math.floor(ctx.sampleRate * 2);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  function makeImpulse(seconds, decay) {
    const rate = ctx.sampleRate;
    const len = Math.floor(rate * seconds);
    const buf = ctx.createBuffer(2, len, rate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < len; i++) {
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
      }
    }
    return buf;
  }

  function unlock() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : volume;
      comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 24;
      comp.ratio.value = 4;
      comp.attack.value = 0.003;
      comp.release.value = 0.25;

      convolver = ctx.createConvolver();
      convolver.buffer = makeImpulse(2.8, 2.6);
      wet = ctx.createGain();
      wet.gain.value = 0.16;
      dry = ctx.createGain();
      dry.gain.value = 1;

      dry.connect(comp);
      convolver.connect(wet);
      wet.connect(comp);
      comp.connect(master);
      master.connect(ctx.destination);
      noiseBuffer = makeNoiseBuffer();
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  function out(node, amount) {
    node.connect(dry);
    if (amount && amount > 0) {
      const send = ctx.createGain();
      send.gain.value = amount;
      node.connect(send);
      send.connect(convolver);
    }
  }

  function panner(midi) {
    if (ctx.createStereoPanner) {
      const p = ctx.createStereoPanner();
      p.pan.value = Math.max(-0.35, Math.min(0.35, (midi - 60) / 90));
      return p;
    }
    return null;
  }

  /* ---------------- 音色配置 ---------------- */
  const SUSTAINED = {
    strings:  { osc: ["sawtooth", "sawtooth"], detune: 7, filter: 2400, q: 0.7, attack: 0.18, decay: 0.25, sustain: 0.62, release: 0.55, vibrato: 4.6, vibDepth: 5, sub: 0.12, verb: 0.26 },
    cello:    { osc: ["sawtooth", "sawtooth"], detune: 5, filter: 1500, q: 0.8, attack: 0.12, decay: 0.2, sustain: 0.66, release: 0.45, vibrato: 4.8, vibDepth: 6, sub: 0.2, verb: 0.24 },
    erhu:     { osc: ["sawtooth", "triangle"], detune: 4, filter: 2100, q: 1.4, band: 1500, attack: 0.08, decay: 0.15, sustain: 0.6, release: 0.35, vibrato: 5.6, vibDepth: 14, verb: 0.22 },
    morin:    { osc: ["sawtooth", "triangle"], detune: 3, filter: 1100, q: 0.9, attack: 0.26, decay: 0.3, sustain: 0.66, release: 0.6, vibrato: 4.2, vibDepth: 10, sub: 0.18, verb: 0.28 },
    flute:    { osc: ["sine", "triangle"], detune: 2, filter: 5200, q: 0.4, attack: 0.07, decay: 0.12, sustain: 0.72, release: 0.25, vibrato: 5.0, vibDepth: 4, breath: 0.05, verb: 0.2 },
    dizi:     { osc: ["sine", "triangle"], detune: 1, filter: 6200, q: 0.5, attack: 0.03, decay: 0.08, sustain: 0.7, release: 0.2, vibrato: 5.4, vibDepth: 5, breath: 0.09, verb: 0.18 },
    xiao:     { osc: ["sine", "sine"], detune: 2, filter: 2600, q: 0.5, attack: 0.14, decay: 0.15, sustain: 0.7, release: 0.35, vibrato: 4.4, vibDepth: 4, breath: 0.1, verb: 0.24 },
    hulusi:   { osc: ["sine", "triangle"], detune: 1.5, filter: 4200, q: 0.6, attack: 0.06, decay: 0.1, sustain: 0.7, release: 0.3, vibrato: 5.2, vibDepth: 6, breath: 0.05, verb: 0.2 },
    clarinet: { osc: ["square", "sine"], detune: 2, filter: 2800, q: 0.9, attack: 0.05, decay: 0.1, sustain: 0.68, release: 0.22, vibrato: 4.4, vibDepth: 3, breath: 0.02, verb: 0.16 },
    oboe:     { osc: ["sawtooth", "sawtooth"], detune: 3, filter: 3000, q: 1.2, band: 1700, attack: 0.04, decay: 0.1, sustain: 0.66, release: 0.22, vibrato: 5.2, vibDepth: 5, verb: 0.18 },
    bassoon:  { osc: ["sawtooth", "triangle"], detune: 2, filter: 1100, q: 0.9, attack: 0.06, decay: 0.12, sustain: 0.62, release: 0.25, vibrato: 4.0, vibDepth: 4, sub: 0.15, verb: 0.18 },
    sax:      { osc: ["sawtooth", "square"], detune: 4, filter: 2600, q: 1.1, band: 1300, attack: 0.05, decay: 0.12, sustain: 0.66, release: 0.28, vibrato: 5.1, vibDepth: 9, verb: 0.2 },
    reed:     { osc: ["sawtooth", "sawtooth"], detune: 11, filter: 2200, q: 0.8, attack: 0.035, decay: 0.1, sustain: 0.7, release: 0.18, vibrato: 4.8, vibDepth: 4, verb: 0.14 },
    sheng:    { osc: ["sawtooth", "sine"], detune: 5, filter: 2400, q: 1.0, attack: 0.05, decay: 0.1, sustain: 0.68, release: 0.25, vibrato: 5.0, vibDepth: 4, verb: 0.18 },
    trumpet:  { osc: ["sawtooth", "square"], detune: 3, filter: 4200, q: 0.9, filterEnv: [900, 4200, 0.09], attack: 0.03, decay: 0.12, sustain: 0.62, release: 0.2, vibrato: 5.0, vibDepth: 4, verb: 0.2 },
    horn:     { osc: ["sawtooth", "triangle"], detune: 3, filter: 1700, q: 0.7, attack: 0.13, decay: 0.2, sustain: 0.66, release: 0.4, vibrato: 4.2, vibDepth: 3, verb: 0.26 },
    trombone: { osc: ["sawtooth", "sawtooth"], detune: 3, filter: 1900, q: 0.8, attack: 0.06, decay: 0.12, sustain: 0.64, release: 0.28, vibrato: 4.4, vibDepth: 3, verb: 0.2 },
    tuba:     { osc: ["sawtooth", "sine"], detune: 2, filter: 900, q: 0.7, attack: 0.07, decay: 0.15, sustain: 0.6, release: 0.3, vibrato: 3.8, vibDepth: 3, sub: 0.35, verb: 0.2 },
    suona:    { osc: ["sawtooth", "square"], detune: 4, filter: 5200, q: 1.2, band: 2200, attack: 0.025, decay: 0.09, sustain: 0.6, release: 0.18, vibrato: 5.8, vibDepth: 8, verb: 0.16 },
    organ:    { osc: ["sine", "sine"], detune: 2, filter: 6000, q: 0.3, attack: 0.02, decay: 0.05, sustain: 0.82, release: 0.14, partials: [1, 0.7, 0.55, 0.38, 0.24, 0.16], verb: 0.24 },
    synth:    { osc: ["sawtooth", "sawtooth"], detune: 12, filter: 3200, q: 1.6, filterEnv: [600, 3600, 0.18], attack: 0.02, decay: 0.14, sustain: 0.58, release: 0.4, vibrato: 0.4, vibDepth: 2, verb: 0.22 },
    theremin: { osc: ["sine", "sine"], detune: 1, filter: 4000, q: 0.4, attack: 0.16, decay: 0.15, sustain: 0.7, release: 0.5, vibrato: 6.2, vibDepth: 26, verb: 0.3 },
    musicbox: { osc: ["sine", "sine"], detune: 1, filter: 7000, q: 0.3, attack: 0.002, decay: 0.5, sustain: 0.02, release: 0.5, bell: 3.0, verb: 0.3 },
    bass:     { osc: ["triangle", "sine"], detune: 0, filter: 900, q: 0.7, attack: 0.01, decay: 0.4, sustain: 0.15, release: 0.2, sub: 0.4, verb: 0.1 }
  };

  const KARPLUS = {
    guitar:      { damp: 0.9965, brightness: 0.62, body: 3200, verb: 0.2, gain: 0.8 },
    steel:       { damp: 0.9972, brightness: 0.78, body: 4200, verb: 0.2, gain: 0.8 },
    electric:    { damp: 0.9968, brightness: 0.86, body: 3600, verb: 0.2, gain: 0.75, drive: true },
    harp:        { damp: 0.998, brightness: 0.55, body: 3000, verb: 0.32, gain: 0.85 },
    harpsichord: { damp: 0.9958, brightness: 0.92, body: 5200, verb: 0.18, gain: 0.55 },
    pipa:        { damp: 0.9955, brightness: 0.88, body: 3800, verb: 0.18, gain: 0.7 },
    guzheng:     { damp: 0.9975, brightness: 0.7, body: 3400, verb: 0.25, gain: 0.8 },
    ukulele:     { damp: 0.9962, brightness: 0.8, body: 4500, verb: 0.16, gain: 0.6 },
    yangqin:     { damp: 0.9968, brightness: 0.9, body: 5000, verb: 0.2, gain: 0.6 }
  };

  const FM = {
    ep:       { ratio: 2, index: 2.4, decay: 1.9, gain: 0.6, attack: 0.004, verb: 0.22 },
    marimba:  { ratio: 3, index: 1.6, decay: 0.9, gain: 0.7, attack: 0.002, verb: 0.2 },
    musicbox: { ratio: 3.01, index: 1.2, decay: 1.6, gain: 0.42, attack: 0.001, verb: 0.32 }
  };

  const ADDITIVE = {
    piano: { partials: [1, 0.52, 0.28, 0.16, 0.09, 0.05], decay: 2.6, gain: 0.5, attack: 0.003, hammer: true, verb: 0.22 },
    pad:   { partials: [1, 0.6, 0.4, 0.25, 0.15], decay: 3.0, gain: 0.3, attack: 0.08, verb: 0.3 }
  };

  function buildVoice(sound, midi, velocity, when, duration) {
    const cfg = SUSTAINED[sound];
    const freq = midiToFreq(midi);
    const t0 = Math.max(when || 0, ctx.currentTime + 0.004);
    const vel = Math.max(0.05, Math.min(1, velocity == null ? 0.8 : velocity));
    const dur = Math.max(0.06, duration || 1.1);

    if (FM[sound]) return fmVoice(sound, freq, midi, vel, t0, dur);
    if (KARPLUS[sound]) return karplusVoice(sound, freq, midi, vel, t0, dur);
    if (ADDITIVE[sound]) return additiveVoice(sound, freq, midi, vel, t0, dur);
    if (sound === "timpani") return timpaniVoice(freq, midi, vel, t0, dur);
    if (sound === "drums") return drumVoice(midi, vel, t0);
    if (sound === "marimba") return fmVoice("marimba", freq, midi, vel, t0, dur);
    if (sound === "ep") return fmVoice("ep", freq, midi, vel, t0, dur);
    if (sound === "musicbox") return fmVoice("musicbox", freq, midi, vel, t0, dur);
    if (sound === "piano") return additiveVoice("piano", freq, midi, vel, t0, dur);
    if (cfg) return sustainedVoice(sound, cfg, freq, midi, vel, t0, dur);

    return sustainedVoice("strings", SUSTAINED.strings, freq, midi, vel, t0, dur);
  }

  /* 加法衰减：钢琴 */
  function additiveVoice(key, freq, midi, vel, t0, dur) {
    const cfg = ADDITIVE[key];
    const amp = ctx.createGain();
    const filt = ctx.createBiquadFilter();
    filt.type = "lowpass";
    filt.frequency.setValueAtTime(Math.min(12000, 2200 + freq * 3.4), t0);
    filt.frequency.exponentialRampToValueAtTime(Math.max(320, freq * 1.6), t0 + 1.6);
    filterQ(filt, 0.4);
    amp.connect(filt);

    const decay = cfg.decay * (midi < 48 ? 1.6 : midi > 78 ? 0.62 : 1);
    const peak = cfg.gain * vel;
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.exponentialRampToValueAtTime(peak, t0 + cfg.attack + 0.004);
    amp.gain.exponentialRampToValueAtTime(peak * 0.22, t0 + 0.28);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + decay);

    const stops = [];
    for (let i = 0; i < cfg.partials.length; i++) {
      const o = ctx.createOscillator();
      o.type = "sine";
      const ratio = i + 1;
      o.frequency.value = freq * ratio * (1 + (Math.random() - 0.5) * 0.0008);
      const g = ctx.createGain();
      g.gain.value = cfg.partials[i] / (1 + i * 0.15);
      o.connect(g); g.connect(amp);
      o.start(t0);
      o.stop(t0 + decay + 0.08);
      stops.push(() => { try { o.stop(); } catch (e) {} });
    }

    if (cfg.hammer) {
      const n = ctx.createBufferSource();
      n.buffer = noiseBuffer;
      const nf = ctx.createBiquadFilter();
      nf.type = "bandpass";
      nf.frequency.value = Math.min(6000, freq * 4);
      nf.Q.value = 0.7;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.12 * vel, t0);
      ng.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.05);
      n.connect(nf); nf.connect(ng); ng.connect(dry);
      n.start(t0); n.stop(t0 + 0.06);
    }

    const pan = panner(midi);
    if (pan) { filt.connect(pan); out(pan, cfg.verb); } else out(filt, cfg.verb);

    const voice = {
      nodes: [amp],
      stop(at) {
        const now = Math.max(at || ctx.currentTime, ctx.currentTime);
        try {
          amp.gain.cancelScheduledValues(now);
          amp.gain.setValueAtTime(Math.max(0.0001, amp.gain.value), now);
          amp.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
        } catch (e) {}
      }
    };
    liveVoices.add(voice);
    setTimeout(() => liveVoices.delete(voice), (decay + 0.5) * 1000);
    return voice;
  }

  /* FM：电钢 / 马林巴 / 八音盒 */
  function fmVoice(key, freq, midi, vel, t0, dur) {
    const cfg = FM[key];
    const carrier = ctx.createOscillator();
    const mod = ctx.createOscillator();
    const modGain = ctx.createGain();
    const amp = ctx.createGain();
    const filt = ctx.createBiquadFilter();
    carrier.type = "sine";
    mod.type = "sine";
    carrier.frequency.value = freq;
    mod.frequency.value = freq * cfg.ratio;
    modGain.gain.setValueAtTime(freq * cfg.index * vel, t0);
    modGain.gain.exponentialRampToValueAtTime(Math.max(1, freq * 0.02), t0 + cfg.decay * 0.85);
    mod.connect(modGain); modGain.connect(carrier.frequency);
    filterQ(filt, 0.35);
    filt.type = "lowpass";
    filt.frequency.value = Math.min(14000, 4000 + freq * 5);
    const peak = cfg.gain * vel;
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.exponentialRampToValueAtTime(peak, t0 + cfg.attack + 0.003);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + cfg.decay);
    carrier.connect(filt); filt.connect(amp);
    carrier.start(t0); mod.start(t0);
    const end = t0 + cfg.decay + 0.1;
    carrier.stop(end); mod.stop(end);

    const pan = panner(midi);
    if (pan) { amp.connect(pan); out(pan, cfg.verb); } else out(amp, cfg.verb);

    const voice = {
      nodes: [amp],
      stop(at) {
        const now = Math.max(at || ctx.currentTime, ctx.currentTime);
        try {
          amp.gain.cancelScheduledValues(now);
          amp.gain.setValueAtTime(Math.max(0.0001, amp.gain.value), now);
          amp.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
        } catch (e) {}
      }
    };
    liveVoices.add(voice);
    setTimeout(() => liveVoices.delete(voice), (cfg.decay + 0.4) * 1000);
    return voice;
  }

  /* Karplus-Strong：拨弦家族 */
  function karplusVoice(key, freq, midi, vel, t0, dur) {
    const cfg = KARPLUS[key];
    const sr = ctx.sampleRate;
    const period = Math.max(2, Math.round(sr / freq));
    const ring = Math.min(3.6, Math.max(0.7, dur + 1.1));
    const len = Math.floor(sr * ring);
    const buf = ctx.createBuffer(1, len, sr);
    const d = buf.getChannelData(0);

    for (let i = 0; i < period; i++) d[i] = (Math.random() * 2 - 1) * (0.6 + 0.4 * vel);
    const damp = Math.pow(cfg.damp, Math.max(0.65, Math.min(1.2, 440 / freq) * 0.35 + 0.78));
    const bright = cfg.brightness;
    for (let i = period; i < len; i++) {
      const a = d[i - period];
      const b = d[i - period - 1] || 0;
      const avg = (a + b) * 0.5;
      d[i] = (avg * bright + a * (1 - bright)) * damp;
    }
    const last = 0.35;
    for (let i = 0; i < len; i++) {
      const fade = i > len * (1 - last) ? (len - i) / (len * last) : 1;
      d[i] *= fade;
    }

    const src = ctx.createBufferSource();
    src.buffer = buf;
    if (key === "electric") {
      const pre = ctx.createBiquadFilter();
      pre.type = "lowpass"; pre.frequency.value = 5200;
      const shaper = ctx.createWaveShaper();
      const curve = new Float32Array(256);
      for (let i = 0; i < 256; i++) {
        const x = (i / 255) * 2 - 1;
        curve[i] = Math.tanh(x * 1.35);
      }
      shaper.curve = curve;
      src.connect(pre); pre.connect(shaper);
      src.lastOut = shaper;
    }

    const body = ctx.createBiquadFilter();
    body.type = key === "harpsichord" ? "highpass" : "lowpass";
    body.frequency.value = cfg.body;
    filterQ(body, key === "harpsichord" ? 0.4 : 0.7);
    const amp = ctx.createGain();
    amp.gain.value = cfg.gain * (0.35 + 0.65 * vel);
    (src.lastOut || src).connect(body); body.connect(amp);
    const pan = panner(midi);
    if (pan) { amp.connect(pan); out(pan, cfg.verb); } else out(amp, cfg.verb);
    src.start(t0);
    src.stop(t0 + ring + 0.1);

    const voice = {
      nodes: [amp],
      stop(at) {
        const now = Math.max(at || ctx.currentTime, ctx.currentTime);
        try {
          amp.gain.cancelScheduledValues(now);
          amp.gain.setValueAtTime(amp.gain.value, now);
          amp.gain.linearRampToValueAtTime(0, now + 0.08);
        } catch (e) {}
      }
    };
    liveVoices.add(voice);
    setTimeout(() => liveVoices.delete(voice), (ring + 0.4) * 1000);
    return voice;
  }

  /* 持续音：管乐 / 弦乐 / 簧片 / 合成器 */
  function sustainedVoice(key, cfg, freq, midi, vel, t0, dur) {
    const amp = ctx.createGain();
    const filt = ctx.createBiquadFilter();
    filt.type = "lowpass";
    const baseCut = Math.max(400, cfg.filter * (0.75 + Math.min(1.2, freq / 880) * 0.35));
    filt.frequency.setValueAtTime(cfg.filterEnv ? cfg.filterEnv[0] : baseCut, t0);
    if (cfg.filterEnv) {
      filt.frequency.exponentialRampToValueAtTime(cfg.filterEnv[1], t0 + cfg.filterEnv[2]);
      filt.frequency.exponentialRampToValueAtTime(Math.max(500, baseCut), t0 + dur + cfg.release);
    }
    filterQ(filt, cfg.q || 0.7);

    let stage = filt;
    if (cfg.band) {
      const band = ctx.createBiquadFilter();
      band.type = "bandpass";
      band.frequency.value = cfg.band * (0.9 + Math.min(0.5, freq / 2000));
      band.Q.value = 1.6;
      const bg = ctx.createGain();
      bg.gain.value = 0.8;
      filt.connect(band); band.connect(bg);
      stage = bg;
    }

    const peak = 0.5 * vel;
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.linearRampToValueAtTime(peak, t0 + cfg.attack);
    amp.gain.linearRampToValueAtTime(Math.max(0.0002, peak * cfg.sustain), t0 + cfg.attack + cfg.decay);
    amp.gain.setValueAtTime(Math.max(0.0002, peak * cfg.sustain), t0 + Math.max(cfg.attack + cfg.decay, dur));
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.max(cfg.attack + cfg.decay, dur) + cfg.release);

    const oscs = [];
    const partials = cfg.partials || null;
    const endTime = t0 + Math.max(cfg.attack + cfg.decay, dur) + cfg.release + 0.08;

    if (partials) {
      partials.forEach((g, i) => {
        const o = ctx.createOscillator();
        o.type = "sine";
        o.frequency.value = freq * (i + 1);
        const og = ctx.createGain();
        og.gain.value = g;
        o.connect(og); og.connect(filt);
        o.start(t0); o.stop(endTime);
        oscs.push(o);
      });
    } else {
      cfg.osc.forEach((type, i) => {
        const o = ctx.createOscillator();
        o.type = type;
        o.frequency.value = freq;
        o.detune.value = (i === 0 ? -1 : 1) * (cfg.detune || 0);
        const og = ctx.createGain();
        og.gain.value = i === 0 ? 0.7 : 0.34;
        o.connect(og); og.connect(filt);
        o.start(t0); o.stop(endTime);
        oscs.push(o);
      });
      if (cfg.sub) {
        const sub = ctx.createOscillator();
        sub.type = "sine";
        sub.frequency.value = freq / 2;
        const sg = ctx.createGain();
        sg.gain.value = cfg.sub;
        sub.connect(sg); sg.connect(filt);
        sub.start(t0); sub.stop(endTime);
        oscs.push(sub);
      }
    }

    if (cfg.vibrato) {
      const lfo = ctx.createOscillator();
      lfo.type = "sine";
      lfo.frequency.value = cfg.vibrato;
      const lg = ctx.createGain();
      lg.gain.setValueAtTime(0, t0);
      lg.gain.linearRampToValueAtTime(cfg.vibDepth || 4, t0 + Math.min(0.55, dur * 0.6));
      lfo.connect(lg);
      oscs.forEach((o) => lg.connect(o.detune));
      lfo.start(t0); lfo.stop(endTime);
      oscs.push(lfo);
    }

    if (cfg.breath) {
      const n = ctx.createBufferSource();
      n.buffer = noiseBuffer;
      n.loop = true;
      const nf = ctx.createBiquadFilter();
      nf.type = "bandpass";
      nf.frequency.value = Math.min(8000, freq * 2.2);
      nf.Q.value = 0.7;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.0001, t0);
      ng.gain.linearRampToValueAtTime(cfg.breath * vel, t0 + cfg.attack + 0.02);
      ng.gain.setValueAtTime(cfg.breath * vel * 0.7, t0 + Math.max(cfg.attack + 0.1, dur));
      ng.gain.exponentialRampToValueAtTime(0.0001, endTime);
      n.connect(nf); nf.connect(ng); ng.connect(dry);
      n.start(t0); n.stop(endTime);
    }

    stage.connect(amp);
    const pan = panner(midi);
    if (pan) { amp.connect(pan); out(pan, cfg.verb); } else out(amp, cfg.verb);

    const voice = {
      nodes: [amp, ...oscs],
      stop(at) {
        const now = Math.max(at || ctx.currentTime, ctx.currentTime);
        try {
          amp.gain.cancelScheduledValues(now);
          amp.gain.setValueAtTime(Math.max(0.0002, amp.gain.value), now);
          amp.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.08, cfg.release));
          oscs.forEach((o) => { try { o.stop(now + cfg.release + 0.05); } catch (e) {} });
        } catch (e) {}
      }
    };
    liveVoices.add(voice);
    setTimeout(() => liveVoices.delete(voice), (endTime - ctx.currentTime + 0.4) * 1000);
    return voice;
  }

  function timpaniVoice(freq, midi, vel, t0, dur) {
    const amp = ctx.createGain();
    const o = ctx.createOscillator();
    o.type = "sine";
    o.frequency.setValueAtTime(freq * 1.05, t0);
    o.frequency.exponentialRampToValueAtTime(freq * 0.94, t0 + 0.35);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.7 * vel, t0 + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.6);
    o.connect(g); g.connect(amp);
    o.start(t0); o.stop(t0 + 1.7);

    const n = ctx.createBufferSource();
    n.buffer = noiseBuffer;
    const nf = ctx.createBiquadFilter();
    nf.type = "lowpass"; nf.frequency.value = 420;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.35 * vel, t0);
    ng.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.3);
    n.connect(nf); nf.connect(ng); ng.connect(amp);
    n.start(t0); n.stop(t0 + 0.4);

    out(amp, 0.28);
    const voice = {
      nodes: [amp],
      stop(at) { const now = Math.max(at || ctx.currentTime, ctx.currentTime); try { amp.gain.cancelScheduledValues(now); amp.gain.setValueAtTime(amp.gain.value, now); amp.gain.linearRampToValueAtTime(0, now + 0.12); } catch (e) {} }
    };
    liveVoices.add(voice);
    setTimeout(() => liveVoices.delete(voice), 2200);
    return voice;
  }

  function drumVoice(midi, vel, t0) {
    const amp = ctx.createGain();
    amp.gain.value = 0.7 * vel;
    if (midi < 55) {
      const o = ctx.createOscillator();
      o.type = "sine";
      o.frequency.setValueAtTime(135, t0);
      o.frequency.exponentialRampToValueAtTime(42, t0 + 0.16);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.9, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.42);
      o.connect(g); g.connect(amp);
      o.start(t0); o.stop(t0 + 0.5);
    } else if (midi < 64) {
      const n = ctx.createBufferSource();
      n.buffer = noiseBuffer;
      const nf = ctx.createBiquadFilter();
      nf.type = "bandpass"; nf.frequency.value = 1800; nf.Q.value = 0.6;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.8, t0);
      ng.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.22);
      n.connect(nf); nf.connect(ng); ng.connect(amp);
      n.start(t0); n.stop(t0 + 0.3);
      const o = ctx.createOscillator();
      o.type = "triangle"; o.frequency.value = 190;
      const og = ctx.createGain();
      og.gain.setValueAtTime(0.35, t0);
      og.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.12);
      o.connect(og); og.connect(amp);
      o.start(t0); o.stop(t0 + 0.15);
    } else {
      const n = ctx.createBufferSource();
      n.buffer = noiseBuffer;
      const nf = ctx.createBiquadFilter();
      nf.type = "highpass"; nf.frequency.value = 7200;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.32, t0);
      ng.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.07);
      n.connect(nf); nf.connect(ng); ng.connect(amp);
      n.start(t0); n.stop(t0 + 0.1);
    }
    out(amp, 0.08);
    const voice = { nodes: [amp], stop() { try { amp.gain.cancelScheduledValues(ctx.currentTime); amp.gain.setValueAtTime(amp.gain.value, ctx.currentTime); amp.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.03); } catch (e) {} } };
    liveVoices.add(voice);
    setTimeout(() => liveVoices.delete(voice), 900);
    return voice;
  }

  function filterQ(f, q) { try { f.Q.value = q; } catch (e) {} }

  /* ---------------- 公共 API ---------------- */
  function playNote(opts) {
    if (!unlock()) return null;
    const { midi, duration = 1.2, sound = "piano", velocity = 0.8, when } = opts;
    if (midi == null) return null;
    const at = when == null ? ctx.currentTime + 0.01 : Math.max(when, ctx.currentTime + 0.005);
    return buildVoice(sound, midi, velocity, at, duration);
  }

  function noteOn(midi, sound, velocity) {
    if (!unlock()) return null;
    return buildVoice(sound, midi, velocity, ctx.currentTime + 0.01, 3600);
  }

  function noteOff(voice) {
    if (voice) voice.stop();
  }

  function stopAll() {
    liveVoices.forEach((v) => { try { v.stop(); } catch (e) {} });
    liveVoices.clear();
  }

  /* 调度旋律；返回时间信息与停止函数 */
  function scheduleMelody(notes, opts) {
    if (!unlock()) return null;
    const o = Object.assign({ sound: "piano", bpm: 90, velocity: 0.8, when: ctx.currentTime + 0.1 }, opts);
    const beatMs = 60000 / o.bpm;
    const start = o.when;
    let t = start;
    const voices = [];
    const timeline = [];
    for (const n of notes) {
      const dur = n.beats * (60 / o.bpm);
      if (n.midi != null) {
        const v = buildVoice(o.sound, n.midi, o.velocity, t, dur);
        if (v) voices.push(v);
      }
      timeline.push({ midi: n.midi, start: (t - start) * 1000, end: (t - start + dur) * 1000 });
      t += dur;
    }
    const totalMs = (t - start) * 1000;
    return {
      startTime: Date.now() + Math.max(0, (start - ctx.currentTime) * 1000),
      totalMs,
      beatMs,
      timeline,
      stop() { voices.forEach((v) => { try { v.stop(); } catch (e) {} }); }
    };
  }

  function playNotes(notes, opts) { return scheduleMelody(parseNotes(notes), opts); }

  /* 节拍器 */
  let metro = null;
  function startMetronome(bpm, beatsPerBar, onTick) {
    if (!unlock()) return;
    stopMetronome();
    const state = { next: ctx.currentTime + 0.12, beat: 0, timer: null, bpm, beatsPerBar, onTick };
    const tick = () => {
      while (state.next < ctx.currentTime + 0.18) {
        const accent = state.beat % (state.beatsPerBar || 4) === 0;
        clickAt(state.next, accent);
        const b = state.beat;
        const delay = Math.max(0, (state.next - ctx.currentTime) * 1000);
        setTimeout(() => { if (state.onTick) state.onTick(b, accent); }, delay);
        state.beat++;
        state.next += 60 / state.bpm;
      }
    };
    state.timer = setInterval(tick, 25);
    tick();
    metro = state;
  }

  function setBpm(bpm) { if (metro) metro.bpm = bpm; }
  function stopMetronome() {
    if (metro) { clearInterval(metro.timer); metro = null; }
  }

  function clickAt(when, accent) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "sine";
    o.frequency.value = accent ? 1420 : 980;
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(accent ? 0.28 : 0.16, when + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 0.05);
    o.connect(g); g.connect(dry);
    o.start(when); o.stop(when + 0.06);
  }

  function drum(kind, when, gain) {
    if (!unlock()) return;
    const t = Math.max(when || ctx.currentTime, ctx.currentTime);
    const amp = ctx.createGain();
    amp.gain.value = (gain == null ? 0.8 : gain);
    if (kind === "kick") {
      const o = ctx.createOscillator(); o.type = "sine";
      o.frequency.setValueAtTime(150, t);
      o.frequency.exponentialRampToValueAtTime(40, t + 0.18);
      const g = ctx.createGain();
      g.gain.setValueAtTime(1, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
      o.connect(g); g.connect(amp); o.start(t); o.stop(t + 0.45);
    } else if (kind === "snare") {
      const n = ctx.createBufferSource(); n.buffer = noiseBuffer;
      const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 1900; f.Q.value = 0.7;
      const g = ctx.createGain(); g.gain.setValueAtTime(0.85, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
      n.connect(f); f.connect(g); g.connect(amp); n.start(t); n.stop(t + 0.25);
      const o = ctx.createOscillator(); o.type = "triangle"; o.frequency.value = 185;
      const og = ctx.createGain(); og.gain.setValueAtTime(0.4, t); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
      o.connect(og); og.connect(amp); o.start(t); o.stop(t + 0.15);
    } else if (kind === "hat") {
      const n = ctx.createBufferSource(); n.buffer = noiseBuffer;
      const f = ctx.createBiquadFilter(); f.type = "highpass"; f.frequency.value = 7600;
      const g = ctx.createGain(); g.gain.setValueAtTime(0.35, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
      n.connect(f); f.connect(g); g.connect(amp); n.start(t); n.stop(t + 0.08);
    } else if (kind === "clap") {
      const n = ctx.createBufferSource(); n.buffer = noiseBuffer;
      const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 1400; f.Q.value = 1.2;
      const g = ctx.createGain(); g.gain.setValueAtTime(0.6, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      n.connect(f); f.connect(g); g.connect(amp); n.start(t); n.stop(t + 0.22);
    } else if (kind === "tom") {
      const o = ctx.createOscillator(); o.type = "sine";
      o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(110, t + 0.25);
      const g = ctx.createGain(); g.gain.setValueAtTime(0.8, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
      o.connect(g); g.connect(amp); o.start(t); o.stop(t + 0.35);
    }
    out(amp, 0.08);
  }

  function setVolume(v) {
    volume = Math.max(0, Math.min(1, v));
    if (master && !muted) master.gain.value = volume;
  }
  function setMuted(m) {
    muted = !!m;
    if (master) master.gain.value = muted ? 0 : volume;
  }
  function isReady() { return !!ctx; }
  function getContext() { return ctx; }

  window.AudioEngine = {
    unlock, playNote, noteOn, noteOff, stopAll,
    scheduleMelody, playNotes,
    startMetronome, stopMetronome, setBpm,
    drum, clickAt,
    setVolume, setMuted, isReady, getContext,
    parseNotes, nameToMidi, midiToName, midiToFreq,
    noteOnFreq: (f, sound, vel) => {
      // 以 A4=440 求最近音高
      const midi = Math.round(69 + 12 * Math.log2(f / 440));
      return buildVoice(sound, midi, vel, ctx.currentTime, 3);
    }
  };
})();
