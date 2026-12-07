# Pandit Niraj Jain – static site

Plain HTML/CSS/JS. No build step. Drive links are read live from a Google Sheet.

## 1. Set up the Google Sheet
1. Create a new Google Sheet, then **File → Import → Upload** `links.csv` (Replace spreadsheet).
   Columns: `id` | `title` | `drive_link`. The `id` must match the ids in `works.js` (don't edit those). `title` is just for your reference.
2. For each work, paste a Google Drive share link into `drive_link`.
   In Drive: right-click file → Share → **Anyone with the link** → Copy link.
3. **File → Share → Publish to web** → choose the sheet tab and **Comma-separated values (.csv)** → Publish. Copy the URL.
4. Paste that URL into `config.js` as `sheetCsvUrl`.

After that, edit the sheet any time. The site picks up changes on reload (Google's published CSV can lag a few minutes).

## 2. Deploy on GitHub Pages
1. Create a repo and push these files to the root of `main`.
2. Repo **Settings → Pages → Deploy from a branch → main / (root)**.
3. The site appears at `https://<user>.github.io/<repo>/`.

## 3. Test locally
```
python -m http.server 8000
```
Open http://localhost:8000. (Opening index.html directly won't load the CSV, because of browser file restrictions.)

## Adding a new work
Add a line to `works.js` with a unique `id`, then add a row with the same `id` to the sheet.
Set `featured: true` to show it in "Popular works".

Content summarised from Wikipedia (CC BY-SA 4.0).
