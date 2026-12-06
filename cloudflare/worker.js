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
//   studio.roartransfer.com/… RoarStudio (Alex, 7 Nov 2026): sent on to roartransfer.com/studio/… (route studio.roartransfer.com/*)
// Paste this whole file in Cloudflare > Workers & Pages > roartransfer-og > Edit code.
const FN = 'https://bzmjhbnwhdwmncxkqkdl.supabase.co/functions/v1/roar-transfer-get'
const SITE = 'https://roartransfer.com'

export default {
  async fetch(req) {
    const url = new URL(req.url)
    // RoarStudio's own address for now: the page lives at roartransfer.com/studio/, with the same sign-in as RoarTransfer
    if (url.hostname === 'studio.roartransfer.com') return Response.redirect(`${SITE}/studio/${url.pathname.replace(/^\/+/, '')}${url.search}`, 302)
    if (req.method !== 'GET' && req.method !== 'HEAD') return fetch(req)
    // Download all as one .zip (Alex, 1 Nov 2026): the page reads each file to put it in the zip, and a browser may read
    // only what comes from its own site, so the file comes through here: /__dl/<token>[?c=<claim>] asks roar-transfer-get
    // for it (counted there as a download, as a click is) and passes R2's bytes on as they come, never all at once.
    // Only roar-transfer-get and only R2: this is no open proxy.
    const dl = url.pathname.match(/^\/__dl\/([A-Za-z0-9]{6,32})$/)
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

// the safety headers GitHub Pages cannot send (security check, 15 Nov 2026): HTTPS always, no framing by other sites,
// no guessing of file types, and the full address never leaks to other sites
function guard(r) {
  const out = new Response(r.body, r)
  out.headers.set('Strict-Transport-Security', 'max-age=31536000')
  out.headers.set('X-Content-Type-Options', 'nosniff')
  out.headers.set('X-Frame-Options', 'SAMEORIGIN')
  out.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  out.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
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
