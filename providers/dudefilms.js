/**
 * dudefilms - Built from src/providers/dudefilms.js
 * Generated: 2026-08-24T17:02:32.626Z
 */

// src/providers/dudefilms.js
var DOMAINS_URL = "https://codeberg.org/CENSORED/Nuvio-Plugin/raw/branch/main/domains.json";
var FALLBACK_BASE_URL = "https://dudefilms.garden";
var TMDB_API_KEY = "1865f43a0549ca50d341dd9ab8b29f49";
var HEADERS = {
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36",
  "Referer": `${FALLBACK_BASE_URL}/`
};
var cachedDomains = null;
async function getDomains() {
  if (cachedDomains)
    return cachedDomains;
  try {
    const resp = await fetch(DOMAINS_URL, { skipSizeCheck: true });
    cachedDomains = await resp.json();
  } catch (e) {
    cachedDomains = {};
  }
  return cachedDomains;
}
async function getBaseUrl() {
  const d = await getDomains();
  return d.dudefilms || FALLBACK_BASE_URL;
}
function extractQuality(url) {
  const u = (url || "").toLowerCase();
  if (u.includes("2160p") || u.includes("4k"))
    return "4K";
  if (u.includes("1080p"))
    return "1080p";
  if (u.includes("720p"))
    return "720p";
  if (u.includes("480p"))
    return "480p";
  return "Unknown";
}
function extractSize(text) {
  const m = (text || "").match(/\[([\d.]+\s*(?:GB|MB|KB))\]/i);
  return m ? m[1] : "";
}
function meetsMinSize(sizeStr) {
  const m = String(sizeStr || "").match(/^([\d.]+)\s*(Bytes|KB|MB|GB|TB)$/i);
  if (!m)
    return true;
  const mult = { BYTES: 1 / 1048576, KB: 1 / 1024, MB: 1, GB: 1024, TB: 1048576 };
  return parseFloat(m[1]) * (mult[m[2].toUpperCase()] || 0) >= 150;
}
function sizeToBytes(sizeStr) {
  const m = String(sizeStr || "").match(/^([\d.]+)\s*(Bytes|KB|MB|GB|TB)$/i);
  if (!m)
    return 0;
  const mult = { BYTES: 1, KB: 1024, MB: 1024 ** 2, GB: 1024 ** 3, TB: 1024 ** 4 };
  return parseFloat(m[1]) * (mult[m[2].toUpperCase()] || 0);
}
function qualityRank(qualityStr) {
  const q = String(qualityStr || "").toLowerCase();
  if (q.includes("4k") || q.includes("2160p"))
    return 4;
  if (q.includes("1080p"))
    return 3;
  if (q.includes("720p"))
    return 2;
  if (q.includes("480p"))
    return 1;
  return 0;
}
var SERVER_LABELS = [
  [/fslv2/i, "FSLv2 Server"],
  [/fsl server/i, "FSL Server"],
  [/s3 server/i, "S3 Server"],
  [/mega server/i, "Mega Server"],
  [/buzz\s?server/i, "BuzzServer"],
  [/pixel ?dra(in)?/i, "Pixeldrain"],
  [/pixel ?server/i, "Pixeldrain"]
];
function cleanServerLabel(rawLabel) {
  const l = String(rawLabel || "");
  for (const [re, name] of SERVER_LABELS) {
    if (re.test(l))
      return name;
  }
  return l.replace(/\[[^\]]*\]/g, "").replace(/\bdownload file\b/i, "").replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2190}-\u{21FF}\u{2B00}-\u{2BFF}]/gu, "").replace(/\s+/g, " ").trim();
}
async function resolveImdbToTmdb(imdbId, mediaType) {
  try {
    const url = `https://api.themoviedb.org/3/find/${imdbId}?api_key=${TMDB_API_KEY}&external_source=imdb_id`;
    const data = await (await fetch(url, { skipSizeCheck: true })).json();
    const results = mediaType === "tv" ? data.tv_results : data.movie_results;
    return results && results.length ? results[0].id : null;
  } catch (e) {
    return null;
  }
}
async function getStreams(tmdbId, mediaType, season, episode) {
  try {
    if (typeof tmdbId === "string" && tmdbId.trim().toLowerCase().startsWith("tt")) {
      tmdbId = await resolveImdbToTmdb(tmdbId, mediaType);
      if (!tmdbId)
        return [];
    }
    const baseUrl = await getBaseUrl();
    const tmdbUrl = `https://api.themoviedb.org/3/${mediaType}/${tmdbId}?api_key=${TMDB_API_KEY}`;
    const mediaInfo = await (await fetch(tmdbUrl, { skipSizeCheck: true })).json();
    const title = mediaInfo.title || mediaInfo.name;
    if (!title)
      return [];
    const searchUrl = `${baseUrl}/page/1/?s=${encodeURIComponent(title)}`;
    const searchHtml = await (await fetch(searchUrl, { headers: HEADERS, skipSizeCheck: true })).text();
    const $ = cheerio.load(searchHtml);
    const results = [];
    $("div.simple-grid-grid-post").each((i, el) => {
      const href = $("h3 a", el).attr("href");
      const t = $("h3", el).text().trim();
      if (href)
        results.push({ title: t, url: href });
    });
    if (!results.length)
      return [];
    const isTV = mediaType === "tv";
    const lcTitle = title.toLowerCase();
    let match = results.find((r) => r.title.toLowerCase().includes(lcTitle));
    if (!match)
      match = results[0];
    const pageUrl = match.url.startsWith("http") ? match.url : `${baseUrl}${match.url}`;
    const pageHtml = await (await fetch(pageUrl, { headers: HEADERS, skipSizeCheck: true })).text();
    const $page = cheerio.load(pageHtml);
    const streams = [];
    if (isTV) {
      let found = false;
      const h4s = $page("h4").toArray();
      for (const h4 of h4s) {
        if (found)
          break;
        const h4Text = $page(h4).text();
        const seasonMatch = h4Text.match(/\bSeason\s*(\d+)\b/i);
        if (!seasonMatch || parseInt(seasonMatch[1]) !== season)
          continue;
        let sibling = $page(h4).next();
        while (sibling.length && sibling.prop("tagName") === "P") {
          const seasonButtons = sibling.find("a.maxbutton").toArray();
          for (const btn of seasonButtons) {
            if (found)
              break;
            const seasonPageUrl = $page(btn).attr("href");
            if (!seasonPageUrl)
              continue;
            try {
              const seasonPageHtml = await (await fetch(seasonPageUrl, { headers: HEADERS, skipSizeCheck: true })).text();
              const $seasonPage = cheerio.load(seasonPageHtml);
              const epButtons = $seasonPage("a.maxbutton-ep").toArray();
              for (const epBtn of epButtons) {
                const epText = $seasonPage(epBtn).text();
                const epMatch = epText.match(/(?:Episode|Ep|E)\s*(\d+)/i);
                if (!epMatch || parseInt(epMatch[1]) !== episode)
                  continue;
                const epUrl = $seasonPage(epBtn).attr("href");
                if (!epUrl)
                  continue;
                const quality = extractQuality(epText) !== "Unknown" ? extractQuality(epText) : extractQuality(epUrl);
                streams.push({
                  url: epUrl,
                  quality: "DudeFilms",
                  title: `S${season}E${episode} | ${quality}`,
                  subtitles: []
                });
                found = true;
                break;
              }
            } catch (e) {
            }
          }
          sibling = sibling.next();
        }
      }
    } else {
      const headings = $page("h4").toArray();
      const perHeading = await Promise.all(headings.map(async (h4) => {
        const headingText = $page(h4).text().trim();
        const size = extractSize(headingText);
        const headingQuality = extractQuality(headingText);
        let sibling = $page(h4).next();
        let hops = 0;
        let btnUrl = null;
        while (sibling.length && hops < 3) {
          const found = sibling.find("a.maxbutton").attr("href") || (sibling.is("a.maxbutton") ? sibling.attr("href") : null);
          if (found) {
            btnUrl = found;
            break;
          }
          if (sibling.is("h4"))
            break;
          sibling = sibling.next();
          hops++;
        }
        if (!btnUrl)
          return [];
        try {
          const btnHtml = await (await fetch(btnUrl, { headers: HEADERS, skipSizeCheck: true })).text();
          const $btn = cheerio.load(btnHtml);
          const headingStreams = [];
          $btn("a.maxbutton").each((i, a) => {
            const href = $btn(a).attr("href");
            if (href && href.startsWith("http")) {
              const linkText = $btn(a).text() || "";
              const quality = extractQuality(linkText) !== "Unknown" ? extractQuality(linkText) : headingQuality !== "Unknown" ? headingQuality : extractQuality(href);
              const serverLabel = cleanServerLabel(linkText);
              headingStreams.push({
                url: href,
                quality: [size, serverLabel, "DudeFilms"].filter(Boolean).join(" \u2022 "),
                title: `${title} | ${quality}`,
                size,
                subtitles: []
              });
            }
          });
          return headingStreams;
        } catch (e) {
          return [];
        }
      }));
      streams.push(...perHeading.flat());
    }
    return streams.filter((s) => meetsMinSize(s.size)).sort((a, b) => {
      const rankDiff = qualityRank(b.title) - qualityRank(a.title);
      if (rankDiff !== 0)
        return rankDiff;
      return sizeToBytes(b.size) - sizeToBytes(a.size);
    }).map((s) => ({ ...s, size: "" }));
  } catch (e) {
    return [];
  }
}
if (typeof module !== "undefined" && module.exports) {
  module.exports = { getStreams };
} else {
  global.getStreams = getStreams;
}

