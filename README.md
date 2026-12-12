# experiments

Índice de experimentos y guías, publicado con GitHub Pages. Sitio estático: HTML, CSS y JS a mano, sin build.

## Estructura

- `index.html`: índice de experimentos.
- `assets/style.css`: estilos compartidos (legible en celular, escritorio y Android TV).
- `smart-car-4wd/index.html`: guía del Smart Car 4WD con Arduino.
- `.github/workflows/pages.yml`: despliegue a Pages en cada push a `main` (y manual).

## Publicar

1. Subir el contenido a `chechar99/experiments`, rama `main`.
2. En Settings → Pages, poner Source en **GitHub Actions**.
3. El sitio queda en `https://chechar99.github.io/experiments/`. Todas las rutas son relativas.

## Agregar otro experimento

Crear una carpeta con su `index.html` (usando `../assets/style.css`) y sumar una tarjeta en el `index.html` de la raíz.

## Probar en local

`python3 -m http.server` en esta carpeta y abrir http://localhost:8000.
