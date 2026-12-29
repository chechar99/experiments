# Ecos (Blood) — experimento

Puerto experimental orientado a [Ecos de la Sierra](https://github.com/chechar99/ecos-de-la-sierra), escrito en [Blood](https://github.com/anomalyco/blood) y compilado a WebAssembly para GitHub Pages.

**Estado de este PR:** contrato del motor + stub que limpia el canvas y dibuja un **cubo lit** (Lambert). El valle, Toki y el eco vienen en iteraciones siguientes (agentes en paralelo; ver `CONTRACT.md`).

## Blood pinneado

- Versión: **0.0.26** (`#9278c48e`)
- `workspace.blood` → `toolchain: "0.0.26"`
- Target WASM: `wasm32-unknown-unknown` (`--emit cdylib`), **zero-import**
- Linker: `wasm-ld` (probado con **LLVM/LLD 18.1.3**; `BLOOD_WASM_LD=/usr/lib/llvm-18/bin/wasm-ld`)

## Estructura

```
ecos-blood/
  engine/          # motor (contrato + stub) — dueño: agente motor
  game/            # juego + exports WASM — dueño: agente juego
  js/ecos-gl.js    # BWGL → WebGL2 (depth on; fork de blood-web)
  js/ecos-host.js  # rAF, input, beep
  dist/ecos.wasm   # artefacto commiteado para Pages
  build.sh
  CONTRACT.md
  index.html
```

## Build local

```sh
# Blood
curl -fsSLO https://github.com/anomalyco/blood/raw/HEAD/tools/install/install.sh
sh install.sh
export PATH="$HOME/.blood/bin:$PATH"
# wasm-ld (Ubuntu)
sudo apt install lld-18
export BLOOD_WASM_LD=/usr/lib/llvm-18/bin/wasm-ld

cd ecos-blood
./build.sh
```

Serví la **raíz del repo** (para `/experiments/` en Pages) o abrí con:

```sh
# desde la raíz de experiments/
python3 -m http.server 8000
# http://localhost:8000/ecos-blood/
```

## Arquitectura

1. Blood (`ecos.game`) exporta `ecos_frame` → bytes **BWGL** (comando WebGL2).
2. `ecos-host.js` hace rAF, teclado/puntero y llama al WASM.
3. `ecos-gl.js` interpreta BWGL (programas, VBO, uniforms, draw) con **depth buffer**.

Prior art: [blood-web](https://github.com/anomalyco/blood-web), [blood-xr](https://github.com/nearbycoder/blood-xr).

## Qué se portó de Three.js (objetivo / stub)

| Three.js | Stub ahora | Motor completo (próximo) |
| --- | --- | --- |
| Scene / Object3D | `spawn` + parent + TRS | grafo completo |
| PerspectiveCamera | `Camera` + look_at/perspective | follow 3ª persona (juego) |
| Box/Sphere/… | API; solo box real | todas + heightmap mesh |
| MeshLambert/Phong | Lambert + spec simple | Blinn + PBR |
| Directional + Ambient | sí | + hemisphere blend |
| Fog / Shadows | API reservada | fog + blob/map |
| WebGLRenderer | BWGL loop | passes / HDR |

## Mediciones (esta máquina)

| Paso | Tiempo / tamaño |
| --- | --- |
| `blood check` incremental | ~5 ms |
| `blood test` (2) | ~0.59 s |
| `blood build` wasm `--opt z` | ~1.14 s |
| `ecos.wasm` | 36 141 B raw · ~15.7 KiB gzip |

## Evaluación honesta de Blood

Resumen corto; detalle y factibilidad HDR/PBR/sombras/agua en **`CONTRACT.md`**.

**A favor:** checks incrementales reales, WASM chico sin imports, ownership sin lifetimes, package `math` útil, un solo lenguaje para la lógica.

**En contra:** pre-alpha (rompe cosas), ergonomía a veces rígida (`slice_mut`, `~` vs `!`, strings `"""`), y el GPU adapter de blood-web **sin depth** obliga a un fork (`ecos-gl.js`). Features modernas dependen de extender ese adapter más que del lenguaje.

**Recomendación:** seguir en Blood para este experimento; el contrato ya reserva passes/materials/tonemap. Revisar si el adapter frena shadow maps/HDR.
