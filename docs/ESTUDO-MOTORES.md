# Estudo: como se faz um motor de futebol (26/12/2026)

Pedido do dono: parar de remendar, estudar como os jogos de futebol são feitos (antigos e modernos, prática e teoria, inteligência e identidade dos jogadores) e só então ver o que muda no motor com corpo. A versão para leitura é o documento "Como se faz um motor de futebol"; aqui fica o que interessa a quem programa.

## O que os outros fazem

- **Sensible World of Soccer** (`zlatkok/swos-port`): 35 zonas de bola, e cada zona diz o lugar de cada jogador. O computador toca para o companheiro mais perto na direção em que está virado, ou gira. Cada habilidade tem 8 níveis em tabelas (velocidade, chute, controle: quem controla mal deixa a bola correr mais à frente).
- **Gameplay Football / Google Research Football** (`google-research/football`, `src/onthepitch`):
  - `AI_GetAdaptedFormationPosition`: a formação espremida entre limites em volta da bola (fundo, frente e lados), com um foco que puxa.
  - `GetSupportPosition_ForceField`: sem a bola, soma de forças. Atraem: o lugar na formação, o dono da bola (mas não perto demais) e a corrida para o gol. Repelem: o ponto atrás do rival (tira da sombra dele), os colegas e o caminho da bola. Um companheiro escolhido sempre avança para apoiar.
  - `GetOnTheBallCommands`: nota de cada companheiro (campo à frente, espaço, distância do gol) contra a do dono; só toca se melhora, e quanto mais tempo com a bola, mais aceita.
  - `MentalImage`: cada um decide com o campo de 40 a 80 ms atrás, conforme a reação.
  - Atributo no gesto: calcula a dificuldade (corpo, velocidade, força) e mistura o melhor e o pior resultado; o atributo decide a mistura.
  - `referee.cpp`: no lateral, 2 s para arrumar, mais 2 s para cobrar, e 0,4 s sem olhar a linha lateral depois da cobrança.
- **HELIOS** (`helios-base/helios-base`): um arquivo de formação para cada situação (nosso lateral, tiro de meta, defesa, ataque), com posições em função da bola. No lateral, quem cobra espera; quem ainda não chegou no lugar pede para esperar; com rival colado, o companheiro alterna de lado. A jogada é uma sequência simulada e avaliada pelo estado final.
- **Football Manager:** decisão a cada quarto de segundo, linha de defesa como unidade, troca de marcação. Teste da comunidade (FM27) mostra o risco: velocidade e aceleração valem 3 vezes mais que o resto.
- **Winning Eleven / PES:** números de 1 a 99 para executar e estrelas que mudam a conduta (driblar, jogar na linha da zaga, procurar a ponta, aparecer para receber), mais um valor escondido de egoísmo e leitura do time.

## A nossa medida, com tudo no máximo

| Com a bola rolando (média)      | Nosso | Gameplay Football |
| ------------------------------- | ----- | ----------------- |
| Comprimento, atacando           | 56 m  | 32 m              |
| Comprimento, defendendo         | 52 m  | 33 m              |
| Companheiros a até 15 m         | 2,0   | 3,2               |
| Companheiros a até 30 m         | 4,5   | 7,0               |
| Tempo com a bola antes do passe | 0,6 s | 2,2 s             |
| Perdas por minuto               | 16,5  | 9,4               |

(6 partidas nossas, 8 dele, computador contra computador. As perdas são contadas de forma um pouco diferente. A mediana do nosso tempo com a bola é 0,34 s.)

- **O passe é bem calculado:** 87% chegam, e a chance prevista bate com a real. Em 63% dos passes não havia nenhum companheiro com chance acima de 85%, e em 92% nenhum à frente.
- **Causa:** a vaga da formação (`alvoSemBola`) ocupa o campo quase inteiro e só anda uns 50% com a bola; cada um procura lugar sozinho em volta dela, sem ninguém distribuir os papéis.
- **Experimento** (não ficou no código): espremer o time em volta da bola levou as perdas de 117 para 80 por jogo, os passes sem opção de 63% para 34% e os passes por posse de 2,0 para 3,9. Os chutes caíram de 12,9 para 3,4: falta quem ataque o espaço.

## O que fica e o que muda

Ficam o corpo, a bola, os movimentos, as regras, o cálculo do passe e os atributos no gesto. Entra a camada do time.

