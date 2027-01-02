# Decisões do projeto

| Data       | Decisão                 | Escolha                                                                                                                                                                                                                                              | Consequência                                                                                                                                                                                                                                                                                                                        |
| ---------- | ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 23/11/2026 | Plataforma              | Web primeiro (React + TypeScript, PWA offline)                                                                                                                                                                                                       | Android (Capacitor) e PC (Tauri) na Fase 18                                                                                                                                                                                                                                                                                         |
| 23/11/2026 | Motor de partida        | Espacial desde a Fase 5: 22 jogadores e bola                                                                                                                                                                                                         | O modo clássico (linha de minutos) lê o mesmo registro de eventos do mini-campo                                                                                                                                                                                                                                                     |
| 23/11/2026 | Nomes                   | Clubes e jogadores reais                                                                                                                                                                                                                             | Escudos e camisas desenhados pelo jogo nas cores do clube, sem logotipos oficiais; banco num pacote de dados separado, trocável por um fictício                                                                                                                                                                                     |
| 23/11/2026 | Morte de veteranos      | Trocada pelo renascimento de lendas                                                                                                                                                                                                                  | Força 80+ ou estrela renasce com 16 a 18 anos na base de um clube aleatório, mesmo nome e características, atributos reduzidos na mesma proporção e potencial igual à força do auge                                                                                                                                                 |
| 23/11/2026 | Mercado                 | Mercado aquecido                                                                                                                                                                                                                                     | Todo clube da CPU diagnostica o elenco, define objetivo e orçamento e negocia com outros clubes                                                                                                                                                                                                                                     |
| 23/11/2026 | Transferências          | Janelas reais por país                                                                                                                                                                                                                               | Fora da janela, só jogadores livres; compras, vendas e empréstimos só com a janela do comprador aberta; pré-contrato nos últimos 6 meses                                                                                                                                                                                            |
| 23/11/2026 | Abrangência             | Futebol mundial por níveis                                                                                                                                                                                                                           | Nível 1: Brasil, Inglaterra, Espanha, Itália, Alemanha, França com várias divisões e todas as copas. Nível 2: cerca de 20 países com 1ª e 2ª divisão e copa. Nível 3: 1ª divisão dos demais países das copas continentais. Todas as seleções da FIFA                                                                                |
| 23/11/2026 | Jogadores               | Banco híbrido                                                                                                                                                                                                                                        | Reais nas primeiras divisões principais (atualizados até meados de 2026); gerados com nomes da nacionalidade no resto; planilha e editor para corrigir                                                                                                                                                                              |
| 23/11/2026 | Venda de craques        | Jogo duro                                                                                                                                                                                                                                            | Clubes classificam jogadores (intocável, peça-chave, negociável, dispensável), cobram muito acima do valor pelos raros, renovam e se reforçam para segurá-los; multa rescisória obriga a venda                                                                                                                                      |
| 23/11/2026 | Seleções                | Clube e seleção ao mesmo tempo                                                                                                                                                                                                                       | Convites pela reputação e pelos resultados; convocação em datas FIFA e torneios                                                                                                                                                                                                                                                     |
| 23/11/2026 | Estádios                | Base do Brasfoot + 4 melhorias                                                                                                                                                                                                                       | Obras com prazo e capacidade reduzida; público realista; setores e sócio-torcedor; manutenção, gramado e exigências por competição com aluguel de estádio; arena nova com financiamento, naming rights e eventos                                                                                                                    |
| 23/11/2026 | Ligas de veteranos      | MLS e Saudi Pro League completas e reais                                                                                                                                                                                                             | Todos os elencos reais (fonte FotMob, nov/2026); lendas em declínio com força atual baixa e força do auge guardada para o renascimento                                                                                                                                                                                              |
| 23/11/2026 | Ícones                  | 22 ídolos aposentados recomeçam na base                                                                                                                                                                                                              | Gareth Bale, Zidane, Ronaldo, Ronaldinho e outros nascem com 15 ou 16 anos na base de um clube sorteado pela semente, com potencial igual ao auge real                                                                                                                                                                              |
| 23/11/2026 | Categoria de base       | Base no estilo do FC (o Brasfoot só tinha o júnior que substitui o aposentado)                                                                                                                                                                       | Olheiros com nível mandados a países ou regiões, relatórios com faixa de potencial, elenco de base por clube, investimento em estrutura, promoção a partir dos 16 anos; a CPU também revela jogadores                                                                                                                               |
| 25/11/2026 | Posições e funções      | 13 posições de campo e 24 funções, com nota do jogador em cada uma (exceção à paridade, pedida pelo dono)                                                                                                                                            | O cadastro segue com as 5 posições do Brasfoot; em campo, o lugar da vaga vira posição e o técnico escolhe a função; a nota muda na hora no editor e o motor joga conforme a função                                                                                                                                                 |
| 25/11/2026 | Rumo do projeto         | O Brasfoot é referência, não teto: o NewBras é uma evolução, com ideias de PES e FIFA/FC                                                                                                                                                             | A paridade guia a ordem das fases, mas cada sistema pode ir além do original; o visual ganha uma revisão completa na Fase 16 (moderno e limpo, sem efeitos 3D exagerados, mais rico que o Brasfoot)                                                                                                                                 |
| 25/11/2026 | Lançamento              | Venda na Steam e depois Android e iPhone, só offline. Faixa de preço registrada em 26/11/2026: US$ 2,99 a US$ 4,99 de preço base, com o preço regional da Steam (barato no Brasil); o valor exato é decidido no fim, vendo o quanto o jogo ficou bom | Pendentes do dono: banco fictício ou real na versão vendida (licenças) e idiomas. Ideias e itens de lançamento em `docs/IDEIAS.md`. Por que não US$ 0,99: a Steam limita o desconto a 50% nesse preço (até 75% a US$ 1,99 e 90% a US$ 4,99), sobra pouco por venda depois dos 30% da Steam, e o preço passa a imagem de jogo barato |
| 25/11/2026 | Simulação do mundo      | Motor completo no jogo do técnico; simulação rápida calibrada em todos os outros jogos do mundo                                                                                                                                                      | O mundo tem 3.711 clubes: com o motor espacial em todos os jogos, uma temporada levaria mais de meia hora. A simulação rápida usa as mesmas forças e é calibrada contra o motor                                                                                                                                                     |
| 25/11/2026 | Idiomas                 | Português (Brasil), inglês, espanhol, francês, alemão, italiano, holandês, polonês, turco, russo, árabe, chinês simplificado, japonês, coreano e indonésio no lançamento (decisão do dono em 26/11/2026)                                             | Os mercados que mais jogam futebol no PC (Steam, EA FC, Football Manager). Textos fora do código desde a etapa 10c; traduções na Fase 16, quando a interface parar de mudar. O árabe precisa da interface da direita para a esquerda                                                                                                |
| 25/11/2026 | Nomes na versão vendida | Decidir no fim do projeto, sem correr riscos                                                                                                                                                                                                         | Pesquisa inicial em `docs/IDEIAS.md`: trocar letras ("Meci") não basta, e licenças completas custam muito para um jogo de preço simbólico; a direção mais provável é um mundo fictício próprio                                                                                                                                      |
| 25/11/2026 | Ideias aprovadas        | Todas as de `docs/IDEIAS.md`, com destaque para as conquistas da Steam e o modo Jornada                                                                                                                                                              | Cada uma entra na fase indicada lá                                                                                                                                                                                                                                                                                                  |

## Exceções à regra "paridade antes de inovação"

O NewBras recria o Brasfoot antes de inovar. Estas exceções foram aprovadas e entram já na cópia:

1. Motor espacial com mini-campo.
2. Mercado aquecido entre clubes da CPU.
3. Janelas de transferência reais (o Brasfoot permitia comprar a qualquer momento).
4. Renascimento de lendas no lugar da morte de veteranos.
5. Futebol mundial completo, com todas as competições reais.
6. Categoria de base com olheiros, no estilo do FC.
7. Ícones aposentados recomeçando na base.
8. Atributos dos jogadores por trás da força e das características.
9. Humor do jogador visível na escalação e barra de condição física.

## Curva de evolução por idade

Implementada em `packages/engine/src/evolucao.ts` como fração do potencial:

| Idade        | Fração do potencial                                         |
| ------------ | ----------------------------------------------------------- |
| 16 ou menos  | 55%                                                         |
| 17 a 23      | sobe de 55% a 88%                                           |
| 24 a 27      | sobe de 88% a 100%                                          |
| 28 a 31      | 100% (auge)                                                 |
| 32 em diante | cai cada vez mais rápido (98,5%, 95,5%, 91%, 85%, 77,5%...) |

Goleiros seguem a mesma curva com 2 anos de atraso.

## Regras definidas pelo NewBras (o Brasfoot não documenta)

| Tema                   | Regra                                                                   |
| ---------------------- | ----------------------------------------------------------------------- |
| Cartões                | 3 amarelos suspendem 1 jogo; vermelho suspende pelo menos 1             |
| Lesões                 | Duração sorteada por gravidade; detalhada na Fase 12                    |
| Formatos de competição | Os reais, conferidos na fonte oficial durante a fase de cada competição |

## Força dos jogadores reais

Para elencos reais sem ajuste à mão, a força vem do valor de mercado e da idade:

- força pelo valor = 54 + 12 × log10(valor em mil euros ÷ 100) (€53 mi ≈ 87; €2 mi ≈ 70; €300 mil ≈ 60);
- até 22 anos, o valor reflete o potencial: a força cai 2,5 por ano abaixo de 23 e o potencial sobe 1,5 por ano;
- a partir dos 29, o valor cai mais rápido que a força: soma 1,3 por ano acima de 28 (no máximo 12);
- sem valor na fonte, a força parte do nível do clube.

Lendas e craques têm força atual e força do auge ajustadas à mão (`packages/banco/src/reais/notaveis.ts`).

## Atributos dos jogadores (etapa 4b, aprovada em 25/11/2026)

O Brasfoot mostra só força e 2 características. O NewBras guarda atributos para o motor espacial poder diferenciar quem é rápido, quem chuta de longe, quem cansa. Na tela, a força e as características continuam como no Brasfoot.

| Grupo   | Atributos (1 a 100)                                                                                                                               |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Linha   | Velocidade, Resistência, Força física (novo), Finalização, Chute de longe (novo), Cabeceio, Drible, Passe, Cruzamento, Armação, Desarme, Marcação |
| Goleiro | Reflexo, Colocação, Saída do gol, Defesa de pênalti, Reposição (novo)                                                                             |

- A força é a média ponderada dos atributos com pesos por posição (`packages/data/src/atributos.ts`). Mudar de posição muda a força: um zagueiro escalado de atacante rende menos.
- As características são o atributo mais alto e, se estiver a até 8 pontos dele, o segundo. Só uma característica marca jogador limitado, como no Brasfoot (cerca de 12% do banco).
- Sem atributos na fonte, o perfil é gerado pela semente do id: os atributos que pesam na posição ficam em volta da força, os outros abaixo, as características acima de todos. O perfil é montado numa força de no máximo 92 e escalado para a de hoje, para os destaques caberem acima do resto.
- Craques e ícones têm destaques à mão na escala do auge (velocidade 99 do Bale, chute de longe 97 do Roberto Carlos, drible 99 do Messi). Lendas renascidas mantêm o perfil.
- No editor, mexer num atributo recalcula força e características; mexer na força escala todos os atributos na mesma proporção. Nas planilhas, cada atributo tem sua coluna.
- Evolução (Fase 12): atributos físicos (velocidade, resistência, força física) chegam ao auge por volta dos 25 a 28 anos e caem primeiro; técnicos e mentais caem mais tarde.

## Teto de força: CR7 99, Messi 97 (25/11/2026)

- Só o Cristiano Ronaldo chega a 99 (no auge): é o jogador mais completo da história, com quase todos os atributos no máximo, inclusive cabeceio e força física.
- Messi é o segundo, com 97: gênio com a bola (drible 100, finalização, passe e chute de longe 99), mas sem a altura, o cabeceio e o corpo do CR7 (cabeceio 86 e força física 87 no auge).
- Nenhum outro jogador passa de 97 em força, potencial ou força do auge (`FORCA_TETO` e `FORCA_RECORDE` em `packages/data/src/football.ts`). Vale para o banco, para os gerados e, na Fase 12, para a evolução e os renascidos.
- Os perfis dos dois no auge são feitos à mão (`atributosAuge` em `notaveis.ts`) e a força de hoje segue a idade (CR7 com 41 anos, Messi com 39).
- Para o atacante, cabeceio e passe pesam 1 e força física 0,5 na força: cabeceio fraco puxa a força para baixo, mas não impede um craque de técnica.

## Potencial, craques novos e tamanho dos elencos (25/11/2026)

**Potencial é o teto da carreira e não baixa.** Serve para comparar até onde o jogador chegou e quanto ele já caiu. Veterano guarda o auge: Neymar tem força 80 hoje e potencial 95.

- Lendas vivas têm o auge à mão em `notaveis.ts` (Neymar, Modrić, De Bruyne, Salah, Van Dijk, Kane, Neuer, Thiago Silva, Hulk, Di María, Kanté e outros), com posição, nascimento e destaques. Ajuste à mão só vale se a idade da fonte bater (±2 anos), para homônimos não herdarem dados.
- Sem ajuste à mão, o auge de quem passou dos 28 vem da curva de idade: até 8 pontos acima da força de hoje e no máximo 92.
- Estrela: força do auge 85 ou mais, ou força de hoje 82 ou mais.

**Craques novos são raros.** O mundo já recebe as lendas que renascem.

| Origem                | Regra                                                                                         |
| --------------------- | --------------------------------------------------------------------------------------------- |
| Jogador gerado        | Potencial acima de 86 cresce um terço do sorteio, até 92                                      |
| Fenômeno gerado       | 1 em 20.000, só com até 20 anos, potencial de 93 a 97 (nenhum no mundo inicial)               |
| Promessa real (fonte) | Acima de 90 cresce pela metade, até 95; joias de verdade (Yamal 96, Mbappé, Haaland 95) à mão |
| Todos, menos o CR7    | Nunca acima de 97                                                                             |

**Elenco profissional: no máximo 30 por clube** (`ELENCO_MAXIMO`), como a lista A da CBF a partir de 2027; as ligas europeias inscrevem 25 mais os jovens. A base fica fora da conta, numa aba própria, com até 15 jogadores.

- Onde a fonte trazia mais de 30 (Vasco com 54, Chapecoense com 58), o clube fica com os melhores, garantindo 3 goleiros, 4 laterais, 5 zagueiros, 6 meias e 4 atacantes.
- Quem sobra com até 20 anos vai para a base do próprio clube; o resto vai para um clube do mesmo país com vaga (até 28 no elenco), do nível mais perto da força do jogador. O clube que cede não perde força e ninguém é inventado.
- A validação do banco avisa quando um clube passa de 30 profissionais.

## Motor de partida: como o núcleo funciona (Fase 5, 25/11/2026)

- **Relógio:** a partida anda de segundo em segundo, com acréscimos pelos gols, trocas, cartões e lesões do período. Prorrogação (2 × 15) e disputa de pênaltis existem para o mata-mata.
- **Movimento:** cada jogador tem uma vaga da formação (9 formações) que se desloca com a bola e com a fase do jogo; sem a bola, o time recua, fecha o lado da bola e marca o adversário mais perto, entre ele e o gol; os 1 ou 2 mais próximos pressionam (2 com marcação pesada). Velocidade e condição física decidem quanto cada um corre.
- **Decisão:** quem tem a bola escolhe entre passar, conduzir, driblar, cruzar e chutar, pela posição e pelos atributos (chute de longe só pesa de fora da área, cruzamento só pelas pontas no terço final). O passe pesa o avanço contra o risco de interceptação.
- **Disputas:** cada ação enfrenta o adversário mais perto: drible contra desarme e velocidade, bote do marcador, cabeceio contra cabeceio e marcação, goleiro contra chute (reflexo, colocação, saída e defesa de pênalti). O chute tem probabilidade de gol (xG) pela distância, ângulo, pressão e habilidade.
- **Cansaço:** a condição cai com a distância corrida, mais em quem tem pouca resistência, e corta os atributos físicos (até 30%) e técnicos (até 10%). A CPU troca os cansados a partir dos 58 minutos; o humano troca quando quiser (até 5 trocas em 3 paradas). Lesionado sai na hora.
- **Saída:** registro de eventos (modo clássico), estatísticas por time e por jogador, notas de 0,5 a 10 e, para o jogo assistido, a posição dos 22 e da bola a cada segundo (mini-campo da Fase 7).
- **Números de referência** (200 jogos entre times de força 70, motor 0.7.0): 2,5 gols, 11 chutes e 4 no gol por time, 77% de passes certos, 21 faltas, 3,2 amarelos, 4 impedimentos, 32% de empates, 10 km por jogador. Um time 15 pontos mais forte vence mais de 60%. Cerca de 20 ms por partida. A linha de defesa recua menos do que avança e os atacantes esperam a bola na linha do penúltimo defensor (o centroavante arrisca e às vezes fica impedido).
- **Fica para a Fase 6:** mando de campo, humor, moral, dia iluminado, ajuste das táticas e a calibração com 10.000 jogos contra as metas.

## Formações e partida assistida (25/11/2026)

**Formações:** 27 prontas (do 4-4-2 ao WM e à pirâmide 2-3-5) e a **formação personalizada**: o técnico arrasta cada jogador para onde quiser no campo. A função da vaga vem do lugar (até 36 m do próprio gol é defesa, lateral se aberto e zagueiro se no meio; até 62 m é meio-campo; depois é ataque) e o motor usa esse desenho como referência de posicionamento na partida. Jogador fora da posição da vaga rende menos (nome em amarelo). As formações guardadas ficam no navegador por enquanto; a carreira guarda as suas na Fase 8.

**Partida assistida (Fase 7):** o jogo não é instantâneo. O técnico acompanha pelo mini-campo, pausa para trocar jogadores, mudar a formação e dar instruções, e pode pular para o fim se quiser.

| Velocidade | Duração real dos 90 minutos |
| ---------- | --------------------------- |
| Rápida     | cerca de 3 minutos          |
| Normal     | cerca de 5 minutos (padrão) |
| Lenta      | cerca de 10 minutos         |

Os lances de perigo andam mais devagar e o chute é mostrado como foi: a bola voa até a rede, a trave, a linha de fundo ou as mãos do goleiro e só então aparece o destaque ("GOL!"). A placa de acréscimo aparece nos lances e no placar ("+4 de acréscimo"); jogos de outros campos da rodada correm juntos no placar ao lado. Durante o jogo, abas trocam o painel de baixo entre lance a lance, estatísticas e notas parciais de cada jogador (com passes, fôlego e cartões, cores de verde a vermelho); a lista de troca mostra fôlego e nota de agora, para o técnico achar quem não está rendendo sem tirar os olhos do mini-campo.

**Régua relativa:** passe, chute, decisão e goleiro comparam o jogador com quem o marca e com o próprio nível, não com uma régua fixa. Assim um jogo entre dois times fortes tem números parecidos com o de dois times fracos (cerca de 2,6 a 2,9 gols de 55 a 85 de força), e a diferença de força entre os times é o que decide.

## Técnico da CPU e cartões (25/11/2026)

**A CPU lê o jogo.** A cada 5 minutos, e logo depois de gol ou expulsão, o técnico da CPU olha placar, minuto, diferença de força e número de jogadores em campo e escolhe uma postura:

| Situação (a partir dos 60 minutos) | O que a CPU faz                                                                   |
| ---------------------------------- | --------------------------------------------------------------------------------- |
| Empatando, sendo mais forte (70+)  | Vai para cima (4-4-2 no ataque)                                                   |
| Perdendo por 1                     | Adianta o time aos 65; tudo ou nada aos 82 (4-3-3, ataque total, marcação pesada) |
| Perdendo por 2                     | Se lança ao ataque para tentar a virada                                           |
| Perdendo por 3 ou mais             | Recua no contra-ataque para não tomar uma goleada maior                           |
| Ganhando por 1                     | Segura: contra-ataque aos 75, fecha a casinha aos 85 (4-5-1)                      |
| Ganhando por 2 ou mais             | Cadencia o jogo                                                                   |
| Com um a menos                     | Uma postura mais defensiva, salvo se estiver perdendo no fim                      |

Muda estilo, marcação e formação (cada um vai para a vaga onde rende mais) e, quando cabe, faz troca tática: atacante no lugar de zagueiro ou volante para buscar o gol, o contrário para segurar. Com dois ou mais amarelados, a marcação fica leve. Cada mudança aparece no lance a lance ("Palmeiras fecha a defesa para segurar a vantagem (4-5-1, contra-ataque)"). O time do humano nunca muda sozinho. Medição: quem está na frente aos 60 minutos e tem o técnico da CPU vence cerca de 80% das vezes; quem está atrás busca o empate com mais frequência do que sem ele.

**Expulsões existem:** vermelho direto e segundo amarelo, com o jogador saindo de campo e o time ficando com um a menos (goleiro expulso: entra o reserva ou um jogador da linha vai para o gol).

**Suspensões (Fases 9 e 12):** o motor já devolve os cartões de cada jogador por partida. A carreira vai guardar o acúmulo por competição: 3 amarelos = 1 jogo de suspensão (regra configurável por competição, como no Brasileirão e na Champions), vermelho = suspenso no jogo seguinte da mesma competição, zeragem dos amarelos onde o regulamento manda (por exemplo, antes das quartas). Suspenso fica indisponível na escalação daquela competição e livre nas outras.

**Passe em profundidade e o ferrolho:** contra linha alta, a bola no espaço atrás da defesa é a arma do contra-ataque; jogadores na frente do chute tiram ângulo e travam a bola. O equilíbrio fino entre estilos e formações (o 4-3-3 ainda rende demais e a linha de 5 se fecha atrás demais) fica para a calibração da Fase 6.

## Humor e condição física (desenho aprovado em 25/11/2026)

Estado da carreira salvo no jogo, não dado do banco. Implementação nas Fases 6 (humor no motor, feito) e 8 (escalação e sequências).

| Humor   | Chance base | Efeito no rendimento |
| ------- | ----------- | -------------------- |
| Ótimo   | 8%          | +5%                  |
| Bom     | 22%         | +2%                  |
| Normal  | 50%         | 0                    |
| Ruim    | 15%         | −10%                 |
| Péssimo | 5%          | −20%                 |

O dia ruim pesa mais que o dia bom ajuda (ajuste de 25/11/2026): quem está mal precisa ser poupado, e a boa fase não transforma um jogador mediano em craque.

- O humor dura alguns dias (sequências boas e ruins) e é puxado pela moral, pelo cansaço acumulado e pela adaptação de quem chegou ao clube. Aparece na escalação; o "dia iluminado" continua escondido.
- Condição física de 0 a 100%: cai durante o jogo conforme os minutos, a intensidade e a resistência; recupera a cada dia. Abaixo de certo ponto, corta os atributos físicos e aumenta o risco de lesão.
- A escalação avisa "melhor poupar" quando um titular está esgotado ou num dia ruim; a CPU usa a mesma regra para fazer rodízio.

## Realismo e calibração (Fase 6, 25/11/2026)

Forma do dia, sorteada no começo de cada partida pela semente (o mesmo jogo, o mesmo resultado):

| Fator            | Valor                                                | Visível?                            |
| ---------------- | ---------------------------------------------------- | ----------------------------------- |
| Humor do jogador | tabela acima; a carreira pode impor o humor (Fase 8) | sim: trocas, notas ao vivo e resumo |
| Dia iluminado    | 2% de chance por jogador, +10% no rendimento         | não                                 |
| Dia do time      | ±5% em média, no máximo ±10%                         | não                                 |
| Mando de campo   | +4,5% para o mandante; nada em campo neutro          | sim                                 |
| Moral do time    | até ±3% (moral de 0 a 100, 50 é neutro)              | sim, a partir da Fase 8             |
| Acomodação       | −4% para quem vence por 3 gols ou mais               | não                                 |

Gols espalhados pelo time (pedido de 25/11/2026: em goleadas o mesmo atacante fazia todos):

- Diagnóstico: 30% dos gols saíam de pênalti, todos batidos pelo melhor finalizador; 85% dos gols eram de atacantes; 9,4% dos jogos tinham hat-trick.
- Ajustes: menos pênaltis (falta na área bem mais rara), meias e pontas chegando à área no fim da jogada, passe para trás (cutback) e para o companheiro livre na área, chute de fora quando há espaço, marcação mais forte em quem já marcou e atributos secundários dos meias e laterais mais perto do principal.
- Resultado em 10.000 jogos: pênaltis em 13% dos gols, hat-trick em 3,1% dos jogos, atacantes com 77% dos gols.

Assistências: contadas no motor desde a Fase 5, agora aparecem no resumo (coluna "Assist.") e nas notas ao vivo (G/A). O ranking por campeonato (artilharia e assistências) entra com as competições (Fases 9 e 15).

Notas dos jogadores: com mais passes e desarmes por jogo, a média tinha subido para 7,2 e 3,7% dos titulares tiravam 10. Ajuste: desarme e interceptação valem menos, a nota parte de 5,9 e, acima de 7, cada ponto conta 75%. Agora a média é 6,6, 2,5% passam de 9 e o 10 fica para atuações raras (cerca de 0,6%), como hat-tricks.

Calibração: as metas ficam em `packages/engine/src/partida/calibracao.ts`; `pnpm calibrar` roda 10.000 jogos e grava `docs/CALIBRACAO.md`. A CI roda um lote de 600 jogos com folga nas faixas. Equilíbrio tático ainda imperfeito (num campo neutro, 4-2-3-1 tem saldo médio de +0,5 gol e 5-4-1 no contra-ataque, −0,5); ajuste fino fica para a Fase 16, com a paridade.

## Posições e funções (25/11/2026)

Pedido do dono: o atacante 90 não pode render 90 jogando de meia-armador, como no PES e no FIFA, e o técnico precisa escolher a função de cada jogador (o centroavante que joga de falso 9), vendo a nota mudar enquanto monta o time. Fica como exceção aprovada à paridade com o Brasfoot, que só tem goleiro, lateral, zagueiro, meia e atacante.

- **Cadastro:** continua com as 5 posições do Brasfoot. Os jogadores reais ganham também as posições de campo em que atuam (vindas da fonte: ponta-direita, centroavante, volante...), até 5, a primeira é a principal. Editáveis no editor e na planilha (coluna `posicoes_campo`).
- **Posições de campo (13):** GOL, ZAG, LD, LE, VOL, MC, MD, ME, MEI, PD, PE, SA, CA. A família vem da vaga (defesa, meio, ataque); o detalhe vem do lugar: meia central até 46 m é volante, até 56 m é meio-campista, depois meia-atacante; aberto é meia ou ponta; o atacante central antes de 66 m é segundo atacante.
- **Funções (24):** goleiro e goleiro-líbero; zagueiro, construtor e líbero; lateral, lateral defensivo e ala; volante e volante construtor; meio-campista, box-to-box e armador recuado; meia aberto e meia por dentro; meia-armador e meia-atacante; ponta e ponta invertido; segundo atacante; centroavante, pivô, falso 9 e atacante de velocidade. Cada uma tem pesos de atributos e um jeito de jogar no motor (avanço, largura, chegada na área, preferência por chute, passe, condução, cruzamento e lançamento, alvo de cruzamento e de lançamento, bote, cansaço).
- **Escolha:** na vaga dá para pedir as funções da posição dela e das vizinhas (no centroavante: segundo atacante; no volante: meio-campista ou zagueiro). Sem escolha, vale a automática: a função padrão da posição, a menos que outra renda mais de 2 pontos a mais.
- **Nota na vaga:** média dos atributos com os pesos da função, alinhada para a melhor função do jogador dar a força dele, vezes o encaixe. Encaixe: 1 nas posições em que ele atua; 0,96 numa posição da própria família que ele não faz; fora da família, a tabela antiga do motor (atacante de zagueiro 0,68, meia de atacante 0,90...); lateral do lado trocado 0,95; goleiro na linha ou jogador de linha no gol, cerca de 0,3 a 0,45. Exemplos do banco: Haaland 92 de centroavante, 78 de meia-atacante e 56 de zagueiro; Lamine Yamal 84 na ponta-direita e 81 na esquerda.
- **Motor:** o encaixe multiplica todos os atributos; o resto da diferença vem dos atributos que cada ação usa. A escalação automática da CPU escolhe pela nota na vaga.
- **Tela:** no editor de escalação (amistoso e durante a partida), cada jogador mostra a posição de campo e a nota (verde: rende o que vale; amarelo e laranja: rende menos; vermelho: improvisado). Clicar abre a vaga com as funções e a nota em cada uma, e quem pode jogar ali (trocar de vaga, escalar do banco ou substituir).
- **Calibração:** com as funções, as metas de 10.000 jogos continuam atendidas (`docs/CALIBRACAO.md`).

## Carreira: calendário, plantel, escalação e salvamento (Fase 8, 25/11/2026)

- **Começo:** a carreira começa na pré-temporada do país do clube, 21 dias antes do início da temporada seguinte à data de referência do banco (Europa em 11/07/2026, Brasil em 20/12/2026, para a temporada 2027). Três amistosos de pré-temporada já vêm marcados, contra clubes do mesmo país e de nível parecido.
- **Calendário:** dia a dia, com a temporada do país, as janelas de transferência e as datas FIFA marcadas no mês e virando notícia no dia em que começam e terminam. "Avançar um dia" e "Ir até o próximo jogo"; no dia de jogo, o calendário só anda depois da partida. Ligas e copas entram na Fase 9; por enquanto a agenda é de amistosos, que o técnico marca contra qualquer clube do mundo, em casa ou fora.
- **Condição física:** sai do jogo com o que o motor mediu e se recupera todo dia (de 4 a 22 pontos: mais com resistência alta, menos depois dos 30 anos). Abaixo de 70%, a escalação avisa "melhor poupar".
- **Humor:** muda um degrau de cada vez, com 15% de chance por dia (por isso vem em sequências), puxado pela moral do time, pelo cansaço e por ficar de fora (2 jogos seguidos sem jogar, para quem está entre os 16 melhores do elenco). Depois do jogo, nota 7,5 ou mais tende a melhorar o humor e nota 5,5 ou menos tende a piorar; vitória e derrota também puxam um pouco. Humor ruim ou péssimo entra no aviso de poupar.
- **Moral do time:** de 0 a 100, começa em 50; vitória +6, empate +1, derrota −6 e mais 3 em goleada (para cima ou para baixo); volta devagar para 50 com os dias. Vai para o motor (até ±3%).
- **Rodízio da CPU:** a escalação automática desconta cansaço e humor da nota na vaga, então a CPU poupa quem está esgotado ou num dia ruim.
- **Plantel:** tabela com idade, força, potencial, condição, humor, jogos, gols, assistências, média e contrato, ordenável por coluna; a ficha mostra os atributos e a nota em cada uma das 13 posições.
- **Escalação:** o editor da etapa 6b (campo com notas, funções, quem joga na vaga) mais as listas de titulares e reservas com condição, humor e o aviso de poupar, a tática, a escalação automática e as formações guardadas na carreira.
- **Salvamento:** a carreira se salva sozinha no navegador a cada mudança; F2 salva na hora. Dá para baixar como arquivo .json e abrir em outro aparelho. O salvamento guarda as edições do Editor de Equipes que valiam quando a carreira começou, para o mundo ser sempre o mesmo; se o banco oficial mudar depois, a carreira avisa e continua.
- **Vários técnicos humanos no mesmo jogo:** fica para depois (checklist de paridade da Fase 16); a Fase 8 tem um técnico.

## Competições na carreira (etapa 9a, 25/11/2026)

- **Motor de competições:** lê a descrição em dados de cada competição: grupos em pontos corridos (por sorteio, pela ordem da lista ou em "serpente" pela campanha), mata-mata em jogo único ou ida e volta (final única quando a competição pede), chaveamento por campanha (1º x 8º...), sorteio ou chave fixa, mando da melhor campanha, sorteado ou em campo neutro, folga para os melhores quando o número não fecha, times que entram direto numa fase pela colocação (playoff da Championship), desempates na ordem da competição (pontos, vitórias, saldo, gols pró, confronto direto, menos derrotas, sorteio estável).
- **Mata-mata no motor espacial:** o jogo de volta recebe o placar da ida; prorrogação e pênaltis só se o agregado empatar.
- **Classificação final:** a da primeira fase, reordenada pelas fases seguintes; fases de playoff (a partir de uma faixa que não começa no 1º) não reordenam: o líder segue campeão e o vencedor do playoff ganha a vaga extra de acesso.
- **Acesso e rebaixamento:** pelas posições da classificação final; o vencedor do playoff sobe; as divisões da temporada seguinte saem desses movimentos.
- **Datas:** cada competição espalha as rodadas entre o início e o fim dela, sem data FIFA e com pelo menos 2 dias entre rodadas. Primeiro os estaduais e regionais (janela curta), depois as ligas e as copas, e cada uma foge das datas das anteriores e dos dias vizinhos: nenhum clube brasileiro tem dois jogos no mesmo dia ou em dias seguidos. Por isso o Brasileirão começa depois dos estaduais.
- **Mundo inteiro:** as 268 competições nacionais e estaduais do banco rodam juntas, cada país na sua temporada. Ao começar a carreira, os jogos já marcados antes da data são simulados (as ligas europeias chegam com a tabela em dia). Quando a temporada de um país acaba, ficam o histórico (campeão, vice, artilheiro), os movimentos e a próxima temporada. Abrir o mundo leva cerca de 1,5 s; cada dia, cerca de 10 ms.
- **Simulação rápida:** gols por Poisson a partir da força dos times (melhor goleiro e os 10 melhores da linha), com o efeito da diferença de força saturando (gigante contra pequeno no estadual não vira 7 a 0 toda rodada) e um empurrão para o empate. Calibrada contra o motor: cerca de 2,5 gols por jogo, 44% de vitórias do mandante, 31% de empates e o favorito com 10 de força a mais vencendo 67%. Os gols vão para os jogadores pela finalização e pela posição, com assistência em 70% deles.
- **Cartões:** no elenco do técnico, 3 amarelos na mesma competição dão 1 jogo de suspensão; vermelho, o próximo jogo da competição. Suspenso fica fora da escalação daquele jogo e aparece nos avisos.
- **Tela:** aba Competições com tabela (zonas de classificação, acesso, playoff e rebaixamento), mata-mata, jogos de cada rodada, artilharia, assistências e campeões anteriores; jogos oficiais na agenda, no calendário e no início, com o nome da competição e da rodada.
- **Salvamento:** formato 2 (com as competições, cerca de 5 MB); os de formato 1 ganham as competições ao abrir.

## Copas nacionais e supercopas (etapa 9b, 25/11/2026)

- **Quais:** 27 copas nacionais nos 26 países de nível 1 e 2 (a Inglaterra tem FA Cup e EFL Cup) e 7 supercopas (Brasil, Inglaterra, Espanha, Itália, Alemanha, França e Portugal; a Supercopa de España e a Supercoppa com 4 times). Copa do Brasil com 64 times (Séries A, B e C e 4 da D), jogo único nas duas primeiras fases e ida e volta das oitavas à final, sem prorrogação.
- **Participantes pelas vagas:** a cada temporada a copa monta a lista de novo: os primeiros de cada divisão pela classificação da temporada anterior (promovidos e rebaixados entram pela divisão em que estão agora); na primeira temporada, pela força do elenco. A supercopa junta o campeão da liga e o da copa da temporada anterior; se o mesmo time ganhou as duas, a vaga passa para o próximo.
- **Formato:** uma fase de mata-mata por eliminatória, sorteio na primeira e chave fixa depois; folgas quando o número não fecha. Final em campo neutro onde é tradição (FA Cup, Copa del Rey, DFB-Pokal...); a DFL-Supercup é na casa do campeão.
- **Datas:** a supercopa marca primeiro (janela curta) e os estaduais e ligas fogem dela; as copas vêm depois das ligas, nas datas livres. Continua sem clube com dois jogos no mesmo dia ou em dias seguidos.
- **Temporada do país:** passa a conter todas as competições dele. Onde a liga não cabia na temporada da região (Índia, J1 de agosto a junho, Uzbequistão, Caribe, Argentina e outros), a temporada se ajusta à liga. Antes, a virada da temporada encerrava essas ligas no meio, sem campeão.
- **Mando no pontos corridos:** a alternância de casa e fora estava errada (havia time com 19 jogos seguidos em casa). Agora ninguém joga mais de 3 seguidos em casa ou fora.
- **Classificação de mata-mata:** a de uma fase única de mata-mata (a final de uma supercopa) agora sai do resultado, e não da ordem de entrada.

## Copas regionais e plantão de gols (etapa 9c, 25/11/2026)

- **Copas regionais:** Copa do Nordeste (16 clubes dos 9 estados, dois grupos de 8 em turno único, 4 de cada grupo no mata-mata, final em ida e volta) e Copa Verde (16 clubes do Norte, do Centro-Oeste e do Espírito Santo, mata-mata com semifinal e final em ida e volta). As vagas saem dos estaduais pela classificação da temporada anterior; se o clube já entrou, a vaga passa para o próximo do estado. Ficam no calendário logo depois dos estaduais e antes das ligas.
- **Plantão de gols:** ao começar o jogo do técnico, os outros jogos do dia no país já saem simulados, pelo mesmo sorteio que o dia usa depois: o plantão mostra exatamente os placares que ficam registrados. Os gols aparecem no minuto em que saem, acompanhando o relógio da partida (o minuto vem de um sorteio à parte, que não muda os resultados). Primeiro a competição do jogo, com o jogo do técnico em destaque, depois as ligas da 1ª divisão para baixo, as copas e os estaduais dos outros estados. A lista de últimos gols fica só na competição do jogo.
- **Tabela ao vivo:** em fase de pontos corridos, a tabela do grupo com os placares de agora, as zonas e setas de quem subiu ou caiu desde o começo da rodada.

## Copas continentais (etapa 10a, 25/11/2026)

- **Quais:** Libertadores e Sul-Americana (32 cada, grupos e mata-mata com final única em campo neutro), Champions League, Europa League e Conference League (fase de liga de 36 com 8 ou 6 jogos, 1º ao 8º direto às oitavas e playoff do 9º ao 24º), Copa dos Campeões da CONCACAF (16 em mata-mata), Champions League da AFC (fase de liga de 24), da CAF (grupos e mata-mata em ida e volta) e da OFC (dois grupos de 4). Sem as fases preliminares por enquanto.
- **Vagas:** saem das ligas e copas de cada país, pela temporada anterior (na primeira, pela força). O campeão da copa entra antes; se já tiver vaga pela liga, ela passa ao próximo da tabela. A competição de baixo exclui quem está na de cima (Sul-Americana sem os da Libertadores; Europa League sem os da Champions; Conference sem os das duas).
- **Temporada continental:** cada confederação tem a sua e ela começa depois das ligas que dão as vagas (CONMEBOL, CONCACAF e OFC no ano civil; UEFA, AFC e CAF de julho a junho): a Libertadores de 2028 usa o Brasileirão de 2027.
- **Datas:** as continentais jogam às quartas (a principal) e às quintas (as outras), em datas que saem só do calendário e da quantidade prevista de participantes. Por isso são conhecidas antes de a temporada continental abrir, e a 1ª divisão, as copas e os estaduais de cada país marcam os jogos fugindo delas. As divisões de baixo não reservam essas datas.
- **Datas por clube:** cada competição do país agora foge só das datas das competições com quem divide clubes (o Paulistão não atrapalha o Carioca; a Copa do Nordeste só pesa para quem a joga). As copas marcam logo depois da 1ª divisão e antes das outras divisões. Resultado: em dois anos de mundo inteiro com as continentais, nenhum clube com dois jogos no mesmo dia ou em dias seguidos.
- **Na carreira:** os jogos continentais entram na agenda, no calendário e no plantão; a aba Competições mostra as continentais de cada confederação no topo da lista de países; a notícia de campeão sai para as continentais da confederação do técnico. As notícias de campeão passaram a filtrar pelo país (antes podiam aparecer campeões de outro país com o mesmo nome de temporada).
- **Salvamento:** formato 3. Os de formato 2 ganham as temporadas continentais ao abrir, com os jogos que já passaram disputados; as outras competições não mudam.
- **Simplificação conhecida:** na fase de liga os adversários saem do todos contra todos (8 de 35 rodadas espalhadas), sem os potes e sem evitar clubes do mesmo país.

## Formato real das competições, começando pela CONMEBOL (etapa 10a2, 26/11/2026)

- **Regra:** o NewBras busca a experiência mais próxima do real. Se a competição tem fases preliminares na vida real, aqui também tem. A 10a simplificada vira o ponto de partida: a CONMEBOL agora está no formato real de 2026; a UEFA (10a3) e as outras confederações (10a4) seguem o mesmo caminho, e as copas nacionais (Copa do Brasil com 126 clubes etc.) entram depois.
- **Libertadores 2026:** 47 clubes. 1ª fase com 6 (o 4º de Bolívia, Equador, Paraguai, Peru, Uruguai e Venezuela), 2ª fase com mais 13 (Brasil 5º e 6º, Argentina 5º, Chile e Colômbia 3º e 4º, os outros 3º), 3ª fase com os 8 vencedores; os 4 que passam vão aos grupos com os 28 que entram direto (o atual campeão da Libertadores e o da Sul-Americana como vagas extras do país, o campeão da Copa do Brasil e da Copa Argentina). Eliminatórias em ida e volta com pênaltis direto (sem prorrogação), grupos por potes sem compatriotas juntos, oitavas com os primeiros contra os segundos sorteados, final única em campo neutro com prorrogação. Cada fase na sua janela do calendário real: 1ª fase em fevereiro, grupos em abril e maio, oitavas em agosto, final no fim de novembro.
- **Sul-Americana 2026:** 56 clubes. 1ª fase com 32 (4 de cada país menos Brasil e Argentina), em jogo único entre clubes do mesmo país; grupos com os 16 vencedores, 6 do Brasil, 6 da Argentina e os 4 eliminados da 3ª fase da Libertadores (no pote 4); os primeiros vão às oitavas e os segundos jogam o playoff contra os 3º colocados dos grupos da Libertadores, que decidem em casa.
- **Como o motor faz:** clube pode entrar numa fase adiante (vaga fixa desde o começo da temporada) ou chegar de outra competição no meio dela (eliminados de uma fase, colocados de um grupo). A fase que espera esses clubes só abre quando a fase de origem termina. As vagas das fases mais adiantadas são resolvidas antes, como no real: o atual campeão entra nos grupos e empurra os do seu país um lugar para baixo. Fase de uma eliminatória só que alimenta outra com mais clubes pareia todo mundo, sem folga.
- **Primeira temporada:** o último campeão antes do banco fica nos dados (Flamengo na Libertadores de 2025, Lanús na Sul-Americana). Vaga de campeão sem dono conhecido vai para o mais forte que sobra.
- **Salvamento:** formato 4. Nos de formato 3, as continentais são abertas de novo no formato real, com os jogos que já passaram disputados.

## UEFA no formato real (etapa 10a3, 26/11/2026)

- **Lista de acesso de 2026/27:** o ranking das 55 federações (Rússia suspensa, Liechtenstein sem liga) define quantas vagas cada país tem e em que rodada cada clube entra, nas três competições. Inglaterra e Espanha com as vagas de desempenho europeu (o 5º colocado na Champions).
- **Champions League (81 clubes):** 1ª qualificatória com 28 campeões; 2ª com mais 10 campeões e 4 vices (caminho da liga); 3ª com 6 colocados das federações 5 a 12; rodada de playoff com os campeões de 11 a 14; 7 sobem (5 do caminho dos campeões, 2 do da liga) e se juntam aos 29 da fase de liga. O campeão da Champions e o da Europa League entram depois das vagas pela liga: se já estiverem classificados, a vaga vai para o campeão ucraniano e para o vice português (o que a UEFA fez em 2026/27).
- **Europa League (76) e Conference League (164):** quatro rodadas de qualificação com campeões de copa e colocados das ligas (quem não tem copa no banco manda o melhor da liga que sobra), e os eliminados de cima entrando em cada rodada pelo caminho de onde vieram: perdeu a 1ª qualificatória da Champions, vai à 2ª da Conference (caminho dos campeões); a 2ª, à 3ª da Europa League; a 3ª, ao playoff da Europa League (campeões) ou à fase de liga (liga); o playoff, à fase de liga da Europa League. Da Europa League para a Conference, a mesma lógica.
- **Fase de liga:** potes pela força; cada clube enfrenta 2 de cada um dos 4 potes (Champions e Europa League) ou 1 de cada um dos 6 (Conference), sem adversário do mesmo país e com no máximo 2 do mesmo país, metade dos jogos em casa e todos jogando em cada rodada. O pote 1 tem o atual campeão da Champions e os mais fortes.
- **Calendário real:** qualificatórias de 7 de julho a 27 de agosto, fase de liga de setembro a janeiro, playoff em fevereiro, final da Champions em 5 de junho, da Europa League em 26 de maio.
- **Datas FIFA:** a pausa da Copa do Mundo (até 20 de julho) valia todo ano por engano e travava as qualificatórias de julho. Agora vale só em 2026; nos outros anos, junho tem a data FIFA normal. As divisões de baixo também reservam as datas continentais (o campeão de copa da 2ª divisão pode jogá-las).
- **Salvamento:** formato 5 (as continentais dos formatos 3 e 4 são abertas de novo).

## CONCACAF, AFC, CAF e OFC no formato real (etapa 10a4, 26/11/2026)

- **CONCACAF:** Copa dos Campeões com 27 clubes; 22 na 1ª fase e 5 direto às oitavas (campeões da MLS, da Liga MX, da Leagues Cup, da Copa Centro-Americana e da Copa do Caribe), final em jogo único. As competições que dão vaga entram no banco: Leagues Cup (18 da MLS e 18 da Liga MX, fase de 3 jogos e mata-mata dos 8 melhores em jogo único), Copa Centro-Americana (20 clubes em 4 grupos de 5) e Copa do Caribe (10 em 2 grupos de 5). Simplificação: na Leagues Cup real só há jogos entre a MLS e a Liga MX; aqui o sorteio é livre.
- **AFC:** Champions League Elite com fase preliminar em jogo único por região e duas ligas de 16 (Oeste e Leste), 8 jogos para cada um dentro da região, potes montados para não juntar compatriotas e sem o limite de 2 por país da UEFA. Oitavas na região pela campanha (1º x 8º) e fase final em jogo único em sede neutra. A Champions League Two tem 32 em 8 grupos regionais, recebe os eliminados da preliminar da Elite e o campeão dela vai à preliminar da Elite.
- **CAF:** Champions League com 61 clubes e Copa das Confederações com 56; 1ª fase preliminar, 2ª com os mais fortes (3 e 8 direto), 16 em 4 grupos, quartas, semifinal e final em ida e volta. As 12 federações mais fortes do ranking têm duas vagas em cada.
- **OFC:** qualificatória das quatro federações menores e fase final em sede única com dois grupos de 4, semifinal e final. A OFC Professional League (2026) fica para quando os clubes dela estiverem no banco.
- **Motor:** fase de liga com mais de uma tabela (`grupos`, uma por caminho) e chaveamento `caminhos-campanha`. Se um sorteio da fase de liga não fecha com as restrições de país, ele é refeito sem elas, em vez de virar todos contra todos.
- **Interface:** as tabelas da fase de liga da Ásia aparecem como "Oeste" e "Leste".
- **Salvamento:** formato 6. Nos de formato 5, as copas dessas quatro confederações são abertas de novo; as da CONMEBOL e da UEFA ficam como estão.

## Supercopas, Intercontinental e Mundial de Clubes (etapa 10b, 26/11/2026)

- **Recopa Sul-Americana:** campeão da Libertadores x campeão da Sul-Americana, ida e volta em fevereiro, às quintas, com prorrogação e pênaltis; o campeão da Libertadores decide em casa.
- **Supercopa da UEFA:** jogo único em campo neutro na quarta da metade de agosto, direto para os pênaltis. **Supercopa da CAF:** jogo único em outubro, na casa do campeão da Champions africana.
- **Copa Intercontinental (anual, formato de 2024 a 2026):** o campeão da Ásia recebe o da Oceania em agosto (playoff da Copa África-Ásia-Pacífico); o vencedor visita o campeão da África em setembro. Em dezembro, em sede neutra: Dérbi das Américas (CONCACAF x CONMEBOL), Copa Challenger e final contra o campeão da Champions. Cada campeão entra quando a final da sua continental acontece; a vaga olha a edição que termina no mesmo ano (a Champions de 2028/29 na Intercontinental de 2029).
- **Mundial de Clubes (a cada 4 anos, próximo em 2029):** 32 clubes, 8 grupos de 4 sem dois da mesma confederação (a UEFA, com 12, repete em quatro grupos), mata-mata em jogo único em junho e julho. Vagas: os campeões continentais dos 4 anos anteriores (campeão repetido dá a vaga ao ranking) e o ranking pelas campanhas nas continentais desses anos (UEFA 12, CONMEBOL 6, AFC, CAF e CONCACAF 4, OFC 1, no máximo 2 do mesmo país pelo ranking). Os campeões reais anteriores ao banco contam (PSG em 2024/25, Pyramids, Al-Ahli).
- **Pendente no real:** a FIFA ainda não confirmou a sede de 2029 nem a ampliação para 48 clubes (nov/2026). Até lá, o formato é o de 2025 e a vaga da sede vai provisoriamente para o campeão do Marrocos, favorito nas notícias. Quando a FIFA decidir, só os dados mudam.
- **Motor:** chave de temporada "mundial" (janeiro a dezembro), que vira antes das outras; competições que não são anuais respeitam a `periodicidade`; primeira fase que espera clubes de outras competições; critérios de vaga `campeoes` e `ranking`; `campeoesAnteriores` nos dados; o histórico das continentais guarda os 32 primeiros.
- **Datas:** as ligas reservam as datas da Intercontinental de cada fase em diante a partir daquela em que entra o campeão da confederação delas (a Premier League só a da final). As continentais também fogem delas. O Mundial de Clubes, com participantes conhecidos no começo do ano, trava as datas só nas competições dos clubes que vão (o Brasileirão para no Mundial). `diasDeJogo` nos dados dá o dia da semana fora do padrão (Recopa às quintas).
- **Calendário apertado:** quando não dá para deixar um dia de folga, a rodada fica ao menos fora do dia ocupado (antes caía em cima). Em quatro temporadas simuladas, os jogos do mesmo clube no mesmo dia caíram de 43 para 0; sobram 40 casos de dias seguidos, quase todos nas divisões de baixo do Brasil com a Copa do Nordeste.
- **Salvamento:** formato 7. Nos de formato 6, as competições mundiais são abertas com os jogos já passados; as supercopas continentais entram na virada da temporada.

## Textos fora do código (etapa 10c, 26/11/2026)

- **Pacote `@newbras/textos`:** `t("Avançar um dia")`, no estilo gettext: a chave é o próprio texto em português (a língua de referência), com as partes variáveis entre chaves (`t("Ir até o próximo jogo ({dias} dias)", { dias })`). Texto sem tradução aparece em português.
- **Catálogos:** um JSON por idioma em `packages/textos/src/catalogos`, com todas as chaves; `pnpm --filter @newbras/textos extrair` acrescenta as novas (vazias) e tira as que saíram do código. O teste confere que os catálogos batem com o código, que as traduções têm as mesmas partes variáveis e que nenhum texto ficou escrito direto no JSX.
- **O que o motor guarda:** notícias, eventos do calendário e avisos são salvos com a chave em português e os parâmetros (`marcar()`), e traduzidos na hora de mostrar. Salvamentos antigos, com o texto pronto, continuam aparecendo em português. A narração da partida, os nomes das rodadas e os avisos da formação são traduzidos ao aparecer.
- **Datas e números:** fora do português, datas por extenso, meses, dias da semana e números seguem o idioma escolhido (Intl).
- **Idioma:** guardado no navegador; trocar recarrega a interface (as listas fixas, como as abas, são montadas ao carregar). O seletor entra nas Opções quando houver tradução.
- **Ainda em português nos dados:** nomes de países, competições e posições vêm do banco; ganham tradução junto com os textos, na Fase 16.
- **Idiomas do lançamento:** 15 (ver a decisão Idiomas acima), com o português como referência.

## Copa do Brasil real e correções nas divisões (etapa 9d, 26/11/2026)

- **Copa do Brasil de 126 clubes (formato de 2026):** 1ª fase com 28 e 2ª com mais 74, das vagas estaduais (a quantidade de cada estado é a de 2026; cada vaga vai para o melhor do estadual que ainda não tem vaga); 3ª fase com os campeões da Copa do Nordeste, da Copa Verde e das Séries C e D; 4ª fase; 5ª fase com os 20 da Série A; oitavas, quartas e semifinal em ida e volta e final em jogo único, em campo neutro. Até a 4ª fase, jogo único e empate direto nos pênaltis. São 155 jogos, como no real. Em 2027 a CBF passa a 128 clubes com a Copa Norte, a Copa Centro-Oeste e a Copa Sul-Sudeste, que ainda não estão no banco.
- **Série B:** os playoffs de 2026 (3º x 6º e 4º x 5º, ida e volta) dão duas vagas; antes, só uma, e a Série A perdia um clube por temporada. Nova opção `eliminatorias` na fase de mata-mata.
- **Série C:** ampliação de 20 para 24 e 28 clubes (2 rebaixados até a de 24 e 6 depois); como o banco tem as divisões de 2026 e a carreira começa em 2027, a escada vem um ano depois. Movimentos de acesso e rebaixamento agora podem valer só em alguns anos (`desde`, `ate`). O formato com dois grupos de 14, de 2028, ainda não foi feito.
- **Série D:** sobem 6 (os semifinalistas e os 2 de melhor campanha entre os eliminados nas quartas, no lugar do playoff real entre eles). Ela ainda é uma liga fechada (fica com 88 clubes); no real, os 96 vêm dos estaduais a cada ano (feito na etapa 9e).
- **Barragens e playout:** o 16º da Ligue 1 contra o vencedor do playoff da Ligue 2 (e o mesmo entre a Ligue 2 e o National), o 10º e o 11º da K League 1 contra os vencedores do playoff da K League 2 e o playout da Serie B (16º x 17º, quem perde cai) agora acontecem, na virada da temporada, num confronto resumido pela força dos elencos. Antes eram ignorados, e essas ligas cresciam ou encolhiam a cada ano.
- **Ligas em grupos:** o acesso "o 1º de cada grupo" e a faixa do playoff ("do 2º ao 5º") agora valem em cada grupo (Primera Federación, Serie C italiana, Argentina); antes, só no primeiro.
- **Conferência:** em quatro temporadas simuladas, todas as ligas do mundo mantêm o tamanho, menos as Séries C e D pela ampliação real.
- **Salvamento:** formato 8; nos antigos, a Copa do Brasil é montada de novo no formato novo, com os jogos já passados disputados.

## Copas da Europa no formato real e Série D pelos estaduais (etapa 9e, 26/11/2026)

- **Oito copas no formato de 2026/27**, cada divisão entrando na rodada em que entra no real:
  - FA Cup: League One e Two na 1ª fase, Premier League e Championship na 3ª (64); jogo único com prorrogação e pênaltis, sem replay; semifinal e final em Wembley.
  - EFL Cup: os 92 clubes, como no real (preliminar com 4, 70 na 1ª fase, os 11 da Premier League fora da Europa na 2ª e os 9 que jogam a Europa na 3ª); pênaltis direto e prorrogação só na final; semifinal em ida e volta.
  - Copa del Rey: todos na 1ª eliminatória, menos os quatro da Supercopa, que estreiam nos 16 avos; o clube de divisão mais baixa manda o jogo até as quartas; semifinal em ida e volta; final em campo neutro.
  - Coppa Italia: 44, como no real (preliminar com 4 da Serie B e 4 da Serie C, a Serie A de 9º a 20º na 1ª fase, os 8 primeiros nas oitavas); o mais bem colocado em casa até as quartas; semifinal em ida e volta; final em Roma.
  - DFB-Pokal: 1ª rodada de 64, pote dos profissionais contra o de baixo; o clube da 3. Liga para baixo manda contra os profissionais até a semifinal; final em Berlim.
  - Coupe de France: a partir dos 32 avos, quando entra a Ligue 1; o clube dois níveis abaixo manda; pênaltis direto até a semifinal, prorrogação só na final.
  - Taça de Portugal (formato novo de 2026/27): a I Liga entra na 3ª eliminatória e os 6 das copas europeias na 4ª; semifinal em jogo único, em campo neutro, depois do fim da liga; final no Jamor.
  - KNVB Beker: os 6 das copas europeias só na 2ª rodada.
- **Os amadores que faltam:** o banco não tem os clubes abaixo das divisões nacionais. A rodada guarda os lugares do real (112 na 1ª eliminatória da Copa del Rey, 80 na 1ª fase da FA Cup, 64 no DFB-Pokal e na Coupe de France, 52 na Taça e na KNVB) e os que faltam viram folga para os melhores pela ordem de entrada. Assim a rodada seguinte tem o tamanho real, e os grandes "passam" pelo jogo que no real fariam contra um amador.
- **Quem joga a Europa** (EFL Cup, Taça, KNVB): os primeiros da liga na temporada anterior, na quantidade de 2026/27 (9 na Inglaterra, 6 em Portugal e na Holanda). O campeão da copa que joga a Europa por ela, fora dessas posições, não é contado.
- **Times B e sub-23** não jogam as copas nacionais (Real Sociedad B, Jong Ajax, Stuttgart II, Sporting B, Juventus Next Gen).
- **Correção:** na virada, as copas abrem antes das divisões de baixo e liam a lista da temporada que acabou; quem subia ou caía entre a 1ª e a 2ª divisão ficava fora da copa. Agora a lista é a da temporada nova.
- **Campeões de 2025/26** guardados para a primeira Supercopa: Real Sociedad (Copa del Rey), Bayern (DFB-Pokal), Torreense (Taça de Portugal) e AZ (KNVB Beker).
- **Série D pelos estaduais (a partir de 2027):** ficam os 32 que chegaram à 3ª fase, menos os 6 que sobem, e entram os rebaixados da Série C; as 64 vagas estaduais de 2027 (no mínimo duas por estado; a lista publicada soma 65, com uma de São Paulo a definir) vão para os melhores de cada estadual que não estão nas Séries A a C; a força completa os 96, no lugar do ranking nacional de clubes. A lista segue a ordem geográfica da de 2026, para os grupos regionais de 6.
- **Ainda aproximado:** a regionalização dos sorteios (as duas primeiras fases da EFL Cup em Norte e Sul, os grupos da Copa del Rey), as datas dos jogos (as copas jogam no meio da semana, como as outras do jogo), e as outras copas nacionais (Bélgica, Escócia, Turquia e as de fora da Europa), que seguem no formato aproximado.
- **Salvamento:** formato 9; nos antigos, as oito copas são montadas de novo no formato novo, com os jogos já passados disputados.

## Seleções no motor e Nations League (etapa 11a, 26/11/2026)

- **Fase 11 em etapas:** 11a (seleções no motor e a Nations League 2026/27), 11b (Euro 2028 com as eliminatórias e a ligação com a Nations League), 11c (Copa do Mundo de 2030 com as eliminatórias das seis confederações), 11d (Copa América, Copa Ouro, Copa da Ásia, Copa Africana e a Nations League da CONCACAF), 11e (seleções na interface e amistosos nas datas FIFA). Fecha o Marco B.
- **Convocação automática:** a seleção leva os 26 melhores da nacionalidade, em qualquer clube do mundo: 3 goleiros, 5 zagueiros, 4 laterais, 8 meias e 6 atacantes; sobrando vaga numa posição, entra o melhor de linha que ficou de fora. País com poucos jogadores no banco (Liechtenstein tem 3) completa a lista com jogadores genéricos de força 40. A segunda nacionalidade e a escolha à mão pelo técnico ficam para a Fase 15.
- **Temporada própria:** cada competição de seleções tem a temporada dela (a Nations League vai de setembro a junho, a cada dois anos), separada da dos países e das confederações. As seleções jogam justamente nas datas FIFA, que as ligas já evitam.
- **Dias exatos:** uma fase pode ter os dias das rodadas (`datas`), como as seis rodadas da fase de liga (25/09, 28/09, 02/10, 05/10, 13/11 e 16/11), as quartas (25 e 28/03) e a fase final (09 e 13/06).
- **Nations League 2026/27:** as 54 seleções da UEFA (a Rússia segue fora) nas Ligas A, B, C e D com os grupos do sorteio de 12/02/2026; quartas da Liga A em ida e volta, com o 1º de um grupo contra o 2º de outro (sorteio que evita repetir o grupo) e o 1º mandando a volta; semifinal e final em campo neutro. Portugal é o atual campeão (2024/25).
- **Ainda fora:** o jogo do 3º lugar da fase final, os playoffs de acesso e rebaixamento entre as ligas (março de 2027; a edição de 2028/29 passa a três ligas e entra na 11b) e a ligação com as eliminatórias da Euro 2028.
- **Copa do Mundo de 2026:** Espanha campeã (1 a 0 na Argentina, na prorrogação, em 19/07/2026). Fica registrada como campeã anterior na 11c, junto com a Copa de 2030.

## Euro 2028 e as eliminatórias (etapa 11b, 26/11/2026)

- **Eliminatórias (março de 2027 a março de 2028):** as 54 seleções em 12 grupos de 4 ou 5, sorteados em potes pela campanha na Nations League de 2026/27 (no jogo, o sorteio acontece quando as eliminatórias começam; o real é em 6/12/2026, em Belfast). Os 6 primeiros da Nations League vão para os grupos de 4, que jogam só as seis últimas rodadas (setembro a novembro); os anfitriões (Inglaterra, Irlanda, Escócia e País de Gales) ficam em grupos separados. Dez rodadas nas datas FIFA de 2027.
- **Quem vai à Euro:** os 12 primeiros e os 8 melhores segundos; duas vagas para os anfitriões mais bem colocados que ainda não se classificaram; e os dois vencedores dos playoffs de março de 2028 (8 seleções em dois caminhos, semifinal e final em jogo único), com os segundos que sobraram e os campeões de grupo da Nations League ainda sem vaga.
- **Aproximação:** se menos de dois anfitriões precisarem da vaga reservada, ela vai para o melhor segundo que sobrou (no real, os playoffs mudam de tamanho: 12 seleções em três caminhos ou quatro confrontos de ida e volta). Duas seleções das quartas da Nations League caem em grupos de 5 e jogam a rodada de março das duas competições.
- **Fase final (9 de junho a 9 de julho de 2028):** 24 em 6 grupos de 4; os 2 primeiros e os 4 melhores terceiros vão às oitavas (sorteio sem repetir o grupo); quartas, semifinal e final em Wembley. Espanha é a atual campeã (2024).
- **Motor:** edições de vários anos (`anos`), com intervalo entre elas em que nada abre (a edição anterior continua no estado e serve a quem depende dela); vagas de outra edição para seleções (a Nations League de 2026/27 alimenta as eliminatórias de 2027/28); regras de `classificados` nas eliminatórias; `foraDosClassificados` e `limiteDeEntradas` para os playoffs; grupos de tamanhos diferentes (`menoresNoFim`, `menoresPara`) e times separados no sorteio (`separar`).

## Copa do Mundo de 2030 e as eliminatórias (etapa 11c, 26/11/2026)

- **Anfitriões:** Espanha, Portugal e Marrocos (sedes principais) e Uruguai, Argentina e Paraguai (jogos do centenário) entram direto, e as vagas deles saem da cota de cada confederação.
- **Vagas:** as da Copa de 2026, enquanto a FIFA não publica as de 2030: UEFA 16 (14 pelas eliminatórias), CONMEBOL 6 (3) + 1 na repescagem, Concacaf 6 + 2, AFC 8 + 1, CAF 9 (8) + 1, OFC 1 + 1; a repescagem de 6 seleções dá as 2 últimas.
- **UEFA (setembro de 2029 a março de 2030):** a ideia anunciada pela UEFA, completada aqui. As 36 melhores na Nations League de 2028/29 (sem Espanha e Portugal) na Liga 1, em três ligas de 12 no formato suíço (6 jogos, 2 contra cada pote); as 16 de pior campanha na Liga 2, em 4 grupos de 4. Os 3 primeiros da Liga 1 vão à Copa; do 2º ao 7º de cada liga e os 4 primeiros da Liga 2 jogam os playoffs de março de 2030 em ida e volta, por 11 vagas.
- **CONMEBOL:** as 7 que não são anfitriãs em turno e returno (14 rodadas, de setembro de 2027 a novembro de 2028); 3 vão à Copa e a 4ª à repescagem. A CONMEBOL ainda discute o formato.
- **Concacaf:** o formato anunciado (1ª fase em ida e volta com as 22 de pior ranking; 2ª fase com 24 em 6 grupos; fase final com 12 em 3 grupos, em junho de 2028 e setembro e outubro de 2029); as 2 primeiras de cada grupo vão à Copa. Com as vagas de 2026, as 2 melhores terceiras vão à repescagem (a Concacaf anunciou um playoff entre elas por uma vaga só).
- **AFC, CAF e OFC:** o formato do ciclo de 2026, quatro anos depois. AFC: cinco fases (a 3ª com 18 em 3 grupos de 6 dá 6 vagas, a 4ª dá mais 2 e a 5ª manda 1 à repescagem). CAF: 9 grupos de 6 (um de 5, sem Marrocos); os 8 melhores primeiros vão à Copa e o 9º primeiro e os 3 melhores segundos jogam os playoffs pela repescagem. OFC: 1ª fase com as 6 de pior ranking em jogo único (no real, as 4 últimas em turno único), grupos, semifinal e final; a campeã vai à Copa e a vice à repescagem.
- **Repescagem (março de 2030, em campo neutro):** as 2 primeiras da lista (a 4ª da CONMEBOL e a melhor terceira da Concacaf) direto na final de cada caminho; as outras 4 jogam as semifinais.
- **Fase final (13/06 a 21/07/2030):** 48 em 12 grupos de 4, sem duas da mesma confederação no grupo (a UEFA, com 16, divide alguns); os 2 primeiros e os 8 melhores terceiros vão aos 16 avos. Espanha é a atual campeã. Os três jogos do centenário na América do Sul e a disputa do 3º lugar ainda não estão no jogo.
- **Motor:** vagas com `exceto`, `pular`, `maximo` e `melhores`; regra `perdedores`; dias com `*` para pular um ano; vagas de edições até 3 anos antes nas seleções; anfitriões na frente da lista da primeira fase; fase de liga dividida em ligas por sorteio de potes; `todosJogam` também na última fase.

## Copas continentais de seleções (etapa 11d, 26/11/2026)

- **Copa Africana de 2027:** eliminatórias com as 48 seleções nos 12 grupos do sorteio de maio de 2026, seis rodadas nas datas FIFA de setembro de 2026 a março de 2027. Passam os 2 primeiros de cada grupo; nos grupos dos anfitriões (Quênia, Uganda e Tanzânia, já classificados), só o melhor dos outros. Fase final de 19/06 a 17/07/2027 com 24 em 6 grupos; os 2 primeiros e os 4 melhores terceiros vão às oitavas. A CAF anunciou em 2025 a Copa a cada 4 anos a partir de 2028 e uma Nations League africana em 2029, mas em outubro de 2026 disse que pode voltar atrás; o jogo mantém a Copa a cada 2 anos, com os mesmos anfitriões, até haver decisão.
- **Copa da Ásia de 2027:** na Arábia Saudita, adiada para 23/12/2027 a 21/01/2028, com os 6 grupos do sorteio de maio de 2026 e o mesmo formato da Copa Africana. O Catar é o atual campeão.
- **Nations League da Concacaf de 2026/27:** Liga A com México, Estados Unidos, Canadá e Panamá direto nas quartas; as outras 11 em 2 grupos em turno único (no real, 12 em 2 grupos de 6 no formato suíço; a Martinica, que não é da FIFA, fica fora). Os 2 primeiros de cada grupo vão às quartas em ida e volta, em novembro; semifinal e final em março de 2027. Liga B com 12 em 4 grupos de 3 em turno e returno (as que não são da FIFA ficam fora, e as Ilhas Cayman completam o grupo D). A Liga C, só com seleções pequenas, ainda não entra.
- **Copa Ouro de 2027 (17/06 a 11/07):** o formato novo de 2 grupos de 8, em que cada um joga 4 vezes, e os 4 primeiros de cada grupo vão às quartas. No jogo, as 16 vêm da Nations League: os 8 das quartas e os 2 terceiros dos grupos da Liga A, os 4 primeiros e os 2 melhores segundos da Liga B. No real, 8 vêm direto, 7 de uma fase preliminar e 1 é convidado.
- **Copa América de 2028 (junho e julho):** sede e formato ainda não anunciados; o jogo segue 2024, com as 10 da CONMEBOL e as 6 melhores da Copa Ouro de 2027 em 4 grupos de 4. A Argentina é a atual campeã.
- **Edições seguintes:** os grupos do sorteio real valem só na primeira edição (`gruposFixosAte`); depois, os mesmos participantes são sorteados de novo. A Nations League da UEFA passou a sortear também.
- **Motor:** `fixosAqui` põe seleções direto numa fase adiante; a regra `anfitrioes` tira do grupo a vaga do anfitrião já classificado; cada edição nova de seleções volta à lista da definição (quem chegou pelas vagas não fica).

## Seleções na interface e amistosos nas datas FIFA (etapa 11e, 26/11/2026)

- **Amistosos:** cada data FIFA tem dias de amistoso (2 em março, junho e novembro; 4 na de setembro e outubro). Na véspera de cada um, as seleções sem jogo oficial a 2 dias dele entram no sorteio (85% delas; nem todas acham adversário) e são pareadas com uma de força parecida, de preferência da mesma confederação. Um amistoso que cai perto de um jogo oficial sorteado depois é cancelado. Ficam guardados os do último ano.
- **Convocados do clube:** quem está na convocação automática da seleção (os 26 melhores do país) fica fora do clube durante as datas FIFA, como manda a regra da liberação. Fora delas, sai 3 dias antes de cada jogo da seleção, volta no dia seguinte e fica durante os torneios. Assim um clube brasileiro perde os convocados na Copa América de 2028, com o Brasileirão em andamento. Só o clube do técnico sente isso por enquanto; os da CPU seguem com o elenco inteiro.
- **Volta cansado:** quem joga pela seleção perde condição (30 o titular, 10 o reserva que entrou). Os titulares são um 4-4-2 pela força dentro da convocação, e um reserva entra em 45% dos jogos. Os jogos e gols pela seleção ficam na ficha do jogador.
- **Notícias:** a apresentação dos convocados, os gols deles pela seleção e os resultados da seleção do país do clube.
- **Interface:**
  - Aba Seleções: os convocados do clube e, de qualquer seleção, os próximos jogos, os resultados (oficiais e amistosos) e a convocação.
  - Plantel: marca de convocado.
  - Escalação: aviso "com a seleção" para quem estiver fora no próximo jogo.
- **Para depois:** escolher a convocação à mão, ser técnico de seleção e receber convites vêm na Fase 15. A convocação ainda não acompanha a evolução dos jogadores na carreira.

## O mundo envelhece: evolução, aposentadoria, juniores e lendas (etapa 12a, 26/11/2026)

- **Fase 12 em etapas:**
  - 12a: evolução do mundo inteiro, aposentadoria com júnior no lugar e renascimento das lendas.
  - 12b: lesões, contratos (fim, renovação e jogador livre) e moral de cada jogador.
  - 12c: categoria de base com olheiros, promoção dos jovens e os ícones subindo da base.
- **Sem peso no salvamento:** a evolução sai da semente da carreira e da data, e nada vai para o arquivo. Cada jogador do banco é uma vaga no clube. Quando ele para, o júnior que entra ocupa a mesma vaga, e o júnior desse júnior também.
- **Quando muda:** no começo de cada temporada do país do clube (agosto na Inglaterra, janeiro no Brasil). A primeira temporada da carreira começa com o banco como está.
- **Evolução:**
  - O jovem cresce pela curva até o potencial real aos 28 anos. O potencial real é o mostrado com um sorteio de ±2,5, e o potencial mostrado nunca baixa.
  - Depois do auge, a força cai pela curva. Cada jogador tem de 1,5 ano a menos a 2 anos a mais de auge, e a estrela ganha mais 1.
  - Até os 30 anos, cada temporada tem uma pequena variação.
  - Os atributos acompanham a força na mesma proporção. Depois dos 29, o físico (velocidade, resistência e força física) cai 2,5% por ano a mais, e o resto compensa um pouco.
- **Aposentadoria:**
  - Idade sorteada em torno de 35 anos, entre 32 e 41. Goleiros jogam 2 anos a mais e estrelas, 1.
  - Quem já passou da idade joga ao menos mais uma temporada (o CR7, com 41, para em 2027).
  - No lugar entra um júnior de 17 a 20 anos, do país do clube e da mesma posição, com força pelo nível do clube. Raramente é estrela; o aposentado estrela tem mais chance de deixar um júnior estrela.
- **Lendas que renascem:**
  - Quem chegou a força 80 ou é estrela renasce com 16 a 18 anos, com o mesmo nome, as mesmas características e o perfil reduzido.
  - O potencial é a força do auge (o Messi volta podendo chegar a 97).
  - Renasce na base de qualquer clube do mundo, com chance igual para todos, menos o clube de onde saiu (regra do dono em 27/11/2026, abaixo). Sobe ao profissional aos 18, numa vaga nova do clube.
- **Notícias:**
  - Do clube: aposentadorias, quem sobe dos juniores ou da base e quem mais evoluiu e mais caiu na temporada nova.
  - Do mundo: até 6 lendas famosas por dia (força de auge 86 ou mais), com o clube onde renasceram.
- **Interface:** o plantel mostra quanto cada jogador subiu ou caiu desde a temporada anterior.
- **Desempenho:**
  - Uma temporada da carreira leva cerca de 10 segundos no total.
  - Para isso, as contas de datas ficam guardadas, os resultados do dia entram de uma vez em cada competição e os atributos evoluídos só são calculados quando alguém os usa.
- **Para depois:**
  - Os minutos jogados ainda não pesam na evolução (fica para a 12b, com a moral).
  - Os jogadores da base do banco ainda não sobem; isso vem na 12c.
  - Os elencos crescem um pouco com as lendas renascidas, até o mercado (Fase 13) trazer as dispensas.

## Lesões, contratos e moral de cada jogador (etapa 12b, 26/11/2026)

- **Lesões:**
  - Vêm do motor de partida (pancadas e cansaço) e do treino: 0,1% por dia, mais com o jogador cansado.
  - A duração sai pelo tipo: pancada (2 a 6 dias), estiramento (7 a 21), entorse (10 a 28), lesão muscular na coxa (21 a 45), joelho (40 a 100), fratura (60 a 120) e ligamento cruzado (180 a 270). As leves são as mais comuns.
  - O lesionado não joga pelo clube nem vai à seleção. Volta com no máximo 85 de condição.
- **Moral de cada jogador (0 a 100, 60 é o normal):**
  - Sobe ao jogar: titular +2, reserva que entrou +1, +2 por gol e +1 por vitória.
  - Cai com a derrota (-1) e com o pênalti perdido (-4).
  - Quem está entre os 16 principais e fica de fora perde 2 (os 5 melhores, 3).
  - O atacante cobra de si mesmo depois de 5 jogos sem marcar.
  - Volta aos poucos ao normal e desce devagar com o contrato nos últimos 6 meses.
  - Puxa o humor junto com a moral do time.
  - Aparece no plantel como insatisfeito, abatido, normal ou motivado.
- **Contratos:**
  - Avisos 6 meses e 1 mês antes do fim. No dia seguinte ao fim, sem renovação, o jogador sai do clube. Fica livre, e o mercado da Fase 13 cuida dele.
  - A renovação abre com até 2 anos de contrato pela frente. O jogador pede um salário pela força (estrela pede mais, o insatisfeito também), nunca menos que 5% acima do atual.
  - Durações: 6 meses, 1, 2 ou 3 anos. Com 33 anos, até 2 anos; com 35, até 1 ano.
  - O insatisfeito (moral abaixo de 25) não quer conversar; com 38 anos, pensa em parar.
  - Renovar levanta a moral.
- **Minutos na evolução:** na virada da temporada do clube, o jovem de até 23 anos que jogou 60% dos minutos do mais usado ganha 1 de força, e mais 1 se jogou 40% com a moral alta. Quem quase não jogou perde 1. O ajuste fica entre -4 e +4, somado à curva da evolução.
- **Interface:**
  - Plantel: marca de lesionado, coluna de moral e fim de contrato em destaque quando faltam 6 meses.
  - Ficha: moral, lesão e a renovação com o salário pedido.
  - Escalação: aviso "lesionado até".
- **Para depois:** lesões e moral dos jogadores dos clubes da CPU (eles seguem com o elenco inteiro), salários pesando no caixa (Fase 14) e jogador livre assinando com outro clube (Fase 13).

## Lesões mais realistas (etapa 12b2, 26/11/2026)

- **O risco de cada jogador** multiplica a chance de lesão no jogo e no treino:
  - Posição: goleiro ×0,35, zagueiro ×0,9, meia ×1, lateral e atacante ×1,1.
  - Idade: +4% por ano acima dos 28.
  - Físico: resistência e força física altas tiram até 12% do risco; baixas somam até 15%. Não vale para goleiros.
  - Fragilidade: fixa para cada jogador, sorteada pela semente da carreira, de 0,5 a 2,2 com média perto de 1. Na ficha aparece "propenso a lesões" ou "raramente se machuca".
  - Recaída: na volta, o risco chega a 2,5 vezes e cai até o normal em 4 semanas.
- **No motor de partida:** o risco pesa inteiro na lesão por cansaço e pela raiz na pancada de falta (quem bate não escolhe a vítima frágil). O evento de lesão guarda quem fez a falta, e isso diz a causa.
- **O tipo depende da causa:**
  - Falta: pancada 45%, entorse 22%, fratura 9%, joelho 9%.
  - Cansaço no jogo: estiramento 40%, lesão na coxa 26%.
  - Treino: estiramento 35%, pancada 25%, coxa 17%.
  - Ligamento cruzado: 3% a 5% em todas.
- **Recuperação:** cada ano acima dos 28 alonga a volta em 2%.
- **Férias sem treino:** sem lesão de treino entre 3 semanas depois do fim da temporada e 3 semanas antes do começo da seguinte (junho e quase todo julho na Europa, a segunda metade de dezembro no Brasil).
- **Clubes da CPU:**
  - Depois de cada jogo simulado, cada time tem 24% de chance de perder alguém (a média do motor), escolhido entre os 16 mais fortes pelo risco.
  - O lesionado fica fora dos jogos seguintes (força do time e autores dos gols) e também da partida contra o técnico. A lista é limpa uma vez por mês.
  - Seleções não entram: o elenco delas é a convocação.
- **Números de uma temporada simulada (Real Madrid, 64 jogos):** cerca de 22 lesões em jogo e 11 em treino, quase nenhuma de goleiro. A média dos estudos com a elite europeia fica perto de 1,5 lesão por jogador por temporada.
- **Peso:** a lista da CPU soma uns 160 KB ao salvamento, e a temporada continua em cerca de 11 segundos.

## Categoria de base (etapa 12c, 26/11/2026)

- **A base do clube do técnico** (aba Base, tecla 8) tem até 15 garotos, fora dos 30 do profissional. Começa com a base do banco. Os garotos evoluem pela mesma curva do mundo e cada um tem o potencial de verdade escondido.
- **Olheiros:**
  - Até 3 contratados, com nível de 1 a 5 estrelas e salário de 2.000 × nível² por mês (o salário pesa no caixa na Fase 14).
  - O mercado tem 3 opções, que mudam todo mês.
  - O técnico manda cada olheiro a um país por 1, 2, 3 ou 6 meses. A cada 10 dias de missão ele manda até 2 relatórios (às vezes nenhum).
  - Os garotos têm de 15 a 17 anos, e a qualidade vem do nível do olheiro e da força do país no futebol.
- **Relatórios:**
  - Mostram a força de hoje e uma faixa de potencial de ± (9 − 2 × nível do olheiro), com o potencial de verdade sorteado dentro dela. O olheiro de 5 estrelas erra por 1; o de 1 estrela, por até 7.
  - Somem em 45 dias sem resposta. O técnico traz o garoto para a base ou descarta.
- **Peneira:** a cada temporada do clube, de 2 a 4 garotos de 15 e 16 anos do país chegam à base, com qualidade pelo nível do clube.
- **Promoção e dispensa:**
  - A promoção abre aos 16 anos, com vaga nos 30 do profissional. O garoto sobe com contrato de 3 anos e passa a evoluir no elenco pela curva desde o dia da promoção.
  - Quem faz 20 anos na base sem subir é dispensado.
  - Com o elenco cheio, a vaga só abre quando alguém sai ou se aposenta (a dispensa de profissionais vem com o mercado da Fase 13).
- **A CPU também revela:** os garotos da base do banco nos outros clubes sobem aos 18 anos quando são ícones ou têm potencial de pelo menos o nível do clube + 2 (586 no mundo inicial); os outros saem da base. O júnior que entra no lugar do aposentado também representa a revelação da CPU.
- **Ícones:** os 22 ídolos que recomeçam na base (Zidane, Ronaldo, Bale e outros) sobem ao profissional dos seus clubes aos 18. Por exemplo, Zidane chega ao profissional do Rondoniense em 2028, com força 66 e potencial 96. Se o clube for o do técnico, quem decide a promoção é ele.
- **Fica para depois:** investimento na estrutura da base (com as finanças, na Fase 14) e campeonatos de base.

## Mercado do técnico (etapa 13a, 26/11/2026)

- **A Fase 13 em etapas:**
  - 13a: mercado do técnico (comprar, vender, dispensar, livres, janelas).
  - 13b: mercado aquecido entre os clubes da CPU (diagnóstico do elenco, objetivo, orçamento e negociação), com dispensas da CPU alimentando os livres.
  - 13c: pré-contrato nos últimos 6 meses, empréstimos e leilões.
- **Transferências na carreira:** cada mudança de clube vira um registro (compra, venda, dispensa, fim de contrato, livre contratado). O mundo da data lê os registros para montar os elencos: quem saiu some, quem chegou entra com a evolução dele e quem ficou sem clube é livre. O jogador transferido que se aposenta abre o júnior no clube de origem (simplificação).
- **Valor de mercado:**
  - Cresce uns 4 vezes a cada 10 pontos de força; força 90 no auge vale 100 milhões.
  - O jovem com margem de crescer vale até 2,5 vezes; o valor cai com a idade a partir dos 28 (30 anos ×0,7; 32 ×0,5).
  - O contrato no fim derruba o valor (menos de 1 ano ×0,75; menos de 6 meses ×0,5). Estrela vale ×1,15.
  - Exemplos: Haaland, 160 milhões; Olise, 150; Kane, aos 32, 66.
- **Caixa:** começa com 10% do valor do elenco (147 milhões no Real Madrid). Compras saem e vendas entram. Salários e receitas vêm com as finanças, na Fase 14 (por enquanto a escala de salários é mais baixa que a dos valores).
- **Janelas reais:** compra só com a janela do país do comprador aberta. Fora dela, só jogadores livres, que podem ser contratados a qualquer hora. Um país sem janelas no banco usa as da Europa.
- **Comprar:**
  - O clube pede pelo valor: ×1,6 pelos 3 melhores do elenco, ×1,3 pelos titulares e ×1,05 pelo resto (clube rico, ×1,15 a mais).
  - Oferta de pelo menos 85% do pedido vira contraproposta.
  - O clube não vende com 18 ou menos no elenco. O jogador recusa descer mais de 8 níveis, a não ser que caiba no clube novo.
  - Contrato de 3 anos (2 depois dos 31, 1 depois dos 34), pelo salário que ele pede.
- **Vender:**
  - Na janela, o jogador à venda recebe propostas da CPU (12% por dia), de clubes de nível perto da força dele, com 80% a 110% do valor.
  - Os 5 melhores recebem propostas sem estar à venda, de vez em quando, com 110% a 150% do valor.
  - A proposta vale 7 dias.
- **Dispensar:** a rescisão custa metade dos salários que faltam. O jogador fica livre, como quem termina o contrato.
- **Interface:**
  - Aba Mercado (tecla 9): caixa e janela, propostas recebidas, busca no mundo inteiro (nome, posição, força, idade, valor, só livres), proposta com resposta na hora, à venda e transferências do clube.
  - Ficha do jogador: valor, pôr à venda e dispensar.

## Pedidos do dono em 27/11/2026: renascimento, trocas, empréstimos e a crise do clube mal administrado

- **Renascimento (feito nesta data):**
  - A lenda renasce na base de qualquer clube do mundo, sorteado com chance igual para todos, e nunca no clube de onde saiu. Antes, os clubes de nível alto tinham mais chance. A graça é um time fraco ter a sorte de ganhar um prodígio.
  - Se o sorteado for o clube do técnico, ela chega à aba Base, com a idade e a força do renascimento e o potencial do auge, mesmo com a base cheia. A promoção é decisão do técnico (teste: Modrić renasce aos 18 na base do Ipswich).
- **Trocas e empréstimos (entram na etapa 13c, com o pré-contrato e os leilões):**
  - Troca de um jogador por outro, com ou sem diferença em dinheiro para qualquer lado. Os dois clubes e os dois jogadores precisam aceitar.
  - Empréstimo nos dois sentidos: ceder ao clube da CPU e pegar emprestado.
  - Condições do empréstimo: prazo (até o fim da temporada ou de 6 a 18 meses), quem paga o salário (ou a divisão), taxa de empréstimo e opção de compra com valor fixo.
  - O emprestado volta no fim do prazo. A CPU também empresta jovens para dar minutos.
- **A crise do clube mal administrado (Fase 14, finanças e estádio), com o efeito cascata pedido:**
  - **Receitas:**
    - Bilheteria pelo público real: cai com a fase ruim, com o preço alto e com o estádio velho, e sobe com as vitórias e os títulos.
    - Sócio-torcedor, que também foge na crise.
    - Premiações de campeonato e copa.
    - Cotas de TV pela divisão.
    - Patrocínio pela reputação: com o clube em baixa, os contratos encolhem ou vêm piores.
    - Vendas de jogadores.
  - **Despesas:** salários todo mês, manutenção do estádio, obras, olheiros e estrutura da base, juros.
  - **No vermelho:**
    - O caixa negativo vira dívida.
    - Sem dinheiro no dia do pagamento, os salários atrasam: a moral desaba, os jogadores pedem para sair e recusam renovar, e os melhores vão embora de graça.
    - Aí vêm menos vitórias, menos público e menos dinheiro, e a bola de neve segue.
    - Punições da liga em dívida grave: proibição de contratar e perda de pontos onde a vida real faz isso.
  - **A saída: empréstimo bancário.**
    - O técnico vê quanto precisa e decide quanto mais pegar para investir (elenco, estádio, base).
    - Escolhe o prazo; a parcela mensal vem com juros. O limite e a taxa dependem do tamanho do clube e da dívida que já tem, e o juro sobe com o risco.
    - Pagando em dia e voltando a ter resultado, o clube se recupera. Atrasando, a dívida cresce e o crédito acaba, até afundar de vez.
  - **CPU:** os clubes da CPU passam pelo mesmo ciclo, de forma simplificada, para o mundo ter ascensões e quedas.

## Mercado aquecido entre os clubes da CPU e o jogo duro na venda (etapa 13b, 27/11/2026)

- **Jogo duro na venda (regra do dono em 27/11/2026):**
  - Ninguém é intransferível só por ser bom. O clube decide pela própria situação e pelo peso do jogador, na mesma regra para o técnico e para a CPU.
  - O pedido parte do valor de mercado: craque (os 3 melhores do elenco) ×1,6, titular (até o 11º) ×1,3, reserva ×1,05; prodígio (até 21 anos, potencial 85 ou mais) ×1,3 a mais; clube rico (nível 85 ou mais) ×1,15.
  - Precisar de dinheiro baixa o pedido em até 35%: vender arruma as contas e reforça o time todo.
  - Fora da briga, o clube faz jogo duro com estrela e prodígio (o pedido alto), mas vende quem chega ao pedido. Oferta de 85% ou mais vira contraproposta.
  - **Intransferível só com os três fatores juntos:** o jogador é peça-chave (craque, ou prodígio titular), o clube briga pelo título (entre os 3 primeiros da 1ª divisão com 5 jogos ou mais; antes disso, a elite de nível 85 ou mais) e não precisa de dinheiro (menos de 30%). Mesmo assim, uma proposta absurda, de 3 vezes o valor, abre a conversa.
  - Até as finanças da Fase 14, "precisa de dinheiro" é uma estimativa: um aperto sorteado por clube e temporada (crise em 18% dos clubes pequenos, 10% dos médios e 5% dos grandes) menos o saldo das vendas e compras do clube na temporada. Na Fase 14, entra o caixa de verdade.
- **Mercado aquecido entre os clubes da CPU:**
  - Nas janelas do país, cada clube vai ao mercado de vez em quando: 1,2% por dia os grandes, 0,8% os médios e 0,4% os pequenos. Isso dá umas 1.500 transferências por ano no mundo.
  - O clube acha a posição mais fraca para o nível dele (o titular de um 4-4-2) e só às vezes compra sem buraco.
  - Separa um orçamento de 15% do valor do elenco, menos o quanto precisa de dinheiro.
  - Procura um jogador de até 31 anos, pelo menos 3 pontos melhor que o titular e no máximo 6 acima do nível do clube, que aceite o clube (não desce muito de nível) e que o vendedor libere pela regra acima dentro do orçamento. Um livre que resolve vem de graça.
  - O vendedor não fica com menos de 18 no elenco.
  - Grandes transferências (estrela ou 40 milhões ou mais) viram notícia, até 4 por dia.
- **Elencos:** na janela, quem passa de 30 dispensa os mais fracos (e mais velhos), que viram livres. Lendas que sobem e garotos da base não incham mais os elencos.
- **Salvamento:** no 1º de julho, a lista de transferências fica só com a última de cada jogador, o histórico do clube do técnico e as da temporada.
- **Desempenho:**
  - O índice do mundo por posição é refeito uma vez por semana, ordenado pela força, e os candidatos são sorteados na faixa.
  - A posição nas ligas e o saldo de compras e vendas dos clubes são calculados uma vez por dia.
- **Goleiros:** o clube não vende goleiro se ficar com menos de 2. Quem fica sem o mínimo numa posição (2 goleiros, os titulares do 4-4-2) vai ao mercado na certa até achar alguém.
- **Teste de 10 temporadas só com a CPU** (`npx tsx scripts/simular-temporadas.ts 10`; o técnico só escala o automático e renova os contratos):
  - Elencos entre 18 e 30 jogadores (média 25,8) o tempo todo, e nenhum clube sem goleiro.
  - Os 11 melhores dos 20 clubes mais fortes passam de 86,6 para 89,4 e se estabilizam a partir de 2033.
  - Cerca de 1.200 a 1.600 transferências por ano, com 5 a 45 livres por vez.
  - A lista guardada passa de 11.800 transferências, e o salvamento vai de 5,3 para 8,5 MB.
  - A simulação leva uns 57 segundos por temporada. Fica a anotação para otimizar (simulação num worker e o resto) no polimento da Fase 16.

## Pré-contrato, empréstimos, trocas e leilões (etapa 13c, 27/11/2026)

- **Contrato da CPU que renova sozinho:** quando o contrato do banco acaba, o clube renova por 2 a 4 anos (sempre o mesmo número para o mesmo jogador, sem sorteio), e assim por diante. Sem isso, a partir de 2027 o mundo inteiro ficaria com contrato vencido (o valor caía a 30%) e o pré-contrato não teria sentido. Só o pré-contrato tira o jogador na hora da renovação.
- **Pré-contrato:**
  - Com jogador de outro clube nos últimos 6 meses do contrato dele, a qualquer hora (sem janela) e sem pagar nada ao clube. Ele chega no dia seguinte ao fim do contrato, com 3 anos de contrato novo e o salário combinado.
  - O reserva assina pelo salário que pede. O titular do clube dele quer 25% a mais, a não ser que vá para um clube maior (3 pontos de nível ou mais). O jogador também não desce muito de nível, como na compra.
  - A CPU faz o mesmo com o técnico, mas nunca de surpresa (pedido do dono, 27/11, como no PES e no FIFA). No último ano de contrato (9 meses ou menos), um clube interessado primeiro **sonda** o jogador:
    1. A diretoria avisa ("o clube X está sondando fulano; renove para segurá-lo"). Se a janela do clube estiver aberta, ele também faz uma proposta para levar agora, pagando 85% do valor.
    2. Uma semana depois, o próprio jogador vem conversar: tem a proposta e quer saber se o clube conta com ele. Dá um prazo para a renovação, de pelo menos 3 semanas e nunca antes de entrar nos 6 meses finais. O avanço até o próximo jogo para nesse dia e 7 dias antes do prazo, com um lembrete.
    3. Um painel no topo da carreira mostra a conversa até o técnico decidir: renovar ali mesmo (com a proposta na mão, ele pede 15% a mais de salário) ou liberar o jogador para acertar com o outro clube. Insatisfeito (moral abaixo de 25), ele não renova, e o caminho é vender ou deixar sair.
    4. Sem renovação até o prazo, ele assina o pré-contrato e sai de graça no fim do contrato.
  - Quem está contente (moral 45 ou mais) só é sondado por clube do mesmo tamanho ou maior. A chance de sondagem segue o peso no elenco (craque 1,5 vez, reserva metade).
- **Empréstimos nos dois sentidos:**
  - **Pegar emprestado:** o dono cede reservas e jovens titulares (até 23 anos, se não estiver brigando pelo título), nunca o craque, e não empresta com o elenco curto. O técnico vê as condições e fecha:
    - prazo: até o fim da temporada do clube ou até o fim da próxima;
    - taxa: de 4% a 12% do valor por temporada, mais alta quando o dono precisa de dinheiro;
    - parte do salário paga pelo técnico: de 60% a 100% (o dono rico ou apertado quer tudo);
    - opção de compra: o valor com 25% de folga (no prodígio, 30% a mais, e só se o dono precisar de dinheiro). O técnico escolhe levar ou não, e exerce com a janela aberta.
  - O emprestado não renova contrato, não vai à venda, não é dispensado e volta ao dono no dia seguinte ao fim do empréstimo.
  - **Emprestar:** o técnico oferece o jogador pela ficha. Na janela, clubes onde ele jogaria (nível de 8 pontos abaixo a 3 acima da força dele) mandam propostas com taxa, parte do salário, prazo e às vezes opção de compra. O passe e o contrato continuam do técnico. No fim, o clube exerce a opção (60% de chance) se o jogador se firmou lá; senão ele volta.
  - **A CPU empresta os garotos:** clubes de nível 70 ou mais cedem, na janela, jovens de até 21 anos que não jogam (força 8 abaixo do nível do clube, com margem de crescer) a clubes do nível deles, até o fim da temporada. Dá uns 100 empréstimos por ano.
- **Trocas:**
  - Até 3 jogadores do técnico pelo alvo, com diferença em dinheiro para qualquer lado (o clube só paga a diferença com dinheiro que tem). Precisa das janelas dos dois clubes abertas e de vaga nos dois elencos.
  - O clube decide pela mesma regra da venda (situação, peso do jogador, intransferível), contando o que recebe pelo valor que tem para ele: quem serve ao nível do clube vale 100%, quem fica um pouco abaixo 70%, o fraco 35%, e o de 32 anos ou mais vale 30% a menos. Quem chega conta no tamanho do elenco e nos goleiros.
  - A tela mostra quanto o clube vê na oferta, quanto pede e quanto falta em dinheiro. O alvo e cada jogador oferecido precisam aceitar o clube novo.
- **Leilões:**
  - O técnico leiloa um jogador com a janela aberta, com o lance mínimo que escolher. O leilão fica aberto 4 dias e o maior lance válido leva.
  - Clubes da CPU em crise (precisam muito de dinheiro) leiloam um titular, com mínimo de 60% do valor; até 4 leilões da CPU abertos por vez. O técnico dá lances na aba Mercado (5% acima do maior, no mínimo).
  - Cada clube da CPU vai até um teto fixo por leilão (de 1 a 1,4 vez o valor) e dentro do orçamento. Quando cobrem o lance do técnico, vira notícia.
  - No fechamento, o lance do técnico só vale com janela aberta, caixa e vaga no elenco; senão passa para o seguinte. O clube da CPU que ficou com o elenco curto desiste.
- **Fora do mercado comum:** emprestados, com pré-contrato e em leilão não são comprados nem dispensados pela CPU nem comprados pelo técnico.
- **Teste de 10 temporadas só com a CPU** (o técnico automático agora renova antes dos 6 meses finais, como pede o aviso):
  - Elencos entre 18 e 31 em janeiro (17 no começo de julho, depois das aposentadorias e antes da janela; quem passa de 30 dispensa na janela seguinte), média 25,8, e nenhum clube sem goleiro.
  - Uns 100 empréstimos e 50 a 70 leilões por ano no mundo, com 70 a 110 empréstimos em andamento por vez; o total passa a 1.500 a 1.900 transferências por ano.
  - Os 11 melhores dos 20 clubes mais fortes vão de 86,6 a 89,5 e se estabilizam.
  - O salvamento termina com 8,7 a 9,3 MB, e a simulação leva uns 55 segundos por temporada.

## Finanças de verdade (etapa 14a, 27/11/2026)

- **Escala real dos salários:** 2 milhões por mês na força 90, uns 4,2 vezes menos a cada 10 pontos (476 mil na 80, 113 mil na 70, 27 mil na 60, 6 mil na 50). Antes a escala era uns 6 vezes mais baixa que a dos valores de mercado. A mudança vale para os contratos do banco, as renovações, o pré-contrato e a rescisão.
- **Receita anual pelo nível econômico e pelo país:** o nível econômico é metade o nível do clube (tamanho, torcida, história) e metade a força média dos 11 melhores do elenco, então time que melhora ganha mais (prêmios, público, patrocínio) e o que se desmancha perde. A receita é de 750 milhões no nível econômico 90, uns 3 vezes menos a cada 10 pontos, vezes a economia do país: Premier League 1,3; Arábia Saudita 1,2; Espanha e Alemanha 1,1; Itália 1; França e EUA 0,9; Portugal, Holanda, México e Turquia 0,8; Brasil 0,75 (era 0,65 na 14a; com a receita pelo elenco, o Flamengo ficava abaixo da realidade); Argentina 0,55; o resto 0,65. A folha fica perto de metade da receita em todos os níveis (mais folgada na Inglaterra e na Arábia, mais apertada na Argentina).
- **Clube do técnico, todo dia 1:**
  - Entram cotas de TV (30% da receita anual, divididos por 12), patrocínio (22%) e comercial (6%).
  - Saem salários (os contratos do elenco; o emprestado a outro clube custa só a parte que o técnico paga), estrutura e funcionários (20%), manutenção do estádio (meio jogo de casa cheia) e olheiros.
  - Uma notícia fecha o mês com os salários, as receitas e o saldo fixo.
- **Bilheteria em cada jogo em casa:**
  - O público vem da reputação do clube (35% da capacidade na reputação 1, 85% na 5), e a moral do time soma ou tira até 20 pontos.
  - O ingresso médio sobe com o nível (80 no nível 90, 35 no Flamengo) e com a economia do país. O amistoso leva metade do público pela metade do preço.
  - Preço por setor, sócio-torcedor e obras ficam para a etapa do estádio.
- **Premiações:** título e vice pagam parte da receita anual, com o vice levando a metade: liga 10%, continental 12%, mundial 8%, copa nacional 4% e estadual 2%.
- **Aba Finanças (tecla 0):** caixa, receita anual estimada, folha, o que entra e sai todo mês, estádio (público esperado e renda por jogo), extrato dos últimos 12 meses (com bilheteria, premiações, vendas e compras) e os maiores salários.
- **Caixa de cada clube da CPU:**
  - Começa sorteado em parte da receita anual. A maioria tem folga; 5% a 18% (mais nos pequenos) começam no vermelho.
  - Todo dia 1 recebe 78% da receita do mês (10% a mais para os 3 primeiros da 1ª divisão, 8% a menos da 15ª posição para baixo) e paga a folha pela força atual e a estrutura (20%; no vermelho, o clube corta gastos e cai a 8%). Compras e vendas mexem no caixa no dia.
  - O teto é 60% da receita anual: acima disso, o dono investe ou retira.
- **"Precisa de dinheiro" vem do caixa:** com 4 meses de receita ou mais de folga, nada; no zero, 0,6; com 2,7 meses no vermelho, 1. A estimativa da etapa 13b (aperto sorteado por temporada menos o saldo de vendas) saiu. O orçamento de compra da CPU agora também respeita o caixa (até 80% dele, sem passar de 15% do valor do elenco).
- **Fica para as próximas etapas:** dívida, salários atrasados e o efeito cascata, punições e empréstimo bancário com juros para o técnico e para a CPU (14b); ingressos por setor, sócio-torcedor, obras, naming rights e o resto do estádio (14c).
- **Teste de 4 temporadas só com a CPU:** clubes da CPU no vermelho caem de 18% (sorteio inicial) para 9% a 11% e ficam estáveis. Com o tempo, uns 70% têm folga de 4 meses de receita ou mais. Elencos de 18 a 30, nenhum clube sem goleiro, e uns 45 segundos por temporada.

## Conversas com os jogadores e cobranças da diretoria (pedido do dono, 27/11/2026)

Antecipado da Fase 15, no estilo do PES e do FIFA: o vestiário e a diretoria falam com o técnico, e cada resposta mexe na moral e no humor dos jogadores e na confiança da diretoria.

- **Conversas dos jogadores** (depois de cada jogo, no máximo uma nova por jogo, até 3 esperando e o mesmo jogador só volta depois de 40 dias):
  - **Quer sair:** o insatisfeito (moral abaixo de 25) pede para ser negociado. "Vou te negociar" põe na lista de venda (moral +10) e vira promessa: tirar da lista depois é traição (moral −15). "Você fica" derruba a moral (−10).
  - **Quer jogar:** a promessa da base (até 22 anos, com 6 pontos de potencial a crescer) depois de 4 jogos fora, ou o reserva quase titular depois de 6, pede chances. As respostas:
    - "Prometo mais minutos" (moral +8): ele precisa jogar 2 dos 5 jogos oficiais seguintes. Cumprida, moral +10; quebrada, −20 e humor em baixa.
    - "Espere a sua vez": moral −8.
    - "Vamos te emprestar": oferece por empréstimo, moral +4.
  - **Cansado:** quem joga 60 minutos ou mais com condição abaixo de 70% reclama. "Vou te poupar" (moral +4) promete no máximo 45 minutos no jogo oficial seguinte (cumprida +4, quebrada −12). "Preciso de você em campo" custa −6.
  - Cada conversa espera 7 dias. Sem resposta, o jogador se sente ignorado (moral −10).
- **Diretoria:**
  - **Metas da temporada:** quando a liga começa, a diretoria define a meta pela força do clube entre os participantes, e também pede contas no azul:
    - os 2 mais fortes: brigar pelo título (até o 2º);
    - o primeiro quarto: vaga (até a posição de um quarto da tabela);
    - até dois terços: campanha tranquila (até a metade + 1);
    - o resto: não cair (até 4 posições do fim).
  - **Confiança (0 a 100, começa em 60):**
    - Vitória +2, derrota −2,5. Vencer um clube bem mais forte vale +2 a mais; perder para um bem mais fraco, −2 a mais.
    - Todo mês, com 8 jogos ou mais, estar dentro da meta dá +3 e estar mais de 3 posições abaixo dá −4. Caixa negativo, −3.
    - No fim da liga, meta cumprida dá +15; não cumprida, −20.
  - **Cobranças:** abaixo de 40, a diretoria cobra reação (com a posição e a meta); abaixo de 25, dá um ultimato. A partir de 80, elogia. Cada aviso vem no máximo uma vez a cada 30 dias.
  - A demissão fica para a Fase 15, junto com os convites de outros clubes.
- **Na tela:** as conversas ficam num painel no topo da carreira, com as respostas e uma dica do efeito de cada uma. O avanço até o próximo jogo para quando a diretoria fala. A aba Início ganhou o quadro da diretoria, com a barra de confiança, a meta, a posição atual e as promessas em andamento.

## Pedidos do dono em 27/11/2026 (tarde): ingressos sem abuso e o ritmo das fases

- **Regra de trabalho:** quando o dono pede algo que já está planejado para outra fase, não é para antecipar. O pedido é anotado no item da fase, somado ao que já estava planejado, e feito na fase prevista. As conversas com os jogadores e a diretoria já tinham sido feitas antes do tempo; elas ficam como estão, e a ampliação vai para a Fase 15 (abaixo). A regra está no `CLAUDE.md`.
- **Ingressos sem dinheiro infinito (etapa do estádio, 14c):** hoje o preço do ingresso é fixo, calculado pelo jogo, então ainda não há como abusar. Quando o técnico puder mexer no preço (setores e sócio-torcedor), entram as travas:
  - **Preço justo:** cada clube tem um preço que a torcida aceita, pelo nível, pela economia do país, pela reputação, pela fase do time (vitórias, posição) e pela importância do jogo (clássico e final valem mais; amistoso, menos).
  - **A torcida recusa o preço alto:** acima do justo, o público cai cada vez mais rápido (elástico), então a renda tem um máximo perto do preço justo e cai depois dele. Cobrar o dobro esvazia o estádio e rende menos.
  - **Abuso tem custo:** preço muito acima do justo por várias rodadas gera protesto. A moral do time em casa cai (menos apoio), a reputação com a torcida baixa, o sócio-torcedor cancela e a diretoria reclama.
  - **Reajuste com limite:** o preço sobe no máximo uns 20% por mês (o clube não dobra o ingresso de uma rodada para outra), e o sócio-torcedor paga um valor fixo por temporada, com desconto.
  - **Preço baixo:** enche o estádio e anima a torcida (mais moral em casa), com renda menor. A escolha passa a ser estratégia, não uma fonte de dinheiro sem fim.
- **Conversas ampliadas (Fase 15, com a carreira):** pedido de aumento de salário, reclamação da posição em campo, conflitos no vestiário, líderes do elenco, jogador pedindo para ser capitão, imprensa (entrevistas antes e depois dos jogos, com respostas que mexem na moral e na torcida) e a demissão e os convites de outros clubes, que já estavam planejados.

## Crise do clube mal administrado e empréstimo bancário (etapa 14b, 27/11/2026)

- **Salários com prioridade:** todo dia 1, depois das receitas e despesas fixas, o clube paga os salários; depois, as parcelas do banco. Sem caixa para a folha inteira, os salários do mês atrasam (nada é pago e a dívida com o elenco acumula).
- **O efeito cascata, mês a mês com salário atrasado:**
  - A moral de todo o elenco cai 8 pontos. Insatisfeitos pedem para sair (as conversas), rendem menos e o público cai junto com a moral do time.
  - Ninguém renova contrato enquanto houver atraso.
  - Os patrocinadores desconfiam: o patrocínio cai 15% enquanto houver atraso ou caixa negativo.
  - A diretoria perde 5 pontos de confiança por mês (além dos 3 do caixa negativo).
  - Com 2 meses, a liga proíbe contratar (compras, livres, empréstimos, trocas, leilões, pré-contrato e opção de compra). A dívida grave (caixa negativo de mais de metade da receita anual) também proíbe.
  - Com 3 meses, cada um dos 5 melhores do elenco tem 30% de chance por mês de rescindir na Justiça e sair de graça (nunca deixando o elenco abaixo de 18).
  - A partir de 4 meses, a liga tira 3 pontos por mês, até 12 na temporada. A punição entra na tabela de verdade.
  - Pagar todos os atrasados acaba com a crise. Isso acontece sozinho, no dia em que houver caixa, e a moral sobe 5.
- **Empréstimo bancário (aba Finanças):**
  - Limite de metade da receita anual, menos o que já se deve ao banco.
  - Juros pelo risco: 0,8% ao mês para o clube saudável, subindo 2 pontos para cada receita anual de dívida (bancária mais caixa negativo), até uns 3,8%.
  - Prazos de 12, 24, 36 ou 60 meses, com parcela fixa (tabela Price) e a simulação da parcela e do total antes de fechar. A parcela sai todo dia 1, depois dos salários.
  - Parcela sem caixa atrasa, com multa de 2% e juros sobre o saldo. Com 3 atrasos, o crédito acaba. Crédito também é negado com caixa negativo maior que a receita de um ano.
  - Dá para quitar antes, pagando o saldo. O extrato mostra o crédito que entrou e as parcelas.
  - A recuperação vem de pagar em dia, vender, cortar a folha e voltar a ganhar (a receita acompanha a força do elenco e a moral do time). Atrasando, a dívida cresce até afundar de vez.
- **Clubes da CPU, de forma simplificada:**
  - Com o caixa negativo em mais de 30% da receita, o clube pega 35% da receita no banco, em 36 parcelas a 1,5% ao mês, e paga a parcela todo mês.
  - Se afundar mais de 60% mesmo assim, atrasa salários e cada um dos 2 melhores tem 30% de chance por mês de rescindir e sair de graça, sem deixar o elenco abaixo de 20. Vira jogador livre no mercado, e o clube perde força, receita e folha, até se reequilibrar ou cair.
  - A perda de pontos da CPU fica para depois.
- **Teste de 4 temporadas só com a CPU:**
  - De 75 a 290 clubes com dívida no banco ao mesmo tempo, e de 5 a 30 rescisões por ano.
  - O vermelho estável em 9% a 12%.
  - Elencos de 18 a 31. Na primeira versão, sem o piso, as rescisões deixavam elencos com 9 jogadores; daí o piso de 20.

## Pedidos do dono em 27/11/2026 (fim da tarde)

- **Demissão e convites (anotado para a Fase 15, já estava planejado):** a confiança da diretoria, as metas e o ultimato que existem agora são a base. Na Fase 15:
  - **Demissão:** quando tudo dá errado (confiança no fundo depois do ultimato, meta muito longe, crise financeira), o técnico é demitido. Ele vira técnico sem clube e espera convites, como no PES e no FIFA.
  - **Convites:** técnico com temporadas muito boas (metas batidas, títulos, confiança alta, reputação subindo) recebe propostas de outros clubes e de seleções, de nível compatível com a reputação dele. Ele aceita (troca de clube no meio da carreira) ou recusa. O demitido recebe convites de clubes menores.
  - Entra junto com o que já estava planejado na fase: reputação do técnico, rankings, prêmios, clube e seleção ao mesmo tempo, as conversas ampliadas e a imprensa.
- **Aposta na base na crise (corrige a 14b, feito agora):** o mínimo de 20 jogadores nas rescisões da CPU era um remendo. Agora a CPU faz o que um clube quebrado faz de verdade:
  - Na crise (caixa negativo de mais de 30% da receita, mesmo depois do banco), o clube corta a folha. Rescinde com o salário fora da realidade dele (mais de 6% da receita do mês), um por mês, e aposta na base, subindo garotos de 17 a 19 anos (fracos e baratos) até ter 22 jogadores, no máximo 3 por mês. A folha cai bem abaixo da de antes.
  - Afundando (mais de 60% no vermelho), os melhores que sobraram ainda podem rescindir na Justiça (30% cada, os 2 seguintes por mês).
  - Qualquer clube da CPU com menos de 18 jogadores sobe garotos da base até completar. Por isso a saída em massa (rescisões, vendas) não deixa mais ninguém desfalcado.
  - Os garotos são do país do clube, na posição que mais falta, com potencial pelo nível do clube. Crescem pela idade, como os da base do técnico, e param aos 36. Vivem no salvamento em `garotosCpu` e podem ser comprados e vendidos como qualquer jogador.
  - O clube do técnico já podia fazer o mesmo: promover a base pela aba Base e dispensar ou vender quem pesa na folha. A rescisão na Justiça do clube do técnico continua sem deixar o elenco abaixo de 18.
  - **Teste de 4 temporadas só com a CPU:** elencos de 20 a 31 (antes chegavam a 9). De 28 a 120 rescisões por ano viram jogadores livres que o mercado recoloca. O vermelho continua estável em 8% a 10%.

## Estádio (etapa 14c, 27/11/2026)

- **Ingressos por setor:**
  - Três setores com parte fixa da capacidade: popular (50%), central (38%) e camarote (12%).
  - O preço justo de cada setor parte do ingresso médio (0,6 vez no popular, 1 no central, 3 no camarote). Ele sobe com a fase do time (a moral) e com o peso do jogo: amistoso vale metade; jogo continental ou mundial, 20% a mais; fase final de copa, 30% a mais.
  - Os preços começam no justo, e o técnico escolhe os seus com a previsão de público e renda na tela.
- **As travas pedidas pelo dono:**
  - Acima do justo, o público cai com elasticidade 2,2 (o dobro do preço leva uns 22% do público). Abaixo, sobe até 60% a mais, limitado aos lugares. A renda máxima fica no preço justo, então não há dinheiro infinito.
  - O preço sobe no máximo 20% por mês, sobre o do começo do mês. Baixar é livre.
  - Cobrar mais de 40% acima do justo em três jogos oficiais seguidos gera protesto, que se repete enquanto durar: a moral do time e a confiança da diretoria caem 2, e 5% dos sócios cancelam. Um jogo com preço normal alivia.
- **Sócio-torcedor:**
  - O número de sócios vem da capacidade e da reputação (de 8% a 24% da capacidade), da moral do time e da mensalidade escolhida. A mensalidade justa vale duas entradas no popular, e acima dela os sócios somem com a mesma elasticidade.
  - A mensalidade também sobe no máximo 20% de cada vez. O número de sócios anda 30% por mês em direção ao esperado.
  - Os sócios pagam todo dia 1 e entram de graça: 70% vão ao jogo e ocupam lugares do popular e do central, no máximo 60% do estádio. Exemplo: Flamengo com uns 19 mil sócios a 44 por mês.
- **Obras de ampliação:**
  - Mais 5, 10 ou 20 mil lugares, até 100 mil. O lugar custa 4 mil, ajustado pelo preço do ingresso do país.
  - O prazo vai de 6 a 12 meses. A entrada é de 30%, e o resto vai em parcelas mensais até a entrega.
  - Durante a obra, 10% do estádio fica fechado. A manutenção acompanha a capacidade nova.
- **Exigência por competição:** jogo continental exige 20 mil lugares; o Mundial, 30 mil. Sem isso, o jogo vai para um estádio alugado e a renda cai 40%.
- **Nome do estádio:**
  - De vez em quando (15% por mês, sem contrato em vigor), uma marca fictícia (nunca uma marca real) oferece de 2% a 5% da receita anual por ano, conforme a reputação, por 3 a 5 anos.
  - Aceitando, o estádio passa a se chamar "Marca Arena" e a parcela entra todo mês. No fim do contrato, volta o nome original.
- **Eventos:** de vez em quando (25% por mês) chega uma proposta de show, festival ou jogo beneficente, para dali a 2 a 6 semanas, com renda pela capacidade e pelo preço. Aceitando, a renda entra no dia do evento.
- **Na tela:** tudo fica no painel do estádio da aba Finanças. O extrato ganhou as linhas de sócios, nome do estádio, eventos e obras.
- **Correção da 14a:** a premiação de título continental pagava como copa nacional (4% em vez de 12%), porque comparava o escopo "continental", que não existe (o certo é "confederacao").
- **Fica para depois:** arena nova (estádio novo com financiamento) e aluguel do estádio a outros clubes.

## Arena nova, aluguel e o dinheiro dos amistosos (etapa 14d, 27/11/2026)

- **Arena nova (painel do estádio):**
  - Capacidade de 30, 45, 60 ou 80 mil lugares. O lugar custa 1,6 vez o da ampliação. O prazo vai de 24 a 36 meses. Exemplo: Flamengo, 45 mil lugares por uns 370 milhões em 31 meses, ao lado do estádio velho.
  - **Ao lado** do estádio velho: 25% mais cara, mas o time segue jogando em casa.
  - **No lugar** do estádio velho: mais barata, mas até a entrega o time joga em estádio alugado, com renda 40% menor.
  - **Financiamento próprio:** até 80% do custo, a 0,6% ao mês, em 60 ou 120 meses. Entra como empréstimo de longo prazo, com parcelas, atrasos e quitação como os do banco. A entrada é de 20% do custo (menos, se quase tudo for financiado), e o resto sem financiamento vai em parcelas mensais da obra.
  - Na inauguração: capacidade nova, nome escolhido pelo técnico (ou "Arena" mais o nome do clube) e arena moderna, que enche 5 pontos a mais e aceita ingresso 15% mais caro. Um nome vendido a patrocinador continua valendo por cima.
- **Aluguel do estádio:** entre as propostas de eventos, um clube do mesmo país com estádio bem menor (menos da metade) pode querer mandar um jogo grande no estádio do técnico. Paga 20% de uma casa cheia. Durante a obra da arena no lugar não há eventos nem aluguel.
- **O dinheiro dos amistosos** (os amistosos já eram marcados pelo técnico desde a Fase 7):
  - **Cachê:** o clube bem maior (3 pontos de nível ou mais) cobra para jogar, de 0,1% a 0,6% da receita anual dele, conforme a diferença. O técnico recebe quando visita um clube menor e paga quando recebe um clube bem maior em casa; a bilheteria do jogo em casa continua dele. A tela de marcar amistoso mostra o cachê antes de confirmar, e a agenda mostra o de cada amistoso.
  - **Convites de excursão:** de vez em quando (30% por mês, até 2 abertos), um clube de outro país, de nível parecido, convida para um amistoso em campo neutro dali a 2 a 6 semanas, com cachê de 0,3% a 0,8% da receita anual. Aceitando pela aba Jogos, o jogo entra na agenda; sem bilheteria, só o cachê.
  - O extrato ganhou a linha "Cachês de amistosos".
- **Fase 14 concluída.** Salários e receitas reais, crise e banco, conversas e diretoria, estádio completo e amistosos. A perda de pontos da CPU fica para depois.

## Carreira do técnico: reputação, demissão e convites (etapa 15a, 27/11/2026)

- **Plano da Fase 15**, juntando o que estava planejado com os pedidos do dono:
  - 15a: reputação, demissão e convites de clubes, com a troca de clube no meio da carreira (esta etapa).
  - 15b: seleção, com convites para técnico de seleção, clube e seleção ao mesmo tempo, convocação escolhida à mão e os jogos da seleção.
  - 15c: rankings de técnicos e clubes, prêmios da temporada e notícias.
  - 15d: conversas ampliadas (aumento, posição em campo, vestiário, capitão) e imprensa.
- **Reputação de 0 a 100:**
  - Faixas: municipal (até 19), estadual (20), nacional (40), continental (60), mundial (80) e lenda (95).
  - Começa pelo tamanho do clube assumido: nível menos 25, entre 10 e 75.
  - Sobe com títulos (estadual 2, copa 5, liga 8, continental 12, mundial 15), meta cumprida (4) e vitória oficial (0,15).
  - Cai com meta perdida (3), derrota oficial (0,1), demissão (6) e o esquecimento: todo 1º de janeiro, 1 ponto acima de 30.
- **Demissão:**
  - Acontece com a confiança da diretoria abaixo de 10 (o ultimato abaixo de 25 já avisava) ou com 6 meses de salários atrasados.
  - O técnico recebe na hora de 2 a 4 convites de clubes menores, metade do próprio país quando dá, abaixo do nível do clube e do que a reputação alcança.
  - O tempo não anda até ele escolher um. Um período sem clube, esperando convites melhores, fica para depois: hoje todo o jogo gira em torno do clube do técnico.
- **Convites de quem vai bem:**
  - Todo dia 1, com a confiança em 70 ou mais: 12% de chance, ou 30% nos 60 dias depois de um título ou meta cumprida.
  - Vêm de clubes 2 pontos de nível acima ou mais, até o nível que a reputação alcança (45 mais metade da reputação), metade das vezes do próprio país. Valem por 14 dias, até 2 abertos.
  - Aceitar troca de clube na hora (com confirmação); recusar não custa nada.
- **Troca de clube no meio da carreira:**
  - O clube antigo vira da CPU. Os garotos que o técnico promoveu ficam lá, como garotos da CPU. O caixa, menos a dívida no banco, vira o caixa da CPU dele. Empréstimos e leilões seguem como da CPU, e quem saiu no fim do contrato vira transferência.
  - No clube novo, o técnico começa com o caixa do clube e zera diretoria, metas, estádio, finanças, conversas, promessas, vendas, propostas, contratos negociados e amistosos marcados.
  - Os garotos que a CPU já tinha subido da base no clube novo ficam (herdados).
  - A reputação e o histórico de passagens (jogos, vitórias, empates, derrotas, títulos e motivo da saída) acompanham o técnico.
- **Na tela:**
  - O painel no topo mostra os convites (aceitar ou recusar) e, na demissão, a escolha obrigatória.
  - A aba Início ganhou o quadro do técnico: reputação, faixa, até que nível chegam os convites e as passagens.
- **Teste numa carreira real:** Arsenal com a confiança forçada a 5. Veio a demissão e dois convites (Botev Vratsa e Sporting San Miguelito); o tempo ficou parado até a escolha. Depois veio a troca para o Botev e 90 dias de jogos sem erro, com o Arsenal seguindo na CPU com o elenco inteiro.

## Correções pedidas pelo dono: troca de funções e jogadores indisponíveis (27/11/2026)

- **Trocar dois jogadores de lugar:**
  - Soltar um jogador em cima de outro no campo troca os dois de vaga, e cada um assume a posição e a função da vaga do outro. Vale no pré-jogo, no amistoso e no meio da partida, sem gastar substituição.
  - Durante o arraste, o jogador que vai ser trocado ganha um anel tracejado amarelo. Soltar longe de todos continua só mudando o lugar.
- **Funções do meio central:** volante, meio-campista e meia agora se trocam entre si em qualquer vaga do meio central. Antes, quem estava na faixa do volante não podia virar meia, e quem estava na faixa do meia não podia virar volante. A CPU não muda: ela escolhe a melhor função da posição da vaga.
- **Lesionado, suspenso ou convocado escalado:**
  - O botão "Começar o jogo" fica bloqueado e um alerta lista quem não pode jogar, dizendo se está entre os titulares ou no banco.
  - O alerta tem um botão que coloca os melhores disponíveis no lugar deles.
  - A escalação automática da carreira também pula quem não pode jogar.
  - Antes, o jogo começava normalmente e o motor trocava esses jogadores sozinho na hora.
- **Lesão e expulsão no meio do jogo** (pedido feito durante esta correção):
  - Na partida ao vivo, o motor não troca mais sozinho o lesionado do time do técnico. O jogo para com um aviso.
  - O jogador continua em campo, no sacrifício, rendendo 60% (atributos e passada) e marcado com uma cruz vermelha no campo e na lista de trocas. Fica até o técnico substituí-lo ou decidir seguir com ele.
  - Na expulsão de um jogador do técnico, o jogo também para, para ele reorganizar a formação, as instruções ou as trocas.
  - "Pular para o fim" devolve a decisão ao motor: quem está machucado é trocado como antes. A simulação dos outros jogos e o time da CPU seguem como estavam.

## Correções pedidas pelo dono: campo, escalação automática, lesões e banco (27/11/2026)

- **Seleção do jogador sem o quadrado:**
  - Clicar num jogador desenhava o contorno quadrado do navegador, em branco e preto.
  - Agora só aparece o anel do jogo. O foco pelo teclado ganhou um anel azul próprio.
- **Meio-campo e ataque:**
  - A linha fixa dos 62 m deu lugar a uma faixa de transição de 58 a 80 m, que aparece mais clara no campo.
  - Dentro da faixa, o jogador mantém o setor de onde veio: o meia sobe até perto da área (que começa a 88,5 m) sem virar atacante, e o atacante recua até o meio sem virar meia.
  - Antes de 58 m é sempre meio-campo e depois de 80 m é sempre ataque. Formações prontas e salvas não mudam.
- **Escalação automática:**
  - Era gulosa, preenchendo vaga por vaga: o craque do meio podia acabar na lateral só porque rendia ali mais que o lateral.
  - Agora escolhe o conjunto que soma mais (atribuição ótima, pelo método húngaro). Quem joga fora do setor dele perde 10% nessa conta, e quem joga fora das posições em que atua de verdade perde mais 8%.
  - Vale para a CPU e para o botão do técnico. `ENGINE_VERSION` 0.40.0.
- **Lesões, cerca de 20% menos frequentes:**
  - No jogo, por minuto: 0,0001 → 0,00008. Por falta: 1% → 0,8%. No treino: 0,001 → 0,0008 por dia.
  - Medido em 400 jogos: 0,235 → 0,19 lesão por time por jogo.
- **Banco no campo:**
  - Os reservas aparecem numa faixa abaixo do campo, com a força e o nome.
  - Arrastar um jogador do campo para cima de um reserva, ou um reserva para cima de quem sai, faz a troca.
  - Vale no pré-jogo, no amistoso e no meio da partida. No meio da partida conta como substituição; sem trocas disponíveis, o banco fica apagado e explica o motivo.
- **Efeitos na CPU:**
  - A reorganização da CPU ao mudar de formação no meio do jogo usa a mesma atribuição ótima da escalação automática. Antes também era gulosa.
  - Com a escalação melhor, a CPU que vencia por um gol passou a segurar menos do que se não mexesse em nada.
  - Agora, na frente por um gol, ela cadencia o jogo a partir dos 75 minutos e só fecha a defesa (4-5-1) a partir dos 85, em vez de recuar no contra-ataque desde os 75.
  - O teste dessa reação passou de 250 para 750 jogos, porque com menos jogos a oscilação era maior que a margem.

## Técnico de seleção (etapa 15b, 28/11/2026)

- **Convites das seleções:**
  - Chegam no dia 1 de cada mês, para quem tem reputação de 50 ou mais e ainda não comanda uma seleção. A chance é de 6%, ou 18% nos 90 dias depois de um título ou de uma meta cumprida.
  - Vêm de seleções da força que a reputação alcança: a média dos 11 melhores da convocação fica de 12 pontos abaixo até 1 acima de "45 + metade da reputação". A seleção do país do clube tem mais chance.
  - Valem por 21 dias e aparecem no painel do topo e nas notícias.
- **Clube e seleção ao mesmo tempo:**
  - Aceitar não tira o técnico do clube. Ele continua com o clube e passa a comandar também a seleção.
  - Os jogos da seleção (oficiais e amistosos nas datas FIFA) entram na agenda e são jogados como os do clube: o pré-jogo tem a escalação própria da seleção (separada da do clube), o bloqueio de lesionados e a partida ao vivo.
  - A tática é a mesma do clube.
  - Um amistoso da seleção é marcado na véspera, então só aparece na agenda um dia antes.
  - Num torneio de junho e julho com a liga em andamento, os dois jogos do mesmo dia são jogados um depois do outro.
- **Convocação à mão:**
  - Na aba Seleções, o técnico escolhe de 20 a 26 jogadores do país, com pelo menos 2 goleiros, entre os 30 mais fortes de cada posição, em qualquer clube do mundo.
  - A lista vale em todo o jogo: nos jogos da seleção, na liberação dos convocados do clube e na convocação mostrada na aba.
  - "Voltar à automática" devolve a lista dos 26 melhores. Quem sai do país ou se aposenta cai da lista sozinho.
- **Confiança da federação:**
  - Começa em 60. Vitória oficial dá +6 e amistoso +3. Derrota oficial tira 9 e amistoso 4. Empate em amistoso dá +1.
  - Título dá +25 e reputação (+18 no mundial, +12 nos continentais).
  - Abaixo de 15, a federação demite o técnico da seleção, com −3 de reputação; o clube não muda. O técnico também pode deixar a seleção quando quiser.
  - A reputação ainda ganha 0,3 por vitória oficial e perde 0,2 por derrota.
- **Lesões na seleção:** quem é do clube do técnico e se machuca jogando pela seleção volta lesionado. O desgaste e os jogos pela seleção seguem a regra da etapa 11e.
- **Na tela:**
  - O botão "Jogo da seleção" aparece no dia do jogo.
  - A aba Seleções ganhou o quadro "Sua seleção": campanha, confiança, próximos jogos, convocação e os botões de escolher a lista, voltar à automática e deixar a seleção.
  - O quadro do técnico mostra a seleção atual e as anteriores.
  - Seleções aparecem com escudo nas cores do país nas listas de jogos, no calendário e na partida.
- **Teste numa carreira real:** Flamengo e Brasil. A convocação à mão bloqueou abaixo do mínimo e passou com 22. No amistoso Argentina x Brasil, o lesionado de um clube da CPU travou o início até a troca; depois veio a vitória por 2 a 1, lançada na campanha.
- **Para depois:** cartões e suspensões em jogos de seleção, o técnico só de seleção (sem clube) e o período sem emprego.

## Pedidos do dono em 28/11/2026: escalação mais limpa, avanço dia a dia, animações e sons

- **Correções feitas agora:**
  - **Banco que não abria:** clicar num reserva não fazia nada, porque o clique começava um arraste. Agora clicar e soltar abre o cartão do jogador; clicar e segurar arrasta.
  - **Elenco todo abaixo do campo no pré-jogo:**
    - Os reservas ficam na primeira fileira e quem fica fora da partida nas de baixo, até 12 por fileira.
    - Arrastar entre campo, banco e fora faz a troca, e um ponto laranja marca quem tem aviso (lesionado, suspenso, poupar).
    - A lista em tabelas continua disponível, recolhida em "Lista do elenco".
    - Na partida ao vivo, só o banco aparece, porque quem está fora não pode entrar.
  - **Cartão flutuante no lugar das listas:**
    - Clicar e soltar num jogador abre um cartão ao lado dele, com força, posições, fôlego, humor e aviso. Em campo, o cartão traz também a posição e a função, com a nota de cada uma.
    - A lista "Quem joga aqui" saiu, porque a troca agora é arrastando.
    - Esc ou o × fecha o cartão. Vale no pré-jogo, no amistoso e ao vivo.
- **Avanço dia a dia (feito agora, não estava previsto em fase nenhuma):**
  - "Ir até o próximo jogo" vira o calendário uma folha por dia, com as notícias chegando na hora num painel, em três velocidades.
  - "Parar aqui" interrompe o avanço na data para o técnico agir. Ele para sozinho no dia do jogo, numa decisão e quando chega algo que pede resposta (proposta, conversa, sondagem, convite).
  - "Pular tudo até o jogo" pede confirmação, avisando que as notícias e as respostas do caminho passam sem parar.
- **Para a Fase 16 (já prevista: revisão do visual e sons), juntando com o que estava planejado:**
  - **Transições e animações nos momentos importantes:** título (tela de campeão), jogo importante (final, decisão, clássico), troca entre o clube e a seleção, acesso e rebaixamento. A ideia é tirar o jogo do estático, como nos jogos grandes.
  - **Efeitos sonoros na partida:** apito de início, intervalo e fim, apito de cartão, comemoração e grito de gol, torcida reagindo ao perigo, como no Brasfoot. Com volume e opção de desligar.
  - A folha do calendário e a chegada das notícias já ganharam uma animação curta, que respeita a preferência do sistema por menos movimento. Ficam como base para a revisão visual.

## Banco de reservas por competição (pedido do dono, 28/11/2026)

- **O que mudou:** o banco era fixo em 9 em todo jogo. Agora cada competição tem o banco do regulamento dela, pesquisado para a temporada 2026/27.
- **Ligas e copas nacionais** (a regra do país vale para liga, copas e estaduais):

  | País           | Banco          | Fonte                                                               |
  | -------------- | -------------- | ------------------------------------------------------------------- |
  | Inglaterra     | 9              | Premier League                                                      |
  | Alemanha       | 9              | Bundesliga                                                          |
  | França         | 9 (Ligue 2: 7) | LFP: 20 na súmula da Ligue 1, 18 na Ligue 2                         |
  | Estados Unidos | 9              | MLS                                                                 |
  | Arábia Saudita | 9              | súmulas da Saudi Pro League                                         |
  | Espanha        | 12             | LaLiga                                                              |
  | Portugal       | 12             | Liga Portugal, de 9 para 12 a partir de 2026/27                     |
  | Holanda        | 12             | KNVB: 23 na súmula                                                  |
  | Brasil         | 12             | CBF                                                                 |
  | Argentina      | 12             | Liga Profesional: 11 titulares e 12 suplentes                       |
  | Itália         | 15             | Serie A: 15 linhas de reservas na súmula; Coppa e Supercoppa iguais |

- **Competições de clubes de confederação e mundiais:** 12 (Champions, Europa e Conference: 23 na súmula; Libertadores e Sul-Americana: 12 suplentes; Mundial de Clubes: 12). As outras confederações seguem o mesmo número.
- **Seleções:**
  - Fase final de torneio com listas de 26 (Copa do Mundo, Euro, Copa América, Copa Africana, Copa da Ásia, Copa Ouro): 15, todos os que não começam.
  - Eliminatórias, Nations League e repescagem: 12.
- **Amistosos:** 12. Não há regulamento, e nos amistosos de verdade o banco costuma ser cheio.
- **A conferir:** os países sem dado confirmado usam 9, o banco mais comum entre as grandes ligas. Entram aqui Turquia, México, Japão, Coreia e as divisões de baixo da Itália, entre outros. Quando um regulamento for confirmado, basta pôr o número na tabela de `reservas.ts` ou o campo `reservas` na competição (vale também no editor e nos patches).
- **No jogo:**
  - O banco do próximo jogo aparece na escalação ("banco de até 12 reservas: é a regra da LaLiga"), e a escalação automática enche até esse número.
  - O banco salvo pelo técnico é completado com os melhores disponíveis quando a competição permite mais.
  - A CPU também escala com o banco da competição.
  - O limite de 5 substituições, em até 3 paradas, não mudou.
- `ENGINE_VERSION` 0.42.0.

## Prêmios da temporada e rankings (etapa 15c, 28/11/2026)

- **Prêmios de cada liga principal** (as 207 ligas de 1ª divisão do mundo), quando a temporada do país termina:
  - **Bola de Ouro:** o craque da temporada, a maior nota.
  - **Bola de Prata:** a seleção da temporada num 4-3-3 (1 goleiro, 2 laterais, um de cada lado quando dá, 2 zagueiros, 3 do meio e 3 atacantes).
  - **Artilheiro** da liga, **revelação** (o melhor com até 21 anos) e **técnico da temporada**: quem terminou mais acima do que o elenco prometia (posição esperada pela força menos a posição final; o campeão ganha 3). O técnico humano premiado ganha 3 de reputação.
- **A nota da temporada:**
  - Força do jogador, mais gols e assistências nas competições do país (atacante 0,3 por gol e 0,15 por assistência, até 10; meio 0,35 e 0,25; defensor 0,5 e 0,3, até 6).
  - Campanha do clube: até 3,5 pela posição, mais 1 do campeão.
  - Goleiros e defensores (e um pouco o meio): gols sofridos do clube abaixo da média da liga, de −2 a +4.
  - Um sorteio de ±1,5 para a votação não ser sempre igual.
- **Só concorre quem jogou:** no clube do técnico, quem esteve em 40% dos jogos da liga (contando os jogos desde o último prêmio). Na CPU, os titulares pela força: 1 goleiro, 3 laterais, 3 zagueiros, 5 do meio e 4 atacantes de cada clube. O goleiro reserva não leva prêmio.
- **Melhor do mundo:** todo 1º de janeiro, entre os premiados das ligas no ano, pela nota, a força da liga (cada ponto acima de 70 vale 0,6), a Bola de Ouro (+2), títulos de clube no ano (Champions, Libertadores e Mundial +4; outras continentais +1,5) e da seleção (Copa do Mundo +6; Euro, Copa América e as outras +3). Sai a lista dos 10. O ano em que a carreira começou no meio fica sem prêmio, porque as ligas não foram jogadas inteiras.
- **Ranking de clubes:**
  - Pontos das últimas 5 temporadas, a mais recente com peso 1 e a mais antiga 0,2.
  - Liga: 12, 10, 8, 7, 6, 5, 4, 3, 2 e 1 do 1º ao 10º, vezes o peso da liga pela força (de 0,3 a 1,5; a Premier League perto do topo). País com Apertura e Clausura divide os pontos entre as duas.
  - Títulos (campeão e vice): Champions e Libertadores 20 e 10; outras continentais 12 e 6; Mundial de Clubes 15 e 7; Intercontinental 8 e 4; copa nacional 10 e 5; estadual 5; supercopas 3 a 4.
  - Os anos antes da carreira valem o estimado pelo nível do clube (0,6 por ponto acima de 50), até a temporada de verdade do país entrar.
- **Ranking de técnicos:**
  - Pela reputação (0 a 100), com as mesmas faixas do técnico humano.
  - Clube grande tem técnico consagrado: o da CPU parte do nível do clube menos 15 (até 82). Soma os títulos do clube na carreira (os mesmos pesos da reputação do humano), que se apagam 15% por ano, e 3 por técnico da temporada.
  - Os técnicos da CPU têm nome gerado pelo país do clube, o mesmo durante toda a carreira (o do banco, se o clube tiver).
- **Notícias:** Bola de Ouro, revelação e técnico da temporada das ligas do país do técnico. Para os jogadores do técnico: a Bola de Prata e o top 10 do mundo, e os premiados ganham 8 de moral. O melhor do mundo e a posição do técnico no ranking mundial (subiu ou caiu) saem no 1º de janeiro.
- `ENGINE_VERSION` 0.43.0 (a moral dos premiados e a reputação do técnico da temporada mudam a carreira).
- **Na tela:** aba Prêmios (tecla P), com o ranking mundial ou de um país, de técnicos ou de clubes (os 30 primeiros e a linha do técnico), os prêmios de cada liga das últimas 5 temporadas e o melhor do mundo de cada ano.

## Pedidos do dono em 28/11/2026 (madrugada)

- **Avanço do calendário mais lento:** cada dia fica na tela 5 segundos na velocidade lenta, 3 na normal e 1 na rápida (eram 0,9, 0,45 e 0,15). Uma barra abaixo da folha do calendário mostra o tempo do dia passando.
- **Avisos nas abas:** a aba responsável ganha uma bolinha com o número do que chegou desde a última visita ou espera uma ação. Abrir a aba, e sair dela, marca o que ela tinha como visto (a data fica na carreira).
  - Amarela (novidade): relatório novo do olheiro (Base), notícias do elenco (Plantel), pré-contrato assinado com um jogador do técnico (Mercado), convites de excursão (Jogos), eventos e oferta de nome do estádio (Finanças), prêmios das ligas do país e o melhor do mundo (Prêmios).
  - Vermelha (espera uma ação): propostas pelos jogadores (Mercado), escalado lesionado, suspenso ou convocado para o próximo jogo (Escalação), convocação da seleção fora das regras (Seleções) e salários atrasados (Finanças).
  - Conversas, sondagens e convites de emprego já aparecem acima das abas, em qualquer uma delas.
- **Banco e fora do jogo com posição e força:** a bolinha de quem está no banco ou fora do jogo mostra a melhor posição de campo dele (a sigla, como em campo) e a força num selo em cima, no lugar de só a força.
- **Lesionado sabe da condição dele** (correção): o jogador lesionado reclamava de não jogar como se estivesse bem.
  - Lesionado não conta jogo sem jogar: a conta zera na lesão e recomeça quando ele volta. Suspenso e convocado também não contam (a conta fica parada).
  - Não abre conversa pedindo para jogar nem reclamando de cansaço, e a conversa desse tipo aberta antes da lesão sai da lista.
  - A promessa de minutos e a de descanso esperam a volta dele: o jogo em que ele não podia jogar não conta.
  - Sem a conta de jogos parados, o lesionado também não fica de mau humor por falta de jogo.
  - `ENGINE_VERSION` 0.44.0.

## Vestiário e imprensa (etapa 15d, 28/11/2026)

Fecha a Fase 15. As conversas de 27/11 ganham os pedidos que ficaram anotados para esta fase. As regras de antes continuam: no máximo uma conversa nova do vestiário por jogo, até 3 esperando e 7 dias para responder.

- **Pedido de aumento:**
  - Quem pede: um dos 13 mais fortes, com moral 30 ou mais, que ganha menos de 70% do salário de mercado (o salário pela força; estrela, 25% a mais). O contrato precisa ter mais de 8 meses pela frente; mais perto do fim, quem resolve é a renovação.
  - "Dou o aumento": o salário vai ao de mercado até o fim do contrato atual, moral +10.
  - "Na renovação a gente conversa": moral −4. "Não vou dar aumento": moral −12 e o humor cai.
  - Dado ou negado, ele só volta a pedir depois de 300 dias.
- **Reclamação da posição:**
  - Depois de 3 jogos oficiais seguidos começando (45 minutos ou mais) fora das posições dele.
  - "Vai voltar para a sua posição" (moral +6) vira promessa: ele precisa começar 2 jogos na posição dele. Começar fora dela de novo quebra a promessa (moral −15). Jogo em que ele não começa não conta.
  - "O time precisa de você aí": moral −6.
- **Capitão e liderança:**
  - A liderança (10 a 99) sai da idade, da força, de ser estrela e de um traço de personalidade de cada jogador. O traço é o mesmo em todas as carreiras.
  - O capitão é o escolhido pelo técnico (botão "Fazer capitão" na ficha). Sem escolha, ou se o escolhido deixa o clube, é o de mais liderança que não está lesionado. O novo capitão ganha 10 de moral; o que perde a braçadeira, perde 8.
  - O capitão segura parte da queda de moral do time nas derrotas, até 30% (liderança 95).
  - Um titular de 26 anos ou mais, com moral 50 ou mais e 12 pontos de liderança acima do capitão, pede a braçadeira.
- **Briga no vestiário:**
  - Com o time de moral abaixo de 45 ou depois de perder por 3 gols ou mais: 20% de chance, menos com um capitão líder (até 70% a menos).
  - Briga o jogador de moral mais baixa com outro do grupo. Punir um: ele perde 10 de moral, o outro ganha 3 e o time ganha 3. Reunir os dois: −2 cada e +1 no time. Deixar para lá, ou não responder: −6 no time.
- **Imprensa:**
  - **Antes do jogo grande** (clássico, mata-mata ou adversário com 8 de nível acima), no dia do jogo, até a bola rolar:
    - Confiante: moral do time +3; vitória dá +3 de torcida, derrota tira 4.
    - Cauteloso: moral +1, torcida ±1.
    - Provocador: moral +4; vitória dá +5 de torcida, empate tira 1, derrota tira 6 e 2 de confiança da diretoria.
  - **Depois do jogo:** a derrota chama a imprensa em 70% das vezes quando é jogo grande, por 2 gols ou mais ou com a torcida abaixo de 45. A vitória chama em 50% das vezes quando é jogo grande ou por 3 gols ou mais. As respostas:
    - Elogiar o time: moral +3.
    - Pés no chão: moral +1, torcida +1, diretoria +1.
    - A culpa é minha: moral +3, torcida +1, diretoria −1.
    - Cobrar o elenco: moral −4, torcida +2, diretoria +1.
    - Culpar a arbitragem: moral +1, torcida +2, diretoria −2.
    - Sem resposta em 2 dias: torcida −1.
  - As entrevistas não contam no limite das conversas do vestiário e aparecem com uma faixa amarela no painel.
- **Torcida (0 a 100, começa em 60):**
  - Jogo oficial: vitória +1,5, empate −0,3, derrota −2. Clássico vale 1,5 vez; goleada, +1 ou −1,5 a mais.
  - Volta aos poucos para 60 (1% da diferença por dia).
  - Nos jogos em casa, dá de −8 a +8 de moral ao time.
  - Todo mês, abaixo de 30 tira 3 da confiança da diretoria; a partir de 80, dá 2.
  - Na aba Início, o quadro da diretoria mostra a barra da torcida e o capitão.
- **Teste de uma temporada** (respondendo sempre a segunda opção): o Sunderland teve 17 entrevistas antes de jogos e 17 depois. O Arsenal teve 16 e 18.
- `ENGINE_VERSION` 0.45.0.

## Capitão e cobradores escolhidos pelo técnico (28/11/2026)

Pedido do dono depois da etapa 15d: escolher o capitão e quem bate pênaltis, faltas e escanteios, como decisão do técnico.

- **Onde:** na aba Escalação e na tela antes do jogo, abaixo do campo, no quadro "Capitão e cobradores".
- **Capitão:** a lista vem ordenada pela liderança e mostra o valor de cada um. Trocar o capitão tem o mesmo efeito do botão "Fazer capitão" da ficha (moral +10 para o novo, −8 para o antigo).
- **Cobradores em ordem de preferência:** pênaltis (3), faltas (3) e escanteios (2). Cada opção mostra o valor do fundamento: finalização no pênalti, chute de longe na falta, cruzamento no escanteio.
  - Na partida, bate o primeiro da lista que estiver em campo. Sem ninguém da lista em campo, ou com "Automático", bate o melhor no fundamento, como antes.
  - O goleiro pode ser escolhido (o goleiro-artilheiro).
  - Os cobradores de pênalti abrem a fila da disputa de pênaltis, na ordem; depois vêm os outros pela finalização.
  - Quem deixa o elenco sai da lista sozinho. A vaga seguinte só abre com a anterior preenchida.
- A seleção do técnico tem os próprios cobradores, escolhidos na tela antes do jogo dela.
- `ENGINE_VERSION` 0.46.0.

## Capitão da seleção (28/11/2026)

Correção pedida pelo dono: toda seleção tem capitão.

- O técnico escolhe o capitão no painel da seleção (abaixo da convocação) ou na tela antes do jogo dela. A lista tem só os convocados, ordenados pela liderança.
- Sem escolha, ou se o escolhido não for convocado, o capitão é o convocado de mais liderança.
- Nas derrotas, o capitão segura até 30% da queda de confiança no técnico da seleção (pela liderança, a mesma regra do clube).
- Se o novo capitão joga no clube do técnico, ganha 6 de moral pela honra. A troca vira notícia.
- `ENGINE_VERSION` 0.47.0.

## Fase 16: etapas e checklist de paridade (etapa 16a, 28/11/2026)

- **Etapas da Fase 16:**
  - 16a: checklist de paridade com o Brasfoot (`docs/PARIDADE.md`) e o que faltava dele: atalhos, tela de Opções, renda dividida nas copas.
  - 16b: sons da partida e animações nos momentos importantes.
  - 16c: revisão completa do visual.
  - 16d: tutorial.
  - 16e: traduções para os 14 idiomas e interface da direita para a esquerda no árabe.
  - 16f: desempenho, ajuste fino da tática e testes de ponta a ponta (Marco C).
- **Checklist:** todos os itens de `docs/PESQUISA.md` têm equivalente, igual ou melhor. Os trocados por ideia melhor estão marcados: futebol mundial no lugar da liga personalizada e das divisões de 10, motor espacial, folha mensal, renascimento de lendas, banco aberto.
- **Atalhos do Brasfoot:**
  - F3 abre as Opções por cima da carreira. F4 e F9 levam a Jogos, F5 a Competições, F6 e Ctrl+F a Finanças, F7 ao Início, F8 ao Mercado e Ctrl+T ao Calendário.
  - ? mostra a lista de atalhos, e Esc fecha a janela.
  - Na partida, Espaço ou Enter pausam, e F1, F2 e F3 escolhem a velocidade lenta, normal ou rápida.
- **Opções** (pelo menu e F3), guardadas no navegador e valendo para todas as carreiras: velocidade padrão da partida, velocidade do calendário (trocar no avanço também vira a padrão) e menos movimento (corta as animações; a barra do tempo do dia fica, porque é informação). Sons e idioma entram nas Opções nas etapas 16b e 16e.
- **Renda nas copas nacionais:** dividida meio a meio entre os dois clubes, como no Brasfoot. Em casa o clube fica com metade; fora, recebe metade da renda do mandante. As duas viram notícia.
- **Vários técnicos humanos:** proposta de fazer depois do lançamento (v1.1), em "hot seat". Decisão pendente do dono.

## Sons e comemorações (etapa 16b, 28/11/2026)

- **Sons sintetizados no navegador** (Web Audio, sem arquivos de áudio, nada de terceiros):
  - Apito do juiz: um no início e no reinício, dois no intervalo, três no fim (o último longo); apito seco no cartão (dois no vermelho) e no pênalti.
  - Torcida: grito no gol do time do técnico, lamento grave no gol sofrido, "uuh" na bola na trave e barulho de fundo enquanto a bola rola. Num amistoso só assistido, a torcida é a do mandante.
  - O som do gol espera a bola chegar à rede, como o "GOL!" da tela. Quem pula para o fim só ouve o apito final.
  - Vinhetas: fanfarra e torcida no título, vinheta curta no acesso, duas notas descendo no rebaixamento e o estádio enchendo na entrada do jogo grande.
- **Telas de comemoração:**
  - **Título** do clube ou da seleção do técnico: taça, "Campeão!", o escudo e a competição, com confete nas cores do clube.
  - **Acesso e rebaixamento:** o escudo sobe (acesso) ou desce e perde a cor (rebaixamento), com a divisão da próxima temporada.
  - **Entrada do jogo grande**, ao começar o jogo: os dois escudos entram pelos lados, com "Clássico", "Jogo de ida", "Decisão", "Jogo grande" ou "Seleção em campo". A partida espera a entrada acabar (2,8 segundos ou um clique) para a bola rolar.
  - **Troca entre o clube e a seleção**, ao abrir o jogo do dia: "Data FIFA: hora de comandar a seleção" ou "De volta ao clube".
  - Título, acesso e rebaixamento esperam o "Continuar"; a entrada e a troca seguem sozinhas. Esc ou Enter fecham qualquer uma.
  - Com menos movimento (sistema ou Opções), as telas aparecem paradas e sem confete.
- **Opções:** sons (liga e desliga), volume com botão de testar, barulho da torcida durante a partida e telas de comemoração (liga e desliga).

## Pedidos do dono em 29/11/2026: cobradores, liderança, sons e placas da partida

- **Nota de cobrança** (`packages/engine/src/partida/cobrancas.ts`): bater bem uma bola parada não é um atributo só.
  - **Pênalti:** finalização 45%, frieza 25%, passe (a precisão do toque) 15% e chute de longe (a força) 15%.
  - **Falta:** chute de longe 35%, finalização 20%, passe 20%, cruzamento (a curva) 15% e armação (a leitura da barreira) 10%, mais o jeito para a bola parada.
  - **Escanteio:** cruzamento 50%, passe 25%, armação 15% e chute de longe 10%, mais o jeito para a bola parada.
  - **Frieza** (10 a 99): idade, estrela e um traço do jogador. **Jeito para a bola parada** (−6 a +6): só o traço. Os dois traços são os mesmos em qualquer carreira.
  - O motor usa a nota para escolher o cobrador automático, para a cobrança em si (pênalti, falta direta, escanteio) e para a fila da disputa de pênaltis. O quadro de cobradores mostra a nota ao lado de cada nome.
- **Liderança** (capitão): idade, força, estrela, a posição (goleiro +3, zagueiro +4, meio +2), os jogos pelo clube do técnico (até +8, um ponto a cada 20 jogos), um traço de personalidade e um pouco da frieza.
- `ENGINE_VERSION` 0.48.0.
- **Sons refeitos:**
  - A torcida é feita de vozes, não de ruído. Dezenas de vozes, cada uma no seu tom e com vibrato, passam por filtros que dão a vogal: "ô" no grito de gol e nos cânticos, "u" no "uuuh" e na reprovação, "a" no lamento.
  - O barulho de fundo junta o murmúrio das arquibancadas nas faixas da voz, a batucada (surdo, caixa e palmas, que vai e volta) e um cântico de vez em quando. Depois do gol, a batucada esquenta.
  - **Apitos:**
    - O apito do começo do jogo agora toca: ele já estava nos lances quando a tela abria.
    - O recomeço depois do intervalo espera o fim do apito duplo.
    - Falta e impedimento ganham um apito curto. O cartão ganha o apito forte da falta e, no vermelho, a reprovação da torcida.
  - **Intervalo:** a partida às vezes não parava no intervalo (quando um lance importante caía no último segundo do tempo). Corrigido: agora para sempre.
  - **Quase:** o "uuuh" das duas torcidas no chute para fora, na defesa difícil e, mais forte, na trave.
  - Se a voz sintetizada não ficar boa o bastante, a alternativa é usar gravações de torcida de domínio público (CC0). Elas precisam ser baixadas fora do ambiente de desenvolvimento, que não acessa esses sites.
- **Placas da partida, como na TV** (por cima do mini-campo; sem ele, embaixo da tela):
  - cartão amarelo ou vermelho, com o cartão subindo, o número, o nome e o escudo;
  - placa do quarto árbitro com os acréscimos, em LED verde;
  - placa de substituição (entra e sai);
  - gol com o autor, a assistência e o placar;
  - atendimento médico e pênalti.
  - Uma de cada vez. Com menos movimento, aparecem paradas.
- **Nomes reais dos técnicos:** o banco já tem o campo `tecnico` em cada clube. Hoje está vazio, e o jogo gera um nome pelo país do clube. Técnicos mudam muito, então os nomes reais (clubes das ligas principais e seleções) entram na Fase 18, na atualização de dados antes do lançamento, e voltam por patch de dados a cada temporada. Clube sem técnico conhecido continua com o nome gerado.

## Correções do banco e do cartão (29/11/2026)

- **Arrastar do campo para o banco:** abaixo do campo, o desenho volta ao lugar e o jogador segue o ponteiro até o banco, com o anel em quem ele vai trocar. Antes, a bolinha ficava presa na borda do campo e a troca quase não acertava.
- **Fechar o cartão do jogador:** além do X, de clicar de novo no jogador e do Esc, clicar no campo ou em qualquer lugar fora do editor também fecha.
- **Banco incompleto:**
  - O banco não precisa estar cheio para o jogo começar. O tamanho da competição é o máximo, não o mínimo; o que impede o início continua sendo só quem não pode jogar.
  - Arrastar alguém do banco para o espaço vazio da fileira de baixo tira ele do banco. Arrastar alguém de fora para o espaço vazio do banco põe ele no banco, se houver vaga. Vale também no amistoso.
  - Banco cheio continua sendo completado sozinho quando alguém sai do clube ou fica indisponível. Banco que o técnico deixou incompleto fica como ele deixou.
- `ENGINE_VERSION` 0.49.0.

## Sub-atributos e especialidades (pedido do dono, 29/11/2026; Fase 17, primeiro item)

O dono pediu mais atributos por baixo dos principais e habilidades no estilo dos PlayStyles do EA FC e das skills do eFootball, ganhas sozinhas pela combinação dos atributos, com níveis bronze, prata e ouro, efeito de verdade no jogo e sem quebrar o equilíbrio. Entra como primeiro item da Fase 17 e, a pedido do dono (30/11/2026), é feito antes da 16c (revisão visual), da 16e (traduções) e da 16f (calibragem e testes ponta a ponta), que teriam de ser refeitas depois. A Fase 16 continua da 16c quando a 17c fechar.

### O que a pesquisa mostrou

- **EA FC:** 6 notas no cartão (ritmo, chute, passe, drible, defesa, físico), calculadas de 29 atributos detalhados. Os PlayStyles são habilidades de situação, em dois níveis (normal e "+"); o FC 26 tem 35 a 36.
- **O que dá errado lá:**
  - Os PlayStyles passaram a valer mais que os atributos. Um atacante com 99 de finalização e sem Finesse Shot quase não marca de chute colocado, e o FC 27 promete "fazer os atributos importarem de novo".
  - Alguns viraram turbo: Rapid e Quick Step fazem o jogador sair do zero de repente.
  - O Finesse Shot precisou de nerf, e o meta ficou preso a meia dúzia de habilidades.
  - No modo carreira não dá para ganhar nem treinar PlayStyles, e os jogadores gerados vêm com habilidades sem sentido para a posição (zagueiro com passe longo e chute forte).
  - Habilidade comprada em evolução deixa um jogador fraco melhor que um craque no mesmo lance.
  - A IA nem usa direito algumas habilidades (Power Shot, Trickster), e aí elas não fazem diferença.
- **O que funciona lá:**
  - No Clubs, cada PlayStyle tem pré-requisitos de atributo: o Finesse Shot prata pede 80 de visão, 75 de finalização e 80 de curva.
  - O FC 27 limita o "+" a 3 por cartão e faz o efeito depender mais do atributo.
  - Habilidade de defesa que anula uma de ataque deixa o jogo equilibrado.
- **eFootball:**
  - As skills são técnicas específicas (passe de primeira, cruzamento preciso, chute de primeira), separadas do estilo de jogo, que é o comportamento sem a bola.
  - Ganham-se com treino, até 5 extras, e pesam menos que no FC.

### Regras da nossa versão

1. **Sai dos atributos, nunca é selo:** ninguém compra, sorteia ou recebe especialidade. Ela aparece quando os atributos chegam lá e some quando caem.
2. **O degrau é pequeno:** passar de nível vale no máximo o que 3 ou 4 pontos de atributo valeriam naquele lance. Um jogador 1 ponto abaixo do bronze joga quase igual a quem tem bronze, e um craque sem a especialidade continua melhor que um jogador mediano com ela. O efeito multiplica o atributo efetivo do momento, então cansaço, lesão, humor e forma continuam valendo.
3. **Só no lance dela:** cada especialidade mexe numa ação, numa situação: chute de fora da área, passe em profundidade, disputa pelo alto, arrancada. Nada de bônus geral.
4. **Não soma no mesmo lance:** se duas valem para a mesma ação, conta só a mais forte.
5. **Ouro é raro:** no máximo 3 em ouro por jogador; as outras ficam em prata.
6. **Muda a decisão também:** como todo o jogo é simulado, a especialidade puxa a escolha (quem tem Bomba arrisca mais de fora, quem tem Drible tenta mais o um contra um). A puxada é pequena e respeita a tática.
7. **Tem resposta:** cada especialidade de ataque tem uma de defesa que a anula, no todo ou em parte: Interceptação contra Enfiada, Marcação implacável contra Drible, Bloqueio contra Bomba, Dono da área contra Cabeceador.
8. **Sem pisca-pisca:** para ganhar o nível, o jogador precisa passar da nota; para perder, precisa cair 2 pontos abaixo dela. A conta usa os atributos de base, não a forma do dia.
9. **Acompanha a carreira:**
   - O garoto da base ganha bronze, depois prata, conforme evolui.
   - O veterano perde primeiro as físicas (Explosão, Velocista) e guarda as técnicas por mais tempo.
   - Os gerados recebem atributos coerentes com a posição, então as especialidades fazem sentido sozinhas.
10. **Transparente:**
    - A ficha mostra o que cada uma faz, o que ela pede e quanto falta para o próximo nível ("faltam 2 de Aceleração para prata").
    - A cor (bronze, prata, ouro) vem com ícone e letra, para quem não distingue cores.
    - Olheiro e mercado filtram por especialidade, e a notícia avisa quando um jogador do clube sobe de nível.

### Sub-atributos

- **De linha:** 29 sub-atributos, como no FC, mais 2 de bola parada (31). Cada um dos 12 atributos de hoje vira a média ponderada dos seus:
  - velocidade: aceleração e pique;
  - resistência: fôlego e recuperação;
  - força física: força, impulsão e agressividade;
  - finalização: finalização, posicionamento ofensivo, frieza e voleio;
  - chute de longe: chute de longe e força do chute;
  - cabeceio: precisão de cabeça e tempo de bola;
  - drible: drible, controle de bola, agilidade e equilíbrio;
  - passe: passe curto e passe longo;
  - cruzamento: cruzamento e efeito;
  - armação: visão e reação;
  - desarme: desarme em pé e carrinho;
  - marcação: marcação e interceptação;
  - bola parada: cobrança de falta e pênalti, que passam a alimentar a nota de cobrança da etapa 16b.
- **De goleiro:** elasticidade e encaixe, além dos 5 de hoje (reflexo, colocação, saída, pênalti e reposição).
- **Na ficha:** as 6 notas grandes, como no cartão do FC (VEL, FIN, PAS, DRI, DEF, FÍS; para o goleiro ELA, ENC, REP, REF, VEL, COL), e os sub-atributos agrupados embaixo. Os 12 de hoje viram contas internas do motor.
- **Os 12 continuam a fonte:**
  - Força, evolução, mercado e salvamentos não mudam.
  - Cada sub-atributo é o atributo-pai mais uma diferença fixa do jogador, sorteada pela semente do id, com a média batendo exatamente com o pai. Assim, quando o pai evolui, os filhos evoluem juntos, e um zagueiro pode ter muita força e pouca agressividade.
  - A atualização de dados pode cravar os sub-atributos das estrelas (a aceleração de um velocista de verdade, por exemplo).
- **No motor:** usa o sub-atributo onde ele faz diferença: aceleração nos primeiros metros da corrida e pique na velocidade máxima, força do chute na bomba, interceptação no corte do passe, encaixe no rebote do goleiro.

### Especialidades (31; números iniciais, calibrados na implementação)

- **Como se calcula:** a nota de cada especialidade é a média ponderada de 2 ou 3 sub-atributos, e o sub-atributo principal também precisa passar do corte.
- **Os cortes seguem a escala do NewBras:** no banco, a mediana de cada atributo de linha fica entre 40 e 49, e 99% dos jogadores ficam abaixo de 79 a 83. Os 90 do FC equivalem, aqui, a algo perto de 84.
- **Pontos de partida:** bronze 68, prata 76 e ouro 84. A meta é cerca de um em cada três titulares de primeira divisão ter um bronze, prata no topo de 5% e ouro só nos craques (cerca de 1%).
- **Efeito no lance:** +3%, +6% e +9% na taxa de acerto. Na decisão, a chance de escolher aquela jogada sobe 10%, 20% e 30%.

| Especialidade                | Pede                                         | Efeito no lance                                          | Anulada por                   |
| ---------------------------- | -------------------------------------------- | -------------------------------------------------------- | ----------------------------- |
| Matador                      | finalização, posicionamento ofensivo, frieza | chute dentro da área no alvo e mais perigoso             | Bloqueio, goleiro Paredão     |
| Chute colocado               | finalização, efeito, visão                   | chute da entrada da área mais preciso                    | Paredão                       |
| Bomba                        | força do chute, chute de longe               | chute de fora da área mais forte (goleiro reage pior)    | Bloqueio                      |
| Finalização de primeira      | voleio, reação, finalização                  | chute logo após passe ou cruzamento                      | Marcação implacável           |
| Cabeceador                   | precisão de cabeça, tempo de bola, impulsão  | cabeçada no alvo e disputa no ataque                     | Dono da área                  |
| Cobrador de falta            | cobrança de falta, efeito, força do chute    | falta direta                                             | Paredão                       |
| Pênalti frio                 | pênalti, frieza                              | pênalti e disputa de pênaltis                            | Pegador de pênalti            |
| Enfiada                      | visão, passe curto, passe longo              | passe em profundidade                                    | Interceptação                 |
| Lançador                     | passe longo, visão, força do chute           | inversão e lançamento longo                              | Interceptação                 |
| Tabela                       | passe curto, controle, reação                | passe de primeira sob pressão                            | Desarmador                    |
| Cruzamento preciso           | cruzamento, efeito                           | cruzamento chega no alvo                                 | Dono da área                  |
| Batedor de escanteio         | cruzamento, efeito, visão                    | escanteio mais perigoso                                  | Dono da área                  |
| Drible                       | drible, agilidade, equilíbrio                | um contra um                                             | Marcação implacável           |
| Domínio                      | controle de bola, reação                     | recepção sob pressão, perde menos a bola                 | Desarmador                    |
| Protege a bola               | força, equilíbrio, controle                  | segura a bola contra o desarme                           | Trombador                     |
| Condução                     | pique, drible, aceleração                    | corre com a bola perdendo pouca velocidade               | Marcação implacável           |
| Explosão                     | aceleração, agilidade                        | arranque nos primeiros metros (sem turbo: no máximo +8%) | Marcação implacável           |
| Velocista                    | pique, aceleração                            | velocidade máxima um pouco maior                         | (só a velocidade do marcador) |
| Incansável                   | fôlego, recuperação                          | a condição cai menos no jogo e volta mais rápido         |                               |
| Trombador                    | força, agressividade, equilíbrio             | disputa de corpo                                         | Protege a bola                |
| Dono da área                 | impulsão, marcação, força                    | disputa pelo alto na defesa                              | Cabeceador                    |
| Desarmador                   | desarme em pé, força, reação                 | desarme sem falta                                        | Domínio, Tabela               |
| Carrinho preciso             | carrinho, desarme em pé                      | carrinho que acerta mais e faz menos falta               | Drible                        |
| Interceptação                | interceptação, marcação, reação              | corta passe e lançamento                                 | Enfiada, Lançador             |
| Marcação implacável          | marcação, aceleração, agilidade              | um contra um na defesa                                   | Drible, Explosão              |
| Bloqueio                     | marcação, agressividade, impulsão            | bloqueia chute                                           | Matador, Bomba                |
| Paredão (goleiro)            | reflexo, elasticidade                        | defesa difícil                                           | Chute colocado                |
| Mãos seguras (goleiro)       | encaixe, colocação                           | menos rebote                                             | Bomba                         |
| Goleiro de saída             | saída, velocidade, colocação                 | fecha o um contra um e sai bem no cruzamento             | Cabeceador                    |
| Pegador de pênalti (goleiro) | pênalti, reflexo                             | pênalti e disputa de pênaltis                            | Pênalti frio                  |
| Goleiro armador              | reposição, passe longo                       | reposição que puxa o contra-ataque                       | Interceptação                 |

### Etapas previstas

- **17a:** sub-atributos no banco, no gerador e na evolução (físicos caem antes), mais a ficha nova com as 6 notas e os sub-atributos.
- **17b:**
  - As especialidades: cálculo, histerese e limite de ouro.
  - Os efeitos e as puxadas no motor, com aceleração de verdade na corrida.
  - Calibragem para que gols, chutes, desarmes e posse da Série A e da Premier League fiquem onde estão hoje.
  - `ENGINE_VERSION` sobe.
- **17d:** especialidades na ficha, no cartão do campo, no olheiro e no mercado, com filtro; notícia de subida de nível; peso pequeno no valor de mercado e na escolha da CPU.
- **Depois, se o dono quiser:** foco de treino para puxar um grupo de sub-atributos. É o que a comunidade do FC mais pede no modo carreira.

### Etapa 17a feita (30/11/2026)

- **Sub-atributos:**
  - Saem dos atributos, sem campo novo no banco nem no salvamento. Cada um é o atributo-pai mais uma diferença sorteada pela semente do id (até 7 pontos), com tendência da posição. Por exemplo, o lateral tende a ter mais arranque que pique, o zagueiro mais tempo de bola que precisão de cabeça e o atacante mais posicionamento que voleio.
  - A média de cada grupo bate exatamente com o atributo (conferido nos 94.577 jogadores do banco). Entre irmãos, a diferença típica é de 6 pontos; 1 em cada 10 grupos passa de 11.
  - A idade mexe dentro do grupo. Depois dos 29, aceleração, agilidade e recuperação caem um ponto por ano em relação ao irmão (pique, controle, fôlego). Antes dos 23, posicionamento, visão e marcação ficam até 5 pontos atrás. Isso soma com a queda física que já existia nos atributos.
  - A atualização de dados da Fase 18 pode trazer sub-atributos cravados para as estrelas; o campo entra quando houver esses dados.
- **Mudanças no desenho:**
  - A frieza não fica dentro da finalização. Ela é a mesma frieza da personalidade, que já pesa na cobrança de pênalti e na liderança. Assim o jogador não tem dois números de frieza diferentes. A finalização se abre em finalização, posicionamento e voleio. A conta continua dando 31 de linha: 28 que saem dos atributos, mais a frieza, a cobrança de falta e a batida de pênalti.
  - As notas de cobrança de falta e de pênalti são as mesmas da escolha do cobrador (etapa 16b).
  - No goleiro, a sexta nota é SAÍ (saída do gol), e não VEL: o goleiro não tem velocidade nos atributos. A defesa de pênalti entra no reflexo (15%).
- **As 6 notas do cartão:**
  - VEL: aceleração 45%, pique 55%.
  - FIN: finalização, posicionamento, chute de longe, força do chute, voleio, precisão de cabeça e pênalti.
  - PAS: passe curto, passe longo, visão, cruzamento, efeito e cobrança de falta.
  - DRI: drible, controle, agilidade, equilíbrio, reação e frieza.
  - DEF: marcação, desarme em pé, interceptação, carrinho e tempo de bola.
  - FÍS: força, fôlego, agressividade, impulsão e recuperação.
  - Cada sub-atributo de linha conta em uma nota só.
- **Ficha do plantel:**
  - As 6 notas grandes em cima e os sub-atributos agrupados embaixo; no goleiro, uma lista só.
  - Passar o mouse mostra o que cada sub-atributo mede. Os sub-atributos das características aparecem em amarelo.
  - A cor segue a escala do NewBras: verde forte a partir de 76, verde a partir de 64, amarelo a partir de 50, laranja a partir de 35, vermelho abaixo.
- O motor ainda não usa os sub-atributos (isso é a 17b), então os resultados das partidas não mudam e o `ENGINE_VERSION` fica em 0.49.0.

### Etapa 17b feita (01/12/2026)

- **Cálculo:**
  - 31 especialidades (26 de linha, 5 de goleiro), cada uma com nota pela média ponderada de 2 ou 3 sub-atributos. O primeiro é o principal e pode ficar no máximo 4 pontos abaixo do corte.
  - Histerese: para perder um nível, a nota cai 2 pontos abaixo do corte. A carreira guarda as especialidades com que o jogador do clube jogou a última partida.
  - O Goleiro de saída pede saída e colocação (o goleiro não tem velocidade); o Goleiro armador pede reposição e frieza (não tem passe longo).
- **Régua (revista no mesmo dia, a pedido do dono):**
  - Na primeira versão, com um corte só para todas (bronze 69, prata 81, ouro 90), um jogador de força 80 chegava a ter 12 especialidades, e eu tinha posto um limite de 6. O dono apontou que limitar escondia o problema: a régua estava baixa, e especialidade tem que diferenciar.
  - **Régua de cada especialidade pelo banco:** bronze fica com os 3% melhores naquela nota, prata com os 0,6% e ouro com os 0,1%. Cada uma tem a sua porque os sub-atributos têm escalas diferentes (velocista pede 75, 85 e 94; chute colocado, 69, 77 e 84). `pnpm especialidades:cortes` recalcula a tabela quando o banco mudar.
  - **Destaque:** a nota também precisa ficar 10 pontos acima da média dos sub-atributos do próprio jogador. A especialidade é o ponto forte dele: quem é bom em tudo por igual não ganha nenhuma. Haaland fica com Matador, Cabeceador e Trombador; Van Dijk com Bloqueio, Dono da área e Cabeceador; Mbappé com Velocista, Explosão, Condução e Finalização de primeira.
  - Resultado: 12% dos jogadores têm alguma. Por faixa de força (especialidades por jogador): 65 → 1,1 (só bronze); 70 → 2,1; 75 → 2,7; 80 → 3,0 (2 pratas e meia ouro); 85 → 3,0; 90 → 3,8.
  - Os limites de 6 por jogador e 3 em ouro continuam, mas agora só cortam o excesso dos craques de muitos pontos fortes (1 em cada 700 jogadores).
- **No motor** (cada uma só no seu lance; com várias no mesmo lance, vale a mais forte):
  - O valor usado no lance sobe 3% por nível (bronze 3%, prata 6%, ouro 9%), por cima do atributo efetivo, então cansaço, forma e lesão continuam valendo.
  - A puxada na decisão é de 10% por nível, como previsto.
  - A especialidade do adversário direto que a anula tira o efeito nível por nível (Marcação implacável ouro zera o Drible ouro). Teste confere.
  - Casos fora da regra dos 3%: Explosão tira até 30% do tempo de arranque (alguns centésimos de segundo); Velocista dá +1% de velocidade máxima por nível; Incansável cansa 4% menos e se recupera 4% mais rápido por nível, no jogo e entre os jogos; Bloqueio aumenta a chance de bloquear o chute em 6% por nível; Desarmador e Carrinho preciso fazem menos falta.
- **Calibração**, média de 4 sementes de 1.500 jogos: 2,53 gols por jogo, mandante 45%, empates 29%, favorito 70%. A variação do dia de cada time subiu um pouco (desvio de 5% para 6%), o que dá mais zebra.
- Testes: todas as 31 fazem efeito em algum lance; Matador, Interceptação, Drible, Desarmador, Paredão e Incansável mexem na estatística certa; o efeito é pequeno; quem é bom em tudo por igual não ganha nenhuma.
- Motor 0.53.0. A ficha, o cartão, o olheiro, o mercado e as notícias ficam para a 17d.

### Pedidos do dono para a partida (01/12/2026, para conversar e encaixar)

- **Animação da especialidade:** quando uma especialidade decide o lance, sai um destaque rápido do jogador (ícone e nome, na cor do nível) e depois vem o resultado. Entra na 17d, junto com as especialidades nas telas. O motor marca no evento qual especialidade pesou, sem mudar resultado.
- **Ritmo da partida:** hoje os 90 minutos inteiros são acelerados para caber em 10, 5 ou 3 minutos, e o campo fica rápido demais para acompanhar. **Aprovado pelo dono em 01/12/2026, entra no Lote 2** (junto com a reorganização da tela da partida):
  - Manter a simulação inteira (é o que dá estatísticas e campeonatos realistas, e não obriga a recalibrar nada) e mudar só a exibição.
  - Exibição por lances, como nos destaques do Football Manager: o tempo morto (bola rodando no meio, lateral, goleiro com a bola) passa rápido, e os lances de perigo (ataque no último terço, chute, bola parada, especialidade, cartão) desaceleram para perto do tempo real.
  - O jogo vê o lance chegando, porque o motor roda alguns segundos à frente no Worker. Os 10, 5 ou 3 minutos continuam sendo o tempo total, só distribuído pelo que importa.
  - Opções de exibição: "lances principais", "lances estendidos" e "jogo inteiro" (o de hoje).

## Atributos mais perto do real (pedido do dono, 30/11/2026)

Na ficha nova, o dono viu que o Xhaka (volante de 34 anos) tinha 89 de velocidade e defesa de zagueiro. O motivo: só os notáveis tinham atributos à mão. O resto saía sorteado pela força e pelas 5 posições do cadastro, sem olhar a função real nem a idade, e as características também eram sorteadas.

- **Fonte dos números:**
  - O dono pediu para extrair os atributos das cartas do EA FC 27 nos sites FUTBIN e FUTWIZ, e depois para usá-los como referência com outros nomes.
  - Decisão: não usar os ratings do FC de jeito nenhum, nem renomeados, nem numa lista passada por fora para quem comprar. Os números são trabalho da EA, os dois sites proíbem extração automática e uso comercial, e uma lista entregue a quem comprou fica ligada ao NewBras mesmo vindo "por fora".
  - Os números do NewBras são nossos: saem do gerador e do olheiro abaixo. A pendência do lançamento continua: banco real ou fictício na versão vendida.
  - Quem quiser jogar com outros dados em casa usa a importação de planilha do editor, que já existe. Pode virar um "arquivo de opções" completo, como os do PES: cada um carrega o seu, por conta própria.
- **Gerador por função e idade (correção, banco 0.38.0):**
  - Cada posição de campo tem o seu perfil (volante, zagueiro, lateral, meia central, meia-armador, meia aberto, ponta, segundo atacante e centroavante), com atributos em quatro níveis: principal, bom, médio e fraco. O volante desarma, marca e passa, mas não precisa ser veloz; o ponta é veloz e dribla, mas não cabeceia.
  - A idade na data do banco também conta. Depois dos 29, a velocidade cai 2,5 pontos por ano, a resistência 1,5 e o drible 0,5. Antes dos 21, força física, armação e marcação ficam atrás. O ajuste para a força devolve os pontos aos outros atributos, então o veterano fica mais técnico. Acima de 42 anos (lendas, planilhas antigas) a idade não mexe.
  - Destaque escrito à mão abaixo da força passa a valer como fraqueza e não puxa o resto para baixo.
- **Olheiro do NewBras** (`packages/banco/src/reais/olheiro.ts`):
  - Primeira leva com 96 estrelas, escritas à mão a partir do que se vê do jogador em campo, em passos de 5, na escala do NewBras. Exemplo: Xhaka lento, passe longo e chute de longe fortes, marcação mediana.
  - O perfil entra como "molde": dá o formato, e o ajuste para a força move tudo junto, mantendo as distâncias. A força de cada jogador não muda.
  - Com olheiro, as características saem dos atributos, não do sorteio.
  - Nome repetido no banco leva o clube ("Gabriel@arsenal"). Um teste confere que cada perfil acha exatamente um jogador da posição certa.
  - As próximas levas entram por clube; o dono revisa o que achar estranho.
- **Resultado:**
  - Xhaka: VEL 56, PAS 91, DEF 78 (antes VEL 89, DEF 91).
  - Haaland: FIN 95, FÍS 89, DEF 43.
  - Na mediana do banco, a velocidade continua perto de 47.
- **Próximo passo: altura e pé dominante.**
  - Vêm do Wikidata (domínio público, CC0, liberado para uso comercial). O dono liberou o acesso à internet em 30/11/2026.
  - Altura puxa cabeceio e força física (o baixo ganha agilidade); o pé dominante define o lado.
- **Risco anotado para a Fase 18:**
  - Os elencos reais foram copiados do FotMob em 24/11/2026, e os termos do FotMob proíbem usar os dados deles para fins comerciais.
  - Antes de vender, os elencos da versão vendida precisam vir de uma fonte que permita uso comercial (o Wikidata, por exemplo, para nome, posição, nascimento e clube), ou a versão vendida usa o banco fictício. Isso entra na decisão pendente sobre banco real ou fictício.

## Consumíveis pagos (ideia do dono, 30/11/2026; depois do lançamento)

O dono quer, mais adiante, vender itens dentro do jogo pela Steam: impulsos temporários de atributos, aceleradores de evolução, recuperação de cansaço (mais rápida ou na hora) e o mesmo para lesões. Fica para depois do lançamento. Pontos para o desenho, quando chegar a hora:

- **Nada aleatório pago:** sem caixa de recompensa, só compra direta de um item conhecido. O ECA Digital (Lei 15.211/2025, em vigor desde 17/03/2026) proíbe caixas de recompensa em jogos acessíveis a menores, e um jogo de futebol com classificação livre entra nisso.
- **Jogo offline e de um jogador só:** item pago que encurta o jogo costuma gerar crítica nas avaliações da Steam. Os caminhos que pegam melhor são os itens que só mudam o ritmo (atalhos para quem tem pouco tempo, nunca vantagem que não dá para conseguir jogando), as expansões (ligas, modos, editor avançado) e os itens visuais.
- **Integração:** compra pela Steam (microtransações ou DLC) e, nos celulares, pelas lojas da Apple e do Google, que têm regras próprias.

### Altura dos jogadores reais (30/11/2026)

- **Fonte:** Wikidata (domínio público, CC0, uso comercial liberado). Cada nome do elenco é procurado pelo título do artigo da Wikipédia em inglês, português e espanhol, com e sem "(footballer)"/"(futebolista)", 50 por pedido. O jogador só entra quando o ano de nascimento bate com a idade do elenco e não há homônimo.
- **Cobertura:** 6.147 dos 13.785 jogadores reais. Para os outros, o jogo estima a altura pela posição e pelos atributos (quem cabeceia e tem força tende a ser alto) e mostra "cerca de" na ficha.
- **Pé dominante:** o Wikidata quase não tem esse dado (4 jogadores), então ficou de fora.
- **Coleta:** o serviço de consultas do Wikidata (SPARQL) estava limitado a 1 pedido por minuto por causa de uma instabilidade, e a API comum também limitava o endereço do ambiente na nuvem. A coleta rodou no computador do dono, em rodadas de 150 segundos.
- **Atualização:** o script `packages/banco/scripts/alturas-wikidata.py` refaz o arquivo e pode ser retomado do ponto em que parou.
- **Efeito no gerador** (em relação à altura média da posição: goleiro 189 cm, zagueiro 186, atacante 181, meia 178, lateral 177; com limites, para a altura não decidir o jogador sozinha):
  - No jogador de linha, cada centímetro acima da média vale perto de 0,9 ponto de cabeceio e 0,5 de força física, e tira 0,35 de drible e 0,15 de velocidade.
  - No goleiro, ajuda a colocação e a saída e tira um pouco de reflexo.
  - Nos sub-atributos, o alto salta mais e tem menos agilidade; o baixo é mais ágil e equilibrado.
  - A força continua a mesma.
- **Ficha:** a altura aparece no cabeçalho ("1,85 m", ou "cerca de 1,80 m" quando é estimada).
- **Banco:** a versão sobe para 0.39.0.

## Fontes de dados avaliadas e lista real só no computador do dono (30/11/2026)

O dono mandou bibliotecas e conjuntos públicos de dados de futebol. Avaliação para o jogo vendido:

| Fonte                      | O que é                                                                                                                   | Para o jogo vendido                                                      |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| soccerdata                 | Raspadores de ClubElo, ESPN, FBref, Sofascore, SoFIFA, Understat, WhoScored (o do FotMob foi removido a pedido do FotMob) | Não: os sites proíbem uso comercial; o SoFIFA traz ratings do EA FC      |
| EasySoccerData             | Raspador de Sofascore, Promiedos e FBref                                                                                  | Não: a responsabilidade pelos termos fica com quem usa                   |
| datafc                     | Sofascore, ClubElo, eloratings.net e federação turca                                                                      | Não: os termos das fontes não liberam uso comercial                      |
| salimt/football-datasets   | Cerca de 92 mil perfis do Transfermarkt                                                                                   | Não: o Transfermarkt diz que os dados são protegidos por direito autoral |
| EAFC26-DataHub             | 18.405 jogadores do EA FC 26 (cartas normais)                                                                             | Não                                                                      |
| hudl/open-data (StatsBomb) | Lances de algumas competições, para pesquisa                                                                              | Não; serve só de régua para calibrar médias do motor                     |
| Copa de 2026 (CC0)         | 1.248 jogadores das 48 seleções, resultados e eventos                                                                     | Sim: domínio público                                                     |

Decisões do dono:

- **Versão vendida:** sai com jogadores genéricos. Com o importador de planilha, a comunidade faz as suas edições por conta própria.
- **Dados reais do EA FC:** o dono quer a lista mais real possível para testar o jogo antes de lançar. Ela fica só com ele: a planilha é gerada no computador dele (a partir do EAFC26-DataHub), ele importa pelo editor, e o jogo guarda no navegador. A lista não vai para o repositório, que hoje é público (qualquer pessoa consegue abrir, mesmo sem o link). Os perfis do olheiro que estão no repositório continuam escritos pela equipe, não copiados.
- **Repositório:** continua público por enquanto (GitHub Pages e CI sem limite). Quando passar para privado e para a Vercel, o dono vai criar uma conta nova para o jogo, e a sessão precisa pedir para ele entrar nela.

Importador de planilha ampliado:

- Novas colunas: altura, pé, perna ruim e todos os sub-atributos (`sub_...`), cravados no jogador.
- O atributo vira a média dos sub-atributos informados.
- Linha com id que já existe muda só as colunas preenchidas.
  - Na atualização, um potencial menor que a força antiga não barra a linha, porque a força é recalculada pelos atributos novos.
- A frieza cravada vale também para cobranças e liderança.
- Pé e perna ruim aparecem na ficha.
- O banco oficial não muda e o motor também não (a frieza só muda para jogadores importados com ela).

## Pedidos do dono de 01/12/2026: plano e lote 1

**Plano combinado** (ordem: lote 1 → pesquisa em comunidades → lote 2 → lote 3 → 17b → proposta de táticas):

- **Lote 1 (defeitos):** está nesta seção.
- **Lote 2 (telas, sem a revisão visual):**
  - Barra de condição embaixo das bolinhas (escalação, banco, partida), em tempo real na partida.
  - Ícones de estado no lugar da bolinha laranja: band-aid (lesão curta), cruz vermelha (lesão longa), cartão (suspenso), uma ou duas setas vermelhas ou verdes (humor). Mais tarde, os bônus.
  - Popup do jogador com abas: Resumo, Atributos, Especialidades, Histórico.
  - Partida reorganizada:
    - Placar à esquerda e controles à direita, na mesma linha.
    - Abas ao lado do campo: Instruções (a primeira), Plantão, Jogo do dia e Tabela ao vivo.
    - Saem o "sai/entra" e o texto de ajuda; o campo das trocas fica maior.
    - Embaixo, Lance a lance, Estatísticas e Notas na largura toda, e as Notas com uma sub-aba por time.
- **Lote 3 (força e dados):**
  - Pesos da conta de força por posição calibrados usando a lista privada como régua. É um ajuste pela média de milhares de jogadores, e o resultado é uma fórmula nossa.
  - A planilha privada passa a levar só as 6 notas de cada jogador, e o nosso gerador monta os sub-atributos em volta delas. As 6 notas por jogador continuam sendo do FC, então ficam só no computador do dono.
- **Táticas mais profundas** (camadas de pressão, linha, largura, ritmo, saída de bola, instruções individuais e respostas da CPU, cada escolha com uma resposta possível): proposta para conversar. Entra na Fase 17, depois da 17b.
- **Animações de entrada, intervalo e fim de jogo:** depois da 16c, porque os bonecos vão mudar. Sempre com botão "pular" e respeitando "menos movimento".
- **Moeda nas configurações:** feita em 03/12/2026 (ver "Dinheiro em euros"). O jogo guarda os valores em euros e converte só para mostrar, com câmbio fixo de julho de 2026.

**Lote 1 (feito):**

- **Reclamação de posição sem sentido** (Cucurella "jogando de ponta direita"):
  - A contagem usava a função pedida para a vaga mesmo quando ela não cabia ali (sobra de outra formação) e lia a escalação salva, não a que entrou em campo.
  - Agora segue o motor: a função só vale se couber na vaga, e conta quem jogou de verdade em cada vaga.
- **Fôlego no popup durante a partida:** vem da partida em tempo real (e o humor também), não do começo do jogo.
- **Pular para o fim:** a CPU passa a cuidar do time do técnico como cuida dos outros (trocas por cansaço e lesão, postura pelo placar).
- **Pênalti:**
  - O chute saía no mesmo segundo da marcação, e a placa "Pênalti" aparecia com o resultado pronto.
  - Agora o batedor pega a bola e a cobrança sai uns 30 segundos de jogo depois, e o tempo não acaba antes do chute.
- **Placas:**
  - A partida para enquanto a placa está na tela (gol, cartão, pênalti, troca, lesão, acréscimo). Com várias no mesmo segundo, espera todas.
  - Na velocidade rápida, a placa e a espera ficam 40% mais curtas; na lenta, 20% mais longas.
- **Recuperação de fôlego:**
  - Por dia: (6 + recuperação × 0,1), com recuperação sendo o sub-atributo, que já cai com a idade. Multiplica por 1,1 até 23 anos e perde 4% por ano depois dos 29. A carga dos últimos jogos tira até 40%. O goleiro conta como recuperação 70.
  - Resultado: o médio sai de 65% e volta em 3 a 4 dias; de 40%, precisa de uns 5. O garoto de muito fôlego volta antes do veterano.
  - Nova carga por jogador: +24 por jogo completo, −6 por dia. Acima de 40, o risco de lesão sobe (até o dobro com carga 100).
- **Animação do calendário:**
  - O botão "Avançar um dia" pulava o painel. Agora passa por ele (folha virando e notícias do dia) e para no dia seguinte.
  - O "pular até o jogo" segue sem animação, de propósito. Com "reduzir animações" ligado no sistema, a folha não vira (é a preferência do sistema).
- **Editor de jogador:**
  - Sub-atributos agrupados por atributo. Mudar um crava o grupo como está na tela, e o atributo vira a média.
  - Frieza e notas de bola parada podem ser cravadas (vazio usa o valor calculado).
  - Também ganhou altura, pé e perna ruim. Mudar a força leva os cravados junto.
- **Motor:** o `ENGINE_VERSION` vai para 0.50.0 (pênalti com espera e nova recuperação).

## Todo sub-atributo vale na partida, força recalibrada e planilha pelas 6 notas (01/12/2026)

O dono perguntou se outros atributos, como a recuperação, apareciam na ficha sem efeito no jogo. A resposta era sim: o motor lia só os 12 atributos, e os sub-atributos eram só para ver. Agora o motor lê cada um deles, e um teste quebra se algum deixar de ser lido.

**Como cada sub-atributo entra na partida** (sempre com os mesmos multiplicadores de antes: encaixe na vaga, condição, forma, ajuste do time e lesão):

| Sub-atributo                                                                  | Onde pesa                                                                                                                      |
| ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Aceleração                                                                    | Arranque e embalo (quem acelera melhor chega antes na bola solta e no passe em profundidade), condução, drible contra marcador |
| Pique                                                                         | Velocidade máxima                                                                                                              |
| Fôlego                                                                        | Cansaço durante o jogo                                                                                                         |
| Recuperação                                                                   | Volta no intervalo e entre os jogos                                                                                            |
| Força                                                                         | Bola aérea, proteção de bola e disputa de corpo                                                                                |
| Impulsão                                                                      | Bola aérea                                                                                                                     |
| Agressividade                                                                 | Quantas vezes dá o bote, faltas e cartões                                                                                      |
| Finalização                                                                   | Chute de perto e escolha de chutar                                                                                             |
| Posicionamento                                                                | Quem aparece para o cruzamento e a finalização                                                                                 |
| Voleio                                                                        | Chute de primeira (até 2 segundos depois do passe)                                                                             |
| Chute de longe e força do chute                                               | Chute de fora da área e chance de a bola entrar                                                                                |
| Precisão de cabeça e tempo de bola                                            | Cabeçada e disputa aérea                                                                                                       |
| Drible, controle, agilidade, equilíbrio                                       | Drible, proteção de bola e domínio sob pressão                                                                                 |
| Passe curto e passe longo                                                     | Qualidade do passe, conforme a distância (20 a 35 m mistura os dois)                                                           |
| Cruzamento e efeito                                                           | Qualidade do cruzamento; efeito também ajuda o chute de 14 a 26 m                                                              |
| Visão                                                                         | Alcance do passe, risco aceito e passe em profundidade                                                                         |
| Reação                                                                        | Bola solta e domínio                                                                                                           |
| Desarme, carrinho, marcação, interceptação                                    | Bote (o carrinho é mais forte e faz mais falta), marcação de perto e corte do passe                                            |
| Goleiro: reflexo, elasticidade, colocação, saída, encaixe, pênalti, reposição | Defesa conforme o tipo de chute, saída no cruzamento, segurar ou dar rebote, pênalti e alcance da reposição                    |
| Frieza                                                                        | Chute de perto (até 12 m) sob pressão e disputa de pênaltis                                                                    |
| Cobrança de falta e batida de pênalti                                         | Cobranças                                                                                                                      |

- Calibração depois da mudança, com 1.500 jogos: 2,49 gols por jogo, mandante 44,5%, empates 29,6%, favorito por 10 pontos de força 70,8%. Faltas subiram de 20 para 27 por jogo e amarelos de 3 para 4,4: a agressividade passou a contar, e o gerador novo dá mais desarme aos defensores. Os dois ficam dentro da faixa do futebol brasileiro.
- Motor 0.51.0.

**Pesos da força recalibrados.** Os pesos de cada posição foram ajustados pela média de cerca de 18 mil jogadores da lista privada, usando-a só como régua. O resultado é uma fórmula nossa, e o erro médio caiu bastante:

| Posição  | Erro antes | Erro depois |
| -------- | ---------- | ----------- |
| Goleiro  | 7,4        | 0,7         |
| Lateral  | 2,0        | 1,4         |
| Zagueiro | 1,4        | 0,5         |
| Meia     | 5,0        | 2,4         |
| Atacante | 2,7        | 2,2         |

Foi por isso que os dados reais importados saíam "baixos e estranhos": a nossa conta pesava outras coisas. O goleiro agora quase só depende de reflexo e colocação, e o atacante, de finalização. Banco 0.40.0, porque o gerador muda os atributos de todos.

**Planilha pelas 6 notas do cartão.** Pedido do dono: a planilha pode trazer só as 6 notas (`nota_vel, nota_fin, nota_pas, nota_dri, nota_def, nota_fis`; no goleiro `nota_ela, nota_enc, nota_rep, nota_ref, nota_sai, nota_col`). O importador:

1. Monta o perfil do jogador pela função, idade e altura (como no gerador).
2. Desloca os sub-atributos de cada nota até ela bater, então eles variam entre si.
3. Os sub-atributos ficam cravados, e o atributo vira a média.

Colunas `sub_*` na mesma linha valem por cima. A lista real com as notas do FC continua só no computador do dono.

## Pesquisa nas comunidades (01/12/2026)

Documento: [NewBras — o que as comunidades pedem](https://claude.ai/artifact/KYJuQqGpR96s1kv9RAiYrt). Fóruns, análises e listas de desejos de Football Manager, EA FC, PES, Brasfoot e Top Eleven, com as ideias encaixadas por fase e prioridade.

- Confirma decisões já tomadas: partida por lances (aprovada para o Lote 2), régua das especialidades (a comunidade do FC reclama de PlayStyles que não combinam com o jogador), venda única sem pagar para ganhar.
- Entra como regra de toda tela: navegação rápida (voltar sempre volta, ordenação que não se perde, poucas telas até a informação). O FM 26 teve o motor elogiado e mesmo assim afundou pela interface.
- Anotado para as fases em que cabe (sem antecipar): mapa de calor e de passes depois do jogo (Lote 2 e 16); instruções da beira do campo com efeito (proposta de táticas); CPU que explora a fraqueza do adversário (proposta de táticas); contratos coerentes com 12 meses restantes (Fase 12); preços realistas e IA ativa no mercado (Fase 13); torcida que reage a gastos e venda de ídolo (fases 14 e 15); papéis de liderança no elenco (17, junto do vestiário).
- O dono respondeu às três perguntas do documento: o modo "time fraco de fictícios" fica depois da Fase 16; coletiva sim, com cena própria (17f); liga entre amigos como atualização depois do lançamento, com o desenho do online feito antes, já que no online não há jogadores reais.

## Pedidos do dono de 01/12/2026 (noite): coletiva, prêmio do melhor do mundo e editor completo

Entram na Fase 17, depois da proposta de táticas, nesta ordem: 17d (especialidades nas telas, com a animação na partida), 17e (cerimônia do melhor do mundo, com votação), 17f (coletiva com cena própria), 17g (editor completo), 17h (notícias com cara de jornal). O jogo só é lançado com tudo pronto. A única exceção é a liga entre amigos, que vem como atualização depois do lançamento. Uma demo pode abrir em algum momento, já completa, ou ficar fechada para conhecidos; vamos conversar antes.

**17e: cerimônia do melhor do mundo.** Hoje (15c) o melhor do mundo sai em 1º de janeiro com a lista dos 10, numa notícia. O dono quer o evento completo, como na vida real:

- **Listas que vão encolhendo**, cada uma liberada numa data do calendário: os 100 indicados, depois os 50, os 30 e os finalistas. Cada lista vira notícia e tem tela própria. Para isso o ranking passa a ordenar os 100 melhores do mundo, não só os premiados das ligas.
- **Notícias de lista vazada** antes da cerimônia, como acontece todo ano: um top 10 "vazado" que pode estar certo, parcialmente certo (os 10 certos em posições erradas, ou alguns nomes trocados) ou todo errado. O sorteio passa pelo `Rng` da carreira, então o mesmo salvamento sempre vaza a mesma lista.
- **Dia da premiação:** cena própria com animação, revelando do 10º para o 1º, com os jogadores do técnico em destaque. Também entram o técnico do ano e a revelação. Sempre com botão "pular" e respeitando "menos movimento".
- Os jogadores do técnico que aparecem nas listas ganham moral em cada etapa, e o premiado ganha reputação.

**17f: coletiva de imprensa com cena própria.** Hoje (15d) a imprensa aparece como pergunta na tela. O dono quer como no FIFA: o técnico entra numa sala de imprensa, os repórteres fazem algumas perguntas em sequência, ele responde e sai. As respostas continuam mexendo na moral e na torcida, e nenhuma opção pode ser ilógica (reclamação forte nas comunidades do FC e do FM). O texto das perguntas varia com o momento do clube.

**17g: editor completo.** Hoje o Editor de Equipes (Fase 4) edita clubes (nome, abreviação, cores, estádio, liga, clássicos, nível e reputação) e jogadores (todos os campos, sub-atributos inclusive), importa planilhas e salva as edições como patch. O formato do patch já aceita países, estados, competições, seleções e técnicos, mas a tela ainda não. Como o jogo vendido terá jogadores genéricos e a comunidade vai editar por conta própria, o editor precisa cobrir tudo:

- **Competições:** nome, formato, número de clubes, acesso e rebaixamento, vagas para as continentais, datas e regras de desempate. Criar liga ou copa nova.
- **Escudo e camisa próprios:** além dos gerados nas cores, poder enviar uma imagem própria (guardada só no aparelho e no pacote de quem fez), e escolher modelos de camisa.
- **Países, seleções e técnicos:** editar e criar.
- **Pacote para compartilhar:** um arquivo com todas as edições (o patch de hoje com imagens), importado com um clique. A planilha completa (clubes, jogadores e competições) também entra.
- Nada de logotipo oficial vindo do jogo; o que a comunidade colocar no próprio pacote fica com ela.

### Mais pedidos do dono (01/12/2026, 23h)

- **Regra geral: evento tem cara de evento.** Todo evento do jogo (prêmios, sorteios, convocação, título, coletiva, janela de transferências) ganha tela própria, animação própria e, quando der, cena. Nada de evento resolvido só numa notícia. Sempre com "pular" e respeitando "menos movimento".
- **17e ganha a votação:** como na vida real, técnicos e capitães votam no melhor do mundo. O técnico humano vota no seu top 3 (e o capitão do time dele também vota). O voto entra na conta com peso pequeno, porque o resultado tem que sair de quem foi melhor de verdade, mas o jogador vê o próprio voto na apuração e, depois da cerimônia, a lista de quem votou em quem.
- **17g, editor completo de verdade:** além do que já estava na lista, a exportação leva tudo (clubes, jogadores, competições, países, seleções, técnicos, escudos e camisas próprios, fotos se houver) num pacote só, e a importação traz tudo de volta com um clique, avisando o que vai mudar. O objetivo é a comunidade conseguir montar e trocar bancos completos sem depender de nós.
- **17h, notícias com cara de jornal:** hoje as notícias são uma lista de texto, fria. Passam a ter cara de jornal e de rede social: manchete, foto ou escudo, veículo, horário, e posts curtos de perfis de imprensa ao redor do mundo, cada um com o tom do seu país. Os veículos e perfis são fictícios (nome e visual nossos), nunca marcas reais de jornais ou sites. Entram também as notícias de boato (listas vazadas, sondagens), que podem estar certas ou erradas.

## Lote 2a feito: partida por lances e tela da partida reorganizada (01/12/2026)

- **Partida por lances:**
  - Uma cópia do motor roda 20 segundos de jogo à frente (`Partida.prever()`, cópia profunda que mantém as classes). Ela vê os mesmos lances que a partida vai ter, enquanto o técnico não mudar nada; depois de cada mudança, a previsão é refeita. Teste confere que a cópia vê os mesmos lances e não mexe na original.
  - Lance: gol, pênalti, bola na trave, expulsão, defesa difícil e chance clara (xG de 0,25 para cima) nos lances principais; nos estendidos, também todo chute, escanteio, falta perto da área, amarelo e lesão. O trecho mostrado vai de 10 segundos antes do lance (7 nos estendidos) a 2 depois.
  - No lance, o jogo anda a 2,8 segundos de jogo por segundo real (1,6 na lenta, 4,5 na rápida). No tempo morto, o ritmo é calculado a cada quadro para caber no que sobra dos 3, 5 ou 10 minutos, com rampa para desacelerar antes do lance e acelerar depois. A prorrogação estica a conta.
  - Por lances, só seguram a tela o que é lance e o que tem placa (gol, cartão, troca, lesão, acréscimo).
  - Testes: a partida cabe nos 3, 5 e 10 minutos com 20% de folga, nas duas exibições; a maior parte do jogo passa rápido e uma parte pequena anda no ritmo de lance; assistir por lances dá o mesmo placar que pular.
  - A exibição se escolhe na partida e em Opções (padrão: lances principais). "Jogo inteiro" é o ritmo de antes. Um aviso "acelerando" aparece no placar durante o tempo morto.
- **Tela da partida** (desenhada com o dono):
  - Primeira linha: escudos, placar, relógio e acréscimo à esquerda; pausa, pular, velocidade, exibição e modo clássico à direita.
  - Embaixo, **uma área só** com abas grandes, cada uma ocupando todo o espaço (a altura acompanha a tela):
    - **Ao vivo** (a que sempre abre): o campo do jogo centralizado, preenchendo a área, e uma faixa embaixo com o último lance e, na carreira, o último gol dos outros jogos.
    - **Time:** formação e o campo das trocas, grande, com o banco à vista para arrastar. Saiu o "sai/entra".
    - **Instruções:** separadas do campo, em grupos ("Com a bola" e "Sem a bola"). As táticas novas da Fase 17 entram como mais grupos.
    - **Jogo:** Lance a lance, Estatísticas e Notas (com um botão por time).
    - **Rodada** (na carreira): Plantão, Jogos do dia e Tabela ao vivo.
  - **Sair do Ao vivo pausa o jogo, e voltar continua**, se quem pausou foi a troca de aba (pausado à mão, continua pausado). A aba Ao vivo mostra "(pausado)" enquanto isso.
  - Teclas 1 a 5 trocam de aba. Lesão ou expulsão no time do técnico abre a aba Time; o fim do jogo abre o Jogo nas estatísticas.
- **Pênalti com a regra 14:** enquanto a cobrança espera, todo mundo vai para fora da área, atrás da linha da marca e a pelo menos 9,15 m dela (fora do arco); o goleiro de quem defende fica na linha do gol, e o batedor na marca. Antes, vários jogadores esperavam dentro da área. Teste confere em vários pênaltis. Motor 0.54.0.
- Falta do Lote 2 (vai no 2b): barra de condição embaixo das bolinhas, ícones de estado e o popup do jogador com abas.

## Lote 2b feito: condição, ícones de estado e popup do jogador com abas (02/12/2026)

- **Barra de condição** embaixo de cada bolinha (campo, banco e fora do jogo), na escalação e na partida, em tempo real: verde, amarela abaixo de 80% e vermelha abaixo de 60%. O nome desceu um pouco para caber.
- **Ícones de estado** no lugar da bolinha laranja: band-aid (lesão de até 14 dias), cruz vermelha (lesão longa, e machucado em campo na partida), cartão vermelho (suspenso), estrela azul (com a seleção) e "!" laranja (poupar). O texto do aviso aparece ao passar o mouse e no popup.
- **Humor** em setas ao lado da bolinha: duas verdes (ótimo), uma verde (bom), uma vermelha (ruim), duas vermelhas (péssimo). Os bônus entram aqui depois.
- **Popup do jogador com abas:**
  - **Resumo:** o de antes (força, posições, fôlego, humor, aviso e a escolha de posição e função).
  - **Atributos:** as 6 notas do cartão e os sub-atributos (o mesmo painel da ficha, numa coluna).
  - **Especialidades:** cada uma com o nível (bronze, prata, ouro), o que faz e quanto falta para o próximo; embaixo, as que estão perto de chegar (até 6 pontos).
  - **Histórico:** os números do jogador no comando do técnico (jogos, minutos, gols, assistências, nota média, cartões, seleção, moral, lesão). Fora da carreira, a aba avisa que o histórico é da carreira.
- Lote 2 completo.

### Ajustes do dono no Lote 2 (02/12/2026)

- **Letras maiores** nas abas de texto da partida (Jogo e Rodada: lance a lance, estatísticas, notas, plantão, jogos do dia, tabela ao vivo), para preencher a área sem mexer no resto: a letra pequena passa de 12 para 14,4 px e a média de 14 para 17 px (dois aumentos pequenos, pedidos pelo dono). Conferido no amistoso e numa carreira (Carioca, com Plantão, Jogos do dia e Tabela ao vivo): nada fica encavalado; o "seu jogo" deixou de quebrar linha.
- **Popup de tamanho fixo:** o popup tem sempre o mesmo tamanho; o cabeçalho e as abas ficam parados, e o conteúdo da aba (a lista de atributos, por exemplo) rola por dentro. A barra de fôlego do popup mostra também o número; a do campo continua só a barrinha. No amistoso, a frieza e as notas de bola parada passam a aparecer com o valor do jogo (antes vinha "?").
- **Popup sem texto repetido:** saíram as linhas "em campo · força · posições" e "fôlego · humor". No lugar, a força num selo, a nota na vaga, a barra de fôlego e as setas de humor desenhadas (como no campo). A aba Resumo abre com a nota do jogador nas posições em que ele joga (as reais com contorno amarelo, e as outras que chegam perto da força), para ver a qualquer momento onde ele rende.
- **Clima na partida (ideia do dono, só visual):** chuva, garoa, neve, neblina, calor forte e jogo à noite, sem mexer no resultado. Camada de partículas por cima do campo do Ao vivo (gotas, flocos, névoa), gramado mais escuro e brilhante na chuva ou com manchas brancas na neve, refletores à noite. O clima sai do país, da época do ano (hemisfério) e do horário, sorteado pela semente da partida, para o mesmo jogo ter sempre o mesmo clima; aparece também no placar e no lance a lance ("debaixo de chuva"). Com "menos movimento", a chuva vira só a cor do gramado, sem partículas. Entra com as animações de entrada, intervalo e fim, depois da 16c.

## Proposta de táticas e apresentação para jogadores novos (02/12/2026)

Documento para conversar: [NewBras: proposta de táticas](https://claude.ai/artifact/Y2vuBwqFuXeRm6sg3k9xcj). Tática em camadas: 8 estilos prontos, 13 instruções por fase (com a bola, transição, sem a bola), até 2 + 2 instruções especiais, forma sem a bola, bola parada, planos A, B e C com gatilhos, instruções individuais, 4 funções novas e CPU que lê o adversário. Entrega em três lotes (T1 motor, T2 telas e planos, T3 jogadores e CPU), com uma matriz de confrontos para que nenhuma tática vença todas.

- **Respostas do dono até agora:** ficam as 13 instruções; os gritos da beira do campo esperam o vestiário da Fase 17 (saem do lote T3); as táticas vêm antes das especialidades nas telas. O resto foi aprovado como proposto: 2 + 2 instruções especiais, gatilhos dos planos perguntando antes (o técnico pode mudar para trocar sozinho) e forma sem a bola como opção.
- **Renumeração da Fase 17:** as táticas viram a 17c (lotes T1, T2 e T3). As seguintes andam uma casa: 17d especialidades nas telas com a animação, 17e cerimônia do melhor do mundo, 17f coletiva, 17g editor completo, 17h notícias com cara de jornal. As referências acima já usam as letras novas; o histórico do ROADMAP guarda as antigas.
- **Apresentação para jogadores novos (pedido do dono, obrigatório):** o jogo tem cada vez mais recursos, e quem compra pode nunca ter jogado o Brasfoot. Cabe na etapa 16d (tutorial), sem antecipar a etapa, com uma regra que já vale agora:
  - **Todo recurso novo nasce explicado:** o texto do que faz e do que muda, pelo `t()`, junto do recurso. Assim a 16d junta as peças em vez de escrever tudo no fim.
  - **Na 16d:** primeira temporada guiada (escalação, tática, partida, mercado, finanças), guia curto na primeira visita de cada tela, botão ? em cada tela e em cada opção com a explicação e o efeito, uma central de ajuda com busca e dicas depois do jogo quando algo pesou no resultado. Tudo pode ser pulado e revisto, e respeita "menos movimento".
  - **Nas táticas:** linha de "ganha e paga" em cada instrução, botão ? com o mini-campo mostrando o efeito, guia de 4 passos na primeira vez e dica depois do jogo ligada às estatísticas novas.

## Rastro da bola no mini-campo (pedido do dono, 02/12/2026)

Muitas vezes um dos times joga de branco, a mesma cor da bola, e fica difícil acompanhar onde ela está. Como corrige um problema do que já existe, entra agora:

- **Rastro curto atrás da bola:** uma faixa amarelada e clara, que some em 280 ms. Quanto mais rápida a bola, mais longo o rastro; bola parada não deixa rastro. Fica embaixo dos jogadores, para não cobrir os números.
- **Só visual:** guardado pela tela (`ControleAoVivo.registrarRastro`), sem tocar no motor. O teste confere que o mesmo jogo termina igual com ou sem o rastro.
- **Sem saltos falsos:** a bola que pula mais de 12 m entre dois quadros (saída de bola depois do gol, troca de lado, tempo morto passando rápido) apaga o rastro.
- **Bola mais visível:** um pouco maior e com contorno escuro mais grosso.
- **"Menos movimento":** o rastro some, e a bola fica só com o contorno.

## 17c, lote T1 feito: tática em camadas no motor (02/12/2026)

- **Tática nova** (`packages/engine/src/partida/tatica.ts`): estilo pronto + 14 instruções (as 13 da proposta, com o lado preferido separado de "por onde atacar"). Nove estilos prontos: os oito da proposta e o Ataque total, que já existia e a CPU usa no tudo ou nada. Mexeu numa instrução, o estilo vira "Personalizado"; voltando às instruções de um pronto, o nome volta.
- **Compatibilidade:** a tática antiga (estilo, marcação, concentração) é convertida ao abrir a carreira e ao entrar na partida (`normalizarTatica`): Ataque total e Cadenciado viram Ataque total e Segurar o resultado; marcação vira Pressão na bola; concentração vira Por onde atacar.
- **Motor lê um perfil numérico** tirado das instruções (`perfilDaTatica`), refeito a cada mudança: avanço com e sem a bola, linha, largura, quantos vão na bola, marcação colada, bote, cansaço, pesos de passe, condução, drible, cruzamento e chute de fora, saída de bola, profundidade e lado preferido.
- **Novidades no jogo:**
  - Transições: 6 segundos depois de a posse mudar, vale a ordem do time (contrapressão com até 3 na bola; recompor com 1 e marcação encaixada; contra-ataque sobe e acelera; segurar toca a bola).
  - Linha adiantada demora a virar na bola nas costas e pega mais impedimentos; linha recuada e bloco baixo marcam encaixado perto do gol e fecham as linhas de chute (o ferrolho).
  - Pressão alta atrapalha a saída de bola do adversário; saída curta treinada erra menos no próprio terço; passe curto é mais seguro e o ritmo rápido erra mais.
  - Toque para trás ou de lado para quem está livre quase nunca se perde (vale para todos).
- **Equilíbrio** (`pnpm equilibrio`, `docs/EQUILIBRIO.md`, 100 jogos por par): nenhum estilo passa de 55% (o mais alto, Ligação direta, faz 51%) e cada um tem um confronto ruim. Os defensivos somam menos pontos num jogo de 0 a 0 de times iguais, como esperado. O teste roda um lote pequeno na CI. Ajustes feitos pela matriz: Segurar o resultado ficou sem o passe curto (com ele, o time perdia a bola perto do gol) e com "recompor"; Posse de bola sem "segurar a bola" ao recuperar; Ligação direta sem o ritmo rápido; cansaço da pressão um pouco menor.
- **5-0-5:** contra um 4-4-2 da mesma força faz cerca de 44% dos pontos (teste). Apertar mais o meio vazio fica para o ajuste fino da 16f.
- **Estatísticas novas** na aba Jogo, com explicação ao passar o mouse: altura média da linha, bolas roubadas no ataque e passes do adversário por desarme. Linha adiantada rouba menos bolas no ataque porque ganha a bola pelo impedimento (que não conta como roubada).
- **Tela:** a aba Instruções da partida e a tática da carreira usam o mesmo painel: estilos prontos em cima e as instruções em três grupos (Com a bola, Transição, Sem a bola), cada uma com três botões e a linha do que ganha e do que paga. O amistoso escolhe entre os nove estilos.
- **Técnico da CPU com os estilos novos:** adiantar o time agora é Pressão alta; o tudo ou nada é Ataque total; segurar a vitória por 1 gol passa a Segurar o resultado só a partir dos 80 minutos.
- **Calibração** (`docs/CALIBRACAO.md`, 10.000 jogos): tudo dentro das metas menos o favorito com 10 de força a mais, que vence 72,5% (meta até 72%). Fica para o ajuste fino da 16f.
- Motor 0.55.0.

## Ideias do dono para depois (02/12/2026)

- **Partida em 3D (opção, não substitui o 2D):** aprovada como ideia para depois da 16c, junto das animações de entrada e intervalo e do clima. Estilo próprio (não realista), câmeras de TV, do alto e atrás do gol, e a altura da bola tirada dos lances só para a tela. Antes da etapa, uma demo curta para o dono aprovar o visual.
- **Preço:** conversa antes do lançamento (Fase 18), com comparação de jogos de técnico, o que a comunidade acha justo e modelos de preço (único, desconto de lançamento, preço regional). A ideia do dono: preço baixo e justo, que faça o jogador sentir que valeu cada centavo.

## 17c, lote T2a feito: bola parada com as regras e ensaiada (02/12/2026)

Pedido do dono: o que foi feito no pênalti vale para toda bola parada. Como corrige o que já existia, entrou junto com a bola parada que estava prevista para o lote T2.

- **Arrumação até a cobrança** (antes, escanteio e falta saíam no mesmo segundo): escanteio 10 s, falta direta 12 s, falta cruzada 10 s, falta comum 4 s, lateral 3 s, tiro de meta 6 s. Cada um vai para o lugar dele correndo ou trotando, e o lance sai das posições de verdade.
- **Regras:** na falta e no escanteio, a defesa fica a 9,15 m da bola; no lateral, a 2 m; no tiro de meta, o adversário fica fora da área. Escanteio e falta perto da área já armados saem antes do apito final.
- **Falta direta:** barreira de 3 a 5 (conforme a distância) a 9,15 m, cobrindo o canto do lado da bola, com o goleiro no outro canto; três atacantes na área e um encostado na barreira; o resto da defesa marca quem está na área.
- **Escanteio e falta cruzada:** quem vai para a área segue a bola parada do time (3 a 6, os melhores no alto), um fica na entrada da área para o rebote; a defesa marca por zona, mista ou individual e deixa 0, 1 ou 2 na frente para o contra-ataque; o goleiro fica na linha.
- **Bola parada da tática** (fica igual quando o estilo muda): batida do escanteio (fechada, aberta, primeiro pau, segundo pau, curta), quantos vão para a área, marcação no escanteio contra, quantos ficam na frente e falta pelo lado (cruzar ou rolar). Efeitos pequenos e com resposta: área lotada vence a marcação individual e perde para a zona; batida fechada faz o goleiro sair mais; deixar gente na frente abre a área. Gol por escanteio fica perto de 4%.
- **Calibração:** com o adversário fora da área no tiro de meta, sumiram alguns gols de roubada na saída de bola (de 2,54 para 2,37 por jogo). A chance de gol de cada chute subiu um pouco (xG base 0,95 para 1,0; cabeça 0,5 para 0,53) e tudo voltou para dentro das metas, inclusive o favorito com 10 de força a mais (71,1%).
- Motor 0.56.0.

## Divulgação e nome do jogo (pedido do dono, 02/12/2026)

Com o jogo pronto ou perto disso (antes da Fase 18), conversar sobre:

- **Página da Steam:** trailer e capturas, seguindo o que os jogos de técnico fazem (é o primeiro contato do jogador com o jogo). Levar exemplos, uma proposta de roteiro do vídeo e a lista de imagens (cápsula, capturas, GIFs).
- **Nome:** manter NewBras ou trocar por um que soe mais como jogo de futebol. Levar opções e conferir se estão livres (marca, Steam, domínio).

## 17c, lote T2b feito: instruções especiais e forma sem a bola (02/12/2026)

- **Instruções especiais** (até 2 com a bola e 2 sem a bola, como no PES), guardadas na tática e mantidas quando o estilo muda:
  - Com a bola: toque curto (aproximação e passe curto), bola nas costas (mais passe em profundidade), pivô (bola no atacante alto e forte), laterais por dentro (viram meio-campistas), ultrapassagem (lateral passa por fora do ponta), inversão de jogo (passe para o outro lado vale mais) e cruzar cedo (cruza a partir de 66 m em vez de 78).
  - Sem a bola: linha de impedimento (a linha sobe junto e pega mais impedimentos, mas demora mais a virar), marcar o craque (o melhor marcador cola no jogador mais forte do adversário), pressionar o goleiro (dois na bola e a saída curta dele erra mais), três na frente (os atacantes não voltam), falta tática (para o contra-ataque com falta, no máximo uma a cada 8 minutos, cartão mais fácil, quem tem amarelo não arrisca) e dobra nas pontas (mais um na bola aberta no próprio campo).
  - Medidas contra um time igual (200 jogos cada): todas entre 42% e 52% dos pontos, com o custo aparecendo (a linha de impedimento mais que dobra os impedimentos do adversário; a falta tática dobra os amarelos).
- **Forma sem a bola:** uma segunda formação para quando o time não tem a bola. As vagas são casadas pela distância (cada vaga de ataque vai para a vaga de defesa mais perto). A troca leva tempo: nos 6 segundos depois de recuperar, o time ainda está na forma de defesa (o contra-ataque sai mais lento); nos 4 depois de perder, ainda na de ataque; e cansa 10% mais. Com o custo, um 4-3-3 que defende no 4-5-1 marca menos e sofre menos que o 4-3-3 puro, com aproveitamento parecido.
- **Painel de tática:** grupo novo "Instruções especiais", com o limite à vista (botões apagados quando já há 2) e o efeito de cada uma ligada, e a escolha da forma sem a bola.
- Os padrões não mudaram (sem especiais e sem forma sem a bola, o jogo é o mesmo). Motor 0.57.0.

## 17c, lote T2c feito: planos A, B e C, gatilhos e tela de tática (02/12/2026)

- **Planos:** o plano A é a tática e a formação com que o time começa; B e C são alternativas com estilo, instruções, especiais, bola parada, forma sem a bola e formação própria (ou "a que estiver em uso"). Um plano novo começa igual ao A.
- **Na partida:** a aba Instruções mostra "Plano em uso" com A, B e C (Shift + 1, 2 ou 3). Trocar de plano muda a tática e, se o plano tiver, a formação (quem está em cada vaga continua nela) e aparece no lance a lance ("passa para o plano B").
- **Gatilhos** (até 6): usar o plano X quando estiver perdendo, empatando ou ganhando a partir de um minuto, com a opção "só com um a menos". Cada gatilho vale uma vez por jogo. O padrão é perguntar: o jogo para, com "Usar o plano B" ou "Seguir no plano A"; marcando "Trocar sozinho", troca direto. Sem ninguém na tela (simulação), troca sozinho. Depois de "Pular para o fim", quem cuida do time é a CPU, como antes.
- **Tela de tática da carreira:** a aba Escalação ganha "Escalação" e "Tática". Na tática: planos em abas, formação do plano, o painel de instruções e um mini-campo de prévia, com e sem a bola, mostrando a linha defensiva e onde começa a pressão (a conta usa os mesmos números do motor). Antes do jogo, a mesma tela fica recolhida acima da escalação.
- Motor 0.58.0 (sem planos, o jogo é o mesmo).

## 17c, lote T3a feito: instruções individuais e funções novas (02/12/2026)

- **Instruções individuais** (aba Instruções do popup do jogador, na escalação da carreira e na aba Time da partida), até 3 por jogador: drible (menos, mais), chute de fora (menos, mais), passe (mais seguro, mais arriscado), posição (por dentro, aberto), avanço (mais atrás, pisar na área), pressão (segurar a posição, pressionar mais), bote (cuidadoso, duro) e voltar para marcar (sim, não). A instrução manda sobre a especialidade: "chute de fora: menos" segura até quem tem Bomba.
- **Conflito com a função:** a instrução que briga com a função fica em laranja, com o motivo (volante aberto, zagueiro pisando na área, ponta por dentro, falso 9 na área, ponta que volta sem voltar...). Ela vale mesmo assim; o aviso é para o técnico saber o que está pedindo.
- **Fica para depois:** "marcar individual um adversário escolhido" (estava na proposta). Antes do jogo o adversário não está definido; a especial "Marcar o craque" cobre o caso mais comum. Volta a ser vista com o relatório do adversário (lote T3b).
- **Funções novas:** lateral invertido (LD e LE: fecha por dentro, vira meio-campista e cruza pouco), zagueiro que sai na marcação (sai da linha, dá mais bote), meia infiltrador (MC: chega na área vindo de trás e é procurado nas costas da zaga) e ponta que volta (PD e PE: ajuda o lateral, defende mais e ataca menos). Com 28 funções, a escalação automática também passa a usar as novas quando são as melhores para o jogador.
- **Calibração:** todas as medidas dentro das metas. Motor 0.59.0.

## 17c, lote T3b feito: CPU que lê o adversário e relatório do adversário (02/12/2026)

- **Perfil do técnico da CPU:** estilo preferido e flexibilidade (0 a 1). Enquanto o banco não tem os técnicos reais, o perfil sai do id do clube (sempre o mesmo): equilibrado é o mais comum, depois contra-ataque, posse, pressão alta, pelas pontas, ligação direta, retranca e ataque total; retranqueiros são os menos flexíveis. Com os técnicos reais (dados atualizados antes do lançamento), cada um ganha o seu.
- **Antes do jogo,** a CPU olha os titulares dos dois times:
  - Fraquezas do adversário: zaga lenta (bola nas costas), zaga fraca no alto (atacar pelas laterais e cruzar cedo), meio fraco no passe (pressão alta), dependência do craque (marcar o craque) e lado da defesa mais fraco (lado preferido).
  - Ameaças: atacantes rápidos (linha recuada), forte no alto (fechar as pontas e marcação individual na bola parada) e meio forte no passe (fechar o meio).
  - O técnico aplica as respostas, das mais claras para as menos, até onde a flexibilidade deixa (0 a 4). Bem mais fraco e flexível, o técnico ofensivo passa ao contra-ataque.
- **Durante o jogo,** a cada 15 minutos, o técnico flexível lê as estatísticas e faz uma mudança: fecha as pontas se sofre muitos cruzamentos, recua o bloco se leva muitos chutes, aperta a marcação com pouca posse e sem estar ganhando. A mudança aparece no lance a lance. A lógica de placar e minuto continua, e ao voltar ao equilíbrio ele volta à tática que montou para o jogo.
- **Equilíbrio:** contra um time igual sem leitura, a CPU com perfil faz 49,7% dos pontos (300 jogos). A leitura dá variedade, não força.
- **Relatório do adversário** antes do jogo da carreira: estilo provável (com as especiais que ele deve usar), até dois pontos fracos e dois cuidados, da mesma leitura.
- **Onde vale:** no adversário do técnico humano. Os outros jogos do dia seguem com a CPU sem perfil, para não pesar na simulação do mundo.
- Motor 0.60.0. Com isso, a 17c (táticas) está completa.

## 17d, primeira parte: a especialidade que decide o lance aparece na partida (03/12/2026)

- **No motor:** o evento de gol, defesa, bloqueio, bola na trave e pênalti perdido diz qual especialidade pesou no lance (`especialidade`: de quem, qual, nível que valeu já descontada a resposta do adversário). Na defesa e no bloqueio vale a de quem defendeu; no gol e na trave, a de quem chutou. Conta só a especialidade que entrou no valor do lance, não a que só puxou a escolha da jogada, nem as de corrida. Não muda resultado (nenhum sorteio novo). Com times de força 82, sai cerca de 2 por jogo; com times reais, menos.
- **Na partida:** antes de a bola sair, o jogador ganha um destaque rápido (0,9 s): anel na cor do nível (bronze, prata, ouro) e uma placa com a estrela, o nome da especialidade e o nome dele. Depois a bola voa e vem o resultado. Com "menos movimento", a placa aparece parada, sem crescer.
- **Opções:** "Destaque das especialidades na partida" (ligado de fábrica). Desligado, o lance sai sem a pausa.
- Motor 0.61.0. A segunda parte da 17d põe as especialidades nas telas (ficha, cartão, olheiro, mercado), a notícia de subida de nível e o peso pequeno no valor de mercado e na escolha da CPU.

## 17d, segunda parte: especialidades nas telas, notícia de subida e peso no mercado (03/12/2026)

- **Ficha:** a aba "Especialidades" do jogador (feita na 17b) segue como a ficha completa: nível, o que faz e quanto falta para o próximo.
- **Cartão do campo:** na escalação, cada jogador ganha uma estrela na cor da melhor especialidade (bronze, prata, ouro), com o número de especialidades ao lado quando tem mais de uma. A dica lista todas.
- **Mercado:** coluna "Especialidades" com as duas melhores em plaquinhas da cor do nível (as outras na dica, com "+n") e filtro por especialidade. Com posição escolhida, o filtro mostra só as que servem (de goleiro ou de linha); com o filtro ligado, a especialidade buscada aparece primeiro na coluna.
- **Olheiro e base:** os relatórios do olheiro e a lista dos garotos da base mostram as especialidades do mesmo jeito.
- **Notícia de subida:** depois de cada jogo, quem do elenco ganhou uma especialidade ou subiu de nível vira notícia ("ganhou a especialidade X (bronze)", "subiu para prata em X", "chegou ao ouro em X"). Na primeira conta não há com o que comparar, então nada é anunciado; a histerese da 17b evita notícia de sobe e desce.
- **Peso no valor de mercado:** 2% por nível de especialidade (bronze 1, prata 2, ouro 3), até 12%. Calculado sem a data, para não depender de quando foi feito.
- **Peso na escolha da CPU:** entre os candidatos que cabem no orçamento, a CPU compara força mais 1,5 por nível de especialidade. A força continua mandando; a especialidade desempata.
- Motor 0.62.0. Com isso, a 17d está completa. A próxima é a 17e (cerimônia do melhor do mundo).

## Pênaltis com defesa do goleiro e placar em duas linhas (03/12/2026)

- **Números do pênalti:** em 1.500 jogos de times de força 75, eram 81% de gols, 8% defendidos e 11% para fora ou na trave; o goleiro quase nunca pegava. Agora: perto de 76% de gols, 17% defendidos e 7% para fora ou na trave, como no futebol de verdade. A nota de cobrança, o Pênalti frio, a nota de pênalti do goleiro e o Pegador de pênalti continuam decidindo quem converte e quem pega.
- **Na tela:** no pênalti, o goleiro se joga junto com a bola. Na defesa, vai no canto dela; no gol e no chute para fora, quase sempre no outro canto (às vezes no certo, sem chegar). A defesa acontece no canto, em cima da linha, e não mais no meio do gol. Só visual.
- **Narração:** "GOL do time! Fulano, de pênalti." e "Goleiro defende o pênalti de Fulano!". O evento do chute passa a dizer que foi de pênalti (`penalti`).
- **Disputa de pênaltis:** continua só com o placar das cobranças (não tem cena). Ver as cobranças uma a uma, com o goleiro pulando, combina com a cena própria de eventos da Fase 17; fica anotado para ser feito junto com as cenas (17e em diante), sem antecipar.
- **Placar da partida ao vivo:** em duas linhas. Em cima, no centro, os times, os escudos e o placar em destaque (fonte maior); embaixo, o relógio numa linha de altura fixa (o "acelerando" e o acréscimo não empurram mais nada) e os controles centralizados. Pedido do dono, porque o cabeçalho deformava com o jogo acelerado.
- Motor 0.63.0.

## 17e: melhor do mundo com listas, votação, boato e cerimônia (03/12/2026)

- **Calendário, como na vida real:** 15 de dezembro, os 100 indicados; 22, os 50; 29, os 30 e abre a votação; 10 de janeiro, fecha a votação e saem os 3 finalistas; 12 de janeiro, vaza uma lista; 15 de janeiro, a cerimônia. Cada lista sai da anterior (quem caiu não volta), pela nota do ano naquele dia. As listas aparecem em ordem alfabética: a ordem só sai na cerimônia.
- **Quem concorre:** os premiados das ligas no ano (Bola de Prata), pela nota da 15c: nota da temporada, força da liga, Bola de Ouro e títulos do clube e da seleção no ano. O ano em que a carreira começou no meio continua sem prêmio.
- **Votação:** votam o técnico e o capitão de 24 seleções (as que mais têm indicados entre os 100), cada um com seu top 3 (5, 3 e 1 ponto), sem votar em compatriota nem em si mesmo; votam também o técnico humano (escolhe na aba Prêmios, pode trocar até o fechamento; quem não vota se abstém) e o capitão do time dele. O voto pesa pouco: soma à nota do ano no máximo 1,5 (para o mais votado), então ganha quem foi melhor de verdade. Depois da cerimônia, a aba mostra os pontos de cada um e a lista de quem votou em quem.
- **Lista vazada:** um veículo fictício (Folha do Apito, Rede Escanteio, Correio da Pequena Área, Diário do Meio-Campo, Jornal da Marca do Pênalti, Revista Bola Rolando) publica uma ordem dos 10. Pode estar certa (25%), com as posições trocadas (35%), com dois ou três nomes de fora (25%) ou toda errada (15%). Sorteio pelo `Rng` da carreira: o mesmo salvamento sempre vaza a mesma lista.
- **Cerimônia (cena própria):** abertura, revelação do ano, técnico do ano, do 10º ao 4º, os 3 finalistas e então o 3º, o 2º e o melhor do mundo, com a bola dourada. Os jogadores do técnico aparecem em destaque. Segue sozinha, com "Próximo", "Pular" (Esc) e o resumo dos 10 no fim; com "menos movimento", sem animação. Abre sozinha no dia e pode ser revista em Prêmios.
- **Técnico do ano:** entre os técnicos da temporada das ligas, pela força da liga, o título e as conquistas continentais e mundiais do clube. O técnico humano premiado ganha 5 de reputação. **Revelação do ano:** entre as revelações das ligas, pela nota e a força da liga.
- **Evento tem cara de evento:** cada etapa (100, 50, 30, finalistas e boato) tem uma tela de anúncio no dia, com os jogadores do técnico na lista, e o avanço para ("Saiu novidade do melhor do mundo"). Na lista dos 30, o botão leva direto à votação. A aba Prêmios ganha o aviso amarelo das novidades e o vermelho do voto pendente.
- **Moral:** os jogadores do técnico ganham moral em cada etapa (100 e 50: +2; 30: +3; finalistas: +4; entre os 10 na cerimônia: +8).
- No 1º de janeiro ficam só as posições nos rankings mundiais (técnicos e clubes).
- Motor 0.64.0. Com isso, a 17e está completa. A próxima é a 17f (coletiva com cena própria).

## 17e, segunda parte: o melhor do mundo e os rankings com o momento real (03/12/2026)

Pedido do dono: o primeiro ano não pode sair só dos campeonatos que acabaram dentro da carreira, e Champions, ligas europeias e seleções precisam valer bem mais que os campeonatos daqui. "Nem que para isso precisemos trazer dados reais de como estão as coisas no momento do lançamento", e o mesmo para a reputação de técnicos e clubes e o ranking da Fifa.

- **Temporada do prêmio de agosto a julho, como o prêmio de verdade:** agosto de 2025 a julho de 2026 é o melhor do mundo de 2026. Calendário novo: 100 indicados em 10 de agosto, 50 em 24, 30 e votação em 7 de setembro, finalistas em 5 de outubro, boato em 19 de outubro e cerimônia em 26 de outubro. Entram as ligas que terminaram na janela (as europeias de maio e o Brasileirão de dezembro anterior) e os títulos e finais que terminaram nela (Champions de maio, Libertadores de novembro, Copa do Mundo de julho).
- **Pesos novos:** cada ponto de força da liga acima de 70 vale 0,9 (antes 0,6). Títulos e finais: Copa do Mundo 8 e 3, Champions da UEFA 6 e 2,5, Euro e Copa América 4 e 1,5, Libertadores 3 e 1, outras copas de seleções 2,5 e 0,8, Mundial de Clubes 2 e 0,8, Champions da Ásia, África e Concacaf e as outras continentais 1,5 e 0,5. O vice agora também conta.
- **Fotografia do momento real no banco** (`momento`, ver DADOS.md), com fontes e data da consulta:
  - O Ballon d'Or 2026 de verdade (Harry Kane, Mbappé, Lamine Yamal, Rodri, Messi... os 30), com a revelação (Lamine Yamal) e o técnico do ano (Luis de la Fuente). A temporada dele terminou antes da carreira, então o primeiro melhor do mundo do jogo tem o resultado real: as listas, a votação (com o voto do técnico), o boato e a cerimônia acontecem do mesmo jeito, com folga para a votação não mudar a ordem. Os 100 e os 50 se completam com os jogadores mais fortes do mundo.
  - O Ballon d'Or 2025 (Dembélé, os 10 primeiros) já aparece no histórico.
  - As tabelas finais de 2025/26 (Premier League, LaLiga, Serie A, Bundesliga, Ligue 1, Liga Portugal, Eredivisie) e do Brasileirão 2025, com os artilheiros. Aparecem na aba Prêmios (campeão, tabela e artilheiro; sem a Bola de Prata, que é do jogo) e entram no ranking de clubes no lugar do estimado pelo nível.
- **Ranking de clubes:** passa a contar também os campeões e vices de antes da carreira que o banco já tinha (Champions 2025/26 do PSG, Libertadores 2025 do Flamengo...). As continentais pesam pela confederação: Champions da UEFA e Libertadores 20 e 10; as da Ásia, África e Concacaf 9 e 4; Liga Europa e Sul-Americana 12 e 6; as outras 5 e 2. O PSG, bicampeão europeu, abre o ranking.
- **Próximo lote (dados reais de técnicos e seleções):** o ranking da Fifa das seleções, com os pontos reais e andando com os jogos (hoje as seleções só têm reputação de 1 a 5), e os técnicos reais dos clubes grandes e das seleções com reputação (hoje os nomes são gerados pelo país). A mesma fotografia leva esses dados, atualizável antes do lançamento.
- Motor 0.65.0.

## 17e, terceira parte: ranking da Fifa e técnicos de verdade (03/12/2026)

Continuação do pedido do dono de começar a carreira com o futebol como ele está de verdade.

- **Ranking da Fifa das seleções:** começa com os pontos oficiais (o ranking de 07/10/2026, as 211 seleções, na fotografia do momento) e anda a cada jogo de seleção com a fórmula da Fifa (P = P antes + I × (W − We), We = 1 / (10^(−dif/600) + 1)). Importância: amistoso 10; Liga das Nações 15 na fase de liga e 25 nas finais; eliminatórias 25; copas continentais 35 (40 das quartas em diante); Copa do Mundo 50 (60 das quartas em diante). Pênaltis: 0,75 para quem ganha e 0,5 para quem perde. No mata-mata das copas, quem perde não perde pontos. Quem não está no ranking oficial começa pelo nível do país.
- **Na tela:** a aba Prêmios ganha o "Ranking da Fifa", com as 30 primeiras (ou todas), a seleção do técnico e a do país do clube em destaque e a seta de quem subiu ou caiu desde o começo do mês.
- **Técnicos de verdade:** a fotografia traz os técnicos dos clubes grandes de 2026/27 (Premier League, LaLiga, Serie A, Bundesliga, PSG e Palmeiras) e das seleções depois da Copa (Espanha, Argentina, Brasil, França, Alemanha, Holanda, Bélgica, Croácia, Senegal), com a reputação de 0 a 5. Eles dão o nome do técnico da CPU e, no ranking de técnicos, a reputação pesa 70% (o tamanho do clube, 30%); os técnicos das seleções votam com o nome de verdade no melhor do mundo. Quem não está na fotografia segue com um nome gerado pelo país.
- **Atualização:** os técnicos mudam muito; antes do lançamento, a fotografia é atualizada (técnicos, ranking da Fifa e a temporada mais recente). O editor da 17g poderá trocar tudo isso também.
- **Ainda não:** o ranking da Fifa não decide os potes dos sorteios nem os convites das seleções (que seguem pela reputação). Fica para quando os sorteios forem revistos.
- Motor 0.66.0.

## 17f: coletiva de imprensa com cena própria (03/12/2026)

A pergunta solta da imprensa (15d) vira uma coletiva, como no FIFA: o técnico entra na sala de imprensa, três repórteres perguntam em sequência, ele responde e sai.

- **Quando:** as mesmas ocasiões da 15d. Antes do jogo grande (clássico, mata-mata ou adversário bem mais forte), no dia do jogo. Depois de uma vitória ou derrota que chama atenção, com 2 dias para responder. Saves antigos, sem perguntas, seguem com a pergunta única.
- **As perguntas saem do momento do clube:**
  - **Antes:** o tom do jogo (o texto muda para clássico, favoritismo do adversário ou decisão), os desfalques (algum dos 11 mais fortes lesionado ou suspenso), a sequência (3 vitórias seguidas ou 3 jogos sem vencer), o craque do adversário e o próximo jogo.
  - **Depois:** o resultado, o destaque (o melhor em campo na vitória, com nota 7,5 ou mais; na derrota, o expulso ou quem foi mal), a pressão da diretoria (derrota com a confiança abaixo de 40), a sequência, a torcida e o próximo jogo.
  - Cada coletiva tem duas variações de texto, repórteres com nomes do país do clube e veículos fictícios (a lista agora é compartilhada com o boato do melhor do mundo).
- **Nenhuma opção ilógica:** só se culpa a arbitragem quando houve expulsão nossa ou pênalti contra (os da disputa não contam); só se fala de desfalque quando há desfalque; elogio é para quem foi bem; cobrança, para o expulso ou para quem foi mal.
- **Efeitos:** cada resposta mexe na moral do time, na do jogador citado (com o humor, se for muito), na torcida e na diretoria. O efeito aparece no botão antes de responder e no resumo do fim. Antes do jogo, o tom da primeira resposta ainda pesa no resultado, como na 15d. Respostas fortes viram notícia: provocar, culpar a arbitragem, cobrar o elenco, criticar ou elogiar um jogador e dizer que o cargo está nas mãos da diretoria.
- **A cena:** no painel atrás da mesa, o escudo e o nome do clube se repetem nas cores dele. Os microfones dos veículos ficam na mesa, e o de quem pergunta sobe e acende. O flash das câmeras dispara a cada pergunta. A placa leva o nome do técnico. "Responder depois" fecha sem responder (só antes da primeira resposta); "Pular" e Esc respondem o resto do jeito mais neutro. Com menos movimento, nada se mexe nem pisca.
- Motor 0.67.0.

## 17g, primeira parte: países, seleções e técnicos no editor (03/12/2026)

O Editor de Equipes ganha três partes no topo: "Times e jogadores" (a de sempre), "Países e seleções" e "Técnicos". As competições (segunda parte) e o pacote completo com escudos e camisas próprios (terceira parte) vêm em seguida.

- **Países e seleções:** lista dos países com as cores da seleção e a busca por nome ou código. No país: nome, confederação, estilo dos nomes dos jogadores gerados, profundidade (só informativa: as divisões vêm das competições), cores, temporada dos clubes e até 4 janelas de transferência. Na seleção: reputação de 1 a 5, pontos no ranking da Fifa (vazio: o jogo calcula pela profundidade) e o técnico de verdade, com reputação. "Adicionar país" cria um país novo com código de 3 letras, começando só com a seleção (para ela jogar, precisa de 23 jogadores da nacionalidade e de uma competição).
- **Técnicos:** escolhe o país e edita o técnico da seleção e de cada time, por divisão, com a reputação (de Municipal a Mundial). Fica na fotografia do momento real, a mesma dos técnicos de verdade da 17e. Vazio: na carreira, o jogo gera um nome do país. O campo "Técnico" do cadastro do time continua valendo como nome sem reputação.
- **Patch:** países, seleções e a fotografia do momento entram no patch, contam como mudanças salvas e viajam no patch exportado. O patch de terceiros agora traz também países, seleções, competições, estados, datas Fifa, técnicos e a fotografia (antes, só times e jogadores). Como antes, a carreira guarda as edições que valiam quando começou.
- **Técnico do ano da CPU:** o prêmio do melhor do mundo agora também sobe a reputação do técnico da CPU no ranking de técnicos (6 pontos, perdendo 15% por ano, como os títulos). O humano segue ganhando 5 de reputação na hora.
- Motor 0.68.0.

## 17g, segunda parte: competições no editor (03/12/2026)

O editor ganha a parte "Competições": escolhe o país (ou "Continentais e mundiais") e edita cada liga, copa, estadual, supercopa e continental.

- **Dados:** nome, nome curto, divisão (nas ligas), começo e fim no ano, pontos por vitória e empate, e os critérios de desempate na ordem (subir, tirar e acrescentar). Pontos e desempate só aparecem quando há fase com tabela.
- **Participantes:** os fixos, com escudo, para tirar e acrescentar pela busca (times do país; nas continentais, de qualquer país; nas de seleções, os países). Sem vagas, a quantidade acompanha os fixos; com vagas, ela fica editável. Numa liga, quem entra sai da liga em que estava, com aviso antes de salvar (cada clube joga uma divisão só).
- **Formato:** cada fase com o que dá para mexer sem quebrar o regulamento: grupos, turnos e quantos avançam; jogos por time e quantos avançam direto na fase de liga; jogo único ou ida e volta, final em jogo único, prorrogação, pênaltis e gol fora no mata-mata. Dá para pôr um mata-mata no fim e tirar a última fase.
- **Acesso e rebaixamento** (ligas): tipo, para qual liga e as posições ("17-20" ou "1, 2, 5").
- **Vagas que dá em outras competições:** as vagas por posição, campeão ou vice, na entrada ou direto numa fase (o 1º ao 4º da Série A na fase de grupos da Libertadores). Mudar, tirar e criar. A vaga que já existia muda no mesmo lugar, porque a ordem pesa nos potes. A quantidade esperada da competição de destino acompanha os clubes que a vaga traz.
- **Liga e copa novas:** "Nova liga" (pontos corridos, turno e returno, na próxima divisão) e "Nova copa" (mata-mata de ida e volta, com final em jogo único). Elas entram no calendário da carreira como as outras, e um teste confere. Só as criadas no editor podem ser deletadas; as do banco oficial ficam, para nenhuma vaga apontar para o nada.
- **Só grava o que mudou:** salvar sem mexer não cria mudança no patch.
- **Carregamento:** o editor, a carreira e o amistoso vêm em arquivos à parte, carregados quando abertos. O arquivo principal tinha passado de 2 MB (o limite do modo offline) e caiu para 262 KB.

## Modo história: desenho (pedido do dono, 03/12/2026)

O "time fraco de fictícios" (que já estava para depois da Fase 16) vira o **modo história**, ao lado do modo normal (escolher qualquer time). Planejado como **17i**, depois do resto da Fase 16 (16c a 16f) e antes do lançamento, em partes. Ainda não começou; este é o desenho para o dono aprovar.

- **Onde começa:** no Brasil, porque é a pirâmide mais longa do jogo (estadual, Série D, C, B e A, Copa do Brasil, Libertadores e Mundial) e é o público do jogo. O clube é nosso, fictício, de uma cidade fictícia do interior, e é o pior do jogo: joga só o estadual, sem divisão nacional, com elenco amador, estádio pequeno e dívida. Escudo, camisa, hino em texto, estádio e todos os jogadores são criados à mão por nós.
- **O menino:** um meia de 15 anos na base, fraco hoje (força perto de 40) e com potencial de craque mundial. Passe e chute de longe são os destaques, com especialidades para crescer (passe decisivo, chute de fora da área, bola parada). Não pode jogar no profissional antes dos 16 anos. Os atributos e o crescimento são fixos (a mesma história para todo mundo); o que muda é o treino, os minutos e as escolhas do técnico.
- **O dilema:** quanto melhor o menino fica e mais longe o clube está do nível dele, mais os grandes procuram e mais ele pede para sair (mercado aquecido da Fase 13). O técnico segura com promessas, salário, braçadeira, títulos e projeto, ou vende muito bem, com percentual de revenda, para montar o time e subir. Recusar tudo tem custo: moral, rendimento e, no fim, o menino força a saída.
- **Preso ao clube:** neste modo, o técnico não aceita convites de outros clubes até ganhar pelo menos um título de cada competição mais difícil que o clube pode disputar: estadual, Série A, Copa do Brasil, Libertadores e Mundial de Clubes. Depois disso, a carreira fica livre.
- **Seleções:** também liberadas por conquistas, em degraus: primeiro as seleções pequenas, depois as médias e, no fim, as grandes. O dono vai definir os degraus.
- **Capítulos e cenas** (todas com "Pular" e respeitando "menos movimento"):
  - Prólogo: a chegada à cidade, o estádio vazio e a conversa com a diretoria (a dívida, o elenco, a meta de não cair no estadual).
  - O menino: o treinador da base mostra o garoto num treino no campinho.
  - A estreia dele no profissional, aos 16 anos.
  - Cada acesso, com festa na cidade e na sala de troféus.
  - A primeira proposta grande pelo menino: o empresário na sala e a decisão.
  - A renovação histórica ou a despedida.
  - A primeira Série A, o primeiro clássico, a primeira Libertadores e o Mundial.
  - O epílogo: o técnico vira lenda do clube e a carreira livre é liberada.
- **Objetivos na tela:** a lista do capítulo atual (o que falta para o próximo) e as conquistas que liberam a carreira livre e as seleções.
- **O que o motor precisa:** clube e menino fixos no banco (o clube também pode aparecer no modo normal, a definir), a trava de convites, o percentual de revenda nas vendas, o pedido de saída do menino pelo nível e pela ambição, e os capítulos guardados na carreira (como as conquistas da Steam).
- **Respostas do dono (03/12/2026):**
  - **Nomes**, criados por nós: o clube é a **Associação Atlética Pedra Serena** ("Serena", sigla PSE, apelido "as Garças"), da cidade fictícia de **Pedra Serena**, com as cores azul-petróleo e branco e o Estádio Municipal Seu Bento, o "Bentão", para 4 mil pessoas. O menino é **Téo Valadares**, o "Teozinho" (nome provisório: ver "Nomes do dono e dos amigos no modo história", 25/12/2026). O estado sai do estadual mais fraco do banco que dê vaga para a Série D (a definir na 17i).
  - **Seleções:** sem degraus próprios. Valem os convites pela reputação do técnico, como no modo normal: conforme ele sobe, chegam seleções mais fortes. A trava do modo história vale só para os clubes.
  - **Modo normal:** a Serena também aparece no modo normal, com o mesmo elenco e o Teozinho, para quem quiser tentar sem a história.

## 17g, terceira parte: imagens próprias e pacote completo (03/12/2026)

- **Escudo e camisa com imagem própria:** na aba "Escudo e camisas" do time, "Enviar imagem" troca o escudo desenhado (ou o desenho de uma camisa) por uma imagem PNG, JPG ou WebP. O editor reduz a imagem para no máximo 160 pixels e WebP, para caber no patch. As cores do clube continuam valendo no mini-campo e nos números. "Tirar imagem" volta ao desenho. O jogo segue sem trazer nenhum logotipo: a imagem fica só no aparelho de quem enviou e no pacote que ele exportar, e a tela avisa para usar só imagens que a pessoa pode usar.
- **Pacote completo:** em "Pacotes e planilhas" (antes "Planilhas e patches"), "Exportar pacote" gera um arquivo `.newbras.json` com nome, autor e descrição. Ele leva tudo o que foi mudado: times, jogadores, competições, países, seleções, técnicos, a fotografia do momento e as imagens próprias.
- **Importar com aviso:** ao escolher um pacote, a tela mostra o que vai mudar antes de aplicar: quantos times, jogadores, competições, países, seleções e técnicos entram, mudam ou saem, com alguns nomes, e se vêm técnicos de verdade, ranking da Fifa e imagens. "Aplicar pacote" junta por cima das edições de quem importa.
- **Planilhas:** continuam para times e jogadores. As competições viajam no pacote, porque o formato delas (fases, vagas, acesso e rebaixamento) não cabe numa planilha sem perder informação.
- Com isso, a 17g está completa. A próxima é a 17h (notícias com cara de jornal).

## 17h, primeira parte: o jornal e a rede (03/12/2026)

A lista de notícias da aba Início vira um jornal, com duas abas: "Jornal" e "Na rede".

- **Matérias:** cada notícia ganha editoria (resultados, mercado, elenco, clube, prêmios, seleção, boatos ou agenda, em cores diferentes), veículo fictício, horário de publicação e o escudo do clube de que fala, quando dá para saber. O tom (boa ou má notícia para o clube do técnico) sai do texto, e o dos jogos sai do placar. Valores em dinheiro aparecem com separador de milhar.
- **Manchete:** a matéria mais importante dos últimos 7 dias, sem as de agenda (convites, dia de jogo, fechamento do mês). Pesam prêmios, resultados e boatos, e o clube do técnico vale mais.
- **Filtro por editoria**, numa lista (sem rolagem para o lado).
- **Na rede:** perfis de imprensa fictícios de seis países comentam as matérias do clube do técnico (vitórias, derrotas, mercado, prêmios e boatos), cada um no seu tom: o brasileiro exaltado, o tabloide inglês, o espanhol tático, o italiano dramático, o alemão seco e o argentino de garra. A foto do perfil leva as cores do país. Nem toda matéria vira post, e as falas variam.
- **Nada novo no salvamento:** o jornal sai das notícias e da semente, então a mesma carreira mostra sempre o mesmo jornal.
- **Próxima parte:** os boatos de verdade, com sondagens e interesse de clubes que podem estar certos ou errados, ligados ao mercado.

## 17h, segunda parte: boatos de mercado (03/12/2026)

- **Boato sobre os craques do técnico:** com a janela do país aberta, cada dia tem 5% de chance de surgir um boato: um clube "estaria de olho" num dos 5 melhores do elenco (o mesmo tipo de clube que faria proposta de verdade). Só um boato por vez, e ele dura 14 dias.
- **Certo ou errado:** metade dos boatos é verdade. O verdadeiro vira proposta do clube citado (9% por dia, então a maioria confirma dentro do prazo), com a notícia "O boato se confirmou". O falso, ou o verdadeiro que não virou proposta, termina em "Boato desmentido". Ninguém sabe de antemão qual é qual.
- **No jornal:** os boatos entram na editoria Boatos, e a rede comenta no tom de cada perfil.
- O sorteio dos boatos tem semente própria, então as propostas que já existiam continuam iguais; a proposta que vem do boato é nova, por isso o motor sobe para 0.69.0.
- Com isso, a 17h está completa. Os boatos de técnico (o seu nome ligado a outro clube) e de transferências entre clubes da CPU ficam para quando o mercado aquecido for revisto.

## Pedido do dono para a 16c: notícias em grade (03/12/2026)

Anotado para a revisão do visual (16c), sem antecipar: o jornal da 17h fica como está até lá. Na 16c, as notícias passam a ser como num portal de notícias:

- **Grade de cartões**, cada um com miniatura (escudo, camisa ou foto gerada da cena), veículo com ícone, título curto e "há 2 horas".
- **Botão "Mais notícias"** para ver todas.
- **Interativas:** clicar abre a matéria inteira, com o texto completo (o que hoje é a frase da notícia vira o título, e o corpo é escrito a partir dos dados do jogo ou da transação).
- A rede ganha o mesmo cuidado: cartões de post com foto do perfil, curtidas e respostas.

**Ordem a partir daqui:** com a 17h fechada, a Fase 16 continua da 16c (revisão do visual), como estava combinado ("A Fase 16 continua da 16c quando a 17c fechar"; os itens 17d a 17h entraram antes a pedido do dono). Depois vêm 16d (tutorial), 16e (traduções) e 16f (testes de ponta a ponta), e então a 17i, o modo história.

## Dinheiro em euros, convertido na tela (correção pedida pelo dono, 03/12/2026)

- **O problema:** os valores do jogo foram calibrados pelos de verdade, que estão em euros (força 90 no auge vale 100 milhões; Haaland, 160 milhões; salário de 2 milhões por mês na força 90; receita de 750 milhões no nível 90). Só que a tela mostrava esses números sem moeda, e eles eram lidos como reais: tudo saía umas 6 vezes mais barato do que deveria para quem pensa em real.
- **A regra:** o banco, o motor, os salvamentos, as planilhas e o editor guardam tudo em **euros**. A conversão acontece só na tela, com o câmbio fixo de julho de 2026 (a data do banco): 1 euro = R$ 5,85 (média de julho, PTAX do Banco Central), US$ 1,1383 e £ 0,8597 (referência do BCE em 01/07/2026).
- **Na tela:** todo valor aparece com o símbolo da moeda ("R$ 24.570.000"), nas notícias também. Os campos de digitar dinheiro (oferta, salário, lance, ingresso, mensalidade, empréstimo, financiamento e filtro de valor) mostram e recebem na moeda escolhida e guardam em euros.
- **Opções:** "Moeda" com Automática (português em real; inglês americano em dólar; britânico em libra; os outros em euro), Real, Euro, Dólar e Libra. A mudança vale na hora e não mexe no salvamento.
- **Editor:** o salário do jogador continua em euros, e o campo agora diz isso.
- Nada muda no motor: os números são os mesmos, só a leitura ficou certa.

## Revisão de pendências (pedido do dono, 03/12/2026)

O dono pediu para passar o cronograma, o DECISOES, o IDEIAS e o PARIDADE atrás do que ficou prometido e não foi feito. O que já está planejado para frente (16c a 16f, 17i, 18 e o que vem depois do lançamento) não entra aqui.

**Prometidos em fases já fechadas e não feitos:**

| Item                                                                                                                                                         | De onde veio                                  | Situação                                                                       |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------- | ------------------------------------------------------------------------------ |
| Treino semanal com foco (físico, tático, finalização), mexendo na condição, no humor e na evolução; e o foco de treino por grupo de sub-atributos            | IDEIAS (Fase 12) e 17b                        | Não existe                                                                     |
| Entrosamento: time que joga junto rende um pouco mais, contratado novo leva semanas para render tudo                                                         | IDEIAS (fases 12 e 13)                        | Não existe                                                                     |
| Recordes: maiores goleadas, artilheiros e recordes do clube e do técnico ao longo da carreira                                                                | IDEIAS (fases 9 e 15)                         | Parcial: campeões e artilheiros por temporada estão na aba Prêmios             |
| Torcida que reage a gastos grandes e à venda de ídolo                                                                                                        | Pesquisa nas comunidades (fases 14 e 15)      | Não existe: a torcida só reage a resultados e entrevistas                      |
| Perda de pontos dos clubes da CPU em dívida grave                                                                                                            | Fase 14 ("fica para depois")                  | Não existe: só o técnico é punido                                              |
| Período sem clube esperando convites melhores                                                                                                                | Fase 15 ("fica para depois")                  | Não existe                                                                     |
| Investimento na estrutura da base e campeonatos de base                                                                                                      | Fase 12 ("fica para depois, com as finanças") | Não existe                                                                     |
| Evento com cara de evento (regra de 01/12): sorteios, convocação, janela de transferências (abertura e último dia) e disputa de pênaltis cobrança a cobrança | Pedidos de 01/12 e 17e                        | Feitos só prêmios, título, acesso, rebaixamento, jogo grande, troca e coletiva |
| Jogo do 3º lugar (Nations League e Copa do Mundo) e os jogos do centenário em 2030                                                                           | Fase 11 ("ainda fora")                        | Não existe                                                                     |
| Mapa de calor e de passes depois do jogo                                                                                                                     | Pesquisa nas comunidades (Lote 2 e Fase 16)   | Não existe                                                                     |
| Desafios (cenários prontos com conquistas) e cartão da temporada para compartilhar                                                                           | IDEIAS (Fase 17)                              | Não existe                                                                     |

**Anotados com condição (fazer quando a condição chegar):** o ranking da Fifa nos potes dos sorteios e nos convites (quando os sorteios forem revistos); boatos com o nome do técnico e entre clubes da CPU (quando o mercado aquecido for revisto); marcar individual um adversário escolhido (com o relatório do adversário); a OFC Professional League (quando os clubes dela estiverem no banco).

**Decisões que esperam o dono:** vários técnicos humanos no mesmo jogo, em "hot seat", proposto para depois do lançamento (v1.1); mundo real ou fictício na versão vendida, e a fonte dos elencos, para decidir antes da Fase 18.

**Proposta de ordem:** as pendências de jogo (treino, entrosamento, recordes, torcida, punições da CPU, sem clube, base, 3º lugar) e os eventos com cena entram antes da 16c, porque a revisão do visual precisa já desenhar as telas delas. Viram a **17j** (pendências de jogo) e a **17k** (eventos com cena). O mapa de calor e de passes entra na 16c, com a tela pós-jogo nova. Desafios e cartão da temporada entram com a 17i, que já mexe com conquistas.

## Visual da 16c combinado e desenho da 17j (pedido do dono, 03/12/2026)

**Visual da 16c (decidido entre as duas direções do canvas):** a base é a primeira direção, com o topo, as abas na vertical à esquerda e as notícias em grade com miniatura. Da segunda direção entram o próximo jogo como arte de transmissão (nomes grandes e corte diagonal nas cores dos clubes) e o plantel em cartas, com mais acabamento e elementos 3D (profundidade, luz e material), no mesmo clima da partida em 3D. Ficam de fora a faixa de placares do topo e as notícias da segunda direção. Na abertura da 16c sai um modelo juntando tudo, para o dono aprovar antes de aplicar.

**17j, primeira parte: treino e entrosamento.**

- **Treino:** automático por padrão (o auxiliar monta a semana) e controlável:
  - Plano da semana com foco do time (físico, tático, finalização, bola parada ou recuperação) e intensidade (leve, normal ou forte). O forte evolui mais, cansa e arrisca lesão; o leve recupera.
  - Coletivos do elenco, jogados pelo motor e assistíveis: rachão 5 contra 5 em campo pequeno (técnica, passe curto, drible), 10 contra 10 em meio campo (pressão e transição) e 11 contra 11 tático, titulares contra reservas (entrosamento no esquema). Quem se destaca ganha moral.
  - Foco individual: um grupo de sub-atributos ou uma posição ou função nova.
- **Entrosamento:** visível, com número e barra. Sai do tempo jogando e treinando junto, não de clube, liga ou país como no Ultimate Team.
  - Do time: barra na escalação; cai um pouco com troca de formação ou muitas mudanças.
  - De cada jogador: o contratado chega mais baixo e sobe com jogos, minutos e coletivos; mesma língua ou compatriotas no elenco aceleram.
  - No campo: linhas entre vizinhos (verde, amarela, vermelha).
  - Efeito pequeno, até uns 4% em passe, posicionamento e pressão.

**17j, segunda parte: categorias de base.**

- Tela própria, separada do profissional e completa: elencos sub-17 e sub-20, joias, treino focado para acelerar a evolução e promoção.
- Opcional: um técnico da base cuida por padrão (relatório e notícias das joias); o técnico pode assumir.
- Simultânea, com competições de base de verdade (Brasileirão sub-20 e sub-17, Copinha em janeiro e as de cada país), em dias sem jogo do profissional, com resultado e notícia; assistir é opcional.
- Estrutura da base em níveis de 1 a 5: peneira melhor, mais joias e evolução mais rápida, com custo mensal.
- Vale no modo normal e no modo história (o Teozinho começa na base).

**17j, terceira parte:** torcida que reage a gastos e à venda de ídolo, perda de pontos da CPU em dívida grave, período sem clube esperando convites, recordes do clube e do técnico, jogo do 3º lugar e jogos do centenário em 2030. Depois vem a 17k (eventos com cena: sorteios, convocação, janela de transferências e disputa de pênaltis cobrança a cobrança).

## 17j, primeira parte: treino e entrosamento (03/12/2026)

- **Plano de treino** (aba Plantel, "Treino da semana"): automático por padrão ou escolhido pelo técnico.
  - Foco: físico (recupera 10% melhor), tático (o entrosamento sobe três vezes mais rápido), finalização (atacantes e meias jovens evoluem mais), defesa (zagueiros, laterais e goleiros jovens evoluem mais) ou recuperação (a condição volta 30% mais rápido, metade do risco de lesão, ninguém evolui). O foco "bola parada" do desenho virou "defesa": bola parada pede mexer no motor da cobrança e fica para quando os coletivos chegarem.
  - Intensidade: leve (recupera 20% mais, 60% do risco de lesão, sem evolução), normal ou forte (recupera 15% menos, 50% mais risco, evolução quase o triplo).
  - Automático: recuperação leve na véspera e no dia seguinte ao jogo; físico forte com 10 dias ou mais sem jogo (a pré-temporada); no resto, tático e finalização alternando por semana, em normal.
  - A evolução do treino só vale para os jovens (até 21 anos rende 1,5 vez; 22 a 24, 1 vez; 25 a 27, metade; depois, nada) e entra na virada da temporada, junto com os minutos: forte rende uns 1,2 ponto por temporada aos 20 anos; normal, uns 0,45. O limite do ajuste pelos minutos e pelo treino passa de 4 para 6.
  - Nas férias não tem treino.
- **Entrosamento** de cada jogador (coluna "Entr." no Plantel), de 0 a 100: quem já estava no elenco começa em 75; quem chega por compra, empréstimo ou livre começa em 45. Sobe com os minutos jogados (3 pontos por 90 minutos, 40% mais rápido com 2 ou mais compatriotas no elenco) e com o treino.
- **Entrosamento do time** (barra na escalação): 80% a média dos titulares e 20% a familiaridade com a formação. Cada jogo numa formação soma 5 a ela e tira 1 das outras (de 40 a 100); a formação que o time já usava começa em 80, uma nova em 65. Rende até 4% a mais (100) ou a menos (50 ou menos); 75 é neutro. Só no clube; a seleção fica de fora.
- **Coletivos** (rachão 5 contra 5, 10 contra 10 e 11 contra 11 jogados pelo motor e assistíveis) e as linhas de entrosamento entre vizinhos no campo: na segunda leva da 17j, junto com a tela nova da 16c para as linhas.
- Motor 0.70.0.

## Entrosamento só desconta e coletivos como na vida real (pedido do dono, 03/12/2026)

- **Entrosamento:** o dono não quer bônus para quem está em 100%, só consequência para quem está baixo. De 70% para cima, o time rende normal. Abaixo, todas as ações (passe, drible, chute, desarme) saem um pouco piores, crescendo até 5% em 35% ou menos: 60% tira 1,4%; 50%, 2,9%; 40%, 4,3%. A barra da escalação marca os 70% e diz o desconto. Motor 0.71.0.
- **Coletivos, pesquisados no futebol profissional** (para a segunda leva da 17j):
  - Os clubes usam jogos em campo reduzido em três tamanhos: pequenos (2 contra 2 a 4 contra 4), médios (5 contra 5 a 7 contra 7) e grandes (8 contra 8 a 10 contra 10); além do 11 contra 11 (no Brasil, o "coletivo", titulares contra reservas) e do rondo (roda de posse, como 5 contra 2).
  - Efeito de cada um: os pequenos (3 contra 3, 4 contra 4) repetem ações de alta intensidade e treinam técnica, tática e físico ao mesmo tempo, com mais chutes, dribles e passes certos; os grandes (8 contra 8 a 11 contra 11) têm menos ações intensas e mais corrida em alta velocidade e sprints. Campo maior para o mesmo número de jogadores cansa mais e dá menos toques na bola; deixa o time mais largo e espalhado.
  - A semana de treino (microciclo) nos clubes: dois dias de recuperação depois do jogo (quem não jogou faz um treino de compensação); no 4º dia antes do jogo, a sessão de força, com jogos reduzidos em espaço pequeno e muita aceleração e freada; no 3º, a de resistência, com jogos médios e grandes e transições; nos dois últimos, carga menor, velocidade e, na véspera, ativação com rondos, jogos pequenos e preparação tática.
  - **No jogo:** o automático segue essa semana de verdade (recuperação, força com jogos pequenos, resistência com jogos grandes, velocidade e ativação na véspera), ajustando quando os jogos ficam a menos de 4 dias um do outro. O técnico pode trocar a atividade do dia entre rondo, jogo reduzido pequeno, médio, grande e coletivo 11 contra 11, cada um com o seu efeito (técnica, intensidade, velocidade, entrosamento no esquema) e a sua carga. Os jogos reduzidos e o coletivo são jogados pelo motor, em campo do tamanho certo, e dá para assistir.

## 17j, segunda parte (primeira leva): estrutura da base, sub-17 e sub-20, joias em foco (03/12/2026)

- **Estrutura da base** em níveis de 1 a 5, no topo da aba Base. Começa pela reputação do clube.
  - Custa 15 mil euros × nível² por mês (linha "Categoria de base" nas finanças): 15 mil no nível 1, 375 mil no 5.
  - Subir um nível é uma obra paga na hora (400 mil × o nível novo², lançada em "Obras") que fica pronta em 4 meses. Descer é na hora, sem devolução, e corta o custo.
  - Vagas: 12 no nível 1, 3 a mais por nível (24 no 5).
  - Peneira: 2 a 4 garotos, mais 1 no nível 4 e mais 2 no 5; a qualidade sobe 2 pontos por nível acima do 3 (e cai abaixo); a chance de vir uma joia (10 pontos acima) é de 8% por nível.
  - Evolução além da curva: +0,0012 ponto por dia por nível acima do 3 (uns 0,9 ponto por ano no nível 5); os níveis 1 e 2 atrasam do mesmo jeito, até −3. O ganho fica no garoto (`extra`) e vai com ele quando sobe, sem passar do potencial.
  - O técnico da base vê a faixa de potencial de cada garoto como um olheiro do nível da estrutura (5: erra por 1; 1: por até 7).
- **Sub-17 e sub-20:** a lista da base se divide pela idade (até 17 e de 18 a 19), já pensando nas competições de base.
- **Joias:** o garoto cuja faixa vista tem o meio em 75 ou no nível do clube + 5 ganha o selo "joia".
- **Joias em foco (treino focado):** até 3 garotos treinam com atenção especial e ganham uns 1,5 ponto a mais por ano. Por padrão o técnico da base escolhe (os 3 de maior potencial visto) e manda um relatório no primeiro dia de cada mês, com quem está pronto para subir (16 anos ou mais e força perto da média do elenco). O técnico pode escolher ele mesmo e devolver a escolha quando quiser.
- Motor 0.72.0.
- **Próxima leva:** competições de base de verdade (Brasileirão sub-20 e sub-17, Copinha em janeiro e as de cada país), simuladas nos dias sem jogo do profissional, com resultado, notícia e jogo assistível; o elenco de cada categoria se completa com garotos sem ficha para fechar o time.

## 17j, segunda parte (segunda leva): competições de base (03/12/2026)

- **Liga nacional sub-20 e sub-17** do país do clube do técnico (no Brasil, Brasileirão Sub-20 e Sub-17): os 16 clubes mais fortes do país (o do técnico sempre entra), turno único com uma rodada por semana a partir de 3 semanas depois do início da temporada (a sub-17, 3 dias depois da sub-20), e então semifinal (1º x 4º, 2º x 3º) e final em jogo único, na casa do mais bem colocado. Se a temporada já está andando (carreira nova ou salvamento antigo), a liga começa em poucos dias e aperta o intervalo (de 3 a 7 dias) para caber antes do fim. O jogo do time do técnico sai do dia de jogo do profissional.
- **Copinha** (só no Brasil): 32 clubes, mata-mata em jogo único em campo neutro, empate direto nos pênaltis, de 5 a 25 de janeiro (a final no aniversário de São Paulo). A fase de grupos da Copinha de verdade (128 clubes) fica de fora para não encher o calendário.
- **Os jogos** saem da simulação rápida. O time do técnico usa os garotos da base (os do sub-17 também jogam no sub-20) e fecha 1 goleiro e 13 de linha com garotos sem ficha, um pouco mais fracos que um time médio de base do clube (melhores com estrutura melhor). A CPU joga com a força do nível do clube, com variação de safra de ± 3 por temporada.
- **Gols e evolução:** gol de garoto da base conta na artilharia da competição e soma 0,1 ponto na evolução dele.
- **Notícias:** só o que importa: os jogos de mata-mata do time do técnico, a posição dele no fim da fase de liga e o campeão de cada competição.
- **Na aba Base:** as competições da temporada com a tabela, os jogos da base (e a final), os pênaltis, os autores dos gols e a artilharia.
- **Fica para depois:** assistir ao jogo de base no motor (com a tela de partida nova da 16c) e competições de base dos outros países além da liga nacional.
- Motor 0.73.0. Com isso, a segunda parte da 17j está completa.

## Rótulos só para quem chega lá: craque, estrela, lenda; promessa, joia, fenômeno (pedido do dono, 03/12/2026)

- **O pedido:** 80 de força não basta para ser lenda, ter estrela ou ser craque. Os títulos só valem para quem chega de verdade ao número (a força de hoje ou o auge já alcançado); ter potencial não basta. Na base, os rótulos vêm do potencial, só a partir de 85. Como no NewBras o potencial só se cumpre com jogo e saúde, quem não joga ou vive machucado fica como a eterna promessa: tem o rótulo e nunca chega lá.
- **Pela força alcançada** (o maior entre a força de hoje e o auge da carreira):
  - **Craque:** 85 ou mais (391 jogadores no mundo inicial).
  - **Estrela:** 88 ou mais (233).
  - **Lenda:** 91 ou mais (134).
- **Pelo potencial, só para os jovens** (até 23 anos e sem rótulo pela força; na base, pelo potencial que o técnico da base vê, o meio da faixa):
  - **Promessa:** 85 ou mais.
  - **Joia:** 88 ou mais.
  - **Fenômeno:** 91 ou mais.
  - Substitui o selo "joia" da base da 17j, que saía com 75 ou o nível do clube + 5.
- **Onde aparece:** um selo ao lado do nome no Plantel, no Mercado, na Base e na ficha do clube no editor, com a explicação ao passar o mouse. O ★ que vinha da marca `estrela` dos dados saiu.
- **O que muda no jogo:**
  - O bônus de "estrela" (valor de mercado +15%, pedido de salário +25%, frieza nos pênaltis +8, liderança +7, transferência da CPU que vira manchete) passa a valer para quem é craque de verdade (85 alcançado), não para quem tem a marca nos dados.
  - **Renascimento:** só renasce quem chegou a lenda (91 na carreira: o auge que já tinha ou a curva ano a ano até parar). Antes bastava 80 de auge, a marca de estrela ou o potencial de quem começou jovem. As lendas que renascem ficam bem mais raras e de verdade.
  - A marca `estrela` dos dados continua, só por dentro, como "talento de estrela" (evolui um pouco mais e cai mais tarde); no editor ela se chama assim.
- Motor 0.74.0.

## Gênio e prodígio, faixas novas, e garotos chamados da base por um tempo (pedido do dono, 03/12/2026)

- **Faixas dos rótulos** (substituem as de 85, 88 e 91):
  - Pela força alcançada: **craque 86**, **estrela 88**, **lenda 90** e **gênio 92**. No mundo inicial são 334, 233, 156 e 115 jogadores.
  - Pelo potencial, para os jovens (até 23 anos, e na base pelo potencial que o técnico da base vê): **promessa 86**, **joia 88**, **fenômeno 90** e **prodígio 92** (o nome do gênio para quem ainda é jovem).
  - O bônus de craque (valor, salário, frieza, liderança, manchete) passa a valer de 86 para cima; renasce quem chegou a lenda, agora 90.
- **Chamados da base** (promoção temporária, como os técnicos fazem na vida real):
  - Na aba Base, "Chamar" sobe o garoto por um tempo, sem contrato, para cobrir uma emergência (lesões, suspensões, seleção). Até 5 de uma vez, mesmo com o elenco cheio; os chamados ocupam vaga nos 30 enquanto estão lá (para contratar, devolva antes).
  - Ele aparece no plantel com o selo "da base", entra na escalação, treina e joga com o profissional, chega com entrosamento baixo (45) e evolui um pouco mais rápido enquanto está lá (+0,002 ponto por dia, uns 0,7 por ano). Não tem salário nem contrato; não dá para vender, emprestar ou dispensar do profissional (para isso, promova).
  - "Devolver" o manda de volta à base; "Promover" o efetiva com contrato de 3 anos (a vaga dele já conta). Se fizer 20 anos chamado, sai da base por idade como os outros.
  - Quando a posição dele volta a ter gente pronta (2 goleiros, 3 zagueiros, 2 laterais, 4 meias, 3 atacantes sem lesão), sai a notícia "Os titulares voltaram: ele já pode voltar para lá", uma vez só (se faltar de novo, avisa de novo depois).
- Motor 0.75.0.

## 17j, terceira parte (primeira leva): a torcida reage ao mercado e a CPU perde pontos (03/12/2026)

- **A torcida reage ao mercado** (pedido das comunidades, anotado nas fases 14 e 15):
  - **Saída de ídolo:** é ídolo quem é craque (86+) ou está entre os 3 melhores do elenco. A saída derruba o apoio da torcida em 5 pontos (8 se for craque).
    - Cria da casa (subiu da base com o técnico) pesa 50% a mais.
    - Ir para um rival tira mais 4.
    - Venda por 1,8× o valor de mercado ou mais acalma pela metade. Sair de graça (fim de contrato, pré-contrato, dispensa) não tem esse desconto.
  - **Contratação de impacto:** quem chega custando o dobro da média do elenco (e ao menos 5 milhões de euros), ou é craque, anima a torcida: +3 (craque, +5). Tirar do rival soma mais 2.
  - Cada caso vira uma notícia ("A torcida não perdoa a saída do ídolo…", "Revolta na torcida: … foi parar no rival", "A torcida faz festa com a chegada de…").
- **Perda de pontos da CPU em dívida grave** (ficou para depois na fase 14): o clube da CPU que passa 4 meses seguidos afundando (mais de 60% da receita no vermelho, salários atrasados) perde 3 pontos por mês na liga, até 12 na temporada, como já acontecia com o técnico. Sair do fundo zera a contagem. A notícia sai quando o clube é da liga do técnico.
- Motor 0.76.0.

## 17j, terceira parte (segunda leva): recordes do técnico e dos times (03/12/2026)

- **O que conta:** só os jogos oficiais, desde o começo da carreira (a história de antes não está no banco). Amistosos ficam fora.
- **Para o técnico e para cada clube ou seleção que ele treinou:**
  - Jogos, vitórias, empates e derrotas, com o aproveitamento.
  - Gols marcados e sofridos.
  - A maior vitória (pelo saldo, depois pelos gols), a pior derrota e o jogo com mais gols marcados.
  - A maior série invicta e a maior série de vitórias, com a série de agora.
- **Para cada time:** os jogadores com jogos, gols e assistências (artilheiros e quem mais jogou) e, nos clubes, a contratação mais cara e a maior venda.
- **Notícias:** a goleada que vira a maior vitória da carreira (de 3 gols de saldo para cima) e a contratação ou venda que bate o recorde do clube.
- **Onde:** no topo da aba Prêmios, com um botão para o técnico e um para cada time.
- Motor 0.77.0.

## 17j, terceira parte (terceira leva): período sem clube esperando convites (04/12/2026)

- **Antes:** demitido, o técnico tinha de escolher um dos convites na hora; o tempo não andava (anotado como "fica para depois" na fase 15).
- **Agora:** o painel da demissão ganhou "Esperar convites melhores".
  - O tempo volta a andar sem clube. O mundo segue igual: jogos, viradas de temporada, ranking da Fifa, mercado e mês da CPU, prêmios e o melhor do mundo. O clube antigo joga com a CPU e não contrata enquanto isso.
  - Os convites da demissão passam a valer por mais 30 dias, e dá para recusar.
  - Todo dia 1 a reputação cai meio ponto. Pode chegar convite novo, de um clube entre 12 níveis abaixo do teto da reputação e o teto, com 55% de chance (certo, se não houver nenhum aberto). Cada convite vale 30 dias, e o convite novo para o avanço.
  - O botão do topo vira "Esperar o próximo convite". As abas do clube (plantel, escalação, base, mercado, finanças, jogos e calendário), as conversas e as sondagens ficam fechadas até ele assumir um clube.
  - Aceitar um convite troca de clube como antes; a passagem pelo clube antigo termina com o motivo "demitido".
- **Fica para depois:** o técnico só de seleção (sem clube), e o clube antigo contratar com a CPU enquanto o técnico espera.
- Motor 0.78.0.

## 17j, terceira parte (quarta leva): disputa do 3º lugar e jogos do centenário de 2030 (04/12/2026)

- **Disputa do 3º lugar:**
  - Na Copa do Mundo de 2030 é na véspera da final (20/07); nas finais da Nations League da UEFA, em 12/06, véspera da final.
  - No motor, a fase de mata-mata ganhou `entrada`: de que fase vêm os times e se são os vencedores ou os perdedores. O 3º lugar pega os perdedores da semifinal, e a final, logo depois dele, os vencedores da semifinal.
  - A classificação final sai campeão, vice, 3º e 4º, e o campeão continua sendo o da final.
- **Jogos do centenário (Copa de 2030):**
  - A fase de grupos da Copa passa a ser em campo neutro.
  - A estreia de Uruguai, Argentina e Paraguai é em casa, na América do Sul (Montevidéu, Buenos Aires e Assunção), como na vida real.
  - No motor, a fase de grupos ganhou `neutro` e `emCasa` (a rodada e os times que jogam em casa nela).
- Com isso, a **terceira parte da 17j está completa**: torcida e mercado, perda de pontos da CPU, recordes, período sem clube, 3º lugar e centenário. Próximo: a 17k (eventos com cena).
- Motor 0.79.0.

## Partida em 2.5D em vez de 3D (decisão do dono, 08/12/2026)

Substitui a ideia de "Partida em 3D" de 02/12/2026. O dono perguntou se o 3D de verdade ficaria bom no NewBras e se a partida não teria de durar uns 20 minutos para dar para acompanhar.

- **2.5D, não 3D com bonecos animados:**
  - O motor é 2D por dentro (posição no campo, e a altura da bola só para a tela). Bonecos 3D teriam de inventar corrida, chute, cabeceio e queda, e sem um investimento enorme em animação fica com cara de amador (o próprio Football Manager é criticado pelo 3D dele).
  - O 2.5D mostra o que o motor calcula: campo em perspectiva com câmera de TV que segue a bola e aproxima nos lances de perigo, jogadores estilizados como miniaturas ou jogadores de botão (cor da camisa e número), bola com sombra mostrando a altura, luz, grama listrada e torcida em volta.
  - Leve: roda no navegador, em PC fraco e no celular.
  - Continua opção, ao lado do mini-campo 2D, e no estilo já aprovado (próprio, não realista; câmeras de TV, do alto e atrás do gol).
- **Duração:** os 90 minutos inteiros acelerados viram bagunça, mas 20 minutos obrigatórios cansam (são 50 a 60 jogos por temporada). Fica a exibição por lances que já existe, com as mesmas três opções:
  - **Lances principais** (padrão): uns 4 a 6 minutos por jogo, cada lance visto com calma.
  - **Lances estendidos:** uns 8 a 12 minutos.
  - **Jogo inteiro:** 20 minutos ou mais, para quem quer viver o jogo todo.
  - Mais o **replay do gol** de outro ângulo.
- **Quando:** depois da 16c, junto das animações de entrada e intervalo e do clima. No começo da etapa, uma demo com dois estilos lado a lado (miniaturas e jogadores de botão) para o dono escolher.

## Segunda revisão de pendências (pedido do dono, 08/12/2026)

Nova passada pelo DECISOES, o IDEIAS, o PARIDADE e o cronograma depois da 17j.

**Da primeira revisão (03/12):** tudo feito na 17j, menos o que já tinha lugar marcado: os eventos com cena (17k, a próxima), o mapa de calor e de passes (16c) e os desafios e o cartão da temporada (17i).

**Ficaram para trás e entram agora, antes da 17k (quarta parte da 17j):**

| Item                                                                                                                                                         | De onde veio                                            | Situação                                                                             |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Cartões e suspensões nos jogos de seleção                                                                                                                    | Fase 15 ("para depois")                                 | Só a lesão tira o jogador da seleção; cartão em jogo de seleção não suspende ninguém |
| Coletivos e a semana de treino como nos clubes (microciclo, rondo, jogos reduzidos pequeno, médio e grande, coletivo 11 contra 11), cada um com o seu efeito | 17j, primeira parte ("segunda leva"), pesquisa de 03/12 | Não feito: o treino automático ainda só alterna tático e finalização por semana      |
| Gritos da beira do campo durante o jogo (exigir mais, acalmar, elogiar, cobrar concentração)                                                                 | Táticas da 17c ("esperam o vestiário da Fase 17")       | Não feito                                                                            |

**Continuam com lugar marcado (não entram agora):** assistir aos coletivos e ao jogo de base e as linhas de entrosamento entre vizinhos (com a tela nova da 16c); partida em 2.5D, animações de entrada e intervalo e clima (depois da 16c); modo história, desafios e cartão da temporada (17i).

**Ficam para depois, sem fase (o dono decide se e quando):** o técnico só de seleção (sem clube); o clube antigo contratando enquanto o técnico espera convites; competições de base dos outros países além da liga nacional; disputa do 3º lugar em outras competições que têm (Copa América e Copa Africana).

**Decisões que ainda esperam o dono:** vários técnicos humanos no mesmo jogo ("hot seat", proposto para a v1.1) e mundo real ou fictício na versão vendida (antes da Fase 18).

## 17j, quarta parte: suspensões na seleção, a semana de treino dos clubes e os gritos da beira do campo (08/12/2026)

- **Cartões e suspensões nos jogos de seleção:**
  - Vermelho, ou 2 amarelos na mesma competição, suspende o próximo jogo da seleção nela (no clube continuam 3 amarelos).
  - Quem estava suspenso e não jogou cumpriu.
  - O suspenso fica fora da escalação da seleção, e sai a notícia.
  - Amistoso não conta. Zerar os amarelos depois das quartas, como na Copa do Mundo, fica para depois.
- **A semana de treino dos clubes** (pesquisa de 03/12/2026):
  - Atividades novas no treino: rondo, jogo reduzido pequeno (3 contra 3, 4 contra 4), médio (5 contra 5 a 7 contra 7), grande (8 contra 8 a 10 contra 10) e coletivo (titulares contra reservas).
    - Cada uma muda a recuperação, o risco de lesão, o entrosamento e quem evolui.
    - Os jogos pequenos cansam e machucam mais e dão mais técnica; os grandes, mais corrida e esquema.
    - O rondo é leve e técnico.
    - O coletivo é o que mais dá entrosamento.
  - **O coletivo e o tático deixam a formação mais familiar:** +0,5 e +0,3 por dia (o médio e o grande também somam um pouco).
  - **No automático, o auxiliar segue o microciclo:**
    - Dia do jogo e o seguinte: recuperação leve; 2 dias depois, recuperação normal.
    - Jogos reduzidos pequenos, fortes, 4 dias antes.
    - Coletivo 3 dias antes.
    - Finalização 2 dias antes.
    - Rondo leve na véspera.
    - 5 dias antes, jogo reduzido médio; mais longe, tático e defesa alternando.
    - Sem jogo por perto (pré-temporada): rodízio de físico, jogo grande e jogo pequeno fortes, mais o rondo.
    - Com jogos a cada 3 ou 4 dias, sobram a recuperação e a ativação.
  - **Na tela:** o quadro "Treino" no Plantel mostra os próximos 7 dias, e as atividades novas também podem ser escolhidas à mão.
  - Assistir ao coletivo fica para a tela nova da 16c, como já estava anotado.
- **Gritos da beira do campo:**
  - Na aba Instruções da partida: exigir mais, elogiar, acalmar e cobrar concentração. Cada grito vale 10 minutos de jogo, e dá para gritar uma vez a cada 10 minutos.
  - **Exigir mais:** perdendo ou empatando, +3% (com moral abaixo de 40, o time sente a pressão: −1%); ganhando por 1, +1,5%; por mais, nada.
  - **Elogiar:** ganhando ou empatando, +2%; perdendo, não convence; goleando, o time relaxa ainda mais (−1%).
  - **Acalmar:** 30% menos faltas e cartões, com 0,5% a menos de intensidade.
  - **Cobrar concentração:** +1%; dos 75 minutos em diante, +2,5%.
  - A tela diz se o time respondeu, não reagiu bem ou não mudou nada.
- Motor 0.80.0.

## 17k, primeira leva: disputa de pênaltis cobrança a cobrança (08/12/2026)

- No fim de um jogo decidido nos pênaltis, abre a cena da disputa:
  - O placar de cada time com uma bolinha por cobrança (verde se converteu, vermelha se perdeu).
  - Uma cobrança por vez: o batedor, a bola indo para um canto, o goleiro pulando e o resultado ("GOL!", "Defendeu!", "Para fora!", "Na trave!").
  - No fim, quem venceu e por quanto.
- O motor continua decidindo tudo (os eventos da disputa já existiam). A tela só escolhe o canto, o pulo e se o pênalti perdido foi defesa (60%), para fora (25%) ou na trave (15%), de forma fixa para cada cobrança, sem mexer no resultado. Num gol, o goleiro erra o canto quase sempre.
- Sempre com "Pular" (Esc). Com "menos movimento", sem animação: a lista das cobranças.
- **Amistoso do menu:** ganhou "Se empatar: fica empatado, disputa de pênaltis, ou prorrogação e pênaltis".
- Nada muda no motor.

## 17k, segunda leva: sorteios, convocação e janela de transferências com cena (08/12/2026)

Com isso, todos os eventos da regra "evento tem cara de evento" (01/12) têm tela própria. A **17k está completa**.

- **Sorteio:** quando sai um sorteio com o time do técnico (clube ou seleção), abre a cena da transmissão.
  - **Grupos:** sai um time de cada grupo por vez, como os potes.
  - **Mata-mata:** sai um confronto por vez.
  - O time do técnico aparece em destaque e segura a tela um pouco mais.
  - Vale para grupos sorteados (sorteio ou potes) e para cada rodada de mata-mata sorteada (sorteio, potes, caminhos ou por país). Chave fixa, campanha e liga não têm sorteio.
  - O motor já fez o sorteio; a cena só mostra.
- **Convocação:** quando as seleções chamam jogadores do elenco, a cena mostra cada seleção com a bandeira e os jogadores convocados, e avisa que eles desfalcam o time.
- **Janela de transferências** (no país do clube):
  - **Abertura:** quando fecha, quanto há em caixa, e as propostas e boatos do clube.
  - **Último dia:** o relógio das 23:59, o caixa e as maiores contratações da janela no mundo.
  - As duas com "Ir ao mercado".
- As cenas vêm depois das comemorações do dia (título, acesso, jogo grande), uma por vez. Todas respeitam a opção "Telas de comemoração", com "Continuar" e "Pular" (Esc). Com "menos movimento", sem animação.
- Nada muda no motor.

## Respostas do dono (08/12/2026): mundo real, a cena dos pênaltis e as pendências sem fase

- **Mundo real na versão vendida (decisão do dono):** a versão vendida sai com o mundo real (clubes, ligas e jogadores com os nomes de verdade). Isso substitui a decisão de 30/11 ("versão vendida sai com jogadores genéricos") e fecha a pendência "real ou fictício".
  - **Continua valendo:** sem escudos, logotipos ou uniformes oficiais (escudos gerados nas cores do clube), nada do Brasfoot, e os dados do EA FC, FUTBIN, FUTWIZ e EAFC26-DataHub nunca entram no repositório.
  - **Riscos já pesquisados** (`docs/IDEIAS.md`, licenças de 25/11):
    - Direito de imagem dos jogadores (no Brasil, Lei Pelé, art. 87-A, e o Tema 1.289 do STJ).
    - Marcas dos clubes e ligas.
    - Os termos do FotMob, de onde vieram os elencos, que proíbem uso comercial.
  - **Antes da Fase 18:**
    - Um parecer de advogado sobre o que dá para vender com nomes reais.
    - Trocar a fonte dos elencos por uma que permita uso comercial (o Wikidata, por exemplo) ou por licença.
    - Decidir o que fazer se o parecer barrar alguma parte (por exemplo, o Brasil com jogadores gerados, como o FC faz, ou um pacote do mundo real montado pelo editor).
- **Cena dos pênaltis (17k):** o dono achou o visual fraco ("parece Paint, animação de Flash do começo dos anos 2000") e aceitou como conceito, porque o visual todo vai ser refeito. Na 16c, a disputa de pênaltis e as outras cenas da 17k (sorteio, convocação, janela) ganham arte de verdade, no padrão do resto da revisão. A ordem das cobranças, o placar de bolinhas, o "Pular" e o "menos movimento" ficam como estão.
- **Pendências sem fase:** o dono aprovou todas ("pode fazer quando achar melhor"). Viram a **17l**, antes da 16c, porque algumas mexem em telas que a revisão do visual vai desenhar:
  - O técnico só de seleção (sem clube).
  - O clube antigo contratando com a CPU enquanto o técnico espera convites.
  - Competições de base dos outros países, além da liga nacional.
  - A disputa do 3º lugar na Copa América e na Copa Africana.
  - Zerar os amarelos depois das quartas nas copas de seleções, como na Copa do Mundo.
- **Vários técnicos no mesmo jogo ("hot seat"):** o dono perguntou como funcionaria. A explicação está na resposta; a decisão continua com ele (proposta: v1.1, depois do lançamento).

## Correção do dono (08/12/2026): a versão vendida continua genérica

O dono tinha entendido "mundo real" como lugares, cidades e nomes de estádios, não jogadores. **Volta a valer a decisão de 30/11** e a resposta de antes ("mundo real na versão vendida") fica sem efeito:

- **Na versão vendida:**
  - Jogadores, clubes, ligas e competições com nomes genéricos, como o PES fez por anos: todo mundo reconhece o time, mas o nome é outro.
  - Países e cidades com os nomes reais.
  - Escudos gerados nas cores do clube, como já é.
- **A comunidade** faz o que quiser com o editor (nomes reais, escudos, elencos) e troca as edições entre si, pelos pacotes e planilhas. O jogo não distribui banco real.
- **Estádios:** muitos nomes de estádio são marcas (o "naming rights" de Allianz Parque, Neo Química Arena, Emirates, MorumBIS), e alguns nomes tradicionais também são registrados. Na versão vendida, os estádios ganham nomes genéricos (do bairro, da cidade ou inventados), e o editor deixa a comunidade pôr os reais. Nomes de competições também são marcas (Brasileirão, Libertadores, Champions League, Premier League, Copa do Mundo) e seguem a mesma regra.
- **Continua para antes da Fase 18:** montar o banco genérico (nomes inventados para clubes, jogadores, estádios e competições), conferir o que pode ficar com nome real (países e cidades) e trocar a fonte dos elencos, que hoje é o FotMob.

## Vários técnicos no mesmo jogo: aprovado (08/12/2026)

O dono aprovou o modo "hot seat" (2 a 4 técnicos no mesmo computador e no mesmo salvamento, revezando a vez, como no Brasfoot clássico) e deixou a ordem comigo.

- **Quando:** na v1.1, depois do lançamento, logo antes da liga entre amigos online. As duas coisas precisam da mesma mudança: separar o que é de cada técnico (clube, finanças, diretoria, notícias, conversas, seleção) do que é do mundo (competições, mercado, CPU). Feita uma vez, serve para os dois modos.
- **Como vai funcionar** (a explicação ao dono): um calendário só; o avanço para quando qualquer técnico tem jogo ou decisão ("Vez do Técnico 2"); cada um joga a sua partida, e no confronto direto os dois comandam o mesmo jogo; propostas entre humanos esperam a vez do outro; dois técnicos não pegam a mesma seleção; um salvamento só.

## 17l: as pendências que estavam sem fase (08/12/2026)

- **Técnico só de seleção:**
  - Sem clube, esperando convites, o técnico pode receber e aceitar convite de seleção e ficar só nela.
  - Os convites de clubes continuam chegando todo mês.
  - O avanço para nos jogos da seleção, e o botão do topo volta a ser "Ir até o próximo jogo" quando há jogo da seleção marcado.
  - Os títulos da seleção contam, e os convites de outras seleções também chegam.
  - Ao aceitar um clube, a seleção continua com ele (vira "clube e seleção", como antes).
- **O clube antigo no mercado:** enquanto o técnico espera, o clube antigo compra e vende como os outros clubes da CPU.
- **Competições de base dos outros países:**
  - Fora do Brasil, além das ligas sub-20 e sub-17, sai a copa nacional sub-20, com nome genérico (no lugar da FA Youth Cup, da Copa del Rey juvenil, da Coppa Italia Primavera, da Coupe Gambardella e das outras).
  - São os 16 mais fortes do país, em mata-mata de jogo único na casa do sorteado, com pênaltis no empate.
  - Uma rodada a cada 3 semanas, a partir de 2 meses depois do início da temporada. Aparece na aba Base, com os jogos e a artilharia.
- **Disputa do 3º lugar** também na Copa América (02/07, véspera da final) e na Copa Africana (16/07, véspera da final).
- **Amarelos nas copas de seleções:** depois das quartas, os amarelos zeram, como na Copa do Mundo. As suspensões que já valiam continuam, e no ida e volta zeram depois do jogo de volta.
- Motor 0.81.0. Com isso, a 17l está completa. A próxima é a 16c, que começa com o modelo para o dono aprovar.

## Pacote pessoal com os nomes reais (09/12/2026)

Antes da troca pelo banco genérico, o dono pediu a lista completa com os nomes reais para uso só dele.

- **O script:** `packages/banco/scripts/exportar-nomes-reais.ts` monta o banco e grava, numa pasta **fora do repositório** (ele se recusa a gravar dentro):
  - um pacote do editor com clubes, estádios, cidades, jogadores reais, seleções, competições e o momento real;
  - uma reserva com o banco inteiro;
  - as planilhas do editor.

  A planilha de consulta (clubes, competições, jogadores e técnicos) é montada à parte. Nada disso vai para o repositório.

- **A primeira exportação** (banco 0.40.0: 3.711 clubes, 13.802 jogadores reais, 345 competições) está no computador do dono, em `Downloads/newbras-privado/nomes-reais/`. Conferido: o pacote aplicado sobre o banco passa na validação sem nenhum problema.
- **Regra para o banco genérico (antes da Fase 18):**
  - Clubes, jogadores, competições e técnicos **mantêm os mesmos ids**; só os nomes mudam. Assim o pacote pessoal (ou um da comunidade) devolve tudo ao importar.
  - Na véspera da troca, o script roda de novo no último commit com nomes reais, para o pacote sair com o banco mais recente.

## 16c: modelo aprovado e arte com outras IAs (09/12/2026)

O dono aprovou o modelo do canvas (página "Modelo final"):

- **Aprovados como estão:** o Início, o plantel em cartas e a cena do sorteio.
- **Não aprovado:** a disputa de pênaltis. O dono achou a arte fraca.
- **Arte em 2.5D ou 3D fica com outras IAs:** jogadores, cenas com gente (pênaltis, comemoração, entrada em campo) e a partida em 2.5D. O dono gera as imagens no ChatGPT ou no Gemini.
  - A minha parte é preparar o pedido de cada peça: o que é, tamanho, ângulo, fundo transparente, camadas, estados de animação e o texto do pedido para a IA.
  - Depois, encaixo as imagens no jogo, com espaço reservado e a versão atual servindo de reserva enquanto a imagem não chega.
  - Isso entra quando chegar a etapa da partida em 2.5D (depois da 16c). Até lá, a cena dos pênaltis fica como está.
- **A 16c aplica o resto em partes, uma por PR:**
  1. Cores novas, topo, abas na lateral e o Início.
  2. A matéria aberta com o texto completo e a rede em cartões de post.
  3. O plantel em cartas.
  4. A cena do sorteio (e as de convocação e janela no mesmo padrão).
  5. As outras telas com as cores e os componentes novos.

### Parte 1: cores, topo, abas na lateral e Início

- **Cores:** fundo azul-noite (`#0c1620`), painéis e linhas mais escuros e cinza azulado para os textos de apoio. Vale para o jogo todo; o gramado continua só no campo. O botão principal ganha relevo dourado.
- **Topo:**
  - Escudo com luz e sombra.
  - Três barras: moral, torcida e diretoria, cada uma com a situação em palavras.
  - O caixa do clube e o botão do dia.
- **Abas na lateral esquerda,** com os avisos de cada uma. Embaixo ficam o "Salvo às", o Salvar, o Baixar arquivo e o Menu. No celular, as abas viram uma faixa que rola de lado.
- **Início:**
  - O próximo jogo como arte de transmissão: nomes grandes, corte diagonal nas cores dos dois clubes e um filete dourado no meio.
    - Embaixo de cada nome, a posição e os pontos na liga, e a sequência de vitórias do técnico.
    - O botão grande vai para o jogo ou avança até ele.
    - Quando as cores dos dois clubes se parecem, o de fora entra com a segunda cor.
    - No celular, o corte fica quase deitado (um clube em cima, o outro embaixo), para os nomes não caírem sobre a cor do outro.
  - O resumo antes do jogo: os últimos 5, o entrosamento com a marca dos 70%, os desfalques e cansados e a posição na liga.
  - As notícias em grade:
    - Cada cartão tem miniatura: o placar, o escudo do clube ou a editoria.
    - A manchete vem primeiro, depois veículo e horário. O "Mais notícias" mostra mais 9 de cada vez.
    - A rede também em cartões.
  - Embaixo, os quadros do técnico e da diretoria.
- **Motor:** só uma leitura nova, `situacaoNaLiga` (posição, pontos e jogos de qualquer clube na liga dele). Não muda nenhum resultado.

### Parte 2: a matéria aberta

- **Clicar num cartão do jornal abre a matéria inteira:**
  - Editoria e competição, o título, a abertura, o veículo e o horário.
  - Uma figura: o placar com os escudos no jogo, ou os escudos de onde sai e para onde vai na transferência.
  - O corpo e, ao lado, a ficha e as matérias relacionadas.
  - Esc ou "Voltar às notícias" fecham. As relacionadas (mesmo clube ou mesma editoria) abrem no lugar.
- **O corpo é escrito pelo motor a partir dos dados** (`corpoDaMateria`, só leitura):
  - **Jogo do técnico:**
    - A abertura muda com o resultado: vitória, virada, goleada, empate, 0 a 0, derrota ou goleada sofrida.
    - Depois vêm a competição e o local, o nome do jogo (quem fez dois ou mais), o gol da vitória, os gols de cada lado, gol contra e pênaltis.
    - Se é o jogo mais recente, entram também a posição na liga e o próximo jogo.
  - **Transferência:** quem é (idade, posição, força e potencial), de onde vem e para onde vai, o valor e, na chegada, com quem disputa posição (na saída, o que fez pelo clube).
  - **As outras notícias** (agenda, prêmios, avisos) não têm corpo: a matéria mostra o título e as relacionadas.
- **Os textos evitam artigo antes do nome do clube** ("Palmeiras venceu Remo"), porque "o" e "a" mudam de clube para clube e de seleção para seleção.
- **Gols dos jogos oficiais:** antes só os amistosos guardavam os autores dos gols. Agora a carreira guarda os gols de cada jogo oficial do técnico do último ano (`golsDosJogos`), para a ficha e o texto. Os jogos de antes desta versão aparecem sem os autores. Nenhum resultado muda.

### Parte 3: o plantel em cartas

- **O plantel abre em cartas,** com a lista de antes a um clique ("Cartas" e "Lista"). Os filtros por setor (todos, goleiros, defesa, meio e ataque) valem nos dois modos. Nas cartas, a ordem vem por um seletor: posição, força, potencial, idade, condição ou média.
- **O material da carta sai da força,** nas faixas que o dono definiu:
  - holográfica: lenda e gênio (90 ou mais);
  - ouro: craque e estrela (86 ou mais);
  - prata: de 80 a 85;
  - bronze: abaixo de 80.

  Cada uma tem luz, brilho, filete interno e sombra; ao passar o mouse, a carta inclina um pouco (sem isso com "menos movimento").

- **Na carta:**
  - A força, a posição de campo e quanto subiu ou caiu desde a temporada anterior.
  - O rótulo: craque, estrela, lenda ou gênio; nos jovens, promessa, joia, fenômeno ou prodígio.
  - Até dois selos: lesionado, na seleção, da base, capitão, poupar ou sondado.
  - A camisa do clube com o número, o nome, as duas melhores especialidades com o nível (sem especialidade: a idade e o potencial) e a barra de condição.
- **Clicar abre a ficha ao lado,** como antes. A carta aberta ganha um contorno branco.
- **Fica para depois:** arrastar a carta para a escalação. A escalação é outra aba, e o arrastar entra quando ela for revista, na parte 5.

### Faixas das cartas revistas (pedido do dono, 09/12/2026)

Os rótulos não mudam (craque 86, estrela 88, lenda 90, gênio 92 e, nos jovens, promessa, joia, fenômeno e prodígio). O que muda é o material da carta, porque prata com 85 de força ficava fraco:

- **Bronze:** até 69.
- **Prata:** de 70 a 79.
- **Ouro:** de 80 a 85.
- **Ouro de craque (86 e 87):** mais quente, com uma faixa de luz no alto, filete duplo e um brilho leve em volta.
- **Ouro de estrela (88 e 89):** lâmina com listras finas, uma estrela grande ao fundo, filete duplo e brilho mais forte.
- **Holográfica (90 ou mais, lenda e gênio):** ficou mais clara e com brilho azul em volta, para continuar sendo a carta mais especial.

### Parte 4: a cena do sorteio e as cenas do calendário

- **Sorteio no palco aprovado no modelo:** fundo azul com fachos de luz e piso de LED.
  - À esquerda, os potes de vidro, um por rodada (nos grupos, o pote 1 é a primeira linha de cada grupo), com as bolinhas que faltam. O pote da vez fica com o contorno dourado.
  - Sobre os potes, o papel da última bolinha: o escudo, o nome e o grupo, ou o confronto no mata-mata.
  - À direita, os grupos ou os confrontos se preenchendo ("a sortear" até sair). O grupo ou o confronto do técnico ganha o contorno dourado assim que o time dele sai.
  - No topo, "Pote 2 · bolinha 3 de 8" (ou "Bolinha 4 de 8" no mata-mata). Embaixo, a situação do técnico ("Seu time caiu no Grupo C", "Seu adversário: Flamengo").
  - Botões: "Próxima bolinha", "Pular" (Esc) e "Continuar" no fim. As bolinhas continuam saindo sozinhas, e o time do técnico segura a tela um pouco mais. Com "menos movimento", aparece tudo de uma vez.
- **Convocação e janela de transferências no mesmo palco,** com painéis de vidro e o botão dourado.
  - Na convocação, cada seleção tem uma faixa nas duas cores dela e o escudo em relevo.
  - Na abertura da janela, os três números em destaque.
  - No último dia, o relógio 23:59 aceso e as maiores contratações com escudo.

### Parte 5: as outras telas e escalar pela carta

- **Revisão das outras telas:** passei pelas outras abas (escalação, calendário, jogos, competições, seleções, base, mercado, finanças e prêmios). Elas já pegaram as cores novas pelas variáveis do tema da parte 1 (painéis, linhas, textos de apoio, botões) e ficaram coerentes, sem nada quebrado.
- **Escalar pela carta:** no plantel em cartas, arrastar uma carta (ou clicar nela) abre, acima das cartas, a lista dos 11 titulares.
  - Soltar a carta, ou clicar, num titular põe o jogador no lugar dele (`escalarNaVaga`):
    - quem vem do banco troca de lugar com o titular;
    - quem estava fora entra, e o titular fica fora;
    - titular com titular troca de vaga.
  - Clicar funciona do mesmo jeito que arrastar, então dá para escalar só com o teclado.
- **O que falta para fechar a 16c** (estava marcado para a tela nova):
  - **Parte 6:** a tela depois do jogo, com o mapa de calor e o de passes.
  - **Parte 7:** assistir aos coletivos e ao jogo de base no motor, e as linhas de entrosamento entre vizinhos no campo da escalação.

### Parte 6: mapa de calor e mapa de passes depois do jogo

- **No fim do jogo,** a aba "Jogo" ganha "Mapas", ao lado de lance a lance, estatísticas e notas:
  - **Calor:** onde cada jogador passou o jogo. No time todo, os goleiros ficam de fora para não ficarem com o vermelho todo.
  - **Passes:** de onde para onde, verde quando certo e vermelho quando errado, com a conta ("312 de 368 passes certos (85%)"). Escolhendo um jogador, aparecem só os passes dele, com seta.
  - Dá para escolher o time e o jogador (time todo ou cada um que entrou, com os minutos). Sempre atacando para a direita, com os dois tempos juntos.
- **Motor:**
  - A opção nova `gravarMapas` guarda, a cada segundo, a célula do campo (12 × 8) de cada jogador em campo, e guarda cada passe com origem, destino e se deu certo.
  - Não sorteia nada: o teste confere que o jogo sai igual com e sem a opção, então o motor fica na mesma versão.
  - Só a partida que o técnico assiste liga a opção. As simulações dos outros jogos não gastam nada a mais.
- **Leitura por jogador mais à vista (pedido do dono):** o seletor de jogador virou uma fileira de botões (time todo e cada um que entrou, com os minutos). Nas notas do fim do jogo, clicar no nome de um jogador abre os mapas dele direto.

### Parte 7, primeira leva: linhas de entrosamento e coletivo para assistir

- **Linhas de entrosamento no campo da escalação** (na aba e antes do jogo). Cada titular é ligado aos dois companheiros mais perto (até 32 m), sem repetir a dupla.
  - A cor sai do entrosamento médio dos dois: verde de 70 para cima, amarela de 55 a 69, vermelha abaixo de 55.
  - Passar o mouse mostra o número. As linhas somem enquanto um jogador é arrastado.
  - Uma caixa liga e desliga as linhas, com a legenda das cores.
- **Coletivo para assistir:** o botão "Assistir a um coletivo", no treino, abre titulares contra reservas no motor de verdade, em campo inteiro, com a tela da partida (ao vivo, pular, estatísticas, notas e mapas).
  - Os reservas são escalados pelo jogo, na mesma formação, entre quem não é titular nem está lesionado ou suspenso.
  - É só para assistir, sem mudar nada na carreira: o efeito do treino continua vindo do plano da semana.
  - O rachão de 5 contra 5 e o 10 contra 10 em meio campo não dá para assistir, porque o motor joga em campo inteiro com 11 de cada lado. Assistível é o coletivo tático, 11 contra 11.
- **Fica para a segunda leva:** assistir ao jogo da base no motor, com o resultado valendo na competição de base.

## Instruções conferidas pelos mapas e reforçadas (10/12/2026)

O dono perguntou se os mapas mostram o que acontece de verdade e se dava para conferir com eles se as instruções de time e as individuais funcionam.

- **Os mapas são fiéis:** o calor é a posição de cada jogador a cada segundo de jogo, e cada passe é registrado no momento em que o motor decide.
- **A conferência:** 24 jogos por variação, sempre o mesmo confronto, mudando só uma instrução.
  - **Todas mexiam no time, e sempre no sentido certo.** Várias, porém, mexiam pouco demais para o técnico notar. O peso tinha sido acertado com cautela na 17c:
    - linha e bloco: 4 m entre adiantada e recuada;
    - largura: menos de 1 m;
    - passe direto: não alongava o passe;
    - passe individual arriscado ou seguro: não mudava o comprimento do passe;
    - ficar aberto: 2 m;
    - não voltar para marcar: 1 m.
  - **O avanço do lateral** já funcionava bem: 9 m entre pisar na área e ficar atrás.
- **Reforço com cuidado** (motor 0.82.0):
  - **Linha e bloco:** a linha de defesa vai de 27 m (recuada com bloco baixo) a 38 m (adiantada com bloco alto); antes ia de 31 a 34 m.
  - **Custo da linha e do bloco:** a pressão alta passou a cansar mais, e a linha adiantada toma mais bola nas costas, como no futebol de verdade.
  - **Largura:** os abertos abrem ou fecham o dobro.
  - **Passe:** o passe direto (do time ou individual) alonga o passe, e o curto encurta.
  - **Individuais:** ficar aberto chega a 4 m, e fechar por dentro aperta mais. Quem não volta para marcar fica mais à frente esperando o contra-ataque.
- **Para não quebrar o jogo:**
  - **Calibração:** o teste de 600 jogos continua dentro das metas do futebol real (gols, chutes, posse, faltas, cartões).
  - **Equilíbrio entre os estilos** (lote grande, `docs/EQUILIBRIO.md`): nenhum passa de 55%. Vão de 41% (segurar o resultado) a 52% (pressão alta); antes iam de 40% a 50%.
  - **Contragolpe para a pressão alta:** ela tem confronto ruim contra a posse de bola (35%).
- **Testes ajustados:**
  - O de pênalti não confunde mais a substituição feita antes da cobrança com o chute.
  - Os de interceptação (sub-atributo e especialidade) usam mais jogos, porque o efeito, pequeno de propósito, se perdia no acaso. Na especialidade, a medida passou a ser a taxa: interceptações por passe errado do adversário.

## Partidas de 5 contra 5 e 10 contra 10: o que precisaria (resposta ao dono)

- **Hoje,** o motor assume 11 de cada lado (as formações têm 11 vagas) e o campo de 105 × 68 m (áreas, linhas, impedimento, posições de cada função). As regras de banco e substituição também são as do jogo de 11.
- **Para o rachão sem quebrar o jogo,** o tamanho do campo e o número de jogadores viram opções da partida, com o padrão de 105 × 68 e 11, para nada mudar nos jogos normais. Isso pede:
  - formações de 5 e de 10;
  - medidas do campo relativas ao tamanho (hoje são números fixos);
  - regras próprias: sem impedimento no 5 contra 5, gol pequeno, sem goleiro ou com goleiro-linha, tempo curto;
  - a tela do campo desenhada no tamanho certo.
- **Custo:** uma etapa média. As medidas do campo aparecem em muitos pontos do motor, e todos teriam de ser conferidos e testados. Como o dono não acha necessário, fica registrado como possível, sem fase marcada.

### Parte 7, segunda leva: o jogo da base no motor (fecha a 16c)

- **Na aba Base:** quando o time de base do técnico joga hoje ou amanhã, aparece o aviso com a competição e o confronto, e o botão "Assistir no motor".
  - O jogo abre na tela da partida, com os nomes "Palmeiras sub-20" e os escudos, e todas as abas (ao vivo, estatísticas, notas e mapas).
  - O resultado vale na competição: placar, pênaltis no mata-mata, artilharia, o empurrão na evolução de quem marcou e a notícia do mata-mata.
  - Sem assistir, nada muda: o jogo é simulado quando o dia passa, como antes. Depois de assistido, o dia não simula de novo.
- **Os times:**
  - Os garotos com ficha entram como são (força do dia, atributos, especialidades).
  - As vagas que faltam e o adversário são garotos gerados na força da categoria, com nomes do país. O banco não tem as bases dos outros clubes.
  - Os dois times jogam sozinhos (o técnico assiste, sem mexer).
- **Motor:**
  - O que conta o jogo do técnico (artilharia, empurrão e notícia) saiu para uma função só, usada pelo jogo simulado e pelo assistido. Nenhum resultado muda.
  - A competição com todos os jogos lançados e sem a fase seguinte passa a fechar a rodada no dia seguinte (caso do jogo assistido que fecha a rodada).
- **Com isso, a 16c está completa.**

## Coletivos em campo reduzido: 5 contra 5, 8 contra 8 e 11 contra 11 (pedido do dono, 10/12/2026)

O dono quer planejar os rachões no motor, com 8 contra 8 no lugar do 10 contra 10, para testar o elenco de várias formas e conhecer melhor cada jogador.

- **Vira a etapa 17m,** depois da 16c e antes da partida em 2.5D. O desenho da partida em 2.5D já vai precisar de campos de tamanhos diferentes, então a 17m prepara o terreno.
- **O plano, sem quebrar nada:**
  1. Tamanho do campo e número de jogadores viram opções da partida. O padrão continua 105 × 68 m e 11 de cada lado, e o teste de calibração confere que os jogos normais saem iguais.
  2. As medidas fixas do motor (áreas, linhas, impedimento, posições das funções) passam a sair do tamanho do campo.
  3. Campos e regras de cada formato:
     - 5 contra 5: campo de uns 40 × 25 m, gol pequeno, sem impedimento, goleiro-linha;
     - 8 contra 8: uns 70 × 50 m, gol normal, com goleiro e impedimento;
     - 11 contra 11: o campo inteiro.

     Tempo curto em todos (2 × 10 a 2 × 20 minutos).

  4. Formações de 5 e de 8 (e as do 11 que já existem).
  5. O campo da tela e os mapas desenhados no tamanho certo.
- **No treino:** os dias de rachão do plano da semana passam a ser jogados no motor (sem precisar assistir) e podem ser assistidos.
  - O relatório do treino mostra quem se destacou em cada formato.
  - Quem vai bem ganha um pouco de moral.
  - O que cada formato mais treina continua como no plano: o 5 contra 5 puxa passe curto e decisão rápida; o 8 contra 8, transição; o 11 contra 11, a parte tática.

  Os números serão acertados na etapa, com os testes de equilíbrio.

- **Junto com o pedido de 13/12 (treino cansa e tem dia certo):** cada rachão assistido segue a mesma regra do coletivo de hoje: só no dia que o plano marca para aquele formato, fora do dia de jogo e uma vez por dia. O cansaço do formato sai da tabela do treino (ver "Treino cansa e o coletivo tem dia certo").

## Pedidos do dono depois da 16c (10/12/2026)

- **Bug dos números (correção):** em todo campo de dinheiro (proposta, empréstimo, salário, filtro do mercado), o número digitado virava outro. A cada tecla, o campo redesenhava com o valor que voltava da conversão da moeda (reais → euros arredondados → reais). Ao digitar "3", podia aparecer outro número.
  - O campo novo (`CampoNumerico`) mostra exatamente o que é digitado enquanto está em uso e só ajusta aos limites quando perde o foco ou com Enter.
  - O de dinheiro continua mostrando o valor como foi digitado enquanto o guardado for o que ele virou em euros: sem o "3.500.002" da volta da conversão.
  - Os campos que travavam no mínimo a cada tecla também usam o campo novo: força mínima e idade máxima no mercado, minuto do plano de jogo, atributos no editor e números das fases no editor de competições.
- **Ficha do plantel em janela:** clicar numa carta (ou numa linha da lista) abre a ficha por cima da tela, como na escalação, em vez de dividir a tela.
  - A troca com os titulares ("escalar no lugar de") aparece no alto da ficha.
  - Ao arrastar uma carta, a lista dos titulares continua aparecendo acima das cartas.
  - As janelas do jogo ganharam o fundo e os cantos do visual novo.
- **A base em cartas,** como o plantel, com "Cartas" e "Lista".
  - A carta do garoto mostra a idade e o potencial estimado pelo técnico da base (a faixa, nunca o número de verdade), o rótulo da joia e os selos "No profissional" e "Em foco".
  - Clicar abre a ficha do garoto em janela, com posição, idade, força, potencial estimado, origem, especialidades e os botões (focar, promover, chamar ou devolver, dispensar).

## Olheiros "vivos": a etapa 17n (pedido do dono, 10/12/2026)

Hoje o olheiro é mandado a um país, manda até 2 relatórios a cada 10 dias e o relatório traz a força, uma faixa de potencial (mais estreita quanto melhor o olheiro) e as especialidades. O dono quer algo mais vivo, com mais informação e mais realismo nos relatórios, respeitando o nível do olheiro. Não havia plano para isso além da 12c, então vira a 17n:

- **O olheiro como pessoa:**
  - Nome, idade e nível.
  - Uma especialidade (goleiros, defensores, meio-campistas ou atacantes): mais certeiro nessa posição.
  - Regiões que conhece (melhor nelas).
  - Um jeito de avaliar (otimista, realista ou exigente), que puxa a nota um pouco para cima ou para baixo, e o técnico aprende isso com o tempo.
- **Missões:**
  - Por país ou região, como hoje.
  - Por perfil: posição, idade e potencial mínimo.
  - Observar um garoto específico de um relatório anterior.
- **Relatório em camadas, pelo nível e pelo tempo de observação:**
  - O primeiro é curto (posição, idade, uma impressão).
  - Com mais jogos vistos, chegam atributos por grupo, depois os atributos de verdade (com erro de ± conforme o nível), o físico (altura, pé bom), o temperamento e o potencial em faixa.
  - O texto do olheiro sai dos dados: pontos fortes, pontos fracos, estilo ("meia de passe, lembra fulano do seu elenco") e a confiança dele no que viu.
  - Um olheiro de 1 estrela erra mais, às vezes muito: a joia que ele não viu, o garoto que ele exagerou.
- **Aprovação mais real:**
  - Convidar para um período de testes de uma semana, com o garoto treinando com a base e uma nota por treino.
  - O garoto pode ter outros clubes interessados (às vezes some se o técnico demora).
  - Aprovar tem um custo de formação.
- **Conversas e notícias:** o olheiro liga quando acha algo especial ("Chefe, vi um garoto diferente no Paraguai"), e a joia aprovada vira notícia.
- **Ordem:** a 17n vem antes da 17m. São telas e regras que o técnico usa todo dia, e a 17m mexe no motor.

## Cartas mais largas e com verso (pedido do dono, 10/12/2026)

- **Mais largas:** a carta passou de 170 px para 224 a 248 px de largura e ficou um pouco mais baixa, com a camisa menor. Na frente entram as 6 notas do cartão (VEL, FIN, PAS, DRI, DEF, FÍS; no goleiro, as de goleiro), como nas cartas do FIFA.
- **O verso,** como no Ultimate Team. Um botão redondo no canto de baixo vira a carta com uma animação (sem animação para quem pede menos movimento).
  - No plantel, o verso mostra idade, país, altura, pé (com a nota da perna ruim), contrato, salário, valor de mercado e moral, além dos números da carreira (jogos, gols, assistências e média) e até 4 especialidades.
  - Na base, mostra idade, país, altura, pé, potencial estimado (só a faixa do técnico da base), origem e situação.
  - Clicar no resto da carta, de frente ou de costas, continua abrindo a ficha em janela. Só o botão vira a carta.

## Revisão geral e nova ordem até o lançamento (aprovada pelo dono, 10/12/2026)

O dono pediu uma releitura de tudo (DECISOES, IDEIAS, PARIDADE e cronograma), uma revisão crítica do jogo, ideias novas e um plano para depois do lançamento. O documento da revisão é o [NewBras: revisão geral e próximos passos](https://claude.ai/artifact/TV8ZehSiB5y1mcgf6ZGhK6). O dono aprovou tudo como proposto.

**Pendências achadas e onde entram:**

- **17o (lote de pendências):**
  - ranking da Fifa nos potes dos sorteios de seleções e no peso dos convites (estava "para quando os sorteios forem revistos", e a 17k refez só a cena);
  - boatos com o nome do técnico (a partir dos convites que a CPU já calcula) e boatos das negociações entre clubes da CPU, dias antes de fecharem (estavam "para quando o mercado aquecido for revisto");
  - marcar individual um adversário escolhido no pré-jogo, pelo relatório do adversário (estava na proposta de táticas, T2b);
  - narração com 4 a 8 variações por lance, pelo contexto (virada, gol no fim, golaço de fora, cabeçada), sem mexer na semente e antes das traduções;
  - seleção da rodada de cada liga pelas notas, com carta especial "em alta" por uma semana e um pouco de moral.
- **Sem fase:** a OFC Professional League. Cabe num pacote de dados futuro.
- **Na 17i:** a sala de troféus (citada nas cenas da 17i, mas inexistente), junto dos desafios e do cartão da temporada que já estavam lá.
- **Na Fase 18:** a Oficina da Steam para os pacotes da comunidade, depois do parecer do advogado.
- **Na vitrine e na Fase 18 (pedido de 13/12):** redes sociais e um fórum dedicado para falar com a comunidade e receber os relatos de problemas (ver "Canais da comunidade").
- **Na v1.2:** o mesmo salvamento no PC e no celular (precisa de servidor próprio), junto da liga online.

**Ideias novas para o lançamento:**

- **Na 17n:**
  - a personalidade dos jogadores: ambição, lealdade, profissionalismo e temperamento, ao lado da liderança e da frieza que já existem. Entra no relatório do olheiro e no pedido de saída, e a 17i usa a ambição do Teozinho;
  - a comissão técnica: auxiliar, preparador físico, fisioterapeuta, analista, técnico da base e olheiros, com nível e salário.
- **Na 17i:** o empresário dos jogadores (comissão, pressão por clubes maiores, renovação).
- **Na 16f:** os níveis de dificuldade (receita, exigência da diretoria, esperteza da CPU no mercado).

**A revisão crítica e o que entra por causa dela:**

- **Fechar a publicação aberta e o repositório antes da página da Steam.** Hoje o jogo inteiro se joga de graça em onigui.github.io/NEWBRAS.
- **16g, teste fechado:** de 5 a 10 pessoas jogando 3 temporadas, com um formulário de problemas, antes da Fase 18.
- **A vitrine vem antes:** nome definitivo, página "em breve" na Steam com as capturas da 2.5D e lista de desejos meses antes do lançamento; depois, demo para um Next Fest.
- **Na 16f:**
  - **Desempenho com metas:** uma temporada simulada passou de uns 10 s (26/11) para 42 s no mesmo teste, e o salvamento tem 6,8 MB.
  - **Leitura e cores:** opção de tamanho do texto, mínimo de 12 px no que se lê, e ícone ou padrão junto de toda cor.
  - **Salvamentos antigos:** um salvamento de cada versão publicada, com um teste que confere que todos abrem.
  - **Economia:** medir clubes pequeno, médio e grande por 5 temporadas. No teste automático, o caixa do técnico chegou a 361 milhões de euros em um ano.
- **Na 16d, primeiro:** a análise depois do jogo ("por que perdi").
- **Na arte feita com IA:** um guia de estilo fixo antes de gerar as peças, declarar o uso de IA na página da Steam e pensar num artista para a cápsula da loja.
- **Nomes genéricos:** bem feitos e reconhecíveis, e um botão "usar pacote de dados" no novo jogo.
- **A lista da v1.0 congela depois da 17i.** O que surgir depois vai para as atualizações.

**Nova ordem até o lançamento:**

1. 16c, parte 8: a partida em 2D e a escalação com o visual novo (pedido do dono, abaixo).
2. 17n: olheiros vivos, personalidade dos jogadores e comissão técnica.
3. 17o: o lote de pendências.
4. 17m: coletivos no motor (5 contra 5, 8 contra 8 e 11 contra 11).
5. Partida em 2.5D:
   - a demo com dois estilos;
   - o guia de estilo e a arte com o ChatGPT ou o Gemini;
   - clima e gramado, entrada em campo e intervalo, replay do gol e as cenas com gente (pênaltis com arte).
6. Vitrine (parte da Fase 18 adiantada): nome, fim da publicação aberta, repositório fechado e a página "em breve".
7. 17i: modo história, com desafios, cartão da temporada, sala de troféus e empresário. Aqui a lista da v1.0 congela.
8. 16d: tutorial.
9. 16e: traduções.
10. 16f: acabamento (fecha o Marco C).
11. 16g: teste fechado.
12. Fase 18: banco genérico com os mesmos ids (e o pacote pessoal gerado de novo na véspera), parecer do advogado, fonte dos elencos, preço, trailer, Tauri, Steam Cloud, conquistas, Steam Deck, Oficina e o lançamento. Depois, Android e iPhone.

Isso troca a ordem de 03/12, em que a 17i vinha depois da 16f. Tutorial, traduções e acabamento passam para depois do modo história para não serem feitos duas vezes.

**Depois do lançamento:**

- **Atualizações grátis:**
  - v1.1: vários técnicos no mesmo computador;
  - v1.2: liga online entre amigos, com o salvamento compartilhado entre o PC e o celular;
  - uma atualização da temporada por ano, sempre com os mesmos ids.
- **DLCs (todas no plano; a ordem é decidida depois do lançamento):**
  - modo dirigente (o jogador é o presidente);
  - futebol feminino;
  - futsal e society (com o campo reduzido da 17m);
  - novas histórias e desafios;
  - estilos visuais;
  - comemorações famosas (pedido do dono, 17/12/2026);
  - mais para frente, o modo jogador.
- **Consumíveis pagos:** a ideia de 30/11 sai. Num jogo pago de um jogador só, item que encurta o caminho costuma virar avaliação negativa na Steam. No lugar dela ficam os estilos visuais e as DLCs.

## A partida em 2D e a escalação com o visual novo: 16c, parte 8 (pedido do dono, 10/12/2026)

O dono esperava que a revisão do visual da 16c também cobrisse o mini-campo da partida e o campo da escalação. Os dois não estão feios, mas não têm nada do relevo, da luz e do material das cartas e do Início. Não é a partida em 2.5D: é o mesmo campo visto de cima, com as mesmas funções e o mesmo jeito de ler o jogo, redesenhado no estilo novo.

- **Jogadores:** a bolinha lisa vira uma ficha com volume, como um botão de futebol de mesa visto de cima:
  - degradê radial com luz de um lado e sombra projetada no gramado;
  - borda na segunda cor do clube e número em relevo;
  - o goleiro com a cor própria;
  - o jogador com a bola em destaque.
- **Campo:** grama listrada com textura leve e luz vinda de cima, linhas com brilho suave, gols com rede, sombra nas bordas e uma moldura como a de um estádio.
- **Bola:** com volume e sombra.
- **Escalação:** as mesmas fichas e o mesmo campo, com o relevo do visual novo nas vagas, nas linhas de entrosamento e no banco.
- **Continua tudo igual:** o motor, os eventos, o arrastar, as cores de nota, o rastro da bola e o "menos movimento".
- **Antes de aplicar:** um modelo para o dono aprovar, como foi feito com o resto da 16c.

## Servidores e salvamento na nuvem depois do lançamento (resposta ao dono, 10/12/2026)

- **v1.0 (Steam, offline):** não precisa de servidor nosso. Tudo é da Steam, sem custo mensal:
  - a Steam Cloud guarda os salvamentos (nós só definimos o espaço por jogador);
  - a Oficina e as conquistas também ficam com a Steam.
  - O custo é a taxa de US$ 100 por jogo, devolvida depois de US$ 1.000 em vendas.
- **Android e iPhone:**
  - as próprias lojas guardam os salvamentos de cada aparelho;
  - as taxas são a do Google, única, e a da Apple, anual (já anotadas no IDEIAS).
- **Precisa de servidor nosso, na v1.2 em diante:**
  - o mesmo salvamento no PC e no celular;
  - a liga online entre amigos.
- **A conversa sobre o servidor** (onde fica e quanto custa) acontece antes da v1.2. Não muda nada no plano até o lançamento.

### 16c, parte 8, feita: fichas com volume e campo novo (aprovado pelo dono, 10/12/2026)

- **Fichas (`FichaDoJogador`):** sombra no gramado, base mais escura, face com luz de cima à esquerda, borda na cor de contraste do time e número ou sigla em relevo. Quem está com a bola, ou sendo arrastado na escalação, ganha a borda branca mais grossa. A bola também tem sombra e volume.
- **Campo (`MarcacoesCampo`):**
  - grama em 12 listras, com textura leve, luz de cima e bordas mais escuras;
  - linhas com brilho suave e os arcos de escanteio;
  - gols com rede e traves;
  - uma pista escura em volta, como num estádio.
- **Onde vale:** no mini-campo da partida, na escalação (titulares, banco e o jogador arrastado), na tela de tática, nos mapas e no campo do menu inicial, porque todos usam o mesmo desenho.
- **Nada muda** no motor, no arrastar, nas notas, no humor, na condição, nas especialidades, no entrosamento nem no "menos movimento".
- **Com isso, a 16c fecha de novo.** A próxima etapa é a 17n.

## Modo online: o desenho aprovado (dono, 10/12/2026)

Ideia do dono, avaliada e ajustada junto. Substitui e amplia a v1.2 ("liga online entre amigos"). Até lá nada é antecipado, só os ganchos da 17i (abaixo).

- **O time do modo história vai para o online.** É o time do salvamento, como está, e cada jogador entra com um time diferente.
  - Ao entrar, o jogador troca, obrigatoriamente, o nome, as cores e o escudo; é assim que os times se distinguem lá dentro.
  - O editor fica travado para os times da história em qualquer momento: nada de mexer em forças, atributos ou qualquer coisa que dê vantagem.
- **A porta abre em degraus pela história**, cedo, mas com uma barreira:
  - o primeiro degrau é a primeira conquista da campanha (o primeiro título ou o primeiro acesso) e libera as divisões de baixo, com times fracos jogando entre si desde o começo;
  - cada etapa vencida na história libera divisões mais altas;
  - terminar a campanha libera a elite e o selo de campeão da história.
- **Trava contra trapaça em níveis.** O arquivo do salvamento pode ser editado fora do jogo, então travar o editor não basta. O servidor avalia todos os jogadores do elenco, não só os titulares, para ninguém escapar trocando jogadores inflados durante o jogo. Cada divisão tem as suas travas:
  - um teto para cada jogador;
  - um teto da média dos titulares;
  - um teto do elenco inteiro.

  Além das travas, o servidor confere se os dados fazem sentido (idade, potencial, histórico de evolução). Quem passar do teto só joga numa divisão mais alta.

- **Partidas oficiais, que valem pontos no ranking:**
  - **Procura de adversário na hora:** o jogo acha alguém da mesma divisão e de pontuação parecida que esteja online, sem horário marcado. Os dois precisam estar online.
  - **Ligas e copas de temporada,** com jogos em horário marcado. Quem estiver online assiste e mexe no time ao vivo; quem não estiver deixa o plano de jogo pronto (escalação, táticas e planos A, B e C com gatilhos), e o auxiliar executa.
- **Amistosos:** contra um amigo ou um adversário sorteado, sem valer pontos.
- **A partida:** sempre 10 minutos, sem acelerar nem desacelerar. O modo de ver (mini-campo, clássico, por lances, 2.5D) muda só a tela. O servidor simula com o mesmo motor do jogo (é determinístico e roda sem tela), e os dois só assistem e mandam comandos. O resultado não sai do computador de ninguém.
- **Rankings:**
  - pontuação de técnico (como no xadrez), geral e por país;
  - divisões com acesso e rebaixamento a cada temporada online (de 4 a 6 semanas);
  - Hall da Fama de cada temporada.
- **O time evolui no online,** com envelhecimento, evolução pelos jogos, aposentadoria e base, e reforços vindos de uma nova campanha entre as temporadas. O dono gostou e quer ver se funciona sem quebrar nada. O desenho fino (ritmo da evolução e como isso convive com as travas das divisões) é feito e testado antes da v1.2.
- **Recompensas só visuais:** estilos de carta, troféus na sala de troféus, molduras de escudo e o selo da divisão. Nada dá força.
- **Mercado entre humanos:** fica para uma segunda fase, para não atrair golpe e trapaça logo de início.
- **Servidor e custos:** login pela conta da Steam, banco de dados e máquinas para simular os jogos. A conversa sobre onde hospedar e quanto custa acontece antes da v1.2. O online fica grátis enquanto o custo for pequeno; se crescer, quem paga são as DLCs e os estilos visuais, nunca vantagem.
- **Ganchos que a 17i já nasce com eles:**
  - o editor travado nos salvamentos do modo história;
  - o registro das conquistas da campanha (são elas que abrem os degraus);
  - a troca obrigatória de nome, cores e escudo ao levar o time;
  - a exportação do "time da campanha" com o histórico de evolução de cada jogador, para o servidor conferir.

### Ajustes do dono no desenho do online (10/12/2026)

- **O truque do banco fraco não pode funcionar.** No FIFA, jogadores montavam 11 titulares muito fortes, mais uns 3 reservas bons, e enchiam o banco com os piores jogadores do jogo. O sistema tirava a média do elenco inteiro, o time parecia mediano e caía contra times bem mais fracos. Aqui, a força que decide a divisão nunca é uma média do elenco:
  - **Conta só o que pode entrar em campo.** A força do time é a dos 11 melhores do elenco (os mais fortes, não os escalados) e a dos 16 melhores (os 11 mais as 5 substituições). Os demais não entram na conta, nem para baixar nem para subir. Encher o banco de jogadores fracos não muda nada.
  - **Teto por jogador:** nenhum jogador acima do teto da divisão, por mais fraco que seja o resto.
  - **Teto dos 11 melhores e teto dos 16 melhores,** no lugar de "média dos titulares" e "elenco inteiro".
  - **A conta é feita na hora da partida,** com os relacionados daquele jogo. Só quem está na lista pode entrar, e a lista passa pelas mesmas travas.
  - **Os resultados também empurram:** quem vence demais sobe rápido, por acesso antecipado e pela pontuação de técnico. A força define o piso da divisão, e os resultados levam para cima de quem estiver ganhando de times mais fracos.
- **O editor só trava o time da história:**
  - No salvamento do modo história, só o clube da campanha (a Serena e o elenco dela, com tudo que entra nela depois) fica fora do editor e dos pacotes.
  - Todo o resto se edita normalmente, com nomes reais, escudos e elencos da comunidade, para dar imersão.
  - O pacote aplicado num salvamento da história pula o clube da campanha.
  - Se alguém enfraquecer os rivais para passar a campanha mais fácil, ou deixar um jogador de outro clube fortíssimo para contratar depois, as travas da divisão continuam valendo no online. O jogador forte demais só leva o time para uma divisão mais alta.

## 17n, primeira parte: a personalidade dos jogadores (10/12/2026)

- **Quatro traços de 1 a 20:** ambição, lealdade, profissionalismo e temperamento, ao lado da liderança e da frieza que já existiam.
  - Saem do id: o mesmo jogador tem a mesma personalidade em qualquer carreira.
  - A estrela e quem tem potencial alto (ou muito acima da força) tendem a ser mais ambiciosos, e o ambicioso tende a ser um pouco menos leal.
  - A média de cada traço fica perto de 10.
- **Onde pesa, só no clube do técnico (o resto do mundo não muda):**
  - **Profissionalismo:** o treino rende de 75% (1) a 125% (20) do normal para o jovem.
  - **Ambição e lealdade:** a chance de pedir para sair (com a moral baixa) vai de 0,3 a 1,7 vez a de hoje, subindo com a ambição e caindo com a lealdade. A ambição também aumenta a chance de cobrar minutos e de pedir aumento (de 0,6 a 1,4 vez).
  - **Temperamento:** entre os 4 de moral mais baixa, quem puxa a briga no vestiário é o mais esquentado.
- **Na tela:**
  - Na ficha do jogador e na do garoto da base, os quatro traços aparecem em barras, sem o número: baixa, média ou alta (no temperamento, calmo, normal ou quente).
  - Os destaques ficam em selos: profissional exemplar, ambicioso, leal ao clube, esquentado, tranquilo e os outros, ou "Equilibrado" quando nada se destaca.
  - O verso da carta ganha a linha "Jeito", com os dois destaques mais fortes.
- **Para as próximas partes:** o relatório do olheiro vai mostrar o temperamento e o jeito do garoto, e a 17i usa a ambição do Teozinho.
- **Motor 0.83.0.**

## 17n, segunda parte: o olheiro como pessoa e o relatório em camadas (10/12/2026)

- **O olheiro como pessoa** (`perfilDoOlheiro`, sai do id; vale também para os olheiros que já estavam contratados):
  - **Idade:** de 32 a 64 anos.
  - **Especialidade** (goleiros, defensores, meio-campistas ou atacantes): na posição dele, a margem de erro cai para 60%, e ele procura mais garotos nela.
  - **Região que conhece** (uma confederação): nela ele erra 20% menos, acha garotos um pouco melhores e já chega com mais jogos vistos.
  - **Jeito de avaliar:** otimista (+2 no potencial), realista ou exigente (−2). O técnico descobre o jeito depois de aprovar 3 garotos dos relatórios dele, e a tela passa a dizer "costuma exagerar", "costuma acertar a mão" ou "costuma ser duro".
- **Missões:**
  - Por país, como antes. Na viagem, ele continua vendo os garotos que já mandou daquele país (um jogo a mais a cada 10 dias).
  - Por perfil (posição, idade máxima e potencial mínimo): só manda os garotos que batem com o que ele viu.
  - Acompanhar um garoto: o botão "Acompanhar" no relatório manda o olheiro (se estiver livre) por um mês só atrás dele, com 2 jogos a mais a cada 10 dias.
- **O relatório cresce em camadas,** com os jogos vistos (de 1 a 10):
  - 1 ou 2 jogos: a primeira impressão;
  - 3 ou mais: as 6 notas do cartão com a margem do olheiro e o físico;
  - 5 ou mais: as especialidades e o jeito do garoto (a personalidade da primeira parte).
- **O texto do olheiro sai dos dados:**
  - a impressão (fora de série, muito promissor, promissor, jogador de elenco, comum);
  - o forte e o fraco pelas notas que ele viu;
  - quem do elenco o garoto lembra (mesma família de posição, notas com o mesmo formato);
  - a confiança dele no que viu.
- **O erro:**
  - Cai com o nível e com a raiz dos jogos vistos.
  - O olheiro de 1 ou 2 estrelas às vezes erra feio (de 7 a 11 pontos), e aí o potencial de verdade pode ficar fora da faixa.
  - A faixa nunca fica mais estreita que a dúvida que sobra: no mínimo 4 pontos para cada lado no de 1 estrela, 2 no de 3 e 1 nos de 4 e 5, e uma vez e meia o erro típico daquele relatório.
- **O olheiro liga** quando acha um garoto que ele vê com potencial de 84 ou mais: "Chefe, vi um garoto diferente…".
- **O relatório vale 45 dias desde a última vez** que o olheiro viu o garoto (antes, desde o primeiro relatório).
- **Na tela, no visual novo:**
  - **Relatórios em cartões:**
    - a impressão no alto;
    - a faixa de potencial numa medalha no material das cartas (bronze, prata ou ouro pela estimativa);
    - uma barra de 10 marcas com os jogos vistos e a camada atual;
    - a fala do olheiro, as notas em pastilhas e selos de físico, jeito e especialidades;
    - os botões "Trazer para a base", "Acompanhar" e "Descartar".
  - **Olheiros:**
    - avatar com as iniciais no material do nível;
    - estrelas cheias e apagadas;
    - selos de idade, especialidade e região;
    - o jeito de avaliar quando já se conhece;
    - a missão com a marca verde;
    - o formulário com o tipo da missão (talentos ou perfil).
- **Motor 0.84.0.** Ficam para a terceira parte: o período de testes, os outros clubes interessados e o custo de formação. A quarta parte é a comissão técnica.

## 16c, parte 9: as telas que ficaram no visual antigo (pedido do dono, 11/12/2026)

O dono mandou capturas de várias telas que a 16c não tinha refeito: Escalação (capitão e cobradores lá embaixo), Jogos, Calendário, Competições, Seleções, Base (fora a parte dos olheiros), Mercado, Finanças e Prêmios. Algumas estavam também poluídas. Como é correção do que já existe, entra antes da terceira parte da 17n. Tudo segue o mesmo visual, sem exagero, e as telas cheias ganham abas internas.

- **Peças comuns (`components/Painel.tsx`):**
  - `Painel`: degradê do topo para o placar, borda fina, relevo e sombra, com título, descrição e ação no canto;
  - `SubAbas`: um trilho com a aba atual em ouro e um número de pendências, quando houver;
  - os estilos de `TABELA`;
  - `Numero`: número grande com rótulo, como os cartões do Início;
  - `BLOCO`: um grupo dentro do painel.
- **As telas refeitas deixam de ter a moldura de fora** (`ABAS_NO_VISUAL_NOVO` em `Carreira.tsx`); cada uma monta os próprios painéis.
- **9a, Escalação:** capitão e cobradores saem de baixo do campo e viram a terceira aba, "Capitão e bolas paradas", ao lado de "Escalação" e "Tática". O capitão e cada fundamento ganham um bloco próprio, com a melhor nota do elenco para comparar.
- **9b, Jogos:**
  - a agenda tem três filtros (Próximos, com o número de jogos; Resultados, do mais recente; Todos);
  - as colunas são fixas, e as linhas alinham com ou sem cachê e botão;
  - o placar fica colorido pelo resultado (verde, cinza ou vermelho);
  - os convites de excursão e "Marcar amistoso" viram painéis.
- **9b, Desmarcar amistoso** (antes sumia sem perguntar):
  - agora abre uma janela que mostra o prejuízo: a multa, se houver, e o cachê que deixa de entrar;
  - os botões são "Manter o jogo" e "Desmarcar e pagar a multa".
  - No motor (`custoDeDesmarcar`, `desmarcarComCusto`): até 14 dias antes do jogo é de graça (só se perde o cachê previsto); mais perto, a multa é metade do cachê combinado ou, sem cachê, um valor pequeno pela receita do clube. A excursão aceita é contrato e sempre custa metade do cachê. A multa sai do caixa (linha "amistosos" das finanças) e vira notícia.
- **9b, Calendário:**
  - o mês tem botões redondos e a legenda vira selos;
  - os dias ficam em blocos arredondados (temporada mais clara, férias mais escura), com o hoje brilhando em ouro;
  - o jogo aparece com o escudo, o "@" quando é fora e o placar colorido;
  - o dia escolhido abre num painel ao lado, com o "Marcar amistoso".
- **9c, Competições:**
  - as suas competições viram abas no alto, com país e competição ao lado;
  - o cabeçalho tem o nome grande e a temporada em ouro;
  - cada tabela fica num painel, com escudos, a linha do clube em destaque, a barra da zona e a legenda em selos;
  - o mata-mata vira cartões de confronto, com o vencedor em ouro e o seu confronto marcado;
  - a rodada tem botões redondos, escudos e o placar em pastilha;
  - artilharia e assistências mostram o líder em ouro;
  - os campeões anteriores aparecem com o escudo.
- **9d, Seleções:**
  - três abas: "Minha seleção" (só para quem comanda uma), "Convocados do clube" (com o número de convocados) e "Seleções do mundo";
  - clicar na seleção de um convocado abre ela na terceira aba;
  - jogos e convocação viram painéis, com o resultado em bolinha colorida;
  - "Minha seleção" ganha o painel novo, a confiança da federação em destaque e a convocação em blocos.
- **9e, Base:**
  - quatro abas: Garotos (com o número de garotos), Competições, Olheiros (com o número de relatórios) e Estrutura;
  - o aviso do jogo da base de hoje ou de amanhã, com "Assistir no motor", fica no alto, fora das abas, para não passar despercebido;
  - os garotos ficam num painel, com "Cartas" e "Lista" no trilho de abas;
  - as competições de base têm abas por torneio, tabela com escudos e as 4 primeiras marcadas, e os jogos num bloco ao lado;
  - a estrutura mostra nível, vagas e custo em números grandes, com os botões de obra e redução;
  - os botões pequenos de Base, Mercado e Finanças passam a usar `BOTAO_PEQUENO`, no mesmo estilo do botão secundário.
- **9f, Mercado:**
  - no alto, o caixa em número grande e a janela com uma marca verde (aberta) ou cinza (fechada);
  - quatro abas: Buscar jogadores, Propostas e leilões (com o número de pendências), Seu elenco no mercado (à venda, oferecidos por empréstimo, empréstimos e pré-contratos, com o número de itens) e Transferências;
  - a busca fica num painel, com "Buscar" em ouro;
  - a lista de resultados ganha a tabela nova, com a força em destaque, o escudo do clube e os botões no padrão novo (o modo aberto fica marcado em ouro);
  - propostas, leilões e o elenco no mercado viram blocos.
- **9g, Finanças:**
  - no alto, quatro números: caixa, receita anual, folha por mês e saldo fixo do mês (verde ou vermelho);
  - o aviso de crise fica logo abaixo, fora das abas;
  - quatro abas: Resumo do mês ("Todo mês" e os maiores salários lado a lado), Estádio e ingressos, Banco (com o número de empréstimos) e Extrato;
  - o painel do estádio vira blocos: ingressos com a tabela nova e a previsão em ouro; sócio-torcedor, obras e arena nova em blocos próprios; as ofertas de nome e de eventos ficam destacadas em ouro;
  - o extrato tinha uma coluna por categoria e não cabia na tela. Agora mostra uma linha por mês (entradas, saídas, vendas, compras e saldo); clicar no mês abre o detalhe por categoria.
- **9h, Prêmios:**
  - cinco abas: Prêmios da temporada, Melhor do mundo, Rankings, Ranking da Fifa (só aparece quando existe) e Recordes;
  - a edição do Melhor do Mundo em andamento (votação, cerimônia) fica acima das abas, no painel novo;
  - técnicos/clubes e os times dos recordes viram abas internas;
  - os rankings usam a tabela nova, com a linha do técnico em ouro;
  - campeão, Bola de Ouro e a seleção da temporada ficam em blocos.
- **9i, Plantel e moldura:**
  - o treino do Plantel vira um bloco: título no estilo do placar, o botão do coletivo no padrão novo e a semana em sete quadros (hoje em ouro), em vez de uma fileira de etiquetas apertadas;
  - as telas que ainda usavam a moldura antiga (Plantel, Escalação e as telas raras) passam a usar o painel novo, com degradê e relevo.

## 17n, terceira parte: período de testes, outros clubes e custo de formação (11/12/2026)

- **Período de testes:** o botão "Chamar para testes" traz o garoto do relatório para uma semana de treino com a base, até 3 garotos ao mesmo tempo.
  - Cada dia sai uma nota de 1 a 10 (de meio em meio ponto). Ela vem do talento de verdade, da força, do profissionalismo (17n, primeira parte) e do acaso do dia; com a estrutura da base melhor, o acaso pesa menos.
  - No fim, a notícia traz a média, e o relatório ganha 3 jogos observados (o técnico viu de perto).
  - Enquanto está no teste, nenhum outro clube leva o garoto, e o relatório não vence.
- **Outros clubes de olho:**
  - O relatório já chega com 0 a 3 clubes interessados. Quanto mais talento de verdade, mais chance de interessados, de 4% a 70% para cada um dos 3.
  - A cada 10 dias, cada clube de olho dá 6% de chance de o garoto acertar com outro clube ("Demorou demais…"). Se ele não sair, pode chegar mais um interessado. Quando um garoto estimado em 75 ou mais passa a ter 2 interessados ou mais, sai um aviso.
  - O cartão mostra "N clubes de olho" em vermelho.
- **Custo de formação:** trazer para a base paga ao clube do garoto, em euros.
  - O preço é de 20 mil vezes 2 elevado a (estimativa do primeiro relatório − 65) ÷ 5, sem olhar o potencial de verdade.
  - Ele é multiplicado pelo país (1,5 no nível 1, 1 no 2 e 0,6 nos outros), pela idade (0,8 aos 15, 1 aos 16 e 1,2 aos 17) e por 1 + 0,25 por clube de olho.
  - O valor fica entre 5 mil e 3 milhões e entra no extrato como "base".
  - O botão mostra o preço ("Trazer por R$ …") e fica bloqueado sem caixa ou sem vaga.
- **Notícias:** a joia aprovada (estimativa de 80 ou mais) vira notícia ("Joia na base: o clube acertou com…"); os outros garotos saem numa nota curta com o custo.
- **Na tela:** números com casa decimal (as médias) aparecem no formato do idioma (7,2).
- **Motor 0.85.0.** A quarta parte é a comissão técnica.

## 16c, parte 9: o avanço do calendário em pop-up (pedido do dono, 11/12/2026)

O painel do avanço (as datas passando até o jogo) ainda estava no visual antigo, no alto da página. O dono pediu um pop-up na página toda, que vire a animação dominante, para ter atenção total quando algo aparece. Como é correção do que já existe, entra agora.

- **Página toda:** o fundo escurece e desfoca o jogo. No centro, a folha do calendário grande (o dia em letras de placar, o dia da semana numa faixa dourada) vira a cada dia, com a barra do tempo embaixo.
- **O próximo jogo:** escudo, adversário, competição e quantos dias faltam. Embaixo, uma régua com os dias até o jogo: os que passaram em ouro claro, o de hoje com contorno e o do jogo com a bola. Se o jogo estiver longe, a régua mostra as últimas duas semanas.
- **Os controles:** "Parar aqui" grande. Parado, aparecem "Continuar avançando" e "Voltar ao jogo". A velocidade virou um seletor (lenta, normal, rápida), e "Pular tudo até o jogo" mantém a confirmação. Esc para o avanço; parado, Esc volta ao jogo.
- **Quando algo pede resposta** (proposta, conversa, decisão, dia do jogo), o avanço para e o motivo aparece num quadro dourado em destaque, com "Ver agora" (ou "Ir para o jogo") e "Continuar avançando". Quando o próprio técnico para, ou no "Avançar um dia", o aviso fica discreto.
- **As novidades** chegam numa coluna ao lado, em blocos com a data.

## 17n, quarta parte: a comissão técnica (11/12/2026)

- **Cinco funções com uma pessoa cada** (nome, idade, nível de 1 a 5 e salário), ao lado dos olheiros, que já eram pessoas: auxiliar técnico, preparador físico, fisioterapeuta, analista de desempenho e técnico da base.
- **O nível 3 é o jogo de antes:** acima dele a função ajuda, abaixo atrapalha.
  - **Auxiliar:** o ganho do treino (força dos jovens e entrosamento) vai de 0,9 (nível 1) a 1,1 vez (nível 5).
  - **Preparador físico:** o risco de lesão no treino e no jogo vai de 1,16 a 0,84 vez. Vale no clube, não na seleção.
  - **Fisioterapeuta:** os dias fora por lesão vão de 1,14 a 0,86 vez, também para a lesão sofrida na seleção (quem trata é o clube).
  - **Analista:** o relatório do adversário revela mais com o nível.
    - 1: o estilo, um ponto fraco e um cuidado.
    - 2: com os especiais.
    - 3: o de antes.
    - 4: também o jogador mais perigoso deles.
    - 5: também a formação provável.
    - O relatório diz quem o fez e o nível.
  - **Técnico da base:** os garotos ganham de −0,0012 a +0,0012 de força por dia (na escala da estrutura), e a faixa de potencial da base passa a sair do nível dele (antes, do nível da estrutura).
- **A comissão inicial vem do clube:** o nível típico sai do tamanho do clube ((nível do clube − 52) ÷ 9, entre 1 e 5), com um pouco de variação por função. Também vale para as carreiras que já existiam.
- **Salários:** por mês, o salário de nível 1 da função vezes o nível ao quadrado. Os salários de nível 1 são 3 mil euros (auxiliar), 2,4 mil (preparador e técnico da base) e 2 mil (fisioterapeuta e analista). A folha entra no extrato como "Comissão técnica".
- **Trocar alguém:** a cada mês aparecem 4 candidatos por função, e clube maior atrai gente melhor. Contratar paga a rescisão de quem sai (3 salários, precisa de caixa) e sai uma notícia.
- **Na tela:** o Plantel ganha as abas "Elenco e treino" e "Comissão técnica".
  - Cada função é um bloco: avatar no material do nível, estrelas, idade, salário, o efeito em selo (verde, cinza ou vermelho) e o papel.
  - "Trocar" abre os candidatos do mês com o efeito de cada um.
  - Um bloco resume os olheiros, com o atalho para a Base, e no alto fica a folha da comissão.
- **Motor 0.86.0.** Com isso, a 17n fecha. A próxima etapa é a 17o (o lote de pendências).

## Pedidos do dono: base inicial preenchida e Novo jogo no visual novo (12/12/2026)

- **A base já começa com garotos:** só 228 dos 3.711 clubes do banco tinham base, e montar uma com olheiros levava meses de jogo. Agora a base é completada com garotos do país do clube até 3 vagas antes do limite da estrutura, e essas 3 vagas ficam para os achados dos olheiros.
  - Os garotos são modestos de propósito: nível 44 + 2 × estrutura + 3 pelo país forte, ±4. Fica abaixo do que um olheiro médio acha, para o técnico continuar procurando e esperando os melhores.
  - As posições seguem a proporção de um time de base: 2 goleiros, 4 zagueiros, 3 laterais, 5 meias e 3 atacantes. A idade vai de 15 a 18 anos.
  - Carreiras que já existiam recebem os garotos uma vez, no próximo dia que passar (marca `preenchida` na base).
  - Motor 0.87.0. Correção do que existe, pedida pelo dono, por isso entra agora.
- **Novo jogo no visual novo:**
  - cabeçalho e dois painéis;
  - "Seu nome" e "Seu clube" com país e liga lado a lado;
  - lista de clubes com escudo maior, barra de nível e o escolhido em ouro;
  - à direita, o clube em destaque: escudo grande com o brilho da cor do clube, estrelas da reputação, quatro números (média dos 11, jogadores, estádio, temporada), os destaques com a força no material da carta e o botão grande de começar;
  - sem clube escolhido, um convite no lugar do texto solto.

## 17o, primeira parte: o ranking da Fifa nos potes e nos convites (12/12/2026)

- **Potes dos sorteios de seleções:** os participantes de toda competição de seleções (Copa do Mundo, Euro, Copa América, Nations League, eliminatórias e as copas continentais) entram na ordem do ranking da Fifa, e é essa ordem que forma os potes.
  - O ranking é o da carreira, que anda com os jogos e chega às competições na virada da temporada. Antes dele vale o oficial do banco.
  - Seleção sem pontos vai para o fim, pela força do elenco. Quem só entra numa fase adiante continua no fim da lista, como antes.
  - Nas competições que usam a classificação anterior, o ranking da Fifa desempata no lugar da força do elenco.
- **Peso dos convites:** o tamanho de uma seleção para chamar o técnico passa a ser metade a força do elenco e metade o ranking da Fifa. Na escala de 1 a 100, 1.850 pontos valem 88, 1.000 valem 50 e 800 valem 41.
  - Assim, uma seleção bem colocada no ranking, mas com elenco médio, procura técnicos de reputação maior.
  - Só convida quem tem pelo menos 11 convocáveis.
- **Motor 0.88.0.**

## 17o, segunda parte: boatos com o técnico e as negociações da CPU (12/12/2026)

- **Boato com o nome do técnico:**
  - No dia 15 de cada mês pode sair "o clube X estaria de olho no técnico". As condições são as de um convite: confiança da diretoria em 60 ou mais e um clube maior, até o nível que a reputação alcança. A chance é de 10% (30% em alta) e não sai boato se já houver convite aberto.
  - Metade é verdade: no dia 1 seguinte, o boato vira convite desse clube ("O boato se confirmou"). A outra metade é desmentida.
  - Nesse dia 1 não há sorteio de convite comum.
- **Negociações da CPU com boato de bastidor:**
  - A transferência entre clubes da CPU que viraria manchete (40 milhões ou mais, ou craque) não fecha mais na hora.
  - Sai a notícia "Bastidores: o clube negocia…", e o negócio fecha de 3 a 6 dias depois ("Mercado: … troca…").
  - Em 15% dos casos a negociação mela ("Melou: …"). Também mela se o comprador já tiver 30 no elenco ou se o jogador sair antes, por exemplo comprado pelo técnico.
  - Enquanto negocia, o jogador fica fora do mercado da CPU.
  - O jornal põe esses textos na editoria de boatos.
  - O Mercado, na aba Transferências, mostra os "Bastidores" com as negociações em andamento.
- **Motor 0.89.0.**

## 17o, terceira parte: marcação individual no pré-jogo (12/12/2026)

- **No pré-jogo**, o relatório do adversário ganha a "Marcação individual": o técnico escolhe um adversário (os titulares dele, do mais forte para o mais fraco) e quem vai segui-lo (os nossos titulares, do melhor marcador para o pior, mostrando a marcação). "Tirar" desfaz.
- **Vale só para o jogo do dia.** Fica guardada na carreira com a data e entra no time do técnico na partida.
- **No motor:** a escolha passa na frente do "marcar o craque" automático, que já existia. O marcador escolhido segue o alvo sem a bola, entre ele e o gol (o mesmo encaixe forte do "marcar o craque"), e a posição dele fica mais descoberta.
  - Se um dos dois sai de campo, volta o automático (quando ligado) ou nada.
  - A CPU continua usando o "marcar o craque" quando lê que o adversário depende de um craque.
  - Nos testes, o marcador fica, em média, a menos de 70% da distância de antes do alvo.
- **O pré-jogo** passa a usar o painel novo.
- **O resultado da mesma semente sem a escolha não muda:** o motor fica na 0.89.0.

## 17o, quarta parte: narração com variações pelo contexto (12/12/2026)

- **Variações por lance:** cada lance da linha de minutos e do resumo tem de 3 a 8 textos.
  - **Gols, pelo contexto:** pênalti, virada (quem marca passa à frente depois de ter estado atrás), empate no fim, gol no fim (a partir dos 88 minutos do 2º tempo ou nos acréscimos), golaço de fora (chute de mais de 22 metros), cabeçada (quando pesou o cabeceador), com passe e sem passe.
  - **Os outros lances:** gol contra, chute para fora (de longe ou de perto), trave, defesa (e defesa de pênalti), bloqueio, falta, amarelo, vermelho (segundo amarelo ou direto), escanteio, impedimento, pênalti marcado, pênalti perdido e lesão.
- **Escolha fixa:** a variação sai de um número calculado a partir do próprio lance (tipo, tempo, segundo e jogadores), sem tocar no sorteio da partida. O mesmo lance tem sempre o mesmo texto, e o resultado da mesma semente não muda (motor na 0.89.0).
- **Virada:** para reconhecê-la, a narração recebe a lista de lances do jogo (resumo e ao vivo).
- **Antes das traduções:** os textos ficam prontos para a 16e.

## 17o, quinta parte: seleção da rodada com carta "em alta" (12/12/2026)

- **Quando sai:** quando termina a rodada da liga do técnico (ou do estadual, que também é em rodadas) em que o clube dele jogou, sai a seleção da rodada num 4-3-3 (1 goleiro, 2 laterais, 2 zagueiros, 3 meias e 3 atacantes), pelas notas.
- **As notas:**
  - No clube do técnico, valem as notas da partida de verdade.
  - Nos outros clubes, entram os titulares pela força e quem marcou ou deu passe na rodada. A nota é 6 + (força − 70) ÷ 20, ±0,5 pelo resultado, +1,2 por gol, +0,6 por assistência e, na defesa, +0,7 sem sofrer gol ou −0,5 com 3 gols sofridos, mais um acaso pequeno (±0,4) fixo por jogador e rodada.
  - Os gols e as assistências do dia saem da diferença da artilharia.
- **Em alta por uma semana:** quem entra fica "em alta" por 7 dias, com uma carta especial (escura com ouro, faixa "Em alta" e brilho), e o craque da rodada vira notícia. No clube do técnico, quem entra ganha 4 de moral.
- **Na tela:** a aba Competições mostra, na liga, a "Seleção da Nª rodada" num campinho, com as fichas nas cores dos clubes, a nota de cada um, o craque em destaque e até quando dura o "em alta".
- **Motor 0.90.0.** Com isso, a 17o fecha. A próxima etapa é a 17m (coletivos 5×5, 8×8 e 11×11 no motor).

## Calibragem da partida com times reais: notas e chutes (pedido do dono, 13/12/2026)

O dono notou vários jogadores do time dele com nota 10 e uns 20 chutes por time por jogo. Medi 32 partidas reais da carreira (Real Madrid, Palmeiras, Flamengo, Mirassol e Arsenal, incluindo amistosos): 16,9 chutes e 6 no gol por time, 3,9 gols por jogo, e 8,3% de notas 10 no time do técnico. Nos times sintéticos da calibração, a média era de 14,4 chutes e 2,5 gols. Ajuste pequeno, sem mudar o jeito do motor:

- **Menos chutes de pouca chance:**
  - O peso do chute cai entre 11 e 18 metros (0,45 → 0,36), de 18 a 25 (0,16 → 0,11) e de 25 a 32 (0,05 → 0,03).
  - O chute do jogador livre na entrada da área pesa menos (×2,2 → ×1,9).
  - O jogador cercado na área chuta menos (×0,6 → ×0,5 com dois marcadores perto; ×0,8 → ×0,75 com um).
- **Conversão um pouco maior dos chutes que sobram:** o fator do xG sobe de 1,05 para 1,24 no chute com o pé e para 1,08 na cabeçada. Com o mesmo aumento, o "pelas pontas" passava do limite do equilíbrio, por isso a cabeçada ganha menos.
- **Nota mais justa:**
  - O passe certo soma metade (0,012 → 0,006), e o passe errado pesa mais (0,04 → 0,05).
  - Chute para fora desconta 0,06.
  - Jogador de linha com mais de 60 minutos e menos de 20 participações (passes, desarmes, interceptações, chutes e dribles) perde 0,4.
  - Acima de 7, a nota se aproxima de 10 sem chegar (7 + 3 × (1 − e^(−(n − 7) ÷ 2,5))). Um hat-trick com jogo bom fica perto de 9,5, e o 10 sobra para atuações absurdas, como 4 gols e 2 assistências num 9 a 0.
- **Resultado:**

  | Medida                             | Partidas reais antes          | Partidas reais depois              | Calibração sintética depois (300 jogos) |
  | ---------------------------------- | ----------------------------- | ---------------------------------- | --------------------------------------- |
  | Chutes por time                    | 16,9                          | 13,2                               | 12,3                                    |
  | Chutes no gol por time             | 6,0                           | 4,6                                | 4,0                                     |
  | Gols por jogo                      | 3,9 (com amistosos desiguais) | 3,0 (com amistosos desiguais)      | 2,48                                    |
  | Nota 10 no time do técnico         | 8,3%                          | 1,4% (só nas goleadas de amistoso) |                                         |
  | Nota 9 ou mais no time do técnico  | 13,4%                         | 4,6%                               |                                         |
  | Média das notas do time do técnico | 7,24                          | 6,67                               |                                         |

  As metas da calibração continuam batendo, e o equilíbrio das táticas segue dentro da faixa. O teste do falso 9 passa a pedir 6% a mais de passes que o centroavante (antes, 12%): com menos chutes ruins, o centroavante também toca mais.

- **O relatório de 10.000 jogos** (docs/CALIBRACAO.md) fica para a próxima rodada do `pnpm calibrar`.
- **Motor 0.91.0.**

## Reservas e fora da lista em grade (pedido do dono, 13/12/2026)

- **Antes:** abaixo do campo, o banco ficava numa fileira de 12 e os nomes longos se encostavam ("Alexander-Arnold" em cima de "Silva").
- **Agora, em grade, como no FC:** 7 colunas alinhadas à esquerda, que ficam no mesmo lugar em todas as fileiras.
  - O título "Reservas (n)" e o "Fora da lista (n)" aparecem em letras de placar e em ouro, com a dica de arrastar à direita.
  - O nome mostrado é o sobrenome, cortado com reticências quando passa de 11 letras (o nome inteiro aparece ao passar o mouse).

## Pré-jogo em abas e a marcação individual no campo (pedido do dono, 13/12/2026)

- **O pré-jogo deixa de ser uma página só e passa a ter quatro abas:** Escalação (padrão), Tática (já aberta, sem o "▼" de antes), Adversário e marcação, e Capitão e bolas paradas.
  - O título, o "Começar o jogo" e o aviso de quem não pode jogar ficam no alto, fora das abas.
- **A marcação individual agora é visual:**
  - Os dois times aparecem frente a frente, cada um na sua metade e nas cores do clube (o seu atacando para a direita, o adversário como o analista acha que ele vai jogar).
  - Clicar num jogador deles mostra quem é, com a posição e o lado ("Lateral direito", "Ponta esquerda", "Centroavante"…), e a força.
  - "Apertar a marcação" põe nele o nosso jogador que joga mais perto, pela distância das vagas no campo de verdade. Também dá para escolher entre os 6 mais próximos, com a marcação de cada um.
  - A marcação escolhida vira uma linha tracejada em ouro entre os dois, e "Tirar" desfaz.
  - A cor do número e da borda das fichas acompanha a camisa: escura nas camisas claras, clara nas escuras.
- **A escolha por listas, da 17o,** sai do relatório do adversário.

## Treino cansa e o coletivo tem dia certo (pedido do dono, 13/12/2026)

O dono assistiu a coletivos sem parar no dia de um jogo, e todo mundo continuava com a condição em 100%.

- **O treino passa a gastar condição** de quem treina com o clube (quem está lesionado, na seleção ou de férias não gasta). É bem menos que um jogo, que tira de 25 a 40 pontos:

  | Treino do dia                           | Gasto (intensidade normal) |
  | --------------------------------------- | -------------------------- |
  | Recuperação                             | 0                          |
  | Rondo                                   | 1                          |
  | Finalização                             | 2                          |
  | Defesa e tático                         | 2,5                        |
  | Jogo reduzido médio                     | 4                          |
  | Físico e jogos reduzidos pequeno/grande | 5                          |
  | Coletivo                                | 6                          |

  A intensidade leve gasta 60% disso, e a forte, 140%. O gasto vem depois da recuperação da noite, então quem já estava cheio termina o dia um pouco abaixo de 100 nos dias de carga, e a semana do automático (recuperação depois do jogo, rondo leve na véspera) chega ao jogo descansada.

- **O coletivo tem dia certo:** "Assistir ao coletivo" só funciona no dia de coletivo do plano (no automático, 3 dias antes do jogo), nunca no dia de jogo e uma vez por dia. Fora disso o botão fica apagado e explica o motivo ao passar o mouse.
- **Motor 0.92.0.**

## Entrosamento que reage e linhas que dizem o valor (pedido do dono, 13/12/2026)

As linhas de entrosamento só mostravam a cor, e todo mundo que já estava no clube tinha o mesmo entrosamento alto, jogando ou não.

- **Passar o mouse numa linha** mostra a dupla, o entrosamento dela e o de cada um ("Gómez e Murilo: 75", com "Gómez 75, Murilo 75" embaixo). A linha fica mais grossa enquanto o mouse está nela.
- **O entrosamento da dupla** deixa de ser a média simples: o do menos entrosado pesa mais (65% contra 35%), então um recém-chegado puxa a linha para baixo. Compatriotas vizinhos ganham 3 pontos.
- **O entrosamento de cada um passa a reagir:**
  - O treino leva até 80. Acima disso, só jogando (os minutos em jogo já davam entrosamento).
  - Quem fica 6 jogos seguidos do time sem entrar para de ganhar no treino e perde 0,15 por dia, até 60. Quem já está abaixo de 60 ainda sobe com o treino até 60.
  - Quem sobe da base (promovido ou chamado por um tempo) chega com 55: conhece o clube, mas nunca jogou com o grupo de cima. Contratado continua chegando com 45.
- **Motor 0.93.0.**

## Canais da comunidade: redes sociais e fórum (pedido do dono, 13/12/2026)

O dono quer contato direto com quem joga, para saber logo dos problemas e corrigir rápido. Fica anotado para a vitrine e a Fase 18, sem antecipar nada agora.

- **Na vitrine (etapa 6):** as redes sociais nascem junto do nome definitivo e da página "em breve". Os perfis usam o nome do jogo, e as capturas da 2.5D alimentam as postagens até o lançamento.
- **Fórum dedicado,** com espaço separado para:
  - relatar problemas (com modelo: versão do jogo, o que aconteceu, o que era esperado e o salvamento anexado);
  - ideias e pedidos;
  - pacotes de dados da comunidade (o editor da 17g);
  - avisos de cada atualização.

  Para começar, ferramentas grátis: um servidor no Discord com canais de fórum e as discussões da página da Steam. Um fórum próprio fica para quando a comunidade crescer.

- **Na 16g (teste fechado):** o formulário de problemas do teste já usa o mesmo modelo do fórum, para o fluxo ser testado antes do lançamento.
- **Na Fase 18:**
  - um botão "Relatar um problema" no jogo, que abre o fórum já com a versão do jogo e do motor preenchidas e salva uma cópia do salvamento para anexar;
  - os links das redes e do fórum no menu e na página da Steam;
  - uma rotina de leitura dos relatos depois de cada atualização, com as correções em versões pequenas.
- **Perfis do jogo, não do dono:** quando chegar a hora, o dono cria as contas (como no repositório fechado e na Vercel), e a sessão pede o login nesse momento.

## Coletivos no motor: 5 contra 5, 8 contra 8 e 11 contra 11 (17m, 13/12/2026)

A etapa planejada em 10/12, já com a regra de 13/12 (o jogo do treino tem dia certo).

- **Como o campo menor entra no motor:** o motor continua no quadro de 105 × 68. Formações, funções, táticas e as medidas da área e do gol ficam iguais, e o campo menor entra como escala (metros de verdade por metro do quadro):
  - quem corre atravessa o quadro mais rápido, na velocidade de verdade;
  - o cansaço, a distância percorrida, a precisão e o tempo do passe contam os metros de verdade;
  - as áreas e o gol encolhem junto com o campo: no 5 contra 5, o gol fica com uns 2,8 m e a área com uns 6 m, perto do futsal.

  Com isso, nada do jogo oficial muda (mesma semente, mesmo resultado), e a partida em 2.5D poderá desenhar campos de tamanhos diferentes com as mesmas posições.

- **Formatos:**

  | Formato      | Campo      | Impedimento | Tempo      | Formação padrão |
  | ------------ | ---------- | ----------- | ---------- | --------------- |
  | 5 contra 5   | 40 × 26 m  | Não         | 2 × 10 min | 1-2-1 (losango) |
  | 8 contra 8   | 70 × 45 m  | Sim         | 2 × 15 min | 2-3-2           |
  | 11 contra 11 | 105 × 68 m | Sim         | 2 × 20 min | a da escalação  |

  As medidas mantêm a proporção do campo inteiro. Também existem o 2-2 (5 contra 5) e o 3-3-1 e o 3-2-2 (8 contra 8). Sem acréscimos: o técnico apita na hora.

- **Calibragem** (times iguais de força 70, 40 jogos por formato): com menos gente, todo mundo que não é atacante sobe junto para atacar, e quem está com a bola arrisca mais o chute (o chute "de longe" do quadro fica a poucos metros de verdade no campo pequeno).

  | Formato      | Gols por jogo | Chutes por time | Acerto de passe |
  | ------------ | ------------- | --------------- | --------------- |
  | 5 contra 5   | uns 2         | uns 12          | 82%             |
  | 8 contra 8   | uns 1,5       | uns 7           | 79%             |
  | 11 contra 11 | uns 0,9       | uns 5           | 78%             |

- **No treino:** os dias de jogo do plano passam a ser jogados no motor, sem precisar assistir:
  - jogo reduzido pequeno e médio: 5 contra 5 (até dois jogos, para caber mais gente);
  - jogo reduzido grande: 8 contra 8;
  - coletivo: 11 contra 11, titulares contra reservas.

  Nos reduzidos, os times saem sorteados pela semente do dia, um goleiro para cada lado e a força equilibrada em cobra ("com colete" e "sem colete"). Lesionados e convocados ficam fora, e nas férias não há jogo.

- **O relatório:** a tela do treino mostra os jogos do dia, com o placar e os dois destaques de cada um (pela nota). Uma notícia do elenco conta o placar e o destaque, e os destaques ganham 2 de moral no dia seguinte.
- **Assistir:** "Assistir ao jogo reduzido" (ou "ao coletivo") mostra o primeiro jogo do dia, o mesmo do relatório, no campo do tamanho certo. As fichas ficam maiores no campo pequeno, e uma legenda diz o campo, o formato e o tempo. Continua valendo uma vez por dia, fora do dia de jogo.
- **Motor 0.94.0** (o jogo oficial não muda; a carreira muda pela moral dos destaques).

## Partida em 2.5D, parte 1: a demo com os dois estilos (14/12/2026)

Primeiro passo da etapa 5 do plano aprovado. O dono escolhe o estilo vendo a demo numa partida de verdade.

- **Onde ver:** na partida ao vivo, o seletor de visão ganhou "2.5D (demo)", ao lado de "Mini-campo" e "Modo clássico". A escolha fica guardada nas preferências.
- **O que a demo mostra:**
  - o campo em perspectiva, com a grama listrada, as linhas, os gols com rede, a luz dos refletores e a torcida nas cores dos dois times em volta;
  - três câmeras: TV (na lateral, seguindo a bola), do alto e atrás do gol (troca de lado quando a bola passa bem do meio);
  - a câmera segue a bola sem tranco e aproxima nos lances de perigo (com placa ou com a bola voando perto do gol);
  - a bola com sombra: a altura sai do tamanho do lance (o motor é 2D). Passe curto vai rasteiro, e lançamento, cruzamento e chute sobem em arco;
  - nos coletivos da 17m, os jogadores ficam maiores no campo pequeno.
- **Os dois estilos, lado a lado** (ou um de cada vez):
  - **Miniaturas:** bonequinhos pintados, com base, pernas, calção na segunda cor da camisa, camisa com luz e o número, e cabeça;
  - **Jogadores de botão:** o disco com a borda, a cor do time no tampo e o número no miolo.
- **Leve:** canvas 2D, sem biblioteca; os dois campos juntos rodam a 60 quadros por segundo.
- **Depois da escolha:** o estilo escolhido vira o padrão, e o "lado a lado" sai. Seguem o guia de estilo e a arte com o ChatGPT ou o Gemini (o pedido de cada peça sai daqui), e depois clima e gramado, entrada em campo e intervalo, replay do gol e as cenas com gente.

## Saída do goleiro com as mãos (pedido do dono, 14/12/2026)

O dono viu muitas vezes o goleiro ir na bola com os pés, perder a dividida e tomar o gol em seguida. No motor, com a bola na área, o goleiro entrava na pressão e na dividida como um zagueiro, com o desarme dele (baixo), e perdia quase sempre.

- **Só sai cara a cara:** o goleiro fica na linha e só vai na bola quando o atacante está na área, a menos de 13 m do gol. Fora disso, quem pressiona são os da linha. Com o goleiro longe (mais de 5 m), o atacante não tem quem driblar e segue com a bola.
- **Sai nos pés com as mãos:**
  - pesam a saída e o reflexo do goleiro (e a especialidade "goleiro de saída") contra o drible, o controle e a frieza do atacante;
  - ganhando, ele agarra a bola e fica com ela;
  - perdendo, fica no chão e o atacante passa por ele; em 6% das vezes que perde, derruba o atacante e é pênalti.
- **Quantas vezes:** uns 4 a 5 lances desses por jogo, com o goleiro ganhando um pouco mais da metade (antes eram uns 17 lances, e ele quase nunca ganhava). Os gols ficaram em 2,4 por jogo nos jogos de teste.
- **Na 2.5D:** o goleiro se jogando, agarrando e caído entra nos sprites das miniaturas (ver a parte 2).
- **Motor 0.95.0.**

## Partida em 2.5D: ficam as miniaturas (decisão do dono, 14/12/2026)

- **Miniaturas:** o dono escolheu as miniaturas. Os jogadores de botão e o "lado a lado" da demo saem.
- **Duas câmeras:** TV e do alto, na distância de agora. A câmera atrás do gol sai.
- **Sprites detalhados, depois:** um jogador genérico, sem rosto, em que só a camisa, o calção e as meias mudam de cor para cada time. As ações:
  - do goleiro: saltando, caindo para os lados, agarrando e saindo nos pés;
  - dos jogadores: correndo, passando, chutando, pulando para cabecear, dando carrinho, dividindo e comemorando.

  Como fazer a arte está em aberto, com o dono (ver o fim desta seção).

- **Pedidos do dono que ficam para decidir (14/12):**
  - deixar o jogo "arcade", mais lento, como no PES e no FIFA, mudando o motor para dar para acompanhar todos os lances;
  - se ficar bom, colocar controles para o jogador assumir o time na partida.

  A análise foi mandada ao dono, e a decisão entra aqui quando ele responder. Até lá, nada muda no motor por causa disso.

## Partida em 2.5D, parte 2: sprites das miniaturas pelo Mixamo (14/12/2026)

O dono aprovou testar o caminho do Mixamo com o Blender. Se não gostar, os sprites passam a ser feitos no ChatGPT ou no Gemini, pedindo tudo de uma vez.

- **De onde vem:** o boneco genérico sem rosto (Y Bot) e o pacote de futebol do Mixamo (54 animações), baixados com a conta do dono. A licença permite usar em jogo vendido, mas não distribuir os arquivos originais: eles ficam em `Downloads\newbras-privado\mixamo\`, fora do repositório. No jogo vão só as imagens renderizadas.
- **Como sai:** o Blender renderiza cada animação nas duas câmeras e em 8 direções (a folha guarda 5, e as outras são o espelho). São 1,5 MB no total. Cada time pinta a folha com a camisa, o calção e as meias. O goleiro ganha uma cor que não confunde com os dois times. O passo a passo está em `ferramentas/sprites/LEIA-ME.md`.
- **Animações desta primeira versão:**
  - jogadores: parado, correndo, passe, chute, domínio, cabeceio, carrinho, queda, caído, levantando e lateral;
  - goleiro: parado, mergulho para os dois lados, agarrando, agarrando no alto, saída, chutão, arremesso e "não alcança".
- **Quem faz o quê na tela (o motor não muda):**
  - quem solta a bola passa, ou chuta se a bola vai longe (o goleiro dá o chutão);
  - quem recebe domina;
  - no chute, quem estava perto da bola chuta, ou cabeceia se a bola vinha alta;
  - o goleiro do gol atacado agarra (bola no corpo), salta (bola alta) ou mergulha para o lado da bola, e o corpo voa junto;
  - quem corre corre virado para onde vai, e quem está parado olha para a bola.
- **A câmera do alto** chegou mais perto (os jogadores ficavam pequenos demais).
- **O que falta:** comemoração (não vem no pacote; baixar à parte), o goleiro caído depois da saída nos pés, o carrinho e a queda ligados às faltas e desarmes, e o modo de jogar (ver abaixo).
- **Modo de jogar, anotado para conversar no fim (pedido do dono, 14/12):** o modo de assistir fica como está hoje no motor, só com o visual novo. O modo de jogar seria com controle, na velocidade do FIFA e do PES, mais "arcade", com a duração escolhida, mas com números parecidos com os de uma partida real. Fica para depois de terminar o que está planejado, sem mexer no motor agora.

## Partida em 2.5D, parte 3: braços, tamanhos e estádio novo (pedido do dono, 14/12/2026)

- **Braços:** no boneco do Mixamo, a mão chegava quase no joelho. Braço e antebraço ficaram com 84% do comprimento, sem afinar, e a mão chega no quadril.
- **Qualidade dos sprites:** renderizados de novo com mais resolução (144 px por célula, 60 px por metro) e menos ruído (64 amostras, com o redutor de ruído). O jogo guarda a folha também com a metade e um quarto do tamanho e usa a mais perto do tamanho na tela, para não serrilhar ao reduzir.
- **Tamanhos:** jogadores e bola ficam 35% e 60% maiores que o tamanho de verdade, em proporção. No tamanho real, de longe, o jogador sumia e a bola virava um ponto. A bola não diminui; os jogadores é que crescem.
- **Estádio:**
  - arquibancadas em 28 degraus nos quatro lados, com mureta, parede de trás e cobertura;
  - a torcida é gente em miniatura (camisa, cabeça, às vezes os braços para cima ou uma bandeira), com a maioria nas cores do time da casa e, atrás de um dos gols, mais gente do visitante;
  - placas de publicidade em volta do campo, nas cores dos times e do jogo (sem marcas);
  - quatro refletores nos cantos, com brilho.

## Partida em 2.5D, parte 4: sprites do Gemini (decisão do dono, 15/12/2026)

O dono comparou o ChatGPT com o Gemini e ficou com o Gemini. Ele gerou as 7 folhas pedidas (parado, correndo, passe, chute, cabeceio, carrinho e goleiro mergulhando), em 5 direções, com o uniforme em cores chave. Os originais ficam no computador dele, em `Downloads\newbras-ia\gemini\`.

- **Conversão (`ferramentas/sprites/gemini.py`):** recorta cada quadro pelos espaços entre os jogadores e põe todos na mesma escala (o jogador parado vira 1,75 m). Os pés ficam na linha de base, e saltos e mergulhos guardam a altura em relação aos pés do primeiro quadro. A conversão também separa a base e a máscara pelas cores chave, no mesmo formato das folhas do Mixamo. Uma folha só (650 KB) serve aos jogadores, aos goleiros e às duas câmeras.
- **O que a folha não tem usa a ação mais parecida:** domínio e levantar usam "parado"; queda usa o carrinho; o goleiro agarrando no alto usa o cabeceio; a saída e o "não alcança" usam o mergulho; chutão e arremesso usam chute e passe. O mergulho para o outro lado é o espelho: exato de frente e de costas, aproximado de lado.
- **Na partida:** a visão 2.5D ganhou "Jogadores: Gemini / Mixamo", para comparar em movimento. O padrão é o Gemini.
- **Próximo, se o Gemini ficar:** pedir as folhas que faltam no mesmo estilo (goleiro agarrando, no alto e saindo nos pés, domínio, queda, caído e levantando, lateral, comemoração) e a versão da câmera do alto. Depois disso, o Mixamo sai.

## Reposição do goleiro e goleiro com a bola nas mãos (pedido do dono, 15/12/2026)

O dono viu o cruzamento ir direto no goleiro, o goleiro ficar com a bola no pé, e um atacante pegar a bola e fazer o gol. Não era só a falta de animação: no motor, o goleiro com a bola repunha como um jogador de linha. Ele tocava curto para quem estava marcado perto da área, ou com um adversário no caminho; o passe era cortado na área e saía gol. Sem ninguém para receber, ele chegava a sair conduzindo. **15% dos gols** vinham até 15 segundos depois de o goleiro de quem sofreu ter ficado com a bola.

- **Reposição segura:** o goleiro não repõe para quem tem adversário a menos de 7 m perto da área, nem com adversário a menos de 2,5 m da linha do passe.
- **Chutão:** sem ninguém livre, o goleiro dá o chutão para o meio-campo, a uns 45 a 65 m, mais longe com mais reposição. Quem chegar primeiro fica com a bola; no alto, quem cabeceia melhor leva vantagem. O goleiro nunca sai conduzindo.
- **Resultado:** de 15% para uns 3% dos gols (200 jogos de teste). Os gols por jogo caíram de 2,49 para 2,35, e o chute com o pé passou a converter um pouco mais (fator 1,24 para 1,28) para voltar à média de um jogo real. O teste do "efeito pequeno" das especialidades passou a usar 120 jogos (com 40, o acaso dava de 1,2 a 1,9).
- **Na 2.5D:**
  - o goleiro que fica com a bola na área agarra, saltando quando a bola vem de longe (cruzamento);
  - enquanto ele segura, a bola fica nas mãos, na altura do peito, e não no pé.
- **Motor 0.96.0.**

## Câmera do alto com as folhas da TV (15/12/2026)

O dono pediu ao Gemini as folhas da câmera do alto. Pedindo do zero, ou anexando a folha da TV e pedindo outro ângulo, o Gemini devolvia a mesma imagem, sem mudar a câmera.

- **Plano B:** a câmera do alto sai das folhas da TV, na conversão (`ferramentas/sprites/gemini.py`). A figura é encurtada na vertical a partir dos pés: de 21° para 55°, um jogador de 1,75 m parece uns 77% da altura. O alto do corpo fica um pouco mais claro, como quem vê de cima. Na distância dessa câmera, a diferença quase não aparece.
- **As 28 folhas:** a conversão já conhece as 28 folhas pedidas e usa as que estiverem na pasta (pelo número no começo do nome). As que faltam usam a ação mais parecida.

## Sprites: fica só o Gemini (decisão do dono, 15/12/2026)

- **O Mixamo sai:** o dono decidiu ficar com os sprites do Gemini. Saem do repositório as folhas renderizadas do Mixamo, os scripts do Blender e a escolha "Gemini / Mixamo" da partida.
- **Os arquivos do Mixamo** continuam só no computador do dono (`newbras-privado\mixamo\` e uma cópia solta em `Downloads`), e podem ser apagados quando ele quiser.
- **O que ficou da fase do Mixamo:** o jeito de pintar por máscara, a escolha da direção com espelho, a redução sem serrilhado e o animador que decide as ações. Tudo isso continua servindo às folhas do Gemini.

## Partida em 2.5D, parte 5: as 28 folhas do Gemini e os lances animados (16/12/2026)

O dono colocou as 21 folhas que faltavam (08 a 28). Com as 7 primeiras, o jogo agora tem as 28 folhas pedidas, com 620 quadros.

- **Conversão (`ferramentas/sprites/gemini.py`):**
  - aceita o nome do arquivo em maiúscula ou minúscula;
  - tira o fundo branco das folhas que vieram em JPEG (8 das 21) pelas bordas, com a beirada suave;
  - separa linhas e colunas que vieram grudadas, cortando no ponto mais vazio;
  - reduz só o quadro que não cabe na célula, como o jogador deitado, sem mudar a escala dos outros.
- **As ações que antes usavam a mais parecida** (domínio, queda, caído, levantando, lateral, dividida, drible, comemoração, lamento, goleiro agarrando, espalmando e na defesa rasteira) agora têm o quadro próprio.
- **Os lances da partida viram animação:**
  - **Falta:** quem fez entra na dividida (às vezes de carrinho); quem sofreu cai, fica no chão e levanta.
  - **Desarme sem falta:** quem toma a bola de perto faz a dividida (às vezes de carrinho).
  - **Lesão:** o jogador cai e fica mais tempo no chão antes de levantar.
  - **Gol:** quem marcou e os companheiros perto comemoram; o goleiro e os defensores de quem sofreu lamentam.
  - **Defesa:** quando o goleiro ainda não estava no voo, espalma ou faz a defesa rasteira.
  - Ao abrir a 2.5D no meio do jogo, os lances antigos não são repetidos.
- **Próximo:** as cenas fora do lance (entrada em campo em fila, aperto de mão, intervalo, volta e fim de jogo com aplausos), com o árbitro como o mesmo jogador pintado de outra cor.

## Partida em 2.5D, parte 6: cenas de entrada, intervalo e fim de jogo (16/12/2026)

As folhas novas (andar, fila, aperto de mão, aplaudir, comemorar, lamentar) ganharam as cenas fora do lance. Cada cena é uma coreografia fixa (`apps/web/src/partida/cenas25d.ts`), sem sorteio e sem mexer no motor.

- **O túnel** fica no meio da lateral embaixo da câmera de TV, como na transmissão: os times saem de costas para a câmera e se perfilam de frente para ela.
- **Entrada (14,5 s):**
  1. O trio de arbitragem sai na frente; cada time sai em fila, com o goleiro na ponta.
  2. Os times se perfilam ao lado do trio, com a câmera aproximando.
  3. O juiz cumprimenta o primeiro da fila da casa.
  4. Todos aplaudem a torcida.
  5. A tela escurece e clareia no pontapé inicial.
  6. A partida só começa quando a cena acaba ou é pulada.
- **Intervalo:** quando a partida para no intervalo (ou antes da prorrogação), os jogadores e o trio andam para o túnel e o campo esvazia enquanto o técnico faz as mudanças.
- **Volta:** no "Continuar", os times voltam correndo do túnel para as posições do reinício e a tela corta para a bola rolando.
- **Fim de jogo:**
  1. Quem ganhou comemora e quem perdeu lamenta (no empate, todos aplaudem).
  2. Depois todos aplaudem a torcida e saem pelo túnel.
  3. As estatísticas abrem quando a cena acaba; antes, abriam direto.
- **Árbitros:** aparecem só nas cenas, com o mesmo sprite, numa cor que não confunde com os dois times nem com os goleiros. O árbitro durante o jogo fica para depois, se o dono quiser.
- **Controle:**
  - toda cena tem "Pular a cena" (no fim, "Ver as estatísticas"), e "Continuar" ou a barra de espaço também pulam;
  - a opção "Cenas da partida em 2.5D" (ligada por padrão) desliga todas;
  - as cenas não aparecem com "Menos movimento" nem nos coletivos.

## Partida em 2.5D, parte 7: ajustes pedidos pelo dono e testes que vigiam a tela (16/12/2026)

O dono viu as cenas e pediu ajustes. Também perguntou por que os testes não pegaram esses problemas.

- **Por que os testes não pegaram:** eles conferiam o motor e as regras de cada peça, mas não o encontro entre a tela e o resto. Ninguém testava se o placar e a narração esperam a bola, nem a distância entre dois jogadores numa animação. Daqui para frente, **toda correção visual vem com um teste automático da regra** (tempo ou distância), na peça de lógica que a tela usa, e roda no `pnpm check` como os outros.
- **Gol anunciado antes da bola entrar (corrigido):**
  - **Causa:** o motor marca o gol no segundo do chute. A tela segurava o "GOL!" até a bola chegar, mas a narração, o placar, o som e a comemoração na 2.5D liam o motor direto.
  - **Correção:** o controle da partida ao vivo guarda os lances do chute em voo e o placar da tela (`placar`) e só os solta quando a bola chega.
  - **O mesmo vale para o fim do tempo:** o lance do último segundo aparece inteiro antes do aviso do intervalo e do fim de jogo.
  - **Teste novo** ("o gol na tela"): em três partidas, a bola voando nunca muda o placar da tela, e o gol só aparece com a bola dentro do gol.
- **Cumprimento na entrada (corrigido):** o juiz e o primeiro da fila davam a mão a mais de 2 m. Agora os dois dão um passo à frente da fila, se cumprimentam a 0,95 m, de frente um para o outro, e voltam. Um teste confere a distância e o rosto a rosto.
- **Contato nas disputas (melhorado):**
  - **Problema:** no motor, quem desarma ou faz a falta pode estar a até uns 3 m do adversário, e na tela a dividida acontecia no vazio.
  - **Correção:** o corpo de quem entra na bola vai até encostar no adversário durante a ação e volta suave para a posição do motor no fim. Na dividida encosta a 0,75 m; no carrinho, a 0,35 m. Acima de 6 m não puxa.
  - O módulo `contato25d.ts` tem testes para o encostar, para o começo e o fim sem pulo e para o limite.
  - **Limite:** o motor não guarda a disputa corpo a corpo segundo a segundo. O que dá para fazer com o que temos é aproximar os corpos na hora do lance.
- **Rastro da bola na 2.5D (novo):** um traço que afina e some atrás da bola quando ela anda rápido (passe longo, cruzamento, chute), na altura em que ela está. Some quando a bola é reposta ou está nas mãos do goleiro.
- **Anotado para a fase certa (não antecipado):**
  - **Árbitro durante o jogo:** o dono quer ver mais para frente. Dá para fazer com o mesmo sprite do trio das cenas: o juiz acompanha a jogada na diagonal, a uns 15 m da bola, e os assistentes correm na linha do impedimento. Entra no acabamento da 2.5D (16f), se o dono aprovar ao ver.
  - **Escolhas do jeito de jogar no novo jogo (16d):** na criação do jogo, uma etapa com as escolhas que hoje são padrões das Opções, cada uma com exemplo e explicação do que muda. São elas: a visão da partida (miniaturas ou 2.5D, com a câmera), a velocidade e a exibição (jogo inteiro ou lances), as cenas da 2.5D, as especialidades na partida e os sons. Tudo continua mudável depois nas Opções. Cabe na apresentação para jogadores novos da 16d.
  - **Modo história (17i):** as mesmas escolhas aparecem no começo do modo história.

## Partida em 2.5D, parte 8: leva 1 dos ajustes do dono, a tela (16/12/2026)

O dono mandou uma lista grande e ela foi dividida em duas levas. Esta é a primeira, só com a tela (e a regra da troca). A segunda é a do motor: regras, sincronia com a bola, jogador parado esperando a marcação e velocidade visível. Cada correção veio com um teste que vigia o problema.

- **Torcida escorregando da arquibancada (corrigido):**
  - **Causa:** a faixa da torcida era desenhada sem a escala da tela (`devicePixelRatio`). Em tela com escala ou zoom do navegador (125%, 150%, 200%), ela saía do degrau e se afastava conforme a câmera andava. Nos testes com escala 100% o erro não aparecia.
  - **Teste:** com escalas 1; 1,25; 1,5 e 2 e a câmera andando, o pedaço da torcida fica preso no degrau.
- **Bola duplicada no goleiro (corrigido):**
  - Alguns quadros das folhas já trazem a bola desenhada: o goleiro segurando, a saída nos pés, a reposição, o domínio, o drible e a cobrança de lateral.
  - A regra agora é uma bola só (`bolaNoSprite.ts`). Com a bola do jogo perto de quem está nesse quadro, vale a do sprite e a do jogo não é desenhada. Com a bola já longe, o quadro troca por um parecido sem bola.
  - **Teste:** nenhum quadro com bola desenhada aparece junto da bola do jogo.
- **Jogador deslizando (corrigido):**
  - **Causa:** quem andava devagar (até 1 m/s) ficava na pose parada e deslizava.
  - **Correção:** agora tem três faixas: parado, andando (de 0,25 a 2,2 m/s) e correndo. O passo acompanha a velocidade, com cada passada do andar cobrindo uns 1,5 m. A fase da passada anda pelo tempo, para a perna não pular quando a velocidade muda.
  - **Teste:** `movimento25d.ts`.
- **Rastro da bola (refeito):** o traço reto parecia 2D. Agora são algumas bolas fantasmas com volume, cada vez menores e mais transparentes, por onde a bola acabou de passar, mais uma esteira quase invisível. Só aparece com a bola rápida.
- **Entrada em campo (refeita como na vida real):**
  - Os times se perfilam com o trio no meio. Depois a fila do visitante passa à frente da fila parada cumprimentando o trio e cada jogador da casa, e a tela corta para o pontapé inicial.
  - O cumprimento é sempre de frente e de costas para a câmera. De lado, o sprite espelhado dava a mão esquerda, que é o erro das "mãos espelhadas" que o dono viu.
  - Sem o juiz cumprimentando um só jogador e sem ninguém comemorando ou aplaudindo na entrada.
  - **Teste:** todo aperto de mão é de frente, com o par no lugar certo. São mais de 10 cumprimentos, o juiz entre eles.
- **Substituição só com o jogo parado (regra 3, corrigido no motor, versão 0.97.0):**
  - Com a bola rolando, a troca pedida fica esperando e entra na próxima parada: falta, lateral, escanteio, tiro de meta, gol ou pênalti. A jogada não some mais.
  - **Causa do sumiço:** a troca imediata tirava o jogador de campo e, se ele estava com a bola, ela ficava solta.
  - Na tela do time aparece "Fulano entra no lugar de Beltrano na próxima bola parada". As trocas da CPU por cansaço e as táticas seguem a mesma regra. A troca por lesão continua na hora, porque o jogo para pela lesão.
  - **Teste:** pedir a troca não mexe na jogada, e ela entra no segundo em que o jogo para.
  - **Ajuste:** como as trocas da CPU agora esperam a parada, os gols por jogo caíram de 2,20 para 2,195 no teste. O fator do chute de pé subiu de 1,28 para 1,29.

## Partida em 2.5D, parte 9: leva 2 dos ajustes, o motor (primeira parte) (16/12/2026)

Segunda leva da lista do dono, a do motor (versão 0.98.0), com as regras revistas.

**As regras do futebol no motor:**

| Regra                                                                                                                      | Situação                                    |
| -------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| Barreira a 9,15 m; atacante a mais de 1 m da barreira                                                                      | já existia                                  |
| Adversários a 9,15 m na falta e no escanteio, a 2 m no lateral, fora da área no tiro de meta                               | já existia                                  |
| Pênalti (regra 14): goleiro na linha, os outros fora da área, do arco e atrás da marca; cobrado mesmo com o tempo esgotado | já existia                                  |
| Impedimento; segundo amarelo vira vermelho; vermelho direto                                                                | já existia                                  |
| 5 trocas em 3 paradas mais o intervalo; troca só com o jogo parado                                                         | feito na parte 8                            |
| Acréscimo pelas paradas; prorrogação; disputa de pênaltis                                                                  | já existia                                  |
| Recuo de bola (regra 12): o goleiro não pega com a mão o passe de um companheiro                                           | **feito agora**                             |
| Tiro de meta com a bola no chão (antes o goleiro aparecia segurando)                                                       | **feito agora**                             |
| Goleiro com a bola nas mãos no máximo 8 segundos (regra nova: escanteio para o adversário)                                 | **vigiado por teste** (o motor solta antes) |
| Lei da vantagem, bola ao chão depois de parar por lesão, tiro livre indireto, cobrança rápida de falta                     | **falta**, próximas partes da leva 2        |

- **Mãos do goleiro:** o motor sabe quando o goleiro está com a bola nas mãos (`maos` no quadro da tela). Isso só acontece quando ele a pega de um lance do adversário, dentro da área dele. Na 2.5D, ele só agarra e só segura a bola nessa hora. No recuo e no tiro de meta joga com os pés, e o chutão de bate-pronto e o arremesso só saem com a bola nas mãos.
- **Quem domina não fica mais parado esperando a marcação:**
  - **Causa:** depois de dominar, o jogador esperava de 2 a 4 segundos parado ("olhando o jogo") até a ação seguinte, e às vezes o marcador chegava antes.
  - **Correção:** agora, com espaço (ninguém a menos de 7 m), ele avança com a bola no passo. Com o adversário perto, protege a bola, e a disputa continua sendo decidida pelo motor na hora da ação.
  - **Primeira tentativa, desfeita:**
    - deixar o portador fugir de quem chegava fez os gols irem de 2 para 9 por jogo, porque os desarmes do motor contam com o portador no lugar;
    - fazer a decisão sair na hora em que a marcação encostava levou os gols a 3,1 e as faltas a 47 por jogo.
  - **Resultado:** num lote de 60 jogos, 2,20 gols e 23,7 chutes por jogo (antes, 2,05 e 22,2), dentro das metas.
  - **Teste:** dos segundos em que um adversário vem chegando de longe, o portador ficava parado em 98%; agora fica em uns 12% (perto da linha de fundo ou da lateral).
- **Sincronia dos gestos com a bola (2.5D, `sincronia25d.ts`):**
  - Cada animação de toque tem o quadro de contato marcado. O gesto é agendado para esse quadro cair na hora em que a bola sai (chute, passe, cruzamento) ou chega (domínio, agarrar).
  - **No chute:** a bola espera 150 ms no pé enquanto a perna arma (`PREPARO_DO_CHUTE`), e o corpo vai até a bola.
  - **No cruzamento:** quem cruza toca na saída e quem cabeceia toca quando a bola chega nele.
  - **No passe:** quem recebe domina quando a bola chega, e não quando ela sai do outro pé. A tela mede quanto cada quadro do motor está durando para saber a hora.
  - **O goleiro:** decide no momento do chute (antes, só com a bola a 9 m) e se joga para tocar junto com a bola. Era o "goleiro pulando depois do lance".
  - **Teste:** o toque cai na hora da bola, com tempo de sobra ou não.
  - **Ajuste:** o preparo do chute e os lances a mais deixavam a partida por lances na velocidade rápida um pouco acima dos 3 minutos. O ritmo do lance na rápida subiu de 4,5 para 4,8.
- **Teste novo (`regras.test.ts`):** o goleiro não segura mais de 8 segundos e não usa as mãos no recuo nem no tiro de meta, e o portador não fica parado esperando a marcação.
- **Folhas novas do Gemini (29 a 39):** o conversor e o jogo já estão prontos:
  - versões viradas para a esquerda (3 linhas) do aperto de mão, do chute, do passe, do chutão e do arremesso, para o espelho não trocar a mão ou o pé;
  - disputa de ombro, desarmado tropeçando, cabeceio disputado, andar de costas e passo lateral.
    Enquanto não chegam, vale a ação mais parecida.

## Partida em 2.5D, parte 10: as folhas 29 a 39 no jogo (17/12/2026)

As 11 folhas novas do Gemini estão no jogo, e o atlas foi de 620 para 838 quadros.

- **Conversor:**
  - aceita também JPEG (a 39 veio assim);
  - a folha 37 (andar de costas) veio com 5 quadros em vez de 6;
  - o passo lateral ganhou os nomes `passoDir` e `passoEsq`, para não se confundir com a cobrança de lateral (`lateral`).
- **Viradas para a esquerda (29 a 33):** aperto de mão, chute, passe, chutão e arremesso do goleiro. Virado para a esquerda, o jogo usa a versão desenhada desse lado no lugar do espelho, e a mão e o pé são os direitos. Só essas cinco ações têm a versão (`COM_LADO`).
- **Bola desenhada nas folhas novas:** o chutão (bola nos 3 primeiros quadros) e o arremesso (nos 2 primeiros) vieram com a bola, como pedido. Entraram na regra de uma bola só, olhando a versão que a folha desenha de fato. Com a bola longe, o quadro troca por um sem bola, e o teste confere que nenhuma das duas versões fica com bola dupla.
- **Usos novos:**
  - **Andar olhando o lance:** quem está sem a bola e anda devagar (até 3,6 m/s) olhando o lance recua de costas ou anda de lado (`jeitoDeAndar`, com teste). Isso inclui o zagueiro voltando, que não dá mais as costas para a jogada.
  - **Tropeço:** quem perde a bola num desarme tropeça sem cair.
  - **Disputa de ombro:** o marcador que corre colado ao lado de quem conduz entra na disputa de ombro, encostando nele.
  - **Cabeceio disputado:** no cruzamento, o adversário mais perto de quem cabeceia sobe junto, no mesmo tempo da bola.

## DLC de comemorações famosas (pedido do dono, 17/12/2026)

- **O que é:** comemorações de gol famosas para a partida em 2.5D, por exemplo a corrida com salto e giro no ar e o grito que o Cristiano Ronaldo popularizou. São vendidas uma por uma ou em pacotes com algumas.
- **Como se usa:** cada jogador do elenco pode ter a sua. Na ficha do jogador, nas abas pessoais, entra a escolha "Comemoração", com as compradas e as que vêm de graça (as de hoje). No gol dele, a 2.5D mostra a escolhida.
- **Como se faz:** cada comemoração é uma folha nova do Gemini, no mesmo boneco genérico das outras, com as 5 direções e a corrida antes do gesto. A partida já sabe quem marcou e já tem as cenas de comemoração (parte 5).
- **Cuidado com direitos:**
  - Na versão vendida, as comemorações têm nomes genéricos inspirados no gesto, como "Salto com giro", e nunca o nome do jogador nem o grito dele. Alguns jogadores registram como marca o nome ou o grito da comemoração.
  - O gesto em si costuma ser livre, mas isso é conversa para quando a DLC for feita, perto da loja da Steam. A mesma regra vale para todos os nomes do jogo.
- **Quando:** depois do lançamento, junto das outras DLCs; a ordem é decidida depois.

## 17p. Motor em tempo real (decisão do dono, 17/12/2026)

**Decisão:** o dono pediu e aprovou trocar o motor agora, antes da vitrine e do modo história. A partida passa a ser em tempo real, no estilo arcade:

- **10 minutos:** a partida é vista inteira na velocidade de verdade, como na TV ou no videogame. As táticas fazem efeito na hora, e quem dribla, quem corre mais e quem chuta bem de fora da área se destaca de fato.
- **3 e 5 minutos:** a mesma partida, acelerada (3,3 e 2 vezes).
- **Relógio:** mostra os 90 minutos (e os acréscimos) correndo mais rápido que a ação, como no FIFA e no PES.
- **Números (escolha do dono: volume proporcional):**
  - gols, chutes, chutes no gol, escanteios, faltas, cartões e impedimentos ficam nos números de um jogo real;
  - posse e acerto de passe, em porcentagem, também;
  - passes e distância percorrida mostram o que aconteceu na tela, menos que nos 90 minutos de verdade.
- **Por que agora:** a partida é o centro do jogo. Trocar o motor depois do modo história e do tutorial obrigaria a refazer a calibração, a tela e os textos duas vezes. O modo de jogar com controles, anotado para o fim, também nasce deste motor.

**Como o motor muda:**

- **Passo de 0,1 s** (hoje é 1 s): posições contínuas e jogadores com aceleração e velocidade máxima de verdade. A velocidade máxima vem do pique, de uns 7 m/s a 9,6 m/s (hoje vai de 4,2 a 7,5); o arranque vem da aceleração. O trote passa a ser o movimento normal de quem acompanha a jogada, e o pique fica para os momentos decisivos.
- **Bola com física:** velocidade, altura, efeito, quique e atrito, no lugar dos voos de um segundo. A corrida pela bola em profundidade é decidida por quem chega primeiro.
- **Decisões na hora certa:** cada jogador decide quando precisa (ao dominar, sob pressão, quando abre um espaço), não num relógio de segundos.
- **O que continua:**
  - todos os atributos, sub-atributos, especialidades, táticas em camadas, instruções individuais, humor, condição física e entrosamento;
  - todas as regras, mais as que faltam: lei da vantagem, bola ao chão, tiro livre indireto, cobrança rápida e os 8 segundos do goleiro;
  - os coletivos em campo reduzido, a determinação (`Rng`, mesma semente dá o mesmo jogo) e os jogos das outras rodadas no Worker, sem tela.
- **A 2.5D e a 2D** leem o motor dez vezes por segundo. Somem a interpolação de um segundo e os atrasos de gesto que ela causava.
- **Versão:** `ENGINE_VERSION` 1.0.0. Os resultados de cada semente mudam.

**Etapas** (o motor de hoje continua oficial até a etapa 5):

1. **Base física:** passo de 0,1 s, movimento com aceleração, velocidade real pelos atributos e a bola com física.
2. **Decisões contínuas:**
   - todas as ações com a bola: passe curto, longo e em profundidade com corrida, condução, drible, chute, cruzamento e cabeceio;
   - a defesa: desarme, interceptação e goleiro;
   - tudo pelos atributos, especialidades, táticas e instruções.
3. **Bola parada e regras:** tudo o que já existe e as regras que faltam.
4. **Calibração dos 10 minutos** com testes:
   - por jogo, uns 2,6 gols, 24 chutes (8 no gol), 10 escanteios, 24 faltas, 4 cartões e 4 impedimentos;
   - posse e acerto de passe realistas;
   - o time forte vence mais, sem garantia.
5. **Troca:** o motor novo vira o oficial no ao vivo, na 2D, na 2.5D, na simulação de fundo e nos coletivos.
   - Entram as opções de 3, 5 e 10 minutos e as estatísticas proporcionais.
   - O modo por lances é revisto, já que a partida inteira cabe em 10 minutos.
   - Os testes e os números de todo o jogo são revistos.

**O que fica para depois:** as regras que faltavam na leva 2 (parte 9) e a "velocidade visível" entram direto no motor novo e não são feitas no de hoje.

## Partida em 2.5D, parte 11: padrão, carregamento e câmera nos cantos (17/12/2026)

O dono achou três problemas e reforçou como a troca de motor deve ser feita.

- **A 2.5D é a visão padrão:** jogo novo começa nela, com a cena de entrada. Quem trocou para a 2D nas Opções continua na 2D. As escolhas no começo do jogo continuam anotadas para a 16d.
- **Visual antigo aparecendo por alguns segundos (corrigido):**
  - **Causa:** pintar as folhas com as cores dos uniformes é pesado e era feito na própria página. Até acabar, a tela desenhava as miniaturas antigas.
  - **Agora:** a pintura é feita num Worker (`pintura.worker.ts`), sem travar a tela. As imagens começam a carregar já ao abrir a partida, mesmo na 2D. Enquanto os jogadores não ficam prontos, aparece "Preparando os jogadores..." e ninguém é desenhado; a cena de entrada espera para começar.
  - As miniaturas antigas saíram da 2.5D. Navegadores sem `OffscreenCanvas` pintam na própria página, como antes.
- **Escanteio e lateral do lado de baixo cortados (corrigido):**
  - **Câmera de TV:** perto da lateral de baixo (a mais perto da câmera), desce o olhar, abre um pouco e chega mais perto do canto.
  - **Câmera do alto:** acompanha mais a bola nas laterais e nos cantos.
  - **Teste novo:** em três tamanhos de tela, com e sem o zoom do lance, o jogador com a bola aparece inteiro (pés e cabeça) nos quatro cantos, nas laterais e nas linhas de fundo.
- **Rastro mais visível:** seis bolas fantasmas, um pouco mais fortes, e a esteira mais clara. Continua discreto e só com a bola rápida.
- **O sistema atual fica guardado (pedido do dono):** antes da 17p, o estado de agora ganha a etiqueta `antes-17p` no GitHub. O motor novo nasce em pasta separada, e o motor de hoje continua oficial e intacto até a troca (etapa 5). Mesmo depois da troca, ele fica guardado e pode voltar como estava, se o novo não ficar bom.

## Partida em 2.5D, parte 12: o que ainda estava errado (17/12/2026)

O dono viu que duas coisas dadas como resolvidas continuavam erradas, e achou mais duas.

- **Troca antes da bola sair (corrigido, motor 0.99.0):**
  - **Causa:** a troca pedida entrava no mesmo segundo em que o motor marcava a parada. Na tela, esse segundo ainda mostra a bola saindo, então o jogador trocava antes de a bola deixar o campo.
  - **Correção:** agora a troca entra um segundo depois, com o jogo ainda parado e a bola já fora. Se quem saiu era o batedor, ou estava num lugar da jogada ensaiada, quem entrou assume.
  - **Teste:** a troca nunca sai no mesmo segundo da parada.
  - **Efeito:** com essa mudança, a taxa de empates do teste de calibração ficou exatamente no limite de 0,38. O limite passou a aceitar o 0,38; a calibração inteira é refeita na 17p.
- **Jogador parado esperando a marcação (só em parte):**
  - A parte 9 só resolveu o caso em que o jogador tem espaço (ninguém a menos de 7 m). Com o marcador chegando, ele ficava parado esperando, e isso foi dito como resolvido sem estar.
  - **Tentativa de decidir antes de o marcador chegar (a 5 m), desfeita:** os passes por jogo foram de 1.180 para 3.100, as faltas de 28 para 68 e os gols de 2,2 para 2,9. O ritmo inteiro do motor de hoje depende desse tempo de espera de 2 a 4 segundos depois de dominar, com o passo de um segundo.
  - **Correção de verdade:** é o centro da 17p, onde cada jogador decide na hora em que precisa.
  - **Até lá, na 2.5D:** quem está com a bola e tem um adversário a menos de 6 m protege a bola com toques curtos, de costas para ele, em vez de ficar parado.
- **Campo pequeno perto dos jogadores (corrigido):** os jogadores estavam 35% maiores que o tamanho de verdade (pedido de 14/12, quando eles sumiam de longe). Com isso, o campo parecia pequeno e tudo acontecia a poucos passos. Voltaram ao tamanho real; a bola fica só 30% maior, para não virar um ponto.
- **Quem perde comemorando no fim (corrigido):** depois de 4 segundos, os dois times passavam a aplaudir, e a folha de aplaudir parece comemoração. Agora quem perde só lamenta, até sair de campo; quem ganha comemora e depois aplaude a torcida; no empate, todos aplaudem. O teste confere que quem perde nunca comemora nem aplaude.
- **Sistema guardado:** a etiqueta `antes-17p` já existe no GitHub, no estado da parte 11.

## 17p, etapa 1: a física do motor em tempo real (17/12/2026)

O dono reforçou a decisão: a partida em tempo real de 10 minutos, como no FIFA e no PES, com cada jogada acompanhada e os atributos fazendo efeito de verdade.

Sobre os números: no motor novo, o que aumenta é o que se vê, e cada lance passa a depender dos atributos (quem é rápido ganha a corrida, quem dribla bem passa mais vezes). Os números de um jogo de verdade (gols, chutes, faltas) continuam sendo a meta da calibração (etapa 4). Sem isso, o placar ficaria de handebol e a carreira perderia o sentido.

**Feito na etapa 1 (pasta `packages/engine/src/tempo-real`, ainda fora do jogo):**

- **Passo de 0,1 s.**
- **Velocidade máxima pelo pique:** de 6,4 a 9,6 m/s, contra 4,2 a 7,5 no motor de hoje.
- **Aceleração pela aceleração:** de 3 a 6,5 m/s².
- **Ritmos:** parado, andar (1,5 m/s), trote (3,5), correr (6) e pique (o máximo de cada um). O jogador freia para chegar ao ponto sem passar e vira com a aceleração que tem.
- **Bola:** gravidade, resistência do ar, curva pelo efeito, quique que perde força e atrito na grama até parar. Tem a força certa do passe rasteiro (chegar dominável) e a do lançamento (cair no ponto, no tempo pedido).
- **Corridas:** quem chega primeiro à bola, seguindo a trajetória dela no futuro. É o que decide a bola em profundidade, a sobra e o lançamento, e por onde a velocidade de cada um aparece.
- **Testes (11):**
  - velocidade máxima pelo pique;
  - 30 m no tempo de um profissional (de 4 a 5 s), com o rápido ganhando e o que acelera melhor saindo na frente;
  - chegar sem passar do ponto, e a estimativa de tempo batendo com o movimento;
  - passe dominável e bola rolando até parar;
  - lançamento caindo no ponto, efeito curvando e quique diminuindo;
  - o ponta rápido ganha a bola em profundidade do lateral lento, mesmo saindo atrás;
  - bola alta só é alcançada quando desce.

**Próximo (etapa 2):** as decisões contínuas, com e sem a bola. Entra o movimento sem bola que o dono quer ver: laterais subindo para o ataque, pontas abrindo, volantes cobrindo, tudo pela tática.

## 17p, etapa 2 (primeira parte): as disputas pelos atributos dos dois lados (17/12/2026)

**Princípio do dono:** o realismo não pode valer só para atacantes, finalizadores, dribladores e velocistas. Os atributos de zagueiros e volantes também pesam, e cada coisa tem a sua desvantagem:

- velocidade sozinha não basta para conduzir rápido; outros atributos somam;
- a dividida e o jogo de ombro tiram velocidade e são decididos por outros atributos;
- a velocidade pura só se sobressai na bola lançada sem disputa e sem impedimento, como no futebol de verdade;
- a tática equilibra: uma linha alta deixa o velocista que só vive de bola enfiada impedido quase sempre.

**Feito (`packages/engine/src/tempo-real/duelos.ts`, ainda fora do jogo):**

- **Condução:**
  - com a bola, ninguém corre no máximo;
  - quem controla e dribla bem chega a 95% da velocidade dele, e o rápido sem toque fica em 72%;
  - controle, drible, agilidade e equilíbrio decidem; o habilidoso mais lento conduz mais rápido que o velocista sem toque.
- **Ombro a ombro:**
  - força, equilíbrio, pique e agressividade decidem;
  - os dois perdem velocidade no choque, e quem perde perde muito mais;
  - o zagueiro forte ganha do ponta rápido e franzino em mais de 70% das vezes.
- **Desarme e carrinho:**
  - desarme, carrinho, marcação, reação, força e agilidade contra drible, controle, agilidade e equilíbrio;
  - chegar por trás ou atrasado (o atacante já passou) piora a chance e aumenta a falta;
  - o carrinho ganha mais vezes, mas erra feio e faz mais falta;
  - a agressividade aumenta as faltas, e o bom desarme diminui.
- **Drible no um contra um:**
  - drible, agilidade, controle, aceleração e equilíbrio contra marcação, reação, agilidade e desarme;
  - sem vantagem, o marcador leva um pouco, porque driblar é risco;
  - o craque passa pelo marcador comum, mas não pelo de elite.
- **Bola dividida no alto:** impulsão, tempo de bola, força e precisão de cabeça; o zagueiro tem leve vantagem de frente para a bola.
- **Reação para cortar o passe:** quem tem interceptação e reação sai até uns 0,3 s antes.
- **Impedimento (regra 11):** vale na hora do passe, pelo penúltimo defensor, e nunca no próprio campo nem atrás da bola. A linha alta pega o rápido da bola enfiada.
- **Testes (7):** cada regra acima conferida em 2.000 lances com o `Rng`.

**Próximo:** o movimento sem a bola pela tática (laterais subindo, pontas abrindo, volantes cobrindo, linha alta ou baixa) e as decisões de quem está com a bola.

## 17p, etapa 2 (segunda parte): o movimento sem a bola pela tática (17/12/2026)

Feito em `packages/engine/src/tempo-real/forma.ts`, ainda fora do jogo. Cada jogador sai da vaga da formação e usa o que já existe no jogo: as funções (`COMPORTAMENTO`: avanço, largura, chegada, linha, recuo) e as instruções do time (linha, bloco, largura).

- **Atacando:**
  - o time sobe, e os laterais sobem mais (12 m, mais o avanço da função: o ala sobe uns 19 m, o lateral defensivo quase nada);
  - a largura aberta espalha o time; a ponta abre e o ponta invertido fecha para dentro;
  - quem tem chegada entra na área quando a bola está no último terço;
  - o centroavante e os pontas jogam encostados na linha de impedimento deles, sempre em condição. O falso 9 fica atrás dela.
- **Defendendo:**
  - o time fica compacto e desliza para o lado da bola;
  - o bloco baixo recua todo mundo uns 10 m, e o alto adianta uns 12;
  - a linha recuada ou adiantada move a zaga uns 7 a 8 m (essa é a defesa contra o velocista da bola enfiada).
- **Goleiro:** acompanha pouco e fica no meio do gol, puxando para o lado da bola; o goleiro-líbero sai mais.
- **Ritmo:** perto, ajusta andando; um pouco longe, trota; longe, corre. Só dispara no pique na transição, quando o time acabou de ganhar ou perder a bola.
- **Testes (7):** o ala sobe mais que o lateral defensivo; linha e bloco; deslizar para o lado da bola; largura e as pontas; centroavante sempre em condição; goleiro perto do gol; ritmo.

**Próximo:** as decisões de quem está com a bola, e o laço que junta física, disputas e forma numa partida de 10 minutos.

## 17p, etapa 2 (terceira parte): personalidade, cansaço e a leitura da linha (17/12/2026)

O dono pediu três coisas:

- **Impedimento:** o mais rápido não fica sempre impedido. Depende da leitura de jogo de quem sai atrás da linha contra a habilidade dos zagueiros de deixar a linha perigosa.
- **Laterais:** sobem ou ficam conforme a tática do técnico, e subir cansa mais, com prós e contras como na vida real.
- **Personalidade:** cada jogador tem a sua, e não pode ser um jogo engessado, com todos os bonecos repetindo as mesmas coisas.

**Feito (ainda fora do jogo):**

- **Personalidade (`personalidade.ts`):** seis traços de 0 a 1 — ousadia, egoísmo, disciplina, arrisca, inquieto e leitura da linha.
  - 60% de cada traço vêm dos atributos (o driblador tende a ser ousado, o marcador disciplinado) e 40% de um traço só do jogador, fixo pelo id. Dois jogadores com os mesmos números não jogam igual, e cada um joga sempre do mesmo jeito, em toda partida e em todo save.
  - Sem a bola, cada um passeia devagar em volta do lugar da tática, do seu jeito. O inquieto e o pouco disciplinado passeiam mais; o disciplinado quase não sai do lugar. Quem joga na linha de impedimento não passeia para a frente. O desvio vem do tempo e de fases fixas do jogador, sem sorteio.
  - Os traços vão pesar nas decisões com a bola, que é a próxima parte.
- **Cansaço (`cansar`):**
  - a energia vai de 1 a 0 e corre na escala do relógio (10 minutos valem 90);
  - andar quase não gasta, trotar gasta aos poucos e o pique gasta muito;
  - o fôlego diminui o gasto, e a recuperação devolve energia quando o jogador para ou anda;
  - cansado, a velocidade cai até 80% e a aceleração até 75%;
  - o ala que dispara 45 m a cada 30 s termina bem mais cansado que o lateral fixo, e com mais fôlego cansa menos. É o custo de mandar o lateral atacar.
- **Leitura da linha (`arrancada`):**
  - quem lê a linha (visão, posicionamento, reação) sai no tempo certo, fica em condição e ganha metros enquanto a zaga reage;
  - do outro lado, a organização da zaga (marcação, reação e interceptação dos defensores) e a linha adiantada deixam a linha perigosa;
  - o atacante que lê bem fica em condição em mais de 85% das vezes contra uma zaga comum, e o que lê mal cai muito contra uma zaga organizada e adiantada.
- **Testes:** 5 novos. São 30 no motor em tempo real.

## 17p, etapa 2 (última parte): a partida de 10 minutos (17/12/2026)

**Feito (ainda fora do jogo):** `tempo-real/partida.ts` junta a física, as disputas, a forma e a personalidade numa partida inteira. São 600 segundos de jogo em passos de 0,1 s, e o relógio mostra 90 minutos.

- **Com a bola:** quem está com a bola olha o jogo um instante depois de dominar. Quem lê melhor o jogo olha por menos tempo. Depois decide:
  - **chutar:** perto do gol e com ângulo. O egoísta e o bom finalizador arriscam mais. A mira vai num canto, e o erro cresce com a distância, a pressão e a falta de finalização ou chute de longe;
  - **cruzar:** pelos lados no último terço, quando tem gente na área;
  - **passar:** para o pé ou em profundidade. O passe só sai se o companheiro chega com folga antes de qualquer adversário, e quem arrisca aceita folga menor. O passador não procura quem está impedido; quem tem pouca visão às vezes erra. O passe erra pela nota de passe curto ou longo e pela pressão;
  - **driblar:** pressionado, o ousado parte para cima;
  - **conduzir:** a velocidade depende do controle e do drible. Quem conduz foge de quem chega e só dispara com espaço livre.
- **Bola em profundidade:** usa a leitura da linha. Quem lê bem sai no tempo certo e já embalado; quem lê mal fica impedido.
- **Sem a bola:**
  - cada um vai ao seu lugar pela tática;
  - um ou dois pressionam entre quem tem a bola e o gol, conforme a pressão escolhida;
  - na bola solta, vai quem chega primeiro;
  - no passe, vai quem o passe procurou, e quem passou não corre atrás da própria bola.
- **Disputas:** o desarme vem pela instrução de bote e pela agressividade. Pode ser por trás, atrasado ou de carrinho, e termina em falta, em bola roubada ou em bola que sobra. Dominar bola forte depende do controle.
- **Goleiro:**
  - com a bola perto, fecha o ângulo, na linha entre a bola e o gol;
  - bem colocado, cobre mais do gol parado;
  - no chute, reage pelos reflexos e mergulha pela elasticidade;
  - no limite, às vezes não chega;
  - agarra ou espalma, muitas vezes para escanteio.
- **Bloqueio:** o defensor no caminho do chute se joga na frente. A bola sobra ou vai para escanteio.
- **Saídas:** gol (entre as traves e abaixo do travessão), lateral, escanteio, tiro de meta, falta, impedimento e saída de bola. No intervalo os times trocam de lado e recuperam parte da energia.
- **Testes (4):**
  - a partida inteira roda, com todos dentro do campo;
  - é determinística;
  - os dois times têm a bola, passam e chutam;
  - os gols ficam num número de futebol, e o mais forte vence mais.
  - São 34 testes no motor em tempo real.

**Como está hoje** (média de 8 partidas entre times iguais, força 70):

| Item         | Hoje                | Alvo da etapa 4            |
| ------------ | ------------------- | -------------------------- |
| Gols         | 1,5                 | ~2,6                       |
| Chutes       | 12 (6 no gol)       | ~24 (8 no gol)             |
| Passes       | 224, com 71% certos | proporcionais, ~82% certos |
| Faltas       | 9                   | ~24                        |
| Escanteios   | 2                   | ~10                        |
| Impedimentos | 0,8                 | ~4                         |

- Entre times de 85 e 55, o forte vence todas, com quase nenhum chute do fraco. O atributo está pesando demais e vai ser equilibrado na calibração.
- **Ainda não tem:**
  - bola parada de verdade: barreira, cobrança ensaiada, pênalti;
  - vantagem, bola ao chão, tiro indireto, cobrança rápida e os 8 segundos do goleiro;
  - cartões e substituições.
  - Isso é a etapa 3.

**Próximo:** etapa 3, a bola parada e as regras que faltam.

## 17p, etapa 3: bola parada e as regras que faltavam (18/12/2026)

**Feito (ainda fora do jogo),** em `tempo-real/partida.ts`:

- **Quem cobra:** cada reinício tem o seu cobrador:
  - o goleiro, no tiro de meta;
  - o melhor finalizador, no pênalti;
  - o melhor cruzador, no escanteio;
  - o melhor chutador, na falta perto do gol;
  - o mais perto, nos outros.
- **Primeiro toque:**
  - o lateral sai com a mão, por cima, e nunca é do goleiro;
  - tiro de meta, saída e tiro livre indireto começam com um passe;
  - lateral, tiro de meta e escanteio não têm impedimento.
- **Espera da bola parada:** escanteio, barreira e pênalti esperam todos chegarem ao lugar, correndo, por até 12 s. Num escanteio, quem está longe demais para chegar não sobe.
- **Pênalti:**
  - todos ficam fora da área e da meia-lua;
  - o batedor escolhe o canto e às vezes erra o gol;
  - o goleiro escolhe um lado, e quem tem nota alta de pênalti acerta mais;
  - acertando o lado, defende pelos reflexos e pela elasticidade contra a qualidade do batedor;
  - nos testes, converte perto de 8 em 10 contra goleiro fraco e menos contra goleiro bom.
- **Barreira:** de 2 a 5 jogadores, conforme a distância, a 9,15 m e cobrindo o canto do lado da bola. A falta precisa passar por cima dela: quem bate muito perto do gol levanta mais e arrisca mandar por cima. A barreira bloqueia o que passa baixo.
- **Escanteio:**
  - até cinco atacantes bons de cabeça sobem (primeira e segunda trave, marca do pênalti, entrada da área);
  - cada um tem um marcador entre ele e o gol, e um sexto defensor fica na primeira trave;
  - o goleiro fica no gol;
  - a cobrança vai pelo alto (80%) ou curta.
- **Cabeceio:**
  - bola alta com adversário perto, ou dentro de uma das áreas, vai de cabeça, e a disputa no alto é pelos atributos;
  - na área adversária, é cabeceio para o gol;
  - na própria área, o defensor afasta alto e para os lados;
  - no meio, ajeita para um companheiro.
- **Falta:**
  - na área de quem fez a falta, é pênalti;
  - o cartão vem pela gravidade: carrinho, por trás, chegada atrasada;
  - impedir chance clara de gol dá vermelho; dentro da área, tentando jogar a bola, dá amarelo;
  - carrinho violento por trás às vezes dá vermelho direto;
  - dois amarelos viram vermelho.
- **Expulsão:** o expulso sai, e o time fica com um a menos até o fim. Sem goleiro, um defensor vai para o gol; havendo troca e goleiro no banco, sai um jogador de linha para ele entrar.
- **Vantagem:** no campo de ataque, se quem sofreu a falta segue de pé com a bola (pelo equilíbrio), o jogo continua. O cartão fica para a próxima parada.
- **Cobrança rápida:** longe do gol, sem cartão e sem lesão, o time cobra rápido, e o jogador inquieto cobra mais vezes.
- **Lesão e bola ao chão:**
  - às vezes quem sofre a falta se machuca (mais no carrinho e por trás);
  - lesão sem falta faz o juiz parar o jogo: bola ao chão para quem tinha a bola, com os adversários a 4 m, ou para o goleiro, se a bola estava na área dele;
  - o lesionado fica mais lento e cansado.
- **Goleiro:**
  - pega com a mão o que vem do adversário;
  - o recuo e o lateral de um companheiro, ele só pode dominar com o pé;
  - com a bola na mão, anda até a frente da área e repõe em 1 a 3 s, com passe ou chutão;
  - ganhando no fim do jogo, o pouco disciplinado faz cera;
  - passou de 8 segundos, é escanteio para o adversário (a regra nova da IFAB);
  - com a bola na mão, não pode ser desarmado.
- **Substituições:**
  - até 5 por time;
  - o pedido só entra com a bola parada, 1 s depois de parar, nunca com a bola em jogo (o que o dono pediu para o jogo atual vale também aqui);
  - também dá para trocar no intervalo;
  - quem entra pega a vaga e a função de quem sai, e entra pelo meio do campo;
  - o time do computador troca sozinho os lesionados e, do meio do 2º tempo em diante, os cansados.
- **Para testes e treino:** `apitar()` marca um lance na hora (pênalti, falta, escanteio, lateral, tiro livre indireto, tiro de meta, lesão). Vai servir também ao treino de bola parada, se o dono quiser.
- **Testes:** 15 novos. São 49 no motor em tempo real.

**Números** (média de 10 partidas, força 70; a calibração é a etapa 4):

| Item              | Por partida |
| ----------------- | ----------- |
| Gols              | 1,5         |
| Chutes            | 13          |
| Faltas            | 12,5        |
| Amarelos          | 1,9         |
| Vermelhos         | 0,1         |
| Pênaltis          | 0,4         |
| Escanteios        | 1,5         |
| Impedimentos      | 1,1         |
| Vantagens         | 2,8         |
| Cobranças rápidas | 3           |

Escanteios ainda são poucos, e o cansaço gasta pouco: a energia média termina em 0,92. Por isso, por enquanto, a troca automática por cansaço usa um limite de 0,75. As duas coisas entram na etapa 4.

**Próximo:** etapa 4, a calibração (números de futebol, peso dos atributos e cansaço).

## 17p, etapa 4: calibração do motor em tempo real (18/12/2026)

O alvo combinado: em 10 minutos de jogo de verdade, os números decisivos são os de uma partida real. Passes e distância percorrida ficam proporcionais ao tempo.

**Como ficou** (média de 40 partidas entre times de força 70, os dois times somados):

| Item                                    | Antes (etapa 3) | Agora       | Partida real       |
| --------------------------------------- | --------------- | ----------- | ------------------ |
| Gols                                    | 1,5             | 2,2 a 2,6   | ~2,6               |
| Chutes                                  | 13              | 23          | ~24                |
| Chutes no gol                           | 6               | 7,5 a 8     | ~8                 |
| Escanteios                              | 1,5             | 8 a 9       | ~10                |
| Faltas                                  | 12,5            | 21          | ~24                |
| Cartões                                 | 2               | 3           | ~4                 |
| Impedimentos                            | 1,1             | 3           | ~4                 |
| Energia no fim (média / o mais cansado) | 0,92 / 0,85     | 0,56 / 0,42 | cansado, mas de pé |
| Passes certos                           | 70%             | 67 a 73%    | ~82%               |

**O que mudou:**

- **Peso dos atributos (`PESO_DOS_ATRIBUTOS = 0,55`):** no tempo real, o jogador disputa a bola muitas vezes por minuto, e a pequena vantagem de cada disputa se soma. Sem o peso, 75 contra 65 terminava quase sempre 3 a 0, com o pior chutando duas vezes. Agora as notas se aproximam de 50 antes de entrar nas disputas:
  - 75 contra 65: o melhor vence bem mais do que perde, e o pior chuta umas 8 vezes;
  - 85 contra 55: o melhor ganha quase sempre, como no motor de lances (que também dá 30 vitórias em 30).
- **`CALIBRAGEM`:** todos os ajustes ficam num lugar só, cada um com a sua explicação:
  - vontade de chutar e erro de pontaria;
  - puxão e calço a mais nos botes;
  - procura e largada da bola em profundidade;
  - leitura do passador;
  - cruzamento travado e corte na área;
  - erro e folga do passe;
  - abrir o jogo pelos lados;
  - escanteio no bloqueio, na espalmada, no corte de cabeça e no desarme perto da linha;
  - domínio;
  - alcance e defesa do goleiro;
  - desvio do chute;
  - cuidado na área;
  - vermelho na chance clara.
- **Condução:** o puxão para o meio vem do `corta` da função. Estava invertido: o ponta ia para o meio e o ponta invertido ficava aberto. Agora o ponta segue aberto até a linha de fundo.
- **Passe:**
  - a bola em profundidade é procurada de vez em quando, por quem arrisca e tem visão;
  - quem corre sai antes, na hora do passe, e a zaga demora a reagir;
  - o passe rasteiro chega mais forte, e há menos domínio errado;
  - no último terço, abrir o jogo para quem está aberto vale mais, para sair o cruzamento.
- **Escanteios novos, como no futebol:**
  - cruzamento travado por quem está colado;
  - defensor que corta o passe na própria área;
  - corte de cabeça que desvia pela linha de fundo;
  - bola que sobra do desarme perto da linha;
  - chute que resvala em quem estava no caminho;
  - mais espalmadas do goleiro.
- **Goleiro:** a defesa agora é uma disputa entre os reflexos dele e a força do chute mais o quanto ele precisou se esticar. Antes, toda bola ao alcance era defendida.
- **Faltas:**
  - além do bote, o puxão e o calço de quem chega junto;
  - na própria área, o defensor tira o pé mais vezes;
  - a chance clara de gol impedida dá vermelho em 70% das vezes, e o carrinho violento por trás é mais raro.
- **Cansaço:** trotar gasta mais. Quem anda e trota a partida inteira chega ao fim por volta de 0,55; os que mais correm, por volta de 0,4. A troca automática por cansaço segue com o limite de 0,75.
- **Bola parada:** quem vai para o lugar na bola parada trota no fim (antes andava), e a espera considera 5 m/s.

**Testes:**

- novos, em `calibracao.test.ts`:
  - os números das 16 partidas ficam dentro das faixas de futebol;
  - o time melhor vence mais, e o pior ainda chuta;
- no teste do escanteio, a cobrança agora sai de um ataque, com o time no campo adversário.
- São 51 testes no motor em tempo real.

**Ficou para depois (anotado):**

- Passes certos em 67 a 73%, abaixo dos ~82% reais. O que pesa é a interceptação de quem chega na hora. Dá para melhorar quando a partida for vista na tela (etapa 5), ajustando junto com o movimento.
- Pênaltis em 0,1 a 0,3 por jogo (o real é ~0,25), e o jogo pelos lados ainda é pouco: a maior parte das jogadas no último terço é pelo meio.

**Próximo:** etapa 5, a troca. O motor novo passa a ser o oficial ao vivo, no 2D, no 2.5D, nos jogos de fundo e nos coletivos, com as durações de 3, 5 e 10 minutos, e o modo lances é revisto.

## 17p: a qualidade de cada jogador decide, sem nivelar por médias (18/12/2026)

**Pedido do dono:** os números não podem ser puxados para uma média geral. Passes certos, chutes, precisão, faltas e ataques dependem dos jogadores, dos recursos de cada um e da tática do técnico. O time melhor tem que acertar mais passes do que o pior. E o que mais encanta no futebol tem que existir: o jogador diferenciado que, num dia bom, decide o jogo sozinho. Alguns times têm um jogador assim; Real e Barça têm vários.

**O que estava errado:** na etapa 4, o `PESO_DOS_ATRIBUTOS` (0,55) aproximava todas as notas de 50 antes das disputas. Era exatamente o nivelamento por média: tirava a diferença entre o craque e o jogador comum.

**Feito:**

- **Fim do achatamento:** as notas entram inteiras. A calibração agora só acerta o nível de um jogo entre dois times médios e iguais; a diferença entre os jogadores fica toda.
- **Dia do jogador**, igual ao motor de lances:
  - humor (o dia ruim pesa mais do que o dia bom ajuda);
  - o raro dia iluminado (2%, escondido);
  - o dia do time (±6%, escondido), o mando de campo e a moral.
  - Isso multiplica as notas sem aproximá-las de nada. Há também a opção de campo neutro.
- **Confiança do momento** (de -1 a 1, efeito de ±10% no que o jogador tenta):
  - sobe com o drible que dá certo, o gol, o chute no gol e o desarme;
  - desce com a bola perdida, o passe cortado e o chute torto;
  - volta devagar para zero, com meia-vida de uns 4 minutos de jogo.
  - É o jogador que "entra no jogo" e passa a fazer tudo dar certo.
- **O time procura o craque:** no ataque, o passe para quem desequilibra (finalização, drible, controle e visão, mais a confiança do momento) vale mais. O craque pede a bola.
- **Passe pela qualidade de quem passa:**
  - quem passa bem passa firme: a bola chega mais forte e dá menos tempo ao corte;
  - quem lê mal o jogo às vezes acha o passe livre e não está;
  - a pressão atrapalha mais quem passa pior;
  - no corte de um passe do adversário, cada um só sai depois de reagir, e quem tem reação e interceptação boas sai antes.
- **Cruzamentos à parte dos passes,** como nas estatísticas de verdade. Antes, os cruzamentos de quem atacava mais derrubavam os passes certos do time melhor.
- **Bote** a 1,6 m (antes 1,3 m).

**Resultado** (médias; a diferença entre os times vem dos jogadores):

| Jogo                                       | Passes certos  | Gols      | Chutes                                                               |
| ------------------------------------------ | -------------- | --------- | -------------------------------------------------------------------- |
| 70 contra 70                               | 72%            | 2,3       | 26                                                                   |
| 75 contra 65                               | 75% contra 71% | 3,3 a 0,5 | 21 a 6                                                               |
| 85 contra 55                               | 75% contra 66% | 5,9 a 0,2 | 32 a 2 (como o motor de lances, que dá 5,4 a 0)                      |
| Time 70 com um atacante 93, contra time 70 | —              | 2,7 a 0,9 | o craque faz um terço dos gols ou mais, e o time dele vence 11 de 16 |

Entre times iguais (70 contra 70), o resto fica nos números de futebol: 9 a 10 chutes no gol, 8 escanteios, 20 faltas, 4 cartões e 3 impedimentos. Os vermelhos estão um pouco altos e a chance clara de gol impedida agora dá vermelho em 45% das vezes.

**Testes (4 novos, em `desequilibrio.test.ts`):**

- o time melhor acerta mais passes;
- o craque faz o time dele vencer mais e marca pelo menos um quarto dos gols;
- no dia ótimo as notas sobem e no péssimo caem;
- a confiança sobe e fica entre -1 e 1.

O teste de calibração vale só para o jogo entre times médios e iguais. São 55 testes no motor em tempo real.

**Próximo:** etapa 5, a troca.

## 17p, etapa 5 (primeira parte): a partida oficial do motor novo (18/12/2026)

A troca (etapa 5) ficou dividida em partes, porque a partida de hoje faz muito mais do que jogar:

- relógio com acréscimos, prorrogação e pênaltis;
- trocas, tática, formação e funções durante o jogo;
- planos B e C com gatilhos e o grito do técnico;
- o técnico da CPU;
- notas, estatísticas, mapas e quadros;
- a previsão usada pelo modo por lances.

**As partes da troca:**

1. **A partida oficial do motor novo** (esta parte): por fora, as mesmas perguntas e ordens do motor de hoje; por dentro, a partida de 10 minutos. O jogo ainda não usa.
2. **A tela:** ao vivo, 2D e 2.5D lendo o motor novo dez vezes por segundo; as durações de 3, 5 e 10 minutos; o modo por lances revisto; `ENGINE_VERSION` 1.0.0.
3. **Coletivos** no motor novo (campo reduzido).
4. **Os testes e os números de todo o jogo** revistos. O motor de lances fica guardado para voltar, se for preciso.

**Feito nesta parte** (`tempo-real/oficial.ts`, classe `PartidaTR`):

- **Relógio:**
  - `avancar(n)` anda n segundos do relógio de 90 minutos, que corre 9 vezes mais rápido que a ação;
  - **acréscimos** como no motor de hoje (gols, trocas, cartões e lesões do período): a placa sobe aos 45 e aos 90, e o juiz não apita no meio de um ataque perigoso nem com pênalti, escanteio ou falta perto da área armados;
  - **prorrogação** de 2 × 15 minutos (100 s de jogo cada) e **disputa de pênaltis**, com os cobradores do técnico abrindo a fila. O placar agregado do jogo de volta conta.
- **Lances no formato do jogo:**
  - o chute vira lance quando termina: gol, gol contra, para fora, na trave, defesa, bloqueio ou pênalti perdido. Cada um leva quem chutou, de onde, a chance de gol (xG) e onde a bola terminou;
  - a **trave e o travessão** agora existem: a bola bate e volta;
  - a falta leva quem sofreu e o lugar;
  - a troca leva quem sai e quem entra.
- **Números de cada jogador:**
  - gols, gols contra, assistências, chutes, passes (certos e decisivos), dribles, desarmes, interceptações, faltas (feitas e sofridas), defesas, gols sofridos, cartões, distância, minutos e condição no fim;
  - a **nota** usa a mesma conta do motor de hoje, agora num arquivo só (`partida/notas.ts`), usado pelos dois motores.
- **Números do time:** os de antes, mais xG, dribles tentados e certos, interceptações, defesas, substituições, altura média da linha e bolas roubadas no ataque.
- **Durante o jogo:**
  - substituições (pedidas, esperando, reservas, trocas que restam);
  - tática e instruções;
  - formação, troca de vaga e função (a função muda o comportamento na hora e o goleiro segue a vaga);
  - planos B e C com gatilhos;
  - o grito do técnico (mesmos efeitos, vale 10 minutos);
  - decidir na hora e entregar para a CPU.
- **O técnico da CPU** lê placar e minuto como no motor de hoje: perdendo no fim vai para cima, ganhando segura, levando goleada recua. Cada mudança vira lance de mudança tática.
- **Previsão, quadros e mapas:**
  - a previsão é uma cópia que avança sozinha e mostra exatamente o mesmo futuro;
  - os quadros são gravados a cada segundo do relógio, com a altura da bola;
  - também ficam os mapas de calor e de passes.
- **Cobradores do técnico** (pênalti, falta e escanteio) também valem no motor novo.

**Calibração refeita:**

- com a trave, os acréscimos e o rebote depois da espalmada (antes, o goleiro continuava "no chute" depois de espalmar), a defesa do goleiro ficou mais forte e a vontade de chutar, menor;
- entre times de 70: gols 2,3 a 2,4, chutes 25, escanteios 9, faltas 19 a 22, impedimentos 4.

**Ainda não entra no motor novo (anotado para as próximas partes):**

- instruções individuais: são guardadas, mas ainda não mudam o jogo;
- marcação individual do pré-jogo;
- especialidades nos lances;
- leitura do adversário pelo técnico da CPU com perfil;
- coletivo em campo reduzido.

**Testes:** 10 novos (`oficial.test.ts`), cobrindo o jogo inteiro, o relógio, os chutes, os pênaltis e a prorrogação, as trocas, a formação, o grito, os planos, a previsão e os mapas. São 65 no motor em tempo real; o motor de hoje continua com os testes dele passando.

## 17p, etapa 5: o que faltava no motor novo antes da tela (18/12/2026)

Antes de o motor novo virar o oficial, ele precisava fazer tudo o que o motor de hoje já faz.

- **Instruções individuais** (as mesmas, até 3 por jogador; dá para mudar durante o jogo):
  - posição (aberto ou por dentro), avanço (mais atrás ou pisando na área), drible, passe e bote mudam o comportamento da função (`tempo-real/individuais.ts`);
  - pressão: quem pressiona mais sai antes na pressão e quem segura a posição sai depois;
  - chute de fora: "mais" arrisca de longe e "menos" quase não chuta, mandando até sobre a especialidade;
  - passe: o arriscado aceita menos folga e procura mais a bola em profundidade; o seguro, o contrário;
  - bote: o duro dá mais botes e faz mais falta; o cuidadoso, o contrário;
  - sem voltar para marcar: o jogador fica na frente esperando o contra-ataque;
  - quem entra numa troca já vem com as instruções dele.
- **Marcação individual do pré-jogo:** quando o time defende, o marcador segue o alvo, entre ele e o nosso gol. Nos testes, fica a menos de 60% da distância que ficaria sem a marcação.
- **Especialidades** (as 31, com a mesma regra de nível e anulação do motor de hoje: +3% por nível no valor usado no lance, +10% por nível na vontade de fazer a jogada):
  - **chute:** matador (na área), chute colocado (16 a 25 m), bomba (de fora, também mais forte), finalização de primeira (logo depois de receber), cabeceador, cobrador de falta, pênalti frio (no jogo e na disputa);
  - **passe e cruzamento:** enfiada (passa melhor e procura mais a bola em profundidade), lançador (passe longo), tabela (passe sob pressão), cruzamento preciso, batedor de escanteio, goleiro armador (reposição);
  - **com a bola:** drible (no duelo e na vontade), domínio, protege a bola, trombador, condução (velocidade com a bola);
  - **físicas:** explosão (arranque), velocista (velocidade máxima), incansável (cansa menos e se recupera mais);
  - **defesa:** desarmador e carrinho preciso (acertam mais e fazem menos falta), marcação implacável (no drible), dono da área (pelo alto), interceptação (reage antes ao passe), bloqueio;
  - **goleiro:** paredão (defesa), mãos seguras (encaixe), goleiro de saída (alcance), pegador de pênalti.
  - Como no motor de hoje, os lances decisivos (gol, trave, defesa, bloqueio, pênalti perdido) mostram a especialidade que pesou.
- **O técnico da CPU,** igual ao motor de hoje:
  - com perfil, lê o adversário antes do jogo e monta a tática;
  - durante o jogo, decide a postura (de -2 a +2) pelo placar, pelo minuto, pela diferença de força e por estar com um a menos;
  - muda estilo, marcação e formação, rearrumando o time nas vagas novas pela mesma conta da escalação automática;
  - faz troca tática: atacante para buscar o gol, defensor para segurar;
  - a cada 15 minutos, o técnico flexível lê as estatísticas: fecha as pontas, recua o bloco ou aperta a marcação.

**Números entre times de 70 depois disso:** 2,4 gols, 27 chutes, 10 escanteios, 20 faltas, 3 cartões, 3 impedimentos e 73% de passes certos.

**Testes:** 8 novos (`comando.test.ts`):

- instruções no comportamento;
- drible mais e menos;
- chute de fora mais e menos;
- mudar a instrução no jogo, com o limite de 3;
- marcação individual;
- anulação de especialidade;
- especialidade nos lances;
- técnico da CPU.

São 73 no motor em tempo real.

**Próximo:** a parte 2, a tela (o motor novo vira o oficial).

## 17p, etapa 5 (parte 2): o motor novo vira o oficial na tela (18/12/2026)

A partida ao vivo agora roda no motor em tempo real (`ENGINE_VERSION` 1.0.0), no mini-campo, na 2.5D e no modo clássico.

- **Velocidades:**
  - lenta mostra a ação no tempo real (9 segundos do relógio por segundo, os 90 minutos em 10);
  - normal acelera 2 vezes (5 minutos);
  - rápida acelera 3,3 vezes (3 minutos).
  - O relógio não desacelera mais perto do gol: a partida já acontece em tempo real.
- **Por lances:** os lances passam no tempo real da ação e o tempo morto acelera para caber nos 3 ou 5 minutos, com a mesma conta de antes. Na lenta é o mesmo que o jogo inteiro.
- **A bola voa nos quadros do motor,** com a altura de verdade: passe pelo alto, cruzamento, chute. O voo que a tela desenhava por cima, para o motor por lances, sai. Gol, placar e narração aparecem quando a bola entra de verdade.
- **O jogo é contínuo:** só as placas seguram a tela (gol, cartão, troca, lesão, acréscimo). Defesa e chute para fora não congelam mais o jogo.
- **Lesão muscular:** o cansaço e o risco de lesão do jogador (posição, idade, físico, fragilidade e recaída) agora pesam também no motor novo, como no antigo. A pancada da falta pesa pela raiz do risco. No time do técnico, a lesão para o jogo para ele decidir.
- **O motor antigo fica guardado:** em Opções, "Motor da partida" deixa voltar ao antigo, por lances, para comparar. O padrão é o novo.

**Testes:** 5 novos na tela (`aoVivo.test.ts`). Eles conferem:

- a duração de 3, 5 e 10 minutos com a parada no intervalo;
- que por lances cabe nos 3 e nos 5 minutos;
- o placar da tela batendo com os gols, sem voo desenhado, e assistir dando o mesmo jogo que pular;
- a bola com altura nos quadros;
- a lesão no time do técnico parando o jogo.

Os testes do motor antigo continuam valendo para ele.

**Ainda nas próximas partes:**

- coletivos em campo reduzido (parte 3);
- os testes e os números de todo o jogo (parte 4);
- na 2.5D, o gesto do chute casado com a saída da bola: no motor antigo vinha do voo desenhado; no novo vai ser ajustado vendo a partida.

## 17p, etapa 5 (parte 3): coletivos em campo reduzido no motor novo (18/12/2026)

Os coletivos e jogos reduzidos do treino (5 contra 5, 8 contra 8, 11 contra 11) agora rodam no motor em tempo real (`ENGINE_VERSION` 1.0.1), o mesmo da partida oficial. A simulação do dia e o jogo assistido ao vivo dão o mesmo resultado.

- **Campo menor de verdade:** o motor continua no quadro de 105 × 68, e a física é convertida para os metros reais do formato. No 5 contra 5 (40 × 26), cada metro do quadro vale uns 0,38 metro:
  - a corrida, a aceleração, o cansaço e o atrito da bola contam em metros reais;
  - a força do passe e do chute, o alcance do bote, do domínio, da disputa pelo alto e do goleiro também;
  - a distância percorrida de cada jogador sai em metros reais (no 5 contra 5 cada um corre menos que no campo inteiro).
- **Tempo do formato:** 10 minutos por tempo no 5 contra 5, 15 no 8 contra 8, 20 no 11 contra 11. Sem acréscimo: o técnico apita na hora.
- **Impedimento:** só onde o formato tem (no 5 contra 5 não há).
- **Times de 5 e 8:** o motor passou a contar os jogadores de cada time pelo tamanho da escalação, e não mais por 11.

**Testes:** 4 novos (`tempo-real/formatos.test.ts`). Eles conferem:

- a proporção das medidas;
- o tempo de cada formato, com o número certo de jogadores e sem acréscimo;
- 5 contra 5 sem impedimento e com mais gols por minuto que o campo inteiro (entre 1 e 4 gols a cada 20 minutos);
- menos metros corridos no campo pequeno.

O teste dos dias de treino no banco agora compara com o motor novo.

**Ainda nas próximas partes:**

- os testes e os números de todo o jogo (parte 4);
- na 2.5D, o gesto do chute casado com a saída da bola.

## Bugs visuais da partida e o goleiro com a bola nas mãos (19/12/2026)

O dono viu o jogador caído deslizando pela grama e crescendo antes de levantar, chutes que paravam nas mãos do goleiro e logo depois viravam gol, e outros defeitos. Cada um ganhou um teste que pega o defeito e passa com a correção (motor 1.0.2).

- **Gol depois da bola nas mãos do goleiro (motor):** com o goleiro segurando a bola, o atacante que pressionava ficava a 1 m dele e roubava a reposição na hora.
  - Agora ninguém pressiona o goleiro com a bola nas mãos, e o adversário se afasta 6 m.
  - Antes, em 98% do tempo com a bola nas mãos havia um adversário a menos de 4 m; agora, menos de 3%.
  - Esse roubo dava quase metade dos gols. Sem ele, a defesa do goleiro foi recalibrada (`CALIBRAGEM.defesa` de 2,5 para 1,6), e a média voltou a uns 2,5 gols por jogo. Os reflexos e a colocação de cada goleiro continuam decidindo.
  - Teste: `tempo-real/goleiro.test.ts`.
- **Gol depois da bola nas mãos do goleiro (tela):** alguns quadros do goleiro já trazem a bola desenhada. Com a bola do jogo a menos de 2,6 m, a tela escondia a bola de verdade e mostrava a do desenho, mesmo com ela solta. No rebote, a bola aparecia nas mãos dele enquanto o atacante marcava. Agora a bola do desenho só vale para quem está com a bola. Teste: `bolaNoSprite.test.ts`.
- **O jogador crescia no chão:** o Gemini desenhou a folha do caído e o começo da do levantar uns 35% maiores que a queda.
  - O conversor (`ferramentas/sprites/gemini.py`) corrige esses quadros e encolhe a linha inteira quando um quadro deitado não cabe na célula (antes encolhia só aquele quadro).
  - O conversor também mede cada quadro, e o teste `folhas25d.test.ts` confere o tamanho da cabeça da queda ao levantar (antes saltava 22% de um quadro para o outro).
  - Nas folhas sem transparência, o branco fechado entre braços e pernas virava um buraco branco no jogador; agora vira fundo, e ficam o brilho da cabeça e os gomos da bola.
- **O caído deslizava pela grama:** o motor seguia levando o jogador para a cobrança enquanto a tela o mostrava deitado.
  - Na tela, quem cai fica no ponto da queda até levantar e depois volta correndo até onde o motor está (`chao25d.ts`, com teste).
  - No motor, quem sofre a falta fica 2 s no chão.
  - Na vantagem, quem sofreu a falta só tropeça, porque segue com a bola (o lance de falta vem marcado com `vantagem`).
  - Quem está no chão e recebe a bola para cobrar levanta logo.
- **Teletransporte nas cobranças:** o cobrador aparecia na bola de uma vez e os adversários eram empurrados para os 9,15 m, e na tela todos deslizavam pelo campo.
  - Agora o cobrador vai correndo até a bola (até 20 m) e os adversários saem andando.
  - Mais longe que isso, o cobrador ainda é posto na bola, porque o tempo morto não pode gastar o relógio (cada segundo de jogo vale nove no relógio). Na tela, ele aparece no lugar novo surgindo aos poucos, sem atravessar o campo. O mesmo vale para a volta ao meio depois do gol.
  - Teste: `tempo-real/saltos.test.ts`. Numa partida inteira, nenhum jogador anda mais que uma corrida entre dois passos do motor, fora os saltos permitidos (antes eram 113 em três partidas).
- **A cunha preta nos cantos do estádio:** não havia arquibancada nos cantos, entre a do fundo e as de trás dos gols. Agora os cantos têm arquibancada em diagonal.

**Ainda para ver:**

- na queda de frente e de costas, o último quadro da folha da queda está deitado de lado e o caído não, e a troca de pose aparece (é o desenho do Gemini);
- o gesto do chute casado com a saída da bola na 2.5D.

## 17p, etapa 5 (parte 4): os números de todo o jogo com o motor novo (19/12/2026)

Medição dos dois motores lado a lado (360 jogos de cada: times iguais, favorito com 10 de força a mais em casa e fora) e correção do que estava fora (motor 1.1.0).

- **Estatísticas proporcionais:**
  - passes, dribles, desarmes, cruzamentos e distância saíam como de 10 minutos: 181 passes por jogo e 1,5 km por jogador;
  - agora a partida mostra os números de um jogo de 90 minutos: uns 950 passes, 31 desarmes, 20 dribles, 37 cruzamentos e 10,3 km por jogador de linha (`PROPORCIONAL` em `tempo-real/oficial.ts`);
  - chutes, gols, escanteios, faltas, cartões, impedimentos, defesas e interceptações já estavam nos números de verdade e não mudam;
  - o motor e o técnico da CPU continuam usando os números de dentro.
- **Notas:** os pesos da nota eram do motor de lances, que contava 13 interceptações por zagueiro.
  - No motor novo, a média caía para 5,9, com zagueiros e laterais em 5,4.
  - Agora cada motor tem os seus pesos (`PESOS_DE_LANCES` e `PESOS_TEMPO_REAL` em `partida/notas.ts`). No motor novo, interceptar e desarmar valem mais, o passe errado e o chutão do goleiro pesam menos, e zagueiro e lateral ganham pelo trabalho que o jogo não conta (cortes, coberturas, bola aérea).
  - Resultado: média 6,4, todas as posições entre 5,8 e 6,7, melhor nota do jogo em média 8,2, hat-trick vale 9.
- **Empates demais:** entre times iguais eram 39% (no futebol de verdade, uns 26%).
  - A causa era o técnico da CPU. Ganhando, ele recuava o time inteiro aos 80 minutos; perdendo, pressionava desde os 65. O time que saía atrás empatava em 55% dos jogos.
  - Agora, ganhando por um, ele segue no próprio estilo e só fecha a partir dos 87 minutos (contra-ataque). Perdendo por um, adianta aos 75 e vai para o tudo ou nada aos 85.
  - Resultado: 28% de empates, e quem sai atrás empata em 37% dos jogos.
- **A defesa:**
  - **A zaga ia parar na linha do gol:** bloco baixo e linha baixa somavam. Agora a linha tem piso (12 m do gol na linha baixa, 14 na normal, 18 na alta) e só desce dele quando a bola chega mais perto.
  - **Marcação na área:** com a bola a menos de 35 m do gol, cada atacante perto da área ganha o defensor livre mais perto, que fica entre ele e o gol. Antes a defesa só guardava a zona e o atacante recebia livre. A marcação individual do técnico vale mais.
  - **Pressão:** a pesada punha um só jogador na bola, como a leve. Agora é leve 1, pesada 2 e muito pesada 3.
  - **Cansaço da tática:** pressionar e defender adiantado gastam mais fôlego, e o bloco baixo e o ritmo lento poupam. Antes a pressão alta terminava o jogo tão inteira quanto o adversário.
  - **Chutão:** pressionado no próprio campo e sem passe seguro, o jogador lança para o companheiro mais adiantado (antes seguia conduzindo até perder a bola).
  - **Bola nas costas da linha alta:** vale mais metros e é procurada mais quando há espaço atrás da zaga.
- **Gols:** com a marcação na área, a defesa do goleiro foi recalibrada (`CALIBRAGEM.defesa` 1,15). Entre times iguais, o motor dá 2,5 gols, 50% de vitórias do mandante e 28% de empates. O favorito vence 84% em casa e 66% fora.
- **Simulação rápida dos jogos do mundo:** foi recalibrada contra o motor novo (`competicoes/rapida.ts`): 2,4 gols, 49% do mandante e 27% de empates entre iguais, favorito em casa 83%.
- **Testes do resto do jogo:** os testes da carreira, dos prêmios, das seleções e das competições de base agora jogam a partida do técnico no motor novo.

**Testes:** `numeros.test.ts` (estatísticas proporcionais, notas por posição, empates, cansaço da pressão e simulação rápida) e o piso da linha em `forma.test.ts`.

**O que fica para a próxima parte, o equilíbrio dos estilos no motor novo:** sem técnico mexendo, entre times iguais, ainda há desequilíbrio. "Pressão alta" e "Ataque total" fazem uns 60% dos pontos contra o "Equilibrado"; "Segurar", "Retranca" e "Contra-ataque" fazem de 25 a 35%. O time que pressiona alto rouba muitas bolas no campo do adversário, e o recuado cede chances demais. No motor de lances, cada estilo tinha um confronto bom e um ruim (`docs/EQUILIBRIO.md`). A ferramenta do equilíbrio continua no motor de lances até lá.

## 17p, etapa 5 (parte 5): as instruções de equipe no motor novo e o equilíbrio dos estilos (19/12/2026)

**O que se descobriu:** no motor em tempo real, só 6 das 14 instruções de equipe faziam efeito (linha, bloco, pressão, largura, bote e um pouco da saída de bola). Ritmo, passe curto ou longo, atacar por, lado preferido, último terço, ao recuperar, ao perder e fechar eram ignorados. O técnico mexia e nada mudava, e os estilos prontos ficavam reduzidos a bloco, linha e pressão. Por isso a pressão alta ganhava de tudo.

**As instruções agora valem**, pelo mesmo perfil tático do motor de lances (`perfilDasInstrucoes` em `partida/tatica.ts`), com o mesmo sentido e a mesma força:

- **passe** (curto ou longo): quanto o passe para a frente vale, a folga exigida, o lançamento e a bola em profundidade, e o acerto do passe curto;
- **ritmo:** o tempo para decidir, a condução, o toque de bola e o acerto (o rápido erra mais);
- **saída de bola:** curta ou direta no próprio terço;
- **atacar por** (laterais ou meio) e **lado preferido:** o passe para lá vale mais, e pelas laterais se cruza mais;
- **último terço:** chutar de fora ou trabalhar até a área;
- **ao recuperar:**
  - contra-ataque: nos 4 s depois de recuperar, o passe é mais vertical, procura mais a profundidade, e meias e atacantes disparam;
  - manter: o passe é mais seguro;
- **ao perder:**
  - contrapressão: mais dois na bola, dos que estavam perto;
  - recompor: um só na bola e o resto volta;
- **fechar:** o meio aperta o time no centro, e as pontas abrem. A trava de chute do bloco baixo e do meio fechado também vale.

**A defesa:**

- **Bola coberta, a linha sobe; descoberta, recua.** Quando o adversário passa da pressão e fica livre do meio dele para a frente, a zaga recua e o bloco alto afrouxa. Antes, a linha alta ficava alta o tempo todo e sufocava o adversário sem risco.
- **Bloco e linha** mudam a altura do time em ±6 m e ±5 m, como no motor de lances (antes −10/+12 e −7/+8).
- **Bloco baixo:** o atacante fica na frente como saída para o contra-ataque.
- **Um bote por vez em quem tem a bola:** os outros da pressão fecham as linhas de passe.
- **A pressão reage ao passe:** no primeiro meio segundo, só quem já estava perto sai na bola.
- **Jogar rápido sob pressão:** com o marcador em cima, quem recebe joga de primeira ou num toque.
- **Cansaço:** o desgaste da tática é o do perfil. Abaixo de 60% de energia, o cansaço tira até 15% da técnica (drible, domínio, desarme, marcação, interceptação).
- **Armadilha do impedimento:** a da linha alta pega menos, e quem sai no tempo certo ganha mais metros.
- **Faltas:** `faltaNoBote` foi para 0,8, compensando o bote único. A distância proporcional foi para 6.

**Os estilos contra o Equilibrado** (60 jogos cada, times iguais, sem técnico mexendo; aproveitamento e chance de gol, xG):

| Estilo         | Antes    | Agora                |
| -------------- | -------- | -------------------- |
| Pressão alta   | 69 a 77% | 64% (xG 1,78 a 0,79) |
| Ataque total   | 61 a 71% | 62% (1,65 a 0,73)    |
| Segurar        | 23 a 28% | 47% (1,07 a 1,53)    |
| Retranca       | 16 a 36% | 39% (1,03 a 1,50)    |
| Contra-ataque  | 22 a 32% | 31% (0,87 a 1,56)    |
| Ligação direta | 41%      | 46%                  |
| Posse          | 43 a 56% | 44%                  |
| Pelas pontas   | 48 a 53% | 41%                  |

**Ainda falta, para a próxima parte:** a pressão alta e o ataque total seguem acima de 60%, e o contra-ataque abaixo de 35%.

- A bola em profundidade quase nunca chega: das 6 por jogo contra a linha alta, só 1,4 chegam ao companheiro. No futebol de verdade, chegam de 30% a 40%.
- O bloco baixo ainda cede chance boa demais (cruzamento e cabeceio, chute de dentro da área).

O alvo é o do motor de lances: nenhum estilo acima de 55%, cada um com um confronto ruim.

**Testes:** `instrucoes.test.ts` confere que cada grupo de instruções muda o jogo:

- o passe longo lança mais;
- pelas laterais se cruza mais;
- chutar de fora chuta mais;
- a contrapressão vai mais no bote;
- fechar, contra-ataque, bola descoberta e atacante na frente no bloco baixo mudam as posições.

Os limites de outros testes foram ajustados ao novo alcance de bloco e linha, à armadilha mais suave e ao goleiro.

## Regra do dono: tudo funcionando antes de medir e ajustar (20/12/2026)

"Antes de tentar fazer qualquer ajuste, deveria fazer tudo funcionar: as habilidades, os atributos, os comandos, as táticas e tudo mais, para depois fazer as medições e ajustes. Se não, no final volta para o mesmo jeito que estava, e assim não temos as coisas que conversamos, como investir em um jogador que desequilibra o jogo, forçando os outros times a contratar também para tentar conter ou bater de frente."

**Como fica:** a etapa 5 da 17p segue nesta ordem (acompanhamento em `docs/AUDITORIA-MOTOR.md`):

1. Parte 6: táticas especiais, bola parada e formação sem a bola.
2. Parte 7: o que falta do jogador (voleio, reposição, notas de cobrança, frieza, função, jogar machucado, bote e pressão completos).
3. Parte 8: um teste para cada sub-atributo e cada especialidade, corrigindo o que não fizer efeito.
4. Depois, decidir com o dono se cabe algum ajuste. O equilíbrio dos estilos medido na parte 5 fica só como referência.

**Complemento do dono (20/12/2026, 00:45):** "Se tivermos tudo funcionando como planejamos, não sei nem se cabe um ajuste, pois já falamos sobre deixar mais arcade, e o ajuste vem para barrar e diminuir coisas que já tínhamos definido que seriam as certas. Vamos resolver isso depois." Assim, o ajuste deixa de ser etapa obrigatória: nada é cortado nem achatado por medição. Se algo parecer exagerado quando tudo estiver funcionando, a decisão é do dono, caso a caso.

## 17p, etapa 5, parte 6: táticas especiais, bola parada e formação sem a bola (20/12/2026)

O motor em tempo real ignorava as três coisas: o técnico escolhia e nada mudava em campo. Agora cada uma faz efeito, com teste que compara o time com e sem a escolha (`tempo-real/especiais.test.ts`).

- **Com a bola:** toque curto (todo mundo mais perto da bola e o passe curto vale mais); bola nas costas (procura a profundidade bem mais); pivô (o atacante mais forte no alto sai da linha para receber de costas, recebe mesmo marcado e segura melhor a bola); laterais por dentro (o lateral vira meia); ultrapassagem (o lateral passa o ponta do lado da bola); inversão (vira o jogo para o outro lado); cruzar cedo (cruza antes de chegar no fundo).
- **Sem a bola:** linha armada (a zaga joga 3 m mais adiantada e sobe junto no lançamento: pega mais gente impedida, mas quem sai no tempo certo tem mais campo); marcar o craque (o melhor marcador cola no mais forte deles); pressão no goleiro (os atacantes sobem até a área dele, dois saem em cima quando ele está com a bola nos pés, e o passe curto dele erra mais); três na frente (os três mais adiantados não voltam); falta tática (para o contra-ataque nascendo, no meio do campo, quase sempre com cartão, no máximo uma a cada 8 minutos); dobra nas pontas (mais um em cima com a bola aberta).
- **A dobra vale para todos:** passar do primeiro marcador com outro na cobertura (até 3 m) exige passar dele também, e o cruzamento com dois colados é travado mais vezes. É o jeito de segurar o craque: pôr dois nele, abrindo espaço em outro lugar (o fator desequilíbrio continua, e o adversário tem uma resposta).
- **Formação sem a bola:** cada vaga casa com a mais perto da outra formação; o time troca de desenho 2 s depois de perder a bola e volta ao seu 3 s depois de recuperar. Cansa 10% a mais.
- **Bola parada:** sobem para a área quantos a tática pede (3 a 6; na falta cruzada, até 4, uns metros mais longe), dois ficam na entrada da área para o rebote e o resto guarda o contra-ataque. Batida curta (um vem buscar perto da bandeira), fechada (cai mais perto do gol, o goleiro chega mais), aberta (foge do goleiro), primeiro e segundo pau (procura quem está lá). A defesa marca individual (um em cada), por zona (seis lugares fixos) ou misto (três individuais e três na zona), e deixa até dois na frente. Falta pelo lado: cruzar arma a área; rolar põe um companheiro perto da bola e toca curto.
- **A cobrança espera a área armada:** escanteio e falta cruzada só saem com quem cabeceia e quem marca no lugar (no máximo 12 s). Como cada segundo de jogo vale nove no relógio, quem está longe demais (o zagueiro do outro lado do campo) não é chamado para a área.

- **Pressão no goleiro, em detalhe:** com a bola com o goleiro deles (ou no tiro de meta), atacantes e meias encaixam nas opções curtas dele, a 2 m de cada receptor; no tiro de meta, fora da área (quem está dentro da área só é pressionado quando a bola rola).
- **Contrapressão reforçada (instrução da parte 5):** nos 3 s depois de perder a bola, quem está perto (até 15 m) encaixa nas opções de passe de quem recuperou, os da pressão saem sem esperar a reação ao passe, o bote vem de mais longe e com mais vontade, e o passe de quem recuperou erra mais. O teste mede o cerco (gente em cima de quem recuperou); a velocidade da recuperação ainda melhora pouco e fica para a parte 8.
- **Correção:** com o goleiro segurando a bola, o adversário a menos de 5 m sai correndo (antes ia andando quando o lugar dele já estava fora do raio, e o goleiro que vinha para a frente o alcançava); quem fica entre o goleiro e a linha de fundo sai para o campo; e a regra vale também com o jogo parado sem cobrança (espera de substituição).
- **Números de referência:** a faixa da nota média por posição no teste de números foi alargada (até 7,25), seguindo a regra do dono de não ajustar agora.

Motor 1.3.0 (o resultado de uma mesma semente mudou).

## 17p, etapa 5, parte 7: o que faltava do jogador no motor em tempo real (20/12/2026)

Mais coisas que o motor de lances já fazia e o motor novo ignorava, agora com teste (`tempo-real/jogador.test.ts`):

- **Voleio:** de primeira numa bola que chegou pelo alto, o chute pesa 55% finalização (ou chute de longe) e 45% voleio.
- **Frieza:** cara a cara (a menos de 14 m do gol, jogo corrido), o frio acerta mais e o nervoso erra mais; na disputa de pênaltis, a frieza pesa além da nota de pênalti.
- **Notas de cobrança:** a falta direta usa a nota de cobrança de falta e o pênalti usa a nota de pênalti (cravadas na ficha ou calculadas como no motor de lances); as duas também escolhem o cobrador quando o técnico não escolheu.
- **Reposição do goleiro:** metade da nota do passe dele, e a saída com as mãos alcança de 45 a 65 m.
- **A função:** o gosto pelo passe ou pela condução muda quando ele toca e quando leva a bola; o cruzamento procura quem é alvo na área (jogo aéreo, função e posicionamento), em vez de um qualquer; o cansaço depende da função.
- **Jogando machucado:** rende 60% na técnica, na marcação e na passada (antes 85% só na passada).
- **Bote e pressão completos:** o bote do time muda as faltas (±25%) e os cartões; o bloco alto põe mais um na pressão com a bola no campo deles e o baixo espera com um só; a pressão muda o quanto o marcador cola (leve, 1,4 m; muito pesada, 1 m).

- **Para o dono decidir depois (sem ajuste agora):** com o bloco baixo esperando no campo (um só na pressão com a bola longe), quem segura o resultado recua mais, e o time que saiu atrás voltou a empatar em uns 55% dos jogos (na parte 4 estava abaixo de 50%). A faixa do teste de números foi alargada até 62%.
- **Testes mais firmes:** o teste da dobra passou a medir o cerco enquanto o ponta está com a bola (os da dobra agora chegam no pique; trotando, o ponta escapava), e o do último terço usa as mesmas sementes nos dois lados. "Chutar mais" também arrisca mais dentro da área. O goleiro: o gol que vem depois de um adversário cortar a reposição longe do goleiro é jogada de verdade, não o bug de 18/12 (o roubo colado no goleiro continua proibido).

Motor 1.4.0.

## 17p, etapa 5, parte 8: cada sub-atributo e cada especialidade fazem efeito (20/12/2026)

Novo `tempo-real/atributos.test.ts`:

- **Tudo é lido:** seis partidas de verdade (com um pênalti e uma falta perto da área de propósito) espiam as notas, as valências e as especialidades de cada jogador; os 38 sub-atributos e as 31 especialidades entram em algum lance (fôlego, recuperação, aceleração, pique, velocista, explosão e incansável entram na montagem do corpo e têm teste próprio).
- **Cada um muda o lance:** com a nota alta (95) contra a baixa (30), o jogador faz melhor exatamente no que ela mede: cada nota de quem ataca e de quem defende no drible, no desarme, no carrinho, na disputa de ombro e na bola dividida no alto; agressividade (mais falta) e desarme (menos falta); reação e interceptação; pique, aceleração e o toque na condução; fôlego e recuperação; finalização, chute de longe e precisão de cabeça (mais no alvo); força do chute e impulsão (bola mais forte); passe curto e longo (mais firme e mais certo); cruzamento, efeito e posicionamento; visão (mais bola em profundidade); no goleiro, colocação, reflexo, elasticidade, saída, pênalti e encaixe.
- **Cada especialidade muda o lance:** as do chute (matador, chute colocado, bomba, de primeira, cabeceador, cobrador de falta), pênalti frio e pegador de pênalti, as do passe (enfiada, lançador, tabela, goleiro armador), cruzamento preciso e batedor de escanteio, interceptação, condução, as das disputas (drible, marcação implacável, protege a bola, trombador, desarmador, carrinho preciso, cabeceador, dono da área), as do corpo (velocista, explosão, incansável) e as do goleiro (goleiro de saída, paredão, mãos seguras).
- **Fator desequilíbrio:** um atacante com todas as notas 25 pontos acima faz o time marcar bem mais (mais de 20% de gols nas mesmas sementes).

O que não fazia efeito e foi corrigido:

- **Saída do goleiro:** não era usada. Agora o goleiro que sai bem fecha o ângulo mais longe do gol e vai mais longe na bola alta.
- **Efeito:** só escolhia o batedor de escanteio. Agora é 30% da nota do cruzamento.
- **Condução no campo livre:** o ponto da condução ficava 4 m à frente e quem arrancava freava para "chegar" a cada passo, sem passar de uns 6 m/s; o pique e a especialidade Condução quase não apareciam. Com o campo livre, o ponto fica 8 m à frente.
- **Cruzar cedo e bola nas costas** ficaram mais fortes (cruza na primeira chance, com quem chega na entrada da área de alvo; procura mais o espaço nas costas), e o gosto da função pelo passe ou pela condução pesa mais.
- Testes de efeito coletivo com mais jogos e as mesmas sementes nos dois lados (menos ruído). A contrapressão segue com efeito pequeno (anotado na auditoria).

Motor 1.5.0.

## Correções pedidas pelo dono: gol na tela, regras das bolas paradas, comandos como preferência e inteligência sem a bola (22/12/2026)

Pedidos do dono (20/12/2026, 21:38 e 21:42):

1. "Aquilo do jogador chutar no goleiro e alguns segundos depois dele parecer ter agarrado, aparecer que foi gol, com a bola sem nem ter passado a linha, continua acontecendo."
2. "Quando os jogadores vão cobrar escanteio, eles têm que ficar fora do campo, isso é regra, assim como lateral. Jogadores ainda não respeitam os tiros de meta e algumas outras coisas."
3. "Quando a gente coloca em trabalhar a bola até chegar na área, não é para literalmente os jogadores irem fazendo um, dois até chegar lá, é para apenas dar preferência em tentar terminar a jogada, mas se tiver espaço ele deve chutar. Os comandos não podem cessar totalmente as habilidades e outras coisas, os jogadores precisam ter inteligência, passar para receber a bola, tentar se desmarcar, assim como os defensores devem tentar impedir isso, e quanto mais atributos eles têm, melhores vão ficando nessas coisas."
4. Estilos: "Eles não precisam ser equilibrados, eles precisam refletir exatamente o que são, pois assim, se um tem vantagem em cima do outro, os técnicos sempre vão precisar ficar mudando durante o jogo para tentar fazer o time funcionar contra a tática do outro time. O que não pode é eles ficarem irreais ou apelões."

**O que foi feito:**

- **Gol na tela:** o gol era de verdade no motor, mas no mesmo passo a bola e todos os jogadores iam para o meio-campo, e na tela a bola nunca passava a linha (parecia gol com a bola na mão do goleiro). Agora a bola entra e morre no fundo da rede (até 1,8 m atrás da linha, entre as traves), o jogo para 2 s de jogo (18 s de relógio) para a comemoração, os jogadores andam de volta, e só então vem a saída.
- **Regras das bolas paradas**, conferidas no instante de cada cobrança (`tempo-real/posicoes-nas-paradas.test.ts`):
  - lateral e escanteio são cobrados de fora do campo (o cobrador do lado de fora da linha, a bola na linha; ela sai da bola, não do pé dele);
  - no tiro de meta, o adversário sai da área (no pique) e a cobrança espera até 6 s;
  - em toda falta, escanteio e lateral, o adversário guarda a distância (9,15 m ou 2 m), inclusive quem tem lugar marcado (barreira, marcação, zona), e sai no pique; a cobrança espera até 4 s (6 s no escanteio) por quem ainda está levantando do lance;
  - pênalti e saída de bola já respeitavam a regra (agora com teste).
- **Tempo parado:** com as regras respeitadas e a comemoração do gol, o tempo de bola parada subiu de uns 21% para uns 30% do jogo (no futebol de verdade, é perto de 40%).
- **Comando é preferência:** "trabalhar até a área" não corta mais o chute de quem já está dentro dela; e com o caminho do gol livre e uma chance boa, o jogador chuta mesmo contra a instrução (quem lê melhor o jogo, visão e frieza, decide melhor). Vale também para o "não chutar de fora" individual.
- **Inteligência sem a bola** (`tempo-real/inteligencia.test.ts`), crescendo com os atributos:
  - **desmarque:** o atacante marcado (adversário a até 4 m) se afasta para o espaço, de 1 a 5 m conforme posicionamento, agilidade e visão, sem passar da linha de impedimento (quem lê a linha para no limite); o pivô não foge do contato;
  - **tabela:** quem toca curto no campo de ataque sai para receber de volta (mais vezes com visão e posicionamento altos, e com a especialidade Tabela);
  - **defesa:** o defensor sem marcação definida acompanha o atacante que entra na sua zona, entre ele e o gol, sem desmontar a linha (no máximo um terço do caminho; o bom marcador vai mais). Medido: com marcação 95, o adversário cria uns 30% menos xG do que com marcação 25 (puxar demais, até 70% do caminho, abria buracos e fazia o contrário).
- **Estilos:** fica registrada a regra do dono: os estilos não são equilibrados entre si, são o que são (fortes contra uns, fracos contra outros), para o técnico precisar mexer durante o jogo; o que não pode é um estilo irreal ou apelão (que vence todos). A medição de "quem ganha de quem" fica para depois das correções.
- **Pênalti:** a cobrança também espera os dois times saírem da área e da meia-lua (quem caiu no lance levanta primeiro).
- **Fator desequilíbrio:** o teste agora mede os gols do craque em 20 jogos (com a velocidade também melhorada); o placar do time tinha ruído demais.
- O gosto da função pelo passe ou pela condução pesa mais (30% da folga do passe).
- Testes que passaram a medir melhor: "chutar mais" contra "trabalhar até a área" com diferença menor (comando é preferência), frieza com efeito maior (de 0,9 a 1,1 na habilidade cara a cara).

Motor 1.6.0.

## Quem ganha de quem entre os estilos (22/12/2026)

Regra do dono: os estilos não são equilibrados de propósito, são o que são; fortes contra uns, fracos contra outros, e nunca apelões. Medição: os nove estilos prontos, todos contra todos, times iguais, 100 jogos por duelo (metade em casa).

**Antes:** pressão alta (66% dos pontos em média) e ataque total (65%) venciam todos os outros. O contra-ataque, que deveria punir quem se adianta, fazia só 23% contra a pressão alta.

**Por que (e o que mudou):**

- **A bola nas costas da zaga não dava em nada.** O atacante chegava na bola, mas o motor transformava quase tudo em disputa de cabeça. Agora ele domina na corrida ou perde para o zagueiro (pique, controle e tempo de bola contra pique, marcação e interceptação).
- **Quem ficava sozinho chutava de 20 a 25 m.** Agora leva a bola até a cara do goleiro (visão e frieza dão mais calma), e a chance vale 1,7 vez a do mesmo lugar com a zaga na frente.
- **Zaga adiantada precisa girar** para correr para trás quando o atacante sai no tempo certo: perde mais tempo quanto mais adiantada e mais lenta de reação.
- **Pressionar cansa de verdade.** Com pouca energia, o bloco alto cai, o homem a mais na pressão não sobe e o cansado não chega no pique. Abaixo de 40% de energia a velocidade cai mais.
- **O bloco baixo defende a área:** os meias descem para a frente dela e o time fecha.
- **O contra-ataque sai mais rápido:** meias e atacantes disparam 14 m (eram 10), procuram mais a bola nas costas, e a linha de impedimento de quem tinha subido falha mais.
- **Cruzamento com espaço sai melhor,** apertado sai pior.

**Depois:** a média dos estilos ficou entre 46% e 55%. Pontos de quem está na linha contra quem está na coluna (margem de uns 5 pontos em cada número):

|                | Equil. | Posse | Pressão | Lig. direta | At. total | Contra | Pontas | Retranca | Segurar | Média |
| -------------- | ------ | ----- | ------- | ----------- | --------- | ------ | ------ | -------- | ------- | ----- |
| Equilibrado    | -      | 47    | 34      | 52          | 49        | 54     | 56     | 54       | 56      | 50    |
| Posse          | 53     | -     | 44      | 54          | 40        | 61     | 57     | 53       | 60      | 53    |
| Pressão alta   | 66     | 55    | -       | 56          | 57        | 40     | 62     | 46       | 58      | 55    |
| Ligação direta | 48     | 46    | 44      | -           | 52        | 49     | 49     | 51       | 52      | 49    |
| Ataque total   | 51     | 60    | 43      | 48          | -         | 57     | 57     | 50       | 65      | 54    |
| Contra-ataque  | 46     | 39    | 60      | 51          | 42        | -      | 44     | 51       | 48      | 48    |
| Pelas pontas   | 44     | 43    | 38      | 51          | 43        | 56     | -      | 50       | 46      | 46    |
| Retranca       | 46     | 47    | 54      | 49          | 50        | 49     | 50     | -        | 48      | 49    |
| Segurar        | 44     | 40    | 42      | 48          | 35        | 52     | 54     | 52       | -       | 46    |

Conferência com sementes novas (240 jogos por duelo): pressão alta 55% contra o equilibrado, 51% contra o contra-ataque e 49% contra a retranca; ataque total 45% contra o contra-ataque. Ou seja, contra-ataque e retranca **seguram** a pressão alta (a tabela exagerou a vitória do contra-ataque).

**Para o dono decidir:** a pressão alta e o ataque total ainda criam mais chances (xG) que os outros; os gols por jogo subiram de 2,7 para 3,2 (a bola nas costas virou arma); "pelas pontas" e "segurar" são os mais fracos.

**Testes:** alguns eram pequenos demais e oscilavam (linha armada, dobra, laterais, marcação); medidos com 120 a 200 jogos, os efeitos existem, e os testes passaram a rodar mais jogos. Correção: os "30% menos xG" com marcação 95 (22/12) eram em parte sorte; com 200 jogos são 16% menos xG e 24% menos gols. Na falta, a cobrança espera até 6 s o adversário na distância.

Motor 1.7.0.

## Vitrine: preparação (23/12/2026)

O kit da vitrine (opções de nome, textos e imagens da página da Steam, roteiro do trailer, repositório e comunidade) está num documento à parte, com o dono. Os nomes candidatos não entram aqui enquanto o repositório for público.

Pontos que o plano de 10/12 não previa:

- **O banco genérico precisa vir antes da página "em breve".** A Steam pede pelo menos 5 capturas de jogo, e hoje o jogo mostra clubes e jogadores reais. Pelo plano, os genéricos só viriam na Fase 18; adiantar depende do dono.
- **Repositório privado:** no plano grátis do GitHub, o Pages sai do ar (o teste passa para a Vercel) e os testes automáticos têm 2.000 minutos por mês. Com uns 25 minutos por rodada, é preciso encurtar a CI antes.
- **Regras da loja:** cápsulas só com arte e nome; texto sem citar outros jogos nem preço; uso de IA declarado; envio com 7 dias úteis de antecedência e página no ar 2 semanas antes do lançamento.

## Nome definitivo, banco genérico e revisão das pendências (23/12/2026)

**Nome (decisão do dono):** **Craque: Histórias de Futebol**. No jogo, o título, a janela e o aplicativo instalado já usam o nome novo. O repositório, os pacotes do código, os ids e as chaves dos salvamentos continuam "newbras", para nada que já existe deixar de abrir.

- **Conferência feita:** nenhum jogo com esse nome na busca da Steam; no INPI, nenhuma marca "Craque" em vigor na classe 9 (jogos e programas); na classe 41 (entretenimento) há dezenas de marcas compostas, de donos diferentes. O pedido de registro deve ser da frase inteira.
- **Em inglês, "Football Stories" sai:** já existe "Football Story" na Steam. O subtítulo em inglês fica em aberto com o dono.
- **Prêmios sem "Craque de Ouro" nem "Craque de Prata":** a Globo tem marcas parecidas. "Bola de Ouro" e "Bola de Prata" viraram "Melhor da temporada" e "Seleção da temporada".

**Banco genérico adiantado da Fase 18 para a vitrine (decisão do dono), banco 0.41.0:**

- **Como funciona:** `packages/banco/src/generico` troca os nomes no fim da montagem. Ids, notas, elencos e fórmulas não mudam. `montarBanco({ nomesReais: true })` devolve o banco real e só serve para os testes da fonte e para o pacote pessoal.
- **Clubes:** a cidade e as cores, na língua do país ("Rio Rubro-Negro", "Milano Rossonero", "Merseyside Red"). Os mais famosos que ficariam iguais têm o nome escolhido à mão. Nos menores entram palavras comuns ("Unión", "Athletic").
- **Jogadores e técnicos:** nomes inventados no costume do país, sem imitar o real (a pesquisa de 25/11 mostrou que trocar letras não resolve).
- **Competições:** dizem o que são e de onde ("Liga Inglesa", "Taça Europa Ouro", "Mundial de Seleções"). Estádios também são genéricos. Países, seleções e cidades continuam reais.
- **Interface:** saíram Fifa, UEFA, Conmebol e as outras siglas, e os exemplos com clubes e jogadores reais.
- **Teste (`generico.test.ts`):** nenhum nome real aparece, os nomes não se repetem, e o pacote pessoal devolve tudo.
- **Pacote pessoal do dono:** já estava em `Downloads/newbras-privado/nomes-reais/`, idêntico ao banco de antes da troca.
- **Continua para a Fase 18:**
  - o pacote vendido não pode levar os nomes reais dentro (hoje a fonte vai junto no arquivo do banco, e os ids trazem os nomes);
  - idade, número, posição e valor de mercado ainda vêm do FotMob: trocar a fonte;
  - o parecer do advogado sobre o conjunto.

**Repositório aberto (decisão do dono):** fica aberto enquanto os testes precisarem dele. O limite é o dia em que a página da Steam for ao ar, porque até lá o jogo inteiro se joga de graça no site.

**Revisão das pendências (pedido do dono).** Foram relidos o plano de 10/12, a auditoria do motor, o cronograma e as anotações de "depois". Quase tudo estava feito ou com fase marcada. Estas sobras estavam sem data e agora formam a **17q, antes da 17i**:

1. Contrapressão com efeito pequeno no motor novo.
2. Teste próprio do que está "parcial" na auditoria: cobradores escolhidos, o resto da personalidade em campo e das instruções individuais.
3. Jogo pelos lados ainda pouco usado no último terço (anotado em 18/12).
4. Na 2.5D: a troca de pose do jogador caído de frente e de costas, e o gesto do chute casado com a saída da bola.
5. O relatório de calibração (`docs/CALIBRACAO.md`) refeito com o motor novo.

A liga profissional da Oceania segue sem fase, por decisão de 10/12: cabe num pacote de dados futuro.

**Para o dono decidir, sem pressa (nada é ajustado antes):** a média de gols subiu de 2,7 para 3,2 por jogo com os estilos novos.

## Gol na tela, nome em inglês e trailer (23/12/2026)

**Gol com a bola antes da linha (queixa do dono em 19/12, ainda acontecia):**

- **O que era:** o motor estava certo, a bola ia ao fundo da rede. Quem errava era a tela: ela parava para mostrar a placa no quadro de **antes** da linha, e o "GOL!" aparecia com a bola no ar, na frente do gol. O teste de 22/12 só olhava o motor, por isso não pegou. Apareceu na gravação do trailer.
- **Como ficou:** a bola termina de cruzar a linha, e só então vêm a narração, o placar e a placa. O jogo corre mais um segundo, até ela morrer na rede com a comemoração começando, e a tela segura a placa. Vale também para o gol no último lance do tempo.
- **Teste novo (`aoVivo.test.ts`):** quatro partidas, nas três velocidades e nas duas exibições, conferindo a cada quadro que o gol nunca aparece com a bola fora do gol e que ela chega à rede.
- O resultado das partidas não muda (motor 1.7.0).

**Nome em inglês aprovado pelo dono:** **Craque: Football Tales**. Entra na página da Steam em inglês e na tradução do jogo (16e).

**Domínio:** o principal é o nome completo, `craquehistoriasdefutebol.com.br`. Um curto (`craquejogo.com.br` ou `craquegame.com`) serve para divulgação e leva ao mesmo site. Os três estavam livres em 23/12; o registro é do dono.

**Trailer (feito com o Gemini, como o dono pediu):**

- 55 segundos, 1920x1080, 30 quadros por segundo, só com nomes genéricos. As cenas do técnico na chuva, da várzea e do estádio e a trilha são do Gemini. Todo o miolo é o jogo de verdade: cinco gols, a entrada dos times e seis telas.
- Fica no computador do dono (`Downloads/newbras-ia/trailer`), junto com a receita da montagem, e não no repositório.
- A versão em inglês espera a tradução do jogo (16e), porque as telas aparecem no vídeo.
- Na página da Steam, o uso de IA nas cenas e na trilha precisa ser declarado.

## Partida viva (23/12/2026)

**Queixa do dono ao ver o trailer:** em todas as cenas o goleiro falhava (defendia de costas, ficava olhando o rebote, soltava a bola no pé do atacante, nem tentava pular), na disputa pelo alto ninguém saltava, e o jogo parecia "cru, morto, sem vida". O trailer v1 está descartado.

**O que era:**

- As animações de chute, cabeçada e defesa só disparavam no motor antigo, por lances. No motor em tempo real nunca apareciam.
- A velocidade era medida por quadro, e não por segundo: ninguém corria, todos deslizavam em pose de quem anda.
- As janelas dos lances ainda usavam a conta do motor antigo: a defesa era um relance de 1 segundo e o jogo já acelerava.
- No motor, a defesa que falhava deixava a bola atravessar um goleiro parado, ele não reagia ao rebote e repunha a bola perto de adversário.

**Como ficou no motor (1.8.0):**

- **Goleiro (`goleiro.ts`):** lê o chute, reage, se joga para o lado da bola, cai e levanta. O reflexo dá o tempo de reação, a elasticidade o alcance, a colocação o quanto já está no lugar, o encaixe se segura ou espalma. No chão, ele só alcança o que passa em cima dele. Sai nos cruzamentos e nos pés do atacante conforme a nota de saída.
- **Reposição segura:** não sai bola curta com adversário no caminho nem em cima de quem recebe. Quem está ao lado do companheiro que tocou deixa a bola passar.
- **Falta perto da área (pedido do dono em 23/12):** o goleiro espera perto da linha (antes ficava uns 4 m à frente), no canto que a barreira não cobre, e a barreira cobre a trave mais perto. A nota de colocação vale: quem se coloca mal fica adiantado e torto, e toma por cobertura.
- **Rebote:** quem está perto corre para a sobra, e o goleiro pode defender duas vezes.
- **Bola que sai** segue até as placas; o corte para escanteio aparece saindo pela linha de fundo (antes ela surgia direto na bandeirinha).
- Chute de muito longe perdeu força de gol: de fora de 20 m, um em cada doze entra.

**Como ficou na tela:**

- O motor avisa cada toque na bola com a hora e o ponto exatos (`gestos`), e roda meio segundo à frente da tela. Assim a perna arma antes do chute, os dois sobem antes da bola na disputa, e o goleiro voa antes de ela chegar (`gestos25d.ts`).
- A mão do goleiro encontra a bola, e ela só passa a ser dele depois do toque.
- Folhas novas do Gemini (40 e 41): o voo do goleiro visto de lado, para perto e para longe da câmera, e a barreira, que espera com as mãos na frente e salta na cobrança.
- **Goleiro com a bola (o dono viu no vídeo, 23/12):** ao caminhar com ela, a bola ficava colada no ombro, porque a tela usava a caminhada comum. Agora ele anda com a bola nas mãos, à frente do corpo (folha 42), e levanta do chão abraçado com ela.
- **Bola por cima da cabeça (o dono viu no vídeo, 23/12):** ele "defendia de cabeça", porque a defesa de frente era desenhada na altura do peito. Agora salta com os dois braços esticados e agarra ou espalma lá em cima (folha 43).
- A câmera fica mais perto dos jogadores e, no chute, corre para mostrar a bola e o goleiro juntos.

**O nível de cada um continua mandando (pergunta do dono, medido em 160 partidas por tabela, trocando só a nota):**

| Nota | Goleiro: chutes no gol que defende | Finalizador: chutes que viram gol |
| ---- | ---------------------------------- | --------------------------------- |
| 50   | 49%                                | 10%                               |
| 65   | 67%                                | 12%                               |
| 80   | 73%                                | 14%                               |
| 95   | 78%                                | 21%                               |

**Achados pelo caminho e corrigidos:**

- O juiz apitava o fim do tempo com o chute no ar: agora espera o lance acabar.
- A placa de cartão da vantagem congelava a jogada com o chute no ar: agora espera quase um segundo, até o lance morrer.
- No coletivo de 5 contra 5, expulsões e lesões podiam deixar o time só com o goleiro, e a partida quebrava. No treino ninguém mais é expulso (o segundo cartão não conta).

**Testes novos (`vida.test.ts` e `gestos25d.test.ts`):** o goleiro nunca pula para o lado contrário da bola e reage aos chutes no gol; na disputa os dois sobem; o melhor goleiro defende mais e o melhor finalizador converte mais; a posição na falta; a câmera mostra bola e goleiro na defesa; ninguém dá tranco.

**Ordem (a confirmar com o dono):** o modo história (17i) antes do trailer novo e da página da Steam, porque é um dos pontos fortes e o trailer v1 não o mostrava por ele ainda não existir.

## Falta que surgia do nada, rede do gol e a pergunta sobre 3D e controle (23/12/2026)

**Falta que surgia do nada (queixa do dono).** O motor nunca pulou da jogada para a cobrança: entre a falta e a batida passam de 3 a 6 segundos, com o contato sempre a menos de 2 m. Quem escondia a falta era a tela, por três motivos:

- **Por lances, o trecho começava tarde:** 5 segundos antes do chute, já com o cobrador na bola. Agora o lance que nasce de falta, pênalti ou escanteio começa uns 2 segundos antes da parada, e a previsão olha mais longe para isso.
- **Ninguém fazia a falta:** o motor não avisava o gesto. Agora quem faz a falta aparece no bote, no carrinho ou no salto, em cima de quem sofre.
- **Com cartão, a queda atrasava:** quem sofria só caía quase um segundo depois, junto com a placa. Agora cai no contato.
- **Aviso novo:** "Falta" ou "Vantagem" em cima do lance, por menos de dois segundos.
- No vídeo v3, o corte da trave para a falta era da montagem do vídeo, que junta lances separados.

**Rede do gol:** malha completa (fundo, teto e os dois lados), traves roliças, e a rede estica onde a bola bate (`gol25d.ts`).

**Arte nova do estádio, da torcida e do gramado (pedido do dono): em espera.** O dono perguntou, no mesmo dia, se o jogo não deveria passar para bonecos em 3D e partida jogável com controle. Se for por aí, o estádio é refeito em 3D, e a arte 2D iria para o lixo. A decisão vem primeiro.

## Partida em 3D: teste, identidade e editor de aparência (24/12/2026)

**Decisões do dono.**

- **Teste em 3D aprovado, só com a CPU jogando.** Controlar os jogadores fica para DLC ou conteúdo extra, depois.
- **Primeiro boneco recusado.** O jogador esculpido por código (`ferramentas/3d/jogador.py`) ficou feio e foi descartado. Arte de personagem não se faz por código: primeiro a imagem, que o dono aprova, e depois o 3D numa ferramenta própria.
- **Identidade:** o jogo não pode virar mais um que copia os outros. Os jogadores ficam sem rosto e cabelo definidos: existem, mas só sugeridos.
- **Quatro estilos para escolher:** realista, semirrealista, estilizado e a evolução do que se via no Super Nintendo e no PS1 (simples, bem feito e com charme).
- **Editor de aparência completo**, no mesmo nível do resto do editor, para a comunidade personalizar os jogadores como quiser. O personagem em 3D já nasce pensado para isso.

**O que o editor de aparência pede do personagem em 3D** (a detalhar quando o estilo for escolhido):

- um esqueleto só, com altura, peso e proporções ajustáveis;
- peças separadas e trocáveis: volume de cabelo, barba, camisa, mangas, meias, chuteiras, luvas e acessórios;
- cores livres para pele, cabelo e cada peça, sem gravar a cor na textura;
- a aparência guardada em poucos números na ficha do jogador, para ir e voltar nas planilhas e nos pacotes da comunidade.

**O que o teste já provou, sem depender da arte:** os 292 movimentos do Gameplay Football (domínio público, Unlicense) funcionam no nosso motor, e a CPU joga contra a CPU com bola solta e contato decidindo o lance (`packages/engine/src/futebol3d`). O pacote pago de animações não é necessário.

**Estilo escolhido pelo dono (24/12/2026): o 4, retrô evoluído.** O dono pediu ajuda para achar o que mudar antes do 3D. Ajustes feitos no desenho:

- **Sem contorno preto.** As formas se separam só por luz, sombra e cor: com contorno parecia desenho animado, e de longe ele suja o jogador.
- **Facetas maiores**, seguindo o corpo e as dobras do pano, e não um mosaico de triângulos.
- **Rosto:** só plano da testa, nariz e queixo. Nada que lembre olho fechado, sobrancelha ou boca.
- **Cabeça, mãos e chuteiras um pouco maiores**, e cabelo e barba em volumes grandes, para reconhecer o jogador na câmera de longe.
- **Gramado calmo**, com faixas largas e textura de pixel bem fina: a bola precisa aparecer sempre.
- **Torcida em blocos simples**, na cor do time da casa e menos viva que os jogadores, com bandeiras, faixas e fumaça.
- **Luz de assinatura:** sol dourado de um lado e sombra azulada do outro (a hora do jogo muda a luz, mas mantém essa ideia).

**Um corpo só para todos.** O 3D é feito uma vez: um corpo base careca, de uniforme branco, com um esqueleto. O jogo muda altura, peso e músculo, encaixa cabelo, barba e acessórios e pinta pele e uniforme por código. Os cabelos e as peças são modelados uma vez cada. O goleiro é o mesmo corpo com luvas e manga comprida.

**Imagens de referência** (na conversa "Football Game Concept" do Gemini): lance de perto, câmera da partida, elenco de oito jogadores com o mesmo corpo e folha do corpo base (frente, lado e costas).

**Visual aprovado pelo dono (24/12/2026), com uma correção:** o campo do desenho parecia pequeno, com os jogadores apertados. No jogo o campo usa as medidas oficiais (105 × 68 m, área de 16,5 m, gol de 7,32 × 2,44 m) e o jogador tem altura real, então o espaço aparece. A câmera mostra cerca de 45 m de campo. O desenho do Gemini vale pelo estilo, não pelas distâncias.

**Quem faz o 3D: o Blender, aqui mesmo, sem custo.** O dono pediu para comparar os concorrentes do Meshy e perguntou se dava para modelar por conta própria.

- O corpo base foi modelado no Blender com as medidas tiradas da folha aprovada (frente e lado). São cerca de 2.300 triângulos, com cabelo, barba, faixa e uniforme em peças separadas (`ferramentas/3d/blender`). O boneco esculpido antes, sem desenho de base, foi apagado.
- Vantagens sobre os geradores: o modelo é todo nosso, sem licença de terceiros, já nasce leve e dividido em peças coloridas à parte, que é o que o editor de aparência precisa.
- Geradores pesquisados em 24/12/2026: Hi3D e 3D AI Studio não deixam baixar no plano grátis; no Tripo grátis os modelos são públicos e sem venda; no Meshy grátis só baixa o modelo simples, com crédito obrigatório; o Hunyuan3D não vale na União Europeia, no Reino Unido e na Coreia do Sul; o TRELLIS.2 é livre, mas pede placa de vídeo de 24 GB e usa uma peça com licença não comercial ao exportar. Se um dia faltar algo difícil (troféu, estátua, mascote), o Meshy Pro por um mês é a primeira opção.

**Camisa corrigida (24/12/2026).** O dono viu que a cor da manga entrava torta na lateral do tronco e fazia o boneco parecer com defeito. A costura agora fica no ombro, e a peça inteira é espelhada: o lado direito é cópia do esquerdo, então nenhuma camisa sai torta. Desenhos (listras, faixa) partem do meio da frente e do meio das costas. Vale para toda estampa nova.

**O corpo novo dentro do teste.** `ferramentas/3d/blender/exporta.py` leva o corpo e as peças para `apps/web/public/3d` (194 KB). Um esqueleto de 13 juntas recebe os 292 movimentos; altura, peso, ombros e barriga mudam o mesmo corpo na hora, e todas as cores são livres. O goleiro usa a mesma mão, maior, como luva.

**A partida do teste.** Estádio no estilo aprovado (`estadio3d.ts`), câmera de TV, câmera que chega no autor do gol e replay de perto em câmera lenta. No motor do teste: a defesa só tira a bola do pé com bote (antes ela "chegava antes" e afastava), quem é pressionado encurta o toque e, no começo do ataque, o time gira a bola. Os ataques que terminam em finalização foram de 21% para 45%. A bola não fica mais parada em cima do travessão, e quem comemora não atravessa a rede.

**A partida em 3D vira o caminho oficial (dono, 24/12/2026).** "Foi a melhor decisão que tomamos". A 2.5D continua no jogo, como padrão, até a 3D estar melhor em tudo.

## Partida em 3D no jogo: o motor decide, o corpo interpreta (24/12/2026)

**Decisão técnica.** O motor em tempo real (regras, táticas, notas, cartões, trocas, calibração) continua mandando na partida. Um intérprete (`packages/engine/src/futebol3d/interprete.ts`) dá um corpo a cada jogador: ele segue o lugar que o motor manda com passadas de verdade e, como o motor avisa cada toque na bola 0,55 s antes, escolhe entre os 292 movimentos o que põe o pé, a cabeça ou a mão na bola no instante certo. Nada do resultado muda (a versão do motor é a mesma) e nenhuma regra precisou ser refeita. O motor do teste (`partida3d.ts`) fica guardado para o modo com controle, que é conteúdo extra.

- **Medido numa partida do motor:** todos os passes, chutes e domínios viram movimento, com o pé a cerca de 1 cm da bola; o corpo fica em média a menos de 10 cm do lugar do motor; o custo é de 0,2 ms por quadro para os 22.
- **Na tela (`apps/web/src/partida3d`):** opção "3D (novo)" em Visão da partida. Uniformes com as cores e o desenho do clube, goleiros em cor que não confunde, torcida visitante no canto dela, rede que estufa onde a bola bate, câmera de TV ou do alto, câmera que chega em quem marcou, comemoração e lamento durante a placa do gol, etiqueta de falta. Ninguém congela com o jogo parado.
- **Aparelho fraco:** a qualidade desce sozinha (resolução, sombra) quando a tela fica lenta; no celular a torcida é menor. Sem placa de vídeo compatível, volta para a 2.5D. O 3D só baixa quando alguém escolhe.
- **Aparência:** enquanto o editor não chega, sai do próprio jogador, sempre igual (pele, cabelo, barba, corpo pela força física, altura pela posição).
- **Ainda na 2.5D:** coletivos em campo reduzido, o motor antigo e as cenas de entrada, intervalo e fim.

**Próximas etapas da 3D, nesta ordem:** replay do gol; árbitro e assistentes (cartão na mão); cenas de entrada, intervalo e fim; disputa de pênaltis; jogadas acrobáticas; nome do jogador com a bola; editor de aparência; e então a 3D vira o padrão.

**Jogadas acrobáticas (pergunta do dono, 24/12/2026).** A bicicleta do vídeo era do motor de teste; no jogo ela precisa existir de fato:

- **Bicicleta, voleio com movimento próprio e peixinho**, decididos pelo motor em tempo real.
- **Atributos:** voleio, agilidade, impulsão e frieza. Quem não tem nível quase não tenta e, se tentar, fura ou isola; o craque acerta mais. Sem nivelar por médias.
- **Situação:** bola alta, dentro da área, de costas para o gol (bicicleta), de lado (voleio) ou na frente e baixa (peixinho). Raro, para ser um acontecimento.
- **Comando do técnico:** instrução individual "Arriscar jogadas de efeito" (evitar, normal, à vontade). É preferência, não ordem.
- **No modo com controle (extra):** um botão para tentar, com os mesmos atributos decidindo.
- Muda o resultado de uma mesma semente: sobe `ENGINE_VERSION` e pede medição dos números por jogo.

## Bugs da partida em 3D vistos pelo dono (24/12/2026)

O dono testou a opção "3D (novo)" e apontou: jogadores indecisos, bola que se teletransporta ao voltar para o chão, contato ruim, faltas que não se veem, regras de cobrança desrespeitadas. Causas achadas por medição e corrigidas (motor 1.9.0):

- **Indecisão.** O motor escolhia passada e lugar do zero a cada décimo de segundo, com degraus (andar, trotar, correr): 12.414 vaivéns de aceleração em 40 minutos de ação, agora uns 1.700. A passada cresce aos poucos com a distância e quem já ia na bola, pressionava ou marcava continua, se não aparece alguém bem melhor. No 3D, o corpo andava em passos fixos de 10 ms (corria uns 20% a mais do que devia e voltava) e, a cada troca de passada, aparecia um quadro virado no rumo antigo.
- **Bola.** O domínio punha a bola no pé no mesmo instante. Agora ela cai com a gravidade, rola até o pé e só então ele joga. De cabeça e no arremesso ela sai de onde está. Na reposição de longe, some e aparece.
- **Faltas.** Quem comete chega em quem sofre, e quem sofre cai (ou desequilibra, na vantagem): gesto `derrubado`.
- **Cobranças.** O lugar pedido pela tática também respeita a distância e a área; ninguém fica dentro do gol; o impedimento também guarda os 9,15 m; na saída, cada time no seu campo.
- **Por lances.** O tempo morto passa no mini-campo, e o 3D volta no próximo lance como um corte de TV.

### Um motor só, com corpo (aprovado pelo dono em 24/12/2026)

O dono notou que o vídeo do motor de teste é mais fluido e diverso do que o jogo real. A diferença é de projeto: no teste, o corpo e a bola são a partida (o pé encosta ou não encosta); no motor em tempo real, os jogadores são pontos que decidem dez vezes por segundo, e o intérprete veste um corpo neles depois. O motor com corpo vira a partida assistida, e a parte boa do motor em tempo real passa para cima dele. Os jogos que ninguém assiste continuam no motor rápido. O motor atual segue até o novo ser melhor nas medições.

| Etapa | O que entra                                                                                               | Situação           |
| ----- | --------------------------------------------------------------------------------------------------------- | ------------------ |
| 1     | 11 contra 11 no campo inteiro, com todas as regras e cobranças                                            | feita (25/12/2026) |
| 2     | A inteligência tática do motor atual (instruções, estilos, especiais, personalidade) comandando os corpos | feita (25/12/2026) |
| 3     | Atributos e especialidades valendo no corpo; cansaço; bicicleta, voleio e peixinho                        | feita (25/12/2026) |
| 4     | Placar, estatísticas, notas, cartões, trocas e lesões, já na tela cheia nova                              | feita (25/12/2026) |
| 5     | Calibração com números de futebol de verdade e o peso da diferença de força                               |                    |
| 6     | Substitui o motor atual; saem os outros modos                                                             |                    |

Como ficou (`packages/engine/src/futebol3d`): `jogo3d.ts` é a física e o contato (passo fixo de 10 ms), `cabeca3d.ts` é o que cada um decide (o lugar tático já sai de `alvoSemBola`, do motor em tempo real) e `arbitro3d.ts` é o juiz, que só vê o que aconteceu: bola que passou inteira da linha, impedimento na hora do passe, a perna que acertou o adversário. A página `teste-motor.html` mostra o motor sozinho, fora dos menus. Um jogo inteiro custa cerca de 1,3% do tempo real.

Falta para as próximas etapas: mão na bola, disputa de pênaltis, prorrogação, árbitro e assistentes em campo, trocas e lesões.

### Motor com corpo, etapa 2: a tática manda nos corpos (25/12/2026)

`futebol3d/tatica3d.ts` guarda o plano de cada time (`Plano`) e traduz tudo o que o técnico pede para o que os jogadores consultam a cada decisão. O perfil numérico (`perfilDaTatica`), o lugar sem a bola (`alvoSemBola`), as funções, as ordens individuais e a personalidade são os mesmos do motor atual: uma regra só, dois motores. A tática pode mudar com a bola rolando (`plano.mudar`).

- **Com a bola:** saída, ritmo, passe, setor e lado, último terço, cruzamento, profundidade e os especiais mudam o quanto cada passe, condução ou chute vale. Comando é preferência: o jogador ainda olha o campo. Quem gosta da bola roda no meio do campo, mas todo time quer sair de perto do próprio gol e, depois de um tempo sem achar espaço, acelera.
- **Sem a bola:** bloco, linha, pressão (um, dois ou três na bola), até onde alguém sai para apertar, contrapressão, dobra nas pontas, pressão no goleiro, três na frente, marcação individual, formação sem a bola e falta tática (o corpo vai na perna de verdade; no máximo uma a cada 70 s, e nunca de quem já tem amarelo).
- **Bola parada:** batida fechada, aberta, curta, na primeira ou na segunda trave; de 3 a 6 na área; zona, mista ou homem a homem; de 0 a 2 na frente; falta lateral cruzada ou rolada.
- **Cada um do seu jeito:** ousadia, egoísmo, gosto pelo risco, leitura da linha e o passeio em volta do lugar.
- **Correções no caminho:** perder a bola perto do próprio gol custava pouco na conta dos jogadores, e mais de 80% dos chutes nasciam assim. Agora o zagueiro apertado tira dali. O bloco médio também deixou de correr atrás da zaga deles o campo todo.

Médias de 10 partidas contra um time equilibrado de mesma força (o time do estilo em 4-3-3, o outro em 4-4-2):

| Estilo         | Posse | Passes (certos) | Bola longa | Altura sem a bola | Largura sem a bola | Chutes (contra) | Gols (contra) |
| -------------- | ----- | --------------- | ---------- | ----------------- | ------------------ | --------------- | ------------- |
| Equilibrado    | 54%   | 101 (74%)       | 11%        | -5 m              | 41 m               | 6,9 (6,7)       | 1,9 (1,8)     |
| Posse de bola  | 62%   | 151 (82%)       | 4%         | -9 m              | 41 m               | 3,0 (9,3)       | 1,0 (1,6)     |
| Contra-ataque  | 35%   | 61 (59%)        | 24%        | -8 m              | 40 m               | 5,8 (5,1)       | 1,8 (0,7)     |
| Pressão alta   | 55%   | 82 (71%)        | 10%        | +1 m              | 40 m               | 7,7 (4,9)       | 2,1 (0,9)     |
| Pelas pontas   | 54%   | 107 (74%)       | 9%         | -7 m              | 44 m               | 4,4 (7,8)       | 1,1 (1,8)     |
| Ligação direta | 44%   | 70 (60%)        | 21%        | 0 m               | 41 m               | 10,7 (4,6)      | 2,2 (1,3)     |
| Retranca       | 42%   | 82 (68%)        | 11%        | -10 m             | 33 m               | 6,7 (7,3)       | 1,4 (1,4)     |
| Ataque total   | 49%   | 63 (61%)        | 15%        | +7 m              | 41 m               | 10,5 (3,6)      | 3,0 (0,6)     |
| Segurar        | 52%   | 123 (78%)       | 8%         | -14 m             | 39 m               | 2,9 (11,1)      | 0,6 (1,8)     |

(Altura: a média dos dez de linha, em metros a partir do meio do campo.)

**Ainda desequilibrado, de propósito:** ataque total, pressão alta e ligação direta rendem mais do que deviam, porque ninguém cansa ainda. O preço deles é o fôlego (etapa 3), e o equilíbrio entre estilos é medido na etapa 5. Também ficam para lá os impedimentos (poucos) e a posse, que chuta pouco.

### Motor com corpo, etapa 2b: jogadores que sabem o que fazem (25/12/2026)

Pedido do dono depois de testar a etapa 2: "os jogadores estão super perdidos em campo, toques errados, decisões erradas, jogadores que não pressionam, que tocam para o nada". Entrou antes da etapa 3, porque corrige o que já existe. As causas, medidas lance a lance:

- **O jogador imaginava uma bola que não existia.** Ele achava que o passe ia a 14 m/s; saía a uns 10, e o adversário chegava antes. Agora (`passe3d.ts`) ele imagina a bola com o atrito de verdade, compara com o tempo de cada rival até cada ponto do caminho, e o passe sai com a força e o ponto que ele imaginou. A chance prevista bate com o que acontece (previsto 92%, real 92%).
- **O toque fugia do pé.** O domínio soltava a bola na velocidade que ele queria ter, não na que o corpo tinha. Agora ela sai no ritmo que o corpo acompanha.
- **Mudava de ideia por sorteio.** O palpite sobre cada opção era sorteado dez vezes por segundo; uma hora o passe ruim parecia bom. Agora o palpite dura mais de um segundo, e quem lê melhor o jogo erra menos nele.
- **Conduzia sempre no pique.** Agora escolhe entre levar devagar, trotar e disparar, conforme quem chegaria na bola.
- **Ninguém se oferecia.** Os três companheiros mais perto dão apoio, cada um de um lado, onde o passe chega.
- **Ninguém apertava longe do gol.** O mais perto sai para apertar em quase todo o campo; quem espera (bloco baixo) acompanha tapando o caminho. Quem marca alguém continua com ele.

| Média de 10 partidas (as mesmas sementes)         | Antes | Agora |
| ------------------------------------------------- | ----- | ----- |
| Passes que chegam no companheiro certo            | 69%   | 83%   |
| Passes no chão certos                             | 76%   | 85%   |
| Vezes que a bola troca de time por jogo           | 152   | 111   |
| Jogadas com 4 passes ou mais por jogo             | 14    | 24    |
| Tempo com a bola solta, sem dono                  | 101 s | 62 s  |
| Bola livre, sem ninguém perto, no campo de ataque | 33%   | 14%   |

Ainda fraco: bola alta (37% chegam) e disputa pelo alto, que dependem dos atributos no corpo (etapa 3).

### Nome do técnico obrigatório e sem ofensa (pedido do dono, 25/12/2026)

- Não dá mais para começar um jogo sem nome: a tela avisa e leva ao campo, e o motor recusa criar a carreira.
- Nomes ofensivos e obscenos são barrados em português, inglês e espanhol, com os disfarces comuns (número no lugar da letra, acento, letras separadas, letra repetida, "Oscar Alho"). Vale desde já por causa do online (v1.2).
- Para não barrar nome de verdade, cada palavra proibida vale só inteira, e só as mais claras valem dentro de outra. Sobrenomes de duplo sentido passam (Pinto, Dick, Rola). As listas ficam em `packages/engine/src/carreira/nome.ts`.
- **No online:** conferir de novo no servidor, com a mesma função, e ter denúncia de nome. Vale também para o nome do time e do estádio, que a pessoa edita.

### Nomes do dono e dos amigos no modo história (pedido do dono, 25/12/2026, para a 17i)

- O prodígio da base (o "Teozinho" no plano) passa a ter o **nome do dono**.
- Outros garotos da base, de **outros clubes**, terão nomes de amigos dele, como easter egg do grupo.
- Muda só o nome: nada na história nem nas habilidades.
- A combinar com ele quando a 17i chegar: a lista de nomes, como o do prodígio aparece na camisa e em que clubes ficam os amigos.

### Bola parada com corte, replay e defesa que marca (pedido do dono, 25/12/2026)

O dono viu o motor com corpo sem pausa nenhuma: a bola saía e o tiro de meta vinha com jogadores ainda na área, a falta aparecia sem mostrar o lance, e a defesa recuava até o gol quando o goleiro pegava a bola ou assistia o atacante passar. Pediu as pausas de PES e FIFA: a tela apaga, pisca e volta com todos no lugar, ou volta do replay já com tudo certo, e o relógio não conta enquanto isso.

- **Parada em três tempos** (`arbitro3d.ts`): depois do apito o lance ainda aparece por 1 a 2 segundos (`DEIXA_VER`); a cena corta e `arrumar()` põe a bola e os 22 em lugares permitidos pela regra; a cobrança sai. Ninguém mais cobra com rival na área.
- **Relógio**: só anda com a bola rolando (240 s por tempo). Os acréscimos ficaram curtos, porque quase não há tempo perdido.
- **Replay** (`replay3d.ts`): o jogo guarda os últimos 10 segundos e revê falta, gol, chute perigoso e impedimento, com câmera própria e câmera lenta no contato. Um toque pula; o botão Replays desliga.
- **Câmera**: depois do apito ela fica em quem sofreu a falta, em vez de seguir a bola solta. Lateral, escanteio, falta e pênalti têm câmera própria na cobrança.
- **Goleiro com a bola**: a linha de defesa abre e sobe para receber. A média dos quatro de trás foi de 44 m para 34 m do centro (o gol fica a 52,5 m), e o time ficou com a bola em 88% das reposições (eram 73%).
- **Marcação**: quem está para receber na frente do gol é marcado antes dos outros; o marcador acompanha quem arranca desde o começo e ataca a bola que vem para o homem dele; ninguém recua para um goleiro com atacante por perto; o chutão vai para o lado livre.

Medido em 12 a 14 partidas, antes e depois: chutes 14,0 e 11,4 por jogo; gols 2,8 e 2,2; chutes livres (mais de 3 m do defensor) 27% e 21%; de perto, 17% e 15%. O atacante solto dentro da área quase não mudou (37% e 34%).

O que continua fraco: o tiro de meta fica com o time em 64% das vezes (77% na saída curta, 42% na bola longa); há faltas (cerca de 14 por jogo) e pênaltis (0,6) demais para partidas curtas, e cada falta traz um replay; a diferença de velocidade entre os jogadores ainda não se vê. Velocidade e cansaço são da etapa 3; a frequência de faltas e pênaltis, da etapa 5.

### Etapa 3: os atributos valem no corpo, e ninguém é burro (25/12/2026)

O dono pediu a etapa 3 e definiu a regra que passa a valer para todo o motor: **mesmo o pior jogador do mundo não é burro, só é menos habilidoso**. A nota muda a execução (força, mira, alcance, velocidade), nunca o juízo. E tudo o que é disputa sai dos atributos de quem disputa e das condições do lance, sem estatística de comparação.

**Por que pareciam burros.** A bola trocava de time a cada 4,2 s. Medido lance a lance:

- O desarme empurrava a bola para um lado qualquer, e ela voltava para quem tinha perdido. Agora vai para onde o time chega antes, e quem perdeu a bola perde também o passo.
- A visão baixa errava a conta de cada opção em até 58%. Agora erra pouco; o limitado escolhe o simples porque sabe o que não sabe fazer.
- O passador não contava o tempo de armar a perna nem quem vinha apertar. Agora conta, olha de novo antes de bater e pode trocar de companheiro no meio do gesto.
- Viradas bruscas correndo (26% dos toques), tabela inútil no lado cheio e gente parada. O passe passou a valorizar quem recebe com tempo e espaço.
- O bote saía com o corpo do outro no meio do caminho: virava falta.

**Noção de perigo** (`zonaDePerigo`, `alarme`): o lugar e o tempo até o rival chegar. Apertado perto do próprio gol e sem passe certo, tira dali (`ladoDoChutao` mira onde um companheiro pode brigar).

**Bola no alto** (`alto3d.ts`): tiro de meta, lançamento, cruzamento e escanteio são a mesma disputa. A bola é de quem está mais alto no ponto dela: altura, impulsão, embalo da corrida, tempo de bola, corpo a corpo e cansaço. A bola longa disputada não conta como passe errado. O goleiro sai e disputa com as mãos (`sairNoCruzamento`).

**Escanteio e falta**: quem sobe troca de lugar e arranca na hora da batida; o batedor procura quem está solto ou ganha no alto do marcador (`quemProcurar`), e o pé dele decide se a bola chega. Na falta e no lateral, os companheiros saem da marcação para pedir a bola (`pedirACobranca`).

**Pênalti**: o goleiro escolhe o lado na hora da batida e pode errar; o batedor escolhe canto, altura e força conforme frieza, finalização e potência.

**Craque** (`destaque`): quem está bem acima do time é procurado, chama o jogo e parte para cima. O drible (`chanceDoDrible`) opõe drible e arranque a marcação, desarme e agilidade; quem leva fica no contrapé. Os times de exibição ganharam um craque cada.

**Atributos e especialidades** (`atributos3d.ts`): velocidade máxima de 6,9 a 9,8 m/s, arranque à parte, as 31 especialidades valendo no lance (com quem as anula), fôlego em dois tempos (piques seguidos e o jogo inteiro). O cansado corre, salta e acerta menos.

**Jogadas de efeito** (`efeito3d.ts`): bicicleta, voleio e peixinho. Ele decide, toma distância e se prepara para o gesto. A ordem individual `efeito` (evitar, normal, à vontade) já existe no motor; aparece na tela quando o motor novo entrar no jogo (etapa 6), porque o atual não a obedece.

**Arquibancada do lado da câmera**: o replay mostrava um vazio. Agora há torcida, placas e bancos ali, visíveis só quando a câmera está dentro do campo.

| Por jogo, antes e depois                       | Antes | Agora |
| ---------------------------------------------- | ----- | ----- |
| Trocas de posse                                | 118   | 90    |
| Passes errados                                 | 13,2% | 8,9%  |
| Faltas                                         | 14    | 7     |
| Bola entregue na defesa que vira chute         | 4,7   | 1,2   |
| Faltas cobradas para trás (de 87 e 81 medidas) | 35    | 11    |

| Pênalti convertido | Goleiro fraco | Goleiro médio | Paredão |
| ------------------ | ------------- | ------------- | ------- |
| Batedor ruim       | 63%           | 45%           |         |
| Batedor médio      | 84%           | 61%           | 48%     |
| Craque             |               | 81%           | 69%     |

**Ainda fraco:** o chutão da defesa volta rápido demais (4 chutes do rival por jogo nascem do rebote), então o total de chutes sofridos depois de perder a bola atrás não caiu; o escanteio vira gol mais do que devia (cerca de 9%, contra uns 3% na vida real); o 4-4-2 rende mais que o 4-3-3. Os dois últimos são da etapa 5.

### Partida inteira na tela cheia (etapa 4 do motor com corpo, 25/12/2026)

- **A súmula** (`futebol3d/sumula3d.ts`) lê cada toque e cada apito e escreve os números de cada um e os lances no formato que a narração e a carreira já conhecem. Ela só observa: não muda nem sorteia nada. Lançamento disputado no alto é duelo, não passe errado (regra do dono).
- **Os números de volume** (passes, desarmes, dribles, cruzamentos, distância) contam 8 minutos de bola rolando e aparecem no tamanho de um jogo de 90 (`VOLUME`, em `oficial3d.ts`). Chutes, gols, faltas, cartões e escanteios já saem do tamanho certo.
- **As notas** usam a mesma conta de sempre, com o ajuste de cada posição refeito: em 28 jogos, todas as posições ficaram entre 6,1 e 6,8.
- **O dia do jogador** (humor, dia do time, jogar em casa, moral) agora vale no motor novo, multiplicando as notas. Para comparar times e táticas, `diaNormal` desliga a sorte do dia.
- **Trocas:** cinco, em até três paradas; no intervalo, à vontade. Quem entra é outro jogador na lista: os lances de quem saiu continuam sendo dele. O time do computador troca machucado na hora e cansado do minuto 58 em diante, e guarda trocas para a última parada.
- **Lesão:** pela pancada (mais no carrinho e por trás) ou pelo músculo, em quem está cansado e tem risco. O machucado que fica rende 60% do corpo. Sem falta, o juiz para o jogo e dá bola ao chão.
- **Goleiro expulso:** sai alguém da linha para o reserva entrar; sem troca, alguém da linha vai para o gol.
- **Prorrogação e pênaltis** acontecem no campo. Na disputa, os dois times batem no mesmo gol, a fila começa pelos cobradores escolhidos, e só o goleiro joga depois da batida.
- **O técnico** (planos B e C, gatilhos, gritos, técnico da CPU) olha o jogo a cada minuto do relógio. `Partida3D` responde às mesmas perguntas e ordens do motor que sai, para a etapa 6 trocar um pelo outro.
- **A tela** (`partida3d/TelaCheia.tsx`): sempre visíveis o placar, o minuto e quem está com a bola (com o fôlego dele, do lado do time). Somem sozinhos: câmera, replay, pausa, tela cheia e sair. Por cima do campo, com o jogo parado: trocas em lista (um toque em quem sai, um em quem entra), formação, instruções, números, notas e lances; no fim, os mapas. A lesão de um jogador do técnico e o gatilho de um plano param o jogo e perguntam.
- **Pular a partida** joga o resto sem mostrar, do placar de agora, com o relógio correndo. Os dois times se viram sozinhos, com as trocas e os planos.
- **Na página de teste** já dá para comandar um dos times. O jogo de verdade só recebe a tela na etapa 6.
- **O chutão da defesa** agora sai para o lado, alto e longe: os chutes logo depois dele caíram de 2,0 para 0,5 por jogo.
- **Fica para a etapa 5:** saem poucos gols (1,3 por jogo em 28 partidas, com o técnico da CPU e o dia dos jogadores valendo) e poucas faltas (5 por jogo).

### Times com tudo no máximo e a primeira leva de defeitos (testes do dono, 26/12/2026)

- **Como avaliar:** a página de teste abre com os dois times em 99 em tudo, sem especialidade, humor nem sorte do dia (`timePerfeito`, `diaNormal`). O que sair ruim assim é defeito do jogo. Os times normais continuam a um toque. Ideia do dono.
- **A bola não fica para trás.** Eram três defeitos do corpo: quem corria mais que o clipe mais rápido travava no meio da corrida; a velocidade contava o ajuste do pé e a bola saía forte demais; e ele corria para onde a bola ia estar, passando dela. Agora a bola sai para onde o corpo vai estar, e ele acompanha a distância até ela. O jogador passava da bola 11 vezes por jogo; agora, menos de 1.
- **Saída de bola:** a bola no fundo do próprio campo vale menos quanto mais perto do gol; ninguém dispara com ela para trás; e quem está livre pode segurar no pé e esperar. O tempo conduzindo para trás no fundo caiu de 51% para uns 10%, e os chutes que nascem de bola perdida ali, de 5,7 para 3 por jogo.
- **Pressão:** sem ordem de pressionar, o time espera do meio-campo para trás (antes apertava até a área deles, em qualquer tática).
- **Goleiro:** só sai do gol cara a cara com a bola no pé do atacante; no escanteio e no cruzamento guarda o meio e vai para onde a bola vai cair; volta de frente para ela, sem dar as costas; agarra quando dá, em vez de sempre espalmar. Com a bola na mão dele, os adversários voltam para o lugar.
- **Barreira** salta com a batida, e quem bate por cima tira a força que precisa para passar dela.
- **Sem a bola** ninguém fica plantado: parado há mais de um segundo, procura outro lugar. As paradas de mais de 3 s caíram de 148 para umas 50 por jogo, somando os 20 jogadores.
- **Câmera das cobranças:** falta direta de trás e do alto, com barreira e gol na frente; escanteio do alto, com a área inteira; nas outras, a câmera de sempre. Saiu o close no batedor.
- **Opções na partida:** tirar o som (botão e tecla M), volume, torcida, replay e câmera.

### Estudo dos motores de futebol e o plano da etapa 5 (pedido do dono, 26/12/2026)

- **O pedido:** parar de remendar, estudar como os jogos de futebol são feitos, dos antigos aos modernos, e só então mudar o nosso. O estudo está em [ESTUDO-MOTORES.md](ESTUDO-MOTORES.md).
- **O diagnóstico:** o passe é bem calculado (87% chegam), mas o time joga espalhado (56 m de comprimento contra 32 m do motor aberto medido) e com pressa (0,6 s com a bola contra 2,2 s). Em 63% dos passes não há nenhum companheiro em posição segura, mesmo com tudo no máximo.
- **O plano (aprovado pelo dono em 26/12/2026: "pode começar da forma que achar melhor"):** a etapa 5 passa a ter seis partes, com o time como bloco, os papéis sem a bola, o tempo com a bola, as cobranças, a identidade e, por último, a calibração.
- **Corrigido já: o lateral que virava do outro time.** O arremesso sai das mãos de fora do campo, e o juiz marcava a bola fora na mesma hora, umas 9 vezes por jogo. Agora a linha só vale depois que a bola entra; se ela cair fora sem entrar, o mesmo time repete. A bola do lateral que chega no companheiro foi de 47% para 69%.

### O time como bloco e os papéis sem a bola (etapa 5, 26/12/2026)

- **O bloco (`bloco3d.ts`):** comprimento, largura e altura do time saem da tática e andam com a bola; a vaga da formação diz só o lugar dentro do bloco. O bloco segue o **foco** do jogo, que é a bola com 0,7 s de atraso, para ninguém correr atrás de cada toque.
- **Os papéis (`papeis3d.ts`):** a cada meio segundo o time combina quem apoia perto (três), quem fica atrás, quem abre de cada lado, quem ocupa o corredor, quem aparece entre as linhas e quem entra na área. A função e o jeito de cada um pesam na escolha, e três ficam sempre na sobra.
- **Marcação que cerca:** longe do próprio gol, quem aperta para a uns passos (3,6 m na pressão leve, 2,7 na pesada, 1,6 na muito pesada) e só parte no gatilho: domínio que escapou, rival de costas, espremido na linha ou contrapressão. Antes disparava sempre, e 69% dos passes saíam com alguém em cima.
- **Tempo com a bola (começo da parte 5c):** com espaço, o jogador domina e levanta a cabeça antes de soltar, conforme o ritmo da tática e a visão dele. Sozinho lá atrás, leva a bola para a frente.
- **Menos chutão:** só tira dali quem está em perigo de verdade; bola alta na própria área com tempo é dominada.
- **Lateral com cena própria (`lateral3d.ts`, parte 5d):** cinco se oferecem em lugares diferentes, saem do marcador, e quem cobra espera até 5,5 s por alguém livre.

### Tempo com a bola, identidade e calibração (etapa 5, 27/12/2026)

- **O peso de cada atributo, medido:** em cada partida sorteiam-se quais dos 17 atributos cada time tem alto ou baixo (24 pontos de diferença), e centenas de partidas dizem quantos gols cada um vale. Antes, velocidade valia 3,8 gols, drible 2,8 e passe, finalização e marcação nada. Só correr e driblar importava.
- **O que mudou por causa disso:**
  - O pique vai de 28 a 35 km/h (era de 25 a 35), e com a bola no pé ninguém corre o que corre sem ela (79 a 86% do pique).
  - Quem cerca anda no passo de quem conduz. Antes ia a no máximo 62% e era deixado para trás.
  - O bom passador bate mais firme e esconde o passe; o ruim entrega o passe antes de bater. A mira de quem passa ou chuta mal ficou bem pior.
  - Reação, posicionamento, carrinho, cobrança de falta e batida de pênalti passaram a valer em campo (não valiam ou quase).
  - O inquieto pede a bola e ataca o espaço; o disciplinado segura e dá a volta.
- **As decisões, medidas:** o motor joga contra ele mesmo, um time com a cabeça de hoje e outro com a mudança. Assim ficaram o peso do passe duvidoso (quase nunca compensa) e a vontade de chutar (60% maior). Mudar risco, pressa, verticalidade ou posse não melhorou nada.
- **Virada de jogo:** o lançamento para quem está sozinho do outro lado passou a ser procurado.
- **Faltas, cantos e impedimento:** o marcador batido no drible às vezes derruba; o chute de raspão e a ponta dos dedos do goleiro mandam para a linha de fundo; quem arranca para receber não percebe que está impedido.
- **Ferramenta para refazer:** as metas e os números estão em [ESTUDO-MOTORES.md](ESTUDO-MOTORES.md).

### Zaga e goleiros (pedido do dono, 26/12/2026, para logo depois da etapa 5)

- **Ordem do dono:** terminar as etapas primeiro e depois voltar para arrumar isto.
- **A zaga ainda parece limitada e burra**, mesmo com tudo no máximo.
- **Os goleiros estão fora do jogo.** Num escanteio, o goleiro perdeu com as mãos para a cabeçada de um jogador baixo, o que é impossível: com as mãos ele alcança bem mais alto que qualquer cabeça.

**Feito em 28/12/2026:**

- **Goleiro, bola alta:** as mãos dele chegam a 2,7 a 3 m; a testa do melhor cabeceador, a 2,5 m. Ele sai em toda bola em que chega antes do rival, até 8,5 m do gol (4,5 m para quem não sabe sair), segura no alto e só soca no meio de muita gente. O zagueiro não sobe junto com ele. Em 40 escanteios jogados na pequena área, ele ganhou cerca de 36.
- **Quem cruza sabe disso:** a bola vai para fora do alcance do goleiro, e os atacantes esperam à frente da pequena área.
- **Goleiro, cara a cara:** sai para fechar o ângulo e, de perto, lê o corpo de quem bate e cai antes de a bola sair. Quem lê errado cai para o outro lado.
- **Goleiro, chute:** segura a bola fraca que vem perto do corpo; a forte ele espalma. O soco vai para a frente e para o lado, não para trás.
- **Zaga em linha (`zaga3d.ts`):** os de trás têm a mesma altura e a mesma distância. O desnível caiu de 8,6 para 2,6 m, e o maior buraco de 16 para 11 m. A linha desce junta quando quem tem a bola está livre, um só sai para o combate, e os vizinhos fecham o lugar dele. Quem recebe entre as linhas é dos meias. Dentro da área, cada um pega o seu.
- **Ataque:** sozinho na cara do gol, ele chega perto antes de bater; de longe, só o bom chutador arrisca (metade dos chutes saía de mais de 24 m); a área se enche antes de a bola chegar.
- **Mando de campo:** metade do bônus de antes, porque aqui cada ponto de atributo pesa mais.
- **Câmera do escanteio:** sempre do lado da TV, sem virar o gol na tela com a bola no ar.
- **Preço:** os gols caíram de 1,9 para 1,3 por jogo. Os que sumiram eram, em boa parte, de escanteio na cara do goleiro (34% dos gols; agora 15%). Ver a calibração em `ESTUDO-MOTORES.md`.

### Desequilíbrio, duração e câmera do escanteio (pedidos do dono, 28/12/2026)

- **A duração fica:** 4 minutos por tempo. O dono não quer que os números imitem as médias do futebol de verdade, que não atendem o que estamos fazendo. As metas de gols, finalizações e escanteios tiradas de campeonatos reais deixam de valer para este motor.
- **Os goleiros não ficam piores** para os gols subirem.
- **O que vale é o desequilíbrio:** o motor se mede com times diferentes, não só com iguais. Todo atributo em um valor contra todo atributo em outro, campo neutro, trocando de lado:

| Times   | Gols       | Finalizações | Vitória do melhor |
| ------- | ---------- | ------------ | ----------------- |
| 99 x 50 | 10,1 x 0   | 23,9 x 0,9   | 100%              |
| 99 x 75 | 3,2 x 0,03 | 15,7 x 0,9   | 100%              |
| 85 x 75 | 1,4 x 0,2  | 8,7 x 2,4    | 70%               |
| 80 x 75 | 0,9 x 0,3  | 7,0 x 3,3    | 55%               |

- **Câmera do escanteio (`escanteio3d.ts`):** era parada. Agora começa em quem bate, abre para a área enquanto ele se prepara, segue a bola no ar, aproxima em quem disputa e desliza até a câmera da TV, sem corte. O enquadramento é calculado a cada quadro para caberem a bola, onde ela cai, o goleiro e o gol. Fica sempre do lado da TV, para o gol não trocar de lado na tela.
- **Faltas sem contato (pedido do dono):** o jogador com a bola caía sozinho. Eram 3 em cada 10 faltas: batido no drible, o marcador "derrubava" a até 2,2 m, só andando, por sorteio. Agora ele estica a perna ou se joga na perna de quem passou, e só é falta se a perna acertar. O encontrão, que durava vários passos e era sorteado em cada um, conta uma vez só: os tropeços caíram de 125 para 70 por jogo. As faltas ficaram em 7 por jogo (eram 8,5).
- **Comparar com PES e FIFA em vídeo:** pedido; fica para quando o dono estiver em casa e liberar o navegador. Por enquanto, a comparação é pelas notas oficiais da EA e da Konami.
- **Marcação dentro da área:** com a bola no fundo, 57% dos atacantes em posição legal ficavam a mais de 2,5 m do marcador; agora são 33%. O marcador guardava distância até dentro da área, e o escolhido vinha correndo do meio-campo com outro parado ao lado do atacante. Agora marca de perto, e pega o homem quem chega antes, pelo lado do gol. Em 80 partidas do motor contra ele mesmo, a diferença em gols ficou dentro do erro: a zaga parece mais atenta, mas ainda não cede menos perigo.

### Árbitro e assistentes em campo (28/12/2026)

Item seguinte na ordem combinada da partida em 3D.

- **O juiz** corre na diagonal, a uns 13 m da bola, sai do caminho dela e dos jogadores. Na falta e no lateral, aponta para onde vai a cobrança; no tiro livre indireto, levanta o braço.
- **O cartão** (`trio3d.ts`): ele vai até quem fez a falta e mostra, com a câmera nele. O corte da cena espera 1,1 s a mais quando há cartão. O movimento é da biblioteca de domínio público que já usamos.
- **Os assistentes** ficam na lateral, cada um cuidando de meio campo, na altura do penúltimo defensor ou da bola. A bandeira sobe no impedimento, com a câmera nele, e aponta no lateral, no tiro de meta e no escanteio.
- **A camisa** é a mais longe das cores dos dois times e dos goleiros.
- **É só para ver:** quem decide continua sendo o motor. Um teste confere que, com o trio ou sem ele, o jogo é o mesmo.
- **No replay o trio não aparece:** só o lance é gravado.
- **Próximo na ordem:** cenas de entrada, intervalo e fim.

### Entrada em campo, intervalo e fim em 3D (28/12/2026)

A coreografia aprovada na 2.5D (16/12/2026), agora com os corpos da partida (`cenas3d.ts`).

- **Entrada (21 s):** o trio e os times saem do túnel, perfilam de frente para a câmera, ela passa pelos rostos, e o visitante cumprimenta o trio e cada um da casa.
- **Intervalo:** todos andam para o túnel, com a câmera atrás deles; depois abrem os números. Na volta, saem correndo do túnel para a saída de bola.
- **Fim:** quem ganhou se junta e festeja, depois aplaude a torcida; quem perdeu lamenta. No empate, os dois times se juntam no meio e aplaudem. Depois saem pelo túnel.
- **Caminhada própria:** a biblioteca de movimentos só tem corrida. O passo de caminhada, o corpo reto e as palmas são feitos no código.
- **Pular:** botão "Pular a cena", toque na tela ou barra de espaço. A opção das cenas que já existia vale também aqui, e "Menos movimento" desliga.
- **Dois erros achados no caminho, na zaga:** o ângulo de quem tem a bola era lido virado 90 graus, então a linha não sabia quando ele estava de costas; e, nas táticas que dobram a marcação, os dois podiam cercar pelo mesmo lado. Corrigidos. No confronto com a versão anterior, a diferença ficou dentro do erro.
- **Próximo na ordem:** disputa de pênaltis, que já existe no motor e precisa da cena.

### Disputa de pênaltis em 3D (28/12/2026)

A disputa já existia no motor; faltava a cena. A câmera está em `disputa3d.ts` e as reações, em `arbitro3d.ts`.

- **Antes da batida:** o batedor de frente, com a bola na marca. Na primeira cobrança e em toda cobrança que pode acabar com a disputa, a câmera passa antes pelos companheiros, abraçados no meio do campo.
- **A batida:** de trás da bola, como no pênalti do jogo.
- **Depois:** quem fez vibra e volta para os companheiros; quem perdeu lamenta, com o goleiro festejando. No erro e nas cobranças de suspense, a câmera ainda vai ao meio do campo, onde quem espera vibra ou lamenta no lugar (antes, o time inteiro corria para a bandeirinha a cada gol).
- **A decisiva:** quem decidiu corre para os companheiros, que vêm ao encontro dele, e a cena de fim segue dali, numa roda.
- **Erro corrigido, a festa errada:** o jogo decidido nos pênaltis terminava com a cena de empate. Agora festeja quem ganhou a disputa.
- **Erro corrigido, a espera:** a bola espalmada ou na trave deixava 4 segundos de espera até a cobrança valer como perdida. Agora ela acaba quando a bola se afasta do gol.
- **Placar:** ao lado das bolinhas aparece quantas cada time converteu.
- **Sem close no rosto:** os jogadores têm o rosto só sugerido, por decisão do dono (24/12/2026). A câmera mostra o corpo inteiro.
- **Próximo na ordem:** jogadas acrobáticas.

### Jogadas acrobáticas em 3D (28/12/2026)

Bicicleta, voleio e peixinho já estavam no motor com corpo, mas no jogo de verdade quase nunca davam em nada: em 35 tentativas medidas, um defensor ou o goleiro tirou a bola antes do contato em quase todas.

- **Ler se a bola vai sobrar:** antes de armar o gesto, ele olha quem sobe com ele e se o goleiro decidiu sair. Só pensa nisso com a bola já perto, e não no começo do voo.
- **Duelo com o marcador:** se o zagueiro sobe junto, conta o talento de quem arrisca (voleio, agilidade, impulsão e frieza) contra a cabeça, a impulsão e o desarme de quem marca.
- **Peixinho refeito:** ele chegava perto demais para mergulhar e nunca saía. Agora a corrida é calculada pelo próprio mergulho.
- **Replay próprio:** câmera baixa, de perto e de lado, quase parada no contato; depois ela vai com a bola.
- **Placa:** "Gol de bicicleta", "Gol de voleio" e "Gol de peixinho".
- **Erro corrigido, gol sem placa:** quando o goleiro ainda tocava na bola antes de ela entrar, a placa do gol não aparecia. Valia para qualquer gol.

| Times        | Ordem do técnico | Jogos | Tentativas | Contatos | Gols |
| ------------ | ---------------- | ----- | ---------- | -------- | ---- |
| 78 contra 78 | normal           | 50    | 4          | 2        | 1    |
| 95 contra 65 | normal           | 30    | 21         | 11       | 3    |
| 95 contra 65 | à vontade        | 30    | 52         | 36       | 6    |

A última linha foi medida um pouco antes do ajuste final do peixinho. Continua raro em time comum, como combinado, e o craque se destaca.

- **Próximo na ordem:** nome do jogador com a bola.

### Nome de quem está com a bola (28/12/2026)

- Uma etiqueta pequena acompanha o jogador, com a seta na cor do time. Com o passe no ar ela já vai para quem vai receber; com a bola solta, some.
- Também aparece em quem vai cobrar uma falta, um lateral ou um escanteio e em quem fez o gol. Não aparece no replay, nas cenas nem na disputa de pênaltis.
- Dá para desligar nas opções da partida ("Nome em cima de quem tem a bola"). O nome com o fôlego, no canto, continua.
- No replay, o canto mostrava quem ia dar a saída; agora ele some.
- **Próximo na ordem:** editor de aparência.

### Estudo de FC e PES no YouTube e linhas do impedimento (pedidos do dono, 28/12/2026)

- **Times compactos.** Medido pelo radar das partidas: os 20 de linha ocupam 36 m no FC, 34 m no PES e ocupavam 46 m no nosso. Agora são 38 m, com a zaga mais alta e a marcação mais perto. Os números estão em `docs/ESTUDO-YOUTUBE.md`.
- **Linhas do impedimento.** No replay, a imagem para no instante do passe. A linha azul passa por quem dá condição, a vermelha pela parte do corpo mais adiantada do atacante, o lado impedido escurece e aparece a distância ("Canela, impedido por 22 cm").
- **A linha prova o juiz.** Ele passou a decidir como no VAR: vale a parte do corpo mais perto do gol, sem os braços. É a mesma conta que desenha a linha (`impedimento3d.ts`). Antes ele olhava o centro do corpo.
- **Falta batida com gente perto demais.** Com os times mais juntos, o juiz às vezes liberava antes de todos saírem da distância. Agora espera até 8 segundos, e não 5.

### Movimentação natural (correção do dono, 28/12/2026)

- **Pedido:** "o objetivo é focar na movimentação, em como o jogo acontece, como os jogadores se movimentam". O estudo de FC e PES passou a olhar o campo todo, em quadros seguidos (`docs/ESTUDO-YOUTUBE.md`, segunda parte).
- **Andar existe:** a biblioteca de movimentos só tem corrida. Abaixo de 2,7 m/s entra uma caminhada própria, com o corpo reto (`passo3d.ts`). Perto da bola ele fica de joelhos dobrados, pronto para sair.
- **Ninguém congela:** na espera do lateral, da falta e do tiro de meta, todos andam em volta do lugar. A barreira, quem marca e o pênalti continuam no ponto.
- **Calma longe do lance:** quem está fora da jogada se ajeita andando ou trotando; o pique fica para quem dá opção, chega na área ou aperta.
- **Espaço entre companheiros:** dois do mesmo time se afastam quando ficam a menos de 6 m.
- **Conferido:** no confronto direto, o jogo novo não perde do antigo, e o 99 contra 50 segue em goleada (9,4 x 0).

### Jogar com ideia: impedimento, bola parada, juiz, domínio e comemoração (pedidos do dono, 29/12/2026)

- **Bola parada arrumada:** na falta e no impedimento, quem defende volta para o próprio campo, com a zaga perto da área e as linhas curtas; quem cobra fica todo em posição legal. Era isso que gerava um impedimento atrás do outro.
- **Noção de impedimento:** quem corre para as costas da zaga segura na linha, corre de lado e dispara quando o passe sai. Quem ficou adiantado volta na hora. Quem passa conta com os passos que o companheiro ainda vai dar.
- **Bandeirinha:** marca sempre o assistente do lado para onde o time do impedido ataca. Antes valia o lado do campo em que o lance caiu, e perto do meio dava o errado.
- **Juiz:** escolhe um lugar fora das linhas de passe e longe de quem joga, e desvia antes de chegar perto.
- **Domínio:** a bola dá a volta no corpo. O domínio entre as pernas saiu dos movimentos usados em jogo.
- **Decidir e ir:** quem tem a bola sustenta a escolha por um instante, em vez de mudar de ideia a cada passo. O passe duvidoso vale menos.
- **Jogadas combinadas:** a tabela existe de verdade (quem toca corre para o espaço, e o outro sabe que é para devolver), e a corrida nas costas procura o vão entre os zagueiros.
- **Cara a cara:** de perto o bom finalizador coloca a bola, e esconde o canto do goleiro. Entre dois craques, a vantagem é de quem chuta. O goleiro não ficou pior nos outros chutes.
- **Altura:** a do campo é a da ficha do jogador. Na página de teste todos tinham quase a mesma, inclusive os goleiros.
- **Comemorações:** seis, cada uma com o seu tempo (10 a 12 s) e com botão para pular; a câmera chega perto. Cada jogador tem a sua, sempre a mesma. A lista (`comemoracao3d.ts`) já está pronta para receber as que forem vendidas depois; a escolha entra junto com o editor de aparência.

### Quem está com a bola manda na jogada (pedidos do dono, 29/12/2026, manhã)

- **Coragem de conduzir:** a conta da chance de perder a bola foi refeita com o que acontece em campo. Ter gente perto não é perder a bola.
- **Campo aberto:** ele enxerga até uns 18 m à frente e vale o lugar aonde chega, não só o próximo passo. Quem achou o buraco na zaga segue nele.
- **Companheiro abre caminho:** quem está na frente de quem conduz abre para o lado; quem ia cruzar espera ele passar.
- **Bola colada na parada e no giro:** depende da técnica. Com domínio alto a sola segura; com domínio baixo a bola ainda escapa.

### Luz, clima e efeitos do 3D (aprovado pelo dono, 29/12/2026)

Lista que o dono trouxe: ruído procedural, mapa de normais, mapa de rugosidade, oclusão de ambiente, céu HDRI, sombras suaves, reflexo planar, dispersão de luz, partículas, luz volumétrica, desfoque de movimento e correção de cor. O dono aprovou todas, viu as imagens e mandou deixar definitivo. Como ficou:

- **Luz de base:** correção de cor por hora do dia, sombra que amacia, escurecido no contato com o chão, pele que deixa a luz passar na beirada e cada material com a sua rugosidade.
- **Gramado:** relevo, listras que mudam com o lado de onde se olha, desgaste na boca do gol e no meio, e lâminas de grama de verdade quando a câmera está baixa.
- **Dia, fim de tarde e noite:** o céu é desenhado por nós (sem imagem de fora) e também ilumina a cena. À noite acendem quatro torres e a cobertura, cada jogador tem quatro sombras, a arquibancada fica na penumbra e os celulares piscam.
- **Chuva:** gotas, respingos, campo molhado e poças que refletem a cena. **Neve:** flocos, campo coberto com as linhas varridas e bola laranja. **Neblina:** o fundo do estádio some.
- **Replay e comemoração:** o fundo sai de foco e quem corre deixa um rastro leve no replay; no gol, papel picado nas cores do time.
- **Fachos de luz recusados (dono, 29/12/2026):** os fachos dos refletores e as lâmpadas refletidas na grama pareciam laser. Saíram os dois: fica só o clarão em volta das lâmpadas.

**Como se escolhe:** na página de teste, hora e tempo, ou sorteio pela semente da partida (limpo 62%, chuva 22%, neblina 9%, neve 7%). No jogo, o clima vai seguir a cidade e a época do ano quando o motor novo assumir (etapa 6).

**O alvo é o PC da Steam:** o navegador é só para testar, e o celular vem depois, com uma versão mais leve se precisar. O jogo mira a qualidade alta.

**Opções de vídeo (pedido do dono, 29/12/2026):** como em qualquer jogo da Steam. Qualidade geral (automática, baixa, média, alta, ultra ou personalizada) e, à parte, resolução, sombras, reflexo na água, lâminas de grama, torcida e brilho e foco; limite de quadros (30, 60, 120, 144 ou o do monitor) e contador na tela. Tudo vale na hora. A automática começa na alta e desce sozinha se o computador não der conta. O cálculo da partida roda sempre a 100 passos por segundo, separado da imagem: os quadros não mudam o resultado, e entre um passo e outro a imagem é suavizada.

### O gramado pesa um pouco (pedido do dono, 29/12/2026)

Muda a decisão de o clima ser só visual. O dono quis a bola e os jogadores sentindo o gramado, desde que não passe de uns 5% da jogabilidade nem piore o jogo.

- **Molhado:** a bola rola uns 5% menos e quica mais baixo; a chuteira agarra um pouco menos.
- **Neve:** a bola rola uns 8% menos, quem freia ou vira correndo desliza um pouco e, de vez em quando, alguém perde o pé. O ágil escorrega bem menos, e quem está com a bola pisa com cuidado: ninguém a perde por isso.
- **Seco:** nada muda.

Medido em 43 pares de partidas com a mesma semente (metade no máximo, metade em 75), contra o seco:

|                          | Molhado            | Neve  |
| ------------------------ | ------------------ | ----- |
| Velocidade média da bola | -0,6%              | -1,2% |
| Corrida dos jogadores    | -0,5%              | -0,5% |
| Passes                   | +2,2% (margem 2,2) | +0,1% |
| Desarmes                 | -5,4% (margem 2,9) | -4,8% |
| Escorregões por jogo     | 1,9                | 4,7   |

Gols e finalizações variam demais de um jogo para o outro para medir 5% com essa amostra; nada indicou mudança clara.

### O corpo sem as pontas embaixo do braço (reclamação do dono, 29/12/2026)

A lateral do peito da camisa estava 60% presa ao osso do braço: quando ele abria o braço, o tronco ia atrás e formava uma ponta. Agora ela fica parada, a cava da manga subiu, o tronco ficou mais fino e a barra da camisa não briga mais com o calção.

### Abertura, menu, trilha e sons (pedidos do dono, 29/12/2026, para a reta final)

O PES 2013 é a grande referência do dono: para ele, o melhor jogo de futebol já feito. Muito do que ele imagina para o nosso vem de lá. Vale como inspiração de clima e de organização; nome, marca, arte, músicas e sons dele não entram.

- **Abertura:** nome da empresa, nome do jogo e um clipe da partida em 3D antes do menu, tudo com opção de pular.
- **Menu:** clássico, no espírito daquele, no lugar do menu cru de hoje. Entra junto com o visual novo de plantel, formação e menus, e a proposta vem antes como imagem.
- **Trilha:** músicas próprias, feitas pelo dono no Suno, tocando no menu e entre as partidas, com volume separado, nome da música na tela e botão de pular. Antes de vender: guardar o comprovante do plano que dá uso comercial.
- **Sons da partida:** refazer todos (apito, chute, trave, rede, torcida, gol, lamento, vaia). Hoje soam amadores. Só entram sons com licença que permita vender (domínio público, bibliotecas livres, gravados por nós): som tirado de outro jogo ou de transmissão tem dono, mesmo curto.
- **Quando:** depois da ordem já combinada (editor de aparência, 3D como padrão). Em seguida, uma releitura geral de tudo o que foi pedido e planejado, para achar o que falta e o que ficou para trás.

### Movimento contínuo, decisão um passo à frente e cenas com o corpo do jogo (pedido do dono, 29/12/2026)

O dono listou o que ainda travava a partida: cenas duras, bola enfiada que mata a corrida, câmera da falta parada, braço de assistente dobrado para trás, goleiro que não pula "para garantir", faltas demais, paradas bruscas, chute cruzado que entra fácil e insistência no drible contra o time inteiro. E perguntou por que o motor não fica tão esperto quanto FIFA e PES. A resposta foram três causas, e as duas primeiras foram atacadas aqui.

**1. O corpo não obedecia à cabeça.** Cada passo era um gesto pronto da biblioteca, e trocar de gesto custava velocidade. Agora a corrida é calculada (`passada3d.ts`): o pé de apoio fica preso na grama, o corpo inclina na arrancada, na freada e na curva, os braços vão contra as pernas e a cabeça segue a bola. O corpo muda de velocidade por aceleração (arranque, freio e curva saem dos atributos), e a bola é tocada na própria passada, sem parar. Os gestos ficaram para o que é gesto: chute, bote, cabeceio, defesa.

**2. Ele escolhia o melhor instante, e não a melhor jogada.** O passe agora vale também o que quem recebe consegue fazer depois. Um rival na frente é um contra um; dois ou mais são um muro, e insistir contra ele vale menos a cada segundo com a bola.

**3. Pesos ajustados à mão.** Fica para depois: jogos do motor contra ele mesmo para afinar os números sozinho.

- **Quem marca reage como gente:** segue o adversário com 0,14 s de atraso (o melhor) a 0,34 s (o pior). Na corrida reta não muda nada; na finta e na arrancada, ele vai um instante para o lado errado.
- **Tirar a bola sem falta:** cerca, ganha no ombro correndo ao lado ou espera a bola descolar. O carrinho virou último recurso.
- **Goleiro:** fica no meio do ângulo de quem chuta, chega mais perto quando o chute vem de lado, se abre com pernas e braços quando o atacante arma de perto e pula mesmo no que não alcança ou vai para fora.
- **Toque pesado:** quem não tem domínio às vezes deixa a bola fugir; o craque quase nunca.
- **Falta tática:** com a ordem ligada, ele segura ou tromba no contra-ataque. Não depende mais de acertar a chuteira do outro.
- **Braços com anatomia (`gesto3d.ts`):** o ombro tem limite, o braço nunca sobe por trás da cabeça, quem aponta usa o braço daquele lado e se vira antes. A bandeira troca de mão. O tiro de meta agora aponta para o campo dos dois lados.
- **Cenas:** usam o mesmo corpo do jogo. Na fila, cada um muda o peso de perna e olha em volta; no intervalo, saem cada um no seu ritmo; no fim, os campeões pulam abraçados numa roda e aplaudem, e quem perdeu fica de mãos na cabeça, na cintura ou no chão.
- **Câmera da falta e do pênalti (`falta3d.ts`):** vai com a bola até o gol e desliza para a da TV.

**O que ficou de fora, para a grande releitura:** o time muito mais fraco (65 contra 88) quase não finaliza; a troca de ideia de quem está com a bola ainda é alta (umas 2 por segundo); e a afinação automática dos pesos.

### Editor de aparência (pedido do dono, 29/12/2026)

Fica no editor de equipes, dentro da ficha do jogador ("Editar aparência em 3D"). O jogador aparece em 3D, gira com o mouse e muda na hora, parado, correndo ou comemorando.

- **O que dá para mudar:** 15 cortes de cabelo, cor livre, elástico e laço; barba com cor própria; pele, porte, ombros e barriga; manga curta, dobrada, comprida ou térmica, calça térmica, meia arriada, chuteira e sola; luvas curtas ou de punho longo; faixa fina ou larga, óculos, máscara, munhequeira; atadura no punho, no antebraço, na coxa e no joelho, de um lado ou dos dois; tatuagem em cada braço e antebraço, com sete desenhos e cor da tinta; e a comemoração de gol, entre dez.
- **Não muda a partida.** É só aparência: força, velocidade, altura e contato continuam vindo da ficha. O rosto segue apenas sugerido.
- **O que ninguém mexe é sugestão do jogo**, sempre a mesma para o mesmo jogador. Só o que a pessoa escolhe vai para a ficha, para os pacotes da comunidade e para a planilha (uma coluna, `aparencia`).
- **Peças que se atravessam não ficam juntas:** óculos e máscara; luva de punho longo com munhequeira ou atadura no punho; elástico só em cabelo preso.
- **Tatuagem é forma grande,** desenhada no pano que veste o braço (`tatuagem3d.ts`). Rosto, letra e traço fino não combinam com o corpo de facetas.
- **Peso:** o corpo tem uns 2.300 triângulos; um corte tem de 160 a 580, e um acessório, de 24 a 224. As peças entram na mesma malha. Só a tatuagem acrescenta uma, e só em quem tem.
- **Onde aparece:** em toda partida em 3D. A comemoração escolhida vale no motor com corpo, que entra no jogo na etapa 6.
- **Depois:** luvas de goleiro com formatos, uniforme com mais detalhes e as comemorações vendidas à parte.

### Corrida de gente, entrada em campo e zaga que corta o caminho (reclamação do dono, 30/12/2026)

O dono viu a versão com a corrida calculada e apontou: braço e perna fora de sincronia, corpo sem centro de gravidade ("boneco de posto") ao virar, entrada em campo robótica e zaga que deixa sempre os mesmos espaços. A referência é o PES 2013.

- **A corrida sai de gravações de pessoas.** Os ciclos de andar, trotar e correr vêm do acervo de captura de movimento da CMU (crédito em `CREDITOS.md`). Pés, quadril, tronco, cabeça e braços saem do mesmo passo, por isso andam juntos. As gravações não ficam no repositório: `ferramentas/mocap` lê o acervo e gera só a tabela que o jogo usa. O pique mais rápido (acima de 5 m/s) é esticado da corrida mais veloz gravada.
- **O corpo tem peso.** A força leva um instante para mudar de lado, e a inclinação, os ombros e a cabeça chegam aos poucos, sem balançar. Correndo, os ombros seguem o corpo e quem procura a bola é a cabeça.
- **Ninguém corre igual a ninguém.** Cada jogador tem o seu jeito fixo (giro dos ombros, braço mais solto ou mais fechado, passada um pouco mais curta ou mais longa).
- **Entrada em campo na ordem do PES 2013:** o túnel, os dois times andando em fila atrás do trio, a câmera passando pelos rostos de cada time e o cumprimento dos dois capitães, gravado com duas pessoas. A fila de cumprimentos saiu. Parado, cada um tem uma espera gravada diferente. A bandeira vai enrolada, apontando para baixo, e só abre na hora de marcar.
- **A zaga corre para onde a jogada vai, não para onde ela está.** Quem sai na bola é quem consegue se pôr primeiro entre ela e o gol, contando o tempo de chegada de cada um. Driblado o primeiro, o time manda outro na hora. Quem ficou para trás da bola recompõe correndo. Medidas em `ESTUDO-YOUTUBE.md`.
- **Mais leve.** Longe do lance, a pose sai 50 vezes por segundo em vez de 100, e a leitura da passada ficou mais barata.

### Estudar um assunto por vez, e a bola alta primeiro (pedido do dono, 30/12/2026)

- **Método:** os jogos de referência passam a ser vistos um assunto por vez, na ordem de `PLANO-DE-ESTUDOS.md`. Os pontos que ainda não estavam bons (lado oposto, entre as linhas, poucos gols entre times iguais, pique) são estudos dessa lista.
- **Dominar antes de saltar:** na bola alta, ele procura a primeira altura, do peito para baixo, em que chega antes de um rival. Só salta quando não dá, quando está na frente do gol ou quando precisa tirar da própria área.
- **O marcador às costas:** ele pode segurá-lo com o corpo e matar no peito. É força e domínio contra a força e a marcação do outro, decidido uma vez por bola.
- **Sem ganho em cabecear para a frente:** se a briga é no alto e longe do gol, ele ajeita no chão, para ele ou para um companheiro.
- **A matada:** a bola perde a força e desce um passo à frente de onde ele vai estar, sem atravessar o corpo. O quanto ela foge depende da força com que veio, de quanto ele se esticou, da velocidade, da pressão e do domínio de cada um. Ele acerta a corrida para chegar junto com a bola, diminui e segue.
- **O goleiro com a mão** põe a bola no chão antes, para ela chegar no pé.
- **Zagueiro que marca mal** percebe o caminho mais tarde e sai atrasado.
- **O relógio do placar começa em 0** e conta minutos completos. O gol aos 30 segundos continua sendo "no 1º minuto", como no futebol.
- **Replay de falta e de chute de longe:** a câmera fica atrás de quem bate e vai com a bola, com o gol na imagem.

### Bola na mão (pedido do dono, 30/12/2026)

- **O contato é de verdade:** a bola contra o osso do braço, onde ele está naquele instante (`mao3d.ts`).
- **O jogador evita:** quem tem frieza, domínio e reação tira o braço a tempo. Perto do próprio gol, com a bola na frente, o zagueiro cuidadoso põe os braços para trás; quem mata no peito os recolhe enquanto a bola desce.
- **O juiz decide pela Regra 12, sem sorteio:** contam contra o braço aberto, a mão acima do ombro e o chute ou cruzamento; contam a favor o braço colado, a corrida e o salto, e a bola que veio de muito perto. O mesmo lance dá sempre a mesma decisão, e ele não deixa passar por não ter visto.
- **Punição:** tiro livre direto, ou pênalti na própria área. Tirar com o braço um chute que ia no gol é amarelo na área e vermelho fora dela; cortar um ataque bom fora da área é amarelo. Há vantagem, como nas outras faltas.
- **Gol logo depois da mão** de quem o fez não vale, mesmo sem querer. A tela avisa por quê.
- Fora daqui: a mão intencional de propósito (o jogador que mete a mão para salvar o gol) e o goleiro que pega fora da área, que ainda não sai com a bola nas mãos.

### Marcação longe da bola (estudo 3, 31/12/2026)

- **Quem marca não larga o homem quando o passe sai para ele.** Era a causa de tanta gente receber livre: durante o voo da bola, quem ia receber passava a contar como dono dela, o marcador perdia o homem e voltava para a linha, e outro saía de longe. Agora ele é o primeiro a apertar e vai para onde a bola chega, do lado do gol.
- **A linha de zaga se estica quando há um atacante aberto do outro lado:** o lateral de lá fica alguns metros por dentro dele, entre ele e o gol, em vez de se juntar aos outros no meio.
- **O zagueiro com um homem à frente da linha sai até 6 m para encostar nele,** e volta quando ele vai embora. O vizinho fecha o espaço. Com alguém às costas, sai muito menos. O preço aceito: a linha fica menos reta do que antes.
- **Marca-se pelo lado do gol:** a escolha de quem pega quem conta o caminho até o ponto entre o atacante e o gol, e troca de homem quando o time todo anda menos.
- **Quem dispara nas costas da linha, com o passador livre,** leva o marcador junto. Com o passador apertado, a linha segura e deixa o impedimento.
- **O número de gols não era para mudar, e não mudou:** com tudo no máximo há um pouco mais de finalizações (9,9 para 11,2 por jogo), com os mesmos gols. Quantos gols saem entre times iguais é o estudo 4.

### Estudos 4 a 11, um depois do outro (pedido do dono, 31/12/2026)

- **Sem parar entre eles:** o que se arruma num estudo aparece nos outros, e o dono avalia tudo no fim da lista.
- **Proteger a bola é uma escolha:** com o marcador colado, ele compara correr, tocar e pôr o corpo no meio. Vale força e técnica contra força e desarme, e quem tem mais de um em cima segura menos.
- **Bola colada não convida ao bote:** quanto melhor a condução, mais longe do pé ela pode ficar sem ninguém se atirar.
- **A finta é do corpo e do atributo:** o lado fingido é sempre o contrário ao que ele vai. Só cai no chão quem é bem pior, e poucas vezes.
- **Último passe:** com um companheiro de frente para a zaga e com campo, quem está na linha arranca na hora, e o passe difícil dali vale o risco.
- **Cruzamento rasteiro** quando o caminho está aberto; pelo alto nos outros casos.
- **Gols entre times médios:** ficaram na mesma ordem do PES 2013 para o mesmo tempo de bola rolando, e por isso não foram empurrados para cima. Se o dono achar pouco, o caminho é criar mais chances, e não piorar o goleiro.
- **Faltas:** caíram de 5 para perto de 4 por jogo, porque há menos bote.

### Testes do dono na virada do ano: goleiro com os pés, lesão, giro, zaga presa e rede (01/01/2027)

- **Goleiro com os pés:** o recuo do companheiro era lido como chute, e ele ia com a mão (o que nem pode). Agora recebe com o pé, domina e sai jogando; apertado, procura alguém livre e, se não houver, tira dali. Quem é bom com os pés fica calmo com o rival mais perto. Quem recuou não corre mais atrás do próprio passe.
- **Quem conduz não para mais sozinho:** era a causa da sensação de "jogada ótima e, logo depois, uma muito ruim". Com a bola colada no pé, ele esperava ela andar; a grama freava a bola, ele freava com ela, e os dois paravam em campo aberto. Agora ele toca de novo. Foi a correção que mais mudou o jogo.
- **Lesão:** primeiro se vê a falta, o apito e ele no chão; o aviso vem uns dois segundos e meio depois. Com alguém machucado não há vantagem. Lesão sem falta também para o jogo.
- **Giro de 180 graus:** ele freia, crava o pé de fora, baixa o quadril, gira em cima do pé e sai empurrando o chão. O pé não desliza.
- **Zaga presa na área:** com um atacante deles esquecido lá atrás, a linha inteira ficava com ele. Agora ela sai correndo junta e o deixa impedido. Só volta por ele se a bola também voltar.
- **Rede do gol:** virou um pano de verdade, com nós ligados uns aos outros. Estica onde a bola bate, por dentro e por fora, a onda corre até as traves e o balanço morre aos poucos. No replay lento ela anda no tempo da bola.
- **Time fraco que chuta pouco e menos faltas:** o dono gostou dos dois. Ficam.
- **Repertório de jogadas (`pnpm jogadas`, `docs/JOGADAS.md`):** 21 situações montadas em campo sempre do mesmo jeito, com o que se espera de cada uma. A CI roda uma versão curta. Foi ele que achou o defeito de quem conduz. Toda reclamação nova do dono vira uma situação nova aqui.

### Vantagem, disputa lado a lado e braçadeira (testes do dono, 01/01/2027, madrugada)

- **Vantagem:** o apito soava no instante da falta, e só 0,9 segundo depois o juiz decidia. Nesse meio tempo o time que fez a falta podia seguir com a bola: parecia vantagem para quem errou, e depois virava falta para o outro lado. Agora:
  - quem errou ficou com a bola, ou quem sofreu caiu e ninguém chega nela: ele **apita em cerca de dois décimos**;
  - o time que sofreu continua com a bola: **sem apito**, ele corre com os dois braços esticados à frente, e aparece a placa "Vantagem";
  - se a vantagem não dá em nada em uns dois segundos (perde a bola, ela sai), ele apita e volta para o lugar da falta, com a placa "Falta: a vantagem não veio". Se houve chute ou o ataque avançou, a falta já foi usada.
- **Defensor que toma a frente e não pega a bola:** quem alcançava o atacante ficava correndo na fila atrás dele, ou à frente, sem nunca disputar. Agora ele emparelha o ombro e o corpo decide em um segundo ou dois: fica com a bola, ou leva o tranco e fica para trás. Se já tomou a frente, diminui em cima da bola e a toma. Quem tem mais técnica e força protege por mais tempo.
  - Medido em 10 jogos: corridas lado a lado de mais de 2,5 segundos foram de 1,5 para perto de zero por jogo com times no máximo. As bolas roubadas subiram de 17 para cerca de 25 por jogo; chutes e gols ficaram no mesmo lugar.
- **Braçadeira:** o capitão usa a faixa com a letra C no braço esquerdo, na entrada, no jogo e nos replays. Na carreira é o capitão escolhido pelo técnico; nos outros times, o líder do elenco. Se ele sai ou é expulso, a faixa passa para o seguinte. É ele também quem cumprimenta o outro capitão na entrada.

### Comandos dos jogadores (pedido do dono, 01/01/2027)

O dono escolheu a disposição dos botões do PES 2013 (tipo 1). O modo de controlar os jogadores continua planejado para depois, como extra pago; a parte que **recebe ordens** entrou agora no motor (`Ordem`, em `jogo3d.ts`), porque serve para testar cada ação.

| Controle (padrão Xbox) | Com a bola            | Sem a bola          | Teclado (proposta) |
| ---------------------- | --------------------- | ------------------- | ------------------ |
| Analógico esquerdo     | Mover                 | Mover               | Setas              |
| A                      | Passe curto           | Cercar o adversário | S                  |
| B                      | Passe longo           | Carrinho            | A                  |
| X                      | Chute                 | Pressão dos colegas | D                  |
| Y                      | Passe em profundidade | Sair com o goleiro  | W                  |
| RB                     | Acelerar              | Acelerar            | E                  |
| LB                     | Trocar de jogador     | Trocar de jogador   | Q                  |
| RT                     | Controles especiais   | Controles especiais | C                  |
| LT                     | Passe manual          | —                   | Z                  |

- **Já respondem a ordem:** correr, passe curto, passe longo, passe em profundidade, chute e tirar a bola dali. Quem executa é o corpo: o passe ainda pode sair torto, e o giro leva o tempo dele, conforme os atributos.
- **Falta:** as ordens de defesa (cercar, carrinho, pressão, goleiro), a força pelo tempo do botão, as fintas do botão especial e a tela de configurar botões.

### Trilha: uma entrada para cada tipo de competição (pedido do dono, 31/12/2026)

- **Mais de 20 músicas,** passando por metal, rock, post-hardcore e outros estilos. Podem chegar depois do lançamento, em pacotes.
- **Entradas em campo por tipo, e não por campeonato** (dono, 01/01/2027); competições do mesmo tipo usam a mesma:
  - Mundial de Seleções: a (3);
  - continental principal de clubes (Taça Europa Ouro, Taça Sul-América Ouro e equivalentes): a (1);
  - continental secundária de clubes (Pratas e Bronze): a sem número;
  - liga do país: a (2);
  - ainda sem música: copa nacional, continental de seleções e Mundial de Clubes com a Intercontinental. Uma para clássico e final é opcional.
- **As músicas tocam em todo lugar, como no PES 2013** (pedido do dono, 01/01/2027): menu, carreira, mercado, calendário e também montando o time, uma atrás da outra, sem recomeçar ao trocar de tela. Param quando a partida começa (entrada em campo e sons do estádio) e voltam depois dela.
- **Um botão só para trocar de música,** no controle e no teclado. Proposta: apertar o analógico direito, e a tecla M; nenhum dos dois é usado nos menus nem na lista de comandos acima.
- **Faltam 16 faixas:** 3 entradas, a de campeão e 12 cantadas. A Prancheta que já existe entra na roda como instrumental; a versão longa virou opcional. Os textos para gerar todas estão no documento da trilha.
- Os arquivos ficam com o dono até a reta final; não entram no repositório público.

### Mais modos online (ideias do dono, 01/01/2027, para discutir antes do lançamento)

Somam-se ao desenho de 10/12/2026 (o time da história no online). Nada é feito agora: a conversa acontece com o jogo lapidado.

- **Partida casual:** dois jogadores entram, cada um escolhe um time, e o sistema junta os dois ao acaso. Sem pontos, sem ranking. Já havia um "amistoso contra adversário sorteado" no desenho; a novidade é escolher qualquer time do jogo, e não o da história.
- **Copa na hora:** os jogadores entram, espera-se completar a chave, e as partidas vão uma atrás da outra até a final, com um vencedor. A discutir: premiação (ou liberar outro modo), quantos por chave, o que fazer quando alguém sai no meio e quanto tempo dura (com partidas de 10 minutos, 8 jogadores levam perto de 40 minutos e 16, perto de 50).
- **Modo de montar time com cartas,** no espírito do Ultimate Team, aproveitando as cartas que o jogo já tem. A definir: como se ganham as cartas, as premiações e os modos dentro dele.
  - **Evoluir os próprios jogadores** é o pedido mais antigo do dono para esse tipo de modo: partir do modelo que o FIFA lançou e melhorá-lo.
  - A discutir: o desenho atual diz que nada pago dá força. Pacotes de cartas pagos quebrariam isso e têm regras próprias em vários países (sorteio pago) e na Steam.

### Controle na mão, gravação da partida e os defeitos que ele achou jogando (pedidos do dono, 01/01/2027, tarde)

**Controle para testar.** O modo de controlar os jogadores continua sendo um produto para depois do lançamento. O que entrou agora é só na página de teste, para o dono sentir cada ação e mostrar o que está errado.

- Os botões são os do PES 2013, tipo 1 (`controle3d.ts`, no motor e na web), com teclado de reserva: setas, S passe curto, A longo, D chute, W profundidade, E correr, Q trocar, C bola colada, Z passe manual.
- Cada botão vira uma ordem para o corpo; quem executa ainda é o jogador, com os atributos dele. Os outros dez pensam sozinhos.
- Faltas, laterais, escanteios e tiros de meta são cobrados pela máquina, a não ser que a pessoa aperte o botão antes. Pênalti ainda é só da máquina.

**Gravação.** `gravacao3d.ts` guarda a semente, os times e o que a pessoa mandou em cada passo. Como o motor é determinístico, `reviver` joga a mesma partida de novo, e dá para ver o que cada um pensava. Share, touchpad ou Enter marcam "este lance saiu errado". As posições, cinco vezes por segundo, conferem se a partida revivida é a mesma.

**O que estava errado, com a medida (times com tudo em 99, salvo quando dito).**

| Defeito                          | Causa                                                                                 | Antes               | Agora                                    |
| -------------------------------- | ------------------------------------------------------------------------------------- | ------------------- | ---------------------------------------- |
| Goleiro espalma no meio da área  | só 55% das bolas do canto iam para fora; no resto, sempre para a frente               | 1,7 por jogo        | 0,1                                      |
| Bola desvia antes da mão         | o toque valia a até 55 cm da luva                                                     | até 79 cm           | 13 cm (a luva encosta)                   |
| Goleiro atrasado                 | reação de 0,16 s no melhor; pouca perna                                               |                     | 0,10 s no melhor; o fraco continua lento |
| Time se desmonta na pressão alta | a zaga subia até 25 m dentro do campo deles                                           | 17 bolas nas costas | 9                                        |
| Corre para cima de três          | "muro" só contava a partir de quase dois, e o toque para trás não valia mais por isso | perde 32%           | perde 13%                                |
| Não consegue frear com a bola    | sem toque para segurar, ele seguia a bola até ela parar                               | mais de 2,6 s       | 1,4 s do trote, 2,2 s do pique           |
| Sumiu o carrinho                 | era sorteio com chance minúscula                                                      | 0,5 a 2 por jogo    | 3 a 6                                    |

- **Quem espalma sempre tenta tirar dali**: por cima, pela linha de fundo ou para o lado vazio. Se consegue depende de `maos` (encaixe, reflexo e elasticidade), da força do chute e do quanto ele se esticou.
- **Carrinho é escolha**: o que salva (a fuga, o chute, a bola que escapou), a chance de pegar só a bola e o que custa errar (falta, pênalti, segundo amarelo, ficar no chão). Com o rival ainda na frente ele cerca e atrasa; só se joga quando o outro já escapou ou vai bater. Quem marca mal se engana mais nessa conta.
- **O muro só conta com a defesa montada**: no contra-ataque, com dois ou três para trás, quem conduz vai para cima.
- **A última linha não passa do meio do campo** para defender, e guarda distância quando o rival está com a bola livre à frente dela.
- **Apito do juiz** (`apito3d.ts`): quando a bola sai, na falta, no pênalti, no gol e em toda autorização. Os sons ainda são os de agora; a troca por sons melhores continua planejada.
- **Bateria de estilos e formações** (`pnpm estilos`, `docs/ESTILOS.md`): não existia, e foi por isso que a pressão alta passou despercebida.

### A resposta do controle (pedidos do dono, 02/01/2027, de madrugada)

O dono jogou o modo de controle com tudo no máximo: "eu estou controlando os jogadores, mas não sinto ainda que estou de verdade". As gravações dele confirmaram em números.

| Defeito na partida dele         | Causa                                                                           | Antes                | Agora (tudo em 99)                        |
| ------------------------------- | ------------------------------------------------------------------------------- | -------------------- | ----------------------------------------- |
| Passe que nunca sai             | a ordem vencia antes de o corpo achar um gesto inteiro                          | 30 de 87             | a ordem espera a bola e sempre sai        |
| Passe e chute demoram           | esperava a passada certa                                                        | 0,5 s, até 1,3 s     | perto de 0,2 s                            |
| Bola vai para outro lugar       | o motor trocava o passe por um "melhor", ou mirava um companheiro longe do rumo |                      | vai para onde a alavanca aponta           |
| Curva travada                   | o giro com a bola era limitado pelo que a máquina acha seguro                   | corpo torto em 29%   | 90° em 0,3 s; meia-volta em 0,4 a 0,6 s   |
| Com a bola fica lento           | teto fixo de velocidade com a bola para todos                                   | 62% do pique         | 99% no melhor; o limitado perde uns 12%   |
| Jogo age sozinho                | o motor escolhia cabeceio, jogada de efeito e saída do goleiro                  |                      | só o que a pessoa pede                    |
| Trocar de jogador escolhe longe | contava quem chega primeiro                                                     | 2º ao 10º mais perto | o mais perto; de novo, o segundo; e volta |

- **Os atributos continuam valendo**: agilidade muda quanto o corpo vira, acelera e freia; técnica muda de quanto em quanto tempo ele toca na bola e quanto perde de velocidade com ela. O 99 é o teto da fluidez, não o padrão.
- **Alavanca direita**: sem a bola, passa para o jogador daquele lado de quem está na mão (como no FIFA); com a bola, joga na frente naquele rumo.
- **Jogar na frente e arrancar**: dois toques no correr (como no PES) ou a alavanca direita (como no FC). Quem conduz corre solto até alcançá-la, e um adversário pode chegar antes.
- **Goleiro**: recuou, é a pessoa quem joga com ele, com o pé ou com a mão (A lança, B e X chutam longe, Y põe no chão). Ela tem uns 6 s com a bola nas mãos; depois a máquina repõe.
- **Bola parada nossa**: falta, escanteio, lateral, tiro de meta e pênalti são cobrados pela pessoa. Uma seta no chão mostra a mira. O juiz espera 14 s depois do apito.
- **Bola parada deles**: ela escolhe e posiciona quem quiser, e cada um fica onde foi deixado, dentro da distância da regra.
- **Pênalti**: a alavanca escolhe o canto, batendo e defendendo. Solta, a máquina escolhe.
- **Os companheiros não jogam por ela**: quem rouba ou corta a bola no chão domina e entrega o lance. De cabeça ele ainda afasta sozinho, porque ela está com outro na mão nessa hora.
- **Quem está na mão responde um pouco mais** do que o mesmo jogador com a máquina: entre o olho e o botão já se perde um tempo que a máquina não perde.
- **Conferido com as gravações dele**: jogando os mesmos comandos no motor novo, todo passe pedido com a bola no pé sai. Os que não saem foram pedidos com a bola longe, parada ou já perdida.
- **Câmera da bola parada** (`aberta3d.ts`): com o controle na mão ela não muda de lado. Abre com a área inteira e acompanha a bola depois da batida. Com o goleiro repondo, mostra até o meio do campo.
- **Falta fazer**: cara a cara com o goleiro, com os dois em 95, o atacante marca perto de 1 em cada 4. Já era assim desde que os goleiros ficaram mais rápidos; o pedido é que o atacante leve vantagem. Faltam a cavadinha e o drible no goleiro. A máquina também ainda não joga a bola na frente para arrancar.

### Especialidades à vista, superchute e os times do teste (pedidos do dono, 02/01/2027, de madrugada)

**Ícone em cima da cabeça.** No FC, a marca do PlayStyle aparece em cima do jogador quando ele a usa. As nossas 31 especialidades já pesavam nas contas da partida nova, mas nada aparecia, e os times do teste quase não as tinham (com "tudo no máximo", nenhuma).

- Cada especialidade tem um desenho próprio, num losango da cor do nível: bronze, prata ou ouro (`IconeDaEspecialidade.tsx`).
- Ele surge por 1,6 s em cima de quem usou a especialidade num lance, dos dois times (`habilidade3d.ts`). Se o rival a anula, não aparece.
- As de corpo (velocista, explosão, incansável) só contam com a bola ou no pé a pé com quem a tem, e uma vez a cada 18 s por jogador. Dá perto de 125 por partida, uma a cada 4 a 5 segundos.
- O cartão de quem está com a bola mostra todas as que ele tem. A opção "especialidades na partida" desliga tudo.

**Três chutes no controle.** As combinações partem do FC 26 (superchute em L1 + R1) e do PES 2013 (cavadinha em L1, colocado em R2).

| Chute      | Botões          | O que muda                                                                               | Especialidade  |
| ---------- | --------------- | ---------------------------------------------------------------------------------------- | -------------- |
| Superchute | L1 + R1 + chute | arma a perna por uns 0,3 s a mais, sai 30% a 40% mais forte; a câmera chega perto        | Bomba          |
| Cavadinha  | L1 + chute      | a bola mais rápida que passa por cima do goleiro e ainda cai no gol; boa quando ele saiu | nenhuma        |
| Colocado   | R2 + chute      | menos força, curva e canto fechado; o goleiro lê pior o corpo de quem bate               | Chute colocado |

- Medido a 16 m, sem marcador, com batedor e goleiro em 99: normal 40% de gol, superchute 60%, colocado 32%, cavadinha 37%. Com os dois em 80: 47%, 60%, 60% e 22%.
- Armar o superchute custa tempo: com o goleiro ou um zagueiro em cima, ele perde a bola antes de bater.
- A máquina também usa o superchute, de longe e com espaço, se tem potência; e a cavadinha, se tem frieza e técnica.

**Times do teste.** Saíram os dois times inventados. Entraram o Madrid Blanco e o Barcelona Azulgrana do nosso banco, com os nomes do jogo (`packages/banco/scripts/times-de-teste.ts` grava o arquivo). O padrão agora é "Como eles são"; "Tudo no máximo" continua, com as especialidades de cada um.

### Plantel, formação e menus com o 3D (pedido do dono, 26/12/2026, para conversar depois)

- **O jogo inteiro reflete a partida em 3D:** plantel, formação e menus mudam de visual, agora que os jogadores existem em 3D.
- **O rosto dos jogadores aparece** no plantel como na imagem do FC que o dono mandou quando o banco de reservas virou fileiras (veja "Reservas e fora da lista em grade", 13/12/2026).
- **A combinar com o dono antes de fazer:** como fica o rosto, já que até aqui a decisão era não ter rosto definido. A ideia vem como imagem para ele aprovar.

### Só o 3D, em tela cheia (pedido do dono, 25/12/2026)

- **Só o 3D.** Saem o mini-campo como modo, a 2.5D, o modo texto e a escolha entre eles. Entra na etapa 6, quando o motor novo assumir (antes disso, o dono ficaria só com o 3D antigo).
- **Uma velocidade, a real,** mais o botão de pular a partida (no meio do jogo, continua do placar em que estava).
- **Tela cheia desde o começo,** com placar e opções por cima do campo. Entra na etapa 4, junto com a ligação das telas, para não ligar tudo na tela atual e refazer depois. Sempre visível: placar, minuto e quem está com a bola. Aparece ao mexer e some sozinho: câmera, pausa e sair. Abre por cima do campo: tática, trocas e estatísticas. No celular, deitado.
- **Em aberto:** um terceiro botão, "melhores momentos", porque uma partida em tempo real dura uns 10 minutos.
