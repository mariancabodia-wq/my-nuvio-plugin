const fs = require('fs');
const path = require('path');

const REPOS = [
  'https://raw.githubusercontent.com/SA7ANI/cb-providers/main/manifest.json',
  'https://raw.githubusercontent.com/D3adlyRocket/All-in-One-Nuvio/refs/heads/main/manifest.json',
  'https://raw.githubusercontent.com/yoruix/nuvio-providers/refs/heads/main/manifest.json',
  'https://codeberg.org/CENSORED/Nuvio-Plugin/raw/branch/main/manifest.json',
  'https://raw.githubusercontent.com/michat88/nuvio-providers/refs/heads/main/manifest.json',
  'https://raw.githubusercontent.com/PirateZoro9/asura-providers/refs/heads/main/manifest.json',
  'https://codeberg.org/api/v1/repos/eclipsia/nuvio-plugin/raw/manifest.json'
];

const SKIP_CATEGORIES = [];
const SKIP_IDS = ['dahmermovies', 'movix-vf', 'torrentio'];

// Common non-scraper domains to ignore when matching duplicates
const IGNORE_DOMAINS = [
  'themoviedb.org', 'tmdb.org', 'imdb.com', 'omdbapi.com', 'trakt.tv',
  'google.com', 'googleapis.com', 'gstatic.com', 'googleusercontent.com',
  'github.com', 'githubusercontent.com', 'jsdelivr.net', 'unpkg.com',
  'cloudflare.com', 'cdnjs.cloudflare.com', 'postimg.cc', 'imgur.com',
  'w3.org', 'schema.org', 'mozilla.org', 'apple.com', 'youtube.com',
  'youtu.be', 'opensubtitles.org', 'subdl.com', 'discord.com', 't.me',
  'anilist.co', 'myanimelist.net', 'jikan.moe', 'kitsu.io', 'arm.haglund.dev',
  'simkl.com', 'fanart.tv', 'strem.io', 'cinemeta-live.strem.io'
];

const clean = (str) => (str || '').toLowerCase().replace(/[^a-z0-9]/g, '');

