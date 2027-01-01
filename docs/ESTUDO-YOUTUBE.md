# Estudo das partidas de FC 26 e PES 2021 (28/12/2026)

O dono pediu para comparar o nosso jogo com PES e FIFA vendo partidas no YouTube. Foram usadas partidas com a máquina dos dois lados, que é a situação do nosso motor.

## Como foi medido

O radar desses jogos mostra o campo inteiro. De cada partida saíram quadros espalhados pelo jogo, e deles a posição de cada jogador e da bola. O nosso motor passou pela mesma conta, com dois times de nota 86. Só números agregados foram anotados: nada dos vídeos entra no repositório.

- **FC 26:** Barcelona x Real Madrid, CPU x CPU, 74 instantes com quase todos os jogadores visíveis.
- **FC 26, segunda partida:** Real Madrid x Betis, CPU x CPU, sem cortes, 42 instantes. Serviu para conferir o resultado depois da mudança: 40 x 47 m para os 20 de linha.
- **PES 2021:** Espanha x Argentina, CPU x CPU, 21 instantes. Só o comprimento foi medido, a olho.
- **Escala conferida:** numa falta, a barreira na entrada da área fica a 18 m do gol na conta do radar.

Limite: são poucas partidas e o radar esconde um ou outro jogador. Serve para diferenças grandes, não para centímetros.

## O que apareceu

| Medida                                | FC 26 | PES 2021 | Nosso, antes | Nosso, agora |
| ------------------------------------- | ----- | -------- | ------------ | ------------ |
| Comprimento dos 20 de linha           | 36 m  | 34 m     | 46 m         | 38 m         |
| Largura dos 20 de linha               | 44 m  | -        | 51 m         | 45 m         |
| Distância até o adversário mais perto | 5,1 m | -        | 6,9 m        | 4,9 m        |
| Jogadores sem ninguém a menos de 10 m | 15%   | -        | 30%          | 18%          |
| Último homem, bola a 25-40 m do gol   | 24 m  | -        | 20 m         | 23 m         |
| Último homem, bola a 40-55 m do gol   | 31 m  | -        | 26 m         | 30 m         |
| Último homem, bola a 55-70 m do gol   | 43 m  | -        | 33 m         | 41 m         |
| Último homem, bola a mais de 70 m     | 50 m  | -        | 44 m         | 51 m         |

A coluna do FC é a primeira partida. Com a segunda, a faixa dele vai de 36 a 40 m de comprimento, e a nossa fica dentro.

**O defeito era um só, com três sintomas.** O time que defendia recuava demais e o que atacava se abria demais. Por isso a zaga parecia perdida, os jogadores recebiam soltos e quase não havia impedimento.

## O que mudou no motor

- A zaga sobe mais com a bola longe, e o time todo fica mais curto (`bloco3d.ts`).
- Quem defende abre tanto quanto quem ataca, para não deixar os pontas soltos.
- O ataque usa menos largura, e quem marca acompanha o homem mais de perto no meio do campo.
- O craque ganhou coragem para partir para cima: com menos espaço, ele tinha parado de driblar.

**No confronto direto** (60 jogos, nova contra atual, times iguais): gol esperado 0,61 x 0,43 e finalizações 5,9 x 4,9. Por jogo, as finalizações foram de 9 para 11 a 14, e os impedimentos, de 0,4 para cerca de 1,8.

**O desequilíbrio continua:** 99 contra 50 deu 9,6 x 0 em 8 jogos.

Os goleiros e a duração dos tempos não mudaram.

## O que ainda dá para ver neles e em nós não

- O goleiro deles joga mais adiantado com a bola longe: 17 m do gol, contra 13 m do nosso.
- A câmera do FC mostra uns 50 m do campo; a nossa e a do PES, uns 37 m. A câmera "do alto" já dá a visão mais aberta.

## Segunda parte: como os jogadores se movimentam

A primeira parte olhou demais para o radar, e o dono corrigiu: o que importa é o campo todo, lance a lance. Aqui os vídeos foram vistos em quadros seguidos, de 0,2 a 0,6 s, no campo inteiro e de perto, e a nossa partida foi filmada no mesmo compasso (FC 26, CPU x CPU, e PES 2021, Inglaterra x Bélgica, CPU x CPU).

