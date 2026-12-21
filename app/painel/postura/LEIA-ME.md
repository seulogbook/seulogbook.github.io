# Avaliação postural

Leitura automática das fotos de postura no app do treinador. Roda no próprio navegador: as fotos não saem do aparelho para isso.

- `postura.js`: acha os pontos do corpo e calcula as medidas (inclinação da cabeça, altura dos ombros e do quadril, tronco em relação aos pés, joelhos; de lado, cabeça, ombro, quadril e joelho em relação à linha de prumo).
- `movenet-thunder.json` e `.bin`: modelo MoveNet SinglePose Thunder v4, do Google (TensorFlow Hub), convertido para TensorFlow.js por Vladimir Mandic (pacote npm `@vladmandic/human-models`). Licença Apache 2.0.
- `tf.min.js`: TensorFlow.js 4.22.0, do Google. Licença Apache 2.0.

Limiares (leve / acentuado) foram calibrados para ficar acima do ruído da leitura num corpo 3D em postura neutra. Curvaturas da coluna e pés não são medidos pelos pontos: o treinador avalia pela grade.

# Análise de execução por vídeo

- `familias.js`: agrupa os exercícios em famílias de movimento e traz a orientação de filmagem de cada uma (usado pelo app do aluno e pelo do treinador).
- `execucao.js`: lê o vídeo quadro a quadro (de 10 a 30 por segundo, conforme o aparelho), segue uma pessoa só, conta as repetições, calcula as medidas e faz as checagens de cada uma. De perfil, os ângulos vêm da imagem; no resto, dos pontos em 3D do modelo. O recorte gira junto com o corpo, como no MediaPipe.
- `blazepose-heavy.json` e `.bin`: modelo BlazePose GHUM Heavy, do Google (MediaPipe), 33 pontos do corpo, convertido para TensorFlow.js por Vladimir Mandic (`@vladmandic/human-models`). Licença Apache 2.0.

Os limites dos achados ainda precisam ser calibrados com vídeos reais de alunos.

Conferência com o boneco 3D do estúdio (ângulos conhecidos, vídeo de lado, v3): contagem de repetições certa em terra romeno (5), agachamento (4, uma delas rasa) e rosca (3); inclinação do tronco com erro de até 2° nas repetições completas; cotovelo na rosca com erro de até 2° embaixo; flexão do quadril e do joelho no ponto mais fundo saem de 10° a 27° menores que o real.

Conferência com 11 vídeos de pessoas reais (repositórios públicos, v4), contagem a olho contra a do app: agachamento de lado 5/5 e de frente 4/4 e 4/4, flexão de braço 5/5, 5/5 e 3/3, barra fixa 3/3, rosca 1/1 e alternada 2/2. Barra fixa e rosca concentrada com o corpo cortado: contagem errada ou incerta, e o app avisa que a leitura é pouco confiável.

- `relatorio-tecnica.js`: desenha o relatório de técnica (duas páginas A4) num canvas e monta o PDF no próprio aparelho, sem biblioteca externa.
