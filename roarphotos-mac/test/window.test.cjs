// Every screen and every action of the window, in a browser with the made-up library: DEMO=<folder> node test/window.test.cjs [folder for pictures]
const { open } = require('./window.cjs'), assert = require('assert'), OUT = process.argv[2]
const shot = (p, n) => OUT && p.screenshot({ path: `${OUT}/${n}.png` })
;(async () => {
  let a = await open({ lang: 'en' }), p = a.pg
  const last = (c) => p.evaluate((c) => window.CALLS.filter((x) => x[0] === c).pop()?.[1], c), txt = (s) => p.locator(s).innerText(), wait = () => p.waitForTimeout(350)
  const say = (w) => p.locator('#menu button', { hasText: w }).click(), t = p.locator('.t')
  const all = await t.count(); assert(all > 30)
  for (const [v, n] of [['photos', 'Photos'], ['videos', 'Videos'], ['favs', 'Favourites'], ['hidden', 'Hidden'], ['all', 'All']]) { await p.click(`[data-view=${v}]`); await wait(); assert.equal(await txt('#title'), n); assert.equal(await p.locator('[data-view].on').count(), 1) }
  // filters
  await p.locator('#f-stars button').nth(4).click(); await wait(); assert.equal((await last('query')).filter.min_rating, 5); await p.locator('#f-stars button').nth(4).click(); await wait()
  await p.locator('#f-label button').nth(0).click(); await wait(); assert.equal((await last('query')).filter.label, 'red'); await p.locator('#f-label button').nth(0).click()
  await p.selectOption('#f-cam', { index: 1 }); await wait(); assert((await last('query')).filter.camera)
  await p.fill('#q', 'zzz'); await wait(); await wait(); assert(await p.locator('#e-clear').isVisible()); await shot(p, 'nomatch'); await p.click('#e-clear'); await wait(); assert.equal(await p.locator('#empty').isHidden(), true)
  await p.click('#sort'); await wait(); assert.equal((await last('query')).filter.asc, true); await p.click('#sort'); await wait()
  await p.locator('#zoom').fill('300'); await wait(); await shot(p, 'large'); await p.locator('#zoom').fill('170'); await wait()
  // choosing, and what can be done with the chosen
  await t.nth(0).locator('.ck').click({ force: true }); await t.nth(3).click({ modifiers: ['Shift'] }); assert.equal(await txt('#sel-n'), '4 selected')
  await p.keyboard.press('4'); await wait(); assert.equal((await last('set_rating')).value, 4)
  await p.keyboard.press('9'); await wait(); assert.equal((await last('set_label')).value, 'blue'); await p.keyboard.press('f'); await wait(); assert((await last('set_fav')).ids.length === 4)
  await p.click('#sel-album'); await wait(); await shot(p, 'albums'); await say('New album'); await p.fill('#m-in', 'Test'); await shot(p, 'modal'); await p.click('#m-ok'); await wait(); assert.equal((await last('album_create')).name, 'Test'); assert.equal(await p.locator('#albums .row').count(), 3)
  await p.click('#sel-export'); await wait(); assert.equal(await txt('#toast'), '4 copies in Selects'); await shot(p, 'toast')
  await p.keyboard.press('c'); await wait(); assert.equal(await p.locator('.c-cell').count(), 4); await shot(p, 'compare4'); await p.locator('.c-cell').first().click({ position: { x: 200, y: 150 } }); await wait(); await shot(p, 'compare100'); await p.keyboard.press('Escape')
  await p.keyboard.press('h'); await wait(); assert.equal(await p.evaluate(() => document.getElementById('n-hidden').textContent), '4')
  await p.click('[data-view=hidden]'); await wait(); assert.equal(await t.count(), 4); await t.nth(0).locator('.ck').click({ force: true }); assert.equal(await txt('#sel-hide'), 'Show again'); await p.click('#sel-hide'); await wait()
  await p.locator('#albums .row').nth(0).click(); await wait(); await t.nth(0).click({ button: 'right' }); await wait(); await shot(p, 'menu'); await say('Take out'); await wait(); assert(await last('album_remove'))
  await p.locator('#albums .row').nth(0).click({ button: 'right' }); await say('Rename'); await p.fill('#m-in', 'Renamed'); await p.keyboard.press('Enter'); await wait(); assert((await txt('#albums')).includes('Renamed'))
  await p.locator('#sources .row').nth(3).click(); await wait(); await p.locator('#sources .row').nth(3).click({ button: 'right' }); await say('Remove'); await wait(); await shot(p, 'remove'); await p.click('#m-no')
  // one photograph
  await p.click('[data-view=all]'); await wait(); await t.nth(0).click(); await wait(); assert(await p.locator('#viewer').isVisible()); await shot(p, 'viewer')
  await p.keyboard.press('ArrowRight'); await wait(); assert((await txt('#v-name')).includes('2 of')); await p.keyboard.press('i'); await wait(); assert((await txt('#info')).includes('Camera')); await shot(p, 'info'); await p.keyboard.press('i')
  await p.locator('#stage img').last().click(); await wait(); assert(await p.locator('#stage.zoom').count()); await shot(p, 'zoom'); await p.locator('#stage img').last().click({ force: true }); await wait()
  await p.locator('#v-stars button').nth(1).click(); await wait(); assert.equal((await last('set_rating')).value, 2)
  await p.keyboard.press('Delete'); await wait(); await p.click('#m-ok'); await wait(); assert.equal((await last('move_to_trash')).ids.length, 1); await p.keyboard.press('Escape'); await p.keyboard.press('Escape')
  // the background job, an update, a dropped folder, the other language
  await p.evaluate(() => { FIRE('job', { phase: 'scan', source: 'Iceland', done: 120, total: 480 }); FIRE('update', { status: 'ready', version: '1.0.9' }) }); await wait(); await shot(p, 'job')
  await p.click('#upd'); assert(await p.evaluate(() => CALLS.some((c) => c[0] === 'update_install')))
  await p.evaluate(() => FIRE('tauri://drag-enter')); await wait(); await shot(p, 'drop'); await p.evaluate(() => FIRE('tauri://drag-drop', { paths: ['/Volumes/X'] })); await wait(); assert.equal(await p.locator('.drop-hint').count(), 0)
  await p.click('#set-open'); await p.click('[data-lang=el]'); await wait(); await shot(p, 'settings-el'); await p.click('#set-x'); await wait(); assert.equal(await txt('#title'), 'Όλα'); assert.equal(await txt('#upd'), 'Επανεκκίνηση για ενημέρωση')
  const latin = await p.evaluate(() => [...document.querySelectorAll('[data-t],[title],.day,.month')].filter((e) => e.offsetParent).map((e) => e.dataset.t ? e.textContent : e.title || e.textContent).filter((x) => /[a-z]{4}/.test(x) && !/Volumes/.test(x))); assert.deepEqual(latin, [])
  assert.deepEqual(a.errors, []); await a.end()
  // small window, Greek, with everything in the bar
  a = await open({ lang: 'el', w: 960, h: 620 }); p = a.pg; await p.locator('.t').nth(0).locator('.ck').click({ force: true }); await p.locator('.t').nth(1).click(); await p.waitForTimeout(400); await shot(p, 'small')
  const over = await p.evaluate(() => ['.selbar', '.top', '.appbar'].filter((s) => { const e = document.querySelector(s); return e.scrollWidth > e.clientWidth + 1 })); assert.deepEqual(over, []); await a.end()
  // nobody's library yet: English for a stranger, the two ways in, no folder twice
  a = await open({ win: { EMPTY: true } }); p = a.pg; await shot(p, 'empty'); assert((await p.locator('#empty').innerText()).includes('in one place')); await p.click('#e-pics'); await p.waitForTimeout(300); assert.equal((await p.evaluate(() => CALLS.find((c) => c[0] === 'add_source')[1].path)), '/Users/you/Pictures'); await a.end()
  a = await open({ win: { EMPTY: true, REFUSE: 'inside:/Volumes/SHOOTS' } }); p = a.pg; await p.click('#e-add'); await p.waitForTimeout(300); assert((await p.locator('#toast').innerText()).startsWith('Already in the library')); assert.deepEqual(a.errors, []); await a.end()
  // settings: a look that finds nothing, one that fails, one that finds a version; the keys and Esc
  a = await open({ lang: 'en', win: { LIC: { selling: true, ok: true, state: 'active', key: 'RFX-••••-••••-••••-NPQR' } } }); p = a.pg
  await p.keyboard.press('Meta+,'); await p.waitForTimeout(200); await shot(p, 'settings'); assert.equal(await p.locator('#ver').innerText(), 'RoarPhotos 1.0.0'); assert.equal(await p.locator('#sub-st').innerText(), 'Active')
  await p.click('#up-go'); await p.waitForTimeout(200); assert.equal(await p.locator('#up-st').innerText(), 'You have the newest version.')
  await p.evaluate(() => FIRE('update', { status: 'error', version: '', error: 'x' })); assert((await p.locator('#up-st').innerText()).startsWith('It could not look'))
  await p.evaluate(() => FIRE('update', { status: 'ready', version: '1.0.9' })); await shot(p, 'settings-ready'); await p.click('#up-go'); assert(await p.evaluate(() => CALLS.some((c) => c[0] === 'update_install')))
  await p.click('#sub'); assert(await p.locator('#lic').isVisible()); await p.keyboard.press('Escape'); assert(await p.locator('#lic').isHidden() && await p.locator('#set').isVisible()); await p.keyboard.press('Escape'); assert(await p.locator('#set').isHidden())
  await p.evaluate(() => FIRE('settings', 'update')); assert(await p.locator('#set').isVisible()); assert.deepEqual(a.errors, []); await a.end()
  // the subscription: what it holds asks for it, what belongs to the person never does
  const none = { selling: true, ok: false, state: 'none', key: '' }
  a = await open({ lang: 'en', win: { LIC: none } }); p = a.pg
  const did = (c) => p.evaluate((c) => CALLS.some((x) => x[0] === c), c), lic = p.locator('#lic'), shut = async () => { assert(await lic.isVisible()); await p.click('#lic-x'); assert(await lic.isHidden()) }
  await p.locator('.t').nth(0).locator('.ck').click({ force: true }); await p.locator('.t').nth(2).click({ modifiers: ['Shift'] })
  await p.keyboard.press('4'); await p.waitForTimeout(200); await shot(p, 'sub-none'); await shut(); await p.keyboard.press('7'); await shut(); await p.keyboard.press('f'); await shut(); await p.keyboard.press('c'); await shut(); await p.click('#sel-album'); await shut(); await p.click('#album-new'); await shut()
  for (const c of ['set_rating', 'set_label', 'set_fav', 'album_create']) assert(!await did(c), c)
  await p.click('#sel-export'); await p.waitForTimeout(200); assert(await did('export') && await lic.isHidden()); await p.keyboard.press('h'); await p.waitForTimeout(200); assert(await did('set_hidden') && await lic.isHidden())
  await p.locator('.t').nth(0).click(); await p.waitForTimeout(200); assert(await p.locator('#viewer').isVisible()); await p.keyboard.press('Escape')
  await p.click('#set-open'); await p.click('#sub'); await p.fill('#lic-key', 'RFX-ZZZZ-ZZZZ-ZZZZ-ZZZZ'); await p.click('#lic-ok'); await p.waitForTimeout(200); assert.equal(await p.locator('#lic-err').innerText(), 'This licence key does not exist.')
  await p.fill('#lic-key', 'RFX-ABCD-EFGH-JKLM-NPQR'); await p.keyboard.press('Enter'); await p.waitForTimeout(300); assert(await lic.isHidden()); assert.equal(await p.locator('#sub-st').innerText(), 'Active'); await p.click('#set-x')
  await p.locator('.t').nth(0).locator('.ck').click({ force: true }); await p.keyboard.press('4'); await p.waitForTimeout(200); assert(await did('set_rating'))
  await p.click('#set-open'); await p.click('#sub'); await p.waitForTimeout(300); assert((await lic.innerText()).includes('renews on 2 February 2027')); await shot(p, 'sub-on')
  await p.evaluate(() => { window.PLAN = { plan: 'month', cancels_at: '2027-02-02T10:00:00Z' } }); await p.click('#lic-x'); await p.click('#sub'); await p.waitForTimeout(200); assert((await lic.innerText()).includes('stops on')); await p.click('#lic [data-go=cancel]'); await p.waitForTimeout(300); assert((await lic.innerText()).includes('renews'))
  await p.click('#lic-leave'); await p.waitForTimeout(200); assert((await lic.innerText()).includes('by subscription')); assert.deepEqual(a.errors, []); await a.end()
  a = await open({ lang: 'el', win: { LIC: { ...none, state: 'ended' } } }); await a.pg.click('#set-open'); await a.pg.click('#sub'); await a.pg.waitForTimeout(400); await shot(a.pg, 'sub-el'); assert((await a.pg.locator('#lic').innerText()).includes('έληξε')); await a.end()
  a = await open({ lang: 'en' }); await a.pg.click('#set-open'); assert(await a.pg.locator('#sub').isHidden()); await a.end()
  // someone who had RoarPhotos before, when it was only Greek, still finds it Greek
  a = await open({ lang: '' }); p = a.pg; await p.evaluate(() => localStorage.setItem('rp', '{"tile":200}')); await p.reload(); await p.waitForTimeout(500); assert.equal(await p.locator('#title').innerText(), 'Όλα'); await a.end()
  console.log('ok')
})().catch((e) => { console.error(e); process.exit(1) })
