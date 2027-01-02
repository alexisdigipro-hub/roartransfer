// Opens the window in a browser with the made-up library (test/mock.js). DEMO=<folder with items.json, p/ and t/> node test/window.cjs <out> [scale]
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), http = require('http')
const DEMO = process.env.DEMO, SRC = path.join(__dirname, '..', 'src')
exports.open = async (o = {}) => {
  const items = fs.readFileSync(path.join(DEMO, 'items.json'), 'utf8')
  const srv = http.createServer((q, r) => {
    const u = decodeURIComponent(q.url.split('?')[0]), f = /^\/[pt]\//.test(u) ? path.join(DEMO, u) : path.join(SRC, u === '/' ? 'index.html' : u)
    if (!fs.existsSync(f)) { r.writeHead(404); return r.end() }
    const t = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' }[path.extname(f)]
    let b = fs.readFileSync(f)
    if (t === 'text/html') b = String(b).replace('<script src="words.js">', `<script>window.DEMO=${items};Object.assign(window,${JSON.stringify(o.win || {})});${o.lang ? `localStorage.setItem('rp',localStorage.getItem('rp')||'{"lang":"${o.lang}"}')` : ''}</script><script>${fs.readFileSync(path.join(__dirname, 'mock.js'))}</script><script src="words.js">`)
    r.writeHead(200, { 'content-type': t + (t.startsWith('text') ? '; charset=utf-8' : '') }); r.end(b)
  })
  await new Promise((d) => srv.listen(0, d))
  const br = await chromium.launch(), pg = await br.newPage({ viewport: { width: o.w || 1440, height: o.h || 900 }, deviceScaleFactor: o.scale || 1, locale: o.locale || 'en-GB' })
  const errors = []; pg.on('pageerror', (e) => errors.push(String(e))); pg.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  await pg.goto(`http://localhost:${srv.address().port}/`); await pg.waitForTimeout(900)
  return { pg, errors, end: async () => { await br.close(); srv.close() } }
}
