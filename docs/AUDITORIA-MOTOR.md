# Auditoria do motor em tempo real

Regra do dono (20/12/2026): primeiro fazer **tudo** funcionar no motor novo (atributos, especialidades, funções, instruções individuais e de equipe, táticas especiais, bola parada, personalidade, comandos), cada item com um teste que prove o efeito; **só depois** medir e ajustar. Sem isso, o ajuste se desfaz quando o resto passa a funcionar, e o jogo perde o que mais importa: o jogador que desequilibra, o técnico que muda o jogo com a tática, o mercado que corre atrás de quem decide.

Levantamento feito no código (`packages/engine/src/tempo-real`) em 20/12/2026, comparado com o motor de lances (`partida/motor.ts`), que já fazia quase tudo.

Legenda: **funciona** (com teste que prova), **parcial** (usado, falta prova ou parte), **falta** (o motor novo ignora).

## 1. Tática

| Item                                                                                                                                 | Situação                                                                                                                                                           | O que fazer                                                                                                                                                      |
| ------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Instruções de equipe (14)                                                                                                            | funciona (parte 5; bote e bloco completos na parte 7). Pendente: a contrapressão tem efeito pequeno (o cerco cresce pouco porque quem recupera sai jogando rápido) | `instrucoes.test.ts` e `jogador.test.ts`. O bote do time muda as faltas e os cartões, o bloco muda quantos pressionam e a pressão muda o quanto o marcador cola. |
| Táticas especiais com a bola (7): toque curto, bola nas costas, pivô, laterais por dentro, ultrapassagem, inversão, cruzar cedo      | funciona (parte 6)                                                                                                                                                 | `especiais.test.ts`.                                                                                                                                             |
| Táticas especiais sem a bola (6): impedimento, marcar o craque, pressionar o goleiro, três na frente, falta tática, dobra nas pontas | funciona (parte 6)                                                                                                                                                 | `especiais.test.ts`.                                                                                                                                             |
| Formação sem a bola (ataca num desenho, defende em outro)                                                                            | funciona (parte 6)                                                                                                                                                 | `especiais.test.ts`; cansa 10% a mais.                                                                                                                           |
| Bola parada: batida do escanteio (fechada, aberta, curta, 1º pau, 2º pau)                                                            | funciona (parte 6)                                                                                                                                                 | `especiais.test.ts`.                                                                                                                                             |
| Bola parada: quantos vão para a área (3 a 6)                                                                                         | funciona (parte 6)                                                                                                                                                 |                                                                                                                                                                  |
| Bola parada: marcação no escanteio contra (zona, mista, individual)                                                                  | funciona (parte 6)                                                                                                                                                 |                                                                                                                                                                  |
| Bola parada: quantos ficam na frente (0 a 2)                                                                                         | funciona (parte 6)                                                                                                                                                 |                                                                                                                                                                  |
| Bola parada: falta pelo lado (cruzar ou rolar)                                                                                       | funciona (parte 6)                                                                                                                                                 |                                                                                                                                                                  |
| Cobradores escolhidos pelo técnico                                                                                                   | parcial                                                                                                                                                            | Usados na escolha do cobrador; falta teste.                                                                                                                      |

## 2. Jogador

| Item                                                                                       | Situação           | O que fazer                                                                                                                        |
| ------------------------------------------------------------------------------------------ | ------------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| Sub-atributos de linha (28)                                                                | funciona (parte 8) | `atributos.test.ts`: todos lidos numa partida de verdade e cada um muda o lance em que entra (o efeito agora conta no cruzamento). |
| Sub-atributos de goleiro (7)                                                               | funciona (parte 8) | `atributos.test.ts`; a **saída** entrou na parte 8 (fecha o ângulo mais longe e vai mais longe na bola alta).                      |
| Notas de cobrança (cobrança de falta, batida de pênalti)                                   | funciona (parte 7) | `jogador.test.ts`; também escolhem o cobrador.                                                                                     |
| Frieza (personalidade)                                                                     | funciona (parte 7) | Cara a cara e na disputa de pênaltis (no pênalti do jogo, pela nota de pênalti).                                                   |
| Especialidades (31)                                                                        | funciona (parte 8) | `atributos.test.ts`: todas lidas e cada uma muda o lance (3% por nível no lance, 10% por nível na escolha).                        |
| Personalidade em campo (ousadia, egoísmo, disciplina, arrisca, inquieto, leitura da linha) | parcial            | Usadas; parte já testada (`personalidade.test.ts`).                                                                                |
| Função (comportamento): passe, condução, alvo no cruzamento, desgaste                      | funciona (parte 7) | `jogador.test.ts`.                                                                                                                 |
| Instruções individuais (8)                                                                 | parcial            | Usadas; parte testada (`comando.test.ts`).                                                                                         |
| Jogar machucado                                                                            | funciona (parte 7) | Rende 60% (técnica, marcação e passada).                                                                                           |
| Condição física, humor, moral, dia do jogador, confiança                                   | funciona           | Testados nas etapas anteriores.                                                                                                    |

