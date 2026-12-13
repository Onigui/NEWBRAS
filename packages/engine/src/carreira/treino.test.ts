import { describe, expect, it } from "vitest";
import type { Jogador } from "@newbras/data";
import type { Carreira } from "./carreira";
import { assistirAoColetivo, semColetivoHoje } from "./coletivo";
import {
  desgasteDoTreino,
  entrosamentoDaDupla,
  entrosamentoDoDia,
  PISO_DA_RESERVA,
  TETO_DO_TREINO,
  ENTROSAMENTO_INICIAL,
  entrosamentoDoTime,
  evolucaoDoTreino,
  fatorDeEntrosamento,
  fatorDeLesaoNoTreino,
  fatorDeRecuperacao,
  mudarTreino,
  formacaoNoTreino,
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
    // A semana dos clubes: véspera com rondo leve; dia seguinte ao jogo, recuperação.
    const semana = (proximo: string, ultimo = "2027-03-03") =>
      treinoDoDia(carreira([{ data: proximo }, { data: ultimo }]), "2027-03-10");
    expect(semana("2027-03-11")).toEqual({ foco: "rondo", intensidade: "leve" });
    expect(semana("2027-03-12")).toEqual({ foco: "finalizacao", intensidade: "normal" });
    expect(semana("2027-03-13")).toEqual({ foco: "coletivo", intensidade: "normal" });
    expect(semana("2027-03-14")).toEqual({ foco: "reduzido-pequeno", intensidade: "forte" });
    expect(semana("2027-03-15")).toEqual({ foco: "reduzido-medio", intensidade: "normal" });
    expect(semana("2027-03-17", "2027-03-09")).toEqual({
      foco: "recuperacao",
      intensidade: "leve",
    });
    expect(semana("2027-03-17", "2027-03-08")).toEqual({
      foco: "recuperacao",
      intensidade: "normal",
    });
    // Jogos a cada 3 dias: só recuperação e ativação.
    expect(semana("2027-03-11", "2027-03-08").foco).toBe("rondo");
    // Pré-temporada: rodízio de carga.
    expect(["fisico", "reduzido-grande", "reduzido-pequeno", "rondo"]).toContain(
      treinoDoDia(carreira([{ data: "2027-04-30" }]), "2027-03-10").foco,
    );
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

describe("coletivo deixa a formação mais familiar (17j, quarta parte)", () => {
  it("3 dias antes do jogo, o coletivo soma 0,5 na formação usada; a recuperação não soma", () => {
    const base = {
      ...carreira([{ data: "2027-03-13" }, { data: "2027-03-03" }]),
      escalacao: { formacao: "4-4-2" },
      formacoes: { "4-4-2": 70 },
    } as unknown as Carreira;
    expect(formacaoNoTreino(base, "2027-03-10").formacoes?.["4-4-2"]).toBe(70.5);
    const depois = { ...base, agenda: [{ ...base.agenda[0]!, data: "2027-03-09" }] } as Carreira;
    expect(formacaoNoTreino(depois, "2027-03-10")).toBe(depois);
  });
});

describe("treino cansa e o coletivo tem dia certo (pedido do dono)", () => {
  it("o treino gasta condição, bem menos que um jogo; a recuperação não gasta", () => {
    expect(desgasteDoTreino({ foco: "recuperacao", intensidade: "normal" })).toBe(0);
    const coletivo = desgasteDoTreino({ foco: "coletivo", intensidade: "normal" });
    expect(coletivo).toBeGreaterThan(desgasteDoTreino({ foco: "rondo", intensidade: "normal" }));
    expect(coletivo).toBeLessThan(15);
    expect(desgasteDoTreino({ foco: "fisico", intensidade: "forte" })).toBeGreaterThan(
      desgasteDoTreino({ foco: "fisico", intensidade: "leve" }),
    );
  });

  it("só dá para assistir ao coletivo no dia de coletivo, fora do dia de jogo, uma vez", () => {
    // Jogo dia 13: dia 10 é coletivo (3 dias antes).
    const c = carreira([{ data: "2027-03-13" }, { data: "2027-03-03" }]);
    expect(semColetivoHoje(c)).toBeNull();
    expect(semColetivoHoje(assistirAoColetivo(c))).toBe("ja-assistiu");
    expect(semColetivoHoje({ ...c, data: "2027-03-12" })).toBe("nao-e-dia");
    expect(semColetivoHoje({ ...c, data: "2027-03-13" })).toBe("dia-de-jogo");
    // No dia seguinte o assistido de ontem não conta.
    expect(semColetivoHoje({ ...assistirAoColetivo(c), data: "2027-03-11" })).toBe("nao-e-dia");
  });
});

describe("entrosamento reage a quem joga e a quem fica de fora (pedido do dono)", () => {
  const coletivo = { foco: "coletivo", intensidade: "normal" } as const;
  it("o treino sobe só até o teto; acima, só jogando", () => {
    expect(entrosamentoDoDia({ entrosamento: 70, semJogar: 0 }, coletivo)).toBeGreaterThan(70);
    expect(entrosamentoDoDia({ entrosamento: 79.9, semJogar: 0 }, coletivo)).toBe(TETO_DO_TREINO);
    expect(entrosamentoDoDia({ entrosamento: 92, semJogar: 0 }, coletivo)).toBe(92);
  });

  it("o reserva esquecido perde aos poucos até o piso; abaixo dele, o treino ainda sobe", () => {
    let e = 90;
    for (let d = 0; d < 400; d++) e = entrosamentoDoDia({ entrosamento: e, semJogar: 8 }, coletivo);
    expect(e).toBe(PISO_DA_RESERVA);
    expect(entrosamentoDoDia({ entrosamento: 45, semJogar: 8 }, coletivo)).toBeGreaterThan(45);
  });

  it("a dupla pesa mais o menos entrosado; compatriotas somam um pouco", () => {
    expect(entrosamentoDaDupla(90, 90)).toBe(90);
    expect(entrosamentoDaDupla(95, 45)).toBeLessThan(70);
    expect(entrosamentoDaDupla(80, 60, true)).toBe(entrosamentoDaDupla(80, 60) + 3);
  });
});
