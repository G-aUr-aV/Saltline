#!/bin/sh
set -eu
export ZIG_GLOBAL_CACHE_DIR="${TMPDIR:-/tmp}/saltline-zig-cache"
"${ZIG:-zig}" cc -target wasm32-freestanding -nostdlib -fno-math-errno -ffast-math -O3 -Wl,--no-entry -Wl,--export-memory -Wl,--strip-all src/render.c -o assets/core.wasm
# Keep the CPU renderer available where embedding policies disable Wasm.
WASM2JS=${WASM2JS:-node_modules/.bin/wasm2js}
tempfile=$(mktemp)
trap 'rm -f "$tempfile"' EXIT
"$WASM2JS" --all-features assets/core.wasm -O3 -o "$tempfile"
printf '%s\n' '// Generated from render.c by tools/compile.sh' 'export function portable(){' >src/portable.js
sed '/var retasmFunc/,$d' "$tempfile" >>src/portable.js
printf '%s\n' 'return asmFunc({})' '}' >>src/portable.js
