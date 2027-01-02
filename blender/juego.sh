#!/usr/bin/env bash
# Todo el arte del juego `colonia/`, de cero:   bash blender/juego.sh [carpeta de capas]   (unos 3 minutos)
set -euo pipefail
cd "$(dirname "$0")"; capas=${1:-$(mktemp -d)}; py=${PYTHON:-python3}; mkdir -p "$capas" ../colonia/assets
"$py" render.py --mapa modulos --ancho 4096 --muestras "${MUESTRAS:-16}" --salida "$capas"
"$py" render.py --mapa modulos --ancho 4096 --salida "$capas" --tinta
"$py" baldosas.py "$capas" "${MUESTRAS:-16}"
"$py" atlas.py "$capas" ../colonia/assets
