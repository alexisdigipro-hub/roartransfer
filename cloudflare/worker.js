// RoarTransfer's link previews (Alex, 25 Oct 2026: "when I send a RoarTransfer link, make Open Graph with a picture
// from the video or the picture"). roartransfer.com is GitHub Pages, which has no page for roartransfer.com/<token>
// (404.html sends it on with JavaScript), and WhatsApp, Messenger, iMessage, Slack… never run JavaScript. This Worker sits
// in front of roartransfer.com on Cloudflare (route roartransfer.com/*): everything goes to GitHub Pages as before; only a
// link's page gets its own title, description and picture in Open Graph tags, with status 200 so the apps show it.
//   /<token>        404.html from GitHub Pages + the link's tags (from roar-transfer-get ?meta=1)
//   /__dl/<token>   one file of a link, from R2 through this site (for Download all as a .zip)
//   /og/<token>.jpg the link's picture (roar-transfer-get ?og=1: og/<token>.jpg in R2, made by the page when it was sent)
// A transfer with a password shows only who sent it, how many files and until when; no names, no picture.
// It holds no key: roar-transfer-get is public and answers only what the link itself would show.
//   /__app          whether the iPhone app is in the App Store of the visitor's country (appstore.js, here and on roarstars.com and the Lab)
//   studio.roartransfer.com/… RoarStudio (Alex, 7 Nov 2026): sent on to roartransfer.com/studio/… (route studio.roartransfer.com/*)
// Paste this whole file in Cloudflare > Workers & Pages > roartransfer-og > Edit code.
const FN = 'https://bzmjhbnwhdwmncxkqkdl.supabase.co/functions/v1/roar-transfer-get'
const SITE = 'https://roartransfer.com'

