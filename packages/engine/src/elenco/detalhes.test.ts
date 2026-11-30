import { describe, expect, it } from "vitest";
import { gerarAtributos, type Jogador } from "@newbras/data";
import { frieza, notaDeCobranca } from "../partida/cobrancas";
import { detalhesDoJogador, notasDoJogador } from "./detalhes";

const jogador = (posicao: Jogador["posicao"]): Jogador =>
  ({
    id: `d-${posicao}`,
    nome: "Teste",
    posicao,
    nascimento: "2000-03-10",
    forca: 70,
    potencial: 75,
    estrela: false,
    caracteristicas: [],
    atributos: gerarAtributos({ semente: `d-${posicao}`, posicao, forca: 70 }),
  }) as unknown as Jogador;

describe("detalhes do jogador", () => {
  it("usa a mesma frieza e as mesmas notas de cobrança do motor", () => {
    const j = jogador("A");
    const d = detalhesDoJogador(j, "2026-07-01");
    expect(d.frieza).toBe(frieza(j.id, 26, false));
    const p = { id: j.id, atributos: j.atributos, forca: j.forca, frieza: d.frieza! };
    expect(d.cobrancaDeFalta).toBe(notaDeCobranca(p, "faltas"));
    expect(d.batidaDePenalti).toBe(notaDeCobranca(p, "penaltis"));
    expect(Object.keys(notasDoJogador(j, "2026-07-01"))).toEqual([
      "VEL",
      "FIN",
      "PAS",
      "DRI",
      "DEF",
      "FIS",
    ]);
  });

  it("goleiro não tem nota de bola parada e tem as 6 notas dele", () => {
    const g = jogador("G");
    const d = detalhesDoJogador(g, "2026-07-01");
    expect(d.cobrancaDeFalta).toBeUndefined();
    expect(d.elasticidade).toBeDefined();
    expect(Object.keys(notasDoJogador(g))).toEqual(["ELA", "ENC", "REP", "REF", "SAI", "COL"]);
  });

  it("respeita os sub-atributos cravados e fecha a média do grupo com os outros", () => {
    const j = { ...jogador("A"), detalhes: { aceleracao: 95, frieza: 30 } } as Jogador;
    const d = detalhesDoJogador(j, "2026-07-01");
    expect(d.aceleracao).toBe(95);
    expect(d.pique).toBe(Math.max(1, Math.min(100, 2 * j.atributos.velocidade! - 95)));
    expect(d.frieza).toBe(30);
  });
});
