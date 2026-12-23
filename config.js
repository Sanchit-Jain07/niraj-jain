// ====== SITE CONFIG ======
// Paste your Google Sheet's "Publish to web" CSV link below (see README.md).
// Looks like: https://docs.google.com/spreadsheets/d/e/2PACX-xxxx/pub?output=csv
// Leave empty to use the local links.csv file (handy for testing).
window.SITE_CONFIG = {
  sheetCsvUrl: "https://docs.google.com/spreadsheets/d/e/2PACX-1vTEylBnoNsdoAxZ4WcqIY_8zjWsrxUznTlVc5XPj1ycNKm8KAy3ciRjNJRRJNMleelt7GPGs0A4fFD8/pub?output=csv",
  fallbackCsv: "links.csv",

  // YouTube channel (kept here in the code on purpose)
  youtubeChannel: "https://www.youtube.com/@panditnirajjainsatna",

  // Livestreams sheet: add a SECOND tab to your Google Sheet with the columns
  //   title | link | title_hi (optional)
  // then File > Share > Publish to web > pick that tab > CSV, and paste the link here.
  // Leave empty to use the local streams.csv file.
  streamsCsvUrl: "https://docs.google.com/spreadsheets/d/e/2PACX-1vTEylBnoNsdoAxZ4WcqIY_8zjWsrxUznTlVc5XPj1ycNKm8KAy3ciRjNJRRJNMleelt7GPGs0A4fFD8/pub?gid=1386283546&single=true&output=csv",
  streamsFallbackCsv: "streams.csv",

  // Latest channel videos (carousel). Paste your Apps Script "web app" link here (ends in /exec).
  // See README.md > "Latest channel videos". If empty or unreachable, the site uses data/latest-videos.json.
  latestVideosUrl: "https://script.google.com/macros/s/AKfycbx7fRhbmDBg_0KK4LGaoocZ64lepGMqGEYR_fXzakmRPaiZ8gpE587a5rac4h7Fm7eb9A/exec"
};
