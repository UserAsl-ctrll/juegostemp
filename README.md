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
| `game/gen/draw.js`, `furnish.js`, `terrain.js` | Cómo se dibuja cada objeto, qué muebles lleva cada habitación, la roca |
| `game/gen/taller.js`, `game/js/aldeas.js` | Pintar en un hilo aparte dentro del móvil y guardar las 4 últimas aldeas |
| `art/map.mjs` | El plano original, hecho a mano. Tiene la misma forma que lo que devuelve `aldea.js` |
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
