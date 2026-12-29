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
