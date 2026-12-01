import { describe, expect, it } from "vitest";
import {
  corteDoNivel,
  DADOS_ESPECIALIDADE,
  DESTAQUE,
  ESPECIALIDADES,
  especialidadesDaPosicao,
  especialidadesDosDetalhes,
  faltaParaProximoNivel,
  MARGEM_PARA_PERDER,
  mediaDosDetalhes,
  type Especialidade,
} from "./especialidades";
import { detalhesDaPosicao, type Detalhes } from "./detalhes";

/** Jogador comum (todos os sub-atributos em `base`) com os de uma especialidade em `valor`. */
function forteEm(posicao: "A" | "G", e: Especialidade, valor: number, base = 50): Detalhes {
  const r: Detalhes = { frieza: base, cobrancaDeFalta: base, batidaDePenalti: base };
  for (const d of detalhesDaPosicao(posicao)) r[d] = base;
  for (const [d] of DADOS_ESPECIALIDADE[e].pede) r[d] = valor;
  return r;
}

/** Todos os sub-atributos no mesmo valor. */
function iguais(posicao: "A" | "G", v: number): Detalhes {
  const r: Detalhes = { frieza: v, cobrancaDeFalta: v, batidaDePenalti: v };
  for (const d of detalhesDaPosicao(posicao)) r[d] = v;
  return r;
}

describe("especialidades", () => {
  it("são 31, cada uma com 2 ou 3 sub-atributos, réguas crescentes e respostas que existem", () => {
    expect(ESPECIALIDADES).toHaveLength(31);
    for (const e of ESPECIALIDADES) {
      const dados = DADOS_ESPECIALIDADE[e];
      expect(dados.pede.length).toBeGreaterThanOrEqual(2);
      expect(dados.pede.length).toBeLessThanOrEqual(3);
      for (const r of dados.anuladaPor) expect(ESPECIALIDADES).toContain(r);
      expect(corteDoNivel(e, 1)).toBeLessThan(corteDoNivel(e, 2));
      expect(corteDoNivel(e, 2)).toBeLessThan(corteDoNivel(e, 3));
    }
    expect(especialidadesDaPosicao("G")).toHaveLength(5);
    expect(especialidadesDaPosicao("A")).toHaveLength(26);
  });

  it("sai dos sub-atributos: bronze, prata e ouro pela régua de cada especialidade", () => {
    const corte = (n: 1 | 2 | 3) => corteDoNivel("matador", n);
    expect(especialidadesDosDetalhes("A", forteEm("A", "matador", corte(1) - 1)).matador).toBe(
      undefined,
    );
    expect(especialidadesDosDetalhes("A", forteEm("A", "matador", corte(1))).matador).toBe(1);
    expect(especialidadesDosDetalhes("A", forteEm("A", "matador", corte(2))).matador).toBe(2);
    expect(especialidadesDosDetalhes("A", forteEm("A", "matador", corte(3))).matador).toBe(3);
    const paredao = corteDoNivel("paredao", 3);
    expect(especialidadesDosDetalhes("G", forteEm("G", "paredao", paredao)).paredao).toBe(3);
  });

  it("precisa ser ponto forte: quem é bom em tudo por igual não ganha especialidade", () => {
    // Todos os sub-atributos em 90 passam da régua de bronze de quase tudo, mas nada sobressai.
    expect(especialidadesDosDetalhes("A", iguais("A", 90))).toEqual({});
    const d = forteEm("A", "matador", 95, 88);
    const media = mediaDosDetalhes("A", d);
    expect(95 - media).toBeLessThan(DESTAQUE);
    expect(especialidadesDosDetalhes("A", d).matador).toBeUndefined();
  });

  it("no máximo 6 por jogador e 3 em ouro; as outras ficam em prata", () => {
    // Um craque com muitos pontos fortes (os outros sub-atributos bem abaixo).
    const d = iguais("A", 30);
    const fortes: Especialidade[] = [
      "matador",
      "bomba",
      "drible",
      "velocista",
      "cabeceador",
      "enfiada",
      "trombador",
    ];
    for (const e of fortes) for (const [x] of DADOS_ESPECIALIDADE[e].pede) d[x] = 99;
    const niveis = Object.values(especialidadesDosDetalhes("A", d));
    expect(niveis).toHaveLength(6);
    expect(niveis.filter((n) => n === 3)).toHaveLength(3);
    expect(niveis.filter((n) => n === 2)).toHaveLength(3);
  });

  it("o sub-atributo principal também precisa chegar perto do corte", () => {
    const d = forteEm("A", "matador", 95);
    d.finalizacao = 60; // principal do Matador
    expect(especialidadesDosDetalhes("A", d).matador).toBeUndefined();
  });

  it("sem pisca-pisca: ganha ao passar do corte, perde só bem abaixo", () => {
    const prata = corteDoNivel("matador", 2);
    const pouco = forteEm("A", "matador", prata - 1);
    // Quem já era prata segura o nível 1 ponto abaixo; quem era bronze não sobe.
    expect(especialidadesDosDetalhes("A", pouco, { matador: 2 }).matador).toBe(2);
    expect(especialidadesDosDetalhes("A", pouco, { matador: 1 }).matador).toBe(1);
    // Caiu além da margem: perde.
    const muito = forteEm("A", "matador", prata - MARGEM_PARA_PERDER - 1);
    expect(especialidadesDosDetalhes("A", muito, { matador: 2 }).matador).toBe(1);
  });

  it("diz quanto falta para o próximo nível", () => {
    const d = forteEm("A", "matador", corteDoNivel("matador", 2) - 3);
    expect(faltaParaProximoNivel("matador", "A", d, 1)).toMatchObject({
      nivel: 2,
      nota: 3,
      destaque: 0,
    });
    expect(faltaParaProximoNivel("matador", "A", d, 3)).toBeUndefined();
  });
});