/* === AUTO CLEAN STYLE FORMATTER === */
(function(){
  function stripEmoji(s){ return (s||"").replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, "").replace(/\s+/g, " ").trim(); }
  function cleanStream(st, fallbackName){
    if (!st || typeof st !== "object") return st;
    var raw = stripEmoji((st.name || "") + " " + (st.title || ""));
    var q = st.quality || (raw.match(/(2160p|4k|1080p|720p|480p)/i) || [""])[0].toUpperCase();
    if (q === "4K") q = "2160p";
    var size = st.size || (raw.match(/\d+(?:\.\d+)?\s*(?:GB|MB)/i) || [""])[0];
    var src = stripEmoji(st.provider || st.name || fallbackName || "Stream").split(/[|\n•]/)[0].trim();
    if (src.length > 24) src = fallbackName || "Stream";
    var tags = [];
    ["WEB-DL","BluRay","HDR10","DV","SDR","HEVC","H.265","H.264","x265","x264","DDP5.1","DDP 5.1","Atmos","AAC"].forEach(function(t){
      if (new RegExp(t.replace(".", "\\."), "i").test(raw) && tags.indexOf(t) === -1) tags.push(t);
    });
    var langs = [];
    ["English","Hindi","Tamil","Telugu","Spanish","French","Japanese","Dual Audio","Multi"].forEach(function(l){
      if (new RegExp("\\b" + l + "\\b", "i").test(raw) && langs.indexOf(l) === -1) langs.push(l);
    });
    var line1 = [q, langs.join(", "), size].filter(Boolean).join(" • ");
    var line2 = tags.slice(0, 4).join(" • ");
    st.name = [src, q].filter(Boolean).join(" • ");
    if (line1 || line2) st.title = [line1, line2].filter(Boolean).join("\n");
    return st;
  }
  try {
    if (typeof module !== "undefined" && module.exports && typeof module.exports.getStreams === "function") {
      var orig = module.exports.getStreams;
      module.exports.getStreams = async function(){
        var res = await orig.apply(this, arguments);
        if (Array.isArray(res)) return res.map(function(s){ return cleanStream(s, ""); });
        return res;
      };
    }
  } catch(e) {}
})();