import { describe, expect, it } from "vitest";
import {
  CORTE_DO_NIVEL,
  DADOS_ESPECIALIDADE,
  ESPECIALIDADES,
  especialidadesDaPosicao,
  especialidadesDosDetalhes,
  faltaParaProximoNivel,
  MARGEM_PARA_PERDER,
  notaDaEspecialidade,
} from "./especialidades";
import { detalhesDaPosicao, type Detalhes } from "./detalhes";

/** Todos os sub-atributos da posição no mesmo valor. */
function iguais(posicao: "A" | "G", v: number): Detalhes {
  const r: Detalhes = { frieza: v, cobrancaDeFalta: v, batidaDePenalti: v };
  for (const d of detalhesDaPosicao(posicao)) r[d] = v;
  return r;
}

describe("especialidades", () => {
  it("são 31, cada uma com 2 ou 3 sub-atributos e respostas que existem", () => {
    expect(ESPECIALIDADES).toHaveLength(31);
    for (const e of ESPECIALIDADES) {
      const dados = DADOS_ESPECIALIDADE[e];
      expect(dados.pede.length).toBeGreaterThanOrEqual(2);
      expect(dados.pede.length).toBeLessThanOrEqual(3);
      for (const r of dados.anuladaPor) expect(ESPECIALIDADES).toContain(r);
    }
    expect(especialidadesDaPosicao("G")).toHaveLength(5);
    expect(especialidadesDaPosicao("A")).toHaveLength(26);
  });

  it("sai dos sub-atributos: bronze, prata e ouro pelos cortes", () => {
    const [, bronze, prata, ouro] = CORTE_DO_NIVEL;
    expect(especialidadesDosDetalhes("A", iguais("A", bronze - 1))).toEqual({});
    expect(especialidadesDosDetalhes("A", iguais("A", bronze)).matador).toBe(1);
    expect(especialidadesDosDetalhes("A", iguais("A", prata)).matador).toBe(2);
    expect(especialidadesDosDetalhes("G", iguais("G", ouro)).paredao).toBe(3);
  });

  it("no máximo 6 por jogador e 3 em ouro; as outras ficam em prata", () => {
    const r = especialidadesDosDetalhes("A", iguais("A", 99));
    const niveis = Object.values(r);
    expect(niveis).toHaveLength(6);
    expect(niveis.filter((n) => n === 3)).toHaveLength(3);
    expect(niveis.filter((n) => n === 2)).toHaveLength(3);
  });

  it("o sub-atributo principal também precisa chegar perto do corte", () => {
    const d = iguais("A", 90);
    d.finalizacao = 50; // principal do Matador
    expect(notaDaEspecialidade("matador", d)).toBeGreaterThan(CORTE_DO_NIVEL[1]);
    expect(especialidadesDosDetalhes("A", d).matador).toBeUndefined();
  });

  it("sem pisca-pisca: ganha ao passar do corte, perde só bem abaixo", () => {
    const prata = CORTE_DO_NIVEL[2];
    const pouco = iguais("A", prata - 1);
    // Quem já era prata segura o nível 1 ponto abaixo; quem era bronze não sobe.
    expect(especialidadesDosDetalhes("A", pouco, { matador: 2 }).matador).toBe(2);
    expect(especialidadesDosDetalhes("A", pouco, { matador: 1 }).matador).toBe(1);
    // Caiu além da margem: perde.
    const muito = iguais("A", prata - MARGEM_PARA_PERDER - 1);
    expect(especialidadesDosDetalhes("A", muito, { matador: 2 }).matador).toBe(1);
  });

  it("diz quanto falta para o próximo nível", () => {
    const d = iguais("A", CORTE_DO_NIVEL[2] - 3);
    expect(faltaParaProximoNivel("matador", d, 1)).toMatchObject({ nivel: 2, nota: 3 });
    expect(faltaParaProximoNivel("matador", d, 3)).toBeUndefined();
  });
});
