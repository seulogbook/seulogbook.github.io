#!/bin/bash
# Seu Logbook · junta os vídeos prontos em pacotes de até ~1,8 GB para baixar pelo JupyterLab. Uso: bash empacotar.sh [app|mestre|limpo]
set -e
R=${RAIZ:-/workspace}; P=${1:-app}; cd $R/saida
rm -f $R/pacote-$P-*.tar
n=1; tam=0; lista=()
fecha() { [ ${#lista[@]} -gt 0 ] && tar cf $R/pacote-$P-$(printf %02d $n).tar "${lista[@]}" && echo "pacote-$P-$(printf %02d $n).tar: ${#lista[@]} arquivos" && n=$((n+1)); lista=(); tam=0; }
for f in $P/*; do
  s=$(stat -c %s "$f"); [ $((tam+s)) -gt 1800000000 ] && fecha
  lista+=("$f"); tam=$((tam+s))
done
fecha
echo "prontos: $(ls feitos | wc -l) · com erro: $(ls erros | wc -l)"
ls -la $R/pacote-$P-*.tar
