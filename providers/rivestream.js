/**
 * rivestream - Built from src/providers/rivestream.js
 * Generated: 2026-09-18T08:54:17.184Z
 */

// src/providers/rivestream.js
var TMDB_API_KEY = "1865f43a0549ca50d341dd9ab8b29f49";
var DOMAINS_URL = "https://codeberg.org/CENSORED/Nuvio-Plugin/raw/branch/main/domains.json";
var FALLBACK_BACKEND_BASE = "https://backend.rivestream.app";
var FALLBACK_WATCH_BASE = "https://watch.rivestream.app";
var SERVICES = [
  "apex",
  "quasar",
  "vanguard",
  "aura",
  "solstice",
  "apogee",
  "rigel",
  "hector",
  "pyro",
  "borealis",
  "primevids",
  "citadel",
  "asiacloud"
];
var SALT_TABLE = [
  "4Z7lUo",
  "gwIVSMD",
  "PLmz2elE2v",
  "Z4OFV0",
  "SZ6RZq6Zc",
  "zhJEFYxrz8",
  "FOm7b0",
  "axHS3q4KDq",
  "o9zuXQ",
  "4Aebt",
  "wgjjWwKKx",
  "rY4VIxqSN",
  "kfjbnSo",
  "2DyrFA1M",
  "YUixDM9B",
  "JQvgEj0",
  "mcuFx6JIek",
  "eoTKe26gL",
  "qaI9EVO1rB",
  "0xl33btZL",
  "1fszuAU",
  "a7jnHzst6P",
  "wQuJkX",
  "cBNhTJlEOf",
  "KNcFWhDvgT",
  "XipDGjST",
  "PCZJlbHoyt",
  "2AYnMZkqd",
  "HIpJh",
  "KH0C3iztrG",
  "W81hjts92",
  "rJhAT",
  "NON7LKoMQ",
  "NMdY3nsKzI",
  "t4En5v",
  "Qq5cOQ9H",
  "Y9nwrp",
  "VX5FYVfsf",
  "cE5SJG",
  "x1vj1",
  "HegbLe",
  "zJ3nmt4OA",
  "gt7rxW57dq",
  "clIE9b",
  "jyJ9g",
  "B5jXjMCSx",
  "cOzZBZTV",
  "FTXGy",
  "Dfh1q1",
  "ny9jqZ2POI",
  "X2NnMn",
  "MBtoyD",
  "qz4Ilys7wB",
  "68lbOMye",
  "3YUJnmxp",
  "1fv5Imona",
  "PlfvvXD7mA",
  "ZarKfHCaPR",
  "owORnX",
  "dQP1YU",
  "dVdkx",
  "qgiK0E",
  "cx9wQ",
  "5F9bGa",
  "7UjkKrp",
  "Yvhrj",
  "wYXez5Dg3",
  "pG4GMU",
  "MwMAu",
  "rFRD5wlM"
];
var BASE64_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=";
function base64EncodeFallback(str) {
  let output = "";
  let i = 0;
  while (i < str.length) {
    const chr1 = str.charCodeAt(i++);
    const chr2 = str.charCodeAt(i++);
    const chr3 = str.charCodeAt(i++);
    const enc1 = chr1 >> 2;
    const enc2 = (chr1 & 3) << 4 | (isNaN(chr2) ? 0 : chr2 >> 4);
    let enc3 = isNaN(chr2) ? 64 : (chr2 & 15) << 2 | (isNaN(chr3) ? 0 : chr3 >> 6);
    let enc4 = isNaN(chr3) ? 64 : chr3 & 63;
    output += BASE64_CHARS.charAt(enc1) + BASE64_CHARS.charAt(enc2) + BASE64_CHARS.charAt(enc3) + BASE64_CHARS.charAt(enc4);
  }
  return output;
}
function base64Encode(str) {
  if (typeof btoa === "function")
    return btoa(str);
  return base64EncodeFallback(str);
}
function hashB(input) {
  const str = String(input);
  let t = 0;
  for (let n = 0; n < str.length; n++) {
    const r = str.charCodeAt(n);
    const i = ((t = r + (t << 6) + (t << 16) - t >>> 0) << n % 5 | t >>> 32 - n % 5) >>> 0;
    t ^= (i ^ (r << n % 7 | r >>> 8 - n % 7)) >>> 0;
    t = t + (t >>> 11 ^ t << 3) >>> 0;
  }
  t ^= t >>> 15;
  t = (65535 & t) * 49842 + (((t >>> 16) * 49842 & 65535) << 16) >>> 0;
  t ^= t >>> 13;
  t = (65535 & t) * 40503 + (((t >>> 16) * 40503 & 65535) << 16) >>> 0;
  return (t ^ t >>> 16).toString(16).padStart(8, "0");
}
function hashA(input) {
  const str = String(input);
  let n = 3735928559 ^ str.length;
  for (let e = 0; e < str.length; e++) {
    let r = str.charCodeAt(e);
    r ^= (131 * e + 89 ^ r << e % 5) & 255;
    n = (n << 7 | n >>> 25) >>> 0 ^ r;
    const i = (65535 & n) * 60205;
    const o = (n >>> 16) * 60205 << 16;
    n = i + o >>> 0;
    n ^= n >>> 11;
  }
  n ^= n >>> 15;
  n = (65535 & n) * 49842 + ((n >>> 16) * 49842 << 16) >>> 0;
  n ^= n >>> 13;
  n = (65535 & n) * 40503 + ((n >>> 16) * 40503 << 16) >>> 0;
  n ^= n >>> 16;
  n = (65535 & n) * 10196 + ((n >>> 16) * 10196 << 16) >>> 0;
  n ^= n >>> 15;
  return n.toString(16).padStart(8, "0");
}
function computeSecretKey(id) {
  if (id === void 0 || id === null)
    return "rive";
  try {
    const r = String(id);
    let salt, insertAt;
    const numeric = Number(id);
    if (isNaN(numeric)) {
      const sum = r.split("").reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
      salt = SALT_TABLE[sum % SALT_TABLE.length] || base64Encode(r);
      insertAt = Math.floor(sum % r.length / 2);
    } else {
      salt = SALT_TABLE[numeric % SALT_TABLE.length] || base64Encode(r);
      insertAt = Math.floor(numeric % r.length / 2);
    }
    const salted = r.slice(0, insertAt) + salt + r.slice(insertAt);
    return base64Encode(hashA(hashB(salted)));
  } catch (e) {
    return "topSecret";
  }
}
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
async function getBases() {
  const d = await getDomains();
  const backendBase = (d.rivestreamBackend || FALLBACK_BACKEND_BASE).replace(/\/+$/, "");
  const watchBase = (d.rivestream || FALLBACK_WATCH_BASE).replace(/\/+$/, "");
  return { backendBase, watchBase };
}
function fetchWithTimeout(url, options) {
  return fetch(url, { redirect: "follow", ...options });
}
function qualityRank(quality) {
  if (quality === "4K")
    return 2160;
  const n = parseInt(quality, 10);
  return Number.isFinite(n) ? n : 0;
}
async function getTmdbTitle(tmdbId, mediaType) {
  try {
    const url = mediaType === "tv" ? `https://api.themoviedb.org/3/tv/${tmdbId}?api_key=${TMDB_API_KEY}` : `https://api.themoviedb.org/3/movie/${tmdbId}?api_key=${TMDB_API_KEY}`;
    const resp = await fetchWithTimeout(url, { skipSizeCheck: true });
    if (!resp.ok)
      return "";
    const data = await resp.json();
    return data.title || data.name || "";
  } catch (e) {
    return "";
  }
}
async function fetchServiceSources(backendBase, watchBase, service, tmdbId, mediaType, season, episode, secretKey) {
  try {
    const requestID = mediaType === "tv" ? "tvVideoProvider" : "movieVideoProvider";
    const params = new URLSearchParams({ requestID, id: String(tmdbId), service, secretKey, proxyMode: "noProxy" });
    if (mediaType === "tv") {
      params.set("season", String(season || 1));
      params.set("episode", String(episode || 1));
    }
    const resp = await fetchWithTimeout(`${backendBase}/api/backendfetch?${params.toString()}`, {
      headers: { Referer: `${watchBase}/`, Origin: watchBase, Accept: "application/json" },
      skipSizeCheck: true
    });
    if (!resp.ok)
      return [];
    const json = await resp.json().catch(() => null);
    const sources = json && json.data && Array.isArray(json.data.sources) ? json.data.sources : [];
    return sources.filter((s) => s && s.url && /^https?:\/\//i.test(s.url));
  } catch (e) {
    return [];
  }
}
var SETTLE_TARGET = 4;
function fanOutWithEarlyReturn(tasks, target) {
  return new Promise((resolve) => {
    const results = new Array(tasks.length);
    let settled = 0;
    let resolved = false;
    const finish = () => {
      if (resolved)
        return;
      resolved = true;
      resolve(results);
    };
    tasks.forEach((task, i) => {
      task.then(
        (value) => {
          results[i] = value;
        },
        () => {
          results[i] = null;
        }
      ).then(() => {
        settled++;
        if (settled >= target || settled === tasks.length)
          finish();
      });
    });
  });
}
function normalizeQualityLabel(raw) {
  const s = String(raw || "").toUpperCase();
  if (s.includes("4K") || s.includes("2160"))
    return "4K";
  if (s.includes("1440"))
    return "1440p";
  if (s.includes("1080"))
    return "1080p";
  if (s.includes("720"))
    return "720p";
  if (s.includes("480"))
    return "480p";
  if (s.includes("360"))
    return "360p";
  return raw || "HD";
}
function buildStream(watchBase, service, source, displayTitle) {
  const headers = { Referer: `${watchBase}/`, Origin: watchBase };
  const quality = normalizeQualityLabel(source.quality);
  const sourceRow = ["HLS", source.source || service].filter(Boolean).join(" \u2022 ");
  return {
    url: source.url,
    quality,
    title: `${displayTitle || "RiveStream"} | ${quality}`,
    qualityDesc: [sourceRow, "RiveStream"].filter(Boolean).join("\n"),
    size: "",
    headers,
    subtitles: []
  };
}
async function getStreams(tmdbId, mediaType, season, episode) {
  try {
    let numericTmdbId = tmdbId;
    if (typeof tmdbId === "string" && tmdbId.trim().toLowerCase().startsWith("tt")) {
      const findUrl = `https://api.themoviedb.org/3/find/${tmdbId}?api_key=${TMDB_API_KEY}&external_source=imdb_id`;
      const findData = await (await fetchWithTimeout(findUrl, { skipSizeCheck: true })).json();
      const results = mediaType === "tv" ? findData.tv_results : findData.movie_results;
      numericTmdbId = results && results.length ? results[0].id : null;
      if (!numericTmdbId)
        return [];
    }
    numericTmdbId = parseInt(numericTmdbId, 10);
    if (!numericTmdbId)
      return [];
    const isTv = mediaType === "tv";
    const secretKey = computeSecretKey(numericTmdbId);
    const titlePromise = isTv ? Promise.resolve("") : getTmdbTitle(numericTmdbId, mediaType);
    const { backendBase, watchBase } = await getBases();
    const serviceResults = await fanOutWithEarlyReturn(
      SERVICES.map(
        (service) => fetchServiceSources(backendBase, watchBase, service, numericTmdbId, mediaType, season, episode, secretKey)
      ),
      SETTLE_TARGET
    );
    const title = await titlePromise;
    const displayTitle = isTv ? `S${season || 1}E${episode || 1}` : title;
    const seenUrls = {};
    const streams = [];
    for (let i = 0; i < serviceResults.length; i++) {
      if (!serviceResults[i])
        continue;
      for (const source of serviceResults[i]) {
        if (seenUrls[source.url])
          continue;
        seenUrls[source.url] = true;
        streams.push(buildStream(watchBase, SERVICES[i], source, displayTitle));
      }
    }
    streams.sort((a, b) => qualityRank(b.quality) - qualityRank(a.quality));
    return streams.map(({ qualityDesc, ...s }) => ({ ...s, quality: qualityDesc }));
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