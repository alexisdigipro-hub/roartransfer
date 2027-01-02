const { serve, stub } = require('./lib.js'); const { chromium } = require('playwright');
const pairs = [['/', '#tabs a.tab-studio:not(.tab-set)', 'send-studio'], ['/studio/', '#rt-tabs a[href="../#mine"]', 'studio-mine'], ['/#mine', '#tab-set', 'mine-settings'], ['/studio/#settings', '#rt-tabs a[href="../"]', 'settings-send'], ['/#admin', '#tabs a.tab-studio:not(.tab-set)', 'admin-studio']];
(async () => { const srv = await serve(8168); const b = await chromium.launch(); const { execSync } = require('child_process');
  for (const [from, sel, nm] of pairs) {
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }); await stub(ctx, 'pro');
    await ctx.addInitScript(() => { try { localStorage.setItem('rt-nav', JSON.stringify({ d: true, b: true, s: true, a: true, p: true })); localStorage.setItem('rt-admin', '1') } catch (e) {} });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://localhost:8168' + from, { waitUntil: 'networkidle' }); await p.waitForTimeout(1300);
    await p.screenshot({ path: 'v6-' + nm + '-0.png' });
    const el = await p.$(sel); if (!el) { console.log(nm, 'NO', sel); await ctx.close(); continue }
    await el.click();
    for (let i = 1; i < 8; i++) { await p.waitForTimeout(45); try { await p.screenshot({ path: 'v6-' + nm + '-' + i + '.png' }) } catch (e) {} }
    await p.waitForTimeout(1200); await p.screenshot({ path: 'v6-' + nm + '-8.png' });
    console.log(nm, p.url(), errs.join('|')); await ctx.close() }
  await b.close(); srv.close(); })();
