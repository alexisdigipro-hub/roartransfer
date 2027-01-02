/* RoarTransfer Studio: the light copy a link without download plays and shows (Alex, 28 Dec 2026). Loaded by app.js only when
   there is one to make. RSLight.make(blob, 'audio' | 'image') gives { blob, type }, or null when this browser cannot.
   Sound: AAC 128 kbps in an .m4a, written here (one track, one chunk); where the browser has no AAC encoder, a mono 22 kHz WAV.
   Picture: a JPEG, at most 2048 px on its long side. */
(function () {
  'use strict'
  var RATE = 44100
  function decode(blob, rate) {
    var OC = window.OfflineAudioContext || window.webkitOfflineAudioContext
    return blob.arrayBuffer().then(function (ab) { var c = new OC(2, 1, rate); return new Promise(function (ok, no) { var p = c.decodeAudioData(ab, ok, no); if (p && p.catch) p.catch(no) }) })
  }
  // more than two channels come down to two, or to one for the WAV
  function mix(buf, ch, rate) {
    if (buf.numberOfChannels === ch && buf.sampleRate === rate) return Promise.resolve(buf)
    var OC = window.OfflineAudioContext || window.webkitOfflineAudioContext, c = new OC(ch, Math.max(1, Math.ceil(buf.duration * rate)), rate), s = c.createBufferSource()
    s.buffer = buf; s.connect(c.destination); s.start()
    return new Promise(function (ok, no) { c.oncomplete = function (e) { ok(e.renderedBuffer) }; var p = c.startRendering(); if (p && p.catch) p.catch(no) })
  }
  function u32(n) { return [n >>> 24 & 255, n >>> 16 & 255, n >>> 8 & 255, n & 255] }
  function u16(n) { return [n >> 8 & 255, n & 255] }
  function zero(n) { return new Array(n).fill(0) }
  function box(name) {
    var a = []; for (var i = 1; i < arguments.length; i++) for (var k = 0, x = arguments[i]; k < x.length; k++) a.push(x[k])
    return u32(a.length + 8).concat(name.split('').map(function (c) { return c.charCodeAt(0) }), a)
  }
  function m4a(frames, asc, ch, samples, late, RATE) {
    var total = frames.length * 1024, bytes = frames.reduce(function (s, f) { return s + f.length }, 0), one = u32(65536), none = u32(0), roll = [114, 111, 108, 108]
    var mat = one.concat(zero(12), one, zero(12), u32(0x40000000))
    var d = function (t, b) { return [t, 128, 128, 128, b.length].concat(b) }
    var esds = box('esds', none, d(3, [0, 1, 0].concat(d(4, [0x40, 0x15, 0, 0, 0].concat(u32(128000), u32(128000), d(5, asc))), d(6, [2])))) 
    var mp4a = box('mp4a', zero(6), u16(1), zero(8), u16(ch), u16(16), zero(4), u32(RATE * 65536), esds)
    var sizes = []; frames.forEach(function (f) { var n = f.length; sizes.push(n >>> 24 & 255, n >>> 16 & 255, n >>> 8 & 255, n & 255) })
    var ftyp = box('ftyp', [77, 52, 65, 32], none, [77, 52, 65, 32, 105, 115, 111, 109, 109, 112, 52, 50])
    var moov = function (at) {
      var stbl = box('stbl', box('stsd', none, u32(1), mp4a), box('stts', none, u32(1), u32(frames.length), u32(1024)), box('stsc', none, u32(1), u32(1), u32(frames.length), u32(1)),
        box('stsz', none, none, u32(frames.length), sizes), box('stco', none, u32(1), u32(at)),
        // the start of the sound is counted by the edit list alone; without this word Apple's players take 44 ms more away
        box('sgpd', u32(0x1000000), roll, u32(2), u32(1), [255, 255]), box('sbgp', none, roll, u32(1), u32(frames.length), u32(1)))
      var mdia = box('mdia', box('mdhd', none, none, none, u32(RATE), u32(total), u16(0x55c4), u16(0)), box('hdlr', none, none, [115, 111, 117, 110], zero(12), [0]),
        box('minf', box('smhd', none, none), box('dinf', box('dref', none, u32(1), box('url ', u32(1)))), stbl))
      return box('moov', box('mvhd', none, none, none, u32(RATE), u32(samples), one, u16(256), zero(10), mat, zero(24), u32(2)),
        box('trak', box('tkhd', u32(7), none, none, u32(1), none, u32(samples), zero(8), u16(0), u16(0), u16(256), u16(0), mat, none, none), box('edts', box('elst', none, u32(1), u32(samples), u32(late), one)), mdia))
    }
    var len = moov(0).length, head = ftyp.concat(moov(ftyp.length + len + 8), u32(bytes + 8), [109, 100, 97, 116])
    return new Blob([new Uint8Array(head)].concat(frames), { type: 'audio/mp4' })
  }
  // an encoder puts a little silence first (48 ms on a Mac): measured once with a click, and the player is told to skip it, so
  // a note at 1:24.30 is at 1:24.30 in the copy too
  var lateP = {}
  function late(rate) {
    return lateP[rate] || (lateP[rate] = Promise.resolve().then(function () {
      var OC = window.OfflineAudioContext || window.webkitOfflineAudioContext, b = new OC(1, rate, rate).createBuffer(1, rate, rate); b.getChannelData(0)[16384] = 1
      return encode(b, 1, 0).then(function (f) { return decode(f, rate) }).then(function (q) {
        var d = q.getChannelData(0), top = 0, at = 16384; for (var i = 0; i < d.length; i++) if (Math.abs(d[i]) > top) { top = Math.abs(d[i]); at = i }
        var n = at - 16384; return n > 0 && n < 8192 ? n : 0
      })
    }).catch(function () { return 0 }))
  }
  function aac(buf) {
    var ch = Math.min(2, buf.numberOfChannels)
    if (!window.AudioEncoder || !window.AudioData) return Promise.resolve(null)
    return AudioEncoder.isConfigSupported(conf(ch)).then(function (s) {
      if (!s || !s.supported) return null
      return late(RATE).then(function (l) { return mix(buf, ch, RATE).then(function (b) { return encode(b, ch, l) }) })
    }).catch(function () { return null })
  }
  function conf(ch, rate) { return { codec: 'mp4a.40.2', sampleRate: rate || RATE, numberOfChannels: ch, bitrate: ch === 2 ? 128000 : 96000 } }
  function encode(b, ch, l) {
    return new Promise(function (ok, no) {
      var RATE = b.sampleRate, frames = [], asc = null, n = b.length, at = 0, d0 = b.getChannelData(0), d1 = ch === 2 ? b.getChannelData(1) : null
      var enc = new AudioEncoder({ error: no, output: function (c, m) {
        var q = m && m.decoderConfig && m.decoderConfig.description
        if (q && !asc) asc = Array.from(new Uint8Array(q.buffer || q, q.byteOffset || 0, q.byteLength))
        var u = new Uint8Array(c.byteLength); c.copyTo(u); frames.push(u)
      } })
      enc.configure(conf(ch, RATE))
      var go = function () {
        try {
          while (at < n && enc.encodeQueueSize < 20) {
            var k = Math.min(RATE, n - at), f = new Float32Array(k * ch); f.set(d0.subarray(at, at + k), 0); if (d1) f.set(d1.subarray(at, at + k), k)
            var a = new AudioData({ format: 'f32-planar', sampleRate: RATE, numberOfFrames: k, numberOfChannels: ch, timestamp: Math.round(at / RATE * 1e6), data: f }); enc.encode(a); a.close(); at += k
          }
        } catch (e) { return no(e) }
        if (at < n) return setTimeout(go, 15)
        enc.flush().then(function () { enc.close(); ok(frames.length && asc ? m4a(frames, asc, ch, n, l, RATE) : null) }, no)
      }
      go()
    })
  }
  function wav(buf) {
    return mix(buf, 1, 22050).then(function (b) {
      var d = b.getChannelData(0), v = new DataView(new ArrayBuffer(44 + d.length * 2)), s = function (o, t) { for (var i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)) }
      s(0, 'RIFF'); v.setUint32(4, 36 + d.length * 2, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true)
      v.setUint32(24, 22050, true); v.setUint32(28, 44100, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); s(36, 'data'); v.setUint32(40, d.length * 2, true)
      for (var i = 0; i < d.length; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, d[i])) * 32767, true)
      return new Blob([v.buffer], { type: 'audio/wav' })
    })
  }
  function picture(blob) {
    var u = URL.createObjectURL(blob), im = new Image()
    return new Promise(function (ok, no) { im.onload = ok; im.onerror = no; im.src = u }).then(function () {
      var w = im.naturalWidth, h = im.naturalHeight, k = Math.min(1, 2048 / Math.max(w, h)), c = document.createElement('canvas'), g
      c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height)
      return new Promise(function (ok) { c.toBlob(ok, 'image/jpeg', k < 1 ? .85 : .75) })
    }).then(function (b) { URL.revokeObjectURL(u); return b }, function (e) { URL.revokeObjectURL(u); throw e })
  }
  // late(rate): what light-video.js needs to know for the sound it writes itself
  window.RSLight = { late: late, make: function (blob, kind) {
    return (kind === 'image' ? picture(blob) : decode(blob, RATE).then(function (b) { return aac(b).then(function (x) { return x || wav(b) }) })).then(function (b) { return b ? { blob: b, type: b.type } : null })
  } }
})()
