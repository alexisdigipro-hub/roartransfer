/* The look of the whole site from Admin > Design (Alex, 3 Dec: "a place where I can change the frames, the letters, the menu").
   One row in roar_site_design (key 'site'), read by everyone, written by admins. Only what was changed is laid over the site's
   own styles; nothing set = the site as it is. Kept on this device (rt-design) so a page wears it before its first frame. */
(function () {
  var URL_ = 'https://bzmjhbnwhdwmncxkqkdl.supabase.co', KEY = 'sb_publishable_7mQ3e0NH5lCmdoIKx2-FUA_EgCoXx9X'
  // [key, label, kind, min, max, step, the site's own value]
  var FIELDS = [
    ['frameR', 'Big windows: corners', 'range', 0, 48, 1, 26, 'px'],
    ['boxR', 'Boxes and rows: corners', 'range', 0, 36, 1, 18, 'px'],
    ['pillR', 'Buttons and menus: roundness', 'range', 0, 30, 1, 30, ''],
    ['rim', 'Edge line', 'range', 0, 40, 1, 12, '%'],
    ['shadow', 'Shadow', 'range', 0, 80, 1, 28, '%'],
    ['blur', 'Window blur', 'range', 0, 60, 1, 34, 'px'],
    ['glass', 'Box glass', 'range', 0, 30, 1, 10, '%'],
    ['tint', 'Window darkness', 'range', 0, 80, 1, 0, '%'],
    ['title', 'Title size', 'range', 20, 64, 1, 40, 'px'],
    ['menu', 'Menu text size', 'range', 11, 18, 0.5, 14, 'px'],
    ['accent', 'Main colour', 'color', 0, 0, 0, '#e5302a', ''],
    ['l_send', 'Menu: Send', 'text', 0, 24, 0, 'Send', ''],
    ['l_mine', 'Menu: My Files', 'text', 0, 24, 0, 'My Files', ''],
    ['l_studio', 'Menu: Studio', 'text', 0, 24, 0, 'Studio', ''],
    ['l_settings', 'Menu: Settings', 'text', 0, 24, 0, 'Settings', '']
  ]
  var LABELS = {
    l_send: ['#tabs [data-go="send"]', '#rt-tabs a[href="../"]'],
    l_mine: ['#tab-mine', '#rt-tabs a[href="../#mine"]'],
    l_studio: ['#tab-studio', '#rt-tabs a[href="./"]'],
    l_settings: ['#tab-set', '#rt-tabs [data-set]']
  }
  var cur = {}
  try { cur = JSON.parse(localStorage.getItem('rt-design') || '{}') || {} } catch (e) { cur = {} }

  var has = function (v, k) { return v[k] != null && v[k] !== '' }
  function hexRgb(h) { var m = /^#?([0-9a-f]{6})$/i.exec(h || ''); if (!m) return null; var n = parseInt(m[1], 16); return [n >> 16 & 255, n >> 8 & 255, n & 255] }
  function css(v) {
    var R = [], IN = ':is(#view, .card)', GL = IN + ' :is(.glass, .trk, .proj, .scard, .stage, .notes, .mstats, .extras, .kpi, .hint, .files > li, .dock)'
    if (has(v, 'frameR')) R.push('#view, #view::before, #view::after, .card, .card::before, .card::after { border-radius: ' + v.frameR + 'px !important }')
    if (has(v, 'boxR')) R.push(GL + ', ' + GL + '::before { border-radius: ' + v.boxR + 'px !important } ' + IN + ' :is(.wave, .media, .ex-spec, .facts, .in, textarea, .nsearch) { border-radius: ' + Math.max(0, v.boxR - 4) + 'px !important }')
    if (has(v, 'pillR')) { var p = v.pillR >= 30 ? '999px' : v.pillR + 'px'; R.push(':is(.btn, .pill, .seg, .seg button, .tabs, .tabs button, .tabs a, .tabs::before, .rt-tabs, .rt-tabs a, .lens-group, .lens-group button, .lens, .chips button, .ico, .play, .rt-who, .who, .rt-lang, .lang) { border-radius: ' + p + ' !important }') }
    if (has(v, 'rim')) R.push(GL + ' { border: 1px solid rgba(255,255,255,' + (v.rim / 100) + ') !important }')
    if (has(v, 'shadow')) R.push(GL + ' { box-shadow: 0 12px 34px -6px rgba(0,0,0,' + (v.shadow / 100) + ') !important } :is(#view, .card)::after { box-shadow: 0 30px 70px -20px rgba(0,0,0,' + Math.min(1, v.shadow / 50) + ') !important }')
    if (has(v, 'blur')) R.push(':is(#view, .card)::before { -webkit-backdrop-filter: blur(' + v.blur + 'px) saturate(160%) !important; backdrop-filter: blur(' + v.blur + 'px) saturate(160%) !important }')
    if (has(v, 'glass')) R.push(IN + ' :is(.glass, .trk, .proj, .scard, .kpi, .files > li, .dock):not(:is(.stage, .notes, .mstats, .extras)) { background: linear-gradient(180deg, rgba(255,255,255,' + (v.glass / 100) + '), rgba(255,255,255,' + (v.glass / 220) + ')) !important }')
    if (has(v, 'tint')) R.push(':is(#view, .card)::before { background-color: rgba(8,8,10,' + (v.tint / 100) + ') !important }')
    if (has(v, 'title')) R.push(IN + ' h1 { font-size: ' + v.title + 'px !important }')
    if (has(v, 'menu')) R.push('.tabs button, .tabs a, .rt-tabs a { font-size: ' + v.menu + 'px !important }')
    var c = has(v, 'accent') && hexRgb(v.accent)
    if (c) { var rgb = c.join(','); R.push(':root { --red: ' + v.accent + '; --red-hi: ' + v.accent + '; --acc-rgb: ' + rgb + ' } :is(.btn, .pill, button).main, .btn.main:hover { background: ' + v.accent + ' !important; border-color: rgba(255,255,255,.18) !important; box-shadow: 0 10px 28px -8px rgba(' + rgb + ', .7) !important }') }
    return R.join('\n')
  }
  function paintLabels(v) {
    for (var k in LABELS) {
      if (!has(v, k)) continue
      LABELS[k].forEach(function (q) { var e = document.querySelector(q); if (e && e.textContent !== v[k]) e.textContent = v[k] })
    }
  }
  var watched = false
  function watchLabels() {
    if (watched || !window.MutationObserver) return
    var boxes = ['tabs', 'rt-tabs'].map(function (id) { return document.getElementById(id) }).filter(Boolean)
    if (!boxes.length) return
    watched = true
    var mo = new MutationObserver(function () { paintLabels(cur) })
    boxes.forEach(function (b) { mo.observe(b, { childList: true, characterData: true, subtree: true }) })
  }
  function apply(v) {
    cur = v || {}
    var st = document.getElementById('rt-design')
    if (!st) { st = document.createElement('style'); st.id = 'rt-design'; (document.head || document.documentElement).appendChild(st) }
    st.textContent = css(cur)
    if (document.readyState !== 'loading') { paintLabels(cur); watchLabels() }
  }
  apply(cur)
  document.addEventListener('DOMContentLoaded', function () { paintLabels(cur); watchLabels() })
  // the newest from the server; a page that is editing keeps its own until it saves
  var editing = false
  fetch(URL_ + '/rest/v1/roar_site_design?key=eq.site&select=value', { headers: { apikey: KEY, Authorization: 'Bearer ' + KEY } })
    .then(function (r) { return r.ok ? r.json() : [] })
    .then(function (rows) {
      var v = (rows && rows[0] && rows[0].value) || {}
      try { localStorage.setItem('rt-design', JSON.stringify(v)) } catch (e) {}
      if (!editing) apply(v)
    }).catch(function () {})

  window.rtDesign = {
    FIELDS: FIELDS,
    get: function () { return JSON.parse(JSON.stringify(cur)) },
    preview: function (v) { editing = true; apply(v) },
    // sb: the page's signed-in Supabase client (an admin)
    save: function (sb, v) {
      return sb.from('roar_site_design').upsert({ key: 'site', value: v, updated_at: new Date().toISOString() }).then(function (r) {
        if (r.error) throw r.error
        try { localStorage.setItem('rt-design', JSON.stringify(v)) } catch (e) {}
        apply(v); return v
      })
    }
  }
})()
