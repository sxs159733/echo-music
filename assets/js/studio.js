/* 创作工坊：钢琴、录音、卷帘、本地曲库、JSON / MIDI 导出与发布代码 */
(function () {
  "use strict";
  const D = window.MUSIC_DATA;
  const E = window.Echo;
  const AE = window.AudioEngine;
  if (!D || !E || !AE) return;

  const $ = (id) => document.getElementById(id);
  const pianoEl = $("piano");
  const rollCanvas = $("roll");
  const rollEmpty = $("rollEmpty");
  if (!pianoEl || !rollCanvas) return;

  const SOUNDS = [
    ["piano", "钢琴"], ["ep", "电钢琴"], ["musicbox", "八音盒"], ["marimba", "马林巴"],
    ["strings", "弦乐"], ["cello", "大提琴"], ["guitar", "古典吉他"], ["harp", "竖琴"],
    ["guzheng", "古筝"], ["pipa", "琵琶"], ["erhu", "二胡"], ["dizi", "竹笛"],
    ["flute", "长笛"], ["clarinet", "单簧管"], ["sax", "萨克斯"], ["trumpet", "小号"],
    ["horn", "圆号"], ["organ", "管风琴"], ["synth", "合成器"], ["theremin", "特雷门琴"],
    ["pad", "氛围铺底"], ["timpani", "定音鼓"]
  ];
  const SOUND_LABELS = {};
  SOUNDS.forEach((s) => { SOUND_LABELS[s[0]] = s[1]; });

  const START_MIDI = 48, END_MIDI = 83;
  const WHITE_PCS = [0, 2, 4, 5, 7, 9, 11];
  const KEYMAP = {
    z: 60, s: 61, x: 62, d: 63, c: 64, v: 65, g: 66, b: 67, h: 68, n: 69, j: 70, m: 71,
    q: 72, "2": 73, w: 74, "3": 75, e: 76, r: 77, "5": 78, t: 79, "6": 80, y: 81, "7": 82, u: 83
  };
  const KEY_HINT = {};
  Object.keys(KEYMAP).forEach((k) => { KEY_HINT[KEYMAP[k]] = k.toUpperCase(); });

  const held = new Map();
  const pointers = new Map();
  const rec = { on: false, startMs: 0, beatMs: 500, events: [], open: new Map(), startedMetro: false };
  const transport = { on: false, runId: 0, timers: [], voices: [], raf: null };
  let metro = { on: false };
  let events = [];
  let currentId = null;
  let currentCreatedAt = null;
  let publishWorkId = null;
  let publishGenerated = false;

  const bpm = () => parseInt($("bpmRange").value, 10) || 92;
  const sound = () => $("soundSelect").value || "piano";
  const r3 = (n) => Math.round(n * 1000) / 1000;
  const today = () => new Date().toISOString().slice(0, 10);
  const clampMidi = (m) => Math.max(24, Math.min(96, Math.round(m)));

  function makeId() {
    return "user-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 5);
  }

  function setStatus(text) {
    const el = $("recState");
    if (el) el.textContent = text;
  }

  /* ---------------- 钢琴 ---------------- */
  function buildPiano() {
    const whiteMidis = [];
    for (let m = START_MIDI; m <= END_MIDI; m++) {
      if (WHITE_PCS.indexOf(m % 12) !== -1) whiteMidis.push(m);
    }
    const whiteCount = whiteMidis.length;
    let whiteIndex = 0;
    const frag = document.createDocumentFragment();

    for (let m = START_MIDI; m <= END_MIDI; m++) {
      const pc = m % 12;
      const isWhite = WHITE_PCS.indexOf(pc) !== -1;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pkey " + (isWhite ? "white" : "black");
      btn.setAttribute("data-midi", String(m));
      btn.setAttribute("aria-label", AE.midiToName(m));
      btn.tabIndex = -1;
      const hint = KEY_HINT[m] || "";
      if (isWhite) {
        const label = pc === 0 ? '<span class="note-label" style="position:absolute;bottom:22px;left:0;right:0;text-align:center">' + AE.midiToName(m) + "</span>" : "";
        btn.innerHTML = label + (hint ? '<span class="kb-hint">' + hint + "</span>" : "");
        frag.appendChild(btn);
        whiteIndex++;
      } else {
        btn.style.left = (whiteIndex / whiteCount) * 100 + "%";
        if (hint) btn.innerHTML = '<span class="kb-hint">' + hint + "</span>";
        frag.appendChild(btn);
      }
    }
    pianoEl.innerHTML = "";
    pianoEl.appendChild(frag);
  }

  function keyEl(midi) {
    return pianoEl.querySelector('[data-midi="' + midi + '"]');
  }

  function pressNote(midi) {
    const cur = held.get(midi);
    if (cur) { cur.count++; return; }
    const voice = AE.noteOn(midi, sound(), 0.85);
    const el = keyEl(midi);
    if (el) el.classList.add("active");
    held.set(midi, { voice, count: 1 });
    if (rec.on) recordStart(midi);
  }

  function releaseNote(midi) {
    const cur = held.get(midi);
    if (!cur) return;
    cur.count--;
    if (cur.count > 0) return;
    held.delete(midi);
    AE.noteOff(cur.voice);
    const el = keyEl(midi);
    if (el && !el.classList.contains("auto")) el.classList.remove("active");
    if (rec.on) recordEnd(midi);
  }

  function releaseAll() {
    Array.from(held.keys()).forEach((m) => {
      const cur = held.get(m);
      if (cur) AE.noteOff(cur.voice);
      const el = keyEl(m);
      if (el) el.classList.remove("active");
    });
    held.clear();
    pointers.clear();
  }

  pianoEl.addEventListener("pointerdown", (e) => {
    const el = e.target.closest(".pkey");
    if (!el) return;
    e.preventDefault();
    const midi = parseInt(el.getAttribute("data-midi"), 10);
    pointers.set(e.pointerId, { midi });
    try { el.setPointerCapture(e.pointerId); } catch (err) {}
    pressNote(midi);
  });

  function onPointerEnd(e) {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    pointers.delete(e.pointerId);
    releaseNote(p.midi);
  }
  pianoEl.addEventListener("pointerup", onPointerEnd);
  pianoEl.addEventListener("pointercancel", onPointerEnd);
  pianoEl.addEventListener("lostpointercapture", onPointerEnd);
  pianoEl.addEventListener("contextmenu", (e) => e.preventDefault());

  function isTyping(e) {
    const t = e.target;
    return !!(t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable));
  }

  document.addEventListener("keydown", (e) => {
    if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || isTyping(e)) return;
    const midi = KEYMAP[e.key.toLowerCase()];
    if (midi == null) return;
    e.preventDefault();
    pressNote(midi);
  });
  document.addEventListener("keyup", (e) => {
    if (isTyping(e)) return;
    const midi = KEYMAP[e.key.toLowerCase()];
    if (midi == null) return;
    releaseNote(midi);
  });
  window.addEventListener("blur", releaseAll);

  function flashKey(midi) {
    const el = keyEl(midi);
    if (!el) return;
    el.classList.add("active", "auto");
    setTimeout(() => {
      el.classList.remove("auto");
      if (!held.has(midi)) el.classList.remove("active");
    }, 170);
  }

  /* ---------------- 录音 ---------------- */
  function recordStart(midi) {
    const t = performance.now();
    const prev = rec.open.get(midi);
    if (prev) {
      prev.ev.beats = Math.max(0.08, (t - prev.startMs) / rec.beatMs);
    }
    const ev = { midi, start: Math.max(0, (t - rec.startMs) / rec.beatMs), beats: null };
    rec.events.push(ev);
    rec.open.set(midi, { ev, startMs: t });
  }

  function recordEnd(midi) {
    const open = rec.open.get(midi);
    if (!open) return;
    open.ev.beats = Math.max(0.08, (performance.now() - open.startMs) / rec.beatMs);
    rec.open.delete(midi);
  }

  function quantize(list) {
    const g = parseFloat($("quantSelect").value) || 0;
    return list.map((e) => {
      const start = g ? Math.round(e.start / g) * g : r3(e.start);
      const beats = g ? Math.max(g, Math.round((e.beats || g) / g) * g) : Math.max(0.08, r3(e.beats || 0.5));
      return { midi: e.midi, start: r3(Math.max(0, start)), beats: r3(beats) };
    }).sort((a, b) => a.start - b.start || a.midi - b.midi);
  }

  function startRecording() {
    stopTransport();
    const ctx = AE.unlock();
    if (!ctx) { E.toast("当前浏览器无法启动音频"); return; }
    releaseAll();
    events = [];
    currentId = null;
    currentCreatedAt = null;
    publishWorkId = null;
    rec.on = true;
    rec.beatMs = 60000 / bpm();
    rec.startMs = performance.now();
    rec.events = [];
    rec.open.clear();
    rec.startedMetro = false;
    if ($("metroChk").checked && !metro.on) {
      startMetro();
      rec.startedMetro = true;
    }
    updateRecUI();
    refreshRoll();
    setStatus("录音中");
    E.toast("开始录音 · " + bpm() + " BPM");
  }

  function stopRecording() {
    if (!rec.on) return;
    const now = performance.now();
    rec.open.forEach((o) => {
      o.ev.beats = Math.max(0.08, (now - o.startMs) / rec.beatMs);
    });
    rec.open.clear();
    rec.on = false;
    events = quantize(rec.events).filter((e) => e.midi != null);
    if (rec.startedMetro) {
      stopMetro();
      $("metroChk").checked = false;
      rec.startedMetro = false;
    }
    updateRecUI();
    refreshRoll();
    setStatus("就绪");
    if (events.length) E.toast("录下 " + events.length + " 个音，已按量化对齐");
    else E.toast("没有录到音符，再试一次");
  }

  function updateRecUI() {
    const btn = $("recBtn");
    if (!btn) return;
    if (rec.on) {
      btn.classList.add("recording");
      btn.innerHTML = E.icon("stop") + " 停止录音";
    } else {
      btn.classList.remove("recording");
      btn.innerHTML = E.icon("record") + " 录音";
    }
  }

  /* ---------------- 节拍器 ---------------- */
  function startMetro() {
    const ctx = AE.unlock();
    if (!ctx) return;
    AE.startMetronome(bpm(), 4, (beat, accent) => {
      const led = $("metroLed");
      if (!led) return;
      led.classList.add("on");
      setTimeout(() => led.classList.remove("on"), accent ? 160 : 90);
    });
    metro.on = true;
  }
  function stopMetro() {
    AE.stopMetronome();
    metro.on = false;
    const led = $("metroLed");
    if (led) led.classList.remove("on");
  }
  $("metroChk").addEventListener("change", () => {
    if ($("metroChk").checked) startMetro();
    else stopMetro();
  });

  /* ---------------- 卷帘 ---------------- */
  function rollTotal() {
    const end = events.reduce((m, e) => Math.max(m, e.start + e.beats), 0);
    return Math.max(8, Math.ceil((end + 0.01) / 4) * 4);
  }

  function roundedRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function drawRoll(progress) {
    if (!rollCanvas) return;
    const rect = rollCanvas.getBoundingClientRect();
    const W = Math.max(260, Math.round(rect.width || rollCanvas.clientWidth || 720));
    const H = 230;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (rollCanvas.width !== Math.round(W * dpr) || rollCanvas.height !== Math.round(H * dpr)) {
      rollCanvas.width = Math.round(W * dpr);
      rollCanvas.height = Math.round(H * dpr);
    }
    const ctx = rollCanvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    const padL = 34, padR = 16, padT = 16, padB = 22;
    const iw = W - padL - padR;
    const ih = H - padT - padB;
    let lo = START_MIDI, hi = END_MIDI;
    events.forEach((e) => { lo = Math.min(lo, e.midi); hi = Math.max(hi, e.midi); });
    lo -= 1; hi += 1;
    const span = Math.max(1, hi - lo);
    const rowH = ih / (span + 1);
    const total = rollTotal();

    for (let m = lo; m <= hi; m++) {
      const y = padT + (hi - m) * rowH + rowH / 2;
      const isC = m % 12 === 0;
      ctx.strokeStyle = isC ? "rgba(217,178,111,.26)" : "rgba(233,220,190,.055)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(W - padR, y);
      ctx.stroke();
      if (isC) {
        ctx.fillStyle = "rgba(167,171,189,.7)";
        ctx.font = "9px ui-monospace, monospace";
        ctx.fillText(AE.midiToName(m), 4, y + 3);
      }
    }

    for (let b = 0; b <= total + 0.001; b += 0.5) {
      const x = padL + (b / total) * iw;
      const isBar = Math.abs(b % 4) < 0.001;
      const isBeat = Math.abs(b % 1) < 0.001;
      if (!isBeat && b % 0.5 !== 0) continue;
      ctx.strokeStyle = isBar ? "rgba(233,220,190,.2)" : isBeat ? "rgba(233,220,190,.09)" : "rgba(233,220,190,.035)";
      ctx.beginPath();
      ctx.moveTo(x, padT);
      ctx.lineTo(x, H - padB);
      ctx.stroke();
      if (isBar) {
        ctx.fillStyle = "rgba(167,171,189,.65)";
        ctx.font = "8px ui-monospace, monospace";
        ctx.fillText(String(Math.round(b / 4) + 1), x + 3, H - 7);
      }
    }

    events.forEach((e) => {
      const x = padL + (e.start / total) * iw;
      const w = Math.max(4, (e.beats / total) * iw - 1.5);
      const y = padT + (hi - e.midi) * rowH + 1.5;
      const h = Math.max(3, rowH - 2.5);
      ctx.fillStyle = e.midi % 12 === 0 ? "rgba(240,211,154,.95)" : "rgba(217,178,111,.8)";
      roundedRect(ctx, x, y, Math.min(w, W - padR - x), h, 2);
      ctx.fill();
    });

    if (progress != null && progress > 0) {
      const x = padL + Math.min(1, progress) * iw;
      ctx.strokeStyle = "rgba(255,246,224,.9)";
      ctx.lineWidth = 1.6;
      ctx.shadowColor = "rgba(217,178,111,.8)";
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(x, padT - 2);
      ctx.lineTo(x, H - padB + 2);
      ctx.stroke();
      ctx.shadowBlur = 0;
    }

    if (rollEmpty) rollEmpty.style.display = events.length ? "none" : "grid";
  }

  function updateRoll() {
    drawRoll(0);
    const span = events.reduce((m, e) => Math.max(m, e.start + e.beats), 0);
    $("noteCount").textContent = String(events.length);
    $("lengthLabel").textContent = (r3(span) || 0) + " 拍";
    let last = null;
    events.forEach((e) => { if (!last || e.start >= last.start) last = e; });
    $("lastNote").textContent = last ? AE.midiToName(last.midi) + " · " + r3(last.start) + " 拍" : "—";
    $("playheadLabel").textContent = "0.0";
    $("barLabel").textContent = "1";
  }

  function refreshRoll() {
    updateRoll();
    if (publishGenerated) {
      publishGenerated = false;
      publishWorkId = null;
      $("publishCode").textContent = "内容已改变，请重新生成发布代码。";
    }
  }

  /* ---------------- 播放 ---------------- */
  function updatePlayUI() {
    const btn = $("playBtn");
    if (!btn) return;
    btn.innerHTML = transport.on ? E.icon("stop") + " 停止" : E.icon("play") + " 播放";
  }

  function stopTransport(silent) {
    transport.runId++;
    transport.on = false;
    transport.timers.forEach((t) => clearTimeout(t));
    transport.timers = [];
    transport.voices.forEach((v) => { try { v.stop(); } catch (e) {} });
    transport.voices = [];
    if (transport.raf) { cancelAnimationFrame(transport.raf); transport.raf = null; }
    pianoEl.querySelectorAll(".pkey.auto").forEach((el) => {
      el.classList.remove("auto");
      const m = parseInt(el.getAttribute("data-midi"), 10);
      if (!held.has(m)) el.classList.remove("active");
    });
    updatePlayUI();
    if (!silent) {
      drawRoll(0);
      $("playheadLabel").textContent = "0.0";
      $("barLabel").textContent = "1";
      if (!rec.on) setStatus("就绪");
    }
  }

  function animateRoll(runId, delayMs, durationMs, totalBeats) {
    if (transport.raf) cancelAnimationFrame(transport.raf);
    const begin = performance.now() + Math.max(0, delayMs);
    const frame = () => {
      if (runId !== transport.runId) return;
      const p = Math.max(0, Math.min(1, (performance.now() - begin) / Math.max(1, durationMs)));
      drawRoll(p);
      $("playheadLabel").textContent = (p * totalBeats).toFixed(1);
      $("barLabel").textContent = String(Math.max(1, Math.floor((p * totalBeats) / 4) + 1));
      if (p < 1) transport.raf = requestAnimationFrame(frame);
      else transport.raf = null;
    };
    transport.raf = requestAnimationFrame(frame);
  }

  function playRound(runId) {
    const ctx = AE.unlock();
    if (!ctx) return;
    const beatSec = 60 / bpm();
    const start = ctx.currentTime + 0.12;
    const sorted = events.slice().sort((a, b) => a.start - b.start);
    transport.voices = [];
    sorted.forEach((e) => {
      const when = start + e.start * beatSec;
      const v = AE.playNote({
        midi: e.midi,
        duration: Math.max(0.08, e.beats * beatSec),
        sound: sound(),
        velocity: 0.8,
        when
      });
      if (v) transport.voices.push(v);
      transport.timers.push(setTimeout(() => {
        if (runId !== transport.runId) return;
        flashKey(e.midi);
      }, Math.max(0, (when - ctx.currentTime) * 1000)));
    });

    const totalBeats = sorted.reduce((m, e) => Math.max(m, e.start + e.beats), 0);
    const durationMs = Math.max(300, totalBeats * beatSec * 1000);
    animateRoll(runId, (start - ctx.currentTime) * 1000, durationMs, totalBeats);

    transport.timers.push(setTimeout(() => {
      if (runId !== transport.runId) return;
      if ($("loopChk").checked && transport.on) playRound(runId);
      else stopTransport();
    }, durationMs + 240));
  }

  function playSequence() {
    if (!events.length) { E.toast("卷帘里还没有音符，先录一段"); return; }
    if (rec.on) stopRecording();
    stopTransport(true);
    const ctx = AE.unlock();
    if (!ctx) { E.toast("当前浏览器无法启动音频"); return; }
    transport.on = true;
    transport.runId++;
    updatePlayUI();
    setStatus("播放中");
    playRound(transport.runId);
  }

  /* ---------------- 本地作品 ---------------- */
  function buildWork(idOverride) {
    const title = ($("workTitle").value || "").trim() || "未命名作品";
    return {
      id: idOverride || currentId || makeId(),
      title,
      author: ($("workAuthor").value || "").trim(),
      desc: ($("workDesc").value || "").trim(),
      notes: events.map((e) => ({ midi: e.midi, start: r3(e.start), beats: r3(e.beats) })),
      bpm: bpm(),
      sound: sound(),
      instrumentName: SOUND_LABELS[sound()] || "钢琴",
      createdAt: currentCreatedAt || today(),
      updatedAt: today()
    };
  }

  function saveLocal() {
    if (!events.length) { E.toast("先录几个音再保存"); return; }
    const w = buildWork();
    const list = E.getLocalWorks();
    const idx = list.findIndex((x) => x.id === w.id);
    if (idx >= 0) list[idx] = w; else list.unshift(w);
    try {
      E.setLocalWorks(list);
    } catch (e) {
      E.toast("保存失败，浏览器存储可能已满");
      return;
    }
    currentId = w.id;
    currentCreatedAt = w.createdAt;
    $("workTitle").value = w.title;
    try { localStorage.setItem("echo-studio-author", w.author); } catch (e) {}
    renderWorks();
    E.toast("已保存到本地曲库");
  }

  function loadData(w, opts) {
    const o = opts || {};
    stopTransport();
    events = normalizeNotes(w.notes);
    const b = Math.max(50, Math.min(180, parseInt(w.bpm, 10) || 92));
    $("bpmRange").value = String(b);
    $("bpmLabel").textContent = String(b);
    if (w.sound && SOUND_LABELS[E.studioSound(w.sound)]) $("soundSelect").value = E.studioSound(w.sound);
    $("workTitle").value = w.title || "";
    $("workAuthor").value = w.author || $("workAuthor").value;
    $("workDesc").value = w.desc || "";
    currentId = o.local ? w.id : null;
    currentCreatedAt = w.createdAt || today();
    publishWorkId = null;
    refreshRoll();
    E.toast(o.message || "已载入");
  }

  function normalizeNotes(src) {
    if (!src) return [];
    if (typeof src === "string") {
      return AE.parseNotes(src)
        .filter((n) => n.midi != null)
        .map((n) => ({ midi: clampMidi(n.midi), start: r3(n.start), beats: r3(n.beats) }));
    }
    if (!Array.isArray(src)) {
      if (src.notes) return normalizeNotes(src.notes);
      return [];
    }
    let cursor = 0;
    return src.filter((n) => n && n.midi != null).map((n) => {
      const rawStart = parseFloat(n.start);
      const start = isFinite(rawStart) ? Math.max(0, rawStart) : cursor;
      const rawBeats = parseFloat(n.beats);
      const beats = Math.max(0.05, isFinite(rawBeats) ? rawBeats : 1);
      cursor = Math.max(cursor, start + beats);
      return { midi: clampMidi(n.midi), start: r3(start), beats: r3(beats) };
    }).sort((a, b) => a.start - b.start || a.midi - b.midi);
  }

  function renderWorks() {
    const box = $("savedWorks");
    if (!box) return;
    const list = E.getLocalWorks().slice().sort((a, b) => String(b.updatedAt || b.createdAt || "").localeCompare(String(a.updatedAt || a.createdAt || "")));
    $("workCount").textContent = list.length + " 件";
    if (!list.length) {
      box.innerHTML = '<div class="studio-empty">还没有保存的作品。<br>录一段，点「保存到本地」。</div>';
      return;
    }
    box.innerHTML = list.map((w) => {
      const n = normalizeNotes(w.notes).length;
      return '<div class="work-item" data-work-id="' + E.esc(w.id) + '">' +
        '<div class="meta"><b>' + E.esc(w.title || "未命名作品") + "</b><span>" + n + " 个音 · " + (w.bpm || 92) + " BPM · " + E.esc((w.updatedAt || w.createdAt || "").slice(0, 10)) + "</span></div>" +
        '<div class="work-actions">' +
        '<button class="icon-btn" type="button" data-load="' + E.esc(w.id) + '" title="载入" aria-label="载入作品">' + E.icon("folder") + "</button>" +
        '<button class="icon-btn" type="button" data-del="' + E.esc(w.id) + '" title="删除" aria-label="删除作品">' + E.icon("trash") + "</button>" +
        "</div></div>";
    }).join("");
  }

  function loadLocal(id) {
    const list = E.getLocalWorks();
    const w = list.find((x) => x.id === id);
    if (!w) { E.toast("没有找到这件作品"); return; }
    loadData(w, { local: true, message: "已载入「" + (w.title || "未命名作品") + "」" });
  }

  function deleteLocal(id) {
    const list = E.getLocalWorks().filter((x) => x.id !== id);
    try { E.setLocalWorks(list); } catch (e) {}
    if (currentId === id) {
      currentId = null;
      currentCreatedAt = null;
    }
    renderWorks();
    E.toast("已从本地曲库删除");
  }

  /* ---------------- 导出 / 导入 ---------------- */
  function safeName(s) {
    return String(s || "echo-work").replace(/[\\/:*?"<>|]+/g, "-").slice(0, 40) || "echo-work";
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  function exportJson() {
    if (!events.length) { E.toast("先录几个音再导出"); return; }
    const work = buildWork();
    const data = Object.assign({ app: "echo-studio", version: 1 }, work);
    downloadBlob(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }), safeName(work.title) + ".json");
    E.toast("JSON 已导出");
  }

  function vlq(n) {
    const out = [n & 0x7f];
    n >>= 7;
    while (n > 0) {
      out.unshift((n & 0x7f) | 0x80);
      n >>= 7;
    }
    return out;
  }

  function exportMidi() {
    if (!events.length) { E.toast("先录几个音再导出"); return; }
    const PPQ = 480;
    const track = [];
    const push = (...arr) => track.push.apply(track, arr);
    const us = Math.round(60000000 / bpm());

    push(0x00, 0xFF, 0x03, 4, 0x45, 0x63, 0x68, 0x6F);
    push(0x00, 0xFF, 0x51, 0x03, (us >> 16) & 0xFF, (us >> 8) & 0xFF, us & 0xFF);

    const list = [];
    events.forEach((e) => {
      list.push({ t: Math.round(e.start * PPQ), on: true, midi: e.midi });
      list.push({ t: Math.round((e.start + e.beats) * PPQ), on: false, midi: e.midi });
    });
    list.sort((a, b) => a.t - b.t || (a.on ? 1 : 0) - (b.on ? 1 : 0));

    let prev = 0;
    list.forEach((x) => {
      const delta = Math.max(0, x.t - prev);
      prev = x.t;
      push.apply(null, vlq(delta));
      push(x.on ? 0x90 : 0x80, x.midi & 0x7f, x.on ? 94 : 0);
    });
    push(0x00, 0xFF, 0x2F, 0x00);

    const header = [0x4D, 0x54, 0x68, 0x64, 0x00, 0x00, 0x00, 0x06, 0x00, 0x00, 0x00, 0x01, (PPQ >> 8) & 0xFF, PPQ & 0xFF];
    const trackHead = [0x4D, 0x54, 0x72, 0x6B, (track.length >>> 24) & 0xFF, (track.length >>> 16) & 0xFF, (track.length >>> 8) & 0xFF, track.length & 0xFF];
    const bytes = new Uint8Array(header.length + trackHead.length + track.length);
    bytes.set(header, 0);
    bytes.set(trackHead, header.length);
    bytes.set(track, header.length + trackHead.length);
    downloadBlob(new Blob([bytes], { type: "audio/midi" }), safeName($("workTitle").value) + ".mid");
    E.toast("MIDI 已导出，可拖进 DAW");
  }

  function importJson(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result || ""));
        if (!data || (!data.notes && !Array.isArray(data))) throw new Error("格式不对");
        const notes = normalizeNotes(data.notes || data);
        if (!notes.length) throw new Error("没有音符");
        events = notes;
        currentId = null;
        currentCreatedAt = today();
        if (data.title) $("workTitle").value = data.title;
        if (data.author) $("workAuthor").value = data.author;
        if (data.desc) $("workDesc").value = data.desc;
        if (data.bpm) {
          const b = Math.max(50, Math.min(180, parseInt(data.bpm, 10) || 92));
          $("bpmRange").value = String(b);
          $("bpmLabel").textContent = String(b);
        }
        if (data.sound && SOUND_LABELS[E.studioSound(data.sound)]) $("soundSelect").value = E.studioSound(data.sound);
        publishWorkId = null;
        refreshRoll();
        E.toast("导入成功 · " + notes.length + " 个音");
      } catch (err) {
        E.toast("导入失败：不是有效的作品 JSON");
      }
    };
    reader.readAsText(file);
  }

  /* ---------------- 发布 ---------------- */
  function publishSnippet() {
    if (!events.length) { E.toast("先录几个音再发布"); return; }
    if (!publishWorkId) publishWorkId = currentId || makeId();
    const work = buildWork(publishWorkId);
    if (!$("workTitle").value.trim()) $("workTitle").value = work.title;
    publishGenerated = true;
    $("publishCode").textContent = "  " + JSON.stringify(work, null, 2).split("\n").join("\n  ");
    E.toast("发布代码已生成，复制后粘贴到 user-compositions.js");
  }

  function copyText(text) {
    const fallback = () => new Promise((resolve) => {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); } catch (e) {}
      ta.remove();
      resolve();
    });
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).catch(fallback);
    }
    return fallback();
  }

  /* ---------------- 内置旋律 ---------------- */
  function populateBuiltin() {
    const sel = $("builtinSelect");
    sel.innerHTML = D.melodies.map((m) => '<option value="' + E.esc(m.id) + '">' + E.esc(m.title) + " · " + E.esc(m.category) + "</option>").join("");
  }

  function loadBuiltinById(id) {
    const m = D.melodies.find((x) => x.id === id);
    if (!m) return;
    loadData({
      title: m.title + "（改编）",
      author: $("workAuthor").value,
      desc: "改编自《" + m.title + "》，原曲为" + m.origin + "。",
      notes: m.notes,
      bpm: m.bpm,
      sound: m.sound || "piano"
    }, { local: false, message: "已载入《" + m.title + "》，可以直接改" });
  }

  /* ---------------- 初始化 ---------------- */
  function init() {
    buildPiano();

    const soundSel = $("soundSelect");
    soundSel.innerHTML = SOUNDS.map((s) => '<option value="' + s[0] + '">' + s[1] + "</option>").join("");
    soundSel.value = "piano";

    populateBuiltin();
    try { $("workAuthor").value = localStorage.getItem("echo-studio-author") || ""; } catch (e) {}

    $("bpmRange").addEventListener("input", () => {
      $("bpmLabel").textContent = $("bpmRange").value;
      if (metro.on) AE.setBpm(bpm());
      if (publishGenerated) {
        publishGenerated = false;
        publishWorkId = null;
        $("publishCode").textContent = "内容已改变，请重新生成发布代码。";
      }
    });
    $("volRange").addEventListener("input", () => AE.setVolume(parseInt($("volRange").value, 10) / 100));
    AE.setVolume(parseInt($("volRange").value, 10) / 100);

    $("playBtn").addEventListener("click", () => {
      if (transport.on) stopTransport();
      else playSequence();
    });

    $("recBtn").addEventListener("click", () => {
      if (rec.on) stopRecording();
      else startRecording();
    });

    $("undoBtn").addEventListener("click", () => {
      if (!events.length) { E.toast("没有可撤销的音符"); return; }
      events.pop();
      refreshRoll();
      E.toast("已撤销最后一个音");
    });

    $("clearBtn").addEventListener("click", () => {
      if (!events.length && !rec.on) { E.toast("卷帘已经是空的"); return; }
      if (rec.on) stopRecording();
      if (!window.confirm("清空卷帘里的全部音符？此操作不能恢复。")) return;
      events = [];
      currentId = null;
      currentCreatedAt = null;
      publishWorkId = null;
      refreshRoll();
      E.toast("卷帘已清空");
    });

    $("saveBtn").addEventListener("click", saveLocal);
    $("newBtn").addEventListener("click", () => {
      stopTransport();
      if (rec.on) stopRecording();
      events = [];
      currentId = null;
      currentCreatedAt = null;
      publishWorkId = null;
      $("workTitle").value = "";
      $("workDesc").value = "";
      refreshRoll();
      E.toast("已新建空白作品");
    });

    $("exportJson").addEventListener("click", exportJson);
    $("exportMidi").addEventListener("click", exportMidi);
    $("importFile").addEventListener("change", (e) => {
      const f = e.target.files && e.target.files[0];
      importJson(f);
      e.target.value = "";
    });
    $("loadBuiltin").addEventListener("click", () => loadBuiltinById($("builtinSelect").value));
    $("publishBtn").addEventListener("click", publishSnippet);
    $("copyCode").addEventListener("click", () => {
      if (!publishGenerated) { E.toast("先生成发布代码"); return; }
      copyText($("publishCode").textContent).then(() => E.toast("代码已复制"));
    });

    ["workTitle", "workAuthor", "workDesc"].forEach((id) => {
      $(id).addEventListener("input", () => {
        if (!publishGenerated) return;
        publishGenerated = false;
        publishWorkId = null;
        $("publishCode").textContent = "内容已改变，请重新生成发布代码。";
      });
    });

    $("savedWorks").addEventListener("click", (e) => {
      const del = e.target.closest("[data-del]");
      if (del) {
        const id = del.getAttribute("data-del");
        if (window.confirm("删除这件本地作品？")) deleteLocal(id);
        return;
      }
      const load = e.target.closest("[data-load]");
      if (load) { loadLocal(load.getAttribute("data-load")); return; }
      const item = e.target.closest("[data-work-id]");
      if (item) loadLocal(item.getAttribute("data-work-id"));
    });

    window.addEventListener("resize", () => drawRoll(0));
    window.addEventListener("pagehide", () => {
      stopTransport(true);
      stopMetro();
      releaseAll();
    });

    updatePlayUI();
    updateRecUI();
    renderWorks();
    updateRoll();

    const params = new URLSearchParams(location.search);
    const melody = params.get("melody");
    const work = params.get("work");
    const inst = params.get("instrument");
    const instName = params.get("name");
    if (melody) setTimeout(() => loadBuiltinById(melody), 120);
    else if (work) {
      setTimeout(() => {
        const w = E.allWorks().find((x) => x.id === work);
        if (!w) { E.toast("没有找到这件作品"); return; }
        const local = E.getLocalWorks().some((x) => x.id === work);
        loadData(w, { local, message: "已载入作品" });
        if (!local && $("workTitle").value) $("workTitle").value += "（改编）";
      }, 120);
    }
    if (inst) {
      const resolved = E.studioSound(inst);
      if (SOUND_LABELS[resolved]) {
        soundSel.value = resolved;
        if (instName) {
          const msg = resolved === inst
            ? "已切换到「" + instName + "」音色"
            : "工坊暂无「" + instName + "」音色，已用「" + SOUND_LABELS[resolved] + "」近似";
          setTimeout(() => E.toast(msg), 300);
        }
      }
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