## 3. Comandos ao vivo

| Item                                                                                                                               | Situação                                                          |
| ---------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Substituições, troca de formação, vagas e funções, instruções, individuais, planos, grito, marcação individual, trocas automáticas | funciona (parte 1 e extra, `oficial.test.ts` e `comando.test.ts`) |

## Ordem do trabalho

1. **Parte 6:** táticas especiais (13), bola parada (5) e formação sem a bola.
2. **Parte 7:** o que falta do jogador: voleio, reposição, notas de cobrança, frieza, os quatro campos da função, jogar machucado, e o bote e a pressão completos.
3. **Parte 8 (feita):** um teste para cada sub-atributo e cada especialidade (com e sem, mais e menos), corrigindo o que não fazia efeito, e o teste do fator desequilíbrio: um craque no ataque faz o time marcar bem mais.
4. **Depois:** decidir com o dono se cabe algum ajuste. Não é etapa obrigatória: o jogo é mais arcade de propósito, e o ajuste não pode barrar nem diminuir o que já foi definido como certo (complemento do dono em 20/12/2026).

## 4. Regras e inteligência (22/12/2026)

| Item                                                                 | Situação                                                                        |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| Gol visível (bola na rede, comemoração antes da saída)               | funciona no motor (`posicoes-nas-paradas.test.ts`) e na tela (`aoVivo.test.ts`) |
| Escanteio e lateral cobrados de fora do campo                        | funciona                                                                        |
| Adversário fora da área no tiro de meta                              | funciona                                                                        |
| Distância em falta, escanteio e lateral                              | funciona                                                                        |
| Pênalti e saída de bola na regra                                     | funciona                                                                        |
| Comandos como preferência (com espaço, chuta)                        | funciona (`inteligencia.test.ts`)                                               |
| Desmarque, tabela e defensor acompanhando (crescem com os atributos) | funciona (`inteligencia.test.ts`)                                               |
| Estilos com vantagens e desvantagens reais, sem estilo apelão        | funciona (`estilos.test.ts`; tabela em `DECISOES.md`, 22/12/2026)               |

## 5. Partida viva (23/12/2026)

