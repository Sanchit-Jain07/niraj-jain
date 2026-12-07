(function () {
  const works = window.WORKS;
  const cfg = window.SITE_CONFIG || {};
  const $ = (s) => document.querySelector(s);
  let links = {}; // id -> url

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

  async function loadLinks() {
    const url = cfg.sheetCsvUrl || cfg.fallbackCsv;
    try {
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) throw new Error(res.status);
      const rows = parseCSV(await res.text());
      const head = rows.shift().map((h) => h.trim().toLowerCase());
      const iId = head.indexOf("id"), iLink = head.indexOf("drive_link");
      if (iId < 0 || iLink < 0) throw new Error("Sheet needs 'id' and 'drive_link' columns");
      rows.forEach((r) => {
        const id = (r[iId] || "").trim(), u = safeUrl(r[iLink] || "");
        if (id && u) links[id] = u;
      });
      $("#status").textContent = cfg.sheetCsvUrl ? "" : "Using local links.csv (no Google Sheet configured yet).";
    } catch (e) {
      $("#status").textContent = "Couldn't load the links sheet; showing works without links.";
      console.warn(e);
    }
  }

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const action = (w) => links[w.id]
    ? `<a class="chip chip-on" href="${esc(links[w.id])}" target="_blank" rel="noopener">Read ↗</a>`
    : `<span class="chip chip-off">Link soon</span>`;

  function renderFeatured() {
    $("#featured").innerHTML = works.filter((w) => w.featured).map((w) => `
      <article class="card">
        <span class="yr">${w.year || ""}</span>
        <h3>${esc(w.title)}</h3>
        ${w.note ? `<p>${esc(w.note)}</p>` : ""}
        <div class="act">${action(w)}</div>
      </article>`).join("");
  }

  function renderList() {
    const q = $("#q").value.trim().toLowerCase();
    const only = $("#onlyLinked").checked;
    const items = works.filter((w) =>
      (!q || (w.title + " " + (w.note || "")).toLowerCase().includes(q)) && (!only || links[w.id]))
      .sort((a, b) => (a.year || 9999) - (b.year || 9999));
    $("#list").innerHTML = items.map((w) => `
      <li><span class="yr">${w.year || "—"}</span>
        <span class="t">${esc(w.title)}${w.note ? `<span class="n">${esc(w.note)}</span>` : ""}</span>
        <span class="act">${action(w)}</span></li>`).join("") ||
      `<li><span></span><span class="t">No works match.</span></li>`;
    $("#count").textContent = `${items.length} of ${works.length} works · ${Object.keys(links).length} linked`;
  }

  function renderAll() { renderFeatured(); renderList(); }
  $("#q").addEventListener("input", renderList);
  $("#onlyLinked").addEventListener("change", renderList);

  renderAll();
  loadLinks().then(renderAll);
})();
