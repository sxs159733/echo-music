/* 首页：精选乐器、精选旋律、每日贴士与格言 */
(function () {
  "use strict";
  const D = window.MUSIC_DATA;
  if (!D) return;
  const E = window.Echo;

  function instrumentCard(inst, index) {
    return '' +
      '<article class="card instrument-card" data-inst-link="instruments.html?focus=' + encodeURIComponent(inst.id) + '">' +
      '<div class="top">' +
      '<span class="icon-badge">' + E.icon(inst.icon) + "</span>" +
      '<span class="family-tag">' + E.esc(inst.family) + "</span>" +
      "</div>" +
      "<h3>" + E.esc(inst.name) + "</h3>" +
      '<div class="en">' + E.esc(inst.en) + "</div>" +
      '<p class="summary">' + E.esc(inst.summary) + "</p>" +
      '<div class="foot">' +
      '<button class="try-btn" type="button" data-demo-id="' + E.esc(inst.id) + '">' + E.icon("play") + "试听</button>" +
      '<a class="arrow-link" href="instruments.html?focus=' + encodeURIComponent(inst.id) + '" aria-label="查看' + E.esc(inst.name) + '详情">' + E.icon("arrow") + "</a>" +
      "</div></article>";
  }

  function melodyCard(m, index) {
    return '' +
      '<article class="card melody-card" data-melody-link="melodies.html?focus=' + encodeURIComponent(m.id) + '">' +
      '<div class="melody-head">' +
      '<div><span class="idx">' + String(index + 1).padStart(2, "0") + " / " + E.esc(m.category) + "</span><h3>" + E.esc(m.title) + '</h3><div class="en">' + E.esc(m.en) + "</div></div>" +
      '<button class="play-round" type="button" data-play-melody="' + E.esc(m.id) + '" aria-label="播放' + E.esc(m.title) + '">' + E.icon("play") + "</button>" +
      "</div>" +
      '<div class="melody-body">' +
      "<p>" + E.esc(m.desc) + "</p>" +
      '<div class="melody-meta"><span class="pill gold">' + E.esc(m.key) + "</span><span class=\"pill\">" + E.esc(m.difficulty) + "</span><span class=\"pill\">" + m.bpm + " BPM</span></div>" +
      "</div>" +
      '<div class="melody-foot"><div class="rate-line" data-rate="music:melody:' + E.esc(m.id) + '"></div>' +
      '<a class="arrow-link" href="melodies.html?focus=' + encodeURIComponent(m.id) + '" aria-label="查看' + E.esc(m.title) + '详情">' + E.icon("arrow") + "</a></div>" +
      "</article>";
  }

  function render() {
    const instBox = document.getElementById("featuredInstruments");
    if (instBox) {
      const ids = ["piano", "violin", "guzheng", "saxophone", "marimba", "theremin"];
      instBox.innerHTML = ids.map((id, i) => {
        const inst = D.instruments.find((x) => x.id === id);
        return inst ? instrumentCard(inst, i) : "";
      }).join("");
    }
    const melBox = document.getElementById("featuredMelodies");
    if (melBox) {
      const ids = ["canon", "elise", "jasmine"];
      melBox.innerHTML = ids.map((id, i) => {
        const m = D.melodies.find((x) => x.id === id);
        return m ? melodyCard(m, i) : "";
      }).join("");
    }

    const seed = new Date();
    const day = seed.getFullYear() * 372 + seed.getMonth() * 31 + seed.getDate();
    const tip = D.tips[day % D.tips.length];
    const tipEl = document.getElementById("dailyTip");
    if (tipEl) tipEl.textContent = tip;
    const quote = D.quotes[day % D.quotes.length];
    const quoteEl = document.getElementById("dailyQuote");
    const whoEl = document.getElementById("dailyQuoteWho");
    if (quoteEl) quoteEl.textContent = "“" + quote.text + "”";
    if (whoEl) whoEl.textContent = quote.who;

    if (window.MusicCommunity) window.MusicCommunity.decorateCards(document);
  }

  document.addEventListener("click", (e) => {
    const demo = e.target.closest("[data-demo-id]");
    if (demo) {
      e.preventDefault();
      e.stopPropagation();
      const inst = D.instruments.find((x) => x.id === demo.getAttribute("data-demo-id"));
      if (!inst) return;
      window.AudioEngine.stopAll();
      window.AudioEngine.playNotes(inst.demo, { sound: inst.sound, bpm: inst.demoBpm || 84, velocity: 0.85 });
      demo.classList.add("playing");
      setTimeout(() => demo.classList.remove("playing"), 1600);
      return;
    }
    const instCard = e.target.closest("[data-inst-link]");
    if (instCard && !e.target.closest("a,button")) {
      window.location.href = instCard.getAttribute("data-inst-link");
      return;
    }
    const melCard = e.target.closest("[data-melody-link]");
    if (melCard && !e.target.closest("a,button")) {
      window.location.href = melCard.getAttribute("data-melody-link");
    }
  });

  render();
})();
