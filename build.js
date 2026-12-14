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

const IGNORE_DOMAINS = [
  'themoviedb.org', 'tmdb.org', 'imdb.com', 'omdbapi.com', 'trakt.tv',
  'google.com', 'googleapis.com', 'gstatic.com', 'googleusercontent.com',
  'github.com', 'githubusercontent.com', 'jsdelivr.net', 'unpkg.com',
  'cloudflare.com', 'cdnjs.cloudflare.com', 'postimg.cc', 'imgur.com',
  'w3.org', 'schema.org', 'mozilla.org', 'apple.com', 'youtube.com',
  'youtu.be', 'opensubtitles.org', 'subdl.com', 'discord.com', 't.me',
  'anilist.co', 'myanimelist.net', 'jikan.moe', 'kitsu.io', 'arm.haglund.dev',
  'simkl.com', 'fanart.tv', 'strem.io', 'cinemeta-live.strem.io',
  'enc-dec.app', 'eclipsia.dpdns.org', 'pingora.fyi', 'corsproxy.io',
  'hubcloud', 'gdflix', 'vcloud', 'filepress', 'streamtape', 'dood',
  'vidhide', 'streamwish', 'mixdrop', 'megacloud', 'vidcloud', 'rabbitstream',
  'filemoon', 'voe.sx', 'mp4upload', 'lulustream', 'pixeldrain', 'gofile',
  'workers.dev', 'pages.dev', 'vercel.app', 'netlify.app', 'onrender.com'
];

const GENERIC_ROOTS = new Set([
  'api', 'cdn', 'www', 'app', 'web', 'watch', 'stream', 'streams', 'movie',
  'movies', 'video', 'videos', 'embed', 'player', 'proxy', 'worker', 'search',
  'media', 'tv', 'hd', 'free', 'online', 'site', 'live', 'play', 'dl', 'get'
]);

const clean = (str) => (str || '').toLowerCase().replace(/[^a-z0-9]/g, '');

function isIgnored(host) {
  return IGNORE_DOMAINS.some((ig) => host === ig || host.endsWith('.' + ig) || host.includes(ig));
}

function getSiteRoot(host) {
  const parts = host.split('.');
  if (parts.length < 2) return '';
  const root = parts.length >= 3 && parts[parts.length - 2].length <= 3
    ? parts[parts.length - 3]
    : parts[parts.length - 2];
  if (!root || root.length < 4 || GENERIC_ROOTS.has(root)) return '';
  return root;
}

