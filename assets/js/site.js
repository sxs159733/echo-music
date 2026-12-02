/* 回声 Echo · 公共脚本：图标、导航、弹窗、toast、作品仓库、旋律播放 */
(function () {
  "use strict";

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  const ICONS = {
    note: '<path d="M9 18V6l10-2v11"/><circle cx="6.5" cy="18" r="2.6"/><circle cx="16.5" cy="15" r="2.6"/>',
    play: '<path d="M8 5.4v13.2L19 12z" fill="currentColor" stroke="none"/>',
    pause: '<rect x="7" y="5" width="3.6" height="14" rx="1" fill="currentColor" stroke="none"/><rect x="13.4" y="5" width="3.6" height="14" rx="1" fill="currentColor" stroke="none"/>',
    stop: '<rect x="6.5" y="6.5" width="11" height="11" rx="1.4" fill="currentColor" stroke="none"/>',
    record: '<circle cx="12" cy="12" r="6" fill="currentColor" stroke="none"/>',
    star: '<path d="M12 3.4l2.6 5.5 6 .8-4.4 4.2 1.1 5.9-5.3-2.9-5.3 2.9 1.1-5.9L3.4 9.7l6-.8z"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
    arrow: '<path d="M5 12h13M13 6l6 6-6 6"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
    chevron: '<path d="M9 6l6 6-6 6"/>',
    keys: '<rect x="3" y="4.5" width="18" height="15" rx="2.4"/><path d="M8 4.5v15M13 4.5v15M18 4.5v15"/><path d="M5.5 4.5v8M10.5 4.5v8M15.5 4.5v8"/>',
    bowed: '<path d="M12 3.2c2 0 3.1 1.4 3.1 3.1 0 1.4-.8 2.2-.8 3.2 0 1.5 2.3 2.3 2.3 4.8 0 2.9-2 4.8-4.6 4.8s-4.6-1.9-4.6-4.8c0-2.5 2.3-3.3 2.3-4.8 0-1-.8-1.8-.8-3.2C9 4.6 10 3.2 12 3.2z"/><path d="M12 19v2"/><path d="M15.5 20.5l4-9"/>',
    pluck: '<circle cx="13.5" cy="14.5" r="4.8"/><circle cx="13.5" cy="14.5" r="1.6"/><path d="M16.6 10.2L20 4M18.4 3.6l2.4-1.2M20 4l2.4-.4"/>',
    woodwind: '<path d="M3 13.5h16.5l1.5 2.5H3z"/><circle cx="8" cy="13.5" r="0.9"/><circle cx="11.5" cy="13.5" r="0.9"/><circle cx="15" cy="13.5" r="0.9"/>',
    brass: '<path d="M3 10.5h8.5v3H3z"/><path d="M11.5 9.5h3.2c1.8 0 3.3 1.1 3.3 3s-1.5 3-3.3 3h-3.2z"/><path d="M18 10.5h3v3h-3z"/><path d="M6 8v8"/>',
    percussion: '<ellipse cx="12" cy="9" rx="8" ry="3"/><path d="M4 9v6c0 1.7 3.6 3 8 3s8-1.3 8-3V9"/><path d="M8 4l-2 5M16 4l2 5"/>',
    ethnic: '<path d="M12 3.5c1.6 0 2.4 1 2.4 2.6 0 1.8-1.4 2.4-1.4 4.4 0 1.5 3.4 2.2 3.4 5.5 0 2.4-2 4.5-4.4 4.5s-4.4-2.1-4.4-4.5c0-3.3 3.4-4 3.4-5.5 0-2-1.4-2.6-1.4-4.4 0-1.6.8-2.6 2.4-2.6z"/><path d="M12 3.5V21M10 8h4"/>',
    electronic: '<path d="M3 12h3l2-6 3 12 3-9 2 3h5"/>',
    download: '<path d="M12 4v11M7.5 11l4.5 4.5L16.5 11"/><path d="M4.5 19.5h15"/>',
    upload: '<path d="M12 16V5M7.5 9L12 4.5 16.5 9"/><path d="M4.5 19.5h15"/>',
    trash: '<path d="M5 7h14M9 7V5h6v2M8 7l.8 12h6.4L16 7"/><path d="M10.5 10.5v5M13.5 10.5v5"/>',
    copy: '<rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M6 15.5H4.8A1.8 1.8 0 013 13.7V4.8A1.8 1.8 0 014.8 3h8.9a1.8 1.8 0 011.8 1.8V6"/>',
    save: '<path d="M5 3.5h11l3.5 3.5v13H5z"/><path d="M8 3.5v6h7v-6M8 20v-6h8v6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    phones: '<path d="M4 13v-1a8 8 0 0116 0v1"/><rect x="3" y="13" width="4.5" height="7" rx="1.6"/><rect x="16.5" y="13" width="4.5" height="7" rx="1.6"/>',
    sparkle: '<path d="M12 3l1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7z"/><path d="M18 16l.8 2.2L21 19l-2.2.8L18 22l-.8-2.2L15 19l2.2-.8z"/>',
    metronome: '<path d="M9 3.5h6l3.5 17h-13z"/><path d="M12 6.5l2.6 8"/><circle cx="12" cy="18" r="1"/>',
    refresh: '<path d="M20 11a8 8 0 10-2.4 5.6"/><path d="M20 4.5V11h-6.5"/>',
    folder: '<path d="M3.5 6.5h6l2 2h9v10.5h-17z"/>',
    drum: '<path d="M6 6.5l12 11M18 6.5l-12 11"/><ellipse cx="12" cy="12" rx="9" ry="5" transform="rotate(-22 12 12)"/>',
    info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.8v.4"/>'
  };

  function icon(name, cls) {
    const body = ICONS[name] || ICONS.note;
    return '<svg class="' + (cls || "") + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + "</svg>";
  }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function uid(prefix) {
    return (prefix || "w") + "-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 6);
  }

  function fmtTime(sec) {
    const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
    return m + ":" + String(s).padStart(2, "0");
  }

  /* ---------------- toast ---------------- */
  let toastTimer = null;
  function toast(msg, duration) {
    let el = $(".toast");
    if (!el) {
      el = document.createElement("div");
      el.className = "toast";
      el.setAttribute("role", "status");
      document.body.appendChild(el);
    }
    el.textContent = msg;
    requestAnimationFrame(() => el.classList.add("show"));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), duration || 2600);
  }

  /* ---------------- modal ---------------- */
  let modalEl = null, onCloseCb = null;
  function ensureModal() {
    if (modalEl) return modalEl;
    modalEl = document.createElement("div");
    modalEl.className = "modal";
    modalEl.innerHTML = '<div class="modal-card" role="dialog" aria-modal="true"></div>';
    document.body.appendChild(modalEl);
    modalEl.addEventListener("click", (e) => { if (e.target === modalEl) closeModal(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && modalEl.classList.contains("open")) closeModal(); });
    return modalEl;
  }

  function openModal(html, opts) {
    ensureModal();
    const card = $(".modal-card", modalEl);
    card.innerHTML = '<button class="modal-close" type="button" aria-label="关闭">' + icon("close") + "</button>" + html;
    $(".modal-close", card).addEventListener("click", closeModal);
    modalEl.classList.add("open");
    document.body.style.overflow = "hidden";
    card.scrollTop = 0;
    onCloseCb = opts && opts.onClose ? opts.onClose : null;
    setTimeout(() => {
      const focusable = card.querySelector("button, a, input, select, textarea");
      if (focusable) focusable.focus({ preventScroll: true });
    }, 60);
    return card;
  }

  function closeModal() {
    if (!modalEl || !modalEl.classList.contains("open")) return;
    modalEl.classList.remove("open");
    document.body.style.overflow = "";
    if (onCloseCb) { try { onCloseCb(); } catch (e) {} onCloseCb = null; }
    setTimeout(() => {
      if (!modalEl.classList.contains("open")) $(".modal-card", modalEl).innerHTML = "";
    }, 300);
  }

  /* ---------------- 作品仓库 ---------------- */
  const WORKS_KEY = "echo-works";

  function getLocalWorks() {
    try {
      const raw = localStorage.getItem(WORKS_KEY);
      const list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch (e) { return []; }
  }
  function setLocalWorks(list) {
    localStorage.setItem(WORKS_KEY, JSON.stringify(list));
  }
  function getPublished() {
    const list = window.USER_COMPOSITIONS;
    return Array.isArray(list) ? list.filter((w) => w && w.id && w.notes) : [];
  }
  function allWorks() {
    const seen = new Set();
    const out = [];
    getPublished().forEach((w) => { seen.add(w.id); out.push(Object.assign({ published: true }, w)); });
    getLocalWorks().forEach((w) => { if (!seen.has(w.id)) out.push(w); });
    return out;
  }
  function findComposition(id) {
    const melody = (window.MUSIC_DATA ? window.MUSIC_DATA.melodies : []).find((m) => m.id === id);
    if (melody) return Object.assign({ kind: "melody", recipeId: "music:melody:" + melody.id }, melody);
    const work = allWorks().find((w) => w.id === id);
    if (work) return Object.assign({ kind: "work", recipeId: "music:work:" + work.id }, work);
    return null;
  }

  /* ---------------- 通用旋律播放 ---------------- */
  let player = { id: null, timer: null, voices: null, btn: null, html: null };

  function scheduleComposition(comp, opts) {
    const o = opts || {};
    const bpm = o.bpm || comp.bpm || 90;
    const sound = o.sound || comp.sound || (comp.instrumentName === "钢琴" ? "piano" : "piano");
    const ctx = window.AudioEngine.unlock();
    if (!ctx) return null;
    const beatSec = 60 / bpm;
    const start = ctx.currentTime + 0.12;
    const voices = [];
    let endBeats = 0;

    if (typeof comp.notes === "string") {
      const notes = window.AudioEngine.parseNotes(comp.notes);
      notes.forEach((n) => {
        if (n.midi != null) {
          const v = window.AudioEngine.playNote({ midi: n.midi, duration: n.beats * beatSec, sound, velocity: o.velocity || 0.8, when: start + n.start * beatSec });
          if (v) voices.push(v);
        }
        endBeats = Math.max(endBeats, n.start + n.beats);
      });
    } else if (Array.isArray(comp.notes)) {
      comp.notes.forEach((n) => {
        if (n && n.midi != null) {
          const v = window.AudioEngine.playNote({ midi: n.midi, duration: Math.max(0.05, n.beats) * beatSec, sound, velocity: o.velocity || 0.8, when: start + (n.start || 0) * beatSec });
          if (v) voices.push(v);
        }
        endBeats = Math.max(endBeats, (n.start || 0) + (n.beats || 0));
      });
    }
    return { totalMs: endBeats * beatSec * 1000, voices };
  }

  function stopPlayer() {
    if (player.voices) player.voices.forEach((v) => { try { v.stop(); } catch (e) {} });
    if (player.timer) clearTimeout(player.timer);
    if (player.btn) {
      player.btn.classList.remove("playing");
      player.btn.innerHTML = icon("play");
      player.btn.setAttribute("aria-label", "播放");
    }
    window.AudioEngine.stopAll();
    player = { id: null, timer: null, voices: null, btn: null };
  }

  function playComposition(id, btn, opts) {
    const comp = findComposition(id);
    if (!comp) { toast("没有找到这段旋律"); return; }
    if (player.id === id) { stopPlayer(); return; }
    stopPlayer();
    const handle = scheduleComposition(comp, opts);
    if (!handle) { toast("浏览器暂时无法启动音频"); return; }
    player.id = id;
    player.voices = handle.voices;
    player.btn = btn || null;
    if (btn) {
      btn.classList.add("playing");
      btn.innerHTML = icon("pause");
      btn.setAttribute("aria-label", "暂停");
    }
    player.timer = setTimeout(() => {
      if (player.btn) {
        player.btn.classList.remove("playing");
        player.btn.innerHTML = icon("play");
        player.btn.setAttribute("aria-label", "播放");
      }
      player.id = null; player.voices = null; player.timer = null;
      document.dispatchEvent(new CustomEvent("echo-play-end", { detail: { id } }));
    }, handle.totalMs + 120);
    document.dispatchEvent(new CustomEvent("echo-play-start", { detail: { id, totalMs: handle.totalMs } }));
  }

  /* 事件委托：任何带 data-play-melody 的按钮都可播放 */
  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-play-melody]");
    if (!btn) return;
    e.preventDefault();
    playComposition(btn.getAttribute("data-play-melody"), btn);
  });

  /* ---------------- 初始化 ---------------- */
  function init() {
    const toggle = $(".nav-toggle");
    const links = $(".nav-links");
    if (toggle && links) {
      toggle.addEventListener("click", () => {
        const open = links.classList.toggle("open");
        toggle.setAttribute("aria-expanded", open ? "true" : "false");
      });
      links.addEventListener("click", (e) => {
        if (e.target.closest("a")) { links.classList.remove("open"); toggle.setAttribute("aria-expanded", "false"); }
      });
    }

    const header = $(".site-header");
    if (header) {
      const onScroll = () => header.classList.toggle("scrolled", window.scrollY > 12);
      onScroll();
      window.addEventListener("scroll", onScroll, { passive: true });
    }

    $$(".reveal").forEach((el) => {
      if (!("IntersectionObserver" in window)) { el.classList.add("in"); return; }
      const io = new IntersectionObserver((entries) => {
        entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
      }, { threshold: 0.12, rootMargin: "0px 0px -40px" });
      io.observe(el);
    });

    $$("[data-year]").forEach((el) => { el.textContent = new Date().getFullYear(); });

    /* 迷你钢琴装饰 */
    $$(".mini-piano").forEach((p) => {
      for (let i = 0; i < 14; i++) {
        const k = document.createElement("div");
        k.className = "wk";
        p.appendChild(k);
      }
      [0, 1, 3, 4, 5, 7, 8, 10, 11, 12].forEach((idx) => {
        if (idx > 12) return;
        const b = document.createElement("div");
        b.className = "bk";
        b.style.left = ((idx + 1) / 14 * 100) + "%";
        b.style.transform = "translateX(-50%)";
        p.appendChild(b);
      });
      const glow = document.createElement("div");
      glow.className = "piano-glow";
      p.parentElement.appendChild(glow);
    });

    /* 设备不支持音频时轻提示 */
    if (!(window.AudioContext || window.webkitAudioContext)) {
      $$("[data-play-melody], .try-btn").forEach((b) => {
        b.addEventListener("click", (e) => { e.preventDefault(); toast("当前浏览器不支持 Web Audio，请使用新版 Chrome / Edge"); });
      });
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  const STUDIO_SOUND_ALIAS = {
    harpsichord: "piano", reed: "organ",
    bass: "cello", morin: "erhu",
    steel: "guitar", electric: "guitar", ukulele: "guitar", yangqin: "marimba",
    oboe: "clarinet", bassoon: "clarinet",
    xiao: "dizi", hulusi: "dizi", sheng: "organ", suona: "trumpet",
    trombone: "horn", tuba: "horn", drums: "timpani"
  };
  function studioSound(sound) {
    return STUDIO_SOUND_ALIAS[sound] || sound;
  }

  window.Echo = {
    $, $$, icon, esc, uid, fmtTime, toast, openModal, closeModal,
    getLocalWorks, setLocalWorks, getPublished, allWorks, findComposition,
    playComposition, stopPlayer, scheduleComposition, studioSound,
    WORKS_KEY
  };
})();
