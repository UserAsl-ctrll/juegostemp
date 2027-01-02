# Risco del Águila

Juego de acción y defensa visto desde arriba. De día se reúne oro por el pueblo; de noche se defiende el portón. Cinco noches (unos 11 minutos) y después modo sin fin.

```
npm install
npm run dev        # http://localhost:8080
npm run art        # regenera el mapa original, colisiones, luces y atlas (unos 25 s)
npm run art -- --semilla 7   # deja la aldea 7 como mapa de serie, en lugar del original
npm test           # prueba completa en navegador
npm run semillas 1 20        # genera y recorre las aldeas 1 a 20; avisa de las malas
test/matrix.sh     # dificultad con bots de 4 niveles de habilidad
```

| Carpeta | Qué hay |
|---|---|
| `game/gen/aldea.js` | El generador: de un número saca el plano completo de una aldea |
| `game/gen/casas.js` | Los planos de casa que usa el generador. Añadir un tipo de casa es añadir una línea |
| `game/gen/pintar.js` | El pintor: de un plano saca el dibujo, las colisiones y las luces. El mismo código corre en Node y en el móvil |
| `game/gen/plano.js` | De una semilla, el primer plano en el que se llega a todas partes, listo para pintar y jugar |
| `game/gen/madera.js` | Toda la madera: tablas, vigas, postes, troncos, empalizada, suelos, pasarelas y escaleras. Cambiar su aspecto se hace solo aquí |
| `game/gen/draw.js`, `furnish.js`, `terrain.js` | Cómo se dibuja cada objeto, qué muebles lleva cada habitación, la roca |
| `game/gen/revelado.js` | Último paso de la imagen: realza la tinta y equilibra el color |
| `game/gen/taller.js`, `game/js/aldeas.js` | Pintar en un hilo aparte dentro del móvil y guardar las 4 últimas aldeas |
| `art/map.mjs`, `art/lamina.mjs` | El plano original, hecho a mano, y la función que le suma su detalle |
| `game/js/config.js` | Equilibrio: vida, daño, precios, oleadas |
| `game/js/sim.js` | Reglas. No depende de la pantalla y se prueba en Node |
| `game/js/scene.js` | Dibujo con PixiJS: luces, personajes, partículas |
| `game/` | Carpeta estática lista para publicar en cualquier servidor |

## Aldeas por semilla
El mismo número da siempre la misma aldea, en cualquier móvil y sin conexión: basta con compartir el número. El orden del generador es muralla y terrazas, vías, edificios grandes, calle mayor, casas (cada una se conecta a la red al colocarse) y detalle. Si cambias `aldea.js`, sube `VERSION` en `game/js/aldeas.js` para que se repinten las guardadas.

**Añadir una casa al mapa original:** una línea en `houses` (origen, giro, habitaciones, puertas) y `npm run art`. Si no se puede llegar a alguna habitación, el comando avisa con `!! inaccesible`.

**Añadir un enemigo:** una entrada en `FOES`, su cuerpo y cabeza en `art/atlas.mjs`, su arma en `RIG` (`scene.js`) y un hueco en `NIGHTS`.

## Licencias
- Arte y sonido: generados por el código de este proyecto. No hay píxeles de terceros.
- La distribución del pueblo está inspirada de cerca en un mapa de Crossland (Patreon). Antes de explotarlo comercialmente, pide permiso al autor o sustitúyelo con `npm run art -- --semilla N`: las aldeas generadas no usan su plano.
- PixiJS 8: MIT. Tipografías Grenze Gotisch y Alegreya Sans: OFL.

## App de Android (APK)

`npm run apk` compila y firma el APK. Hace falta Java 17 o superior y el SDK de Android (o abrir `android/` en Android Studio).

- La app es una sola pantalla (`MainActivity.java`) que muestra la carpeta `game/`. No hay copia del juego: cambias `game/` y vuelves a compilar.
- No pide permisos ni usa internet. Android 8 o superior.
- Para cada actualización, sube `versionCode` en `android/app/build.gradle`.
- **Guarda `android/firma/` en un sitio seguro.** Es la llave de la app: sin ella Android no acepta tus actualizaciones. Está fuera de git a propósito.
- Google Play pide un `.aab` en vez del APK: `cd android && ./gradlew bundleRelease`.
- Icono: `npm run icono`. La versión de 512 px para la ficha de Play queda en `android/icono-play-512.png`.

Fuentes Alegreya Sans y Grenze Gotisch: licencia OFL, incluida en `game/fonts/`.

## Generador de mapas tácticos (`gen-map`)

De una semilla salen un `map.json` (la fuente de verdad) y su imagen cenital, con interiores amueblados sin techo.

