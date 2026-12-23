(function () {
  const works = window.WORKS;
  const cfg = window.SITE_CONFIG || {};
  const $ = (s) => document.querySelector(s);
  let links = {}, titles = {}, titlesHi = {}; // id -> url, id -> name from the sheet

  // Minimal CSV parser (handles quotes, commas, newlines in quotes)
  function parseCSV(text) {
    const rows = []; let row = [], cur = "", q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) {
        if (c === '"' && text[i + 1] === '"') { cur += '"'; i++; }
        else if (c === '"') q = false;
        else cur += c;
      } else if (c === '"') q = true;
      else if (c === ",") { row.push(cur); cur = ""; }
      else if (c === "\n" || c === "\r") {
        if (c === "\r" && text[i + 1] === "\n") i++;
        row.push(cur); rows.push(row); row = []; cur = "";
      } else cur += c;
    }
    if (cur || row.length) { row.push(cur); rows.push(row); }
    return rows;
  }

  function safeUrl(u) {
    try {
      const x = new URL(u.trim());
      return /^https?:$/.test(x.protocol) ? x.href : "";
    } catch { return ""; }
  }

  const CACHE_KEY = "nj-sheet-csv-v1";
  window.NJ = { parseCSV, safeUrl }; // shared with streams.js
  const bust = (u) => u + (u.includes("?") ? "&" : "?") + "t=" + Date.now();

  // Plain GET (no custom headers) so the browser doesn't need a CORS preflight.
  async function getText(url) {
    const res = await fetch(bust(url));
    if (!res.ok) throw new Error(res.status);
    return res.text();
  }

  // Turn CSV text into links{id:url} and titles{id:name}. Returns false if unusable.
  function applyCSV(text) {
    const rows = parseCSV(text);
    const head = (rows.shift() || []).map((h) => h.trim().toLowerCase());
    const iId = head.indexOf("id"), iTitle = head.indexOf("title"), iTitleHi = head.indexOf("title_hi"), iLink = head.indexOf("drive_link");
    if (iId < 0 || iLink < 0) return false;
    const nl = {}, nt = {}, nh = {};
    rows.forEach((r) => {
      const id = (r[iId] || "").trim();
      if (!id) return;
      const title = iTitle >= 0 ? (r[iTitle] || "").trim() : "";
      const raw = (r[iLink] || "").trim(), u = safeUrl(raw);
      const titleHi = iTitleHi >= 0 ? (r[iTitleHi] || "").trim() : "";
      if (title) nt[id] = title;
      if (titleHi) nh[id] = titleHi;
      if (u) nl[id] = u;
      else if (raw) console.warn(`Row "${id}": drive_link is "${raw}", which is not a full https:// URL, so it was ignored. Paste the Drive share link as plain text.`);
    });
    links = nl; titles = nt; titlesHi = nh;
    return true;
  }

  function readCache() { try { return localStorage.getItem(CACHE_KEY); } catch { return null; } }
  function saveCache(t) { try { localStorage.setItem(CACHE_KEY, t); } catch { /* storage unavailable */ } }

  async function loadSheet() {
    let text = null;
    try {
      if (!cfg.sheetCsvUrl) throw new Error("no sheet configured");
      text = await getText(cfg.sheetCsvUrl);
      if (!applyCSV(text)) throw new Error("Sheet needs 'id' and 'drive_link' columns");
      saveCache(text); // always keep the latest copy locally
      setStatus("");
      return;
    } catch (e) {
      console.warn("Live sheet unavailable:", e);
    }
    // Live sheet failed: keep the cached copy if we already applied it, else try links.csv
    if (readCache()) { setStatus("offline"); return; }
    try {
      text = await getText(cfg.fallbackCsv);
      if (applyCSV(text)) { setStatus("local"); return; }
    } catch (e) { console.warn(e); }
    setStatus("fail");
  }

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const hiMode = () => window.I18N && window.I18N.lang === "hi";
  const EN_UI = {
    read: "Read ↗", soon: "Link soon",
    count: (n, t, l) => `${n} of ${t} works · ${l} linked`,
    offline: "Offline: showing the last saved copy of the sheet.",
    local: "Using local links.csv.",
    fail: "Couldn't load the links sheet; showing works without links."
  };
  const ui = () => (window.I18N ? window.I18N.ui() : EN_UI); // works even if i18n.js fails to load
  const HIW = window.WORKS_HI || {};
  let statusKey = "";
  function setStatus(k) { statusKey = k; showStatus(); }
  function showStatus() {
    const u = ui();
    $("#status").textContent = statusKey && u ? u[statusKey] : "";
  }
  const nameOf = (w) => hiMode()
    ? (titlesHi[w.id] || (HIW[w.id] && HIW[w.id].t) || titles[w.id] || w.title)
    : (titles[w.id] || w.title);
  const noteOf = (w) => hiMode() ? ((HIW[w.id] && HIW[w.id].n) || w.note) : w.note;
  // Title as a link to the PDF when the sheet has one
  const titleHtml = (w) => links[w.id]
    ? `<a class="tlink" href="${esc(links[w.id])}" target="_blank" rel="noopener">${esc(nameOf(w))}</a>`
    : esc(nameOf(w));
  // Linked works are opened by clicking the title, so only unlinked ones get a badge
  const action = (w) => links[w.id] ? "" : `<span class="chip chip-off">${ui().soon}</span>`;

  function renderFeatured() {
    $("#featured").innerHTML = works.filter((w) => w.featured).map((w) => `
      <article class="card">
        <span class="yr">${w.year || ""}</span>
        <h3>${titleHtml(w)}</h3>
        ${noteOf(w) ? `<p>${esc(noteOf(w))}</p>` : ""}
        <div class="act">${action(w)}</div>
      </article>`).join("");
  }

  function renderList() {
    const items = works.slice()
      .sort((a, b) => (a.year || 9999) - (b.year || 9999));
    $("#list").innerHTML = items.map((w) => `
      <li><span class="yr">${w.year || "—"}</span>
        <span class="t">${titleHtml(w)}${noteOf(w) ? `<span class="n">${esc(noteOf(w))}</span>` : ""}</span>
        <span class="act">${action(w)}</span></li>`).join("") ||
      `<li><span></span><span class="t">—</span></li>`;
    $("#count").textContent = ui().count(items.length, works.length, Object.keys(links).length);
  }

  function renderAll() { renderFeatured(); renderList(); showStatus(); }
  document.addEventListener("langchange", renderAll);

  // Show the saved copy instantly, then refresh from the live sheet.
  const cached = readCache();
  if (cached) applyCSV(cached);
  renderAll();
  loadSheet().then(renderAll);
})();
