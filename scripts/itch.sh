#!/usr/bin/env bash
# Build the game for itch.io and pack it as a ZIP to upload there ("This file will be played in the browser").
#
#   npm run itch                                   → release/defend-the-heart-v<version>-itch.zip
#   VITE_SITE_URL=https://you.itch.io/defend-the-heart npm run itch
#       (the address shared links lead to: on itch.io the game runs in a frame at another address, so give the
#        page's own. Without it, links carry the frame's address.)
#
# The build is the game alone: index.html at the ZIP's root, every path relative, no 3D prototype page, no offline
# service worker (itch.io serves every game from one host), no development hooks. Nothing is uploaded: this script
# only writes into release/, which is not part of the source (.gitignore).
set -euo pipefail
cd "$(dirname "$0")/.."
version=$(node -p "require('./package.json').version")
out="release/itch"
zip="release/defend-the-heart-v${version}-itch.zip"

npx tsc --noEmit
rm -rf "$out" "$zip"
VITE_TARGET=itch npx vite build --outDir "$out" --emptyOutDir
rm -f "$out/sw.js" "$out/.nojekyll"

# the checks a host like itch.io needs
fail() { echo "NOT PACKED: $1" >&2; exit 1; }
[ -f "$out/index.html" ] || fail "no index.html at the root of the build."
if grep -Eo '(src|href)="/[^"]*"' "$out/index.html" | grep -q .; then fail "index.html names a file by a path from the site's root: $(grep -Eo '(src|href)="/[^"]*"' "$out/index.html" | head -3 | tr '\n' ' ')"; fi
if grep -l '__scene\|__advance' "$out"/assets/*.js >/dev/null 2>&1; then fail "a development hook is in the build."; fi
if grep -l 'localhost:' "$out"/assets/*.js "$out/index.html" >/dev/null 2>&1; then fail "the build names localhost."; fi
[ ! -f "$out/play3d.html" ] || fail "the 3D prototype page is in the build."
files=$(find "$out" -type f | wc -l | tr -d ' ')
[ "$files" -le 1000 ] || fail "$files files: itch.io takes at most 1,000."

( cd "$out" && zip -q -r -X "../$(basename "$zip")" . -x '.*' )
echo
echo "Packed: $zip"
echo "  version $version · $files files · $(du -k "$zip" | cut -f1) kB zipped · $(du -sk "$out" | cut -f1) kB unpacked"
unzip -l "$zip" | sed -n '4,$p' | awk '{print "  " $4}' | grep -v '^  $' | head -40
echo "Nothing was uploaded. On itch.io: upload the ZIP, tick \"This file will be played in the browser\"."
