/* 乐理课堂：音阶、音程、和弦、进行、五度圈、节拍器、鼓机、时间线、词典 */
(function () {
  "use strict";
  const D = window.MUSIC_DATA;
  const E = window.Echo;
  if (!D || !E) return;

  const AE = window.AudioEngine;
  const SHARP = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
  const FLAT = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];
  const FLAT_ROOTS = [1, 3, 5, 8, 10];
  const pcName = (pc, flat) => (flat ? FLAT : SHARP)[((pc % 12) + 12) % 12];
  const midiName = (m, flat) => pcName(m, flat) + (Math.floor(m / 12) - 1);
  const midiOf = (pc, oct) => 12 * ((oct || 4) + 1) + pc;

  const MODES = {
    major: { name: "大调（伊奥尼亚）", steps: [0, 2, 4, 5, 7, 9, 11], degrees: ["1", "2", "3", "4", "5", "6", "7"] },
    minor: { name: "自然小调", steps: [0, 2, 3, 5, 7, 8, 10], degrees: ["1", "2", "b3", "4", "5", "b6", "b7"] },
    harmonic: { name: "和声小调", steps: [0, 2, 3, 5, 7, 8, 11], degrees: ["1", "2", "b3", "4", "5", "b6", "7"] },
    dorian: { name: "多利亚", steps: [0, 2, 3, 5, 7, 9, 10], degrees: ["1", "2", "b3", "4", "5", "6", "b7"] },
    phrygian: { name: "弗里几亚", steps: [0, 1, 3, 5, 7, 8, 10], degrees: ["1", "b2", "b3", "4", "5", "b6", "b7"] },
    lydian: { name: "利底亚", steps: [0, 2, 4, 6, 7, 9, 11], degrees: ["1", "2", "3", "#4", "5", "6", "7"] },
    mixolydian: { name: "混合利底亚", steps: [0, 2, 4, 5, 7, 9, 10], degrees: ["1", "2", "3", "4", "5", "6", "b7"] },
    penta: { name: "五声音阶", steps: [0, 2, 4, 7, 9], degrees: ["1", "2", "3", "5", "6"] },
    blues: { name: "蓝调音阶", steps: [0, 3, 5, 6, 7, 10], degrees: ["1", "b3", "4", "b5", "5", "b7"] },
    whole: { name: "全音阶", steps: [0, 2, 4, 6, 8, 10], degrees: ["1", "2", "3", "#4", "#5", "b7"] }
  };

  const INTERVALS = [
    { semi: 0, abbr: "P1", cn: "纯一度", feel: "同一个音" },
    { semi: 1, abbr: "m2", cn: "小二度", feel: "最紧张" },
    { semi: 2, abbr: "M2", cn: "大二度", feel: "级进" },
    { semi: 3, abbr: "m3", cn: "小三度", feel: "柔和" },
    { semi: 4, abbr: "M3", cn: "大三度", feel: "明亮" },
    { semi: 5, abbr: "P4", cn: "纯四度", feel: "开阔" },
    { semi: 6, abbr: "TT", cn: "三全音", feel: "悬而未决" },
    { semi: 7, abbr: "P5", cn: "纯五度", feel: "空旷" },
    { semi: 8, abbr: "m6", cn: "小六度", feel: "略带忧伤" },
    { semi: 9, abbr: "M6", cn: "大六度", feel: "舒展" },
    { semi: 10, abbr: "m7", cn: "小七度", feel: " blues 味" },
    { semi: 11, abbr: "M7", cn: "大七度", feel: "尖锐" },
    { semi: 12, abbr: "P8", cn: "纯八度", feel: "同一个音" }
  ];

  const CHORD_TYPES = {
    major: { name: "大三和弦", steps: [0, 4, 7] },
    minor: { name: "小三和弦", steps: [0, 3, 7] },
    dim: { name: "减三和弦", steps: [0, 3, 6] },
    aug: { name: "增三和弦", steps: [0, 4, 8] },
    maj7: { name: "大七和弦", steps: [0, 4, 7, 11] },
    min7: { name: "小七和弦", steps: [0, 3, 7, 10] },
    dom7: { name: "属七和弦", steps: [0, 4, 7, 10] },
    m7b5: { name: "半减七和弦", steps: [0, 3, 6, 10] },
    sus4: { name: "挂四和弦", steps: [0, 5, 7] },
    add9: { name: "加九和弦", steps: [0, 4, 7, 14] }
  };

  const PROGRESSIONS = {
    canon: { name: "卡农进行", romans: ["I", "V", "vi", "iii", "IV", "I", "IV", "V"], mode: "major" },
    fifty: { name: "50 年代进行", romans: ["I", "vi", "IV", "V"], mode: "major" },
    pop: { name: "流行四和弦", romans: ["I", "V", "vi", "IV"], mode: "major" },
    jazz: { name: "ii–V–I", romans: ["ii", "V", "I", "I"], mode: "major" },
    minor: { name: "小调循环", romans: ["i", "VI", "III", "VII"], mode: "minor" },
    andalusian: { name: "安达卢西亚终止", romans: ["i", "VII", "VI", "V"], mode: "minor" }
  };

  function fillRootSelect(sel, includeOctave) {
    if (!sel) return;
    sel.innerHTML = Array.from({ length: 12 }, (_, pc) => {
      const label = SHARP[pc] + (includeOctave ? "4" : "");
      return '<option value="' + pc + '">' + label + "</option>";
    }).join("");
  }

  function makeChroma(container, opts) {
    if (!container) return;
    const o = opts || {};
    container.innerHTML = SHARP.map((name, pc) => '<button type="button" data-pc="' + pc + '" aria-label="' + name + '">' + name + "</button>").join("");
    container.querySelectorAll("[data-pc]").forEach((b) => {
      b.addEventListener("click", () => {
        const pc = parseInt(b.getAttribute("data-pc"), 10);
        AE.unlock();
        AE.playNote({ midi: midiOf(pc, o.octave || 4), duration: 0.7, sound: o.sound || "piano", velocity: 0.85 });
      });
    });
  }

  function highlightChroma(container, inScale, rootPc, flat) {
    if (!container) return;
    container.querySelectorAll("[data-pc]").forEach((b) => {
      const pc = parseInt(b.getAttribute("data-pc"), 10);
      b.classList.toggle("in-scale", inScale.indexOf(pc) !== -1);
      b.classList.toggle("root", pc === rootPc);
      b.textContent = pcName(pc, flat);
    });
  }

  /* ---------------- 音阶 ---------------- */
  function initScale() {
    const rootSel = document.getElementById("scaleRoot");
    const modeSel = document.getElementById("scaleMode");
    const soundSel = document.getElementById("scaleSound");
    const keys = document.getElementById("scaleKeys");
    const notesEl = document.getElementById("scaleNotes");
    const hintEl = document.getElementById("scaleHint");
    const playBtn = document.getElementById("scalePlay");
    if (!rootSel || !modeSel) return;
    fillRootSelect(rootSel);
    modeSel.innerHTML = Object.keys(MODES).map((k) => '<option value="' + k + '">' + MODES[k].name + "</option>").join("");
    makeChroma(keys, { octave: 4, sound: "piano" });

    function current() {
      const root = parseInt(rootSel.value, 10);
      const mode = MODES[modeSel.value];
      const pcs = mode.steps.map((s) => (root + s) % 12);
      return { root, mode, pcs, flat: FLAT_ROOTS.indexOf(root) !== -1 };
    }

    function render() {
      const { root, mode, pcs, flat } = current();
      highlightChroma(keys, pcs, root, flat);
      notesEl.innerHTML = pcs.map((pc, i) => '<span class="note-chip">' + pcName(pc, flat) + '<sup style="opacity:.55;font-size:8px;margin-left:2px">' + mode.degrees[i] + "</sup></span>").join("");
      hintEl.textContent = pcName(root, flat) + " " + mode.name + " · " + pcs.length + " 个音";
    }

    rootSel.addEventListener("change", render);
    modeSel.addEventListener("change", render);

    playBtn.addEventListener("click", () => {
      AE.stopAll();
      const { root, mode } = current();
      const sound = soundSel.value;
      const ctx = AE.unlock();
      if (!ctx) return;
      const ascend = mode.steps.map((s) => midiOf((root + s) % 12, 4 + Math.floor((root + s) / 12)));
      const seq = ascend.concat(ascend.slice(0, -1).reverse());
      const t0 = ctx.currentTime + 0.08;
      seq.forEach((midi, i) => {
        const when = t0 + i * 0.26;
        AE.playNote({ midi, duration: 0.5, sound, velocity: 0.8, when });
        setTimeout(() => {
          keys.querySelectorAll("[data-pc]").forEach((b) => b.classList.remove("playing"));
          const b = keys.querySelector('[data-pc="' + (midi % 12) + '"]');
          if (b) b.classList.add("playing");
        }, (when - ctx.currentTime) * 1000);
      });
      setTimeout(() => {
        keys.querySelectorAll("[data-pc]").forEach((b) => b.classList.remove("playing"));
      }, seq.length * 260 + 900);
    });

    render();
  }

  /* ---------------- 音程 ---------------- */
  function initIntervals() {
    const rootSel = document.getElementById("ivRoot");
    const grid = document.getElementById("ivGrid");
    const notesEl = document.getElementById("ivNotes");
    const hintEl = document.getElementById("ivHint");
    const playBtn = document.getElementById("ivPlay");
    const harmonic = document.getElementById("ivHarmonic");
    if (!rootSel || !grid) return;
    fillRootSelect(rootSel, true);
    let selected = 4;

    grid.innerHTML = INTERVALS.map((iv, i) => '<button class="iv-btn" type="button" data-iv="' + i + '"><b>' + iv.cn + '</b>' + iv.abbr + " · " + iv.semi + " 半音</button>").join("");

    function render() {
      const root = parseInt(rootSel.value, 10);
      const iv = INTERVALS[selected];
      const target = (root + iv.semi) % 12;
      const oct = 4 + Math.floor((root + iv.semi) / 12);
      const flat = FLAT_ROOTS.indexOf(root) !== -1;
      notesEl.innerHTML = '<span class="note-chip">' + pcName(root, flat) + '4</span><span class="note-chip">' + pcName(target, flat) + oct + "</span>";
      hintEl.textContent = iv.cn + " · " + iv.semi + " 个半音 · " + iv.feel;
      grid.querySelectorAll(".iv-btn").forEach((b, i) => b.classList.toggle("active", i === selected));
    }

    function play() {
      AE.stopAll();
      const root = parseInt(rootSel.value, 10);
      const iv = INTERVALS[selected];
      const ctx = AE.unlock();
      if (!ctx) return;
      const t0 = ctx.currentTime + 0.08;
      const a = midiOf(root, 4);
      const b = a + iv.semi;
      if (harmonic && harmonic.checked) {
        AE.playNote({ midi: a, duration: 1.4, sound: "piano", velocity: 0.8, when: t0 });
        AE.playNote({ midi: b, duration: 1.4, sound: "piano", velocity: 0.8, when: t0 });
      } else {
        AE.playNote({ midi: a, duration: 0.7, sound: "piano", velocity: 0.8, when: t0 });
        AE.playNote({ midi: b, duration: 0.9, sound: "piano", velocity: 0.8, when: t0 + 0.48 });
      }
    }

    grid.addEventListener("click", (e) => {
      const b = e.target.closest("[data-iv]");
      if (!b) return;
      selected = parseInt(b.getAttribute("data-iv"), 10);
      render();
      play();
    });
    rootSel.addEventListener("change", render);
    playBtn.addEventListener("click", play);
    render();
  }

  /* ---------------- 和弦 ---------------- */
  function initChords() {
    const rootSel = document.getElementById("chordRoot");
    const typeSel = document.getElementById("chordType");
    const invSel = document.getElementById("chordInv");
    const arp = document.getElementById("chordArp");
    const playBtn = document.getElementById("chordPlay");
    const notesEl = document.getElementById("chordNotes");
    const hintEl = document.getElementById("chordHint");
    const keys = document.getElementById("chordKeys");
    if (!rootSel) return;
    fillRootSelect(rootSel);
    typeSel.innerHTML = Object.keys(CHORD_TYPES).map((k) => '<option value="' + k + '">' + CHORD_TYPES[k].name + "</option>").join("");
    makeChroma(keys, { octave: 4, sound: "piano" });

    function voicing() {
      const root = parseInt(rootSel.value, 10);
      const type = CHORD_TYPES[typeSel.value];
      const inv = parseInt(invSel.value, 10) % type.steps.length;
      let steps = type.steps.slice();
      for (let i = 0; i < inv; i++) steps.push(steps.shift() + 12);
      return { root, type, steps, inv, flat: FLAT_ROOTS.indexOf(root) !== -1 };
    }

    function render() {
      const { root, type, steps, flat, inv } = voicing();
      const midis = steps.map((s) => midiOf((root + s) % 12, 4 + Math.floor((root + s) / 12)));
      notesEl.innerHTML = midis.map((m) => '<span class="note-chip">' + midiName(m, flat) + "</span>").join("");
      hintEl.textContent = pcName(root, flat) + " " + type.name + (inv ? " · 第 " + inv + " 转位" : " · 原位") + " · 低音 " + midiName(midis[0], flat);
      highlightChroma(keys, steps.map((s) => (root + s) % 12), root, flat);
    }

    function play() {
      AE.stopAll();
      const { root, steps, flat } = voicing();
      const ctx = AE.unlock();
      if (!ctx) return;
      const t0 = ctx.currentTime + 0.08;
      const midis = steps.map((s, i) => midiOf((root + s) % 12, 4 + Math.floor((root + s) / 12)));
      midis.forEach((m, i) => {
        AE.playNote({ midi: m, duration: 1.8, sound: "piano", velocity: 0.78, when: t0 + (arp.checked ? i * 0.22 : 0) });
      });
      setTimeout(() => {
        keys.querySelectorAll("[data-pc]").forEach((b) => b.classList.remove("playing"));
        midis.forEach((m) => {
          const b = keys.querySelector('[data-pc="' + (m % 12) + '"]');
          if (b) b.classList.add("playing");
        });
      }, 100);
      void flat;
    }

    [rootSel, typeSel, invSel].forEach((el) => el.addEventListener("change", render));
    playBtn.addEventListener("click", play);
    render();
  }

  /* ---------------- 和声进行 ---------------- */
  const progressState = { playing: false, timers: [], runId: 0 };

  function romanToChord(roman, rootPc, mode) {
    const majorMap = { I: 0, II: 2, III: 4, IV: 5, V: 7, VI: 9, VII: 11 };
    const minorMap = { I: 0, II: 2, III: 3, IV: 5, V: 7, VI: 8, VII: 10 };
    const up = roman.toUpperCase();
    const degree = (mode === "minor" ? minorMap : majorMap)[up];
    if (degree == null) return null;
    const isMinorRoman = roman === roman.toLowerCase() && roman !== roman.toUpperCase();
    let steps;
    if (mode === "minor") {
      const quality = { I: [0, 3, 7], III: [0, 4, 7], VI: [0, 4, 7], VII: [0, 4, 7], V: [0, 4, 7], IV: [0, 3, 7] };
      steps = quality[up] || (isMinorRoman ? [0, 3, 7] : [0, 4, 7]);
    } else {
      const quality = { I: [0, 4, 7], II: [0, 3, 7], III: [0, 3, 7], IV: [0, 4, 7], V: [0, 4, 7], VI: [0, 3, 7], VII: [0, 3, 6] };
      steps = quality[up] || [0, 4, 7];
    }
    const root = (rootPc + degree) % 12;
    const name = pcName(root, FLAT_ROOTS.indexOf(rootPc) !== -1);
    return { roman, root, steps, name };
  }

  function initProgression() {
    const keySel = document.getElementById("progKey");
    const presetSel = document.getElementById("progPreset");
    const loop = document.getElementById("progLoop");
    const playBtn = document.getElementById("progPlay");
    const chordsEl = document.getElementById("progChords");
    const hintEl = document.getElementById("progHint");
    if (!keySel || !presetSel) return;
    keySel.innerHTML = ["C", "G", "D", "A", "E", "F", "Bb", "Eb"].map((name) => {
      const pc = { C: 0, G: 7, D: 2, A: 9, E: 4, F: 5, Bb: 10, Eb: 3 }[name];
      return '<option value="' + pc + '">' + name + " 大调</option>";
    }).join("");
    presetSel.innerHTML = Object.keys(PROGRESSIONS).map((k) => '<option value="' + k + '">' + PROGRESSIONS[k].name + "</option>").join("");

    function chords() {
      const root = parseInt(keySel.value, 10);
      const preset = PROGRESSIONS[presetSel.value];
      return preset.romans.map((r) => romanToChord(r, root, preset.mode)).filter(Boolean);
    }

    function render() {
      const list = chords();
      chordsEl.innerHTML = list.map((c) => '<span class="note-chip">' + c.roman + " · " + c.name + "</span>").join("");
      hintEl.textContent = PROGRESSIONS[presetSel.value].name;
    }

    function stop() {
      progressState.playing = false;
      progressState.runId++;
      progressState.timers.forEach((t) => clearTimeout(t));
      progressState.timers = [];
      AE.stopAll();
      playBtn.textContent = "播放";
    }

    function scheduleRound() {
      const runId = ++progressState.runId;
      const list = chords();
      const beatSec = 60 / 80;
      const ctx = AE.unlock();
      if (!ctx) { stop(); return; }
      const start = ctx.currentTime + 0.12;
      const barSec = beatSec * 2;
      list.forEach((c, i) => {
        const when = start + i * barSec;
        c.steps.forEach((s) => {
          const midi = midiOf((c.root + s) % 12, 4 + Math.floor((c.root + s) / 12));
          AE.playNote({ midi, duration: barSec * 0.92, sound: "strings", velocity: 0.55, when });
        });
        AE.playNote({ midi: midiOf(c.root, 3), duration: barSec * 0.9, sound: "bass", velocity: 0.6, when });
        progressState.timers.push(setTimeout(() => {
          if (runId !== progressState.runId) return;
          chordsEl.querySelectorAll(".note-chip").forEach((el, idx) => el.classList.toggle("active", idx === i));
        }, Math.max(0, (when - ctx.currentTime) * 1000)));
      });
      const total = list.length * barSec;
      progressState.timers.push(setTimeout(() => {
        if (runId !== progressState.runId) return;
        chordsEl.querySelectorAll(".note-chip").forEach((el) => el.classList.remove("active"));
        if (loop.checked && progressState.playing) scheduleRound();
        else stop();
      }, total * 1000 + 420));
    }

    playBtn.addEventListener("click", () => {
      if (progressState.playing) { stop(); return; }
      progressState.playing = true;
      playBtn.textContent = "停止";
      scheduleRound();
    });
    [keySel, presetSel].forEach((el) => el.addEventListener("change", () => { stop(); render(); }));
    render();
  }

  /* ---------------- 五度圈 ---------------- */
  function initCircle() {
    const wrap = document.getElementById("circleWrap");
    const info = document.getElementById("circleInfo");
    if (!wrap || !info) return;
    const keys = ["C", "G", "D", "A", "E", "B", "F#", "Db", "Ab", "Eb", "Bb", "F"];
    const pcs = [0, 7, 2, 9, 4, 11, 6, 1, 8, 3, 10, 5];
    const signatures = ["0 个升降号", "1 个升号", "2 个升号", "3 个升号", "4 个升号", "5 个升号", "6 个升号", "5 个降号", "4 个降号", "3 个降号", "2 个降号", "1 个降号"];
    const minors = ["A 小调", "E 小调", "B 小调", "F# 小调", "C# 小调", "G# 小调", "D# 小调", "Bb 小调", "F 小调", "C 小调", "G 小调", "D 小调"];
    let selected = 0;

    keys.forEach((name, i) => {
      const angle = (-90 + i * 30) * Math.PI / 180;
      const x = 50 + Math.cos(angle) * 41;
      const y = 50 + Math.sin(angle) * 41;
      const b = document.createElement("button");
      b.type = "button";
      b.className = "circle-key";
      b.textContent = name;
      b.style.left = x + "%";
      b.style.top = y + "%";
      b.setAttribute("data-key", i);
      b.setAttribute("aria-label", name + " 大调");
      wrap.appendChild(b);
      b.addEventListener("click", () => select(i, true));
    });

    const majorSteps = [0, 2, 4, 5, 7, 9, 11];
    function chordName(rootPc, steps, flat) {
      return pcName((rootPc + steps[0]) % 12, flat) + (steps[1] === 3 ? "m" : "");
    }

    function renderInfo() {
      const pc = pcs[selected];
      const flat = FLAT_ROOTS.indexOf(pc) !== -1;
      const name = pcName(pc, flat);
      wrap.querySelectorAll(".circle-key").forEach((b, i) => b.classList.toggle("active", i === selected));
      document.getElementById("circleKeyName").textContent = name;
      document.getElementById("circleKeySub").textContent = name.toUpperCase() + " MAJOR";
      const I = chordName(pc, [0, 4, 7], flat);
      const IV = pcName((pc + 5) % 12, flat);
      const V = pcName((pc + 7) % 12, flat);
      const vi = pcName((pc + 9) % 12, flat) + "m";
      info.innerHTML = "" +
        "<h4>" + name + " 大调</h4>" +
        '<div class="row"><span>调号</span><b>' + signatures[selected] + "</b></div>" +
        '<div class="row"><span>关系小调</span><b>' + minors[selected] + "</b></div>" +
        '<div class="row"><span>级数和弦</span><b>' + I + " · " + vi + " · " + V + "</b></div>" +
        '<div class="row"><span>常用进行</span><b>' + name + " – " + IV + " – " + V + " – " + name + "</b></div>" +
        '<div class="hero-actions" style="margin-top:18px">' +
        '<button class="btn btn-primary btn-small" type="button" id="circlePlay">听 I–IV–V–I</button>' +
        '<button class="btn btn-ghost btn-small" type="button" id="circleScale">听这个调的音阶</button>' +
        "</div>";
      document.getElementById("circlePlay").addEventListener("click", () => playProgression(pc, flat));
      document.getElementById("circleScale").addEventListener("click", () => playScale(pc, flat));
    }

    function playScale(pc, flat) {
      AE.stopAll();
      const ctx = AE.unlock();
      if (!ctx) return;
      const t0 = ctx.currentTime + 0.08;
      const seq = majorSteps.concat(majorSteps.slice(0, -1).reverse());
      seq.forEach((s, i) => {
        AE.playNote({ midi: midiOf((pc + s) % 12, 4 + Math.floor((pc + s) / 12)), duration: 0.45, sound: "piano", velocity: 0.75, when: t0 + i * 0.24 });
      });
      void flat;
    }

    function playProgression(pc, flat) {
      AE.stopAll();
      const ctx = AE.unlock();
      if (!ctx) return;
      const chords = [[0, 4, 7], [5, 9, 12], [7, 11, 14], [0, 4, 7]];
      const t0 = ctx.currentTime + 0.1;
      const beatSec = 0.62;
      chords.forEach((steps, i) => {
        steps.forEach((s) => {
          AE.playNote({ midi: midiOf((pc + s) % 12, 4 + Math.floor((pc + s) / 12)), duration: beatSec * 1.7, sound: "strings", velocity: 0.55, when: t0 + i * beatSec * 2 });
        });
        AE.playNote({ midi: midiOf(pc, 3), duration: beatSec * 1.7, sound: "bass", velocity: 0.6, when: t0 + i * beatSec * 2 });
      });
      void flat;
    }

    function select(i, play) {
      selected = i;
      renderInfo();
      if (play) {
        const pc = pcs[i];
        AE.unlock();
        AE.playNote({ midi: midiOf(pc, 4), duration: 1.2, sound: "piano", velocity: 0.8 });
      }
    }

    select(0, false);
  }

  /* ---------------- 节拍器 ---------------- */
  function initMetronome() {
    const range = document.getElementById("metroBpm");
    const label = document.getElementById("metroBpmLabel");
    const beats = document.getElementById("metroBeats");
    const toggle = document.getElementById("metroToggle");
    const dot = document.getElementById("metroDot");
    if (!range || !toggle) return;
    let running = false;

    range.addEventListener("input", () => {
      label.textContent = range.value;
      if (running) { start(); }
    });

    function start() {
      AE.startMetronome(parseInt(range.value, 10), parseInt(beats.value, 10), (beat, accent) => {
        const n = parseInt(beats.value, 10);
        dot.textContent = (beat % n) + 1;
        dot.classList.toggle("accent", accent);
        dot.classList.add("beat");
        setTimeout(() => dot.classList.remove("beat"), 90);
      });
    }

    toggle.addEventListener("click", () => {
      running = !running;
      if (running) {
        toggle.textContent = "停止";
        start();
      } else {
        toggle.textContent = "开始";
        AE.stopMetronome();
        dot.textContent = "—";
        dot.classList.remove("beat", "accent");
      }
    });
    beats.addEventListener("change", () => { if (running) start(); });
  }

  /* ---------------- 鼓机 ---------------- */
  function initRhythm() {
    const gridEl = document.getElementById("rhythmGrid");
    const playBtn = document.getElementById("rhythmPlay");
    const bpmRange = document.getElementById("rhythmBpm");
    const bpmLabel = document.getElementById("rhythmBpmLabel");
    if (!gridEl || !playBtn) return;
    const rows = [
      { key: "kick", label: "底鼓" },
      { key: "snare", label: "军鼓" },
      { key: "hat", label: "踩镲" }
    ];
    const patterns = {
      basic: { kick: [0, 8], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14] },
      rock: { kick: [0, 3, 8, 10], snare: [4, 12], hat: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15] },
      funk: { kick: [0, 3, 6, 10, 11], snare: [4, 12], hat: [0, 2, 3, 5, 6, 8, 10, 11, 13, 14] }
    };
    let pattern = JSON.parse(JSON.stringify(patterns.basic));
    let playing = false;
    let timer = null;
    let step = 0;
    let nextTime = 0;
    let lastStep = -1;

    gridEl.innerHTML = rows.map((r) => '<div class="rhythm-row"><span class="rhythm-label">' + r.label + "</span>" +
      Array.from({ length: 16 }, (_, i) => '<button class="step" type="button" data-row="' + r.key + '" data-step="' + i + '" aria-label="' + r.label + "第" + (i + 1) + '格"></button>').join("") + "</div>").join("");
    const stepBtns = gridEl.querySelectorAll(".step");

    function paint() {
      stepBtns.forEach((b) => {
        const row = b.getAttribute("data-row");
        const i = parseInt(b.getAttribute("data-step"), 10);
        b.classList.toggle("on", pattern[row].indexOf(i) !== -1);
      });
    }

    gridEl.addEventListener("click", (e) => {
      const b = e.target.closest(".step");
      if (!b) return;
      const row = b.getAttribute("data-row");
      const i = parseInt(b.getAttribute("data-step"), 10);
      const arr = pattern[row];
      const idx = arr.indexOf(i);
      if (idx === -1) arr.push(i); else arr.splice(idx, 1);
      paint();
    });

    function setGroove(name) {
      pattern = JSON.parse(JSON.stringify(patterns[name]));
      paint();
    }
    document.querySelectorAll("[data-groove]").forEach((b) => {
      b.addEventListener("click", () => setGroove(b.getAttribute("data-groove")));
    });

    bpmRange.addEventListener("input", () => { bpmLabel.textContent = bpmRange.value; });

    function tick() {
      const ctx = AE.unlock();
      if (!ctx) return;
      const bpm = parseInt(bpmRange.value, 10);
      const stepDur = 60 / bpm / 4;
      while (nextTime < ctx.currentTime + 0.16) {
        const s = step;
        const delay = Math.max(0, (nextTime - ctx.currentTime) * 1000);
        rows.forEach((r) => {
          if (pattern[r.key].indexOf(s) !== -1) AE.drum(r.key, nextTime, r.key === "hat" ? 0.45 : 0.8);
        });
        setTimeout(() => {
          if (!playing) return;
          stepBtns.forEach((b) => b.classList.remove("current"));
          stepBtns.forEach((b) => { if (parseInt(b.getAttribute("data-step"), 10) === s) b.classList.add("current"); });
          lastStep = s;
        }, delay);
        nextTime += stepDur;
        step = (step + 1) % 16;
      }
    }

    playBtn.addEventListener("click", () => {
      if (playing) {
        playing = false;
        clearInterval(timer);
        timer = null;
        step = 0;
        stepBtns.forEach((b) => b.classList.remove("current"));
        playBtn.textContent = "播放循环";
        void lastStep;
        return;
      }
      const ctx = AE.unlock();
      if (!ctx) return;
      playing = true;
      step = 0;
      nextTime = ctx.currentTime + 0.12;
      timer = setInterval(tick, 25);
      tick();
      playBtn.textContent = "停止循环";
    });

    setGroove("basic");
  }

  /* ---------------- 内容渲染 ---------------- */
  function renderContent() {
    const tl = document.getElementById("historyTimeline");
    if (tl) {
      tl.innerHTML = D.timeline.map((t) => '<div class="timeline-item"><div class="era">' + E.esc(t.era) + '</div><div class="years">' + E.esc(t.years) + "</div><p>" + E.esc(t.text) + '</p><div class="works">' + E.esc(t.works) + "</div></div>").join("");
    }
    const cn = document.getElementById("chineseTimeline");
    if (cn) {
      cn.innerHTML = D.chineseTimeline.map((t) => '<div class="card"><span class="card-tag">中国音乐</span><h3 style="margin-top:8px;font-size:18px">' + E.esc(t.era) + '</h3><p style="margin-top:8px">' + E.esc(t.text) + "</p></div>").join("");
    }
    const gloss = document.getElementById("glossaryList");
    if (gloss) {
      const input = document.getElementById("glossSearch");
      const paint = (list) => {
        gloss.innerHTML = list.map((g) => '<details class="gloss-item"><summary>' + E.esc(g.term) + "</summary><p>" + E.esc(g.text) + "</p></details>").join("") || '<div class="community-note">没有找到这个词，换个说法试试。</div>';
      };
      paint(D.glossary);
      if (input) {
        input.addEventListener("input", () => {
          const qq = input.value.trim().toLowerCase();
          paint(qq ? D.glossary.filter((g) => (g.term + g.text).toLowerCase().includes(qq)) : D.glossary);
        });
      }
    }
    const tips = document.getElementById("tipsGrid");
    if (tips) {
      tips.innerHTML = D.tips.map((t, i) => '<div class="card"><span class="card-tag">TIP ' + String(i + 1).padStart(2, "0") + "</span><p style=\"margin-top:10px;color:var(--ivory);font-size:14px\">" + E.esc(t) + "</p></div>").join("");
    }
  }

  initScale();
  initIntervals();
  initChords();
  initProgression();
  initCircle();
  initMetronome();
  initRhythm();
  renderContent();

  window.addEventListener("pagehide", () => {
    AE.stopAll();
    AE.stopMetronome();
  });
})();
