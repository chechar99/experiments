# experiments

Índice de experimentos y guías, publicado con GitHub Pages. Sitio estático: HTML, CSS y JS a mano, sin build.

## Estructura

- `index.html`: índice de experimentos.
- `assets/style.css`: estilos compartidos (legible en celular, escritorio y Android TV).
- `smart-car-4wd/index.html`: presentación (slides) del Smart Car 4WD con Arduino. Se navega con flechas o el control de la tele, Enter/OK, deslizando o con los botones; `#5` en la URL abre la diapositiva 5.
- `smart-car-4wd/deck.css` y `smart-car-4wd/deck.js`: estilos y navegación de la presentación.
- `smart-car-4wd/guia.html`: guía detallada en texto, con el código oficial del kit y programas de prueba.
- `smart-car-4wd/img/`: fotos (Wikimedia Commons, créditos en la última parte de la presentación), imágenes del kit (TodoMicro) e ilustraciones SVG propias.
- `ecos-blood/`: experimento Blood → WASM + WebGL2 (contrato del motor + stub de cubo lit). Ver `ecos-blood/README.md` y `CONTRACT.md`.
- `.github/workflows/pages.yml`: despliegue a Pages en cada push a `main` (y manual).

## Publicar

1. Subir el contenido a `chechar99/experiments`, rama `main`.
2. En Settings → Pages, poner Source en **GitHub Actions**.
3. El sitio queda en `https://chechar99.github.io/experiments/`. Todas las rutas son relativas.

## Agregar otro experimento

Crear una carpeta con su `index.html` (usando `../assets/style.css`) y sumar una tarjeta en el `index.html` de la raíz.

## Probar en local

`python3 -m http.server` en esta carpeta y abrir http://localhost:8000.
