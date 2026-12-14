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

const clean = (str) => (str || '').toLowerCase().replace(/[^a-z0-9]/g, '');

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
  const providersDir = path.join(__dirname, 'providers');
  fs.rmSync(providersDir, { recursive: true, force: true });
  fs.mkdirSync(providersDir, { recursive: true });

  const seenIds = new Set();
  const seenFiles = new Set();
  const seenNames = new Set();
  const finalProviders = [];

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
        const normId = clean(rawId);
        const baseFile = path.basename((item.filename || '').toLowerCase().trim());
        const normName = clean(item.name);

        if (!rawId || !baseFile) continue;
        if (SKIP_IDS.includes(rawId)) continue;
        if (item.category && SKIP_CATEGORIES.includes(item.category.toLowerCase())) continue;

        if (seenIds.has(normId) || seenFiles.has(baseFile) || seenNames.has(normName)) {
          console.log('  [DUP] Skipped ' + item.name + ' (' + baseFile + ')');
          continue;
        }

        const jsUrl = item.filename.startsWith('http')
          ? item.filename
          : baseUrl + '/' + item.filename.replace(/^\.\//, '');

        try {
          const jsRes = await fetch(jsUrl);
          if (!jsRes.ok) continue;
          const jsCode = await jsRes.text();
          const localFile = 'providers/' + baseFile;
          fs.writeFileSync(path.join(__dirname, localFile), jsCode + CLEAN_STYLE_WRAPPER);

          seenIds.add(normId);
          seenFiles.add(baseFile);
          if (normName) seenNames.add(normName);

          finalProviders.push({
            ...item,
            id: rawId,
            filename: localFile,
            enabled: true
          });
          console.log('  [OK] Added ' + item.name + ' (' + baseFile + ')');
        } catch (e) {}
      }
    } catch (err) {
      console.log('Failed to load repo: ' + err.message);
    }
  }

  const manifest = {
    manifestVersion: 1,
    name: 'My Custom Nuvio Repo',
    version: '1.2.0',
    description: 'Personal deduplicated Nuvio plugin repo',
    providers: finalProviders,
    scrapers: finalProviders
  };

  fs.writeFileSync(path.join(__dirname, 'manifest.json'), JSON.stringify(manifest, null, 2));
  console.log('\nDone! Restored ' + finalProviders.length + ' unique scrapers (without torrentio).');
}

run();
