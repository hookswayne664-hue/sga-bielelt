/**
 * ШГА Биелэлт — SOS мэдэгдэл дамжуулагч (Google Apps Script, вэб апп).
 * Шийдвэр гүйцэтгэгч SOS дарахад ахлахын зөвшөөрсөн утас, компьютерт мэдэгдэл хүргэнэ (Web Push, апп хаалттай үед ч очно).
 *
 * Нэг удаагийн суулгалт: шинэ төсөл → энэ файлыг бүтнээр нь хуулж тавих → «setup»-ыг Run (зөвшөөрөл өгөх) →
 *   Deploy → New deployment → Web app → Execute as: Me, Who has access: Anyone → гарсан хаягийг index.html-ийн PUSH_U-д бичнэ.
 * Түлхүүрийг энэ скрипт өөрөө үүсгэж, зөвхөн өөрийн Script Properties-д хадгална. Түлхүүрийг солих, устгах хэрэггүй:
 *   солигдвол бүх ахлах мэдэгдлээ дахин зөвшөөрөх шаардлагатай болно.
 * Юу ч хадгалахгүй, жагсаалт гаргахгүй. Агуулгыг хүсэлтээс биш, илгээгчийн өөрийнх нь эрхээр сангаас уншина.
 */
var DB = 'https://shga-bilelt-default-rtdb.firebaseio.com';
var SITE = 'https://hookswayne664-hue.github.io/sga-bielelt/';
var HOSTS = /^https:\/\/(fcm\.googleapis\.com|jmt17\.google\.com|[a-z0-9.-]+\.push\.apple\.com|[a-z0-9.-]+\.push\.services\.mozilla\.com|[a-z0-9.-]+\.notify\.windows\.com)\//;

function setup() { UrlFetchApp.fetch(SITE, { muteHttpExceptions: true }); Logger.log('Бэлэн: ' + keys_().pub); }
function doGet() { return out_({ k: keys_().pub }); }
function doPost(e) {
  try {
    var q = JSON.parse(e.postData.contents);
    return out_(q.a === 'test' ? test_(q) : sos_(q));
  } catch (x) { return out_({ ok: -1, e: String(x && x.message || x).slice(0, 80) }); }
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

// ---------- SOS: бичлэгийг илгээгчийн эрхээр сангаас уншиж, түүний ахлахын төхөөрөмжүүд рүү явуулна ----------
function sos_(q) {
  var u = String(q.u || ''), no = String(q.no || ''), d = String(q.d || '');
  if (!/^[^\/.#$\[\]?&\s]{2,20}$/.test(u) || !/^[0-9]{1,5}$/.test(no) || !/^20\d\d-\d\d-\d\d$/.test(d)) throw new Error('bad');
  var r = read_(['daily', u, d, no, 'sos'], q.t);
  if (!r || !r.ts || Math.abs(Date.now() - r.ts) > 864e5) throw new Error('nosos');
  var subs = read_(['config', 'people', u, no, 'push'], q.t) || {}, L = Object.keys(subs).slice(0, 12).map(function (k) { return subs[k]; });
  var C = CacheService.getScriptCache(), key = 'n' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, u + '/' + no + '/' + r.ts, Utilities.Charset.UTF_8)).slice(0, 30);
  var was = JSON.parse(C.get(key) || 'null') || { n: 0, l: -1 }, lt = r.lat ? +(r.lt || r.ts) : 0;
  if (was.n && was.l === lt) return { ok: was.ok, same: 1 };       // яг энэ мэдээг аль хэдийн явуулсан
  if (was.n >= 60) return { ok: was.ok, lim: 1 };
  var m = { k: 'sos', no: no, name: String(r.name || '').slice(0, 60), ts: +r.ts };
  if (r.lat) { m.lat = +r.lat; m.lng = +r.lng; m.acc = +r.acc || 0; m.lt = lt; m.ad = place_(m.lat, m.lng); }
  m.q = was.n && was.l > 0 ? 1 : 0;                               // байршил нэгэнт очсон бол шинэчлэлтийг дуугүй явуулна
  var x = send_(L, m, key);
  C.put(key, JSON.stringify({ n: was.n + 1, l: x.ok || !L.length ? lt : was.l, ok: x.ok }), 21600);
  return x;
}
// ---------- Турших: нэвтэрсэн хүн зөвхөн өөрийн төхөөрөмж рүү, зөвхөн жишээ бичвэр ----------
function test_(q) {
  var uid = String(JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(pad_(String(q.t).split('.')[1]))).getDataAsString()).user_id || '');
  if (!/^[A-Za-z0-9_-]{2,128}$/.test(uid) || !read_(['config', 'accounts', uid, 'role'], q.t)) throw new Error('auth');
  var C = CacheService.getScriptCache(), n = +(C.get('t' + uid) || 0);
  if (n >= 20) throw new Error('lim');
  C.put('t' + uid, String(n + 1), 600);
  var t = Date.now();
  return send_([q.s], { k: 'test', no: '000', name: 'Жишээ', ts: t, lat: 47.918873, lng: 106.917701, acc: 15, lt: t, ad: place_(47.918873, 106.917701), q: 0 }, 'test');
}
function read_(p, t) {
  var x = UrlFetchApp.fetch(DB + '/' + p.map(encodeURIComponent).join('/') + '.json?auth=' + encodeURIComponent(String(t || '')), { muteHttpExceptions: true });
  if (x.getResponseCode() !== 200) throw new Error(x.getResponseCode() < 500 ? 'auth' : 'db');
  return JSON.parse(x.getContentText() || 'null');
}
function place_(lat, lng) { // хаягийн нэр олдвол нэмнэ, олдохгүй бол зөвхөн цэг
  try {
    var R = (Maps.newGeocoder().setLanguage('mn').reverseGeocode(lat, lng).results || []).filter(function (r) { return (r.types || []).indexOf('plus_code') < 0; });
    return R.length ? String(R[0].formatted_address || '').replace(/^[23456789CFGHJMPQRVWX]{4,8}\+[23456789CFGHJMPQRVWX]{2,3},?\s*/, '').slice(0, 120) : '';
  } catch (e) { return ''; }
}

