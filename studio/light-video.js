/* RoarTransfer Studio: the light copy of a video, for links without download (Alex, 28 Dec 2026: "the videos too"). A worker, started
   by app.js only when there is one to make: { src: File or address, size, late } comes in, { p } (how far) and then { blob } or { no,
   cannot } go out. 720p H.264 at 2.5 Mbps in an .mp4 that starts at once. Every frame keeps its own time, so a note on a frame is on the
   same frame in the copy. The film is read and written in pieces, never whole in memory. Reads .mp4, .mov and .m4v, whatever
   picture this browser can decode; AAC and MP3 sound goes over as it is, the uncompressed sound of a master becomes AAC. */
'use strict'
var MOVIE = 90000, GROUP = 0.5, BLOCK = 4 * 1024 * 1024
function Cannot(m) { var e = new Error(m); e.cannot = true; return e }
var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms) }) }

// ---- reading: blocks of 4 MB from the file on the device or, by ranges, from its address; the last few are kept
function reader(src, size) {
  var kept = new Map()
  function get(i) {
    var a = i * BLOCK, b = Math.min(size, a + BLOCK)
    if (typeof src !== 'string') return src.slice(a, b).arrayBuffer().then(function (x) { return new Uint8Array(x) })
    var go = function (n) {
      return fetch(src, { headers: { Range: 'bytes=' + a + '-' + (b - 1) } }).then(function (r) { if (r.status !== 206 && !(r.ok && a === 0 && b === size)) throw new Error('read ' + r.status); return r.arrayBuffer() })
        .then(function (x) { if (x.byteLength !== b - a) throw new Error('read short'); return new Uint8Array(x) })
        .catch(function (e) { if (n > 4) { e.net = true; throw e } return wait(1500 * (n + 1)).then(function () { return go(n + 1) }) })
    }
    return go(0)
  }
  function block(i) {
    var p = kept.get(i); if (p) { kept.delete(i); kept.set(i, p); return p }
    p = get(i); kept.set(i, p); if (kept.size > 8) kept.delete(kept.keys().next().value)
    return p
  }
  return async function (at, len) {
    if (at < 0 || len < 0 || at + len > size) throw Cannot('a file cut short')
    var out = new Uint8Array(len), done = 0
    while (done < len) { var i = Math.floor((at + done) / BLOCK), b = await block(i), o = at + done - i * BLOCK, n = Math.min(len - done, b.length - o); out.set(b.subarray(o, o + n), done); done += n }
    return out
  }
}

