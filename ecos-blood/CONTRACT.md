# Contrato Ecos Blood

Documento de trabajo entre el **agente de motor** y el **agente de juego**. Idioma del proyecto: español (Cesar / Ona).

## Dueños de carpetas

| Ruta | Dueño | Puede tocar |
| --- | --- | --- |
| `ecos-blood/engine/**` | Agente de motor | Sí (exclusivo) |
| `ecos-blood/game/**` | Agente de juego | Sí (exclusivo) |
| `ecos-blood/js/**`, `build.sh`, `dist/ecos.wasm`, `index.html` | Motor (glue + build) | Juego solo propone cambios |
| `CONTRACT.md` | Motor | Cambios de API solo vía dueño del motor |
| `README.md` | Compartido | Ambos actualizan notas honestas |

**Regla:** si el juego necesita una función nueva del motor, abre un pedido (comentario / issue / mensaje) y el motor actualiza `engine/api.blood` + este archivo. El juego **no** edita `engine/**`.

Blood pinneado: **0.0.26** (`workspace.blood` → `toolchain: "0.0.26"`).

## Sistema de coordenadas

- **Y-up**, mano derecha (como Three.js).
- Unidades en **metros**; ángulos en **radianes**.
- Colores RGB lineales; el stub pinta directo al canvas. HDR + tone mapping están `Tonemap` / `RenderTargetId` (reservados).
- Transforms locales: escala → rotación → traslación (`Mat4.from_scale_rotation_translation`).
- Cámara: `look_at_rh` + `perspective_rh_zo` (depth clip `[0,1]`).

## API pública (Blood)

Fuente de verdad: `engine/api.blood` + métodos `pub` de `Engine` en `engine/world.blood`.

Resumen:

- **Escena:** `spawn` / `despawn` / `set_parent` / `set_transform` / `world_matrix` / `set_mesh` / `set_material` / `set_visible`
- **Cámara / luces:** `set_camera`, `set_sun`, `set_ambient`, `set_fog`, `set_shadows`, `set_tonemap`, `set_bloom`
- **Geometría:** `create_box`, `create_sphere`, `create_plane`, `create_cylinder`, `create_cone`, `create_terrain` + `create_terrain_mesh`, `terrain_height(x,z)`
- **Materiales:** `MaterialDesc` con `MaterialKind` (`Unlit`, `Lambert`, `BlinnPhong`, `PbrMetallicRoughness`)
- **Input:** `Input` + constantes `KEY_*`; el host JS traduce DOM → códigos estables
- **Frame:** `Engine.render_frame(info, input, mut out) -> (u32, FrameOut)` codifica BWGL
- **Audio:** `play_beep` / `FrameOut.beep` → host Web Audio
- **HUD:** string UTF-8 en español vía `set_hud` / `FrameOut.hud`
- **Extensión render:** `create_target`, `add_pass`, `TargetFormat`, `PassDesc`, `ShadowMode`, `Tonemap` (stub no-op hoy)

## ABI WASM (host JS)

Exports en `game/main.blood` (el juego es el cdylib; el motor es librería):

| Export | Rol |
| --- | --- |
| `ecos_boot() -> u64` | Crea estado |
| `ecos_free(h)` | Destruye |
| `ecos_key(h, code, down)` | Teclado (`KEY_*`) |
| `ecos_pointer(h, kind, x, y, id)` | Puntero / touch |
| `ecos_frame(h, dt, css_w, css_h, dpr, out_ptr, out_len) -> u32` | BWGL bytes |
| `ecos_take_beep(h, out_f32_ptr, len) -> u32` | Beep pendiente |
| `ecos_hud(h, out_ptr, len) -> u32` | Texto HUD |

Más: `memory`, `blood_alloc`, `blood_free`, `__wasm_call_ctors`. **Zero-import** (`wasm32-unknown-unknown` cdylib).

Glue permitido: `js/ecos-gl.js` (BWGL→WebGL2, depth on) y `js/ecos-host.js` (rAF, input, audio). Lógica de motor y juego = Blood.

## Stub actual

- Clear color cielo + **un cubo Lambert** rotando.
- Geometrías no-caja son placeholders (mismo VBO cubo) hasta el motor completo.
- Sombras / fog / PBR / bloom / tonemap: API presente, sin efecto real.
- El juego (`game/main.blood`) solo llama `install_stub_demo()` y reenvía el frame.

## Roadmap de features 3D y factibilidad en Blood hoy