// ---------- Web Push (RFC 8291 шифрлэлт, RFC 8292 гарын үсэг) ----------
function send_(L, m, topic) {
  var K = keys_(), body = utf_(JSON.stringify(m)), T = {}, rq = [];
  L.forEach(function (s) {
    if (!s || !HOSTS.test(String(s.e))) return;
    try {
      var o = /^https:\/\/[^\/]+/.exec(s.e)[0];
      if (!T[o]) T[o] = jwt_(o, K);
      rq.push({ url: s.e, method: 'post', contentType: 'application/octet-stream', payload: sg_(enc_(body, b64d_(s.p), b64d_(s.a))), muteHttpExceptions: true,
        headers: { TTL: '86400', Urgency: 'high', Topic: topic, 'Content-Encoding': 'aes128gcm', Authorization: 'vapid t=' + T[o] + ', k=' + K.pub } });
    } catch (e) {}
  });
  if (!rq.length) return { ok: 0, n: L.length };
  var R; try { R = UrlFetchApp.fetchAll(rq); } catch (e) { R = rq.map(function (x) { try { return UrlFetchApp.fetch(x.url, x); } catch (e2) { return null; } }); }
  var c = R.map(function (x) { return x ? x.getResponseCode() : 0; }), ok = c.filter(function (x) { return x >= 200 && x < 300; }).length;
  if (!ok && c.some(function (x) { return !x || x >= 500 || x === 429; })) throw new Error('push ' + c.join());
  return { ok: ok, n: L.length, c: c };
}
function keys_() {
  var P = PropertiesService.getScriptProperties(), d = P.getProperty('VAPID_D'), p = P.getProperty('VAPID_PUB');
  if (d && p) return { d: d, pub: p };
  var l = LockService.getScriptLock(); l.waitLock(20000);
  try {
    d = P.getProperty('VAPID_D'); p = P.getProperty('VAPID_PUB');
    if (!d || !p) { var k = pair_(); d = b64_(b32_(k.d)); p = b64_(k.pub); P.setProperties({ VAPID_D: d, VAPID_PUB: p }); }
  } finally { l.releaseLock(); }
  return { d: d, pub: p };
}
function jwt_(aud, K) {
  var h = b64_(utf_(JSON.stringify({ typ: 'JWT', alg: 'ES256' }))) + '.' + b64_(utf_(JSON.stringify({ aud: aud, exp: Math.floor(Date.now() / 1000) + 43200, sub: SITE })));
  return h + '.' + b64_(sign_(sha_(utf_(h)), b64d_(K.d)));
}
function enc_(msg, ua, auth, fix) { // fix: зөвхөн шалгалтад (RFC-ийн жишээ)
  var k = fix ? { d: fix.d, pub: point_(mul_(fix.d, G_)) } : pair_(), salt = fix ? fix.salt : rnd_().slice(0, 16);
  var s = b32_(mul_(k.d, un_(ua))[0]), ikm = hm_(hm_(auth, s), utf_('WebPush: info\0').concat(ua, k.pub, [1])), prk = hm_(salt, ikm);
  var cek = hm_(prk, utf_('Content-Encoding: aes128gcm\0').concat([1])).slice(0, 16), iv = hm_(prk, utf_('Content-Encoding: nonce\0').concat([1])).slice(0, 12);
  return salt.concat([0, 0, 16, 0, 65], k.pub, gcm_(cek, iv, msg.concat([2])));
}

