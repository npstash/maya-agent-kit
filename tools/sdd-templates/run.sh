#!/usr/bin/env bash
# Launcher of the checker for the SDD documents.
#   run.sh check-diagrams FILE...   parse each Mermaid block of the Markdown files; exit code 1 if one is not valid
#   run.sh check-trace SDD_FOLDER   check the trace between the SDD documents of one project; exit code 1 for an error
#   run.sh test                     the static analysis and the tests
set -euo pipefail
dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
assets="$dir/.local_assets"

# Pinned Node.js runtime.
NODE_VERSION="v24.22.1"
case "$(uname -s)-$(uname -m)" in
    Linux-x86_64)  platform=linux-x64;    ext=tar.xz; sha=6c172a9ab6718f7b801fb5a7bd486af2ee5e32758086a04b84fcce2aa77095e6 ;;
    Linux-aarch64) platform=linux-arm64;  ext=tar.xz; sha=dbabf7a1cbf947e6059ffad2c27b80041db97dea1e553b62afdee7f13fca336e ;;
    Darwin-x86_64) platform=darwin-x64;   ext=tar.gz; sha=d132557e7ee2b85af08b0c8c34338e65c6430f2238d01f727728ef42dc83b035 ;;
    Darwin-arm64)  platform=darwin-arm64; ext=tar.gz; sha=89c682593d76cd44233fa53b1563264e7de9cbb189cad169135c5b4fadfbc0a7 ;;
    *) echo "run.sh: unsupported platform $(uname -s)-$(uname -m)" >&2; exit 1 ;;
esac

# 1. Node.js runtime in .local_assets/runtime/.
node_dir="$assets/runtime/node-$NODE_VERSION-$platform"
if [[ ! -x "$node_dir/bin/node" ]]; then
    echo "run.sh: download Node.js $NODE_VERSION ($platform)" >&2
    mkdir -p "$assets/runtime"
    archive="$node_dir.$ext"
    curl -fsSL -o "$archive" "https://nodejs.org/dist/$NODE_VERSION/node-$NODE_VERSION-$platform.$ext"
    if command -v sha256sum >/dev/null; then
        actual="$(sha256sum "$archive" | cut -d' ' -f1)"
    else
        actual="$(shasum -a 256 "$archive" | cut -d' ' -f1)"
    fi
    if [[ "$actual" != "$sha" ]]; then
        rm -f "$archive"
        echo "run.sh: checksum of the Node.js download is wrong" >&2
        exit 1
    fi
    tar -xf "$archive" -C "$assets/runtime"
    rm -f "$archive"
fi
export PATH="$node_dir/bin:$PATH"
export npm_config_cache="$assets/npm-cache"

# 2. Node.js packages in node_modules/, again when package-lock.json changes.
stamp="$dir/node_modules/.lock-stamp"
if ! cmp -s "$dir/package-lock.json" "$stamp" 2>/dev/null; then
    echo "run.sh: install the Node.js packages" >&2
    (cd "$dir" && npm ci --no-audit --no-fund --loglevel=error) >&2
    cp "$dir/package-lock.json" "$stamp"
fi

case "${1:-}" in
    check-diagrams)
        shift
        exec node "$dir/src/check-diagrams.ts" "$@" ;;
    check-trace)
        shift
        exec node "$dir/src/check-trace.ts" "$@" ;;
    test)
        shift
        cd "$dir"
        node_modules/.bin/tsc --noEmit
        node_modules/.bin/eslint --flag unstable_native_nodejs_ts_config .
        exec node --test "$@" "tests/*.test.ts" ;;
    *)
        echo "Usage: run.sh check-diagrams FILE... | run.sh check-trace SDD_FOLDER | run.sh test" >&2
        exit 2 ;;
esac
