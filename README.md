# Portafolio de Edwin Mejía · Desarrollador Backend

Portafolio en HTML, CSS y JavaScript vanilla, sin frameworks ni build. Estética retro de pixeles con arte generativo: **cada visita construye un mundo distinto**.

Sitio: https://3dwintny.github.io/edwin-portfolio/

## Qué se genera en cada visita

Todo sale de una semilla de 6 dígitos hex (se ve abajo del hero). Misma semilla = mismo mundo.

- **Paisaje del hero**: paleta (atardecer, fósforo, pastel, desierto, musgo, océano, neón, sepia) × terreno (montañas, ciudad con ventanas que parpadean, mar con reflejo). Cielo con dithering Bayer, estrellas, nubes a la deriva.
- **Retrato**: la foto se re-dibuja con un algoritmo de dithering al azar (Bayer 4×4/8×8, Floyd–Steinberg, Atkinson), a una resolución y número de tonos al azar, con los colores del paisaje. Al pasar el cursor se ve la foto original.
- **Sprites de proyectos**: cada tarjeta tiene un “invader” simétrico derivado de la semilla y del nombre del proyecto.
- **Franjas entre secciones**: autómatas celulares elementales (reglas 30, 90, 110, 150…).
- **Footer**: Juego de la Vida de Conway; clic para sembrar células.

Controles: **▶ nuevo mundo** (o la tecla **R**) crea una semilla nueva; clic en la semilla copia un enlace (`?seed=xxxxxx`) para compartir ese mundo exacto.

**Modo videojuego** al regenerar: cortina de pixeles, pantalla “MUNDO NN”, monedas que saltan del botón, temblor de pantalla y un jingle 8-bit (Web Audio, se puede silenciar con ♪). Cada mundo tiene rareza según su semilla: común (~70%), **raro** (~24%, con estrellas fugaces) y **legendario** (~6%, con aurora y fanfarria). El contador de mundos explorados se guarda en `localStorage`. Con *reduced motion* el mundo cambia sin animaciones.

Las animaciones se pausan fuera de pantalla o con la pestaña oculta, y con `prefers-reduced-motion` se muestra un solo cuadro estático.

## Estructura

```
index.html
styles/main.css          # tema oscuro (fósforo ámbar) y claro (papel)
scripts/pixel-engine.js  # motor generativo: RNG con semilla, paisaje, dithering, sprites, autómatas, vida
scripts/main.js          # navegación, tema, revelado al scroll, controles de semilla
assets/images/           # profile.webp (usada) y profile.jpg
assets/documents/        # CV en PDF
```

## Desarrollo local

```bash
python3 -m http.server 8000
```

Abrir http://localhost:8000. Las rutas son relativas para que funcione bajo `/edwin-portfolio/` en GitHub Pages.

## Despliegue

GitHub Pages desde la rama `main`. Ver `DEPLOYMENT_GUIDE.md`.
