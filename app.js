(function () {
  const works = window.WORKS;
  const cfg = window.SITE_CONFIG || {};
  const $ = (s) => document.querySelector(s);
  let links = {}, titles = {}; // id -> url, id -> name from the sheet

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
    const iId = head.indexOf("id"), iTitle = head.indexOf("title"), iLink = head.indexOf("drive_link");
    if (iId < 0 || iLink < 0) return false;
    const nl = {}, nt = {};
    rows.forEach((r) => {
      const id = (r[iId] || "").trim();
      if (!id) return;
      const title = iTitle >= 0 ? (r[iTitle] || "").trim() : "";
      const raw = (r[iLink] || "").trim(), u = safeUrl(raw);
      if (title) nt[id] = title;
      if (u) nl[id] = u;
      else if (raw) console.warn(`Row "${id}": drive_link is "${raw}", which is not a full https:// URL, so it was ignored. Paste the Drive share link as plain text.`);
    });
    links = nl; titles = nt;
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
      $("#status").textContent = "";
      return;
    } catch (e) {
      console.warn("Live sheet unavailable:", e);
    }
    // Live sheet failed: keep the cached copy if we already applied it, else try links.csv
    if (readCache()) { $("#status").textContent = "Offline: showing the last saved copy of the sheet."; return; }
    try {
      text = await getText(cfg.fallbackCsv);
      if (applyCSV(text)) { $("#status").textContent = "Using local links.csv."; return; }
    } catch (e) { console.warn(e); }
    $("#status").textContent = "Couldn't load the links sheet; showing works without links.";
  }

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const nameOf = (w) => titles[w.id] || w.title;
  const action = (w) => links[w.id]
    ? `<a class="chip chip-on" href="${esc(links[w.id])}" target="_blank" rel="noopener">Read ↗</a>`
    : `<span class="chip chip-off">Link soon</span>`;

  function renderFeatured() {
    $("#featured").innerHTML = works.filter((w) => w.featured).map((w) => `
      <article class="card">
        <span class="yr">${w.year || ""}</span>
        <h3>${esc(nameOf(w))}</h3>
        ${w.note ? `<p>${esc(w.note)}</p>` : ""}
        <div class="act">${action(w)}</div>
      </article>`).join("");
  }

  function renderList() {
    const items = works.slice()
      .sort((a, b) => (a.year || 9999) - (b.year || 9999));
    $("#list").innerHTML = items.map((w) => `
      <li><span class="yr">${w.year || "—"}</span>
        <span class="t">${esc(nameOf(w))}${w.note ? `<span class="n">${esc(w.note)}</span>` : ""}</span>
        <span class="act">${action(w)}</span></li>`).join("") ||
      `<li><span></span><span class="t">No works match.</span></li>`;
    $("#count").textContent = `${items.length} of ${works.length} works · ${Object.keys(links).length} linked`;
  }

  function renderAll() { renderFeatured(); renderList(); }

  // Show the saved copy instantly, then refresh from the live sheet.
  const cached = readCache();
  if (cached) applyCSV(cached);
  renderAll();
  loadSheet().then(renderAll);
})();
