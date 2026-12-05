/* RoarTransfer moves as one site (Alex, 5 Dec: "Studio is part of our website, not another site; smooth, slides, no blinking").
   Loaded in the head of both pages (/ and /studio/), before anything is drawn:
   - going between the two pages is a view transition: the header, the menu, the frame, Settings' title and tabs stay where they
     are and only what changed slides in from the side it comes from (no white flash, no page drawn from nothing);
   - the blurred copy of the background (the painted glass) made on the last page is laid on at once, so frames never blink;
   - each tab knows the side it lies on (rtDir), and rtSlide(el) slides a part in from that side, for the changes inside a page. */
(function () {
  // My Brand lives in Settings (Alex, 5 Dec): an old link to /#brand opens it there before anything is drawn
  if (location.pathname === '/' && location.hash === '#brand') { location.replace('/studio/#settings/brand'); return }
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
    el.classList.add('rt-in-' + window.rtDir())
  }

  var css = ''
    + '@view-transition{navigation:auto}'
    + '#tabs,#rt-tabs{view-transition-name:rt-tabs}'
    + 'header.top{view-transition-name:rt-head}'
    + 'main>.card:not([hidden]):not(#v-fast),html.rt-in #view{view-transition-name:rt-page}'
    + '.s4-h,.bset-h{view-transition-name:rt-stitle}'
    + '.s4-tw,.bset-tw:not(.sub){view-transition-name:rt-stabs}'
    + '.set4 .s4-body,.bset-body{view-transition-name:rt-sbody}'
    + '::view-transition-group(*){animation-duration:.42s;animation-timing-function:cubic-bezier(.22,.8,.24,1)}'
    + '::view-transition-old(root),::view-transition-new(root){animation-duration:.22s}'
    + '::view-transition-old(rt-sbody),::view-transition-old(rt-page){animation:rt-out-fwd .22s ease both}'
    + '::view-transition-new(rt-sbody),::view-transition-new(rt-page){animation:rt-in-fwd .42s cubic-bezier(.22,.8,.24,1) both}'
    + 'html[data-dir=back]::view-transition-old(rt-sbody),html[data-dir=back]::view-transition-old(rt-page){animation-name:rt-out-back}'
    + 'html[data-dir=back]::view-transition-new(rt-sbody),html[data-dir=back]::view-transition-new(rt-page){animation-name:rt-in-back}'
    + '::view-transition-old(rt-tabs),::view-transition-new(rt-tabs),::view-transition-old(rt-stabs),::view-transition-new(rt-stabs){animation-duration:.3s}'
    + '@keyframes rt-in-fwd{from{opacity:0;transform:translateX(34px)}to{opacity:1;transform:none}}'
    + '@keyframes rt-in-back{from{opacity:0;transform:translateX(-34px)}to{opacity:1;transform:none}}'
    + '@keyframes rt-out-fwd{to{opacity:0;transform:translateX(-24px)}}'
    + '@keyframes rt-out-back{to{opacity:0;transform:translateX(24px)}}'
    + '.rt-in-fwd{animation:rt-in-fwd .4s cubic-bezier(.22,.8,.24,1) both}'
    + '.rt-in-back{animation:rt-in-back .4s cubic-bezier(.22,.8,.24,1) both}'
    + '@media (prefers-reduced-motion:reduce){::view-transition-group(*),::view-transition-old(*),::view-transition-new(*){animation:none!important}.rt-in-fwd,.rt-in-back{animation:none}}'
  var st = document.createElement('style'); st.id = 'rt-nav-css'; st.textContent = css
  ;(document.head || de).appendChild(st)
})()
