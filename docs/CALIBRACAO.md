# Calibração do motor de partida

Gerado por `pnpm calibrar` (motor 0.59.0, 10.000 jogos, 437 s). Metade dos jogos é entre times de força igual (sorteada de 55 a 82); a outra metade tem um favorito com 10 de força a mais, metade das vezes em casa. Os times usam atributos gerados pela força, como os do banco.

| Medida                        | Motor | Meta          | Situação |
| ----------------------------- | ----- | ------------- | -------- |
| Gols por jogo                 | 2.47  | 2.4 a 2.85    | dentro   |
| Vitórias do mandante          | 43.9% | 41.0% a 50.0% | dentro   |
| Empates                       | 27.7% | 23.0% a 31.0% | dentro   |
| Vitórias do visitante         | 28.4% | 23.0% a 33.0% | dentro   |
| Jogos 0 x 0                   | 8.2%  | 5.0% a 11.0%  | dentro   |
| Chutes por time               | 14.18 | 10 a 16       | dentro   |
| Chutes no gol por time        | 4.42  | 3.8 a 5.8     | dentro   |
| Escanteios por jogo           | 8.95  | 7.5 a 11.5    | dentro   |
| Faltas por jogo               | 27.52 | 19 a 29       | dentro   |
| Amarelos por jogo             | 4.45  | 2.8 a 5.5     | dentro   |
| Vermelhos por jogo            | 0.29  | 0.08 a 0.3    | dentro   |
| Pênaltis por jogo             | 0.35  | 0.18 a 0.4    | dentro   |
| Impedimentos por jogo         | 3.56  | 2.8 a 5.5     | dentro   |
| Gols de atacantes             | 66.5% | 50.0% a 78.0% | dentro   |
| Jogos com hat-trick           | 2.1%  | 0.0% a 3.5%   | dentro   |
| Favorito (+10 de força) vence | 72.0% | 55.0% a 72.0% | dentro   |

Todas as medidas dentro das metas.

As metas vêm de médias de primeiras divisões (Brasileirão e grandes ligas europeias) e ficam em `packages/engine/src/partida/calibracao.ts`.
