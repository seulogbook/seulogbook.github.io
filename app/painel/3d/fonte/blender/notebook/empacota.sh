#!/bin/bash
# refaz estudio/estudio-3d.zip (o que o notebook baixa). Sem o corpo esculpido: ele não pode ir para repositório público.
cd "$(dirname "$0")/../../../.."; Z="$(cd ../..; pwd)/estudio/estudio-3d.zip"; L=$(mktemp)
unzip -Z1 "$Z" | grep -v '/$' > "$L"; for f in ajusta.py braco.py pesos.py maos.py maquinas.py enquadra_cam.py chuvisco.py ajustes.json anilhas.json; do echo "3d/fonte/blender/$f" >> "$L"; done
sort -u "$L" | while read f; do [ -f "$f" ] && echo "$f"; done > "$L.2"; grep -i "corpo_esc\|\.obj$" "$L.2" && { echo "PARE: corpo esculpido no pacote"; exit 1; }
rm -f "$Z"; zip -q -X "$Z" -@ < "$L.2"; ls -la "$Z"; rm -f "$L" "$L.2"
