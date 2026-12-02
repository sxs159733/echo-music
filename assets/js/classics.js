/* 经典旋律点唱机：13 首公有领域旋律 × 16 种风格
   - 旋律来自 MUSIC_DATA.melodies（公版古典 / 传统民谣）
   - 编配 = 该风格的 BPM + 音色 + 鼓组（爵士 / 蓝调加 swing）
   - 全部由 Web Audio 实时合成，不含任何录音 */
(function () {
  "use strict";

  const E = window.Echo;
  const AE = window.AudioEngine;
  const DATA = window.MUSIC_DATA;
  if (!E || !AE || !DATA) return;
  if (!document.getElementById("jbPlayer")) return;

  const MAX_BEATS = 36; /* 点唱机只取前 9 小节，保证每次试听都在半分钟上下 */

  const FAMILY_LABEL = {
    poprock: "流行与摇滚",
    roots: "根源与即兴",
    urban: "嘻哈与舞曲",
    folk: "民谣与乡村",
    world: "世界与国风"
  };

  const EIGHTHS = [0, 2, 4, 6, 8, 10, 12, 14];
  const SIXTEENTHS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];

  const DRUMS = {
    pop: { kick: [0, 8], snare: [4, 12], hat: EIGHTHS },
    rock: { kick: [0, 3, 8, 11], snare: [4, 12], hat: EIGHTHS },
    punk: { kick: [0, 8], snare: [4, 12], hat: EIGHTHS },
    metal: { kick: [0, 2, 4, 6, 8, 10, 12, 14], snare: [4, 12], hat: EIGHTHS },
    blues: { kick: [0, 8], snare: [4, 12], hat: [0, 3, 4, 7, 8, 11, 12, 15] },
    jazz: { kick: [0, 10], snare: [4, 12], hat: EIGHTHS },
    funk: { kick: [0, 3, 6, 8, 11], snare: [4, 12], hat: SIXTEENTHS },
    hiphop: { kick: [0, 3, 8, 11], snare: [4, 12], hat: EIGHTHS },
    electronic: { kick: [0, 4, 8, 12], snare: [4, 12], hat: [2, 6, 10, 14] },
    disco: { kick: [0, 4, 8, 12], snare: [4, 12], hat: [2, 6, 10, 14] },
    reggae: { kick: [8], snare: [8], hat: [2, 6, 10, 14] },
    country: { kick: [0, 8], snare: [2, 4, 6, 10, 12, 14], hat: EIGHTHS },
    soul: { kick: [0, 6, 8], snare: [4, 12], hat: EIGHTHS },
    latin: { kick: [0, 6], snare: [3, 8, 12], hat: [2, 6, 10, 14] }
  };

  const DRUM_NAMES = {
    pop: "流行鼓组",
    rock: "摇滚鼓组",
    punk: "朋克鼓组",
    metal: "双踩金属鼓",
    blues: "shuffle 鼓组",
    jazz: "爵士 ride",
    funk: "16 分放克鼓",
    hiphop: "boom-bap 鼓机",
    electronic: "四拍电子鼓",
    disco: "迪斯科四拍",
    reggae: "one-drop",
    country: "火车鼓",
    soul: "灵魂 backbeat",
    latin: "clave 打击"
  };

  const STYLES = [
    {
      id: "pop", name: "流行", en: "POP", family: "poprock",
      bpm: 104, sound: "ep", soundName: "电钢琴", drums: "pop", swing: 0, oct: 0,
      blurb: "中速四拍、军鼓落在 2、4 拍，把人声和旋律推到最前面——最百搭的一副骨架。"
    },
    {
      id: "rock", name: "摇滚", en: "ROCK", family: "poprock",
      bpm: 126, sound: "electric", soundName: "失真电吉他", drums: "rock", swing: 0, oct: 0,
      blurb: "失真电吉他加上强拍鼓，熟悉的句子被削成一条可以甩头的 riff。"
    },
    {
      id: "punk", name: "朋克", en: "PUNK", family: "poprock",
      bpm: 172, sound: "electric", soundName: "失真电吉他", drums: "punk", swing: 0, oct: 0,
      blurb: "172 BPM、三和弦与八分音符一路推进；原本端庄的旋律被唱成喊出来的口号。"
    },
    {
      id: "metal", name: "金属", en: "METAL", family: "poprock",
      bpm: 144, sound: "electric", soundName: "高增益吉他", drums: "metal", swing: 0, oct: -12,
      blurb: "整体降一个八度、双踩十六分铺底，旋律在低音区变成咬合的齿轮。"
    },
    {
      id: "blues", name: "蓝调", en: "BLUES", family: "roots",
      bpm: 96, sound: "electric", soundName: "电吉他", drums: "blues", swing: 0.13, oct: 0,
      blurb: "shuffle 三连音把八分音符拉成长短相间，方正的句子忽然带上了摇摆与叹息。"
    },
    {
      id: "jazz", name: "爵士", en: "JAZZ", family: "roots",
      bpm: 132, sound: "ep", soundName: "电钢琴", drums: "jazz", swing: 0.17, oct: 0,
      blurb: "swing 八分与七和弦色彩，旋律像被乐手在吧台边即兴地「说」了一遍。"
    },
    {
      id: "funk", name: "放克", en: "FUNK", family: "roots",
      bpm: 108, sound: "ep", soundName: "电钢琴", drums: "funk", swing: 0, oct: 0,
      blurb: "16 分切分与大量留白，旋律只保留最必要的重音，剩下全交给律动。"
    },
    {
      id: "hiphop", name: "嘻哈", en: "HIP-HOP", family: "urban",
      bpm: 88, sound: "ep", soundName: "电钢琴", drums: "hiphop", swing: 0, oct: 0,
      blurb: "88 BPM 的 boom-bap 鼓机，旋律缩成一段被反复采样的 loop。"
    },
    {
      id: "electronic", name: "电子", en: "ELECTRONIC", family: "urban",
      bpm: 124, sound: "synth", soundName: "合成器", drums: "electronic", swing: 0, oct: 0,
      blurb: "四拍底鼓加锯齿波合成器，熟悉的旋律被放进一条会慢慢打开的循环。"
    },
    {
      id: "disco", name: "迪斯科", en: "DISCO", family: "urban",
      bpm: 118, sound: "strings", soundName: "弦乐", drums: "disco", swing: 0, oct: 0,
      blurb: "四拍底鼓、反拍踩镲与弦乐滑音，旋律被托到舞池灯球下方。"
    },
    {
      id: "reggae", name: "雷鬼", en: "REGGAE", family: "world",
      bpm: 76, sound: "guitar", soundName: "吉他", drums: "reggae", swing: 0, oct: 0,
      blurb: "one-drop 把重音压到第 3 拍，吉他在反拍补上短切分，句子被整体拉松。"
    },
    {
      id: "country", name: "乡村", en: "COUNTRY", family: "folk",
      bpm: 110, sound: "steel", soundName: "钢弦吉他", drums: "country", swing: 0, oct: 0,
      blurb: "钢弦吉他与火车鼓，旋律像一段可以跟着脚步走的叙事。"
    },
    {
      id: "folk", name: "民谣", en: "FOLK", family: "folk",
      bpm: 92, sound: "guitar", soundName: "木吉他", drums: null, swing: 0, oct: 0,
      blurb: "只留木吉他与呼吸，不加鼓——这是最接近旋律本来的样子。"
    },
    {
      id: "soul", name: "灵魂", en: "SOUL", family: "roots",
      bpm: 96, sound: "ep", soundName: "电钢琴", drums: "soul", swing: 0, oct: 0,
      blurb: "福音式的 backbeat 与温暖电钢，句尾像会众一样轻轻回应。"
    },
    {
      id: "latin", name: "拉丁", en: "LATIN", family: "world",
      bpm: 100, sound: "marimba", soundName: "马林巴", drums: "latin", swing: 0, oct: 0,
      blurb: "clave 骨架与马林巴，旋律绕着 3-2 的重音旋转，身体会先动起来。"
    },
    {
      id: "guofeng", name: "国风", en: "GUOFENG", family: "world",
      bpm: 84, sound: "guzheng", soundName: "古筝", drums: null, swing: 0, oct: 0,
      blurb: "古筝、五声音阶与留白；同样的旋律忽然多了一处东方的气口。"
    }
  ];

  const MELODY_IDS = [
    "ode", "twinkle", "canon", "elise", "turkish", "greensleeves", "jasmine",
    "auld", "lullaby", "spring", "air", "scarborough", "amazing"
  ];
  const MELODIES = MELODY_IDS
    .map((id) => (DATA.melodies || []).find((m) => m.id === id))
    .filter(Boolean);

  if (!MELODIES.length) return;

  const state = { melodyId: "ode", styleId: "punk", query: "" };
  let playing = null;

  const $ = (id) => document.getElementById(id);
  const melodyListEl = $("melodyList");
  const styleListEl = $("styleList");
  const melodyCountEl = $("melodyCount");
  const styleCountEl = $("styleCount");
  const searchEl = $("melodySearch");
  const playBtn = $("jbPlay");
  const titleEl = $("jbTitle");
  const styleLabelEl = $("jbStyleLabel");
  const metaEl = $("jbMeta");
  const blurbEl = $("jbBlurb");
  const notesEl = $("jbNotes");
  const progressEl = $("jbProgress");
  const elapsedEl = $("jbElapsed");
  const totalEl = $("jbTotal");
  const discEl = $("jbDisc");
  const studioEl = $("jbStudio");
  const shuffleBtn = $("jbShuffle");
  const randomBtn = $("randomCombo");

  const melodyById = (id) => MELODIES.find((m) => m.id === id) || MELODIES[0];
  const styleById = (id) => STYLES.find((s) => s.id === id) || STYLES[0];
  const currentMelody = () => melodyById(state.melodyId);
  const currentStyle = () => styleById(state.styleId);

  function fmt(sec) {
    const s = Math.max(0, sec);
    return Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
  }

  /* ---------------- 编配：移调 + swing ---------------- */
  function transpose(notes, semis) {
    if (!semis) return notes.slice();
    return notes.map((n) => ({ midi: n.midi + semis, start: n.start, beats: n.beats }));
  }

  function clampRange(notes) {
    if (!notes.length) return notes;
    let out = notes.slice();
    let min = Math.min.apply(null, out.map((n) => n.midi));
    let max = Math.max.apply(null, out.map((n) => n.midi));
    while (min < 36) { out = out.map((n) => ({ midi: n.midi + 12, start: n.start, beats: n.beats })); min += 12; }
    while (max > 91) { out = out.map((n) => ({ midi: n.midi - 12, start: n.start, beats: n.beats })); max -= 12; }
    return out;
  }

  function swingify(notes, amount) {
    if (!amount) return notes;
    return notes
      .map((n) => {
        const frac = n.start - Math.floor(n.start);
        const offbeat = Math.abs(frac - 0.5) < 0.001;
        return { midi: n.midi, start: offbeat ? n.start + amount : n.start, beats: Math.max(0.1, n.beats - (offbeat ? amount : 0)) };
      })
      .sort((a, b) => a.start - b.start);
  }

  function arrange() {
    const melody = currentMelody();
    const style = currentStyle();
    const raw = AE.parseNotes(melody.notes).filter((n) => n.start < MAX_BEATS);
    let totalBeats = 0;
    const notes = [];
    raw.forEach((n) => {
      totalBeats = Math.max(totalBeats, n.start + n.beats);
      if (n.midi != null) notes.push({ midi: n.midi, start: n.start, beats: n.beats });
    });
    let out = clampRange(transpose(notes, style.oct));
    out = swingify(out, style.swing);
    return { notes: out, totalBeats: totalBeats || 1 };
  }

  /* ---------------- 渲染 ---------------- */
  function renderMelodies() {
    if (!melodyListEl) return;
    const q = state.query.trim().toLowerCase();
    const list = MELODIES.filter((m) => {
      if (!q) return true;
      const hay = [m.title, m.en, m.origin, m.category, m.key, m.desc].join(" ").toLowerCase();
      return hay.indexOf(q) >= 0;
    });
    melodyListEl.innerHTML = list.length
      ? list.map((m, i) => {
        const idx = MELODIES.indexOf(m) + 1;
        return "" +
          '<button class="jb-melody' + (m.id === state.melodyId ? " is-active" : "") + '" type="button" role="option" aria-selected="' + (m.id === state.melodyId) + '" data-melody="' + E.esc(m.id) + '">' +
          '<span class="m-idx">' + String(idx).padStart(2, "0") + "</span>" +
          '<span class="m-main"><b>' + E.esc(m.title) + "</b><span>" + E.esc(m.origin) + "</span></span>" +
          '<span class="m-cat">' + E.esc(m.category) + "</span>" +
          '<span class="jb-eq" aria-hidden="true"><i></i><i></i><i></i></span>' +
          "</button>";
      }).join("")
      : '<div class="empty-state" style="padding:36px 10px"><b>没有找到</b><span>换一个关键词试试。</span></div>';
    if (melodyCountEl) melodyCountEl.textContent = list.length + " / " + MELODIES.length + " 首";
  }

  function renderStyles() {
    if (!styleListEl) return;
    styleListEl.innerHTML = STYLES.map((s) => "" +
      '<button class="jb-style-chip' + (s.id === state.styleId ? " is-active" : "") + '" type="button" role="option" aria-selected="' + (s.id === state.styleId) + '" data-style="' + E.esc(s.id) + '" data-family="' + E.esc(s.family) + '" title="' + E.esc(FAMILY_LABEL[s.family]) + '">' +
      "<b>" + E.esc(s.name) + "</b>" +
      "<span>" + E.esc(s.en) + " · " + s.bpm + "</span>" +
      "</button>").join("");
    if (styleCountEl) styleCountEl.textContent = STYLES.length + " 种风格";
  }

  function syncActive() {
    document.querySelectorAll("[data-melody]").forEach((el) => {
      const on = el.getAttribute("data-melody") === state.melodyId;
      el.classList.toggle("is-active", on);
      el.setAttribute("aria-selected", on ? "true" : "false");
    });
    document.querySelectorAll("[data-style]").forEach((el) => {
      const on = el.getAttribute("data-style") === state.styleId;
      el.classList.toggle("is-active", on);
      el.setAttribute("aria-selected", on ? "true" : "false");
    });
  }

  function updatePanel() {
    const melody = currentMelody();
    const style = currentStyle();
    const arranged = arrange();
    const totalMs = arranged.totalBeats * (60 / style.bpm) * 1000;

    if (styleLabelEl) styleLabelEl.textContent = style.en + " · " + style.name + " · " + FAMILY_LABEL[style.family];
    if (titleEl) titleEl.textContent = style.name + " × 《" + melody.title + "》";
    if (metaEl) {
      metaEl.textContent = style.bpm + " BPM · 4/4 · " + style.soundName + " · " +
        (style.drums ? DRUM_NAMES[style.drums] : "无鼓") +
        (style.swing ? " · swing" : "");
    }
    if (blurbEl) blurbEl.textContent = style.blurb;
    if (totalEl) totalEl.textContent = fmt(totalMs / 1000);
    if (!playing && progressEl) progressEl.style.width = "0%";
    if (!playing && elapsedEl) elapsedEl.textContent = "0:00";
    if (studioEl) studioEl.setAttribute("href", "studio.html?instrument=" + encodeURIComponent(style.sound) + "&name=" + encodeURIComponent(style.soundName));

    if (notesEl) {
      const names = [];
      let min = 127, max = 0;
      arranged.notes.forEach((n) => {
        if (n.midi < min) min = n.midi;
        if (n.midi > max) max = n.midi;
        const name = AE.midiToName(n.midi);
        if (names.indexOf(name) < 0) names.push(name);
      });
      notesEl.innerHTML = (min <= max
        ? '<span class="pill gold">音域 ' + E.esc(AE.midiToName(min)) + " – " + E.esc(AE.midiToName(max)) + "</span>"
        : "") + names.slice(0, 8).map((n) => '<span class="pill">' + E.esc(n) + "</span>").join("");
    }

    document.title = style.name + " × " + melody.title + " · 经典旋律点唱机 · 回声 Echo";
  }

  function updateURL() {
    try {
      history.replaceState(null, "", "?melody=" + encodeURIComponent(state.melodyId) + "&style=" + encodeURIComponent(state.styleId));
    } catch (e) { /* file:// 下忽略 */ }
  }

  /* ---------------- 播放 ---------------- */
  function scheduleDrums(style, totalBeats, startAt) {
    const pattern = style.drums && DRUMS[style.drums];
    if (!pattern) return;
    const step = 60 / style.bpm / 4;
    const bars = Math.max(1, Math.ceil(totalBeats / 4));
    for (let bar = 0; bar < bars; bar++) {
      (pattern.kick || []).forEach((s) => AE.drum("kick", startAt + (bar * 16 + s) * step, 0.7));
      (pattern.snare || []).forEach((s) => AE.drum("snare", startAt + (bar * 16 + s) * step, 0.56));
      (pattern.hat || []).forEach((s) => AE.drum("hat", startAt + (bar * 16 + s) * step, 0.3));
    }
  }

  function setPlayingUI(on) {
    if (playBtn) {
      playBtn.classList.toggle("playing", on);
      playBtn.innerHTML = E.icon(on ? "pause" : "play");
      playBtn.setAttribute("aria-label", on ? "停止试听" : "播放这组搭配");
    }
    if (discEl) discEl.classList.toggle("playing", on);
    if (melodyListEl) melodyListEl.classList.toggle("playing", on);
  }

  function stop(immediate) {
    if (!playing) return;
    clearTimeout(playing.timer);
    cancelAnimationFrame(playing.raf);
    playing.voices.forEach((v) => { try { v.stop(); } catch (e) {} });
    playing = null;
    setPlayingUI(false);
    if (progressEl) {
      if (immediate) {
        progressEl.style.width = "0%";
        if (elapsedEl) elapsedEl.textContent = "0:00";
      } else {
        progressEl.style.width = "100%";
        setTimeout(() => {
          if (!playing && progressEl) {
            progressEl.style.width = "0%";
            if (elapsedEl) elapsedEl.textContent = "0:00";
          }
        }, 650);
      }
    }
  }

  function start() {
    stop(true);
    const style = currentStyle();
    const arranged = arrange();
    if (!arranged.notes.length) return;

    const ctx = AE.unlock();
    if (!ctx) { E.toast("当前浏览器无法启动 Web Audio"); return; }
    const startAt = ctx.currentTime + 0.12;

    scheduleDrums(style, arranged.totalBeats, startAt);
    const handle = E.scheduleComposition(
      { notes: arranged.notes, bpm: style.bpm, sound: style.sound },
      { bpm: style.bpm, sound: style.sound, velocity: 0.86 }
    );
    if (!handle) { E.toast("浏览器暂时无法启动音频"); return; }

    playing = {
      voices: handle.voices.slice(),
      totalMs: handle.totalMs,
      startedAt: performance.now(),
      timer: null,
      raf: null
    };
    setPlayingUI(true);
    if (progressEl) progressEl.style.width = "0%";
    if (totalEl) totalEl.textContent = fmt(handle.totalMs / 1000);

    const tick = () => {
      if (!playing) return;
      const t = Math.min(playing.totalMs, performance.now() - playing.startedAt);
      if (progressEl) progressEl.style.width = ((t / playing.totalMs) * 100).toFixed(2) + "%";
      if (elapsedEl) elapsedEl.textContent = fmt(t / 1000);
      if (t >= playing.totalMs) { stop(false); return; }
      playing.raf = requestAnimationFrame(tick);
    };
    playing.raf = requestAnimationFrame(tick);
    playing.timer = setTimeout(() => stop(false), handle.totalMs + 420);
  }

  function toggle() {
    if (playing) stop(true);
    else start();
  }

  function selectMelody(id, autoplay) {
    if (!MELODIES.some((m) => m.id === id)) return;
    const same = state.melodyId === id;
    state.melodyId = id;
    syncActive();
    updatePanel();
    updateURL();
    if (autoplay) {
      if (same && playing) stop(true);
      else start();
    }
  }

  function selectStyle(id, autoplay) {
    if (!STYLES.some((s) => s.id === id)) return;
    const same = state.styleId === id;
    state.styleId = id;
    syncActive();
    updatePanel();
    updateURL();
    if (autoplay) {
      if (same && playing) stop(true);
      else start();
    }
  }

  function randomCombo(autoplay) {
    const nextMelody = MELODIES[Math.floor(Math.random() * MELODIES.length)];
    let nextStyle = STYLES[Math.floor(Math.random() * STYLES.length)];
    if (STYLES.length > 1 && nextStyle.id === state.styleId && nextMelody.id === state.melodyId) {
      nextStyle = STYLES[(STYLES.indexOf(nextStyle) + 1) % STYLES.length];
    }
    state.melodyId = nextMelody.id;
    state.styleId = nextStyle.id;
    syncActive();
    updatePanel();
    updateURL();
    if (autoplay) start();
  }

  /* ---------------- 事件 ---------------- */
  if (melodyListEl) {
    melodyListEl.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-melody]");
      if (btn) selectMelody(btn.getAttribute("data-melody"), true);
    });
  }

  if (styleListEl) {
    styleListEl.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-style]");
      if (btn) selectStyle(btn.getAttribute("data-style"), true);
    });
  }

  if (playBtn) playBtn.addEventListener("click", toggle);
  if (shuffleBtn) {
    shuffleBtn.addEventListener("click", () => {
      const idx = STYLES.findIndex((s) => s.id === state.styleId);
      selectStyle(STYLES[(idx + 1) % STYLES.length].id, true);
    });
  }
  if (randomBtn) randomBtn.addEventListener("click", () => randomCombo(true));

  document.querySelectorAll("[data-combo]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const parts = String(btn.getAttribute("data-combo") || "").split(":");
      if (parts.length !== 2) return;
      state.melodyId = parts[1];
      state.styleId = parts[0];
      syncActive();
      updatePanel();
      updateURL();
      start();
    });
  });

  if (searchEl) {
    searchEl.addEventListener("input", () => {
      state.query = searchEl.value;
      renderMelodies();
      syncActive();
    });
  }

  window.addEventListener("pagehide", () => stop(true));

  /* ---------------- 初始化：支持 ?melody=&style= 深链 ---------------- */
  const params = new URLSearchParams(location.search);
  const styleParam = params.get("style") || (location.hash || "").replace("#", "");
  const melodyParam = params.get("melody");
  if (melodyParam && MELODIES.some((m) => m.id === melodyParam)) state.melodyId = melodyParam;
  if (styleParam && STYLES.some((s) => s.id === styleParam)) state.styleId = styleParam;

  renderMelodies();
  renderStyles();
  updatePanel();
  syncActive();
  setPlayingUI(false);
})();
