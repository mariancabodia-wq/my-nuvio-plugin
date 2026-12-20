(function () {
  "use strict";

  var BASES = ["https://api2.wing.st", "https://api.wing.st"];
  var SERVERS = ["Light", "Lisbon", "Polaris", "Nebula", "Sirius"];
  var KEY_ID = 2;
  var VER = 2;
  var GATE_PUB_HEX = "045c88a0ae33c683a4872590b04b22f4774a4fe1c6ecf74785c74a919a71207ca94f9e6b5a7854c3aa3b44ee46bc444fea694b9f23bcd80f864ecbef48c1ef6e14";
  var UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/137.0.0.0 Safari/537.36";
  var PLAY_HEADERS = {
    "Origin": "https://cinejoy.pk",
    "Referer": "https://cinejoy.pk/",
    "User-Agent": UA
  };
  var API_HEADERS = {
    "Accept": "*/*",
    "Origin": "https://cinejoy.pk",
    "Referer": "https://cinejoy.pk/",
    "Content-Type": "text/plain;charset=UTF-8",
    "User-Agent": UA
  };

  function hexToBytes(hex) {
    var out = new Uint8Array(hex.length / 2);
    for (var i = 0; i < out.length; i++) out[i] = parseInt(hex.substr(i * 2, 2), 16);
    return out;
  }

  function concatBytes(arr) {
    var total = 0, i;
    for (i = 0; i < arr.length; i++) total += arr[i].length;
    var out = new Uint8Array(total), off = 0;
    for (i = 0; i < arr.length; i++) { out.set(arr[i], off); off += arr[i].length; }
    return out;
  }

  function utf8Encode(str) {
    var out = [];
    for (var i = 0; i < str.length; i++) {
      var c = str.charCodeAt(i);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
      else if (c >= 0xd800 && c <= 0xdbff && i + 1 < str.length) {
        var c2 = str.charCodeAt(++i);
        var cp = 0x10000 + (((c & 0x3ff) << 10) | (c2 & 0x3ff));
        out.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 0x3f), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
      } else out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
    }
    return new Uint8Array(out);
  }

  function utf8Decode(bytes) {
    var out = "", i = 0;
    while (i < bytes.length) {
      var b = bytes[i++];
      if (b < 0x80) out += String.fromCharCode(b);
      else if ((b & 0xe0) === 0xc0) out += String.fromCharCode(((b & 0x1f) << 6) | (bytes[i++] & 0x3f));
      else if ((b & 0xf0) === 0xe0) {
        var b2 = bytes[i++], b3 = bytes[i++];
        out += String.fromCharCode(((b & 0x0f) << 12) | ((b2 & 0x3f) << 6) | (b3 & 0x3f));
      } else {
        var x2 = bytes[i++], x3 = bytes[i++], x4 = bytes[i++];
        var cp = (((b & 0x07) << 18) | ((x2 & 0x3f) << 12) | ((x3 & 0x3f) << 6) | (x4 & 0x3f)) - 0x10000;
        out += String.fromCharCode(0xd800 + (cp >> 10), 0xdc00 + (cp & 0x3ff));
      }
    }
    return out;
  }

  // SHA-256 (constants derived from primes)
  var SHA_H = [], SHA_K = [];
  (function () {
    function f32(x) { return Math.floor((x - Math.floor(x)) * 4294967296) >>> 0; }
    var n = 2;
    while (SHA_K.length < 64) {
      var p = true;
      for (var d = 2; d * d <= n; d++) if (n % d === 0) { p = false; break; }
      if (p) {
        if (SHA_H.length < 8) SHA_H.push(f32(Math.sqrt(n)));
        SHA_K.push(f32(Math.cbrt(n)));
      }
      n++;
    }
  })();

  function sha256(msg) {
    var len = msg.length;
    var padLen = ((len + 9 + 63) >> 6) << 6;
    var buf = new Uint8Array(padLen);
    buf.set(msg);
    buf[len] = 0x80;
    var bits = len * 8;
    var dv = new DataView(buf.buffer);
    dv.setUint32(padLen - 8, Math.floor(bits / 4294967296), false);
    dv.setUint32(padLen - 4, bits >>> 0, false);

    var h = SHA_H.slice(), w = new Uint32Array(64);
    for (var off = 0; off < padLen; off += 64) {
      var i;
      for (i = 0; i < 16; i++) w[i] = dv.getUint32(off + i * 4, false);
      for (i = 16; i < 64; i++) {
        var x = w[i - 15], y = w[i - 2];
        var s0 = ((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3);
        var s1 = ((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
      }
      var a = h[0], b = h[1], c = h[2], d = h[3], e = h[4], f = h[5], g = h[6], hh = h[7];
      for (i = 0; i < 64; i++) {
        var S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
        var ch = (e & f) ^ (~e & g);
        var t1 = (hh + S1 + ch + SHA_K[i] + w[i]) >>> 0;
        var S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
        var maj = (a & b) ^ (a & c) ^ (b & c);
        var t2 = (S0 + maj) >>> 0;
        hh = g; g = f; f = e; e = (d + t1) >>> 0;
        d = c; c = b; b = a; a = (t1 + t2) >>> 0;
      }
      h[0] = (h[0] + a) >>> 0; h[1] = (h[1] + b) >>> 0; h[2] = (h[2] + c) >>> 0; h[3] = (h[3] + d) >>> 0;
      h[4] = (h[4] + e) >>> 0; h[5] = (h[5] + f) >>> 0; h[6] = (h[6] + g) >>> 0; h[7] = (h[7] + hh) >>> 0;
    }
    var out = new Uint8Array(32), odv = new DataView(out.buffer);
    for (var j = 0; j < 8; j++) odv.setUint32(j * 4, h[j], false);
    return out;
  }

  function hmacSha256(key, msg) {
    var k = key.length > 64 ? sha256(key) : key;
    var ipad = new Uint8Array(64), opad = new Uint8Array(64);
    for (var i = 0; i < 64; i++) {
      var kb = i < k.length ? k[i] : 0;
      ipad[i] = kb ^ 0x36;
      opad[i] = kb ^ 0x5c;
    }
    return sha256(concatBytes([opad, sha256(concatBytes([ipad, msg]))]));
  }

  function hkdfSha256(salt, ikm, info, length) {
    var prk = hmacSha256(salt, ikm);
    var out = new Uint8Array(length), prev = new Uint8Array(0), off = 0, ctr = 1;
    while (off < length) {
      prev = hmacSha256(prk, concatBytes([prev, info, new Uint8Array([ctr++])]));
      var take = Math.min(prev.length, length - off);
      out.set(prev.subarray(0, take), off);
      off += take;
    }
    return out;
  }

  // AES-256 + GCM
  var SBOX = new Uint8Array(256);
  (function () {
    function gmul(a, b) {
      var r = 0;
      for (var i = 0; i < 8; i++) {
        if (b & 1) r ^= a;
        var hi = a & 0x80;
        a = (a << 1) & 0xff;
        if (hi) a ^= 0x1b;
        b >>= 1;
      }
      return r;
    }
    function ginv(a) {
      if (a === 0) return 0;
      var r = 1, b = a, e = 254;
      while (e > 0) {
        if (e & 1) r = gmul(r, b);
        b = gmul(b, b);
        e >>= 1;
      }
      return r;
    }
    for (var i = 0; i < 256; i++) {
      var x = ginv(i);
      var rot = function (n) { return ((x << n) | (x >>> (8 - n))) & 0xff; };
      SBOX[i] = (x ^ rot(1) ^ rot(2) ^ rot(3) ^ rot(4) ^ 0x63) & 0xff;
    }
  })();

  function xtime(a) { return ((a << 1) ^ ((a & 0x80) ? 0x1b : 0)) & 0xff; }

  function aes256Expand(key) {
    var w = new Uint8Array(240), rcon = 1;
    w.set(key);
    for (var i = 8; i < 60; i++) {
      var t0 = w[(i - 1) * 4], t1 = w[(i - 1) * 4 + 1], t2 = w[(i - 1) * 4 + 2], t3 = w[(i - 1) * 4 + 3];
      if (i % 8 === 0) {
        var tmp = t0;
        t0 = SBOX[t1] ^ rcon; t1 = SBOX[t2]; t2 = SBOX[t3]; t3 = SBOX[tmp];
        rcon = xtime(rcon);
      } else if (i % 8 === 4) {
        t0 = SBOX[t0]; t1 = SBOX[t1]; t2 = SBOX[t2]; t3 = SBOX[t3];
      }
      w[i * 4]     = w[(i - 8) * 4]     ^ t0;
      w[i * 4 + 1] = w[(i - 8) * 4 + 1] ^ t1;
      w[i * 4 + 2] = w[(i - 8) * 4 + 2] ^ t2;
      w[i * 4 + 3] = w[(i - 8) * 4 + 3] ^ t3;
    }
    return w;
  }

  function aes256Block(rk, input) {
    var s = new Uint8Array(16), i;
    for (i = 0; i < 16; i++) s[i] = input[i] ^ rk[i];
    for (var r = 1; r <= 14; r++) {
      for (i = 0; i < 16; i++) s[i] = SBOX[s[i]];
      var t;
      t = s[1]; s[1] = s[5]; s[5] = s[9]; s[9] = s[13]; s[13] = t;
      t = s[2]; s[2] = s[10]; s[10] = t; t = s[6]; s[6] = s[14]; s[14] = t;
      t = s[15]; s[15] = s[11]; s[11] = s[7]; s[7] = s[3]; s[3] = t;
      if (r < 14) {
        for (var c = 0; c < 16; c += 4) {
          var a0 = s[c], a1 = s[c + 1], a2 = s[c + 2], a3 = s[c + 3];
          var xr = a0 ^ a1 ^ a2 ^ a3;
          s[c]     ^= xr ^ xtime(a0 ^ a1);
          s[c + 1] ^= xr ^ xtime(a1 ^ a2);
          s[c + 2] ^= xr ^ xtime(a2 ^ a3);
          s[c + 3] ^= xr ^ xtime(a3 ^ a0);
        }
      }
      var ro = r * 16;
      for (i = 0; i < 16; i++) s[i] ^= rk[ro + i];
    }
    return s;
  }

  var GCM_R = 0xe1000000000000000000000000000000n;
  function bytesToBig(b) {
    var x = 0n;
    for (var i = 0; i < b.length; i++) x = (x << 8n) | BigInt(b[i]);
    return x;
  }
  function bigToBytes(x, len) {
    var out = new Uint8Array(len);
    for (var i = len - 1; i >= 0; i--) { out[i] = Number(x & 0xffn); x >>= 8n; }
    return out;
  }
  function gfMul128(x, y) {
    var z = 0n, v = y;
    for (var i = 127; i >= 0; i--) {
      if ((x >> BigInt(i)) & 1n) z ^= v;
      v = (v & 1n) ? ((v >> 1n) ^ GCM_R) : (v >> 1n);
    }
    return z;
  }
  function ghash(hBig, aad, ct) {
    var y = 0n;
    var feed = function (data) {
      for (var off = 0; off < data.length; off += 16) {
        var blk = 0n;
        for (var i = 0; i < 16; i++) blk = (blk << 8n) | BigInt(off + i < data.length ? data[off + i] : 0);
        y = gfMul128(y ^ blk, hBig);
      }
    };
    feed(aad);
    feed(ct);
    var lens = (BigInt(aad.length) * 8n << 64n) | (BigInt(ct.length) * 8n);
    return bigToBytes(gfMul128(y ^ lens, hBig), 16);
  }
  function gcmCtr(rk, iv12, input) {
    var out = new Uint8Array(input.length), ctr = new Uint8Array(16);
    ctr.set(iv12);
    var dv = new DataView(ctr.buffer), c = 2;
    for (var off = 0; off < input.length; off += 16) {
      dv.setUint32(12, c >>> 0, false);
      c++;
      var ks = aes256Block(rk, ctr);
      var end = Math.min(16, input.length - off);
      for (var i = 0; i < end; i++) out[off + i] = input[off + i] ^ ks[i];
    }
    return out;
  }
  function gcmEncrypt(key, iv12, aad, plain) {
    var rk = aes256Expand(key);
    var hBig = bytesToBig(aes256Block(rk, new Uint8Array(16)));
    var ct = gcmCtr(rk, iv12, plain);
    var j0 = new Uint8Array(16); j0.set(iv12); j0[15] = 1;
    var s = ghash(hBig, aad, ct), ej0 = aes256Block(rk, j0);
    var tag = new Uint8Array(16);
    for (var i = 0; i < 16; i++) tag[i] = s[i] ^ ej0[i];
    return concatBytes([ct, tag]);
  }
  function gcmDecrypt(key, iv12, aad, ctAndTag) {
    if (ctAndTag.length < 16) throw new Error("GCM response too short");
    var rk = aes256Expand(key);
    var hBig = bytesToBig(aes256Block(rk, new Uint8Array(16)));
    var ct = ctAndTag.subarray(0, ctAndTag.length - 16);
    var tag = ctAndTag.subarray(ctAndTag.length - 16);
    var j0 = new Uint8Array(16); j0.set(iv12); j0[15] = 1;
    var s = ghash(hBig, aad, ct), ej0 = aes256Block(rk, j0);
    var diff = 0;
    for (var i = 0; i < 16; i++) diff |= (s[i] ^ ej0[i]) ^ tag[i];
    if (diff !== 0) throw new Error("GCM auth failed");
    return gcmCtr(rk, iv12, ct);
  }

  // NIST P-256 ECDH (Jacobian coords, a = p - 3)
  var P256_P = (1n << 256n) - (1n << 224n) + (1n << 192n) + (1n << 96n) - 1n;
  var P256_N = 0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551n;
  var P256_GX = 0x6b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c296n;
  var P256_GY = 0x4fe342e2fe1a7f9b8ee7eb4a7c0f9e162bce33576b315ececbb6406837bf51f5n;
  var GATE_PUB = hexToBytes(GATE_PUB_HEX);
  var GATE_X = bytesToBig(GATE_PUB.subarray(1, 33));
  var GATE_Y = bytesToBig(GATE_PUB.subarray(33, 65));

  function mod(a) { var r = a % P256_P; return r < 0n ? r + P256_P : r; }
  function modInv(a) {
    var t = 0n, nt = 1n, r = P256_P, nr = mod(a);
    while (nr !== 0n) {
      var q = r / nr;
      var tt = t - q * nt; t = nt; nt = tt;
      var tr = r - q * nr; r = nr; nr = tr;
    }
    return t < 0n ? t + P256_P : t;
  }
  function ptDouble(p) {
    if (!p) return null;
    var X = p[0], Y = p[1], Z = p[2];
    if (Y === 0n || Z === 0n) return null;
    var Z2 = mod(Z * Z), Y2 = mod(Y * Y);
    var S = mod(4n * X * Y2);
    var M = mod(3n * mod(X - Z2) * mod(X + Z2));
    var X3 = mod(M * M - 2n * S);
    var Y3 = mod(M * (S - X3) - 8n * mod(Y2 * Y2));
    var Z3 = mod(2n * Y * Z);
    return [X3, Y3, Z3];
  }
  function ptAdd(p1, p2) {
    if (!p1) return p2;
    if (!p2) return p1;
    var X1 = p1[0], Y1 = p1[1], Z1 = p1[2];
    var X2 = p2[0], Y2 = p2[1], Z2 = p2[2];
    var Z1Z1 = mod(Z1 * Z1), Z2Z2 = mod(Z2 * Z2);
    var U1 = mod(X1 * Z2Z2), U2 = mod(X2 * Z1Z1);
    var S1 = mod(Y1 * mod(Z2 * Z2Z2)), S2 = mod(Y2 * mod(Z1 * Z1Z1));
    if (U1 === U2) return S1 === S2 ? ptDouble(p1) : null;
    var H = mod(U2 - U1), H2 = mod(H * H), H3 = mod(H * H2);
    var R = mod(S2 - S1), V = mod(U1 * H2);
    var X3 = mod(R * R - H3 - 2n * V);
    var Y3 = mod(R * (V - X3) - S1 * H3);
    var Z3 = mod(Z1 * Z2 * H);
    return [X3, Y3, Z3];
  }
  function ptMul(k, ax, ay) {
    var res = null, add = [ax, ay, 1n], d = k;
    while (d > 0n) {
      if (d & 1n) res = ptAdd(res, add);
      add = ptDouble(add);
      d >>= 1n;
    }
    var zi = modInv(res[2]), zi2 = mod(zi * zi), zi3 = mod(zi2 * zi);
    return [mod(res[0] * zi2), mod(res[1] * zi3)];
  }

  var _rngCtr = 0;
  function randBytes(len) {
    var out = new Uint8Array(len);
    var g = typeof globalThis !== "undefined" ? globalThis : null;
    var c = (g && g.crypto) || (typeof crypto !== "undefined" ? crypto : null);
    if (c && typeof c.getRandomValues === "function") {
      c.getRandomValues(out);
      return out;
    }
    var pool = new Uint8Array(0);
    while (pool.length < len) {
      _rngCtr++;
      pool = concatBytes([pool, sha256(utf8Encode(Date.now() + ":" + Math.random() + ":" + Math.random() + ":" + _rngCtr))]);
    }
    out.set(pool.subarray(0, len));
    return out;
  }

  var PREFIX = utf8Encode("lumen-gate-v2");
  var C2S_INFO = utf8Encode("lumen-gate-v2|c2s");
  var S2C_INFO = utf8Encode("lumen-gate-v2|s2c");

  function sealRequest(path, payload) {
    var priv = (bytesToBig(randBytes(32)) % (P256_N - 1n)) + 1n;
    var ep = ptMul(priv, P256_GX, P256_GY);
    var ephPub = concatBytes([new Uint8Array([4]), bigToBytes(ep[0], 32), bigToBytes(ep[1], 32)]);
    var sp = ptMul(priv, GATE_X, GATE_Y);
    var shared = bigToBytes(sp[0], 32);
    var c2s = hkdfSha256(ephPub, shared, C2S_INFO, 32);
    var s2c = hkdfSha256(ephPub, shared, S2C_INFO, 32);
    var iv = randBytes(12);
    var reqAad = concatBytes([PREFIX, new Uint8Array([0, 1, KEY_ID]), ephPub]);
    var plain = utf8Encode(JSON.stringify({ path: path, payload: payload }));
    var ct = gcmEncrypt(c2s, iv, reqAad, plain);
    return {
      body: concatBytes([new Uint8Array([VER, KEY_ID]), ephPub, iv, ct]),
      s2c: s2c,
      ephPub: ephPub
    };
  }

  async function sealedPost(path, payload) {
    var s = sealRequest(path, payload);
    var lastErr = null;
    for (var i = 0; i < BASES.length; i++) {
      try {
        var r = await fetch(BASES[i] + "/g", { method: "POST", headers: API_HEADERS, body: s.body });
        if (!r.ok) { lastErr = new Error("HTTP " + r.status); continue; }
        var raw = new Uint8Array(await r.arrayBuffer());
        if (raw.length < 28) { lastErr = new Error("short body"); continue; }
        var resAad = concatBytes([PREFIX, new Uint8Array([0, 2, KEY_ID]), s.ephPub]);
        var dec = gcmDecrypt(s.s2c, raw.subarray(0, 12), resAad, raw.subarray(12));
        return JSON.parse(utf8Decode(dec));
      } catch (e) {
        lastErr = e;
      }
    }
    throw lastErr || new Error("gateway failed");
  }

  async function probePlaylist(url) {
    var r = await fetch(url, { headers: PLAY_HEADERS });
    if (!r.ok) return { ok: false, maxH: 0, hevc: false };
    var txt = await r.text();
    if (txt.indexOf("#EXTM3U") === -1) return { ok: false, maxH: 0, hevc: false };
    var maxH = 0, m;
    var reRes = /RESOLUTION=(\d+)x(\d+)/g;
    while ((m = reRes.exec(txt)) !== null) {
      var h = parseInt(m[2], 10);
      if (h > maxH) maxH = h;
    }
    var hevc = /hvc1|hev1/i.test(txt);
    return { ok: true, maxH: maxH, hevc: hevc };
  }

  function qualityRank(q) {
    if (q === "4K") return 400;
    if (q === "1080p") return 300;
    if (q === "720p") return 200;
    return 100;
  }

  async function resolveServer(server, path, payload, idx) {
    try {
      var res = await sealedPost("/" + server + path, payload);
      var st = res && res.data && res.data.stream && res.data.stream[0];
      if (!st || !st.playlist) return null;
      var info = await probePlaylist(st.playlist);
      if (!info.ok) return null;
      var q = "Auto";
      if (info.maxH >= 2160 || /2160p|4k/i.test(st.playlist)) q = "4K";
      else if (info.maxH >= 1080 || /1080p/i.test(st.playlist)) q = "1080p";
      else if (info.maxH >= 720 || /720p/i.test(st.playlist)) q = "720p";

      var subs = [];
      if (Array.isArray(st.captions)) {
        for (var i = 0; i < st.captions.length; i++) {
          var c = st.captions[i];
          if (c && c.url) subs.push({ url: c.url, lang: c.id || c.lang || c.language || c.label || "en" });
        }
      }
      var tag = q + (info.hevc ? " HEVC" : "");
      return {
        _score: qualityRank(q) + (SERVERS.length - idx),
        name: "Cinejoy · " + server + " " + q,
        title: "Cinejoy · " + server + " (" + tag + ")" + (subs.length ? " · " + subs.length + " subs" : ""),
        url: st.playlist,
        quality: q,
        headers: PLAY_HEADERS,
        subtitles: subs
      };
    } catch (e) {
      console.log("[cinejoy] " + server + " err: " + (e && e.message));
      return null;
    }
  }

  async function getStreams(tmdbId, mediaType, season, episode) {
    if (!tmdbId) return [];
    var isTv = mediaType === "tv" || mediaType === "series";
    var path = isTv ? "/series" : "/movie";
    var payload = isTv
      ? { tmdb: String(tmdbId), season: String(season), episode: String(episode) }
      : { tmdb: String(tmdbId) };

    var tasks = SERVERS.map(function (srv, idx) {
      return resolveServer(srv, path, payload, idx);
    });
    var results = (await Promise.all(tasks)).filter(Boolean);
    results.sort(function (a, b) { return b._score - a._score; });
    return results.map(function (x) { delete x._score; return x; });
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { getStreams: getStreams };
  } else {
    var g = typeof globalThis !== "undefined" ? globalThis : this;
    g.getStreams = getStreams;
  }
})();
