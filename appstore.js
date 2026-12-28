// The App Store badge (Alex, 28 Dec 2026): every [data-appstore] stays hidden until roartransfer.com says that the iPhone app
// is in the App Store of the visitor's country (cloudflare/worker.js, /__app). No cookie, nothing kept in the browser.
// One file, the same here, on roarstars.com (assets/) and in the Lab. Its source: the roartransfer repository.
;(() => {
  const all = document.querySelectorAll('[data-appstore]')
  try { if (!all.length || window.top !== window || window.Capacitor) return } catch (e) { return }
  fetch('https://roartransfer.com/__app').then((r) => r.json()).then((d) => { if (d.here) all.forEach((x) => { x.hidden = false }) }).catch(() => {})
})()
