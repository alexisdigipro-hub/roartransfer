// The window without the Mac behind it: a made-up library, for looking at the design in a browser and for the pictures of the
// store's page. Never part of the app (only src/ is). window.DEMO = [{id, day, camera, lens, folder, kind, name}], pictures at /p/ and /t/.
(function () {
  var D = window.DEMO || [], L = {}, calls = window.CALLS = []
  var rate = { 1: 5, 2: 4, 3: 3, 4: 3, 7: 5, 9: 4, 12: 2, 16: 4, 20: 5, 25: 5, 26: 4, 28: 3, 31: 4, 36: 5, 40: 3, 44: 4 }, lab = { 1: 'green', 7: 'green', 3: 'yellow', 9: 'blue', 25: 'green', 26: 'red', 36: 'yellow' }, fav = [1, 7, 20, 25, 44]
  var M = D.map(function (d, i) {
    var v = d.kind === 'video'
    return { id: d.id, name: d.name, folder: '/Volumes/SHOOTS/' + d.folder, src: d.folder, kind: d.kind, ext: d.name.split('.').pop().toLowerCase(), size: v ? 412e6 + i * 9e6 : 41e6 + i * 3e5, taken: d.day + 'T' + String(18 - (i % 9)).padStart(2, '0') + ':' + String((i * 17) % 60).padStart(2, '0') + ':11',
      width: v ? 3840 : 7008, height: v ? 2160 : 4672, camera: d.camera, lens: d.lens, iso: [100, 200, 400, 800][i % 4], fnum: [1.4, 2, 2.8, 5.6][i % 4], exposure: ['1/2000', '1/500', '1/250', '1/125'][i % 4], focal: +(d.lens.match(/(\d+)(?:-\d+)?mm/) || [0, 35])[1],
      lat: d.folder === 'Iceland' ? 63.5321 : null, lon: d.folder === 'Iceland' ? -19.5114 : null, duration: v ? 14 + i : null, rating: rate[d.id] || 0, label: lab[d.id] || '', fav: fav.indexOf(d.id) >= 0, hidden: false, thumb: window.NOTHUMB ? 0 : 1, albums: [] }
  })
  var src = window.EMPTY ? [] : Array.from(new Set(D.map(function (d) { return d.folder }))).map(function (f, i) { return { id: i + 1, path: '/Volumes/SHOOTS/' + f, online: f !== 'Archive' } })
  if (window.EMPTY) M = []
  var alb = window.EMPTY ? [] : [{ id: 1, name: 'For the client', ids: [1, 2, 7, 9, 20, 25] }, { id: 2, name: 'Locations', ids: [3, 4, 5, 26, 28] }]
  function find(id) { return M.find(function (m) { return m.id === id }) }
  function shown(f) {
    return M.filter(function (m) {
      if ((f.view === 'hidden') !== m.hidden) return false
      if (f.view === 'photos' && m.kind !== 'photo' || f.view === 'videos' && m.kind !== 'video' || f.view === 'favs' && !m.fav) return false
      if (f.view === 'source' && m.folder !== src[f.source - 1].path) return false
      if (f.view === 'album' && alb.find(function (a) { return a.id === f.album }).ids.indexOf(m.id) < 0) return false
      if (f.min_rating && m.rating < f.min_rating || f.label && m.label !== f.label || f.camera && m.camera !== f.camera) return false
      return !f.text || (m.name + m.folder + m.camera + m.lens + m.taken).toLowerCase().indexOf(f.text.toLowerCase()) >= 0
    }).sort(function (a, b) { return (a.taken < b.taken ? 1 : -1) * (f.asc ? -1 : 1) })
  }
  function set(k) { return function (a) { a.ids.forEach(function (i) { find(i)[k] = a.value }) } }
  var C = {
    info: function () { return { thumbs: '/t', busy: !!window.BUSY, version: window.VER || '1.0.0' } },
    query: function (a) { return shown(a.filter).map(function (m) { return { id: m.id, k: m.kind[0], t: m.taken, r: m.rating, l: m.label, f: m.fav, d: m.duration, th: m.thumb, e: m.ext } }) },
    item: function (a) { return Object.assign({}, find(a.id), { albums: alb.filter(function (x) { return x.ids.indexOf(a.id) >= 0 }).map(function (x) { return x.id }) }) },
    counts: function () { return { all: M.length, photos: 0, videos: 0, favs: shown({ view: 'favs' }).length, hidden: shown({ view: 'hidden' }).length } },
    cameras: function () { return Array.from(new Set(M.map(function (m) { return m.camera }))) },
    sources: function () { return src.map(function (s) { return Object.assign({ count: M.filter(function (m) { return m.folder === s.path }).length }, s) }) },
    albums: function () { return alb.map(function (a) { return { id: a.id, name: a.name, count: a.ids.length, cover: a.ids[0] } }) },
    album_create: function (a) { var id = alb.length + 1; alb.push({ id: id, name: a.name, ids: a.ids }); return id },
    album_add: function (a) { var x = alb.find(function (y) { return y.id === a.id }); x.ids = Array.from(new Set(x.ids.concat(a.ids))) },
    album_remove: function (a) { var x = alb.find(function (y) { return y.id === a.id }); x.ids = x.ids.filter(function (i) { return a.ids.indexOf(i) < 0 }) },
    album_rename: function (a) { alb.find(function (y) { return y.id === a.id }).name = a.name }, album_delete: function (a) { alb = alb.filter(function (y) { return y.id !== a.id }) },
    set_rating: set('rating'), set_label: set('label'), set_fav: set('fav'), set_hidden: set('hidden'),
    move_to_trash: function (a) { M = M.filter(function (m) { return a.ids.indexOf(m.id) < 0 }); return a.ids.length },
    export: function (a) { return { copied: a.ids.length, dest: '/Users/you/Desktop/Selects' } }, preview: function (a) { return '/p/' + a.id + '.jpg' },
    pick_folder: function () { return '/Volumes/NEW' }, pictures: function () { return '/Users/you/Pictures' }, add_source: function (a) { if (window.REFUSE) throw window.REFUSE; src.push({ id: src.length + 1, path: a.path, online: true }) },
    licence_state: function () { return window.LIC || { selling: false, ok: true, state: 'none', key: '' } },
    licence_activate: function (a) { if (a.key !== 'RFX-ABCD-EFGH-JKLM-NPQR') throw 'This licence key does not exist.'; return (window.LIC = { selling: true, ok: true, state: 'active', key: 'RFX-••••-••••-••••-NPQR' }) },
    licence_leave: function () { return (window.LIC = { selling: true, ok: false, state: 'none', key: '' }) },
    licence_manage: function () { return window.PLAN || { plan: 'month', renews_at: '2027-02-02T10:00:00Z' } }, licence_resume: function () { window.PLAN = null },
    update_state: function () { return window.UPD || { status: 'idle', version: '' } }
  }
  window.__TAURI__ = { core: { invoke: async function (c, a) { calls.push([c, a]); return C[c] ? C[c](a) : null }, convertFileSrc: function (p) { return p } }, event: { listen: function (n, f) { (L[n] = L[n] || []).push(f) } } }
  window.FIRE = function (n, p) { (L[n] || []).forEach(function (f) { f({ payload: p }) }) }
})()
