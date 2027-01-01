/**
 * Roda o repertório de jogadas do motor com corpo e a partida inteira na régua dos jogos estudados, mostra a
 * tabela e grava docs/JOGADAS.md.
 * Uso: pnpm jogadas [vezes por jogada] [notas, separadas por vírgula] [partidas inteiras]
 */
import { writeFileSync } from "node:fs";
import { format } from "prettier";
import { medirJogada, medirPartidas, REGUA, REPERTORIO } from "../src/futebol3d/repertorio3d";

const vezes = Number(process.argv[2] ?? 20);
const notas = (process.argv[3] ?? "70,95").split(",").map(Number);
const partidas = Number(process.argv[4] ?? 6);
const pc = (x: number) => `${Math.round(100 * x)}%`;

const linhas = [
  "# Repertório de jogadas",
  "",
  `Gerado por \`pnpm jogadas\`: cada jogada é montada no campo ${vezes} vezes, entre times iguais. "Certo" é o que se espera dela; "errado" é o que não pode acontecer muito.`,
  "",
  "| Jogada | O que se espera | Nota | Certo | Errado | Na faixa | O que aconteceu |",
  "| --- | --- | --- | --- | --- | --- | --- |",
];
let fora = 0;
for (const r of REPERTORIO)
  for (const nota of notas) {
    const m = medirJogada(r, nota, vezes);
    if (!m.passou) fora++;
    const conta = Object.entries(m.conta)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([k, n]) => `${k} (${n})`)
      .join(", ");
    linhas.push(
      `| ${m.nome} | ${m.espera} | ${nota} | ${pc(m.certo)} (mín. ${pc(r.certo)}) | ${pc(m.errado)} (máx. ${pc(r.errado)}) | ${m.passou ? "sim" : "**não**"} | ${conta} |`,
    );
    console.log(`${m.passou ? "ok  " : "FORA"} ${nota} ${m.nome}: certo ${pc(m.certo)}, errado ${pc(m.errado)} [${conta}]`); // prettier-ignore
  }
if (partidas > 0) {
  linhas.push("", "## A partida inteira", "", `A cada 500 segundos de bola rolando, somando os dois times (${partidas} partidas por nota).`, "", "| Nota | Chutes | Gols | Desarmes | Passes certos |", "| --- | --- | --- | --- | --- |"); // prettier-ignore
  const faixa = (k: keyof typeof REGUA, f = (x: number) => String(x)) =>
    `${f(REGUA[k][0])} a ${f(REGUA[k][1])}`;
  linhas.push(
    `| jogos estudados | ${faixa("chutes")} | ${faixa("gols")} | ${faixa("desarmes")} | ${faixa("passes", pc)} |`,
  );
  for (const nota of notas) {
    const m = medirPartidas(nota, partidas);
    const l = `| ${nota} | ${m.chutes.toFixed(1)} | ${m.gols.toFixed(1)} | ${m.desarmes.toFixed(1)} | ${pc(m.passes)} |`;
    linhas.push(l);
    console.log(l);
  }
}
writeFileSync(
  new URL("../../../docs/JOGADAS.md", import.meta.url),
  await format(linhas.join("\n") + "\n", { parser: "markdown" }),
);
console.log(fora ? `${fora} fora da faixa` : "Tudo na faixa");
