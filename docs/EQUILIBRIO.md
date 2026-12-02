# Equilíbrio das táticas

Gerado por `pnpm equilibrio` (motor 0.56.0, 100 jogos por par de estilos, 127 s). Times de mesma força (sorteada de 60 a 80), metade dos jogos com cada um em casa, sem o técnico da CPU (cada time fica no estilo até o fim). Aproveitamento = pontos feitos sobre os possíveis.

Meta: nenhum estilo acima de 55% contra todos, e cada um com pelo menos um confronto ruim. Todos dentro da meta.

| Estilo              | Aproveitamento | Gols feitos por jogo | Gols sofridos por jogo | Pior confronto       |
| ------------------- | -------------- | -------------------- | ---------------------- | -------------------- |
| Ligação direta      | 50%            | 1.32                 | 1.17                   | Ataque total (43%)   |
| Ataque total        | 50%            | 1.59                 | 1.43                   | Posse de bola (38%)  |
| Contra-ataque       | 50%            | 1.19                 | 1.10                   | Ataque total (39%)   |
| Pressão alta        | 46%            | 1.38                 | 1.35                   | Posse de bola (31%)  |
| Jogo pelas pontas   | 46%            | 1.18                 | 1.15                   | Ataque total (38%)   |
| Equilibrado         | 45%            | 1.18                 | 1.24                   | Contra-ataque (41%)  |
| Posse de bola       | 43%            | 1.13                 | 1.17                   | Retranca (30%)       |
| Retranca            | 43%            | 0.99                 | 1.12                   | Contra-ataque (33%)  |
| Segurar o resultado | 40%            | 0.99                 | 1.20                   | Ligação direta (31%) |

Os estilos defensivos (Retranca, Segurar o resultado) somam menos pontos num jogo equilibrado de 0 a 0: foram feitos para segurar um placar ou um adversário mais forte.

## Matriz (aproveitamento da linha contra a coluna)

|                     | Ligação direta | Ataque total | Contra-ataque | Pressão alta | Jogo pelas pontas | Equilibrado | Posse de bola | Retranca | Segurar o resultado |
| ------------------- | -------------- | ------------ | ------------- | ------------ | ----------------- | ----------- | ------------- | -------- | ------------------- |
| Ligação direta      | –              | 43%          | 43%           | 46%          | 51%               | 55%         | 54%           | 51%      | 61%                 |
| Ataque total        | 52%            | –            | 51%           | 45%          | 53%               | 49%         | 38%           | 55%      | 57%                 |
| Contra-ataque       | 47%            | 39%          | –             | 48%          | 40%               | 50%         | 56%           | 59%      | 56%                 |
| Pressão alta        | 49%            | 48%          | 46%           | –            | 48%               | 52%         | 31%           | 48%      | 47%                 |
| Jogo pelas pontas   | 41%            | 38%          | 51%           | 43%          | –                 | 47%         | 51%           | 50%      | 46%                 |
| Equilibrado         | 42%            | 43%          | 41%           | 43%          | 42%               | –           | 50%           | 50%      | 47%                 |
| Posse de bola       | 36%            | 54%          | 38%           | 61%          | 39%               | 42%         | –             | 30%      | 45%                 |
| Retranca            | 38%            | 38%          | 33%           | 43%          | 42%               | 42%         | 60%           | –        | 48%                 |
| Segurar o resultado | 31%            | 34%          | 37%           | 46%          | 43%               | 44%         | 46%           | 41%      | –                   |
