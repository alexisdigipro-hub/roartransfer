// RoarPhotos: the window. Everything it shows comes from the Rust side (lib.rs); nothing goes online.
(function () {
  'use strict'
  var T = window.__TAURI__
  var inv = function (c, a) { return T.core.invoke(c, a || {}) }
  var fileUrl = function (p) { return T.core.convertFileSrc(p) }
  var $ = function (id) { return document.getElementById(id) }
  var nf = function (n) { return Number(n || 0).toLocaleString(LOC()) }

  var LABELS = ['red', 'yellow', 'green', 'blue', 'purple']
  var LABEL_NAME = { red: 'Red', yellow: 'Yellow', green: 'Green', blue: 'Blue', purple: 'Purple' }
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
  var VIEW_NAME = { all: 'All', photos: 'Photos', videos: 'Videos', favs: 'Favourites', hidden: 'Hidden' }
  var STAR = '<svg viewBox="0 0 24 24"><path d="M12 2.6l2.8 6 6.500.8-4.800 4.500 1.200 6.500L12 17.200l-5.700 3.200 1.200-6.500L2.700 9.400l6.500-.8z"/></svg>'
  var FOLDER = '<svg viewBox="0 0 24 24"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>'

  var keep = (function () { try { return JSON.parse(localStorage.getItem('rp') || '{}') } catch (e) { return {} } })()
  // English is the app's own language, Greek the choice (words.js). Whoever had RoarPhotos while it spoke only Greek keeps Greek
  if (!keep.lang) { keep.lang = localStorage.getItem('rp') || (navigator.language || '').slice(0, 2) === 'el' ? 'el' : 'en'; save() }
  function LOC() { return keep.lang === 'el' ? 'el-GR' : 'en-GB' }
  function t(s, v) {
    var x = keep.lang === 'el' ? window.EL[s] || s : s
    return v ? x.replace(/\{(\w+)\}/g, function (_, k) { return k in v ? v[k] : _ }) : x
  }
  // one or many: t1(n, 'One photo', '{n} photos')
  function t1(n, one, many) { return t(n === 1 ? one : many, { n: nf(n) }) }
  function save() { try { localStorage.setItem('rp', JSON.stringify(keep)) } catch (e) {} }

  var S = {
    view: 'all', album: null, source: null,
    f: { text: '', min_rating: 0, label: '', camera: '', asc: !!keep.asc },
    items: [], at: new Map(), sel: new Set(), anchor: -1, cur: -1,
    thumbs: '', bump: {}, albums: [], sources: [], counts: {},
    secs: [], tileEl: new Map(), busy: false, vi: -1, info: !!keep.info
  }

  // ---------- the subscription (licence.rs). Stars, colours, albums and Compare are its work; seeing, searching, hiding,
  // opening, exporting and the Trash never stop, so nobody loses the way to their own photos

  S.lic = { selling: false, ok: true, state: 'none' }
  function gotLic(v) { S.lic = v; paintSet(); if (!$('lic').hidden && !($('lic-key') && $('lic-key').value && !v.ok)) subscription() }
  function may() { if (!S.lic.selling || S.lic.ok) return true; subscription(); return false }
  var WHY = {
    none: 'Stars, colours, albums and Compare need it. Your photos stay open to you, with or without it.',
    ended: 'Your subscription has ended. Your photos, stars and albums are all here. Subscribe again and the rest opens by itself.',
    revoked: 'This licence is no longer active. Your photos stay open to you.',
    device: 'This Mac was taken off your licence. Put the key in again to use it here.',
    unknown: 'The store does not know this key. Put it in again, as it is in the email.',
    offline: 'RoarPhotos has not reached the store for two weeks. Go online once and it opens by itself.'
  }
  function subscription() {
    var v = S.lic, c = $('lic-card'), day = function (x) { return new Date(x).toLocaleDateString(LOC(), { day: 'numeric', month: 'long', year: 'numeric' }) }
    c.innerHTML = '<h4>' + esc(t(v.ok ? 'Your subscription' : 'RoarPhotos by subscription')) + '</h4><p id="lic-why">' + esc(v.ok ? v.key : t(WHY[v.state] || WHY.none)) + '</p>' +
      (v.ok ? '<div class="row2" id="lic-plan"><button class="btn" data-go="card">' + esc(t('Change the card')) + '</button><button class="btn" data-go="cancel">' + esc(t('Cancel it')) + '</button></div>' +
        '<div class="row2"><button class="btn" id="lic-leave">' + esc(t('Remove from here')) + '</button><button class="btn" id="lic-x">' + esc(t('Close')) + '</button></div>'
        : '<button class="btn main wide" data-go="shop">' + esc(t('See it on roarstars.com')) + '</button><p class="or">' + esc(t('You have a key? It came by email.')) + '</p>' +
        '<input id="lic-key" spellcheck="false" autocomplete="off" placeholder="RFX-XXXX-XXXX-XXXX-XXXX"><div class="row2"><button class="btn" id="lic-x">' + esc(t('Not now')) + '</button><button class="btn" id="lic-ok">' + esc(t('Use the key')) + '</button></div>') +
      '<p class="err" id="lic-err" aria-live="polite"></p>'
    $('lic').hidden = false
    var err = function (x) { $('lic-err').textContent = t(String(x)) }
    c.querySelectorAll('[data-go]').forEach(function (b) { b.onclick = function () { inv('licence_go', { to: b.dataset.go }) } })
    $('lic-x').onclick = function () { $('lic').hidden = true }
    if (v.ok) {
      $('lic-leave').onclick = function () { inv('licence_leave').then(function (x) { gotLic(x); subscription() }, err) }
      inv('licence_manage').then(function (m) {
        if (!m || !S.lic.ok || !$('lic-plan')) return
        if (m.plan === 'lifetime') { $('lic-plan').remove(); $('lic-why').textContent = v.key + '\n' + t('It never ends.'); return }
        if (m.cancels_at) {
          $('lic-why').textContent = v.key + '\n' + t('It stops on {day}.', { day: day(m.cancels_at) })
          var b = c.querySelector('[data-go=cancel]'); b.textContent = t('Keep it')
          b.onclick = function () { inv('licence_resume').then(subscription, err) }
        } else if (m.renews_at) $('lic-why').textContent = v.key + '\n' + t('It renews on {day}.', { day: day(m.renews_at) })
      }).catch(function () {})
    } else {
      var use = function () {
        $('lic-ok').disabled = true; $('lic-err').textContent = ''
        inv('licence_activate', { key: $('lic-key').value }).then(function (x) { $('lic').hidden = true; gotLic(x); toast(t('Thank you. Everything is open.')) }, function (x) { $('lic-ok').disabled = false; err(x) })
      }
      $('lic-ok').onclick = use
      $('lic-key').onkeydown = function (e) { if (e.key === 'Enter') use() }
    }
  }
  // nothing behind the window hears the keys while it is open
  document.addEventListener('keydown', function (e) { if ($('lic').hidden) return; if (e.key === 'Escape') { $('lic').hidden = true; e.stopImmediatePropagation() } if (!$('lic').contains(e.target)) e.stopPropagation() }, true)

  // ---------- small helpers: toast, modal, menu

  var toastT
  function toast(msg, ms) {
    var t = $('toast'); t.textContent = msg; t.hidden = false
    clearTimeout(toastT); toastT = setTimeout(function () { t.hidden = true }, ms || 2600)
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] }) }

  function modal(o) {
    return new Promise(function (res) {
      var m = $('modal'), c = $('modal-card')
      c.innerHTML = '<h4>' + esc(o.title) + '</h4>' + (o.text ? '<p>' + esc(o.text) + '</p>' : '') +
        (o.input != null ? '<input id="m-in" spellcheck="false">' : '') +
        '<div class="row2"><button class="btn" id="m-no">' + esc(o.no || t('Cancel')) + '</button>' +
        '<button class="btn main" id="m-ok">' + esc(o.ok || 'OK') + '</button></div>'
      m.hidden = false
      var inp = $('m-in')
      if (inp) { inp.value = o.input; setTimeout(function () { inp.focus(); inp.select() }, 30) } else setTimeout(function () { $('m-ok').focus() }, 30)
      function done(v) { m.hidden = true; document.removeEventListener('keydown', key, true); res(v) }
      function key(e) {
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(null) }
        if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); done(inp ? inp.value : true) }
        e.stopPropagation()
      }
      document.addEventListener('keydown', key, true)
      $('m-no').onclick = function () { done(null) }
      $('m-ok').onclick = function () { done(inp ? inp.value : true) }
      m.onclick = function (e) { if (e.target === m) done(null) }
    })
  }

  function menu(x, y, list) {
    var m = $('menu'); m.innerHTML = ''
    list.forEach(function (it) {
      if (it === '-') { m.appendChild(document.createElement('hr')); return }
      var b = document.createElement('button'); b.textContent = it.label
      if (it.danger) b.className = 'danger'
      b.onclick = function () { closeMenu(); it.fn() }
      m.appendChild(b)
    })
    m.hidden = false
    var r = m.getBoundingClientRect()
    m.style.left = Math.min(x, innerWidth - r.width - 8) + 'px'
    m.style.top = Math.min(y, innerHeight - r.height - 8) + 'px'
  }
  function closeMenu() { $('menu').hidden = true }
  document.addEventListener('mousedown', function (e) { if (!$('menu').contains(e.target)) closeMenu() })

  // ---------- dates

  function parts(t) { return { y: +t.slice(0, 4), m: +t.slice(5, 7), d: +t.slice(8, 10) } }
  function dayTitle(at) {
    var p = parts(at), dt = new Date(p.y, p.m - 1, p.d), now = new Date()
    var today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    var diff = Math.round((today - dt) / 864e5)
    if (diff === 0) return t('Today')
    if (diff === 1) return t('Yesterday')
    return dt.toLocaleDateString(LOC(), { weekday: 'short', day: 'numeric', month: 'long', year: p.y === now.getFullYear() ? undefined : 'numeric' })
  }
  function longDate(t) {
    var p = parts(t), dt = new Date(p.y, p.m - 1, p.d, +t.slice(11, 13), +t.slice(14, 16))
    return dt.toLocaleDateString(LOC(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + ', ' + t.slice(11, 16)
  }
  function dur(s) {
    if (s == null) return ''
    s = Math.round(s); var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60
    return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0')
  }
  function size(b) {
    if (b > 1e9) return (b / 1e9).toFixed(2) + ' GB'
    if (b > 1e6) return (b / 1e6).toFixed(1) + ' MB'
    return Math.round(b / 1e3) + ' KB'
  }

  // ---------- loading

  function thumbUrl(id) { return fileUrl(S.thumbs + '/' + id + '.jpg') + (S.bump[id] ? '?v=' + S.bump[id] : '') }

  async function load(keepScroll) {
    var f = {
      view: S.view, album: S.album, source: S.source, text: S.f.text,
      min_rating: S.f.min_rating || null, label: S.f.label || null, camera: S.f.camera || null, asc: S.f.asc
    }
    var top = $('scroll').scrollTop
    S.items = await inv('query', { filter: f })
    S.at = new Map(); S.items.forEach(function (it, i) { S.at.set(it.id, i) })
    // keep what is still there selected
    var still = new Set(); S.sel.forEach(function (id) { if (S.at.has(id)) still.add(id) }); S.sel = still
    render()
    $('scroll').scrollTop = keepScroll ? top : 0
    paintSel()
  }

  async function side() {
    var r = await Promise.all([inv('counts'), inv('albums'), inv('sources'), inv('cameras')])
    S.counts = r[0]; S.albums = r[1]; S.sources = r[2]
    ;['favs', 'hidden'].forEach(function (k) { $('n-' + k).textContent = S.counts[k] ? nf(S.counts[k]) : '' })
    var al = $('albums'); al.innerHTML = ''
    if (!S.albums.length) al.innerHTML = '<div class="hint">' + t('None yet') + '</div>'
    S.albums.forEach(function (a) {
      var b = document.createElement('div'); b.className = 'row' + (S.view === 'album' && S.album === a.id ? ' on' : '')
      b.innerHTML = '<span class="cov"' + (a.cover ? ' style="background-image:url(\'' + thumbUrl(a.cover) + '\')"' : '') + '></span><span class="nm">' + esc(a.name) + '</span><span class="n">' + (a.count ? nf(a.count) : '') + '</span>'
      b.onclick = function () { go('album', a.id) }
      b.oncontextmenu = function (e) {
        e.preventDefault()
        menu(e.clientX, e.clientY, [
          { label: t('Rename…'), fn: async function () { if (!may()) return; var n = await modal({ title: t('Rename album'), input: a.name, ok: t('Save') }); if (n) { await inv('album_rename', { id: a.id, name: n }); side(); if (S.album === a.id) title() } } },
          { label: t('Delete album'), danger: true, fn: async function () { if (may() && await modal({ title: t('Delete “{name}”?', { name: a.name }), text: t('Only the album goes. The photos stay as they are.'), ok: t('Delete') })) { await inv('album_delete', { id: a.id }); if (S.album === a.id) go('all'); else side() } } }
        ])
      }
      al.appendChild(b)
    })
    var so = $('sources'); so.innerHTML = ''
    if (!S.sources.length) so.innerHTML = '<div class="hint">' + t('None yet') + '</div>'
    S.sources.forEach(function (s) {
      var nm = s.path.split('/').filter(Boolean).pop() || s.path
      var b = document.createElement('div'); b.className = 'row' + (s.online ? '' : ' off') + (S.view === 'source' && S.source === s.id ? ' on' : '')
      b.title = s.path + (s.online ? '' : '\n' + t('Not connected now'))
      b.innerHTML = FOLDER + '<span class="nm">' + esc(nm) + '</span><span class="n">' + (s.count ? nf(s.count) : '') + '</span>'
      b.onclick = function () { go('source', s.id) }
      b.oncontextmenu = function (e) {
        e.preventDefault()
        menu(e.clientX, e.clientY, [
          { label: t('Open in Finder'), fn: function () { inv('open_folder', { path: s.path }) } },
          { label: t('Look for new photos'), fn: function () { inv('rescan') } },
          '-',
          { label: t('Remove from the library'), danger: true, fn: async function () { if (await modal({ title: t('Remove “{name}”?', { name: nm }), text: t('The files stay on the disk. Their stars, colours and places in albums here are lost.'), ok: t('Remove') })) { await inv('remove_source', { id: s.id }); if (S.source === s.id) go('all'); else { side(); load(true) } } } }
        ])
      }
      so.appendChild(b)
    })
    var cam = $('f-cam'), was = cam.value
    cam.innerHTML = '<option value="">' + t('All cameras') + '</option>' + r[3].map(function (c) { return '<option>' + esc(c) + '</option>' }).join('')
    cam.value = r[3].indexOf(was) >= 0 ? was : ''; cam.classList.toggle('set', !!cam.value)
    document.querySelectorAll('[data-view]').forEach(function (b) { b.classList.toggle('on', b.dataset.view === S.view) })
  }

  function title() {
    var n = t(VIEW_NAME[S.view] || '')
    if (S.view === 'album') { var a = S.albums.find(function (x) { return x.id === S.album }); n = a ? a.name : t('Album') }
    if (S.view === 'source') { var s = S.sources.find(function (x) { return x.id === S.source }); n = s ? s.path.split('/').filter(Boolean).pop() : t('Folder') }
    $('title').textContent = n
    var p = 0, v = 0; S.items.forEach(function (it) { if (it.k === 'v') v++; else p++ })
    $('subtitle').textContent = [p && t1(p, '1 photo', '{n} photos'), v && t1(v, '1 video', '{n} videos')].filter(Boolean).join(', ')
    $('sel-unalbum').hidden = S.view !== 'album'
    $('sel-hide').textContent = S.view === 'hidden' ? t('Show again') : t('Hide')
  }

  function go(view, id) {
    S.view = view; S.album = view === 'album' ? id : null; S.source = view === 'source' ? id : null
    S.sel.clear(); S.cur = -1; S.anchor = -1
    side(); load().then(title)
  }

  // ---------- the grid: one section per day, tiles made when a section comes near the screen

  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { fill(e.target); io.unobserve(e.target) } })
  }, { root: $('scroll'), rootMargin: '1600px 0px' })

  function geom() {
    var w = $('grid').clientWidth || 800, tile = keep.tile || 170, gap = 6
    var cols = Math.max(1, Math.floor((w + gap) / (tile + gap)))
    var side = (w - gap * (cols - 1)) / cols
    return { cols: cols, side: side, gap: gap }
  }

  function render() {
    var g = $('grid'); g.innerHTML = ''; io.disconnect(); S.tileEl.clear(); S.secs = []
    var items = S.items, ym = '', y = ''
    var years = []
    $('empty').hidden = !!items.length; $('scroll').classList.toggle('none', !items.length); document.body.classList.toggle('nothing', !items.length && !S.sources.length)
    if (!items.length) { empty(); $('years').innerHTML = ''; title(); return }
    var G = geom()
    var frag = document.createDocumentFragment()
    for (var i = 0; i < items.length;) {
      var day = items[i].t.slice(0, 10), j = i
      while (j < items.length && items[j].t.slice(0, 10) === day) j++
      var m = day.slice(0, 7)
      if (m !== ym) {
        ym = m
        var h = document.createElement('h2'); h.className = 'month'; h.dataset.ym = m
        h.innerHTML = t(MONTHS[+m.slice(5, 7) - 1]) + ' <b>' + m.slice(0, 4) + '</b>'
        frag.appendChild(h)
        if (m.slice(0, 4) !== y) { y = m.slice(0, 4); years.push({ y: y, el: h }) }
      }
      var sec = document.createElement('div'); sec.className = 'sec'; sec._a = i; sec._b = j
      var n = j - i
      sec.innerHTML = '<div class="day"><span>' + esc(dayTitle(items[i].t)) + '<small>' + nf(n) + '</small></span><button class="pick">' + t('Select the day') + '</button></div>'
      var tiles = document.createElement('div'); tiles.className = 'tiles'
      var rows = Math.ceil(n / G.cols)
      tiles.style.height = (rows * G.side + (rows - 1) * G.gap) + 'px'
      sec.appendChild(tiles)
      frag.appendChild(sec); S.secs.push(sec)
      io.observe(sec)
      i = j
    }
    g.appendChild(frag)
    var yb = $('years'); yb.innerHTML = ''
    if (years.length > 1) years.forEach(function (o) {
      var b = document.createElement('button'); b.textContent = o.y
      b.onclick = function () { $('scroll').scrollTop = o.el.offsetTop - 8 }
      yb.appendChild(b)
    })
    title()
  }

  function fill(sec) {
    if (sec._done) return
    sec._done = true
    var tiles = sec.querySelector('.tiles'); tiles.style.height = ''
    var frag = document.createDocumentFragment()
    for (var i = sec._a; i < sec._b; i++) frag.appendChild(tile(S.items[i]))
    tiles.appendChild(frag)
  }

  function tile(it) {
    var d = document.createElement('div'); d.className = 't'; d.dataset.id = it.id
    S.tileEl.set(it.id, d)
    paintTile(d, it, true)
    return d
  }

  function paintTile(d, it, first) {
    if (first || !d.querySelector('img')) {
      d.innerHTML = ''
      d.classList.toggle('wait', it.th === 0)
      d.classList.toggle('bad', it.th === 2)
      d.dataset.ext = it.e
      if (it.th === 1) {
        var img = new Image(); img.decoding = 'async'; img.draggable = false
        img.onload = function () { img.classList.add('in') }
        img.src = thumbUrl(it.id)
        d.appendChild(img)
      }
      var ck = document.createElement('span'); ck.className = 'ck'; d.appendChild(ck)
    }
    var old = d.querySelectorAll('.shade,.dur,.badges,.hrt'); old.forEach(function (x) { x.remove() })
    if (it.k === 'v' || it.r || it.l) { var sh = document.createElement('span'); sh.className = 'shade'; d.appendChild(sh) }
    if (it.k === 'v') { var du = document.createElement('span'); du.className = 'dur'; du.textContent = dur(it.d); d.appendChild(du) }
    if (it.r || it.l) {
      var b = document.createElement('span'); b.className = 'badges'
      b.innerHTML = (it.l ? '<i class="lb l-' + it.l + '"></i>' : '') + (it.r ? '★'.repeat(it.r) : '')
      d.appendChild(b)
    }
    if (it.f) d.insertAdjacentHTML('beforeend', '<svg class="hrt" viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>')
    d.classList.toggle('sel', S.sel.has(it.id))
    d.classList.toggle('cur', S.items[S.cur] === it)
  }

  function repaint(ids) {
    ids.forEach(function (id) {
      var i = S.at.get(id), d = S.tileEl.get(id)
      if (i != null && d) paintTile(d, S.items[i], false)
    })
  }

  // the first page, for whoever opens it with nothing in it: two ways in, and what happens to the files
  function empty() {
    var e = $('empty'), h = function (s) { return esc(t(s)).replace(/\*(.+?)\*/, '<b>$1</b>') }
    if (!S.sources.length) {
      e.innerHTML = '<h2>' + h('Your photos and videos,') + '<br>' + h('*in one place*.') + '</h2><p>' + h('Choose where they are. RoarPhotos shows them by date and leaves every file where it is.') + '</p>' +
        '<div class="drops"><div class="dropc">' + FOLDER + '<b>' + h('A folder or a drive') + '</b><span>' + h('A shoot, an archive, an external drive.') + '</span><button class="btn main" id="e-add">' + h('Choose…') + '</button></div>' +
        '<div class="dropc"><svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="m4 18 5-5 4 4 3-3 4 4"/></svg><b>' + h('The Pictures folder') + '</b><span>' + h('The one every Mac has.') + '</span><button class="btn" id="e-pics">' + h('Add') + '</button></div></div>' +
        '<p class="note">' + h('You can also drop a folder anywhere on this window.') + ' ' + APPLE() + '</p>'
      $('e-add').onclick = addFolder
      $('e-pics').onclick = async function () { var p = await inv('pictures'); if (p) addPath(p) }
    } else if (S.busy && S.view === 'all') {
      e.innerHTML = '<h2>' + h('Reading your folders…') + '</h2><p>' + h('Photos show here as they are found.') + '</p>'
    } else {
      var any = S.f.text || S.f.min_rating || S.f.label || S.f.camera
      var say = any ? 'Try fewer filters or another word.' : S.view === 'album' ? 'Choose photos in the library and press Album.' : S.view === 'favs' ? 'Press F on a photo, or the heart.' : S.view === 'hidden' ? 'What you hide waits here.' : ''
      e.innerHTML = '<h2>' + h(any ? 'Nothing matches' : 'Nothing here yet') + '</h2>' + (say ? '<p>' + h(say) + '</p>' : '') +
        (any ? '<button class="btn" id="e-clear">' + h('Clear the filters') + '</button>' : say ? '' : '<p>' + APPLE() + '</p><button class="btn main" id="e-add">' + h('Add a folder') + '</button>')
      if (any) $('e-clear').onclick = clearFilters
      else if (!say) $('e-add').onclick = addFolder
    }
  }
  // the one thing that surprises people: what Apple's Photos keeps is inside its own library, which no other app should touch
  function APPLE() { return esc(t('Photos kept inside Apple’s Photos app do not show: export them to a folder first (File, Export).')) }

  var reflowT
  addEventListener('resize', function () { clearTimeout(reflowT); reflowT = setTimeout(reflow, 120) })
  function reflow() {
    var G = geom()
    S.secs.forEach(function (sec) {
      if (sec._done) return
      var rows = Math.ceil((sec._b - sec._a) / G.cols)
      sec.querySelector('.tiles').style.height = (rows * G.side + (rows - 1) * G.gap) + 'px'
    })
  }

  // years on the right follow the scroll
  $('scroll').addEventListener('scroll', function () {
    var yb = $('years').children; if (!yb.length) return
    var top = $('scroll').scrollTop + 40, cur = null
    document.querySelectorAll('#grid .month').forEach(function (h) { if (h.offsetTop <= top) cur = h.dataset.ym.slice(0, 4) })
    for (var i = 0; i < yb.length; i++) yb[i].classList.toggle('on', yb[i].textContent === (cur || yb[0].textContent))
  }, { passive: true })

  // ---------- selection

  function paintSel() {
    S.tileEl.forEach(function (d, id) { d.classList.toggle('sel', S.sel.has(id)); d.classList.toggle('cur', S.items[S.cur] && S.items[S.cur].id === id) })
    var n = S.sel.size
    $('selbar').hidden = !n
    if (!n) return
    $('sel-n').textContent = t1(n, '1 selected', '{n} selected')
    var its = Array.from(S.sel).map(function (id) { return S.items[S.at.get(id)] })
    var r = its.every(function (x) { return x.r === its[0].r }) ? its[0].r : 0
    var l = its.every(function (x) { return x.l === its[0].l }) ? its[0].l : ''
    stars($('sel-stars'), r, function (v) { rate(target(), v) })
    labels($('sel-labels'), l, function (v) { label(target(), v) })
    $('sel-fav').classList.toggle('on', its.every(function (x) { return x.f }))
    $('sel-compare').hidden = n < 2 || n > 4
  }

  function target() {
    if (S.sel.size) return Array.from(S.sel)
    if (S.cur >= 0 && S.items[S.cur]) return [S.items[S.cur].id]
    return []
  }

  function select(i, how) {
    var id = S.items[i].id
    if (how === 'toggle') { if (S.sel.has(id)) S.sel.delete(id); else S.sel.add(id); S.anchor = i }
    else if (how === 'range' && S.anchor >= 0) {
      var a = Math.min(S.anchor, i), b = Math.max(S.anchor, i)
      for (var k = a; k <= b; k++) S.sel.add(S.items[k].id)
    } else { S.sel.clear(); S.sel.add(id); S.anchor = i }
    S.cur = i
    paintSel()
  }

  $('grid').addEventListener('click', function (e) {
    var pick = e.target.closest('.pick')
    if (pick) {
      var sec = pick.closest('.sec'), all = true
      for (var k = sec._a; k < sec._b; k++) if (!S.sel.has(S.items[k].id)) all = false
      for (k = sec._a; k < sec._b; k++) { if (all) S.sel.delete(S.items[k].id); else S.sel.add(S.items[k].id) }
      paintSel(); return
    }
    var el = e.target.closest('.t'); if (!el) return
    var i = S.at.get(+el.dataset.id)
    if (e.shiftKey) select(i, 'range')
    else if (e.metaKey || e.target.classList.contains('ck') || S.sel.size) select(i, 'toggle')
    else { S.cur = i; openViewer(i) }
  })
  $('grid').addEventListener('contextmenu', function (e) {
    var el = e.target.closest('.t'); if (!el) return
    e.preventDefault()
    var id = +el.dataset.id, i = S.at.get(id)
    if (!S.sel.has(id)) select(i)
    itemMenu(e.clientX, e.clientY)
  })

  function itemMenu(x, y) {
    var ids = target(), one = ids.length === 1 ? ids[0] : null
    var list = []
    if (one) list.push({ label: t('Open'), fn: function () { openViewer(S.at.get(one)) } },
      { label: t('Show in Finder'), fn: function () { inv('reveal', { id: one }) } },
      { label: t('Open in its own app'), fn: function () { inv('open_file', { id: one }) } }, '-')
    list.push({ label: t('Add to album…'), fn: function () { albumMenu(x, y) } })
    if (S.view === 'album') list.push({ label: t('Take out of the album'), fn: unalbum })
    if (ids.length >= 2 && ids.length <= 4) list.push({ label: t('Compare'), fn: compare })
    list.push({ label: t('Export copies…'), fn: exportSel }, '-',
      { label: S.view === 'hidden' ? t('Show again') : t('Hide'), fn: hide },
      { label: t('Move to Trash'), danger: true, fn: trash })
    menu(x, y, list)
  }

  // ---------- actions

  function patch(ids, fn) {
    ids.forEach(function (id) { var i = S.at.get(id); if (i != null) fn(S.items[i]) })
    repaint(ids); paintSel()
  }
  async function rate(ids, v) {
    if (!may()) return
    if (!ids.length) return
    await inv('set_rating', { ids: ids, value: v })
    patch(ids, function (it) { it.r = v })
    if (S.f.min_rating) load(true)
    viewerSync()
  }
  async function label(ids, v) {
    if (!may()) return
    if (!ids.length) return
    var all = ids.every(function (id) { return S.items[S.at.get(id)].l === v })
    if (all) v = ''
    await inv('set_label', { ids: ids, value: v })
    patch(ids, function (it) { it.l = v })
    if (S.f.label) load(true)
    viewerSync()
  }
  async function fav(ids) {
    if (!may()) return
    if (!ids.length) return
    var v = !ids.every(function (id) { return S.items[S.at.get(id)].f })
    await inv('set_fav', { ids: ids, value: v })
    patch(ids, function (it) { it.f = v })
    side()
    if (S.view === 'favs' && !v) load(true)
    viewerSync()
  }
  async function hide() {
    var ids = target(); if (!ids.length) return
    var v = S.view !== 'hidden'
    await inv('set_hidden', { ids: ids, value: v })
    toast(v ? t1(ids.length, 'Hidden. It is under Hidden.', '{n} hidden. They are under Hidden.') : t('Back in the library.'))
    S.sel.clear(); side(); load(true)
  }
  async function trash() {
    var ids = target(); if (!ids.length) return
    var ok = await modal({
      title: t1(ids.length, 'Move this file to the Trash?', 'Move {n} files to the Trash?'),
      text: t('The original leaves its folder. You can put it back from the Mac’s Trash.'), ok: t('Move to Trash')
    })
    if (!ok) return
    var n = await inv('move_to_trash', { ids: ids })
    toast(n === ids.length ? t('In the Trash.') : t('{n} of {all} went to the Trash. The rest cannot be deleted, their drive may be read only.', { n: nf(n), all: nf(ids.length) }))
    S.sel.clear(); side(); await load(true)
    if (!$('viewer').hidden) { if (!S.items.length) closeViewer(); else { S.vi = Math.min(S.vi, S.items.length - 1); drawViewer() } }
  }
  async function exportSel() {
    var ids = target(); if (!ids.length) return
    var r = await inv('export', { ids: ids })
    if (r) toast(t1(r.copied, '1 copy in {to}', '{n} copies in {to}').replace('{to}', r.dest.split('/').pop()), 3600)
  }
  function albumMenu(x, y) {
    if (!may()) return
    var ids = target(); if (!ids.length) return
    var list = S.albums.map(function (a) {
      return { label: a.name, fn: async function () { await inv('album_add', { id: a.id, ids: ids }); toast(t('Added to “{name}”', { name: a.name })); side() } }
    })
    if (list.length) list.push('-')
    list.push({ label: t('New album…'), fn: async function () {
      var n = await modal({ title: t('New album'), text: t1(ids.length, 'The chosen one goes in it.', 'The {n} you chose go in it.'), input: '', ok: t('Create') })
      if (n == null) return
      await inv('album_create', { name: n.trim() || t('New album'), ids: ids }); toast(t('Album created')); side()
    } })
    menu(x, y, list)
  }
  async function unalbum() {
    if (!may()) return
    var ids = target(); if (!ids.length || S.view !== 'album') return
    await inv('album_remove', { id: S.album, ids: ids })
    S.sel.clear(); side(); load(true)
  }

  $('sel-fav').onclick = function () { fav(target()) }
  $('sel-album').onclick = function (e) { var r = e.target.getBoundingClientRect(); albumMenu(r.left, r.top - 8 - Math.min(300, (S.albums.length + 2) * 32)) }
  $('sel-unalbum').onclick = unalbum
  $('sel-compare').onclick = compare
  $('sel-export').onclick = exportSel
  $('sel-hide').onclick = hide
  $('sel-trash').onclick = trash
  $('sel-clear').onclick = function () { S.sel.clear(); paintSel() }

  function stars(el, v, fn) {
    el.innerHTML = ''
    for (var i = 1; i <= 5; i++) (function (i) {
      var b = document.createElement('button'); b.innerHTML = STAR; b.title = (el.id === 'f-stars' ? t1(i, '1 star or more', '{n} stars or more') : t1(i, '1 star', '{n} stars') + ' (' + i + ')')
      if (i <= v) b.className = 'on'
      b.onclick = function (e) { e.stopPropagation(); fn(i === v ? 0 : i) }
      el.appendChild(b)
    })(i)
  }
  function labels(el, v, fn) {
    el.innerHTML = ''
    LABELS.forEach(function (l, i) {
      var b = document.createElement('button'); b.innerHTML = '<i class="l-' + l + '"></i>'; b.className = l === v ? 'on' : ''; b.title = t(LABEL_NAME[l]) + (i < 4 ? ' (' + (i + 6) + ')' : '')
      b.onclick = function (e) { e.stopPropagation(); fn(l) }
      el.appendChild(b)
    })
  }

  // ---------- filters

  function paintFilters() {
    stars($('f-stars'), S.f.min_rating, function (v) { S.f.min_rating = v; paintFilters(); load() })
    labels($('f-label'), S.f.label, function (l) { S.f.label = S.f.label === l ? '' : l; paintFilters(); load() })
    $('sort').classList.toggle('asc', S.f.asc)
    $('sort').title = t(S.f.asc ? 'Oldest first' : 'Newest first')
  }
  function clearFilters() {
    S.f.text = ''; S.f.min_rating = 0; S.f.label = ''; S.f.camera = ''
    $('q').value = ''; $('f-cam').value = ''; $('f-cam').classList.remove('set'); paintFilters(); load()
  }
  var qT
  $('q').addEventListener('input', function () { clearTimeout(qT); qT = setTimeout(function () { S.f.text = $('q').value; load() }, 220) })
  $('f-cam').onchange = function () { S.f.camera = $('f-cam').value; $('f-cam').classList.toggle('set', !!S.f.camera); load() }
  $('sort').onclick = function () { S.f.asc = !S.f.asc; keep.asc = S.f.asc; save(); paintFilters(); load() }
  $('zoom').value = keep.tile || 170
  document.documentElement.style.setProperty('--tile', (keep.tile || 170) + 'px')
  $('zoom').oninput = function () {
    keep.tile = +$('zoom').value; save()
    document.documentElement.style.setProperty('--tile', keep.tile + 'px'); reflow()
  }

  // ---------- sidebar

  document.querySelectorAll('[data-view]').forEach(function (b) { b.onclick = function () { go(b.dataset.view) } })
  async function addFolder() {
    var p = await inv('pick_folder'); if (p) addPath(p)
  }
  async function addPath(p) {
    try { await inv('add_source', { path: p }); S.busy = true; toast(t('Reading the folder…')); side(); load() } catch (err) { toast(bad(err), 4000) }
  }
  // what add_source answers when it cannot: a word, or a word and the folder that already holds it
  function bad(err) { var m = String(err); return m === 'no-folder' ? t('The folder was not found') : m.indexOf('inside:') === 0 ? t('Already in the library, inside {name}', { name: m.slice(7) }) : m }
  $('src-add').onclick = addFolder
  $('album-new').onclick = async function () {
    if (!may()) return
    var ids = Array.from(S.sel)
    var n = await modal({ title: t('New album'), text: ids.length ? t1(ids.length, 'The chosen one goes in it.', 'The {n} you chose go in it.') : t('Then choose photos and press Album.'), input: '', ok: t('Create') })
    if (n == null) return
    var id = await inv('album_create', { name: n.trim() || t('New album'), ids: ids }); go('album', id)
  }

  // folders dropped on the window join the library
  T.event.listen('tauri://drag-enter', function () { if (!document.querySelector('.drop-hint')) document.body.insertAdjacentHTML('beforeend', '<div class="drop-hint">' + t('Drop the folder to add it') + '</div>') })
  T.event.listen('tauri://drag-leave', function () { var d = document.querySelector('.drop-hint'); if (d) d.remove() })
  T.event.listen('tauri://drag-drop', async function (e) {
    var d = document.querySelector('.drop-hint'); if (d) d.remove()
    var paths = (e.payload && e.payload.paths) || [], added = 0, err = ''
    for (var i = 0; i < paths.length; i++) { try { await inv('add_source', { path: paths[i] }); added++ } catch (x) { err = x } }
    if (added) { S.busy = true; toast(t1(added, 'The folder is in the library', '{n} folders are in the library')); side(); if (!S.items.length) load() }
    else if (err) toast(err === 'no-folder' ? t('Drop folders, not single files') : bad(err), 4000)
  })

  // ---------- background job: scan and thumbnails

  var lastLoad = 0
  T.event.listen('job', function (e) {
    var p = e.payload, j = $('job')
    if (p.phase === 'scan') {
      S.busy = true; j.hidden = false
      $('job-t').textContent = t('Reading {name}', { name: p.source }) + ', ' + nf(p.done) + ' / ' + nf(p.total)
      $('job-bar').style.width = (p.total ? p.done / p.total * 100 : 0) + '%'
      // while a first big folder is read, show what is found every few seconds (only at the top, so nothing jumps)
      if (Date.now() - lastLoad > 5000 && $('scroll').scrollTop < 40 && $('viewer').hidden) { lastLoad = Date.now(); load(); side() }
    } else if (p.phase === 'done') {
      S.busy = false; j.hidden = true; side(); if (!S.items.length) load()
    } else if (p.phase === 'error') {
      toast(t('The folder could not be read: {why}', { why: p.error }), 5000)
    }
  })
  T.event.listen('changed', function () { if ($('viewer').hidden) { lastLoad = Date.now(); side(); load(true) } })
  T.event.listen('thumbs', function (e) {
    var p = e.payload, j = $('job')
    S.busy = p.done < p.total
    j.hidden = !S.busy
    $('job-t').textContent = t('Small pictures') + ', ' + nf(p.done) + ' / ' + nf(p.total)
    $('job-bar').style.width = (p.done / p.total * 100) + '%'
    p.ids.forEach(function (x) {
      var i = S.at.get(x[0]); if (i == null) return
      S.items[i].th = x[1] ? 1 : 2; S.bump[x[0]] = Date.now()
      var d = S.tileEl.get(x[0]); if (d) paintTile(d, S.items[i], true)
    })
    if (!S.busy) side()
  })

  // ---------- the big view

  var idleT
  function openViewer(i) {
    S.vi = i; $('viewer').hidden = false
    $('viewer').classList.toggle('with-info', S.info); $('info').hidden = !S.info
    drawViewer(); wake()
  }
  function closeViewer() {
    var v = $('viewer'); v.hidden = true
    var vid = v.querySelector('video'); if (vid) vid.pause()
    $('stage').innerHTML = ''
    var it = S.items[S.vi]
    if (it) { S.cur = S.vi; paintSel(); var d = S.tileEl.get(it.id); if (d) d.scrollIntoView({ block: 'nearest' }) }
  }
  function wake() {
    var v = $('viewer'); v.classList.remove('idle'); clearTimeout(idleT)
    idleT = setTimeout(function () { if (!v.querySelector('.info:hover')) v.classList.add('idle') }, 2600)
  }
  $('viewer').addEventListener('mousemove', wake)

  var drawN = 0
  async function drawViewer() {
    var it = S.items[S.vi]; if (!it) return closeViewer()
    var n = ++drawN, st = $('stage')
    st.classList.remove('zoom'); st.innerHTML = ''
    $('v-prev').hidden = S.vi <= 0; $('v-next').hidden = S.vi >= S.items.length - 1
    viewerSync()
    var path = await inv('preview', { id: it.id }).catch(function () { return null })
    if (n !== drawN) return
    if (it.k === 'v') {
      var v = document.createElement('video'); v.controls = true; v.autoplay = true; v.playsInline = true
      v.src = fileUrl(path)
      v.onerror = function () { st.innerHTML = '<div class="msg">' + t('This video does not play here.') + '<button class="btn" id="v-ext">' + t('Open in its own app') + '</button></div>'; $('v-ext').onclick = function () { inv('open_file', { id: it.id }) } }
      st.appendChild(v)
    } else {
      if (it.th === 1) { var low = new Image(); low.className = 'low'; low.src = thumbUrl(it.id); st.appendChild(low) }
      var img = new Image(); img.draggable = false
      img.onload = function () { if (low) low.remove() }
      img.onerror = function () { if (low) { low.style.filter = 'none'; low.style.opacity = 1 } else st.innerHTML = '<div class="msg">' + t('This file cannot be shown.') + '</div>' }
      img.src = fileUrl(path)
      img.onclick = function (e) { zoomAt(img, e) }
      st.appendChild(img)
      // the next one starts loading now, so the arrow feels instant
      var nx = S.items[S.vi + 1]
      if (nx && nx.k === 'p') inv('preview', { id: nx.id }).then(function (p) { new Image().src = fileUrl(p) }).catch(function () {})
    }
  }
  function zoomAt(img, e) {
    var st = $('stage')
    if (st.classList.contains('zoom')) { st.classList.remove('zoom'); return }
    var r = img.getBoundingClientRect(), fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height
    st.classList.add('zoom')
    st.scrollLeft = fx * img.naturalWidth - st.clientWidth / 2
    st.scrollTop = fy * img.naturalHeight - st.clientHeight / 2
  }
  // drag to move around a zoomed picture
  ;(function () {
    var st = $('stage'), down = null, moved = false
    st.addEventListener('mousedown', function (e) { if (st.classList.contains('zoom')) { down = { x: e.clientX, y: e.clientY, l: st.scrollLeft, t: st.scrollTop }; moved = false } })
    addEventListener('mousemove', function (e) { if (!down) return; var dx = e.clientX - down.x, dy = e.clientY - down.y; if (Math.abs(dx) + Math.abs(dy) > 3) moved = true; st.scrollLeft = down.l - dx; st.scrollTop = down.t - dy })
    addEventListener('mouseup', function () { down = null })
    st.addEventListener('click', function (e) { if (moved) { e.stopPropagation(); moved = false } }, true)
  })()

  async function viewerSync() {
    if ($('viewer').hidden) return
    var it = S.items[S.vi]; if (!it) return
    stars($('v-stars'), it.r, function (v) { rate([it.id], v) })
    labels($('v-labels'), it.l, function (l) { label([it.id], l) })
    $('v-fav').classList.toggle('on', it.f); $('v-info').classList.toggle('on', S.info)
    var m = await inv('item', { id: it.id }).catch(function () { return null })
    if (!m || S.items[S.vi] !== it) return
    $('v-name').innerHTML = esc(m.name) + '<small>' + t('{n} of {all}', { n: nf(S.vi + 1), all: nf(S.items.length) }) + '</small>'
    if (S.info) drawInfo(m)
  }
  function drawInfo(m) {
    var exp = [m.fnum ? 'f/' + (Math.round(m.fnum * 10) / 10) : '', m.exposure || '', m.iso ? 'ISO ' + m.iso : '', m.focal ? Math.round(m.focal) + 'mm' : ''].filter(Boolean)
    var al = m.albums.map(function (id) { var a = S.albums.find(function (x) { return x.id === id }); return a ? a.name : '' }).filter(Boolean).join(', ')
    var OUT = '<svg viewBox="0 0 24 24"><path d="M8 16 17 7M9.500 7H17v7.500"/></svg>'.replace(/500/g, '5')
    var rows = [
      ['Camera', m.camera], ['Lens', m.lens],
      ['Size', m.width && m.height ? m.width + ' × ' + m.height + (m.kind === 'photo' ? ', ' + (m.width * m.height / 1e6).toFixed(1) + ' MP' : '') : ''],
      ['Length', m.duration ? dur(m.duration) : ''],
      ['File', m.ext.toUpperCase() + ', ' + size(m.size)],
      ['Folder', m.folder],
      ['Place', m.lat != null ? '<button class="lnk" id="i-map">' + m.lat.toFixed(4) + ', ' + m.lon.toFixed(4) + OUT + '</button>' : ''],
      ['Albums', al]
    ].filter(function (r) { return r[1] })
    $('info').innerHTML = '<h3>' + esc(m.name) + '</h3><div class="when">' + esc(longDate(m.taken)) + '</div>' +
      (exp.length ? '<div class="exp">' + exp.map(function (x) { return '<span>' + esc(x) + '</span>' }).join('') + '</div>' : '') +
      '<dl>' + rows.map(function (r) { return '<div><dt>' + t(r[0]) + '</dt><dd>' + (r[0] === 'Place' ? r[1] : r[0] === 'Folder' ? esc(r[1]).replace(/\//g, '/<wbr>') : esc(r[1])) + '</dd></div>' }).join('') + '</dl>' +
      '<div class="acts"><button class="btn" id="i-finder">' + t('Finder') + '</button><button class="btn" id="i-open">' + t('Open') + '</button><button class="btn" id="i-album">' + t('Album') + '</button><button class="btn" id="i-hide">' + (m.hidden ? t('Show again') : t('Hide')) + '</button><button class="btn" id="i-trash">' + t('Trash') + '</button></div>'
    $('i-finder').onclick = function () { inv('reveal', { id: m.id }) }
    $('i-open').onclick = function () { inv('open_file', { id: m.id }) }
    $('i-album').onclick = function (e) { S.sel = new Set([m.id]); albumMenu(e.clientX - 160, e.clientY + 14) }
    $('i-hide').onclick = async function () { S.sel = new Set([m.id]); await hide(); if (!S.items.length) closeViewer(); else { S.vi = Math.min(S.vi, S.items.length - 1); drawViewer() } }
    $('i-trash').onclick = function () { S.sel = new Set([m.id]); trash() }
    var mp = $('i-map'); if (mp) mp.onclick = function () { inv('open_folder', { path: 'https://maps.apple.com/?ll=' + m.lat + ',' + m.lon + '&q=' + encodeURIComponent(m.name) }) }
  }
  function step(d) { var i = S.vi + d; if (i < 0 || i >= S.items.length) return; S.vi = i; drawViewer() }
  $('v-prev').onclick = function () { step(-1) }
  $('v-next').onclick = function () { step(1) }
  $('v-close').onclick = closeViewer
  $('v-fav').onclick = function () { fav([S.items[S.vi].id]) }
  $('v-info').onclick = toggleInfo
  function toggleInfo() {
    S.info = !S.info; keep.info = S.info; save()
    $('viewer').classList.toggle('with-info', S.info); $('info').hidden = !S.info
    viewerSync()
  }

  // ---------- compare: up to four side by side, click for 100% at the same spot in all of them

  var cmp = { ids: [], zoom: false }
  async function compare() {
    var ids = target().slice(0, 4); if (ids.length < 2 || !may()) return
    cmp.ids = ids; cmp.zoom = false
    var g = $('c-grid'); g.innerHTML = ''
    g.style.gridTemplateColumns = ids.length === 2 ? '1fr 1fr' : ids.length === 3 ? '1fr 1fr 1fr' : '1fr 1fr'
    g.style.gridTemplateRows = ids.length === 4 ? '1fr 1fr' : '1fr'
    $('compare').hidden = false
    for (var k = 0; k < ids.length; k++) {
      var id = ids[k], it = S.items[S.at.get(id)]
      var cell = document.createElement('div'); cell.className = 'c-cell'; cell.dataset.id = id
      var img = new Image(); img.draggable = false
      img.src = it.k === 'v' ? thumbUrl(id) : fileUrl(await inv('preview', { id: id }))
      cell.appendChild(img)
      var cap = document.createElement('div'); cap.className = 'cap'
      cap.innerHTML = '<span class="nm"></span><div class="r"><div class="stars"></div><div class="labels"></div></div>'
      cell.appendChild(cap)
      g.appendChild(cell)
      paintCap(cell, it)
      inv('item', { id: id }).then((function (cell) { return function (m) { cell.querySelector('.nm').textContent = m.name } })(cell))
    }
  }
  function paintCap(cell, it) {
    stars(cell.querySelector('.stars'), it.r, function (v) { rate([it.id], v).then(function () { paintCap(cell, it) }) })
    labels(cell.querySelector('.labels'), it.l, function (l) { label([it.id], l).then(function () { paintCap(cell, it) }) })
  }
  function pan(fx, fy) {
    document.querySelectorAll('.c-cell').forEach(function (c) {
      var img = c.querySelector('img'), w = img.naturalWidth, h = img.naturalHeight
      img.style.left = (-(fx * Math.max(0, w - c.clientWidth))) + 'px'
      img.style.top = (-(fy * Math.max(0, h - c.clientHeight))) + 'px'
      if (w < c.clientWidth) img.style.left = (c.clientWidth - w) / 2 + 'px'
      if (h < c.clientHeight) img.style.top = (c.clientHeight - h) / 2 + 'px'
    })
  }
  $('c-grid').addEventListener('click', function (e) {
    var c = e.target.closest('.c-cell'); if (!c || e.target.closest('.cap')) return
    cmp.zoom = !cmp.zoom
    document.querySelectorAll('.c-cell').forEach(function (x) { x.classList.toggle('zoom', cmp.zoom); if (!cmp.zoom) { var i = x.querySelector('img'); i.style.left = i.style.top = '' } })
    if (cmp.zoom) { var r = c.getBoundingClientRect(); pan((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height) }
  })
  $('c-grid').addEventListener('mousemove', function (e) {
    if (!cmp.zoom) return
    var c = e.target.closest('.c-cell'); if (!c) return
    var r = c.getBoundingClientRect(); pan((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height)
  })
  function closeCompare() { $('compare').hidden = true; $('c-grid').innerHTML = '' }
  $('c-close').onclick = closeCompare

  // ---------- keyboard

  document.addEventListener('keydown', function (e) {
    if (!$('modal').hidden) return
    var typing = /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName) && document.activeElement.type !== 'range'
    if (typing) { if (e.key === 'Escape') document.activeElement.blur(); return }
    var k = e.key, viewer = !$('viewer').hidden, comp = !$('compare').hidden
    if (k === 'Escape') { closeMenu(); if (comp) return closeCompare(); if (viewer) return closeViewer(); S.sel.clear(); return paintSel() }
    if (comp) {
      var hov = document.querySelector('.c-cell:hover')
      if (hov && /^[0-5]$/.test(k)) { var it = S.items[S.at.get(+hov.dataset.id)]; rate([it.id], +k).then(function () { paintCap(hov, it) }) }
      if (hov && /^[6-9]$/.test(k)) { var it2 = S.items[S.at.get(+hov.dataset.id)]; label([it2.id], LABELS[+k - 6]).then(function () { paintCap(hov, it2) }) }
      return
    }
    var ids = viewer ? [S.items[S.vi].id] : target()
    if ((e.metaKey && k === 'Backspace') || (viewer && k === 'Delete')) { e.preventDefault(); if (viewer) S.sel = new Set(ids); return trash() }
    if (e.metaKey && k.toLowerCase() === 'a' && !viewer) { e.preventDefault(); S.items.forEach(function (it) { S.sel.add(it.id) }); return paintSel() }
    if (e.metaKey && k.toLowerCase() === 'f') { e.preventDefault(); return $('q').focus() }
    if (e.metaKey || e.ctrlKey || e.altKey) return
    if (/^[0-5]$/.test(k)) return rate(ids, +k)
    if (/^[6-9]$/.test(k)) return label(ids, LABELS[+k - 6])
    if (k === 'f' || k === 'F') return fav(ids)
    if (k === 'h' || k === 'H') { if (viewer) S.sel = new Set(ids); return hide().then(function () { if (viewer) { if (!S.items.length) closeViewer(); else { S.vi = Math.min(S.vi, S.items.length - 1); drawViewer() } } }) }
    if (k === 'e' || k === 'E') { if (viewer) S.sel = new Set(ids); return exportSel() }
    if (viewer) {
      if (k === 'ArrowLeft') { e.preventDefault(); return step(-1) }
      if (k === 'ArrowRight') { e.preventDefault(); return step(1) }
      if (k === 'i' || k === 'I') return toggleInfo()
      if (k === ' ') { var v = $('stage').querySelector('video'); if (v) { e.preventDefault(); if (v.paused) v.play(); else v.pause() } return }
      return
    }
    if (k === 'c' || k === 'C') return compare()
    if ((k === 'Enter' || k === ' ') && S.items.length) { e.preventDefault(); var i0 = S.cur >= 0 ? S.cur : S.sel.size ? S.at.get(Array.from(S.sel)[0]) : 0; return openViewer(i0) }
    var mv = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -geom().cols, ArrowDown: geom().cols }[k]
    if (mv && S.items.length) {
      e.preventDefault()
      var n = Math.max(0, Math.min(S.items.length - 1, (S.cur < 0 ? -mv : S.cur) + mv))
      select(n, e.shiftKey ? 'range' : null)
      var sec = S.secs.find(function (s) { return n >= s._a && n < s._b }); if (sec) fill(sec)
      var d = S.tileEl.get(S.items[n].id); if (d) d.scrollIntoView({ block: 'nearest' })
    }
  })

  // ---------- updates: RoarPhotos keeps itself up to date (update.rs); a pill shows when there is something to do
  var upd = null, asked = '', version = ''
  function paintUpd(u) {
    upd = u
    var b = $('upd'); if (!u) return
    if (u.status !== 'checking' && asked) asked = 'done'
    paintSet()
    var txt = { downloading: t('Getting version {v}…', { v: u.version }), ready: t('Restart to update'), manual: t('Get version {v}', { v: u.version }) }[u.status]
    b.hidden = !txt; b.textContent = txt || ''; b.classList.toggle('wait', u.status === 'downloading')
  }
  function install() { inv('update_install').catch(function (e) { toast(t(String(e))) }) }
  $('upd').addEventListener('click', function () { if (!$('upd').classList.contains('wait')) install() })

  // ---------- settings: the version and its update, the subscription, the language. ⌘, and the Mac's own menu open it too
  function paintSet() {
    var u = upd || { status: 'idle' }, l = S.lic, go = $('up-go'), has = u.status === 'ready' || u.status === 'manual', busy = u.status === 'checking' || u.status === 'downloading' || asked === 'wait'
    $('ver').textContent = 'RoarPhotos ' + version
    $('up-st').textContent = u.status === 'downloading' ? t('Getting version {v}…', { v: u.version }) : u.status === 'ready' ? t('Version {v} is here.', { v: u.version })
      : u.status === 'manual' ? t('Version {v} is out.', { v: u.version }) : busy ? t('Looking for a new version…') : u.status === 'error' ? t('It could not look for a new version. Check the internet and try again.')
      : asked ? t('You have the newest version.') : t('It updates by itself.')
    go.textContent = u.status === 'ready' ? t('Restart to update') : u.status === 'manual' ? t('Get version {v}', { v: u.version }) : t('Check for updates')
    go.disabled = busy; go.classList.toggle('main', has)
    $('sub-box').hidden = !l.selling
    $('sub-st').textContent = l.ok ? t('Active') : t(l.state === 'none' ? 'Not yet. Your photos are open to you without it.' : 'Not active. Your photos are open to you.')
    $('sub').textContent = t(l.ok ? 'See it or change it' : 'Subscribe or put in your key')
  }
  function look() {
    asked = 'wait'; paintSet()
    inv('update_check').then(function () { return inv('update_state') }).then(paintUpd).catch(function () { asked = ''; paintSet() })
  }
  function settings(andLook) { closeMenu(); paintSet(); $('set').hidden = false; $('set-x').focus({ preventScroll: true }); if (andLook) look() }
  $('set-open').onclick = function () { settings() }
  $('set-x').onclick = function () { $('set').hidden = true }
  $('set').onclick = function (e) { if (e.target === $('set')) $('set').hidden = true }
  $('up-go').onclick = function () { if (upd && (upd.status === 'ready' || upd.status === 'manual')) install(); else look() }
  T.event.listen('settings', function (e) { settings(e.payload === 'update') })
  document.addEventListener('keydown', function (e) {
    if (e.metaKey && e.key === ',') { e.preventDefault(); e.stopPropagation(); return settings() }
    if ($('set').hidden || !$('lic').hidden) return
    if (e.key === 'Escape') $('set').hidden = true
    e.stopPropagation()
  }, true)
  T.event.listen('update', function (e) { paintUpd(e.payload) })
  $('sub').onclick = subscription
  T.event.listen('licence', function (e) { gotLic(e.payload) })
  inv('licence_state').then(gotLic).catch(function () {})
  inv('update_state').then(paintUpd).catch(function () {})

  // ---------- language: the words that stand in index.html, then everything drawn from here
  function words() {
    document.documentElement.lang = keep.lang
    document.querySelectorAll('[data-t]').forEach(function (e) { e.textContent = t(e.dataset.t) })
    document.querySelectorAll('[data-ph]').forEach(function (e) { e.placeholder = t(e.dataset.ph) })
    document.querySelectorAll('[data-tip]').forEach(function (e) { e.title = t(e.dataset.tip); e.setAttribute('aria-label', e.title) })
    document.querySelectorAll('[data-lang]').forEach(function (b) { b.classList.toggle('on', b.dataset.lang === keep.lang) })
    $('sel-fav').title = t('Favourite') + ' (F)'
    paintSet()
  }
  document.querySelectorAll('[data-lang]').forEach(function (b) { b.onclick = async function () { keep.lang = b.dataset.lang; save(); words(); paintFilters(); paintUpd(upd); await side(); load(true) } })

  // ---------- start

  ;(async function () {
    var i = await inv('info')
    S.thumbs = i.thumbs; S.busy = i.busy; version = i.version
    words()
    paintFilters()
    await side()
    await load()
  })()
})()
