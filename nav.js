/* RoarTransfer moves as one site (Alex, 5 Dec: "Studio is part of our website, not another site; smooth, slides, no blinking").
   Loaded in the head of both pages (/ and /studio/), before anything is drawn:
   - going between the two pages is a view transition: the header, the menu, the frame, Settings' title and tabs stay where they
     are and only what changed slides in from the side it comes from (no white flash, no page drawn from nothing);
   - the blurred copy of the background (the painted glass) made on the last page is laid on at once, so frames never blink;
   - each tab knows the side it lies on (rtDir), and rtSlide(el) slides a part in from that side, for the changes inside a page. */
(function () {
  // My Brand lives in Settings (Alex, 5 Dec): an old link to /#brand opens it there, in this same page
  if (location.pathname === '/' && location.hash === '#brand') try { history.replaceState(null, '', '/#settings/brand') } catch (e) {}
  var de = document.documentElement
  var ss = function (k, v) { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v) } catch (e) { return null } }
  var dir = ss('rt-dir') || 'fwd'
  de.setAttribute('data-dir', dir)

  // the painted glass of the last page, if this page wears the same picture
  try {
    var bgb = JSON.parse(ss('rt-bgb') || 'null'), cur = (ss('rt-bg') || '').replace(/^(\.\.\/)+|^\/+/, '')
    var nav = (performance.getEntriesByType && performance.getEntriesByType('navigation')[0]) || {}
    var studio = /\/studio\//.test(location.pathname)
    var fromSite = (document.referrer || '').indexOf(location.origin + '/') === 0 && nav.type !== 'reload'
    if (bgb && bgb.u && bgb.d && bgb.u === cur && (studio || fromSite)) {
      de.style.setProperty('--bgb', 'url(' + bgb.d + ')')
      de.classList.add('has-bgb', 'bgb-done', 'bgb-kept')
    }
    // RoarTransfer's own page draws its picture from its script; coming from another page of the site the same picture is
    // laid at once, so the first frame of the page (and of the slide into it) is never black (Alex, 5 Dec: "Admin jumps")
    if (!studio && fromSite) {
      var own = null; try { own = JSON.parse(localStorage.getItem('rt-own') || 'null') } catch (e) {}
      var ob = own && own.style && own.style.self ? (localStorage.getItem('rt-own-bg') || '') : ''
      var u0 = ob || cur
      if (u0 && !/["\\)]/.test(u0)) {
        de.classList.add('bg-now')
        var st0 = document.createElement('style'); st0.textContent = 'html .bg{background:#000 url("' + (/^https?:/.test(u0) ? u0 : '/' + u0) + '") center/cover no-repeat}'
        document.head.appendChild(st0)
      }
    }
  } catch (e) {}
  window.rtKeepBgb = function (u, d) { try { ss('rt-bgb', JSON.stringify({ u: String(u || '').replace(/^(\.\.\/)+|^\/+/, ''), d: d })) } catch (e) {} }

  // which way a tab lies: after the chosen one = forward (slides in from the right), before it = back
  var ROWS = '#tabs, #rt-tabs, .s4-tabs, .bset-tabs, .bset-subs, #adm-tab, #adm-tabs, .lib-seg'
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('a, button, [data-sd]'); if (!t) return
    var row = t.parentElement && t.parentElement.closest(ROWS); if (!row) return
    var items = Array.prototype.filter.call(row.children, function (x) { return /^(A|BUTTON|SPAN)$/.test(x.tagName) && !x.classList.contains('lens') })
    var on = items.filter(function (x) { return x.classList.contains('on') || x.getAttribute('aria-current') === 'page' })[0]
    var d = on && items.indexOf(t) < items.indexOf(on) ? 'back' : 'fwd'
    de.setAttribute('data-dir', d); ss('rt-dir', d)
  }, true)
  window.rtDir = function () { return de.getAttribute('data-dir') || 'fwd' }
  window.rtSlide = function (el) {
    if (!el) return
    el.classList.remove('rt-in-fwd', 'rt-in-back'); void el.offsetWidth
    el.classList.add('rt-in-' + window.rtDir()); el.rtAt = Date.now()
  }

  // one rule for all the parts that come in and go out with a view transition
  function vt(pre, k, rule) { return ['rt-sbody', 'rt-page', 'rt-p-pick', 'rt-p-mine', 'rt-p-admin'].map(function (n) { return pre + '::view-transition-' + k + '(' + n + ')' }).join() + '{' + rule + '}' }
  var css = ''
    + '@view-transition{navigation:auto}'
    + ':active-view-transition :is(#tabs,#rt-tabs){view-transition-name:rt-tabs}'
    + ':active-view-transition header.top{view-transition-name:rt-head}'
    + ':active-view-transition main>.card:not([hidden]):not(#v-fast),html.rt-in:active-view-transition #view{view-transition-name:rt-page}'
    // each window under a name of its own (28 Dec 2026): with one name for all, the browser grew Send's card into My Files and cut
    // its words on the way; now the one that leaves fades where it stands and the new one comes in at its own size
    + ':active-view-transition main>#v-pick:not([hidden]){view-transition-name:rt-p-pick}'
    + ':active-view-transition main>#v-mine:not([hidden]){view-transition-name:rt-p-mine}'
    + ':active-view-transition main>#v-admin:not([hidden]){view-transition-name:rt-p-admin}'
    // the wordmark stands still on every page of the site; never two of it one over the other
    + ':active-view-transition :is(.mark,.rt-mark){view-transition-name:rt-mark}'
    + '::view-transition-old(rt-mark){display:none}::view-transition-new(rt-mark){animation:none}'
    // a tap during the change is not lost
    + '::view-transition{pointer-events:none}'
    // between two tabs of this page the header and the bar are the same: only the lens moves, by itself
    + 'html.rt-tabgo::view-transition-old(rt-head),html.rt-tabgo::view-transition-old(rt-tabs){display:none}html.rt-tabgo::view-transition-new(rt-head),html.rt-tabgo::view-transition-new(rt-tabs){animation:none}'
    // a window that comes in with the change of tab has that one move, not its own fade on top
    + 'main>.card.rt-noin,main>.card.rt-noin :is(.dv,.dv-side,.dv-main){animation:none!important}'
    + ':active-view-transition :is(.s4-h,.bset-h){view-transition-name:rt-stitle}'
    + ':active-view-transition body>footer{view-transition-name:rt-foot}'
    // the footer is the same on every page: it never fades or slides, it simply stands where the page ends (Alex, 5 Dec)
    + '::view-transition-group(rt-foot),::view-transition-new(rt-foot){animation:none!important}::view-transition-old(rt-foot){display:none}'
    + ':active-view-transition :is(.s4-tw,.bset-tw:not(.sub)){view-transition-name:rt-stabs}'
    + ':active-view-transition :is(.set4 .s4-body,.bset-body){view-transition-name:rt-sbody}'
    + '::view-transition-group(*){animation-duration:.36s;animation-timing-function:cubic-bezier(.22,.8,.24,1)}'
    + '::view-transition-old(root),::view-transition-new(root){animation-duration:.22s}'
    + vt('', 'old', 'animation:rt-out-fwd .18s ease both') + vt('', 'new', 'animation:rt-in-fwd .36s cubic-bezier(.22,.8,.24,1) both')
    + vt('html[data-dir=back]', 'old', 'animation-name:rt-out-back') + vt('html[data-dir=back]', 'new', 'animation-name:rt-in-back')
    + '::view-transition-old(rt-tabs),::view-transition-new(rt-tabs),::view-transition-old(rt-stabs),::view-transition-new(rt-stabs){animation-duration:.3s}'
    + '@keyframes rt-in-fwd{from{opacity:0;transform:translateX(22px)}to{opacity:1;transform:none}}'
    + '@keyframes rt-in-back{from{opacity:0;transform:translateX(-22px)}to{opacity:1;transform:none}}'
    + '@keyframes rt-out-fwd{to{opacity:0;transform:translateX(-12px)}}'
    + '@keyframes rt-out-back{to{opacity:0;transform:translateX(12px)}}'
    // the same move for what comes in without a view transition (to and from Studio's frame, Settings' pages); it wins over
    // the page's own rules, which left Studio's first opening and My Files with no move at all
    + 'html .rt-in-fwd.rt-in-fwd,html #view.rt-in-fwd{animation:rt-in-fwd .36s cubic-bezier(.22,.8,.24,1) backwards!important}'
    + 'html .rt-in-back.rt-in-back,html #view.rt-in-back{animation:rt-in-back .36s cubic-bezier(.22,.8,.24,1) backwards!important}'
    + '@media (prefers-reduced-motion:reduce){::view-transition-group(*),::view-transition-old(*),::view-transition-new(*){animation:none!important}html .rt-in-fwd.rt-in-fwd,html .rt-in-back.rt-in-back,html #view.rt-in-fwd,html #view.rt-in-back{animation:none!important}}'

  // Privacy and Terms open in a frame over the page you are on, with a way back (Alex, 5 Dec: "it throws you
  // somewhere else"); the page itself stays the same address, and a link inside the frame changes what it shows
  css += '.rt-lg{position:fixed;inset:0;z-index:9000;display:grid;place-items:center;padding:clamp(10px,4vw,40px)}'
    + '.rt-lg-veil{position:absolute;inset:0;background:rgba(6,7,9,.62);animation:rt-lg-f .25s ease both}'
    + '.rt-lg-box{position:relative;width:min(820px,100%);max-height:calc(100dvh - 2*clamp(10px,4vw,40px));display:flex;flex-direction:column;border-radius:28px;background:linear-gradient(170deg,rgba(40,43,49,.96),rgba(20,22,26,.97));border:1px solid rgba(255,255,255,.12);box-shadow:0 40px 100px rgba(0,0,0,.55);color:#eef0f3;animation:rt-lg-in .34s cubic-bezier(.22,.8,.24,1) both;overflow:hidden}'
    + '.rt-lg-top{display:flex;align-items:center;justify-content:flex-end;gap:10px;padding:14px 14px 0;position:absolute;top:0;right:0;z-index:2}'
    + '.rt-lg-x{width:40px;height:40px;border-radius:50%;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.08);color:#fff;display:grid;place-items:center;cursor:pointer;padding:0}'
    + '.rt-lg-x:hover{background:rgba(255,255,255,.16)}.rt-lg-x svg{width:16px;height:16px}'
    + '.rt-lg-body{overflow-y:auto;padding:clamp(22px,4vw,44px);padding-top:clamp(26px,4vw,44px);scrollbar-width:thin;font:15px/1.6 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;text-align:left}'
    + '.rt-lg-body h1{font:300 clamp(28px,4vw,40px)/1.1 Jost,Futura,sans-serif;margin:0 50px 6px 0}.rt-lg-body h1 b{font-weight:800}'
    + '.rt-lg-body h2{font:600 18px/1.3 Jost,Futura,sans-serif;margin:26px 0 8px}.rt-lg-body h3{font-size:15px;margin:18px 0 6px}'
    + '.rt-lg-body p,.rt-lg-body li{color:rgba(230,234,240,.82)}.rt-lg-body ul{padding-left:20px}.rt-lg-body li{margin:6px 0}'
    + '.rt-lg-body a{color:#ff8a80}.rt-lg-body .upd{color:rgba(214,220,228,.5);font-size:13px;margin-top:0}'
    + '.rt-lg-body .box{padding:14px 16px;border-radius:16px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);margin:14px 0}'
    + '.rt-lg-body img,.rt-lg-body svg{max-width:100%}'
    + '.rt-lg.out .rt-lg-box{animation:rt-lg-out .2s ease both}.rt-lg.out .rt-lg-veil{animation:rt-lg-f .2s ease reverse both}'
    + '@keyframes rt-lg-f{from{opacity:0}}@keyframes rt-lg-in{from{opacity:0;transform:translateY(18px) scale(.97)}}@keyframes rt-lg-out{to{opacity:0;transform:translateY(12px) scale(.98)}}'
    + 'html.rt-lg-on{overflow:hidden}'
    + '@media (prefers-reduced-motion:reduce){.rt-lg-box,.rt-lg-veil{animation:none!important}}'
  var LG = /^\/(privacy|terms)\/?$/, lgBox = null, lgWas = null
  function lgClose() {
    if (!lgBox) return
    var b = lgBox; lgBox = null; b.classList.add('out'); de.classList.remove('rt-lg-on')
    setTimeout(function () { b.remove() }, 200)
    document.removeEventListener('keydown', lgKey, true)
    if (lgWas && lgWas.focus) try { lgWas.focus() } catch (e) {}
  }
  function lgKey(e) { if (e.key === 'Escape') { e.preventDefault(); lgClose() } }
  function lgOpen(path) {
    var el = (de.lang || '').indexOf('el') === 0 ? 'el' : 'en'
    if (!lgBox) {
      lgWas = document.activeElement
      lgBox = document.createElement('div'); lgBox.className = 'rt-lg'; lgBox.setAttribute('role', 'dialog'); lgBox.setAttribute('aria-modal', 'true')
      lgBox.innerHTML = '<i class="rt-lg-veil"></i><div class="rt-lg-box"><div class="rt-lg-top"><button type="button" class="rt-lg-x" aria-label="' + (el === 'el' ? 'Κλείσιμο' : 'Close') + '"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button></div><div class="rt-lg-body"><p style="opacity:.5">…</p></div></div>'
      document.body.appendChild(lgBox); de.classList.add('rt-lg-on')
      lgBox.querySelector('.rt-lg-veil').onclick = lgClose; lgBox.querySelector('.rt-lg-x').onclick = lgClose
      document.addEventListener('keydown', lgKey, true)
      lgBox.querySelector('.rt-lg-x').focus()
    }
    var body = lgBox.querySelector('.rt-lg-body')
    fetch(path, { credentials: 'same-origin' }).then(function (r) { if (!r.ok) throw 0; return r.text() }).then(function (t) {
      var d = new DOMParser().parseFromString(t, 'text/html')
      var part = d.querySelector('.doc [data-l="' + el + '"]') || d.querySelector('.doc') || d.querySelector('main')
      if (!part || !lgBox) throw 0
      part.querySelectorAll('script, style, link, iframe').forEach(function (x) { x.remove() })
      body.innerHTML = part.innerHTML; body.scrollTop = 0
      // links inside the page work from here: absolute, so '../privacy/' means the same as on its own page
      body.querySelectorAll('a[href]').forEach(function (a) { try { a.setAttribute('href', new URL(a.getAttribute('href'), location.origin + path).href) } catch (e) {} })
    }).catch(function () { location.href = path })
  }
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    var a = e.target.closest && e.target.closest('a[href]'); if (!a || a.target === '_blank') return
    var u; try { u = new URL(a.href, location.href) } catch (x) { return }
    if (u.origin !== location.origin || !LG.test(u.pathname) || u.hash) return
    e.preventDefault(); e.stopPropagation()
    lgOpen(u.pathname.replace(/\/?$/, '/'))
  }, true)
  var st = document.createElement('style'); st.id = 'rt-nav-css'; st.textContent = css
  ;(document.head || de).appendChild(st)
})()
