# RoarTransfer · handover (2 January 2027)

## 2 January 2027: in a window of the Roar Account

- Alex: every web app opens in a window of the account's home (themadlions.com/account/os/), already signed in. This site is shown there in a
  frame (home.js, `oneIn`): it asks the page around it who the account is, answers only https://themadlions.com, and takes the same one-time
  ticket as before. In the frame it follows the account, also when that signs out. In its own tab nothing changed.
- cloudflare/worker.js: frame-ancestors is this site and https://themadlions.com, nobody else. Put online the same day.

## 30 December 2026: one sign-in from the Roar Account

- Alex: "once you are in there, you should not have to sign in to the apps again". The account's home (themadlions.com/account/os/)
  opens this site with #roar-in and the person comes in signed in, with nothing to press (home.js, `one`; roar-connect's web way in the
  roarmail repo). Whoever is signed in here is never changed, and if anything fails the usual sign-in shows. Two-step still asks here.

## 28 December 2026: the App Store badge

- Alex: a "Download on the App Store" button here, on roarstars.com and in the Lab, seen only where the app can be had. It stands beside the
  sign-in (never on a download page: who receives needs no app), on About and el/, and on both iPhone pages with a line that says so.
- appstore.js shows every [data-appstore] when cloudflare/worker.js answers /__app with here: true. The same file is on the other two sites.
- Checked that day in Apple's store: there in all 24 countries asked outside the EU, missing in all 27 of the EU (no trader form yet).
  **When the EU opens: empty NOT_IN in cloudflare/worker.js and put the Worker online.** All three sites change at once. Then llms.txt too.
- /__app?c=GR answers for another country. appstore.svg is Apple's own artwork: never redraw or recolour it.

## 28 December 2026: visits in Studio

- visits.js (one file for every site of ours, source themadlions-projects/scripts/visits.js) tells Studio at themadlions.com/admin which page opened, with city, browser, system and time. No cookies. A private link is told only as /link/. dev/csp.js allows hub.themadlions.com/api/visit. The own counter (roar_site_hit) stays. Privacy, section 5, says it.

## 28 December 2026: site audit

- Alex: read all the code, clean it, make it lighter, find mistakes and security holes, stop the pages from hopping, check the terms and
  the privacy policy, run the list an outside auditor would. The results and the server's open points are with him, not in this repository.
- Motion: one move for every tab (nav.js): the old window fades in .18s, the new one comes 22px from the side in .36s. Header, tabs, logo
  and footer stand still. win-soft only fades. The nine static pages share site.css (fonts, header, scroll bar room, page to page fade).
- Put right: a dropped file went up once for every Studio file opened before; a slow project was drawn over the page opened after it; the
  two-step code was asked only at the password form, now at a reload and at Google, Apple and email links too; the last step of a transfer
  is tried three times, and a link that lost its password or lock is never shown; an old reset link no longer blocks the sign-in; a
  failed Pro check no longer turns Pro off; pricing is written as open and says Coming soon only when the server says closed.
- Out: pages.css, fresh.css, fresh.js, twelve small stills nobody asked for, code that nothing called.
- Privacy: the Bin (30 days), the nightly copies, London, Google Fonts, Suno and Spotify.
- Pricing drawn again (Alex: "the page, the design, the logo, everything in pricing"): header, photographs, glass and footer as About, Free
  and Pro with the same rows in the same order, Pro marked by its badge and the red button. Prices, limits and Paddle did not change.
- Studio uploads wait for a lost connection (up to half an hour) and go on from the same piece; two files at a time. A big sound in a link
  is read for its waveform only at the first play. An open window or menu in My files keeps to its own file when the list changes. Stop
  is heard while an upload waits. Dropped folders are refused with a word. Escape ends a reply.
- roarme has the server's half on its own branch, claude/roartransfer-server-audit. Its supabase/roartransfer-audit.sql runs before its functions.
- Put online the same day: this site (pull request 295), cloudflare/worker.js (http goes to https, notes and tools are 404, HEAD on
  /__dl/ is not a download, the microphone for spoken notes, a small CSP), the four backgrounds as WebP (3.3 MB became 1.6), the
  server's half (roarme pull request 1359). In Cloudflare: TLS 1.2 is the oldest allowed; roartransfer.com sends no mail and says so (SPF
  -all, DMARC reject, null MX). Mail leaves as noreply@themadlions.com, whose DMARC stays at p=none until its reports are read.

## 28 December 2026: videos play from a light copy too (Alex: "make the videos play from a light copy as well")

- studio/light-video.js: a worker that reads .mp4, .mov and .m4v in pieces of 4 MB (from the device at an upload, by ranges from R2 for a
  film already up), decodes with WebCodecs, writes 720p H.264 and muxes the .mp4 itself. Each frame keeps its time, so notes and frame
  steps fall on the same frame. AAC sound goes over as it is; the uncompressed sound of a master becomes AAC 160k.
- Until the copy is ready, or when it cannot be made (ProRes in Chrome), a link without Download plays the original.
- The sound of light copies (light.js too) says 'roll' in its table: without it Apple's players begin 44 ms early.
- Chrome, on any film, shows the next frame when it jumps to the second half of the last frame before a key frame. Not ours; the Studio's
  own steps land on the start of a frame, where it is right.

## 28 December 2026: the audit's second round (Alex: "do all the corrections, all of them")