**O que eles fazem**

- Quem está longe do lance fica em pé e está sempre andando ou trotando, se ajeitando. Ninguém congela e ninguém corre à toa.
- Quem aperta chega, para a uns 3 m e cerca. Depois do passe, ele volta andando.
- Só um aperta. O segundo espera a uns 10 m.
- Dois companheiros quase nunca ficam lado a lado.
- No lateral e na falta, todos continuam andando enquanto a cobrança não sai.

**O que o nosso fazia**

- Não existia caminhada: abaixo de uns 3 m/s o corpo usava a pose de prontidão, agachada e de pernas abertas.
- No lateral e na falta, 88% ficavam imóveis até a cobrança.
- Depois do apito, todos seguiam trotando no mesmo ritmo.

| Rapidez dos jogadores de linha, bola rolando | FC 26   | Nosso, antes | Nosso, agora |
| -------------------------------------------- | ------- | ------------ | ------------ |
| Média                                        | 2,9 m/s | 4,0 m/s      | 3,9 m/s      |
| Parado (até 0,5 m/s)                         | 3%      | 7%           | 2%           |
| Andando (0,5 a 2 m/s)                        | 30%     | 13%          | 18%          |
| Correndo forte (mais de 5,5 m/s)             | 8%      | 27%          | 23%          |
| Parado na espera da cobrança                 | -       | 88%          | 50%          |

A rapidez do FC sai do radar, em cinco trechos de 7 s, e vale como ordem de grandeza.

**O que mudou no motor**

- Caminhada e postura reta (`passo3d.ts`), usadas no jogo, nas cenas e pelo árbitro. Perto da bola os joelhos continuam dobrados.
- Longe do lance ele freia e vira aos poucos, sem se abaixar.
- Quem está fora da jogada se ajeita com mais calma, e quem espera uma cobrança dá uns passos em volta do lugar.
- Dois do mesmo time abrem espaço um para o outro.

**Ainda falta:** a nossa partida corre mais do que a deles. Diminuir mais, do jeito testado, piorou o time no confronto direto, então fica para outra rodada, junto com o ritmo do passe.

**Um defeito antigo apareceu na medição:** o passe de um especialista com nota acima da máxima dava uma conta impossível, e a bola sumia do campo. Corrigido, com teste.

## Terceira parte: bola parada, impedimento, juiz e comemoração (29/12/2026)

O dono testou com tudo no máximo e apontou o que ainda não parecia futebol. Cada ponto foi medido no nosso jogo e revisto no FC 26 e no PES 2021.

| Medida, times com tudo no máximo                     | Antes     | Depois    |
| ---------------------------------------------------- | --------- | --------- |
| Impedimentos por jogo                                | 8,0       | 1,0       |
| Impedimento logo depois de outro, em 5 jogos         | 10        | 0         |
| Bola que passa por baixo de quem dominou             | 23%       | 11%       |
| Encontrões do juiz com jogadores, por jogo           | 48        | 6,5       |
| Bolas nas costas da zaga que chegam                  | 31%       | 50%       |
| Tabelas que avançam, por jogo                        | 5,9       | 8,0       |
| Livre, cara a cara, a 9 a 13 m do gol: vira gol      | 60%       | 84%       |
| Diferença de altura entre o mais baixo e o mais alto | até 16 cm | 26 cm     |
| Comemoração                                          | 4 s       | 10 a 12 s |

As amostras vão de 2 a 30 jogos, e as linhas de cara a cara e de bola nas costas têm poucos lances: valem como ordem de grandeza.

**O que o FC e o PES fazem, visto nos vídeos**

- Falta perto do meio: o time que defende espera compacto no próprio campo, com a zaga perto da área, e ninguém de quem cobra fica além dela.
- O juiz fica a uns 12 a 18 m da bola, do lado ou atrás do lance, nunca no meio dos jogadores.
- Gol do FC: uns 12 s de comemoração, com a câmera perto e a turma chegando, e depois o replay.
- Quem recebe domina para o lado aberto, com a bola na frente do pé.

