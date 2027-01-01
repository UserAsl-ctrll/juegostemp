#!/bin/bash
# Dificultad por habilidad del jugador (bots). Uso: test/matrix.sh
T=$(mktemp -d); for k in .25 .5 .75 1; do timeout 50 node "$(dirname "$0")/balance.mjs" ${1:-3} $k > "$T/$k" 2>&1 & done; wait; for k in .25 .5 .75 1; do echo "== habilidad $k"; grep -E '#|daño' "$T/$k" | cut -c1-190; done
