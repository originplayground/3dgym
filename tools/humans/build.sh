#!/usr/bin/env bash
# Rebuild both athletes from source.   tools/humans/build.sh <work dir> <mpfb dir>
# <mpfb dir>: the unzipped MPFB 2 add-on (https://extensions.blender.org/add-ons/mpfb/). PYTHON and CHROMIUM can be overridden.
set -euo pipefail
work=$(realpath "$1"); mpfb=$(realpath "$2"); here=$(cd "$(dirname "$0")" && pwd); py=${PYTHON:-python3}; port=5197
assets="$here/../../src/humans/assets"; mkdir -p "$work/blend" "$assets"
"$py" "$here/fetch-assets.py" "$work"
BLENDER_USER_RESOURCES="$work/blend" "$py" "$here/body.py" "$mpfb" "$work"
glb() { pids=(); for w in male female; do RAYS=${RAYS:-40} "$py" "$here/build.py" "$mpfb" "$work/raw" "$work" "$assets" "$w" & pids+=($!); done; for p in "${pids[@]}"; do wait "$p"; done; }
[ -f "$assets/male.glb" ] && [ -f "$assets/female.glb" ] || glb   # the runtime needs a first build before it can be posed
(cd "$here/../.." && exec node_modules/.bin/vite --port $port --strictPort) & server=$!; trap 'kill $server' EXIT
until curl -so /dev/null "http://localhost:$port/"; do sleep 0.3; done
node "$here/export-poses.mjs" "$work" "http://localhost:$port/" ${CHROMIUM:+"$CHROMIUM"}
glb                                                              # correctives and cloth are baked from the solved poses (about 4 minutes; the drape is cached in <work dir>)

# the editable studio athletes: every slider as a mesh delta, the training kit, and correctives per lift
for w in male female; do BLENDER_USER_RESOURCES="$work/blend" "$py" "$here/targets.py" "$mpfb" "$work" "$w"; done
KIT=studio glb