// ---- the boxes of an .mp4 / .mov
var name4 = function (d, o) { return String.fromCharCode(d.getUint8(o), d.getUint8(o + 1), d.getUint8(o + 2), d.getUint8(o + 3)) }
var u64 = function (d, o) { return d.getUint32(o) * 4294967296 + d.getUint32(o + 4) }
function kids(d, a, b) {
  var out = {}
  while (a + 8 <= b) {
    var n = d.getUint32(a), t = name4(d, a + 4), h = 8
    if (n === 1) { n = u64(d, a + 8); h = 16 } else if (n === 0) n = b - a
    if (n < h || a + n > b) break
    ;(out[t] = out[t] || []).push({ a: a + h, b: a + n }); a += n
  }
  return out
}
async function findMoov(read, size) {
  var at = 0
  for (var i = 0; i < 1000 && at + 8 <= size; i++) {
    var d = new DataView((await read(at, Math.min(16, size - at))).buffer), n = d.getUint32(0), t = name4(d, 4)
    if (n === 1) n = u64(d, 8); else if (n === 0) n = size - at
    if (n < 8) break
    if (t === 'moov') { if (n > 3e8) break; return new DataView((await read(at, n)).buffer) }
    at += n
  }
  throw Cannot('files that are not .mp4 or .mov')
}
function track(d, tb, movieTs) {
  var t = kids(d, tb.a, tb.b), mdia = t.mdia && kids(d, t.mdia[0].a, t.mdia[0].b); if (!mdia || !mdia.minf || !mdia.hdlr || !mdia.mdhd) return null
  var minf = kids(d, mdia.minf[0].a, mdia.minf[0].b), s = minf.stbl && kids(d, minf.stbl[0].a, minf.stbl[0].b); if (!s || !s.stsd || !s.stts || !s.stsc) return null
  var o, i, n, h = mdia.mdhd[0].a, k = { kind: name4(d, mdia.hdlr[0].a + 8), ts: d.getUint32(h + (d.getUint8(h) === 1 ? 20 : 12)) }
  o = t.tkhd[0].a; k.on = d.getUint8(o + 3) & 1; o += d.getUint8(o) === 1 ? 52 : 40
  k.mat = [0, 4, 12, 16].map(function (q) { return d.getInt32(o + q) / 65536 })
  // where it starts: empty time before it, then the point of the media the film starts from
  k.skip = 0; k.lead = 0; k.len = Infinity
  var ed = t.edts && kids(d, t.edts[0].a, t.edts[0].b).elst
  if (ed) {
    o = ed[0].a; var v1 = d.getUint8(o) === 1, step = v1 ? 20 : 12, media = 0; n = d.getUint32(o + 4); o += 8
    for (i = 0; i < n; i++, o += step) {
      var dur = v1 ? u64(d, o) : d.getUint32(o), mt = v1 ? d.getInt32(o + 8) * 4294967296 + d.getUint32(o + 12) : d.getInt32(o + 4)
      if (mt < 0) { if (!media) k.lead += dur / movieTs } else { if (media++) throw Cannot('a film with cuts kept inside the file'); k.skip = mt; if (dur) k.len = dur / movieTs }
    }
  }
  // what it is
  o = s.stsd[0].a + 8; var en = d.getUint32(o); k.type = name4(d, o + 4); k.e = { a: o + 8, b: o + en }
  // where each chunk is
  var co = s.stco || s.co64; if (!co) return null
  o = co[0].a + 4; n = d.getUint32(o); k.chunk = new Float64Array(n); for (i = 0; i < n; i++) k.chunk[i] = s.stco ? d.getUint32(o + 4 + i * 4) : u64(d, o + 4 + i * 8)
  o = s.stsc[0].a + 4; n = d.getUint32(o); k.per = new Uint32Array(k.chunk.length)
  for (i = 0; i < n; i++) { var f = d.getUint32(o + 4 + i * 12) - 1, to = i + 1 < n ? d.getUint32(o + 16 + i * 12) - 1 : k.per.length; k.per.fill(d.getUint32(o + 8 + i * 12), f, to) }
  o = s.stts[0].a + 4; n = d.getUint32(o); k.stts = []; for (i = 0; i < n; i++) k.stts.push([d.getUint32(o + 4 + i * 8), d.getUint32(o + 8 + i * 8)])
  k.s = s; return k
}
// one row for each sample: its place, size, times; not for uncompressed sound, which has millions of them
function samples(d, k) {
  var o = k.s.stsz ? k.s.stsz[0].a + 4 : 0; if (!o) throw Cannot('its table of frames')
  var same = d.getUint32(o), n = d.getUint32(o + 4), i, j, c, q = { n: n, at: new Float64Array(n), size: new Uint32Array(n), dts: new Float64Array(n), pts: new Float64Array(n), dur: new Float64Array(n) }
  for (i = 0; i < n; i++) q.size[i] = same || d.getUint32(o + 8 + i * 4)
  for (c = 0, i = 0; c < k.chunk.length; c++) { var p = k.chunk[c]; for (j = 0; j < k.per[c] && i < n; j++, i++) { q.at[i] = p; p += q.size[i] } }
  if (i < n) throw Cannot('its table of frames')
  var t = 0; i = 0; k.stts.forEach(function (r) { for (var m = 0; m < r[0] && i < n; m++, i++) { q.dts[i] = q.pts[i] = t; q.dur[i] = r[1]; t += r[1] } })
  if (k.s.ctts) { o = k.s.ctts[0].a + 4; var e = d.getUint32(o); i = 0; for (j = 0; j < e; j++) { var m2 = d.getUint32(o + 4 + j * 8), off = d.getInt32(o + 8 + j * 8); while (m2-- && i < n) q.pts[i++] += off } }
  q.key = new Uint8Array(n); if (k.s.stss) { o = k.s.stss[0].a + 4; var y = d.getUint32(o); for (j = 0; j < y; j++) q.key[d.getUint32(o + 4 + j * 4) - 1] = 1 } else q.key.fill(1)
  return q
}

