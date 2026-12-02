/**
 * Matriz de confrontos dos estilos prontos (17c) e grava docs/EQUILIBRIO.md.
 * Uso: pnpm equilibrio [jogos por par]
 */
import { writeFileSync } from "node:fs";
import { format } from "prettier";
import { ENGINE_VERSION } from "../src/index";
import { aproveitamentoNoConfronto, medirEquilibrio } from "../src/partida/equilibrio";

const NOMES: Record<string, string> = {
  equilibrado: "Equilibrado",
  posse: "Posse de bola",
  "contra-ataque": "Contra-ataque",
  "pressao-alta": "Pressão alta",
  "pelas-pontas": "Jogo pelas pontas",
  "ligacao-direta": "Ligação direta",
  retranca: "Retranca",
  "ataque-total": "Ataque total",
  segurar: "Segurar o resultado",
};

const porPar = Number(process.argv[2] ?? 100);
const inicio = performance.now();
const e = medirEquilibrio(porPar);
const segundos = (performance.now() - inicio) / 1000;
const pct = (v: number) => `${Math.round(v * 100)}%`;
const ordem = [...e.estilos].sort(
  (a, b) => (e.aproveitamento[b] ?? 0) - (e.aproveitamento[a] ?? 0),
);
const resumo = ordem.map((a) => {
  const lista = Object.values(e.confrontos[a]!);
  const gp = lista.reduce((s, c) => s + c.golsPro, 0);
  const gc = lista.reduce((s, c) => s + c.golsContra, 0);
  const jogos = lista.reduce((s, c) => s + c.jogos, 0);
  const outros = e.estilos.filter((b) => b !== a);
  const pior = outros.reduce((x, b) =>
    aproveitamentoNoConfronto(e, a, b) < aproveitamentoNoConfronto(e, a, x) ? b : x,
  );
  return `| ${NOMES[a]} | ${pct(e.aproveitamento[a] ?? 0)} | ${(gp / jogos).toFixed(2)} | ${(gc / jogos).toFixed(2)} | ${NOMES[pior]} (${pct(aproveitamentoNoConfronto(e, a, pior))}) |`;
});
const cabecalho = `| | ${ordem.map((b) => NOMES[b]).join(" | ")} |`;
const separador = `| --- | ${ordem.map(() => "---").join(" | ")} |`;
const matriz = ordem.map(
  (a) =>
    `| ${NOMES[a]} | ${ordem.map((b) => (a === b ? "–" : pct(aproveitamentoNoConfronto(e, a, b)))).join(" | ")} |`,
);
const acima = ordem.filter((a) => (e.aproveitamento[a] ?? 0) > 0.55);
const texto = `# Equilíbrio das táticas

Gerado por \`pnpm equilibrio\` (motor ${ENGINE_VERSION}, ${porPar} jogos por par de estilos, ${segundos.toFixed(0)} s). Times de mesma força (sorteada de 60 a 80), metade dos jogos com cada um em casa, sem o técnico da CPU (cada time fica no estilo até o fim). Aproveitamento = pontos feitos sobre os possíveis.

Meta: nenhum estilo acima de 55% contra todos, e cada um com pelo menos um confronto ruim. ${acima.length ? `**Acima da meta:** ${acima.map((a) => NOMES[a]).join(", ")}.` : "Todos dentro da meta."}

| Estilo | Aproveitamento | Gols feitos por jogo | Gols sofridos por jogo | Pior confronto |
| --- | --- | --- | --- | --- |
${resumo.join("\n")}

Os estilos defensivos (Retranca, Segurar o resultado) somam menos pontos num jogo equilibrado de 0 a 0: foram feitos para segurar um placar ou um adversário mais forte.

## Matriz (aproveitamento da linha contra a coluna)

${cabecalho}
${separador}
${matriz.join("\n")}
`;
writeFileSync(
  new URL("../../../docs/EQUILIBRIO.md", import.meta.url),
  await format(texto, { parser: "markdown" }),
);
console.log(`docs/EQUILIBRIO.md gravado (${segundos.toFixed(0)} s).`);
