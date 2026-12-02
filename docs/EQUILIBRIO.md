# Equilíbrio das táticas

Gerado por `pnpm equilibrio` (motor 0.55.0, 100 jogos por par de estilos, 129 s). Times de mesma força (sorteada de 60 a 80), metade dos jogos com cada um em casa, sem o técnico da CPU (cada time fica no estilo até o fim). Aproveitamento = pontos feitos sobre os possíveis.

Meta: nenhum estilo acima de 55% contra todos, e cada um com pelo menos um confronto ruim. Todos dentro da meta.

| Estilo              | Aproveitamento | Gols feitos por jogo | Gols sofridos por jogo | Pior confronto       |
| ------------------- | -------------- | -------------------- | ---------------------- | -------------------- |
| Ataque total        | 50%            | 1.59                 | 1.35                   | Posse de bola (35%)  |
| Ligação direta      | 49%            | 1.28                 | 1.18                   | Contra-ataque (43%)  |
| Pressão alta        | 48%            | 1.40                 | 1.39                   | Ligação direta (39%) |
| Jogo pelas pontas   | 46%            | 1.26                 | 1.28                   | Ataque total (40%)   |
| Posse de bola       | 45%            | 1.08                 | 1.13                   | Retranca (35%)       |
| Retranca            | 45%            | 1.08                 | 1.11                   | Ataque total (39%)   |
| Contra-ataque       | 45%            | 1.15                 | 1.16                   | Ataque total (37%)   |
| Equilibrado         | 44%            | 1.19                 | 1.27                   | Ataque total (38%)   |
| Segurar o resultado | 41%            | 0.93                 | 1.11                   | Ligação direta (34%) |

Os estilos defensivos (Retranca, Segurar o resultado) somam menos pontos num jogo equilibrado de 0 a 0: foram feitos para segurar um placar ou um adversário mais forte.

## Matriz (aproveitamento da linha contra a coluna)

|                     | Ataque total | Ligação direta | Pressão alta | Jogo pelas pontas | Posse de bola | Retranca | Contra-ataque | Equilibrado | Segurar o resultado |
| ------------------- | ------------ | -------------- | ------------ | ----------------- | ------------- | -------- | ------------- | ----------- | ------------------- |
| Ataque total        | –            | 47%            | 42%          | 54%               | 35%           | 55%      | 57%           | 55%         | 58%                 |
| Ligação direta      | 45%          | –              | 54%          | 48%               | 51%           | 52%      | 43%           | 45%         | 57%                 |
| Pressão alta        | 51%          | 39%            | –            | 49%               | 41%           | 51%      | 49%           | 52%         | 49%                 |
| Jogo pelas pontas   | 40%          | 46%            | 44%          | –                 | 50%           | 42%      | 51%           | 45%         | 48%                 |
| Posse de bola       | 57%          | 44%            | 52%          | 42%               | –             | 35%      | 45%           | 48%         | 41%                 |
| Retranca            | 39%          | 41%            | 41%          | 48%               | 56%           | –        | 41%           | 48%         | 49%                 |
| Contra-ataque       | 37%          | 49%            | 43%          | 40%               | 47%           | 52%      | –             | 46%         | 48%                 |
| Equilibrado         | 38%          | 45%            | 41%          | 50%               | 45%           | 43%      | 46%           | –           | 44%                 |
| Segurar o resultado | 35%          | 34%            | 45%          | 42%               | 48%           | 39%      | 38%           | 47%         | –                   |
