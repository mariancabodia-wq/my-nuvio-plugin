function getStreams(tmdbId, mediaType, season, episode) {
    var API_BASE = 'https://api.purstream.vc/api/v1';
    var TMDB_API = "https://api.themoviedb.org/3";
    var TMDB_KEY = (typeof TMDB_API_KEY !== "undefined" && TMDB_API_KEY) || "307b7b8ef035c6aa336900aef4e203bd";
    var IS_TV = typeof setTimeout === "undefined" && typeof TextEncoder === "undefined" && typeof crypto === "undefined";
    var QUALITY_RANK = { '4K': 4, '1080p': 3, '720p': 2 };
    var HEADERS = {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36',
        'Referer': 'https://purstream.sh/'
    };

    mediaType = String(mediaType || '').toLowerCase().trim();
    if (mediaType === 'series' || mediaType === 'show' || mediaType === 'other') mediaType = 'tv';

    function buildQuery(id, type, seasonNumber, episodeNumber) {
        var isTv = type === 'tv';
        if (type !== 'movie' && type !== 'tv') return null;
        if (!/^\d+$/.test(String(id))) return null;
        if (isTv && (seasonNumber == null || episodeNumber == null)) return null;
        return { id: id, isTv: isTv, season: seasonNumber, episode: episodeNumber };
    }

    function getSortTag(rank) {
        var bin = Math.max(0, 4 - rank).toString(2);
        var out = '';
        var i;
        while (bin.length < 20) bin = '0' + bin;
        for (i = 0; i < bin.length; i++) out += bin.charAt(i) === '1' ? '\uFEFF' : '\u200B';
        return out;
    }

    function parseQuality(n) {
        var up = (n || '').toUpperCase();
        if (up.indexOf('4K') !== -1) return '4K';
        if (up.indexOf('1080') !== -1) return '1080p';
        if (up.indexOf('720') !== -1) return '720p';
        return '1080p';
    }

    function fetchJson(url, headers) {
        return Promise.resolve().then(function () {
            return headers ? fetch(url, { headers: headers }) : fetch(url);
        }).then(function (res) {
            return res && res.ok ? res.json() : null;
        }).then(null, function () {
            return null;
        });
    }

    function getEnglishTitle(id, isTv) {
        var url = TMDB_API + '/' + (isTv ? 'tv' : 'movie') + '/' + id + '?api_key=' + TMDB_KEY + '&language=en-US';
        return fetchJson(url, null).then(function (data) {
            return data ? data.title || data.name || '' : '';
        });
    }

    function findIdByTitle(title, preferType) {
        return fetchJson(API_BASE + '/search-bar/search/' + encodeURIComponent(title), HEADERS).then(function (data) {
            var movies = data && data.data && data.data.items && data.data.items.movies;
            var items = (movies && movies.items) || [];
            var i;
            if (!items.length) return null;
            for (i = 0; i < items.length; i++) {
                if (items[i].type === preferType) return items[i];
            }
            return items[0];
        });
    }

    function fetchMovieSources(id) {
        return fetchJson(API_BASE + '/media/' + id + '/sheet', HEADERS).then(function (data) {
            if (!data || !data.data || !data.data.items) return null;
            return data.data.items.urls || [];
        });
    }

    function fetchEpisodeSources(id, seasonNumber, episodeNumber) {
        var url = API_BASE + '/stream/' + id + '/episode?season=' + seasonNumber + '&episode=' + episodeNumber;
        return fetchJson(url, HEADERS).then(function (data) {
            if (!data || !data.data || !data.data.items) return null;
            return data.data.items.sources || [];
        });
    }

    function toStream(url, rawQuality) {
        var quality = parseQuality(rawQuality);
        var label = (IS_TV && mediaType === 'tv' ? '' : getSortTag(QUALITY_RANK[quality] || 1)) + 'Purstream \u2022 French \u2022 English';
        return { name: label, title: label, url: url, quality: quality, headers: HEADERS };
    }

    function normalizeMovieSources(urls) {
        return urls.filter(function (u) {
            return u.url && (u.url.match(/\.m3u8/i) || u.url.match(/\.mp4/i));
        }).map(function (u) {
            return toStream(u.url, u.name);
        });
    }

    function normalizeEpisodeSources(sources) {
        return sources.map(function (s) {
            return toStream(s.stream_url, s.source_name);
        });
    }

    function unique(streams) {
        var seen = Object.create(null);
        var out = [];
        var i;
        for (i = 0; i < streams.length; i++) {
            if (typeof streams[i].url !== 'string' || !/^https?:/i.test(streams[i].url) || seen[streams[i].url] === true) continue;
            seen[streams[i].url] = true;
            out.push(streams[i]);
        }
        return out;
    }

    function sortStreams(streams) {
        return streams.map(function (s, index) {
            return { s: s, index: index, rank: QUALITY_RANK[s.quality] || 1 };
        }).sort(function (a, b) {
            return (b.rank - a.rank) || (a.index - b.index);
        }).map(function (e) {
            return e.s;
        });
    }

    var query = buildQuery(tmdbId, mediaType, season, episode);
    if (!query) return Promise.resolve([]);

    return getEnglishTitle(query.id, query.isTv).then(function (title) {
        if (!title) return null;
        return findIdByTitle(title, query.isTv ? 'tv' : 'movie');
    }).then(function (match) {
        if (!match) return null;
        return query.isTv ? fetchEpisodeSources(match.id, query.season, query.episode) : fetchMovieSources(match.id);
    }).then(function (sources) {
        if (!sources) return [];
        return sortStreams(unique(query.isTv ? normalizeEpisodeSources(sources) : normalizeMovieSources(sources)));
    }).then(null, function () {
        return [];
    });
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