| Feature | Factibilidad | Notas |
| --- | --- | --- |
| Lambert / Blinn-Phong forward | Alta | Stub ya lo hace vía BWGL + GLSL en strings |
| Heightmap + `terrain_height` | Alta | API lista; falta mesh real en el motor |
| Blob shadows | Alta | Decals / quads en suelo |
| Shadow maps / cascades | Media | Hace falta FBO+depth en el adapter JS (hoy BWGL de blood-web no expone depth attach); extensible en `ecos-gl.js` |
| HDR + tone mapping | Media | `TargetFormat.Rgba16F` + pass final; adapter debe crear texturas float / blit |
| Bloom / post | Media | Misma infraestructura de passes / fullscreen (BWGL ya tiene `draw_fullscreen`) |
| PBR metallic-roughness | Media–alta en shaders; media en assets | Shaders en Blood-as-string OK; IBL/BRDF LUT = más trabajo de motor + textures |
| Agua / líquidos | Media | Fresnel + normal scroll en fragment; simulación ligera en Blood viable; no hay compute shaders cómodos vía BWGL actual |
| Frustum culling / batches | Alta | Lógica pura en Blood (`math` package) |

Conclusión de diseño: el contrato **deja ganchos** (`RenderTargetId`, `PassId`, `MaterialKind`, `ShadowMode`, `Tonemap`, bloom) para no romper al juego cuando el motor crezca.

## Evaluación honesta de Blood (contrato stub)

Medido en esta máquina (Blood **0.0.26** `#9278c48e`, `wasm-ld` LLVM 18.1.3):

| Métrica | Valor |
| --- | --- |
| `blood check` incremental (caché total) | **~5 ms** |
| `blood check` tras editar `world.blood` | **~21 ms** |
| `blood test` (2 tests) | **~0.59 s** |
| `blood build` wasm `--opt z` (frío) | **~1.14 s** |
| `dist/ecos.wasm` | **36 141 B** raw / **~15.7 KiB** gzip -9 |
| Imports WASM | **0** |

### Lo que gustó / ventajas concretas

- **Check incremental de verdad**: tocar `api.blood` y re-chequear en milisegundos; comparable o mejor que rust-analyzer+cargo check en crates chicos.
- **WASM chico y zero-import**: el stub entero (escena + Lambert + hot boxes) cabe en ~36 KiB; el modelo blood-web (command buffer) evita `wasm-bindgen` y npm.
- **Ownership sin lifetimes**: se siente más simple que Rust para un motor chico; `mut`/`move` explícitos bastan.
- **`math` oficial**: Vec3/Mat4/Quat y `perspective_rh_zo` / `look_at_rh` listos (`blood pkg add math`).
- **Ergonomía vs TypeScript**: tipado fuerte + sin GC en el hot path; vs Three.js perdés ecosistema, ganás un binario auditable y un solo lenguaje host+lógica si el glue se mantiene mínimo.

### Dolores / limitaciones / bugs chocados

- Sintaxis estricta: `"""` debe romper línea; no hay `if let`; `Option<view mut T>` no parsea; hay que mutar vía `let slot = v.slice_mut(..)`.
- Literales `f32` a veces piden anotación en el binding (`let mx: f32 = 0.0`).
- `!` es lógico; bitwise NOT es `~` (error confuso al principio).
- El adapter stock `blood-gpu.js` crea el contexto **sin depth** (`depth: false`) y solo limpia color: **bloqueante para 3D**. Workaround: `js/ecos-gl.js` (fork local).
- Pre-alpha: sin promesa de compatibilidad; el skill y la guía son imprescindibles.
- Dependencia de `wasm-ld` (LLD) aparte del installer de Blood.

### ¿Seguir a largo plazo en Blood?

**Sí, con ojos abiertos**, para este experimento (juego 3D chico + Pages estático): el bucle check/build/wasm es rápido, el tamaño es bueno, y blood-web/blood-xr demuestran el patrón. Para features “modernas” (CSM, HDR, bloom, PBR) el cuello de botella hoy no es el lenguaje sino **el adapter WebGL2** (hay que extender BWGL / `ecos-gl.js`). Si Blood estabiliza packages y el adapter crece, el motor puede madurar sin reescribir el juego gracias a este contrato. Si el adapter o el compilador se traban semanas, el plan B sería mantener el contrato mental y portar el motor a Rust/TS — pero **no hace falta abandonar Blood ahora**.
