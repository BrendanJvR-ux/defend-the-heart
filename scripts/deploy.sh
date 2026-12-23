#!/usr/bin/env bash
# Build the game and publish dist/ to the gh-pages branch (served by GitHub Pages).
#
# The commit that goes up holds dist/ and nothing else. It is made straight from dist/ with an index of its own: no
# temporary worktree and no temporary branch, so a deploy that fails or is interrupted leaves the repository as it
# found it. (The worktree and branch this script used to make stayed behind when the upload failed, and the branch
# then stopped the next deploy without a word.)
#
# The upload is made the way a slow connection needs. GitHub answered HTTP 408 to it on 2026-12-22; what went through
# was HTTP/1.1 with a post buffer larger than the pack. An upload that fails is tried again: DEPLOY_PUSH_TRIES times
# in all (default 3), DEPLOY_PUSH_PAUSE seconds apart (default 20). tests/deployScript.test.ts runs this script in a
# sandbox.
set -euo pipefail
cd "$(dirname "$0")/.."
npm test
npm run build
touch dist/.nojekyll

from=$(git rev-parse --short HEAD)
scratch=$(mktemp -d)
trap 'rm -rf "$scratch"' EXIT

# dist/ as a tree, through an index of its own: the repository's own index and working tree are not touched
gitdir=$(git rev-parse --absolute-git-dir)
( cd dist && GIT_DIR="$gitdir" GIT_WORK_TREE="$PWD" GIT_INDEX_FILE="$scratch/index" git add -A . )
tree=$(GIT_INDEX_FILE="$scratch/index" git write-tree)
if ! git cat-file -e "$tree:index.html" 2>/dev/null; then
  echo "NOT DEPLOYED: the build in dist/ has no index.html." >&2
  exit 1
fi
commit=$(git commit-tree "$tree" -m "Deploy $from")

upload() { git -c http.version=HTTP/1.1 -c http.postBuffer=20971520 push --force origin "$commit:refs/heads/gh-pages"; }
tries=${DEPLOY_PUSH_TRIES:-3} pause=${DEPLOY_PUSH_PAUSE:-20} n=1
until upload; do
  if [ "$n" -ge "$tries" ]; then
    echo "NOT DEPLOYED: the upload to origin failed $n times." >&2
    echo "To send this same build again without building it:" >&2
    echo "  git -c http.version=HTTP/1.1 -c http.postBuffer=20971520 push --force origin $commit:refs/heads/gh-pages" >&2
    exit 1
  fi
  n=$((n + 1))
  echo "The upload failed. Trying again in $pause s (try $n of $tries)." >&2
  sleep "$pause"
done
echo "Deployed $from to gh-pages."
