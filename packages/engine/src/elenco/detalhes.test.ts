import { describe, expect, it } from "vitest";
import { gerarAtributos, type Jogador } from "@newbras/data";
import { frieza, notaDeCobranca } from "../partida/cobrancas";
import { valorDeMercado } from "../mercado/valor";
import { detalhesDoJogador, niveisDeEspecialidade, notasDoJogador } from "./detalhes";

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

describe("peso das especialidades (17d)", () => {
  it("especialidade pesa pouco no valor de mercado (até 12%)", () => {
    const base = jogador("A");
    // Sub-atributos cravados lá no alto: várias especialidades em ouro.
    const craque = {
      ...base,
      id: "d-craque",
      detalhes: {
        finalizacao: 99,
        posicionamento: 99,
        frieza: 99,
        drible: 99,
        controle: 99,
        aceleracao: 99,
        velocidade: 99,
        cabeceio: 99,
        impulsao: 99,
      },
    } as unknown as Jogador;
    const sem = {
      ...base,
      id: "d-comum",
      detalhes: Object.fromEntries(Object.keys(craque.detalhes ?? {}).map((k) => [k, 20])),
    } as unknown as Jogador;
    expect(niveisDeEspecialidade(craque)).toBeGreaterThan(niveisDeEspecialidade(sem));
    const razao = valorDeMercado(craque, "2026-07-01") / valorDeMercado(sem, "2026-07-01");
    expect(razao).toBeGreaterThan(1);
    expect(razao).toBeLessThan(1.15);
  });
});
