# Micronutrientes dos alimentos

Gera `app/painel/micros.json` (vitaminas e minerais por 100 g) a partir de:

- TACO, 4ª edição (NEPA/Unicamp, 2011): minerais, vitaminas A e C
- IBGE, POF 2008–2009, Tabelas de Composição Nutricional: preparações do IBGE
- USDA SR 28 (domínio público): complexo B, B12, folato, D, E e selênio, ajustados pela matéria seca

`regras.py` liga cada alimento do app ao equivalente na USDA. `build.py` monta e exporta (`exporta(caminho)`).
A TBCA (USP) não é usada: antes, é preciso confirmar com a USP as condições para um app pago.

## Colunas de qualidade (micros.json v2)

Além dos 20 micronutrientes: `fb` (fibra, g), `sat` (gordura saturada, g) e `al` (açúcar livre, g), por 100 g. Vêm de TACO, IBGE POF 2008–2009 e USDA SR 28.
