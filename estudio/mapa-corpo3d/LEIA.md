# Corpo anatômico em pontos: como foi gerado

- `malha.py`: junta os músculos do Z-Anatomy com a cabeça escaneada, separa pelos 16 grupos do app, tira o que não se vê, simplifica (cerca de 205 mil triângulos) e calcula a sombra de contato de cada ponto.
- `mulher.py`: leva a mesma anatomia a proporções femininas, por região (ombro, caixa torácica, cintura, quadril, ângulo Q, braços, pescoço, rosto), e grava os dois arquivos `.bin`.

Os caminhos dentro dos scripts apontam para a pasta de trabalho onde foram criados; precisam do Z-Anatomy exportado e do modelo "Infinite, 3D Head Scan".

Formato dos `.bin` (gzip): `u32` vértices, `u32` triângulos; depois, um bloco por campo: posição x, y, z e coordenadas da fibra 1 e 2 (`i16`, diferença para o anterior, dividir por 32767); normal x, y, z (`i8`); sombra (`u8`); grupo (`u8`: posição na lista `G` + 1, vezes 2, + lado; 0 e 1 = sem grupo; 62 = cabeça); alinhamento a 4 bytes; índices (`i32`, diferença para o anterior).

No arquivo do Z-Anatomy usado, os nomes "Ascending" e "Descending" do trapézio estão trocados. Aqui vale a posição.

Licença dos `.bin`: CC BY-SA 4.0 (derivados do Z-Anatomy).
