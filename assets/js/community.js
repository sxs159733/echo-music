/* 回声 Echo · 社区评分与评论
   复用共享 Appwrite 后端（项目 qoder / 数据库 jzs），所有 recipe_id 加 "music:" 前缀隔离。
   评分：一人一票、可修改；评论：公开可见。 */
(function () {
  "use strict";

  const PROJECT_ID = "6af2c92a00134f1f4cf5";
  const ENDPOINT = "https://sgp.cloud.appwrite.io/v1";
  const DB_ID = "jzs";
  const PREFIX = "music:";
  const SESSION_KEY = "echo-community-session";
  const CACHE_KEY = "echo-community-cache";
  const NAME_KEY = "echo-community-name";
  const MY_KEY = "echo-community-myratings";
  const CACHE_TTL = 10 * 60 * 1000;

  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const icon = (n) => (window.Echo && window.Echo.icon ? window.Echo.icon(n) : "");

  const state = {
    session: null,
    stats: new Map(),
    status: "idle",
    error: null,
    loading: null
  };

  class ApiError extends Error {
    constructor(status, payload) {
      super((payload && (payload.message || payload.code)) || ("HTTP " + status));
      this.status = status;
      this.payload = payload;
    }
  }

  function loadJSON(key, fallback) {
    try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; } catch (e) { return fallback; }
  }
  function saveJSON(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {} }

  function initSession() {
    if (state.session) return state.session;
    const s = loadJSON(SESSION_KEY, null);
    if (s && s.secret && s.userId) {
      if (!s.expire || Date.parse(s.expire) > Date.now()) state.session = s;
      else {
        const fallback = { userId: s.userId, secret: s.secret, expire: null };
        state.session = fallback;
      }
    }
    return state.session;
  }

  async function api(path, opts) {
    const o = opts || {};
    const headers = { "X-Appwrite-Project": PROJECT_ID, "Content-Type": "application/json" };
    const session = o.session === false ? null : initSession();
    if (session && session.secret) headers["X-Appwrite-Session"] = session.secret;
    const res = await fetch(ENDPOINT + path, {
      method: o.method || "GET",
      headers,
      body: o.body ? JSON.stringify(o.body) : undefined
    });
    let data = null;
    const text = await res.text();
    if (text) { try { data = JSON.parse(text); } catch (e) { data = null; } }
    if (!res.ok) throw new ApiError(res.status, data);
    return { data, res };
  }

  async function ensureSession(force) {
    if (!force) {
      const s = initSession();
      if (s && s.secret) return s;
    }
    if (force) { state.session = null; localStorage.removeItem(SESSION_KEY); }
    const { data, res } = await api("/account/sessions/anonymous", { method: "POST", body: {}, session: false });
    let secret = null;
    const fallback = res.headers.get("X-Fallback-Cookies");
    if (fallback) {
      try {
        const obj = JSON.parse(fallback);
        secret = obj["a_session_" + PROJECT_ID] || Object.values(obj)[0] || null;
      } catch (e) { secret = null; }
    }
    if (!secret && data && data.secret) secret = data.secret;
    if (!secret) throw new Error("匿名会话未返回令牌");
    const s = { userId: data.userId, secret, expire: data.expire || null };
    saveJSON(SESSION_KEY, s);
    state.session = s;
    return s;
  }

  function q(method, attribute, values) {
    const obj = { method, values };
    if (attribute) obj.attribute = attribute;
    return "queries[]=" + encodeURIComponent(JSON.stringify(obj));
  }

  async function listDocs(collection, queries, session) {
    const qs = queries.join("&");
    const { data } = await api("/databases/" + DB_ID + "/collections/" + collection + "/documents" + (qs ? "?" + qs : ""), { session });
    return data;
  }

  async function listAll(collection, selectFields, extraQueries, session) {
    const out = [];
    let offset = 0;
    const limit = 100;
    for (let page = 0; page < 25; page++) {
      const queries = [];
      if (selectFields && selectFields.length) queries.push(q("select", null, selectFields));
      (extraQueries || []).forEach((x) => queries.push(x));
      queries.push(q("limit", null, [limit]));
      queries.push(q("offset", null, [offset]));
      let data;
      try {
        data = await listDocs(collection, queries, session);
      } catch (e) {
        if (e.status === 400 && selectFields) {
          const retry = queries.filter((x) => !x.includes('"select"'));
          data = await listDocs(collection, retry, session);
        } else throw e;
      }
      const docs = data.documents || [];
      out.push(...docs);
      if (docs.length < limit) break;
      offset += limit;
    }
    return out;
  }

  function aggregate(ratings, comments) {
    const map = new Map();
    const get = (id) => {
      if (!map.has(id)) map.set(id, { sum: 0, count: 0, comments: 0 });
      return map.get(id);
    };
    ratings.forEach((r) => {
      if (!r.recipe_id || !r.recipe_id.startsWith(PREFIX)) return;
      const item = get(r.recipe_id);
      const stars = parseInt(r.stars, 10);
      if (stars >= 1 && stars <= 5) { item.sum += stars; item.count += 1; }
    });
    comments.forEach((c) => {
      if (!c.recipe_id || !c.recipe_id.startsWith(PREFIX)) return;
      get(c.recipe_id).comments += 1;
    });
    return map;
  }

  async function loadStats(force) {
    if (state.loading && !force) return state.loading;
    if (!force) {
      const cached = loadJSON(CACHE_KEY, null);
      if (cached && cached.t && Date.now() - cached.t < CACHE_TTL && cached.stats) {
        state.stats = new Map(Object.entries(cached.stats));
        state.status = "ready";
        document.dispatchEvent(new CustomEvent("music-stats", { detail: { stats: state.stats } }));
      }
    }
    state.loading = (async () => {
      try {
        state.status = "loading";
        let ratings, comments;
        const prefixQuery = q("startsWith", "recipe_id", [PREFIX]);
        try {
          ratings = await listAll("ratings", ["recipe_id", "stars"], [prefixQuery], false);
          comments = await listAll("comments", ["recipe_id"], [prefixQuery], false);
        } catch (e) {
          if (e.status === 401) {
            await ensureSession();
            ratings = await listAll("ratings", ["recipe_id", "stars"], [prefixQuery], true);
            comments = await listAll("comments", ["recipe_id"], [prefixQuery], true);
          } else if (e.status === 400) {
            ratings = await listAll("ratings", ["recipe_id", "stars"], [], false);
            comments = await listAll("comments", ["recipe_id"], [], false);
            ratings = ratings.filter((r) => String(r.recipe_id || "").startsWith(PREFIX));
            comments = comments.filter((c) => String(c.recipe_id || "").startsWith(PREFIX));
          } else throw e;
        }
        state.stats = aggregate(ratings, comments);
        state.status = "ready";
        state.error = null;
        const obj = {};
        state.stats.forEach((v, k) => { obj[k] = v; });
        saveJSON(CACHE_KEY, { t: Date.now(), stats: obj });
        document.dispatchEvent(new CustomEvent("music-stats", { detail: { stats: state.stats } }));
      } catch (e) {
        state.status = "error";
        state.error = e;
        console.warn("[社区] 评分数据加载失败：", e && e.message ? e.message : e);
      } finally {
        state.loading = null;
      }
      return state.stats;
    })();
    return state.loading;
  }

  function getStats(id) {
    return state.stats.get(id) || { sum: 0, count: 0, comments: 0 };
  }

  function summaryHTML(id) {
    const s = getStats(id);
    if (!s.count) {
      return '<span class="stars-mini" aria-hidden="true">☆☆☆☆☆</span><span>暂无评分</span>' + (s.comments ? '<span>· ' + s.comments + ' 条评论</span>' : "");
    }
    const avg = s.sum / s.count;
    const full = Math.round(avg);
    let stars = "";
    for (let i = 1; i <= 5; i++) stars += '<span style="opacity:' + (i <= full ? 1 : 0.25) + '">★</span>';
    return '<span class="stars-mini" aria-hidden="true">' + stars + "</span><b>" + avg.toFixed(1) + "</b><span>· " + s.count + " 人评分</span>" + (s.comments ? '<span>· ' + s.comments + " 条评论</span>" : "");
  }

  function decorateCards(root) {
    (root || document).querySelectorAll("[data-rate]").forEach((el) => {
      const id = el.getAttribute("data-rate");
      el.innerHTML = summaryHTML(id);
      el.setAttribute("title", "评分与评论由所有访客共享");
    });
  }

  function myRatings() { return loadJSON(MY_KEY, {}); }
  function setMyRating(id, stars) { const m = myRatings(); m[id] = stars; saveJSON(MY_KEY, m); }

  function starButtons(current, extraClass) {
    let html = '<div class="stars ' + (extraClass || "") + '" role="group" aria-label="评分">';
    for (let i = 1; i <= 5; i++) {
      html += '<button class="star-btn' + (i <= current ? " on" : "") + '" data-star="' + i + '" type="button" aria-label="' + i + ' 星">' + icon("star") + "</button>";
    }
    return html + "</div>";
  }

  function timeAgo(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    const diff = (Date.now() - d.getTime()) / 1000;
    if (diff < 60) return "刚刚";
    if (diff < 3600) return Math.floor(diff / 60) + " 分钟前";
    if (diff < 86400) return Math.floor(diff / 3600) + " 小时前";
    if (diff < 86400 * 30) return Math.floor(diff / 86400) + " 天前";
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }

  async function fetchComments(recipeId) {
    const queries = [
      q("equal", "recipe_id", [recipeId]),
      q("orderDesc", "$createdAt", []),
      q("limit", null, [50])
    ];
    const data = await listDocs("comments", queries, false);
    return data.documents || [];
  }

  async function fetchMyRating(recipeId, userId) {
    const queries = [
      q("equal", "recipe_id", [recipeId]),
      q("equal", "voter_id", [userId]),
      q("limit", null, [1])
    ];
    const data = await listDocs("ratings", queries, true);
    return (data.documents || [])[0] || null;
  }

  function commentsHTML(list) {
    if (!list.length) return '<div class="community-note">还没有评论，来做第一个留言的人。</div>';
    return list.map((c) => {
      const name = c.name || "匿名访客";
      return '<div class="comment"><div class="avatar">' + esc(name.slice(0, 1)) + '</div><div class="comment-body"><div class="comment-top"><b>' + esc(name) + '</b><time>' + esc(timeAgo(c.$createdAt)) + '</time></div><p>' + esc(c.body || "").replace(/\n/g, "<br>") + "</p></div></div>";
    }).join("");
  }

  function communityHTML(recipeId) {
    return '' +
      '<div class="community" data-community-id="' + esc(recipeId) + '">' +
      '<div class="community-head"><h4>听众评分</h4><span class="rate-meta" data-role="status">正在读取…</span></div>' +
      '<div class="rate-summary">' +
      '<div class="rate-big" data-role="avg">—<small>/ 5</small></div>' +
      '<div><div data-role="display-stars"></div><div class="rate-meta" data-role="count">暂无评分</div></div>' +
      '<div class="rate-meta" data-role="mine"></div>' +
      '</div>' +
      '<div style="margin-top:18px"><div class="rate-meta" style="margin-bottom:8px">为它打分（一人一票，可修改）</div><div data-role="vote"></div></div>' +
      '<div class="community-head" style="margin-top:26px"><h4>评论</h4><span class="rate-meta" data-role="comment-count"></span></div>' +
      '<div class="comment-list" data-role="list"></div>' +
      '<form class="comment-form" data-role="form">' +
      '<div class="row"><input name="name" maxlength="20" placeholder="昵称（可选，最多 20 字）" aria-label="昵称"><button class="btn btn-primary btn-small" type="submit">发布评论</button></div>' +
      '<textarea name="body" maxlength="500" rows="3" placeholder="写下你听到的东西…（最多 500 字）" aria-label="评论内容"></textarea>' +
      '</form>' +
      '<div class="community-note" data-role="note">评分与评论存储在共享后端，所有访客可见。</div>' +
      "</div>";
  }

  function renderStarsInto(container, avg) {
    const full = Math.round(avg);
    let html = '<div class="stars">';
    for (let i = 1; i <= 5; i++) {
      html += '<span class="star-btn small' + (i <= full ? " on" : "") + '" aria-hidden="true">' + icon("star") + "</span>";
    }
    container.innerHTML = html + "</div>";
  }

  async function renderCommunity(recipeId, container) {
    if (!container) return;
    container.innerHTML = communityHTML(recipeId);
    const root = container.querySelector(".community");
    const statusEl = root.querySelector('[data-role="status"]');
    const voteEl = root.querySelector('[data-role="vote"]');
    const mineEl = root.querySelector('[data-role="mine"]');
    const listEl = root.querySelector('[data-role="list"]');
    const form = root.querySelector('[data-role="form"]');
    const nameInput = form.querySelector('input[name="name"]');
    const bodyInput = form.querySelector('textarea[name="body"]');
    const noteEl = root.querySelector('[data-role="note"]');
    nameInput.value = localStorage.getItem(NAME_KEY) || "";

    const my = myRatings()[recipeId] || 0;
    voteEl.innerHTML = starButtons(my);
    mineEl.textContent = my ? "你的评分：" + my + " 星" : "你还没有评分";

    function paintSummary() {
      const s = getStats(recipeId);
      const avg = s.count ? s.sum / s.count : 0;
      root.querySelector('[data-role="avg"]').innerHTML = s.count ? avg.toFixed(1) + "<small>/ 5</small>" : "—<small>/ 5</small>";
      renderStarsInto(root.querySelector('[data-role="display-stars"]'), avg);
      root.querySelector('[data-role="count"]').textContent = s.count ? s.count + " 人评分 · " + s.comments + " 条评论" : (s.comments ? "暂无评分 · " + s.comments + " 条评论" : "暂无评分");
      root.querySelector('[data-role="comment-count"]').textContent = s.comments ? s.comments + " 条" : "";
    }

    function paintVote(stars) {
      voteEl.innerHTML = starButtons(stars);
      mineEl.textContent = stars ? "你的评分：" + stars + " 星" : "你还没有评分";
      bindVote();
    }

    function bindVote() {
      voteEl.querySelectorAll(".star-btn").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const stars = parseInt(btn.getAttribute("data-star"), 10);
          voteEl.querySelectorAll(".star-btn").forEach((b) => b.classList.toggle("on", parseInt(b.getAttribute("data-star"), 10) <= stars));
          try {
            await castVote(recipeId, stars, paintVote, paintSummary);
          } catch (e) {
            console.warn(e);
            statusEl.textContent = "评分失败：" + friendlyError(e);
            paintVote(myRatings()[recipeId] || 0);
          }
        });
      });
    }

    function bindRefresh() {}

    try {
      await loadStats();
      if (state.status === "error") {
        statusEl.textContent = "评分服务未连接";
        noteEl.classList.add("warn");
        noteEl.textContent = "当前域名尚未在 Appwrite 控制台注册，或后端项目暂停/网络不可达。请在项目 Settings → Platforms 添加本站域名，并确认项目未因不活跃被暂停。";
      } else {
        statusEl.textContent = "云端共享";
      }
      paintSummary();
      const s = getStats(recipeId);
      if (s.count || s.comments) {
        try {
          const comments = await fetchComments(recipeId);
          listEl.innerHTML = commentsHTML(comments);
        } catch (e) { listEl.innerHTML = '<div class="community-note">评论暂时无法读取。</div>'; }
      } else {
        listEl.innerHTML = commentsHTML([]);
      }
      try {
        const session = await ensureSession();
        const doc = await fetchMyRating(recipeId, session.userId);
        if (doc) {
          setMyRating(recipeId, doc.stars);
          paintVote(doc.stars);
        } else {
          bindVote();
        }
      } catch (e) {
        statusEl.textContent = "评分服务未连接";
        noteEl.classList.add("warn");
        noteEl.textContent = "无法创建匿名会话：请确认域名已在 Appwrite 平台注册，且后端项目未被暂停。评论与评分暂不可用。";
        bindVote();
      }
    } catch (e) {
      console.warn("[社区] 渲染失败", e);
      statusEl.textContent = "评分服务未连接";
      voteEl.innerHTML = "";
      listEl.innerHTML = '<div class="community-note">暂时无法连接评分服务。</div>';
    }

    form.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const name = (nameInput.value || "匿名访客").trim().slice(0, 20) || "匿名访客";
      const body = (bodyInput.value || "").trim();
      if (body.length < 2) { statusEl.textContent = "评论至少写 2 个字"; return; }
      const btn = form.querySelector("button[type=submit]");
      btn.disabled = true;
      btn.textContent = "发布中…";
      try {
        const session = await ensureSession();
        await api("/databases/" + DB_ID + "/collections/comments/documents", {
          method: "POST",
          body: {
            documentId: "unique()",
            data: { recipe_id: recipeId, name, body: body.slice(0, 500) },
            permissions: ['read("any")']
          }
        });
        localStorage.setItem(NAME_KEY, name);
        bodyInput.value = "";
        const s = getStats(recipeId);
        s.comments += 1;
        state.stats.set(recipeId, s);
        paintSummary();
        decorateCards(document);
        const comments = await fetchComments(recipeId);
        listEl.innerHTML = commentsHTML(comments);
        statusEl.textContent = "评论已发布";
        if (window.Echo) window.Echo.toast("评论已发布");
        void session;
      } catch (e) {
        console.warn(e);
        statusEl.textContent = "发布失败：" + friendlyError(e);
      } finally {
        btn.disabled = false;
        btn.textContent = "发布评论";
      }
    });
  }

  function friendlyError(e) {
    if (!e) return "未知错误";
    if (e.status === 403) return "域名未注册";
    if (e.status === 401) return "会话失效，请刷新重试";
    if (e.status === 409) return "请稍后重试";
    return e.message || "网络错误";
  }

  async function castVote(recipeId, stars, paintVote, paintSummary) {
    const session = await ensureSession();
    const old = myRatings()[recipeId] || 0;
    let existing = null;
    try {
      existing = await fetchMyRating(recipeId, session.userId);
    } catch (e) {
      if (e.status === 401) {
        await ensureSession(true);
        existing = await fetchMyRating(recipeId, session.userId);
      } else throw e;
    }

    try {
      if (existing) {
        await api("/databases/" + DB_ID + "/collections/ratings/documents/" + existing.$id, {
          method: "PATCH",
          body: { data: { stars } }
        });
      } else {
        await api("/databases/" + DB_ID + "/collections/ratings/documents", {
          method: "POST",
          body: {
            documentId: "unique()",
            data: { recipe_id: recipeId, voter_id: session.userId, stars },
            permissions: ['read("any")', 'update("user:' + session.userId + '")', 'delete("user:' + session.userId + '")']
          }
        });
      }
    } catch (e) {
      if (e.status === 409) {
        const again = await fetchMyRating(recipeId, session.userId);
        if (again) {
          await api("/databases/" + DB_ID + "/collections/ratings/documents/" + again.$id, { method: "PATCH", body: { data: { stars } } });
        } else throw e;
      } else if (e.status === 401) {
        await ensureSession(true);
        await castVote(recipeId, stars, paintVote, paintSummary);
        return;
      } else throw e;
    }

    setMyRating(recipeId, stars);
    const s = getStats(recipeId);
    if (old) { s.sum = s.sum - old + stars; }
    else { s.sum += stars; s.count += 1; }
    state.stats.set(recipeId, s);
    if (paintVote) paintVote(stars);
    if (paintSummary) paintSummary();
    decorateCards(document);
    if (window.Echo) window.Echo.toast("已记录你的 " + stars + " 星评分");
  }

  document.addEventListener("music-stats", () => {
    decorateCards(document);
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      initSession();
      decorateCards(document);
      loadStats();
    });
  } else {
    initSession();
    decorateCards(document);
    loadStats();
  }

  window.MusicCommunity = {
    PROJECT_ID, PREFIX,
    getStats, decorateCards, renderCommunity, loadStats,
    status: () => state.status
  };
})();