## Quarta parte: quem está com a bola (29/12/2026)

O dono, com tudo no máximo, viu três coisas: companheiro que cruza na frente de quem conduz, bola perdida sozinho ao pisar ou girar, e o toque sem sentido com o campo aberto.

**A causa do toque sem sentido era uma conta errada.** Antes de conduzir, o jogador calcula a chance de ficar com a bola. Ele esperava ficar com ela em 47% a 73% das vezes, mas ficava em 81% a 96%. Com medo de perder, se livrava da bola mesmo com espaço.

| Quem está mais perto ao conduzir  | O jogador esperava | Acontecia |
| --------------------------------- | ------------------ | --------- |
| Rival a menos de 2,5 m, na frente | 47%                | 81%       |
| Rival a menos de 2,5 m, atrás     | 66%                | 86%       |
| Rival a 3 a 5 m, na frente        | 52%                | 86%       |
| Ninguém a menos de 5 m            | 73%                | 96%       |

| Medida, times com tudo no máximo                          | Antes | Depois |
| --------------------------------------------------------- | ----- | ------ |
| Companheiro na frente de quem conduz, do tempo com a bola | 4,2%  | 1,2%   |
| Bola que foge ao parar conduzindo                         | 4%    | 0%     |
| Passes sem sentido com o campo aberto, por jogo           | 1,7   | 0,2    |
| Passes por jogo                                           | 148   | 113    |
| Finalizações do 85 contra o 75                            | 7,2   | 8,8    |

Passe sem sentido é o que vai para trás, ou para um companheiro marcado e sem ganho, com pelo menos 9 m livres na frente.

## Quinta parte: corpo que obedece à cabeça (29/12/2026)

Times com tudo no máximo, de 12 a 24 jogos; os chutes de lado são cobranças montadas, 40 de cada ponto.

| Medida, por jogo                                              | Antes | Depois |
| ------------------------------------------------------------- | ----- | ------ |
| Bolas recebidas correndo                                      | 24    | 39     |
| Dessas, as que matam a corrida                                | 43%   | 26%    |
| Finalizações de primeira                                      | 1,5   | 3,4    |
| Paradas bruscas de quem ataca                                 | 330   | 82     |
| Paradas bruscas de quem defende                               | 346   | 90     |
| Paradas bruscas de quem está com a bola                       | 47    | 30     |
| Carrinhos                                                     | 18,8  | 2,5    |
| Faltas                                                        | 11,6  | 5,0    |
| Amarelos                                                      | 4,8   | 1,6    |
| Finalizações                                                  | 10,5  | 9,3    |
| Goleiro pula na bola que passa perto da trave                 | 61%   | 86%    |
| Chute de lado, a 7 m da linha do gol e a 9 m do meio: é gol   | 63%   | 45%    |
| Chute de lado, a 10 m da linha do gol e a 12 m do meio: é gol | 33%   | 38%    |
| Chute de lado, a 6 m da linha do gol e a 12 m do meio: é gol  | 58%   | 18%    |
| Cara a cara, de frente, a 11 m: é gol                         | 58%   | 62%    |

## Sexta parte: a corrida, a entrada e a zaga do PES 2013 (30/12/2026)

O que se vê no jogo: na entrada, o túnel de perto, o trio na frente, os times andando em duas filas e depois parados, com a câmera passando devagar na altura do peito; não há fila de cumprimentos, e os bandeirinhas levam a bandeira enrolada para baixo. Correndo, o tronco vai um pouco à frente e o quadril baixo. Na defesa, quem aperta fica a 1 ou 2 m, um segundo cobre 4 ou 5 m atrás, do lado do gol, e os quatro de trás cabem em uns 25 m, puxados para o lado da bola.

Times com tudo no máximo, 24 jogos de cada versão do motor:

