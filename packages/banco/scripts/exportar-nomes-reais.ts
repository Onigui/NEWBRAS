/**
 * Exporta o banco com os nomes reais como um pacote do editor, para uso pessoal (decisão de
 * 08/12/2026). O jogo tem nomes genéricos com os MESMOS ids; importar este pacote no
 * editor devolve os nomes reais de clubes, estádios, jogadores, técnicos e competições.
 * Não grava nada dentro do repositório: a saída vai para a pasta informada.
 * Uso: pnpm --filter @newbras/banco exec tsx scripts/exportar-nomes-reais.ts <pasta>
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import {
  exportarClubesCsv,
  exportarJogadoresCsv,
  lerPatch,
  type PatchEntrada,
} from "@newbras/data";
import { montarBanco } from "../src/montar";

const pasta = process.argv[2];
if (!pasta) throw new Error("Informe a pasta de saída (fora do repositório).");
const saida = resolve(pasta);
if (saida.startsWith(resolve(import.meta.dirname, "..", "..", ".."))) {
  throw new Error("A saída não pode ficar dentro do repositório.");
}
mkdirSync(saida, { recursive: true });

const banco = montarBanco({ nomesReais: true });
const hoje = banco.meta.atualizadoEm;
const pacote: PatchEntrada = {
  formato: banco.formato,
  meta: {
    id: "pessoal/nomes-reais",
    nome: "Nomes reais (uso pessoal)",
    versao: banco.meta.versao,
    atualizadoEm: hoje,
    descricao:
      "Clubes, estádios, jogadores, técnicos, seleções e competições com os nomes reais. Uso pessoal: não distribuir.",
    estende: banco.meta.id,
  },
  paises: banco.paises,
  estados: banco.estados,
  datasFifa: banco.datasFifa,
  clubes: banco.clubes,
  jogadores: banco.jogadores,
  competicoes: banco.competicoes,
  selecoes: banco.selecoes,
  tecnicos: banco.tecnicos,
  ...(banco.momento ? { momento: banco.momento } : {}),
};
const lido = lerPatch(pacote);
if (!lido.ok) throw new Error(`O pacote saiu inválido: ${JSON.stringify(lido).slice(0, 500)}`);

// O pacote para importar leva só os jogadores reais (os gerados já têm nome inventado e saem
// iguais no banco genérico); o completo fica de reserva.
const reais = banco.jogadores.filter((j) => !/-\d+$/.test(j.id) && !j.id.includes("-gerado-"));
writeFileSync(
  join(saida, "newbras-nomes-reais.newbras.json"),
  JSON.stringify({ ...pacote, jogadores: reais }),
);
writeFileSync(join(saida, "reserva-banco-completo.newbras.json"), JSON.stringify(pacote));
writeFileSync(join(saida, "times-nomes-reais.csv"), exportarClubesCsv(banco.clubes, ";"));
writeFileSync(join(saida, "jogadores-nomes-reais.csv"), exportarJogadoresCsv(reais, ";"));
// Dados para a planilha de conferência (montada à parte).
writeFileSync(join(saida, ".banco.json"), JSON.stringify(banco));

console.log(
  `Pacote ${banco.meta.versao}: ${banco.clubes.length} clubes, ${reais.length} jogadores reais ` +
    `(de ${banco.jogadores.length}), ` +
    `${banco.competicoes.length} competições, ${banco.tecnicos.length} técnicos. Em ${saida}`,
);
