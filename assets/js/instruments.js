/* 乐器图鉴：筛选、搜索、试听与详情弹窗 */
(function () {
  "use strict";
  const D = window.MUSIC_DATA;
  const E = window.Echo;
  if (!D || !E) return;

  const grid = document.getElementById("instrumentGrid");
  const filters = document.getElementById("familyFilters");
  const search = document.getElementById("instrumentSearch");
  const countEl = document.getElementById("resultCount");
  const state = { family: "全部", q: "" };
  let demoTimer = null;

  function matches(inst) {
    if (state.family !== "全部" && inst.family !== state.family) return false;
    if (!state.q) return true;
    const hay = [inst.name, inst.en, inst.family, inst.summary, inst.origin, (inst.tags || []).join(" ")].join(" ").toLowerCase();
    return hay.includes(state.q.toLowerCase());
  }

  function card(inst) {
    return '' +
      '<article class="card instrument-card" data-inst="' + E.esc(inst.id) + '" tabindex="0" role="button" aria-label="查看' + E.esc(inst.name) + '详情">' +
      '<div class="top"><span class="icon-badge">' + E.icon(inst.icon) + "</span>" +
      '<span class="family-tag">' + E.esc(inst.family) + "</span></div>" +
      "<h3>" + E.esc(inst.name) + "</h3>" +
      '<div class="en">' + E.esc(inst.en) + "</div>" +
      '<p class="summary">' + E.esc(inst.summary) + "</p>" +
      '<div class="foot">' +
      '<button class="try-btn" type="button" data-demo="' + E.esc(inst.id) + '">' + E.icon("play") + "试听</button>" +
      '<span class="arrow-link" aria-hidden="true">' + E.icon("arrow") + "</span>" +
      "</div></article>";
  }

  function render() {
    const list = D.instruments.filter(matches);
    grid.innerHTML = list.length ? list.map(card).join("") : '<div class="empty-state"><b>没有找到这件乐器</b><span>换个关键词，或者切回“全部”看看。</span></div>';
    countEl.textContent = "显示 " + list.length + " / " + D.instruments.length + " 件";
  }

  function renderFilters() {
    filters.innerHTML = D.instrumentCategories.map((cat) => {
      const n = cat === "全部" ? D.instruments.length : D.instruments.filter((i) => i.family === cat).length;
      return '<button class="chip' + (state.family === cat ? " active" : "") + '" type="button" data-family="' + E.esc(cat) + '" role="tab" aria-selected="' + (state.family === cat) + '">' + E.esc(cat) + ' <span style="opacity:.55;font-size:10px">' + n + "</span></button>";
    }).join("");
  }

  function playDemo(inst, btn, silent) {
    window.AudioEngine.stopAll();
    window.AudioEngine.playNotes(inst.demo, { sound: inst.sound, bpm: inst.demoBpm || 84, velocity: 0.85 });
    if (btn && !silent) {
      btn.classList.add("playing");
      const label = btn.innerHTML;
      btn.innerHTML = E.icon("stop") + "停止";
      clearTimeout(demoTimer);
      demoTimer = setTimeout(() => {
        btn.classList.remove("playing");
        btn.innerHTML = label;
      }, 2400);
    }
  }

  function openInstrument(id) {
    const inst = D.instruments.find((x) => x.id === id);
    if (!inst) return;
    window.AudioEngine.stopAll();
    const related = D.instruments.filter((x) => x.family === inst.family && x.id !== inst.id).slice(0, 4);
    const html = '' +
      '<span class="pill gold">' + E.esc(inst.family) + '</span>' +
      '<h2 style="margin-top:12px">' + E.esc(inst.name) + ' <span style="font-family:var(--sans);font-size:13px;letter-spacing:.14em;color:var(--muted-2);font-weight:400">' + E.esc(inst.en) + "</span></h2>" +
      '<div class="sub">' + E.esc(inst.origin) + " · " + E.esc(inst.era) + " · " + E.esc(inst.range) + "</div>" +
      '<div class="modal-grid">' +
      "<div>" +
      "<p>" + E.esc(inst.desc) + "</p>" +
      '<dl class="fact-list">' +
      "<div><dt>起源</dt><dd>" + E.esc(inst.origin) + "</dd></div>" +
      "<div><dt>成形年代</dt><dd>" + E.esc(inst.era) + "</dd></div>" +
      "<div><dt>常见音域</dt><dd>" + E.esc(inst.range) + "</dd></div>" +
      "<div><dt>音色关键词</dt><dd>" + E.esc((inst.tags || []).join(" · ")) + "</dd></div>" +
      "</dl>" +
      '<div class="tip-box"><b style="color:var(--gold-2);font-weight:500">聆听提示 · </b>' + E.esc(inst.tip) + "</div>" +
      '<div class="hero-actions" style="margin-top:24px">' +
      '<button class="btn btn-primary" type="button" data-modal-demo>' + E.icon("play") + "播放一段</button>" +
      '<a class="btn btn-ghost" href="studio.html?instrument=' + encodeURIComponent(inst.sound) + '&amp;name=' + encodeURIComponent(inst.name) + '">在工坊里用这个音色</a>' +
      "</div>" +
      "</div>" +
      '<aside class="side-panel">' +
      "<h4>代表作品</h4>" +
      '<ul class="works-list">' + inst.works.map((w) => "<li>" + E.esc(w) + "</li>").join("") + "</ul>" +
      (related.length ? '<h4 style="margin-top:22px">同族乐器</h4><div style="display:flex;gap:6px;flex-wrap:wrap">' + related.map((r) => '<button class="chip" type="button" data-related="' + E.esc(r.id) + '">' + E.esc(r.name) + "</button>").join("") + "</div>" : "") +
      '<div class="community-note" style="margin-top:20px">试听为本站合成音色的短句演示，并非该乐器录音。</div>' +
      "</aside>" +
      "</div>";

    const cardEl = E.openModal(html, { onClose: () => window.AudioEngine.stopAll() });
    const demoBtn = cardEl.querySelector("[data-modal-demo]");
    let playing = false;
    demoBtn.addEventListener("click", () => {
      if (playing) {
        window.AudioEngine.stopAll();
        playing = false;
        demoBtn.innerHTML = E.icon("play") + "播放一段";
        return;
      }
      playing = true;
      demoBtn.innerHTML = E.icon("stop") + "停止试听";
      playDemo(inst, null, true);
      setTimeout(() => {
        playing = false;
        demoBtn.innerHTML = E.icon("play") + "播放一段";
      }, 2600);
    });
    cardEl.querySelectorAll("[data-related]").forEach((b) => {
      b.addEventListener("click", () => openInstrument(b.getAttribute("data-related")));
    });
  }

  function handleCardOpen(cardEl) {
    const tryBtn = cardEl.querySelector("[data-demo]");
    if (tryBtn) {
      tryBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const inst = D.instruments.find((x) => x.id === tryBtn.getAttribute("data-demo"));
        if (inst) playDemo(inst, tryBtn);
      });
    }
    const open = () => openInstrument(cardEl.getAttribute("data-inst"));
    cardEl.addEventListener("click", (e) => { if (!e.target.closest("button,a")) open(); });
    cardEl.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
  }

  filters.addEventListener("click", (e) => {
    const chip = e.target.closest("[data-family]");
    if (!chip) return;
    state.family = chip.getAttribute("data-family");
    renderFilters();
    render();
    bindCards();
  });
  if (search) {
    search.addEventListener("input", () => { state.q = search.value.trim(); render(); bindCards(); });
  }

  function bindCards() {
    grid.querySelectorAll("[data-inst]").forEach(handleCardOpen);
  }

  renderFilters();
  render();
  bindCards();

  const focusId = new URLSearchParams(location.search).get("focus");
  if (focusId) setTimeout(() => openInstrument(focusId), 120);

  window.InstrumentAtlas = { openInstrument };
})();
