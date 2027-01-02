# RoarPhotos (Mac)

A photo and video library for the Mac that works without internet. Alex, 27 Nov 2026: "an app like Google Photos, for
offline, first for macOS".

- Tauri 2: Rust behind (`src-tauri/`), one plain page in front (`src/index.html`, `app.css`, `app.js`, no build step).
- The look is RoarKit's (2 Jan 2027): black, glass, white light on what is chosen, red only on the one main action.
- English and Greek (`src/words.js`): English for a new user unless the Mac is in Greek; someone who had it when it was
  only Greek keeps Greek. The choice is at the foot of the side. New words go in `words.js` too.
- It ships empty: no folder, photo, account or path inside. An update never touches the library.
- The photos stay where they are. You give it folders or drives (the + by Folders, or drag a folder onto the window);
  it reads them and keeps its own SQLite library (`library.db`), thumbnails and RAW previews in
  `~/Library/Application Support/com.themadlions.roarphotos/`. Nothing is copied, moved or uploaded.
- A scan on every start and on + (`scan.rs`): new and changed files are read, files gone are dropped, a drive that is
  not plugged in is left as it was (its photos come back when it is). Stars, colours, favourites and albums stay.
- What a file says (`meta.rs`): EXIF for photos (date taken, camera, lens, ISO, f, shutter, focal length, GPS, size;
  HEIC and TIFF-based RAW), the moov box for MP4/MOV (date, length, size, and an iPhone's own make, model and place).
- Thumbnails by macOS itself (`thumb.rs`): `sips` for photos (every RAW the Mac can open), Quick Look (`qlmanage`) for
  videos; RAW files get a 3000 px JPEG for the big view, made once.
- The window: the grid by day and month with the years on the right, Photos / Videos / Favourites / Hidden, albums,
  folders, search (name, folder, camera, lens, date), filters (stars, colour, camera), newest or oldest first, tile size.
  Click opens, ⌘-click or the circle selects, Shift-click a range, "Select the day" per day.
- Keys (Lightroom's): 0-5 stars, 6 red, 7 yellow, 8 green, 9 blue, F favourite, H hide, E export, C compare,
  ⌘⌫ to the Mac's Trash, arrows, Enter/Space opens, I info, Esc.
- Compare: 2 to 4 side by side, a click shows 100% at the same spot in all of them, the mouse moves them together.
- Export: copies of the originals into a folder you choose (for a client or an editor); names never overwrite.

## Build

- On a Mac: `npm install`, then `npm run dev` (the app with live reload) or `npm run build` (a .dmg in
  `src-tauri/target/release/bundle/dmg/`). Needs Rust (rustup.rs) and the Xcode command line tools.
- At GitHub: every push that touches `roarphotos-mac/` is tested and built on a Mac (`.github/workflows/roarphotos-mac.yml`,
  not signed, only a check).
- A new version for people (signed with our Developer ID and notarized by Apple since 2 Jan 2027, so it opens with no
  warning), two steps:
  1. Run workflow "RoarPhotos for Mac", with publish, in the repository **roarme** (`roarphotos-mac.yml` there, because the
     Apple key is in that repository's secrets). It builds this branch as 0.2.<run>, signs it and checks it.
  2. Write that version in `roarphotos-mac/RELEASE` and push. `.github/workflows/roarphotos-release.yml` takes the files,
     checks the signature again and puts them on the release `roarphotos`.
  The Lab's link stays https://hub.themadlions.com/get/roartransfer/roarphotos/RoarPhotos.dmg
- Tests: `cd src-tauri && cargo test` (EXIF from a real JPEG, a hand-made MOV, a scan that keeps ratings).
- The window: `DEMO=<folder> node test/window.test.cjs [folder for pictures]` goes through every screen and action in a
  browser with a made-up library (`test/mock.js`; needs Playwright, and a folder with `items.json`, `p/` and `t/`).

## Settings

One button at the foot of the side, also RoarPhotos > Settings… in the Mac's menu (with Check for Updates… beside it) and ⌘, :
the version with "Check for updates", which says what it found, the subscription and its key, and the language.

## Updates

RoarPhotos updates itself (src-tauri/src/update.rs): every two hours, when its window comes to the front after ten minutes or more, and from Settings, it reads latest.json from the release `roarphotos`,
downloads RoarPhotos.app.zip with the Mac's curl, unpacks it with ditto, checks that it carries our own signature, and the
side shows "Restart to update"; restarting (or quitting) swaps the app. Opened outside Applications it offers once per
start to move itself there. Only the check and the licence key go online; no photo, name or path is sent.

## The subscription

`src-tauri/src/licence.rs`, the same rules as RoarMorph's src/licence.js. `SELLING` turns it on (since 2 Jan 2027, with the order on
roarstars.com). Stars, colours, albums and Compare need it; seeing, searching, hiding, opening,
exporting and the Trash never do, so nobody loses the way to their own photos.

## Next

Map of the places (offline tiles), search in words and faces on the Mac (a local model, nothing leaves it),
duplicates and near-duplicates, Apple Photos library import.
