import { describe, expect, it } from "vitest";
import { mundoDoBanco, novaCarreira, prestigioDaSelecao } from "@newbras/engine";
import { montarBanco } from "./index";

const banco = montarBanco();
const mundo = mundoDoBanco(banco);

describe("ranking da Fifa nos sorteios e nos convites (17o)", () => {
  it("as seleções entram nas competições na ordem do ranking da Fifa (a ordem dos potes)", () => {
    const c = novaCarreira(mundo, {
      id: "t",
      semente: "potes",
      tecnico: "T",
      clube: "bra-flamengo",
      referencia: "2026-07-01",
      versaoBanco: banco.meta.versao,
    });
    const pontos = c.rankingFifa?.pontos ?? {};
    const deSelecoes = Object.values(c.competicoes.competicoes).filter(
      (e) => mundo.competicao(e.id)?.categoria === "selecoes" && e.participantes.length > 4,
    );
    expect(deSelecoes.length).toBeGreaterThan(0);
    for (const e of deSelecoes) {
      // Os da primeira fase (quem só entra adiante fica no fim da lista de participantes).
      const times = e.fases[0]?.times ?? e.participantes;
      const comPontos = times.filter((p) => pontos[p] !== undefined);
      const ordenados = [...comPontos].sort((a, b) => (pontos[b] ?? 0) - (pontos[a] ?? 0));
      expect(comPontos).toEqual(ordenados);
    }
  });

  it("o tamanho da seleção para os convites sobe com o ranking da Fifa", () => {
    const c = novaCarreira(mundo, {
      id: "t",
      semente: "convites",
      tecnico: "T",
      clube: "bra-flamengo",
      referencia: "2026-07-01",
      versaoBanco: banco.meta.versao,
    });
    const pontos = c.rankingFifa!.pontos;
    const alto = { ...c, rankingFifa: { ...c.rankingFifa!, pontos: { ...pontos, BRA: 1900 } } };
    const baixo = { ...c, rankingFifa: { ...c.rankingFifa!, pontos: { ...pontos, BRA: 900 } } };
    expect(prestigioDaSelecao(alto, mundo, "BRA")).toBeGreaterThan(
      prestigioDaSelecao(baixo, mundo, "BRA"),
    );
  });
});