// ---- the names the browser's decoder knows
var hex = function (n) { return (n < 16 ? '0' : '') + n.toString(16) }, two = function (n) { return (n < 10 ? '0' : '') + n }
function pictureConf(d, k) {
  var a = k.e.a, c = kids(d, a + 78, k.e.b), f = { codedWidth: d.getUint16(a + 24), codedHeight: d.getUint16(a + 26) }, x, take = function (b) { return new Uint8Array(d.buffer.slice(d.byteOffset + b.a, d.byteOffset + b.b)) }
  if (c.avcC) { x = take(c.avcC[0]); f.codec = 'avc1.' + hex(x[1]) + hex(x[2]) + hex(x[3]); f.description = x }
  else if (c.hvcC) {
    x = take(c.hvcC[0]); var com = 0, i, z = ''; for (i = 0; i < 32; i++) if (x[2 + (i >> 3)] >> (7 - i % 8) & 1) com += Math.pow(2, i)
    var last = 5; while (last >= 0 && !x[6 + last]) last--; for (i = 0; i <= last; i++) z += '.' + x[6 + i].toString(16).toUpperCase()
    f.codec = 'hvc1.' + ['', 'A', 'B', 'C'][x[1] >> 6] + (x[1] & 31) + '.' + com.toString(16).toUpperCase() + '.' + (x[1] >> 5 & 1 ? 'H' : 'L') + x[12] + z; f.description = x
  } else if (c.av1C) { x = take(c.av1C[0]); f.codec = 'av01.' + (x[1] >> 5) + '.' + two(x[1] & 31) + (x[2] >> 7 ? 'H' : 'M') + '.' + (x[2] >> 6 & 1 ? (x[2] >> 5 & 1 ? '12' : '10') : '08') }
  else if (c.vpcC) { x = take(c.vpcC[0]); f.codec = (k.type === 'vp08' ? 'vp8' : 'vp09.' + two(x[4]) + '.' + two(x[5]) + '.' + two(x[6] >> 4)) }
  else throw Cannot(/^ap/.test(k.type) ? 'ProRes' : 'its picture (' + k.type.trim() + ')')
  k.par = c.pasp ? d.getUint32(c.pasp[0].a) / (d.getUint32(c.pasp[0].a + 4) || 1) || 1 : 1
  k.turn = Math.round(Math.atan2(k.mat[1], k.mat[0]) / Math.PI * 2 + 4) % 4
  return f
}
function soundConf(d, k) {
  var a = k.e.a, v = d.getUint16(a + 8), t = k.type, f = { ch: d.getUint16(a + 16), rate: d.getUint32(a + 24) / 65536 }, bits = d.getUint16(a + 18), c = kids(d, a + (v === 1 ? 44 : v === 2 ? 64 : 28), k.e.b)
  if (c.wave) { var w = kids(d, c.wave[0].a, c.wave[0].b); for (var q in w) if (!c[q]) c[q] = w[q] }
  if (v === 2) { f.rate = d.getFloat64(a + 32); f.ch = d.getUint32(a + 40) }
  if (t === 'mp4a') {
    if (!c.esds) throw Cannot('its sound'); var oti = 0, o = c.esds[0].a + 4, end = c.esds[0].b
    var len = function () { var n = 0, x; do { x = d.getUint8(o++); n = n << 7 | x & 127 } while (x & 128); return n }
    if (d.getUint8(o) === 3) { o++; len(); var fl = d.getUint8(o + 2); o += 3 + (fl & 128 ? 2 : 0) + (fl & 32 ? 2 : 0); if (fl & 64) o += 1 + d.getUint8(o) }
    if (o < end && d.getUint8(o) === 4) { o++; len(); oti = d.getUint8(o) }
    if ([0x40, 0x66, 0x67, 0x68, 0x69, 0x6b].indexOf(oti) < 0) throw Cannot('its sound')
    f.esds = new Uint8Array(d.buffer.slice(d.byteOffset + c.esds[0].a, d.byteOffset + end)); return f
  }
  var p = { sowt: [16, 0, 1], twos: [bits, 0, 0], in24: [24, 0, 0], in32: [32, 0, 0], fl32: [32, 1, 0], fl64: [64, 1, 0], 'raw ': [8, 2, 0] }[t]
  if (t === 'lpcm' && v === 2) { var g = d.getUint32(a + 52); p = [d.getUint32(a + 48), g & 1, g & 2 ? 0 : 1] }
  if ((t === 'ipcm' || t === 'fpcm') && c.pcmC) p = [d.getUint8(c.pcmC[0].a + 5), t === 'fpcm' ? 1 : 0, d.getUint8(c.pcmC[0].a + 4) & 1]
  if (!p || !f.ch || !f.rate) throw Cannot('its sound (' + t.trim() + ')')
  f.bytes = p[0] / 8; f.flo = p[1]; f.le = p[2] || (c.enda && d.getUint16(c.enda[0].a) === 1 ? 1 : 0)
  return f
}
// uncompressed sound to two channels of floats; 5.1 folds down as a player does
function floats(u, f) {
  var fr = f.ch * f.bytes, n = Math.floor(u.length / fr), v = new DataView(u.buffer, u.byteOffset, u.byteLength), out = Math.min(2, f.ch), r = new Float32Array(n * out), b = f.bytes, le = !!f.le
  var one = f.flo === 1 ? (b === 4 ? function (o) { return v.getFloat32(o, le) } : function (o) { return v.getFloat64(o, le) }) : f.flo === 2 ? function (o) { return (v.getUint8(o) - 128) / 128 }
    : b === 1 ? function (o) { return v.getInt8(o) / 128 } : b === 2 ? function (o) { return v.getInt16(o, le) / 32768 } : b === 3 ? function (o) { return (le ? v.getInt8(o + 2) << 16 | v.getUint8(o + 1) << 8 | v.getUint8(o) : v.getInt8(o) << 16 | v.getUint8(o + 1) << 8 | v.getUint8(o + 2)) / 8388608 } : function (o) { return v.getInt32(o, le) / 2147483648 }
  for (var i = 0, o = 0; i < n; i++, o += fr) for (var c = 0; c < out; c++) r[c * n + i] = f.ch === 6 ? Math.max(-1, Math.min(1, one(o + c * b) + .707 * one(o + 2 * b) + .707 * one(o + (4 + c) * b))) : one(o + c * b)
  return { d: r, n: n, ch: out }
}