| Quem conduz a bola                                          | Antes | Depois |
| ----------------------------------------------------------- | ----- | ------ |
| O marcador mais perto está entre ele e o gol, no meio-campo | 64%   | 71%    |
| O mesmo, entre o meio-campo e a área                        | 60%   | 71%    |
| O mesmo, na área                                            | 61%   | 74%    |
| Mais de 8 m livres na direção do gol, no meio-campo         | 37%   | 30%    |
| O mesmo, entre o meio-campo e a área                        | 25%   | 21%    |
| Tempo com a bola na área                                    | 100   | 65     |
| Finalizações por jogo                                       | 10,1  | 8,8    |
| Gols por jogo                                               | 3,3   | 2,0    |

Continua aberto: o atacante do lado oposto ao da bola fica com espaço, e quem recebe entre as linhas ainda tem tempo em cerca de um lance em dez.

## Sétima parte: domínio de bola alta e longa (30/12/2026)

Primeiro estudo de um assunto só (ver `PLANO-DE-ESTUDOS.md`).

**No PES 2013** (dois lançamentos do goleiro, quadro a quadro): quem recebe chega antes ao ponto da queda e espera de corpo aberto, com o marcador preso atrás dele; amortece com o peito, a bola cai na frente e do lado oposto ao do marcador, e ele já gira para sair. Cabeceia quem está na disputa, não quem está sozinho. A bola que passa por cima, com ele correndo, é controlada com o pé.

**No FC 26**, a EA descreve por escrito o que decide um domínio: a velocidade da bola em relação ao jogador, a altura, o ângulo em que ele quer sair, a pressão, a parte do corpo, o quanto precisa se esticar e os atributos de controle e frieza. Dominar com cuidado custa velocidade, e o mais forte segura o rival longe da bola que vem pelo alto, desde que já esteja bem colocado. Fonte: notas de jogabilidade do EA SPORTS FC 26, em ea.com.

Os vídeos dos FIFA mais novos não puderam ser vistos desta vez (o navegador não liberou a imagem); deles ficou só o texto da EA.

**O que estava errado no nosso:** bastava um rival por perto para o motor mandar saltar; longe do gol, o salto virava uma cabeçada para a frente; a três décimos da chegada, ele esquecia a bola alta e corria para onde ela ia quicar; a bola saía do peito mais devagar do que o jogador e ficava para trás; e o goleiro lançava com a mão numa altura entre o pé e o joelho.

Times com tudo no máximo; bolas altas com o rival a mais de 2,5 m:

| Medida                                                         | Antes  | Depois |
| -------------------------------------------------------------- | ------ | ------ |
| Salta para cabecear, sozinho                                   | 18%    | 7%     |
| Salta para cabecear, entre 18 e 40 m do gol (com ou sem rival) | 78%    | 45%    |
| Dois segundos depois, a bola ainda está com ele                | 42%    | 57%    |
| Lançamento do goleiro com a mão: altura do toque               | 1,48 m | 0,65 m |
| O time ainda tem a bola 1,5 s depois desse lançamento          | 86%    | 98%    |

Antes: 12 jogos; depois: 24. Os lançamentos do goleiro são de 24 jogos de cada versão, com times de nota 80.

Em disputas montadas (160 de cada), iguais dividem (47%) e quem salta muito mais ganha 94%. Sozinho, a bola foge mais de 1,9 m em 40% das matadas de quem tem nota 45, 18% com 60, 3% com 75 e nenhuma com 92 (parado); trotando, em 60%, 38%, 20% e 3%.

## Oitava parte: bola na mão (30/12/2026)

Pedido do dono, segundo estudo da lista. Aqui a referência não é um jogo, é a Regra 12 da IFAB, edição 2026/27 (theifab.com e thefa.com): o braço começa na linha de baixo da axila; nem todo toque é infração; é falta quando a mão vai na bola ou quando o braço deixa o corpo maior sem que o movimento justifique; e não vale o gol marcado com o braço, ou logo depois de a bola tocar no braço de quem o faz, mesmo sem querer.

**No nosso, antes:** a bola passava pelo braço de alguém 5,5 vezes por jogo e nada acontecia, na maioria logo depois da matada no peito.

**Agora:**

| Por jogo, times iguais (20 jogos de cada nota) | Nota 50 | Nota 75 | Nota 95 |
| ---------------------------------------------- | ------- | ------- | ------- |
| Bate no braço e o jogo segue                   | 2,45    | 1,10    | 1,15    |
| Falta de mão                                   | 0,30    | 0,15    | 0       |
| Gol anulado por mão                            | 0,05    | 0       | 0       |

