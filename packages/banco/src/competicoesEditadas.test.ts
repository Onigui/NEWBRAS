import { describe, expect, it } from "vitest";
import {
  aplicarPatch,
  novaCopa,
  novaLiga,
  patchVazio,
  salvarCompeticao,
  validarIntegridade,
} from "@newbras/data";
import { agendaCompleta, mundoDoBanco, novaCarreira } from "@newbras/engine";
import { montarBanco } from "./index";

describe("competições criadas no editor (17g)", () => {
  it("liga e copa novas entram no calendário da carreira", () => {
    const banco = montarBanco();
    const ligas = new Set(
      banco.competicoes.filter((c) => c.tipo === "liga").flatMap((c) => c.participantes.fixos),
    );
    // Clubes brasileiros que só jogam o estadual formam a liga nova.
    const livres = banco.clubes
      .filter((c) => c.pais === "BRA" && !ligas.has(c.id))
      .slice(0, 6)
      .map((c) => c.id);
    const serieA = banco.competicoes.find((c) => c.id === "bra-serie-a")!.participantes.fixos;
    const liga = novaLiga({
      id: "bra-liga-nova",
      nome: "Liga Nova",
      pais: "BRA",
      divisao: 5,
      calendario: { inicio: "04-01", fim: "11-30" },
    });
    const copa = novaCopa({
      id: "bra-copa-nova",
      nome: "Copa Nova",
      pais: "BRA",
      calendario: { inicio: "05-01", fim: "10-31" },
    });
    let p = patchVazio(banco, "2026-12-03");
    p = salvarCompeticao(p, {
      ...liga,
      participantes: { ...liga.participantes, fixos: livres, quantidade: livres.length },
    });
    p = salvarCompeticao(p, {
      ...copa,
      participantes: { ...copa.participantes, fixos: serieA.slice(0, 8), quantidade: 8 },
    });
    const editado = aplicarPatch(banco, p);
    const erros = validarIntegridade(editado).filter(
      (x) => x.nivel === "erro" && /liga-nova|copa-nova/.test(x.onde),
    );
    expect(erros).toEqual([]);
    const mundo = mundoDoBanco(editado);
    const c = novaCarreira(mundo, {
      id: "t",
      semente: "editor",
      tecnico: "T",
      clube: livres[0]!,
      referencia: "2026-07-01",
      versaoBanco: banco.meta.versao,
    });
    expect(c.competicoes.competicoes["bra-liga-nova"]).toBeDefined();
    const jogos = agendaCompleta(c).filter((x) => x.competicao === "bra-liga-nova");
    // 6 clubes, turno e returno: 10 jogos para cada um.
    expect(jogos).toHaveLength(10);
  });
});
