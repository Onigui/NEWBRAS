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
- **Folhas viradas para a esquerda (29 a 33):** têm só 3 linhas (diagonal de frente para a esquerda, perfil para a esquerda, diagonal de costas para a esquerda). Servem às ações com a mão ou o pé direito (aperto de mão, chute, passe, chutão e arremesso do goleiro), que no espelho virariam esquerdos. No jogo, a ação "X" virada para a esquerda usa a "XEsq" quando ela existe.
- **Disputas e deslocamentos (34 a 39):** disputa de ombro, desarmado tropeçando, cabeceio disputado, andar de costas e passo lateral para os dois lados. Enquanto não chegam, o jogo usa a ação mais parecida.
- **Voo do goleiro visto de lado (40):** 2 linhas, na direção da câmera e para longe dela. É o que aparece nas defesas; a tela gira o desenho o que faltar e leva a mão até a bola. O boneco dessa folha veio maior, e o script encolhe (`REDUZIR`).
- **Barreira (41):** 5 direções, parado com as mãos na frente, impulso, salto e queda.
- **Goleiro com a bola nas mãos (42):** 5 direções. O script junta o tronco com a bola às pernas da folha de andar (25) e monta a ação `gAndarBola`: o goleiro que caminha com a bola à frente do corpo.
- **Salto na bola alta (43):** 5 direções: agachado, subindo, no alto com os dois braços esticados sem a bola, o mesmo com a bola, e pousando com ela abraçada. No alto o desenho desce 22 px para caber na célula, e a tela devolve essa altura (`SOBE_NO_SALTO`).
- **Fundo cinza (42 e 43):** o Gemini devolveu fundo cinza em vez de transparente, da mesma cor do brilho da cabeça: `CABECAS` marca onde cada cabeça está para o recorte não comer o alto dela.
- **Nomes dos arquivos:** começam pelo número da folha (`01-parado.png`, `08-goleiro-agarra.png`...). A lista das folhas (28 de base, 11 pedidas em 16/12 e 4 em 23/12), com o número de quadros de cada uma, está em `FOLHAS`, no começo de `gemini.py`.

## Como converter

```bash
python3 ferramentas/sprites/gemini.py "<pasta com as folhas>" apps/web/public/sprites
```

Para cada quadro, o script:

- recorta o jogador pelos espaços vazios entre eles;
- põe todos na mesma escala (o jogador parado vira 1,75 m), com os pés na linha de base;
- corrige os quadros que o Gemini desenhou maiores (`AJUSTE_DE_ESCALA`: o caído e o começo do levantar vinham uns 35% maiores, e o jogador "crescia" no chão);
- quando um quadro deitado não cabe na célula, encolhe a linha inteira da ação, não só aquele quadro (senão o jogador muda de tamanho no meio da ação);
- nas folhas sem transparência, apaga também o branco fechado entre os braços e as pernas (ficava um buraco branco no jogador), mas guarda o brilho da cabeça e os gomos da bola desenhada;
- mede cada quadro (altura, largura e cabeça) e grava em `medidas` no `gemini.json`: o teste `apps/web/src/partida/folhas25d.test.ts` confere que o jogador não muda de tamanho de um quadro para o outro;
- separa a base (o uniforme vira branco, com a mesma luz) e a máscara (vermelho = camisa, verde = calção, azul = meias);
- monta a versão da câmera do alto (a figura encurtada para 77% na vertical a partir dos pés).

Saem `gemini-base.webp`, `gemini-mascara.webp`, `gemini-alto-base.webp`, `gemini-alto-mascara.webp` e `gemini.json`. As folhas que ainda não existirem ficam de fora, e o jogo usa a ação mais parecida (`RESERVA`, em `apps/web/src/partida/sprites.ts`).