O que segue, nos 28 toques olhados um a um com times de nota 90, é quase sempre braço colado ou a cabeçada do rival no mesmo instante.

## Nona parte: marcação longe da bola (31/12/2026)

Terceiro estudo da lista. Vistos quadro a quadro: PES 2013 com a câmera aberta (dois vídeos), FC 27 contra a máquina no nível lendário e FIFA 20.

**No PES 2013:** o lateral do lado oposto fica 2 a 4 m por dentro do ponta, entre ele e o gol. Quem está entre as linhas tem um homem a 1 ou 2 m, do lado do gol. Perto da área, cinco ou seis se fecham em volta da bola, e as duas linhas ficam a uns 10 ou 12 m uma da outra.

**No FC 27:** o mesmo princípio, um pouco mais solto: alguém a 1 a 3 m de cada atacante perto da área, e o lateral de lá 4 a 6 m por dentro.

**No FIFA 20:** o centroavante marcado mata no peito dentro da área, de ombro no zagueiro, e chuta. O nosso só cabeceia ali; fica para outro estudo.

**A causa no nosso:** durante o passe, quem ia receber passava a contar como dono da bola. O marcador dele perdia o homem dois ou três décimos depois do toque, voltava para a linha e abria de 4 para 13 m, enquanto outro saía de longe. Além disso, a linha inteira ia para o lado da bola, e o lateral do outro lado parava no meio do campo mesmo com um ponta aberto atrás dele.

| A até 35 m do gol, durante o ataque                    | Máximo, antes | Máximo, depois | Nota 75, antes | Nota 75, depois |
| ------------------------------------------------------ | ------------- | -------------- | -------------- | --------------- |
| Atacante do lado oposto sem ninguém a 5 m, lado do gol | 78%           | 49%            | 75%            | 43%             |
| O mesmo, entre as linhas                               | 42%           | 36%            | 44%            | 34%             |
| Recebe entre as linhas com o rival a mais de 3,5 m     | 40%           | 33%            | 44%            | 42%             |
| Finalizações por jogo                                  | 9,9           | 11,2           | 6,1            | 5,5             |
| Gols por jogo                                          | 2,9           | 2,8            | 1,4            | 1,4             |

Máximo: 60 jogos antes e 48 depois. Nota 75: 24 e 24.

**O que custou:** a linha ficou menos reta. Entre o zagueiro mais adiantado e o mais recuado havia 3,4 m, e agora há 5,5 m, porque um deles sai para encostar. Os impedimentos continuam perto de 0,75 por jogo.

**Continua aberto:** metade das vezes o atacante do lado oposto ainda não tem alguém a 5 m, quase sempre porque o lateral está voltando depois de o time perder a bola. O PES 2013 é mais fechado do que isso.

## Décima parte: do estudo 4 ao 11 (31/12/2026)

O dono pediu para seguir sem parar e avaliar tudo no fim, porque um estudo mexe no outro. Vistos no PES 2013: Barcelona x Real no nível mais difícil, outro Real x Barcelona inteiro, gols e dribles do Cristiano Ronaldo de perto, seis gols de cabeça com a câmera aberta e quinze defesas.

**Os números do próprio PES 2013**, na tela de estatísticas de duas partidas, levados para 500 s de bola rolando (o tamanho do nosso jogo). São só duas partidas: servem de ordem de grandeza.

| Em 500 s              | PES 2013 | Nosso, antes (nota 75) | Nosso, depois (nota 75) |
| --------------------- | -------- | ---------------------- | ----------------------- |
| Finalizações          | 7 e 9    | 8,6                    | 9,3                     |
| Gols                  | 0 e 1,6  | 1,6                    | 1,4                     |
| Desarmes ganhos (PES) | 8 e 5    | 26                     | 20                      |

"Desarme" no nosso conta também passe cortado. Tirada do pé de quem levava a bola, com times de nota 92: 18,6 por jogo antes, 9,0 depois. Medidas de 72 jogos de cada versão; a diferença de gols está dentro do acaso.