export default {
  async fetch(req) {
    const url = new URL(req.url)
    // plain http goes to https before anything is sent (site audit, 28 Dec 2026: it opened unencrypted)
    if (url.protocol === 'http:') { url.protocol = 'https:'; return Response.redirect(url.href, 301) }
    // RoarStudio's own address for now: the page lives at roartransfer.com/studio/, with the same sign-in as RoarTransfer
    if (url.hostname === 'studio.roartransfer.com') return Response.redirect(`${SITE}/studio/${url.pathname.replace(/^\/+/, '')}${url.search}`, 302)
    // Download all as one .zip made here (Alex, 13 Dec 2026: Safari cannot stream a zip to the disk, and past 2 GB the
    // page fell back to one file after another): the page posts the link's files (token, ticket, name, size) and gets one
    // .zip back, file after file from R2, any size, saved by the browser like any download
    if (req.method === 'POST' && url.pathname === '/__zipall') return zipAll(req)
    if (req.method !== 'GET' && req.method !== 'HEAD') return fetch(req)
    if (url.pathname === '/__app') return inStore(req, url)
    // the project's own notes and tools are in the repository but are no pages of the site (site audit, 28 Dec 2026)
    if (/^\/(?:(?:README|HANDOVER|CLAUDE)\.md|build\.sh|(?:cloudflare|dev|\.claude|\.github)(?:\/.*)?)$/i.test(url.pathname)) return guard(new Response('Not found', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }))
    // Download all as one .zip (Alex, 1 Nov 2026): the page reads each file to put it in the zip, and a browser may read
    // only what comes from its own site, so the file comes through here: /__dl/<token>[?c=<claim>] asks roar-transfer-get
    // for it (counted there as a download, as a click is) and passes R2's bytes on as they come, never all at once.
    // Only roar-transfer-get and only R2: this is no open proxy.
    const dl = url.pathname.match(/^\/__dl\/([A-Za-z0-9]{6,32})$/)
    // a HEAD only asks whether it is there (link checkers, some download managers): it must not use up a download
    if (dl && req.method === 'HEAD') return new Response(null, { headers: { 'Content-Type': 'application/octet-stream', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } })
    if (dl) {
      const c = url.searchParams.get('c') || ''
      const ask = `${FN}?t=${dl[1]}&dl=1` + (/^[0-9a-f-]{36}$/.test(c) ? `&c=${c}` : '')
      const hop = await fetch(ask, { redirect: 'manual', headers: { 'User-Agent': req.headers.get('user-agent') || '' } })
      const to = hop.headers.get('location') || ''
      if (hop.status !== 302 || !/^https:\/\/[^/]+\.r2\.cloudflarestorage\.com\//.test(to)) return new Response('gone', { status: 410, headers: { 'Cache-Control': 'no-store' } })
      const file = await fetch(to)
      if (!file.ok) return new Response('gone', { status: 410, headers: { 'Cache-Control': 'no-store' } })
      // never shown as a page of this site, whatever the uploader called it (security check, 15 Nov 2026: an .html file
      // here could read the visitor's sign-in); the zip only needs the bytes
      const h = new Headers({ 'Content-Type': 'application/octet-stream', 'Content-Disposition': 'attachment', 'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': "sandbox; default-src 'none'", 'Cache-Control': 'no-store' })
      if (file.headers.get('content-length')) h.set('Content-Length', file.headers.get('content-length'))
      return new Response(file.body, { headers: h })
    }
    const pic = url.pathname.match(/^\/og\/([A-Za-z0-9]{6,32})\.jpg$/)
    if (pic) {
      const r = await fetch(`${FN}?og=1&t=${pic[1]}`, { cf: { cacheTtl: 3600, cacheEverything: true } })
      if (!r.ok) return Response.redirect(`${SITE}/og.jpg`, 302)
      // with the safety headers as every other answer (security check, 2 Dec): the picture's bytes come from an uploader
      return guard(new Response(r.body, { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=3600', 'Content-Security-Policy': "default-src 'none'" } }))
    }
    const m = url.pathname.match(/^\/([A-Za-z0-9]{6,32})\/?$/)
    // pages always fresh from GitHub Pages (Alex, 6 Dec: links showed a change many minutes late): its CDN keeps every
    // address 10 minutes, and each link is an address of its own, so a page is asked for under a passing extra key that
    // GitHub ignores; files (anything with an extension) keep the CDN's copy. A redirect never shows the key.
    const doc = !/\.[A-Za-z0-9]{1,6}$/.test(url.pathname)
    let page
    if (doc) {
      const ou = new URL(req.url); ou.searchParams.set('__rtv', String(Math.floor(Date.now() / 5000)))
      page = await fetch(ou.toString(), { method: req.method, headers: req.headers, redirect: 'manual' })
      const loc = page.headers.get('location')
      if (loc && /__rtv=/.test(loc)) {
        const lu = new URL(loc, url); lu.searchParams.delete('__rtv')
        const h = new Headers(page.headers); h.set('location', lu.pathname + lu.search + lu.hash)
        page = new Response(page.body, { status: page.status, headers: h })
      }
    } else page = await fetch(req)
    // a real page (about, privacy, terms…) or anything that is not a link: as it is, with the safety headers
    if (url.pathname === '/.well-known/apple-app-site-association' && page.ok) {
      const r = guard(page); r.headers.set('Content-Type', 'application/json'); return r
    }
    if (!m || page.status !== 404) return keep(guard(page), url)
    let meta = {}
    try { meta = await (await fetch(`${FN}?meta=1&t=${m[1]}`, { cf: { cacheTtl: 60 } })).json() } catch (e) {}
    // a function, so a `$` in a title is only text (security check, 26 Oct)
    const html = (await page.text()).replace(/<title>[^<]*<\/title>/, () => tags(m[1], meta))
    return guard(new Response(html, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' } }))
  },
}

// The App Store badge is shown only where the app can be downloaded (Alex, 28 Dec 2026). On that day Apple had it in every
// country that was asked except the 27 of the EU, which wait for the trader form (App Store Connect > Business > Compliance).
// When the EU opens there, empty NOT_IN: the badge appears on every site at once. (Apple answers no question from a Worker:
// 429 and 403, so the list is kept by hand.) The country is Cloudflare's; it is only used for this answer and never kept.
// ?c=GR asks for another country.
const NOT_IN = 'AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE'.split(' ')
function inStore(req, url) {
  const asked = (url.searchParams.get('c') || '').toUpperCase(), c = /^[A-Z]{2}$/.test(asked) ? asked : (req.cf && req.cf.country) || ''
  const here = /^[A-Z]{2}$/.test(c) && c !== 'XX' && !NOT_IN.includes(c)
  return guard(new Response(JSON.stringify({ here, country: c }), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'private, max-age=3600', 'Access-Control-Allow-Origin': '*' } }))
}

// one file of a link, as /__dl/ gets it: counted by roar-transfer-get, then R2's bytes
async function r2File(t, c, ua) {
  const ask = `${FN}?t=${t}&dl=1` + (/^[0-9a-f-]{36}$/.test(c || '') ? `&c=${c}` : '')
  const hop = await fetch(ask, { redirect: 'manual', headers: { 'User-Agent': ua || '' } })
  const to = hop.headers.get('location') || ''
  if (hop.status !== 302 || !/^https:\/\/[^/]+\.r2\.cloudflarestorage\.com\//.test(to)) return null
  const file = await fetch(to)
  return file.ok && file.body ? file : null
}
async function zipAll(req) {
  const no = (msg, status = 400) => new Response(msg, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } })
  const from = req.headers.get('origin')
  if (from && from !== SITE) return no('not from here', 403)
  let job = null
  try { job = JSON.parse(String((await req.formData()).get('j') || '')) } catch (e) {}
  const files = job && Array.isArray(job.files) ? job.files : []
  if (!files.length || files.length > 900) return no('no files')
  const list = []
  for (const f of files) {
    if (!f || !/^[A-Za-z0-9]{6,32}$/.test(f.t || '') || !(Number(f.size) >= 0)) return no('bad file')
    list.push({ t: f.t, c: String(f.c || ''), name: String(f.name || 'file').slice(0, 255), size: Number(f.size) })
  }
  const ua = req.headers.get('user-agent') || ''
  // the first file is asked for before anything is answered, so a link that has ended says so instead of a broken zip
  const first = await r2File(list[0].t, list[0].c, ua)
  if (!first) return no('This download has ended. Go back to the link and try again.', 410)
  const open = async (f, i) => {
    const r = i === 0 ? first : await r2File(f.t, f.c, ua)
    if (!r) throw new Error('gone · ' + f.name)
    return r
  }
  const name = (String(job.name || 'RoarTransfer.zip').replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ').trim().slice(0, 120) || 'RoarTransfer.zip')
  const out = new FixedLengthStream(RTZip.length(list))
  RTZip.stream(list, open).pipeTo(out.writable).catch(() => {})
  return new Response(out.readable, { headers: {
    'Content-Type': 'application/zip',
    'Content-Disposition': `attachment; filename="${name.replace(/[^\x20-\x7e]|["\\]/g, '_')}"; filename*=UTF-8''${encodeURIComponent(name)}`,
    'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff',
  } })
}

// zip.js, as the site has it (keep the two in step): a plain zip writer for streams, files stored as they are
;(function (root) {
  var CRC = (function () {
    var t = new Uint32Array(256 * 8)
    for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c }
    for (var i = 256; i < t.length; i++) t[i] = (t[i - 256] >>> 8) ^ t[t[i - 256] & 255]
    return t
  })()
  // slicing by 8: fast enough for gigabytes in a browser
  function crc32(crc, b) {
    var c = ~crc, i = 0, n = b.length
    for (; i + 8 <= n; i += 8) {
      c ^= b[i] | (b[i + 1] << 8) | (b[i + 2] << 16) | (b[i + 3] << 24)
      c = CRC[1792 + (c & 255)] ^ CRC[1536 + ((c >>> 8) & 255)] ^ CRC[1280 + ((c >>> 16) & 255)] ^ CRC[1024 + (c >>> 24)]
        ^ CRC[768 + b[i + 4]] ^ CRC[512 + b[i + 5]] ^ CRC[256 + b[i + 6]] ^ CRC[b[i + 7]]
    }
    for (; i < n; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8)
    return ~c >>> 0
  }
  var FOUR = 0xffffffff
  var enc = new TextEncoder()
  // the same name twice gets (2), (3)…; no folders, no ../
  function names(files) {
    var seen = {}
    return files.map(function (f) {
      var nm = String(f.name || 'file').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').replace(/^\.+/, '_') || 'file'
      var key = nm.toLowerCase()
      if (seen[key]) {
        var dot = nm.lastIndexOf('.'), base = dot > 0 ? nm.slice(0, dot) : nm, ext = dot > 0 ? nm.slice(dot) : ''
        var k = 2; while (seen[(base + ' (' + k + ')' + ext).toLowerCase()]) k++
        nm = base + ' (' + k + ')' + ext; key = nm.toLowerCase()
      }
      seen[key] = 1
      return nm
    })
  }
  function dosTime(d) {
    return {
      time: (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1),
      date: ((Math.max(1980, d.getFullYear()) - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()
    }
  }
  function W(n) { var b = new Uint8Array(n); return { b: b, v: new DataView(b.buffer), o: 0 } }
  function u16(w, x) { w.v.setUint16(w.o, x, true); w.o += 2 }
  function u32(w, x) { w.v.setUint32(w.o, x >>> 0, true); w.o += 4 }
  function u64(w, x) { w.v.setUint32(w.o, x % 4294967296, true); w.v.setUint32(w.o + 4, Math.floor(x / 4294967296), true); w.o += 8 }
  function put(w, bytes) { w.b.set(bytes, w.o); w.o += bytes.length }
  // a file needs zip64 when it, or where it starts, does not fit in 4 bytes; the size has to be known beforehand
  // (it is: every file on a link has its size), and one without a size is treated as big, to be safe
  function big(size, at) { return !(size >= 0) || size >= FOUR || at >= FOUR }
  function local(name, z64, t) {
    var w = W(30 + name.length + (z64 ? 20 : 0))
    u32(w, 0x04034b50); u16(w, z64 ? 45 : 20); u16(w, 0x0808); u16(w, 0); u16(w, t.time); u16(w, t.date)
    u32(w, 0); u32(w, z64 ? FOUR : 0); u32(w, z64 ? FOUR : 0); u16(w, name.length); u16(w, z64 ? 20 : 0); put(w, name)
    if (z64) { u16(w, 1); u16(w, 16); u64(w, 0); u64(w, 0) }
    return w.b
  }
  function descriptor(crc, size, z64) {
    var w = W(z64 ? 24 : 16)
    u32(w, 0x08074b50); u32(w, crc)
    if (z64) { u64(w, size); u64(w, size) } else { u32(w, size); u32(w, size) }
    return w.b
  }
  function central(e, t) {
    var z64 = e.z64, off64 = e.at >= FOUR, x = z64 ? 4 + 16 + (off64 ? 8 : 0) : 0
    var w = W(46 + e.name.length + x)
    u32(w, 0x02014b50); u16(w, 0x033f); u16(w, z64 ? 45 : 20); u16(w, 0x0808); u16(w, 0); u16(w, t.time); u16(w, t.date)
    u32(w, e.crc); u32(w, z64 ? FOUR : e.size); u32(w, z64 ? FOUR : e.size); u16(w, e.name.length); u16(w, x); u16(w, 0)
    u16(w, 0); u16(w, 0); u32(w, 0o100644 << 16); u32(w, off64 ? FOUR : e.at); put(w, e.name)
    if (z64) { u16(w, 1); u16(w, 16 + (off64 ? 8 : 0)); u64(w, e.size); u64(w, e.size); if (off64) u64(w, e.at) }
    return w.b
  }
  function end(count, cdAt, cdSize) {
    var z64 = count >= 0xffff || cdAt >= FOUR || cdAt + cdSize >= FOUR
    var w = W((z64 ? 56 + 20 : 0) + 22)
    if (z64) {
      var at = cdAt + cdSize
      u32(w, 0x06064b50); u64(w, 44); u16(w, 45); u16(w, 45); u32(w, 0); u32(w, 0); u64(w, count); u64(w, count); u64(w, cdSize); u64(w, cdAt)
      u32(w, 0x07064b50); u32(w, 0); u64(w, at); u32(w, 1)
    }
    u32(w, 0x06054b50); u16(w, 0); u16(w, 0); u16(w, Math.min(count, 0xffff)); u16(w, Math.min(count, 0xffff))
    u32(w, z64 ? FOUR : cdSize); u32(w, z64 ? FOUR : cdAt); u16(w, 0)
    return w.b
  }
  // the exact size of the zip, so the browser shows how far it is and how long is left
  function length(files) {
    var nm = names(files), at = 0, cd = 0
    for (var i = 0; i < files.length; i++) {
      var s = Number(files[i].size), n = enc.encode(nm[i]).length
      if (!(s >= 0)) return 0
      var z64 = big(s, at), off64 = at >= FOUR
      cd += 46 + n + (z64 ? 20 + (off64 ? 8 : 0) : 0)
      at += 30 + n + (z64 ? 20 : 0) + s + (z64 ? 24 : 16)
    }
    var z = files.length >= 0xffff || at >= FOUR || at + cd >= FOUR
    return at + cd + (z ? 76 : 0) + 22
  }
  // open(file, i) -> Promise of a ReadableStream (or a Response) of that file's bytes; the files are read one by one,
  // only as fast as the zip is taken, so a 50 GB transfer never sits in memory
  function stream(files, open, onProgress) {
    var nm = names(files).map(function (s) { return enc.encode(s) })
    var t = dosTime(new Date()), entries = [], at = 0, i = 0, rd = null, cur = null, done = 0
    return new ReadableStream({
      pull: async function (ctl) {
        for (;;) {
          if (!cur) {
            if (i >= files.length) {
              var cdAt = at, parts = entries.map(function (e) { return central(e, t) })
              var cdSize = parts.reduce(function (n, p) { return n + p.length }, 0)
              parts.forEach(function (p) { ctl.enqueue(p) })
              ctl.enqueue(end(entries.length, cdAt, cdSize)); ctl.close(); return
            }
            var f = files[i], s = Number(f.size)
            cur = { name: nm[i], at: at, size: 0, crc: 0, z64: big(s, at), want: s }
            var head = local(cur.name, cur.z64, t)
            var src = await open(f, i)
            if (src && src.body !== undefined) { if (!src.ok || !src.body) throw new Error('HTTP ' + src.status + ' · ' + (f.name || '')); src = src.body }
            rd = src.getReader()
            ctl.enqueue(head); at += head.length
            return
          }
          var c = await rd.read()
          if (c.done) {
            if (cur.want >= 0 && cur.size !== cur.want) throw new Error('Short file · ' + (files[i].name || ''))
            var d = descriptor(cur.crc, cur.size, cur.z64)
            ctl.enqueue(d); at += d.length
            entries.push(cur); cur = null; rd = null; i++
            continue
          }
          var b = c.value instanceof Uint8Array ? c.value : new Uint8Array(c.value)
          if (!b.length) continue
          cur.crc = crc32(cur.crc, b); cur.size += b.length; at += b.length; done += b.length
          ctl.enqueue(b)
          if (onProgress) onProgress(done)
          return
        }
      },
      cancel: function () { if (rd) try { rd.cancel() } catch (e) {} }
    }, { highWaterMark: 1 })
  }
  // a file's bytes: through the site first (url), and its own address (alt) if that does not answer
  function open(f) {
    var get = function (u) { return fetch(u, { mode: 'cors', cache: 'no-store', credentials: 'omit' }) }
    return get(f.url).then(function (r) {
      if (r.ok && r.body && !/text\/html/.test(r.headers.get('content-type') || '')) return r
      if (f.alt && f.alt !== f.url) return get(f.alt)
      return r
    }, function (er) { if (f.alt && f.alt !== f.url) return get(f.alt); throw er })
  }
  root.RTZip = { open: open, stream: stream, length: length, names: names, crc32: crc32 }
})(typeof self !== 'undefined' ? self : globalThis)
const RTZip = globalThis.RTZip

// the safety headers GitHub Pages cannot send (security check, 15 Nov 2026): HTTPS always, no framing by other sites,
// no guessing of file types (framing: this site, and themadlions.com for the window in the Roar Account's home, 2 Jan 2027;
// X-Frame-Options cannot name a site and is read only by browsers too old for frame-ancestors), and the full address never leaks to other sites
function guard(r) {
  const out = new Response(r.body, r)
  out.headers.set('Strict-Transport-Security', 'max-age=31536000')
  out.headers.set('X-Content-Type-Options', 'nosniff')
  out.headers.set('X-Frame-Options', 'SAMEORIGIN')
  out.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  if (!out.headers.has('Content-Security-Policy')) out.headers.set('Content-Security-Policy', "base-uri 'self'; object-src 'none'; frame-ancestors 'self' https://themadlions.com")
  out.headers.set('Permissions-Policy', 'camera=(), microphone=(self), geolocation=()')
  return out
}

// how long a browser keeps a file (15 Nov 2026: GitHub Pages gives everything 4 hours): what never changes under its own
// address for a year (the fonts, the versioned supabase file, anything with ?v=), the background pictures 30 days;
// the pages themselves as GitHub says, so a change shows at once
function keep(r, url) {
  if (!r.ok) return r
  const p = url.pathname
  if (p.startsWith('/fonts/') || p === '/supabase-2.45.4.js' || (url.searchParams.has('v') && /\.(js|css)$/.test(p))) r.headers.set('Cache-Control', 'public, max-age=31536000, immutable')
  else if (p.startsWith('/stills/') || p === '/og.jpg') r.headers.set('Cache-Control', 'public, max-age=2592000')
  // the pages themselves are asked again every time (Alex, 6 Dec: a change did not show even after a hard reload)
  else if (/text\/html/.test(r.headers.get('content-type') || '')) r.headers.set('Cache-Control', 'no-cache')
  return r
}

function tags(token, d) {
  const what = d.count === 1 && d.names && d.names[0] ? d.names[0] : d.count > 1 ? `${d.count} files` : 'files'
  const kind = d.kind === 'video' ? (d.count > 1 ? 'videos' : 'a video') : d.kind === 'image' ? (d.count > 1 ? 'pictures' : 'a picture') : d.count > 1 ? 'files' : 'a file'
  const until = d.expires ? new Date(d.expires).toLocaleString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Europe/Athens' }) : ''
  let title, desc
  if (d.gone || !d.count) {
    title = 'This transfer has expired'
    desc = 'Files on RoarTransfer are deleted when their days are up. Ask for it to be sent again.'
  } else if (d.locked) {
    title = `${d.from || 'Someone'} sent you ${kind}`
    desc = [`${d.count} ${d.count === 1 ? 'file' : 'files'}`, size(d.size), until && `until ${until}`, 'protected with a password'].filter(Boolean).join(' · ')
  } else {
    title = d.title || what
    desc = [d.from ? `${d.from} sent you ${d.title ? what : kind}` : `Sent with RoarTransfer: ${d.title ? what : kind}`, size(d.size), until && `download until ${until}`].filter(Boolean).join(' · ')
  }
  const img = d.cover ? `${SITE}/og/${token}.jpg` : `${SITE}/og.jpg`
  const link = `${SITE}/${token}`
  return [
    `<title>${esc(title)} · RoarTransfer</title>`,
    `<meta name="description" content="${esc(desc)}">`,
    '<meta property="og:type" content="website">',
    '<meta property="og:site_name" content="RoarTransfer">',
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${esc(desc)}">`,
    `<meta property="og:url" content="${link}">`,
    `<meta property="og:image" content="${img}">`,
    '<meta property="og:image:type" content="image/jpeg">',
    '<meta property="og:image:width" content="1200">',
    '<meta property="og:image:height" content="630">',
    `<meta property="og:image:alt" content="${esc(title)}">`,
    '<meta name="twitter:card" content="summary_large_image">',
    `<meta name="twitter:title" content="${esc(title)}">`,
    `<meta name="twitter:description" content="${esc(desc)}">`,
    `<meta name="twitter:image" content="${img}">`,
  ].join('\n')
}
const size = (n) => (!n ? '' : n > 1e9 ? (n / 1e9).toFixed(1) + ' GB' : n > 1e6 ? (n / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1e3)) + ' KB')
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