function extractDomains(code) {
  const found = new Set();
  const matches = code.match(/https?:\/\/([a-z0-9.-]+\.[a-z]{2,})/gi) || [];
  for (const m of matches) {
    let host = m.replace(/^https?:\/\//i, '').toLowerCase().replace(/^www\./, '');
    if (host.includes('localhost') || /^\d+\.\d+\.\d+\.\d+$/.test(host)) continue;
    const isIgnored = IGNORE_DOMAINS.some((ig) => host === ig || host.endsWith('.' + ig));
    if (!isIgnored) found.add(host);
  }
  return found;
}

// Appended to each scraper to clean up emojis and messy filenames
const CLEAN_STYLE_WRAPPER = [
  '\n/* === AUTO CLEAN STYLE FORMATTER === */',
  '(function(){',
  '  function stripEmoji(s){ return (s||"").replace(/[\\u{1F300}-\\u{1FAFF}\\u{2600}-\\u{27BF}\\u{FE0F}]/gu, "").replace(/\\s+/g, " ").trim(); }',
  '  function cleanStream(st, fallbackName){',
  '    if (!st || typeof st !== "object") return st;',
  '    var raw = stripEmoji((st.name || "") + " " + (st.title || ""));',
  '    var q = st.quality || (raw.match(/(2160p|4k|1080p|720p|480p)/i) || [""])[0].toUpperCase();',
  '    if (q === "4K") q = "2160p";',
  '    var size = st.size || (raw.match(/\\d+(?:\\.\\d+)?\\s*(?:GB|MB)/i) || [""])[0];',
  '    var src = stripEmoji(st.provider || st.name || fallbackName || "Stream").split(/[|\\n•]/)[0].trim();',
  '    if (src.length > 24) src = fallbackName || "Stream";',
  '    var tags = [];',
  '    ["WEB-DL","BluRay","HDR10","DV","SDR","HEVC","H.265","H.264","x265","x264","DDP5.1","DDP 5.1","Atmos","AAC"].forEach(function(t){',
  '      if (new RegExp(t.replace(".", "\\\\."), "i").test(raw) && tags.indexOf(t) === -1) tags.push(t);',
  '    });',
  '    var langs = [];',
  '    ["English","Hindi","Tamil","Telugu","Spanish","French","Japanese","Dual Audio","Multi"].forEach(function(l){',
  '      if (new RegExp("\\\\b" + l + "\\\\b", "i").test(raw) && langs.indexOf(l) === -1) langs.push(l);',
  '    });',
  '    var line1 = [q, langs.join(", "), size].filter(Boolean).join(" • ");',
  '    var line2 = tags.slice(0, 4).join(" • ");',
  '    st.name = [src, q].filter(Boolean).join(" • ");',
  '    if (line1 || line2) st.title = [line1, line2].filter(Boolean).join("\\n");',
  '    return st;',
  '  }',
  '  try {',
  '    if (typeof module !== "undefined" && module.exports && typeof module.exports.getStreams === "function") {',
  '      var orig = module.exports.getStreams;',
  '      module.exports.getStreams = async function(){',
  '        var res = await orig.apply(this, arguments);',
  '        if (Array.isArray(res)) return res.map(function(s){ return cleanStream(s, ""); });',
  '        return res;',
  '      };',
  '    }',
  '  } catch(e) {}',
  '})();'
].join('\n');

async function run() {
  const candidates = [];

  for (const repoUrl of REPOS) {
    console.log('\nFetching: ' + repoUrl);
    try {
      const res = await fetch(repoUrl);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      const baseUrl = repoUrl.substring(0, repoUrl.lastIndexOf('/'));
      const list = data.providers || data.scrapers || [];

      for (const item of list) {
        const rawId = (item.id || '').toLowerCase().trim();
        const baseFile = path.basename((item.filename || '').toLowerCase().trim());
        if (!rawId || !baseFile) continue;
        if (SKIP_IDS.includes(rawId)) continue;
        if (item.category && SKIP_CATEGORIES.includes(item.category.toLowerCase())) continue;

        const jsUrl = item.filename.startsWith('http')
          ? item.filename
          : baseUrl + '/' + item.filename.replace(/^\.\//, '');

        try {
          const jsRes = await fetch(jsUrl);
          if (!jsRes.ok) continue;
          const jsCode = await jsRes.text();
          const domains = extractDomains(jsCode);
          // Score: more mirror domains wins, tie-breaker is richer code
          const score = domains.size * 100000 + jsCode.length;

          candidates.push({
            item,
            rawId,
            normId: clean(rawId),
            normName: clean(item.name),
            baseFile,
            jsCode,
            domains,
            score
          });
        } catch (e) {}
      }
    } catch (err) {
      console.log('Failed to load repo: ' + err.message);
    }
  }

  // Smart deduplication: keep the highest-scoring (most complete) version
  const winners = [];

  for (const c of candidates) {
    const matchIdx = winners.findIndex((w) => {
      if (w.normId === c.normId || w.baseFile === c.baseFile || (w.normName && w.normName === c.normName)) {
        return true;
      }
      for (const d of c.domains) {
        if (w.domains.has(d)) return true;
      }
      return false;
    });

    if (matchIdx === -1) {
      winners.push(c);
    } else {
      const existing = winners[matchIdx];
      if (c.score > existing.score) {
        console.log('  [UPGRADE] Replaced ' + existing.item.name + ' (' + existing.domains.size + ' domains) with ' + c.item.name + ' (' + c.domains.size + ' domains)');
        winners[matchIdx] = c;
      } else {
        console.log('  [DUP] Skipped ' + c.item.name + ' (matched ' + existing.item.name + ')');
      }
    }
  }

  // Clean providers folder and write winners
  const providersDir = path.join(__dirname, 'providers');
  fs.rmSync(providersDir, { recursive: true, force: true });
  fs.mkdirSync(providersDir, { recursive: true });

  const finalProviders = [];
  for (const w of winners) {
    const localFile = 'providers/' + w.baseFile;
    fs.writeFileSync(path.join(__dirname, localFile), w.jsCode + CLEAN_STYLE_WRAPPER);
    finalProviders.push({
      ...w.item,
      id: w.rawId,
      filename: localFile,
      enabled: true
    });
  }

  const manifest = {
    manifestVersion: 1,
    name: 'My Custom Nuvio Repo',
    version: '1.1.0',
    description: 'Personal auto-deduplicated Nuvio plugin repo',
    providers: finalProviders,
    scrapers: finalProviders
  };

  fs.writeFileSync(path.join(__dirname, 'manifest.json'), JSON.stringify(manifest, null, 2));
  console.log('\nDone! Reduced ' + candidates.length + ' total scrapers down to ' + finalProviders.length + ' unique scrapers.');
}

run();
