// Shared test bed for the RoarTransfer audit: a static server that answers like GitHub Pages (404.html for what is missing),
// and Supabase stubs so the pages run without touching the live project. Nothing here writes to production.
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = process.env.RT_ROOT || path.resolve(__dirname, '../..');
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', webp: 'image/webp', svg: 'image/svg+xml', woff2: 'font/woff2', png: 'image/png', jpg: 'image/jpeg', xml: 'application/xml', txt: 'text/plain', json: 'application/json' };
function serve(port) {
  return new Promise(res => {
    const srv = http.createServer((q, r) => {
      let u = decodeURIComponent(q.url.split('?')[0]);
      let f = path.join(ROOT, u);
      if (fs.existsSync(f) && fs.statSync(f).isDirectory()) {
        if (!u.endsWith('/')) { r.writeHead(301, { Location: u + '/' }); return r.end() }
        f = path.join(f, 'index.html');
      }
      fs.readFile(f, (e, b) => {
        if (e) { const nf = fs.readFileSync(path.join(ROOT, '404.html')); r.writeHead(404, { 'Content-Type': TYPES.html }); return r.end(nf) }
        const ext = path.extname(f).slice(1), h = { 'Content-Type': TYPES[ext] || 'application/octet-stream', 'Cache-Control': process.env.RT_CACHE || 'no-store' };
        // as GitHub Pages and Cloudflare serve it: text compressed
        if (process.env.RT_GZ && /^(html|js|css|svg|xml|txt|json)$/.test(ext) && /gzip/.test(q.headers['accept-encoding'] || '')) { h['Content-Encoding'] = 'gzip'; b = require('zlib').gzipSync(b) }
        r.writeHead(200, h);
        r.end(b);
      });
    }).listen(port, () => res(srv));
  });
}
const now = Math.floor(Date.now() / 1000);
const user = { id: '11111111-1111-4111-8111-111111111111', email: 'nina@example.com', aud: 'authenticated', role: 'authenticated', app_metadata: {}, user_metadata: { name: 'Nina' }, created_at: '2026-01-01T00:00:00Z' };
const session = { access_token: 'x.eyJzdWIiOiJ1MSJ9.y', refresh_token: 'r', token_type: 'bearer', expires_in: 3600, expires_at: now + 3600, user };
const PID = '22222222-2222-4222-8222-222222222222';
const projects = [
  { id: PID, title: 'Night Ferry', artist: 'Mira Vale', owner: user.id, cover: null, updated_at: '2026-11-30T10:00:00Z', created_at: '2026-11-01T10:00:00Z', credits: null },
  { id: '33333333-3333-4333-8333-333333333333', title: 'Summer Tape', artist: 'The Coast', owner: 'u2', cover: null, updated_at: '2026-11-28T10:00:00Z', created_at: '2026-11-02T10:00:00Z', credits: null }];
const day = 86400e3;
const transfers = [0, 1, 2, 3].map(i => ({ token: 'tok' + i + 'AAAA', name: ['Final grade v2.mov', 'Stills.zip', 'Mix 03.wav', 'Poster.png'][i], size: [2.4e9, 3.1e8, 5.2e7, 4.1e6][i], mime: ['video/quicktime', 'application/zip', 'audio/wav', 'image/png'][i], created_at: new Date(Date.now() - (i + 1) * day).toISOString(), expires_at: new Date(Date.now() + (i === 3 ? -1 : 5 - i) * day).toISOString(), downloads: i * 2, max_downloads: null, has_password: i === 1, stopped_at: null, source: 'link', title: '' }));
// mode: 'pro' | 'free' | 'out'
async function stub(ctx, mode, log) {
  const pro = mode === 'pro';
  if (mode !== 'out') await ctx.addInitScript(s => { try { localStorage.setItem('roarme-auth-2', s) } catch (e) {} }, JSON.stringify(session));
  await ctx.route(/supabase\.co\//, async rt => {
    const q = rt.request(), u = q.url(); let body = '[]', status = 200;
    const one = /vnd\.pgrst\.object/.test(q.headers()['accept'] || '');
    if (log) log(q.method() + ' ' + u.replace(/^https:\/\/[^/]+/, '').slice(0, 110));
    if (u.includes('/realtime/')) return rt.abort();
    if (u.includes('/auth/v1/user')) body = JSON.stringify(user);
    else if (u.includes('/auth/v1/token')) body = JSON.stringify(session);
    else if (u.includes('/auth/v1/factors') || u.includes('/auth/v1/logout')) body = '{}';
    else if (u.includes('/rpc/roar_transfer_pro_me')) body = pro ? 'true' : 'false';
    else if (u.includes('/rpc/roar_is_admin')) body = pro ? 'true' : 'false';
    else if (u.includes('/rpc/roar_my_transfers')) body = JSON.stringify(transfers);
    else if (u.includes('/rpc/roar_site_hit')) body = 'null';
    else if (u.includes('/rpc/roar_admin_transfer_stats') || u.includes('/rpc/roar_site_stats')) body = '{}';
    else if (u.includes('/rpc/')) body = '[]';
    else if (u.includes('/rest/v1/roarstudio_projects')) body = one ? JSON.stringify(projects[0]) : /[?&]id=eq\./.test(u) ? JSON.stringify([projects[0]]) : JSON.stringify(pro ? projects : []);
    else if (u.includes('/rest/v1/roarstudio_tracks')) body = JSON.stringify([{ id: '44444444-4444-4444-8444-444444444444', project_id: PID, folder_id: null, title: 'Night Ferry (mix)', position: 0, kind: 'audio', created_at: '2026-11-02T10:00:00Z' }]);
    else if (u.includes('/rest/v1/roarstudio_members')) body = JSON.stringify([{ project_id: PID, user_id: user.id, role: 'owner' }]);
    else if (u.includes('/rest/v1/roar_transfer_backgrounds')) body = '[]';
    else if (u.includes('/functions/v1/roartransfer-r2')) body = JSON.stringify({ pro: pro, slug: 'nina', received: [], name: 'Nina' });
    else if (u.includes('/functions/v1/roartransfer-pro')) body = JSON.stringify({ pro: pro, admin: pro, brand: { name: 'Nina Films', logo: '', bgs: [], style: {} }, people: [] });
    else if (u.includes('/functions/v1/roarstudio')) body = JSON.stringify({ bytes: 3.2e9, ok: true, projects: [], kinds: {}, list: [], rows: [], people: [], items: [] });
    else if (u.includes('/functions/v1/roar-transfer-get')) return rt.fallback();
    else if (one) { body = 'null'; }
    await rt.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body });
  });
}
module.exports = { serve, stub, user, session, PID, ROOT };
