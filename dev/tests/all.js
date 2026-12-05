const { serve, stub } = require('./lib.js'); const { chromium, devices } = require('playwright');
const pre = process.argv[2] || 'all';
(async () => {
  const srv = await serve(8155); const b = await chromium.launch(); const day = 864e5;
  const rows = Array.from({length:30},(_, i) => ({ token: 'tok' + i + 'AAAA', name: 'File '+i+'.mov', size: 5e8, mime: 'video/quicktime', created_at: new Date(Date.now() - i * day).toISOString(), expires: new Date(Date.now() + 5 * day).toISOString(), downloads: i, source: 'link', path: 'pro/u/' + i, paths: ['pro/u/' + i] }));
  const pages = [['send','/'],['drive','/#drive'],['mine','/#mine'],['brand','/#brand'],['studio','/studio/'],['settings','/studio/#settings'],['admin','/#admin'],['sadmin','/studio/#admin'],['stra','/studio/#settings/tr'],['smail','/studio/#settings/mail'],['ssto','/studio/#settings/sto']];
  for (const vp of ['d','p']) {
    const ctx = await b.newContext(vp==='d'?{ viewport: { width: 1440, height: 900 } }:{...devices['iPhone 13']}); await stub(ctx, 'pro');
    await ctx.route(/rpc\/roar_my_transfers/, rt => rt.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(rows) }));
    for (const [n,u] of pages) { if (process.argv[3] && !process.argv[3].split(',').includes(n)) continue;
      const p = await ctx.newPage(); p.on('pageerror', e => console.log('ERR', n, e.message));
      await p.goto('http://localhost:8155'+u, { waitUntil: 'networkidle' }); await p.waitForTimeout(2200);
      const sh = await p.evaluate(()=>[document.scrollingElement.scrollHeight, innerHeight, document.scrollingElement.scrollWidth, innerWidth]);
      console.log(vp, n, JSON.stringify(sh));
      await p.screenshot({path:`${pre}-${vp}-${n}.png`}); await p.close();
    }
    await ctx.close();
  }
  await b.close(); srv.close();
})();
