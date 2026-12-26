#!/usr/bin/env bash
# publish.sh <folder> <branch> : the results, on a branch of their own
set -eu
cd "$1"; git init -q -b "$2"; git config user.name actions; git config user.email actions@users.noreply.github.com; git add -A; git commit -q -m "results for ${GITHUB_SHA}"
git push -q -f "https://x-access-token:${TOKEN}@github.com/${GITHUB_REPOSITORY}.git" "$2"
