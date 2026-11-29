# Checklist de paridade com o Brasfoot

Etapa 16a (28/11/2026). Cada item de [PESQUISA.md](PESQUISA.md) conferido contra o NewBras:

- ✅ tem igual ou melhor
- 🔁 trocado por uma ideia melhor (decisão registrada em [DECISOES.md](DECISOES.md))
- ⏳ fica para depois, com o motivo

## Telas e atalhos

| Brasfoot                                 | NewBras                                                                        |     |
| ---------------------------------------- | ------------------------------------------------------------------------------ | --- |
| F2 salva o jogo                          | F2 salva na hora; a carreira também se salva sozinha                           | ✅  |
| F3 opções                                | F3 abre as Opções por cima da carreira; no menu, a tela Opções                 | ✅  |
| F4 jogos do time, F9 amistosos           | F4 e F9 levam à aba Jogos (agenda, amistosos e excursões)                      | ✅  |
| F5 tabela de classificação, Ctrl+T jogos | F5 leva a Competições (tabelas, chaves, artilharia); Ctrl+T ao Calendário      | ✅  |
| F6 estádio, Ctrl+F finanças              | F6 e Ctrl+F levam a Finanças (estádio, ingressos, sócios, obras)               | ✅  |
| F7 notícias (e-mails)                    | F7 leva ao Início (notícias, conversas e quadro da diretoria); avisos nas abas | ✅  |
| F8 ver todos os times                    | F8 leva ao Mercado (procura de jogadores e clubes do mundo)                    | ✅  |
| Enter ou Espaço na partida               | Espaço ou Enter pausam para substituições e tática                             | ✅  |
| F1 a F5 velocidade na partida            | F1 lenta, F2 normal, F3 rápida                                                 | ✅  |
| Enter confirma, Esc cancela              | Esc fecha janelas e telas; ? mostra a lista de atalhos                         | ✅  |
| Tela inicial com o editor                | Menu com Novo jogo, Carregar, Amistoso, Editor de equipes e Opções             | ✅  |

## Novo jogo

| Brasfoot                                      | NewBras                                                                                  |     |
| --------------------------------------------- | ---------------------------------------------------------------------------------------- | --- |
| Liga brasileira, internacional, personalizada | Futebol mundial com as ligas reais de cada país, todas jogando ao mesmo tempo            | 🔁  |
| 4 divisões de 10 ou de 20 times               | As divisões e fórmulas reais de cada país (pontos corridos, Apertura e Clausura, grupos) | 🔁  |
| Vários técnicos humanos no mesmo jogo         | Um técnico por carreira                                                                  | ⏳  |

**Vários técnicos humanos:** o mundo inteiro roda numa carreira, com agenda, conversas, finanças e avanço do calendário de um técnico só. Vários humanos pedem turnos, telas por técnico e salvar tudo junto. Proposta: fazer depois do lançamento (v1.1), como "hot seat", se o dono quiser. Decisão pendente do dono.

## Jogadores

| Brasfoot                                                                           | NewBras                                                                                        |     |
| ---------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | --- |
| 5 posições, lado nos laterais                                                      | Posições de campo (GOL, LD, ZAG, VOL, MC, MEI, PD, CA...), funções e lado                      | ✅  |
| Força de 1 a 100                                                                   | Força de 1 a 99 vinda dos atributos, com teto e potencial                                      | ✅  |
| 2 características principais                                                       | Atributos completos e as características que se destacam                                       | ✅  |
| Estrela                                                                            | Estrela, com peso no salário, no mercado e no renascimento                                     | ✅  |
| Nota de meia a 10 estrelas                                                         | Nota de 0 a 10 por jogo, ao vivo e no resumo                                                   | ✅  |
| Evolução por idade, declínio aos 32                                                | Evolução diária pela idade, potencial, minutos e treino; declínio pela idade                   | ✅  |
| Moral: falta de jogos, esforço, salário, brigas, atacante sem gol, pênalti perdido | Moral e humor com todos esses motivos; conversas de minutos, cansaço, aumento, posição e briga | ✅  |

## Escalação e tática

| Brasfoot                                       | NewBras                                                                                  |     |
| ---------------------------------------------- | ---------------------------------------------------------------------------------------- | --- |
| Arrastar para as camisas, titular e reserva    | Arrastar no campo, no banco e entre os de fora; cartão flutuante ao clicar               | ✅  |
| Nome em amarelo fora de posição                | Nota da vaga colorida (verde, amarelo, laranja, vermelho)                                | ✅  |
| Suspensos, lesionados e sem contrato não jogam | Bloqueio antes do jogo, com aviso; convocados também                                     | ✅  |
| Formações como sugestão                        | Formações prontas e posição livre em campo; formações guardadas                          | ✅  |
| Estilo, concentrar ataques, marcação           | Estilo, ataques (meio ou lados), marcação e postura                                      | ✅  |
| (não tinha)                                    | Capitão e cobradores de pênalti, falta e escanteio; banco pelo regulamento da competição | ✅  |

## Partida

| Brasfoot                                      | NewBras                                                             |     |
| --------------------------------------------- | ------------------------------------------------------------------- | --- |
| Todos os jogos da rodada com linha de minutos | Plantão de gols com os outros jogos do dia ao lado da partida       | ✅  |
| Substituições com o jogo pausado              | Pausa, substituições, tática e decisão na hora em lesão e expulsão  | ✅  |
| Motor por sorteio de lances                   | Motor espacial com os 22 em campo, calibrado (`docs/CALIBRACAO.md`) | 🔁  |

