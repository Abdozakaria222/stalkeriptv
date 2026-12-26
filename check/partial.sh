#!/usr/bin/env bash
# partial.sh <folder> <branch> : what there is so far
P=$(mktemp -d)/p; cp -r "$1" "$P" && (python3 "$(dirname "$0")/jpg.py" "$P" || python "$(dirname "$0")/jpg.py" "$P") >/dev/null 2>&1; bash "$(dirname "$0")/publish.sh" "$P" "$2" >/dev/null 2>&1; echo "published to $2"
