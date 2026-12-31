#!/bin/sh
# Mampatkan GLB: mampat.sh masuk.glb keluar.glb  (perlu: npm i @gltf-transform/cli sharp)
set -e; T=$(mktemp -d)
npx gltf-transform dedup "$1" $T/a.glb >/dev/null
npx gltf-transform resample $T/a.glb $T/b.glb --tolerance 0.0004 >/dev/null
npx gltf-transform webp $T/b.glb $T/c.glb --quality 84 >/dev/null
npx gltf-transform meshopt $T/c.glb "$2" --level high --quantize-position ${POS:-13} --quantize-normal 8 --quantize-color 8 --quantize-texcoord 12 | tail -1
