// YouTube channel link + livestream list (from a second Google Sheet tab).
(function () {
  const cfg = window.SITE_CONFIG || {};
  const NJ = window.NJ;
  if (!NJ) return;
  const $ = (s) => document.querySelector(s);
  const KEY = "nj-streams-csv-v1";
  let streams = []; // [{title, titleHi, link}]

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const hi = () => window.I18N && window.I18N.lang === "hi";

  // Channel link comes from config.js
  const ch = NJ.safeUrl(cfg.youtubeChannel || "");
  if (ch) $("#ytChannel").href = ch;

  // Google's "pubhtml" address is an HTML page; the CSV one is "pub?...&output=csv".
  function csvUrl(u) {
    if (!/\/pubhtml/.test(u)) return u;
    u = u.replace("/pubhtml", "/pub");
    return /[?&]output=/.test(u) ? u : u + (u.includes("?") ? "&" : "?") + "output=csv";
  }

  function apply(text) {
    const rows = NJ.parseCSV(text);
    const head = (rows.shift() || []).map((h) => h.trim().toLowerCase());
    const iT = head.indexOf("title"), iL = head.indexOf("link"), iH = head.indexOf("title_hi");
    if (iT < 0 || iL < 0) return false;
    streams = rows.map((r) => {
      const raw = (r[iL] || "").trim(), link = NJ.safeUrl(raw);
      if (raw && !link) console.warn(`Stream "${r[iT]}": link "${raw}" is not a full https:// URL, so it was ignored.`);
      return { title: (r[iT] || "").trim(), titleHi: iH >= 0 ? (r[iH] || "").trim() : "", link };
    }).filter((s) => s.link); // a blank title is filled from YouTube
    return true;
  }

  const readCache = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
  const saveCache = (t) => { try { localStorage.setItem(KEY, t); } catch {} };
  const bust = (u) => u + (u.includes("?") ? "&" : "?") + "t=" + Date.now();
  async function get(u) { const r = await fetch(bust(u)); if (!r.ok) throw new Error(r.status); return r.text(); }

  // When the sheet has no title, ask YouTube for the video's own title (cached in the browser).
  const TKEY = "nj-yt-titles-v1";
  let ytTitles = {};
  try { ytTitles = JSON.parse(localStorage.getItem(TKEY) || "{}"); } catch {}
  const asking = new Set();
  function fetchTitle(link) {
    if (ytTitles[link] || asking.has(link)) return;
    asking.add(link);
    fetch("https://www.youtube.com/oembed?format=json&url=" + encodeURIComponent(link))
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((j) => {
        if (!j.title) return;
        ytTitles[link] = j.title;
        try { localStorage.setItem(TKEY, JSON.stringify(ytTitles)); } catch {}
        render();
      })
      .catch((e) => console.warn("No YouTube title for", link, e));
  }
  const labelFor = (s) => {
    const own = hi() && s.titleHi ? s.titleHi : s.title;
    if (own) return own;
    if (!ytTitles[s.link]) fetchTitle(s.link);
    return ytTitles[s.link] || "YouTube ↗"; // shown briefly until the title arrives
  };

  const icon = '<svg class="play" viewBox="0 0 28 20" aria-hidden="true"><rect width="28" height="20" rx="5" fill="currentColor"/><path d="M11 5.5v9l8-4.5z" fill="#fff"/></svg>';
  // Video id from watch?v=, youtu.be/, /live/, /shorts/, /embed/ links
  function videoId(link) {
    try {
      const u = new URL(link);
      if (u.hostname === "youtu.be") return u.pathname.slice(1).split("/")[0];
      if (u.searchParams.get("v")) return u.searchParams.get("v");
      const m = u.pathname.match(/^\/(?:live|shorts|embed)\/([\w-]{6,})/);
      return m ? m[1] : "";
    } catch { return ""; }
  }
  const thumb = (s) => {
    const id = videoId(s.link);
    return id
      ? `<img class="thumb" src="https://i.ytimg.com/vi/${esc(id)}/mqdefault.jpg" alt="" loading="lazy" width="96" height="54" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'thumb none'}))">`
      : icon;
  };

  function render() {
    $("#streams").innerHTML = streams.length
      ? streams.map((s) => `<li>${thumb(s)}<span class="t"><a class="tlink" href="${esc(s.link)}" target="_blank" rel="noopener">${esc(labelFor(s))}</a></span></li>`).join("")
      : "";
  }

  async function load() {
    try {
      if (!cfg.streamsCsvUrl) throw new Error("no streams sheet configured");
      const text = await get(csvUrl(cfg.streamsCsvUrl));
      if (!apply(text)) throw new Error("Streams sheet needs 'title' and 'link' columns");
      saveCache(text); return;
    } catch (e) { console.warn("Live streams sheet unavailable:", e); }
    if (readCache()) return; // already showing the saved copy
    try { if (apply(await get(cfg.streamsFallbackCsv))) return; } catch (e) { console.warn(e); }
  }

  // ---- Carousel: latest videos from the channel (data/latest-videos.json, refreshed by GitHub Actions) ----
  let latest = [];
  const car = $("#carousel"), track = $("#carTrack");
  function renderCarousel() {
    if (!latest.length) { car.hidden = true; return; }
    track.innerHTML = latest.map((v) => `
      <a class="vcard" href="https://youtu.be/${esc(v.id)}" target="_blank" rel="noopener">
        <img src="https://i.ytimg.com/vi/${esc(v.id)}/mqdefault.jpg" alt="" loading="lazy" width="320" height="180">
        <span class="vt">${esc(v.title)}</span>
      </a>`).join("");
    car.hidden = false;
    updateArrows();
  }
  function updateArrows() {
    const max = track.scrollWidth - track.clientWidth - 2;
    car.querySelector(".prev").disabled = track.scrollLeft <= 10;
    car.querySelector(".next").disabled = track.scrollLeft >= max;
  }
  car.querySelector(".prev").addEventListener("click", () => track.scrollBy({ left: -track.clientWidth * 0.85, behavior: "smooth" }));
  car.querySelector(".next").addEventListener("click", () => track.scrollBy({ left: track.clientWidth * 0.85, behavior: "smooth" }));
  track.addEventListener("scroll", updateArrows, { passive: true });
  window.addEventListener("resize", updateArrows);
  track.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") track.scrollBy({ left: 260, behavior: "smooth" });
    if (e.key === "ArrowLeft") track.scrollBy({ left: -260, behavior: "smooth" });
  });
  // Live list from the Apps Script link if set; otherwise (or if it fails) the saved copy in the repo.
  async function loadLatest() {
    const sources = [cfg.latestVideosUrl, "data/latest-videos.json"].filter(Boolean);
    for (const url of sources) {
      try {
        const r = await fetch(bust(url));
        if (!r.ok) throw new Error(r.status);
        const j = await r.json();
        const list = (j.videos || []).filter((v) => v.id && v.title);
        if (!list.length) throw new Error("no videos in response");
        latest = list.sort((x, y) => new Date(x.published) - new Date(y.published)); // oldest first
        renderCarousel(); return;
      } catch (e) { console.warn("Latest videos source failed:", url, e); }
    }
  }
  loadLatest();
  document.addEventListener("langchange", renderCarousel);

  const cached = readCache();
  if (cached) apply(cached);
  render();
  load().then(render);
  document.addEventListener("langchange", render);
})();
