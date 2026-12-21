# Lote dos vídeos de execução na máquina alugada

1. `bash /workspace/site/app/3d/fonte/blender/pod/preparar.sh` (ou baixe só este arquivo e rode).
2. Envie o `corpo.npz` para `/workspace` (JupyterLab, botão de upload).
3. Piloto: `cd /workspace/site/app/3d/fonte/blender/pod && python3 pipeline.py agachamento-halteres supino-barra puxada-aberta`
4. Lote: `nohup python3 pipeline.py > /workspace/saida/console.txt 2>&1 &`
5. Acompanhar: `tail -f /workspace/saida/log.txt`
6. Resultados: `/workspace/saida/app` (720p + capa), `mestre` (1080p 60 qps), `limpo` (boneco sem textos).
   Para baixar: `cd /workspace/saida && zip -r -0 app.zip app` e baixe pelo JupyterLab.

Variáveis: `SPP` (32), `ESC` (1), `DEV` (GPU), `ADIANTE` (2 exportações à frente).
O lote retoma sozinho: quem já está em `saida/feitos` é pulado.