```
npm install
npx gen-map --seed villa-del-cuervo --out salida --grid
npx gen-map --handmade --roofs --out salida          # con --roofs, además, la versión con tejados y humo; la lámina: el pueblo hecho a mano (art/map.mjs; sus añadidos, en `lamina` y `relieve`)
npx gen-map --from salida/map.json --out salida      # repinta un map.json, también si lo has editado a mano
npx gen-map --seed lobo --scale 2 --evolve --out salida   # la historia del pueblo, del bosque virgen a la villa (unos 3 minutos)
```

| Archivo | Qué es |
|---|---|
| `map.json` | cotas, riscos, murallas, edificios, muebles, suelo transitable y grafo de caminos |
| `map_base.png` | render limpio, sin texto ni rejilla (2256×3384 con `--scale 4`) |
| `map_grid.png` | con `--grid`: rejilla, coordenadas y nombres sobre una copia |
| `map_styled.png` | con `--render-ref` e `IMAGE_API_KEY`: pase de estilo con una API de imagen. Sin clave, `map_ref.json` con el encargo |

| `evolucion.html` | con `--evolve`: visor en un solo archivo, con línea de tiempo, zoom y crónica. Funciona sin conexión |
| `evolucion.mp4` | con `--evolve` y ffmpeg instalado: la historia en vídeo vertical |
| `evolucion/` | con `--evolve`: una imagen por etapa y `historia.json` (sucesos, casas y vecinos) |

Otras opciones: `--frames 2..101` (etapas de la historia), `--tiers 3|4|5`, `--aspect 2:3|3:4`, `--scale 2..10`, `--json-only`. Hace falta Node 22.18 o más.

| Código | Responsabilidad |
|---|---|
| `src/map/schema.ts` | el contrato: tipos de `map.json` |
| `src/map/generate.ts` | semilla → documento; descarta los intentos que no pasan la validación |
| `src/map/validate.ts`, `graph.ts` | solapes, cotas, conectividad y reparto de barrios |
| `src/map/document.ts` | traduce entre el motor y `map.json` |
| `src/map/evolve.ts` | la historia: qué año nace cada pieza del mapa. El ritmo de cada tipo de pueblo está en `PLAN` |
| `src/map/evolution.ts`, `evolve-worker.ts`, `evolution.html` | pintar las etapas en paralelo y montar visor y vídeo |
| `game/gen/risco.js`, `obras.js` | la roca del risco; tiendas, solares en obras, ruinas y tocones |
| `src/map/render.ts`, `fog.ts`, `style.ts` | pintar, rejilla y pase opcional de estilo |
| `src/map/engine.ts` | único puente con `game/gen`, el motor que comparte con el juego |

Pruebas: `npm run test:map`, `npm run typecheck` y `npm run semillas:map -- 1 50` (validación en masa).
Un objeto nuevo se dibuja en `P` (`game/gen/draw.js`) y se clasifica en `KINDS` (`src/map/schema.ts`).

El detalle fino, el mismo en los mapas y en el juego (copas, toldos, tarimas, puentes, roca, calles, agua y fachadas) está en `game/gen/detalle.js`, una función por elemento. Los animales van en `fauna.js`, la cascada y la roca que la rodea en `agua.js` y los tejados de paja en `tejados.js`. Solo dibuja: cambiarlo no altera `map.json` ni por dónde se puede andar. Para difuminar usa siempre `sombra` (`draw.js`): un `filter` a tamaño completo multiplica por tres el tiempo de pintado en el móvil.

## Mapas de batalla en Blender (`blender/`)

Construye el mapa en 3D, lo renderiza desde arriba (cámara ortográfica inclinada 12°) y lo termina como lámina pintada con tinta. Sin SVG ni imágenes de terceros: todo sale del código.

```bash
python3.13 -m venv .venv && .venv/bin/pip install -r blender/requirements.txt
PYTHON=$PWD/.venv/bin/python bash blender/hacer.sh /ruta/salida        # 3072 × 3840
PYTHON=$PWD/.venv/bin/python bash blender/hacer.sh /tmp/prueba 1536 12 # prueba rápida
```

Salen 8 láminas (PNG y WebP): día/noche × con/sin tejados × con/sin cuadrícula. Son 24 × 30 casillas de 128 px (1 casilla = 1,5 m), listas para Foundry o Roll20.

| Fichero | Qué hace |
|---|---|
| `escena.py` | **La composición**: cañón, caminos, río, muralla, casas y dónde va cada objeto. Para otro mapa se cambia esto. |
| `piezas.py` | Cada objeto (barril, tienda, cabaña, cama, árbol…) dibujado en el origen. |
| `malla.py` | Tablas, troncos, piezas torneadas y telas: las formas básicas. |
| `suelo.py` | Relieve, hierba, barro, huellas, orillas y agua. |
| `materiales.py` | Madera, roca, lona, metal… |
| `render.py` | Cámara, luces, Freestyle (tinta), niebla y capas. |
| `acabado.py` | Pincelada, tinta, papel, día/noche y cuadrícula. |

El sol, el cielo y el fuego se guardan en capas separadas: el día y la noche salen del mismo render, y cambiar la luz solo exige repetir `acabado.py` (segundos, no minutos).

