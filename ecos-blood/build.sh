#!/usr/bin/env bash
# Compila ecos.game a WebAssembly (cdylib, zero-import) con Blood 0.0.26.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"

export PATH="${HOME}/.blood/bin:${PATH}"
export BLOOD_TOOLCHAIN_AUTO="${BLOOD_TOOLCHAIN_AUTO:-1}"

if ! command -v blood >/dev/null 2>&1; then
  echo "blood no está en PATH. Instalá con:" >&2
  echo '  curl -fsSLO https://github.com/anomalyco/blood/raw/HEAD/tools/install/install.sh && sh install.sh' >&2
  echo '  export PATH="$HOME/.blood/bin:$PATH"' >&2
  exit 1
fi

if [[ -z "${BLOOD_WASM_LD:-}" ]]; then
  for c in wasm-ld wasm-ld-18 wasm-ld-19 /usr/lib/llvm-18/bin/wasm-ld /usr/lib/llvm-19/bin/wasm-ld; do
    if command -v "$c" >/dev/null 2>&1; then
      export BLOOD_WASM_LD="$(command -v "$c")"
      break
    elif [[ -x "$c" ]]; then
      export BLOOD_WASM_LD="$c"
      break
    fi
  done
fi
if [[ -z "${BLOOD_WASM_LD:-}" ]]; then
  echo "Falta wasm-ld (LLD). En Ubuntu: sudo apt install lld-18" >&2
  exit 1
fi

VER="$(blood --version 2>/dev/null | head -1 || true)"
echo "Blood: $VER"
echo "wasm-ld: $BLOOD_WASM_LD"

mkdir -p dist
echo "→ blood check"
blood check
echo "→ blood build ecos.game.root (wasm32-unknown-unknown, --opt z)"
blood build ecos.game.root \
  -o dist/ecos.wasm \
  --emit cdylib \
  --target wasm32-unknown-unknown \
  --opt z

ls -la dist/ecos.wasm
echo "Listo. Serví la raíz del repo (o ecos-blood/) con un static server y abrí ecos-blood/."
