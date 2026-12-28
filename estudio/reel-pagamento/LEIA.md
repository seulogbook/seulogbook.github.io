# Reel "Seu aluno paga" (28/12/2026)
O holograma fala com boca e olhos: `patch.py` gera uma cópia do `mapa-pontos.js` com `boca`, `pisca` e `cab`; o app não muda.
Ordem: `voz.py` (Kokoro v1.0, `pm_alex`), `fx3.sh v_raw.wav v_fx.wav 0.96`, envelope em `env.json` (30 por segundo), `telas.py` (telas reais do app com dados inventados), `film.py film 0,985,1`, `mix.py`, ffmpeg. `tr.py` confere a fala por reconhecimento. Os caminhos apontam para `/home/claude/reel`.
Fala: os textos e tempos estão em `tempos.json`. O modelo de voz e o Whisper vêm do GitHub (kokoro-onnx e sherpa-onnx).
