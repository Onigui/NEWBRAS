import { describe, expect, it } from "vitest";
import type { Jogador } from "@newbras/data";
import type { Carreira } from "./carreira";
import {
  ENTROSAMENTO_INICIAL,
  entrosamentoDoTime,
  evolucaoDoTreino,
  fatorDeEntrosamento,
  fatorDeLesaoNoTreino,
  fatorDeRecuperacao,
  mudarTreino,
  treinoDoDia,
} from "./treino";

const carreira = (agenda: { data: string }[], treino?: Carreira["treino"]) =>
  ({
    data: "2027-03-10",
    agenda: agenda.map((x, i) => ({
      id: `a${i}`,
      tipo: "amistoso",
      adversario: "x",
      mando: "casa",
      ...x,
    })),
    competicoes: { competicoes: {}, temporadas: {}, participantes: {}, historico: [] },
    clube: "nosso",
    jogadores: {},
    ...(treino ? { treino } : {}),
  }) as unknown as Carreira;

describe("treino e entrosamento (17j)", () => {
  it("o automático alivia perto do jogo e carrega longe dele", () => {
    expect(treinoDoDia(carreira([{ data: "2027-03-11" }]), "2027-03-10")).toEqual({
      foco: "recuperacao",
      intensidade: "leve",
    });
    expect(treinoDoDia(carreira([{ data: "2027-04-30" }]), "2027-03-10").foco).toBe("fisico");
    const meio = treinoDoDia(
      carreira([{ data: "2027-03-15" }, { data: "2027-03-05" }]),
      "2027-03-10",
    );
    expect(["tatico", "finalizacao"]).toContain(meio.foco);
    // Fora do automático vale o que o técnico escolheu.
    const manual = mudarTreino(carreira([{ data: "2027-03-11" }]), {
      automatico: false,
      foco: "defesa",
      intensidade: "forte",
    });
    expect(treinoDoDia(manual, "2027-03-10")).toEqual({ foco: "defesa", intensidade: "forte" });
  });

  it("forte cansa e arrisca mais; leve recupera; o jovem cresce mais no forte", () => {
    const forte = { foco: "tatico" as const, intensidade: "forte" as const };
    const leve = { foco: "tatico" as const, intensidade: "leve" as const };
    expect(fatorDeRecuperacao(leve)).toBeGreaterThan(fatorDeRecuperacao(forte));
    expect(fatorDeLesaoNoTreino(forte)).toBeGreaterThan(fatorDeLesaoNoTreino(leve));
    const jovem = { nascimento: "2007-01-01", posicao: "A" } as Jogador;
    const veterano = { nascimento: "1992-01-01", posicao: "A" } as Jogador;
    const finalizacao = { foco: "finalizacao" as const, intensidade: "forte" as const };
    expect(evolucaoDoTreino(finalizacao, jovem, "2027-03-10")).toBeGreaterThan(0);
    expect(evolucaoDoTreino(finalizacao, veterano, "2027-03-10")).toBe(0);
    // Uns 300 dias de treino forte rendem mais de 1 ponto ao jovem atacante.
    expect(evolucaoDoTreino(finalizacao, jovem, "2027-03-10") * 300).toBeGreaterThan(1);
  });

  it("o entrosamento do time vem dos titulares e da formação, e só desconta abaixo de 70", () => {
    const c = {
      jogadores: { a: { entrosamento: 100 }, b: { entrosamento: 100 }, c: {} },
      formacoes: { "4-4-2": 100 },
    } as unknown as Carreira;
    expect(entrosamentoDoTime(c, ["a", "b"], "4-4-2")).toBe(100);
    expect(entrosamentoDoTime(c, ["c"], "4-3-3")).toBe(
      Math.round(0.8 * ENTROSAMENTO_INICIAL + 0.2 * 65),
    );
    // Alto não dá bônus; abaixo de 70, desconto até 5%.
    expect(fatorDeEntrosamento(100)).toBe(1);
    expect(fatorDeEntrosamento(70)).toBe(1);
    expect(fatorDeEntrosamento(50)).toBeCloseTo(1 - (20 / 35) * 0.05);
    expect(fatorDeEntrosamento(20)).toBeCloseTo(0.95);
  });
});
