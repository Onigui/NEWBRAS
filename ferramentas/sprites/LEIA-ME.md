# Sprites das miniaturas (partida em 2.5D)

Os jogadores da partida em 2.5D são um boneco genérico, sem rosto, desenhado no Gemini pelo dono, em folhas de sprites. Os originais ficam no computador dele, em `Downloads\newbras-ia\gemini\`.

## Como as folhas são pedidas

- **Uma folha por ação**, com 5 linhas (as direções) e uma coluna por quadro da animação.
- **Direções:**
  - linha 1: de frente para a câmera;
  - linha 2: diagonal de frente para a direita;
  - linha 3: perfil para a direita;
  - linha 4: diagonal de costas para a direita;
  - linha 5: de costas.

  As outras três direções são o espelho dessas.

- **Uniforme em cores chave:** camisa magenta (#FF00FF), calção ciano (#00FFFF), meias amarelas (#FFFF00). O jogo repinta com as cores de cada time.
- **Câmera de TV**, de lado, com uns 20° de inclinação. A câmera do alto sai das mesmas folhas, porque o Gemini não conseguiu desenhar outro ângulo.
- **Nomes dos arquivos:** começam pelo número da folha (`01-parado.png`, `08-goleiro-agarra.png`...). A lista das 28 folhas, com o número de quadros de cada uma, está em `FOLHAS`, no começo de `gemini.py`.

## Como converter

```bash
python3 ferramentas/sprites/gemini.py "<pasta com as folhas>" apps/web/public/sprites
```

Para cada quadro, o script:

- recorta o jogador pelos espaços vazios entre eles;
- põe todos na mesma escala (o jogador parado vira 1,75 m), com os pés na linha de base;
- separa a base (o uniforme vira branco, com a mesma luz) e a máscara (vermelho = camisa, verde = calção, azul = meias);
- monta a versão da câmera do alto (a figura encurtada para 77% na vertical a partir dos pés).

Saem `gemini-base.webp`, `gemini-mascara.webp`, `gemini-alto-base.webp`, `gemini-alto-mascara.webp` e `gemini.json`. As folhas que ainda não existirem ficam de fora, e o jogo usa a ação mais parecida (`RESERVA`, em `apps/web/src/partida/sprites.ts`).
