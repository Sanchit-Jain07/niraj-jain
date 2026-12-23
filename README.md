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

## YouTube link and streams
- The YouTube channel link is set in `config.js` (`youtubeChannel`).
- The stream links come from a **second tab** in your Google Sheet with the columns `title`, `link`, and optionally `title_hi` (Hindi title). Newest first = put the newest row at the top.
  1. Add the tab, fill in rows (link must be a full `https://` URL).
  2. File → Share → Publish to web → choose that tab → CSV → Publish.
  3. Paste the URL into `streamsCsvUrl` in `config.js`.
- Leave `title` blank to use the video's own YouTube title (fetched by the browser and cached). A title you type always wins.
- Without `streamsCsvUrl`, the site reads the local `streams.csv` instead.

## Latest channel videos (carousel, automatic)
The carousel always shows the channel's newest videos, via a tiny Google Apps Script (free, in your Google account).
1. Open your Google Sheet > **Extensions > Apps Script**. Delete the sample code and paste the contents of `apps-script/latest-videos.gs`. Save.
2. **Deploy > New deployment > Web app**. Set *Execute as*: **Me**, *Who has access*: **Anyone**. Click **Deploy**.
3. Google asks you to authorise the script (it needs to fetch YouTube's feed). Approve it with your own account.
4. Copy the **Web app URL** (ends in `/exec`). Open it in a browser: you should see JSON with a list of videos.
5. Paste it into `latestVideosUrl` in `config.js`.

Notes:
- The script asks YouTube at most every 10 minutes, so new videos show up within about 10 minutes.
- YouTube's feed lists the channel's 15 most recent videos.
- If you change the script code later, use **Deploy > Manage deployments > edit > New version** so the same link keeps working.
- If the script is down or `latestVideosUrl` is empty, the site shows the saved copy in `data/latest-videos.json`.
