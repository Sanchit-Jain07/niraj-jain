// Google Apps Script: returns the channel's latest videos as JSON for the website.
// Paste this into your Google Sheet: Extensions > Apps Script (see README.md for the deploy steps).

const CHANNEL_ID = "UCjLhtSqQ0Y6C_Y7CuGQT_4A"; // @panditnirajjainsatna
const CACHE_SECONDS = 600; // ask YouTube at most once every 10 minutes

function doGet() {
  const cache = CacheService.getScriptCache();
  let out = cache.get("latest");
  if (!out) {
    const xml = UrlFetchApp.fetch(
      "https://www.youtube.com/feeds/videos.xml?channel_id=" + CHANNEL_ID
    ).getContentText();
    const atom = XmlService.getNamespace("http://www.w3.org/2005/Atom");
    const yt = XmlService.getNamespace("yt", "http://www.youtube.com/xml/schemas/2015");
    const videos = XmlService.parse(xml).getRootElement().getChildren("entry", atom).map(function (e) {
      return {
        id: e.getChildText("videoId", yt),
        title: e.getChildText("title", atom),
        published: e.getChildText("published", atom)
      };
    });
    out = JSON.stringify({ updated: new Date().toISOString(), videos: videos });
    cache.put("latest", out, CACHE_SECONDS);
  }
  return ContentService.createTextOutput(out).setMimeType(ContentService.MimeType.JSON);
}