| Etapa                 | O que entra                                                                                                                               | Pronta quando                                                       |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| 5a. Bloco             | Comprimento e largura do time pela tática, andando com a bola, nas duas fases                                                             | 30 a 40 m de comprimento, mudando com bloco, linha e estilo         |
| 5b. Papéis sem a bola | O time escolhe quem apoia perto, quem fica atrás, quem abre e quem corre nas costas, pela função e pelo jeito de cada um                  | sem opção segura em até 25% dos passes, com chutes no nível de hoje |
| 5c. Tempo com a bola  | Dominar, levantar a cabeça, conduzir, esperar a corrida; de primeira só apertado ou quando a jogada pede                                  | 1,5 a 2,5 s em média                                                |
| 5d. Cobranças         | Lateral com 4 ou 5 se oferecendo, cobrador que espera alguém livre, cobrança rápida só com alguém já livre                                | 80% dos laterais no companheiro (na Europa, 83%)                    |
| 5e. Identidade        | Percepção com atraso pela reação, preferências mais fortes, e o sorteio de atributos em milhares de partidas para medir o peso de cada um | todo atributo muda algum número, e nenhum vale 3 vezes os outros    |
| 5f. Calibração        | Gols, chutes, faltas, pênaltis, cantos e estilos                                                                                          | a tabela da etapa 5 já prevista                                     |

## Onde estamos (26/12/2026, à noite)

Com tudo no máximo, depois do bloco, dos papéis, da marcação que cerca e do lateral novo:

| Medida                                         | Antes | Agora | Meta        |
| ---------------------------------------------- | ----- | ----- | ----------- |
| Comprimento, atacando                          | 56 m  | 38 m  | 30 a 40 m   |
| Comprimento, defendendo                        | 52 m  | 33 m  | 30 a 40 m   |
| Companheiros a até 30 m                        | 4,5   | 5,7   |             |
| Passes sem nenhuma opção segura                | 63%   | 38%   | até 25%     |
| Tempo com a bola antes do passe                | 0,6 s | 1,0 s | 1,5 a 2,5 s |
| Lateral que chega no companheiro               | 47%   | 85%   | 80%         |
| Lateral do outro time logo depois do arremesso | 8,7   | 0,4   |             |
| Perdas de bola por jogo                        | 136   | 102   |             |
| Chutes por jogo                                | 12,9  | 13,7  | manter      |

## Calibração (27/12/2026)

Times normais (força 70 a 82), 60 partidas de 8 minutos de bola rolando:

| Medida                      | Agora       | Meta        |
| --------------------------- | ----------- | ----------- |
| Gols                        | 1,9         | 2,4 a 2,85  |
| Finalizações                | 15          | 20 a 32     |
| Passes certos               | 87%         |             |
| Faltas                      | 7,9         | 10 a 12     |
| Amarelos e vermelhos        | 2,5 e 0,25  |             |
| Escanteios                  | 4,7         | 7,5 a 11,5  |
| Pênaltis                    | 0,08        | 0,18 a 0,4  |
| Impedimentos                | 0,2         | 1 a 3       |
| Mandante, empate, visitante | 47, 30, 23% | 45, 27, 28% |

A calibração fina espera a zaga e os goleiros, que mexem em quase todos estes números.

### Quanto vale cada atributo (214 partidas, erro de 0,17)

Gols a mais por jogo com 24 pontos de vantagem só naquele atributo, no time inteiro:

| Atributo     | Antes | Agora | Atributo                               | Antes | Agora         |
| ------------ | ----- | ----- | -------------------------------------- | ----- | ------------- |
| Drible       | 2,8   | 1,4   | Cruzamento                             | 0     | 0,35          |
| Velocidade   | 3,8   | 1,1   | Armação                                | 0,3   | 0,2           |
| Força física | 0,4   | 0,8   | Marcação                               | 0,1   | 0,15          |
| Desarme      | 0,4   | 0,7   | Chute de longe                         | 0,4   | 0,15          |
| Reflexo      | 0,6   | 0,6   | Passe, finalização                     | 0     | perto de zero |
| Cabeceio     | 0,2   | 0,5   | Saída, colocação e reposição (goleiro) | 0     | perto de zero |

A meta "todo atributo muda algum número" ainda não está cumprida. Separados do resto, com 60 pontos de
diferença, passe e finalização rendem perto de 0,35 gol cada; no conjunto, somem. Marcação, colocação e
saída entram no trabalho da zaga e dos goleiros.

### Depois da zaga e dos goleiros (28/12/2026)

60 partidas, times normais, 8 minutos de bola rolando:

| Medida                      | Agora       | Antes       |
| --------------------------- | ----------- | ----------- |
| Gols                        | 1,3         | 1,9         |
| Gols de escanteio           | 15%         | 34%         |
| Chutes e cabeceios          | 11,4        | 15          |
| Escanteios                  | 3,1         | 4,7         |
| Mandante, empate, visitante | 35, 35, 30% | 47, 30, 23% |

Quanto entra, por distância, no pé: até 7 m, perto de 80%; de 7 a 11 m, 45%; de 11 a 15 m, 10%; de 15 a
24 m, 3%. De cabeça, a 9 m, 8%. São números próximos dos do futebol de verdade, e uma partida real tem
perto de 55 minutos de bola rolando: aqui são 8. Mudar o peso das decisões do ataque não aumentou os
gols em nenhum teste do motor contra ele mesmo. O dono decidiu (28/12/2026) manter a duração e não perseguir as médias do
futebol real: o motor se mede pelo desequilíbrio entre times diferentes (ver `DECISOES.md`).
