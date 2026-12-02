/* 旋律收藏：筛选、排序、详情、钢琴卷帘预览、社区评分评论、作品墙 */
(function () {
  "use strict";
  const D = window.MUSIC_DATA;
  const E = window.Echo;
  if (!D || !E) return;
  const AE = window.AudioEngine;
  const MC = window.MusicCommunity;

  const grid = document.getElementById("melodyGrid");
  const filters = document.getElementById("melodyFilters");
  const search = document.getElementById("melodySearch");
  const sortSel = document.getElementById("melodySort");
  const countEl = document.getElementById("melodyCount");
  const worksGrid = document.getElementById("worksGrid");
  if (!grid) return;

  const state = { category: "全部", q: "", sort: "default" };
  const CATEGORIES = ["全部", "古典", "民歌", "原创"];
  const DIFF = { "入门": 1, "进阶": 2, "挑战": 3 };
  const PREFIX = "music:";
  let modalCleanup = null;

  /* ---------- 基础工具 ---------- */
  function parseComp(comp) {
    if (!comp) return [];
    if (typeof comp.notes === "string") {
      return AE.parseNotes(comp.notes).filter((n) => n.midi != null);
    }
    if (Array.isArray(comp.notes)) {
      return comp.notes
        .filter((n) => n && n.midi != null)
        .map((n) => ({ midi: n.midi, beats: Math.max(0.05, n.beats || 1), start: Math.max(0, n.start || 0) }));
    }
    return [];
  }

  function totalBeats(notes) {
    return notes.reduce((m, n) => Math.max(m, n.start + n.beats), 0) || 1;
  }

  function durationLabel(comp) {
    const sec = Math.round(totalBeats(parseComp(comp)) * 60 / (comp.bpm || 90));
    return sec + " 秒";
  }

  function statOf(id) {
    return MC ? MC.getStats(PREFIX + "melody:" + id) : { sum: 0, count: 0, comments: 0 };
  }

  function statOfWork(id) {
    return MC ? MC.getStats(PREFIX + "work:" + id) : { sum: 0, count: 0, comments: 0 };
  }

  function matches(m) {
    if (state.category !== "全部" && m.category !== state.category) return false;
    if (!state.q) return true;
    const hay = [m.title, m.en, m.desc, m.key, m.category, m.difficulty, m.instrumentName, m.origin].join(" ").toLowerCase();
    return hay.includes(state.q.toLowerCase());
  }

  /* ---------- 旋律卡片 ---------- */
  function card(m) {
    const idx = D.melodies.indexOf(m);
    return '' +
      '<article class="card melody-card" data-melody="' + E.esc(m.id) + '" data-idx="' + idx + '" tabindex="0" role="button" aria-label="查看' + E.esc(m.title) + '详情">' +
      '<div class="melody-head">' +
      '<div><span class="idx">' + String(idx + 1).padStart(2, "0") + " / " + E.esc(m.category) + "</span><h3>" + E.esc(m.title) + '</h3><div class="en">' + E.esc(m.en) + "</div></div>" +
      '<button class="play-round" type="button" data-play-melody="' + E.esc(m.id) + '" aria-label="播放' + E.esc(m.title) + '">' + E.icon("play") + "</button>" +
      "</div>" +
      '<div class="melody-body">' +
      "<p>" + E.esc(m.desc) + "</p>" +
      '<div class="melody-meta"><span class="pill gold">' + E.esc(m.key) + '</span><span class="pill">' + E.esc(m.difficulty) + '</span><span class="pill">' + m.bpm + ' BPM</span><span class="pill">' + E.esc(m.instrumentName) + "</span></div>" +
      "</div>" +
      '<div class="melody-foot">' +
      '<div class="rate-line" data-rate="' + PREFIX + "melody:" + E.esc(m.id) + '"></div>' +
      '<button class="arrow-link" type="button" data-open-melody="' + E.esc(m.id) + '" aria-label="查看' + E.esc(m.title) + '详情" style="background:none;border:0;padding:0;cursor:pointer">' + E.icon("arrow") + "</button>" +
      "</div></article>";
  }

  function renderFilters() {
    filters.innerHTML = CATEGORIES.map((cat) => {
      const n = cat === "全部" ? D.melodies.length : D.melodies.filter((m) => m.category === cat).length;
      return '<button class="chip' + (state.category === cat ? " active" : "") + '" type="button" data-cat="' + E.esc(cat) + '" role="tab" aria-selected="' + (state.category === cat) + '">' + E.esc(cat) + ' <span style="opacity:.55;font-size:10px">' + n + "</span></button>";
    }).join("");
  }

  function render() {
    const list = D.melodies.filter(matches);
    grid.innerHTML = list.length
      ? list.map(card).join("")
      : '<div class="empty-state"><b>没有找到这段旋律</b><span>换个关键词，或者切回“全部”看看。</span></div>';
    countEl.textContent = "显示 " + list.length + " / " + D.melodies.length + " 首";
    if (MC) MC.decorateCards(grid);
    if (state.sort !== "default") applySort();
  }

  function difficultyRank(m) {
    return DIFF[m.difficulty] || 9;
  }

  function applySort() {
    if (!grid) return;
    const cards = Array.from(grid.querySelectorAll("[data-melody]"));
    const key = state.sort;
    cards.sort((a, b) => {
      const ma = D.melodies.find((m) => m.id === a.getAttribute("data-melody"));
      const mb = D.melodies.find((m) => m.id === b.getAttribute("data-melody"));
      if (!ma || !mb) return 0;
      const ia = parseInt(a.getAttribute("data-idx"), 10);
      const ib = parseInt(b.getAttribute("data-idx"), 10);
      if (key === "bpm") return ma.bpm - mb.bpm || ia - ib;
      if (key === "difficulty") return difficultyRank(ma) - difficultyRank(mb) || ia - ib;
      if (key === "rating") {
        const sa = statOf(ma.id), sb = statOf(mb.id);
        const aa = sa.count ? sa.sum / sa.count : -1;
        const ab = sb.count ? sb.sum / sb.count : -1;
        return ab - aa || sb.count - sa.count || ia - ib;
      }
      if (key === "comments") {
        const sa = statOf(ma.id), sb = statOf(mb.id);
        return (sb.comments || 0) - (sa.comments || 0) || ia - ib;
      }
      return ia - ib;
    });
    cards.forEach((c) => grid.appendChild(c));
  }

  /* ---------- 钢琴卷帘 ---------- */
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

  function drawRoll(canvas, notes, progress) {
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const W = Math.max(220, Math.round(rect.width || canvas.clientWidth || 560));
    const H = 190;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
    }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    const padL = 28, padR = 14, padT = 14, padB = 18;
    const iw = W - padL - padR;
    const ih = H - padT - padB;
    const total = totalBeats(notes);
    const midis = notes.map((n) => n.midi);
    const minM = Math.min.apply(null, midis.concat([60]));
    const maxM = Math.max.apply(null, midis.concat([72]));
    const span = Math.max(1, maxM - minM);
    const rowH = ih / (span + 1);

    /* 横向音高线 */
    for (let m = minM; m <= maxM; m++) {
      const y = padT + (maxM - m) * rowH + rowH / 2;
      const isC = m % 12 === 0;
      ctx.strokeStyle = isC ? "rgba(217,178,111,.28)" : "rgba(233,220,190,.07)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(W - padR, y);
      ctx.stroke();
      if (isC) {
        ctx.fillStyle = "rgba(167,171,189,.75)";
        ctx.font = "9px ui-monospace, monospace";
        ctx.fillText("C" + (Math.floor(m / 12) - 1), 5, y + 3);
      }
    }

    /* 纵向拍线 */
    const stepBeats = total <= 16 ? 1 : total <= 40 ? 2 : 4;
    for (let b = 0; b <= total + 0.001; b += stepBeats) {
      const x = padL + (b / total) * iw;
      const bar = Math.abs(b % 4) < 0.001;
      ctx.strokeStyle = bar ? "rgba(233,220,190,.2)" : "rgba(233,220,190,.07)";
      ctx.beginPath();
      ctx.moveTo(x, padT);
      ctx.lineTo(x, H - padB);
      ctx.stroke();
      if (bar && b < total) {
        ctx.fillStyle = "rgba(167,171,189,.6)";
        ctx.font = "8px ui-monospace, monospace";
        ctx.fillText(String(Math.round(b / 4) + 1), x + 3, H - 6);
      }
    }

    /* 音符 */
    notes.forEach((n) => {
      const x = padL + (n.start / total) * iw;
      const w = Math.max(4, (n.beats / total) * iw - 1.5);
      const y = padT + (maxM - n.midi) * rowH + 1.5;
      const h = Math.max(3, rowH - 3);
      const isC = n.midi % 12 === 0;
      ctx.fillStyle = isC ? "rgba(240,211,154,.95)" : "rgba(217,178,111,.8)";
      roundedRect(ctx, x, y, Math.min(w, W - padR - x), h, 2.5);
      ctx.fill();
    });

    /* 播放头 */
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
  }

  function attachRoll(cardEl, comp, id) {
    const canvas = cardEl.querySelector("[data-roll]");
    if (!canvas) return null;
    const notes = parseComp(comp);
    const total = totalBeats(notes);
    const totalMs = Math.max(500, total * 60000 / (comp.bpm || 90));
    const empty = cardEl.querySelector("[data-roll-empty]");
    if (empty) empty.style.display = notes.length ? "none" : "grid";
    drawRoll(canvas, notes, 0);

    let raf = null;
    let resizeTimer = null;
    function stopAnim() {
      if (raf) { cancelAnimationFrame(raf); raf = null; }
    }

    function animate() {
      stopAnim();
      const t0 = performance.now();
      const step = () => {
        if (!document.body.contains(canvas)) { raf = null; return; }
        const playing = cardEl.querySelector("[data-play-melody].playing");
        if (!playing && performance.now() - t0 > 180) {
          drawRoll(canvas, notes, 0);
          raf = null;
          return;
        }
        const p = Math.min(1, (performance.now() - t0) / totalMs);
        drawRoll(canvas, notes, p);
        if (p < 1) raf = requestAnimationFrame(step);
        else {
          raf = null;
          setTimeout(() => { if (document.body.contains(canvas)) drawRoll(canvas, notes, 0); }, 420);
        }
      };
      raf = requestAnimationFrame(step);
    }

    function onStart(e) {
      if (e.detail && e.detail.id === id) animate();
    }
    function onEnd(e) {
      if (e.detail && e.detail.id === id) { stopAnim(); drawRoll(canvas, notes, 0); }
    }
    function onResize() {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => drawRoll(canvas, notes, 0), 120);
    }

    document.addEventListener("echo-play-start", onStart);
    document.addEventListener("echo-play-end", onEnd);
    window.addEventListener("resize", onResize);

    return function cleanup() {
      stopAnim();
      clearTimeout(resizeTimer);
      document.removeEventListener("echo-play-start", onStart);
      document.removeEventListener("echo-play-end", onEnd);
      window.removeEventListener("resize", onResize);
    };
  }

  function rollHTML(comp) {
    return '<div class="roll-wrap" style="margin-top:18px"><canvas data-roll aria-label="旋律的钢琴卷帘预览"></canvas><div class="roll-empty" data-roll-empty>这段旋律还没有音符</div></div>';
  }

  /* ---------- 旋律详情 ---------- */
  function openMelody(id) {
    const m = D.melodies.find((x) => x.id === id);
    if (!m) return;
    if (modalCleanup) { modalCleanup(); modalCleanup = null; }
    E.stopPlayer();
    const related = D.melodies.filter((x) => x.category === m.category && x.id !== m.id).slice(0, 4);
    const html = '' +
      '<span class="pill gold">' + E.esc(m.category) + '</span>' +
      '<h2 style="margin-top:12px">' + E.esc(m.title) + ' <span style="font-family:var(--sans);font-size:13px;letter-spacing:.12em;color:var(--muted-2);font-weight:400">' + E.esc(m.en) + "</span></h2>" +
      '<div class="sub">' + E.esc(m.key) + " · " + m.bpm + " BPM · " + E.esc(m.difficulty) + " · " + E.esc(m.instrumentName) + "</div>" +
      '<div class="modal-grid">' +
      "<div>" +
      "<p>" + E.esc(m.desc) + "</p>" +
      rollHTML(m) +
      '<div class="hero-actions" style="margin-top:22px">' +
      '<button class="btn btn-primary" type="button" data-play-melody="' + E.esc(m.id) + '">' + E.icon("play") + " 播放旋律</button>" +
      '<a class="btn btn-ghost" href="studio.html?melody=' + encodeURIComponent(m.id) + '">在工坊里改编</a>' +
      "</div>" +
      '<div class="community-note" style="margin-top:14px">试听为浏览器实时合成，音色为「' + E.esc(m.instrumentName) + '」的近似模拟。</div>' +
      "</div>" +
      '<aside class="side-panel">' +
      "<h4>条目信息</h4>" +
      '<dl class="fact-list">' +
      "<div><dt>调性</dt><dd>" + E.esc(m.key) + "</dd></div>" +
      "<div><dt>速度</dt><dd>" + m.bpm + " BPM</dd></div>" +
      "<div><dt>难度</dt><dd>" + E.esc(m.difficulty) + "</dd></div>" +
      "<div><dt>建议音色</dt><dd>" + E.esc(m.instrumentName) + "</dd></div>" +
      "<div><dt>来源</dt><dd>" + E.esc(m.origin) + "</dd></div>" +
      "<div><dt>长度</dt><dd>" + durationLabel(m) + "</dd></div>" +
      "</dl>" +
      '<div class="tip-box"><b style="color:var(--gold-2);font-weight:500">练习提示 · </b>' + E.esc(m.tip) + "</div>" +
      (related.length ? '<h4 style="margin-top:22px">同类旋律</h4><div style="display:flex;gap:6px;flex-wrap:wrap">' + related.map((r) => '<button class="chip" type="button" data-goto-melody="' + E.esc(r.id) + '">' + E.esc(r.title) + "</button>").join("") + "</div>" : "") +
      "</aside>" +
      "</div>" +
      '<div class="community-host" data-community style="margin-top:30px"></div>';

    let cleanupRoll = null;
    const cardEl = E.openModal(html, {
      onClose: () => {
        E.stopPlayer();
        if (cleanupRoll) cleanupRoll();
        cleanupRoll = null;
        modalCleanup = null;
      }
    });
    cleanupRoll = attachRoll(cardEl, m, m.id);
    modalCleanup = () => {
      if (cleanupRoll) cleanupRoll();
      cleanupRoll = null;
    };
    cardEl.querySelectorAll("[data-goto-melody]").forEach((b) => {
      b.addEventListener("click", () => openMelody(b.getAttribute("data-goto-melody")));
    });
    const host = cardEl.querySelector("[data-community]");
    if (host && MC) {
      MC.renderCommunity(PREFIX + "melody:" + m.id, host).catch(() => {
        host.innerHTML = '<div class="community-note">评分服务暂时无法连接。</div>';
      });
    }
  }

  /* ---------- 作品墙 ---------- */
  function workCard(w, published) {
    const notes = parseComp(w);
    const author = w.author || (published ? "未署名" : "本地草稿");
    const date = (w.createdAt || "").slice(0, 10);
    return '' +
      '<article class="card melody-card" data-work="' + E.esc(w.id) + '" tabindex="0" role="button" aria-label="查看作品' + E.esc(w.title) + '">' +
      '<div class="melody-head">' +
      '<div><span class="idx">' + (published ? "PUBLISHED" : "LOCAL DRAFT") + "</span><h3>" + E.esc(w.title || "未命名作品") + '</h3><div class="en">' + E.esc(author) + (date ? " · " + E.esc(date) : "") + "</div></div>" +
      '<button class="play-round" type="button" data-play-melody="' + E.esc(w.id) + '" aria-label="播放' + E.esc(w.title || "作品") + '">' + E.icon("play") + "</button>" +
      "</div>" +
      '<div class="melody-body">' +
      "<p>" + E.esc(w.desc || "没有写简介，直接听吧。") + "</p>" +
      '<div class="melody-meta"><span class="pill gold">' + (w.bpm || 90) + ' BPM</span><span class="pill">' + E.esc(w.instrumentName || "钢琴") + '</span><span class="pill">' + notes.length + " 个音</span>" + (published ? '<span class="pill">已发布</span>' : '<span class="pill">仅本机</span>') + "</div>" +
      "</div>" +
      '<div class="melody-foot">' +
      '<div class="rate-line" data-rate="' + PREFIX + "work:" + E.esc(w.id) + '"></div>' +
      '<button class="arrow-link" type="button" data-open-work="' + E.esc(w.id) + '" aria-label="查看作品详情" style="background:none;border:0;padding:0;cursor:pointer">' + E.icon("arrow") + "</button>" +
      "</div></article>";
  }

  function renderWorks() {
    if (!worksGrid) return;
    const published = E.getPublished();
    const pubIds = new Set(published.map((w) => w.id));
    const local = E.getLocalWorks().filter((w) => w && w.id && w.title && !pubIds.has(w.id));
    const all = published.concat(local);
    if (!all.length) {
      worksGrid.innerHTML = '' +
        '<div class="empty-state">' +
        "<b>作品墙还在等第一个音</b>" +
        "<span>去创作工坊录一段旋律，保存后会出现在这里；发布后所有访客都能看到。</span>" +
        '<div class="hero-actions" style="justify-content:center;margin-top:22px"><a class="btn btn-primary btn-small" href="studio.html">去工坊写一首</a></div>' +
        "</div>";
      return;
    }
    worksGrid.innerHTML = all.map((w) => workCard(w, pubIds.has(w.id))).join("");
    if (MC) MC.decorateCards(worksGrid);
  }

  function openWork(id) {
    const w = E.allWorks().find((x) => x.id === id);
    if (!w) { E.toast("没有找到这件作品"); return; }
    if (modalCleanup) { modalCleanup(); modalCleanup = null; }
    E.stopPlayer();
    const published = E.getPublished().some((x) => x.id === id);
    const recipeId = PREFIX + "work:" + w.id;
    const notes = parseComp(w);
    const html = '' +
      '<span class="pill gold">' + (published ? "已发布作品" : "本地草稿") + "</span>" +
      '<h2 style="margin-top:12px">' + E.esc(w.title || "未命名作品") + "</h2>" +
      '<div class="sub">' + E.esc(w.author || "未署名") + " · " + (w.createdAt || "").slice(0, 10) + " · " + (w.bpm || 90) + " BPM · " + E.esc(w.instrumentName || "钢琴") + "</div>" +
      '<div class="modal-grid">' +
      "<div>" +
      "<p>" + E.esc(w.desc || "这件作品还没有写简介。") + "</p>" +
      rollHTML(w) +
      '<div class="hero-actions" style="margin-top:22px">' +
      '<button class="btn btn-primary" type="button" data-play-melody="' + E.esc(w.id) + '">' + E.icon("play") + " 播放作品</button>" +
      '<a class="btn btn-ghost" href="studio.html?work=' + encodeURIComponent(w.id) + '">在工坊继续编辑</a>' +
      "</div>" +
      (published ? "" : '<div class="community-note" style="margin-top:14px">这是只保存在当前浏览器里的草稿。在工坊里发布后，其他访客才能看到。</div>') +
      "</div>" +
      '<aside class="side-panel">' +
      "<h4>作品信息</h4>" +
      '<dl class="fact-list">' +
      "<div><dt>作者</dt><dd>" + E.esc(w.author || "未署名") + "</dd></div>" +
      "<div><dt>速度</dt><dd>" + (w.bpm || 90) + " BPM</dd></div>" +
      "<div><dt>音色</dt><dd>" + E.esc(w.instrumentName || "钢琴") + "</dd></div>" +
      "<div><dt>音符</dt><dd>" + notes.length + " 个</dd></div>" +
      "<div><dt>长度</dt><dd>" + durationLabel(w) + "</dd></div>" +
      "<div><dt>状态</dt><dd>" + (published ? "已发布到作品墙" : "仅本机可见") + "</dd></div>" +
      "</dl>" +
      '<div class="tip-box"><b style="color:var(--gold-2);font-weight:500">继续创作 · </b>在工坊里可以换音色、改速度、补录声部，或导出 MIDI 到 DAW 继续编曲。</div>' +
      "</aside>" +
      "</div>" +
      '<div class="community-host" data-community style="margin-top:30px"></div>';

    let cleanupRoll = null;
    const cardEl = E.openModal(html, {
      onClose: () => {
        E.stopPlayer();
        if (cleanupRoll) cleanupRoll();
        cleanupRoll = null;
        modalCleanup = null;
      }
    });
    cleanupRoll = attachRoll(cardEl, w, w.id);
    modalCleanup = () => {
      if (cleanupRoll) cleanupRoll();
      cleanupRoll = null;
    };
    const host = cardEl.querySelector("[data-community]");
    if (host && MC) {
      MC.renderCommunity(recipeId, host).catch(() => {
        host.innerHTML = '<div class="community-note">评分服务暂时无法连接。</div>';
      });
    }
  }

  /* ---------- 事件 ---------- */
  filters.addEventListener("click", (e) => {
    const chip = e.target.closest("[data-cat]");
    if (!chip) return;
    state.category = chip.getAttribute("data-cat");
    E.stopPlayer();
    renderFilters();
    render();
    bindGridKeys();
  });

  if (search) {
    search.addEventListener("input", () => {
      state.q = search.value.trim();
      E.stopPlayer();
      render();
      bindGridKeys();
    });
  }

  if (sortSel) {
    sortSel.addEventListener("change", () => {
      state.sort = sortSel.value;
      applySort();
    });
  }

  grid.addEventListener("click", (e) => {
    const openBtn = e.target.closest("[data-open-melody]");
    if (openBtn) { openMelody(openBtn.getAttribute("data-open-melody")); return; }
    if (e.target.closest("button,a")) return;
    const el = e.target.closest("[data-melody]");
    if (el) openMelody(el.getAttribute("data-melody"));
  });

  function bindGridKeys() {
    grid.querySelectorAll('[data-melody][tabindex]').forEach((el) => {
      el.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openMelody(el.getAttribute("data-melody"));
        }
      });
    });
  }

  if (worksGrid) {
    worksGrid.addEventListener("click", (e) => {
      const openBtn = e.target.closest("[data-open-work]");
      if (openBtn) { openWork(openBtn.getAttribute("data-open-work")); return; }
      if (e.target.closest("button,a")) return;
      const el = e.target.closest("[data-work]");
      if (el) openWork(el.getAttribute("data-work"));
    });
    worksGrid.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      const el = e.target.closest("[data-work]");
      if (!el) return;
      e.preventDefault();
      openWork(el.getAttribute("data-work"));
    });
  }

  const refreshBtn = document.getElementById("refreshWorks");
  if (refreshBtn) {
    refreshBtn.addEventListener("click", () => {
      renderWorks();
      E.toast("作品列表已刷新");
    });
  }

  const randomBtn = document.getElementById("randomMelody");
  if (randomBtn) {
    randomBtn.addEventListener("click", () => {
      const list = D.melodies.filter(matches);
      if (!list.length) { E.toast("当前筛选下没有可播放的旋律"); return; }
      openMelody(list[Math.floor(Math.random() * list.length)].id);
    });
  }

  document.addEventListener("music-stats", () => {
    if (MC) { MC.decorateCards(grid); MC.decorateCards(worksGrid); }
    if (state.sort !== "default") applySort();
  });

  window.addEventListener("pagehide", () => {
    if (modalCleanup) modalCleanup();
    E.stopPlayer();
  });

  /* ---------- 启动 ---------- */
  renderFilters();
  render();
  bindGridKeys();
  renderWorks();

  const params = new URLSearchParams(location.search);
  const focus = params.get("focus");
  const work = params.get("work");
  if (focus) setTimeout(() => openMelody(focus), 160);
  else if (work) setTimeout(() => openWork(work), 160);
})();
