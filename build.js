const fs = require('fs');
const path = require('path');

const REPOS = [
  'https://raw.githubusercontent.com/SA7ANI/cb-providers/main/manifest.json',
  'https://raw.githubusercontent.com/D3adlyRocket/All-in-One-Nuvio/refs/heads/main/manifest.json',
  'https://raw.githubusercontent.com/yoruix/nuvio-providers/refs/heads/main/manifest.json',
  'https://codeberg.org/CENSORED/Nuvio-Plugin/raw/branch/main/manifest.json',
  'https://raw.githubusercontent.com/michat88/nuvio-providers/refs/heads/main/manifest.json',
  'https://raw.githubusercontent.com/PirateZoro9/asura-providers/refs/heads/main/manifest.json',
  'https://raw.githubusercontent.com/phisher98/phisher-nuvio-providers/refs/heads/main/manifest.json',
  'https://codeberg.org/api/v1/repos/eclipsia/nuvio-plugin/raw/manifest.json'
];

const SKIP_CATEGORIES = [];
const SKIP_IDS = ['dahmermovies', 'movix-vf'];

const clean = (str) => (str || '').toLowerCase().replace(/[^a-z0-9]/g, '');

async function run() {
  fs.mkdirSync(path.join(__dirname, 'providers'), { recursive: true });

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
          if (!jsRes.ok) {
            console.log('  [SKIP] Missing file for ' + rawId);
            continue;
          }
          const jsCode = await jsRes.text();
          const localFile = 'providers/' + baseFile;
          fs.writeFileSync(path.join(__dirname, localFile), jsCode);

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
        } catch (e) {
          console.log('  [ERR] Failed downloading ' + rawId);
        }
      }
    } catch (err) {
      console.log('Failed to load repo: ' + err.message);
    }
  }

  const manifest = {
    manifestVersion: 1,
    name: 'My Custom Nuvio Repo',
    version: '1.0.0',
    description: 'Personal deduplicated Nuvio plugin repo',
    providers: finalProviders,
    scrapers: finalProviders
  };

  fs.writeFileSync(path.join(__dirname, 'manifest.json'), JSON.stringify(manifest, null, 2));
  console.log('\nDone! Built manifest.json with ' + finalProviders.length + ' unique scrapers.');
}

run();
