import { describe, expect, it } from "vitest";
import { FORMACOES } from "../partida/formacoes";
import type { ResultadoPartida } from "../partida/tipos";
import type { Carreira, Compromisso } from "./carreira";
import { posicoesJogadas } from "./vestiario";

describe("posições jogadas (para a reclamação de jogar fora da posição)", () => {
  const vagas = [...FORMACOES["4-4-2"]];
  const titulares = vagas.map((_, i) => `j${i}`);
  const resultado = (ids: string[]) =>
    ({
      vagas: { casa: ids, fora: [] },
      jogadores: ids.map((id) => ({ id, time: "casa", minutos: 90 })),
    }) as unknown as ResultadoPartida;
  const x = { tipo: "oficial", mando: "casa" } as Compromisso;

  it("ignora função pedida que não cabe na vaga (sobra de outra formação)", () => {
    const papeis = vagas.map(() => null) as (null | { posicao: string; funcao: string })[];
    const lateral = vagas.findIndex((v) => v.posicao === "L");
    papeis[lateral] = { posicao: "PD", funcao: "ponta" };
    const c = { escalacao: { formacao: "4-4-2", vagas, titulares, reservas: [], papeis } };
    const jogadas = posicoesJogadas(c as unknown as Carreira, x, resultado(titulares));
    expect(["LD", "LE"]).toContain(jogadas.get(`j${lateral}`));
  });

  it("usa quem entrou de verdade em cada vaga", () => {
    const c = {
      escalacao: {
        formacao: "4-4-2",
        vagas,
        titulares,
        reservas: [],
        papeis: vagas.map(() => null),
      },
    };
    const entrou = [...titulares];
    entrou[1] = "substituto";
    const jogadas = posicoesJogadas(c as unknown as Carreira, x, resultado(entrou));
    expect(jogadas.has("substituto")).toBe(true);
    expect(jogadas.has("j1")).toBe(false);
  });
});
