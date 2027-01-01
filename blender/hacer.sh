#!/usr/bin/env bash
# El mapa completo: bash blender/hacer.sh CARPETA [ancho=3072] [muestras=24]
# Prueba rápida (unos 4 minutos): bash blender/hacer.sh /tmp/mapa 1536 12
set -euo pipefail
cd "$(dirname "$0")"; salida=${1:?carpeta de salida}; ancho=${2:-3072}; muestras=${3:-24}; py=${PYTHON:-python3}; mkdir -p "$salida/capas"; capas="$salida/capas"
"$py" render.py --ancho "$ancho" --salida "$capas" --niebla
for cual in sin con; do
  t=$([ $cual = con ] && echo --tejados || true)
  "$py" render.py --ancho "$ancho" --salida "$capas" --tinta $t
  "$py" render.py --ancho "$ancho" --muestras "$muestras" --salida "$capas" $t
  "$py" acabado.py "$capas" $cual --salida "$salida"
done