Para añadir un objeto: escribe su función en `piezas.py` y ponlo en `escena.py` con `(x, y, giro, p.objeto)`.

### Mapa de ciudad (`ciudad.py` + `cartografia.py`)

```bash
cd blender && mkdir -p /tmp/ciudad
python render.py --mapa ciudad --salida /tmp/ciudad --muestras 24
python render.py --mapa ciudad --salida /tmp/ciudad --tinta
python cartografia.py /tmp/ciudad --salida /ruta/salida
```

Salen `ciudad_dm_es`, `ciudad_dm_en` (barrios, escala y leyenda 1-24) y `ciudad_jugadores` (sin una sola letra). 48 × 60 unidades de 10 m; cada hexágono mide 30 m.

- `ciudad.py`: costa, río, murallas, calles, barrios, campos y **todos los textos** (`ROTULOS`, `LUGARES`, `TITULO`). Las casas se reparten solas a lo largo de las calles según el barrio.
- `piezas_ciudad.py`: casas, murallas, palacio, catedral, barcos, árboles… a escala de ciudad.
- `cartografia.py`: acuarela, marco, rosa de los vientos, escala, leyenda y rótulos. Cambiar un texto no exige volver a renderizar.

# Tierra de Tinta: la colonia

Juego vertical de colonia y supervivencia en `colonia/`. Controlas a un héroe; los peones talan, pican, cultivan y construyen solos. Siete noches de ataques. La semilla (número o palabra) decide toda la tierra.

```bash
npm run colonia                        # jugar en http://localhost:8081/#7   (7 = semilla)
npm run colonia:mapa -- 7 > mapa.json  # el plano de una semilla: niveles, suelo, caminos, recursos y zonas de obra
npm run colonia:mapa -- 7 --dibuja     # el mismo plano en texto
npm run colonia:lamina -- 7 laminas 16:9   # lámina 4K y mapas para ControlNet (1:1 o 16:9)
npm run colonia:test                   # reglas, 300 semillas e interfaz con dedos simulados
npm run colonia:apk                    # ../tierra-de-tinta.apk (necesita android/firma)
PYTHON=ruta/a/python npm run colonia:arte   # volver a dibujar el arte; necesita bpy, pillow, numpy, scipy, opencv y OpenEXR
```

Sin dependencias ni compilación: son ficheros estáticos que se publican tal cual.

| Fichero de `colonia/js` | Qué hace |
|---|---|
| `datos.js` | **Todos los números**: costes, vidas, oleadas, duración del día, colores de cada bioma |
| `mundo.js` | Semilla → plano JSON (alturas, río, riscos, caminos, recursos, zonas) |
| `sim.js` | Las reglas: peones, capataz, obras, ataques. No sabe nada de dibujo |
| `relieve.js`, `motor.js`, `sombreado.js` | Terreno por capas, sombras, fuego, agua, tinta, cuadrícula y niebla (WebGL 2) |
| `escena.js` | Traduce la partida a piezas, luces y efectos |
| `main.js`, `entrada.js`, `sonido.js` | Cámara, menús, guardado, controles y sonido |

### Láminas y ControlNet

`colonia:lamina` escribe, para una semilla (unos 20 s):

| Fichero | Qué es |
|---|---|
| `…_image.png` | Lámina del terreno virgen, 3840 × 3840 o 3840 × 2160, 80 px por casilla, con cuadrícula |
| `…_depth.png`, `…_normal.png` | Profundidad (blanco = cerca) y normales (OpenGL, Y hacia arriba), casadas al píxel con la lámina |
| `…_depth_terrain_only.png`, `…_normal_terrain_only.png` | Lo mismo solo con el relieve, para que la IA invente la vegetación |
| `….json` | `seed`, `biome`, `pixels_per_tile`, `grid_width`, `grid_height`, origen, cámara y pasos estrechos. También van dentro de cada PNG |
| `…_prompt.txt`, `…_map.json` | El prompt con la semilla y el bioma puestos, y el plano de juego |

El texto del prompt se cambia en `colonia/prompt.json`. La semilla fija el terreno; en la IA hay que fijar además su propia semilla.

**Añadir un edificio:** modélalo en `blender/modulos.py`, ejecuta `npm run colonia:arte` y añade su línea en `EDIFICIOS` y `MENU` de `datos.js`.
**Cambiar la dificultad:** edita `oleada` en `datos.js` y mira el resultado con `node test/colonia-bot.mjs 1 12` (jugando) y `node test/colonia-bot.mjs 1 10 parado` (sin tocar nada).
**Ver un momento concreto:** `node test/colonia-foto.mjs carpeta 7:425:17` (semilla, segundo de partida y casillas a lo ancho).

El arte es propio, modelado y entintado con Blender. El terreno base sale del mapa de alturas y del sombreado, no de una IA de imágenes.
