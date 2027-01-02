#!/bin/sh
# The light copies the pages load (Alex, 3 Dec: "make the website as light as it gets").
# Edit the readable files (home.js, home.css, studio/app.js, studio/style.css), then run:  sh build.sh
# It writes the .min copies with esbuild and puts each copy's fingerprint in index.html / studio/index.html (?v=),
# so a browser takes the new copy at once. Never edit a .min file by hand.
set -e
cd "$(dirname "$0")"
E="npx --yes esbuild@0.24.0"
v() { md5sum "$1" | cut -c1-10; }
# light.js and light-video.js are loaded by studio/app.js itself, only when needed
sed -i -E "s#light\.js\?v=[a-z0-9]+#light.js?v=$(v studio/light.js)#; s#light-video\.js\?v=[a-z0-9]+#light-video.js?v=$(v studio/light-video.js)#" studio/app.js
for f in home.js studio/app.js; do $E "$f" --minify --target=es2018,safari14 --log-level=error --outfile="${f%.js}.min.js"; done
for f in home.css studio/style.css; do $E "$f" --minify --target=safari14 --log-level=error --outfile="${f%.css}.min.css"; done
sed -i -E "s#/home\.min\.css\?v=[a-z0-9]+#/home.min.css?v=$(v home.min.css)#; s#/home\.min\.js\?v=[a-z0-9]+#/home.min.js?v=$(v home.min.js)#; s#/design\.js\?v=[a-z0-9]+#/design.js?v=$(v design.js)#; s#/nav\.js\?v=[a-z0-9]+#/nav.js?v=$(v nav.js)#" index.html
sed -i -E "s#\"style\.min\.css\?v=[a-z0-9]+#\"style.min.css?v=$(v studio/style.min.css)#; s#\"app\.min\.js\?v=[a-z0-9]+#\"app.min.js?v=$(v studio/app.min.js)#; s#\.\./design\.js\?v=[a-z0-9]+#../design.js?v=$(v design.js)#; s#\.\./nav\.js\?v=[a-z0-9]+#../nav.js?v=$(v nav.js)#" studio/index.html
# every page's content policy, with the fingerprints of its inline scripts (dev/csp.js); before the fingerprint of studio/index.html
node dev/csp.js
# the copy of Studio that RoarTransfer's page holds in its frame: the newest one, by its own fingerprint
sed -i -E "s#<meta name=\"rt-stu\" content=\"[a-z0-9]+\">#<meta name=\"rt-stu\" content=\"$(v studio/index.html)\">#" index.html
# the styles the other pages share
sed -i -E "s#/site\.css\?v=[a-z0-9]+#/site.css?v=$(v site.css)#; s#/guide\.css\?v=[a-z0-9]+#/guide.css?v=$(v guide.css)#" about/index.html pricing/index.html privacy/index.html terms/index.html iphone/index.html wetransfer-alternative/index.html el/index.html el/iphone/index.html el/wetransfer-alternative/index.html
ls -l home.min.js home.min.css studio/app.min.js studio/style.min.css | awk '{print $5, $9}'
