function getStreams(tmdbId, mediaType) {
  var PROVIDER = "Internet Archive";
  var BASE_URL = "https://archive.org";
  var TMDB_API = "https://api.themoviedb.org/3";
  var TMDB_KEY = (typeof TMDB_API_KEY !== "undefined" && TMDB_API_KEY) || "307b7b8ef035c6aa336900aef4e203bd";
  var USER_AGENT = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0 Safari/537.36";
  var HEADERS = { "User-Agent": USER_AGENT, "Accept": "application/json" };
  var IS_TV = typeof setTimeout === "undefined" && typeof TextEncoder === "undefined" && typeof crypto === "undefined";

  mediaType = String(mediaType || "").toLowerCase().trim();
  if (mediaType === "series" || mediaType === "show" || mediaType === "other") mediaType = "tv";

  function buildQuery() {
    if (mediaType !== "movie") return null;
    if (!/^\d+$/.test(String(tmdbId))) return null;
    return TMDB_API + "/movie/" + tmdbId + "?api_key=" + TMDB_KEY;
  }

  function runAll(list, fn) {
    if (!IS_TV) {
      return Promise.all(list.map(function (item) {
        return Promise.resolve().then(function () { return fn(item); }).then(null, function () { return null; });
      }));
    }
    var results = [];
    return list.reduce(function (chain, item) {
      return chain
        .then(function () { return fn(item); })
        .then(function (r) { results.push(r); }, function () { results.push(null); });
    }, Promise.resolve()).then(function () { return results; });
  }

  function fetchJson(url) {
    return Promise.resolve()
      .then(function () { return fetch(url, { headers: HEADERS }); })
      .then(function (res) { return res && res.ok ? res.json() : null; })
      .then(null, function () { return null; });
  }

  function getTmdbDetails(url) {
    return fetchJson(url).then(function (data) {
      if (!data) return null;
      return {
        title: data.title || "",
        year: (data.release_date || "").slice(0, 4)
      };
    });
  }

  function searchArchive(title, year) {
    var q = "title:(" + title + ") AND mediatype:movies";
    if (year) {
      var y = parseInt(year, 10);
      if (!isNaN(y)) q += " AND year:[" + (y - 1) + " TO " + (y + 1) + "]";
    }
    var url = BASE_URL + "/advancedsearch.php?q=" + encodeURIComponent(q) + "&fl[]=identifier&fl[]=title&sort[]=downloads+desc&rows=3&output=json";
    return fetchJson(url).then(function (data) {
      return data && data.response && data.response.docs ? data.response.docs : [];
    });
  }

  function getMetadata(doc) {
    var url = BASE_URL + "/metadata/" + encodeURIComponent(doc.identifier);
    if (!IS_TV) return fetchJson(url);
    return fetchJson(url + "/files?count=1000").then(function (data) {
      return data ? { files: data.result, metadata: { title: doc.title } } : null;
    });
  }

  function qualityOf(name) {
    var n = (name || "").toLowerCase();
    if (/2160|4k|uhd/.test(n)) return "2160p";
    if (/1080/.test(n)) return "1080p";
    if (/720/.test(n)) return "720p";
    if (/480/.test(n)) return "480p";
    if (/360/.test(n)) return "360p";
    return "Auto";
  }

  function serveUrl(identifier, fileName) {
    var parts = fileName.split("/").map(function (p) { return encodeURIComponent(p); });
    return BASE_URL + "/serve/" + encodeURIComponent(identifier) + "/" + parts.join("/");
  }

  function toStream(identifier, itemTitle, file) {
    var label = PROVIDER + " \u2022 " + itemTitle;
    return {
      name: label,
      title: label,
      url: serveUrl(identifier, file.name),
      quality: qualityOf(file.name),
      headers: { "User-Agent": USER_AGENT, "Referer": BASE_URL + "/details/" + identifier }
    };
  }

  function streamsForIdentifier(doc) {
    var identifier = doc.identifier;
    return getMetadata(doc).then(function (d) {
      if (!d) return [];
      var mp4s = (d.files || [])
        .filter(function (f) { return /\.mp4$/i.test(f.name || ""); })
        .map(function (f) { return { name: f.name, size: parseInt(f.size || "0", 10) || 0 }; });
      var big = mp4s.filter(function (f) { return f.size >= 50 * 1024 * 1024; });
      var pool = (big.length ? big : mp4s)
        .sort(function (a, b) { return b.size - a.size; })
        .slice(0, 3);
      var itemTitle = (d.metadata || {}).title || identifier;
      return pool.map(function (f) { return toStream(identifier, itemTitle, f); });
    });
  }

  function gather(replies) {
    var seen = Object.create(null);
    var out = [];
    var i;
    var j;
    for (i = 0; i < replies.length; i++) {
      for (j = 0; j < (replies[i] || []).length; j++) {
        var s = replies[i][j];
        if (!s.url || seen[s.url]) continue;
        seen[s.url] = true;
        out.push(s);
      }
    }
    return out;
  }

  var query = buildQuery();
  if (!query) return Promise.resolve([]);

  return getTmdbDetails(query)
    .then(function (details) {
      if (!details || !details.title) return [];
      return searchArchive(details.title, details.year).then(function (docs) {
        if (!docs.length) return [];
        return runAll(docs.slice(0, 3), streamsForIdentifier).then(gather);
      });
    })
    .then(null, function () { return []; });
}

module.exports = { getStreams: getStreams };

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