// ---- writing
function join(list) { var n = 0, o = 0; list.forEach(function (x) { n += x.length }); var u = new Uint8Array(n); list.forEach(function (x) { u.set(x, o); o += x.length }); return u }
var b32 = function (n) { n = Math.round(n); return [n >>> 24 & 255, n >>> 16 & 255, n >>> 8 & 255, n & 255] }, b16 = function (n) { return [n >> 8 & 255, n & 255] }, zero = function (n) { return new Uint8Array(n) }
function box(t) { var a = join([].slice.call(arguments, 1)); return join([b32(a.length + 8), t.split('').map(function (c) { return c.charCodeAt(0) }), a]) }
function row32(list) { var u = new Uint8Array(list.length * 4), v = new DataView(u.buffer); for (var i = 0; i < list.length; i++) v.setUint32(i * 4, list[i]); return u }
function runs(list) { var r = []; for (var i = 0; i < list.length; i++) { if (r.length && r[r.length - 1] === list[i]) r[r.length - 2]++; else r.push(1, list[i]) } return join([b32(r.length / 2), row32(r)]) }
var ONE = b32(65536), NO = b32(0), ROLL = [114, 111, 108, 108], MAT = join([ONE, zero(12), ONE, zero(12), b32(0x40000000)])
function desc(t, b) { return [t, 128, 128, 128, b.length].concat(b) }
// t: { id, kind, ts, entry, dur[], size[], chunks[{at, n}], cts[]?, key[]?, skip, lead, len (seconds)?, w, h }
function trak(t, head) {
  var total = t.dur.reduce(function (s, x) { return s + x }, 0), film = Math.max(1, Math.round(Math.min(t.len || Infinity, (total - t.skip) / t.ts) * MOVIE)), lead = Math.round(t.lead * MOVIE), per = []
  t.chunks.forEach(function (c, i) { if (!i || t.chunks[i - 1].n !== c.n) per.push(i + 1, c.n, 1) })
  var stbl = [box('stsd', NO, b32(1), t.entry), box('stts', NO, runs(t.dur)), box('stsc', NO, b32(per.length / 3), row32(per)), box('stsz', NO, NO, b32(t.size.length), row32(t.size)), box('stco', NO, b32(t.chunks.length), row32(t.chunks.map(function (c) { return c.at + head })))]
  if (t.cts && t.cts.some(Boolean)) stbl.push(box('ctts', NO, runs(t.cts)))
  if (t.key) { var ks = []; t.key.forEach(function (y, i) { if (y) ks.push(i + 1) }); stbl.push(box('stss', NO, b32(ks.length), row32(ks))) }
  // the word that the start of the sound is counted by the edit list alone; without it Apple's players take 44 ms more away
  if (t.kind === 'soun') stbl.push(box('sgpd', b32(0x1000000), ROLL, b32(2), b32(1), [255, 255]), box('sbgp', NO, ROLL, b32(1), b32(t.size.length), b32(1)))
  var vid = t.kind === 'vide'
  return { film: film + lead, box: box('trak', box('tkhd', b32(3), NO, NO, b32(t.id), NO, b32(film + lead), zero(8), b16(0), b16(0), b16(vid ? 0 : 256), b16(0), MAT, b32(t.w * 65536 || 0), b32(t.h * 65536 || 0)),
    box('edts', box('elst', NO, b32(lead ? 2 : 1), lead ? b32(lead).concat([255, 255, 255, 255], ONE) : [], b32(film), b32(t.skip), ONE)),
    box('mdia', box('mdhd', NO, NO, NO, b32(t.ts), b32(total), b16(0x55c4), b16(0)), box('hdlr', NO, NO, t.kind.split('').map(function (c) { return c.charCodeAt(0) }), zero(12), [0]),
      box('minf', vid ? box('vmhd', b32(1), zero(8)) : box('smhd', NO, NO), box('dinf', box('dref', NO, b32(1), box('url ', b32(1)))), box.apply(null, ['stbl'].concat(stbl))))) }
}
function wrap(tracks, bytes) {
  var ftyp = box('ftyp', [105, 115, 111, 109], b32(512), [105, 115, 111, 109, 105, 115, 111, 50, 97, 118, 99, 49, 109, 112, 52, 49])
  var moov = function (head) {
    var tr = tracks.map(function (t) { return trak(t, head) }), film = Math.max.apply(null, tr.map(function (x) { return x.film }))
    return box.apply(null, ['moov', box('mvhd', NO, NO, NO, b32(MOVIE), b32(film), ONE, b16(256), zero(10), MAT, zero(24), b32(tracks.length + 1))].concat(tr.map(function (x) { return x.box })))
  }
  var head = ftyp.length + moov(0).length + 8
  return join([ftyp, moov(head), b32(bytes + 8), [109, 100, 97, 116]])
}
var NCL = { p: { bt709: 1, bt470bg: 5, smpte170m: 6, bt2020: 9, smpte432: 12 }, t: { bt709: 1, smpte170m: 6, 'iec61966-2-1': 13, linear: 8, pq: 16, hlg: 18 }, m: { rgb: 0, bt709: 1, bt470bg: 5, smpte170m: 6, 'bt2020-ncl': 9 } }

