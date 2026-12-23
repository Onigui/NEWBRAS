import { describe, expect, it } from "vitest";
import { FORMACOES } from "../partida/formacoes";
import { timeDeTeste } from "../partida/teste-utils";
import type { OpcoesPartida } from "../partida/tipos";
import { PartidaTR, simularPartidaTR } from "./oficial";

const opcoes = (semente: string, extra: Partial<OpcoesPartida> = {}): OpcoesPartida => ({
  semente,
  casa: timeDeTeste("A", 70),
  fora: timeDeTeste("B", 70),
  ...extra,
});

describe("motor em tempo real: a partida oficial (o que o jogo usa)", () => {
  it("simula o jogo inteiro com relógio, acréscimos, notas e estatísticas coerentes", () => {
    const r = simularPartidaTR(opcoes("oficial"));
    const gols = r.eventos.filter((e) => e.tipo === "gol" || e.tipo === "gol-contra");
    expect(gols.filter((e) => e.time === "casa")).toHaveLength(r.placar[0]);
    expect(gols.filter((e) => e.time === "fora")).toHaveLength(r.placar[1]);
    expect(r.duracao).toBeGreaterThanOrEqual(90 * 60);
    expect(r.estatisticas.casa.posse + r.estatisticas.fora.posse).toBe(100);
    expect(r.jogadores.length).toBeGreaterThanOrEqual(22);
    for (const j of r.jogadores) {
      expect(j.nota).toBeGreaterThanOrEqual(0.5);
      expect(j.nota).toBeLessThanOrEqual(10);
      expect(j.minutos).toBeGreaterThan(0);
    }
    const tipos = new Set(r.eventos.map((e) => e.tipo));
    for (const t of ["inicio", "intervalo", "reinicio", "acrescimo", "fim", "falta"] as const)
      expect(tipos.has(t)).toBe(true);
    // Os acréscimos: a placa no 45 e no 90, e lances com o minuto de acréscimo.
    const placas = r.eventos.filter((e) => e.tipo === "acrescimo");
    expect(placas.map((e) => e.minuto)).toEqual([45, 90]);
    for (const e of r.eventos.filter((x) => x.acrescimo !== undefined))
      expect([45, 90]).toContain(e.minuto);
  });

  it("a falta com a vantagem vem marcada (a tela não derruba quem segue com a bola)", () => {
    let comVantagem = 0;
    for (const semente of ["vantagem-1", "vantagem-2", "vantagem-3"]) {
      const p = new PartidaTR(opcoes(semente));
      const r = p.simular();
      const motor = (p as unknown as { motor: { eventos: { tipo: string }[] } }).motor;
      const doMotor = motor.eventos.filter((e) => e.tipo === "vantagem").length;
      const marcadas = r.eventos.filter((e) => e.tipo === "falta" && e.vantagem).length;
      expect(marcadas).toBe(doMotor);
      comVantagem += marcadas;
    }
    expect(comVantagem).toBeGreaterThan(0);
  });

  it("o relógio anda nove vezes mais rápido que a ação e o quadro tem os 22 e a bola", () => {
    const p = new PartidaTR(opcoes("relogio"));
    expect(p.relogio).toEqual({ periodo: 1, minuto: 1 });
    p.avancar(60 * 10);
    expect(p.relogio.minuto).toBe(11);
    expect(p.motor.t).toBeCloseTo(600 / 9, 0);
    const q = p.instantaneo();
    expect(q.posicoes).toHaveLength(44);
    expect(q.bola).toHaveLength(2);
    expect(q.altura).toBeGreaterThanOrEqual(0);
    expect(q.t).toBe(p.tempo);
  });

  it("chutes viram lances com quem chutou, de onde, a chance de gol e onde a bola terminou", () => {
    const r = simularPartidaTR(opcoes("chutes"));
    const chutes = r.eventos.filter((e) =>
      ["gol", "chute-fora", "chute-trave", "defesa", "bloqueio"].includes(e.tipo),
    );
    expect(chutes.length).toBeGreaterThan(5);
    for (const e of chutes.filter((x) => x.tipo !== "gol-contra")) {
      expect(e.jogador).toBeDefined();
      expect(e.x).toBeDefined();
      expect(e.valor).toBeGreaterThan(0);
    }
    expect(r.estatisticas.casa.xg + r.estatisticas.fora.xg).toBeGreaterThan(0.5);
  });

  it("mata-mata empatado vai aos pênaltis; com prorrogação, joga os 30 minutos antes", () => {
    let pen = 0;
    let pro = 0;
    for (let i = 0; i < 30 && (pen === 0 || pro === 0); i++) {
      if (pen === 0) {
        const r = simularPartidaTR(opcoes(`mm-${i}`, { desempate: "penaltis" }));
        if (r.placar[0] === r.placar[1]) {
          pen++;
          expect(r.penaltis).toBeDefined();
          expect(r.vencedor).not.toBe("empate");
          expect(r.eventos.some((e) => e.tipo === "disputa-penaltis")).toBe(true);
        } else expect(r.penaltis).toBeUndefined();
      }
      if (pro === 0) {
        const p = new PartidaTR(opcoes(`mm-${i}`, { desempate: "prorrogacao" }));
        const r = p.simular();
        if (r.eventos.some((e) => e.tipo === "inicio-prorrogacao")) {
          pro++;
          expect(r.eventos.some((e) => e.periodo === 4)).toBe(true);
          expect(r.duracao).toBeGreaterThanOrEqual(120 * 60);
        }
      }
    }
    expect(pen).toBeGreaterThan(0);
    expect(pro).toBeGreaterThan(0);
  }, 120_000);

  it("troca pedida entra na parada e vira lance de substituição (quem sai, quem entra)", () => {
    const p = new PartidaTR(opcoes("troca"));
    p.avancar(300);
    const sai = p.emCampo("casa")[5]!;
    const entra = p.reservas("casa").find((id) => id.endsWith("12") || true)!;
    expect(p.substituir("casa", sai, entra)).toBe(true);
    expect(p.trocasEsperando("casa")).toEqual([[sai, entra]]);
    while (!p.eventos.some((e) => e.tipo === "substituicao") && !p.terminada) p.avancar(30);
    const ev = p.eventos.find((e) => e.tipo === "substituicao")!;
    expect(ev.jogador).toBe(sai);
    expect(ev.outro).toBe(entra);
    expect(p.emCampo("casa")).toContain(entra);
    expect(p.trocasRestantes("casa")).toBe(4);
  });

  it("formação, troca de vaga e função mudam durante o jogo", () => {
    const p = new PartidaTR(opcoes("formacao"));
    p.avancar(120);
    expect(p.mudarFormacao("casa", FORMACOES["4-3-3"])).toBe(true);
    expect(p.vagas("casa")).toEqual(FORMACOES["4-3-3"]);
    const antes = p.vagas("casa");
    expect(p.trocarVagas("casa", 9, 10)).toBe(true);
    expect(p.vagas("casa")[9]).toEqual(antes[10]);
    p.avancar(300);
    expect(p.terminada).toBe(false);
  });

  it("o grito do técnico vale 10 minutos e só dá para gritar de novo depois", () => {
    const p = new PartidaTR(opcoes("grito"));
    p.avancar(60 * 20);
    expect(p.podeGritar("casa")).toBe(true);
    expect(p.gritar("casa", "concentracao")).toBe("bem");
    expect(p.gritoAtivo("casa")).toBe("concentracao");
    expect(p.podeGritar("casa")).toBe(false);
    p.avancar(60 * 11);
    expect(p.gritoAtivo("casa")).toBeNull();
    expect(p.podeGritar("casa")).toBe(true);
  });

  it("gatilho do plano B troca a tática (com aviso) e vira lance de mudança tática", () => {
    const casa = timeDeTeste("A", 70);
    const p = new PartidaTR({
      semente: "planos",
      casa: {
        ...casa,
        planos: {
          B: { tatica: casa.tatica as never, formacao: "4-3-3" },
          C: null,
          gatilhos: [{ plano: "B", placar: "empatando", aPartirDe: 10 }],
          aoDisparar: "perguntar",
        },
      },
      fora: timeDeTeste("B", 70),
    });
    while (!p.planoSugerido("casa") && !p.terminada && p.placar[0] === p.placar[1]) p.avancar(30);
    if (p.planoSugerido("casa")) {
      expect(p.usarPlano("casa", "B")).toBe(true);
      expect(p.planoAtivo("casa")).toBe("B");
      expect(p.eventos.at(-1)?.tipo).toBe("mudanca-tatica");
      expect(p.vagas("casa")).toEqual(FORMACOES["4-3-3"]);
    }
  });

  it("a previsão anda sozinha, sem mexer na partida, e mostra o mesmo futuro", () => {
    const p = new PartidaTR(opcoes("prever"));
    p.avancar(600);
    const copia = p.prever();
    const futuro = copia.avancar(900).map((e) => `${e.tipo}${e.segundo}`);
    expect(p.tempo).toBe(600);
    const deVerdade = p.avancar(900).map((e) => `${e.tipo}${e.segundo}`);
    expect(deVerdade).toEqual(futuro);
  });

  it("grava quadros e mapas quando pedido", () => {
    const r = simularPartidaTR(opcoes("mapas", { gravarQuadros: true, gravarMapas: true }));
    expect(r.quadros?.length).toBeGreaterThan(5000);
    expect(Object.keys(r.mapas?.calor ?? {}).length).toBeGreaterThanOrEqual(22);
    expect(r.mapas?.passes.some((x) => x.certo)).toBe(true);
  });
});