## Contratos e mercado

| Brasfoot                                 | NewBras                                                                     |     |
| ---------------------------------------- | --------------------------------------------------------------------------- | --- |
| Contratos de 6 meses, 1 ou 2 anos        | Renovação de 6 meses a 3 anos (veteranos, mais curta)                       | ✅  |
| Salário amarelo e vermelho no fim        | Avisos 6 meses e 1 mês antes; pré-contrato na reta final                    | ✅  |
| Venda com multa, empréstimos             | Venda, multa rescisória, empréstimos com parte do salário                   | ✅  |
| Renovação ligada ao passe                | Renovação negociada; recusada, o jogador vai para leilão ou sai de graça    | ✅  |
| Leilões e travas da CPU                  | Leilões, travas por caixa, elenco e posição; mercado aquecido entre as CPUs | ✅  |
| Propostas, contraproposta, atleta recusa | Propostas, contrapropostas, sondagens e recusa do jogador                   | ✅  |

## Finanças e estádio

| Brasfoot                                | NewBras                                                                          |     |
| --------------------------------------- | -------------------------------------------------------------------------------- | --- |
| Venda, ingressos, patrocínio, amistosos | TV, patrocínio, comercial, bilheteria, sócios, amistosos, excursões e premiações | ✅  |
| Renda do mandante, dividida em copa     | Renda do mandante; nas copas nacionais, metade para cada clube (etapa 16a)       | ✅  |
| Salários após os jogos                  | Folha mensal, salários atrasados e crise                                         | 🔁  |
| Ingresso sugerido, ampliação            | Preço justo por setor, travas contra abuso, obras e arena nova                   | ✅  |

## Aposentadoria e juniores

| Brasfoot                               | NewBras                                                                     |     |
| -------------------------------------- | --------------------------------------------------------------------------- | --- |
| Aposentadoria aos 32+, entra um júnior | Aposentadoria pela idade e força; base com olheiros, relatórios e promoções | ✅  |
| Veterano muito velho pode morrer       | Renascimento de lendas                                                      | 🔁  |

## Competições

| Brasfoot                          | NewBras                                                                       |     |
| --------------------------------- | ----------------------------------------------------------------------------- | --- |
| Liga nacional                     | As ligas reais de 200+ países, com acesso e rebaixamento                      | ✅  |
| Estaduais                         | Estaduais com as fórmulas de 2026                                             | ✅  |
| Copa nacional                     | Copas nacionais com as fórmulas reais                                         | ✅  |
| Libertadores, Sul-Americana       | Todas as continentais, com vagas pelas ligas                                  | ✅  |
| Recopa, Mundial de Clubes         | Recopa, Intercontinental e Mundial de Clubes de 32                            | ✅  |
| Copa do Mundo, Copa América, Euro | Eliminatórias, Copa de 48, continentais e Nations League; convites ao técnico | ✅  |
| Amistosos                         | Amistosos de pré-temporada, excursões e amistosos das seleções                | ✅  |

## Carreira do técnico

| Brasfoot                            | NewBras                                                                 |     |
| ----------------------------------- | ----------------------------------------------------------------------- | --- |
| Confiança da diretoria e da torcida | Confiança da diretoria, metas, cobranças, ultimato e torcida de 0 a 100 | ✅  |
| Demissão com confiança baixa        | Demissão, convites e central de empregos                                | ✅  |
| Reputação de Municipal a Mundial    | Reputação 0 a 100 nas mesmas faixas, mais Lenda                         | ✅  |
| Propostas de clubes                 | Convites de clubes e de seleções pela reputação                         | ✅  |

## Rankings e prêmios

| Brasfoot                     | NewBras                                                                                    |     |
| ---------------------------- | ------------------------------------------------------------------------------------------ | --- |
| Ranking de técnicos          | Ranking mundial e por país de técnicos (reputação)                                         | ✅  |
| Ranking de times por títulos | Ranking de clubes das últimas 5 temporadas, com peso da liga                               | ✅  |
| Bola de Prata e Bola de Ouro | Bola de Ouro, Bola de Prata, artilheiro, revelação e técnico em cada liga; melhor do mundo | ✅  |

## Editor de equipes

| Brasfoot                                    | NewBras                                                          |     |
| ------------------------------------------- | ---------------------------------------------------------------- | --- |
| Lista, procurar, adicionar, editar, deletar | Editor com busca por time e jogador, ficha do clube e do jogador | ✅  |
| Transferir jogador                          | Transferência entre clubes no editor                             | ✅  |
| Validação do time                           | Validação com aviso                                              | ✅  |
| Escudo PNG e até 3 camisas                  | Escudos gerados nas cores do clube e até 3 camisas desenhadas    | ✅  |
| Banco binário                               | Banco em texto aberto, com patches                               | 🔁  |

## O que falta na Fase 16

- 16b: sons da partida e animações nos momentos importantes.
- 16c: revisão completa do visual.
- 16d: tutorial.
- 16e: traduções para os 14 idiomas e interface da direita para a esquerda no árabe.
- 16f: desempenho, ajuste fino da tática e testes de ponta a ponta (Marco C).
