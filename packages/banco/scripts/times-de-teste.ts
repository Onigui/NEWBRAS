/**
 * Grava os dois times da página de teste da partida (o Madrid Blanco e o Barcelona Azulgrana do nosso banco,
 * com os nomes do jogo), para a página não precisar montar o banco inteiro.
 * Uso: pnpm --filter @newbras/banco exec tsx scripts/times-de-teste.ts
 */
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { detalhesDoJogador, especialidadesDoJogador, type JogadorPartida } from "@newbras/engine";
import { montarBanco } from "../src/montar";

const banco = montarBanco();
const hoje = banco.meta.atualizadoEm;
const time = (id: string) => {
  const clube = banco.clubes.find((c) => c.id === id)!;
  const jogadores = banco.jogadores
    .filter((j) => j.clube === id)
    .sort((a, b) => b.forca - a.forca)
    .map((j, i): JogadorPartida => ({
      id: `${clube.abreviacao.toLowerCase()}-${i + 1}`,
      nome: j.nome,
      posicao: j.posicao,
      lado: j.lado,
      forca: j.forca,
      atributos: j.atributos,
      ...(j.posicoesCampo && { posicoesCampo: j.posicoesCampo }),
      ...(j.altura !== undefined && { altura: j.altura }),
      detalhes: detalhesDoJogador(j, hoje),
      especialidades: especialidadesDoJogador(j, hoje),
    }));
  return { nome: clube.nomeCurto, sigla: clube.abreviacao, cores: clube.cores, jogadores };
};
const saida = resolve(import.meta.dirname, "../../../apps/web/src/testemotor/times.json");
writeFileSync(
  saida,
  JSON.stringify({ casa: time("esp-real-madrid"), fora: time("esp-barcelona") }, null, 1) + "\n",
);
console.log("times de teste em", saida);
