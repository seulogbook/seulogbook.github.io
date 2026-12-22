#!/bin/bash
# Seu Logbook · prepara a máquina alugada (RunPod, Ubuntu) para o lote dos vídeos. Uso: bash preparar.sh
# Depois: envie o corpo_esc.npz (ou as partes .p1 e .p2) para /workspace pelo JupyterLab e rode
#   python3 /workspace/site/app/painel/3d/fonte/blender/pod/pipeline.py
# /workspace precisa ser o volume do pod: é o que sobra se a máquina parar. Ao fim: bash empacotar.sh para baixar.
set -e
R=${RAIZ:-/workspace}; mkdir -p $R && cd $R
echo "== pacotes do sistema"
apt-get update -qq
DEBIAN_FRONTEND=noninteractive apt-get install -y -qq ffmpeg xz-utils wget git libxi6 libxkbcommon0 libsm6 libxrender1 libxxf86vm1 libxfixes3 libgl1 libegl1 >/dev/null
if ! command -v node >/dev/null || [ "$(node -v | cut -c2- | cut -d. -f1)" -lt 18 ]; then
  wget -qO- https://deb.nodesource.com/setup_22.x | bash - >/dev/null && apt-get install -y -qq nodejs >/dev/null
fi
pip install -q numpy opencv-python-headless >/dev/null 2>&1 || pip install -q --break-system-packages numpy opencv-python-headless
echo "== Blender"
if [ ! -x $R/blender/blender ]; then
  for v in 5.3.1 5.3.0; do
    if wget -q https://download.blender.org/release/Blender5.3/blender-$v-linux-x64.tar.xz -O b.tar.xz; then
      tar xf b.tar.xz && mv blender-$v-linux-x64 blender && rm b.tar.xz && break; fi
  done
fi
$R/blender/blender --version | head -1
echo "== site do app"
[ -d $R/site ] || git clone -q --depth 1 https://github.com/seulogbook/seulogbook.github.io $R/site
cd $R/site && git pull -q
cd $R/site/app/painel/3d/fonte/blender && npm i -s playwright@1.63.0 >/dev/null && npx -y playwright@1.63.0 install --with-deps chromium >/dev/null
echo "== placa"
nvidia-smi --query-gpu=name,memory.total,driver_version --format=csv,noheader
{ [ -f $R/corpo_esc.npz ] || [ -f $R/corpo_esc.npz.p1 ]; } && echo "boneco esculpido OK" || echo "FALTA o corpo_esc.npz (ou as partes .p1 e .p2) em $R: envie pelo JupyterLab"
df -h $R | tail -1
echo "== pronto"