async function make(src, size, askLate) {
  if (typeof VideoDecoder === 'undefined' || typeof VideoEncoder === 'undefined' || typeof OffscreenCanvas === 'undefined') throw Cannot('films for a copy, it is too old')
  var read = reader(src, size), d = await findMoov(read, size), root = kids(d, 8, d.byteLength)
  if (!root.mvhd) root = kids(d, 16, d.byteLength)
  if (!root.mvhd || !root.trak || root.mvex) throw Cannot('a film written in fragments')
  var mh = root.mvhd[0].a, movieTs = d.getUint32(mh + (d.getUint8(mh) === 1 ? 20 : 12)), all = root.trak.map(function (t) { return track(d, t, movieTs) }).filter(Boolean)
  var vt = all.filter(function (t) { return t.kind === 'vide' && t.on })[0] || all.filter(function (t) { return t.kind === 'vide' })[0], at = all.filter(function (t) { return t.kind === 'soun' && t.on })[0]
  if (!vt) throw Cannot('a film with no picture')
  var conf = pictureConf(d, vt), q = samples(d, vt), i
  if (!q.n) throw Cannot('a film with no picture')
  var sup = await VideoDecoder.isConfigSupported(conf).catch(function () { return null })
  if (!sup || !sup.supported) throw Cannot('its picture (' + conf.codec.split('.')[0] + ')')

  // the times each frame is shown at, from the start of the film, in the film's own units
  var order = Array.from(q.pts.keys()).sort(function (a, b) { return q.pts[a] - q.pts[b] }), end = vt.skip + (vt.len === Infinity ? Infinity : Math.round(vt.len * vt.ts)), show = new Map(), first = null
  for (i = 0; i < order.length; i++) {
    var s = order[i], nx = i + 1 < order.length ? q.pts[order[i + 1]] : q.pts[s] + q.dur[s], a0 = Math.max(q.pts[s], vt.skip), a1 = Math.min(nx, end)
    if (a1 <= a0) continue
    if (first == null) first = a0 - vt.skip
    show.set(Math.round(q.pts[s] / vt.ts * 1e6), { t: a0 - vt.skip - first, d: a1 - a0 })
  }
  if (!show.size) throw Cannot('a film with no picture')
  var len = 0; show.forEach(function (x) { len = Math.max(len, x.t + x.d) })
  var secs = len / vt.ts, fps = show.size / secs, lead = vt.lead + first / vt.ts

  // the size: inside 1280 x 720 whichever way it stands, never bigger than it is
  var side = vt.turn % 2, pw = conf.codedWidth * vt.par, ph = conf.codedHeight, w0 = side ? ph : pw, h0 = side ? pw : ph
  var f = Math.min(1, 1280 / Math.max(w0, h0), 720 / Math.min(w0, h0)), W = Math.max(16, Math.round(w0 * f / 2) * 2), H = Math.max(16, Math.round(h0 * f / 2) * 2)
  var weight = 0; for (i = 0; i < q.n; i++) weight += q.size[i]
  var rate = Math.round(Math.max(3e5, Math.min(2.5e6 * Math.pow(W * H / 921600, .8) * (fps > 40 ? 1.4 : 1), weight * 8 / secs * .8)))
  var ec = null, names = ['avc1.640028', 'avc1.4d0028', 'avc1.42e028', 'avc1.42001f']
  for (i = 0; i < names.length && !ec; i++) { var c1 = { codec: names[i], width: W, height: H, bitrate: rate, framerate: Math.max(1, Math.round(fps)), latencyMode: 'quality', avc: { format: 'avc' } }, ok = await VideoEncoder.isConfigSupported(c1).catch(function () { return null }); if (ok && ok.supported) ec = c1 }
  if (!ec) throw Cannot('films for a copy')

  // what is written: pieces that go to a Blob every 8 MB, so the browser can move them out of memory
  var blobs = [], part = [], partN = 0, bytes = 0
  function put(list) { var at0 = bytes; list.forEach(function (u) { part.push(u); partN += u.length; bytes += u.length }); if (partN > 8388608) { blobs.push(new Blob(part)); part = []; partN = 0 } return at0 }
  var bad = null, V = { id: 1, kind: 'vide', ts: vt.ts, dur: [], size: [], chunks: [], key: [], pts: [], w: W, h: H, lead: lead }, vq = [], avcC = null, col = null

  var enc = new VideoEncoder({ error: function (e) { bad = bad || e }, output: function (c, m) {
    var dc = m && m.decoderConfig; if (dc && dc.description && !avcC) { avcC = new Uint8Array((dc.description.buffer || dc.description).slice(dc.description.byteOffset || 0, (dc.description.byteOffset || 0) + dc.description.byteLength)); col = dc.colorSpace }
    var u = new Uint8Array(c.byteLength); c.copyTo(u); vq.push({ u: u, key: c.type === 'key', x: show.get(c.timestamp) })
  } })
  enc.configure(ec)
  var cv = new OffscreenCanvas(W, H), g = cv.getContext('2d', { alpha: false }), lastKey = -9, made = 0
  g.imageSmoothingQuality = 'high'
  if (vt.turn) { g.translate(W / 2, H / 2); g.rotate(vt.turn * Math.PI / 2); g.translate(-(side ? H : W) / 2, -(side ? W : H) / 2) }
  var dec = new VideoDecoder({ error: function (e) { bad = bad || e }, output: function (fr) {
    try {
      var x = show.get(fr.timestamp); if (!x || x.done || bad) return fr.close()
      x.done = 1; g.drawImage(fr, 0, 0, side ? H : W, side ? W : H); var ts = fr.timestamp; fr.close()
      var sec = x.t / vt.ts, key = sec - lastKey >= 2 - 1e-6; if (key) lastKey = sec
      var nf = new VideoFrame(cv, { timestamp: ts, duration: Math.round(x.d / vt.ts * 1e6) }); enc.encode(nf, { keyFrame: key }); nf.close(); made++
    } catch (e) { bad = bad || e }
  } })
  dec.configure(conf)

  // ---- the sound, up to a point of the film
  var A = null, sound = async function () {}
  if (at) {
    var sc = soundConf(d, at); A = { id: 2, kind: 'soun', ts: at.ts, dur: [], size: [], chunks: [], skip: at.skip, lead: at.lead, len: at.len }
    if (sc.esds) {
      A.entry = box('mp4a', zero(6), b16(1), zero(8), b16(sc.ch), b16(16), zero(4), b32(Math.min(65535, sc.rate) * 65536), box('esds', sc.esds))
      var aq = samples(d, at), ai = 0
      sound = async function (to) {
        var out = [], n0 = ai; while (ai < aq.n && (aq.dts[ai] - at.skip) / at.ts + at.lead < to) { out.push(await read(aq.at[ai], aq.size[ai])); A.dur.push(aq.dur[ai]); A.size.push(aq.size[ai]); ai++ }
        if (ai > n0) A.chunks.push({ at: put(out), n: ai - n0 })
      }
    } else {
      var ch = Math.min(2, sc.ch), ac = { codec: 'mp4a.40.2', sampleRate: sc.rate, numberOfChannels: ch, bitrate: ch === 2 ? 160000 : 96000 }, as = typeof AudioEncoder === 'undefined' ? null : await AudioEncoder.isConfigSupported(ac).catch(function () { return null })
      if (!as || !as.supported) throw Cannot('its uncompressed sound')
      var late = await askLate(sc.rate, ch), asc = null, got = [], ci = 0, done = 0, fr0 = sc.ch * sc.bytes, k0 = sc.rate / at.ts, total = 0
      for (i = 0; i < at.per.length; i++) total += at.per[i]
      var ae = new AudioEncoder({ error: function (e) { bad = bad || e }, output: function (c, m) {
        var y = m && m.decoderConfig && m.decoderConfig.description; if (y && !asc) asc = Array.from(new Uint8Array(y.buffer || y, y.byteOffset || 0, y.byteLength))
        var u = new Uint8Array(c.byteLength); c.copyTo(u); got.push(u)
      } })
      ae.configure(ac); A.ts = sc.rate; A.skip = Math.round(at.skip * k0) + late; A.len = Math.min(at.len, total / sc.rate - at.skip / at.ts)
      var flushA = function () { if (!got.length) return; var l = got; got = []; l.forEach(function (u) { A.dur.push(1024); A.size.push(u.length) }); A.chunks.push({ at: put(l), n: l.length }) }
      sound = async function (to, last) {
        while (ci < at.chunk.length && (done / sc.rate - at.skip / at.ts + at.lead) < to) {
          for (var j = 0; j < at.per[ci];) {
            var m = Math.min(48000, at.per[ci] - j), pcm = floats(await read(at.chunk[ci] + j * fr0, m * fr0), sc)
            while (ae.encodeQueueSize > 30 && !bad) await wait(2)
            if (bad) throw bad
            var ad = new AudioData({ format: 'f32-planar', sampleRate: sc.rate, numberOfFrames: pcm.n, numberOfChannels: pcm.ch, timestamp: Math.round(done / sc.rate * 1e6), data: pcm.d }); ae.encode(ad); ad.close(); done += m; j += m
          }
          ci++
        }
        if (last) { await ae.flush(); A.entry = box('mp4a', zero(6), b16(1), zero(8), b16(ch), b16(16), zero(4), b32(Math.min(65535, sc.rate) * 65536), box('esds', NO, desc(3, [0, 1, 0].concat(desc(4, [0x40, 0x15, 0, 0, 0].concat(b32(ac.bitrate), b32(ac.bitrate), desc(5, asc))), desc(6, [2]))))) }
        flushA()
      }
    }
  }
  // the pictures that are ready, half a second at a time, each piece followed by its sound
  async function flush(last) {
    var e, n; for (;;) {
      if (!vq.length) break
      var t0 = vq[0].x.t; for (n = 0; n < vq.length && (vq[n].x.t - t0) / vt.ts < GROUP; n++);
      if (n === vq.length && !last) break
      e = vq.splice(0, n); V.chunks.push({ at: put(e.map(function (x) { return x.u })), n: n })
      e.forEach(function (x) { V.size.push(x.u.length); V.key.push(x.key); V.pts.push(x.x.t) })
      await sound(e[n - 1].x.t / vt.ts + lead + GROUP)
    }
  }

  var told = 0, start = 0; while (start < q.n && !q.key[start]) start++
  for (i = start; i < q.n; i++) {
    while ((dec.decodeQueueSize > 12 || enc.encodeQueueSize > 12) && !bad) await wait(1)
    if (bad) throw bad
    dec.decode(new EncodedVideoChunk({ type: q.key[i] ? 'key' : 'delta', timestamp: Math.round(q.pts[i] / vt.ts * 1e6), duration: Math.round(q.dur[i] / vt.ts * 1e6), data: await read(q.at[i], q.size[i]) }))
    if (vq.length > 20) await flush()
    if (Date.now() - told > 400) { told = Date.now(); postMessage({ p: i / q.n }) }
  }
  await dec.flush(); if (bad) throw bad
  await enc.flush(); if (bad) throw bad
  await flush(true); await sound(lead + secs, true)
  dec.close(); enc.close(); if (ae) ae.close()
  if (made < show.size * .98 || !avcC) throw new Error('frames ' + made + ' of ' + show.size)

  // the order they are decoded in may not be the order they are shown in
  var sorted = V.pts.slice().sort(function (a, b) { return a - b }), n = sorted.length; V.skip = 0
  for (i = 0; i < n; i++) { V.dur.push((i + 1 < n ? sorted[i + 1] : len) - sorted[i]); V.skip = Math.max(V.skip, sorted[i] - V.pts[i]) }
  if (V.skip) V.cts = V.pts.map(function (p, j) { return p - sorted[j] + V.skip })
  // the edit starts later when frames are decoded out of order: the film's length counts from there
  if (V.skip) V.dur[n - 1] += V.skip
  if (sorted[0]) V.lead += sorted[0] / vt.ts
  var colr = col && NCL.p[col.primaries] ? box('colr', [110, 99, 108, 120], b16(NCL.p[col.primaries]), b16(NCL.t[col.transfer] || 2), b16(NCL.m[col.matrix] == null ? 2 : NCL.m[col.matrix]), [col.fullRange ? 128 : 0]) : []
  V.entry = box('avc1', zero(6), b16(1), zero(16), b16(W), b16(H), b32(0x480000), b32(0x480000), NO, b16(1), zero(32), b16(24), [255, 255], box('avcC', avcC), colr)
  if (bytes > 3e9) throw Cannot('a film this long')
  if (part.length) blobs.push(new Blob(part))
  var tracks = [V]; if (A && A.size.length) tracks.push(A)
  return { blob: new Blob([wrap(tracks, bytes)].concat(blobs), { type: 'video/mp4' }), frames: made, w: W, h: H }
}

var lateOk = null
onmessage = function (e) {
  var m = e.data; if (m.late != null) return lateOk && lateOk(m.late)
  make(m.src, m.size, function (rate, ch) { return new Promise(function (ok) { lateOk = ok; postMessage({ late: rate, ch: ch }) }) })
    .then(function (r) { postMessage(r) }, function (x) { postMessage({ no: String(x && x.message || x), cannot: !!(x && x.cannot), net: !!(x && x.net) }) })
}
