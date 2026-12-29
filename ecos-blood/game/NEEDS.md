# Pedidos del agente de juego → motor

Cosas que el gameplay necesita y hoy el contrato/stub no cubre del todo.
El juego **ya llama** las APIs; esto documenta gaps para el agente de motor.

## Bloqueantes / altos

1. **`render_frame` rota `objects[0]` cada frame** (resto del stub demo).
   - El juego spawnea un objeto invisible bajo tierra como “sumidero” de esa rotación.
   - Pedido: quitar esa rotación automática; el juego controla todos los transforms.

2. **`create_terrain_mesh` no genera vértices** (`vertex_count = 0` → no dibuja).
   - El juego registra el heightmap y usa `terrain_height` para físicas.
   - Mientras tanto dibuja un proxy de tiles (cajas) con colores sierra.
   - Pedido: mesh real del heightmap (idealmente con vertex colors o material por altura).

3. **Geometrías no-caja son placeholders** (esfera / cilindro / cono / plano = mismo VBO cubo).
   - Toki, árboles y rocas ya usan `create_sphere` / `create_cylinder` / `create_cone`.
   - Pedido: VBOs reales; el juego no tendrá que cambiar.

4. **`create_box(sx,sy,sz)` ignora tamaños** — solo escala vía `Transform.scale`.
   - El juego ya escala; OK si queda documentado en el contrato.

## Medios / calidad

5. **`MaterialDesc.emissive` no se usa en el shader Lambert** del stub.
   - El eco revelado cambia a material `Unlit` dorado como workaround.
   - Pedido: sumar emissive al lit (o Unlit que respete emissive).

6. **Niebla / sombras blob / PBR**: API presente, sin efecto. No bloquea la escena de prueba.

7. **Audio**: solo `play_beep`. Suficiente para el eco; un “whoosh” del anillo sería nice-to-have.

## Input / host (no tocar `js/` desde este agente)

8. **BUG bloqueante en `js/ecos-host.js`**: `WebAssembly.instantiate(Module)` devuelve un `Instance` directo, no `{ instance }`.
   - Hoy: `const { instance } = await WebAssembly.instantiate(mod, {})` → `instance` es `undefined` → crash al leer `.exports`.
   - Fix de una línea (dueño motor/glue): `const instance = await WebAssembly.instantiate(mod, {})`  
     o bien `instantiate(buf, {})` y desestructurar `{ instance }`.
   - Verificado: el `ecos.wasm` del juego bootea y emite frames/HUD en Node; el canvas del browser no llega a llamar `ecos_boot` por este bug.

9. **Controles táctiles on-screen**: el juego interpreta pointer (izq = stick, der = órbita, abajo = salto).
   - Botones HUD HTML (saltar / eco) mejorarían móvil; eso vive en `index.html` / `ecos-host.js` (dueño: motor).

10. **Look con mouse drag** en desktop: hoy la órbita táctil también aplica con mouse si hay pointer down; OK.
   - Opcional: `look_x` / `look_y` rellenados por el host en pointer-move con botón.

## Límites del stub que el juego respeta

- `MAX_MESHES` 32 / `MAX_MATERIALS` 32 / `MAX_OBJECTS` 256 — compartimos meshes.
- Sin custom meshes ni texturas: todo primitivo + materiales sólidos.
