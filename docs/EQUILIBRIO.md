# Equilíbrio das táticas

Gerado por `pnpm equilibrio` (motor 0.82.0, 100 jogos por par de estilos, 144 s). Times de mesma força (sorteada de 60 a 80), metade dos jogos com cada um em casa, sem o técnico da CPU (cada time fica no estilo até o fim). Aproveitamento = pontos feitos sobre os possíveis.

Meta: nenhum estilo acima de 55% contra todos, e cada um com pelo menos um confronto ruim. Todos dentro da meta.

| Estilo              | Aproveitamento | Gols feitos por jogo | Gols sofridos por jogo | Pior confronto       |
| ------------------- | -------------- | -------------------- | ---------------------- | -------------------- |
| Pressão alta        | 52%            | 1.41                 | 1.18                   | Posse de bola (35%)  |
| Ataque total        | 50%            | 1.52                 | 1.39                   | Posse de bola (36%)  |
| Ligação direta      | 48%            | 1.26                 | 1.13                   | Ataque total (37%)   |
| Jogo pelas pontas   | 47%            | 1.14                 | 1.15                   | Pressão alta (42%)   |
| Retranca            | 44%            | 0.89                 | 0.97                   | Ligação direta (35%) |
| Equilibrado         | 44%            | 1.06                 | 1.17                   | Pressão alta (31%)   |
| Posse de bola       | 43%            | 1.03                 | 1.12                   | Contra-ataque (34%)  |
| Contra-ataque       | 42%            | 0.99                 | 1.07                   | Ataque total (31%)   |
| Segurar o resultado | 41%            | 0.83                 | 0.98                   | Ataque total (33%)   |

Os estilos defensivos (Retranca, Segurar o resultado) somam menos pontos num jogo equilibrado de 0 a 0: foram feitos para segurar um placar ou um adversário mais forte.

## Matriz (aproveitamento da linha contra a coluna)

|                     | Pressão alta | Ataque total | Ligação direta | Jogo pelas pontas | Retranca | Equilibrado | Posse de bola | Contra-ataque | Segurar o resultado |
| ------------------- | ------------ | ------------ | -------------- | ----------------- | -------- | ----------- | ------------- | ------------- | ------------------- |
| Pressão alta        | –            | 53%          | 56%            | 51%               | 50%      | 61%         | 35%           | 56%           | 52%                 |
| Ataque total        | 40%          | –            | 56%            | 46%               | 53%      | 49%         | 36%           | 61%           | 61%                 |
| Ligação direta      | 38%          | 37%          | –              | 42%               | 53%      | 52%         | 56%           | 52%           | 52%                 |
| Jogo pelas pontas   | 42%          | 47%          | 48%            | –                 | 46%      | 47%         | 49%           | 53%           | 42%                 |
| Retranca            | 43%          | 42%          | 35%            | 43%               | –        | 47%         | 53%           | 44%           | 47%                 |
| Equilibrado         | 31%          | 47%          | 41%            | 44%               | 44%      | –           | 55%           | 39%           | 49%                 |
| Posse de bola       | 57%          | 58%          | 36%            | 44%               | 35%      | 38%         | –             | 34%           | 43%                 |
| Contra-ataque       | 35%          | 31%          | 37%            | 38%               | 44%      | 51%         | 56%           | –             | 46%                 |
| Segurar o resultado | 40%          | 33%          | 40%            | 48%               | 36%      | 42%         | 45%           | 41%           | –                   |
