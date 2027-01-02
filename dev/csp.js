/* The content policy of every page (site audit, 28 Dec 2026): which code may run and whom the page may speak to. Run by build.sh.
   It is a <meta> in each page and not a header, because it carries the fingerprint of the page's own inline scripts: page and
   fingerprints always travel together. A new outside address (a font, a player, a storage) has to be added here first, and
   on...="" attributes in HTML do not run: use a listener, or data-gone (home.js, studio/app.js) for a picture that did not load. */
const fs = require('fs'), path = require('path'), { createHash } = require('crypto')
const root = path.join(__dirname, '..'), SB = 'https://bzmjhbnwhdwmncxkqkdl.supabase.co', R2 = 'https://*.r2.cloudflarestorage.com'
const pages = (d) => fs.readdirSync(path.join(root, d), { withFileTypes: true }).flatMap((e) => /^(\.|dev$|node_modules$|cloudflare$)/.test(e.name) ? [] : e.isDirectory() ? pages(path.join(d, e.name)) : /\.html$/.test(e.name) ? [path.join(d, e.name)] : [])
for (const p of pages('')) {
  const f = path.join(root, p), was = fs.readFileSync(f, 'utf8'), s = was.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>\n?/, '')
  const own = [...s.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)].filter((m) => !/\bsrc=|ld\+json/.test(m[1]) && m[2]).map((m) => `'sha256-${createHash('sha256').update(m[2]).digest('base64')}'`)
  const csp = ["default-src 'self'", `script-src 'self' https://cdn.jsdelivr.net/npm/@supabase/ ${[...new Set(own)].join(' ')}`.trim(),
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com", "font-src 'self' data: https://fonts.gstatic.com", "img-src 'self' data: blob: https:",
    `media-src 'self' data: blob: ${SB} ${R2}`, `connect-src 'self' data: blob: ${SB} ${SB.replace('https', 'wss')} ${R2} https://fonts.googleapis.com https://fonts.gstatic.com https://hub.themadlions.com/api/visit`,
    "frame-src 'self' blob: https://open.spotify.com https://suno.com https://*.suno.com", "worker-src 'self' blob:", "object-src 'none'", "base-uri 'self'", "form-action 'self'"].join('; ')
  const out = s.replace(/(<meta charset="utf-8">\n?)/i, (m) => m.replace(/\n?$/, '\n') + `<meta http-equiv="Content-Security-Policy" content="${csp}">\n`)
  if (out === s) { console.error('no <meta charset="utf-8"> in ' + p); process.exit(1) }
  if (out !== was) fs.writeFileSync(f, out)
}