- Studio links without Download: sound and pictures open as a light copy, never the original. The owner's or an editor's browser makes it
  (studio/light.js: m4a 128k, or a picture up to 2048 px) after an upload, after a link is made, and when a project with such a link is
  opened. Columns and rules: roarme supabase/roartransfer-light.sql, then roartransfer-light-after.sql. A file whose copy is
  not made yet still plays from the original.
- A selection's download asks the server each time, with its PIN.
- The members' app reads has_password; the password's hash stays with the server.
- Every page carries a full content policy with the fingerprints of its own inline scripts: dev/csp.js, run by build.sh. A new outside
  address goes there first. No on...="" in HTML: a broken picture uses data-gone, a Try again button data-again.
- iphone/ and el/iphone/ (and the lines in the WeTransfer and About pages) say what happens: Download, Files, then Share and Save Video.
- Open: a real iPhone and a real payment were not tried.

## 28 December 2026: the privacy policy and the terms name the company

- They said The Mad Lions, Athens, and Greek law; the store and Paddle's texts say MAD LIONS LTD, Blagoevgrad, and the law of Bulgaria. Now
  all of them say the same (the consumer's own rights are kept). What the pages say of the files, the days and Pro was right and did not change.

## 28 December 2026: the icon is black and white, as every Roar app

- Alex: "transfer in white, not the red line, the same size as the others". The cloud with its arrow, white on #0e0e10, its mark 54 % of the
  square as RoarMe's. Source: scripts/lab-icons/make.py in themadlions-projects. The iPhone app takes it with its next version.

## 27 December 2026: Admin has all the numbers that RoarMe's Admin had

- Alex: the transfers' statistics are not needed inside the chat, so RoarMe's Admin loses its RoarTransfer tab. Everything it showed
  was compared with Overview and Transfers here; what was missing came first:
- Storage: "On RoarMe", the files still on RoarMe's own storage (bucket roar-transfers), from `roar_admin_transfer_stats()` with
  no days, the only version that counts them. Who sends the most: "last sent". The search finds the type of a file too (audio, video).
- Both versions of the function stay: installed RoarMe apps still ask the one with no days.

## 27 December 2026: the plans say the same thing everywhere

- Alex: what we changed in the packages has to be the same wherever it is written, in the mail, in the chat, anywhere. What holds is
  roartransfer-r2: Free 5 GB for 1 day, 3 GB for 3, 1 GB for 7; without an account 1 GB for 24 hours; Pro one space of 500 GB, one
  transfer up to 200 GB, 1, 3, 7 days or the days left, yearly 30 days and 3 months too.
- Put right here: about/ and el/ said 500 GB in one transfer, the pricing page left out the 7 days of Free, llms.txt told people to
  write for Pro, the send page's Pro line did not say 200 GB, iphone/ left out the 7 days.
- Every other place that states them: RoarMe (src/r2upload.js, transfer.jsx, i18n), RoarMail (roarme.ts, Composer.tsx, i18n.ts),
  themadlions.com (lab/, lab/roarmail/, pricing/, llms.txt), roarstars.com (branch roarstars, _src). Change them together.

## 26 December 2026: Get Pro for someone who is not signed in
Alex pressed Get Pro signed out: the first press took them to the sign-in page, which did not say why; back and a second press said
"That did not go through". Now every press goes to the sign-in, which says "Sign in to get Pro" (`in.buy`, `inBuy`, `upBuy`,
`buying()` in home.js), and after it the checkout opens by itself. The wish is kept an hour in localStorage `rt-buy` {b, at},
because a new account is confirmed from its email in another tab; Send without an account forgets it. Only the checkout that opens
by itself (`buy(true)` in pricing/) never sends back to the sign-in, so the two pages cannot go round for ever.

## 26 December 2026: Pro has one space of 500 GB, and a transfer may take all that is left of it

- Alex: what is in the Studio stays for the month they pay; with 100 GB there or in transfers already sent, the other 400 can
  go in one transfer, for 1, 3, 7 days or the days left; with a yearly subscription also 30 days and 3 months.
- Later the same day: one transfer is up to 200 GB (`SEND_MAX` in home.js, `SEND` in roartransfer-r2), or what is
  left when that is less.
- Counted by roar_transfer_space (roarme, supabase/transfer-space.sql): Studio files of one's own projects, sent, received, Bin.
  Asked by roartransfer-r2, roarstudio, roarstudio-transfer and roartransfer-pro. The admin has no limit. 1, 3 and 7 days are
  always there, even with fewer days left. Studio takes new files only while the owner of the project has Pro.
- Here: `spaceNow` and `durPaint` in home.js (each length with the day it ends), Your space in Settings > Account. Files past
  128 GB go up in 64 MB pieces; an upload cut off goes on within 5 days.
- The payment, when it is built, writes `until` and `billing` ('month' / 'year') on roar_transfer_pro; `space_gb` is for a bigger plan
  (Alex thinks of an Enterprise with 2 TB, yearly only).
- Paying (same day, "let us go on with Paddle too"): the button of /pricing/ asks roartransfer-pay (roarme) if buying is open. Closed, the
  page keeps Coming soon and the waiting list; open, Get Pro makes the order for the signed-in account (signed out: sign in first,
  then back by itself, `rt-buy`) and Paddle's checkout opens at roarstars.com/checkout/. Settings > Account: Manage opens Paddle's page
  (card, invoices, cancel). Opens by itself when the price ids and the two secrets are in. Not tried yet with a real Paddle order.
- After Pro ends (Alex, same day): the Studio's files stay 14 days. An email when it ends, one 3 days before, a line on the Projects page,
  then the files and their notes go and the projects stay empty (roarme: supabase/studio-after-pro.sql, roarstudio ending-sweep, every
  morning). Paying again stops it. Gifts and trials that end count too; who never had Pro and the admins never do.
  The iPhone app and RoarMe still offer the old sizes until their next version; the server accepts them.

## 26 December 2026: RoarTransfer Pro is 25 euro a month with 500 GB

- Alex: 25 euro a month plus VAT (23 stay after Paddle), 250 a year (2 months free), 500 GB, on the pricing page (EN and GR)
  and on roarstars.com. What we sell is the Studio, for photographers, videographers and music producers, on a private, encrypted cloud. Paddle keeps 5% + 50 cents of the total with VAT.
- Paying: proposed on roarstars.com (its domain is approved by Paddle), with the button here going there. Not built yet.

## 26 December 2026: no visitor id in the browser

- Alex: cookies checked on everything we have made. The site sets none and needs no notice. The visit counter kept a random
  id in the tab (rt-vid): an id stored for counting needs consent like a cookie, so it is gone. Each opening sends a new
  number, so Admin > Website's visitors now count openings and read a little higher. Privacy page updated.
- Never store an id for statistics, and load no YouTube, Vimeo or Spotify player before a press, without asking first.

## 25 December 2026: Sign out ends only this device

- Every signOut() here now asks scope local (home.js, studio/app.js). With no scope supabase-js signs the person out on every
  device and ends the Roar connector in Claude too. Rule: never call signOut() without a scope.

## 22 December 2026: the iPhone app 1.0.2 and the clean-up of the storage

- The app (repository roarme, transfer-ios/): uploads go on with the phone locked or the app closed; what failed or was
  stopped stays chosen; speed and time left; Delete goes to the Bin with Restore in the app; light preview pictures, a
  video's from the 6th to 7th second; no needless sign-outs; Sign in with Apple and Google; one Back on a link's page.
  An upload was cut half way in the simulator and the very same 950 MB file came back. Not yet tried on Alex's iPhone.
- roartransfer-r2 v35 (live): the hourly sweep reads every live link page by page and stops before deleting on any error.
- Open: Share to RoarTransfer needs the App Group group.com.themadlions.roartransfer (Alex, developer.apple.com).

Read this first. README.md describes every feature; this note says where things stand and what the next job is.

## Where things stand (16 December 2026)
Everything below this section is live. What is still open, in one place:
- **Download all (.zip)** is made by the site since 13 Dec (Worker /__zipall). Proved with a small real link; not yet
  seen in a real Safari nor with a link of many GB (Alex's DJI link was the reason). If a huge zip stops half way, look at
  the Worker's CPU time first (limits.cpu_ms 300000; the CRC of every byte is worked out there).
- **A link's picture in chats** (8 Dec): a file's own link (roartransfer.com/<file token>) takes the picture of the upload
  it was sent in when it has none of its own (roar-transfer-get v36 preview(): coverKey, never sent out in ?meta=1). Only
  the upload's first file gets it; the other files' own links still show the plain og.jpg. Covers are made at send by the
  page (makeCover), by RoarMe (r2upload.js coverFor) and by the iPhone app (Uploader.cover), never for a password or a
  pay-locked transfer. RoarMe no longer keeps a plain RoarTransfer card (roar-unfurl v3: two minutes; linkCard.jsx plainRt).
- **RoarTransfer for iPhone** (roarme repository, transfer-ios/): three tabs (Send, My Files, Account). Version 1.0.0 was
  approved by App Review; 1.0.1 is being built (a link's video or photo shows itself). Share to RoarTransfer is still out
  of the builds until Alex makes the App Group group.com.themadlions.roartransfer in developer.apple.com and ticks it on
  both App IDs (com.themadlions.roartransfer and com.themadlions.roartransfer.share).
- **Greek is off** on the site since 6 Dec ("we do the Greek later"); window.RT_GREEK brings it back.
- **Not seen on a real iPhone**: Studio inside the page's frame (scrolling, the keyboard in Settings, full-screen video),
  a PDF inside a page.
- **Asked, not answered**: a star on Studio folders (needs a database change).
- **Parked by Alex** (he will say when): cloud space packages for Pro (R2 goes from $0.015 to $0.0185 per GB per month on
  15 March 2027, count with the new price), selling Pro (a KAD first; Paddle or Lemon Squeezy; Apple's In-App Purchase
  inside the iPhone app), Pro's prices, the Greek.
- **Can be removed**: the old My Brand code in home.js (paintBrandPage and around), no longer reached.
- This repository has no build check: a PR is merged once `sh build.sh` ran and the change was seen in Chromium.

## 20 December 2026: a project's head
- Inside a project (and a plain folder) the head has the projects' own search bar between the title and New (Alex: "the
  same bar, not the button that opens a search"): studio/app.js drawProject `#fq` (`.pq.fq` in `.head.fqhead`), which
  filters the rows of this page by name as you type (accents ignored; a kind's line with nothing left hides, "Nothing
  here is called ..." when empty; the words are kept while the page redraws). The round search button is hidden there;
  `/` and Cmd+K still open Search everything. A share link's page is untouched.
- A project's title is one line, smaller: the client in grey, a dot, the title in bold (`.ptitle`); the number of files
  left the head (it is the title's tooltip, and All shows it). On a phone: back and cover, the title, the bar, the buttons.
- Seen in Chromium at 1440 and iPhone 13 with a made-up project (tracks, versions and a folder routed over lib.js's stubs).
  Not seen on a real iPhone.
- Asked by Alex the same evening, not built yet: the "Create a new item" window (New) looks off; he wants plain choices
  (Audio, Video, Photo, Folder, File). Waiting for his answers on what happens to Selection folder, New playlist and
  From RoarTransfer. He also thought about typed projects (Photo / Video / Audio / Files) and dropped it; and said the
  project should not open on All with everything mixed (still thinking, nothing to build yet).

## Done on 5 December 2026, evening: one page for the whole site
Alex asked that going between tabs never reloads or jumps. Instead of merging the two programs (two stylesheets with
clashing classes, about 30 clashing ids, two routers), Studio's own document now lives **inside** RoarTransfer's page:
- home.js (block "one page for the whole site"): once signed in, a frame `#rt-stu` with `/studio/` starts a moment after
  the page settles (`oneSoon`); a tap on Studio or Settings (`oneLink`, also the gear and a slide past My Files) shows it
  (`oneShow`: fade .24s, Studio's content slides in), and `go()` of any tab of this page hides it. `window.rtStudio` is
  what the frame calls: `home(h)` (Send, My Files, Admin; `#brand` = Settings > My Brand), `at(h)` (the address bar
  follows the frame; a browser Back step inside the hidden frame shows it again), `back()` (Settings' Back).
- The address bar: `/#studio`, `/#studio/p/<id>`, `/#settings/...`. index.html hides its own content (`stu-wait`, at most
  4 s) while such an address opens. studio/index.html sends a signed-in top-level `/studio/` address to `/#studio...`
  (not with any `?`, so `?s=` links and sign-in returns stay); nav.js now turns `/#brand` into `/#settings/brand` in place.
- studio/app.js: `EMB` (in the frame), `toHome`, `outHome` (a sign-out starts the page again), `navTo` (links and slides
  to other pages of the site go to the page), `RSLang.set` reloads the whole page; `embAt` reports the hash.
- The speculation rule that prerendered `/studio/*` from `/` is gone (it now redirects).
- Checked in Chromium (computer 1280/1440 and iPhone 13): every page looks as before; Send > Studio > Settings > Admin >
  Settings > Send > Studio > My Files with **one page load in all**; phone slides between My Files and Studio; GR from
  inside Settings; `/studio/?s=` and signed-out `/studio/` untouched; `/studio/#p/<id>` and `/#brand` land in the frame.
- Open: not yet seen on a real iPhone (a fixed full-screen iframe should scroll inside on iOS 15+; check scrolling,
  the keyboard in Settings fields and full-screen video in Studio). Safari's toolbar no longer shrinks while scrolling
  Studio (the page itself does not scroll there). Old My Brand code in home.js (`paintBrandPage`) can still be removed.

## 6 December 2026: Studio's pages still, and Read over the page
- Every page of Studio with a head (project, folder, song, file, Finals, playlist) now has the still frame on a computer,
  as Settings and Admin: app.js `vbWrap` (a MutationObserver on #view) puts whatever follows `.head` into `.vbody`, the
  only thing that scrolls (no scroll bar, faded edges); the notes beside a player stay at its top. A phone scrolls as before.
- Read on a PDF, Word or text file opens the document over the frame on a computer, over the whole screen on a phone
  (`docRead`: the pane goes to body, `fit()` sizes it to #view; bar with the name, Download, Close; Escape closes; "Note
  on this" closes it first). The page under a frame no longer scrolls (home.css `html.stu-on`).
- Every frame the height of My Files (Alex, 6 Dec): on a computer every frame (Send aside) starts at 129px and ends at
  100dvh - 250px, the footer at the same place and size (studio/style.css last blocks; home.css #v-admin 250). The
  header's account pill (PRO, mail, sign-out) and EN | GR in Studio match the other tabs to the pixel; the frame is
  100vw wide so its own scroll gutter falls where the page's does (the 15px sideways shift is gone).
- The Send card had lost its frosted glass since 5 Dec (#199): a view-transition-name kept all the time closes its part
  off, so a backdrop blur inside sees nothing. nav.js now names the parts only while a transition runs
  (:active-view-transition). Measured: the card is pixel for pixel as on 4 Dec.
- Studio's header with a Pro's own logo: the logo shows from the first frame (rt-own) at the same place as on the other
  tabs (.rt-own margin). The frame has no title (it showed as a tooltip "RoarTransfer Studio"), only aria-label. The frame
  loads /studio/?v=<fingerprint of studio/index.html> (index.html <meta name="rt-stu">, written by build.sh), so a
  browser never shows a ten-minute-old copy of Studio beside a new RoarTransfer.
- The account pill's round sign-out is centred on every tab (home.css #who #out2: a pill rule had pushed its sign aside).
- My Brand's preview in Settings: the site's own pictures are kept as 'stills/…', which inside /studio/ pointed nowhere
  (black preview, a broken picture in the middle); brPreview puts the root in front, and a picture that fails falls back.
- The still frame scrolls only when what is in it does not fit (vbFits: .vscroll), with no fade or bounce while it fits.
- Studio pages' head: the search first, the bell last, right of the ⋯ (dockTools).
- A song's page: the notes beside the player are as tall as the player, whatever tab is open (notesFit, a ResizeObserver
  on the stage and the stats; the Notepad's field fills it). Stats under them: no All stats button, small numbers, folding
  with its arrow; with no visits one quiet line.
- Test bed for Studio's pages with a song, a PDF and a photo folder: not in the repo (it lived in the session's scratch).
- Open: on an iPhone a PDF inside a page may show only its first page; if Alex sees that, open it in Safari's own viewer.

## 6 December 2026, later
- The glass frame on a phone too (Alex, 7 Dec): Studio's page (#view::before, 18px from the edges) and My files' .dv-main, as on a computer.
- Studio darkens to 75% black (was 50%); leaving Studio the picture lights up again slowly (home.css .bg::before, html.stu-undim from oneHide, 2.6 s). Six grid samples (https://claude.ai/artifact/Hf9CbJXkwN3UVSQVYdfa3K): Alex took 3, Glass label, live: square tile, the picture filling it, a frosted card inside its foot (#pgrid.g-big), edit and delete at the top right on hover (.pact a child of .proj). List mode as My files' list: a table (#plist, paintList) with Name, Client, Files, Updated, Created (picked from the dots in the views, rs-pcols) and dots on each row (projCtx).
- Studio Projects, second pass: the photo darkens slowly to 50% black on every opening (@property --rsdk, rs-dim 2.6 s; index.html's oneShow calls rtDim), no accent tint; no Projects title; one row: search, New project, grid | list as My files', the bell; at the foot "N projects · size" and the size slider (rs-pz, --pz on #pgrid).
- Studio: the background photo 50% darker with a 50% wash of the accent (body::before, blend color); the Projects page has My files' bar: a wide search that filters the projects, New project in the kinds' place, then the views (.projbar, kept still with the head by vbWrap); the bell stays where it was.
- Links show a change at once: the Worker asks GitHub Pages for a page under a passing extra key (__rtv, every 5 s, never seen in the address), so GitHub's 10-minute CDN copy of each link address is skipped. Deployed 6 Dec.
- One file's link matches version I of the sample (Alex, 6 Dec: "do you see them the same?"): the file is one plain line, the name in bold at the left and the size at the right, no box and no icon (#get-list.one); Download 52px, 16px words. The sender stays the logo and "sent you" in the middle, as Alex asked.
- One file's link, version I of https://claude.ai/artifact/H7dk9MvN9keKqmSnbzLecw (Alex, 6 Dec: "I", keeping the logo and "sent you" as they were): the card 572px (10% wider); under Download a box with how long is left ("3 days left", the day and hour) and a bar that empties toward the end (#get-clock; the whole is the plan's days that hold what is left, 1 / 3 / 7 / 30, since the link does not say when it began; orange in the last day). The Expires chip is not shown there any more.
- RoarTransfer's page never runs inside Studio's frame (Alex, 6 Dec: back from Studio to My Files, the right click gave Safari's frame menu, so the page had opened inside the hidden frame): index.html's head hands the tab to the page around it (rtStudio.home) and empties the frame, or moves the whole tab if there is no such page.
- A folder's link reads "sent you a folder" ("σου έστειλε έναν φάκελο") under the sender (Alex, 6 Dec). Three layouts for the one-file page were offered as a sample (https://claude.ai/artifact/QJNEXwiDEEWW3Xgovm3R3m, 10% wider card, Download under the video); waiting for Alex's pick.
- Pages are never kept stale (Alex, 6 Dec: a change did not show even after a hard reload in Safari): cloudflare/worker.js (Worker roartransfer-og, deployed 6 Dec through the Cloudflare API) sends Cache-Control no-cache on every HTML page, a link's page included (GitHub Pages gave 600 s); ?v= files, fonts and stills keep their long cache.
- The side list's right click (Alex, 6 Dec): My files and Shared show nothing (not even the browser's menu); Received shows Copy Folder URL, which copies the Pro's receive page (roartransfer.com/u/<slug>; greyed without one); Favorites keeps its folder menu (Get link); Bin / Expired has Empty bin.
- A folder's link has no name or count at the top any more (Alex, 6 Dec: "take the title out completely"; the count is at the foot): the sender, the fading line, then the search row. Test screenshots that had slipped into the repository (gf-*.png, fl-*.png) were removed; scratch tests write only to the scratchpad.
- A right click on Bin / Expired in MyDrive's side list opens a small menu with Empty bin (greyed while the bin is empty); it asks first and empties, as the button in the bin does (emptyBinNow).
- Folder menus have no Open (Alex, 6 Dec; a tap opens a folder anyway). A right click or long press never picks up a button's words anywhere (user-select none on buttons, pills, MyDrive's side list, tiles and rows; fields keep theirs), on RoarTransfer and in Studio.
- A folder's link, second pass (Alex, 6 Dec): the folder's name and its count stand at the left of the search, in the same row (.gf-head; on a phone above the search, centred); the sender's logo and "sent you" sit a little lower with a soft fading line in the accent under them (.gf-sep).
- Sign out is a small pill with its word beside the sign (Alex, 6 Dec: "you have to look for it"): #out2 on RoarTransfer's page, #rt-out in Studio; on screens under 480px the round sign alone.
- Top right (Alex, 6 Dec): the Studio Delivery pill is gone from every page (Studio is a tab once signed in). On a link's page whoever has no account sees one Sign up pill there (#signup-get, upSee: html.is-get while the link is shown, hidden when signed in); it opens the sign-up form and, as the one last download does, brings them back to the link afterwards (rt-grace).
- A link's page (?t= or /<token>) shows nothing at the top right (Alex, 6 Dec: the Studio pill was there): an inline script in index.html's head marks html.is-get before the first frame, and .top .end is hidden on it.
- One file's link (Alex, 6 Dec): Download right under the file's box, both with the video's 18px corners (--get-r); the expiry moved inside .get-foot, under Send your own files and Report abuse, exactly as wide as the two (a grid of two auto columns, the expiry across both).
- Copy link did nothing in Safari (Alex, 6 Dec, a folder's link window): home.js copyNow(text) copies with the old copy command inside the tap (a hidden textarea), then the clipboard API only if that fails; every copy in home.js goes through it (folder link window, Get link, file menus, Pro page, admin emails).
- Fonts with Greek only (Alex, 6 Dec: "B, keep them all, put it in"): Jost has no Greek, so every page's @font-face for Jost now takes its Greek letters from Commissioner (fonts/commissioner-greek-300..700.woff2, OFL, by unicode-range under the same family name), so a Greek title no longer falls to another face. Studio's Sora (no Greek) is gone; every look uses Jost. MyBrand's titles' faces (home.js and studio/app.js BR_FONTS) are 21, all checked for Greek: Jost, Inter, Manrope, Commissioner, Geologica, Didact Gothic, Ubuntu, Fira Sans, IBM Plex Sans, Advent Pro, Jura, Comfortaa, Ysabeau Infant, Literata, EB Garamond, GFS Didot, GFS Neohellenic, Piazzolla, Roboto Slab, Sans, Serif; shown as "Aa Αα" tiles, fetched from Google Fonts only when worn or offered (loadFonts). A new face goes in only if it has Greek.
- A folder's link looks like My Files (sample https://claude.ai/artifact/LCFMbWyk19kWSnrcU2Fqqj): one wide window with the sender, the title and the count, then a search, the kinds there are (videos, photos, files) and grid / list in one row, tiles sized by a slider (kept on the device, rt-gfview), list rows with a round download, and Download all small at the foot's right (moved into .gf-foot; put back for a plain link), sticky at the foot on a phone.
- Drop targets keep their lines whole (Alex: the lines were cut left and right while dragging onto Favorites, Bin, own folders): no scale on #dv-nav .dv-drop, a folder tile lit as a drop target draws its ring inside (.dv-pic::after). Share / Copy link in the folder link window: two pills of the same width, each word centred in its own (block span, no gap), for Safari too.

- The Bin (Alex, 6 Dec: "whatever I delete goes to the Bin first"): Delete anywhere in MyDrive (⋯, the picks' bar, a Received folder, dropping on Bin, Details, the classic list) calls stopOne, which for a live file is roar_transfer_bin (link stopped, file kept 30 days) and for something already in the Bin is roar_transfer_empty_bin (for good). loadMine reads roar_transfer_binned (binSet, m.binned; a binned file from my receive page comes back with its sender); dvAll keeps a stopped link only when binned. In the Bin: ⋯ Restore / Delete for good, the picks' bar has Restore (roar_transfer_restore). SQL: roarme supabase/transfer-bin.sql (applied 6 Dec; R2 files kept by a hidden 'bin-keep' live row, so roartransfer-r2's sweep was not changed). Studio Delivery is gone from My Files (Alex: send from Studio itself); its code (paintStudio and the rest) stays, unreachable.

- Phone top row set straight (Alex, 6 Dec): line one the places sign, the search pill and the views; a ::after break; line two the kinds, then the link, the bin and the picks' bar (end of home.css). A picked tile's ring is drawn inside its edge (.dv-pic::after inset shadow), since the outer ring was cut at the panel's left and right edges.

- Dragging is our own now, not the browser's (Alex, 6 Dec, Safari still drew its see-through copy of the tile beside our card): a press on a file, a Studio delivery or a Received folder that moves 6 px starts dragBegin (our card follows the pointer), the place under the pointer is found with elementFromPoint and lit, letting go calls dropMineOn / dropStuOn; the click that ends a drag is swallowed; native dragstart on those tiles is cancelled. Native drop is kept only for files from the computer. Folder tiles are drawn in the accent of the moment (FOLD_ART: back, a white sheet, front in var(--red), glow from --acc-rgb), so a green accent gives green folders.

- Folders among the files are tiles the size of a photo (16:9, foldTile) in Received and Studio Delivery, the name under a shade, ⋯ on them (Alex, 6 Dec). A Received drop folder: ⋯ / right click = Open, Download all, Delete folder (asked, stopOne on each file); a star that puts all its files into Favorites (gdFavToggle); pickable (selection key 'gd:<drop>', selItems takes its files) and draggable onto Bin, a folder or Favorites. A Studio project or folder: ⋯ / right click = Open, Download all (stuFoldMenu); no star there (Studio items are not transfers, so Favorites cannot hold them without a database change).

- Studio Delivery as the other places (Alex, 6 Dec): paintStudio draws grid or list with the slider (projects and folders as folder tiles, deliveries as tiles with their thumb and name, rows with size and date), the count at the foot, the kind signs filter. Picks work there too: selection keys are tokens or 's:<track id>' (selKey, SELABLE), Cmd / Shift click and the box. Dragging one or many tracks onto a folder of the project, or onto the back sign beside the title (one level up), updates roarstudio_tracks.folder_id (stuMove); the picks' bar has Move (stuMoveMenu, the project's folders) and Download (stuSelDownload, the newest version of each). No Delete in Studio Delivery (Alex: "2", delete inside Studio). Known: on a phone the top row's view and kind signs float over the page in every place (seen 6 Dec, not changed yet).
- Send's card no longer stretches out of the previous tab's card when it appears (nav.js: #v-pick has its own view-transition name, rt-pick, and slides in at its own size).
- Admin > Backgrounds: each picture has a round eye beside its X (Alex: "turn some off without deleting them, to put them back later"). Off = dim and grey with a crossed eye, never shown on the site (home.js onBgs() is the list the site picks from; Admin shows all). Column roar_transfer_backgrounds.off (boolean, default false), applied on 6 Dec in RoarMe's Supabase.
- MyDrive's places in Alex's order: My files, Received, Favorites, Shared, Studio Delivery, Expired; then FOLDERS with a fine gradient line to its right (.dv-nav-kl, always shown) and one's own folders under it.
- No title over My files in MyDrive (#dv-title hidden on 'all'; the other places keep theirs). Studio's start: Projects (28px) and "N projects · size stored" on one line, centred with the buttons (.head.phead).
- MyDrive's tiles (grid view, every place: My files, Received, Favorites, Shared, Expired, folders): only the picture, the star and the ⋯ as round dark glass on its top right corner (.dv-tile2 .dv-tacts); name, size and days left are the tooltip. Received got tiles too (open sign on the corner, the picture from /og/<bundle>.jpg when there is one).
- MyDrive tiles 16:9. The views: big tiles first, list second, then ⋮ (#dv-colsbtn) with Sent, Expires, Size, Downloads to tick (dvs.cols, kept in rt-drive-v, all off to start); the ⋮ shows only in the list and folds into the capsule in the tiles (.dv-views.is-list). Columns: the name takes what is left (at least 200px), Access 110 to 170px, the others 64 to 110px, so the gaps stay even. The list shows Name and Access to start (Access can be unticked in the ⋮ too, dvs.cols.access false) (Access = the emails it went to, the chat, "Anyone with the link" once downloaded, else "Only you").
- Bin / Expired (was Expired): no title and no filters there; Empty bin at the right (#dv-v-bin) calls roar_transfer_empty_bin(paths), which hides the ended files for that person in roar_transfer_hidden (applied 6 Dec; roar_my_transfers leaves them out). Admin's numbers are untouched.
- No filter row (Type, People, Sent, Source) in MyDrive any more: three signs in a capsule left of the views (#dv-kinds: Videos, Pictures, Other = anything not a video or picture); a second tap shows everything.
- No titles over MyDrive's places at all (Received, Favorites, Shared, Studio Delivery, folders); only a Studio project inside Studio Delivery keeps its name with its back. A folder's Get link (Favorites too) is a round chain (#dv-flink) at the end of the row, only in a folder; MyDrive has no X (#dv-exit hidden).
- Folders show only in the side, never among the files in My files (folds is always empty in paintMine's body).
- No fade over the first row of MyDrive's files (computer): .dv-body's mask fades only the foot; 8px room above the first row.
- No top fade anywhere on a computer (Alex, 6 Dec): Settings (Account, My Brand, Transfers, Emails), Studio's still pages, Studio admin, Admin's panes; each scroller fades only at its foot.
- MyDrive's preview (dvPreview): picture and bar centred on the screen, the video plays at once (autoplay). Under it one small bar (home.js lmBar, lmInline): the name with size, date, state and counts on one line and every action on the right; under it Send by email and two pills, Expires <date> and Password <None/On>, each opening its controls (lmDet's expiry chips, or password and Locked until paid) in a row under them (lmTab). No Activity there (Alex: "not needed here"). The old two columns are gone; My transfers' own window (lmOpen, not inline) is unchanged.
- No New transfer in MyDrive (#dv-new hidden; gone from the phone's + menu too): Upload and New folder share the row.
- On a computer Upload and New folder are 48px pills at the search's height and line; My files (the first place) starts level with the first row of files (.dv-acts3 margin-top 8px, #dv-nav margin-top 26px).
- The top row's signs (kinds, views, columns, link) show our own label on hover: a small dark glass pill rising under the sign after .25s (the title moves to data-tip on mouseover, so the browser's grey tooltip never shows).
- MyDrive's search reads Greek as typed (home.js sFold / sPhon / sMatcher): accents or none, ς/σ, ι η υ ει οι alike, ο ω, ε αι, μπ/b, ντ/d, γκ/g, and Greeklish (h as η or χ, x as χ or ξ, 8 as θ). Matches by sound also show "Maybe you mean" with the names found as pills under the search (#dv-sugg); a tap puts one in the search. Received uses the same matcher. The search's clear X is drawn white as the words.
- MyDrive's top row moves like water (Alex, 6 Dec): the folder's link grows out of the row with a small overshoot and a wobbling round, and goes back into it (.dv-flink.show; width, margin, scale on a springy curve), the search gives way and takes the room back; view and kind signs swell on hover, sink on press and pop when chosen; Maybe you mean pops in. Off with Reduce Motion.
- The top row's link (Alex, 6 Dec, his final word): in a folder or Favorites the round chain button alone, as before (.dv-flink.round, tooltip Get link), opening the folder's link window (Share, Copy); in Received a pill Copy URL that copies roartransfer.com/u/<slug> at once (green Copied for 1.6 s). Empty bin rides in the same row in Bin / Expired and grows out at the right (.dv-binbtn).
- Drag a file to a place in the column (Alex, 6 Dec): onto Favorites it gets its star and keeps its folder (it used to be pulled out of its folder), onto one of my folders it goes in, onto My files it comes out of its folder, onto Bin / Expired it is deleted after rtAsk. A card of the file follows the pointer (.dv-ghost), the place under it lights (red for the bin), places that take nothing fade, the place pops on the drop and a note says what happened (.dv-note).
- The foot of the files (Alex, 6 Dec): one quiet row at the bottom of the files' panel (#dv-foot): at the left how many files are shown and how big (footSet, from the list in sight, Received included), at the right a minimal slider (#dv-zoom, 0.7 to 1.5, kept in rt-drive-z) that sets --dvz on #dv: tiles get wider or narrower, rows taller with bigger signs and names. Hidden in Studio; the slider hidden on a phone.
- Picking many files (Alex, 6 Dec): in the files' panel a box drawn with the mouse from empty space picks every file it touches (Shift / Cmd keeps the earlier picks); Cmd / Ctrl / Shift + click picks or lets go of one; Escape or a click on empty space lets go. Picked files wear a red ring; the foot says "N selected". Dragging a picked file carries all the picks (the card shows a count) to Favorites, a folder, My files or the bin (one question for all). dvSel holds tokens; a MutationObserver marks them again after a repaint; changing place lets go. Not in Received or Studio.
- How a held file looks (Alex, 6 Dec: "it looks like a copy from another site"): the browser's own drag picture is an empty GIF (EMPTY_IMG); our card (.dv-ghost.dv-float: solid, a red rim with a soft red glow, tilted -2.5°, a stack behind it for many) follows the pointer from document dragover; the files where they were go faint with a dashed outline (.dv-lifted); dragDone() clears it all on drop or dragend.
- The picks' bar in the top row (Alex, 6 Dec): while files are picked, #dv-selbar grows out like the link: "N selected", Move (a menu of my folders and My files; selMoveMenu, data-smv), Download (each file's address from roar-transfer-get, one after another; selDownload), Delete in red (one rtAsk for all; selDelete). selHere() lets the picks go when the place changes.
- Received as a drive (Alex, 6 Dec: "each received in its own folder named by who sent it; inside, do whatever I like"): roar_transfer_inbox_files() (applied 6 Dec, v2 with path and downloads, the bin's hidden ones left out; SQL in roarme supabase/transfer-inbox-files.sql) is loaded with My transfers in loadMine and its files join `mine` as got items (got, drop, from; they are the owner's own links under pro/<id>/inbox/). inNav: Received shows one folder per drop (data-fold gd:<drop>, the sender's name or email, its count); inside (nav f:gd:<drop>) a back and the name over the files, and everything My Files does: preview, star, my folders, picking, dragging, the picks' bar, delete (bridge delete, own inbox path), bin once ended. A received file shows in Received, my folders, Favorites and the bin, never in My files or Shared. The classic My transfers list leaves them out. Photos and videos get their picture from the file (gotPictures). A drop folder takes no drops.
- Safari's drag picture: an Image held in memory is ignored there, so the drag picture is a 1 px clear dot put in the page for the moment (.dv-dragdot).
- The search's clear X shows only when something is typed (:placeholder-shown hides it).
- The size slider: a double click puts it back to the start (Alex, 6 Dec). The search's clear X is white (an old filter: invert rule had turned it grey).
- Download all (.zip) made by the site (Alex, 13 Dec: in Safari a link past 2 GB went one file after another, silently): cloudflare/worker.js POST /__zipall takes the link's files (token, ticket, name, size) in a form field `j` and answers one stored .zip with its exact length, file after file from R2 through roar-transfer-get (counted there), any size; it carries a copy of zip.js (keep the two in step) and the Worker has limits.cpu_ms 300000 (the CRC of every byte is worked out there). home.js zipServer posts the form into a hidden frame whenever the zip worker (zip-sw.js, Chrome / Firefox / Edge) is not there, before the in-memory way; words in the frame mean the site refused, and the page then offers one by one. Deployed 13 Dec through the Cloudflare API and proved with a real two-file link (bytes equal). Not seen in Safari itself.
- A folder's link opens a folder (Alex, 6 Dec: "a folder like mine in My Files, only that one"): roar-transfer-get (v35, source in roarme supabase/functions/roar-transfer-get) answers a folder's bundle with folder: true and never 'expired': what is in it now, its ended files marked ended (no address), an empty folder as files []. The page (home.js paintFolder, CSS .gf-*) shows the folder's name, N files · size, tiles 16:9 with the picture (image or a video frame) or the kind's sign, a round download in the corner, name and size under; ended ones greyed with Expired; a tap on a picture or video opens it big (gfOpen); Download all (.zip) for what is alive; "This folder is empty." when nothing is in it. The meta preview no longer calls a folder gone.
- Our own question window (Alex, 6 Dec: "not the browser's, in our own look"): home.js rtAsk(msg, label) replaces every window.confirm in home.js (delete folder, empty bin, stop a link, delete selected, reset brand, remove a background, take Pro, the zip fallback): the menus' dark glass, the question, Cancel and the answer as pills, red for what deletes; Enter answers, Escape or a tap outside cancels. Never window.confirm again in home.js. studio/app.js still has two.
- Send's card grows or shrinks into the other pages again (rt-page on #v-pick), its inside never stretched: the old and new pictures keep their own size, centred, in a box that clips (nav.js image-pair overflow hidden). The cards' glass fades in .45s after a page change (html:active-view-transition main > .card has blur 0). On a phone Videos / Pictures / Other stand on a line of their own under the search.
- Greek off for now (Alex, 6 Dec: "we do the Greek later"): no EN | GR and no Language row anywhere; home.js setLang and studio/i18n.js force English unless window.RT_GREEK is set. Nothing of the Greek is deleted (EL tables, /el/ page stay).
- The top of every window is 48px and starts at the same place on a computer: MyDrive's search row, Studio's Projects row, Settings' tabs, Admin's tabs.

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
