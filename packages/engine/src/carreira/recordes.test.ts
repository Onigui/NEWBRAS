import { describe, expect, it } from "vitest";
import type { Carreira, Compromisso, Mundo } from "./carreira";
import type { ResultadoPartida } from "../partida/tipos";
import { recordesDe, recordesDepoisDoJogo, recordesDoMercado } from "./recordes";

const mundo = {
  jogador: (id: string) => ({ id, nome: id.toUpperCase() }),
  clube: (id: string) => ({ id, nomeCurto: id }),
  pais: () => undefined,
} as unknown as Mundo;

const carreira = { clube: "nosso", noticias: [], transferencias: [] } as unknown as Carreira;

function jogo(i: number, mando: "casa" | "fora", tipo: "oficial" | "amistoso" = "oficial") {
  return {
    id: `j${i}`,
    data: `2027-03-${String(i).padStart(2, "0")}`,
    tipo,
    adversario: `adv${i}`,
    mando,
    competicao: "liga",
  } as Compromisso;
}

function resultado(casa: number, fora: number, ladoNosso: "casa" | "fora"): ResultadoPartida {
  return {
    placar: [casa, fora],
    jogadores: [
      {
        id: "craque",
        time: ladoNosso,
        papel: "A",
        gols: ladoNosso === "casa" ? casa : fora,
        assistencias: 0,
      },
      { id: "banco", time: ladoNosso, papel: null, gols: 0, assistencias: 0 },
    ],
  } as unknown as ResultadoPartida;
}

describe("recordes (17j)", () => {
  it("soma os jogos oficiais, guarda maior vitória, pior derrota e séries", () => {
    let c = carreira;
    // 3 x 0 em casa, 1 x 1 fora, 5 x 0 fora (o nosso é o segundo número), 0 x 2 em casa.
    c = recordesDepoisDoJogo(c, mundo, jogo(1, "casa"), resultado(3, 0, "casa"));
    c = recordesDepoisDoJogo(c, mundo, jogo(2, "fora"), resultado(1, 1, "fora"));
    c = recordesDepoisDoJogo(c, mundo, jogo(3, "fora"), resultado(0, 5, "fora"));
    c = recordesDepoisDoJogo(c, mundo, jogo(4, "casa"), resultado(0, 2, "casa"));
    // Amistoso não conta.
    c = recordesDepoisDoJogo(c, mundo, jogo(5, "casa", "amistoso"), resultado(9, 0, "casa"));
    const t = recordesDe(c).tecnico;
    expect([t.jogos, t.vitorias, t.empates, t.derrotas]).toEqual([4, 2, 1, 1]);
    expect([t.golsPro, t.golsContra]).toEqual([9, 3]);
    expect(t.maiorVitoria?.placar).toEqual([5, 0]);
    expect(t.piorDerrota?.placar).toEqual([0, 2]);
    expect(t.invicto).toMatchObject({ atual: 0, maior: 3 });
    expect(t.vitoriasSeguidas.maior).toBe(1);
    const time = recordesDe(c).times.nosso!;
    expect(time.jogadores?.craque).toEqual({ nome: "CRAQUE", jogos: 4, gols: 9, assistencias: 0 });
    expect(time.jogadores?.banco).toBeUndefined();
    expect(c.noticias.some((n) => n.texto.startsWith("Goleada histórica"))).toBe(true);
  });

  it("guarda a contratação mais cara e a maior venda do clube", () => {
    const transferencias = [
      { jogador: "a", de: "x", para: "nosso", data: "2027-02-01", valor: 10, tipo: "compra" },
      { jogador: "b", de: "nosso", para: "y", data: "2027-02-01", valor: 30, tipo: "venda" },
    ];
    let c = { ...carreira, transferencias } as unknown as Carreira;
    c = recordesDoMercado(c, mundo, "2027-02-01").carreira;
    const mais = [
      ...transferencias,
      { jogador: "c", de: "z", para: "nosso", data: "2027-02-02", valor: 20, tipo: "compra" },
    ];
    const r = recordesDoMercado({ ...c, transferencias: mais } as Carreira, mundo, "2027-02-02");
    expect(recordesDe(r.carreira).times.nosso?.maiorContratacao).toMatchObject({
      jogador: "c",
      valor: 20,
    });
    expect(recordesDe(r.carreira).times.nosso?.maiorVenda?.valor).toBe(30);
    expect(r.noticias).toHaveLength(1);
  });
});