// ---------- Тоон суурь: P-256, AES-128-GCM ----------
function H_(s) { return BigInt('0x' + s); }
var N0 = BigInt(0), N1 = BigInt(1), N2 = BigInt(2), N3 = BigInt(3), N8 = BigInt(8);
var P_ = H_('ffffffff00000001000000000000000000000000ffffffffffffffffffffffff'), O_ = H_('ffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551');
var B_ = H_('5ac635d8aa3a93e7b3ebbd55769886bc651d06b0cc53b0f63bce3c3e27d2604b');
var G_ = [H_('6b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c296'), H_('4fe342e2fe1a7f9b8ee7eb4a7c0f9e162bce33576b315ececbb6406837bf51f5')];
function md_(a, m) { a = a % m; return a < N0 ? a + m : a; }
function inv_(a, m) { var x = md_(a, m), y = m, u = N1, v = N0; while (x > N1) { var q = y / x, t = y % x; y = x; x = t; t = v - q * u; v = u; u = t; } return md_(u, m); }
function dbl_(p) { // Якобийн координат, a = -3
  if (p[2] === N0) return p;
  var d = md_(p[2] * p[2], P_), g = md_(p[1] * p[1], P_), b = md_(p[0] * g, P_), a = md_(N3 * (p[0] - d) * (p[0] + d), P_), x = md_(a * a - N8 * b, P_), z = p[1] + p[2];
  return [x, md_(a * (BigInt(4) * b - x) - N8 * g * g, P_), md_(z * z - g - d, P_)];
}
function add_(p, q) { // q — энгийн координат
  if (p[2] === N0) return [q[0], q[1], N1];
  var z = md_(p[2] * p[2], P_), h = md_(q[0] * z - p[0], P_), r = md_(q[1] * z * p[2] - p[1], P_);
  if (h === N0) return r === N0 ? dbl_(p) : [N1, N1, N0];
  var h2 = md_(h * h, P_), h3 = md_(h * h2, P_), v = md_(p[0] * h2, P_), x = md_(r * r - h3 - N2 * v, P_);
  return [x, md_(r * (v - x) - p[1] * h3, P_), md_(p[2] * h, P_)];
}
function mul_(k, p) {
  var r = [N1, N1, N0], b = k.toString(2);
  for (var i = 0; i < b.length; i++) { r = dbl_(r); if (b[i] === '1') r = add_(r, p); }
  var z = inv_(r[2], P_), z2 = md_(z * z, P_); return [md_(r[0] * z2, P_), md_(r[1] * z2 * z, P_)];
}
function un_(b) { // цэгийг задалж, муруй дээр байгааг шалгана
  if (b.length !== 65 || b[0] !== 4) throw new Error('key');
  var x = int_(b.slice(1, 33)), y = int_(b.slice(33));
  if (x >= P_ || y >= P_ || md_(y * y - x * x * x + N3 * x - B_, P_) !== N0) throw new Error('key');
  return [x, y];
}
function point_(p) { return [4].concat(b32_(p[0]), b32_(p[1])); }
function pair_() { var d = md_(int_(rnd_()), O_ - N1) + N1; return { d: d, pub: point_(mul_(d, G_)) }; }
function sign_(h, db) {
  var d = int_(db), z = int_(h);
  for (;;) {
    var k = md_(int_(hm_(db, h.concat(rnd_()))), O_ - N1) + N1, r = md_(mul_(k, G_)[0], O_), s = md_(inv_(k, O_) * (z + r * d), O_);
    if (r !== N0 && s !== N0) return b32_(r).concat(b32_(s));
  }
}
function int_(b) { return H_(b.map(function (x) { return ('0' + x.toString(16)).slice(-2); }).join('')); }
function b32_(n) { var s = ('0'.repeat(64) + n.toString(16)).slice(-64), o = []; for (var i = 0; i < 64; i += 2) o.push(parseInt(s.substr(i, 2), 16)); return o; }
function rnd_() { return sha_(utf_([1, 2, 3, 4].map(function () { return Utilities.getUuid(); }).join())); } // 4 × 122 бит санамсаргүй
var SB_ = null;
function sbox_() {
  if (SB_) return SB_; var p = 1, q = 1, s = [];
  do { p = p ^ (p << 1) ^ (p & 128 ? 0x11b : 0); p &= 255; q ^= q << 1; q ^= q << 2; q ^= q << 4; q &= 255; if (q & 128) q ^= 9;
    s[p] = (q ^ (q << 1 | q >> 7) ^ (q << 2 | q >> 6) ^ (q << 3 | q >> 5) ^ (q << 4 | q >> 4)) & 255 ^ 0x63; } while (p !== 1);
  s[0] = 0x63; return SB_ = s;
}
function aes_(key) {
  var S = sbox_(), w = key.slice(), rc = 1, i;
  for (i = 16; i < 176; i += 4) { var t = w.slice(i - 4, i); if (i % 16 === 0) { t = [S[t[1]] ^ rc, S[t[2]], S[t[3]], S[t[0]]]; rc = (rc << 1) ^ (rc & 128 ? 0x11b : 0); } for (var j = 0; j < 4; j++) w.push(w[i - 16 + j] ^ t[j]); }
  var x2 = function (a) { return ((a << 1) ^ (a & 128 ? 0x1b : 0)) & 255; };
  return function (b) {
    var s = b.map(function (x, n) { return x ^ w[n]; });
    for (var r = 1; r <= 10; r++) {
      var a = []; for (var n = 0; n < 16; n++) a.push(S[s[(n + 4 * (n % 4)) % 16]]);
      if (r < 10) for (var c = 0; c < 16; c += 4) { var e = a[c] ^ a[c + 1] ^ a[c + 2] ^ a[c + 3], f = a[c], g = [x2(a[c] ^ a[c + 1]), x2(a[c + 1] ^ a[c + 2]), x2(a[c + 2] ^ a[c + 3]), x2(a[c + 3] ^ f)]; for (var h = 0; h < 4; h++) a[c + h] ^= e ^ g[h]; }
      s = a.map(function (x, m) { return x ^ w[r * 16 + m]; });
    }
    return s;
  };
}
function gcm_(key, iv, pt) {
  var E = aes_(key), hx = function (b) { return int_(b); }, H = hx(E(new Array(16).fill(0))), R = BigInt(0xe1) << BigInt(120), ctr = function (n) { return iv.concat([n >>> 24, n >>> 16 & 255, n >>> 8 & 255, n & 255]); };
  var ct = [], i; for (i = 0; i < pt.length; i += 16) { var k = E(ctr(2 + i / 16)); pt.slice(i, i + 16).forEach(function (x, j) { ct.push(x ^ k[j]); }); }
  var y = N0, gm = function (x) { var z = N0, v = H; for (var b = 127; b >= 0; b--) { if (x >> BigInt(b) & N1) z ^= v; v = v & N1 ? (v >> N1) ^ R : v >> N1; } return z; };
  for (i = 0; i < ct.length; i += 16) { var c = ct.slice(i, i + 16); while (c.length < 16) c.push(0); y = gm(y ^ hx(c)); }
  y = gm(y ^ BigInt(ct.length * 8)); var t = b32_(y).slice(16), e0 = E(ctr(1));
  return ct.concat(t.map(function (x, j) { return x ^ e0[j]; }));
}
function us_(b) { return b.map(function (x) { return x & 255; }); }
function sg_(b) { return b.map(function (x) { return x > 127 ? x - 256 : x; }); }
function utf_(s) { return us_(Utilities.newBlob(s).getBytes()); }
function sha_(b) { return us_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, sg_(b))); }
function hm_(k, b) { return us_(Utilities.computeHmacSignature(Utilities.MacAlgorithm.HMAC_SHA_256, sg_(b), sg_(k))); }
function pad_(s) { while (s.length % 4) s += '='; return s; }
function b64_(b) { return Utilities.base64EncodeWebSafe(sg_(b)).replace(/=+$/, ''); }
function b64d_(s) { return us_(Utilities.base64DecodeWebSafe(pad_(String(s)))); }