| Item                                                                              | Situação                                                                                              |
| --------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Goleiro reage, voa para o lado da bola, cai e levanta                             | funciona (`vida.test.ts`)                                                                             |
| Nível do goleiro e do finalizador pesa no resultado                               | funciona (`vida.test.ts`)                                                                             |
| Posição do goleiro e da barreira na falta                                         | funciona (`vida.test.ts`)                                                                             |
| Reposição que não vai para o adversário                                           | funciona (`goleiro.test.ts`, `vida.test.ts`)                                                          |
| Gestos no instante do toque e bola passando pelo pé, cabeça e mão                 | funciona na tela (`gestos25d.test.ts`)                                                                |
| Laterais por jogo                                                                 | poucos (perto de 2 por jogo): anotado para as sobras da 17q                                           |
| Voo do goleiro visto de lado e barreira que salta                                 | funciona (folhas 40 e 41; `vida.test.ts`, `folhas25d.test.ts`)                                        |
| Goleiro salta na bola alta e anda com a bola nas mãos                             | funciona na tela (folhas 42 e 43; `gestos25d.test.ts`)                                                |
| Falta: gesto de quem faz, queda no contato e trecho que começa nela               | funciona (`vida.test.ts`, `aoVivo.test.ts`)                                                           |
| Corpo 3D representa cada toque do motor no instante certo                         | funciona na tela (`interprete.test.ts`)                                                               |
| Bicicleta, voleio e peixinho com movimento e decisão próprios                     | falta (registrado em DECISOES, 24/12/2026)                                                            |
| Bola contínua na tela e queda com gravidade no domínio                            | funciona (`interprete.test.ts`)                                                                       |
| Tiro de meta com a área livre; ninguém dentro do gol; sem correr e frear no lugar | funciona (`regras.test.ts`)                                                                           |
| Motor com corpo: regras e cobranças do 11 contra 11                               | funciona fora do jogo (`jogo3d.test.ts`), etapa 1 de 6                                                |
| Motor com corpo: instruções, estilos, especiais e bola parada mudam o jogo        | funciona fora do jogo (`tatica3d.test.ts`), etapa 2 de 6                                              |
| Motor com corpo: equilíbrio entre os estilos                                      | falta (medição na etapa 5)                                                                            |
| Motor com corpo: passe chega em quem devia, domínio perto do pé                   | funciona fora do jogo (`passe3d.test.ts`)                                                             |
| Motor com corpo: bola parada com corte, todos em lugar legal e relógio parado     | funciona fora do jogo (`paradas3d.test.ts`)                                                           |
| Motor com corpo: replay de falta, gol, chute perigoso e impedimento               | funciona fora do jogo (`paradas3d.test.ts`, `replay3d.ts`)                                            |
| Motor com corpo: defesa sobe com o goleiro e marca na frente do gol               | parcial: atacante ainda solto na área em 34% dos momentos                                             |
| Motor com corpo: quantidade de faltas e pênaltis                                  | falta (etapa 5)                                                                                       |
| Motor com corpo: velocidade, arranque e cansaço por jogador                       | funciona fora do jogo (`atributos3d.test.ts`), etapa 3 de 6                                           |
| Motor com corpo: disputa pelo alto decidida pelos atributos                       | funciona fora do jogo (`atributos3d.test.ts`)                                                         |
| Motor com corpo: pênalti e escanteio com peso de batedor, goleiro e zaga          | funciona fora do jogo (`atributos3d.test.ts`)                                                         |
| Motor com corpo: bicicleta, voleio e peixinho                                     | funciona fora do jogo; a ordem individual ainda sem botão (etapa 6)                                   |
| Motor com corpo: rebote do chutão da defesa                                       | resolvido: volta como chute 0,5 vez por jogo                                                          |
| Motor com corpo: números, notas, trocas, lesões, prorrogação e pênaltis           | funciona fora do jogo (`oficial3d.test.ts`), etapa 4 de 6                                             |
| Motor com corpo: tela cheia, pausa nas decisões e pular a partida                 | funciona na página de teste (`regente.test.ts`)                                                       |
| Motor com corpo: quantidade de gols e de faltas                                   | parcial: 1,3 gol, 11 finalizações, 8 faltas e 3 escanteios em 8 minutos; impedimento ainda raro (0,2) |
| Motor com corpo: jogador com tudo no máximo sem erro de jogo                      | funciona fora do jogo (`maximo3d.test.ts`)                                                            |
| Motor com corpo: lateral cobrado sem virar do outro time                          | funciona fora do jogo (`paradas3d.test.ts`)                                                           |
| Motor com corpo: o time como bloco, mudando com a tática                          | funciona fora do jogo (`time3d.test.ts`)                                                              |
| Motor com corpo: companheiros que se oferecem no lateral                          | funciona fora do jogo (`time3d.test.ts`)                                                              |
| Motor com corpo: opção segura de passe e tempo com a bola                         | parcial: melhorou, mas ainda abaixo da meta (docs/ESTUDO-MOTORES.md)                                  |
| Motor com corpo: finalização e reflexo decidem o cara a cara                      | funciona fora do jogo (`time3d.test.ts`)                                                              |
| Motor com corpo: goleiro ganha a bola alta na pequena área                        | funciona fora do jogo (`maximo3d.test.ts`)                                                            |
| Motor com corpo: a zaga joga em linha                                             | funciona fora do jogo (`time3d.test.ts`)                                                              |
| Motor com corpo: time no máximo goleia o de 50                                    | funciona fora do jogo (`maximo3d.test.ts`)                                                            |
| Motor com corpo: câmera do escanteio acompanha a bola                             | funciona fora do jogo (`escanteio3d.test.ts`)                                                         |
| Motor com corpo: atacante na área tem marcador perto                              | parcial: 33% ainda soltos (`time3d.test.ts`)                                                          |
| Motor com corpo: toda falta tem contato                                           | funciona fora do jogo (`time3d.test.ts`)                                                              |
| Motor com corpo: árbitro e assistentes em campo, sem mudar o jogo                 | funciona fora do jogo (`trio3d.test.ts`)                                                              |
| Motor com corpo: cenas de entrada, intervalo e fim                                | funciona fora do jogo (`cenas3d.test.ts`)                                                             |
| Motor com corpo: disputa de pênaltis na tela                                      | funciona fora do jogo (`disputa3d.test.ts`)                                                           |
| Motor com corpo: jogadas acrobáticas no jogo real                                 | funciona fora do jogo (`efeito3d.test.ts`)                                                            |
| Motor com corpo: nome em cima de quem tem a bola                                  | funciona fora do jogo (`regente.test.ts`)                                                             |
| Motor com corpo: impedimento pela parte do corpo e linhas no replay               | funciona fora do jogo (`impedimento3d.test.ts`, `replay3d.test.ts`)                                   |
| Motor com corpo: times compactos como nos jogos estudados                         | funciona fora do jogo (`impedimento3d.test.ts`)                                                       |
| Motor com corpo: caminhada, espera das cobranças e espaço entre companheiros      | funciona fora do jogo (`passo3d.test.ts`)                                                             |
| Motor com corpo: bola parada, bandeirinha, juiz, domínio, comemoração e altura    | funciona fora do jogo (`jogadas3d.test.ts`)                                                           |
