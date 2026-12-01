/**
 * Recalcula as réguas das especialidades pelo banco: para cada uma, a nota que separa os 3%, 0,6%
 * e 0,1% melhores (bronze, prata e ouro). Imprime a tabela para colar em
 * packages/data/src/especialidades.ts (CORTES_DAS_ESPECIALIDADES) e mostra como ficaram.
 *
 *   pnpm especialidades:cortes
 */
import {
  CORTES_DAS_ESPECIALIDADES,
  DADOS_ESPECIALIDADE,
  ESPECIALIDADES,
  PERCENTIS_DOS_NIVEIS,
  especialidadesDosDetalhes,
  notaDaEspecialidade,
} from "../packages/data/src/index";
import { montarBanco } from "../packages/banco/src/index";
import { detalhesDoJogador } from "../packages/engine/src/elenco/detalhes";

const banco = montarBanco();
const dados = banco.jogadores.map((j) => ({ j, d: detalhesDoJogador(j, "2026-07-01") }));
console.log("export const CORTES_DAS_ESPECIALIDADES = {");
for (const e of ESPECIALIDADES) {
  const goleiro = DADOS_ESPECIALIDADE[e].goleiro;
  const notas = dados
    .filter(({ j }) => (j.posicao === "G") === goleiro)
    .map(({ d }) => notaDaEspecialidade(e, d))
    .sort((a, b) => b - a);
  const corte = (p: number) => Math.ceil(notas[Math.floor(notas.length * p)] ?? 99);
  console.log(`  ${e}: [${PERCENTIS_DOS_NIVEIS.map(corte).join(", ")}],`);
}
console.log("};");

// Como ficam com as réguas de hoje.
const faixas = new Map<number, { n: number; esp: number; prata: number; ouro: number }>();
let alguma = 0;
for (const { j, d } of dados) {
  const niveis = Object.values(especialidadesDosDetalhes(j.posicao, d));
  if (niveis.length) alguma++;
  const f = Math.floor(j.forca / 5) * 5;
  const x = faixas.get(f) ?? { n: 0, esp: 0, prata: 0, ouro: 0 };
  x.n++;
  x.esp += niveis.length;
  x.prata += niveis.filter((n) => n === 2).length;
  x.ouro += niveis.filter((n) => n === 3).length;
  faixas.set(f, x);
}
console.log(`\nCom alguma especialidade: ${((alguma / dados.length) * 100).toFixed(1)}%`);
console.log("Força: especialidades / pratas / ouros por jogador");
for (const [f, x] of [...faixas].sort((a, b) => a[0] - b[0]))
  if (f >= 55)
    console.log(
      `  ${f}: ${(x.esp / x.n).toFixed(1)} / ${(x.prata / x.n).toFixed(1)} / ${(x.ouro / x.n).toFixed(2)}`,
    );
void CORTES_DAS_ESPECIALIDADES;
