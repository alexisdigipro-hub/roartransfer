# RoarTransfer · handover (5 December 2026)

Read this first. README.md describes every feature; this note says where things stand and what the next job is.

## The next job: one page for the whole site

Alex (5 Dec): going between tabs must never reload or jump. Today roartransfer.com is **two separate HTML documents**
that share one menu, so a tab that lives in the other document makes the browser load a new page:

| Document 1: `/` (index.html, home.js, home.css) | Document 2: `/studio/` (studio/index.html, studio/app.js, studio/style.css) |
|---|---|
| Send | Studio (projects, files, playlists, Finals, links `?s=`) |
| My Files (transfers + MyDrive) | Settings: Account (with Storage inside it), My Brand, Transfers, Emails |
| Admin, every tab including Studio | |
| A link's download page (`?t=`, `?d=`), Receive files (`/u/<slug>`) | |

Every crossing between the two columns (for example Settings → Admin, Send → Studio) is a full page load. It is
hidden as well as it can be (below), but Alex still feels a small jump, and moving one tab from one document to the
other only moves the border (My Brand moved into Settings on 5 Dec; then Settings → Admin jumped instead).

**The aim:** one document, so every tab of the menu (Send, My Files, Studio, Settings, Admin) changes inside the same
page with a slide and nothing reloads. The look must stay exactly as it is now. Nothing else may break: download
links, Receive files, Studio share links (`/studio/?s=…`), the iPhone app's links (apple-app-site-association), the
Pro checks, the Greek.

**How Alex wants it done:** say the plan to him first in two plain sentences, in Greek, and start after his yes.
Build it in steps, test every page on a computer and at 390 px wide before each push, and show him when a step is live.

### What makes it hard (read before planning)
- Two programs of about 3,700 (home.js) and 4,400 (studio/app.js) lines, each an IIFE with its own helpers (`$`, `esc`,
  `size`, `lang`, `go`, its own Supabase client on the same storage key `roarme-auth-2`).
- Two stylesheets with clashing class names (`.card`, `.btn`, `.sw`, `.tabs`, `.wrap`, `.head`, `.chart`, `.facts`…).
  Studio's rules would need a scope (for example everything under one wrapper class) or a careful rename.
- Two hash routers: home uses `#mine`, `#drive`, `#admin`; Studio uses `#settings[/acc|brand|tr|mail]`, `#storage`,
  `#admin` (now forwards to home), `#p/<id>`, `#t/<id>`, `#f/`, `#d/`, `#l/`, `#/`. One router has to own the hash.
- Two languages systems: home `lang` + `roartransfer.lang` + `data-t` keys; Studio writes English and
  `studio/i18n.js` translates the DOM when `rs-lang` is `el` (Settings' language switch sets both keys).
- Studio's own player keeps playing across pages (`studio/audio.js`, mini player) and must keep doing so.

## What was done on 5 December 2026 (all live, PRs #199 to #202)
- `nav.js` (loaded in the head of both documents): cross-document View Transitions (header, menu, footer and frame
  stay, content slides from the side it comes from; `rt-dir` in sessionStorage), the painted glass (`--bgb`) and the
  background picture laid on before the first frame, Privacy and Terms opened in a frame over the page (`.rt-lg`),
  `/#brand` forwarded to `/studio/#settings/brand`.
- Speculation rules in both `index.html` files prerender the other document on hover.
- `<link rel="expect" href="#rt-ready" blocking="render">` in both documents: the first frame waits for the page's
  script, so a page is never drawn empty.
- home.js: a kept sign-in (`roarme-auth-2`) opens its page at once (end of home.js); Admin opens on last time's
  answer (`rt-admin`) and loads its data when `roar_is_admin` says yes (`admKnown`, the `else if (isAdmin && tab === 'admin')`
  branch). Admin > Studio is a tab of Admin (`paintStuAdm`, the `roarstudio` function's `admin-stats`, `pro-list`,
  `waitlist-list`); `studio/#admin` forwards there.
- Studio: My Brand is a tab of Settings in the same document (`brInit`, `brPane`, `brWire`, `brSave` in studio/app.js;
  CSS `.s4-brand` at the end of studio/style.css, copied from home.css). The old My Brand code in home.js
  (`paintBrandPage` and around) is no longer reached and can be removed.
- Studio: no "Settings" title; Reset / Save of My Brand sit at the right of Settings' tab row.
- Studio: Storage opens in place under Account's storage row (`stoPanel`); `#storage` forwards there.
- Studio: the search and the bell sit in the page's frame, left of its own buttons (`dockTools`, `toolBtns`).
- Studio: the profile picture is kept on the device (`rs-me`) and follows the account after a refresh (`mePic`).
- One footer on both documents (studio/index.html uses home's markup, `footer.sfoot.rt-foot`); it never animates.
- One Privacy Policy and one Terms (`privacy/`, `terms/`, dated 5 December 2026, with Studio's points inside);
  `studio/privacy/` and `studio/terms/` forward to them. Their own pages have a Back button.

## Working here
- Edit `home.js`, `home.css`, `studio/app.js`, `studio/style.css`, `nav.js`; run `sh build.sh` before every commit
  (esbuild copies and `?v=` fingerprints). Never edit a `.min` file.
- Tests with no real account: `dev/tests/` (Playwright with Supabase stubbed by `lib.js`, made-up user nina@example.com).
  `node dev/tests/all.js <prefix>` opens every page on a computer and an iPhone size and prints page sizes (width must
  equal the screen) and page errors; `crossings.js` takes frames while going between the two documents;
  `admin-load.js` checks Admin's data calls. Screenshots land in the current folder; run from a scratch folder.
  The stubs answer every Supabase call with empty or made-up data, so lists look empty there.
- Push the branch, open a PR, wait for the green check, merge it yourself (merge = deploy to GitHub Pages).