**4. Criar perto da área.** Quem leva a bola com o marcador no ombro corre seis segundos sem a perder, ou para, põe o corpo no meio e espera. O nosso corria para cima do marcador e era desarmado: metade das bolas perdidas ali eram de alguém no pique com um rival a 1 m. Agora ele protege, leva no pé de fora e só arrisca quando há campo. Com tudo no máximo as finalizações subiram de 13,9 para 15,9 por jogo, com os mesmos gols.

**5. Pique e arrancada.** O velocista dobra a perna logo que o pé sai do chão, passa com o calcanhar junto do quadril e sobe o joelho na frente; ao arrancar, o tronco vai uns 35 graus à frente. O nosso esticava a corrida média, com a perna sobrando atrás. O ciclo do pique foi refeito, a arrancada inclina de verdade, a freada senta e o corte baixa o quadril e abre os braços.

**6. Condução e um contra um.** Antes de sair, o corpo finge para o outro lado, e o marcador vai junto, às vezes até o chão. O nosso passava sem fingir. Agora ele ginga ou pedala (quem dribla melhor pedala mais), e quem cai na finta dá o passo para o lado errado.

**7. Primeiro toque.** Quem recebe espera meio de lado e já toca para longe do marcador. No nosso, com nota 92, o primeiro toque ia para cima do rival em 23% das vezes; agora, 13 a 19%. Com nota 75 mudou pouco, e assim deve ser: isso é técnica.

**8. Cruzamento.** Há três ou quatro na área, um em cada zona, e boa parte das bolas vem rasteira para trás. No nosso já havia 3,3 na área, mas todo cruzamento saía pelo alto: quando a conta escolhia o rasteiro, ele era batido alto. Agora um em cada três ou quatro é rasteiro. Quem está sozinho na área também pode matar no peito e bater.

**9. Goleiro.** Posição e saída já eram parecidas (3,5 m à frente da linha com a bola perto). O que faltava era variar a reposição: quem joga direto, ou não sabe sair jogando, às vezes manda o chutão.

**10. Corpo a corpo.** Os dois abrem o braço e se apoiam no ombro. No nosso corriam lado a lado sem se encostar; agora se apoiam. **Não resolvido:** o time de nota 65 continua chutando 0,5 vez por jogo contra o de 88. Tentei fazê-lo soltar a bola antes, e não mudou nada; a diferença está na velocidade e no alcance de cada um.

**11. Câmeras.** O gol tem festa em dois planos e replay com a jogada desde o começo. O nosso ganhou o segundo plano da festa, a jogada mais longa e o fim do gol visto de trás da rede.

## Décima primeira parte: o que os estudos viram em teste (01/01/2027)

Os estudos mediam jogos inteiros. Um jogo inteiro mostra a média e esconde o lance ruim: um jogador que para sozinho em campo aberto uma vez a cada dois minutos quase não muda número nenhum, e é o que mais incomoda quem joga. Por isso as jogadas vistas agora são montadas em campo, sempre iguais, e repetidas dezenas de vezes (`docs/JOGADAS.md`).

- **As faixas** vêm de dois lugares: do que se viu nos jogos estudados (um passe em cada quatro não chega; quem recebe de costas segura a bola ou perde, não dispara; cara a cara o atacante leva vantagem) e do que é absurdo em qualquer futebol (goleiro com a mão no recuo, zaga presa com um impedido).
- **Dois tipos de jogada:** as livres, em que os times decidem, e as de ordem, em que um jogador recebe o comando e se vê só se o corpo obedece.
- **O que elas acharam no primeiro dia:** quem conduzia parava sozinho quando a bola ficava colada no pé. Num contra-ataque de três contra dois com nota 75, as chegadas que viravam chute foram de 8 para 12 em 20; cara a cara, os gols foram de 0 para 4 em 20. São amostras pequenas, mas o defeito se via na velocidade: de 6 m/s para 1,3 m/s sem ninguém por perto.
- **No jogo inteiro** (nota 75, 40 jogos contra 72 da versão anterior) finalizações, gols, passes e faltas ficaram dentro do acaso.