function extractPrimaryDomains(code) {
  const hosts = new Set();
  const roots = new Set();
  const addHost = (raw) => {
    const host = raw.toLowerCase().replace(/^www\./, '');
    if (!host || host.includes('localhost') || /^\d+\.\d+\.\d+\.\d+$/.test(host)) return;
    if (isIgnored(host)) return;
    hosts.add(host);
    const root = getSiteRoot(host);
    if (root) roots.add(root);
  };
  const declRegex = /(?:base|main|site|host|domain|mirror|fallback|url|servers?)[a-z0-9_]*\s*[:=]\s*[\[\s'"\n,]*((?:['"]https?:\/\/[^'"]+['"][\s,]*)+)/gi;
  let m;
  while ((m = declRegex.exec(code)) !== null) {
    const urls = m[1].match(/https?:\/\/([a-z0-9.-]+\.[a-z]{2,})/gi) || [];
    for (const u of urls) addHost(u.replace(/^https?:\/\//i, ''));
  }
  if (hosts.size === 0) {
    const top = code.split('\n').slice(0, 40).join('\n');
    const urls = top.match(/https?:\/\/([a-z0-9.-]+\.[a-z]{2,})/gi) || [];
    for (const u of urls) {
      addHost(u.replace(/^https?:\/\//i, ''));
      if (hosts.size > 0) break;
    }
  }
  return { hosts, roots };
}
function makeCleanWrapper(providerName) {
  const safeName = (providerName || 'Stream').replace(/["'\\]/g, '').trim();
  return [
    '\n/* === AUTO CLEAN STYLE FORMATTER === */',
    '(function(){',
    '  var PNAME = "' + safeName + '";',
    '  function stripEmoji(s){ return (s||"").replace(/[\\u{1F300}-\\u{1FAFF}\\u{2600}-\\u{27BF}\\u{FE0F}]/gu, "").replace(/\\s+/g, " ").trim(); }',
    '  function cleanStream(st){',
    '    if (!st || typeof st !== "object") return st;',
    '    var raw = stripEmoji((st.name || "") + " " + (st.title || ""));',
    '    var q = st.quality || (raw.match(/(2160p|4k|1080p|720p|480p)/i) || [""])[0].toUpperCase();',
    '    if (q === "4K") q = "2160p";',
    '    var size = st.size || (raw.match(/\\d+(?:\\.\\d+)?\\s*(?:GB|MB)/i) || [""])[0];',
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
    '    st.name = [PNAME, q].filter(Boolean).join(" • ");',
    '    if (line1 || line2) st.title = [line1, line2].filter(Boolean).join("\\n");',
    '    return st;',
    '  }',
    '  try {',
    '    if (typeof module !== "undefined" && module.exports && typeof module.exports.getStreams === "function") {',
    '      var orig = module.exports.getStreams;',
    '      module.exports.getStreams = async function(){',
    '        var res = await orig.apply(this, arguments);',
    '        if (Array.isArray(res)) return res.map(cleanStream);',
    '        return res;',
    '      };',
    '    }',
    '  } catch(e) {}',
    '})();'
  ].join('\n');
}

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
        const jsUrl = item.filename.startsWith('http') ? item.filename : baseUrl + '/' + item.filename.replace(/^\.\//, '');
        try {
          const jsRes = await fetch(jsUrl);
          if (!jsRes.ok) continue;
          const jsCode = await jsRes.text();
          const { hosts, roots } = extractPrimaryDomains(jsCode);
          candidates.push({ item, rawId, normId: clean(rawId), normName: clean(item.name), baseFile, jsCode, hosts, roots, score: hosts.size * 100000 + jsCode.length });
        } catch (e) {}
      }
    } catch (err) {
      console.log('Failed to load repo: ' + err.message);
    }
  }

  const winners = [];
  for (const c of candidates) {
    let reason = '';
    const matchIdx = winners.findIndex((w) => {
      if (w.normId === c.normId || w.baseFile === c.baseFile || (w.normName && w.normName === c.normName)) { reason = 'name/id'; return true; }
      for (const h of c.hosts) { if (w.hosts.has(h)) { reason = h; return true; } }
      for (const r of c.roots) { if (w.roots.has(r)) { reason = 'site:' + r; return true; } }
      return false;
    });
    if (matchIdx === -1) {
      winners.push(c);
    } else {
      const existing = winners[matchIdx];
      const mergedHosts = new Set([...existing.hosts, ...c.hosts]);
      const mergedRoots = new Set([...existing.roots, ...c.roots]);
      if (c.score > existing.score) {
        console.log('  [MERGE] ' + existing.item.name + ' upgraded with ' + c.item.name + ' (' + reason + ')');
        winners[matchIdx] = { ...existing, jsCode: c.jsCode, hosts: mergedHosts, roots: mergedRoots, score: c.score };
      } else {
        console.log('  [DUP] Skipped ' + c.item.name + ' -> kept ' + existing.item.name + ' (' + reason + ')');
        winners[matchIdx] = { ...existing, hosts: mergedHosts, roots: mergedRoots };
      }
    }
  }

  const providersDir = path.join(__dirname, 'providers');
  fs.rmSync(providersDir, { recursive: true, force: true });
  fs.mkdirSync(providersDir, { recursive: true });
  const finalProviders = [];
  for (const w of winners) {
    const localFile = 'providers/' + w.baseFile;
    fs.writeFileSync(path.join(__dirname, localFile), w.jsCode + makeCleanWrapper(w.item.name));
    finalProviders.push({ ...w.item, id: w.rawId, filename: localFile, enabled: true });
  }
  const manifest = { manifestVersion: 1, name: 'My Custom Nuvio Repo', version: '1.4.0', description: 'Personal merged & deduplicated Nuvio plugin repo', providers: finalProviders, scrapers: finalProviders };
  fs.writeFileSync(path.join(__dirname, 'manifest.json'), JSON.stringify(manifest, null, 2));
  console.log('\nDone! Merged ' + candidates.length + ' total scrapers down to ' + finalProviders.length + ' unique scrapers.');
}

run();
