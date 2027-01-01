/**
 * Joga cada estilo pronto em cada formação contra um time equilibrado do mesmo nível, mostra a tabela e grava
 * docs/ESTILOS.md.
 * Uso: pnpm estilos [partidas por combinação] [nota] [formações, separadas por vírgula]
 */
import { writeFileSync } from "node:fs";
import { format } from "prettier";
import type { Formacao } from "../src/partida/formacoes";
import { ESTILOS_PRONTOS } from "../src/partida/tatica";
import { LIMITE_NAS_COSTAS, medirEstilo } from "../src/futebol3d/estilos3d";

const partidas = Number(process.argv[2] ?? 4);
const nota = Number(process.argv[3] ?? 99);
const formacoes = (process.argv[4] ?? "4-4-2,4-3-3,3-5-2,4-2-3-1").split(",") as Formacao[];
const n = (x: number) => x.toFixed(1);

const linhas = [
  "# Estilos e formações",
  "",
  `Gerado por \`pnpm estilos\`: cada combinação joga ${partidas} partidas contra um 4-3-3 equilibrado do mesmo nível (nota ${nota}). "Nas costas" é quantas vezes por jogo eles ficaram com a bola do meio para cá com no máximo um dos nossos atrás dela.`,
  "",
  "| Estilo | Formação | Gols | Chutes | Nas costas | Passes certos | No limite |",
  "| --- | --- | --- | --- | --- | --- | --- |",
];
let fora = 0;
for (const e of ESTILOS_PRONTOS)
  for (const f of formacoes) {
    const m = medirEstilo(e, f, nota, partidas);
    const bom = m.nasCostas <= LIMITE_NAS_COSTAS[e];
    if (!bom) fora++;
    const l = `| ${e} | ${f} | ${n(m.golsPro)} a ${n(m.golsContra)} | ${n(m.chutesPro)} a ${n(m.chutesContra)} | ${n(m.nasCostas)} (máx. ${LIMITE_NAS_COSTAS[e]}) | ${Math.round(100 * m.passes)}% | ${bom ? "sim" : "**não**"} |`;
    linhas.push(l);
    console.log(l);
  }
writeFileSync(
  new URL("../../../docs/ESTILOS.md", import.meta.url),
  await format(linhas.join("\n") + "\n", { parser: "markdown" }),
);
console.log(fora ? `${fora} fora do limite` : "Tudo no limite");
