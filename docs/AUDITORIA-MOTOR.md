# Auditoria do motor em tempo real

Regra do dono (20/12/2026): primeiro fazer **tudo** funcionar no motor novo (atributos, especialidades, funções, instruções individuais e de equipe, táticas especiais, bola parada, personalidade, comandos), cada item com um teste que prove o efeito; **só depois** medir e ajustar. Sem isso, o ajuste se desfaz quando o resto passa a funcionar, e o jogo perde o que mais importa: o jogador que desequilibra, o técnico que muda o jogo com a tática, o mercado que corre atrás de quem decide.

Levantamento feito no código (`packages/engine/src/tempo-real`) em 20/12/2026, comparado com o motor de lances (`partida/motor.ts`), que já fazia quase tudo.

Legenda: **funciona** (com teste que prova), **parcial** (usado, falta prova ou parte), **falta** (o motor novo ignora).

## 1. Tática

| Item                                                                                                                                 | Situação           | O que fazer                                                                                                                                                                                   |
| ------------------------------------------------------------------------------------------------------------------------------------ | ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Instruções de equipe (14)                                                                                                            | funciona (parte 5) | `instrucoes.test.ts`. Falta o bote mudar a frequência, a falta e o cartão como no perfil (`boteFrequencia`, `boteFalta`, `boteCartao`) e a pressão mudar o quanto o marcador cola (`colado`). |
| Táticas especiais com a bola (7): toque curto, bola nas costas, pivô, laterais por dentro, ultrapassagem, inversão, cruzar cedo      | funciona (parte 6) | `especiais.test.ts`.                                                                                                                                                                          |
| Táticas especiais sem a bola (6): impedimento, marcar o craque, pressionar o goleiro, três na frente, falta tática, dobra nas pontas | funciona (parte 6) | `especiais.test.ts`.                                                                                                                                                                          |
| Formação sem a bola (ataca num desenho, defende em outro)                                                                            | funciona (parte 6) | `especiais.test.ts`; cansa 10% a mais.                                                                                                                                                        |
| Bola parada: batida do escanteio (fechada, aberta, curta, 1º pau, 2º pau)                                                            | funciona (parte 6) | `especiais.test.ts`.                                                                                                                                                                          |
| Bola parada: quantos vão para a área (3 a 6)                                                                                         | funciona (parte 6) |                                                                                                                                                                                               |
| Bola parada: marcação no escanteio contra (zona, mista, individual)                                                                  | funciona (parte 6) |                                                                                                                                                                                               |
| Bola parada: quantos ficam na frente (0 a 2)                                                                                         | funciona (parte 6) |                                                                                                                                                                                               |
| Bola parada: falta pelo lado (cruzar ou rolar)                                                                                       | funciona (parte 6) |                                                                                                                                                                                               |
| Cobradores escolhidos pelo técnico                                                                                                   | parcial            | Usados na escolha do cobrador; falta teste.                                                                                                                                                   |

## 2. Jogador

| Item                                                                                       | Situação | O que fazer                                                                                                                                                                    |
| ------------------------------------------------------------------------------------------ | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Sub-atributos de linha (28)                                                                | parcial  | Quase todos usados. Falta o **voleio** (bola alta chutada de primeira). Cada um precisa de teste: mais atributo dá resultado melhor naquela ação.                              |
| Sub-atributos de goleiro (7)                                                               | parcial  | Falta a **reposição** (o goleiro que repõe bem acerta mais e mais longe).                                                                                                      |
| Notas de cobrança (cobrança de falta, batida de pênalti)                                   | falta    | O motor novo usa outros atributos; a nota cravada na ficha é ignorada.                                                                                                         |
| Frieza (personalidade)                                                                     | falta    | No motor de lances pesa na finalização na cara do gol e no pênalti.                                                                                                            |
| Especialidades (31)                                                                        | parcial  | Todas ligadas a um efeito no código; falta teste de cada uma provando o efeito (com e sem a especialidade).                                                                    |
| Personalidade em campo (ousadia, egoísmo, disciplina, arrisca, inquieto, leitura da linha) | parcial  | Usadas; parte já testada (`personalidade.test.ts`).                                                                                                                            |
| Função (comportamento): passe, condução, alvo no cruzamento, desgaste                      | falta    | O motor novo ignora quatro campos da função (o armador não prefere o passe, o ponta não conduz mais, o centroavante não é mais procurado no cruzamento, o ala não cansa mais). |
| Instruções individuais (8)                                                                 | parcial  | Usadas; parte testada (`comando.test.ts`).                                                                                                                                     |
| Jogar machucado                                                                            | falta    | No motor de lances o machucado rende 60%; no novo, rende 100%.                                                                                                                 |
| Condição física, humor, moral, dia do jogador, confiança                                   | funciona | Testados nas etapas anteriores.                                                                                                                                                |

## 3. Comandos ao vivo

| Item                                                                                                                               | Situação                                                          |
| ---------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Substituições, troca de formação, vagas e funções, instruções, individuais, planos, grito, marcação individual, trocas automáticas | funciona (parte 1 e extra, `oficial.test.ts` e `comando.test.ts`) |

## Ordem do trabalho

1. **Parte 6:** táticas especiais (13), bola parada (5) e formação sem a bola.
2. **Parte 7:** o que falta do jogador: voleio, reposição, notas de cobrança, frieza, os quatro campos da função, jogar machucado, e o bote e a pressão completos.
3. **Parte 8:** um teste para cada sub-atributo e cada especialidade (com e sem, mais e menos), corrigindo o que não fizer efeito. É aqui que se prova o fator desequilíbrio: o jogador muito melhor numa coisa decide nela.
4. **Depois:** decidir com o dono se cabe algum ajuste. Não é etapa obrigatória: o jogo é mais arcade de propósito, e o ajuste não pode barrar nem diminuir o que já foi definido como certo (complemento do dono em 20/12/2026).
